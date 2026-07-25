const stripe = require('../config/stripe');
const User = require('../models/User');

const TIER_PRICE_ENV = {
  monthly: 'STRIPE_PRICE_ID_MONTHLY',
  yearly:  'STRIPE_PRICE_ID_YEARLY',
};

function backendUrl() {
  return (process.env.BACKEND_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, '');
}

// POST /api/payments/create-checkout-session  { tier: 'monthly' | 'yearly', redirectUrl? }
// Returns a Stripe-hosted Checkout URL — the app opens this in an in-app
// browser (expo-web-browser) rather than using the native Stripe SDK, which
// needs a custom dev build and won't run in Expo Go.
async function createCheckoutSession(req, res) {
  const {tier, redirectUrl} = req.body;
  const priceEnvKey = TIER_PRICE_ENV[tier];
  if (!priceEnvKey) {
    return res.status(400).json({message: "tier must be 'monthly' or 'yearly'"});
  }

  const priceId = process.env[priceEnvKey];
  if (!priceId) {
    return res.status(500).json({message: `Pro checkout isn't set up yet on the server — missing ${priceEnvKey} in .env`});
  }

  const user = await User.findById(req.user._id).select('+stripeCustomerId');

  // Reuse the same Stripe Customer across sessions instead of creating a new
  // one every time the user opens the upgrade sheet.
  let customerId = user.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      name: user.name,
      metadata: {userId: user._id.toString()},
    });
    customerId = customer.id;
    user.stripeCustomerId = customerId;
    await user.save();
  }

  // If the app sent its own deep link (Linking.createURL('payment-complete')
  // from ProUpgradeModal, e.g. "spendwise://payment-complete"), send Stripe
  // straight there instead of our own server page — WebBrowser.openAuthSessionAsync
  // on the client is watching for exactly that URL and will auto-close the
  // browser and hand control back to the app the instant Stripe redirects to
  // it. The ?status= query param lets us tell success from cancel apart in
  // logs/analytics later; the client doesn't need to parse it since it always
  // re-verifies via GET /payments/status afterwards regardless of which
  // branch Stripe took.
  // Falls back to the old server-rendered pages when no redirectUrl is sent
  // (e.g. testing a Checkout link directly in a browser, outside the app).
  const successUrl = redirectUrl ? `${redirectUrl}?status=success` : `${backendUrl()}/api/payments/success`;
  const cancelUrl   = redirectUrl ? `${redirectUrl}?status=cancel`  : `${backendUrl()}/api/payments/cancel`;

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    client_reference_id: user._id.toString(),
    line_items: [{price: priceId, quantity: 1}],
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {userId: user._id.toString(), tier},
  });

  res.json({url: session.url});
}

// GET /api/payments/status — the app calls this right after the in-app
// browser closes, to find out whether the webhook already marked the
// subscription active (it usually beats the browser closing, but this lets
// the app poll a couple of times if it hasn't yet).
async function getProStatus(req, res) {
  res.json({
    isPro:    req.user.isPro,
    proTier:  req.user.proTier,
    proSince: req.user.proSince,
  });
}

// POST /api/payments/webhook — called directly by Stripe's servers, never by
// the app. Needs the raw request body for signature verification; app.js
// captures that into req.rawBody via express.json()'s verify option.
async function handleWebhook(req, res) {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Stripe webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const userId = session.client_reference_id || session.metadata?.userId;
        const tier = session.metadata?.tier || null;
        if (userId) {
          await User.findByIdAndUpdate(userId, {
            isPro: true,
            proTier: tier,
            proSince: new Date(),
            stripeCustomerId: session.customer,
            stripeSubscriptionId: session.subscription,
          });
        }
        break;
      }

      // Covers cancellations, failed renewals, etc. — anything that changes
      // whether the subscription is actually active right now.
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        const isActive = subscription.status === 'active' || subscription.status === 'trialing';
        const user = await User.findOne({stripeSubscriptionId: subscription.id});
        if (user) {
          user.isPro = isActive;
          if (!isActive) user.proTier = null;
          await user.save();
        }
        break;
      }

      default:
        break; // ignore event types we don't act on
    }

    res.json({received: true});
  } catch (err) {
    console.error('Error processing Stripe webhook:', event.type, err.message);
    // Still acknowledge receipt — a bug on our end won't be fixed by Stripe
    // retrying the same event forever, and this avoids a retry storm.
    res.status(200).json({received: true, processingError: true});
  }
}

// Plain confirmation pages the BROWSER lands on after Checkout, used only as
// a fallback when the app didn't send a redirectUrl. The app doesn't rely on
// catching these as a deep link — it just re-checks /api/payments/status
// once the in-app browser closes — so these only need to look reasonable for
// the moment the user glances at them.
function successPage(req, res) {
  res.send(`<html><body style="font-family:-apple-system,Helvetica,sans-serif;text-align:center;padding:60px 24px;background:#0F0F18;color:#F1F5F9;">
    <div style="font-size:40px;margin-bottom:12px;">🎉</div>
    <h2 style="margin:0 0 8px;">Payment successful</h2>
    <p style="color:rgba(255,255,255,0.60);">You can close this window and return to the app.</p>
  </body></html>`);
}

function cancelPage(req, res) {
  res.send(`<html><body style="font-family:-apple-system,Helvetica,sans-serif;text-align:center;padding:60px 24px;background:#0F0F18;color:#F1F5F9;">
    <h2 style="margin:0 0 8px;">Payment canceled</h2>
    <p style="color:rgba(255,255,255,0.60);">No charge was made. You can close this window and return to the app.</p>
  </body></html>`);
}

module.exports = {createCheckoutSession, getProStatus, handleWebhook, successPage, cancelPage};