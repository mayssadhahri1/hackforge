const Hackathon = require('../models/hackathonModel');
const Team = require('../models/teamModel');
const Profile = require('../models/profileModel');
const gemini = require('../services/geminiService');
const handleError = require('../utils/handleError');

// Réponse commune quand Gemini échoue (quota, réseau, clé invalide) -> 502 Bad Gateway
const aiFailed = (res, err) => {
  console.error('Erreur Gemini :', err.message);
  return res.status(502).json({ message: "L'assistant IA est indisponible pour le moment, réessayez plus tard" });
};

// GET /api/ai/status : l'IA est-elle configurée ?
const getStatus = (req, res) => {
  res.status(200).json({ configured: gemini.isConfigured(), model: gemini.MODEL });
};

// POST /api/ai/hackathon-description (admin) : { title, theme }
const hackathonDescription = async (req, res) => {
  const { title, theme } = req.body;
  if (!title || title.trim().length < 3 || !theme) {
    return res.status(400).json({ message: 'Titre (3 caractères min.) et thème obligatoires' });
  }
  try {
    const result = await gemini.generateHackathonDescription(title.trim(), theme.trim());
    res.status(200).json(result);
  } catch (err) {
    aiFailed(res, err);
  }
};

// POST /api/ai/project-ideas (connecté) : { hackathonId, skills }
const projectIdeas = async (req, res) => {
  const { hackathonId, skills = [] } = req.body;
  if (!hackathonId) {
    return res.status(400).json({ message: 'Le hackathon est obligatoire' });
  }

  let hackathon;
  try {
    hackathon = await Hackathon.findById(hackathonId);
  } catch (err) {
    return handleError(res, err);
  }
  if (!hackathon) {
    return res.status(404).json({ message: 'Hackathon introuvable' });
  }

  try {
    const list = Array.isArray(skills) ? skills : String(skills).split(',');
    const cleanList = list
      .map((s) => String(s).trim())
      .filter(Boolean)
      .slice(0, 10);
    const result = await gemini.generateProjectIdeas(hackathon.theme, cleanList);
    res.status(200).json(result);
  } catch (err) {
    aiFailed(res, err);
  }
};

// POST /api/ai/pitch-review/:teamId (membre de l'équipe ou admin)
const pitchReview = async (req, res) => {
  let team;
  try {
    team = await Team.findById(req.params.teamId);
  } catch (err) {
    return handleError(res, err);
  }
  if (!team) {
    return res.status(404).json({ message: 'Équipe introuvable' });
  }

  const isMember = team.members.some((m) => m.toString() === req.user._id.toString());
  if (!isMember && req.user.role !== 'admin') {
    return res.status(403).json({ message: "Seuls les membres de l'équipe peuvent demander un avis" });
  }
  if (!team.projectTitle || team.projectDescription.length < 20) {
    return res.status(400).json({ message: 'Ajoutez un titre et une description (20 caractères min.) au projet' });
  }

  try {
    const result = await gemini.reviewPitch(team.projectTitle, team.projectDescription);
    res.status(200).json(result);
  } catch (err) {
    aiFailed(res, err);
  }
};

// Date courte en français pour le contexte envoyé à Gemini
const frDate = (date) => new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const STATUS_LABELS = { a_venir: 'à venir', en_cours: 'en cours', termine: 'terminé' };

// POST /api/ai/chat (connecté) : { message, history: [{ role: 'user' | 'bot', text }] }
const chat = async (req, res) => {
  const { message, history = [] } = req.body;
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ message: 'Le message est obligatoire' });
  }
  if (message.length > 500) {
    return res.status(400).json({ message: 'Message trop long (500 caractères max.)' });
  }

  // On ne garde que les 6 derniers messages, bien formés et courts
  const cleanHistory = (Array.isArray(history) ? history : [])
    .filter((m) => m && ['user', 'bot'].includes(m.role) && typeof m.text === 'string')
    .slice(-6)
    .map((m) => ({ role: m.role, text: m.text.slice(0, 500) }));

  // ÉTAPE 1 du RAG : récupérer les données utiles dans MongoDB
  let context;
  try {
    const [hackathons, profile, myTeams] = await Promise.all([
      Hackathon.find({ status: { $ne: 'termine' } })
        .sort({ startDate: 1 })
        .limit(15),
      Profile.findOne({ user: req.user._id }),
      // Toutes MES équipes, y compris celles des hackathons terminés (historique)
      Team.find({ members: req.user._id }).populate('hackathon', 'title status').limit(20)
    ]);
    const teams = await Team.find({ hackathon: { $in: hackathons.map((h) => h._id) } })
      .populate('members', 'name')
      .limit(40);

    const userId = req.user._id.toString();
    context = {
      today: frDate(new Date()),
      user: { name: req.user.name, skills: profile ? profile.skills : [], level: profile ? profile.level : null },
      myTeams: myTeams
        .filter((t) => t.hackathon)
        .map((t) => ({
          team: t.name,
          project: t.projectTitle,
          hackathon: t.hackathon.title,
          hackathonStatus: STATUS_LABELS[t.hackathon.status],
          isLeader: t.leader.toString() === req.user._id.toString()
        })),
      hackathons: hackathons.map((h) => ({
        title: h.title,
        theme: h.theme,
        status: STATUS_LABELS[h.status],
        start: frDate(h.startDate),
        end: frDate(h.endDate),
        location: h.location,
        participants: h.participants.length,
        maxTeamSize: h.maxTeamSize,
        userIsRegistered: h.participants.some((p) => p.toString() === userId)
      })),
      teams: teams.map((t) => {
        const hackathon = hackathons.find((h) => h._id.toString() === t.hackathon.toString());
        return {
          name: t.name,
          hackathon: hackathon.title,
          project: t.projectTitle,
          neededSkills: t.neededSkills,
          members: t.members.length,
          freeSpots: hackathon.maxTeamSize - t.members.length,
          userIsMember: t.members.some((m) => m._id.toString() === userId)
        };
      })
    };
  } catch (err) {
    return handleError(res, err);
  }

  // ÉTAPE 2 du RAG : Gemini génère la réponse à partir de ces données
  try {
    const result = await gemini.chatWithHackBot(context, cleanHistory, message.trim());
    res.status(200).json(result);
  } catch (err) {
    aiFailed(res, err);
  }
};

module.exports = { getStatus, hackathonDescription, projectIdeas, pitchReview, chat };
