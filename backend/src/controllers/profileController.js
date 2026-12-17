const mongoose = require('mongoose');
const Profile = require('../models/profileModel');
const User = require('../models/userModel');
const Hackathon = require('../models/hackathonModel');
const Team = require('../models/teamModel');
const Evaluation = require('../models/evaluationModel');
const handleError = require('../utils/handleError');

// Transforme "React, Node , react" ou ["React","Node"] en liste propre sans doublons
const cleanSkills = (skills) => {
  const list = Array.isArray(skills) ? skills : String(skills).split(',');
  const trimmed = list.map((s) => String(s).trim()).filter((s) => s.length > 0);
  // new Set() supprime les doublons (sans tenir compte des majuscules)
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

// Les badges : une règle (fonction) par badge.
// Ils sont CALCULÉS à partir des données à chaque lecture (jamais stockés à la main) :
// impossible d'avoir un badge "faux" ou oublié.
const BADGES = [
  {
    key: 'first',
    icon: '🚀',
    label: 'Premier pas',
    description: 'Participer à un premier hackathon',
    rule: (s) => s.hackathons >= 1
  },
  {
    key: 'leader',
    icon: '👑',
    label: 'Leader',
    description: 'Créer et diriger une équipe',
    rule: (s) => s.ledTeams >= 1
  },
  {
    key: 'veteran',
    icon: '🔥',
    label: 'Vétéran',
    description: 'Participer à 3 hackathons',
    rule: (s) => s.hackathons >= 3
  },
  {
    key: 'perfect',
    icon: '⭐',
    label: 'Note parfaite',
    description: 'Obtenir une moyenne de 36/40 ou plus',
    rule: (s) => s.bestScore >= 36
  },
  {
    key: 'winner',
    icon: '🥇',
    label: 'Vainqueur',
    description: 'Finir 1er du classement d’un hackathon terminé',
    rule: (s) => s.wins >= 1
  },
  {
    key: 'complete',
    icon: '🧩',
    label: 'Profil complet',
    description: 'Renseigner bio, compétences et GitHub',
    rule: (s) => s.profileComplete
  }
];

// GET /api/profiles/portfolio/:userId : portfolio public d'un membre (projets, stats, badges)
const getPortfolio = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    const user = await User.findById(userId).select('name role createdAt');
    if (!user) {
      return res.status(404).json({ message: 'Membre introuvable' });
    }

    // Requêtes en parallèle : profil, nombre de hackathons, équipes du membre
    const [profile, hackathonsCount, teams] = await Promise.all([
      Profile.findOne({ user: userId }),
      Hackathon.countDocuments({ participants: userId }),
      Team.find({ members: userId }).populate('hackathon', 'title status startDate')
    ]);

    // AGRÉGATION MongoDB : moyenne /40 de CHAQUE équipe, pour les hackathons du membre
    const hackathonIds = teams.filter((t) => t.hackathon).map((t) => t.hackathon._id);
    const averages = await Evaluation.aggregate([
      { $match: { hackathon: { $in: hackathonIds } } },
      {
        $group: {
          _id: { hackathon: '$hackathon', team: '$team' },
          average: {
            $avg: { $add: ['$scores.innovation', '$scores.technique', '$scores.design', '$scores.pitch'] }
          }
        }
      }
    ]);

    // Projets du membre + son rang dans chaque hackathon
    let wins = 0;
    let bestScore = 0;
    const projects = teams
      .filter((t) => t.hackathon)
      .map((team) => {
        const sameHackathon = averages
          .filter((a) => a._id.hackathon.toString() === team.hackathon._id.toString())
          .sort((a, b) => b.average - a.average);
        const index = sameHackathon.findIndex((a) => a._id.team.toString() === team._id.toString());
        const average = index >= 0 ? Math.round(sameHackathon[index].average * 10) / 10 : null;
        const rank = index >= 0 ? index + 1 : null;

        if (average !== null) bestScore = Math.max(bestScore, average);
        if (rank === 1 && team.hackathon.status === 'termine') wins += 1;

        return {
          teamId: team._id,
          teamName: team.name,
          projectTitle: team.projectTitle,
          projectDescription: team.projectDescription,
          repoUrl: team.repoUrl,
          isLeader: team.leader.toString() === userId,
          hackathon: team.hackathon,
          average,
          rank
        };
      })
      .sort((a, b) => new Date(b.hackathon.startDate) - new Date(a.hackathon.startDate));

    const stats = {
      hackathons: hackathonsCount,
      teams: teams.length,
      ledTeams: projects.filter((p) => p.isLeader).length,
      bestScore,
      wins,
      profileComplete: Boolean(profile && profile.bio && profile.skills.length > 0 && profile.githubUsername)
    };

    // On applique chaque règle : unlocked = true / false
    const badges = BADGES.map(({ rule, ...badge }) => ({ ...badge, unlocked: rule(stats) }));

    res.status(200).json({
      user,
      // Données publiques seulement : pas d'email ni de téléphone
      profile: profile
        ? { bio: profile.bio, skills: profile.skills, level: profile.level, githubUsername: profile.githubUsername }
        : null,
      stats,
      badges,
      projects
    });
  } catch (err) {
    handleError(res, err);
  }
};

module.exports = { getMyProfile, updateMyProfile, getProfileByUser, getPortfolio, cleanSkills };
