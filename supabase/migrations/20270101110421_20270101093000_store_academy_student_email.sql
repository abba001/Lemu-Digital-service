/*
# Store the student email on Academy enrollments

1. Modified Tables
- `academy_enrollments.student_email` stores the normalized email used to activate a student so administrators can identify access records without exposing internal auth identifiers in the dashboard.

2. Data Safety
- Adds a nullable column without changing or removing existing rows.
- Existing enrollments remain valid and can be backfilled by the next admin activation.

3. Security
- The existing authenticated-only enrollment grants and row-level policies continue to apply.
- The value is populated by the server-side admin enrollment function from the email lookup, not trusted from the browser.

4. Function Change
- Updates `admin_enroll_student` to save the normalized student email on insert and reactivation.
*/

ALTER TABLE public.academy_enrollments
ADD COLUMN IF NOT EXISTS student_email text;

CREATE OR REPLACE FUNCTION public.admin_enroll_student(p_email text, p_course_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_id uuid;
  v_enrollment_id uuid;
  v_email text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  v_email := lower(trim(p_email));

  SELECT id INTO v_student_id
  FROM auth.users
  WHERE lower(email) = v_email;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'Student account not found';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.academy_courses WHERE id = p_course_id) THEN
    RAISE EXCEPTION 'Course not found';
  END IF;

  INSERT INTO public.academy_enrollments (student_id, student_email, course_id, access_status)
  VALUES (v_student_id, v_email, p_course_id, 'active')
  ON CONFLICT (student_id, course_id)
  DO UPDATE SET student_email = v_email, access_status = 'active', updated_at = now()
  RETURNING id INTO v_enrollment_id;

  INSERT INTO public.academy_notifications (student_id, enrollment_id, recipient_email, subject)
  VALUES (v_student_id, v_enrollment_id, v_email, 'Your LEMU Online Academy access is ready');

  RETURN v_enrollment_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_enroll_student(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_enroll_student(text, uuid) TO authenticated;
