
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

// 1. Middleware sentinelle "protect" : vérifie le jeton JWT (Bearer <token>)
const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  // Pas d'en-tête Authorization, ou il ne commence pas par "Bearer " -> 401
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Non autorisé, aucun token fourni' });
  }

  try {
    // On récupère le token après le mot "Bearer"
    const token = authHeader.split(' ')[1];

    // Vérification de la signature avec la clé secrète
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // On attache l'utilisateur à la requête (sans le mot de passe)
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) {
      return res.status(401).json({ message: 'Non autorisé, utilisateur introuvable' });
    }

    // Tout est bon : on passe au contrôleur suivant
    return next();
  } catch (err) {
    // Cas particulier : le token a dépassé sa durée de validité
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Votre session a expiré, veuillez vous reconnecter' });
    }
    return res.status(401).json({ message: 'Non autorisé, token invalide' });
  }
};

// 2. Contrôle d'accès par rôle (RBAC) : réservé aux administrateurs
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  return res.status(403).json({ message: 'Accès refusé : droits administrateur requis' });
};

module.exports = { protect, adminOnly };