const express = require('express');
const router = express.Router();
const { registerUser, loginUser, getMe, updatePassword } = require('../controllers/authController');
const { protect } = require('../middlewares/authMiddleware');
const { authLimiter } = require('../middlewares/rateLimiter');

// Routes publiques (limitées contre la force brute)
router.post('/register', authLimiter, registerUser);
router.post('/login', authLimiter, loginUser);

// Routes privées (token JWT obligatoire)
router.get('/me', protect, getMe);
router.put('/update-password', protect, updatePassword);

module.exports = router;
