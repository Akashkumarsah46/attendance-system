const express = require('express');
const User = require('../models/User');
const { signToken, setTokenCookie, clearTokenCookie, setFlash } = require('../middleware/auth');
const friendlyError = require('../utils/errors');

const router = express.Router();

router.get('/login', (req, res) => {
  if (req.user) return res.redirect('/dashboard');
  res.render('auth/login', { title: 'Login', values: {} });
});

router.post('/login', async (req, res, next) => {
  try {
    const { email = '', password = '' } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !(await user.comparePassword(password))) {
      res.locals.flash = { type: 'error', message: 'Invalid email or password.' };
      return res.status(401).render('auth/login', { title: 'Login', values: { email } });
    }
    setTokenCookie(res, signToken(user));
    setFlash(res, 'success', `Welcome back, ${user.name}!`);
    res.redirect('/dashboard');
  } catch (err) { next(err); }
});

router.get('/register', (req, res) => {
  if (req.user) return res.redirect('/dashboard');
  res.render('auth/register', { title: 'Register', values: {} });
});

router.post('/register', async (req, res, next) => {
  const { name = '', email = '', password = '', confirm = '' } = req.body;
  const values = { name, email };
  try {
    if (password !== confirm) {
      res.locals.flash = { type: 'error', message: 'Passwords do not match.' };
      return res.status(400).render('auth/register', { title: 'Register', values });
    }
    // The very first account becomes the admin; everyone after is a teacher.
    const isFirst = (await User.countDocuments()) === 0;
    const user = await User.create({ name, email, password, role: isFirst ? 'admin' : 'teacher' });
    setTokenCookie(res, signToken(user));
    setFlash(res, 'success', isFirst ? 'Account created. You are the administrator.' : 'Account created. Welcome!');
    res.redirect('/dashboard');
  } catch (err) {
    const msg = friendlyError(err, 'An account with that email already exists.');
    if (!msg) return next(err);
    res.locals.flash = { type: 'error', message: msg };
    res.status(400).render('auth/register', { title: 'Register', values });
  }
});

router.post('/logout', (req, res) => {
  clearTokenCookie(res);
  setFlash(res, 'success', 'You have been logged out.');
  res.redirect('/login');
});

module.exports = router;
