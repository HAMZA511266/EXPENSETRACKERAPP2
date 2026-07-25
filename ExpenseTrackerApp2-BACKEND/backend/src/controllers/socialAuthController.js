const {OAuth2Client} = require('google-auth-library');
const appleSignin = require('apple-signin-auth');
const crypto = require('crypto');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const {toPublicUser} = require('./authController');

const googleClient = process.env.GOOGLE_CLIENT_ID
  ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID)
  : null;

// Finds an existing user by email, or creates one. Social-auth users get a
// random unusable password (they can never log in with it — only via
// Google/Apple, or by using "forgot password" to set a real one later).
async function findOrCreateSocialUser({name, email}) {
  let user = await User.findOne({email: email.toLowerCase().trim()});
  if (user) return user;

  const randomPassword = crypto.randomBytes(32).toString('hex');
  user = await User.create({
    name: name || 'SpendWise User',
    email: email.toLowerCase().trim(),
    password: randomPassword,
  });
  return user;
}

// POST /api/auth/google — body: { idToken }
// idToken comes from the frontend's Google Sign-In flow (expo-auth-session).
// We verify it against Google's servers here — this is the step that makes
// it a REAL sign-in rather than trusting whatever the client claims.
async function googleAuth(req, res) {
  if (!googleClient) {
    return res.status(501).json({
      message: 'Google Sign-In is not configured on this server. Set GOOGLE_CLIENT_ID in .env.',
    });
  }

  const {idToken} = req.body;
  if (!idToken) {
    return res.status(400).json({message: 'idToken is required'});
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch (err) {
    return res.status(401).json({message: 'Invalid Google token'});
  }

  if (!payload?.email) {
    return res.status(401).json({message: 'Google token did not include an email'});
  }

  const user = await findOrCreateSocialUser({name: payload.name, email: payload.email});
  const token = generateToken(user._id);
  res.json({user: toPublicUser(user), token});
}

// POST /api/auth/apple — body: { identityToken, fullName? }
// Apple only sends the user's name on their VERY FIRST sign-in ever, so the
// frontend must capture and forward it that one time (see SocialAuthSheet).
async function appleAuth(req, res) {
  if (!process.env.APPLE_CLIENT_ID) {
    return res.status(501).json({
      message: 'Apple Sign-In is not configured on this server. Set APPLE_CLIENT_ID in .env.',
    });
  }

  const {identityToken, fullName} = req.body;
  if (!identityToken) {
    return res.status(400).json({message: 'identityToken is required'});
  }

  let payload;
  try {
    payload = await appleSignin.verifyIdToken(identityToken, {
      audience: process.env.APPLE_CLIENT_ID,
      ignoreExpiration: false,
    });
  } catch (err) {
    return res.status(401).json({message: 'Invalid Apple token'});
  }

  if (!payload?.email) {
    return res.status(401).json({message: 'Apple token did not include an email'});
  }

  const user = await findOrCreateSocialUser({name: fullName, email: payload.email});
  const token = generateToken(user._id);
  res.json({user: toPublicUser(user), token});
}

module.exports = {googleAuth, appleAuth};
