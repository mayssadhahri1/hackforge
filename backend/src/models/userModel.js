const mongoose = require('mongoose');

// MODÈLE 1 : Utilisateur (compte de connexion)
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Le nom est obligatoire'],
      trim: true,
      minlength: [2, 'Le nom doit contenir au moins 2 caractères'],
      maxlength: [60, 'Le nom ne doit pas dépasser 60 caractères']
    },
    email: {
      type: String,
      required: [true, "L'email est obligatoire"],
      unique: true, // deux comptes ne peuvent pas avoir le même email
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Format d'email invalide"]
    },
    // On stocke uniquement le HASH bcrypt (jamais le mot de passe en clair)
    password: {
      type: String,
      required: [true, 'Le mot de passe est obligatoire']
    },
    // Rôles demandés par le cahier des charges : Admin et Utilisateur
    role: {
      type: String,
      enum: {
        values: ['user', 'admin'],
        message: "{VALUE} n'est pas un rôle autorisé"
      },
      default: 'user'
    }
  },
  { timestamps: true } // ajoute createdAt et updatedAt automatiquement
);

module.exports = mongoose.model('User', userSchema);
