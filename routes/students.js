const express = require('express');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const { requireAuth, requireRole, setFlash } = require('../middleware/auth');
const friendlyError = require('../utils/errors');

const router = express.Router();
router.use(requireAuth);

const DUP = 'A student with that roll number already exists in this class.';
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', async (req, res, next) => {
  try {
    const { q = '', className = '' } = req.query;
    const filter = {};
    if (className) filter.className = className;
    if (q.trim()) {
      const rx = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ name: rx }, { rollNo: rx }];
    }
    const [students, classes] = await Promise.all([
      Student.find(filter).sort({ className: 1, rollNo: 1 }),
      Student.distinct('className'),
    ]);
    res.render('students/index', { title: 'Students', students, classes: classes.sort(), q, className });
  } catch (err) { next(err); }
});

router.get('/new', async (req, res, next) => {
  try {
    const classes = await Student.distinct('className');
    res.render('students/form', { title: 'Add Student', heading: 'Add Student', action: '/students', student: {}, classes });
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  const { name, rollNo, className, email } = req.body;
  try {
    await Student.create({ name, rollNo, className, email });
    setFlash(res, 'success', 'Student added.');
    res.redirect('/students');
  } catch (err) {
    const msg = friendlyError(err, DUP);
    if (!msg) return next(err);
    res.locals.flash = { type: 'error', message: msg };
    const classes = await Student.distinct('className');
    res.status(400).render('students/form', { title: 'Add Student', heading: 'Add Student', action: '/students', student: req.body, classes });
  }
});

router.get('/:id/edit', async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return next();
    const classes = await Student.distinct('className');
    res.render('students/form', { title: 'Edit Student', heading: 'Edit Student', action: `/students/${student._id}`, student, classes });
  } catch (err) { next(err.name === 'CastError' ? undefined : err); }
});

router.post('/:id', async (req, res, next) => {
  const { name, rollNo, className, email } = req.body;
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return next();
    Object.assign(student, { name, rollNo, className, email });
    await student.save();
    setFlash(res, 'success', 'Student updated.');
    res.redirect('/students');
  } catch (err) {
    const msg = friendlyError(err, DUP);
    if (!msg) return next(err);
    res.locals.flash = { type: 'error', message: msg };
    const classes = await Student.distinct('className');
    res.status(400).render('students/form', {
      title: 'Edit Student', heading: 'Edit Student', action: `/students/${req.params.id}`,
      student: { ...req.body, _id: req.params.id }, classes,
    });
  }
});

router.post('/:id/delete', requireRole('admin'), async (req, res, next) => {
  try {
    await Student.findByIdAndDelete(req.params.id);
    await Attendance.deleteMany({ student: req.params.id });
    setFlash(res, 'success', 'Student and their attendance records deleted.');
    res.redirect('/students');
  } catch (err) { next(err); }
});

module.exports = router;
