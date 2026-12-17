const mongoose = require('mongoose');

// MODÈLE 2 : Profil (relation 1:1 avec User)
// Chaque utilisateur possède exactement UN profil
const profileSchema = new mongoose.Schema(
  {
    // Référence vers l'utilisateur ; unique: true garantit la relation 1:1
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, "L'utilisateur du profil est obligatoire"],
      unique: true
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [300, 'La bio ne doit pas dépasser 300 caractères'],
      default: ''
    },
    // Compétences du participant (utilisées par le matching d'équipes)
    skills: {
      type: [String],
      default: []
    },
    githubUsername: {
      type: String,
      trim: true,
      match: [/^[a-zA-Z0-9-]{1,39}$/, "Nom d'utilisateur GitHub invalide"]
    },
    phone: {
      type: String,
      trim: true,
      match: [/^\d{8}$/, 'Le téléphone doit contenir 8 chiffres']
    },
    level: {
      type: String,
      enum: {
        values: ['debutant', 'intermediaire', 'avance'],
        message: "{VALUE} n'est pas un niveau autorisé"
      },
      default: 'debutant'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Profile', profileSchema);
