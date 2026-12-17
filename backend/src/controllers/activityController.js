const Activity = require('../models/activityModel');
const handleError = require('../utils/handleError');

const { ACTIONS } = Activity;

// GET /api/activities/me : mon historique (ce que j'ai fait + ce qui me concerne)
const getMyActivity = async (req, res) => {
  try {
    const activities = await Activity.find({
      $or: [{ actor: req.user._id }, { concerns: req.user._id }]
    })
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json(activities);
  } catch (err) {
    handleError(res, err);
  }
};

// GET /api/activities?action=team.join&page=1 (admin) : journal de toute la plateforme
const getAllActivity = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = 20;

    const filter = {};
    if (req.query.action) {
      if (!ACTIONS.includes(req.query.action)) {
        return res.status(400).json({ message: 'Action inconnue' });
      }
      filter.action = req.query.action;
    }

    const [activities, total] = await Promise.all([
      Activity.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Activity.countDocuments(filter)
    ]);

    res.status(200).json({ total, page, pages: Math.max(Math.ceil(total / limit), 1), activities });
  } catch (err) {
    handleError(res, err);
  }
};

module.exports = { getMyActivity, getAllActivity };
