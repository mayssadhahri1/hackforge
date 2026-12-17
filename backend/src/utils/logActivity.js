const Activity = require('../models/activityModel');

// Ajoute une ligne au journal d'audit : QUI (user) a fait QUOI (action + label)
// options.link : page liée ; options.concerns : autres utilisateurs concernés
// Comme pour notify(), une erreur ici ne bloque jamais l'action principale
const logActivity = async (user, action, label, { link = '', concerns = [] } = {}) => {
  try {
    await Activity.create({
      actor: user._id,
      actorName: user.name,
      action,
      label,
      link,
      concerns: concerns.filter((id) => id && id.toString() !== user._id.toString())
    });
  } catch (err) {
    console.error('Activité non enregistrée :', err.message);
  }
};

module.exports = logActivity;
