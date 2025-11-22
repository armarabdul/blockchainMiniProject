// Mock escrow service and auth middleware before loading the app
jest.mock('../src/services/escrow.service', () => ({
  createEscrow: jest.fn(async (jobId, freelancer, milestones) => ({ txHash: '0xabc', escrowId: '1' })),
  depositServer: jest.fn(async (escrowId, milestoneIndex, amount) => ({ txHash: '0xdef' })),
  releaseMilestone: jest.fn(async (escrowId, milestoneIndex) => ({ txHash: '0xrel' })),
  refund: jest.fn(async (escrowId, milestoneIndex) => ({ txHash: '0xref' })),
  cancelEscrow: jest.fn(async (escrowId) => ({ txHash: '0xcancel' })),
  getEscrow: jest.fn(async (escrowId) => ({ jobId: 'job123', client: '0xclient', freelancer: '0xfreelancer', totalAmount: '1.0', canceled: false, milestoneCount: 1 })),
  getMilestone: jest.fn(async (escrowId, index) => ({ amount: '0.5', description: 'm1', funded: false, released: false, refunded: false }))
}));

jest.mock('../src/middleware/auth.middleware', () => ({
  authMiddleware: (req, res, next) => {
    // inject a fake user
    req.user = { id: 'test-user', address: '0xtest' };
    return next();
  }
}));

const request = require('supertest');
const app = require('../src/index');

describe('Escrow routes', () => {
  test('GET /api/escrow/:id should return escrow data', async () => {
    const res = await request(app).get('/api/escrow/1');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body.result).toHaveProperty('jobId', 'job123');
  });

  test('POST /api/escrow/create should create an escrow', async () => {
    const payload = { jobId: 'job123', freelancer: '0xfreelancer', milestones: [{ description: 'm1', amount: '0.5' }] };
    const res = await request(app).post('/api/escrow/create').send(payload).set('Accept', 'application/json');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body.result).toHaveProperty('escrowId', '1');
  });

  test('POST /api/escrow/:id/deposit should deposit', async () => {
    const res = await request(app).post('/api/escrow/1/deposit').send({ milestoneIndex: 0, amount: '0.5' });
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.result).toHaveProperty('txHash');
  });

  test('POST /api/escrow/:id/release should release milestone', async () => {
    const res = await request(app).post('/api/escrow/1/release').send({ milestoneIndex: 0 });
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('POST /api/escrow/:id/refund should refund milestone', async () => {
    const res = await request(app).post('/api/escrow/1/refund').send({ milestoneIndex: 0 });
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('POST /api/escrow/:id/cancel should cancel escrow', async () => {
    const res = await request(app).post('/api/escrow/1/cancel');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
