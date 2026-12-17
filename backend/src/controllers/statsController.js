const User = require('../models/userModel');
const Profile = require('../models/profileModel');
const Hackathon = require('../models/hackathonModel');
const Team = require('../models/teamModel');
const Evaluation = require('../models/evaluationModel');
const handleError = require('../utils/handleError');

// GET /api/stats (admin) : chiffres clés pour le tableau de bord
const getStats = async (req, res) => {
  try {
    // Promise.all : toutes les requêtes partent en parallèle
    const [users, admins, hackathons, teams, evaluations, profiles] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'admin' }),
      Hackathon.find().select('title status participants startDate'),
      Team.countDocuments(),
      Evaluation.find().select('scores'),
      Profile.find().select('skills')
    ]);

    // Nombre de hackathons par statut : { a_venir: 2, en_cours: 1, termine: 0 }
    const byStatus = { a_venir: 0, en_cours: 0, termine: 0 };
    hackathons.forEach((h) => {
      byStatus[h.status] += 1;
    });

    // Note moyenne de toutes les évaluations (sur 40)
    const totals = evaluations.map((e) => e.scores.innovation + e.scores.technique + e.scores.design + e.scores.pitch);
    const averageScore = totals.length ? Math.round((totals.reduce((a, b) => a + b, 0) / totals.length) * 10) / 10 : 0;

    // Top 6 des compétences des membres (on compte chaque compétence)
    const counter = {};
    profiles.forEach((p) =>
      p.skills.forEach((skill) => {
        const key = skill.toLowerCase();
        counter[key] = (counter[key] || 0) + 1;
      })
    );
    const topSkills = Object.entries(counter)
      .map(([skill, count]) => ({ skill, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    // Hackathon le plus populaire (plus de participants)
    const mostPopular = [...hackathons].sort((a, b) => b.participants.length - a.participants.length)[0] || null;

    res.status(200).json({
      users,
      admins,
      hackathons: hackathons.length,
      teams,
      evaluations: evaluations.length,
      participations: hackathons.reduce((sum, h) => sum + h.participants.length, 0),
      averageScore,
      byStatus,
      topSkills,
      mostPopular: mostPopular
        ? { _id: mostPopular._id, title: mostPopular.title, participants: mostPopular.participants.length }
        : null
    });
  } catch (err) {
    handleError(res, err);
  }
};

module.exports = { getStats };
