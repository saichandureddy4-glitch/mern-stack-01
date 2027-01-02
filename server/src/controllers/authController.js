const { createHash } = require('node:crypto');
const bcrypt = require('bcryptjs');
const { User } = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken, setAuthCookie, clearAuthCookie } = require('../middleware/auth');

// The reserved login opens a sample workspace without issuing a database token.
const demoEmailDigest = '95e9796876d85da4a10ab80d9aef67178e1947d63e57874c16b64089c80cbf8f';
const demoPasswordHash = '$2a$12$3pT2IKAURcMv5fyDqiingupEEBvhOxlXNqf4D9pHjUPQivwrb3ORS';

function isDemoEmail(normalizedEmail) {
  return createHash('sha256').update(normalizedEmail).digest('hex') === demoEmailDigest;
}

async function recordLogin(user, req) {
  user.lastLoginAt = new Date();
  user.loginCount = (user.loginCount || 0) + 1;
  user.lastLoginIp = req.ip || '';
  await user.save();
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password, currency, teamName } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const existing = isDemoEmail(normalizedEmail) || await User.exists({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    role: 'member', // Prevent privilege escalation via self-registration
    currency: currency || 'INR',
    teamName: teamName || 'Core Engineering',
    lastLoginAt: new Date(),
    loginCount: 1,
    lastLoginIp: req.ip || '',
  });

  const token = signToken(user);
  setAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toJSON(),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  if (isDemoEmail(normalizedEmail)) {
    if (typeof password !== 'string' || !(await bcrypt.compare(password, demoPasswordHash))) {
      throw new ApiError(401, 'Invalid email or password.');
    }
    clearAuthCookie(res);
    return res.json({ success: true, isDemo: true });
  }

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  await recordLogin(user, req);

  const token = signToken(user);
  setAuthCookie(res, token);

  res.json({
    success: true,
    message: 'Logged in successfully.',
    token,
    user: user.toJSON(),
  });
});

const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toJSON(),
  });
});

// Live session info for the signed-in credentials (token times + login activity)
const getSession = asyncHandler(async (req, res) => {
  const payload = req.tokenPayload || {};
  res.json({
    success: true,
    session: {
      issuedAt: payload.iat ? new Date(payload.iat * 1000).toISOString() : null,
      expiresAt: payload.exp ? new Date(payload.exp * 1000).toISOString() : null,
      serverTime: new Date().toISOString(),
    },
    user: req.user.toJSON(),
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'email', 'currency', 'teamName'];
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = field === 'email' ? req.body[field].toLowerCase().trim() : req.body[field];
    }
  }

  if (updates.email && updates.email !== req.user.email) {
    const existing = isDemoEmail(updates.email) || await User.exists({ email: updates.email, _id: { $ne: req.user._id } });
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists.');
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.json({
    success: true,
    message: 'Profile updated.',
    user: user.toJSON(),
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+passwordHash');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.passwordHash = await User.hashPassword(newPassword);
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully.',
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  getSession,
  updateProfile,
  changePassword,
};
