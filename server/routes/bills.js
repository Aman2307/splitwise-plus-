const r = require('express').Router();
const Bill = require('../models/RecurringBill');
const Group = require('../models/Group');
const auth = require('../middleware/auth');

r.use(auth);

r.get('/', async (req, res) => {
  const groups = await Group.find({ members: req.userId }).select('_id');
  const bills = await Bill.find({ group: { $in: groups.map(g => g._id) } }).populate('group', 'name').sort('nextDate');
  res.json(bills);
});

r.post('/', async (req, res) => {
  const { name, amount, frequency, nextDate, group } = req.body;
  const g = await Group.findOne({ _id: group, members: req.userId });
  if (!g) return res.status(404).json({ message: 'Group not found' });
  if (!name?.trim() || !(Number(amount) > 0) || !nextDate) {
    return res.status(400).json({ message: 'Name, amount, and next date are required' });
  }
  res.status(201).json(await Bill.create({
    name: name.trim(),
    amount: Number(amount),
    frequency,
    nextDate,
    group: g._id,
    createdBy: req.userId,
  }));
});

r.patch('/:id', async (req, res) => {
  const bill = await Bill.findOne({ _id: req.params.id, createdBy: req.userId });
  if (!bill) return res.status(404).json({ message: 'Recurring bill not found' });
  if (typeof req.body.active === 'boolean') bill.active = req.body.active;
  await bill.save();
  res.json(await bill.populate('group', 'name'));
});

r.delete('/:id', async (req, res) => {
  const deleted = await Bill.findOneAndDelete({ _id: req.params.id, createdBy: req.userId });
  if (!deleted) return res.status(404).json({ message: 'Recurring bill not found' });
  res.json({ ok: true });
});

module.exports = r;
