const Hackathon = require('../models/hackathonModel');
const Team = require('../models/teamModel');
const Evaluation = require('../models/evaluationModel');
const User = require('../models/userModel');
const handleError = require('../utils/handleError');
const notify = require('../utils/notify');
const logActivity = require('../utils/logActivity');

// Libellés lisibles des statuts (pour les notifications)
const STATUS_LABELS = { a_venir: 'À venir', en_cours: 'En cours', termine: 'Terminé' };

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

    // On prévient tous les membres (rôle user) qu'un nouveau hackathon est ouvert
    const members = await User.find({ role: 'user' }).select('_id');
    await notify(
      members.map((m) => m._id),
      {
        type: 'hackathon',
        message: `🆕 Nouveau hackathon : « ${hackathon.title} ». Les inscriptions sont ouvertes !`,
        link: `/hackathons/${hackathon._id}`
      }
    );
    await logActivity(req.user, 'hackathon.create', `a créé le hackathon « ${hackathon.title} »`, {
      link: `/hackathons/${hackathon._id}`
    });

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

    // On garde les anciennes valeurs pour savoir ce qui a changé
    const oldStatus = hackathon.status;
    const oldDates = `${hackathon.startDate?.getTime()}-${hackathon.endDate?.getTime()}`;

    EDITABLE_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) hackathon[field] = req.body[field];
    });

    await hackathon.save();

    // Notifications intelligentes : seulement si le statut ou les dates ont changé
    const link = `/hackathons/${hackathon._id}`;
    if (hackathon.status !== oldStatus) {
      await notify(hackathon.participants, {
        type: 'hackathon',
        message: `🚦 « ${hackathon.title} » est maintenant : ${STATUS_LABELS[hackathon.status]}`,
        link
      });
    }
    if (`${hackathon.startDate.getTime()}-${hackathon.endDate.getTime()}` !== oldDates) {
      await notify(hackathon.participants, {
        type: 'hackathon',
        message: `📅 Les dates de « ${hackathon.title} » ont changé. Vérifiez le calendrier !`,
        link
      });
    }
    await logActivity(req.user, 'hackathon.update', `a modifié le hackathon « ${hackathon.title} »`, { link });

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

    await notify(hackathon.participants, {
      type: 'hackathon',
      message: `❌ Le hackathon « ${hackathon.title} » a été annulé`
    });
    await logActivity(req.user, 'hackathon.delete', `a supprimé le hackathon « ${hackathon.title} »`);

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

    await logActivity(req.user, 'hackathon.join', `s'est inscrit(e) au hackathon « ${hackathon.title} »`, {
      link: `/hackathons/${hackathon._id}`
    });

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

    await logActivity(req.user, 'hackathon.leave', `s'est désinscrit(e) du hackathon « ${hackathon.title} »`, {
      link: `/hackathons/${hackathon._id}`
    });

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

// GET /api/hackathons/calendar?from=2027-03-01&to=2027-03-31 : hackathons d'une période (calendrier)
const getCalendar = async (req, res) => {
  try {
    const from = new Date(req.query.from);
    const to = new Date(req.query.to);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
      return res.status(400).json({ message: 'Période invalide (paramètres from et to au format AAAA-MM-JJ)' });
    }

    // Un hackathon est visible s'il CHEVAUCHE la période : il commence avant la fin
    // de la période ET il se termine après son début
    const hackathons = await Hackathon.find({ startDate: { $lte: to }, endDate: { $gte: from } })
      .select('title theme status startDate endDate location participants')
      .sort({ startDate: 1 });

    // On renvoie le nombre de participants, pas la liste (données plus légères)
    res.status(200).json(
      hackathons.map((h) => ({
        _id: h._id,
        title: h.title,
        theme: h.theme,
        status: h.status,
        startDate: h.startDate,
        endDate: h.endDate,
        location: h.location,
        participantsCount: h.participants.length
      }))
    );
  } catch (err) {
    handleError(res, err);
  }
};

// ===== Fichier .ics (norme iCalendar RFC 5545), lisible par Google Agenda, Outlook, Apple =====

// Date au format iCalendar "20270301" (journée entière)
const toIcsDay = (date) => date.toISOString().slice(0, 10).replace(/-/g, '');

// Les caractères spéciaux doivent être échappés dans un fichier .ics
const escapeIcs = (text = '') =>
  String(text).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// La norme impose des lignes de 75 octets max : les lignes longues sont "pliées"
// (on continue sur la ligne suivante qui commence par un espace)
const foldLine = (line) => {
  const parts = [];
  let current = '';
  for (const char of line) {
    if (Buffer.byteLength(current + char) > 74) {
      parts.push(current);
      current = ' ' + char;
    } else {
      current += char;
    }
  }
  parts.push(current);
  return parts.join('\r\n');
};

// GET /api/hackathons/:id/ics : télécharger l'événement pour l'ajouter à son agenda
const downloadIcs = async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);
    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon introuvable' });
    }

    // Dans un .ics, la date de fin d'un événement "journée entière" est EXCLUE : on ajoute 1 jour
    const endExclusive = new Date(hackathon.endDate.getTime() + 24 * 60 * 60 * 1000);
    const now = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const description = `Thème : ${hackathon.theme}\n\n${hackathon.description || ''}`.slice(0, 600);

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//HackForge//Hackathons//FR',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${hackathon._id}@hackforge`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${toIcsDay(hackathon.startDate)}`,
      `DTEND;VALUE=DATE:${toIcsDay(endExclusive)}`,
      `SUMMARY:${escapeIcs(`🏁 ${hackathon.title}`)}`,
      `DESCRIPTION:${escapeIcs(description)}`,
      `LOCATION:${escapeIcs(hackathon.location)}`,
      // Alarme intégrée : l'agenda rappelle l'événement 1 jour avant
      'BEGIN:VALARM',
      'TRIGGER:-P1D',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcs(`Demain : ${hackathon.title}`)}`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ];

    // Nom de fichier simple : "hack-ia-sousse.ics"
    const slug =
      hackathon.title
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'hackathon';

    res.set('Content-Type', 'text/calendar; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="${slug}.ics"`);
    res.status(200).send(lines.map(foldLine).join('\r\n') + '\r\n');
  } catch (err) {
    handleError(res, err);
  }
};

module.exports = {
  getCalendar,
  downloadIcs,
  getAllHackathons,
  getHackathonById,
  createHackathon,
  updateHackathon,
  deleteHackathon,
  joinHackathon,
  leaveHackathon,
  getLeaderboard
};
