# Product Requirements Document (PRD)
## Advanced Student Management System (ASMS)

| | |
|---|---|
| **Document Version** | 2.1 — UI Overhaul Revision (Black & White Shell + Purposeful Color Inside) |
| **Stack** | React.js (Frontend) · Node.js/Express (Backend) · MongoDB (Database) |
| **Panels** | Admin Panel · Student Panel |

---

## 1. Project Overview

Advanced Student Management System (ASMS) is a full-stack web application that digitizes end-to-end student lifecycle management for an institute — admissions, attendance, fees, exams, timetable, and notices — through two role-based panels: **Admin** and **Student**. The system emphasizes production-grade fundamentals (auth, soft-delete CRUD, search/filter/pagination, reporting, CAPTCHA security) with a **premium, professional UI: a black & white app shell (sidebar, header, background) with purposeful, tasteful color inside cards, charts, and icons** — see Section 10 for the full spec and reference images (`reference-sidebar-ui.png`, `reference-admin-panel-ui.png` attached; `reference-student-panel-ui.png` to follow). All functional requirements, tech stack, and animation intent from v1.0 of this PRD are preserved unchanged — **only the visual design language changes** in this revision.

### 1.1 Goals
- Centralize student data with proper audit trail (soft delete, not hard delete).
- Give admins full control over academic operations with searchable, paginated, filterable data tables.
- Give students self-service visibility into their own academic record.
- Ship with real security fundamentals — hashed passwords, JWT + httpOnly cookies, CAPTCHA, validation — not just UI.
- Feel like a premium, hand-crafted product — **professional black & white design language, not a generic "purple-gradient AI SaaS" look, and not a Bootstrap-admin-template clone.** Motion (GSAP) is what carries the "premium" feeling, not color.

### 1.2 Out of Scope (v1)
- Payment gateway integration (fee module will track fee status/records, not process live payments — can be a Phase 2 add-on with Razorpay/Stripe).
- Native mobile app (web is responsive/mobile-friendly instead).
- Multi-institute / multi-tenant support.

---

## 2. Tech Stack

### 2.1 Frontend
| Purpose | Library/Tool | Why |
|---|---|---|
| Core framework | **React 18 + Vite** | Fast dev/build, modern React |
| Routing | **React Router v6** | Nested routes for admin/student layouts |
| Styling | **Tailwind CSS** (`dark` class strategy) | Black & white shell with tasteful color tokens for charts/icons, first-class Light/Dark mode |
| Theming | Custom `ThemeContext` (React Context + `localStorage` + `prefers-color-scheme` default) | Instant Light/Dark toggle app-wide, matches the reference sidebar's toggle control |
| Class utilities | **clsx + tailwind-merge** | Clean conditional classNames for active/hover/collapsed states |
| Animation | **GSAP (+ ScrollTrigger)** | Page transitions, counters, table row stagger, modal in/out, sidebar collapse/expand, tooltip pop-ins — **this is the single highest-priority layer in this revision** |
| Micro-interactions (optional layer) | **Framer Motion** | Simple component-level transitions where GSAP is overkill |
| Icons | **lucide-react** | Clean, consistent icon set |
| Forms & validation | **React Hook Form + Zod** | Performant forms, schema-based validation matching backend |
| HTTP client | **Axios** (with interceptors) | Auto-attach cookies, handle 401 refresh flow |
| State/data | **TanStack Query (React Query)** | Server-state caching for tables, pagination, search |
| Charts (reports/dashboard) | **Recharts** | Attendance %, fee collection, result analytics |
| Notifications | **react-hot-toast** | Success/error feedback |
| Tables | **TanStack Table** | Sorting, column control on top of paginated API data |
| Export (client trigger) | **file-saver** | Trigger download of server-generated report files |

### 2.2 Backend
| Purpose | Library/Tool | Why |
|---|---|---|
| Runtime/Framework | **Node.js + Express.js** | REST API |
| ODM | **Mongoose** | Schema, validation, soft-delete plugin support |
| Auth | **jsonwebtoken + bcryptjs** | JWT access/refresh tokens, password hashing |
| Cookies | **cookie-parser** | Read/set httpOnly cookies |
| Validation | **Joi** or **express-validator** | Server-side validation, mirrors Zod schemas |
| Security headers | **helmet** | Standard hardening |
| Rate limiting | **express-rate-limit** | Brute-force protection on login/CAPTCHA |
| CORS | **cors** | Restrict to frontend origin, `credentials: true` |
| File upload | **multer** | Profile photos, document uploads |
| CAPTCHA | **svg-captcha** | Server-generated CAPTCHA image + text, stored server-side (session/Redis or short-lived signed token) |
| Email (optional notifications) | **nodemailer** | Password reset, fee reminders, notices |
| PDF report generation | **pdfkit** or **puppeteer** (HTML→PDF) | Student report cards, attendance/fee reports |
| Excel export | **exceljs** | Bulk data export for admin |
| Logging | **morgan + winston** | Request logs + error logs |
| Env config | **dotenv** | Secrets/config management |

### 2.3 Database
- **MongoDB** (Atlas or self-hosted) via Mongoose.
- Every collection uses a **soft-delete pattern**: `isDeleted: Boolean (default false)`, `deletedAt: Date`, `deletedBy: ObjectId`. All queries default-filter `isDeleted: false` via a Mongoose plugin/middleware (`pre('find')`, `pre('findOne')`, etc.).
- Indexes on frequently searched/filtered fields (name, email, roll number, class, status) — text index for advanced search.

---

## 3. User Roles & Panels

| Role | Access |
|---|---|
| **Super Admin / Admin** | Full CRUD on all modules, reports, CAPTCHA-protected login, manages teachers/students/classes/fees/exams/notices |
| **Student** | Read-only self-service: own profile (limited edit), attendance, fees, results, timetable, notices |

> Optional Phase 2 role: **Teacher** (mark attendance, enter marks) — architecture should keep role-based middleware generic enough (`allowRoles(['admin'])`, `allowRoles(['admin','teacher'])`) to add this later without refactor.

### 3.1 Route Structure (high level)
```
/                        → Public landing / login
/login                   → Shared login (role decided by backend, redirects accordingly)
/forgot-password
/admin/dashboard
/admin/students          → list (search/filter/paginate)
/admin/students/:id      → view/edit
/admin/teachers
/admin/classes
/admin/attendance
/admin/fees
/admin/exams
/admin/results
/admin/timetable
/admin/notices
/admin/reports
/admin/trash             → soft-deleted records (restore option)
/student/dashboard
/student/profile
/student/attendance
/student/fees
/student/results
/student/timetable
/student/notices
```

---

## 4. Functional Modules

Every module below must support the **full CRUD + soft delete pattern**: Add, View (list + detail), Update, Soft Delete (with Restore in an admin "Trash" view).

### 4.1 Student Management (Admin)
- Add student: personal info, contact, guardian info, class/section, roll no., admission date, profile photo (multer upload), auto-generate login credentials (emailed via nodemailer) or admin-set temp password.
- View: paginated table with photo thumbnail, name, roll no., class, status.
- Update: edit any field; class/section transfer.
- Soft delete: mark inactive/deleted, remove from active lists, retained in Trash for restore, excluded from active reports.
- Bulk actions: bulk soft-delete, bulk class transfer, bulk export.

### 4.2 Teacher/Staff Management (Admin)
- Same CRUD + soft delete pattern. Fields: name, subject specialization, contact, assigned classes, joining date.

### 4.3 Class & Section Management (Admin)
- Create classes (e.g., "Class 10", "BCA Sem 5") and sections within them.
- Assign class teacher, subjects, and student capacity.

### 4.4 Subject Management (Admin)
- CRUD subjects, link to class(es) and teacher(s).

### 4.5 Attendance Management
- Admin/teacher marks daily attendance per class (Present/Absent/Leave) — bulk marking UI (checkbox grid, GSAP stagger animation on row entry).
- Student views own attendance calendar/percentage.
- Filter by date range, class, student; export attendance report.

### 4.6 Fee Management
- Define fee structure per class (tuition, exam fee, etc.).
- Record payments (manual entry in v1 — cash/UPI/bank ref no.), track due/paid/overdue status.
- Student views own fee status/history; downloads receipt (PDF).
- Admin: fee collection report, defaulter list, filters by class/status/date range.

### 4.7 Exam & Result Management
- Admin creates exam schedules (exam name, subjects, dates, max marks).
- Enter/update marks per student per subject.
- Auto-calculate grade/percentage/rank based on configurable grading scale.
- Student views own result card (downloadable PDF report card via pdfkit/puppeteer).

### 4.8 Timetable Management
- Admin builds weekly timetable per class (subject × time slot × teacher).
- Student/admin view as a responsive grid.

### 4.9 Notice/Announcement Management
- Admin creates notices (title, description, target audience: all/specific class, attachment upload).
- Student sees notices on dashboard, unread indicator, GSAP fade/slide-in for new notices.

### 4.10 Admin Dashboard
- KPI cards (animated count-up via GSAP): total students, total teachers, today's attendance %, fee collection this month, pending dues.
- Charts (Recharts): attendance trend, fee collection trend, class-wise student distribution.

### 4.11 Student Dashboard
- Quick view: attendance %, upcoming exams, fee due amount, latest notices, timetable for today.

### 4.12 Trash / Recycle Bin (Admin)
- Unified view of soft-deleted records across modules with **Restore** and (permission-gated) **Permanent Delete** actions — permanent delete logged via audit trail and requires re-confirmation (typed "DELETE" or password re-entry).

---

## 5. Authentication & Security

### 5.1 Login Flow
1. User submits email/username + password (+ CAPTCHA text) on shared login form.
2. Frontend validates via Zod (required fields, email format) before submit.
3. Backend validates via Joi, verifies CAPTCHA token against server-stored value, checks credentials with `bcrypt.compare`.
4. On success: issue **short-lived JWT access token** (~15 min) + **long-lived refresh token** (~7 days), both set as **httpOnly, secure, sameSite=strict cookies** (not localStorage — avoids XSS token theft).
5. Response includes user role → frontend redirects to `/admin/dashboard` or `/student/dashboard`.
6. Rate limiting (`express-rate-limit`) on `/login` — e.g., 5 attempts / 15 min per IP, with escalating CAPTCHA difficulty or temporary lockout.

### 5.2 Session Management
- Access token verified via middleware on every protected route.
- Refresh endpoint (`/auth/refresh`) silently renews access token using refresh cookie (Axios interceptor handles 401 → refresh → retry).
- Server-side session/token blacklist (or short refresh-token TTL + rotation) so **logout** truly invalidates the session, not just clears client cookies.

### 5.3 Logout
- Clears both cookies (`res.clearCookie`), invalidates refresh token server-side (remove from DB/Redis token store).

### 5.4 Form Validation (both layers, always)
- **Frontend:** React Hook Form + Zod — inline field errors, disable submit until valid.
- **Backend:** Joi/express-validator — never trust client; re-validate every payload, sanitize inputs (prevent NoSQL injection via Mongoose sanitization / `express-mongo-sanitize`).

### 5.5 Password & Account Security
- Passwords hashed with `bcrypt` (cost factor 10–12).
- Forgot-password flow: emailed time-limited reset token (nodemailer), never send raw password.
- Optional: account lockout after N failed attempts.

### 5.6 CAPTCHA (Phase 5 — after core features verified)
- **Generation:** `svg-captcha` generates a distorted text image server-side; the plaintext answer is stored server-side (signed short-lived JWT sent to client, or session/Redis keyed by a request ID) — never trust a client-supplied "expected" value.
- **Validation:** on form submit, backend compares submitted text (case-insensitive) against the stored value before proceeding; expire/regenerate after each attempt (success or fail) to prevent replay.
- **Integration points:** Login form, Forgot Password form, and (if a public enquiry/contact form exists) that form too. Regenerate CAPTCHA image on failed attempt without full page reload (GSAP shake animation on wrong input for UX feedback).

---

## 6. Search, Filtering & Pagination

Applies to every list view (students, teachers, attendance, fees, exams, notices):

- **Advanced Search:** debounced search bar hitting a backend text-index search (`$text` or regex fallback) across name/roll-no/email; combinable with filters.
- **Filtering:** class, section, status (active/inactive), date range (admission date, exam date, fee due date), fee status (paid/due/overdue).
- **Pagination:** server-side pagination — API accepts `page`, `limit`, `sort`, `filters`; response returns `{ data, totalRecords, totalPages, currentPage }`. TanStack Table + TanStack Query on the frontend for caching and smooth page transitions (GSAP fade between pages).
- **Sorting:** clickable column headers (name, date, amount, etc.).

**Sample API contract:**
```
GET /api/students?search=vishal&class=BCA-5&status=active&page=2&limit=10&sort=-createdAt
```

---

## 7. Report Generation

| Report | Format | Notes |
|---|---|---|
| Student master report | PDF / Excel | Filtered by class/status; full or selected fields |
| Attendance report | PDF / Excel | Date range + class filter, % summary |
| Fee collection report | PDF / Excel | Date range, class, paid/due breakdown, totals |
| Individual result / report card | PDF | Per student, per exam, grade + rank |
| Fee defaulter list | PDF / Excel | Auto-flagged overdue accounts |

- Backend generates via `pdfkit`/`puppeteer` (PDF) and `exceljs` (Excel); endpoint streams file with correct headers (`Content-Disposition: attachment`).
- **Validation checklist before marking this feature "done":** totals in report match live DB query, soft-deleted records excluded, date-range filters correctly bound (inclusive start/exclusive end), currency/number formatting consistent, pagination not accidentally applied to full-report queries (reports must pull complete filtered dataset, not just current page).

---

## 8. Database Schema (Core Collections — high level)

```
User            { name, email, passwordHash, role[admin|student], isActive, isDeleted, deletedAt, deletedBy, refreshTokens[], lastLogin }
Student         { userId(ref), rollNo, classId(ref), sectionId, guardianInfo, contact, admissionDate, photoUrl, isDeleted, deletedAt }
Teacher         { userId(ref), subjectIds[], assignedClasses[], joiningDate, isDeleted }
Class           { name, sections[], classTeacherId(ref), isDeleted }
Subject         { name, classId(ref), teacherId(ref), isDeleted }
Attendance      { studentId(ref), classId(ref), date, status[present|absent|leave], markedBy(ref), isDeleted }
Fee             { studentId(ref), feeType, amountDue, amountPaid, dueDate, status[paid|due|overdue], payments[{amount,date,mode,refNo}], isDeleted }
Exam            { name, classId(ref), subjects[{subjectId, maxMarks, date}], isDeleted }
Result          { examId(ref), studentId(ref), marksObtained[{subjectId, marks}], grade, percentage, rank, isDeleted }
Timetable       { classId(ref), slots[{day, time, subjectId, teacherId}], isDeleted }
Notice          { title, description, attachmentUrl, targetAudience, createdBy(ref), isDeleted }
AuditLog        { action, entityType, entityId, performedBy(ref), timestamp, meta }
```

All schemas include `createdAt`/`updatedAt` (Mongoose `timestamps: true`) plus the soft-delete fields shown above.

---

## 9. Backend Architecture

```
/server
  /config          → db.js, env.js
  /models          → Mongoose schemas (+ soft-delete plugin)
  /middleware       → auth.js (JWT verify), role.js (allowRoles), validate.js, rateLimiter.js, upload.js (multer)
  /controllers      → one per module (studentController.js, feeController.js, ...)
  /routes           → one per module, mounted under /api
  /utils            → captcha.js, pdfGenerator.js, excelGenerator.js, sendEmail.js
  /plugins          → softDelete.js (Mongoose plugin: filters isDeleted, adds .restore())
  server.js
```

- **Soft-delete plugin pattern:** a reusable Mongoose plugin applied to every schema — overrides `find`, `findOne`, `countDocuments` to auto-exclude `isDeleted: true` (with an explicit `withDeleted()` query helper for the Trash view), and adds `.softDelete()` / `.restore()` instance methods.
- **Role middleware pattern:** `router.get('/students', auth, allowRoles(['admin']), studentController.list)`.

## 9.1 Frontend Architecture

```
/client/src
  /components       → shared UI (Button, Table, Modal, CaptchaBox, Pagination, StatCard)
  /layouts          → AdminLayout, StudentLayout (sidebar + topbar, GSAP page-transition wrapper)
  /pages/admin       → Dashboard, Students, Teachers, Classes, Attendance, Fees, Exams, Results, Timetable, Notices, Reports, Trash
  /pages/student     → Dashboard, Profile, Attendance, Fees, Results, Timetable, Notices
  /features          → per-module: api.js (Axios calls), hooks.js (React Query), schema.js (Zod)
  /animations        → gsapUtils.js (reusable timelines: staggerIn, countUp, modalTransition, pageTransition)
  /store             → auth context / lightweight state for current user+role
  /routes            → ProtectedRoute.jsx (role-based route guard)
```

---

## 10. UI Reference — MANDATORY, Visual Source of Truth (v2.1 — Black & White Shell, Purposeful Color Inside)

> ⚠️ **MOST IMPORTANT INSTRUCTION — UI MUST MATCH THE REFERENCE IMAGES, AND MUST NOT LOOK AI-GENERATED**
>
> Reference images for this revision:
> 1. `reference-sidebar-ui.png` — the exact sidebar interaction pattern (structure, states, and behavior) to replicate in both panels — not a copy of its literal menu items (this SMS has its own modules), but an exact copy of *how the sidebar looks and behaves*: collapsed/expanded states, hover tooltips, grouped sections, pinned categories with color dots, the bottom profile card, and its dropdown with a Light/Dark toggle.
> 2. `reference-admin-panel-ui.png` (attached) — the current admin dashboard mockup, confirming the overall layout/structure is correct.
> 3. `reference-student-panel-ui.png` — student panel mockup, to be attached separately; the moment it's provided it becomes the exact pixel-level visual source of truth for that panel.
>
> **CLARIFICATION ON COLOR (important correction from the previous revision):** "Black & white" describes the **app shell** only — sidebar, background, header/topbar chrome, borders, and primary text/buttons. It is **not** a 100%-grayscale mandate for the whole screen. **Charts, graphs, stat-card icon chips, and quick-action icon chips may and should use tasteful, purposeful color** (e.g., blue for teachers, green for attendance/present, amber for pending dues, pink/rose for revenue, purple for exams) — the same way the very first inspiration dashboard used color, just now sitting on top of a black & white shell instead of a dark navy one. Color is welcome inside cards; it just doesn't spill onto the sidebar, background, or overall chrome.
>
> **STRICT RULES — DO NOT DEVIATE:**
> - Do **NOT** redesign the UI once reference images are attached — implement an exact copy.
> - Do **NOT** create your own layout, dashboard style, or sidebar pattern.
> - Do **NOT** make the sidebar, header, or page background colorful, gradient, or neon — those stay strictly black/white/gray.
> - Do **NOT** strip color out of charts, stat icons, and quick-action icons — give each its own tasteful, purposeful color as described in 10.2 below; an all-gray dashboard is **not** the goal.
> - Do **NOT** make it look like a generic Bootstrap/Tailwind admin template, and do **NOT** let it look AI-generated — every screen should read as hand-crafted, restrained, and intentional (think Linear, Vercel, Raycast, Arc — not a stock admin-dashboard kit).
> - Do **NOT** remove the sidebar's collapse/expand behavior, hover tooltips, pinned-category pattern, or the profile dropdown's Light/Dark toggle — these are load-bearing parts of the reference, not decoration.
> - Do **NOT** add unnecessary UI components beyond what's specified or shown in the references.
>
> Tech stack, functional modules, auth flow, CAPTCHA, search/pagination, and reporting from Sections 2–9 are **unchanged** — this section only redefines *how it looks*.

### 10.1 Design Direction — "Not AI-Generated" Mandate
- **Aesthetic family:** premium, restrained, high-contrast black & white **shell** with confident, purposeful color **inside** it — closer to Linear, Vercel's dashboard, Raycast, or Arc browser than to a typical colorful "SaaS admin template" or an all-gray, lifeless dashboard.
- **Typography does a lot of the work:** pair a distinctive grotesk/display face for headings (e.g., **Geist Sans** or **General Sans** — both free/open) with a neutral, highly-legible body face; avoid the default-Inter-everywhere look that reads as templated.
- **Differentiation comes from motion, micro-detail, and disciplined color use — not from an all-gray palette.** Precise spacing, crisp 1px hairline borders, deliberate grid alignment, the GSAP interaction layer (Section 10.6), and well-chosen chart/icon colors are what make this feel premium and current, not templated.
- Avoid every generic-AI-app cliché: no purple-to-blue gradient hero banners, no soft neumorphic blobs, no oversized rounded-everything cards, no stock "3D isometric" illustrations. This is different from "no color" — a clean bar chart in blue and a stat icon in green are not clichés, a gradient hero banner is.

### 10.2 Color System — Black & White Shell, Purposeful Color Inside
- **App shell (sidebar, header/topbar, page background, borders, primary body text) stays strictly black / white / gray** for both modes:
  - *Light mode:* white/near-white app shell, off-white or very light gray card backgrounds, black/charcoal text and borders.
  - *Dark mode:* near-black app shell, charcoal cards with a subtle 1px lighter border for card-vs-background contrast, off-white text.
- **Inside cards, color is expected and encouraged:**
  - Stat-card and quick-action icon chips: each gets its own tasteful color (e.g., students=indigo/blue, teachers=green, attendance=amber/orange, fees/revenue=pink or emerald, exams=purple) — soft-filled rounded chip backgrounds, not harsh solid blocks.
  - Charts (bar/donut/gauge): use a real color palette per series/segment — e.g., Present=green, Absent=amber, Leave=pink in a donut; distinct bar colors per class/category — not grayscale-only bars.
  - Status tags/badges (Paid/Due/Overdue, Active/Inactive): green/amber/red as appropriate.
  - Pinned-category dots in the sidebar: small solid color per pinned item, exactly as in the reference sidebar image.
- **Primary buttons** ("Pay Now," "Add Student," the active sidebar pill): solid black (light mode) / solid white (dark mode) — these stay high-contrast monochrome since they're chrome/navigation, not data.
- **Full Light/Dark mode is a first-class feature**, not an afterthought — toggle lives in the sidebar's profile dropdown (10.4), defaults to system preference, persists in `localStorage`, and switches instantly with a smooth crossfade (no flash of unstyled color). Card/chart colors should have a dark-mode-friendly variant (slightly desaturated/brightened as needed) so they stay legible on a dark shell.

### 10.3 Header/Topbar
Same structural layout as the original scope (title + subtitle left, search center, notifications/avatar/date right — see the module inventory in 10.5), chrome stays monochrome:
- Search bar: minimal bordered pill, no fill color, just a hairline border and placeholder text.
- Notification indicator: its badge/dot can use its natural alert color (e.g., red for unread count), same as the reference dashboard image.
- Avatar ring, dropdown chevrons, and date card: black/white/gray shell, consistent with the sidebar.

### 10.4 Sidebar — Exact Interaction Model (from `reference-sidebar-ui.png`)
- **Two width states**, toggled from the header's collapse control: **Expanded** (icons + labels, ~240px) and **Collapsed** (icon rail only, ~72px). Toggling animates width/opacity smoothly (GSAP) rather than snapping.
- **Collapsed-state tooltips:** hovering any icon in the collapsed rail shows a solid dark pill tooltip with the item's label beside it — exactly the interaction shown in the reference image — fading/sliding in with no layout shift.
- **Grouped sections** with small uppercase muted-gray group labels (e.g., "MAIN," "ACCOUNT"), generous vertical rhythm, a thin hairline divider between groups — matching the reference's clean grouped-list rhythm.
- **New — Pinned Quick Filters** (mirrors the reference's "Categories" block, adapted to this domain): a "Pinned" section with a small **+** control in its header to pin a frequently-used filter — for Admin, a pinned class/course (e.g., "BCA 2nd Year"); for Student, a pinned subject. Each pinned item shows a small solid color dot/square (assignable color) + label, exactly like the reference's Personal/Entertainment/Shopping rows.
- **Admin sidebar items (MAIN):** Dashboard, Students, Courses, Subjects, Attendance, Fees, Exams, Results, Notices, Reports, Trash. **(ACCOUNT):** Profile, Settings. Plus the new **Pinned** section described above.
- **Student sidebar items:** Dashboard, Profile, Attendance, Fees, Results, Notices, plus their own **Pinned** (subjects) section.
- **Active route:** a solid black pill (light mode) / solid white pill (dark mode) behind the row with inverted text color — the same stark, high-contrast highlight the reference shows on its "Texts" row — not a colored pill.
- **Bottom-fixed profile card** (avatar + name + role/subtitle) — clicking it opens an **upward-sliding dropdown panel** (GSAP fade+slide), matching the reference's popup, containing: **Settings**, **Help & Support**, **Auto-Lock Session** (an idle-timeout toggle — borrowed directly from the reference's "Autolock Identities," a genuinely useful session-security touch), **Logout**, and — at the very bottom, styled exactly like the reference — the **Light / Dark pill toggle switch**.

### 10.5 Dashboard Content (information architecture unchanged, shell restyled — content colors as in 10.2)

**Admin dashboard:**
1. Row of 5 stat cards: Total Students, Total Courses, Total Teachers, Attendance Today, Total Revenue — each with its own tasteful colored icon chip (e.g., indigo/blue, blue, green, amber, pink), big value, small trend line.
2. Row of 3 analytics cards: **Students Overview** (grouped bar chart, colored bars per gender/category, period dropdown), **Attendance Overview** (donut chart with green/amber/pink segments for Present/Absent/Leave, period dropdown), **Fee Collection Overview** (colored gauge/arc chart, plus Total Fees / Pending Fees mini sub-cards).
3. Row of 2 cards: **Recent Fee Payments** (table with a colored status tag, e.g. green "Paid" — + "View All") and **Recent Notices** (icon + text + date list, + "View All").
4. **Quick Actions** row: 6 pill buttons, each with its own tasteful colored icon chip + label — Add Student, Add Course, Mark Attendance, Add Fee Payment, Add Notice, Generate Report.
5. Footer: copyright left, tagline right.

**Student dashboard:**
1. Row of 4 stat cards: Attendance, Total Subjects, Pending Fees, Overall Result — each with its own colored icon chip.
2. Row of 3 cards: **Attendance Summary** (colored donut), **Subject-Wise Marks** (colored bar chart, one color per subject or a consistent accent), **Recent Notices** (list, + "View All").
3. Row of 3 cards: **Fee Details** (table with colored status tags — Partial/Paid/Due — totals row + a solid black/white "Pay Now" button), **Upcoming Exams** (table + encouragement note card), **Quick Links** (6-icon grid, each icon in its own tasteful color).
4. Footer: copyright left, tagline right.

> Section 4 (Functional Modules) remains the **functional spec**; this Section 10 is the **visual spec**. Every other screen (Students list, Fees list, etc.) extends the same black & white shell + purposeful-color-inside-cards system defined here.

### 10.6 Animation Layer — Primary Focus of This Build
Motion is now doing the work color used to do — this is the **single highest-priority layer** of the entire project, more than in the original scope. Exact easing/timing/sequencing is left to the implementing agent's judgment, but the bar is: every interaction should feel intentional and premium, not just the dashboard.
- Sidebar expand/collapse: smooth width+opacity morph, not a snap.
- Collapsed-icon tooltips: fade+slide pop-in beside the icon, no layout shift.
- Profile dropdown: slide+fade open/close from the bottom-fixed card.
- Light/Dark toggle: animated thumb-slide on the switch plus a smooth full-UI color crossfade — never a jarring flash.
- Pinned-category add: small pop/scale-in when a new pinned filter is added.
- Everything already scoped previously: page/route transitions, stat-card count-up, staggered table-row fade-in, modal scale+fade, CAPTCHA-wrong-answer shake, chart draw-in on first render, active-nav-pill slide between items.

### 10.7 Responsive Behavior
- The icon-rail **Collapsed** sidebar state (10.4) becomes the default at tablet width, rather than hiding the sidebar off-canvas — it's already a first-class state, not a fallback.
- Student panel remains fully mobile-responsive: stat cards and content cards stack to a single column below tablet width.
- Collapsing/stacking preserves the same component set and monochrome system — a reflow, never a redesign.

---

## 11. Non-Functional Requirements

- **Security:** helmet, CORS locked to frontend origin with credentials, rate limiting on auth/CAPTCHA endpoints, input sanitization against NoSQL injection/XSS, httpOnly+secure+sameSite cookies, RBAC middleware on every route, audit logging for destructive actions.
- **Performance:** MongoDB indexes on searched/filtered fields, server-side pagination everywhere (never fetch full collections to the client), React Query caching to avoid redundant fetches, code-splitting per route (`React.lazy`).
- **Reliability:** centralized error-handling middleware (backend) returning consistent error shape; frontend global error boundary + toast feedback.
- **Maintainability:** modular controller/route/model structure per feature, shared validation schemas mirrored between Zod (client) and Joi (server) to avoid drift.
- **Auditability:** every add/update/soft-delete/restore action logged with actor, timestamp, and before/after diff where feasible.

---

## 12. Build Phases (matches your priority order)

| Phase | Deliverable |
|---|---|
| **Phase 1 — Auth Foundation** | Login/logout, JWT+cookie session management, refresh flow, form validation (client+server) |
| **Phase 2 — Core CRUD Modules** | Students, Teachers, Classes, Subjects, Attendance, Fees, Exams, Results, Timetable, Notices — all with soft delete + Trash/restore |
| **Phase 3 — Search, Filter, Pagination** | Server-side pagination + advanced search + multi-field filtering on every list view |
| **Phase 4 — Report Generation** | PDF/Excel reports per module, verified against live DB data |
| **Phase 5 — CAPTCHA** | Generation, validation, integration on login/forgot-password (and any public forms) |
| **Phase 6 — Polish** | GSAP animation pass, dark SaaS theming, responsive QA, dashboard analytics/charts |

---

## 13. Acceptance Checklist (per your original spec)

- [ ] Login/logout works end-to-end with session persisted via cookies
- [ ] Forms validated both client- and server-side with clear error messaging
- [ ] Every module: Add / View / Update / Soft-Delete verified, no hard deletes in normal flow
- [ ] Deleted records visible + restorable from Trash view
- [ ] Advanced search returns correct filtered results across relevant fields
- [ ] Filters combine correctly (e.g., class + status + date range together)
- [ ] Pagination shows correct record counts and page navigation across all list views
- [ ] Reports show accurate, complete, correctly filtered data — verified against raw DB query
- [ ] Report format (PDF/Excel) opens correctly and is print/share-ready
- [ ] CAPTCHA generates a fresh image/text per request, validates correctly, and blocks submission on mismatch
- [ ] CAPTCHA integrated on all required forms (login, forgot-password, any public forms)
- [ ] App shell (sidebar, header, background) is strictly black/white/gray; charts, stat icons, quick-action icons, and status tags use tasteful, purposeful color — not an all-gray dashboard
- [ ] Sidebar exactly replicates the reference interaction model: collapse/expand toggle, hover tooltips in collapsed state, grouped sections, pinned-categories-with-color-dots pattern, and the profile-card dropdown (Settings/Help/Auto-Lock/Logout + Light-Dark toggle)
- [ ] Light and Dark mode both fully implemented, toggle in the profile dropdown, preference persisted, no flash/flicker on switch, chart/icon colors remain legible in both modes
- [ ] Once `reference-student-panel-ui.png` is attached: implemented student screens are an exact visual match to it, and admin screens match `reference-admin-panel-ui.png` — no redesign, no generic/templated/AI-generated look
