/*
# Tighten anonymous Academy table privileges

1. Security Fix
- Removes anonymous INSERT, UPDATE, and DELETE privileges from `academy_courses`.
- Removes all anonymous table privileges from `academy_enrollments` and `academy_notifications`.
- Keeps anonymous SELECT access only on the published course catalogue.

2. Access Model
- Public visitors can browse published courses.
- Authenticated administrators continue to manage courses and student access through the existing RLS policies.
- Authenticated students continue to read only their own enrollment and notification records.

3. Data Safety
- No rows or columns are changed or removed.
- This migration only narrows database privileges and is safe to re-run.
*/

REVOKE INSERT, UPDATE, DELETE ON public.academy_courses FROM anon;
GRANT SELECT ON public.academy_courses TO anon;

REVOKE ALL ON public.academy_enrollments FROM anon;
REVOKE ALL ON public.academy_notifications FROM anon;
