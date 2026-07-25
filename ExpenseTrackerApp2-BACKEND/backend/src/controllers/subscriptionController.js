const Subscription = require('../models/Subscription');

// GET /api/subscriptions
async function getSubscriptions(req, res) {
  const subscriptions = await Subscription.find({user: req.user._id}).sort({dueDate: 1});
  res.json({subscriptions});
}

// POST /api/subscriptions
async function createSubscription(req, res) {
  const {name, color, price, cycle, dueDate} = req.body;

  if (!name || !price || !dueDate) {
    return res.status(400).json({message: 'name, price, and dueDate are all required'});
  }

  const subscription = await Subscription.create({
    user: req.user._id,
    name,
    color,
    price,
    cycle,
    dueDate,
  });

  res.status(201).json({subscription});
}

// PUT /api/subscriptions/:id
async function updateSubscription(req, res) {
  const subscription = await Subscription.findById(req.params.id);

  if (!subscription) {
    return res.status(404).json({message: 'Subscription not found'});
  }
  if (subscription.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({message: 'Not authorized to modify this subscription'});
  }

  const {name, color, price, cycle, dueDate, isPaid, lastPaidDate} = req.body;
  if (name !== undefined)         subscription.name = name;
  if (color !== undefined)        subscription.color = color;
  if (price !== undefined)        subscription.price = price;
  if (cycle !== undefined)        subscription.cycle = cycle;
  if (dueDate !== undefined)      subscription.dueDate = dueDate;
  if (isPaid !== undefined)       subscription.isPaid = isPaid;
  if (lastPaidDate !== undefined) subscription.lastPaidDate = lastPaidDate;

  await subscription.save();
  res.json({subscription});
}

// PATCH /api/subscriptions/:id/pay
// Marks a subscription paid and rolls dueDate forward by its cycle — same math
// TransactionsScreen used to do on-device, now done server-side so it can't
// drift from what's actually persisted (mirrors goalController's /contribute).
async function markSubscriptionPaid(req, res) {
  const subscription = await Subscription.findById(req.params.id);

  if (!subscription) {
    return res.status(404).json({message: 'Subscription not found'});
  }
  if (subscription.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({message: 'Not authorized to modify this subscription'});
  }

  const today = new Date();
  const nextDue = new Date();
  if (subscription.cycle === 'mo') nextDue.setDate(nextDue.getDate() + 30);
  else if (subscription.cycle === 'wk') nextDue.setDate(nextDue.getDate() + 7);
  else if (subscription.cycle === 'yr') nextDue.setFullYear(nextDue.getFullYear() + 1);

  subscription.isPaid = true;
  subscription.lastPaidDate = today.toISOString().slice(0, 10);
  subscription.dueDate = nextDue.toISOString().slice(0, 10);

  await subscription.save();
  res.json({subscription});
}

// DELETE /api/subscriptions/:id
async function deleteSubscription(req, res) {
  const subscription = await Subscription.findById(req.params.id);

  if (!subscription) {
    return res.status(404).json({message: 'Subscription not found'});
  }
  if (subscription.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({message: 'Not authorized to delete this subscription'});
  }

  await subscription.deleteOne();
  res.json({message: 'Subscription deleted', id: req.params.id});
}

module.exports = {
  getSubscriptions,
  createSubscription,
  updateSubscription,
  markSubscriptionPaid,
  deleteSubscription,
};
