# CivicFix — Civic Complaint & Infrastructure Management System

**CivicFix** is a modern, full-stack civic infrastructure management and citizen complaint tracking platform. It empowers citizens to report civic issues (potholes, garbage, water leakages, faulty streetlights), allows municipal staff to resolve issues with photo evidence, and provides city administrators with analytics and dispatch tools.

---

## 🏛️ Project Architecture & Modular Folder Structure

The repository is organized into three clean, decoupled domains:

```
CivicFix/
├── frontend/                  # React 18 + Vite + TypeScript web application
│   ├── public/                # Static public assets
│   ├── src/
│   │   ├── components/        # Citizen, Staff, Admin, and Map UI components
│   │   ├── context/           # Auth and Application State Providers
│   │   ├── layouts/           # Role-based Layout Wrappers
│   │   ├── pages/             # Citizen, Staff, Admin, and Public views
│   │   ├── routes/            # React Router 6 configuration & ProtectedRoutes
│   │   ├── services/          # API services (issues, storage, mock fallbacks)
│   │   └── types/             # Domain TypeScript definitions
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── README.md              # Frontend documentation
│
├── backend/                   # Node.js + Express REST API backend service
│   ├── src/
│   │   ├── config/            # Supabase / DB connection configuration
│   │   ├── data/              # In-memory demo store & mock datasets
│   │   ├── middleware/        # JWT auth, role validation & error handlers
│   │   ├── routes/            # REST API endpoints (issues, staff, stats, notifs)
│   │   └── server.js          # Express app entry point
│   ├── .env.example
│   ├── package.json
│   └── README.md              # Backend documentation
│
├── databases/                 # Database schemas, migrations, seeds & security
│   ├── migrations/            # Ordered PostgreSQL migration scripts
│   │   ├── 001_initial_schema.sql         # Core schema, ticket generator, triggers
│   │   ├── 002_storage_setup.sql          # Evidence storage bucket & quotas
│   │   ├── 003_rls_security_policies.sql  # Row-Level Security (RLS) rules
│   │   └── 004_seed_data.sql              # Initial demo data & staff profiles
│   ├── seeds/                 # Standalone seed scripts
│   │   └── seed_data.sql
│   ├── schema.sql             # Consolidated single-file database schema
│   ├── SUPABASE_GUIDE.md      # Supabase step-by-step setup guide
│   └── README.md              # Database documentation
│
├── package.json               # Root workspace orchestrator
└── README.md                  # Root project documentation (this file)
```

--- 

## 🚀 Quick Start Guide

### Prerequisites
- [Node.js](https://nodejs.org/) v18 or later
- [npm](https://www.npmjs.com/) v9 or later
- *(Optional)* [Supabase](https://supabase.com) account for live cloud database & storage

---

### Step 1: Install Dependencies
Run the install command from the root directory to set up both frontend and backend:
```bash
npm run install:all
```

---

### Step 2: Database Setup
Choose one of the following methods:

- **Supabase Cloud (Recommended)**:
  1. Create a project in [Supabase](https://supabase.com).
  2. Open the **SQL Editor** and execute `databases/schema.sql` (or migrations `001` through `004`).
  3. Copy your project URL and Anon key into `frontend/.env`:
     ```env
     VITE_SUPABASE_URL=https://your-project.supabase.co
     VITE_SUPABASE_ANON_KEY=your-anon-key
     ```
- **Local / Demo Mode**: 
  If no Supabase credentials are provided, CivicFix automatically boots in **Interactive Demo Mode** with persistent mock data and simulated real-time updates.

---

### Step 3: Run the Application

You can launch both frontend and backend simultaneously or run each independently:

#### Run Both Simultaneously (Recommended)
```bash
npm run dev
```
* Starts frontend on `http://localhost:5173`
* Starts backend on `http://localhost:5000`

#### Run Services Separately
```bash
# Frontend only (Vite + React)
npm run dev:frontend

# Backend only (Node.js + Express)
npm run dev:backend 
```

---

## 🔐 User Roles & Demo Accounts

| Role | Default Access / URL | Responsibilities |
|---|---|---|
| **Citizen** | `/citizen/dashboard` | Report civic complaints with geo-tagging & photo uploads, track resolution timeline, upvote local complaints, rate resolutions. |
| **Staff Officer** | `/staff/dashboard` | View assigned department tickets, update resolution progress, upload proof photos, add internal notes. |
| **Administrator** | `/admin/dashboard` | City-wide civic health analytics, department workload management, ticket triage and reassignments, SLA oversight. |

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, Lucide React, Leaflet Maps, Recharts |
| **Backend** | Node.js, Express, Morgan, CORS, Dotenv, Supabase JS SDK |
| **Databases** | PostgreSQL 15+ / Supabase, Row-Level Security (RLS), PL/pgSQL Triggers, Storage Buckets |
