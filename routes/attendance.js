const express = require('express');
const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const { requireAuth, requireRole, setFlash } = require('../middleware/auth');
const { parseDate, todayString } = require('../utils/dates');

const router = express.Router();
router.use(requireAuth);

const STATUSES = ['present', 'absent', 'late'];
const isId = (v) => mongoose.Types.ObjectId.isValid(v);

router.get('/', (req, res) => res.redirect('/attendance/mark'));

// ---- Mark / correct attendance for one subject on one day ----
router.get('/mark', async (req, res, next) => {
  try {
    const subjects = await Subject.find().sort({ className: 1, name: 1 });
    const date = req.query.date || todayString();
    let subject = null, students = [], existing = {};

    if (req.query.subject && isId(req.query.subject)) {
      subject = await Subject.findById(req.query.subject);
      const parsed = parseDate(date);
      if (subject && parsed) {
        students = await Student.find({ className: subject.className }).sort({ rollNo: 1 });
        const records = await Attendance.find({ subject: subject._id, date: parsed });
        records.forEach((r) => { existing[r.student] = r.status; });
      }
    }
    res.render('attendance/mark', { title: 'Mark Attendance', subjects, subject, students, existing, date });
  } catch (err) { next(err); }
});

router.post('/mark', async (req, res, next) => {
  try {
    const { subject: subjectId, date, status = {} } = req.body;
    const parsed = parseDate(date);
    const back = `/attendance/mark?subject=${subjectId}&date=${date}`;

    if (!isId(subjectId) || !parsed) {
      setFlash(res, 'error', 'Please choose a valid subject and date.');
      return res.redirect('/attendance/mark');
    }
    if (date > todayString()) {
      setFlash(res, 'error', 'You cannot mark attendance for a future date.');
      return res.redirect(back);
    }
    const subject = await Subject.findById(subjectId);
    if (!subject) {
      setFlash(res, 'error', 'Subject not found.');
      return res.redirect('/attendance/mark');
    }

    // Only students belonging to the subject's class can be marked.
    const students = await Student.find({ className: subject.className }).select('_id');
    const ops = [];
    students.forEach((s) => {
      const st = status[s._id];
      if (STATUSES.includes(st)) {
        ops.push({
          updateOne: {
            filter: { student: s._id, subject: subject._id, date: parsed },
            update: { $set: { status: st, markedBy: req.user._id } },
            upsert: true,
          },
        });
      }
    });
    if (!ops.length) {
      setFlash(res, 'error', 'No attendance was submitted.');
      return res.redirect(back);
    }
    await Attendance.bulkWrite(ops);
    setFlash(res, 'success', `Attendance saved for ${ops.length} student(s). You can re-open this page any time to correct it.`);
    res.redirect(back);
  } catch (err) { next(err); }
});

// ---- Review records with filters ----
router.get('/records', async (req, res, next) => {
  try {
    const { subject = '', date = '', from = '', to = '', status = '' } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = 25;

    const filter = {};
    if (subject && isId(subject)) filter.subject = subject;
    if (STATUSES.includes(status)) filter.status = status;
    if (date && parseDate(date)) {
      filter.date = parseDate(date);
    } else {
      const range = {};
      if (parseDate(from)) range.$gte = parseDate(from);
      if (parseDate(to)) range.$lte = parseDate(to);
      if (Object.keys(range).length) filter.date = range;
    }

    const [subjects, total, records] = await Promise.all([
      Subject.find().sort({ name: 1 }),
      Attendance.countDocuments(filter),
      Attendance.find(filter)
        .populate('student', 'name rollNo className')
        .populate('subject', 'name code')
        .sort({ date: -1, subject: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);

    const query = new URLSearchParams({ subject, date, from, to, status }).toString();
    res.render('attendance/records', {
      title: 'Attendance Records', subjects, records, total,
      filters: { subject, date, from, to, status },
      page, pages: Math.max(Math.ceil(total / limit), 1), query,
      returnTo: req.originalUrl,
    });
  } catch (err) { next(err); }
});

// Quick correction of one record
router.post('/:id/update', async (req, res, next) => {
  try {
    const { status, returnTo } = req.body;
    if (!STATUSES.includes(status)) {
      setFlash(res, 'error', 'Invalid status.');
    } else {
      await Attendance.findByIdAndUpdate(req.params.id, { status, markedBy: req.user._id });
      setFlash(res, 'success', 'Attendance updated.');
    }
    res.redirect(returnTo && returnTo.startsWith('/attendance/records') ? returnTo : '/attendance/records');
  } catch (err) { next(err); }
});

router.post('/:id/delete', requireRole('admin'), async (req, res, next) => {
  try {
    await Attendance.findByIdAndDelete(req.params.id);
    setFlash(res, 'success', 'Attendance record deleted.');
    const { returnTo } = req.body;
    res.redirect(returnTo && returnTo.startsWith('/attendance/records') ? returnTo : '/attendance/records');
  } catch (err) { next(err); }
});

module.exports = router;
