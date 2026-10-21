# CivicFix — Database Documentation & Migrations

This directory contains the database architecture, schema definitions, migrations, Row-Level Security (RLS) policies, and seed data for the **CivicFix** platform.

---

## 📁 Directory Structure

```
databases/
├── migrations/
│   ├── 001_initial_schema.sql         # Core tables, triggers, ENUMs, ticket generator
│   ├── 002_storage_setup.sql          # Supabase storage bucket (`issue-evidence`) & mime types
│   ├── 003_rls_security_policies.sql  # Row-Level Security policies for citizen/staff/admin
│   └── 004_seed_data.sql              # Initial demo data & staff profiles
├── seeds/
│   └── seed_data.sql                  # Standalone seed data script
├── schema.sql                         # Consolidated schema script (001 + 002 + 003)
├── SUPABASE_GUIDE.md                  # Detailed Supabase setup and administration guide
└── README.md                          # This documentation file
```

---

## 🗄️ Database Tables Overview

| Table | Purpose | Access Control |
|---|---|---|
| `profiles` | Extended user accounts (citizen, staff, admin, department, phone) | Public read for names/avatars; self-edit for contact info; admin only for role changes |
| `issues` | Civic complaints (potholes, garbage, water, streetlights, etc.) | Public read for active issues; citizen can insert own; staff can update status in dept; admin full control |
| `issue_images` | Evidence photos associated with issues and resolutions | Public read; issue creator or resolver can insert |
| `issue_updates` | Timeline audit log / status history entries | Public read for citizen updates; internal notes restricted to staff and admins |
| `staff_assignments`| Department assignment & field duty allocations | Assigned staff and admins |
| `notifications` | In-app alerts for ticket updates, assignments, comments | Private to receiving user (`user_id = auth.uid()`) |
| `issue_feedback` | Citizen star ratings and reviews for resolved issues | Public read; citizen owner can insert |

---

## 🚀 Quick Setup Instructions

### Option 1: Supabase Dashboard (Recommended)

1. Log in to [Supabase](https://supabase.com) and create or open your project.
2. Open the **SQL Editor** in the Supabase Dashboard.
3. Either:
   - Run `schema.sql` (contains complete tables, triggers, storage, and RLS policies all-in-one).
   - Or run migration files sequentially in order:
     1. `migrations/001_initial_schema.sql`
     2. `migrations/002_storage_setup.sql`
     3. `migrations/003_rls_security_policies.sql`
     4. `migrations/004_seed_data.sql` *(optional, for sample data)*

### Option 2: Supabase CLI

```bash
# Link project
npx supabase link --project-ref <your-project-ref>

# Push migrations to remote database
npx supabase db push
```

### Option 3: Local PostgreSQL

If using a local PostgreSQL 15+ instance:
```bash
psql -U postgres -d civicfix -f schema.sql
psql -U postgres -d civicfix -f seeds/seed_data.sql
```

---

## 🔐 Security Features

1. **Automatic Citizen Role Enforcement**: Trigger `public.handle_new_user()` enforces `role = 'citizen'` on every signup.
2. **Prevent Client Privilege Escalation**: Role elevation to `staff` or `admin` must be executed through database administrative queries or by existing admins.
3. **Storage Quotas & Restrictions**: 10MB limit per image, restricted to `image/jpeg`, `image/png`, and `image/webp`.
