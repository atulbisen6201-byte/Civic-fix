# CivicFix — Civic Complaint & Smart Infrastructure Management Platform

<div align="center">

![CivicFix Banner](frontend/src/assets/hero.jpg)

[![React](https://img.shields.io/badge/Frontend-React_18_%2B_Vite-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript_5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Styles-Tailwind_CSS_3-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js_18%2B_%7C_Express_4-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL_15_%2B_Supabase-336791?logo=postgresql&logoColor=white)](https://supabase.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**A modern, full-stack civic infrastructure management and citizen grievance redressal platform for smart municipalities.**

[Quick Start](#-quick-start-guide) • [User Roles & Demo Logins](#-user-roles--demo-accounts) • [Architecture](#-project-architecture) • [Documentation Index](#-documentation-index)

</div>

---

## 📖 Overview

**CivicFix** is an enterprise-grade civic grievance redressal and municipal asset tracking platform. It empowers citizens to report public infrastructure failures (potholes, garbage accumulation, contaminated water lines, broken streetlights) with GPS coordinates and photo evidence, equips municipal field staff with a mobile-friendly resolution queue, and provides city administrators with dispatch tools, SLA tracking, and city-wide health analytics.

### 🌟 Key Capabilities
* **Interactive Geo-Reporting:** Pinpoint issue locations using HTML5 GPS or by dragging markers on an interactive Leaflet map.
* **Smart Geospatial Duplicate Prevention:** Automatically alerts citizens if an identical issue has already been reported within a 500-meter radius, converting duplicates into community upvotes.
* **Automated Ticket IDs:** Generates standardized tracking codes (`CF-YYYY-XXXX`) via database triggers.
* **Photo-Verified Resolution:** Mandates that field officers submit resolution notes and before/after photo proof before tickets can be finalized.
* **Citizen Feedback & Reopen Rights:** Enables citizens to rate resolution quality (1–5 stars) and reopen unsatisfactory work orders.
* **Dual-Engine Architecture:** Operates with high-performance Supabase cloud PostgreSQL or seamlessly falls back to an offline/demo in-memory engine.

---

## 🏛️ Project Architecture

CivicFix is organized into decoupled domains:

```
CivicFix/
├── frontend/                  # React 18 + Vite + TypeScript web application
│   ├── public/                # Static public assets (demo.mp4, icons, images)
│   ├── src/
│   │   ├── components/        # Citizen, Staff, Admin, and Map UI components
│   │   ├── context/           # Auth and Application State Providers (AuthContext.tsx)
│   │   ├── layouts/           # Role-based Layout Wrappers (Public, Citizen, Staff, Admin)
│   │   ├── pages/             # Citizen, Staff, Admin, and Public views
│   │   ├── routes/            # React Router 6 configuration & ProtectedRoutes
│   │   ├── services/          # API services (issues, storage, mock fallbacks)
│   │   └── types/             # Domain TypeScript definitions (index.ts)
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── README.md
│
├── backend/                   # Node.js + Express REST API backend service
│   ├── src/
│   │   ├── config/            # Supabase / DB connection configuration
│   │   ├── data/              # In-memory demo store & mock datasets (mockStore.js)
│   │   ├── middleware/        # JWT auth, role validation & error handlers
│   │   ├── routes/            # REST API endpoints (issues, staff, stats, notifs)
│   │   ├── scripts/           # Admin account provisioning & RBAC test scripts
│   │   └── server.js          # Express app entry point
│   ├── .env.example
│   ├── package.json
│   └── README.md
│
├── databases/                 # Database schemas, migrations, seeds & security
│   ├── migrations/            # Ordered PostgreSQL migration scripts
│   │   ├── 001_initial_schema.sql         # Core schema, ticket generator, triggers
│   │   ├── 002_storage_setup.sql          # Evidence storage bucket & quotas
│   │   ├── 003_rls_security_policies.sql  # Row-Level Security (RLS) rules
│   │   ├── 004_seed_data.sql              # Initial demo data & staff profiles
│   │   └── 005_admin_provisioning.sql      # Admin/staff role elevation guides
│   ├── seeds/                 # Standalone seed scripts
│   ├── schema.sql             # Consolidated single-file database schema
│   ├── SUPABASE_GUIDE.md      # Supabase step-by-step setup guide
│   └── README.md
│
├── package.json               # Root workspace orchestrator
├── README.md                  # Root project documentation (this file)
├── PRD.md                     # Product Requirements Document
├── ARCHITECTURE.md            # Comprehensive System Architecture Document
├── DESIGN_SYSTEM.md           # UI/UX Design System & Tokens
└── AGENTS.md                  # Autonomous Agent & Developer Guidelines
```

---

## 📚 Documentation Index

For in-depth specifications, refer to the documentation files in the repository root:

* 📄 **[PRD.md](PRD.md):** Complete Product Requirements Document detailing user personas, feature modules, functional requirements, and KPIs.
* 🏗️ **[ARCHITECTURE.md](ARCHITECTURE.md):** In-depth technical architecture, data flow diagrams (Mermaid), database ERD, security models, and API contracts.
* 🎨 **[DESIGN_SYSTEM.md](DESIGN_SYSTEM.md):** UI/UX Design System, color tokens (Teal/Forest/Navy), typography hierarchy, component guidelines, and accessibility standards.
* 🤖 **[AGENTS.md](AGENTS.md):** Guidelines for AI agents and developers, covering system invariants, coding standards, RBAC constraints, and verification checklists.
* 🗄️ **[databases/SUPABASE_GUIDE.md](databases/SUPABASE_GUIDE.md):** Step-by-step guide to provisioning Supabase Cloud database, tables, RLS, and storage.

---

## 🔐 User Roles & Demo Accounts

CivicFix includes pre-configured municipal demo accounts with full offline and online support:

| Persona | Role Tab on `/login` | Email Address | Password | Department / Responsibilities |
|---|---|---|---|---|
| **Municipal Administrator** | **`Admin`** | `elena.admin@civicfix.gov` | `AdminSecure123!` | **Central Municipal Operations:** City-wide analytics, department dispatch, SLA oversight, account suspension. |
| **Field Staff Officer** | **`Staff`** | `vikram.field@civicfix.gov` | `StaffSecure123!` | **Public Works Department (PWD):** Assigned ticket work queue, status updates, photo proof uploads. |
| **Field Staff (Secondary)** | **`Staff`** | `anil.water@civicfix.gov` | `StaffSecure123!` | **Water Supply & Sewerage Board:** Water & drainage resolution operations. |
| **Urban Citizen** | **`Citizen`** | `aarav.sharma@example.com` | `CitizenSecure123!` | **Ward 14 Resident:** Issue reporting with GPS, timeline tracking, upvoting, rating. |

> 💡 **Demo Mode:** When running without Supabase credentials, selecting the corresponding role tab and entering any of the emails above logs in immediately!

---

## 🚀 Quick Start Guide

### Prerequisites
* [Node.js](https://nodejs.org/) v18.0.0 or higher
* [npm](https://www.npmjs.com/) v9.0.0 or higher
* *(Optional)* A free [Supabase](https://supabase.com) account for cloud database & storage

---

### Step 1: Install Dependencies
Run the install command from the root directory to set up the root orchestrator, frontend, and backend:
```bash
npm run install:all
```

---

### Step 2: Configure Environment Variables

1. **Root `.env` / Backend `.env`:**
   ```env
   PORT=5000
   FRONTEND_URL=http://localhost:5173
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   SUPABASE_ANON_KEY=your-anon-key
   ```

2. **Frontend `.env` (`frontend/.env`):**
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   VITE_API_URL=http://localhost:5000/api
   ```

> ℹ️ *Note: If no Supabase credentials are provided, CivicFix automatically boots in **Interactive Demo Mode** with full mock data persistence.*

---

### Step 3: Database Setup (Supabase Cloud)

1. Create a project at [supabase.com](https://supabase.com).
2. Navigate to the **SQL Editor** in your Supabase dashboard.
3. Run the migrations in order from `databases/migrations/`:
   * `001_initial_schema.sql` (Tables, ENUMs, triggers)
   * `002_storage_setup.sql` (`issue-evidence` bucket & policies)
   * `003_rls_security_policies.sql` (Row-Level Security rules)
   * `004_seed_data.sql` (Initial demo categories, issues, staff)
   * `005_admin_provisioning.sql` (Admin/staff role elevations)
   *(Or execute `databases/schema.sql` for a single-file deployment).*

---

### Step 4: Run the Application

#### Run Frontend & Backend Simultaneously (Recommended)
```bash
npm run dev
```
* **Frontend:** [http://localhost:5173](http://localhost:5173)
* **Backend API:** [http://localhost:5000/api](http://localhost:5000/api)

#### Run Services Independently
```bash
# Frontend only (Vite + React)
npm run dev:frontend

# Backend only (Node.js + Express with --watch)
npm run dev:backend
```

---

## 🛠️ Technology Stack

| Layer | Technologies & Libraries |
|---|---|
| **Frontend Framework** | React 18.3, Vite 6, TypeScript 5.7 |
| **Styling & UI Tokens** | Tailwind CSS 3.4, PostCSS, Autoprefixer |
| **Icons & Media** | Lucide React (0.475), HTML5 Video |
| **Routing & State** | React Router 6.28, Context API (`AuthContext`) |
| **Form Handling** | React Hook Form 7.54, Zod 3.24 |
| **Geospatial & Maps** | Leaflet 1.9, React-Leaflet 4.2, OpenStreetMap |
| **Charts & Analytics** | Recharts 2.15 |
| **Backend API Service** | Node.js 18+, Express 4.21, CORS, Morgan |
| **Database & Storage** | PostgreSQL 15+, Supabase JS SDK 2.48, Row-Level Security (RLS) |
| **Workspace Tooling** | Concurrently 9.2 |

---

## 📡 REST API Reference Overview

The Express backend exposes clean REST endpoints under `/api`:

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | System health check and Supabase connection status |
| `GET` | `/api/issues` | Public / Optional Auth | Query complaints with category, status, ward, search filters |
| `POST` | `/api/issues` | Citizen / Authenticated | Submit a new civic complaint with coordinates & images |
| `GET` | `/api/issues/:id` | Public | Retrieve detailed complaint with sanitized timeline & comments |
| `PATCH` | `/api/issues/:id/status` | Staff / Admin | Advance complaint status (`in_progress`, `resolved`, `rejected`) |
| `POST` | `/api/issues/:id/upvote` | Citizen | Upvote an existing complaint to reduce duplicates |
| `POST` | `/api/issues/:id/feedback` | Citizen | Submit 1–5 star rating and satisfaction comments |
| `POST` | `/api/issues/:id/reopen` | Citizen | Reopen an unsatisfactorily resolved complaint |
| `GET` | `/api/staff` | Staff / Admin | List municipal field officers and department rosters |
| `POST` | `/api/staff/assign` | Admin | Assign a complaint to a field officer with an SLA deadline |
| `GET` | `/api/stats/dashboard` | Staff / Admin | Aggregate city-wide KPIs, resolution rates, and averages |
| `GET` | `/api/stats/categories` | Public | Incident distribution breakdown by municipal category |
| `GET` | `/api/notifications` | Authenticated | Retrieve in-app activity notifications for the logged-in user |

---

## 🔒 Security & RBAC Enforcement

CivicFix implements a multi-layered defense-in-depth model:
1. **Client Portal Route Guards (`ProtectedRoute.tsx`):** Blocks unauthenticated users or users with incorrect roles from accessing `/citizen/*`, `/staff/*`, or `/admin/*`.
2. **Backend API Middleware (`auth.js`):** Validates Supabase JWT bearer tokens and looks up authoritative roles from `public.profiles`.
3. **Database Row-Level Security (RLS):** PostgreSQL enforces row-level policies directly at the query level, ensuring citizens cannot update tickets they do not own and staff cannot modify other departments.
4. **Account Suspension Checks:** Suspended users are immediately denied access at both client and API gateway levels.
5. **Data Redaction:** Internal field notes are stripped from public responses via `sanitizeIssueForUser()`.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
