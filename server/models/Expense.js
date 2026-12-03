const { Schema, model } = require('mongoose');
const ref = { type: Schema.Types.ObjectId, ref: 'User' };
module.exports = model('Expense', new Schema({
  group: { type: Schema.Types.ObjectId, ref: 'Group', required: true, index: true },
  description: { type: String, required: true, trim: true, maxlength: 100 },
  amount: { type: Number, required: true, min: 0.01 },
  paidBy: { ...ref, required: true },
  splitAmong: { type: [ref], validate: v => v.length > 0 },
  category: { type: String, enum: ['Food', 'Travel', 'Rent', 'Fun', 'Bills', 'Other'], default: 'Other' },
  type: { type: String, enum: ['expense', 'settlement'], default: 'expense' },
}, { timestamps: true }));
