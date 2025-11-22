const express = require('express');
const jobController = require('../controllers/job.controller');
const { authMiddleware } = require('../middleware/auth.middleware');

const router = express.Router();

// Job routes
router.post('/', authMiddleware, jobController.createJob);
router.get('/', jobController.getJobs);
router.get('/:jobId', jobController.getJob);

// Proposal routes
router.post('/:jobId/proposals', authMiddleware, jobController.submitProposal);
router.post('/:jobId/proposals/:proposalId/accept', authMiddleware, jobController.acceptProposal);

// Milestone and Job status routes
router.post('/:jobId/milestones/:milestoneIndex/release', authMiddleware, jobController.releaseMilestone);
router.post('/:jobId/complete', authMiddleware, jobController.completeJob);
router.post('/:jobId/rating', authMiddleware, jobController.leaveRating);
router.post('/:jobId/dispute', authMiddleware, jobController.raiseDispute);

module.exports = router;