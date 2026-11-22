# CivicFix — Product Requirements Document (PRD)

> **Document Version:** 1.0.0  
> **Status:** Active / Production Baseline  
> **Target Audience:** Product Managers, System Architects, Municipal Stakeholders, Engineering Teams  
> **Repository:** `f:/CivicFix`  
> **Release Target:** Version 1.0 (Smart City Grievance Redressal & Infrastructure Management)

---

## 1. Executive Summary & Vision

### 1.1 Product Vision
**CivicFix** is an enterprise-grade civic grievance redressal and municipal infrastructure asset tracking platform designed for modern smart cities. It bridges the communication and accountability gap between urban residents experiencing public infrastructure failures (e.g., potholes, uncollected solid waste, contaminated water supplies, broken streetlights) and municipal authorities responsible for city upkeep.

By combining geo-tagged issue reporting, smart geospatial duplicate detection, automated ticket generation, photo-verified resolution workflows, and transparent municipal analytics, CivicFix transforms civic reporting from a slow, opaque administrative burden into an accountable, real-time civic partnership.

### 1.2 Core Problem Statements
1. **Opaque Grievance Lifecycle:** Citizens historically report municipal issues through scattered channels (phone hotlines, paper petitions, disconnected social media posts) without any transparency regarding ticket assignment, estimated time to resolve (SLA), or field progress.
2. **Duplicate Report Fatigue:** In dense urban corridors, a single pothole or burst water pipe generates dozens of redundant complaints. Municipal desks spend excessive hours manually deduplicating tickets instead of resolving problems.
3. **Absence of Proof of Resolution:** Work orders are frequently marked "closed" in municipal systems without photographic evidence or quality validation, leading to recurring citizen frustration and poor public trust.
4. **SLA Breach & Resource Misallocation:** City administrators lack real-time visibility into department-level backlogs, ward-wise incident densities, and overdue work orders, preventing data-driven dispatch and budgeting.

### 1.3 Key Value Propositions
* **For Citizens:** One-click GPS reporting with photo evidence, live visual progress tracking, community upvoting, and citizen satisfaction ratings with reopening rights.
* **For Field Staff:** A streamlined mobile-friendly work queue showing assigned complaints, priority indicators, location details, and one-tap photo resolution uploads.
* **For Municipal Administrators:** A comprehensive command dashboard with department triage, automated ticket dispatch, SLA deadline enforcement, category configurations, and city-wide health analytics.
* **For the General Public:** Open exploration feed and interactive city map showcasing municipal responsiveness and ongoing infrastructure work.

---

## 2. Target Personas & User Profiles

| Persona | Role Identifier | Primary Goals & Motivations | Typical Device |
|---|---|---|---|
| **Urban Citizen**<br>*(e.g., Aarav Sharma)* | `citizen` | Quick, effortless reporting of neighborhood issues; immediate confirmation; transparent status tracking; satisfaction rating. | Mobile Web (Smartphones), Desktop |
| **Municipal Field Staff**<br>*(e.g., Vikram Patel, PWD)* | `staff` | Clear daily assignment queue; precise GPS coordinates and landmarks; quick photo proof upload; minimal administrative paperwork. | Mobile Web (Field Smartphones, Rugged Tablets) |
| **Municipal Administrator**<br>*(e.g., Elena Rostova)* | `admin` | Overall municipal oversight; automated ticket routing to appropriate departments; SLA breach monitoring; audit trails; staff accountability. | Desktop / Laptop (Command Dashboard) |
| **Public Visitor / Guest** | `guest` | Transparency into municipal actions; checking if a local problem is already reported before logging in; exploring city issue maps. | Desktop, Mobile Web |

---

## 3. Product Features & Functional Requirements

```
                                  ┌─────────────────────────────┐
                                  │      Public Visitor         │
                                  │  - View Explore Feed        │
                                  │  - View Interactive Map     │
                                  └──────────────┬──────────────┘
                                                 │
                                 ┌───────────────┴───────────────┐
                                 │       Authentication / Login  │
                                 └───────────────┬───────────────┘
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

### 3.1 Module 1: Authentication, Authorization & RBAC
* **FR-1.1 Role-Based Access Control:** The platform enforces strict role isolation across four personas: `guest`, `citizen`, `staff`, and `admin`.
* **FR-1.2 Public Registration Restriction:** Public self-registration via `/register` strictly registers accounts with `role = 'citizen'`. Administrative and Field Staff accounts can **never** be created through public self-service; they must be provisioned via trusted backend scripts or elevated directly in the database.
* **FR-1.3 Role Selection on Login:** The `/login` page provides an intuitive Role Switcher (`Citizen`, `Staff`, `Admin`) to ensure users authenticate into their intended workspace.
* **FR-1.4 Account Suspension Guard:** Suspended accounts are immediately denied access at both the client routing layer and the backend API middleware (`status = 'suspended'`).
* **FR-1.5 Seamless Demo Fallback:** In environments where live Supabase Auth credentials are not configured, the authentication layer seamlessly activates pre-configured municipal personas with localStorage persistence:
  * Admin: `elena.admin@civicfix.gov`
  * Staff: `vikram.field@civicfix.gov`
  * Citizen: `aarav.sharma@example.com`

### 3.2 Module 2: Grievance Submission & Geo-Tagging
* **FR-2.1 Categorized Reporting:** Citizens select from nine standard municipal categories:
  1. Roads and Footpaths
  2. Garbage and Cleanliness
  3. Water Supply
  4. Drainage and Sewage
  5. Streetlights and Public Electricity
  6. Parks and Public Facilities
  7. Traffic and Public Safety
  8. Environment and Fallen Trees
  9. Other Civic Issues
* **FR-2.2 Dual Geolocation Input:**
  * Auto-detection using the HTML5 Geolocation API with high accuracy GPS.
  * Interactive map pin picker powered by Leaflet, allowing citizens to drag the pin or click anywhere on the city map to adjust coordinates.
  * Street address, landmark, and ward designation capture.
* **FR-2.3 Media Upload Validation:**
  * Support for up to 5 photos per complaint.
  * Strict file type enforcement: `image/jpeg`, `image/png`, `image/webp`.
  * Maximum file size limit: 10 MB per image.
  * Storage backed by Supabase Storage bucket `issue-evidence` with public URL resolution.
* **FR-2.4 Automated Ticket Numbering:** Each report is automatically assigned a standardized municipal ticket number matching the pattern `CF-YYYY-XXXX` (e.g., `CF-2026-1042`), minted by database trigger or application generator.

### 3.3 Module 3: Smart Duplicate Prevention & Community Upvoting
* **FR-3.1 Geospatial Proximity Detection:** During report creation, when a citizen selects a category and location, the system queries for existing open tickets within a **500-meter radius**.
* **FR-3.2 Duplicate Alert Modal:** If matching complaints are found, the UI displays an alert showing nearby issues with title, distance, and current status.
* **FR-3.3 Upvoting Canonical Issues:** Instead of filing a redundant report, citizens can click "Upvote Existing Issue", incrementing the upvote count and subscribing the citizen to resolution notifications.

### 3.4 Module 4: Complaint Lifecycle & State Machine
The lifecycle transitions through verified states:
```
[reported] ──► [under_review] ──► [assigned] ──► [in_progress] ──► [resolved]
     │                                                                 │
     ├──► [rejected]                                                   ├──► [reopened]
                                                                       │         │
                                                                       │         ▼
                                                                       └──► [closed (final)]
```
* **`reported`:** Initial state upon citizen submission; unassigned.
* **`under_review`:** Municipal desk has acknowledged the ticket and is reviewing validity.
* **`assigned`:** Assigned to a specific municipal department and field officer with target SLA hours.
* **`in_progress`:** Field staff has acknowledged the assignment and commenced on-site work.
* **`resolved`:** Field staff has completed repairs, provided mandatory resolution notes, and uploaded photographic proof.
* **`rejected`:** Marked invalid (out of municipal jurisdiction, prank, private property) with mandatory reason.
* **`reopened`:** Citizen marks work as incomplete or unsatisfactory, requiring re-inspection.

### 3.5 Module 5: Resolution Proof, Citizen Rating & Reopening
* **FR-5.1 Mandatory Proof of Resolution:** Field staff cannot mark a complaint as `resolved` without submitting resolution notes and an evidence image.
* **FR-5.2 Citizen Feedback & 5-Star Rating:** Once resolved, the reporting citizen can submit a 1 to 5 star rating and detailed comments.
* **FR-5.3 Citizen Reopening Right:** If the physical condition is unsatisfactory, the citizen can click "Reopen Complaint", provide a mandatory explanation, and return the ticket to the active municipal queue.

### 3.6 Module 6: Municipal Field Staff Operations
* **FR-6.1 Personal Work Queue:** Field staff see only issues assigned to their department or individual officer profile.
* **FR-6.2 Duty Status Toggle:** Staff can update their operational availability (`available`, `on_duty`, `off_duty`).
* **FR-6.3 Internal vs. Public Notes:** Staff can post internal field notes visible strictly to staff and administrators, keeping operational logs private from public/citizen views.

### 3.7 Module 7: Administrative Command & Dispatch
* **FR-7.1 Central Ticket Triage:** Administrators can assign or reassign any complaint to any of the 7 municipal departments:
  * Public Works Department (PWD)
  * Solid Waste Management (SWM)
  * Water Supply & Sewerage Board (WSSB)
  * Electricity & Street Lighting (ESL)
  * Parks & Horticulture (P&H)
  * Traffic & Urban Mobility (TUM)
  * Environmental Protection Cell (EPC)
* **FR-7.2 SLA & Deadline Management:** Default SLA deadlines in hours (e.g., 24h, 48h, 72h) are enforced. Overdue tickets are automatically highlighted.
* **FR-7.3 Category & Department Configuration:** Admins can adjust category descriptions, department bindings, and default response times.
* **FR-7.4 User & Role Management:** Admins can view the municipal user directory, inspect account activity, and suspend or restore user accounts.
* **FR-7.5 Full Audit Trail:** Every status change, assignment, note, and edit is immutably logged in `audit_logs` with actor details and timestamps.

### 3.8 Module 8: Public Transparency & Civic Engagement
* **FR-8.1 Public Feed (`/explore`):** Filterable public directory searchable by category, status, priority, ward, and keyword.
* **FR-8.2 Interactive City Map (`/map`):** Full-screen Leaflet map displaying categorized marker pins, clustering, and quick summary popups.
* **FR-8.3 Public Landing Page (`/`):** Hero section featuring high-definition demonstration video, quick statistics, category highlights, and civic engagement call-to-actions.

---

## 4. Non-Functional Requirements (NFR)

### 4.1 Performance & Responsiveness
* **NFR-1.1 Page Load Speed:** First Contentful Paint (FCP) under 1.5 seconds; Time to Interactive (TTI) under 2.5 seconds on 4G mobile connections.
* **NFR-1.2 Map Rendering:** Smooth panning and zooming with 500+ active pins rendered via client-side Leaflet optimizations.
* **NFR-1.3 Image Compression:** Uploaded images processed with client-side preview and progressive upload.

### 4.2 Security & Data Privacy
* **NFR-2.1 Row-Level Security (RLS):** Strict PostgreSQL RLS policies ensuring citizens can only modify their own tickets, staff can only view department tickets, and admins possess supervisory rights.
* **NFR-2.2 Private Data Sanitization:** Internal staff comments and audit notes are stripped from API responses delivered to public and citizen roles (`sanitizeIssueForUser`).
* **NFR-2.3 Token Security:** Supabase Auth JWT tokens stored securely; bearer token validation on backend Express API endpoints.

### 4.3 Resilience & Dual-Mode Fallback
* **NFR-3.1 Cloud-Free Operation:** If Supabase cloud services are unavailable or unconfigured, the application automatically boots into in-memory mock mode (`mockStore.js` on backend, `localStorage` on frontend) without crashing or blocking user workflows.

### 4.4 Usability & Accessibility (a11y)
* **NFR-4.1 WCAG 2.1 AA Compliance:** Minimum color contrast ratio of 4.5:1 for body copy; accessible focus rings (`*:focus-visible`); semantic HTML elements.
* **NFR-4.2 Responsive Layouts:** Optimized for viewports ranging from 360px mobile displays up to 4K desktop command centers.

---

## 5. Success Metrics & Key Performance Indicators (KPIs)

| Metric | Target Baseline | Measurement Frequency |
|---|---|---|
| **Average Resolution Time (ART)** | < 36 Hours city-wide | Weekly / Monthly |
| **SLA Adherence Rate** | > 88% of tickets resolved within SLA | Real-time Dashboard |
| **Duplicate Suppression Rate** | > 20% of submissions redirected to upvotes | Monthly |
| **Citizen Satisfaction Score (CSAT)** | > 4.2 / 5.0 Stars | Real-time Rolling Average |
| **First-Time Fix Rate** | < 8% tickets reopened by citizens | Monthly Audit |

---

## 6. Release Scope & Future Roadmap

### Phase 1: MVP & Core Redressal (Current Production Baseline)
* Full React 18 + Vite frontend with role-based Citizen, Staff, and Admin portals.
* Node.js + Express REST API backend with health checks and mock/Supabase dual engine.
* PostgreSQL 15 database schema with 5 migrations, RLS policies, and storage bucket setup.
* Interactive Leaflet map, photo uploads, 500m duplicate detection, upvoting, and rating.

### Phase 2: Advanced Integrations & Automation
* **PostGIS Native Geo-Queries:** Transition from client-side Haversine distance calculations to PostGIS spatial indexes (`ST_DWithin`).
* **Automated Citizen Notifications:** SMS and WhatsApp dispatch via Twilio / Gupshup for status milestones.
* **AI Computer Vision Triage:** Automated pothole/garbage severity classification via Gemini Vision API or TensorFlow.js.
* **Offline-First PWA:** Service worker caching for field workers operating in low-connectivity underground or fringe urban zones.

