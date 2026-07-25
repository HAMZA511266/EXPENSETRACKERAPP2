const User = require('../models/User');
const Expense = require('../models/Expense');
const Goal = require('../models/Goal');
const {toPublicUser} = require('./authController');

// PUT /api/users/profile — matches EditProfileScreen's Save Changes button
async function updateProfile(req, res) {
  const {name, email, phone, location, bio, points, badges, streak, isNewUser} = req.body;
  const user = req.user; // attached by the protect middleware

  if (name !== undefined) {
    if (!name.trim()) {
      return res.status(400).json({message: 'Name cannot be empty'});
    }
    user.name = name.trim();
  }

  if (email !== undefined && email.trim().toLowerCase() !== user.email) {
    const newEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(newEmail)) {
      return res.status(400).json({message: 'Enter a valid email'});
    }
    const taken = await User.findOne({email: newEmail});
    if (taken) {
      return res.status(409).json({message: 'That email is already in use by another account'});
    }
    user.email = newEmail;
  }

  if (phone !== undefined)     user.phone = phone.trim();
  if (location !== undefined)  user.location = location.trim();
  if (bio !== undefined)       user.bio = bio.trim();

  // Gamification fields — optional, sent by the app after local point/badge changes
  if (points !== undefined)    user.points = points;
  if (badges !== undefined)    user.badges = badges;
  if (streak !== undefined)    user.streak = streak;
  if (isNewUser !== undefined) user.isNewUser = isNewUser;

  await user.save();
  res.json({user: toPublicUser(user)});
}

// PUT /api/users/currency — matches ProfileScreen's currency picker
async function updateCurrency(req, res) {
  const {code, symbol, rate, name, flag} = req.body;

  if (!code || !symbol || rate === undefined) {
    return res.status(400).json({message: 'code, symbol, and rate are required'});
  }

  req.user.currency = {code, symbol, rate, name: name || '', flag: flag || ''};
  await req.user.save();
  res.json({currency: req.user.currency});
}

// PUT /api/users/budgets — matches ProfileScreen's Budget Settings modal
// Body shape: { budgets: { monthly: 20000, food: 5000, transport: 2000, ... } }
async function updateBudgets(req, res) {
  const {budgets} = req.body;

  if (!budgets || typeof budgets !== 'object') {
    return res.status(400).json({message: 'budgets object is required'});
  }

  req.user.budgets = budgets;
  await req.user.save();
  res.json({budgets: req.user.budgets});
}

// GET /api/users/summary — pre-calculated numbers for Dashboard/Analytics/Profile,
// instead of the app fetching every expense and doing this math on-device.
async function getSummary(req, res) {
  const userId = req.user._id;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [allExpenses, monthExpenses, goals] = await Promise.all([
    Expense.find({user: userId}),
    Expense.find({user: userId, date: {$gte: startOfMonth}}),
    Goal.find({user: userId}),
  ]);

  const monthIncome = monthExpenses
    .filter(e => e.isIncome)
    .reduce((sum, e) => sum + e.amount, 0);
  const monthSpent = monthExpenses
    .filter(e => !e.isIncome)
    .reduce((sum, e) => sum + e.amount, 0);

  // Spending broken down by category, for pie/bar charts on Analytics
  const byCategory = {};
  monthExpenses
    .filter(e => !e.isIncome)
    .forEach(e => {
      byCategory[e.cat] = (byCategory[e.cat] || 0) + e.amount;
    });

  res.json({
    summary: {
      monthIncome,
      monthSpent,
      monthlyBalance: monthIncome - monthSpent,
      transactionCount: allExpenses.length,
      goalCount: goals.length,
      byCategory,
    },
    currency: req.user.currency,
    budgets: req.user.budgets,
    points: req.user.points,
    badges: req.user.badges,
    streak: req.user.streak,
  });
}

// POST /api/users/avatar — multipart/form-data, single 'avatar' file field
// (multer middleware in the route handles the actual file parsing/saving).
async function uploadAvatarHandler(req, res) {
  if (!req.file) {
    return res.status(400).json({message: 'No image file was received'});
  }

  req.user.avatar = `/uploads/avatars/${req.file.filename}`;
  await req.user.save();

  res.json({user: toPublicUser(req.user)});
}

module.exports = {updateProfile, updateCurrency, updateBudgets, getSummary, uploadAvatarHandler};
