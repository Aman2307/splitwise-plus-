const crypto = require('crypto');
const r = require('express').Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const auth = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');

const issueTokens = async user => {
  const refreshToken = crypto.randomBytes(64).toString('hex');
  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  });
  return {
    token: jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '15m' }),
    refreshToken,
    user: { id: user._id, name: user.name, email: user.email },
  };
};

r.post('/register', rateLimit, async (req, res) => {
  const { name, email, password } = req.body || {};
  if (typeof name !== 'string' || !name.trim() ||
      typeof email !== 'string' || !email.trim() ||
      typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ message: 'Name, email and a password of 6+ characters are required' });
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ message: 'Password must be no more than 72 bytes' });
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (await User.findOne({ email: normalizedEmail })) return res.status(409).json({ message: 'Email already registered' });
  res.status(201).json(await issueTokens(await User.create({ name: name.trim(), email: normalizedEmail, password })));
});
r.post('/login', rateLimit, async (req, res) => {
  const { email, password } = req.body || {};
  const u = await User.findOne({ email: typeof email === 'string' ? email.trim().toLowerCase() : '' });
  if (!u || typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > 72 ||
      !(await bcrypt.compare(password, u.password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  res.json(await issueTokens(u));
});
r.post('/refresh', rateLimit, async (req, res) => {
  const { refreshToken } = req.body || {};
  if (typeof refreshToken !== 'string' || !refreshToken) {
    return res.status(401).json({ message: 'Please log in again' });
  }

  const storedToken = await RefreshToken.findOneAndDelete({
    tokenHash: hashToken(refreshToken),
    expiresAt: { $gt: new Date() },
  });
  if (!storedToken) return res.status(401).json({ message: 'Please log in again' });

  const user = await User.findById(storedToken.user);
  if (!user) return res.status(401).json({ message: 'Please log in again' });
  res.json(await issueTokens(user));
});
r.post('/logout', async (req, res) => {
  const { refreshToken } = req.body || {};
  if (typeof refreshToken === 'string' && refreshToken) {
    await RefreshToken.deleteOne({ tokenHash: hashToken(refreshToken) });
  }
  res.json({ ok: true });
});
r.get('/me', auth, async (req, res) => {
  const u = await User.findById(req.userId);
  if (!u) return res.status(401).json({ message: 'User not found' });
  res.json({ user: { id: u._id, name: u.name, email: u.email } });
});
module.exports = r;
