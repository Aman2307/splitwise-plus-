const r = require('express').Router();
const Group = require('../models/Group'), Expense = require('../models/Expense'), User = require('../models/User'), auth = require('../middleware/auth');
r.use(auth);

const load = async (req, res) => {
  const g = await Group.findById(req.params.id).populate('members', 'name email');
  if (!g || !g.members.some(m => m.id === req.userId)) { res.status(404).json({ message: 'Group not found' }); return null; }
  return g;
};
const round = n => Math.round(n * 100) / 100;

// Net balance per member + minimum-transfer "simplify debts" plan
const compute = (group, expenses) => {
  const net = {}; group.members.forEach(m => (net[m.id] = 0));
  expenses.forEach(e => {
    const share = e.amount / e.splitAmong.length;
    net[e.paidBy] = (net[e.paidBy] || 0) + e.amount;
    e.splitAmong.forEach(u => (net[u] = (net[u] || 0) - share));
  });
  const cr = [], de = [];
  Object.entries(net).forEach(([id, v]) => { v = round(v); net[id] = v; if (v > 0.01) cr.push({ id, v }); else if (v < -0.01) de.push({ id, v: -v }); });
  cr.sort((a, b) => b.v - a.v); de.sort((a, b) => b.v - a.v);
  const plan = []; let i = 0, j = 0;
  while (i < cr.length && j < de.length) {
    const m = Math.min(cr[i].v, de[j].v);
    plan.push({ from: de[j].id, to: cr[i].id, amount: round(m) });
    cr[i].v -= m; de[j].v -= m;
    if (cr[i].v < 0.01) i++;
    if (de[j].v < 0.01) j++;
  }
  return { net, plan };
};

r.get('/', async (req, res) => res.json(await Group.find({ members: req.userId }).populate('members', 'name email').sort('-createdAt')));
r.post('/', async (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) return res.status(400).json({ message: 'Group name is required' });
  res.status(201).json(await Group.create({ name, members: [req.userId], createdBy: req.userId }));
});
r.get('/:id', async (req, res) => { const g = await load(req, res); if (g) res.json(g); });
r.post('/:id/members', async (req, res) => {
  const g = await load(req, res); if (!g) return;
  const u = await User.findOne({ email: (req.body.email || '').toLowerCase() });
  if (!u) return res.status(404).json({ message: 'No user with that email. Ask them to sign up first' });
  if (g.members.some(m => m.id === u.id)) return res.status(409).json({ message: 'Already a member' });
  g.members.push(u._id); await g.save();
  res.json(await g.populate('members', 'name email'));
});
r.delete('/:id/members/:memberId', async (req, res) => {
  const g = await Group.findById(req.params.id);
  if (!g) return res.status(404).json({ message: 'Group not found' });
  if (String(g.createdBy) !== req.userId) return res.status(403).json({ message: 'Only the group creator can manage members' });
  if (req.params.memberId === req.userId) return res.status(400).json({ message: 'The group creator cannot be removed' });
  if (!g.members.some(id => String(id) === req.params.memberId)) return res.status(404).json({ message: 'Member not found' });
  g.members = g.members.filter(id => String(id) !== req.params.memberId);
  await g.save();
  res.json(await g.populate('members', 'name email'));
});
r.delete('/:id', async (req, res) => {
  const g = await Group.findById(req.params.id);
  if (!g) return res.status(404).json({ message: 'Group not found' });
  if (String(g.createdBy) !== req.userId) return res.status(403).json({ message: 'Only the group creator can delete this group' });
  await Expense.deleteMany({ group: g._id });
  await require('../models/RecurringBill').deleteMany({ group: g._id });
  await g.deleteOne();
  res.json({ ok: true });
});
r.get('/:id/expenses', async (req, res) => {
  if (!(await load(req, res))) return;
  res.json(await Expense.find({ group: req.params.id }).populate('paidBy splitAmong', 'name').sort('-createdAt'));
});
r.post('/:id/expenses', async (req, res) => {
  const g = await load(req, res); if (!g) return;
  const { description, amount, paidBy, splitAmong, category, type } = req.body;
  const ids = g.members.map(m => m.id);
  if (!description || !(Number(amount) > 0)) return res.status(400).json({ message: 'Description and a positive amount are required' });
  if (!ids.includes(paidBy) || !Array.isArray(splitAmong) || !splitAmong.length || !splitAmong.every(s => ids.includes(s)))
    return res.status(400).json({ message: 'Payer and split must be group members' });
  res.status(201).json(await Expense.create({ group: g._id, description, amount: Number(amount), paidBy, splitAmong, category, type }));
});
r.delete('/:id/expenses/:eid', async (req, res) => {
  if (!(await load(req, res))) return;
  await Expense.deleteOne({ _id: req.params.eid, group: req.params.id });
  res.json({ ok: true });
});
r.patch('/:id/expenses/:eid', async (req, res) => {
  const g = await load(req, res); if (!g) return;
  const expense = await Expense.findOne({ _id: req.params.eid, group: g._id });
  if (!expense) return res.status(404).json({ message: 'Expense not found' });

  const { description, amount, paidBy, splitAmong, category, type } = req.body;
  const memberIds = g.members.map(m => m.id);
  if (!description?.trim() || !(Number(amount) > 0)) {
    return res.status(400).json({ message: 'Description and a positive amount are required' });
  }
  if (!memberIds.includes(paidBy) || !Array.isArray(splitAmong) || !splitAmong.length || !splitAmong.every(id => memberIds.includes(id))) {
    return res.status(400).json({ message: 'Payer and split must be group members' });
  }

  expense.description = description.trim();
  expense.amount = Number(amount);
  expense.paidBy = paidBy;
  expense.splitAmong = splitAmong;
  expense.category = category || expense.category;
  if (type && ['expense', 'settlement'].includes(type)) expense.type = type;
  await expense.save();
  res.json(await expense.populate('paidBy splitAmong', 'name'));
});
r.get('/:id/balances', async (req, res) => {
  const g = await load(req, res); if (!g) return;
  res.json(compute(g, await Expense.find({ group: g._id })));
});
module.exports = r;
