# CivicFix — System Architecture & Technical Specifications

> **Document Version:** 1.0.0  
> **Status:** Active / Production Technical Blueprint  
> **Repository:** `f:/CivicFix`  
> **Target Audience:** Principal Architects, Full-Stack Engineers, DevOps & Security Auditors

---

## 1. System Overview & Architectural Paradigm

CivicFix is designed as a decoupled, modern 3-tier municipal grievance management and civic infrastructure asset tracking platform.

```
┌────────────────────────────────────────────────────────────────────────┐
│                          TIER 1: CLIENT TIER                           │
│     React 18 + Vite + TypeScript Single Page Application (SPA)        │
│   • Role-Based Portals (Citizen, Staff, Admin) & Public Exploration   │
│   • Leaflet Interactive Geo-Maps  • Recharts Analytics Engine         │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTPS / REST / WebSockets
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        TIER 2: APPLICATION TIER                        │
│          Node.js 18+ & Express 4.21 RESTful Micro-Gateway             │
│   • JWT Auth & Authoritative DB RBAC Middleware                       │
│   • Data Redaction & Note Sanitization  • SLA Calculation Service      │
│   • Dual-Engine Router (Cloud Supabase Client vs In-Memory Store)     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Connection Pool / Service Key
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                         TIER 3: DATA & STORAGE                         │
│               Managed PostgreSQL 15+ & Supabase BaaS                   │
│   • Row-Level Security (RLS) Policies on all Relational Tables        │
│   • Automated Ticket Numbering PL/pgSQL Triggers (CF-YYYY-XXXX)       │
│   • S3-Compatible Object Storage ('issue-evidence' bucket)            │
└────────────────────────────────────────────────────────────────────────┘
```

### The Dual-Engine Resilience Pattern
To ensure uninterrupted functionality across local development, offline evaluations, and production cloud environments, CivicFix implements a **Dual-Engine Pattern**:
1. **Production Mode (Supabase Connected):** When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are provided, the system executes real-time queries against PostgreSQL with Row-Level Security (RLS), authenticates via Supabase Auth JWT, and uploads binaries to the `issue-evidence` storage bucket.
2. **Interactive Offline / Demo Mode (Self-Contained Fallback):** If cloud credentials are missing or unreachable, the frontend activates `IssueService` with local storage persistence (`civicfix_complaints_v2`), and the Express backend operates against `mockStore.js`, providing an identical user experience with mock persistence and demo personas.

---

## 2. High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph Client ["Client Tier (Browser / Mobile Web)"]
        Landing["Public Landing & Video Showcase"]
        CitizenPortal["Citizen Portal (/citizen/*)"]
        StaffPortal["Staff Portal (/staff/*)"]
        AdminPortal["Admin Command Center (/admin/*)"]
        AuthContext["Auth Context (Session / Demo Personas)"]
        IssueService["Issue Service (Dual Engine Switch)"]
    end

    subgraph Backend ["Backend API Service (Node.js + Express :5000)"]
        Gateway["Express Router (/api)"]
        AuthMW["Auth & RBAC Middleware"]
        Sanitizer["Data Sanitization (Strip Internal Notes)"]
        HealthRoutes["/api/health"]
        IssueRoutes["/api/issues"]
        StaffRoutes["/api/staff"]
        StatsRoutes["/api/stats"]
        MockStore["In-Memory Store (mockStore.js)"]
    end

    subgraph Data ["Database & Storage Tier (PostgreSQL / Supabase)"]
        AuthDB["Supabase Auth (auth.users)"]
        ProfilesDB["public.profiles (Authoritative Roles)"]
        IssuesDB["public.issues (Tickets & Geo-Tags)"]
        UpdatesDB["public.issue_updates (Timelines)"]
        CommentsDB["public.issue_comments (Public / Internal Notes)"]
        StorageBucket["Supabase Storage ('issue-evidence')"]
    end

    Client -->|REST Requests| Gateway
    Gateway --> AuthMW
    AuthMW --> IssueRoutes
    AuthMW --> StaffRoutes
    AuthMW --> StatsRoutes
    Gateway --> HealthRoutes

    IssueRoutes --> Sanitizer
    IssueRoutes -->|Cloud Mode| IssuesDB
    IssueRoutes -->|Cloud Mode| StorageBucket
    IssueRoutes -->|Fallback Mode| MockStore

    AuthContext -->|Direct BaaS| AuthDB
    AuthContext -->|Direct BaaS| ProfilesDB
    IssueService -->|Client Direct Cloud| IssuesDB
```

---

## 3. Database Architecture & Relational Schema

The PostgreSQL database enforces relational integrity, auditing, and row-level security.

### 3.1 Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    PROFILES ||--o{ ISSUES : "reports (citizen_id)"
    PROFILES ||--o{ ISSUES : "assigned_to (staff_id)"
    ISSUES ||--o{ ISSUE_IMAGES : "has_photos"
    ISSUES ||--o{ ISSUE_UPDATES : "has_timeline_events"
    ISSUES ||--o{ ISSUE_COMMENTS : "has_comments"
    ISSUES ||--o{ ISSUE_FEEDBACK : "receives_rating"
    ISSUES ||--o{ ISSUE_UPVOTES : "community_upvotes"
    DEPARTMENTS ||--o{ ISSUES : "manages_category"

    PROFILES {
        uuid id PK
        string email
        string name
        enum role "citizen | staff | admin"
        string phone
        string department
        enum duty_status "available | on_duty | off_duty"
        enum status "active | suspended"
        timestamp created_at
    }

    ISSUES {
        uuid id PK
        string ticket_number UK "CF-YYYY-XXXX"
        string title
        string description
        enum category "Roads | Garbage | Water | etc."
        enum status "reported | under_review | assigned | in_progress | resolved | rejected | reopened"
        enum priority "low | medium | high | urgent"
        string address
        float latitude
        float longitude
        string ward
        uuid citizen_id FK
        uuid assigned_staff_id FK
        string assigned_department
        timestamp target_resolution_date
        int upvotes
        timestamp created_at
        timestamp resolved_at
    }

    ISSUE_IMAGES {
        uuid id PK
        uuid issue_id FK
        string image_url
        int display_order
        timestamp created_at
    }

    ISSUE_UPDATES {
        uuid id PK
        uuid issue_id FK
        enum status
        string title
        string description
        string performed_by_name
        enum role
        boolean is_internal
        string attachment_url
        timestamp timestamp
    }

    ISSUE_COMMENTS {
        uuid id PK
        uuid issue_id FK
        uuid user_id FK
        string content
        boolean is_internal
        timestamp created_at
    }

    ISSUE_FEEDBACK {
        uuid id PK
        uuid issue_id FK
        uuid citizen_id FK
        int rating "1 to 5 stars"
        string comment
        timestamp created_at
    }

    ISSUE_UPVOTES {
        uuid id PK
        uuid issue_id FK
        uuid citizen_id FK
        timestamp created_at
    }

    DEPARTMENTS {
        string id PK
        string name
        string code
        string head_of_department
        string contact_email
    }
```

### 3.2 Database Migration Manifest
1. `001_initial_schema.sql`: Defines custom ENUMs (`user_role`, `complaint_category`, `complaint_status`, `complaint_priority`), core tables, and the automated ticket number generation trigger:
   ```sql
   CREATE OR REPLACE FUNCTION generate_ticket_number()
   RETURNS TRIGGER AS $$
   DECLARE
     next_val INT;
   BEGIN
     SELECT COALESCE(MAX(SUBSTRING(ticket_number FROM 'CF-[0-9]{4}-([0-9]+)')::INT), 1000) + 1
     INTO next_val FROM public.issues;
     NEW.ticket_number := 'CF-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(next_val::TEXT, 4, '0');
     RETURN NEW;
   END;
   $$ LANGUAGE plpgsql;
   ```
2. `002_storage_setup.sql`: Configures the Supabase Storage bucket `issue-evidence` with a 10MB limit and restricts uploads to verified citizens and staff.
3. `003_rls_security_policies.sql`: Configures Row-Level Security:
   * Citizens can insert issues and read all public issues.
   * Citizens can only edit/reopen issues they authored.
   * Staff can view and update issues within their assigned department.
   * Admins have full read/write oversight across all tables.
4. `004_seed_data.sql`: Seeds default departments (PWD, SWM, Water Board), standard categories, demo incidents, and baseline metrics.
5. `005_admin_provisioning.sql`: Authoritative instructions and queries for elevating registered profiles into trusted Municipal Admin and Staff accounts.

---

## 4. End-to-End Workflow & Sequence Diagrams

### 4.1 Issue Reporting & 500-Meter Duplicate Detection Flow

```mermaid
sequenceDiagram
    autonumber
    actor Citizen as Urban Resident
    participant UI as Citizen Report UI (ReportIssuePage)
    participant Geo as HTML5 / Leaflet Map
    participant Service as IssueService
    participant Backend as Backend API / Supabase

    Citizen->>UI: Selects category & types title
    Citizen->>Geo: Clicks location on map or enables GPS
    Geo-->>UI: Returns Lat, Lng, Reverse Geocoded Address
    UI->>Service: checkNearbyDuplicates(lat, lng, category, radius=500m)
    Service->>Backend: Query open tickets within 500m & category
    Backend-->>Service: Returns matching open issues
    alt Nearby Match Exists (Within 500m)
        Service-->>UI: Duplicate candidates found
        UI->>Citizen: Shows "Nearby Issue Detected" modal
        alt Citizen Upvotes Existing Issue
            Citizen->>UI: Clicks "Upvote Existing Issue"
            UI->>Service: upvoteIssue(existing_issue_id)
            Service->>Backend: POST /api/issues/:id/upvote
            Backend-->>UI: Upvote count +1 (Subscribed to updates)
        else Citizen Proceeds Anyway
            Citizen->>UI: Clicks "Report as New Issue"
            UI->>Service: createIssue(payload + photos)
            Service->>Backend: POST /api/issues
            Backend-->>UI: CF-YYYY-XXXX Created
        end
    else No Duplicate Found
        Citizen->>UI: Uploads photos & clicks Submit
        UI->>Service: createIssue(payload)
        Service->>Backend: Generates ticket CF-YYYY-XXXX
        Backend-->>UI: Confirmation screen & timeline initialization
    end
```

### 4.2 Complaint Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> reported: Citizen Submits Complaint (GPS + Photos)
    
    reported --> under_review: Desk Acknowledges Issue
    reported --> rejected: Out of Jurisdiction / Invalid
    
    under_review --> assigned: Admin Assigns Dept & Staff (SLA Set)
    under_review --> rejected: Duplicate / Unverifiable
    
    assigned --> in_progress: Field Staff Accepts & Commences Work
    
    in_progress --> resolved: Fix Completed (Mandatory Photo Proof & Notes)
    
    resolved --> reopened: Citizen Disputes (Fix Incomplete)
    resolved --> closed: Citizen Rates 1-5 Stars (Resolution Accepted)
    
    reopened --> assigned: Reassigned for Field Rectification
    closed --> [*]
    rejected --> [*]
```

### 4.3 RBAC Authentication & Session Validation

```mermaid
sequenceDiagram
    autonumber
    actor User as User (Citizen / Staff / Admin)
    participant AuthCard as AuthCard UI
    participant AuthContext as AuthContext Provider
    participant Supabase as Supabase Auth / Profiles
    participant Router as AppRoutes (ProtectedRoute)

    User->>AuthCard: Selects role tab (Admin/Staff/Citizen) & inputs credentials
    AuthCard->>AuthContext: login(email, password, selectedRole)
    AuthContext->>Supabase: signInWithPassword(email, password)
    alt Supabase Auth Succeeds
        Supabase-->>AuthContext: Returns JWT Session & User ID
        AuthContext->>Supabase: SELECT role, status FROM public.profiles WHERE id = user_id
        Supabase-->>AuthContext: Authoritative Profile
        alt Profile Status == 'suspended'
            AuthContext-->>AuthCard: Throws 403 Account Suspended
        else Authoritative Role != Selected Role
            AuthContext->>Supabase: SignOut()
            AuthContext-->>AuthCard: Throws 403 Role Mismatch (Strict Enforcement)
        else Validation Passes
            AuthContext-->>Router: Stores authenticated user in memory
            Router->>User: Navigates to /{role}/dashboard
        end
    else Supabase Auth Fails or Offline
        alt Email matches Pre-Configured Demo Persona
            AuthContext->>AuthContext: Initializes Demo User (Elena/Vikram/Aarav)
            AuthContext-->>Router: Sets demo user in localStorage
            Router->>User: Navigates to /{role}/dashboard (Demo Mode)
        else
            AuthContext-->>AuthCard: Displays "Invalid Credentials"
        end
    end
```

---

## 5. Backend Architecture & API Specifications

The backend service is built with Node.js and Express 4.21, functioning as an API gateway and business logic coordinator.

### 5.1 Middleware Pipeline
1. **CORS:** Restricts cross-origin requests to configured origins (`FRONTEND_URL`, `http://localhost:5173`).
2. **Body Parsers:** `express.json({ limit: '10mb' })` and `express.urlencoded` to accommodate photo uploads and base64 payloads.
3. **HTTP Logger:** `morgan('dev')` for structured request logging in non-test environments.
4. **JWT Authentication (`requireAuth`):** Extracts Bearer token from `Authorization` header, verifies validity against Supabase Auth, and populates `req.user`.
5. **RBAC Guard (`requireRole(roles)`):** Verifies `req.user.role` against authorized role arrays.
6. **Data Redaction:** `sanitizeIssueForUser()` strips internal notes from citizen and public payloads.
7. **Error Handler:** Centralized catch-all middleware logging stack traces and returning formatted JSON error responses.

### 5.2 Core API Endpoints

| Endpoint | Method | Security | Parameters | Purpose |
|---|---|---|---|---|
| `/api/health` | `GET` | Public | None | Liveness check, uptime, Supabase connection status |
| `/api/issues` | `GET` | Optional Auth | `category`, `status`, `ward`, `search`, `sortBy` | Filterable list of civic complaints |
| `/api/issues` | `POST` | Authenticated | `title`, `category`, `description`, `location`, `images` | Create new civic complaint |
| `/api/issues/:id` | `GET` | Public | `id` (UUID or ticket number) | Detailed issue with sanitized timeline & comments |
| `/api/issues/:id/status`| `PATCH` | Staff / Admin | `status`, `resolution_notes`, `evidence_url` | Progress status through state machine |
| `/api/issues/:id/upvote`| `POST` | Authenticated | `id` | Upvote an existing complaint |
| `/api/issues/:id/feedback`| `POST`| Citizen Only | `rating` (1-5), `comment` | Submit citizen satisfaction review |
| `/api/issues/:id/reopen`| `POST` | Citizen Only | `reason` | Reopen an unsatisfactory resolution |
| `/api/staff` | `GET` | Staff / Admin | None | Roster of staff officers by department |
| `/api/staff/assign` | `POST` | Admin Only | `complaint_id`, `staff_id`, `deadline_hours` | Dispatch work order to staff |
| `/api/stats/dashboard`| `GET` | Staff / Admin | None | Aggregate KPIs, resolution rates, average hours |
| `/api/stats/categories`| `GET` | Public | None | Incident distribution per category |
| `/api/notifications` | `GET` | Authenticated | None | User's in-app notification feed |

---

## 6. Frontend Architecture & Client State

### 6.1 Framework & Core Libraries
* **Build System:** Vite 6 + React 18.3 + TypeScript 5.7.
* **Component Architecture:** Pure functional components with React Hooks.
* **Routing:** React Router 6.28 with decoupled layout wrappers:
  * `PublicLayout`: Landing page, explore feed, map, login, registration.
  * `CitizenLayout`: Citizen dashboard, issue reporting, my complaints, notifications, profile.
  * `StaffLayout`: Staff dashboard, assigned work queue, issue resolution, notifications.
  * `AdminLayout`: Command center, analytics, ticket dispatch, user management, audit logs.
* **State Management:**
  * Global Auth: `AuthContext.tsx` manages session tokens, user identity, and persona switching.
  * Issue & Municipal Data: `issues.service.ts` encapsulates API calls, mock data synchronization, and localStorage caching.
* **Form Validation:** `react-hook-form` integrated with `zod` schema resolvers.
* **Map & Data Visualization:**
  * Leaflet & React-Leaflet with OpenStreetMap tiles.
  * Recharts for resolution rate bar charts and category distribution pie charts.

---

## 7. Security Architecture & Threat Mitigation

### 7.1 Defense-in-Depth Layering
1. **Tier 1 (Client):** Route guards (`ProtectedRoute.tsx`) intercept unauthorized route transitions.
2. **Tier 2 (API Gateway):** Express middleware validates JWT signatures and confirms that the database profile has not been suspended.
3. **Tier 3 (Database):** PostgreSQL Row-Level Security (RLS) policies prevent unauthorized row insertion, modification, or deletion, even if client or API checks are bypassed.

### 7.2 Mitigation Matrix

| Threat Vector | Mitigation Strategy |
|---|---|
| **Privilege Escalation** | Public registration strictly assigns `role = 'citizen'`. Staff and Admin roles are granted strictly via database migrations or backend provisioning scripts. |
| **Account Takeover / Stolen Sessions** | Suspended user check runs on every authenticated API call; suspended sessions are immediately invalidated. |
| **Information Leakage** | Internal field notes (`is_internal: true`) and department comments are stripped by `sanitizeIssueForUser()` before reaching citizens or guests. |
| **Malicious / Massive File Uploads** | 10 MB per-file quota; MIME-type validation restricted to JPEG, PNG, and WebP; Supabase Storage bucket policy enforcement. |
| **Spam & Redundant Tickets** | Proactive 500-meter duplicate detection query converts potential duplicate reports into community upvotes. |

---

## 8. Deployment & Operational Infrastructure

```
                      ┌────────────────────────────────────┐
                      │          Domain / DNS              │
                      │         civicfix.city.gov          │
                      └─────────────────┬──────────────────┘
                                        │
                    ┌───────────────────┴───────────────────┐
                    ▼                                       ▼
        ┌───────────────────────┐               ┌───────────────────────┐
        │   Frontend Hosting    │               │    Backend Hosting    │
        │  Vercel / Cloudflare  │               │   Render / Docker /   │
        │      Pages / CDN      │               │     Node Service      │
        └───────────────────────┘               └───────────┬───────────┘
                                                            │
                                                ┌───────────┴───────────┐
                                                ▼                       ▼
                                    ┌───────────────────────┐┌───────────────────────┐
                                    │ Supabase PostgreSQL 15││ Supabase S3 Storage   │
                                    │  Managed Cloud DB     ││ 'issue-evidence'      │
                                    └───────────────────────┘└───────────────────────┘
```

* **Frontend Build:** `npm run build` generates optimized static assets via Vite (`dist/`), ready for deployment to any modern static hosting service or CDN.
* **Backend Runtime:** Node.js 18+ containerized or deployed to managed Node environments (Render, AWS ECS, Railway).
* **Database & Storage:** Managed Supabase instance with automatic daily backups, point-in-time recovery, and edge-cached storage buckets.

