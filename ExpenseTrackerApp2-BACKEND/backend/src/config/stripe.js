const Stripe = require('stripe');

if (!process.env.STRIPE_SECRET_KEY) {
  console.warn(
    'Stripe is not configured — STRIPE_SECRET_KEY is missing from .env. ' +
    'Payment endpoints will fail with a clear error until it is set. See .env.example.'
  );
}

// The SDK doesn't make a network call just from being constructed, so this is
// safe to require even before a real key is set — the failure (if any) shows
// up clearly the first time an endpoint actually calls the Stripe API.
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_not_configured');

module.exports = stripe;
