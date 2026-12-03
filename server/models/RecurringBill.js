const { Schema, model } = require('mongoose');

module.exports = model('RecurringBill', new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  amount: { type: Number, required: true, min: 0.01 },
  frequency: { type: String, enum: ['Weekly', 'Monthly', 'Quarterly', 'Yearly'], default: 'Monthly' },
  nextDate: { type: Date, required: true },
  group: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  active: { type: Boolean, default: true },
}, { timestamps: true }));
