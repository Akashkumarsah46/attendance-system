# Student Attendance Management System

Teachers mark, correct and review daily attendance per subject, and generate reports by date and subject.

**Stack:** Node.js · Express · MongoDB (Mongoose) · EJS · CSS · vanilla JS · JWT (httpOnly cookie) · bcrypt

## Features

- Register / login with JWT (stored in an httpOnly, SameSite cookie); passwords hashed with bcrypt
- Roles: the **first registered user is the admin**; later sign-ups are teachers
  - Teachers: manage students and subjects, mark and correct attendance, view records and reports
  - Admin: everything above, plus delete students/subjects/records and manage users (change roles, delete)
- Student and subject management (students belong to a class; a subject covers every student in its class)
- Daily attendance per subject: **present / late / absent**, with "all present / all absent" shortcuts
- Correct past attendance: re-open Mark for the same subject and date, or edit a single record inline in Records
- Records page with filters: subject, exact date, date range, status; paginated
- Reports: per-student, per-subject totals and percentage; filter by subject, class, date range; CSV export and print view
- Dashboard: total students, subjects, today's present / late / absent, 7-day trend, low-attendance alerts

> Percentage = (present + late) ÷ total marked classes. The alert threshold defaults to 75% (`LOW_ATTENDANCE_THRESHOLD`).

## Getting started

Requirements: Node.js 18+ and a running MongoDB (local or Atlas).

```bash
npm install
cp .env.example .env     # then edit JWT_SECRET and MONGODB_URI
npm run seed             # optional: demo data + demo logins
npm start                # or: npm run dev
```

Open http://localhost:3000

Demo logins after seeding:

| Role    | Email                | Password   |
|---------|----------------------|------------|
| Admin   | admin@school.test    | admin123   |
| Teacher | teacher@school.test  | teacher123 |

Skip the seed to start clean: register the first account and it becomes the admin.

## Project structure

```
server.js            app setup, middleware, route mounting
config/db.js         MongoDB connection
models/              User, Student, Subject, Attendance (unique per student+subject+day)
middleware/auth.js   JWT cookie auth, role guard, flash messages
routes/              auth, dashboard, students, subjects, attendance, reports, users
utils/               date helpers, aggregation for percentages, error mapping
views/               EJS templates (partials/, auth/, students/, subjects/, attendance/, reports/, users/)
public/              css/style.css, js/main.js
seed.js              demo data
```

## Routes

| Method | Path | Access |
|--------|------|--------|
| GET/POST | `/login`, `/register`, POST `/logout` | public |
| GET | `/dashboard` | logged in |
| GET/POST | `/students`, `/students/new`, `/students/:id/edit`, `/students/:id` | logged in |
| POST | `/students/:id/delete` | admin |
| GET/POST | `/subjects` ... (same shape as students) | logged in / admin for delete |
| GET/POST | `/attendance/mark` | logged in |
| GET | `/attendance/records` | logged in |
| POST | `/attendance/:id/update` | logged in |
| POST | `/attendance/:id/delete` | admin |
| GET | `/reports`, `/reports/export` | logged in |
| GET/POST | `/users`, `/users/:id/role`, `/users/:id/delete` | admin |

## Production notes

- Set a long random `JWT_SECRET` and `NODE_ENV=production` (enables secure cookies; serve over HTTPS)
- Consider adding CSRF tokens and rate limiting on `/login` before exposing publicly
