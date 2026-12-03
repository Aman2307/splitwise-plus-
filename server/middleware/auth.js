const jwt = require('jsonwebtoken');
module.exports = (req, res, next) => {
  try {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new Error('Missing bearer token');
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!payload.id) throw new Error('Invalid token payload');
    req.userId = payload.id;
    next();
  } catch {
    res.status(401).json({ message: 'Please log in again' });
  }
};
