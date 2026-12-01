const express = require('express');
const mongoose = require('mongoose');
const Subject = require('../models/Subject');
const Student = require('../models/Student');
const { requireAuth } = require('../middleware/auth');
const { summarize, THRESHOLD } = require('../utils/stats');
const { parseDate, formatDate } = require('../utils/dates');

const router = express.Router();
router.use(requireAuth);

async function buildReport(q) {
  const { subject = '', className = '', from = '', to = '' } = q;
  const match = {};
  if (subject && mongoose.Types.ObjectId.isValid(subject)) match.subject = new mongoose.Types.ObjectId(subject);
  const range = {};
  if (parseDate(from)) range.$gte = parseDate(from);
  if (parseDate(to)) range.$lte = parseDate(to);
  if (Object.keys(range).length) match.date = range;

  let rows = await summarize(match, true);
  if (className) rows = rows.filter((r) => r.student.className === className.toUpperCase());
  return { rows, filters: { subject, className, from, to } };
}

router.get('/', async (req, res, next) => {
  try {
    const [{ rows, filters }, subjects, classes] = await Promise.all([
      buildReport(req.query),
      Subject.find().sort({ name: 1 }),
      Student.distinct('className'),
    ]);
    const totals = rows.reduce((a, r) => {
      a.total += r.total; a.attended += r.attended; return a;
    }, { total: 0, attended: 0 });
    const overall = totals.total ? Math.round((totals.attended / totals.total) * 1000) / 10 : null;
    res.render('reports/index', {
      title: 'Reports', rows, filters, subjects, classes: classes.sort(),
      threshold: THRESHOLD, overall, query: new URLSearchParams(filters).toString(),
    });
  } catch (err) { next(err); }
});

router.get('/export', async (req, res, next) => {
  try {
    const { rows } = await buildReport(req.query);
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = ['Roll No,Student,Class,Subject,Total,Present,Late,Absent,Percentage'];
    rows.forEach((r) => lines.push([
      r.student.rollNo, r.student.name, r.student.className, `${r.subject.name} (${r.subject.code})`,
      r.total, r.present, r.late, r.absent, `${r.percentage}%`,
    ].map(esc).join(',')));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="attendance-report-${formatDate(new Date())}.csv"`);
    res.send(lines.join('\n'));
  } catch (err) { next(err); }
});

module.exports = router;
