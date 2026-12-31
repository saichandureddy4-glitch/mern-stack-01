process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_expenselens_123456';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');

const { createApp } = require('../src/app');
const { User } = require('../src/models/User');
const { toMonthKey } = require('../src/utils/dateUtils');

const TEST_MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/expenselens_test';

let app;
let memberToken;
let adminToken;
let createdExpenseId;
let recurringExpenseId;
let teamExpenseId;

describe('ExpenseLens API Integration Tests', () => {
  before(async () => {
    await mongoose.connect(TEST_MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    await mongoose.connection.dropDatabase();
    app = createApp();
  });

  after(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  });

  it('GET /api/health returns connected status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  it('POST /api/auth/register creates a member and prevents duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test Member',
      email: 'member@test.dev',
      password: 'Password123!',
      role: 'admin', // should be ignored by server
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'member');
    assert.ok(res.body.token);
    memberToken = res.body.token;

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Test Member',
      email: 'member@test.dev',
      password: 'Password123!',
    });
    assert.equal(dup.status, 409);
  });

  it('GET /api/expenses rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/expenses');
    assert.equal(res.status, 401);
  });

  it('POST /api/expenses validates input and creates personal & recurring expenses', async () => {
    const bad = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ title: 'A', amount: -10, category: 'Food & Dining' });
    assert.equal(bad.status, 400);

    const created = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        scope: 'personal',
        title: 'Cloud Test Lab',
        amount: 1250,
        category: 'Cloud & Infra',
        paymentMethod: 'Card',
      });
    assert.equal(created.status, 201);
    createdExpenseId = created.body.data._id;

    const recurring = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        scope: 'team',
        teamName: 'Core Engineering',
        title: '=CMD|Test SaaS', // tests CSV formula neutralization too
        amount: 999,
        category: 'SaaS & Tools',
        isRecurring: true,
        recurringFrequency: 'monthly',
      });
    assert.equal(recurring.status, 201);
    assert.equal(recurring.body.data.status, 'pending');
    assert.ok(recurring.body.data.nextDueDate);
    recurringExpenseId = recurring.body.data._id;
    teamExpenseId = recurring.body.data._id;
  });

  it('POST /api/expenses/:id/log-payment logs payment and advances nextDueDate', async () => {
    const beforeRes = await request(app)
      .get(`/api/expenses/${recurringExpenseId}`)
      .set('Authorization', `Bearer ${memberToken}`);
    const oldDue = new Date(beforeRes.body.data.nextDueDate).getTime();

    const logRes = await request(app)
      .post(`/api/expenses/${recurringExpenseId}/log-payment`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({});
    assert.equal(logRes.status, 201);

    const newDue = new Date(logRes.body.data.recurringTemplate.nextDueDate).getTime();
    assert.ok(newDue > oldDue);
  });

  it('GET /api/expenses/export/csv neutralizes formula injection', async () => {
    const res = await request(app)
      .get('/api/expenses/export/csv')
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(res.status, 200);
    assert.match(res.text, /'=CMD\|Test SaaS/);
  });

  it('PUT /api/budgets and GET /api/budgets compute spent vs limit', async () => {
    const month = toMonthKey();
    const putRes = await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        scope: 'personal',
        category: 'Cloud & Infra',
        month,
        limitAmount: 1000,
      });
    assert.equal(putRes.status, 200);

    const listRes = await request(app)
      .get('/api/budgets')
      .query({ month })
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data[0].spent, 1250);
    assert.equal(listRes.body.data[0].status, 'exceeded');
  });

  it('RBAC blocks member from /api/admin and allows admin to approve team expense', async () => {
    const forbidden = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(forbidden.status, 403);

    const passwordHash = await User.hashPassword('Password123!');
    await User.create({
      name: 'Admin User',
      email: 'admin@test.dev',
      passwordHash,
      role: 'admin',
    });

    const loginAdmin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.dev', password: 'Password123!' });
    adminToken = loginAdmin.body.token;

    const approveRes = await request(app)
      .patch(`/api/admin/team-expenses/${teamExpenseId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved' });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.data.status, 'approved');
  });

  it('DELETE /api/expenses/:id removes expense', async () => {
    const del = await request(app)
      .delete(`/api/expenses/${createdExpenseId}`)
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(del.status, 200);
  });
});
