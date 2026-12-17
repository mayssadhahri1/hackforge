
const mongoose = require('mongoose');

// MODÈLE 3 : Hackathon (entité métier)
// Contient la relation MANY-TO-MANY (N:N) avec User via "participants" :
// un hackathon a plusieurs participants, et un utilisateur participe à plusieurs hackathons
const hackathonSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Le titre est obligatoire'],
      trim: true,
      minlength: [3, 'Le titre doit contenir au moins 3 caractères'],
      maxlength: [100, 'Le titre ne doit pas dépasser 100 caractères']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'La description ne doit pas dépasser 2000 caractères'],
      default: ''
    },
    theme: {
      type: String,
      required: [true, 'Le thème est obligatoire'],
      trim: true
    },
    location: {
      type: String,
      trim: true,
      default: 'En ligne'
    },
    startDate: {
      type: Date,
      required: [true, 'La date de début est obligatoire']
    },
    endDate: {
      type: Date,
      required: [true, 'La date de fin est obligatoire'],
      // Validateur personnalisé : la fin doit être après le début
      validate: {
        validator: function (value) {
          return !this.startDate || value > this.startDate;
        },
        message: 'La date de fin doit être après la date de début'
      }
    },
    maxTeamSize: {
      type: Number,
      default: 4,
      min: [2, 'Une équipe doit pouvoir avoir au moins 2 membres'],
      max: [6, 'Une équipe ne peut pas dépasser 6 membres']
    },
    status: {
      type: String,
      enum: {
        values: ['a_venir', 'en_cours', 'termine'],
        message: "{VALUE} n'est pas un statut autorisé"
      },
      default: 'a_venir'
    },
    // RELATION N:N : tableau d'ObjectId qui référencent des utilisateurs
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    // L'admin qui a créé le hackathon
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Hackathon', hackathonSchema);