const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('Escrow', function () {
  let Escrow, escrow, owner, client, freelancer, other;

  beforeEach(async function () {
    [owner, client, freelancer, other] = await ethers.getSigners();
    Escrow = await ethers.getContractFactory('Escrow');
    escrow = await Escrow.connect(owner).deploy();
    await escrow.deployed();
  });

  it('creates an escrow and deposits/release/refund flow', async function () {
    const descriptions = ['Design', 'Development'];
    const amounts = [ethers.parseEther('0.01'), ethers.parseEther('0.02')];

    // create escrow by client
    const escrowAsClient = escrow.connect(client);
    const tx = await escrowAsClient.createEscrow(123, freelancer.address, descriptions, amounts);
    const rc = await tx.wait();
    const event = rc.events.find(e => e.event === 'EscrowCreated');
    const escrowId = event.args.escrowId;

    // deposit milestone 0
    await escrowAsClient.deposit(escrowId, 0, { value: amounts[0] });
    let m0 = await escrow.getMilestone(escrowId, 0);
    expect(m0.funded).to.equal(true);

    // release milestone 0
    const beforeBal = await ethers.provider.getBalance(freelancer.address);
    await escrowAsClient.releaseMilestone(escrowId, 0);
    const afterBal = await ethers.provider.getBalance(freelancer.address);
    expect(afterBal).to.equal(beforeBal + amounts[0]);

    // deposit milestone 1 and refund
    await escrowAsClient.deposit(escrowId, 1, { value: amounts[1] });
    let m1 = await escrow.getMilestone(escrowId, 1);
    expect(m1.funded).to.equal(true);

    // refund milestone 1
    const clientBefore = await ethers.provider.getBalance(client.address);
    const refundTx = await escrowAsClient.refund(escrowId, 1);
    await refundTx.wait();
    const clientAfter = await ethers.provider.getBalance(client.address);
    // client receives refund (approx) — cannot assert exact due to gas, but funded should be false
    m1 = await escrow.getMilestone(escrowId, 1);
    expect(m1.funded).to.equal(false);
  });
});
