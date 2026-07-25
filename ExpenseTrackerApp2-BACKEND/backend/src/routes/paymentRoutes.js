const express = require('express');
const {protect} = require('../middleware/auth');
const {
  createCheckoutSession,
  getProStatus,
  handleWebhook,
  successPage,
  cancelPage,
} = require('../controllers/paymentController');

const router = express.Router();

// Public — Stripe calls this server-to-server, and the browser lands on the
// confirmation pages directly. None of these carry a user JWT.
router.post('/webhook', handleWebhook);
router.get('/success', successPage);
router.get('/cancel', cancelPage);

router.use(protect);
router.post('/create-checkout-session', createCheckoutSession);
router.get('/status', getProStatus);

module.exports = router;
