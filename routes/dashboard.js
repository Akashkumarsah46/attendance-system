const express = require('express');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const { requireAuth } = require('../middleware/auth');
const { summarize, THRESHOLD } = require('../utils/stats');
const { todayString, parseDate, formatDate } = require('../utils/dates');

const router = express.Router();

router.get('/', (req, res) => res.redirect(req.user ? '/dashboard' : '/login'));

router.get('/dashboard', requireAuth, async (req, res, next) => {
  try {
    const today = parseDate(todayString());
    const weekStart = new Date(today);
    weekStart.setUTCDate(weekStart.getUTCDate() - 6);

    const [totalStudents, totalSubjects, todayAgg, weekAgg, overall] = await Promise.all([
      Student.countDocuments(),
      Subject.countDocuments(),
      Attendance.aggregate([{ $match: { date: today } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Attendance.aggregate([
        { $match: { date: { $gte: weekStart, $lte: today } } },
        {
          $group: {
            _id: '$date',
            total: { $sum: 1 },
            attended: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
          },
        },
      ]),
      summarize({}, false),
    ]);

    const todayStats = { present: 0, absent: 0, late: 0 };
    todayAgg.forEach((r) => { todayStats[r._id] = r.count; });
    todayStats.total = todayStats.present + todayStats.absent + todayStats.late;

    const weekMap = new Map(weekAgg.map((r) => [formatDate(r._id), r]));
    const week = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setUTCDate(weekStart.getUTCDate() + i);
      const row = weekMap.get(formatDate(d));
      week.push({
        label: d.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }),
        date: formatDate(d),
        percentage: row ? Math.round((row.attended / row.total) * 100) : null,
      });
    }

    const lowAttendance = overall
      .filter((r) => r.percentage < THRESHOLD)
      .sort((a, b) => a.percentage - b.percentage)
      .slice(0, 8);

    res.render('dashboard', {
      title: 'Dashboard',
      totalStudents, totalSubjects, todayStats, week, lowAttendance,
      lowCount: overall.filter((r) => r.percentage < THRESHOLD).length,
      threshold: THRESHOLD,
    });
  } catch (err) { next(err); }
});

module.exports = router;
