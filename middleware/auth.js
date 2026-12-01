const jwt = require('jsonwebtoken');
const User = require('../models/User');

const COOKIE = 'token';
const MAX_AGE = 24 * 60 * 60 * 1000;

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

function setTokenCookie(res, token) {
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: MAX_AGE,
  });
}

function clearTokenCookie(res) {
  res.clearCookie(COOKIE);
}

// Reads the JWT from the cookie and exposes req.user / res.locals.user
async function attachUser(req, res, next) {
  req.user = null;
  res.locals.user = null;
  res.locals.currentPath = req.path;
  const token = req.cookies[COOKIE];
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.id).select('-password');
      if (user) {
        req.user = user;
        res.locals.user = user;
      }
    } catch (err) {
      res.clearCookie(COOKIE);
    }
  }
  next();
}

function setFlash(res, type, message) {
  res.cookie('flash', JSON.stringify({ type, message }), { maxAge: 15000, httpOnly: true, sameSite: 'lax' });
}

function flash(req, res, next) {
  res.locals.flash = null;
  if (req.cookies.flash) {
    try { res.locals.flash = JSON.parse(req.cookies.flash); } catch (e) { /* ignore */ }
    res.clearCookie('flash');
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    setFlash(res, 'error', 'Please log in to continue.');
    return res.redirect('/login');
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).render('error', {
        title: 'Access denied',
        code: 403,
        message: 'You do not have permission to perform this action.',
      });
    }
    next();
  };
}

module.exports = { signToken, setTokenCookie, clearTokenCookie, attachUser, setFlash, flash, requireAuth, requireRole };
