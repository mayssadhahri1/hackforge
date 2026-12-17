const mongoose = require('mongoose');

// MODÈLE 6 : Notification (relation 1:N avec User)
// Un utilisateur reçoit plusieurs notifications, une notification appartient à un seul utilisateur
const notificationSchema = new mongoose.Schema(
  {
    // Le destinataire de la notification
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Le destinataire est obligatoire'],
      index: true
    },
    // Catégorie (sert à choisir l'icône dans l'interface)
    type: {
      type: String,
      enum: {
        values: ['reminder', 'team', 'evaluation', 'hackathon', 'system'],
        message: "{VALUE} n'est pas un type de notification autorisé"
      },
      default: 'system'
    },
    message: {
      type: String,
      required: [true, 'Le message est obligatoire'],
      trim: true,
      maxlength: [200, 'Le message ne doit pas dépasser 200 caractères']
    },
    // Page à ouvrir quand on clique sur la notification (ex : /hackathons/123)
    link: {
      type: String,
      default: ''
    },
    read: {
      type: Boolean,
      default: false
    },
    // Clé anti-doublon : un même rappel n'est jamais envoyé deux fois
    key: {
      type: String
    }
  },
  { timestamps: true }
);

// Index unique "sparse" : ne s'applique qu'aux notifications qui ont une clé
notificationSchema.index({ key: 1 }, { unique: true, sparse: true });

// Index TTL : MongoDB supprime tout seul les notifications de plus de 60 jours
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 24 * 60 * 60 });

module.exports = mongoose.model('Notification', notificationSchema);
