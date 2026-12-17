const express = require('express');
const router = express.Router();
const { getStatus, hackathonDescription, projectIdeas, pitchReview, chat } = require('../controllers/aiController');
const { protect, adminOnly } = require('../middlewares/authMiddleware');
const { aiLimiter } = require('../middlewares/rateLimiter');

// Toutes les routes IA : utilisateur connecté (la clé Gemini reste cachée côté serveur, pattern BFF du TP 9)
router.use(protect);

router.get('/status', getStatus);

// Les appels à Gemini sont limités pour protéger le quota gratuit
router.post('/hackathon-description', aiLimiter, adminOnly, hackathonDescription);
router.post('/project-ideas', aiLimiter, projectIdeas);
router.post('/pitch-review/:teamId', aiLimiter, pitchReview);
router.post('/chat', aiLimiter, chat); // HackBot : assistant qui connaît les données du site (RAG)

module.exports = router;
