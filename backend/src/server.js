// 1. Charger les variables du fichier .env (toujours en premier)
const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

// Import des routeurs modulaires (architecture SoC de la séance 2)
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const profileRoutes = require('./routes/profileRoutes');
const hackathonRoutes = require('./routes/hackathonRoutes');
const teamRoutes = require('./routes/teamRoutes');
const evaluationRoutes = require('./routes/evaluationRoutes');
const aiRoutes = require('./routes/aiRoutes');
const statsRoutes = require('./routes/statsRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const activityRoutes = require('./routes/activityRoutes');
const { startReminderJob } = require('./services/reminderService');

const app = express();
const PORT = process.env.PORT || 5000;

// Render place un proxy devant l'API : nécessaire pour lire la vraie IP (rate limit)
app.set('trust proxy', 1);

// En-têtes HTTP de sécurité (protection XSS, clickjacking, sniffing...)
app.use(helmet());

// 2. CORS : sites autorisés à appeler l'API (React en local, puis Vercel)
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',').map((origin) => origin.trim());

app.use(cors({ origin: allowedOrigins }));

// 3. Transforme le corps JSON des requêtes en objet (req.body)
app.use(express.json());

// 4. Route d'accueil
app.get('/', (req, res) => {
  res.status(200).json({ message: 'API HackForge opérationnelle' });
});

// 5. Route de santé (vérifiée par Render au déploiement, comme en S9)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptimeSeconds: Math.floor(process.uptime())
  });
});

// 6. Montage des routeurs sur leurs préfixes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/hackathons', hackathonRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/evaluations', evaluationRoutes);
app.use('/api/ai', aiRoutes); // assistant Gemini (TP 9)
app.use('/api/stats', statsRoutes); // tableau de bord admin
app.use('/api/notifications', notificationRoutes); // cloche 🔔 et rappels
app.use('/api/activities', activityRoutes); // historique / journal d'audit

// 7. Route inconnue -> 404 (toujours APRÈS toutes les routes)
app.use((req, res) => {
  res.status(404).json({ message: `Route introuvable : ${req.method} ${req.originalUrl}` });
});

// 8. On se connecte d'abord à Atlas, PUIS on démarre le serveur
(async () => {
  try {
    await connectDB(process.env.MONGODB_URI);
    app.listen(PORT, () => {
      console.log(`🚀 Serveur HackForge lancé sur http://localhost:${PORT}`);
    });
    // Tâche planifiée : rappels "le hackathon commence dans 24 h"
    startReminderJob();
  } catch (err) {
    console.error('❌ Erreur au démarrage du serveur :', err.message);
    process.exit(1); // on arrête tout si la base est inaccessible
  }
})();
