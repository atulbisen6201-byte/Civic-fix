-- CivicFix: Smart City Issue Reporting & Management Platform
-- Migration 004: Seed Data (Demo Profiles, Issues, Images, Updates, and Assignments)

-- Note: In a production Supabase instance, profiles are linked to auth.users.
-- This seed script provides sample profiles and issues for testing and evaluation.

-- 1. SEED PROFILES
INSERT INTO public.profiles (id, name, email, role, department, phone, avatar_url, status)
VALUES
  (
    '00000000-0000-0000-0000-000000000001',
    'Elena Rostova',
    'elena.admin@civicfix.gov',
    'admin',
    'Central Municipal Operations',
    '+91 98000 11223',
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=160&q=80',
    'active'
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    'Vikram Patel',
    'vikram.field@civicfix.gov',
    'staff',
    'Public Works Department (PWD)',
    '+91 99887 76655',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80',
    'active'
  ),
  (
    '00000000-0000-0000-0000-000000000003',
    'Anil Kumar',
    'anil.water@civicfix.gov',
    'staff',
    'Water Supply & Sewerage Board',
    '+91 98112 33445',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80',
    'active'
  ),
  (
    '00000000-0000-0000-0000-000000000004',
    'Aarav Sharma',
    'aarav.sharma@example.com',
    'citizen',
    NULL,
    '+91 98765 43210',
    'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&q=80',
    'active'
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  role = EXCLUDED.role,
  department = EXCLUDED.department;

-- 2. SEED ISSUES
INSERT INTO public.issues (
  id,
  ticket_number,
  title,
  description,
  category,
  status,
  priority,
  location,
  citizen_id,
  citizen_name,
  citizen_email,
  assigned_staff_id,
  assigned_staff_name,
  assigned_department,
  target_resolution_date,
  upvotes
)
VALUES
  (
    '11111111-1111-1111-1111-111111111101',
    'CF-2025-101',
    'Massive pothole cluster near Metro Pillar 42',
    'Deep potholes spanning across both lanes right before the intersection. Multiple two-wheelers have skid during rainfall. Urgent asphalt resurfacing required.',
    'Roads and Footpaths',
    'in_progress',
    'urgent',
    '{"address": "Near Metro Pillar 42, Outer Ring Road, Ward 24", "lat": 28.6139, "lng": 77.2090, "landmark": "Opposite Metro Gate 3", "ward": "Ward 24 - Central"}',
    '00000000-0000-0000-0000-000000000004',
    'Aarav Sharma',
    'aarav.sharma@example.com',
    '00000000-0000-0000-0000-000000000002',
    'Vikram Patel',
    'Public Works Department (PWD)',
    NOW() + INTERVAL '24 hours',
    42
  ),
  (
    '11111111-1111-1111-1111-111111111102',
    'CF-2025-102',
    'Overflowing community waste bin attracting stray cattle',
    'The solid waste collection bin has not been cleared for 4 days. Waste is spilling onto the pedestrian walkway creating foul odor and hygiene hazards.',
    'Garbage and Cleanliness',
    'reported',
    'high',
    '{"address": "Main Market Square, Sector 12", "lat": 28.6250, "lng": 77.2180, "landmark": "Next to Community Health Center", "ward": "Ward 12 - North East"}',
    '00000000-0000-0000-0000-000000000004',
    'Aarav Sharma',
    'aarav.sharma@example.com',
    NULL,
    NULL,
    'Solid Waste Management',
    NOW() + INTERVAL '18 hours',
    28
  ),
  (
    '11111111-1111-1111-1111-111111111103',
    'CF-2025-103',
    'Broken main pipeline leaking potable water onto roadway',
    'Treated drinking water pipe ruptured underneath the sidewalk. Clean water has been gushing out continuously since early morning.',
    'Water Supply',
    'resolved',
    'urgent',
    '{"address": "Crossroad 4, Green Glen Layout, Ward 08", "lat": 28.6010, "lng": 77.2210, "landmark": "Near Government High School", "ward": "Ward 08 - South"}',
    '00000000-0000-0000-0000-000000000004',
    'Aarav Sharma',
    'aarav.sharma@example.com',
    '00000000-0000-0000-0000-000000000003',
    'Anil Kumar',
    'Water Supply & Sewerage Board',
    NOW() - INTERVAL '6 hours',
    65
  )
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  status = EXCLUDED.status;

-- 3. SEED ISSUE IMAGES
INSERT INTO public.issue_images (issue_id, storage_path, image_url, uploaded_by)
VALUES
  (
    '11111111-1111-1111-1111-111111111101',
    'issues/demo/pothole.jpg',
    'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=800&q=80',
    '00000000-0000-0000-0000-000000000004'
  ),
  (
    '11111111-1111-1111-1111-111111111102',
    'issues/demo/waste.jpg',
    'https://images.unsplash.com/photo-1605600659908-0ef719419d41?auto=format&fit=crop&w=800&q=80',
    '00000000-0000-0000-0000-000000000004'
  ),
  (
    '11111111-1111-1111-1111-111111111103',
    'issues/demo/water.jpg',
    'https://images.unsplash.com/photo-1541888946425-d0fbb1861593?auto=format&fit=crop&w=800&q=80',
    '00000000-0000-0000-0000-000000000004'
  )
ON CONFLICT DO NOTHING;

-- 4. SEED ISSUE UPDATES (Timeline & Audit History)
INSERT INTO public.issue_updates (issue_id, old_status, new_status, title, description, performed_by, performed_by_name, role)
VALUES
  (
    '11111111-1111-1111-1111-111111111101',
    NULL,
    'reported',
    'Grievance Lodged',
    'Report registered by citizen via CivicFix mobile portal with GPS coordinates.',
    '00000000-0000-0000-0000-000000000004',
    'Aarav Sharma',
    'citizen'
  ),
  (
    '11111111-1111-1111-1111-111111111101',
    'reported',
    'assigned',
    'Assigned to PWD',
    'Triaged and allocated to field officer Vikram Patel (Public Works Department).',
    '00000000-0000-0000-0000-000000000001',
    'Elena Rostova',
    'admin'
  ),
  (
    '11111111-1111-1111-1111-111111111103',
    'in_progress',
    'resolved',
    'Pipeline Restored & Pressure Tested',
    'Pipeline coupling replaced and pressurized. Pressure testing passed with zero leaks.',
    '00000000-0000-0000-0000-000000000003',
    'Anil Kumar',
    'staff'
  )
ON CONFLICT DO NOTHING;

-- 5. SEED STAFF ASSIGNMENTS
INSERT INTO public.staff_assignments (issue_id, staff_id, assigned_by, department, target_deadline, notes, status)
VALUES
  (
    '11111111-1111-1111-1111-111111111101',
    '00000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000001',
    'Public Works Department (PWD)',
    NOW() + INTERVAL '24 hours',
    'High traffic artery, deploy asphalt hot-mix patch team.',
    'active'
  )
ON CONFLICT DO NOTHING;

-- 6. SEED FEEDBACK
INSERT INTO public.issue_feedback (issue_id, citizen_id, rating, comment)
VALUES
  (
    '11111111-1111-1111-1111-111111111103',
    '00000000-0000-0000-0000-000000000004',
    5,
    'Repaired within 12 hours of reporting. Excellent rapid response by municipal hydro team!'
  )
ON CONFLICT (issue_id) DO NOTHING;
