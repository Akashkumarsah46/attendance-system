// Populates the database with demo data: node seed.js
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Student = require('./models/Student');
const Subject = require('./models/Subject');
const Attendance = require('./models/Attendance');

const names = ['Aarav Mehta', 'Diya Sharma', 'Rohan Gupta', 'Ananya Singh', 'Vihaan Verma', 'Isha Kapoor',
  'Kabir Jain', 'Meera Nair', 'Arjun Reddy', 'Saanvi Das', 'Dev Malhotra', 'Riya Patel'];

(async () => {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/attendance_system');
  await Promise.all([User.deleteMany(), Student.deleteMany(), Subject.deleteMany(), Attendance.deleteMany()]);

  const admin = await User.create({ name: 'Admin User', email: 'admin@school.test', password: 'admin123', role: 'admin' });
  const teacher = await User.create({ name: 'Tina Teacher', email: 'teacher@school.test', password: 'teacher123', role: 'teacher' });

  const students = await Student.insertMany(
    names.map((name, i) => ({ name, rollNo: String(i + 1).padStart(2, '0'), className: '10-A', email: `${name.split(' ')[0].toLowerCase()}@school.test` }))
  );
  const subjects = await Subject.insertMany([
    { name: 'Mathematics', code: 'MATH101', className: '10-A', teacher: teacher._id },
    { name: 'Physics', code: 'PHY101', className: '10-A', teacher: teacher._id },
    { name: 'English', code: 'ENG101', className: '10-A', teacher: admin._id },
    { name: 'Computer Science', code: 'CS101', className: '10-A', teacher: teacher._id },
  ]);

  // Two students are deliberately given poor attendance to demo the alerts.
  const absenceRate = students.map((_, i) => (i === 3 ? 0.45 : i === 8 ? 0.35 : 0.08));
  const records = [];
  const today = new Date();
  for (let back = 0; back < 30; back++) {
    const d = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() - back));
    if ([0, 6].includes(d.getUTCDay())) continue; // skip weekends
    subjects.forEach((subject) => {
      students.forEach((student, i) => {
        const r = Math.random();
        const status = r < absenceRate[i] ? 'absent' : r < absenceRate[i] + 0.07 ? 'late' : 'present';
        records.push({ student: student._id, subject: subject._id, date: d, status, markedBy: teacher._id });
      });
    });
  }
  await Attendance.insertMany(records);

  console.log(`Seeded ${students.length} students, ${subjects.length} subjects, ${records.length} attendance records.`);
  console.log('Admin:   admin@school.test / admin123');
  console.log('Teacher: teacher@school.test / teacher123');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
