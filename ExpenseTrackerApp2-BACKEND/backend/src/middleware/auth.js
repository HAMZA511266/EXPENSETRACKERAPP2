const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protects routes — only requests with a valid JWT can get through.
// Usage: router.get('/something', protect, controllerFn)
async function protect(req, res, next) {
  let token;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({message: 'Not authorized — no token provided'});
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({message: 'Not authorized — user no longer exists'});
    }

    req.user = user; // now available in every controller after this middleware
    next();
  } catch (err) {
    return res.status(401).json({message: 'Not authorized — invalid or expired token'});
  }
}

module.exports = {protect};
