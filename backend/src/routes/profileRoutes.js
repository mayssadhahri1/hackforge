
const express = require('express');
const router = express.Router();
const { getMyProfile, updateMyProfile, getProfileByUser } = require('../controllers/profileController');
const { protect } = require('../middlewares/authMiddleware');

// "/me" doit être déclaré AVANT "/user/:userId"
router.get('/me', protect, getMyProfile);
router.put('/me', protect, updateMyProfile);
router.get('/user/:userId', protect, getProfileByUser);

module.exports = router;