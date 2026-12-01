const express = require('express');
const Subject = require('../models/Subject');
const Student = require('../models/Student');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const { requireAuth, requireRole, setFlash } = require('../middleware/auth');
const friendlyError = require('../utils/errors');

const router = express.Router();
router.use(requireAuth);

const DUP = 'A subject with that code already exists.';

async function formData() {
  const [teachers, classes] = await Promise.all([User.find().sort({ name: 1 }), Student.distinct('className')]);
  return { teachers, classes };
}

router.get('/', async (req, res, next) => {
  try {
    const subjects = await Subject.find().populate('teacher', 'name').sort({ className: 1, name: 1 });
    res.render('subjects/index', { title: 'Subjects', subjects });
  } catch (err) { next(err); }
});

router.get('/new', async (req, res, next) => {
  try {
    res.render('subjects/form', { title: 'Add Subject', heading: 'Add Subject', action: '/subjects', subject: {}, ...(await formData()) });
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  const { name, code, className, teacher } = req.body;
  try {
    await Subject.create({ name, code, className, teacher: teacher || null });
    setFlash(res, 'success', 'Subject added.');
    res.redirect('/subjects');
  } catch (err) {
    const msg = friendlyError(err, DUP);
    if (!msg) return next(err);
    res.locals.flash = { type: 'error', message: msg };
    res.status(400).render('subjects/form', { title: 'Add Subject', heading: 'Add Subject', action: '/subjects', subject: req.body, ...(await formData()) });
  }
});

router.get('/:id/edit', async (req, res, next) => {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) return next();
    res.render('subjects/form', { title: 'Edit Subject', heading: 'Edit Subject', action: `/subjects/${subject._id}`, subject, ...(await formData()) });
  } catch (err) { next(err.name === 'CastError' ? undefined : err); }
});

router.post('/:id', async (req, res, next) => {
  const { name, code, className, teacher } = req.body;
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) return next();
    Object.assign(subject, { name, code, className, teacher: teacher || null });
    await subject.save();
    setFlash(res, 'success', 'Subject updated.');
    res.redirect('/subjects');
  } catch (err) {
    const msg = friendlyError(err, DUP);
    if (!msg) return next(err);
    res.locals.flash = { type: 'error', message: msg };
    res.status(400).render('subjects/form', {
      title: 'Edit Subject', heading: 'Edit Subject', action: `/subjects/${req.params.id}`,
      subject: { ...req.body, _id: req.params.id }, ...(await formData()),
    });
  }
});

router.post('/:id/delete', requireRole('admin'), async (req, res, next) => {
  try {
    await Subject.findByIdAndDelete(req.params.id);
    await Attendance.deleteMany({ subject: req.params.id });
    setFlash(res, 'success', 'Subject and its attendance records deleted.');
    res.redirect('/subjects');
  } catch (err) { next(err); }
});

module.exports = router;
