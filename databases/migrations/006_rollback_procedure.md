# Migration 006 Rollback & Data Preservation Procedure

## Target Changes
- `public.staff_invitations` table
- `public.issues` columns: `is_escalated`, `escalated_at`, index `idx_issues_sla_scan`

---

## 1. Safety Mandate
**Never execute destructive `DROP TABLE` or `ALTER TABLE ... DROP COLUMN` without explicit human confirmation and completed data export.**

---

## 2. Pre-Rollback Data Export & Verification Check
Run this SQL script to check for genuine operational data and export records:

```sql
-- Step 2.1: Count records to check if real data exists
SELECT COUNT(*) AS total_invitations FROM public.staff_invitations;
SELECT COUNT(*) AS total_escalated FROM public.issues WHERE is_escalated = TRUE;
```

If `total_invitations > 0` or `total_escalated > 0`, export data to CSV:

```bash
# Export staff invitations
psql "$DATABASE_URL" -c "\copy (SELECT * FROM public.staff_invitations) TO 'staff_invitations_backup_$(date +%Y%m%d).csv' WITH CSV HEADER"

# Export escalated issue audit state
psql "$DATABASE_URL" -c "\copy (SELECT id, ticket_number, priority, is_escalated, escalated_at FROM public.issues WHERE is_escalated = TRUE) TO 'escalated_issues_backup_$(date +%Y%m%d).csv' WITH CSV HEADER"
```

---

## 3. Preferred Non-Destructive Rollback (Soft Deactivation)
Instead of dropping database objects:
1. Set `VITE_API_GATEWAY_ENABLED=false` or disable the background SLA worker.
2. The schema remains backwards-compatible with older code because columns have safe defaults (`is_escalated DEFAULT FALSE`).

---

## 4. Confirmed Schema Reversion (Destructive — Requires Confirmation)
Only execute after steps 1 and 2 are complete and user approval is provided:

```sql
-- Drop policies first
DROP POLICY IF EXISTS "Admins can view staff invitations" ON public.staff_invitations;
DROP POLICY IF EXISTS "Admins can insert staff invitations" ON public.staff_invitations;
DROP POLICY IF EXISTS "Admins can update staff invitations" ON public.staff_invitations;
DROP POLICY IF EXISTS "Admins can delete staff invitations" ON public.staff_invitations;

-- Drop table
DROP TABLE IF EXISTS public.staff_invitations;

-- Drop SLA scan index
DROP INDEX IF EXISTS idx_issues_sla_scan;

-- Drop added columns safely
ALTER TABLE public.issues DROP COLUMN IF EXISTS is_escalated;
ALTER TABLE public.issues DROP COLUMN IF EXISTS escalated_at;
```
