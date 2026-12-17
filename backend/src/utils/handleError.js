// Fonction utilitaire : transforme une erreur en réponse HTTP claire
// (évite de répéter le même bloc catch dans tous les contrôleurs)
const handleError = (res, err) => {
  // 1. Identifiant MongoDB mal formé (ex : /api/teams/abc) -> 400
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Identifiant invalide (ObjectId attendu)' });
  }

  // 2. Règle du schéma Mongoose non respectée (required, min, match, enum...) -> 400
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(' | ') });
  }

  // 3. Doublon sur un champ unique (ex : email déjà utilisé) -> 409
  if (err.code === 11000) {
    return res.status(409).json({ message: 'Cette valeur existe déjà (doublon)' });
  }

  // 4. Toute autre erreur imprévue -> 500
  console.error('Erreur serveur :', err);
  return res.status(500).json({ message: 'Erreur interne du serveur' });
};

module.exports = handleError;
