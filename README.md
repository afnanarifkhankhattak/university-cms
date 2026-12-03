# University Campus Management System (CMS)

An integrated full-stack MERN web application combining **Hostel Management** and **Student & Academic Management** with Role-Based Access Control (`STUDENT`, `HOSTEL_ADMIN`, `ACADEMIC_ADMIN`), MongoDB Atlas persistence, transactional state updates, and responsive UI.

## Problem Statement & Objectives
University academic records, course enrollments, exam results, PKR fee vouchers, and hostel accommodation/roommate/complaint operations are often managed across disconnected spreadsheets or fragmented tools. This system provides a single integrated web portal where:
- Students manage permitted profile fields, view academic status, request course enrollments, inspect published exam results, track PKR fee balances and submit payment proofs, apply for hostel accommodation, view room allocations, submit room transfers or complaints, and set rule-based roommate preferences/votes.
- Hostel Administrators manage hostels, rooms, bed capacity, applications, transactional room allocations/cancellations/transfers, complaints, maintenance orders, rule-based roommate recommendations, occupancy reports, and hostel notifications.
- Academic Administrators register students, manage departments/programs/semesters/courses/sections, review enrollments, schedule exams, record/publish results with letter grades, generate PKR fee vouchers, verify student payments, and view academic reports/notifications.

## Technology Stack
- **Frontend:** React.js, Vite, JavaScript (ES Modules), Tailwind CSS (`@tailwindcss/vite`), React Router DOM, Axios, React Hook Form, Zod, Lucide React, Recharts.
- **Backend:** Node.js, Express.js, JavaScript (ES Modules), REST APIs (`/api/v1`), Mongoose.
- **Database:** MongoDB Atlas (Replica Set with transactions and unique/partial unique indexes).
- **Security & Auth:** JWT in `HttpOnly` cookies, `bcryptjs` password hashing, RBAC + ownership checks, double-submit CSRF token header (`X-CSRF-Token`), Helmet, explicit CORS origin allowlist, and rate limiting.

## System Architecture
- **Client Tier (`client/`):** React SPA with `AuthContext`, `ProtectedRoute`, role-aware `DashboardLayout` (`Sidebar` + `Topbar`), reusable UI primitives (`components/ui`), and dedicated service modules (`services/`).
- **Backend Tier (`server/`):** Layered Express architecture (`routes` → `middleware` → `controllers` → `services` → `models`), centralized `ApiError` / `ApiResponse` / `errorHandler`, and MongoDB transactions (`session.withTransaction`) for multi-document state changes.
- **Database Tier (`MongoDB Atlas`):** 22 collections across Identity/Notifications, Academic/Fees, and Hostel/Roommate domains.

## Folder Structure
```text
university-cms/
├── .gitignore
├── README.md
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── index.css
│       ├── components/ui/
│       ├── context/
│       ├── layouts/
│       ├── pages/
│       ├── routes/
│       ├── services/
│       └── utils/
└── server/
    ├── .env.example
    ├── package.json
    └── src/
        ├── app.js
        ├── server.js
        ├── config/
        ├── constants/
        ├── controllers/
        ├── middleware/
        ├── models/
        ├── routes/
        ├── scripts/
        ├── services/
        ├── utils/
        ├── validators/
        └── tests/