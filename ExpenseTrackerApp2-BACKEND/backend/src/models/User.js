const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Enter a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 8,
      select: false, // never return this field in queries unless explicitly asked
    },
    phone: {type: String, default: ''},
    location: {type: String, default: ''},
    bio: {type: String, default: ''},
    // Relative path like '/uploads/avatars/xxx.jpg' — the frontend combines
    // this with the same server root it already uses for API calls to build
    // the full image URL, so it keeps working no matter what LAN IP/host
    // you're currently running the backend on.
    avatar: {type: String, default: ''},

    // ── Pro subscription (Stripe) ──────────────────────────────────────────
    isPro:    {type: Boolean, default: false},
    proTier:  {type: String, enum: ['monthly', 'yearly', null], default: null},
    proSince: {type: Date, default: null},
    // Internal bookkeeping only — never returned unless explicitly selected.
    stripeCustomerId:     {type: String, default: null, select: false},
    stripeSubscriptionId: {type: String, default: null, select: false},

    // Mirrors the {code, symbol, rate} shape used in AppContext.js
    currency: {
      code:   {type: String, default: 'PKR'},
      symbol: {type: String, default: 'Rs'},
      rate:   {type: Number, default: 1},
      name:   {type: String, default: 'Pakistani Rupee'},
      flag:   {type: String, default: '🇵🇰'},
    },

    // Category -> monthly limit, matches ProfileScreen's SET_BUDGET shape
    budgets: {
      type: Map,
      of: Number,
      default: {},
    },

    points: {type: Number, default: 0},
    badges: {type: [String], default: []},
    streak: {type: Number, default: 0},
    isNewUser: {type: Boolean, default: true},

    // ── Password reset — set by forgotPassword, cleared by resetPassword ──────
    // Never returned by default queries; only pulled in explicitly with +select.
    resetCodeHash:     {type: String,  select: false, default: null},
    resetCodeExpires:  {type: Date,    select: false, default: null},
    resetCodeAttempts: {type: Number,  select: false, default: 0},
  },
  {timestamps: true} // adds createdAt / updatedAt automatically
);

// ── Hash the password automatically before saving ──────────────────────────
// Runs only when the password field is new or changed, so updating other
// profile fields (name, bio, etc.) doesn't re-hash an already-hashed password.
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// ── Instance method to check a plaintext password against the stored hash ──
userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
