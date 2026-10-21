# CivicFix Backend — Supabase Database, Storage & Security Guide

This folder contains the complete, production-grade PostgreSQL migrations, Row-Level Security (RLS) policies, storage bucket configuration, and seed data for the **CivicFix** platform.

---

## 📁 Migration Structure

| File | Purpose | Description |
|---|---|---|
| [`001_initial_schema.sql`](./migrations/001_initial_schema.sql) | Core Database Schema | Defines `profiles`, `issues`, `issue_images`, `issue_updates`, `staff_assignments`, `notifications`, and `issue_feedback` tables with foreign keys, checks, indexes, and automatic ticket generation. Also sets up the secure user signup trigger. |
| [`002_storage_setup.sql`](./migrations/002_storage_setup.sql) | Storage Configuration | Configures the `issue-evidence` storage bucket with a 10MB file limit and MIME restrictions (`image/jpeg`, `image/png`, `image/webp`), plus storage RLS. |
| [`003_rls_security_policies.sql`](./migrations/003_rls_security_policies.sql) | Security & Authorization | Enables strict Row Level Security across all tables, ensuring citizens only access their own private records, staff manage their assignments, and admins retain backend-enforced oversight. |
| [`004_seed_data.sql`](./migrations/004_seed_data.sql) | Initial Seed Data | Populates initial demo profiles, civic issues across categories, photographic attachments, auditable updates, and staff assignments. |

---

## 🛠️ Step-by-Step Supabase Setup Instructions

### 1. Create a Supabase Project
1. Log in to [supabase.com](https://supabase.com/) and click **"New Project"**.
2. Select your organization, name your project `CivicFix`, choose a database region close to your users, and generate a strong database password.

### 2. Run the Database Migrations
You can apply the migrations using either the **Supabase Dashboard SQL Editor** or the **Supabase CLI**:

#### Option A: Supabase Dashboard (Recommended for quick setup)
1. Go to your Supabase Project Dashboard -> **SQL Editor**.
2. Run the migration files in this exact sequence:
   1. Paste and run [`migrations/001_initial_schema.sql`](./migrations/001_initial_schema.sql)
   2. Paste and run [`migrations/002_storage_setup.sql`](./migrations/002_storage_setup.sql)
   3. Paste and run [`migrations/003_rls_security_policies.sql`](./migrations/003_rls_security_policies.sql)
   4. *(Optional for demo data)* Paste and run [`migrations/004_seed_data.sql`](./migrations/004_seed_data.sql)

#### Option B: Supabase CLI
```bash
# Link your local project
npx supabase link --project-ref <your-project-ref>

# Push the migrations
npx supabase db push
```

---

## 🔐 Security Architecture & Row Level Security (RLS)

### 1. Preventing Client-Side Privilege Escalation
* When a user creates an account via `supabase.auth.signUp()`, the PostgreSQL trigger `public.handle_new_user()` **always** forces `role = 'citizen'`.
* Client payloads requesting `role: 'admin'` or `role: 'staff'` are strictly ignored at the database layer.
* Role elevation can only be executed by an existing administrator or directly in the SQL editor:
  ```sql
  -- Elevate an officer to staff:
  UPDATE public.profiles SET role = 'staff', department = 'Public Works Department (PWD)' WHERE email = 'officer@civicfix.gov';

  -- Elevate a supervisor to admin:
  UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@civicfix.gov';
  ```

### 2. Table-by-Table Authorization Rules
* **`profiles`**: Public read for display names and avatars. Users can only update their own contact details and cannot modify their role or status. Admins have full access.
* **`issues`**: Public users and citizens can view active non-rejected complaints or their own filed records. Citizens can file issues where `citizen_id = auth.uid()`. Staff can update work progress on issues assigned to their department. Admins can triage, reclassify, or reject any complaint.
* **`issue_images`**: Public read. Authenticated users can insert images linked to their issues or resolutions.
* **`issue_updates`**: Citizens can view public updates (`is_internal = false`). Confidential operational notes (`is_internal = true`) are strictly restricted to staff and admins.
* **`staff_assignments`**: Visible to assigned staff and admins. Managed exclusively by administrators.
* **`notifications`**: Private; users can only view and update their own notifications (`user_id = auth.uid()`).
* **`issue_feedback`**: Visible to all; citizens can only insert feedback for resolved issues they reported.

### 3. Service-Role Key Safety
* The frontend **only** uses the public `anon` key (`VITE_SUPABASE_ANON_KEY`).
* The sensitive `service_role` key is **never** included in frontend code or client bundles.

---

## 🗄️ Storage Bucket Setup (`issue-evidence`)
* **Bucket ID**: `issue-evidence`
* **Visibility**: Public read (for displaying photos on maps, feeds, and detail cards).
* **Upload Permissions**: Authenticated users can upload to `issues/` and `resolutions/`.
* **File Constraints**: Maximum 10MB per file; restricted to `image/jpeg`, `image/png`, and `image/webp`.

---

## ⚙️ Connecting Frontend to Supabase
1. Copy your Supabase Project URL and Anon Key from **Project Settings -> API**.
2. Add them to your `.env` file:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```
3. Restart your development server:
   ```bash
   npm run dev
   ```
4. If valid credentials are provided, CivicFix automatically transitions from the local storage demo mode to live Supabase database and storage synchronization!
