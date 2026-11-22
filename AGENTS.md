# CivicFix — AI Agent & Developer Operating Guidelines

> **Target Audience:** Autonomous Coding Agents (Antigravity, Cursor, Copilot, Claude Code) & Software Engineers  
> **Repository:** `f:/CivicFix`  
> **Last Updated:** November 2026  
> **System Baseline:** React 18 + Vite + TypeScript (Frontend), Node.js + Express (Backend), PostgreSQL 15 + Supabase (Database)

---

## 1. Prime Directives & System Invariants

When working in the CivicFix repository, every AI agent and contributor **must strictly uphold** the following foundational principles:

### 1.1 The Dual-Engine Invariant (Never Break Mock Fallback)
CivicFix is architected to operate seamlessly in two distinct modes:
1. **Cloud Mode:** Connected to Supabase Auth, PostgreSQL 15 database, and Supabase Storage (`issue-evidence`).
2. **Offline / Demo Mode:** When Supabase credentials (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) are missing, invalid, or offline, the application **must continue functioning smoothly** using client-side `localStorage` (`civicfix_complaints_v2`) and backend in-memory data store (`backend/src/data/mockStore.js`).

> ⚠️ **AGENT MANDATE:** Never introduce code or imports that cause hard runtime crashes if Supabase is unreachable. All database calls must be wrapped in graceful fallbacks to the local mock store.

### 1.2 Strict Role-Based Access Control (RBAC) Invariant
* **Public Sign-ups are Citizen-Only:** Public self-registration via `/register` or Supabase Auth **strictly assigns `role = 'citizen'`**.
* **Zero Self-Elevation:** Users can never elevate themselves to `staff` or `admin` via registration forms or client-side payload tampering.
* **Administrative Elevation:** Staff and Admin accounts must only be created via the trusted backend script (`backend/src/scripts/provision-admin.js`) or via direct database migration updates (`databases/migrations/005_admin_provisioning.sql`).
* **Session Route Protection:** Logged-in users must be redirected to their respective portal dashboard (`/citizen/dashboard`, `/staff/dashboard`, `/admin/dashboard`) and must never be redirected to public landing pages during internal navigation.

### 1.3 Data Privacy & Information Sanitization Invariant
* Internal field notes (`is_internal: true`) and internal staff audit logs must **never** be leaked to public or citizen endpoints.
* Always pass issue responses through the sanitization pipeline (`sanitizeIssueForUser` in `backend/src/routes/issues.routes.js` and `sanitizeIssue` in `frontend/src/services/issues.service.ts`).

---

## 2. Repository Architecture & Directory Map

```
CivicFix/
├── frontend/                  # React 18 + Vite + TypeScript Client App
│   ├── public/                # Static assets (demo.mp4, icons, images)
│   ├── src/
│   │   ├── components/        # Modular UI components
│   │   │   ├── auth/          # AuthCard, RoleGuard
│   │   │   ├── common/        # Badge, Button, Card, Input, Modal, Select, etc.
│   │   │   ├── feedback/      # EmptyState, ErrorState, LoadingSpinner, Skeleton
│   │   │   ├── layout/        # Navbar, Footer, Sidebar, Topbar, MobileBottomNav
│   │   │   └── video/         # Custom minimal VideoPlayer for hero section
│   │   ├── context/           # AuthContext (authentication, demo personas, session)
│   │   ├── layouts/           # Role-based layouts: Public, Citizen, Staff, Admin
│   │   ├── lib/               # Constants, Supabase client init, utility helpers
│   │   ├── pages/             # Route views categorized by role
│   │   │   ├── admin/         # 10 Admin management & analytics pages
│   │   │   ├── citizen/       # 6 Citizen filing, tracking, & profile pages
│   │   │   ├── public/        # LandingPage, ExplorePage, MapPage, LoginPage, RegisterPage
│   │   │   └── staff/         # 5 Staff assigned tickets & resolution pages
│   │   ├── routes/            # AppRoutes.tsx, ProtectedRoute.tsx
│   │   ├── services/          # issues.service.ts, storage.service.ts, mockData.ts
│   │   └── types/             # Domain TypeScript interfaces (index.ts)
│   ├── tailwind.config.js     # Custom design tokens (forest, navy, teal, surface)
│   └── vite.config.ts         # Vite build configuration
│
├── backend/                   # Node.js + Express REST API Backend
│   ├── src/
│   │   ├── config/            # Supabase service client (supabase.js)
│   │   ├── data/              # In-memory mock stores (mockStore.js)
│   │   ├── middleware/        # JWT auth (auth.js), error handling (errorHandler.js)
│   │   ├── routes/            # health, issues, staff, stats, notifications routes
│   │   ├── scripts/           # provision-admin.js, test-auth-rbac.js
│   │   └── server.js          # Express server entry point
│   └── package.json
│
├── databases/                 # Database Schemas & Migrations
│   ├── migrations/            # Ordered SQL migrations (001 to 005)
│   │   ├── 001_initial_schema.sql         # Core tables, ticket trigger, ENUMs
│   │   ├── 002_storage_setup.sql          # 'issue-evidence' bucket policies
│   │   ├── 003_rls_security_policies.sql  # Row-level security rules
│   │   ├── 004_seed_data.sql              # Initial municipal seed datasets
│   │   └── 005_admin_provisioning.sql      # Admin/staff elevation guides
│   ├── seeds/                 # Standalone seed scripts
│   └── schema.sql             # Consolidated single-file database blueprint
│
├── package.json               # Root workspace orchestrator (concurrently)
├── README.md                  # Comprehensive root project documentation
├── PRD.md                     # Product Requirements Document
├── DESIGN_SYSTEM.md           # UI/UX Design System & Tokens
├── ARCHITECTURE.md            # System Architecture & Technical Specifications
└── AGENTS.md                  # This document
```

---

## 3. Pre-Configured Personas & Demo Credentials

When testing features or demonstrating functionality, use these pre-configured accounts:

| Role | Tab to Select on `/login` | Email Address | Password | Profile Name & Department |
|---|---|---|---|---|
| **Admin** | **`Admin`** | `elena.admin@civicfix.gov` | `AdminSecure123!` | Elena Rostova *(Central Municipal Operations)* |
| **Staff** | **`Staff`** | `vikram.field@civicfix.gov` | `StaffSecure123!` | Vikram Patel *(Public Works Department - PWD)* |
| **Staff (Sec)** | **`Staff`** | `anil.water@civicfix.gov` | `StaffSecure123!` | Anil Kumar *(Water Supply & Sewerage Board)* |
| **Citizen** | **`Citizen`** | `aarav.sharma@example.com` | `CitizenSecure123!` | Aarav Sharma *(Ward 14 Resident)* |

> 💡 **Demo Mode Magic:** In demo mode (`AuthContext.tsx`), entering any of the above emails with their matching role tab logs in immediately without requiring an active Supabase cloud connection.

---

## 4. Key Developer Workflows & Commands

All operations can be orchestrated from the root workspace or individual subdirectories:

### 4.1 Running the Applications
```powershell
# Install all dependencies across root, frontend, and backend
npm run install:all

# Run both Frontend (Vite :5173) and Backend (Express :5000) simultaneously
npm run dev

# Run Frontend only
npm run dev:frontend

# Run Backend only (with node --watch)
npm run dev:backend
```

### 4.2 Building for Production
```powershell
# Type-check and build frontend Vite bundle
npm run build
```

### 4.3 Running Backend Tests & Utilities
```powershell
# Verify JWT validation and Role-Based Access Control
npm run test:rbac --prefix backend

# Provision a new verified Municipal Admin account
node backend/src/scripts/provision-admin.js officer@civicfix.gov "AdminPass123!" "Officer Name" admin "Central Municipal Operations"

# Provision a new verified Field Staff account
node backend/src/scripts/provision-admin.js staff@civicfix.gov "StaffPass123!" "Staff Name" staff "Public Works Department (PWD)"
```

---

## 5. Coding Standards & Implementation Rules

### 5.1 Frontend (React 18 + TypeScript + Tailwind)
1. **Strict Type Safety:** Always declare types from `frontend/src/types/index.ts`. Never use `any` unless parsing raw external browser payloads.
2. **Design Tokens & Theme Consistency:**
   * Brand Primary Deep Teal: `#295255` (`forest-800`, `teal-primary`).
   * Secondary Accent Muted Teal: `#577877` (`forest-500`, `teal-accent`).
   * Primary Dark Typography: `#162623` (`navy-900`).
   * Soft Card Surface: `#e6f4eb` (defined as global class override in `index.css`).
   * Base Canvas Background: `#F4F6F5`.
3. **Form Handling:** Use `react-hook-form` paired with `zod` schema resolvers for robust client-side validation.
4. **Icons:** Always import icons from `lucide-react`. Maintain consistent icon sizing (`h-4 w-4` for small buttons, `h-5 w-5` for standard inputs, `h-6 w-6` for headers).
5. **Map Components:** Leaflet components must be wrapped in responsive containers with explicit height and must run within client-side browser checks (`typeof window !== 'undefined'`).

### 5.2 Backend (Node.js + Express + Supabase)
1. **ES Module Syntax:** The backend uses `"type": "module"`. Use `import/export` syntax instead of CommonJS `require()`.
2. **Auth Middleware:**
   * Use `requireAuth` to protect authenticated endpoints.
   * Use `requireRole(['admin', 'staff'])` to enforce RBAC.
   * Use `optionalAuth` on public discovery endpoints (`/api/issues`) to conditionally allow upvoting and personalized badges.
3. **HTTP Response Standard:** Maintain standardized JSON envelopes:
   ```json
   {
     "success": true,
     "data": { ... },
     "message": "Operation completed successfully"
   }
   ```
4. **Error Handling:** Always pass asynchronous errors to `next(err)` so that the centralized `errorHandler` can process them with appropriate HTTP status codes.

### 5.3 Database & Migrations
1. **Schema Integrity:** Never alter existing migrations `001` through `005` in-place if they have been applied in production. Create sequential migrations (e.g., `006_feature_name.sql`).
2. **RLS Mandatory:** Any new table added to PostgreSQL **must** have Row-Level Security enabled (`ALTER TABLE public.<table> ENABLE ROW LEVEL SECURITY;`) along with corresponding SELECT, INSERT, UPDATE, and DELETE policies.
3. **Triggers:** Maintain the automatic ticket generator trigger `trg_set_ticket_number` on the `issues` table.

---

## 6. Pre-Commit / Pre-Completion Verification Checklist

Before finishing any task or concluding a turn, verify:
* [ ] No application code or configuration files were deleted or overwritten inadvertently.
* [ ] Frontend builds without TypeScript or Vite compilation errors (`npm run build`).
* [ ] Both Supabase mode and offline fallback mode remain functional.
* [ ] No sensitive credentials, API keys, or service role secrets are committed into version control.
* [ ] Mobile responsiveness is maintained across 375px, 768px, and 1280px viewports.
* [ ] Role route guards prevent unauthorized access to `/citizen/*`, `/staff/*`, and `/admin/*`.

