-- CivicFix: Smart City Issue Reporting & Management Platform
-- Migration 005: Trusted Administrative Account Elevation & Provisioning Guide
--
-- STRICT SECURITY MANDATE:
-- Public registration creates 'citizen' accounts ONLY.
-- Administrative and Staff roles MUST be granted by a trusted database administrator
-- or via the backend provisioning utility (backend/src/scripts/provision-admin.js).

-- =========================================================================
-- OPTION 1: ELEVATE AN EXISTING REGISTERED USER TO ADMIN OR STAFF
-- =========================================================================
-- Step 1: Have the municipal employee register through the CivicFix portal
--         (or sign up via Supabase Auth).
-- Step 2: Execute ONE of the following statements in the Supabase SQL Editor:

-- Elevate to Municipal Administrator (Full portal & oversight authority):
UPDATE public.profiles
SET 
  role = 'admin',
  department = 'Central Municipal Operations',
  status = 'active',
  updated_at = NOW()
WHERE email = 'elena.admin@civicfix.gov';

-- Elevate to Field Staff (Public Works Department):
UPDATE public.profiles
SET 
  role = 'staff',
  department = 'Public Works Department (PWD)',
  status = 'active',
  updated_at = NOW()
WHERE email = 'vikram.field@civicfix.gov';

-- Elevate to Field Staff (Water Supply & Sewerage Board):
UPDATE public.profiles
SET 
  role = 'staff',
  department = 'Water Supply & Sewerage Board',
  status = 'active',
  updated_at = NOW()
WHERE email = 'anil.water@civicfix.gov';

-- =========================================================================
-- OPTION 2: SUSPEND OR RESTORE AN ACCOUNT
-- =========================================================================
-- Suspended users are immediately denied access by both backend API middleware
-- and frontend session validation.

-- Suspend account:
-- UPDATE public.profiles SET status = 'suspended' WHERE email = 'violator@example.com';

-- Restore account:
-- UPDATE public.profiles SET status = 'active' WHERE email = 'reinstated@example.com';

-- =========================================================================
-- OPTION 3: VERIFY CURRENT ACTIVE ROLES
-- =========================================================================
SELECT id, name, email, role, department, status, created_at
FROM public.profiles
ORDER BY role, created_at DESC;
