
const express = require('express');
const router = express.Router();
const {
  getEvaluations,
  createEvaluation,
  updateEvaluation,
  deleteEvaluation
} = require('../controllers/evaluationController');
const { protect, adminOnly } = require('../middlewares/authMiddleware');

// Lecture : tout utilisateur connecté
router.get('/', protect, getEvaluations);

// Notation : jury = administrateurs
router.post('/', protect, adminOnly, createEvaluation);
router.put('/:id', protect, adminOnly, updateEvaluation);
router.delete('/:id', protect, adminOnly, deleteEvaluation);

module.exports = router;