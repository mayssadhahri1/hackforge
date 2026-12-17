const express = require('express');
const router = express.Router();
const {
  getAllHackathons,
  getHackathonById,
  createHackathon,
  updateHackathon,
  deleteHackathon,
  joinHackathon,
  leaveHackathon,
  getLeaderboard
} = require('../controllers/hackathonController');
const { protect, adminOnly } = require('../middlewares/authMiddleware');

// Consultation publique (page d'accueil, visiteurs)
router.get('/', getAllHackathons);
router.get('/:id', getHackathonById);
router.get('/:id/leaderboard', getLeaderboard);

// Participation : utilisateur connecté
router.post('/:id/join', protect, joinHackathon);
router.post('/:id/leave', protect, leaveHackathon);

// Gestion : administrateur uniquement
router.post('/', protect, adminOnly, createHackathon);
router.put('/:id', protect, adminOnly, updateHackathon);
router.delete('/:id', protect, adminOnly, deleteHackathon);

module.exports = router;