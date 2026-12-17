
const express = require('express');
const router = express.Router();
const {
  getTeams,
  getTeamById,
  createTeam,
  joinTeam,
  leaveTeam,
  updateTeam,
  deleteTeam,
  getSuggestions
} = require('../controllers/teamController');
const { protect } = require('../middlewares/authMiddleware');

// Toutes les routes des équipes demandent d'être connecté
router.use(protect);

// "/suggestions/..." doit être déclaré AVANT "/:id" (sinon "suggestions" serait lu comme un id)
router.get('/suggestions/:hackathonId', getSuggestions);

router.get('/', getTeams);
router.get('/:id', getTeamById);
router.post('/', createTeam);
router.post('/:id/join', joinTeam);
router.post('/:id/leave', leaveTeam);
router.put('/:id', updateTeam);
router.delete('/:id', deleteTeam);

module.exports = router;