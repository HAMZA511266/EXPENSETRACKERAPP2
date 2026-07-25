const crypto = require('crypto');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const {sendPasswordResetEmail} = require('../utils/sendEmail');

const RESET_CODE_TTL_MS   = 15 * 60 * 1000; // 15 minutes — matches the UI copy
const RESET_CODE_COOLDOWN = 60 * 1000;      // min gap between two send requests
const MAX_RESET_ATTEMPTS  = 5;               // wrong-code guesses before requiring a fresh code

function hashCode(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

// Shape the user object the same way every time we send one back to the app —
// never send the password field, even hashed.
function toPublicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    location: user.location,
    bio: user.bio,
    avatar: user.avatar,
    currency: user.currency,
    budgets: user.budgets,
    points: user.points,
    badges: user.badges,
    streak: user.streak,
    isNewUser: user.isNewUser,
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register
async function register(req, res) {
  const {name, email, password} = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({message: 'Name, email, and password are all required'});
  }
  if (password.length < 8) {
    return res.status(400).json({message: 'Password must be at least 8 characters'});
  }

  const existing = await User.findOne({email: email.toLowerCase().trim()});
  if (existing) {
    return res.status(409).json({message: 'An account with this email already exists'});
  }

  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password, // gets hashed automatically by the pre('save') hook in User.js
  });

  const token = generateToken(user._id);
  res.status(201).json({user: toPublicUser(user), token});
}

// POST /api/auth/login
async function login(req, res) {
  const {email, password} = req.body;

  if (!email || !password) {
    return res.status(400).json({message: 'Email and password are required'});
  }

  // .select('+password') because the schema excludes it by default
  const user = await User.findOne({email: email.toLowerCase().trim()}).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    // Deliberately vague — don't reveal whether the email or the password was wrong
    return res.status(401).json({message: 'Invalid email or password'});
  }

  const token = generateToken(user._id);
  res.json({user: toPublicUser(user), token});
}

// GET /api/auth/me — requires the `protect` middleware to have run first
async function getMe(req, res) {
  // req.user was attached by the protect middleware
  res.json({user: toPublicUser(req.user)});
}

// POST /api/auth/forgot-password  { email }
// Always responds with the same generic message, whether or not the email is
// registered — this endpoint must never reveal which emails have accounts.
async function forgotPassword(req, res) {
  const {email} = req.body;
  if (!email) {
    return res.status(400).json({message: 'Email is required'});
  }

  const user = await User.findOne({email: email.toLowerCase().trim()})
    .select('+resetCodeExpires');

  if (user) {
    // Cheap anti-spam guard — don't let a script fire off a new code every
    // request and flood the inbox. Only blocks re-sends; the generic
    // response below is identical either way.
    const stillCoolingDown =
      user.resetCodeExpires &&
      user.resetCodeExpires.getTime() - RESET_CODE_TTL_MS + RESET_CODE_COOLDOWN > Date.now();

    if (!stillCoolingDown) {
      const code = String(crypto.randomInt(100000, 1000000)); // 6 digits, zero-padded by range

      user.resetCodeHash     = hashCode(code);
      user.resetCodeExpires  = new Date(Date.now() + RESET_CODE_TTL_MS);
      user.resetCodeAttempts = 0;
      await user.save();

      try {
        await sendPasswordResetEmail(user.email, code);
      } catch (err) {
        console.error('Failed to send password reset email:', err.message);
        // Deliberately not surfaced to the client — see generic response below.
      }
    }
  }

  res.json({message: 'If an account exists for that email, a reset code has been sent.'});
}

// POST /api/auth/reset-password  { email, code, newPassword }
async function resetPassword(req, res) {
  const {email, code, newPassword} = req.body;

  if (!email || !code || !newPassword) {
    return res.status(400).json({message: 'Email, code, and new password are all required'});
  }
  if (newPassword.length < 8) {
    return res.status(400).json({message: 'Password must be at least 8 characters'});
  }

  const user = await User.findOne({email: email.toLowerCase().trim()})
    .select('+resetCodeHash +resetCodeExpires +resetCodeAttempts');

  if (!user || !user.resetCodeHash || !user.resetCodeExpires) {
    return res.status(400).json({message: 'Invalid or expired code'});
  }
  if (user.resetCodeExpires.getTime() < Date.now()) {
    return res.status(400).json({message: 'This code has expired — request a new one'});
  }
  if (user.resetCodeAttempts >= MAX_RESET_ATTEMPTS) {
    return res.status(429).json({message: 'Too many incorrect attempts — request a new code'});
  }

  if (hashCode(code.trim()) !== user.resetCodeHash) {
    user.resetCodeAttempts += 1;
    await user.save();
    return res.status(400).json({message: 'Incorrect code'});
  }

  user.password = newPassword; // re-hashed automatically by the pre('save') hook
  // Use null, not undefined — Mongoose only reliably persists a cleared
  // select:false field on save() when it's set to a real value like null.
  user.resetCodeHash     = null;
  user.resetCodeExpires  = null;
  user.resetCodeAttempts = 0;
  await user.save();

  res.json({message: 'Password updated successfully'});
}

// POST /api/auth/mock-social  { name, email }
// ⚠️ NOT real authentication. This exists only to back the mock "Continue
// with Google/Apple" sheet (SocialAuthSheet.js), which fakes the whole OAuth
// flow client-side — no real Google/Apple/Firebase verification happens
// anywhere. Given just an email, this finds-or-creates that user and hands
// back a real session with NO password check at all, matching how actual
// social sign-in behaves (the provider vouches for the email; the app never
// sees or checks a password). That means anyone who knows a registered
// email can sign in as that user through this endpoint — acceptable for a
// course project's UI demo, but this must be removed or properly locked
// down before any real deployment with real user accounts.
async function mockSocialAuth(req, res) {
  const {name, email} = req.body;
  if (!email) {
    return res.status(400).json({message: 'Email is required'});
  }

  const normalizedEmail = email.toLowerCase().trim();
  let user = await User.findOne({email: normalizedEmail});

  if (!user) {
    // Long random password — this mock account never logs in with a
    // password of its own, so nothing ever needs to know this value.
    const randomPassword = crypto.randomBytes(32).toString('hex');
    user = await User.create({
      name: name || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      password: randomPassword,
    });
  }

  const token = generateToken(user._id);
  res.json({user: toPublicUser(user), token});
}

module.exports = {register, login, getMe, forgotPassword, resetPassword, mockSocialAuth, toPublicUser};
