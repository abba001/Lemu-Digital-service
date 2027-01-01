/*
# Split public and protected Academy policies

1. Problem Fixed
- The previous repair used public SECURITY DEFINER helper functions inside row policies.
- Although those helpers returned only booleans, exposing them as anonymous RPCs created unnecessary security-advisor warnings.

2. Policy Design
- Anonymous and authenticated visitors can read published courses through a policy that only checks the course row itself.
- Administrators get a separate authenticated-only policy for all course rows.
- Students get a separate authenticated-only policy for courses connected to their own enrollment.
- Enrollment and notification policies use the existing authenticated admin membership grant directly.

3. Security Changes
- Revokes EXECUTE on the temporary helper functions from every API role so they cannot be called remotely.
- Keeps RLS enabled and preserves administrator-only writes.
- Does not grant anonymous access to admin memberships, enrollments, or notifications.

4. Data Safety
- No records or columns are changed or removed.
- Policy replacement is idempotent.
*/

REVOKE EXECUTE ON FUNCTION public.is_academy_admin() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.can_view_academy_course(uuid) FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "Public can view published academy courses" ON public.academy_courses;
DROP POLICY IF EXISTS "Admins can view all academy courses" ON public.academy_courses;
DROP POLICY IF EXISTS "Enrolled students can view academy courses" ON public.academy_courses;

CREATE POLICY "Public can view published academy courses"
ON public.academy_courses FOR SELECT
TO anon, authenticated
USING (published = true);

CREATE POLICY "Admins can view all academy courses"
ON public.academy_courses FOR SELECT
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

CREATE POLICY "Enrolled students can view academy courses"
ON public.academy_courses FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.academy_enrollments
    WHERE academy_enrollments.course_id = academy_courses.id
      AND academy_enrollments.student_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Admins can create academy courses" ON public.academy_courses;
CREATE POLICY "Admins can create academy courses"
ON public.academy_courses FOR INSERT
TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can update academy courses" ON public.academy_courses;
CREATE POLICY "Admins can update academy courses"
ON public.academy_courses FOR UPDATE
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can delete academy courses" ON public.academy_courses;
CREATE POLICY "Admins can delete academy courses"
ON public.academy_courses FOR DELETE
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Students can view own academy enrollments" ON public.academy_enrollments;
CREATE POLICY "Students can view own academy enrollments"
ON public.academy_enrollments FOR SELECT
TO authenticated
USING (
  student_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Admins can create academy enrollments" ON public.academy_enrollments;
CREATE POLICY "Admins can create academy enrollments"
ON public.academy_enrollments FOR INSERT
TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can update academy enrollments" ON public.academy_enrollments;
CREATE POLICY "Admins can update academy enrollments"
ON public.academy_enrollments FOR UPDATE
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can delete academy enrollments" ON public.academy_enrollments;
CREATE POLICY "Admins can delete academy enrollments"
ON public.academy_enrollments FOR DELETE
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Students can view own academy notifications" ON public.academy_notifications;
CREATE POLICY "Students can view own academy notifications"
ON public.academy_notifications FOR SELECT
TO authenticated
USING (
  student_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
);
