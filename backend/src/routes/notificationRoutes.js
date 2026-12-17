const express = require('express');
const router = express.Router();
const {
  getMyNotifications,
  markAsRead,
  markAllAsRead,
  runReminders
} = require('../controllers/notificationController');
const { protect, adminOnly } = require('../middlewares/authMiddleware');

// Chacun ne voit que ses notifications : utilisateur connecté obligatoire
router.use(protect);

router.get('/', getMyNotifications);
// "/read-all" doit être déclaré AVANT "/:id/read"
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', markAsRead);
router.post('/run-reminders', adminOnly, runReminders);

module.exports = router;
