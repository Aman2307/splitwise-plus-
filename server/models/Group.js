const { Schema, model } = require('mongoose');
module.exports = model('Group', new Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true }));
