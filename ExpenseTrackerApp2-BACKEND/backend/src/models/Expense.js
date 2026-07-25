const mongoose = require('mongoose');

// Field names here match exactly what TransactionsScreen.js already reads/writes
// (desc, cat, emoji) rather than generic names — avoids rewriting the screen.
const expenseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount cannot be negative'],
    },
    cat: {
      type: String,
      required: [true, 'Category is required'],
      default: 'Other', // e.g. "Food", "Transport" — display name, not a lowercase key
    },
    desc: {
      type: String,
      default: '',
      trim: true,
    },
    emoji: {
      type: String,
      default: '💸',
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    isIncome: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('Expense', expenseSchema);
