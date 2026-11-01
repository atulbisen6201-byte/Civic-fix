# CivicFix — Comprehensive System Architecture, Technology Stack & Technical Documentation

> **Document Version**: 1.0.0  
> **Classification**: Senior Software Architecture & System Blueprint  
> **Scope**: Complete Full-Stack Ecosystem (Frontend, Backend, Database, Authentication, Infrastructure, Security & Workflows)  
> **Repository Root**: `f:/CivicFix`  
> **Author**: Senior Software Architect

---

## Table of Contents

1. [Executive Summary & Project Overview](#1-executive-summary--project-overview)
2. [Persona-Driven Features & Core User Workflows](#2-persona-driven-features--core-user-workflows)
   - [2.1 Citizen Workflow](#21-citizen-workflow)
   - [2.2 Staff Officer Workflow](#22-staff-officer-workflow)
   - [2.3 Municipal Administrator Workflow](#23-municipal-administrator-workflow)
   - [2.4 Complaint Lifecycle & State Machine](#24-complaint-lifecycle--state-machine)
3. [Complete Technology Stack & Exact Dependency Versions](#3-complete-technology-stack--exact-dependency-versions)
   - [3.1 Workspace & Orchestration](#31-workspace--orchestration)
   - [3.2 Frontend Client Stack](#32-frontend-client-stack)
   - [3.3 Backend API Service Stack](#33-backend-api-service-stack)
   - [3.4 Database, Storage & Cloud Services](#34-database-storage--cloud-services)
4. [Repository Folder Structure & File Manifest](#4-repository-folder-structure--file-manifest)
   - [4.1 Root Workspace Directory](#41-root-workspace-directory)
   - [4.2 Backend Service Directory (`backend/`)](#42-backend-service-directory-backend)
   - [4.3 Database & Migrations Directory (`databases/`)](#43-database--migrations-directory-databases)
   - [4.4 Frontend Web Application Directory (`frontend/`)](#44-frontend-web-application-directory-frontend)
5. [System Architecture & Data Flow Diagrams](#5-system-architecture--data-flow-diagrams)
   - [5.1 High-Level Tier Architecture (Mermaid)](#51-high-level-tier-architecture-mermaid)
   - [5.2 Database Entity Relationship Diagram (ERD Mermaid)](#52-database-entity-relationship-diagram-erd-mermaid)
   - [5.3 End-to-End Issue Submission & Duplicate Detection Flow (Mermaid)](#53-end-to-end-issue-submission--duplicate-detection-flow-mermaid)
   - [5.4 RBAC Authentication & Authorization Flow (Mermaid)](#54-rbac-authentication--authorization-flow-mermaid)
   - [5.5 Resolution Verification & Feedback Lifecycle (Mermaid)](#55-resolution-verification--feedback-lifecycle-mermaid)
6. [Detailed Database Schema & Data Dictionary](#6-detailed-database-schema--data-dictionary)
   - [6.1 Custom Types & ENUMs](#61-custom-types--enums)
   - [6.2 Tables & Column Specifications](#62-tables--column-specifications)
   - [6.3 Foreign Keys & Integrity Constraints](#63-foreign-keys--integrity-constraints)
   - [6.4 Indexes & Query Optimization](#64-indexes--query-optimization)
   - [6.5 PL/pgSQL Triggers & Security Stored Procedures](#65-plpgsql-triggers--security-stored-procedures)
   - [6.6 Storage Buckets & Policies](#66-storage-buckets--policies)
7. [API Specification & Service Contracts](#7-api-specification--service-contracts)
   - [7.1 Health & Diagnostic Endpoints](#71-health--diagnostic-endpoints)
   - [7.2 Grievance Management Endpoints (`/api/issues`)](#72-grievance-management-endpoints-apiissues)
   - [7.3 Municipal Staff Operations (`/api/staff`)](#73-municipal-staff-operations-apistaff)
   - [7.4 City-Wide Analytics & Metrics (`/api/stats`)](#74-city-wide-analytics--metrics-apistats)
   - [7.5 In-App Notification System (`/api/notifications`)](#75-in-app-notification-system-apinotifications)
8. [Authentication, Role-Based Access Control (RBAC) & Security Architecture](#8-authentication-role-based-access-control-rbac--security-architecture)
   - [8.1 Defense-in-Depth Layering](#81-defense-in-depth-layering)
   - [8.2 Client-Side Route Protection & Portal Guards](#82-client-side-route-protection--portal-guards)
   - [8.3 Backend Token Verification & Authoritative Database Role Lookup](#83-backend-token-verification--authoritative-database-role-lookup)
   - [8.4 Database Row-Level Security (RLS) Enforcement](#84-database-row-level-security-rls-enforcement)
   - [8.5 Account Suspension & Privilege Escalation Mitigation](#85-account-suspension--privilege-escalation-mitigation)
   - [8.6 Environment Variables & Credential Hygiene](#86-environment-variables--credential-hygiene)
9. [Installation, Local Development, Testing & Operational Deployment](#9-installation-local-development-testing--operational-deployment)
   - [9.1 System Prerequisites](#91-system-prerequisites)
   - [9.2 Step-by-Step Initial Setup](#92-step-by-step-initial-setup)
   - [9.3 Database Provisioning (Supabase Cloud vs Local vs In-Memory Fallback)](#93-database-provisioning-supabase-cloud-vs-local-vs-in-memory-fallback)
   - [9.4 Running the Application (Simultaneous vs Decoupled)](#94-running-the-application-simultaneous-vs-decoupled)
   - [9.5 Administrative Account Provisioning Utility](#95-administrative-account-provisioning-utility)
   - [9.6 Verification & Automated Security Testing](#96-verification--automated-security-testing)
   - [9.7 Production Build & Cloud Deployment Architecture](#97-production-build--cloud-deployment-architecture)
10. [Architectural Observations, Known Technical Debt & Future Roadmap](#10-architectural-observations-known-technical-debt--future-roadmap)
    - [10.1 Dual-Engine Architecture (Cloud BaaS vs Mock In-Memory Engine)](#101-dual-engine-architecture-cloud-baas-vs-mock-in-memory-engine)
    - [10.2 Spatial Geo-Query Optimization (PostGIS Integration)](#102-spatial-geo-query-optimization-postgis-integration)
    - [10.3 Realtime Event Subscriptions & Push Dispatch](#103-realtime-event-subscriptions--push-dispatch)
    - [10.4 API Gateway Rate Limiting & Protection](#104-api-gateway-rate-limiting--protection)
    - [10.5 Service Unification & Forward Evolution](#105-service-unification--forward-evolution)

---

## 1. Executive Summary & Project Overview

**CivicFix** is an enterprise-grade civic grievance redressal and municipal infrastructure asset tracking platform. Built with a decoupled modern architecture, CivicFix bridges the gap between urban citizens experiencing public infrastructure failures (e.g., potholes, uncollected waste dumpsters, contaminated water pipes, non-functional streetlights) and city administrative bodies charged with municipal upkeep.

### Core Problems Solved
1. **Opaque Civic Grievance Handling**: Citizens traditionally lack visibility into whether municipal authorities have acknowledged an issue, assigned field workers, or resolved the problem.
2. **Duplicate Report Fatigue**: In high-density urban corridors, dozens of citizens report the same road defect or broken pipeline. CivicFix incorporates geospatial and title-based duplicate detection, grouping citizen sentiment into upvotes on a single canonical ticket.
3. **Accountability & Proof-of-Resolution Deficit**: Municipal work orders are frequently closed without visual verification. CivicFix requires photographic resolution evidence and citizen satisfaction ratings before permanently finalizing tickets.
4. **SLA Breach & Resource Imbalance**: City managers lack automated visibility into which wards and departments suffer from backlogs. CivicFix delivers department-level SLA tracking, automated overdue alerts, and workload balancing.

### System Operating Modes
CivicFix features a **Dual-Mode Engine**:
- **Production Mode (Supabase Cloud Connected)**: Utilizes a managed PostgreSQL 15+ database with strict Row-Level Security (RLS), PL/pgSQL triggers, Supabase Auth JWT identity, and Supabase Object Storage (`issue-evidence` bucket).
- **Interactive Offline / Demo Mode (Self-Contained Fallback)**: In the absence of live cloud credentials, the frontend activates `IssueService` with local storage persistence and mock data, while the Express backend boots its in-memory store (`mockStore.js`), allowing demonstration, evaluation, and end-to-end UI exploration without third-party dependencies.

---

## 2. Persona-Driven Features & Core User Workflows

CivicFix segregates responsibilities across three distinct authenticated roles in addition to unauthenticated public visitors:

| Role | Target Persona | Primary Entry Route | Primary Responsibilities |
|---|---|---|---|
| **Public Visitor** | Guests, unregistered residents | `/`, `/explore`, `/map` | Browse public issues, search by ward/category, view location pins, verify municipal activity. |
| **Citizen** | Verified city residents | `/citizen/dashboard` | Report geo-tagged issues with photos, track ticket timeline, upvote neighborhood complaints, reopen unsatisfactorily resolved tickets, rate resolution quality. |
| **Staff Officer** | Field workers, department inspectors | `/staff/dashboard` | Review department tickets, update status (`in_progress`, `resolved`), upload resolution photographic proof, post internal notes. |
| **Administrator** | City commissioners, department leads | `/admin/dashboard` | City-wide health analytics, triage complaints, assign/reassign tickets across departments, adjust category SLAs, manage user accounts & suspensions, audit trails. |

```
                                  ┌─────────────────────────────┐
                                  │      Public Visitor         │
                                  │  - View Explore Feed        │
                                  │  - View Interactive Map     │
                                  └──────────────┬──────────────┘
                                                 │
                             ┌───────────────────┴───────────────────┐
                             │       Authentication / Login          │
                             └───────────────────┬───────────────────┘
                                                 │
            ┌────────────────────────────────────┼────────────────────────────────────┐
            ▼                                    ▼                                    ▼
┌────────────────────────┐           ┌────────────────────────┐           ┌────────────────────────┐
│     Citizen Portal     │           │   Staff Officer Portal │           │  Administrator Portal  │
│ - Report Issue (GPS)   │           │ - Assigned Queue       │           │ - City-Wide KPIs & SLA │
│ - Live Duplicate Check │           │ - Status Updates       │           │ - Ticket Triage/Assign │
│ - Timeline Tracking    │           │ - Upload Proof Photos  │           │ - Dept SLA Config      │
│ - Upvote & Rate (1-5★) │           │ - Internal Field Notes │           │ - RBAC & Suspension    │
│ - Reopen Closed Issues │           │ - Duty Status (Active) │           │ - Full Audit Trail     │
└────────────────────────┘           └────────────────────────┘           └────────────────────────┘
```

---

### 2.1 Citizen Workflow

1. **Discovery & Registration**:
   - The resident visits the public landing page ([LandingPage.tsx](file:///f:/CivicFix/frontend/src/pages/public/LandingPage.tsx)) or map ([MapPage.tsx](file:///f:/CivicFix/frontend/src/pages/public/MapPage.tsx)).
   - Registers via [RegisterPage.tsx](file:///f:/CivicFix/frontend/src/pages/public/RegisterPage.tsx). By database constraint, public registration **strictly creates Citizen accounts** (`role = 'citizen'`).
2. **Issue Filing & Duplicate Prevention**:
   - The citizen navigates to [ReportIssuePage.tsx](file:///f:/CivicFix/frontend/src/pages/citizen/ReportIssuePage.tsx).
   - Enters complaint title, category, description, and GPS coordinates (via browser geolocation or clicking on the interactive Leaflet map).
   - As coordinates and category are specified, `IssueService.checkNearbyDuplicates()` queries for unresolved issues within a 500-meter radius. If a duplicate exists, the citizen is prompted to upvote the existing ticket instead of creating redundant work orders.
   - The citizen uploads up to 5 photos (validated for JPEG/PNG/WEBP, max 10MB each via [storage.service.ts](file:///f:/CivicFix/frontend/src/services/storage.service.ts)).
3. **Ticket Tracking & Real-Time Awareness**:
   - An automated ticket ID (`CF-YYYY-XXXX`) is minted by the database trigger `trg_set_ticket_number`.
   - The citizen tracks updates via [CitizenComplaintDetailPage.tsx](file:///f:/CivicFix/frontend/src/pages/citizen/CitizenComplaintDetailPage.tsx), inspecting the visual timeline of actions taken.
   - In-app alerts notify the citizen when the status moves from `reported` → `under_review` → `assigned` → `in_progress` → `resolved`.
4. **Resolution Validation, Feedback & Reopening**:
   - When marked `resolved`, the citizen inspects the resolution notes and photographic proof submitted by the field staff.
   - If satisfied, the citizen submits a 1-to-5 star rating and review comment ([`issue_feedback`](file:///f:/CivicFix/databases/migrations/001_initial_schema.sql#L160-L171)).
   - If the fix is incomplete (e.g., pothole patch washed away, garbage partially cleared), the citizen triggers `reopenComplaint()`, restoring the status to `reopened` with mandatory rationale.

---

### 2.2 Staff Officer Workflow

1. **Authentication & Session Authorization**:
   - Field officer logs in via [LoginPage.tsx](file:///f:/CivicFix/frontend/src/pages/public/LoginPage.tsx) with the `Staff` role selected.
   - The system verifies against `public.profiles` that the account has `role = 'staff'` and is not `suspended`.
2. **Queue Inspection & SLA Prioritization**:
   - Accesses [StaffDashboard.tsx](file:///f:/CivicFix/frontend/src/pages/staff/StaffDashboard.tsx) and [StaffAssignedIssuesPage.tsx](file:///f:/CivicFix/frontend/src/pages/staff/StaffAssignedIssuesPage.tsx).
   - Filters tickets assigned to their department (e.g., Public Works Department, Solid Waste Management) or specific officer ID.
   - Highlights tickets nearing or exceeding SLA deadlines (`isComplaintOverdue()`).
3. **On-Site Execution & Status Progression**:
   - Opens [StaffIssueDetailPage.tsx](file:///f:/CivicFix/frontend/src/pages/staff/StaffIssueDetailPage.tsx).
   - Transitions ticket from `assigned` to `in_progress` when field crew is deployed.
   - Posts internal operational notes (`is_internal: true`) visible only to fellow staff and admins.
4. **Resolution Certification**:
   - Upon completing repairs, the officer updates status to `resolved`.
   - Must provide mandatory resolution notes and upload photographic proof to the `issue-evidence` storage bucket under the `resolutions/` path.
   - Adds a timestamped timeline audit event recording officer credentials.

---

### 2.3 Municipal Administrator Workflow

1. **Executive Dashboard & Civic Health KPIs**:
   - Accesses [AdminDashboard.tsx](file:///f:/CivicFix/frontend/src/pages/admin/AdminDashboard.tsx) and [AdminAnalyticsPage.tsx](file:///f:/CivicFix/frontend/src/pages/admin/AdminAnalyticsPage.tsx).
   - Evaluates real-time metrics: Total Intake, Resolution Rate %, Pending Queue, Overdue Count, Ward Distribution, and Department Intake Trends (via Recharts).
2. **Complaint Triage & Department Dispatch**:
   - In [AdminComplaintsPage.tsx](file:///f:/CivicFix/frontend/src/pages/admin/AdminComplaintsPage.tsx) and [AdminComplaintDetailPage.tsx](file:///f:/CivicFix/frontend/src/pages/admin/AdminComplaintDetailPage.tsx), reviews incoming unassigned tickets (`reported` status).
   - Can correct misclassified categories via `correctCategory()`, automatically recalculating target resolution dates based on department SLA rules.
   - Dispatches work orders via [AdminAssignmentsPage.tsx](file:///f:/CivicFix/frontend/src/pages/admin/AdminAssignmentsPage.tsx), selecting an officer from the directory and assigning target completion deadlines.
   - Has authority to reject invalid or out-of-jurisdiction complaints with recorded rejection reasons.
3. **Governance, Category SLAs & User Management**:
   - In [AdminCategoriesPage.tsx](file:///f:/CivicFix/frontend/src/pages/admin/AdminCategoriesPage.tsx), configures SLA response thresholds (hours), designated municipal departments, and escalation priorities.
   - In [AdminUsersPage.tsx](file:///f:/CivicFix/frontend/src/pages/admin/AdminUsersPage.tsx), inspects all registered accounts. Can suspend accounts (`status = 'suspended'`), immediately blocking both API and frontend access.
   - In [AdminAuditLogsPage.tsx](file:///f:/CivicFix/frontend/src/pages/admin/AdminAuditLogsPage.tsx), reviews an immutable log of administrative actions (assignments, status overrides, category updates).

---

### 2.4 Complaint Lifecycle & State Machine

```
   [Citizen Submission]
            │
            ▼
       ┌──────────┐      Admin Rejection      ┌──────────┐
       │ reported ├──────────────────────────►│ rejected │
       └────┬─────┘                           └──────────┘
            │
            │ Admin Triage / Assign
            ▼
      ┌────────────┐
      │  assigned  │◄──────────────────────────────────┐
      └─────┬──────┘                                   │
            │                                          │
            │ Staff Dispatches Crew                    │ Citizen Dissatisfaction
            ▼                                          │ (Reopen with reason)
     ┌─────────────┐                                   │
     │ in_progress │                                   │
     └──────┬──────┘                                   │
            │                                          │
            │ Staff Submits Fix + Proof Photo          │
            ▼                                          │
      ┌──────────┐                                     │
      │ resolved ├─────────────────────────────────────┘
      └─────┬────┘
            │
            │ Citizen Acceptance
            ▼
     [Feedback: 1-5★]
```

---

## 3. Complete Technology Stack & Exact Dependency Versions

### 3.1 Workspace & Orchestration

The root workspace orchestrates both client and server processes concurrently from a single repository root.

| Package | Version | Scope | Purpose |
|---|---|---|---|
| `concurrently` | `^9.2.5` | Root devDependencies | Orchestrates simultaneous boot of frontend Vite server and backend Express API via `npm run dev` |
| `npm` | `v9+` / `v10+` | System CLI | Package management across workspaces (`install:all`) |
| `node` | `v18+` / `v20+` | System Runtime | Node.js JavaScript runtime environment |

---

### 3.2 Frontend Client Stack

Extracted directly from [frontend/package.json](file:///f:/CivicFix/frontend/package.json):

| Package / Technology | Version | Category | Architectural Role |
|---|---|---|---|
| `react` | `^18.3.1` | Core Framework | Declarative component UI engine |
| `react-dom` | `^18.3.1` | DOM Renderer | Browser DOM bindings for React 18 |
| `typescript` | `^5.7.3` | Language | Strict type definitions, interfaces, and compile-time verification |
| `vite` | `^6.2.0` | Bundler & Server | Lightning-fast HMR dev server and Rollup production bundler |
| `@vitejs/plugin-react` | `^4.3.4` | Vite Plugin | Babel/Fast-Refresh compilation for React in Vite |
| `react-router-dom` | `^6.28.2` | Routing Engine | Client-side routing, nested layouts, protected route guards, navigation |
| `tailwindcss` | `^3.4.17` | Styling Engine | Utility-first responsive CSS framework with custom design tokens |
| `postcss` | `^8.4.49` | CSS Processor | CSS post-processing pipeline for Tailwind and Autoprefixer |
| `autoprefixer` | `^10.4.20` | CSS Processor | Adds vendor prefixes to Tailwind utility rules |
| `clsx` | `^2.1.1` | CSS Utility | Conditional class name concatenation |
| `tailwind-merge` | `^2.6.0` | CSS Utility | Conflict-free Tailwind class resolution utility (`cn()`) |
| `leaflet` | `^1.9.4` | Mapping Library | Interactive, mobile-friendly slippy maps for geo-pinning complaints |
| `react-leaflet` | `^4.2.1` | Map Component | React bindings for Leaflet map elements |
| `@types/leaflet` | `^1.9.16` | Type Definition | TypeScript typings for Leaflet map layers, markers, and popups |
| `lucide-react` | `^0.475.0` | Iconography | Accessible, clean SVG icon suite for municipal UI elements |
| `recharts` | `^2.15.1` | Visualizations | Composable D3-based charting components (BarChart, AreaChart, PieChart) |
| `react-hook-form` | `^7.54.2` | Form Management | High-performance form state management with minimal re-renders |
| `zod` | `^3.24.2` | Schema Validation | Type-safe declarative schema validation for user input |
| `@hookform/resolvers` | `^3.10.0` | Form Integration | Connects Zod validation schemas seamlessly to React Hook Form |
| `@supabase/supabase-js`| `^2.48.1` | Cloud SDK | Official Supabase client for Auth, Database queries, and Storage |
| `@types/react` | `^18.3.18`| Type Definition | TypeScript typings for React 18 core |
| `@types/react-dom` | `^18.3.5` | Type Definition | TypeScript typings for React 18 DOM |
| `@types/node` | `^22.13.4` | Type Definition | TypeScript typings for Node APIs in Vite configurations |

---

### 3.3 Backend API Service Stack

Extracted directly from [backend/package.json](file:///f:/CivicFix/backend/package.json):

| Package / Technology | Version | Category | Architectural Role |
|---|---|---|---|
| `express` | `^4.21.2` | HTTP Web Server | Fast, unopinionated REST API routing framework |
| `@supabase/supabase-js`| `^2.48.1` | Cloud SDK | Backend Supabase client for service-role administrative operations and JWT verification |
| `cors` | `^2.8.5` | Security Middleware | Cross-Origin Resource Sharing control with configurable origin whitelists |
| `morgan` | `^1.10.0` | Logger Middleware | Standardized HTTP request logger for debugging and audit monitoring |
| `dotenv` | `^16.4.7` | Config Loader | Loads `.env` environment variables into `process.env` |
| Node.js Native Watch | `--watch` flag | Dev Tooling | Native Node 18+ auto-reload flag without external nodemon overhead |
| Native Fetch API | Built-in (Node 18+) | HTTP Client | Used in automated RBAC security test suites (`test-auth-rbac.js`) |

---

### 3.4 Database, Storage & Cloud Services

Extracted from [databases/schema.sql](file:///f:/CivicFix/databases/schema.sql) and migrations:

| Component | Specification | Details |
|---|---|---|
| **Database Engine** | PostgreSQL 15+ | Relational SQL database hosted on Supabase Cloud or local Postgres |
| **Database Extensions** | `uuid-ossp`, `pgcrypto` | Cryptographic functions and UUID generation (`gen_random_uuid()`) |
| **Custom ENUM Types** | `user_role`, `issue_status`, `issue_priority` | Type-level data integrity for status, roles, and priorities |
| **Security Framework** | PostgreSQL Row-Level Security (RLS) | Declarative access control policies applied on every table |
| **Procedural Language** | PL/pgSQL | Database triggers, automated profile creation, ticket number generation |
| **Blob Storage** | Supabase Storage (`issue-evidence`) | S3-compatible cloud storage bucket with 10MB quota and MIME validation |
| **Authentication Service** | Supabase Auth (GoTrue) | Secure JWT-based user identity, password hashing, and session management |

---

## 4. Repository Folder Structure & File Manifest

### 4.1 Root Workspace Directory

```
f:/CivicFix/
├── .env.example                            # Root template for frontend Supabase credentials
├── .gitignore                              # Git exclusion rules for node_modules, dist, .env
├── package.json                            # Workspace root orchestrator with concurrently scripts
├── package-lock.json                       # Deterministic dependency lockfile for root
├── README.md                               # Root project overview and quick start manual
├── PROJECT_OVERVIEW_ARCHITECTURE_TECHSTACK.md # This comprehensive architectural document
├── backend/                                # Node.js + Express REST API backend service
├── databases/                              # Database schemas, migrations, seeds & guides
└── frontend/                               # React 18 + Vite + TypeScript web application
```

---

### 4.2 Backend Service Directory (`backend/`)

```
backend/
├── .env.example                            # Template for backend server configuration
├── package.json                            # Backend service manifest ("type": "module")
├── package-lock.json                       # Backend lockfile
├── README.md                               # Backend documentation & endpoint reference
└── src/
    ├── server.js                           # Express entry point, middleware & route registration
    ├── config/
    │   └── supabase.js                     # Supabase client instantiation & fallback detector
    ├── data/
    │   └── mockStore.js                    # In-memory datasets (issues, staff, notifications)
    ├── middleware/
    │   ├── auth.js                         # requireAuth JWT verification & requireRole RBAC
    │   └── errorHandler.js                 # Global centralized error handler & 404 handler
    ├── routes/
    │   ├── health.routes.js                # GET /api and GET /api/health
    │   ├── issues.routes.js                # CRUD, upvotes, status transitions, comments, feedback
    │   ├── notifications.routes.js         # Alerts management, mark-as-read endpoints
    │   ├── staff.routes.js                 # Staff directory and assignment endpoints
    │   └── stats.routes.js                 # City-wide KPI summary & category counts
    └── scripts/
        ├── provision-admin.js              # Trusted administrative CLI for elevating admin/staff accounts
        └── test-auth-rbac.js               # Automated 9-scenario RBAC security verification test suite
```

---

### 4.3 Database & Migrations Directory (`databases/`)

```
databases/
├── schema.sql                              # Single consolidated SQL schema (001 + 002 + 003)
├── SUPABASE_GUIDE.md                       # Comprehensive guide to Supabase project setup
├── README.md                               # Database overview and setup instructions
├── migrations/
│   ├── 001_initial_schema.sql              # Tables, ENUMs, triggers, ticket generator
│   ├── 002_storage_setup.sql               # issue-evidence bucket & storage RLS policies
│   ├── 003_rls_security_policies.sql       # Fine-grained RLS rules & helper functions
│   ├── 004_seed_data.sql                   # Realistic demo records for issues and officers
│   └── 005_admin_provisioning.sql          # SQL elevation queries for admin and staff roles
└── seeds/
    └── seed_data.sql                       # Standalone copy of initial seed records
```

---

### 4.4 Frontend Web Application Directory (`frontend/`)

```
frontend/
├── index.html                              # Single-Page Application HTML entry point
├── package.json                            # Frontend manifest with dependencies & build scripts
├── package-lock.json                       # Frontend dependency lockfile
├── postcss.config.js                       # PostCSS configuration for Tailwind CSS
├── tailwind.config.js                      # Custom design tokens, palettes (forest, navy, surface)
├── tsconfig.json                           # Root TypeScript project references
├── tsconfig.app.json                       # App-specific TypeScript compiler options
├── tsconfig.node.json                      # Node-specific TypeScript compiler options for Vite
├── vite.config.ts                          # Vite bundler config with Rollup chunk splitting
├── README.md                               # Frontend documentation
├── public/                                 # Static assets (favicons, manifest)
└── src/
    ├── main.tsx                            # React DOM root render entry point
    ├── App.tsx                             # Application root wrapping AuthProvider & AppRoutes
    ├── index.css                           # Global Tailwind directives & custom CSS overrides
    ├── vite-env.d.ts                       # Vite environment variable type declarations
    ├── types/
    │   └── index.ts                        # Master TypeScript interfaces and domain types
    ├── lib/
    │   ├── constants.ts                    # Municipal departments, categories, demo users
    │   ├── supabase.ts                     # Supabase client instantiation & fallback detector
    │   └── utils.ts                        # Class merger cn(), date formatters, color mappers
    ├── context/
    │   └── AuthContext.tsx                 # Supabase session provider, login/register/logout/RBAC
    ├── services/
    │   ├── issues.service.ts               # Dual-mode data service (Supabase DB vs LocalStorage)
    │   ├── mockData.ts                     # Fallback initial complaints, audit logs, categories
    │   └── storage.service.ts              # Evidence image validation & upload service
    ├── routes/
    │   ├── AppRoutes.tsx                   # Declarative route table (Public, Citizen, Admin, Staff)
    │   └── ProtectedRoute.tsx              # Strict RBAC guard with 403 Access Denial Screen
    ├── layouts/
    │   ├── PublicLayout.tsx                # Wrapper with Navbar and Footer
    │   ├── CitizenLayout.tsx               # Wrapper with Topbar, MobileBottomNav, and citizen outlet
    │   ├── StaffLayout.tsx                 # Wrapper with Sidebar, Topbar, and staff outlet
    │   └── AdminLayout.tsx                 # Wrapper with Sidebar, Topbar, and admin outlet
    ├── components/
    │   ├── auth/
    │   │   ├── AuthCard.tsx                # Role-aware login, registration & reset modal
    │   │   └── RoleGuard.tsx               # Conditional component rendering based on role
    │   ├── common/
    │   │   ├── Badge.tsx                   # Status and priority badges with color coding
    │   │   ├── Button.tsx                  # Reusable button with variants, sizes, loading states
    │   │   ├── Card.tsx                    # Flexible container with header, content, footer
    │   │   ├── ConfirmationModal.tsx       # Destructive action confirmation dialog
    │   │   ├── Input.tsx                   # Form input with validation error states
    │   │   ├── Logo.tsx                    # CivicFix brand logo component
    │   │   ├── Modal.tsx                   # Accessible modal dialog wrapper
    │   │   ├── ScrollManager.tsx           # Auto-scrolls window to top on route change
    │   │   ├── Select.tsx                  # Standardized select input component
    │   │   └── Textarea.tsx                # Standardized multi-line text input
    │   ├── feedback/
    │   │   ├── EmptyState.tsx              # Displays illustrations when lists are empty
    │   │   ├── ErrorState.tsx              # User-friendly error message container
    │   │   ├── LoadingSpinner.tsx          # Full-page and inline loading indicator
    │   │   └── Skeleton.tsx                # Placeholder skeleton loader for cards and rows
    │   └── layout/
    │       ├── Footer.tsx                  # Public footer with sitemap and municipal links
    │       ├── MobileBottomNav.tsx         # Mobile navigation bar for citizen viewports
    │       ├── Navbar.tsx                  # Public navigation header with user profile menu
    │       ├── Sidebar.tsx                 # Collapsible navigation sidebar for Staff & Admin
    │       └── Topbar.tsx                  # Dashboard top bar with notification bell & profile
    └── pages/
        ├── public/
        │   ├── LandingPage.tsx             # Marketing landing page with hero, stats, live feed
        │   ├── ExplorePage.tsx             # Public complaint browser with filters & upvoting
        │   ├── MapPage.tsx                 # Full-screen interactive Leaflet map of grievances
        │   ├── IssueDetailPage.tsx         # Public view of single ticket with timeline & comments
        │   ├── LoginPage.tsx               # Sign-in route wrapping AuthCard
        │   └── RegisterPage.tsx            # Sign-up route strictly enforcing citizen registration
        ├── citizen/
        │   ├── CitizenDashboard.tsx        # Overview of citizen's filed tickets & nearby issues
        │   ├── ReportIssuePage.tsx         # Issue submission form with map pin & duplicate check
        │   ├── MyComplaintsPage.tsx        # Citizen's personal complaint history list
        │   ├── CitizenComplaintDetailPage.tsx # Citizen ticket tracker, feedback form & reopen modal
        │   ├── CitizenNotificationsPage.tsx# List of status change and assignment notifications
        │   └── CitizenProfilePage.tsx      # Citizen profile information and contact editor
        ├── staff/
        │   ├── StaffDashboard.tsx          # Summary of assigned work orders & overdue alerts
        │   ├── StaffAssignedIssuesPage.tsx # Queue of department issues assigned to staff
        │   ├── StaffIssueDetailPage.tsx    # Status updater, proof photo uploader, internal notes
        │   └── StaffProfilePage.tsx        # Officer details, department, duty status toggle
        └── admin/
            ├── AdminDashboard.tsx          # City-wide overview with KPI widgets & intake trends
            ├── AdminComplaintsPage.tsx     # Master list of all city complaints with triage controls
            ├── AdminComplaintDetailPage.tsx# Full complaint oversight, reassignment, category fix
            ├── AdminAssignmentsPage.tsx    # Workforce dispatch board by department
            ├── AdminCategoriesPage.tsx     # SLA hours and department configuration editor
            ├── AdminUsersPage.tsx          # User accounts directory with suspension controls
            ├── AdminAuditLogsPage.tsx      # Chronological audit log of all administrative actions
            ├── AdminAnalyticsPage.tsx      # In-depth chart analytics by category and ward
            └── AdminSettingsPage.tsx       # System preferences and portal configuration
```

---

## 5. System Architecture & Data Flow Diagrams

### 5.1 High-Level Tier Architecture (Mermaid)

```mermaid
graph TD
    subgraph ClientLayer["Frontend Client Layer (React 18 + Vite + TypeScript)"]
        UI["Browser Client (Port 5173)"]
        AuthCtx["AuthContext (Session & Role Verification)"]
        ProtRoutes["ProtectedRoute (RBAC Guard)"]
        IssueSvc["IssueService (Dual-Mode Data Abstraction)"]
        StorageSvc["StorageService (Photo Upload & Quota Guard)"]
        LocalStorage["Browser LocalStorage (Offline / Demo Fallback)"]
    end

    subgraph BackendLayer["Backend API Service (Node.js + Express)"]
        Server["Express HTTP Server (Port 5000)"]
        AuthMiddleware["requireAuth & requireRole (JWT Verification)"]
        IssueRoutes["/api/issues (CRUD, Upvotes, Feedback)"]
        StaffRoutes["/api/staff (Directory & Assignments)"]
        StatsRoutes["/api/stats (Analytics & Dashboard KPIs)"]
        NotifRoutes["/api/notifications (Alerts)"]
        MockStore["mockStore.js (In-Memory Fallback Engine)"]
    end

    subgraph CloudLayer["Cloud Services & Database (Supabase Cloud / PostgreSQL)"]
        SupaAuth["Supabase Auth (GoTrue Service)"]
        SupaStorage["Supabase Storage (issue-evidence bucket)"]
        PostgresDB[("PostgreSQL 15+ Database")]
        RLSPolicies["Row-Level Security (RLS Engine)"]
        Triggers["PL/pgSQL Triggers (Roles, Ticket Numbers)"]
    end

    %% Client Interactions
    UI --> AuthCtx
    UI --> ProtRoutes
    UI --> IssueSvc
    UI --> StorageSvc

    %% Dual Mode Routing
    IssueSvc -.->|"Fallback Mode (No Supabase)"| LocalStorage
    IssueSvc -->|"Cloud Mode"| PostgresDB
    IssueSvc -->|"Direct API Integration"| Server
    StorageSvc -->|"Upload Evidence"| SupaStorage
    AuthCtx -->|"Authenticate User"| SupaAuth

    %% Backend Interactions
    Server --> AuthMiddleware
    AuthMiddleware --> SupaAuth
    AuthMiddleware -->|"Authoritative Role Check"| PostgresDB
    Server --> IssueRoutes
    Server --> StaffRoutes
    Server --> StatsRoutes
    Server --> NotifRoutes
    IssueRoutes -.->|"Fallback Mode"| MockStore
    IssueRoutes -->|"Cloud Mode"| PostgresDB

    %% Database Internal
    PostgresDB --- RLSPolicies
    PostgresDB --- Triggers
```

---

### 5.2 Database Entity Relationship Diagram (ERD Mermaid)

```mermaid
erDiagram
    PROFILES ||--o{ ISSUES : "reports (citizen_id)"
    PROFILES ||--o{ ISSUES : "assigned_to (assigned_staff_id)"
    PROFILES ||--o{ ISSUE_IMAGES : "uploads"
    PROFILES ||--o{ ISSUE_UPDATES : "performs"
    PROFILES ||--o{ STAFF_ASSIGNMENTS : "assigned (staff_id)"
    PROFILES ||--o{ STAFF_ASSIGNMENTS : "delegated_by (assigned_by)"
    PROFILES ||--o{ NOTIFICATIONS : "receives"
    PROFILES ||--o{ ISSUE_FEEDBACK : "submits"

    ISSUES ||--o{ ISSUE_IMAGES : "contains"
    ISSUES ||--o{ ISSUE_UPDATES : "audit_trail"
    ISSUES ||--o{ STAFF_ASSIGNMENTS : "dispatched_to"
    ISSUES ||--o{ NOTIFICATIONS : "triggers"
    ISSUES ||--o| ISSUE_FEEDBACK : "evaluated_by"

    PROFILES {
        uuid id PK "References auth.users(id)"
        text name "Full legal name"
        text email UK "Unique email address"
        user_role role "citizen | staff | admin"
        text department "Assigned municipal department"
        text phone "Contact phone number"
        text avatar_url "Profile image URL"
        text status "active | suspended"
        timestamptz created_at "Account creation timestamp"
        timestamptz updated_at "Last profile update"
    }

    ISSUES {
        uuid id PK "gen_random_uuid()"
        text ticket_number UK "Auto-generated: CF-YYYY-XXXX"
        text title "Concise issue summary"
        text description "Detailed description"
        text category "Civic complaint category"
        issue_status status "reported | under_review | assigned | in_progress | resolved | rejected | reopened"
        issue_priority priority "low | medium | high | urgent"
        jsonb location "address, lat, lng, landmark, ward"
        uuid citizen_id FK "References profiles(id)"
        text citizen_name "Reporting citizen's name"
        text citizen_email "Reporting citizen's email"
        uuid assigned_staff_id FK "References profiles(id)"
        text assigned_staff_name "Assigned field officer"
        text assigned_department "Assigned municipal department"
        timestamptz target_resolution_date "Mandated SLA deadline"
        text resolution_evidence_url "Photo proof of resolution"
        text resolution_notes "Staff resolution comments"
        timestamptz resolved_at "Timestamp of resolution"
        text rejection_reason "Admin rejection rationale"
        timestamptz rejected_at "Timestamp of rejection"
        text reopen_reason "Citizen reopening rationale"
        timestamptz reopened_at "Timestamp of reopening"
        int upvotes "Public sentiment counter"
        timestamptz created_at "Creation timestamp"
        timestamptz updated_at "Last update timestamp"
    }

    ISSUE_IMAGES {
        uuid id PK "gen_random_uuid()"
        uuid issue_id FK "References issues(id) ON DELETE CASCADE"
        text storage_path "Path within issue-evidence bucket"
        text image_url "Public CDN URL"
        int file_size "Bytes size"
        text mime_type "image/jpeg | image/png | image/webp"
        uuid uploaded_by FK "References profiles(id)"
        timestamptz created_at "Upload timestamp"
    }

    ISSUE_UPDATES {
        uuid id PK "gen_random_uuid()"
        uuid issue_id FK "References issues(id) ON DELETE CASCADE"
        issue_status old_status "Previous status"
        issue_status new_status "Updated status"
        text title "Timeline milestone title"
        text description "Milestone description"
        uuid performed_by FK "References profiles(id)"
        text performed_by_name "Actor display name"
        user_role role "Role of the actor"
        boolean is_internal "Restricted to staff/admin"
        text attachment_url "Attachment link"
        timestamptz created_at "Timestamp of event"
    }

    STAFF_ASSIGNMENTS {
        uuid id PK "gen_random_uuid()"
        uuid issue_id FK "References issues(id) ON DELETE CASCADE"
        uuid staff_id FK "References profiles(id)"
        uuid assigned_by FK "References profiles(id)"
        text department "Municipal department"
        timestamptz target_deadline "Target SLA completion date"
        text notes "Admin instructions"
        text status "active | completed | reassigned | cancelled"
        timestamptz created_at "Assignment timestamp"
        timestamptz completed_at "Completion timestamp"
    }

    NOTIFICATIONS {
        uuid id PK "gen_random_uuid()"
        uuid user_id FK "References profiles(id) ON DELETE CASCADE"
        text title "Alert title"
        text message "Alert message content"
        uuid issue_id FK "References issues(id) ON DELETE CASCADE"
        text ticket_number "Associated ticket identifier"
        boolean read "Read status flag"
        text type "status_change | assignment | comment | reopened | system"
        timestamptz created_at "Notification timestamp"
    }

    ISSUE_FEEDBACK {
        uuid id PK "gen_random_uuid()"
        uuid issue_id UK, FK "References issues(id) ON DELETE CASCADE"
        uuid citizen_id FK "References profiles(id) ON DELETE CASCADE"
        int rating "1 to 5 star rating"
        text comment "Citizen feedback review"
        timestamptz created_at "Submission timestamp"
    }
```

---

### 5.3 End-to-End Issue Submission & Duplicate Detection Flow (Mermaid)

```mermaid
sequenceDiagram
    autonumber
    actor Citizen as Citizen User
    participant Frontend as React Frontend (ReportIssuePage)
    participant Storage as StorageService / Supabase Storage
    participant Backend as Express Backend / Supabase DB
    participant DB as PostgreSQL Database

    Citizen->>Frontend: Selects Location & Enters Issue Details
    Frontend->>Backend: checkNearbyDuplicates(category, lat, lng, title)
    Backend->>DB: Query open issues within 500m radius
    DB-->>Backend: Return matching existing issues (if any)
    Backend-->>Frontend: Duplicate candidates list

    alt Potential Duplicate Found
        Frontend-->>Citizen: Display "Existing Issue Found Nearby" Prompt
        Citizen->>Frontend: Opts to Upvote Existing Issue
        Frontend->>Backend: POST /api/issues/:id/upvote
        Backend->>DB: UPDATE issues SET upvotes = upvotes + 1
        DB-->>Frontend: Return updated upvote count
    else No Duplicate / Citizen Confirms New Issue
        Citizen->>Frontend: Attaches Photos & Clicks "Submit Grievance"
        Frontend->>Storage: uploadIssueImage(file, userId, 'issues')
        Storage->>Storage: Validate MIME type (JPEG/PNG/WEBP) & Size (<=10MB)
        Storage-->>Frontend: Returns public image URL & storage path
        Frontend->>Backend: POST /api/issues (Payload + Image URLs)
        Backend->>DB: INSERT INTO issues (...)
        DB->>DB: Fire Trigger: trg_set_ticket_number -> 'CF-2026-XXXX'
        DB->>DB: INSERT INTO issue_updates (status = 'reported')
        DB-->>Backend: Return created issue with ticket number
        Backend-->>Frontend: 201 Created { success: true, data: issue }
        Frontend-->>Citizen: Redirect to /citizen/complaints/:id with Ticket Number
    end
```

---

### 5.4 RBAC Authentication & Authorization Flow (Mermaid)

```mermaid
sequenceDiagram
    autonumber
    actor User as User (Citizen / Staff / Admin)
    participant Client as React Client (AuthContext)
    participant Guard as ProtectedRoute Guard
    participant Server as Express Server (requireAuth)
    participant Auth as Supabase Auth (GoTrue)
    participant DB as PostgreSQL (public.profiles)

    User->>Client: Enters Email, Password & Selects Role Portal
    Client->>Auth: signInWithPassword(email, password)
    Auth-->>Client: Returns JWT Token & User UID

    Client->>DB: Query public.profiles WHERE id = User.id
    DB-->>Client: Returns authoritative record { role, status, department }

    alt Account Status == 'suspended'
        Client->>Auth: signOut()
        Client-->>User: 403 Forbidden ("Account Suspended by Municipal Administration")
    else Selected Role != Authoritative Role
        Client->>Auth: signOut()
        Client-->>User: 403 Forbidden ("Role Mismatch: Account is registered as [Actual Role]")
    else Valid Credentials & Matching Role
        Client->>Client: Store session & active user in state
        Client-->>User: Redirect to Role Dashboard (/citizen, /staff, /admin)
    end

    Note over User, Server: Subsequent API Request (e.g. POST /api/staff/assign)
    User->>Client: Triggers Administrative Action
    Client->>Server: HTTP Request with Header "Authorization: Bearer <JWT>"
    Server->>Auth: supabase.auth.getUser(token)
    Auth-->>Server: Token Valid, User UID = 12345
    Server->>DB: SELECT role, status FROM public.profiles WHERE id = 12345
    DB-->>Server: { role: 'admin', status: 'active' }
    Server->>Server: requireRole(['admin']) -> Check passes!
    Server->>DB: Execute requested business logic
    DB-->>Server: Operation Successful
    Server-->>Client: 200 OK { success: true, data }
```

---

### 5.5 Resolution Verification & Feedback Lifecycle (Mermaid)

```mermaid
sequenceDiagram
    autonumber
    actor Staff as Field Staff Officer
    participant Portal as Staff Portal (StaffIssueDetailPage)
    participant DB as PostgreSQL Database
    actor Citizen as Citizen Owner
    participant CitPortal as Citizen Portal (CitizenComplaintDetailPage)

    Staff->>Portal: Enters Resolution Notes & Uploads Proof Photo
    Portal->>DB: UPDATE issues SET status='resolved', resolution_evidence_url=..., resolved_at=NOW()
    DB->>DB: INSERT INTO issue_updates (status='resolved', performed_by=Staff.id)
    DB->>DB: INSERT INTO notifications (user_id=Citizen.id, title='Issue Resolved')
    DB-->>Portal: 200 OK (Status = resolved)

    Citizen->>CitPortal: Receives Alert & Inspects Resolution Evidence
    alt Work Satisfactory
        Citizen->>CitPortal: Submits Star Rating (1-5) and Feedback Comment
        CitPortal->>DB: INSERT INTO issue_feedback (issue_id, citizen_id, rating, comment)
        DB-->>CitPortal: Feedback Recorded Successfully
    else Work Deficient / Pothole Unfilled
        Citizen->>CitPortal: Clicks "Reopen Complaint" with Reason
        CitPortal->>DB: UPDATE issues SET status='reopened', reopen_reason=..., reopened_at=NOW()
        DB->>DB: INSERT INTO issue_updates (status='reopened', performed_by=Citizen.id)
        DB->>DB: INSERT INTO notifications (user_id=Staff.id, title='Issue Reopened')
        DB-->>CitPortal: Status updated to 'reopened' -> Returns to Department Queue
    end
```

---

## 6. Detailed Database Schema & Data Dictionary

### 6.1 Custom Types & ENUMs

Defined in [001_initial_schema.sql](file:///f:/CivicFix/databases/migrations/001_initial_schema.sql#L9-L35):

1. **`user_role`**:
   - Values: `'citizen'`, `'staff'`, `'admin'`
   - Purpose: Strict enum typing for access control across profiles, updates, and RLS helper functions.
2. **`issue_status`**:
   - Values: `'reported'`, `'under_review'`, `'assigned'`, `'in_progress'`, `'resolved'`, `'rejected'`, `'reopened'`
   - Purpose: Validated states representing the lifecycle of a civic grievance.
3. **`issue_priority`**:
   - Values: `'low'`, `'medium'`, `'high'`, `'urgent'`
   - Purpose: Determines triage priority, display badges, and SLA escalation urgency.

---

### 6.2 Tables & Column Specifications

#### 1. `public.profiles`
Extends `auth.users` with civic application metadata.

| Column | Data Type | Nullable | Default | Constraints / References | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | None | `PRIMARY KEY`, `REFERENCES auth.users(id) ON DELETE CASCADE` | Matches the Supabase Auth user UUID |
| `name` | `TEXT` | No | None | None | Full legal or display name |
| `email` | `TEXT` | No | None | `UNIQUE` | User's email address |
| `role` | `user_role` | No | `'citizen'` | `ENUM ('citizen', 'staff', 'admin')` | Authoritative system role |
| `department` | `TEXT` | Yes | `NULL` | None | Municipal department (for staff/admin) |
| `phone` | `TEXT` | Yes | `NULL` | None | Citizen or staff phone contact |
| `avatar_url` | `TEXT` | Yes | `NULL` | None | URL of the profile avatar photo |
| `status` | `TEXT` | No | `'active'` | `CHECK (status IN ('active', 'suspended'))` | Account standing |
| `created_at` | `TIMESTAMPTZ`| No | `NOW()` | None | Record creation timestamp |
| `updated_at` | `TIMESTAMPTZ`| No | `NOW()` | None | Last profile update timestamp |

#### 2. `public.issues`
The central complaint ledger.

| Column | Data Type | Nullable | Default | Constraints / References | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | `PRIMARY KEY` | Unique internal issue identifier |
| `ticket_number` | `TEXT` | No | None | `UNIQUE` | Formatted ticket number (e.g., `CF-2026-1042`) |
| `title` | `TEXT` | No | None | None | Summary of the civic grievance |
| `description` | `TEXT` | No | None | None | In-depth description of the defect |
| `category` | `TEXT` | No | None | None | E.g. "Roads and Footpaths", "Water Supply" |
| `status` | `issue_status` | No | `'reported'` | `ENUM` | Current grievance resolution state |
| `priority` | `issue_priority`| No | `'medium'` | `ENUM` | Urgency classification |
| `location` | `JSONB` | No | None | None | Structured: `{address, lat, lng, landmark, ward}` |
| `citizen_id` | `UUID` | No | None | `REFERENCES public.profiles(id) ON DELETE RESTRICT` | Citizen who filed the grievance |
| `citizen_name` | `TEXT` | No | None | None | Reporting citizen's display name |
| `citizen_email` | `TEXT` | Yes | `NULL` | None | Reporting citizen's email |
| `assigned_staff_id`| `UUID` | Yes | `NULL` | `REFERENCES public.profiles(id) ON DELETE SET NULL` | Assigned municipal officer |
| `assigned_staff_name`| `TEXT` | Yes | `NULL` | None | Assigned officer display name |
| `assigned_department`| `TEXT` | Yes | `NULL` | None | Assigned department (PWD, SWM, etc.) |
| `target_resolution_date`| `TIMESTAMPTZ`| Yes | `NULL` | None | SLA mandated resolution deadline |
| `resolution_evidence_url`| `TEXT`| Yes | `NULL` | None | URL of staff resolution proof photograph |
| `resolution_notes`| `TEXT` | Yes | `NULL` | None | Explanatory notes by field officer |
| `resolved_at` | `TIMESTAMPTZ`| Yes | `NULL` | None | Timestamp when marked resolved |
| `rejection_reason`| `TEXT` | Yes | `NULL` | None | Explanation if rejected by admin |
| `rejected_at` | `TIMESTAMPTZ`| Yes | `NULL` | None | Timestamp when rejected |
| `reopen_reason` | `TEXT` | Yes | `NULL` | None | Explanation if reopened by citizen |
| `reopened_at` | `TIMESTAMPTZ`| Yes | `NULL` | None | Timestamp when reopened |
| `upvotes` | `INT` | No | `0` | None | Citizen sentiment and upvote count |
| `created_at` | `TIMESTAMPTZ`| No | `NOW()` | None | Filing timestamp |
| `updated_at` | `TIMESTAMPTZ`| No | `NOW()` | None | Last update timestamp |

#### 3. `public.issue_images`
Multiple evidence photos attached to an issue.

| Column | Data Type | Nullable | Default | Constraints / References | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | `PRIMARY KEY` | Image record ID |
| `issue_id` | `UUID` | No | None | `REFERENCES public.issues(id) ON DELETE CASCADE` | Associated complaint |
| `storage_path` | `TEXT` | No | None | None | Object key in `issue-evidence` bucket |
| `image_url` | `TEXT` | No | None | None | Publicly accessible URL |
| `file_size` | `INT` | Yes | `NULL` | None | File size in bytes |
| `mime_type` | `TEXT` | Yes | `NULL` | None | E.g. `image/jpeg`, `image/png` |
| `uploaded_by` | `UUID` | No | None | `REFERENCES public.profiles(id) ON DELETE CASCADE` | User who uploaded the file |
| `created_at` | `TIMESTAMPTZ`| No | `NOW()` | None | Upload timestamp |

#### 4. `public.issue_updates`
Milestones, comments, and audit trail records.

| Column | Data Type | Nullable | Default | Constraints / References | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | `PRIMARY KEY` | Timeline event ID |
| `issue_id` | `UUID` | No | None | `REFERENCES public.issues(id) ON DELETE CASCADE` | Associated complaint |
| `old_status` | `issue_status` | Yes | `NULL` | `ENUM` | Prior status state |
| `new_status` | `issue_status` | Yes | `NULL` | `ENUM` | New status state |
| `title` | `TEXT` | No | None | None | Milestone headline |
| `description` | `TEXT` | No | None | None | Detailed audit message |
| `performed_by` | `UUID` | No | None | `REFERENCES public.profiles(id) ON DELETE RESTRICT` | Actor UUID |
| `performed_by_name`| `TEXT` | No | None | None | Actor display name |
| `role` | `user_role` | No | None | `ENUM` | Role at time of action |
| `is_internal` | `BOOLEAN` | No | `FALSE` | None | If true, hidden from public/citizen |
| `attachment_url`| `TEXT` | Yes | `NULL` | None | Optional attached document/image |
| `created_at` | `TIMESTAMPTZ`| No | `NOW()` | None | Timestamp of milestone event |

#### 5. `public.staff_assignments`
Tracks dispatch history and staff workload.

| Column | Data Type | Nullable | Default | Constraints / References | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | `PRIMARY KEY` | Assignment record ID |
| `issue_id` | `UUID` | No | None | `REFERENCES public.issues(id) ON DELETE CASCADE` | Associated complaint |
| `staff_id` | `UUID` | No | None | `REFERENCES public.profiles(id) ON DELETE RESTRICT` | Assigned field officer |
| `assigned_by` | `UUID` | No | None | `REFERENCES public.profiles(id) ON DELETE RESTRICT` | Administrator who dispatched |
| `department` | `TEXT` | No | None | None | Municipal department |
| `target_deadline`| `TIMESTAMPTZ`| Yes| `NULL` | None | Specific task deadline |
| `notes` | `TEXT` | Yes | `NULL` | None | Dispatch instructions |
| `status` | `TEXT` | No | `'active'` | `CHECK (status IN ('active', 'completed', 'reassigned', 'cancelled'))` | Task status |
| `created_at` | `TIMESTAMPTZ`| No | `NOW()` | None | Date assigned |
| `completed_at` | `TIMESTAMPTZ`| Yes| `NULL` | None | Date marked completed |

#### 6. `public.notifications`
Alerts for citizens and officers.

| Column | Data Type | Nullable | Default | Constraints / References | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | `PRIMARY KEY` | Notification ID |
| `user_id` | `UUID` | No | None | `REFERENCES public.profiles(id) ON DELETE CASCADE` | Recipient user |
| `title` | `TEXT` | No | None | None | Brief subject line |
| `message` | `TEXT` | No | None | None | Alert body text |
| `issue_id` | `UUID` | Yes | `NULL` | `REFERENCES public.issues(id) ON DELETE CASCADE` | Associated issue |
| `ticket_number` | `TEXT` | Yes | `NULL` | None | Readable ticket string |
| `read` | `BOOLEAN` | No | `FALSE` | None | Read status flag |
| `type` | `TEXT` | No | `'status_change'` | None | Category of notification |
| `created_at` | `TIMESTAMPTZ`| No | `NOW()` | None | Timestamp sent |

#### 7. `public.issue_feedback`
Citizen evaluation of completed repairs.

| Column | Data Type | Nullable | Default | Constraints / References | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | `PRIMARY KEY` | Feedback record ID |
| `issue_id` | `UUID` | No | None | `UNIQUE`, `REFERENCES public.issues(id) ON DELETE CASCADE` | Evaluated issue (1 feedback per issue) |
| `citizen_id` | `UUID` | No | None | `REFERENCES public.profiles(id) ON DELETE CASCADE` | Citizen providing review |
| `rating` | `INT` | No | None | `CHECK (rating >= 1 AND rating <= 5)` | 1 to 5 star rating |
| `comment` | `TEXT` | Yes | `NULL` | None | Review text |
| `created_at` | `TIMESTAMPTZ`| No | `NOW()` | None | Review submission date |

---

### 6.3 Foreign Keys & Integrity Constraints

1. **Cascading Profile Deletions**: `profiles.id` cascades from `auth.users(id)` ensuring that when an identity is deleted in Supabase Auth, all associated profile data is removed.
2. **Issue Retention Safeguards**: Deleting a profile does NOT delete historical complaint records (`ON DELETE RESTRICT` on `issues.citizen_id`), preserving public municipal records even if a citizen deletes their account.
3. **Relational Cleanups**: When an `issue` is permanently purged, child images, updates, assignments, feedback, and notifications cascade (`ON DELETE CASCADE`).

---

### 6.4 Indexes & Query Optimization

Indexes are explicitly provisioned for high-traffic query filters:

- `idx_profiles_email` ON `public.profiles(email)`
- `idx_profiles_role` ON `public.profiles(role)`
- `idx_issues_citizen_id` ON `public.issues(citizen_id)`
- `idx_issues_status` ON `public.issues(status)`
- `idx_issues_category` ON `public.issues(category)`
- `idx_issues_priority` ON `public.issues(priority)`
- `idx_issues_assigned_staff` ON `public.issues(assigned_staff_id)`
- `idx_issues_created_at` ON `public.issues(created_at DESC)`
- `idx_issues_target_date` ON `public.issues(target_resolution_date)`
- `idx_issue_images_issue_id` ON `public.issue_images(issue_id)`
- `idx_issue_updates_issue_id` ON `public.issue_updates(issue_id)`
- `idx_issue_updates_created_at` ON `public.issue_updates(created_at DESC)`
- `idx_staff_assignments_staff_id` ON `public.staff_assignments(staff_id)`
- `idx_staff_assignments_issue_id` ON `public.staff_assignments(issue_id)`
- `idx_notifications_user_id` ON `public.notifications(user_id)`
- `idx_notifications_read` ON `public.notifications(user_id, read)`

---

### 6.5 PL/pgSQL Triggers & Security Stored Procedures

Defined in [001_initial_schema.sql](file:///f:/CivicFix/databases/migrations/001_initial_schema.sql#L172-L217):

#### Trigger 1: `public.handle_new_user()`
```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email, role, phone, avatar_url, status)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    'citizen', -- Strictly citizen by default; admin promotion must be done by trusted DB admin
    NEW.raw_user_meta_data->>'phone',
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&q=80'),
    'active'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```
*Purpose*: Executed `AFTER INSERT ON auth.users`. Enforces that any public sign-up is locked into the `'citizen'` role. Attackers tampering with client signup metadata **cannot** grant themselves staff or admin privileges.

#### Trigger 2: `public.set_issue_ticket_number()`
```sql
CREATE OR REPLACE FUNCTION public.set_issue_ticket_number()
RETURNS TRIGGER AS $$
DECLARE
  current_year TEXT;
  random_seq INT;
BEGIN
  IF NEW.ticket_number IS NULL OR NEW.ticket_number = '' THEN
    current_year := to_char(NOW(), 'YYYY');
    random_seq := floor(1000 + random() * 9000)::INT;
    NEW.ticket_number := 'CF-' || current_year || '-' || random_seq::TEXT;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```
*Purpose*: Executed `BEFORE INSERT ON public.issues`. Generates a unique, user-friendly ticket string formatted as `CF-YYYY-XXXX` (e.g. `CF-2026-4891`).

---

### 6.6 Storage Buckets & Policies

Configured in [002_storage_setup.sql](file:///f:/CivicFix/databases/migrations/002_storage_setup.sql):

- **Bucket Name**: `issue-evidence`
- **Visibility**: Public (`public = true`)
- **File Size Quota**: 10MB (10,485,760 bytes)
- **Allowed MIME Types**: `image/jpeg`, `image/png`, `image/webp`
- **Storage Policies**:
  - `Public can view issue evidence`: `SELECT` allowed for all users.
  - `Authenticated users can upload issue evidence`: `INSERT` allowed for authenticated users only when targeting approved subfolders (`issues`, `resolutions`, `avatars`).
  - `Users can update/delete own uploaded evidence`: `UPDATE`/`DELETE` allowed only if the caller's `auth.uid()` matches the subfolder owner or caller is an admin.

---

## 7. API Specification & Service Contracts

All backend REST API endpoints are served under `/api` from [backend/src/server.js](file:///f:/CivicFix/backend/src/server.js).

### 7.1 Health & Diagnostic Endpoints

#### `GET /api`
- **Access**: Public (Unauthenticated)
- **Description**: Returns backend service metadata and active database mode.
- **Response `200 OK`**:
```json
{
  "status": "ok",
  "service": "CivicFix API",
  "version": "1.0.0",
  "timestamp": "2026-10-28T11:30:00.000Z",
  "database": "supabase" // or "in-memory-demo"
}
```

#### `GET /api/health`
- **Access**: Public (Unauthenticated)
- **Description**: Returns Node.js process health, uptime, and memory consumption.
- **Response `200 OK`**:
```json
{
  "status": "healthy",
  "uptimeSeconds": 1845.2,
  "memoryUsage": {
    "rss": 45123984,
    "heapTotal": 24500000,
    "heapUsed": 18234112,
    "external": 1423000
  },
  "timestamp": "2026-10-28T11:30:00.000Z"
}
```

---

### 7.2 Grievance Management Endpoints (`/api/issues`)

#### `GET /api/issues`
- **Access**: Public (Unauthenticated)
- **Description**: Lists issues matching query filter parameters.
- **Query Parameters**:
  - `category`: Filter by civic category (e.g. `Roads and Footpaths`, `Garbage and Cleanliness`, `all`)
  - `status`: Filter by status (`reported`, `assigned`, `in_progress`, `resolved`, `rejected`, `all`)
  - `priority`: Filter by priority (`low`, `medium`, `high`, `urgent`, `all`)
  - `ward`: Case-insensitive partial match on ward name
  - `citizen_id`: Filter by reporting citizen UUID
  - `assigned_staff_id`: Filter by assigned officer UUID
  - `search`: Case-insensitive substring match against `title`, `description`, or `ticket_number`
  - `sortBy`: `'newest'` (default) | `'oldest'` | `'upvotes'`
- **Response `200 OK`**:
```json
{
  "success": true,
  "count": 14,
  "data": [
    {
      "id": "issue-1",
      "ticket_number": "CF-2026-0001",
      "title": "Deep hazardous pothole on MG Road near Junction",
      "description": "A large crater-like pothole causing vehicle damage...",
      "category": "Roads and Footpaths",
      "status": "in_progress",
      "priority": "urgent",
      "location": {
        "address": "Near Metro Pillar 142, MG Road, Ward 4",
        "lat": 28.6139,
        "lng": 77.2090,
        "ward": "Ward 4"
      },
      "citizen_id": "citizen-101",
      "citizen_name": "Priya Sharma",
      "upvotes": 42,
      "images": ["https://images.unsplash.com/..."],
      "created_at": "2026-10-25T10:00:00.000Z",
      "updated_at": "2026-10-27T14:30:00.000Z",
      "timeline": [...],
      "comments": [...]
    }
  ]
}
```

#### `GET /api/issues/:id`
- **Access**: Public (Unauthenticated)
- **Description**: Returns detailed single issue record by UUID or readable ticket number (e.g., `CF-2026-0001`).
- **Response `200 OK`**: Single issue object with relations (`images`, `timeline`, `comments`).
- **Response `404 Not Found`**:
```json
{ "success": false, "message": "Issue not found" }
```

#### `POST /api/issues`
- **Access**: Authenticated (`requireAuth`)
- **Description**: Files a new civic complaint. Citizen identity is bound to `req.user.id`.
- **Request Body**:
```json
{
  "title": "Broken water main valve leaking onto pavement",
  "description": "Continuous freshwater leakage creating slippery hazard",
  "category": "Water Supply",
  "priority": "high",
  "location": {
    "address": "Opposite Civil Hospital, Ward 9",
    "lat": 28.6289,
    "lng": 77.2140,
    "ward": "Ward 9"
  },
  "images": ["https://storage.supabase.co/..."]
}
```
- **Response `201 Created`**:
```json
{
  "success": true,
  "message": "Complaint successfully registered",
  "data": { "id": "...", "ticket_number": "CF-2026-7812", ... }
}
```

#### `PATCH /api/issues/:id/status`
- **Access**: Authenticated (`requireAuth`)
- **Authorization Rules**:
  - `reopened`: Permitted for the reporting citizen, staff, or admin.
  - `under_review`, `assigned`, `in_progress`, `resolved`, `rejected`: Permitted strictly for `staff` or `admin`.
- **Request Body**:
```json
{
  "status": "resolved",
  "resolution_notes": "Bitumen patch leveled and cold-mix compacted.",
  "resolution_evidence_url": "https://storage.supabase.co/resolutions/..."
}
```
- **Response `200 OK`**: Updated issue entity with appended timeline milestone.

#### `POST /api/issues/:id/upvote`
- **Access**: Authenticated (`requireAuth`)
- **Description**: Increments the public upvote counter.
- **Response `200 OK`**: `{ "success": true, "upvotes": 43 }`

#### `POST /api/issues/:id/comments`
- **Access**: Authenticated (`requireAuth`)
- **Description**: Adds public comment or internal staff note.
- **Authorization**: `is_internal: true` requires `staff` or `admin` role.
- **Request Body**:
```json
{
  "content": "Excavation team scheduled for 22:00 IST to avoid traffic.",
  "is_internal": true
}
```
- **Response `201 Created`**: Created comment record.

#### `POST /api/issues/:id/feedback`
- **Access**: Authenticated (`requireAuth` - reporting citizen only)
- **Description**: Submits post-resolution satisfaction rating and review.
- **Request Body**: `{ "rating": 5, "comment": "Fixed cleanly within 24 hours!" }`
- **Response `200 OK`**: Updated issue record containing feedback.

---

### 7.3 Municipal Staff Operations (`/api/staff`)

#### `GET /api/staff`
- **Access**: Authenticated (`requireAuth`, `requireRole(['staff', 'admin'])`)
- **Description**: Lists municipal officers, current workload counts, and availability status.
- **Response `200 OK`**:
```json
{
  "success": true,
  "count": 4,
  "data": [
    {
      "id": "staff-201",
      "name": "Ramesh Verma",
      "department": "Public Works Department (PWD)",
      "activeTicketsCount": 5,
      "status": "On Field Duty"
    }
  ]
}
```

#### `POST /api/staff/assign`
- **Access**: Authenticated (`requireAuth`, `requireRole(['admin'])`)
- **Description**: Dispatches a complaint to a specific field officer and department.
- **Request Body**:
```json
{
  "complaint_id": "issue-1",
  "staff_id": "staff-201",
  "department": "Public Works Department (PWD)"
}
```
- **Response `200 OK`**: Updated issue entity with status transitioned to `assigned`.

---

### 7.4 City-Wide Analytics & Metrics (`/api/stats`)

#### `GET /api/stats/dashboard`
- **Access**: Authenticated (`requireAuth`, `requireRole(['staff', 'admin'])`)
- **Description**: City-wide grievance metrics, resolution percentages, and average resolution time.
- **Response `200 OK`**:
```json
{
  "success": true,
  "data": {
    "total": 54,
    "resolved": 38,
    "inProgress": 9,
    "assigned": 4,
    "reported": 2,
    "rejected": 1,
    "pending": 15,
    "resolutionRate": "70%",
    "avgResolutionHours": 28.5
  }
}
```

#### `GET /api/stats/categories`
- **Access**: Public (Unauthenticated)
- **Description**: Category breakdown showing complaint volumes and resolved counts.
- **Response `200 OK`**: Array of `{ category, count, resolved }`.

---

### 7.5 In-App Notification System (`/api/notifications`)

#### `GET /api/notifications`
- **Access**: Authenticated (`requireAuth`)
- **Description**: Retrieves notifications targeted to `req.user.id`.
- **Response `200 OK`**: `{ success: true, count: 3, unreadCount: 1, data: [...] }`

#### `PATCH /api/notifications/:id/read`
- **Access**: Authenticated (`requireAuth`)
- **Description**: Marks a single notification as read. Ownership verification enforced.
- **Response `200 OK`**: Updated notification.

#### `PATCH /api/notifications/read-all`
- **Access**: Authenticated (`requireAuth`)
- **Description**: Marks all notifications for the calling user as read.
- **Response `200 OK`**: `{ success: true, message: "All notifications marked as read" }`

---

## 8. Authentication, Role-Based Access Control (RBAC) & Security Architecture

### 8.1 Defense-in-Depth Layering

CivicFix enforces a four-tier **Defense-in-Depth** security perimeter:

```
[ Tier 1: Client UI ]
  └── ProtectedRoute & AuthCard validate chosen role against DB profile.
  └── Instant session termination on role tampering or suspended status.

[ Tier 2: Backend API Middleware ]
  └── requireAuth verifies JWT signature against Supabase Auth.
  └── Fetches authoritative profile row; blocks suspended accounts (403).
  └── requireRole strictly enforces permitted roles; rejects header spoofing.

[ Tier 3: Database Engine (PostgreSQL) ]
  └── Row-Level Security (RLS) active on all 7 tables.
  └── Database trigger handles auth signup -> strictly forces role = 'citizen'.
  └── Trigger rejects client attempts to self-promote to 'admin' or 'staff'.

[ Tier 4: Storage Security ]
  └── issue-evidence storage policies restrict upload MIME types and size.
  └── Storage path ownership checks prevent overwriting other users' uploads.
```

---

### 8.2 Client-Side Route Protection & Portal Guards

In [ProtectedRoute.tsx](file:///f:/CivicFix/frontend/src/routes/ProtectedRoute.tsx):
- If the session is unauthenticated, the user is redirected to `/login?redirect=...`.
- If authenticated but holding an unauthorized role (e.g., a citizen attempting to visit `/admin/dashboard`), the application displays a dedicated **403 Unauthorized Role** security screen.
- The 403 screen indicates the user's authentic identity, explains that administrative clearance is required, and provides one-click navigation back to their role's authorized dashboard.

In [AuthContext.tsx](file:///f:/CivicFix/frontend/src/context/AuthContext.tsx#L210-L224):
- When a user signs in, the client queries `public.profiles` for the **authoritative database role**.
- If the authoritative role does not match the user's chosen portal toggle, the session is **immediately terminated** (`supabase.auth.signOut()`) to prevent lingering unauthorized JWTs in local storage.

---

### 8.3 Backend Token Verification & Authoritative Database Role Lookup

In [backend/src/middleware/auth.js](file:///f:/CivicFix/backend/src/middleware/auth.js):
```javascript
export const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Unauthorized: Missing or invalid Authorization header' });
  }

  const token = authHeader.split(' ')[1];
  // 1. Verify token signature with Supabase
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) {
    return res.status(401).json({ success: false, message: 'Unauthorized: Invalid or expired token' });
  }

  // 2. Authoritative role lookup from public.profiles table
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name, email, role, department, status')
    .eq('id', user.id)
    .single();

  if (profile && profile.status === 'suspended') {
    return res.status(403).json({ success: false, message: 'Forbidden: Account has been suspended by municipal administration' });
  }

  req.user = { id: user.id, email: user.email, role: profile?.role || 'citizen', ... };
  return next();
};
```
*Key Architectural Protection*: The backend never trusts client-supplied role claims or headers (e.g. `X-Demo-Role`). It queries the PostgreSQL `profiles` table directly.

---

### 8.4 Database Row-Level Security (RLS) Enforcement

Configured in [003_rls_security_policies.sql](file:///f:/CivicFix/databases/migrations/003_rls_security_policies.sql):

- **Helper Functions**:
  - `public.is_admin()`: Returns `TRUE` if `auth.uid()` has `role = 'admin'` and `status = 'active'`.
  - `public.is_staff()`: Returns `TRUE` if `auth.uid()` has `role = 'staff'` and `status = 'active'`.
  - `public.is_staff_or_admin()`: Returns `TRUE` if `auth.uid()` has either role.
- **Table Policies Summary**:
  - `profiles`: Public can read basic profile info (name, avatar); users can update only their own phone/avatar; **users cannot modify their own role**; admins hold full update privileges.
  - `issues`: Public can read non-rejected complaints; citizens can insert issues with `citizen_id = auth.uid()`; citizens can update only their own issues for reopening; staff can update issues assigned to their department; admins hold full control.
  - `issue_updates`: Internal operational notes (`is_internal = true`) are strictly hidden from citizens and public callers via `USING (is_internal = false OR public.is_staff_or_admin())`.
  - `notifications`: Users can view and update only their own records (`user_id = auth.uid()`).
  - `issue_feedback`: Citizens can insert feedback only on complaints they originally reported and that have reached `status = 'resolved'`.

---

### 8.5 Account Suspension & Privilege Escalation Mitigation

1. **Self-Promotion Prevention**:
   - `public.handle_new_user()` trigger overwrites any metadata attempts to register as staff or admin.
   - Elevation to administrative clearance must be performed either through the backend CLI ([`provision-admin.js`](file:///f:/CivicFix/backend/src/scripts/provision-admin.js)) or by direct database admin execution ([`005_admin_provisioning.sql`](file:///f:/CivicFix/databases/migrations/005_admin_provisioning.sql)).
2. **Instant Account Suspension**:
   - When an admin marks an account as `suspended` in `public.profiles`:
     - Backend API calls from that user are blocked with `403 Forbidden` on the very next request.
     - Frontend checks on session initialization or `onAuthStateChange` detect suspended status and immediately invoke `supabase.auth.signOut()`.

---

### 8.6 Environment Variables & Credential Hygiene

| Environment File | Variable | Scope | Safety Guidelines |
|---|---|---|---|
| `frontend/.env` | `VITE_SUPABASE_URL` | Client (Public) | The Supabase project API gateway URL (e.g. `https://xyz.supabase.co`). |
| `frontend/.env` | `VITE_SUPABASE_ANON_KEY` | Client (Public) | The Supabase public anonymous API key. Safe for client exposure under active RLS. |
| `backend/.env` | `PORT` | Server (Private) | Local Express server port (default: `5000`). |
| `backend/.env` | `NODE_ENV` | Server (Private) | Environment mode (`development` or `production`). |
| `backend/.env` | `FRONTEND_URL` | Server (Private) | CORS whitelist origin (default: `http://localhost:5173`). |
| `backend/.env` | `SUPABASE_URL` | Server (Private) | The Supabase project API gateway URL. |
| `backend/.env` | `SUPABASE_SERVICE_ROLE_KEY` | Server (**CRITICAL SECRET**) | Administrative master key. **NEVER expose to frontend code or git repository**. |

---

## 9. Installation, Local Development, Testing & Operational Deployment

### 9.1 System Prerequisites

- **Node.js**: `v18.0.0` or higher (`v20 LTS` recommended).
- **npm**: `v9.0.0` or higher.
- **Git**: Installed and configured.
- *(Optional)* [Supabase](https://supabase.com) account for live database and cloud storage.

---

### 9.2 Step-by-Step Initial Setup

1. **Clone Repository**:
   ```bash
   git clone https://github.com/atulbisen6201-byte/Civic-fix.git
   cd CivicFix
   ```

2. **Install Workspace Dependencies**:
   Execute the root installation orchestrator to install dependencies across root, frontend, and backend in one command:
   ```bash
   npm run install:all
   ```

3. **Configure Environment Files**:
   - Frontend setup:
     ```bash
     cp frontend/.env.example frontend/.env
     ```
   - Backend setup:
     ```bash
     cp backend/.env.example backend/.env
     ```

---

### 9.3 Database Provisioning

#### Option A: Supabase Cloud (Production Setup)
1. Log in to [Supabase](https://supabase.com) and create a new project.
2. Navigate to **SQL Editor** in the Supabase Dashboard.
3. Open `databases/schema.sql` and execute the entire script. It provisions all tables, custom types, triggers, storage bucket configuration, and RLS policies in one transaction.
4. Obtain your API credentials from **Project Settings -> API**:
   - Copy `Project URL` and `anon public key` into `frontend/.env`:
     ```env
     VITE_SUPABASE_URL=https://your-project-id.supabase.co
     VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
     ```
   - Copy `Project URL` and `service_role secret key` into `backend/.env`:
     ```env
     SUPABASE_URL=https://your-project-id.supabase.co
     SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
     ```

#### Option B: Zero-Config Local / Demo Mode
If no Supabase credentials are provided, CivicFix automatically boots in **Interactive Demo Mode**:
- Frontend uses persistent local storage with full mock datasets.
- Backend uses in-memory stores (`mockStore.js`).
- No external cloud accounts or database installations are required for local evaluation.

---

### 9.4 Running the Application

#### Run Both Services Simultaneously (Recommended)
```bash
npm run dev
```
- Starts the Vite frontend on `http://localhost:5173`.
- Starts the Express backend on `http://localhost:5000`.

#### Run Services Independently
```bash
# Frontend only (Vite + React)
npm run dev:frontend

# Backend only (Node.js + Express with native --watch)
npm run dev:backend
```

---

### 9.5 Administrative Account Provisioning Utility

Because public registration creates Citizen accounts only, the backend includes an automated provisioning script for creating or elevating Municipal Administrators and Field Staff:

```bash
# Command format:
node backend/src/scripts/provision-admin.js <email> <password> <name> <role: admin|staff> [department]

# Example 1: Provision a Municipal Administrator
node backend/src/scripts/provision-admin.js elena.admin@civicfix.gov "AdminPass123!" "Elena Rostova" admin "Central Municipal Operations"

# Example 2: Provision a Field Staff Officer
node backend/src/scripts/provision-admin.js vikram.field@civicfix.gov "StaffPass123!" "Vikram Patel" staff "Public Works Department (PWD)"
```

---

### 9.6 Verification & Automated Security Testing

The backend includes an automated test suite verifying RBAC integrity and anti-spoofing controls:

```bash
cd backend
npm run test:rbac
```

**Test Suite Coverage**:
1. `GET /api/health`: Confirms public status endpoint responds `200 OK` without token.
2. `POST /api/issues`: Confirms unauthenticated issue creation is blocked (`401 Unauthorized`).
3. `PATCH /api/issues/:id/status`: Confirms status updates are blocked without token (`401 Unauthorized`).
4. `POST /api/staff/assign`: Confirms ticket assignment is blocked without token (`401 Unauthorized`).
5. `GET /api/staff`: Confirms staff directory is blocked without token (`401 Unauthorized`).
6. `GET /api/notifications`: Confirms notification retrieval is blocked without token (`401 Unauthorized`).
7. `GET /api/stats/dashboard`: Confirms KPI metrics are blocked without token (`401 Unauthorized`).
8. **Privilege Escalation Test**: Confirms that sending forged headers (e.g. `X-Demo-Role: admin`) is rejected (`401 Unauthorized`).
9. **JWT Tampering Test**: Confirms that tampered or forged JWT tokens are rejected (`401 Unauthorized`).

*Current Test Status*: **9 Passed, 0 Failed (100% Pass Rate)**.

```bash
# Frontend compilation & type validation
cd frontend
npm run build
```

---

### 9.7 Production Build & Cloud Deployment Architecture

#### 1. Frontend Web App Deployment (Vercel / Netlify / Cloudflare Pages)
- **Build Command**: `npm run build` (runs `tsc -b && vite build`)
- **Output Directory**: `dist`
- **Environment Variables**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- **SPA Routing Configuration**: For hosting on static CDNs, ensure all unknown routes fall back to `/index.html` (e.g., `_redirects` file with `/* /index.html 200` for Netlify, or `vercel.json` rewrites for Vercel).

#### 2. Backend REST API Deployment (Render / Railway / AWS ECS / Docker)
- **Start Command**: `npm start` (runs `node src/server.js`)
- **Port Binding**: Set `PORT=5000` (or allow hosting provider to inject `PORT`).
- **CORS Whitelist**: Configure `FRONTEND_URL` to match your production frontend domain (e.g., `https://civicfix.city.gov`).
- **Secrets**: Securely store `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in your hosting provider's encrypted environment variables.

---

## 10. Architectural Observations, Known Technical Debt & Future Roadmap

As part of the senior architectural analysis of the CivicFix codebase, several architectural patterns, technical debts, and opportunities for forward scaling were identified:

### 10.1 Dual-Engine Architecture (Cloud BaaS vs Mock In-Memory Engine)

- **Current State**: The application features an offline fallback engine: `IssueService` in the frontend falls back to `localStorage` when Supabase credentials are missing, and the Express backend falls back to `mockStore.js`.
- **Architectural Observation**: In the current implementation, when live Supabase credentials are configured, the frontend queries Supabase directly via the `@supabase/supabase-js` client for issues, images, and auth, while certain administrative endpoints are routed through the Express backend.
- **Recommendation**: To achieve a unified microservices or single-gateway pattern, route all mutations through the Express backend with uniform server-side validation, using Supabase as the private persistence layer rather than querying Supabase directly from the browser client.

---

### 10.2 Spatial Geo-Query Optimization (PostGIS Integration)

- **Current State**: Coordinates are currently stored as `JSONB` within `issues.location` (`{ address, lat, lng, landmark, ward }`). Nearby duplicate detection computes Euclidean distance via JavaScript approximations.
- **Architectural Observation**: While functional for moderate volumes, JSONB coordinate queries cannot leverage spatial indexing (R-Tree / GiST).
- **Recommendation**: Enable the PostgreSQL PostGIS extension (`CREATE EXTENSION postgis;`) and add a native spatial column:
  ```sql
  ALTER TABLE public.issues ADD COLUMN geom geography(Point, 4326);
  CREATE INDEX idx_issues_geom ON public.issues USING GIST(geom);
  ```
  Replace JavaScript distance calculations with native PostGIS spatial queries:
  ```sql
  SELECT * FROM public.issues
  WHERE ST_DWithin(geom, ST_MakePoint(lng, lat)::geography, 500); -- 500 meter radius
  ```

---

### 10.3 Realtime Event Subscriptions & Push Dispatch

- **Current State**: Citizen and staff portals currently refresh ticket lists on page load or action completion. In-app notifications are polled via `/api/notifications`.
- **Recommendation**: Leverage Supabase Realtime (WebSocket channels) to stream instant updates:
  ```typescript
  supabase
    .channel('public:issues')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'issues' }, payload => {
      // Instantly update ticket status badges and map pins without page reload
    })
    .subscribe();
  ```

---

### 10.4 API Gateway Rate Limiting & Protection

- **Current State**: The backend handles requests via Express and CORS without an explicit request rate limiter.
- **Recommendation**: Introduce `express-rate-limit` to prevent denial-of-service attempts and brute-force attacks against the issue submission and authentication endpoints:
  ```javascript
  import rateLimit from 'express-rate-limit';
  const issuePostLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // Max 10 reports per IP per window
    message: { success: false, message: 'Too many complaints filed from this network. Please wait.' }
  });
  app.use('/api/issues', issuePostLimiter);
  ```

---

### 10.5 Service Unification & Forward Evolution

| Capability | Current Architecture | Target State Architecture |
|---|---|---|
| **Data Layer** | Dual: Client Supabase SDK + Backend Express API | Centralized API Gateway mediating all mutations |
| **Geospatial** | JSONB lat/lng + JS distance calculations | PostGIS geography points with GiST indexing |
| **Realtime** | Periodic fetch & component mount queries | Supabase Realtime WebSockets |
| **Notifications**| In-app database notifications table | In-app alerts + SMS/Email webhooks (Twilio / Resend) |
| **File Storage** | Direct client upload to `issue-evidence` | Pre-signed upload URLs generated by backend |
| **Mobile Access**| Responsive web application (PWA-ready) | React Native mobile application sharing TypeScript types |

---

## Conclusion & Architectural Sign-Off

The **CivicFix** platform demonstrates a robust, modern architectural foundation for municipal governance and civic complaint tracking. Its strict Role-Based Access Control, automated trigger security, defensive role lookup, fallback offline mode, and clean modular code organization position it as an extensible, enterprise-ready smart city solution.

*Document finalized and verified against active workspace codebase.*
