const express = require('express');
const router = express.Router();
const escrowService = require('../services/escrow.service');
const { authMiddleware } = require('../middleware/auth.middleware');

router.post('/create', authMiddleware, async (req, res, next) => {
  try {
    const { jobId, freelancer, milestones } = req.body;
    const result = await escrowService.createEscrow(jobId, freelancer, milestones || []);
    res.json({ success: true, result });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/deposit', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { milestoneIndex, amount } = req.body;
    const result = await escrowService.depositServer(id, milestoneIndex, amount);
    res.json({ success: true, result });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/release', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { milestoneIndex } = req.body;
    const result = await escrowService.releaseMilestone(id, milestoneIndex);
    res.json({ success: true, result });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/refund', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { milestoneIndex } = req.body;
    const result = await escrowService.refund(id, milestoneIndex);
    res.json({ success: true, result });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/cancel', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await escrowService.cancelEscrow(id);
    res.json({ success: true, result });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await escrowService.getEscrow(id);
    res.json({ success: true, result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
