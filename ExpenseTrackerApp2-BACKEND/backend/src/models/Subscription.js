const mongoose = require('mongoose');

// Field names here match exactly what TransactionsScreen.js already reads/writes
// for its subscription cards — same approach as Expense.js and Goal.js.
const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Subscription name is required'],
      trim: true,
    },
    color: {
      type: String,
      default: '#818CF8',
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0.01, 'Price must be greater than 0'],
    },
    // 'mo' | 'wk' | 'yr' — matches the cycle values TransactionsScreen already uses
    cycle: {
      type: String,
      enum: ['mo', 'wk', 'yr'],
      default: 'mo',
    },
    // Stored as YYYY-MM-DD, same convention as Goal.deadline — the screen
    // displays/edits it directly with no Date parsing.
    dueDate: {
      type: String,
      required: [true, 'Due date is required'],
    },
    isPaid: {
      type: Boolean,
      default: false,
    },
    lastPaidDate: {
      type: String,
      default: null,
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

module.exports = mongoose.model('Subscription', subscriptionSchema);
