const Team = require('../models/teamModel');
const Hackathon = require('../models/hackathonModel');
const Profile = require('../models/profileModel');
const Evaluation = require('../models/evaluationModel');
const handleError = require('../utils/handleError');
const notify = require('../utils/notify');
const logActivity = require('../utils/logActivity');
const { cleanSkills } = require('./profileController');

// Petite fonction : l'utilisateur est-il inscrit à ce hackathon ?
const isParticipant = (hackathon, userId) => hackathon.participants.some((p) => p.toString() === userId.toString());

// Champs du projet que le chef (ou l'admin) peut modifier
const EDITABLE_FIELDS = ['name', 'projectTitle', 'projectDescription', 'repoUrl'];

// GET /api/teams?hackathon=<id> : équipes (d'un hackathon si précisé)
const getTeams = async (req, res) => {
  try {
    const filter = {};
    if (req.query.hackathon) filter.hackathon = req.query.hackathon;

    const teams = await Team.find(filter)
      .populate('members', 'name email')
      .populate('leader', 'name')
      .populate('hackathon', 'title status maxTeamSize')
      .sort({ createdAt: -1 });

    res.status(200).json(teams);
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/teams/:id : une équipe
const getTeamById = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('members', 'name email')
      .populate('leader', 'name email')
      .populate('hackathon', 'title status maxTeamSize');

    if (!team) {
      return res.status(404).json({ message: 'Équipe introuvable' });
    }
    res.status(200).json(team);
  } catch (err) {
    handleError(res, err);
  }
};

// POST /api/teams : créer une équipe (le créateur devient chef)
const createTeam = async (req, res) => {
  try {
    const { name, hackathonId, neededSkills } = req.body;
    if (!name || !hackathonId) {
      return res.status(400).json({ message: "Le nom de l'équipe et le hackathon sont obligatoires" });
    }

    const hackathon = await Hackathon.findById(hackathonId);
    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon introuvable' });
    }
    if (hackathon.status === 'termine') {
      return res.status(400).json({ message: 'Ce hackathon est terminé' });
    }
    if (!isParticipant(hackathon, req.user._id)) {
      return res.status(403).json({ message: "Inscrivez-vous d'abord au hackathon" });
    }

    // Un participant ne peut être que dans UNE équipe par hackathon
    const alreadyInTeam = await Team.findOne({ hackathon: hackathonId, members: req.user._id });
    if (alreadyInTeam) {
      return res.status(409).json({ message: "Vous faites déjà partie d'une équipe de ce hackathon" });
    }

    const data = { hackathon: hackathonId, leader: req.user._id, members: [req.user._id] };
    EDITABLE_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) data[field] = req.body[field];
    });
    if (neededSkills !== undefined) data.neededSkills = cleanSkills(neededSkills);

    const team = await Team.create(data);
    await logActivity(req.user, 'team.create', `a créé l'équipe « ${team.name} » (${hackathon.title})`, {
      link: `/hackathons/${hackathon._id}`
    });

    const populated = await team.populate([
      { path: 'members', select: 'name email' },
      { path: 'leader', select: 'name' }
    ]);
    res.status(201).json(populated);
  } catch (err) {
    handleError(res, err);
  }
};

// POST /api/teams/:id/join : rejoindre une équipe
const joinTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ message: 'Équipe introuvable' });
    }

    const hackathon = await Hackathon.findById(team.hackathon);
    if (hackathon.status === 'termine') {
      return res.status(400).json({ message: 'Ce hackathon est terminé' });
    }
    if (!isParticipant(hackathon, req.user._id)) {
      return res.status(403).json({ message: "Inscrivez-vous d'abord au hackathon" });
    }

    const alreadyInTeam = await Team.findOne({ hackathon: team.hackathon, members: req.user._id });
    if (alreadyInTeam) {
      return res.status(409).json({ message: "Vous faites déjà partie d'une équipe de ce hackathon" });
    }
    if (team.members.length >= hackathon.maxTeamSize) {
      return res.status(400).json({ message: 'Cette équipe est complète' });
    }

    // Les membres actuels sont prévenus de l'arrivée du nouveau
    const previousMembers = [...team.members];
    team.members.push(req.user._id);
    await team.save();

    const link = `/hackathons/${hackathon._id}`;
    await notify(previousMembers, {
      type: 'team',
      message: `👋 ${req.user.name} a rejoint ton équipe « ${team.name} »`,
      link
    });
    await logActivity(req.user, 'team.join', `a rejoint l'équipe « ${team.name} » (${hackathon.title})`, {
      link,
      concerns: previousMembers
    });

    const populated = await team.populate('members', 'name email');
    res.status(200).json({ message: "Vous avez rejoint l'équipe", team: populated });
  } catch (err) {
    handleError(res, err);
  }
};

// POST /api/teams/:id/leave : quitter une équipe
const leaveTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ message: 'Équipe introuvable' });
    }

    const userId = req.user._id.toString();
    if (!team.members.some((m) => m.toString() === userId)) {
      return res.status(400).json({ message: "Vous n'êtes pas membre de cette équipe" });
    }

    team.members = team.members.filter((m) => m.toString() !== userId);
    const link = `/hackathons/${team.hackathon}`;

    // Dernier membre parti : l'équipe (et ses évaluations) est supprimée
    if (team.members.length === 0) {
      await Evaluation.deleteMany({ team: team._id });
      await team.deleteOne();
      await logActivity(req.user, 'team.leave', `a quitté l'équipe « ${team.name} » (équipe supprimée)`, { link });
      return res.status(200).json({ message: 'Équipe supprimée (plus aucun membre)' });
    }

    // Si le chef part, le membre suivant devient chef
    const leaderLeft = team.leader.toString() === userId;
    if (leaderLeft) {
      team.leader = team.members[0];
    }

    await team.save();

    await notify(team.members, {
      type: 'team',
      message: `🚪 ${req.user.name} a quitté ton équipe « ${team.name} »`,
      link
    });
    if (leaderLeft) {
      await notify([team.leader], {
        type: 'team',
        message: `👑 Tu es maintenant chef de l'équipe « ${team.name} »`,
        link
      });
    }
    await logActivity(req.user, 'team.leave', `a quitté l'équipe « ${team.name} »`, {
      link,
      concerns: team.members
    });

    res.status(200).json({ message: "Vous avez quitté l'équipe" });
  } catch (err) {
    handleError(res, err);
  }
};

// PUT /api/teams/:id : modifier l'équipe / le projet (chef ou admin)
const updateTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ message: 'Équipe introuvable' });
    }

    const isLeader = team.leader.toString() === req.user._id.toString();
    if (!isLeader && req.user.role !== 'admin') {
      return res.status(403).json({ message: "Seul le chef d'équipe peut modifier l'équipe" });
    }

    EDITABLE_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) team[field] = req.body[field];
    });
    if (req.body.neededSkills !== undefined) team.neededSkills = cleanSkills(req.body.neededSkills);

    await team.save();
    const populated = await team.populate([
      { path: 'members', select: 'name email' },
      { path: 'leader', select: 'name' }
    ]);
    res.status(200).json(populated);
  } catch (err) {
    handleError(res, err);
  }
};

// DELETE /api/teams/:id : supprimer une équipe (chef ou admin)
const deleteTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ message: 'Équipe introuvable' });
    }

    const isLeader = team.leader.toString() === req.user._id.toString();
    if (!isLeader && req.user.role !== 'admin') {
      return res.status(403).json({ message: "Seul le chef d'équipe peut supprimer l'équipe" });
    }

    await Evaluation.deleteMany({ team: team._id });
    await team.deleteOne();

    // On prévient les autres membres (pas celui qui supprime)
    const others = team.members.filter((m) => m.toString() !== req.user._id.toString());
    const link = `/hackathons/${team.hackathon}`;
    await notify(others, { type: 'team', message: `🗑️ L'équipe « ${team.name} » a été supprimée`, link });
    await logActivity(req.user, 'team.delete', `a supprimé l'équipe « ${team.name} »`, { link, concerns: others });

    res.status(200).json({ message: 'Équipe supprimée avec succès', id: req.params.id });
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/teams/suggestions/:hackathonId : MATCHING
// Propose les équipes non complètes qui cherchent les compétences de l'utilisateur
const getSuggestions = async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.hackathonId);
    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon introuvable' });
    }

    const userId = req.user._id.toString();
    const profile = await Profile.findOne({ user: req.user._id });
    const mySkills = (profile ? profile.skills : []).map((s) => s.toLowerCase());

    const teams = await Team.find({ hackathon: hackathon._id }).populate('members', 'name').populate('leader', 'name');

    const suggestions = teams
      // 1. On garde les équipes qui ont encore de la place
      .filter((team) => team.members.length < hackathon.maxTeamSize)
      // 2. On enlève l'équipe dont l'utilisateur fait déjà partie
      .filter((team) => !team.members.some((m) => m._id.toString() === userId))
      // 3. On calcule un score de compatibilité en %
      .map((team) => {
        const needed = team.neededSkills.map((s) => s.toLowerCase());
        const matchingSkills = needed.filter((skill) => mySkills.includes(skill));
        const score = needed.length ? Math.round((matchingSkills.length / needed.length) * 100) : 0;
        return {
          team,
          matchingSkills,
          score,
          freeSpots: hackathon.maxTeamSize - team.members.length
        };
      })
      // 4. Les meilleures équipes en premier
      .sort((a, b) => b.score - a.score);

    res.status(200).json({ mySkills: profile ? profile.skills : [], suggestions });
  } catch (err) {
    handleError(res, err);
  }
};

module.exports = {
  getTeams,
  getTeamById,
  createTeam,
  joinTeam,
  leaveTeam,
  updateTeam,
  deleteTeam,
  getSuggestions
};
