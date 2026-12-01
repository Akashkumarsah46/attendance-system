const express = require('express');
const User = require('../models/User');
const { requireAuth, requireRole, setFlash } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireRole('admin'));

router.get('/', async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: 1 });
    res.render('users/index', { title: 'Users', users });
  } catch (err) { next(err); }
});

router.post('/:id/role', async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!['admin', 'teacher'].includes(role)) {
      setFlash(res, 'error', 'Invalid role.');
      return res.redirect('/users');
    }
    if (req.params.id === String(req.user._id)) {
      setFlash(res, 'error', 'You cannot change your own role.');
      return res.redirect('/users');
    }
    await User.findByIdAndUpdate(req.params.id, { role });
    setFlash(res, 'success', 'Role updated.');
    res.redirect('/users');
  } catch (err) { next(err); }
});

router.post('/:id/delete', async (req, res, next) => {
  try {
    if (req.params.id === String(req.user._id)) {
      setFlash(res, 'error', 'You cannot delete your own account.');
      return res.redirect('/users');
    }
    await User.findByIdAndDelete(req.params.id);
    setFlash(res, 'success', 'User deleted.');
    res.redirect('/users');
  } catch (err) { next(err); }
});

module.exports = router;
