/*
# Fix public Academy catalogue authorization checks

1. Problem Fixed
- Public course browsing previously evaluated `admin_users` and `academy_enrollments` directly inside a row policy.
- The anonymous role correctly cannot read those protected tables, but PostgreSQL therefore rejected the otherwise-public course request with a permission error.

2. Security Changes
- Adds `is_academy_admin()` and `can_view_academy_course(uuid)` as tightly scoped `SECURITY DEFINER` helper functions.
- Both functions set a fixed search path and return only a boolean result.
- The helpers are safe for anonymous execution: anonymous visitors receive false and never receive membership or enrollment rows.
- Replaces cross-table policy subqueries with the helpers while keeping the same admin-only and student-only access rules.
- Grants only EXECUTE on the boolean helpers to the roles needed by the policies.

3. Data Safety
- No records, columns, or existing access data are deleted or changed.
- All policy replacement statements are idempotent.
*/

CREATE OR REPLACE FUNCTION public.is_academy_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.can_view_academy_course(p_course_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.academy_enrollments
      WHERE course_id = p_course_id
        AND student_id = auth.uid()
    );
$$;

REVOKE EXECUTE ON FUNCTION public.is_academy_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_academy_admin() TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.can_view_academy_course(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_view_academy_course(uuid) TO anon, authenticated;

DROP POLICY IF EXISTS "Public can view published academy courses" ON public.academy_courses;
CREATE POLICY "Public can view published academy courses"
ON public.academy_courses FOR SELECT
TO anon, authenticated
USING (published = true OR public.is_academy_admin() OR public.can_view_academy_course(id));

DROP POLICY IF EXISTS "Admins can create academy courses" ON public.academy_courses;
CREATE POLICY "Admins can create academy courses"
ON public.academy_courses FOR INSERT
TO authenticated
WITH CHECK (public.is_academy_admin());

DROP POLICY IF EXISTS "Admins can update academy courses" ON public.academy_courses;
CREATE POLICY "Admins can update academy courses"
ON public.academy_courses FOR UPDATE
TO authenticated
USING (public.is_academy_admin())
WITH CHECK (public.is_academy_admin());

DROP POLICY IF EXISTS "Admins can delete academy courses" ON public.academy_courses;
CREATE POLICY "Admins can delete academy courses"
ON public.academy_courses FOR DELETE
TO authenticated
USING (public.is_academy_admin());

DROP POLICY IF EXISTS "Students can view own academy enrollments" ON public.academy_enrollments;
CREATE POLICY "Students can view own academy enrollments"
ON public.academy_enrollments FOR SELECT
TO authenticated
USING (student_id = auth.uid() OR public.is_academy_admin());

DROP POLICY IF EXISTS "Admins can create academy enrollments" ON public.academy_enrollments;
CREATE POLICY "Admins can create academy enrollments"
ON public.academy_enrollments FOR INSERT
TO authenticated
WITH CHECK (public.is_academy_admin());

DROP POLICY IF EXISTS "Admins can update academy enrollments" ON public.academy_enrollments;
CREATE POLICY "Admins can update academy enrollments"
ON public.academy_enrollments FOR UPDATE
TO authenticated
USING (public.is_academy_admin())
WITH CHECK (public.is_academy_admin());

DROP POLICY IF EXISTS "Admins can delete academy enrollments" ON public.academy_enrollments;
CREATE POLICY "Admins can delete academy enrollments"
ON public.academy_enrollments FOR DELETE
TO authenticated
USING (public.is_academy_admin());

DROP POLICY IF EXISTS "Students can view own academy notifications" ON public.academy_notifications;
CREATE POLICY "Students can view own academy notifications"
ON public.academy_notifications FOR SELECT
TO authenticated
USING (student_id = auth.uid() OR public.is_academy_admin());
