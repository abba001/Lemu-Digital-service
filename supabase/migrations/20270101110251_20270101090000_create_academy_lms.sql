/*
# Create the LEMU Online Academy LMS foundation

1. New Tables
- `academy_courses` stores the course catalogue that administrators can create, publish, edit, and archive. It includes the course title, description, duration, level, format, displayed fee, featured state, and an optional WhatsApp group link.
- `academy_enrollments` connects an authenticated student to a course. Access is controlled by the administrator through the `access_status` and `whatsapp_access_granted` fields.
- `academy_notifications` records student email notifications that are ready to be delivered. It gives the LMS a reliable in-app notification queue while an external email provider is connected later.

2. Seeded Courses
- Adds the three existing LEMU Online Academy learning paths using stable slugs without copying any live record identifiers.
- Existing application data is not changed or removed.

3. Security
- Enables row-level security on all new tables.
- Published courses are readable publicly; unpublished courses are visible only to administrators and students enrolled in them.
- Students can read only their own enrollment and notification records.
- Administrators are identified through the existing `admin_users` membership table and are the only users who can create or manage courses and enrollments.
- The `admin_enroll_student` function looks up an existing authenticated account by email, creates or updates that student's enrollment, and queues a notification. It derives the administrator from `auth.uid()` and is not callable by anonymous users.

4. Important Notes
- Course access is intentionally administrator-controlled until payment verification is connected.
- `academy_notifications` stores queued messages but does not send external email by itself. A trusted email provider and server-side function are required for Gmail delivery.
- The migration is idempotent and does not contain transaction control statements.
*/

CREATE TABLE IF NOT EXISTS public.academy_courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  duration text NOT NULL,
  level text NOT NULL,
  format text NOT NULL DEFAULT 'Live online classes',
  price text NOT NULL,
  featured boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT true,
  whatsapp_group_link text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.academy_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.academy_courses(id) ON DELETE CASCADE,
  access_status text NOT NULL DEFAULT 'pending' CHECK (access_status IN ('pending', 'active', 'paused', 'completed')),
  whatsapp_access_granted boolean NOT NULL DEFAULT false,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, course_id)
);

CREATE TABLE IF NOT EXISTS public.academy_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  enrollment_id uuid REFERENCES public.academy_enrollments(id) ON DELETE CASCADE,
  recipient_email text NOT NULL,
  notification_type text NOT NULL DEFAULT 'enrollment',
  subject text NOT NULL,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);

CREATE INDEX IF NOT EXISTS academy_courses_published_idx ON public.academy_courses (published, created_at DESC);
CREATE INDEX IF NOT EXISTS academy_enrollments_student_idx ON public.academy_enrollments (student_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS academy_notifications_student_idx ON public.academy_notifications (student_id, created_at DESC);

INSERT INTO public.academy_courses (slug, title, description, duration, level, format, price, featured)
VALUES
  ('ai-content-creation', 'AI Content Creation', 'Learn to plan, write, design, and publish useful content with modern AI tools.', '4 weeks', 'Beginner friendly', 'Live online classes', '₦25,000', true),
  ('website-development', 'Website Development', 'Build polished websites from scratch and learn how to take your work live.', '8 weeks', 'Beginner to intermediate', 'Live online classes', '₦45,000', false),
  ('ai-web-combo', 'AI + Web Combo', 'Build websites and fill them with high-quality AI-assisted content in one complete path.', '10 weeks', 'Beginner friendly', 'Live online classes', '₦60,000', true)
ON CONFLICT (slug) DO NOTHING;

ALTER TABLE public.academy_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_notifications ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.academy_courses TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.academy_courses TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.academy_enrollments TO authenticated;
GRANT SELECT ON public.academy_notifications TO authenticated;

DROP POLICY IF EXISTS "Public can view published academy courses" ON public.academy_courses;
CREATE POLICY "Public can view published academy courses"
ON public.academy_courses FOR SELECT
TO anon, authenticated
USING (
  published = true
  OR EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.academy_enrollments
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

  INSERT INTO public.academy_enrollments (student_id, course_id, access_status)
  VALUES (v_student_id, p_course_id, 'active')
  ON CONFLICT (student_id, course_id)
  DO UPDATE SET access_status = 'active', updated_at = now()
  RETURNING id INTO v_enrollment_id;

  INSERT INTO public.academy_notifications (student_id, enrollment_id, recipient_email, subject)
  VALUES (v_student_id, v_enrollment_id, v_email, 'Your LEMU Online Academy access is ready');

  RETURN v_enrollment_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_enroll_student(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_enroll_student(text, uuid) TO authenticated;
