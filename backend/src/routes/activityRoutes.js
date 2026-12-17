const express = require('express');
const router = express.Router();
const { getMyActivity, getAllActivity } = require('../controllers/activityController');
const { protect, adminOnly } = require('../middlewares/authMiddleware');

router.use(protect);

// "/me" doit être déclaré AVANT les autres routes
router.get('/me', getMyActivity);
router.get('/', adminOnly, getAllActivity);

module.exports = router;
