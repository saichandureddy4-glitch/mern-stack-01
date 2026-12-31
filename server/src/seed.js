const { MONGO_URI } = require('./config/env');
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
  await connectDB(MONGO_URI);

  console.log('[seed] Clearing existing demo users & data...');
  const demoEmails = ['demo@expenselens.dev', 'admin@expenselens.dev'];
  const existingUsers = await User.find({ email: { $in: demoEmails } }).select('_id');
  const existingIds = existingUsers.map((u) => u._id);
  if (existingIds.length > 0) {
    await Promise.all([
      Expense.deleteMany({ user: { $in: existingIds } }),
      Budget.deleteMany({ user: { $in: existingIds } }),
      User.deleteMany({ _id: { $in: existingIds } }),
    ]);
  }

  const passwordHash = await User.hashPassword('Password123!');

  const [adminUser, memberUser] = await User.create([
    {
      name: 'Arushi Admin',
      email: 'admin@expenselens.dev',
      passwordHash,
      role: 'admin',
      currency: 'INR',
      teamName: 'Platform Ops',
    },
    {
      name: 'Saichandu Demo',
      email: 'demo@expenselens.dev',
      passwordHash,
      role: 'member',
      currency: 'INR',
      teamName: 'Core Engineering',
    },
  ]);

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
      teamName: 'Core Engineering',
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
      teamName: 'Core Engineering',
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
      teamName: 'Core Engineering',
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
      teamName: 'Core Engineering',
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
      teamName: 'Core Engineering',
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
      teamName: 'Core Engineering',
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
      teamName: 'Platform Ops',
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
  console.log('  Demo Member -> email: demo@expenselens.dev  | password: Password123!');
  console.log('  Demo Admin  -> email: admin@expenselens.dev | password: Password123!');
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('[seed] Failed:', err);
  await disconnectDB();
  process.exit(1);
});
