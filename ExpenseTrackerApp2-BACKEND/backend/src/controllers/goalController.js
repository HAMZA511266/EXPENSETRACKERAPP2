const Goal = require('../models/Goal');

// GET /api/goals
async function getGoals(req, res) {
  const goals = await Goal.find({user: req.user._id}).sort({createdAt: -1});
  res.json({goals});
}

// POST /api/goals
async function createGoal(req, res) {
  const {name, target, saved, icon, color, deadline} = req.body;

  if (!name || !target) {
    return res.status(400).json({message: 'Name and target amount are required'});
  }

  const goal = await Goal.create({
    user: req.user._id,
    name,
    target,
    currentAmount: saved || 0,
    icon,
    color,
    deadline: deadline || '',
  });

  res.status(201).json({goal});
}

// PUT /api/goals/:id
async function updateGoal(req, res) {
  const goal = await Goal.findById(req.params.id);

  if (!goal) return res.status(404).json({message: 'Goal not found'});
  if (goal.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({message: 'Not authorized to modify this goal'});
  }

  const {name, target, saved, icon, color, deadline} = req.body;
  if (name !== undefined)     goal.name = name;
  if (target !== undefined)   goal.target = target;
  if (saved !== undefined)    goal.currentAmount = saved;
  if (icon !== undefined)     goal.icon = icon;
  if (color !== undefined)    goal.color = color;
  if (deadline !== undefined) goal.deadline = deadline;

  await goal.save();
  res.json({goal});
}

// PATCH /api/goals/:id/contribute — body: { amount: 500 }
async function contributeToGoal(req, res) {
  const goal = await Goal.findById(req.params.id);

  if (!goal) return res.status(404).json({message: 'Goal not found'});
  if (goal.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({message: 'Not authorized to modify this goal'});
  }

  const amount = Number(req.body.amount);
  if (!amount || amount <= 0) {
    return res.status(400).json({message: 'A positive contribution amount is required'});
  }

  goal.currentAmount += amount;
  await goal.save();
  res.json({goal});
}

// DELETE /api/goals/:id
async function deleteGoal(req, res) {
  const goal = await Goal.findById(req.params.id);

  if (!goal) return res.status(404).json({message: 'Goal not found'});
  if (goal.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({message: 'Not authorized to delete this goal'});
  }

  await goal.deleteOne();
  res.json({message: 'Goal deleted', id: req.params.id});
}

module.exports = {getGoals, createGoal, updateGoal, contributeToGoal, deleteGoal};
