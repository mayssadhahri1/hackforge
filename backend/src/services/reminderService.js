const Hackathon = require('../models/hackathonModel');
const Notification = require('../models/notificationModel');

const ONE_DAY = 24 * 60 * 60 * 1000;

// Cherche les hackathons qui commencent dans moins de 24 h
// et envoie UN rappel à chaque participant (jamais deux fois grâce à la clé unique)
const checkUpcomingHackathons = async () => {
  const now = new Date();
  const tomorrow = new Date(now.getTime() + ONE_DAY);

  const hackathons = await Hackathon.find({
    status: 'a_venir',
    startDate: { $gt: now, $lte: tomorrow }
  }).select('title participants');

  // Une opération "upsert" par participant : on crée seulement si la clé n'existe pas encore
  const operations = [];
  hackathons.forEach((hackathon) => {
    hackathon.participants.forEach((userId) => {
      operations.push({
        updateOne: {
          filter: { key: `reminder24-${hackathon._id}-${userId}` },
          update: {
            $setOnInsert: {
              user: userId,
              type: 'reminder',
              message: `⏰ « ${hackathon.title} » commence dans moins de 24 h. Préparez-vous !`,
              link: `/hackathons/${hackathon._id}`,
              read: false
            }
          },
          upsert: true
        }
      });
    });
  });

  if (operations.length === 0) return 0;

  // bulkWrite : toutes les opérations en UN seul aller-retour vers MongoDB
  const result = await Notification.bulkWrite(operations, { ordered: false });
  return result.upsertedCount; // nombre de nouveaux rappels envoyés
};

// Tâche planifiée : une vérification au démarrage, puis toutes les 15 minutes
const startReminderJob = (intervalMinutes = 15) => {
  const run = async () => {
    try {
      const sent = await checkUpcomingHackathons();
      if (sent > 0) console.log(`⏰ ${sent} rappel(s) envoyé(s)`);
    } catch (err) {
      console.error('Erreur des rappels :', err.message);
    }
  };

  run();
  const timer = setInterval(run, intervalMinutes * 60 * 1000);
  timer.unref(); // le minuteur n'empêche pas Node de s'arrêter proprement
};

module.exports = { checkUpcomingHackathons, startReminderJob };
