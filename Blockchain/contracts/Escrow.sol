// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

// Lightweight reentrancy guard to avoid importing OpenZeppelin in this example
abstract contract ReentrancyGuard {
    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;

    uint256 private _status;

    constructor() {
        _status = _NOT_ENTERED;
    }

    modifier nonReentrant() {
        require(_status != _ENTERED, "ReentrancyGuard: reentrant call");
        _status = _ENTERED;
        _;
        _status = _NOT_ENTERED;
    }
}

contract Escrow is ReentrancyGuard {
    struct Milestone {
        uint256 amount;
        string description;
        bool funded;
        bool released;
        bool refunded;
    }

    struct EscrowStruct {
        uint256 jobId;
        address client;
        address freelancer;
        uint256 totalAmount;
        bool canceled;
        Milestone[] milestones;
    }

    uint256 public nextEscrowId;
    mapping(uint256 => EscrowStruct) private escrows;

    event EscrowCreated(uint256 indexed escrowId, uint256 indexed jobId, address indexed client, address freelancer, uint256 totalAmount);
    event Deposited(uint256 indexed escrowId, uint256 indexed milestoneIndex, uint256 amount, address payer);
    event MilestoneReleased(uint256 indexed escrowId, uint256 indexed milestoneIndex, uint256 amount, address to);
    event RefundIssued(uint256 indexed escrowId, uint256 indexed milestoneIndex, uint256 amount, address to);
    event EscrowCancelled(uint256 indexed escrowId);

    error InvalidEscrow();
    error NotClient();
    error AlreadyFunded();
    error NotFunded();
    error AlreadyReleased();

    modifier onlyClient(uint256 escrowId) {
        if (escrows[escrowId].client != msg.sender) revert NotClient();
        _;
    }

    function createEscrow(uint256 jobId, address freelancer, string[] memory milestoneDescriptions, uint256[] memory milestoneAmounts) external returns (uint256) {
        require(milestoneDescriptions.length == milestoneAmounts.length, "Milestones mismatch");
        uint256 escrowId = nextEscrowId++;
        EscrowStruct storage e = escrows[escrowId];
        e.jobId = jobId;
        e.client = msg.sender;
        e.freelancer = freelancer;
        e.canceled = false;
        uint256 total = 0;
        for (uint256 i = 0; i < milestoneAmounts.length; i++) {
            e.milestones.push(Milestone({amount: milestoneAmounts[i], description: milestoneDescriptions[i], funded: false, released: false, refunded: false}));
            total += milestoneAmounts[i];
        }
        e.totalAmount = total;
        emit EscrowCreated(escrowId, jobId, msg.sender, freelancer, total);
        return escrowId;
    }

    // Deposit for a specific milestone
    function deposit(uint256 escrowId, uint256 milestoneIndex) external payable nonReentrant {
        EscrowStruct storage e = escrows[escrowId];
        if (e.client == address(0)) revert InvalidEscrow();
        if (e.canceled) revert("Escrow canceled");
        require(milestoneIndex < e.milestones.length, "Invalid milestone");
        Milestone storage m = e.milestones[milestoneIndex];
        if (m.funded) revert AlreadyFunded();
        require(msg.value == m.amount, "Incorrect amount");
        m.funded = true;
        emit Deposited(escrowId, milestoneIndex, msg.value, msg.sender);
    }

    // Release milestone to freelancer, callable by client
    function releaseMilestone(uint256 escrowId, uint256 milestoneIndex) external nonReentrant onlyClient(escrowId) {
        EscrowStruct storage e = escrows[escrowId];
        require(milestoneIndex < e.milestones.length, "Invalid milestone");
        Milestone storage m = e.milestones[milestoneIndex];
        if (!m.funded) revert NotFunded();
        if (m.released) revert AlreadyReleased();
        m.released = true;
        payable(e.freelancer).transfer(m.amount);
        emit MilestoneReleased(escrowId, milestoneIndex, m.amount, e.freelancer);
    }

    // Refund a funded but unreleased milestone to the client (callable by client)
    function refund(uint256 escrowId, uint256 milestoneIndex) external nonReentrant onlyClient(escrowId) {
        EscrowStruct storage e = escrows[escrowId];
        require(milestoneIndex < e.milestones.length, "Invalid milestone");
        Milestone storage m = e.milestones[milestoneIndex];
        require(m.funded, "Milestone not funded");
        require(!m.released, "Already released");
        m.refunded = true;
        m.funded = false;
        payable(e.client).transfer(m.amount);
        emit RefundIssued(escrowId, milestoneIndex, m.amount, e.client);
    }

    // Cancel escrow (only when no funded milestones or refund those that are funded)
    function cancelEscrow(uint256 escrowId) external nonReentrant onlyClient(escrowId) {
        EscrowStruct storage e = escrows[escrowId];
        require(!e.canceled, "Already canceled");
        // refund any funded but unreleased milestones
        for (uint256 i = 0; i < e.milestones.length; i++) {
            Milestone storage m = e.milestones[i];
            if (m.funded && !m.released && !m.refunded) {
                m.refunded = true;
                m.funded = false;
                payable(e.client).transfer(m.amount);
                emit RefundIssued(escrowId, i, m.amount, e.client);
            }
        }
        e.canceled = true;
        emit EscrowCancelled(escrowId);
    }

    // View helpers
    function getEscrow(uint256 escrowId) external view returns (uint256 jobId, address client, address freelancer, uint256 totalAmount, bool canceled, uint256 milestoneCount) {
        EscrowStruct storage e = escrows[escrowId];
        require(e.client != address(0), "Invalid escrow");
        return (e.jobId, e.client, e.freelancer, e.totalAmount, e.canceled, e.milestones.length);
    }

    function getMilestone(uint256 escrowId, uint256 index) external view returns (uint256 amount, string memory description, bool funded, bool released, bool refunded) {
        EscrowStruct storage e = escrows[escrowId];
        require(e.client != address(0), "Invalid escrow");
        require(index < e.milestones.length, "Invalid milestone");
        Milestone storage m = e.milestones[index];
        return (m.amount, m.description, m.funded, m.released, m.refunded);
    }
}
