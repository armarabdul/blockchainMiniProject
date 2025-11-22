const Job = require('../models/job.model');
const blockchainService = require('../services/blockchain.service');
const { validationResult } = require('express-validator');

class JobController {
  async createJob(req, res) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const {
        title,
        description,
        category,
        requiredSkills,
        timeline,
        milestones, // Optional - can be created from budget if not provided
        budget,
        requirements
      } = req.body;

      // Handle milestones - create from budget if not provided
      let jobMilestones = milestones;
      let totalBudget = 0;

      if (milestones && Array.isArray(milestones) && milestones.length > 0) {
        // Use provided milestones
        totalBudget = milestones.reduce((sum, m) => sum + (m.amount || 0), 0);
        jobMilestones = milestones;
      } else if (budget && budget.amount) {
        // Create a single milestone from budget
        totalBudget = Number(budget.amount);
        jobMilestones = [{
          title: 'Project Payment',
          description: 'Complete project payment',
          amount: totalBudget,
          deadline: timeline?.deadline ? new Date(timeline.deadline) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          status: 'Pending'
        }];
      } else {
        return res.status(400).json({ message: 'Either milestones array or budget amount is required' });
      }

      if (totalBudget <= 0) {
        return res.status(400).json({ message: 'Invalid total budget' });
      }

      const deadline = timeline?.deadline 
        ? Math.floor(new Date(timeline.deadline).getTime() / 1000)
        : Math.floor((Date.now() + 30 * 24 * 60 * 60 * 1000) / 1000); // Default: 30 days from now

      // 1. Try to create job on the blockchain (optional - works without blockchain for development)
      let blockchainResponse = null;
      let blockchainJobId = null;
      let transactionHash = null;
      
      try {
        blockchainResponse = await blockchainService.createJob(title, description, deadline, jobMilestones);
        if (!blockchainResponse.error) {
          blockchainJobId = blockchainResponse.jobId;
          transactionHash = blockchainResponse.transactionHash;
          console.log('Job created on blockchain:', blockchainJobId);
        } else {
          console.warn('Blockchain service not available, creating job without blockchain:', blockchainResponse.message);
          // Generate a mock blockchain job ID for development
          blockchainJobId = `mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }
      } catch (error) {
        console.warn('Blockchain creation failed, using mock ID:', error.message);
        // Generate a mock blockchain job ID for development
        blockchainJobId = `mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      }

      // 2. Create job in the local database
      const job = new Job({
        blockchainJobId: blockchainJobId,
        client: req.user.address, // Auth middleware provides user address
        title,
        description,
        category,
        requiredSkills,
        budget: { 
          amount: totalBudget, 
          isFixed: budget?.isFixed !== undefined ? budget.isFixed : true, 
          currency: 'ETH' 
        }, // Store total budget
        timeline: {
            deadline: timeline?.deadline ? new Date(timeline.deadline) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            ...(timeline?.estimatedDuration && { estimatedDuration: timeline.estimatedDuration }),
            milestones: jobMilestones // Save milestones to the DB
        },
        requirements,
        status: 'Open',
        escrow: { 
          status: transactionHash ? 'Funded' : 'Pending', 
          transactionHash: transactionHash || null, 
          amount: totalBudget 
        }
      });

      job.addActivity('StatusChange', 'Job created and funded', req.user.address);
      await job.save();

      res.status(201).json({
        message: transactionHash 
          ? 'Job created successfully on-chain and off-chain' 
          : 'Job created successfully (blockchain not configured - running in development mode)',
        job,
        transactionHash: transactionHash,
        blockchainJobId: blockchainJobId
      });

    } catch (error) {
      console.error('Create job error:', error);
      res.status(500).json({ message: 'Failed to create job', error: error.message });
    }
  }

  async releaseMilestone(req, res) {
    try {
        const { jobId, milestoneIndex } = req.params;
        const job = await Job.findOne({ blockchainJobId: jobId });

        if (!job) return res.status(404).json({ message: 'Job not found' });
        if (job.client !== req.user.address) return res.status(403).json({ message: 'Not authorized' });

        const blockchainResponse = await blockchainService.releaseMilestone(jobId, milestoneIndex);
        if (blockchainResponse.error) {
            return res.status(500).json({ message: 'Failed to release milestone on blockchain', details: blockchainResponse.message });
        }

        // Update local DB
        job.timeline.milestones[milestoneIndex].status = 'Completed';
        job.addActivity('MilestoneCompleted', `Milestone #${milestoneIndex + 1} released`, req.user.address);
        await job.save();

        res.json({ message: 'Milestone released successfully', transactionHash: blockchainResponse.transactionHash });
    } catch (error) {
        console.error('Release milestone error:', error);
        res.status(500).json({ message: 'Failed to release milestone', error: error.message });
    }
  }

  async completeJob(req, res) {
    try {
        const { jobId } = req.params;
        const job = await Job.findOne({ blockchainJobId: jobId });

        if (!job) return res.status(404).json({ message: 'Job not found' });
        if (job.client !== req.user.address) return res.status(403).json({ message: 'Not authorized' });

        const blockchainResponse = await blockchainService.completeJob(jobId);
        if (blockchainResponse.error) {
            return res.status(500).json({ message: 'Failed to complete job on blockchain', details: blockchainResponse.message });
        }

        job.status = 'Completed';
        job.escrow.status = 'Released';
        job.addActivity('StatusChange', 'Job marked as completed by client', req.user.address);
        await job.save();

        res.json({ message: 'Job completed successfully', transactionHash: blockchainResponse.transactionHash });
    } catch (error) {
        console.error('Complete job error:', error);
        res.status(500).json({ message: 'Failed to complete job', error: error.message });
    }
  }

  async leaveRating(req, res) {
    try {
        const { jobId } = req.params;
        const { rating } = req.body;

        const blockchainResponse = await blockchainService.leaveRating(jobId, rating);
        if (blockchainResponse.error) {
            return res.status(500).json({ message: 'Failed to leave rating on blockchain', details: blockchainResponse.message });
        }

        // Here you might want to update the user's rating in the local DB as well

        res.json({ message: 'Rating submitted successfully', transactionHash: blockchainResponse.transactionHash });
    } catch (error) {
        console.error('Leave rating error:', error);
        res.status(500).json({ message: 'Failed to leave rating', error: error.message });
    }
  }

  async raiseDispute(req, res) {
    try {
        const { jobId } = req.params;
        const job = await Job.findOne({ blockchainJobId: jobId });

        if (!job) return res.status(404).json({ message: 'Job not found' });
        // Add authorization logic here

        const blockchainResponse = await blockchainService.raiseDispute(jobId);
        if (blockchainResponse.error) {
            return res.status(500).json({ message: 'Failed to raise dispute on blockchain', details: blockchainResponse.message });
        }

        job.status = 'Disputed';
        job.addActivity('Disputed', 'Job has been disputed', req.user.address);
        await job.save();

        res.json({ message: 'Dispute raised successfully', transactionHash: blockchainResponse.transactionHash });
    } catch (error) {
        console.error('Raise dispute error:', error);
        res.status(500).json({ message: 'Failed to raise dispute', error: error.message });
    }
  }

  async submitProposal(req, res) {
    res.status(501).json({ message: 'Not Implemented' });
  }

  async acceptProposal(req, res) {
    res.status(501).json({ message: 'Not Implemented' });
  }

  // GET JOBS (with updated budget filter)
  async getJobs(req, res) {
    try {
      const { category, skills, status, minBudget, maxBudget, page = 1, limit = 10 } = req.query;
      const query = {};

      if (category) query.category = category;
      if (status) query.status = status;
      if (skills) query.requiredSkills = { $in: skills.split(',') };
      if (minBudget || maxBudget) {
        query['budget.amount'] = {}; // This now refers to totalBudget
        if (minBudget) query['budget.amount'].$gte = Number(minBudget);
        if (maxBudget) query['budget.amount'].$lte = Number(maxBudget);
      }

      const skip = (page - 1) * limit;
      // Don't use populate since client is a string (wallet address), not ObjectId
      const jobs = await Job.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit));
      const total = await Job.countDocuments(query);

      // Optionally enrich jobs with user profile data if needed
      // For now, just return jobs as-is since client is already the address
      res.json({ jobs, currentPage: page, totalPages: Math.ceil(total / limit), total });
    } catch (error) {
      console.error('Get jobs error:', error);
      res.status(500).json({ message: 'Failed to fetch jobs', error: error.message });
    }
  }

  // GET JOB (no major changes needed, but showing for completeness)
  async getJob(req, res) {
    try {
      const { jobId } = req.params;
      // Don't use populate since client and freelancer are strings (addresses), not ObjectIds
      const job = await Job.findOne({ blockchainJobId: jobId });

      if (!job) {
        return res.status(404).json({ message: 'Job not found' });
      }

      job.metrics.views += 1;
      await job.save();

      // Try to get blockchain data (optional - won't fail if blockchain not configured)
      let blockchainJob = null;
      try {
        blockchainJob = await blockchainService.getJob(jobId);
      } catch (error) {
        console.warn('Could not fetch blockchain job data:', error.message);
      }

      res.json({ ...job.toObject(), blockchainData: blockchainJob });
    } catch (error) {
      console.error('Get job error:', error);
      res.status(500).json({ message: 'Failed to fetch job details', error: error.message });
    }
  }
  
  // submitProposal and acceptProposal would also need updates, but are omitted for brevity
}

module.exports = new JobController();