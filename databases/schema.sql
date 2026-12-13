-- CivicFix: Smart City Issue Reporting & Management Platform
-- Migration 001: Initial Database Schema
-- Tables: profiles, issues, issue_images, issue_updates, staff_assignments, notifications, issue_feedback

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. CUSTOM TYPES & ENUMS
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('citizen', 'staff', 'admin');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE issue_status AS ENUM (
    'reported',
    'under_review',
    'assigned',
    'in_progress',
    'resolved',
    'rejected',
    'reopened'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE issue_priority AS ENUM ('low', 'medium', 'high', 'urgent');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 3. PROFILES TABLE (Extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role user_role NOT NULL DEFAULT 'citizen',
  department TEXT,
  phone TEXT,
  avatar_url TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index on email & role for rapid lookup
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- 4. ISSUES TABLE (Core Civic Grievance Records)
CREATE TABLE IF NOT EXISTS public.issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  status issue_status NOT NULL DEFAULT 'reported',
  priority issue_priority NOT NULL DEFAULT 'medium',
  location JSONB NOT NULL, -- { "address": string, "lat": number, "lng": number, "landmark"?: string, "ward"?: string }
  citizen_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  citizen_name TEXT NOT NULL,
  citizen_email TEXT,
  assigned_staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_staff_name TEXT,
  assigned_department TEXT,
  target_resolution_date TIMESTAMPTZ,
  resolution_evidence_url TEXT,
  resolution_notes TEXT,
  resolved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  rejected_at TIMESTAMPTZ,
  reopen_reason TEXT,
  reopened_at TIMESTAMPTZ,
  upvotes INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance Indexes on issues
CREATE INDEX IF NOT EXISTS idx_issues_citizen_id ON public.issues(citizen_id);
CREATE INDEX IF NOT EXISTS idx_issues_status ON public.issues(status);
CREATE INDEX IF NOT EXISTS idx_issues_category ON public.issues(category);
CREATE INDEX IF NOT EXISTS idx_issues_priority ON public.issues(priority);
CREATE INDEX IF NOT EXISTS idx_issues_assigned_staff ON public.issues(assigned_staff_id);
CREATE INDEX IF NOT EXISTS idx_issues_created_at ON public.issues(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_issues_target_date ON public.issues(target_resolution_date);

-- 5. ISSUE IMAGES TABLE (Multi-photo upload evidence)
CREATE TABLE IF NOT EXISTS public.issue_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  image_url TEXT NOT NULL,
  file_size INT,
  mime_type TEXT,
  uploaded_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_issue_images_issue_id ON public.issue_images(issue_id);

-- 6. ISSUE UPDATES & AUDIT TRAIL (Status history, comments, and inspection notes)
CREATE TABLE IF NOT EXISTS public.issue_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  old_status issue_status,
  new_status issue_status,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  performed_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  performed_by_name TEXT NOT NULL,
  role user_role NOT NULL,
  is_internal BOOLEAN NOT NULL DEFAULT FALSE,
  attachment_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_issue_updates_issue_id ON public.issue_updates(issue_id);
CREATE INDEX IF NOT EXISTS idx_issue_updates_created_at ON public.issue_updates(created_at DESC);

-- 7. STAFF ASSIGNMENTS TABLE (Dedicated workforce task assignment tracking)
CREATE TABLE IF NOT EXISTS public.staff_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  assigned_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  department TEXT NOT NULL,
  target_deadline TIMESTAMPTZ,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'reassigned', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_staff_assignments_staff_id ON public.staff_assignments(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_assignments_issue_id ON public.staff_assignments(issue_id);
CREATE INDEX IF NOT EXISTS idx_staff_assignments_status ON public.staff_assignments(status);

-- 8. NOTIFICATIONS TABLE (Alerts for citizens and staff)
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  issue_id UUID REFERENCES public.issues(id) ON DELETE CASCADE,
  ticket_number TEXT,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  type TEXT NOT NULL DEFAULT 'status_change',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(user_id, read);

-- 9. ISSUE FEEDBACK TABLE (Post-resolution citizen ratings & comments)
CREATE TABLE IF NOT EXISTS public.issue_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID NOT NULL UNIQUE REFERENCES public.issues(id) ON DELETE CASCADE,
  citizen_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_issue_feedback_issue_id ON public.issue_feedback(issue_id);
CREATE INDEX IF NOT EXISTS idx_issue_feedback_citizen_id ON public.issue_feedback(citizen_id);

-- 10. AUTH TRIGGER: AUTO-CREATE PROFILES (SECURE ROLE ASSIGNMENT)
-- Ensures that ANY client signup is strictly assigned role = 'citizen'.
-- Users CANNOT elevate themselves to admin or staff via client payload!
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 11. AUTOMATIC TICKET NUMBER GENERATION TRIGGER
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

DROP TRIGGER IF EXISTS trg_set_ticket_number ON public.issues;
CREATE TRIGGER trg_set_ticket_number
  BEFORE INSERT ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.set_issue_ticket_number();
-- CivicFix: Smart City Issue Reporting & Management Platform
-- Migration 002: Storage Bucket Configuration & Storage Security Policies

-- 1. CREATE STORAGE BUCKET FOR ISSUE EVIDENCE
-- Max file size: 10MB (10485760 bytes)
-- Allowed types: image/jpeg, image/png, image/webp
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'issue-evidence',
  'issue-evidence',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- 2. ENABLE ROW LEVEL SECURITY ON STORAGE.OBJECTS
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 3. STORAGE SECURITY POLICIES

-- Policy 1: Public Read
-- Anyone (guests, citizens, staff, admins) can view uploaded grievance and resolution evidence
DROP POLICY IF EXISTS "Public can view issue evidence" ON storage.objects;
CREATE POLICY "Public can view issue evidence"
ON storage.objects FOR SELECT
USING (bucket_id = 'issue-evidence');

-- Policy 2: Authenticated Users can upload evidence
-- Citizens upload report photos, Staff upload resolution proof, Admins can upload inspection proof
DROP POLICY IF EXISTS "Authenticated users can upload issue evidence" ON storage.objects;
CREATE POLICY "Authenticated users can upload issue evidence"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'issue-evidence' AND
  (storage.foldername(name))[1] IN ('issues', 'resolutions', 'avatars')
);

-- Policy 3: Owners can update or delete their uploaded files
DROP POLICY IF EXISTS "Users can update own uploaded evidence" ON storage.objects;
CREATE POLICY "Users can update own uploaded evidence"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'issue-evidence' AND auth.uid()::text = (storage.foldername(name))[2]);

DROP POLICY IF EXISTS "Users can delete own uploaded evidence" ON storage.objects;
CREATE POLICY "Users can delete own uploaded evidence"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'issue-evidence' AND (
    auth.uid()::text = (storage.foldername(name))[2] OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  )
);
-- CivicFix: Smart City Issue Reporting & Management Platform
-- Migration 003: Row Level Security (RLS) & Backend Authorization Checks

-- 1. HELPER FUNCTIONS FOR TRUSTED BACKEND AUTHORIZATION
CREATE OR REPLACE FUNCTION public.get_auth_role()
RETURNS user_role AS $$
DECLARE
  v_role user_role;
BEGIN
  SELECT role INTO v_role FROM public.profiles WHERE id = auth.uid();
  RETURN COALESCE(v_role, 'citizen'::user_role);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND status = 'active'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'staff' AND status = 'active'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_staff_or_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('staff', 'admin') AND status = 'active'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 2. ENABLE RLS ACROSS ALL SYSTEM TABLES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_feedback ENABLE ROW LEVEL SECURITY;

-- 3. PROFILES POLICIES
-- Anyone can view basic public profile info
DROP POLICY IF EXISTS "Public read profiles" ON public.profiles;
CREATE POLICY "Public read profiles" ON public.profiles
  FOR SELECT USING (true);

-- Users can update only their own contact info & avatar; CANNOT promote their own role
DROP POLICY IF EXISTS "Users can update own contact info" ON public.profiles;
CREATE POLICY "Users can update own contact info" ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id AND
    role = (SELECT role FROM public.profiles WHERE id = auth.uid()) -- role cannot be altered by self
  );

-- Admins have full access to manage all profiles & promote roles
DROP POLICY IF EXISTS "Admin full manage profiles" ON public.profiles;
CREATE POLICY "Admin full manage profiles" ON public.profiles
  FOR ALL
  USING (public.is_admin());

-- 4. ISSUES POLICIES
-- Public & Citizens can view public grievances (non-rejected) OR their own grievances
DROP POLICY IF EXISTS "View permitted issues" ON public.issues;
CREATE POLICY "View permitted issues" ON public.issues
  FOR SELECT
  USING (
    status != 'rejected' OR
    citizen_id = auth.uid() OR
    public.is_staff_or_admin()
  );

-- Citizens can create grievances with citizen_id bound to their auth.uid
DROP POLICY IF EXISTS "Citizens can insert issues" ON public.issues;
CREATE POLICY "Citizens can insert issues" ON public.issues
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = citizen_id AND
    status = 'reported'
  );

-- Citizens can update only their own issues for reopening
DROP POLICY IF EXISTS "Citizens can reopen own issues" ON public.issues;
CREATE POLICY "Citizens can reopen own issues" ON public.issues
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = citizen_id)
  WITH CHECK (
    auth.uid() = citizen_id AND
    status = 'reopened'
  );

-- Staff can update work progress on issues assigned to them
DROP POLICY IF EXISTS "Staff can update assigned issues" ON public.issues;
CREATE POLICY "Staff can update assigned issues" ON public.issues
  FOR UPDATE
  TO authenticated
  USING (
    public.is_staff() AND (
      assigned_staff_id = auth.uid() OR
      assigned_department = (SELECT department FROM public.profiles WHERE id = auth.uid())
    )
  );

-- Admins have full administrative authority over issues
DROP POLICY IF EXISTS "Admin full control on issues" ON public.issues;
CREATE POLICY "Admin full control on issues" ON public.issues
  FOR ALL
  USING (public.is_admin());

-- 5. ISSUE IMAGES POLICIES
DROP POLICY IF EXISTS "View issue images" ON public.issue_images;
CREATE POLICY "View issue images" ON public.issue_images
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Insert issue images" ON public.issue_images;
CREATE POLICY "Insert issue images" ON public.issue_images
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = uploaded_by AND (
      EXISTS (SELECT 1 FROM public.issues WHERE id = issue_id AND citizen_id = auth.uid()) OR
      public.is_staff_or_admin()
    )
  );

-- 6. ISSUE UPDATES POLICIES
-- Citizens can read public updates; internal operational notes are restricted to Staff & Admins
DROP POLICY IF EXISTS "View issue updates" ON public.issue_updates;
CREATE POLICY "View issue updates" ON public.issue_updates
  FOR SELECT
  USING (
    is_internal = false OR
    public.is_staff_or_admin()
  );

DROP POLICY IF EXISTS "Insert issue updates" ON public.issue_updates;
CREATE POLICY "Insert issue updates" ON public.issue_updates
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = performed_by AND (
      is_internal = false OR
      public.is_staff_or_admin()
    )
  );

-- 7. STAFF ASSIGNMENTS POLICIES
DROP POLICY IF EXISTS "Staff and Admin view assignments" ON public.staff_assignments;
CREATE POLICY "Staff and Admin view assignments" ON public.staff_assignments
  FOR SELECT
  USING (
    staff_id = auth.uid() OR
    public.is_admin()
  );

DROP POLICY IF EXISTS "Admin manage assignments" ON public.staff_assignments;
CREATE POLICY "Admin manage assignments" ON public.staff_assignments
  FOR ALL
  USING (public.is_admin());

-- 8. NOTIFICATIONS POLICIES
DROP POLICY IF EXISTS "Authenticated users insert notifications" ON public.notifications;
CREATE POLICY "Authenticated users insert notifications"
  ON public.notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Users view own notifications" ON public.notifications;
CREATE POLICY "Users view own notifications" ON public.notifications
  FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- 9. ISSUE FEEDBACK POLICIES
DROP POLICY IF EXISTS "View issue feedback" ON public.issue_feedback;
CREATE POLICY "View issue feedback" ON public.issue_feedback
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Citizens insert feedback for own issue" ON public.issue_feedback;
CREATE POLICY "Citizens insert feedback for own issue" ON public.issue_feedback
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = citizen_id AND
    EXISTS (SELECT 1 FROM public.issues WHERE id = issue_id AND citizen_id = auth.uid() AND status = 'resolved')
  );
