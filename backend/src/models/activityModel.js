const mongoose = require('mongoose');

// Toutes les actions enregistrées dans le journal (clé technique -> utilisée par le front)
const ACTIONS = [
  'user.register',
  'user.role',
  'user.delete',
  'hackathon.create',
  'hackathon.update',
  'hackathon.delete',
  'hackathon.join',
  'hackathon.leave',
  'team.create',
  'team.join',
  'team.leave',
  'team.delete',
  'evaluation.create'
];

// MODÈLE 7 : Activité (journal d'audit, comme dans les vraies entreprises)
// Chaque ligne répond à : QUI a fait QUOI, et QUAND (timestamps)
const activitySchema = new mongoose.Schema(
  {
    // Qui a fait l'action
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, "L'auteur de l'action est obligatoire"]
    },
    // Copie du nom : le journal reste lisible même si le compte est supprimé plus tard
    actorName: {
      type: String,
      required: true
    },
    action: {
      type: String,
      required: true,
      enum: {
        values: ACTIONS,
        message: "{VALUE} n'est pas une action connue"
      }
    },
    // Phrase lisible : "a créé le hackathon « Hack IA Sousse »"
    label: {
      type: String,
      required: true,
      maxlength: 200
    },
    link: {
      type: String,
      default: ''
    },
    // Les autres utilisateurs concernés (ex : les membres d'une équipe notée)
    concerns: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ]
  },
  { timestamps: true }
);

// Index pour lire vite "mon historique" et le journal trié par date
activitySchema.index({ actor: 1, createdAt: -1 });
activitySchema.index({ concerns: 1, createdAt: -1 });
activitySchema.index({ createdAt: -1 });

const Activity = mongoose.model('Activity', activitySchema);

module.exports = Activity;
module.exports.ACTIONS = ACTIONS;
