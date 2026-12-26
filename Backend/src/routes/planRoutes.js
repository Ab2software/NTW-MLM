const express = require('express');
const InvestmentPlan = require('../models/InvestmentPlan');

const router = express.Router();

// GET /api/plans - public list of active plans
router.get('/', async (req, res, next) => {
  try {
    const plans = await InvestmentPlan.find({ status: 'ACTIVE' }).sort({ minInvestment: 1 });
    res.json({ plans });
  } catch (err) {
    next(err);
  }
});

// GET /api/plans/:id
router.get('/:id', async (req, res, next) => {
  try {
    const plan = await InvestmentPlan.findById(req.params.id);
    if (!plan) {
      return res.status(404).json({ message: 'Investment plan not found' });
    }
    res.json({ plan });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
