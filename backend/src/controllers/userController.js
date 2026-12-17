const User = require('../models/userModel');
const Profile = require('../models/profileModel');
const Hackathon = require('../models/hackathonModel');
const Team = require('../models/teamModel');
const Evaluation = require('../models/evaluationModel');
const Notification = require('../models/notificationModel');
const notify = require('../utils/notify');
const logActivity = require('../utils/logActivity');
const handleError = require('../utils/handleError');

// GET /api/users : liste de tous les utilisateurs (admin)
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.status(200).json(users);
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/users/:id : un utilisateur (admin)
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable' });
    }
    res.status(200).json(user);
  } catch (err) {
    handleError(res, err);
  }
};

// PUT /api/users/:id/role : changer le rôle d'un utilisateur (admin)
const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Rôle invalide (user ou admin)' });
    }
    // Un admin ne peut pas changer son propre rôle (évite de perdre l'accès admin)
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'Vous ne pouvez pas modifier votre propre rôle' });
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable' });
    }

    user.role = role;
    await user.save();

    const roleLabel = role === 'admin' ? 'Administrateur' : 'Membre';
    await notify([user._id], { type: 'system', message: `🛡️ Ton rôle est maintenant : ${roleLabel}` });
    await logActivity(req.user, 'user.role', `a changé le rôle de ${user.name} en ${roleLabel}`, {
      concerns: [user._id]
    });

    res.status(200).json(user);
  } catch (err) {
    handleError(res, err);
  }
};

// DELETE /api/users/:id : supprimer un utilisateur (admin)
const deleteUser = async (req, res) => {
  try {
    const userId = req.params.id;

    if (userId === req.user._id.toString()) {
      return res.status(400).json({ message: 'Vous ne pouvez pas supprimer votre propre compte' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable' });
    }

    // Intégrité : on refuse de supprimer un chef d'équipe (comme l'exercice 1 de la S3)
    const leadsTeam = await Team.findOne({ leader: userId });
    if (leadsTeam) {
      return res.status(400).json({ message: "Impossible de supprimer un chef d'équipe" });
    }

    // Nettoyage de toutes les données liées à cet utilisateur
    await Profile.deleteOne({ user: userId });
    await Hackathon.updateMany({}, { $pull: { participants: userId } });
    await Team.updateMany({}, { $pull: { members: userId } });
    await Evaluation.deleteMany({ judge: userId });
    await Notification.deleteMany({ user: userId });
    await user.deleteOne();
    // Le journal d'audit est conservé (on garde la trace de ses actions)
    await logActivity(req.user, 'user.delete', `a supprimé le compte de ${user.name}`);

    res.status(200).json({ message: 'Utilisateur supprimé avec succès', id: userId });
  } catch (err) {
    handleError(res, err);
  }
};

module.exports = { getAllUsers, getUserById, updateUserRole, deleteUser };
