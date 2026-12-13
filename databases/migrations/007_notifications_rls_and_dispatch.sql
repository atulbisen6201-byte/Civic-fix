-- CivicFix: Smart City Issue Reporting & Management Platform
-- Migration 007: Notifications RLS Insert Policy & Schema Alignment
-- Ensures that Admins, Staff, and authenticated users can insert notifications for recipients,
-- and users can view and update their own notifications.

-- 1. NOTIFICATIONS ROW-LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users (Staff and Admin or system events) to insert notifications
DROP POLICY IF EXISTS "Authenticated users insert notifications" ON public.notifications;
CREATE POLICY "Authenticated users insert notifications"
  ON public.notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Ensure users can read their own notifications (and admins can view all)
DROP POLICY IF EXISTS "Users view own notifications" ON public.notifications;
CREATE POLICY "Users view own notifications"
  ON public.notifications
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- Ensure users can update (mark as read) their own notifications
DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users update own notifications"
  ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

