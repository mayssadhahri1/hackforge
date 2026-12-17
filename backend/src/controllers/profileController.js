
const Profile = require('../models/profileModel');
const handleError = require('../utils/handleError');

// Transforme "React, Node , react" ou ["React","Node"] en liste propre sans doublons
const cleanSkills = (skills) => {
  const list = Array.isArray(skills) ? skills : String(skills).split(',');
  const trimmed = list.map((s) => String(s).trim()).filter((s) => s.length > 0);
  // new Set() mémorise les compétences déjà vues (sans tenir compte des majuscules)
  const unique = [];
  const seen = new Set();
  trimmed.forEach((skill) => {
    if (!seen.has(skill.toLowerCase())) {
      seen.add(skill.toLowerCase());
      unique.push(skill);
    }
  });
  return unique;
};

// GET /api/profiles/me : mon profil
const getMyProfile = async (req, res) => {
  try {
    const profile = await Profile.findOne({ user: req.user._id }).populate('user', 'name email role');
    if (!profile) {
      return res.status(404).json({ message: 'Profil introuvable' });
    }
    res.status(200).json(profile);
  } catch (err) {
    handleError(res, err);
  }
};

// PUT /api/profiles/me : modifier mon profil
const updateMyProfile = async (req, res) => {
  try {
    const profile = await Profile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ message: 'Profil introuvable' });
    }

    const { bio, skills, githubUsername, phone, level } = req.body;

    // On ne modifie que les champs envoyés par le client
    if (bio !== undefined) profile.bio = bio;
    if (skills !== undefined) profile.skills = cleanSkills(skills);
    if (githubUsername !== undefined) profile.githubUsername = githubUsername;
    if (phone !== undefined) profile.phone = phone;
    if (level !== undefined) profile.level = level;

    await profile.save(); // save() exécute les validations du schéma
    const populated = await profile.populate('user', 'name email role');
    res.status(200).json(populated);
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/profiles/user/:userId : profil public d'un participant
const getProfileByUser = async (req, res) => {
  try {
    const profile = await Profile.findOne({ user: req.params.userId }).populate('user', 'name email');
    if (!profile) {
      return res.status(404).json({ message: 'Profil introuvable' });
    }
    res.status(200).json(profile);
  } catch (err) {
    handleError(res, err);
  }
};

module.exports = { getMyProfile, updateMyProfile, getProfileByUser, cleanSkills };