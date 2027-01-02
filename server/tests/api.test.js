const { randomBytes } = require('node:crypto');
const testPassword = randomBytes(24).toString('hex');
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = randomBytes(32).toString('hex');

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');

const { createApp } = require('../src/app');
const { User } = require('../src/models/User');
const { toMonthKey, computeNextDueDate } = require('../src/utils/dateUtils');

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

  it('computes recurring dates without overflowing into the following month', () => {
    const january31 = new Date('2025-01-31T10:30:00.000Z');
    assert.equal(
      computeNextDueDate(january31, 'monthly').toISOString(),
      '2025-02-28T10:30:00.000Z'
    );
    assert.equal(
      computeNextDueDate(january31, 'quarterly').toISOString(),
      '2025-04-30T10:30:00.000Z'
    );
    assert.equal(
      computeNextDueDate(new Date('2024-02-29T10:30:00.000Z'), 'yearly').toISOString(),
      '2025-02-28T10:30:00.000Z'
    );
  });

  it('POST /api/auth/register creates a member and prevents duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test Member',
      email: 'owner@example.test',
      password: testPassword,
      role: 'admin', // should be ignored by server
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'member');
    assert.ok(res.body.token);
    memberToken = res.body.token;

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Test Member',
      email: 'owner@example.test',
      password: testPassword,
    });
    assert.equal(dup.status, 409);
  });

  it('login records real-time activity and GET /auth/session reports live session', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'owner@example.test', password: testPassword });
    assert.equal(login.status, 200);
    // register counted as 1, this explicit login is the 2nd
    assert.equal(login.body.user.loginCount, 2);
    assert.ok(login.body.user.lastLoginAt);
    assert.equal(login.body.user.passwordHash, undefined);
    const loginToken = login.body.token;

    const noAuth = await request(app).get('/api/auth/session');
    assert.equal(noAuth.status, 401);

    const res = await request(app)
      .get('/api/auth/session')
      .set('Authorization', `Bearer ${loginToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, 'owner@example.test');
    assert.equal(res.body.user.loginCount, 2);
    assert.ok(res.body.session.serverTime);
    assert.ok(new Date(res.body.session.expiresAt).getTime() > Date.now());
    assert.ok(new Date(res.body.session.issuedAt).getTime() <= Date.now());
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

    const overallBudget = await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        scope: 'personal',
        category: 'Overall',
        month,
        limitAmount: 1000,
      });
    assert.equal(overallBudget.status, 200);

    const listRes = await request(app)
      .get('/api/budgets')
      .query({ month })
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data[0].spent, 1250);
    assert.equal(listRes.body.data[0].status, 'exceeded');

    const dashboard = await request(app)
      .get('/api/analytics/dashboard')
      .query({ month, scope: 'all' })
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(dashboard.status, 200);
    assert.equal(dashboard.body.kpis.overallBudgetLimit, 1000);
    assert.equal(dashboard.body.kpis.budgetRemaining, -250);
  });

  it('coerces recurring booleans and sends promoted team expenses for approval', async () => {
    const created = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        title: 'One-off personal item',
        amount: 10,
        category: 'Other',
        isRecurring: 'false',
      });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.isRecurring, false);

    const promoted = await request(app)
      .patch(`/api/expenses/${created.body.data._id}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ scope: 'team' });
    assert.equal(promoted.status, 200);
    assert.equal(promoted.body.data.status, 'pending');
  });

  it('RBAC blocks member from /api/admin and allows admin to approve team expense', async () => {
    const forbidden = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(forbidden.status, 403);

    const passwordHash = await User.hashPassword(testPassword);
    await User.create({
      name: 'Admin User',
      email: 'reviewer@example.test',
      passwordHash,
      role: 'admin',
    });

    const loginAdmin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'reviewer@example.test', password: testPassword });
    adminToken = loginAdmin.body.token;

    const approveRes = await request(app)
      .patch(`/api/admin/team-expenses/${teamExpenseId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved' });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.data.status, 'approved');

    const editedTeamExpense = await request(app)
      .patch(`/api/expenses/${teamExpenseId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ amount: 1000 });
    assert.equal(editedTeamExpense.status, 200);
    assert.equal(editedTeamExpense.body.data.status, 'pending');

    const editedPersonalExpense = await request(app)
      .patch(`/api/expenses/${createdExpenseId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Unauthorized personal edit' });
    assert.equal(editedPersonalExpense.status, 403);
  });

  it('DELETE /api/expenses/:id removes expense', async () => {
    const del = await request(app)
      .delete(`/api/expenses/${createdExpenseId}`)
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(del.status, 200);
  });
});
