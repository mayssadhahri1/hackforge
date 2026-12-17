
const mongoose = require('mongoose');

// Règle réutilisée pour chaque note : un nombre obligatoire entre 0 et 10
const noteRule = (label) => ({
  type: Number,
  required: [true, `La note "${label}" est obligatoire`],
  min: [0, `La note "${label}" doit être entre 0 et 10`],
  max: [10, `La note "${label}" doit être entre 0 et 10`]
});

// MODÈLE 5 : Évaluation (interaction)
// Un juge (admin) note une équipe sur 4 critères et laisse un commentaire
const evaluationSchema = new mongoose.Schema(
  {
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: [true, "L'équipe évaluée est obligatoire"]
    },
    // Copie du hackathon de l'équipe : permet de calculer le classement plus vite
    hackathon: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hackathon',
      required: true
    },
    judge: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    scores: {
      innovation: noteRule('innovation'),
      technique: noteRule('technique'),
      design: noteRule('design'),
      pitch: noteRule('pitch')
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [500, 'Le commentaire ne doit pas dépasser 500 caractères'],
      default: ''
    }
  },
  { timestamps: true }
);

// Un juge ne peut évaluer la même équipe qu'une seule fois
evaluationSchema.index({ team: 1, judge: 1 }, { unique: true });

module.exports = mongoose.model('Evaluation', evaluationSchema);