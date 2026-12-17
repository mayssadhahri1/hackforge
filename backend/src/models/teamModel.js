const mongoose = require('mongoose');

// MODÈLE 4 : Équipe (relation 1:N avec Hackathon)
// Un hackathon possède plusieurs équipes, une équipe appartient à un seul hackathon
const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Le nom de l'équipe est obligatoire"],
      trim: true,
      minlength: [2, 'Le nom doit contenir au moins 2 caractères'],
      maxlength: [50, 'Le nom ne doit pas dépasser 50 caractères']
    },
    // RELATION 1:N : chaque équipe pointe vers SON hackathon
    hackathon: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hackathon',
      required: [true, 'Le hackathon est obligatoire']
    },
    // Le chef d'équipe (celui qui l'a créée)
    leader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    // Les membres de l'équipe
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    projectTitle: {
      type: String,
      trim: true,
      maxlength: [100, 'Le titre du projet ne doit pas dépasser 100 caractères'],
      default: ''
    },
    projectDescription: {
      type: String,
      trim: true,
      maxlength: [1000, 'La description ne doit pas dépasser 1000 caractères'],
      default: ''
    },
    repoUrl: {
      type: String,
      trim: true,
      match: [
        /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/,
        'Le lien doit être un dépôt GitHub (https://github.com/utilisateur/projet)'
      ]
    },
    // Compétences recherchées par l'équipe (utilisées par le matching)
    neededSkills: {
      type: [String],
      default: []
    }
  },
  { timestamps: true }
);

// Index unique : deux équipes du MÊME hackathon ne peuvent pas avoir le même nom
teamSchema.index({ hackathon: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Team', teamSchema);
