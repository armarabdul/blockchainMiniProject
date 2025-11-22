// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract TrustLink is ReentrancyGuard, Ownable {
    // Structs
    struct Milestone {
        string description;
        uint256 amount;
        MilestoneStatus status;
    }

    struct Job {
        uint256 id;
        address client;
        string title;
        string description;
        uint256 totalBudget;
        bool isActive;
        address freelancer;
        uint256 deadline;
        JobStatus status;
        Milestone[] milestones;
    }

    struct Proposal {
        uint256 id;
        uint256 jobId;
        address freelancer;
        uint256 bid;
        string description;
        bool accepted;
    }

    struct UserProfile {
        string name;
        string skills;
        uint256 ratingSum;
        uint256 ratingCount;
        bool isVerified;
        UserType userType;
    }

    // Enums
    enum JobStatus { Open, InProgress, Completed, Cancelled, Disputed }
    enum UserType { Client, Freelancer }
    enum MilestoneStatus { Pending, Funded, Released }

    // State variables
    mapping(uint256 => Job) public jobs;
    mapping(uint256 => Proposal[]) public jobProposals;
    mapping(address => UserProfile) public userProfiles;
    mapping(address => uint256[]) public userJobs;
    mapping(uint256 => mapping(address => bool)) public hasRated;

    uint256 public jobCounter;
    uint256 public proposalCounter;
    uint256 public platformFee; // in basis points (1% = 100)
    IERC20 public paymentToken;

    // Events
    event JobCreated(uint256 indexed jobId, address indexed client, string title, uint256 totalBudget);
    event ProposalSubmitted(uint256 indexed jobId, uint256 proposalId, address indexed freelancer);
    event ProposalAccepted(uint256 indexed jobId, uint256 proposalId, address indexed freelancer);
    event JobCompleted(uint256 indexed jobId, address indexed client, address indexed freelancer);
    event MilestoneReleased(uint256 indexed jobId, uint256 indexed milestoneId, address indexed freelancer, uint256 amount);
    event JobFunded(uint256 indexed jobId, uint256 amount);
    event RatingGiven(uint256 indexed jobId, address indexed ratedBy, address indexed ratedUser, uint8 rating);
    event JobDisputed(uint256 indexed jobId, address indexed raisedBy);
    event DisputeResolved(uint256 indexed jobId, address indexed resolvedBy, uint256 clientAmount, uint256 freelancerAmount);

    constructor(address _paymentToken, uint256 _platformFee) Ownable(msg.sender) {
        paymentToken = IERC20(_paymentToken);
        platformFee = _platformFee;
    }

    struct MilestoneInput {
        string description;
        uint256 amount;
    }

    function createJob(
        string memory _title,
        string memory _description,
        uint256 _deadline,
        MilestoneInput[] memory _milestones
    ) external {
        require(_deadline > block.timestamp, "Invalid deadline");
        require(_milestones.length > 0, "At least one milestone is required");

        uint256 totalBudget = 0;
        for (uint i = 0; i < _milestones.length; i++) {
            require(_milestones[i].amount > 0, "Milestone amount must be positive");
            totalBudget += _milestones[i].amount;
        }
        
        require(totalBudget > 0, "Invalid total budget");

        uint256 escrowAmount = totalBudget + ((totalBudget * platformFee) / 10000);
        require(paymentToken.transferFrom(msg.sender, address(this), escrowAmount), "Escrow transfer failed");

        Job storage newJob = jobs[jobCounter];
        newJob.id = jobCounter;
        newJob.client = msg.sender;
        newJob.title = _title;
        newJob.description = _description;
        newJob.totalBudget = totalBudget;
        newJob.isActive = true;
        newJob.freelancer = address(0);
        newJob.deadline = _deadline;
        newJob.status = JobStatus.Open;

        for (uint i = 0; i < _milestones.length; i++) {
            newJob.milestones.push(Milestone({
                description: _milestones[i].description,
                amount: _milestones[i].amount,
                status: MilestoneStatus.Funded
            }));
        }

        userJobs[msg.sender].push(jobCounter);
        emit JobCreated(jobCounter, msg.sender, _title, totalBudget);
        emit JobFunded(jobCounter, escrowAmount);
        jobCounter++;
    }

    function submitProposal(
        uint256 _jobId,
        uint256 _bid,
        string memory _description
    ) external {
        require(jobs[_jobId].isActive, "Job is not active");
        require(jobs[_jobId].status == JobStatus.Open, "Job is not open");

        Proposal memory proposal = Proposal({
            id: proposalCounter,
            jobId: _jobId,
            freelancer: msg.sender,
            bid: _bid,
            description: _description,
            accepted: false
        });

        jobProposals[_jobId].push(proposal);
        emit ProposalSubmitted(_jobId, proposalCounter, msg.sender);
        proposalCounter++;
    }

    function acceptProposal(uint256 _jobId, uint256 _proposalId) external {
        Job storage job = jobs[_jobId];
        require(job.client == msg.sender, "Not job owner");
        require(job.status == JobStatus.Open, "Job is not open");

        Proposal[] storage proposals = jobProposals[_jobId];
        uint256 proposalIndex;
        bool found;

        for (uint256 i = 0; i < proposals.length; i++) {
            if (proposals[i].id == _proposalId) {
                proposalIndex = i;
                found = true;
                break;
            }
        }

        require(found, "Proposal not found");
        proposals[proposalIndex].accepted = true;
        job.freelancer = proposals[proposalIndex].freelancer;
        job.status = JobStatus.InProgress;

        emit ProposalAccepted(_jobId, _proposalId, proposals[proposalIndex].freelancer);
    }

    function releaseMilestone(uint256 _jobId, uint256 _milestoneIndex) external nonReentrant {
        Job storage job = jobs[_jobId];
        require(job.client == msg.sender, "Not job owner");
        require(job.status == JobStatus.InProgress, "Job not in progress");
        require(_milestoneIndex < job.milestones.length, "Invalid milestone index");

        Milestone storage milestone = job.milestones[_milestoneIndex];
        require(milestone.status == MilestoneStatus.Funded, "Milestone not funded");

        milestone.status = MilestoneStatus.Released;
        
        require(paymentToken.transfer(job.freelancer, milestone.amount), "Payment transfer failed");

        emit MilestoneReleased(_jobId, _milestoneIndex, job.freelancer, milestone.amount);
    }

    function completeJob(uint256 _jobId) external nonReentrant {
        Job storage job = jobs[_jobId];
        require(job.client == msg.sender, "Not job owner");
        require(job.status == JobStatus.InProgress, "Invalid job status");

        bool allMilestonesReleased = true;
        for(uint i = 0; i < job.milestones.length; i++) {
            if (job.milestones[i].status != MilestoneStatus.Released) {
                allMilestonesReleased = false;
                break;
            }
        }
        require(allMilestonesReleased, "All milestones must be released first");

        uint256 fee = (job.totalBudget * platformFee) / 10000;
        
        job.status = JobStatus.Completed;
        
        require(paymentToken.transfer(owner(), fee), "Fee transfer failed");

        emit JobCompleted(_jobId, job.client, job.freelancer);
    }

    function leaveRating(uint256 _jobId, uint8 _rating) external {
        Job storage job = jobs[_jobId];
        require(job.status == JobStatus.Completed, "Job not completed");
        require(msg.sender == job.client || msg.sender == job.freelancer, "Not a party to this job");
        require(!hasRated[_jobId][msg.sender], "Already rated");
        require(_rating >= 1 && _rating <= 5, "Rating must be between 1 and 5");

        hasRated[_jobId][msg.sender] = true;

        address ratedUser;
        if (msg.sender == job.client) {
            ratedUser = job.freelancer;
        } else {
            ratedUser = job.client;
        }

        UserProfile storage userProfile = userProfiles[ratedUser];
        userProfile.ratingSum += _rating;
        userProfile.ratingCount++;

        emit RatingGiven(_jobId, msg.sender, ratedUser, _rating);
    }

    function raiseDispute(uint256 _jobId) external {
        Job storage job = jobs[_jobId];
        require(job.status == JobStatus.InProgress, "Job not in progress");
        require(msg.sender == job.client || msg.sender == job.freelancer, "Not a party to this job");

        job.status = JobStatus.Disputed;
        emit JobDisputed(_jobId, msg.sender);
    }

    function resolveDispute(uint256 _jobId, uint256 _clientAmount, uint256 _freelancerAmount) external onlyOwner nonReentrant {
        Job storage job = jobs[_jobId];
        require(job.status == JobStatus.Disputed, "Job not disputed");
        require(_clientAmount + _freelancerAmount <= job.totalBudget, "Amounts must sum to no more than total budget");

        job.status = JobStatus.Cancelled;

        if (_clientAmount > 0) {
            require(paymentToken.transfer(job.client, _clientAmount), "Client refund failed");
        }
        if (_freelancerAmount > 0) {
            require(paymentToken.transfer(job.freelancer, _freelancerAmount), "Freelancer payment failed");
        }

        // Return any remaining escrowed funds (including platform fee) to the client
        uint256 jobEscrow = job.totalBudget + ((job.totalBudget * platformFee) / 10000);
        uint256 paidOut = _clientAmount + _freelancerAmount;
        uint256 toRefund = jobEscrow - paidOut;

        if (toRefund > 0) {
             require(paymentToken.transfer(job.client, toRefund), "Fee refund failed");
        }

        emit DisputeResolved(_jobId, msg.sender, _clientAmount, _freelancerAmount);
    }

    // Profile management
    function createProfile(
        string memory _name,
        string memory _skills,
        UserType _userType
    ) external {
        userProfiles[msg.sender] = UserProfile({
            name: _name,
            skills: _skills,
            ratingSum: 0,
            ratingCount: 0,
            isVerified: false,
            userType: _userType
        });
    }

    // Getters
    function getJob(uint256 _jobId) external view returns (Job memory) {
        return jobs[_jobId];
    }
    
    function getJobMilestones(uint256 _jobId) external view returns (Milestone[] memory) {
        return jobs[_jobId].milestones;
    }

    function getJobProposals(uint256 _jobId) external view returns (Proposal[] memory) {
        return jobProposals[_jobId];
    }

    function getUserProfile(address _user) external view returns (UserProfile memory) {
        return userProfiles[_user];
    }

    // Admin functions
    function updatePlatformFee(uint256 _newFee) external onlyOwner {
        require(_newFee <= 1000, "Fee too high"); // Max 10%
        platformFee = _newFee;
    }

    function verifyUser(address _user) external onlyOwner {
        userProfiles[_user].isVerified = true;
    }
}