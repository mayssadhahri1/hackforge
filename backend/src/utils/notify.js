const Notification = require('../models/notificationModel');

// Envoie la même notification à une liste d'utilisateurs.
// Règle importante : une erreur ici ne doit JAMAIS faire échouer l'action principale
// (ex : rejoindre une équipe doit marcher même si la notification n'est pas créée)
const notify = async (userIds, { type = 'system', message, link = '' }) => {
  try {
    // new Set() enlève les doublons ; String() car ce sont des ObjectId
    const ids = [...new Set((userIds || []).filter(Boolean).map(String))];
    if (ids.length === 0) return;

    await Notification.insertMany(ids.map((user) => ({ user, type, message, link })));
  } catch (err) {
    console.error('Notification non créée :', err.message);
  }
};

module.exports = notify;
