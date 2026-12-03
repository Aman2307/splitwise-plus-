require('dotenv').config();
const express = require('express'), cors = require('cors'), mongoose = require('mongoose');
const app = express();
const clientOrigins = (process.env.CLIENT_URL || '*').split(',').map(origin => origin.trim());
const isLoopbackOrigin = origin => /^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(origin);
const allowLoopbackDevOrigins = clientOrigins.some(isLoopbackOrigin);
app.use(cors({
  origin: (origin, callback) => callback(null,
    !origin || clientOrigins.includes('*') || clientOrigins.includes(origin) ||
    (allowLoopbackDevOrigins && isLoopbackOrigin(origin))),
}));
app.use(express.json());
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/groups', require('./routes/groups'));
app.use('/api/bills', require('./routes/bills'));
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((e, req, res, next) => {
  let status = e.status || 500, message = e.message || 'Server error';
  if (e.name === 'ValidationError' || e.name === 'CastError') status = 400;
  if (e.code === 11000) { status = 409; message = 'Already exists'; }
  if (status === 500) console.error(e);
  res.status(status).json({ message });
});
mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    try {
      await mongoose.connection.db.collection('groups').dropIndex('inviteCode_1');
      console.log('Removed legacy group inviteCode index');
    } catch (e) {
      if (e.codeName !== 'IndexNotFound') throw e;
    }
    app.listen(process.env.PORT || 5000, () => console.log('API running'));
  })
  .catch(e => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
