const mongoose = require('mongoose');

// Fonction asynchrone qui connecte l'API à MongoDB Atlas
async function connectDB(uri) {
  // Si le lien de connexion manque dans .env, on arrête tout de suite
  if (!uri) {
    throw new Error('MONGODB_URI est absent du fichier .env');
  }

  // await : on attend que la connexion soit établie (opération réseau)
  await mongoose.connect(uri, {
    autoIndex: true // crée automatiquement les index (ex : email unique)
  });

  console.log('✅ Connexion à MongoDB Atlas réussie !');
}

// On exporte la fonction pour l'utiliser dans server.js
module.exports = connectDB;
