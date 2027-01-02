/*
# Restrict Academy notification writes

1. Security Fix
- Students only need to read their own notification records.
- Direct browser INSERT, UPDATE, and DELETE privileges are removed from `academy_notifications`.
- The existing server-side enrollment function remains able to queue notifications as the database owner.

2. Access Model
- Administrators and students can read notification rows allowed by the existing RLS policy.
- New notification records are created only by the trusted enrollment workflow.

3. Data Safety
- No notification rows are changed or removed.
- This migration only narrows privileges and is safe to re-run.
*/

REVOKE INSERT, UPDATE, DELETE ON public.academy_notifications FROM authenticated;
GRANT SELECT ON public.academy_notifications TO authenticated;
