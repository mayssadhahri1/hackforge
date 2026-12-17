const Notification = require('../models/notificationModel');
const { checkUpcomingHackathons } = require('../services/reminderService');
const handleError = require('../utils/handleError');

// GET /api/notifications : mes 20 dernières notifications + le nombre de non lues
const getMyNotifications = async (req, res) => {
  try {
    const [notifications, unread] = await Promise.all([
      Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20),
      Notification.countDocuments({ user: req.user._id, read: false })
    ]);
    res.status(200).json({ unread, notifications });
  } catch (err) {
    handleError(res, err);
  }
};

// PATCH /api/notifications/:id/read : marquer UNE notification comme lue
const markAsRead = async (req, res) => {
  try {
    // Le filtre contient "user" : on ne peut lire que SES propres notifications
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { read: true },
      { returnDocument: 'after' } // renvoie la version modifiée
    );
    if (!notification) {
      return res.status(404).json({ message: 'Notification introuvable' });
    }
    res.status(200).json(notification);
  } catch (err) {
    handleError(res, err);
  }
};

// PATCH /api/notifications/read-all : tout marquer comme lu
const markAllAsRead = async (req, res) => {
  try {
    const result = await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
    res.status(200).json({ message: 'Toutes les notifications sont lues', updated: result.modifiedCount });
  } catch (err) {
    handleError(res, err);
  }
};

// POST /api/notifications/run-reminders (admin) : lancer la vérification des rappels tout de suite
const runReminders = async (req, res) => {
  try {
    const sent = await checkUpcomingHackathons();
    res.status(200).json({ message: `${sent} rappel(s) envoyé(s)`, sent });
  } catch (err) {
    handleError(res, err);
  }
};

module.exports = { getMyNotifications, markAsRead, markAllAsRead, runReminders };
