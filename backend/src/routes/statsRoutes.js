const express = require('express');
const router = express.Router();
const { getStats } = require('../controllers/statsController');
const { protect, adminOnly } = require('../middlewares/authMiddleware');

// Tableau de bord : réservé aux administrateurs
router.get('/', protect, adminOnly, getStats);

module.exports = router;
