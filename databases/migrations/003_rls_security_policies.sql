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
DROP POLICY IF EXISTS "Users view own notifications" ON public.notifications;
CREATE POLICY "Users view own notifications" ON public.notifications
  FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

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
