# ASMS — Advanced Student Management System (MERN)

Full-stack Student Management System built with **React (Vite + Tailwind CSS)**, **Node.js + Express**, and **MongoDB**.

## Features
- **Role-Based Portals:** Admin, Teacher (Faculty), and Student dashboards with JWT authentication & SVG CAPTCHA.
- **Student Lifecycle:** Admissions, Excel bulk import/export, 3D Digital Student ID Card with QR Code, and soft-delete Recycle Bin (Trash).
- **Academics & Attendance:** Daily attendance marking, 75% Attendance Defaulter alerts, interactive weekly Timetable builder, Exams, auto-ranked Results & PDF Report Cards.
- **Fee Management:** Course-wise fee structure, partial/full payment recording, overpayment validation, and PDF Fee Receipts.
- **Reports Center:** Live Attendance, Fee Collection, and Academic Performance reports with 1:1 UI PDF export.

---

## Setup on a New Laptop

### 1. Clone the Repository
```bash
git clone <YOUR_GITHUB_REPO_URL>
cd "Rreact Project"
```

### 2. Backend Setup
```bash
cd server
npm install
```
Create a `.env` file inside `server/` (copy from `server/.env.example`):
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/asms_db
JWT_ACCESS_SECRET=your_access_secret_here
JWT_REFRESH_SECRET=your_refresh_secret_here
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
CLIENT_URL=http://localhost:5173
```
*(Make sure MongoDB is running locally, or use a MongoDB Atlas connection string in `MONGO_URI` so your data stays synced across laptops.)*

Start the backend:
```bash
node server.js
```

### 3. Frontend Setup
Open a second terminal:
```bash
cd client
npm install
npm run dev -- --host
```
Open `http://localhost:5173` in your browser.

### Optional: Seed Sample Data
If setting up a fresh database on a new laptop:
```bash
cd server
node utils/seeder.js
```
