const { JsonRpcProvider, Wallet, Contract, parseEther, formatEther } = require('ethers');
const EscrowABI = require('../contracts/Escrow.json');

class EscrowService {
  constructor() {
    this.initialized = false;
    try {
      const url = process.env.SEPOLIA_RPC_URL || process.env.CITREA_RPC_URL || null;
      const pk = process.env.OPERATOR_PRIVATE_KEY || null;
      const addr = process.env.ESCROW_CONTRACT_ADDRESS || process.env.TRUSTLINK_ESCROW_ADDRESS || null;

      if (!url || !pk || !addr) {
        console.warn('EscrowService: missing SEPOLIA_RPC_URL or OPERATOR_PRIVATE_KEY or ESCROW_CONTRACT_ADDRESS - running in mock mode');
        this.initialized = false;
        return;
      }

      this.provider = new JsonRpcProvider(url);
      this.wallet = new Wallet(pk, this.provider);
      this.contract = new Contract(addr, EscrowABI.abi, this.wallet);
      this.initialized = true;
    } catch (error) {
      console.error('Failed to init EscrowService:', error);
      this.initialized = false;
    }
  }

  _ensure() {
    if (!this.initialized) throw new Error('Escrow service not configured');
  }

  async createEscrow(jobId, freelancer, milestones) {
    if (!this.initialized) return { error: 'escrow-not-configured' };
    const descriptions = milestones.map(m => m.description);
    const amounts = milestones.map(m => parseEther(m.amount.toString()));
    const tx = await this.contract.createEscrow(jobId, freelancer, descriptions, amounts);
    const receipt = await tx.wait();
    // parse event
    const ev = receipt.events?.find(e => e.event === 'EscrowCreated');
    const escrowId = ev ? ev.args.escrowId.toString() : null;
    return { txHash: receipt.transactionHash, escrowId };
  }

  async depositServer(escrowId, milestoneIndex, amount) {
    this._ensure();
    const value = parseEther(amount.toString());
    const tx = await this.contract.deposit(escrowId, milestoneIndex, { value });
    const receipt = await tx.wait();
    return { txHash: receipt.transactionHash };
  }

  async releaseMilestone(escrowId, milestoneIndex) {
    this._ensure();
    const tx = await this.contract.releaseMilestone(escrowId, milestoneIndex);
    const receipt = await tx.wait();
    return { txHash: receipt.transactionHash };
  }

  async refund(escrowId, milestoneIndex) {
    this._ensure();
    const tx = await this.contract.refund(escrowId, milestoneIndex);
    const receipt = await tx.wait();
    return { txHash: receipt.transactionHash };
  }

  async cancelEscrow(escrowId) {
    this._ensure();
    const tx = await this.contract.cancelEscrow(escrowId);
    const receipt = await tx.wait();
    return { txHash: receipt.transactionHash };
  }

  async getEscrow(escrowId) {
    this._ensure();
    const res = await this.contract.getEscrow(escrowId);
    return {
      jobId: res.jobId.toString(),
      client: res.client,
      freelancer: res.freelancer,
      totalAmount: formatEther(res.totalAmount),
      canceled: res.canceled,
      milestoneCount: res.milestoneCount.toNumber(),
    };
  }

  async getMilestone(escrowId, index) {
    this._ensure();
    const res = await this.contract.getMilestone(escrowId, index);
    return {
      amount: formatEther(res.amount),
      description: res.description,
      funded: res.funded,
      released: res.released,
      refunded: res.refunded,
    };
  }
}

module.exports = new EscrowService();
