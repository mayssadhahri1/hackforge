const Evaluation = require('../models/evaluationModel');
const Team = require('../models/teamModel');
const handleError = require('../utils/handleError');

const CRITERIA = ['innovation', 'technique', 'design', 'pitch'];

// GET /api/evaluations?team=<id> ou ?hackathon=<id> : liste des évaluations
const getEvaluations = async (req, res) => {
  try {
    const filter = {};
    if (req.query.team) filter.team = req.query.team;
    if (req.query.hackathon) filter.hackathon = req.query.hackathon;

    const evaluations = await Evaluation.find(filter)
      .populate('team', 'name projectTitle')
      .populate('judge', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json(evaluations);
  } catch (err) {
    handleError(res, err);
  }
};

// POST /api/evaluations : noter une équipe (admin = jury)
const createEvaluation = async (req, res) => {
  try {
    const { teamId, scores, comment } = req.body;
    if (!teamId || !scores) {
      return res.status(400).json({ message: "L'équipe et les notes sont obligatoires" });
    }

    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({ message: 'Équipe introuvable' });
    }

    // Un juge ne peut noter la même équipe qu'une fois
    const existing = await Evaluation.findOne({ team: teamId, judge: req.user._id });
    if (existing) {
      return res.status(409).json({ message: 'Vous avez déjà évalué cette équipe' });
    }

    const evaluation = await Evaluation.create({
      team: teamId,
      hackathon: team.hackathon, // copié depuis l'équipe
      judge: req.user._id, // le juge vient du token
      scores,
      comment
    });

    const populated = await evaluation.populate([
      { path: 'team', select: 'name projectTitle' },
      { path: 'judge', select: 'name' }
    ]);
    res.status(201).json(populated);
  } catch (err) {
    handleError(res, err);
  }
};

// PUT /api/evaluations/:id : modifier une évaluation (son juge ou un admin)
const updateEvaluation = async (req, res) => {
  try {
    const evaluation = await Evaluation.findById(req.params.id);
    if (!evaluation) {
      return res.status(404).json({ message: 'Évaluation introuvable' });
    }

    const isJudge = evaluation.judge.toString() === req.user._id.toString();
    if (!isJudge && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Vous ne pouvez modifier que vos évaluations' });
    }

    // On met à jour seulement les notes envoyées
    const newScores = req.body.scores || {};
    CRITERIA.forEach((criterion) => {
      if (newScores[criterion] !== undefined) evaluation.scores[criterion] = newScores[criterion];
    });
    if (req.body.comment !== undefined) evaluation.comment = req.body.comment;

    await evaluation.save();
    const populated = await evaluation.populate([
      { path: 'team', select: 'name projectTitle' },
      { path: 'judge', select: 'name' }
    ]);
    res.status(200).json(populated);
  } catch (err) {
    handleError(res, err);
  }
};

// DELETE /api/evaluations/:id : supprimer une évaluation (admin)
const deleteEvaluation = async (req, res) => {
  try {
    const evaluation = await Evaluation.findById(req.params.id);
    if (!evaluation) {
      return res.status(404).json({ message: 'Évaluation introuvable' });
    }

    await evaluation.deleteOne();
    res.status(200).json({ message: 'Évaluation supprimée avec succès', id: req.params.id });
  } catch (err) {
    handleError(res, err);
  }
};

module.exports = { getEvaluations, createEvaluation, updateEvaluation, deleteEvaluation };