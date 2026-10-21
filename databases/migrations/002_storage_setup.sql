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
