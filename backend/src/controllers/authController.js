const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const Profile = require('../models/profileModel');
const handleError = require('../utils/handleError');
const logActivity = require('../utils/logActivity');

// Fabrique un jeton JWT valable 1 jour contenant l'id et le rôle
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '1d' });
};

// Données publiques de l'utilisateur renvoyées au front (jamais le mot de passe)
const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role
});

// POST /api/auth/register : inscription
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Nom, email et mot de passe sont obligatoires' });
    }
    // On vérifie la longueur AVANT de hacher (après, le hash fait toujours 60 caractères)
    if (password.length < 6) {
      return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 6 caractères' });
    }

    const userExists = await User.findOne({ email: email.toLowerCase().trim() });
    if (userExists) {
      return res.status(409).json({ message: 'Cet email est déjà utilisé' });
    }

    // Hachage sécurisé avec un sel aléatoire (facteur de coût = 10)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Sécurité : on force toujours le rôle "user" à l'inscription publique
    const user = await User.create({ name, email, password: hashedPassword, role: 'user' });

    // Relation 1:1 : on crée automatiquement le profil vide de l'utilisateur
    await Profile.create({ user: user._id });
    await logActivity(user, 'user.register', 'a créé son compte HackForge', { link: `/members/${user._id}` });

    res.status(201).json({
      token: generateToken(user._id, user.role),
      user: publicUser(user)
    });
  } catch (err) {
    handleError(res, err);
  }
};

// POST /api/auth/login : connexion
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email et mot de passe sont obligatoires' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    // Même message dans les deux cas : on ne révèle pas si l'email existe
    if (!user) {
      return res.status(401).json({ message: 'Identifiants invalides' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Identifiants invalides' });
    }

    res.status(200).json({
      token: generateToken(user._id, user.role),
      user: publicUser(user)
    });
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/auth/me : utilisateur connecté + son profil
const getMe = async (req, res) => {
  try {
    // req.user a été injecté par le middleware protect
    const profile = await Profile.findOne({ user: req.user._id });
    res.status(200).json({ user: req.user, profile });
  } catch (err) {
    handleError(res, err);
  }
};

// PUT /api/auth/update-password : changer son mot de passe
const updatePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: 'Ancien et nouveau mot de passe obligatoires' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Le nouveau mot de passe doit contenir au moins 6 caractères' });
    }

    // On relit l'utilisateur AVEC son mot de passe (req.user ne l'a pas)
    const user = await User.findById(req.user._id);
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Ancien mot de passe incorrect' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.status(200).json({ message: 'Mot de passe modifié avec succès' });
  } catch (err) {
    handleError(res, err);
  }
};

module.exports = { registerUser, loginUser, getMe, updatePassword };
