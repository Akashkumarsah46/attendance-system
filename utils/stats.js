const Attendance = require('../models/Attendance');

const THRESHOLD = Number(process.env.LOW_ATTENDANCE_THRESHOLD) || 75;

/**
 * Attendance summary per student (perSubject=false) or per student+subject (perSubject=true).
 * "Late" counts as attended. percentage = (present + late) / total * 100
 */
async function summarize(match = {}, perSubject = false) {
  const idExpr = perSubject ? { student: '$student', subject: '$subject' } : { student: '$student' };
  const pipeline = [
    { $match: match },
    {
      $group: {
        _id: idExpr,
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
        late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
      },
    },
    { $addFields: { attended: { $add: ['$present', '$late'] } } },
    { $addFields: { percentage: { $round: [{ $multiply: [{ $divide: ['$attended', '$total'] }, 100] }, 1] } } },
    { $lookup: { from: 'students', localField: '_id.student', foreignField: '_id', as: 'student' } },
    { $unwind: '$student' },
  ];
  if (perSubject) {
    pipeline.push(
      { $lookup: { from: 'subjects', localField: '_id.subject', foreignField: '_id', as: 'subject' } },
      { $unwind: '$subject' }
    );
  }
  pipeline.push({ $sort: { 'student.className': 1, 'student.rollNo': 1 } });
  return Attendance.aggregate(pipeline);
}

module.exports = { summarize, THRESHOLD };
