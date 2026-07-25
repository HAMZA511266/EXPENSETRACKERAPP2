const express = require('express');
const {protect} = require('../middleware/auth');
const {
  getSubscriptions,
  createSubscription,
  updateSubscription,
  markSubscriptionPaid,
  deleteSubscription,
} = require('../controllers/subscriptionController');

const router = express.Router();

router.use(protect);

router.get('/', getSubscriptions);
router.post('/', createSubscription);
router.put('/:id', updateSubscription);
router.patch('/:id/pay', markSubscriptionPaid);
router.delete('/:id', deleteSubscription);

module.exports = router;
