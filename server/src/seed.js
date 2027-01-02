const { MONGO_URI, NODE_ENV } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { User } = require('./models/User');
const { Expense } = require('./models/Expense');
const { Budget } = require('./models/Budget');
const { toMonthKey } = require('./utils/dateUtils');

function daysAgo(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d;
}

function monthsAgo(months, day = 12) {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - months);
  d.setUTCDate(day);
  return d;
}

function daysFromNow(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

async function seed() {
  if (NODE_ENV !== 'development') {
    throw new Error('Database fixtures are for local development only.');
  }

  const accounts = ['admin', 'member'].map((role) => {
    const prefix = 'SEED_' + role.toUpperCase();
    const email = process.env[prefix + '_EMAIL']?.trim().toLowerCase();
    const password = process.env[prefix + '_PASSWORD'];
    if (!email || !password || password.length < 12) {
      throw new Error('Set ' + prefix + '_EMAIL and ' + prefix + '_PASSWORD (12+ characters) in server/.env.');
    }
    return { role, email, password };
  });
  if (accounts[0].email === accounts[1].email || accounts[0].password === accounts[1].password) {
    throw new Error('Choose distinct emails and passwords for the local test accounts.');
  }

  await connectDB(MONGO_URI);
  if (await User.exists({ email: { $in: accounts.map(({ email }) => email) } })) {
    console.log('[seed] A test account already exists. Skipping setup to preserve existing data.');
    await disconnectDB();
    return;
  }

  const users = await Promise.all(accounts.map(async ({ role, email, password }) => ({
    name: role === 'admin' ? 'Test Administrator' : 'Test Member',
    email,
    passwordHash: await User.hashPassword(password),
    role,
    currency: 'INR',
    teamName: 'Demo Team',
  })));
  const [adminUser, memberUser] = await User.insertMany(users);

  const memberExpenses = [
    // Current month personal
    {
      user: memberUser._id,
      scope: 'personal',
      title: 'Home Fiber Internet',
      amount: 1199,
      category: 'Utilities',
      date: daysAgo(3),
      paymentMethod: 'UPI',
      status: 'approved',
      isRecurring: true,
      recurringFrequency: 'monthly',
      nextDueDate: daysFromNow(27),
      notes: 'ACT Fibernet 300 Mbps plan',
    },
    {
      user: memberUser._id,
      scope: 'personal',
      title: 'Groceries & Weekly Produce',
      amount: 3450,
      category: 'Food & Dining',
      date: daysAgo(2),
      paymentMethod: 'UPI',
      status: 'approved',
      notes: 'Supermarket haul',
    },
    {
      user: memberUser._id,
      scope: 'personal',
      title: 'Apartment Rent',
      amount: 14500,
      category: 'Housing',
      date: daysAgo(6),
      paymentMethod: 'Bank Transfer',
      status: 'approved',
      isRecurring: true,
      recurringFrequency: 'monthly',
      nextDueDate: daysFromNow(24),
    },
    {
      user: memberUser._id,
      scope: 'personal',
      title: 'System Design Course',
      amount: 2499,
      category: 'Education',
      date: daysAgo(8),
      paymentMethod: 'Card',
      status: 'approved',
    },
    {
      user: memberUser._id,
      scope: 'personal',
      title: 'Weekend Dinner',
      amount: 1850,
      category: 'Food & Dining',
      date: daysAgo(5),
      paymentMethod: 'Card',
      status: 'approved',
    },
    // Current month team
    {
      user: memberUser._id,
      scope: 'team',
      teamName: 'Demo Team',
      title: 'AWS Staging Cluster',
      amount: 6400,
      category: 'Cloud & Infra',
      date: daysAgo(4),
      paymentMethod: 'Company Card',
      status: 'pending',
      isRecurring: true,
      recurringFrequency: 'monthly',
      nextDueDate: daysFromNow(5),
      notes: 'EC2 + RDS dev environment',
    },
    {
      user: memberUser._id,
      scope: 'team',
      teamName: 'Demo Team',
      title: 'GitHub Copilot Business',
      amount: 1600,
      category: 'SaaS & Tools',
      date: daysAgo(7),
      paymentMethod: 'Company Card',
      status: 'approved',
      isRecurring: true,
      recurringFrequency: 'monthly',
      nextDueDate: daysFromNow(23),
    },
    {
      user: memberUser._id,
      scope: 'team',
      teamName: 'Demo Team',
      title: 'Team Sprint Offsite Cab',
      amount: 920,
      category: 'Travel',
      date: daysAgo(1),
      paymentMethod: 'UPI',
      status: 'pending',
      notes: 'Reimbursement claim',
    },
    // Historical months for 6-month trend chart
    {
      user: memberUser._id,
      scope: 'personal',
      title: 'Rent & Utilities',
      amount: 15800,
      category: 'Housing',
      date: monthsAgo(1, 5),
      paymentMethod: 'Bank Transfer',
      status: 'approved',
    },
    {
      user: memberUser._id,
      scope: 'team',
      teamName: 'Demo Team',
      title: 'AWS + Monitoring',
      amount: 7200,
      category: 'Cloud & Infra',
      date: monthsAgo(1, 14),
      paymentMethod: 'Company Card',
      status: 'reimbursed',
    },
    {
      user: memberUser._id,
      scope: 'personal',
      title: 'Monthly Living & Dining',
      amount: 18400,
      category: 'Food & Dining',
      date: monthsAgo(2, 10),
      paymentMethod: 'Card',
      status: 'approved',
    },
    {
      user: memberUser._id,
      scope: 'team',
      teamName: 'Demo Team',
      title: 'Domain & SSL Renewals',
      amount: 4200,
      category: 'Cloud & Infra',
      date: monthsAgo(2, 18),
      paymentMethod: 'Company Card',
      status: 'approved',
    },
    {
      user: memberUser._id,
      scope: 'personal',
      title: 'Rent & Essentials',
      amount: 17100,
      category: 'Housing',
      date: monthsAgo(3, 6),
      paymentMethod: 'Bank Transfer',
      status: 'approved',
    },
    {
      user: memberUser._id,
      scope: 'personal',
      title: 'Health Checkup & Gym',
      amount: 12900,
      category: 'Health',
      date: monthsAgo(4, 15),
      paymentMethod: 'Card',
      status: 'approved',
    },
    {
      user: memberUser._id,
      scope: 'team',
      teamName: 'Demo Team',
      title: 'CI/CD Runner Credits',
      amount: 5500,
      category: 'Cloud & Infra',
      date: monthsAgo(4, 20),
      paymentMethod: 'Company Card',
      status: 'approved',
    },
    {
      user: memberUser._id,
      scope: 'personal',
      title: 'Laptop Desk Setup',
      amount: 14800,
      category: 'Office',
      date: monthsAgo(5, 11),
      paymentMethod: 'Card',
      status: 'approved',
    },
  ];

  const adminExpenses = [
    {
      user: adminUser._id,
      scope: 'team',
      teamName: 'Demo Team',
      title: 'MongoDB Atlas M10 Production',
      amount: 4800,
      category: 'Cloud & Infra',
      date: daysAgo(2),
      paymentMethod: 'Company Card',
      status: 'approved',
      isRecurring: true,
      recurringFrequency: 'monthly',
      nextDueDate: daysFromNow(28),
    },
    {
      user: adminUser._id,
      scope: 'personal',
      title: 'Coffee & Coworking Pass',
      amount: 2200,
      category: 'Office',
      date: daysAgo(3),
      paymentMethod: 'Card',
      status: 'approved',
    },
  ];

  await Expense.insertMany([...memberExpenses, ...adminExpenses]);

  const currentMonth = toMonthKey();
  await Budget.insertMany([
    {
      user: memberUser._id,
      scope: 'personal',
      category: 'Overall',
      month: currentMonth,
      limitAmount: 28000,
    },
    {
      user: memberUser._id,
      scope: 'personal',
      category: 'Food & Dining',
      month: currentMonth,
      limitAmount: 6000,
    },
    {
      user: memberUser._id,
      scope: 'team',
      category: 'Cloud & Infra',
      month: currentMonth,
      limitAmount: 7500,
    },
    {
      user: adminUser._id,
      scope: 'team',
      category: 'Overall',
      month: currentMonth,
      limitAmount: 20000,
    },
  ]);

  console.log('[seed] Done!');
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('[seed] Failed:', err.name === 'Error' ? err.message : err.name);
  await disconnectDB();
  process.exit(1);
});
