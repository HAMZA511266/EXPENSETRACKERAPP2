const express = require('express');
const path = require('path');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const {notFound, errorHandler} = require('./middleware/errorHandler');

const app = express();

// ── Global middleware ─────────────────────────────────────────────────────
app.use(cors({origin: process.env.CORS_ORIGIN || '*'}));
// verify captures the raw bytes into req.rawBody for every request —
// req.body still parses normally for every route; only the Stripe webhook
// handler actually needs req.rawBody, for signature verification.
app.use(express.json({
  verify: (req, res, buf) => { req.rawBody = buf; },
}));
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());

// Serves uploaded avatar images directly — e.g. a file saved to
// backend/uploads/avatars/<id>.jpg becomes reachable at
// http://<host>:<port>/uploads/avatars/<id>.jpg
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));             // request logging while developing
}

// ── Health check — hit this from a browser or Postman to confirm the API is alive ──
app.get('/api/health', (req, res) => {
  res.json({status: 'ok', time: new Date().toISOString()});
});

// ── Feature routes ────────────────────────────────────────────────────────
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/expenses', require('./routes/expenseRoutes'));
app.use('/api/goals', require('./routes/goalRoutes'));
app.use('/api/subscriptions', require('./routes/subscriptionRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/users', require('./routes/userRoutes'));

// ── 404 + error handling — must be registered last ───────────────────────
app.use(notFound);
app.use(errorHandler);

module.exports = app;
