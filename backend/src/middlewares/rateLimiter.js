const { rateLimit } = require('express-rate-limit');

// Limite les tentatives de connexion / inscription (protection contre la force brute)
// 20 requêtes maximum par adresse IP toutes les 15 minutes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes en millisecondes
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Trop de tentatives, réessayez dans 15 minutes' }
});

// Limite les appels à l'IA Gemini (challenge 2 du TP 9) : 10 requêtes par minute
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: "Trop de demandes à l'IA, patientez une minute" }
});

module.exports = { authLimiter, aiLimiter };
