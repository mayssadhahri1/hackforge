
const Hackathon = require('../models/hackathonModel');
const Team = require('../models/teamModel');
const Evaluation = require('../models/evaluationModel');
const handleError = require('../utils/handleError');

// Champs qu'un admin a le droit de modifier
const EDITABLE_FIELDS = ['title', 'description', 'theme', 'location', 'startDate', 'endDate', 'maxTeamSize', 'status'];

// Protège la recherche : les caractères spéciaux sont lus comme du texte normal
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/hackathons?status=en_cours&search=ia&page=1&limit=6 : liste paginée
const getAllHackathons = async (req, res) => {
  try {
    const { status, search } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

    // On construit le filtre selon les paramètres reçus
    const filter = {};
    if (status) filter.status = status;
    if (search) filter.title = { $regex: escapeRegex(search), $options: 'i' };

    // Promise.all : les 2 requêtes partent en parallèle
    const [hackathons, total] = await Promise.all([
      Hackathon.find(filter)
        .populate('createdBy', 'name')
        .sort({ startDate: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Hackathon.countDocuments(filter)
    ]);

    res.status(200).json({ total, page, pages: Math.ceil(total / limit), hackathons });
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/hackathons/:id : un hackathon avec ses participants (populate N:N)
const getHackathonById = async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id)
      .populate('participants', 'name email')
      .populate('createdBy', 'name email');

    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon introuvable' });
    }
    res.status(200).json(hackathon);
  } catch (err) {
    handleError(res, err);
  }
};

// POST /api/hackathons : créer un hackathon (admin)
const createHackathon = async (req, res) => {
  try {
    const { title, theme, startDate, endDate } = req.body;
    if (!title || !theme || !startDate || !endDate) {
      return res.status(400).json({ message: 'Titre, thème, date de début et date de fin sont obligatoires' });
    }

    const data = {};
    EDITABLE_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) data[field] = req.body[field];
    });

    // Le créateur vient du token vérifié, jamais du body
    const hackathon = await Hackathon.create({ ...data, createdBy: req.user._id });
    res.status(201).json(hackathon);
  } catch (err) {
    handleError(res, err);
  }
};

// PUT /api/hackathons/:id : modifier un hackathon (admin)
const updateHackathon = async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon introuvable' });
    }

    EDITABLE_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) hackathon[field] = req.body[field];
    });

    await hackathon.save();
    const populated = await hackathon.populate('participants', 'name email');
    res.status(200).json(populated);
  } catch (err) {
    handleError(res, err);
  }
};

// DELETE /api/hackathons/:id : supprimer un hackathon et tout ce qui en dépend (admin)
const deleteHackathon = async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon introuvable' });
    }

    // Suppression en cascade : évaluations puis équipes de ce hackathon
    await Evaluation.deleteMany({ hackathon: hackathon._id });
    await Team.deleteMany({ hackathon: hackathon._id });
    await hackathon.deleteOne();

    res.status(200).json({ message: 'Hackathon supprimé avec succès', id: req.params.id });
  } catch (err) {
    handleError(res, err);
  }
};

// POST /api/hackathons/:id/join : s'inscrire à un hackathon (relation N:N)
const joinHackathon = async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon introuvable' });
    }
    if (hackathon.status === 'termine') {
      return res.status(400).json({ message: 'Ce hackathon est terminé' });
    }

    const userId = req.user._id.toString();
    const alreadyIn = hackathon.participants.some((p) => p.toString() === userId);
    if (alreadyIn) {
      return res.status(409).json({ message: 'Vous êtes déjà inscrit à ce hackathon' });
    }

    hackathon.participants.push(req.user._id);
    await hackathon.save();

    const populated = await hackathon.populate('participants', 'name email');
    res.status(200).json({ message: 'Inscription réussie', hackathon: populated });
  } catch (err) {
    handleError(res, err);
  }
};

// POST /api/hackathons/:id/leave : se désinscrire d'un hackathon
const leaveHackathon = async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon introuvable' });
    }

    const userId = req.user._id.toString();
    const isIn = hackathon.participants.some((p) => p.toString() === userId);
    if (!isIn) {
      return res.status(400).json({ message: "Vous n'êtes pas inscrit à ce hackathon" });
    }

    // Un chef d'équipe doit d'abord quitter ou supprimer son équipe
    const leadsTeam = await Team.findOne({ hackathon: hackathon._id, leader: req.user._id });
    if (leadsTeam) {
      return res.status(400).json({ message: "Quittez d'abord votre équipe (vous en êtes le chef)" });
    }

    // On retire l'utilisateur des équipes de ce hackathon, puis des participants
    await Team.updateMany({ hackathon: hackathon._id }, { $pull: { members: req.user._id } });
    hackathon.participants = hackathon.participants.filter((p) => p.toString() !== userId);
    await hackathon.save();

    res.status(200).json({ message: 'Désinscription réussie' });
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/hackathons/:id/leaderboard : classement des équipes selon les notes du jury
const getLeaderboard = async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon introuvable' });
    }

    const teams = await Team.find({ hackathon: hackathon._id }).populate('members', 'name');
    const evaluations = await Evaluation.find({ hackathon: hackathon._id });

    const leaderboard = teams
      .map((team) => {
        // Les évaluations de CETTE équipe
        const teamEvals = evaluations.filter((e) => e.team.toString() === team._id.toString());
        // Total d'une évaluation = somme des 4 notes (sur 40)
        const totals = teamEvals.map(
          (e) => e.scores.innovation + e.scores.technique + e.scores.design + e.scores.pitch
        );
        const average = totals.length ? totals.reduce((sum, t) => sum + t, 0) / totals.length : 0;

        return {
          teamId: team._id,
          name: team.name,
          projectTitle: team.projectTitle,
          members: team.members,
          evaluationsCount: totals.length,
          averageScore: Math.round(average * 10) / 10 // arrondi à 1 décimale
        };
      })
      .sort((a, b) => b.averageScore - a.averageScore)
      .map((row, index) => ({ rank: index + 1, ...row }));

    res.status(200).json({ hackathon: { _id: hackathon._id, title: hackathon.title }, leaderboard });
  } catch (err) {
    handleError(res, err);
  }
};

module.exports = {
  getAllHackathons,
  getHackathonById,
  createHackathon,
  updateHackathon,
  deleteHackathon,
  joinHackathon,
  leaveHackathon,
  getLeaderboard
};