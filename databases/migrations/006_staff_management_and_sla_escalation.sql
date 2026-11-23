-- CivicFix: Smart City Issue Reporting & Management Platform
-- Migration 006: Staff Invitation Lifecycle Management, SLA Escalation & Bulk Triage
-- Target Tables: public.staff_invitations, public.issues (alteration)

-- 1. ADD SLA ESCALATION TRACKING COLUMNS TO ISSUES TABLE
-- Verified column name for SLA deadline: target_resolution_date TIMESTAMPTZ
ALTER TABLE public.issues 
  ADD COLUMN IF NOT EXISTS is_escalated BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS escalated_at TIMESTAMPTZ;

-- Performance index for high-throughput SLA overdue scans (idempotent composite index)
CREATE INDEX IF NOT EXISTS idx_issues_sla_scan 
  ON public.issues (status, is_escalated, target_resolution_date);

-- 2. STAFF INVITATIONS TABLE (Admin-governed lifecycle with SHA-256 token hashing)
CREATE TABLE IF NOT EXISTS public.staff_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  department TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'staff' CHECK (role IN ('staff', 'admin')),
  token_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  invited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  accepted_at TIMESTAMPTZ
);

-- Fast lookup indexes
CREATE INDEX IF NOT EXISTS idx_staff_invitations_email ON public.staff_invitations(email);
CREATE INDEX IF NOT EXISTS idx_staff_invitations_status ON public.staff_invitations(status);
CREATE INDEX IF NOT EXISTS idx_staff_invitations_token_hash ON public.staff_invitations(token_hash);

-- 3. ROW-LEVEL SECURITY (RLS) FOR STAFF INVITATIONS
ALTER TABLE public.staff_invitations ENABLE ROW LEVEL SECURITY;

-- Requirement: Define both USING and WITH CHECK for appropriate RLS policies
DROP POLICY IF EXISTS "Admins can view staff invitations" ON public.staff_invitations;
CREATE POLICY "Admins can view staff invitations"
  ON public.staff_invitations
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert staff invitations" ON public.staff_invitations;
CREATE POLICY "Admins can insert staff invitations"
  ON public.staff_invitations
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update staff invitations" ON public.staff_invitations;
CREATE POLICY "Admins can update staff invitations"
  ON public.staff_invitations
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete staff invitations" ON public.staff_invitations;
CREATE POLICY "Admins can delete staff invitations"
  ON public.staff_invitations
  FOR DELETE
  TO authenticated
  USING (public.is_admin());
