const mongoose = require('mongoose');

// Field names here match exactly what GoalsScreen.js already reads/writes
// (name, target, saved, color) rather than generic names.
const goalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Goal name is required'],
      trim: true,
    },
    target: {
      type: Number,
      required: [true, 'Target amount is required'],
      min: [0.01, 'Target amount must be greater than 0'],
    },
    // Canonical storage field. GoalsScreen reads/writes this as `saved` —
    // see the virtual below, which maps saved -> currentAmount both ways.
    currentAmount: {
      type: Number,
      default: 0,
      min: [0, 'Current amount cannot be negative'],
    },
    icon: {
      type: String,
      default: '🎯',
    },
    color: {
      type: String,
      default: '#6366F1',
    },
    // Stored as a plain YYYY-MM-DD string — GoalsScreen displays it directly
    // without any Date parsing, so keeping it a String avoids format/timezone churn.
    deadline: {
      type: String,
      default: '',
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

goalSchema.virtual('saved')
  .get(function () { return this.currentAmount; })
  .set(function (v) { this.currentAmount = v; });

module.exports = mongoose.model('Goal', goalSchema);
