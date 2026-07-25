const Expense = require('../models/Expense');

// GET /api/expenses
async function getExpenses(req, res) {
  const expenses = await Expense.find({user: req.user._id}).sort({date: -1});
  res.json({expenses});
}

// POST /api/expenses
async function createExpense(req, res) {
  const {amount, cat, desc, emoji, date, isIncome} = req.body;

  if (amount === undefined || amount === null) {
    return res.status(400).json({message: 'Amount is required'});
  }

  const expense = await Expense.create({
    user: req.user._id,
    amount,
    cat,
    desc,
    emoji,
    date,
    isIncome: !!isIncome,
  });

  res.status(201).json({expense});
}

// PUT /api/expenses/:id
async function updateExpense(req, res) {
  const expense = await Expense.findById(req.params.id);

  if (!expense) {
    return res.status(404).json({message: 'Expense not found'});
  }
  if (expense.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({message: 'Not authorized to modify this expense'});
  }

  const {amount, cat, desc, emoji, date, isIncome} = req.body;
  if (amount !== undefined)   expense.amount = amount;
  if (cat !== undefined)      expense.cat = cat;
  if (desc !== undefined)     expense.desc = desc;
  if (emoji !== undefined)    expense.emoji = emoji;
  if (date !== undefined)     expense.date = date;
  if (isIncome !== undefined) expense.isIncome = !!isIncome;

  await expense.save();
  res.json({expense});
}

// DELETE /api/expenses/:id
async function deleteExpense(req, res) {
  const expense = await Expense.findById(req.params.id);

  if (!expense) {
    return res.status(404).json({message: 'Expense not found'});
  }
  if (expense.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({message: 'Not authorized to delete this expense'});
  }

  await expense.deleteOne();
  res.json({message: 'Expense deleted', id: req.params.id});
}

module.exports = {getExpenses, createExpense, updateExpense, deleteExpense};
