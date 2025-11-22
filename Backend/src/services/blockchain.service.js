// Use named exports from ethers v6 to avoid destructuring a non-existent `ethers` property
const { JsonRpcProvider, Wallet, Contract, Interface, parseEther, formatEther } = require('ethers');
const TrustLinkABI = require('../contracts/TrustLink.json');

class BlockchainService {
  constructor() {
    this.initialized = false;
    this.initializationError = null;
    
    try {
      console.log('Initializing BlockchainService...');
      
      // Check if required environment variables are set and valid
      const rpcUrl = process.env.CITREA_RPC_URL;
      const privateKey = process.env.OPERATOR_PRIVATE_KEY;
      const contractAddress = process.env.TRUSTLINK_CONTRACT_ADDRESS;
      
      // Check if private key is a placeholder or invalid
      if (!privateKey || privateKey === '0xyour_private_key' || privateKey.includes('your_private_key') || privateKey.length < 64) {
        console.warn('BlockchainService: Invalid or missing OPERATOR_PRIVATE_KEY - running in mock mode');
        this.initialized = false;
        return;
      }
      
      if (!rpcUrl || !contractAddress) {
        console.warn('BlockchainService: Missing CITREA_RPC_URL or TRUSTLINK_CONTRACT_ADDRESS - running in mock mode');
        this.initialized = false;
        return;
      }
      
      console.log(`Connecting to Citrea RPC at: ${rpcUrl}`);
      this.provider = new JsonRpcProvider(rpcUrl);
      this.wallet = new Wallet(privateKey, this.provider);
      this.contract = new Contract(
        contractAddress,
        TrustLinkABI.abi,
        this.wallet // Connect wallet here for transactions
      );
      this.contractInterface = new Interface(TrustLinkABI.abi);
      this.initialized = true;

      console.log('BlockchainService initialized successfully');
    } catch (error) {
      console.warn('Failed to initialize BlockchainService:', error.message);
      console.warn('BlockchainService will run in mock mode - blockchain features will be disabled');
      this.initialized = false;
      this.initializationError = error;
    }
  }

  _checkInitialization() {
    if (!this.initialized) {
      console.warn('BlockchainService not initialized - returning mock response');
      return false;
    }
    return true;
  }

  async createJob(title, description, deadline, milestones) {
    if (!this._checkInitialization()) {
      return { error: true, message: 'Blockchain service not configured. Please set OPERATOR_PRIVATE_KEY, CITREA_RPC_URL, and TRUSTLINK_CONTRACT_ADDRESS in environment variables.' };
    }
    try {
      const formattedMilestones = milestones.map(m => ({
        description: m.description,
        amount: parseEther(m.amount.toString())
      }));

      const tx = await this.contract.createJob(title, description, deadline, formattedMilestones);
      const receipt = await tx.wait();
      
      const eventLog = receipt.logs.map(log => {
          try {
              return this.contractInterface.parseLog({ topics: log.topics, data: log.data });
          } catch (e) {
              return null;
          }
      }).find(log => log && log.name === 'JobCreated');

      const jobId = eventLog ? eventLog.args.jobId.toString() : null;

      return {
        transactionHash: receipt.hash,
        jobId: jobId
      };
    } catch (error) {
      console.error(`Blockchain error in createJob:`, error);
      return { error: true, message: `Failed to create job: ${error.message}` };
    }
  }

  async releaseMilestone(jobId, milestoneIndex) {
    if (!this._checkInitialization()) {
      return { error: true, message: 'Blockchain service not configured' };
    }
    try {
      const tx = await this.contract.releaseMilestone(jobId, milestoneIndex);
      const receipt = await tx.wait();
      return { transactionHash: receipt.hash };
    } catch (error) {
      console.error(`Blockchain error in releaseMilestone:`, error);
      return { error: true, message: `Failed to release milestone: ${error.message}` };
    }
  }

  async completeJob(jobId) {
    if (!this._checkInitialization()) {
      return { error: true, message: 'Blockchain service not configured' };
    }
    try {
      const tx = await this.contract.completeJob(jobId);
      const receipt = await tx.wait();
      return { transactionHash: receipt.hash };
    } catch (error) {
      console.error(`Blockchain error in completeJob:`, error);
      return { error: true, message: `Failed to complete job: ${error.message}` };
    }
  }

  async leaveRating(jobId, rating) {
    if (!this._checkInitialization()) {
      return { error: true, message: 'Blockchain service not configured' };
    }
    try {
      const tx = await this.contract.leaveRating(jobId, rating);
      const receipt = await tx.wait();
      return { transactionHash: receipt.hash };
    } catch (error) {
      console.error(`Blockchain error in leaveRating:`, error);
      return { error: true, message: `Failed to leave rating: ${error.message}` };
    }
  }

  async raiseDispute(jobId) {
    if (!this._checkInitialization()) {
      return { error: true, message: 'Blockchain service not configured' };
    }
    try {
      const tx = await this.contract.raiseDispute(jobId);
      const receipt = await tx.wait();
      return { transactionHash: receipt.hash };
    } catch (error) {
      console.error(`Blockchain error in raiseDispute:`, error);
      return { error: true, message: `Failed to raise dispute: ${error.message}` };
    }
  }

  async resolveDispute(jobId, clientAmount, freelancerAmount) {
    if (!this._checkInitialization()) {
      return { error: true, message: 'Blockchain service not configured' };
    }
    try {
      const tx = await this.contract.resolveDispute(
        jobId,
        parseEther(clientAmount.toString()),
        parseEther(freelancerAmount.toString())
      );
      const receipt = await tx.wait();
      return { transactionHash: receipt.hash };
    } catch (error) {
      console.error(`Blockchain error in resolveDispute:`, error);
      return { error: true, message: `Failed to resolve dispute: ${error.message}` };
    }
  }

  async getJob(jobId) {
    if (!this._checkInitialization()) {
      return { error: true, message: 'Blockchain service not configured' };
    }
    try {
  const job = await this.contract.getJob(jobId);
  const milestones = await this.contract.getJobMilestones(jobId);
  const formattedJob = this._formatJob(job);
      formattedJob.milestones = milestones.map(this._formatMilestone);
      return formattedJob;
    } catch (error) {
      console.error(`Blockchain error in getJob:`, error);
      return { error: true, message: `Failed to get job: ${error.message}` };
    }
  }

  // Helper methods for formatting blockchain data
  _formatJob(job) {
    return {
      id: job.id.toString(),
      client: job.client,
      title: job.title,
      description: job.description,
      totalBudget: formatEther(job.totalBudget),
      isActive: job.isActive,
      freelancer: job.freelancer,
      deadline: new Date(Number(job.deadline) * 1000),
      status: ['Open', 'InProgress', 'Completed', 'Cancelled', 'Disputed'][job.status]
    };
  }

  _formatMilestone(milestone) {
    return {
      description: milestone.description,
      amount: formatEther(milestone.amount),
      status: ['Pending', 'Funded', 'Released'][milestone.status]
    };
  }

  _formatUserProfile(profile) {
    return {
      name: profile.name,
      skills: profile.skills,
      rating: Number(profile.ratingSum) / Number(profile.ratingCount) || 0,
      ratingSum: profile.ratingSum.toString(),
      ratingCount: profile.ratingCount.toString(),
      isVerified: profile.isVerified,
      userType: ['Client', 'Freelancer'][profile.userType]
    };
  }
}

module.exports = new BlockchainService();