# CivicFix — Backend API Service

A lightweight, high-performance Node.js & Express REST API service for the **CivicFix** civic complaint management ecosystem.

---

## 📁 Directory Structure

```
backend/
├── src/
│   ├── config/
│   │   └── supabase.js             # Supabase client / credentials loader
│   ├── data/
│   │   └── mockStore.js            # In-memory data store with demo complaints & staff
│   ├── middleware/
│   │   ├── auth.js                 # JWT & role authorization middleware
│   │   └── errorHandler.js         # Global error handler & 404 handler
│   ├── routes/
│   │   ├── health.routes.js        # /api and /api/health status endpoints
│   │   ├── issues.routes.js        # /api/issues CRUD, upvotes, status, feedback
│   │   ├── notifications.routes.js # /api/notifications alert management
│   │   ├── staff.routes.js         # /api/staff directory and assignments
│   │   └── stats.routes.js         # /api/stats civic analytics & KPIs
│   └── server.js                   # Express application entry point
├── .env.example                    # Sample environment variables
├── .env                            # Local environment configuration
├── package.json                    # Backend dependencies and run scripts
└── README.md                       # This documentation file
```

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Default variables:
```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# Optional: Supabase credentials
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Start the Server

- **Development Mode** (with automatic reload on file changes):
  ```bash
  npm run dev
  ```
- **Production Mode**:
  ```bash
  npm start
  ```

---

## 📡 API Endpoints Reference

### 1. Health & Status
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api` | Service overview & database connection status |
| `GET` | `/api/health` | Uptime and memory health metrics |

### 2. Complaints & Issues (`/api/issues`)
| Method | Endpoint | Description | Query / Body Params |
|---|---|---|---|
| `GET` | `/api/issues` | List all issues | Filter by `status`, `category`, `priority`, `ward`, `search`, `citizen_id`, `assigned_staff_id`, `sortBy` |
| `GET` | `/api/issues/:id` | Get issue details by ID or ticket number | e.g. `/api/issues/CF-2026-0001` |
| `POST` | `/api/issues` | Create new complaint | `{ title, description, category, location, priority, images }` |
| `PATCH` | `/api/issues/:id/status` | Update issue status | `{ status, resolution_notes, resolution_evidence_url, rejection_reason }` |
| `POST` | `/api/issues/:id/upvote` | Upvote an issue | Increments public upvote counter |
| `POST` | `/api/issues/:id/comments` | Add public comment or internal staff note | `{ content, user_name, user_role, is_internal }` |
| `POST` | `/api/issues/:id/feedback` | Citizen rating & review after resolution | `{ rating: 5, comment: "Fixed quickly!" }` |

### 3. Analytics & Statistics (`/api/stats`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/stats/dashboard` | Total, resolved, in-progress, pending counts & resolution rate % |
| `GET` | `/api/stats/categories` | Complaints breakdown by civic category |

### 4. Staff Management (`/api/staff`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/staff` | Directory of municipal officers, active load & status |
| `POST` | `/api/staff/assign` | Assign ticket to an officer: `{ complaint_id, staff_id, department }` |

### 5. Notifications (`/api/notifications`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/notifications` | User notifications (optional `?user_id=...`) |
| `PATCH` | `/api/notifications/:id/read` | Mark single notification as read |
| `PATCH` | `/api/notifications/read-all` | Mark all notifications as read |
