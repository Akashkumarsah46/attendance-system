require('dotenv').config();
const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');
const { attachUser, flash } = require('./middleware/auth');
const { formatDate, prettyDate, todayString } = require('./utils/dates');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and set it.');
  process.exit(1);
}

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  res.locals.fmt = formatDate;
  res.locals.pretty = prettyDate;
  res.locals.today = todayString();
  next();
});
app.use(attachUser);
app.use(flash);

app.use('/', require('./routes/auth'));
app.use('/', require('./routes/dashboard'));
app.use('/students', require('./routes/students'));
app.use('/subjects', require('./routes/subjects'));
app.use('/attendance', require('./routes/attendance'));
app.use('/reports', require('./routes/reports'));
app.use('/users', require('./routes/users'));

app.use((req, res) => {
  res.status(404).render('error', { title: 'Not found', code: 404, message: 'The page you are looking for does not exist.' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', { title: 'Server error', code: 500, message: 'Something went wrong. Please try again.' });
});

const PORT = process.env.PORT || 3000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Attendance system running on http://localhost:${PORT}`));
});
