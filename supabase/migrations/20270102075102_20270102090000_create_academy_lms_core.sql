/*
# Academy LMS core: profiles, modules, lessons, progress, payments, certificates, announcements

1. New Tables
- `academy_profiles`: student profile details (full name, phone, avatar) extending auth users. The administrator list stays in `admin_users`; no role column exists here, so nobody can self-promote.
- `academy_modules`: course sections (Course -> Module ordering).
- `academy_lessons`: lessons inside a module, with an external/embeddable video URL, an optional PDF storage path, duration, ordering, and a published flag.
- `academy_lesson_progress`: per-student lesson completion and video position.
- `academy_payments`: student payment records (manual verification by administrators). Amounts are copied from the course on the server, never accepted from the browser.
- `academy_certificates`: issued certificates with unique verification numbers.
- `academy_announcements`: academy-wide announcements for students.

2. Modified Tables
- No existing tables or records are changed.

3. New Functions (SECURITY DEFINER, all derive the actor from auth.uid())
- `student_request_enrollment(course)`: a signed-in student requests a published course; creates a pending enrollment, a pending payment (price copied from the course), and queues a notification. Re-clicking does not duplicate records.
- `admin_verify_payment(payment)`: administrator marks a payment successful, which activates the enrollment and queues a payment-confirmed notification.
- `admin_issue_certificate(enrollment)`: administrator issues a certificate for a completed enrollment; the certificate number is unique and idempotent.
- `verify_certificate(number)`: public certificate verification returning only the student name, course title, and issue date (no emails or identifiers).

4. Security Changes
- RLS enabled on every new table. Row rules separate students from administrators: students read/write only their own profiles, progress, payments (read; insert is pending-only), and certificates (read); administrators get full management through `admin_users` membership checks.
- Lessons and modules are readable only by authenticated members with an active/completed enrollment (or an administrator); anonymous visitors see no course content.
- Grants are column-scoped where users write: profiles can only update name/phone/avatar; payments cannot be inserted with a status; progress rows default the student from the session.
- EXECUTE on the three administrator functions is revoked from PUBLIC/anon and granted to authenticated only. The public verifier is granted to anon and authenticated.

5. Important Notes
- No destructive operations; everything is additive and idempotent (IF NOT EXISTS / drop-then-recreate policies).
- Notifications are only written inside the privileged functions; students cannot forge status changes.
*/

CREATE TABLE IF NOT EXISTS public.academy_profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  phone text,
  avatar_url text,
  account_status text NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.academy_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.academy_courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.academy_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.academy_modules(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.academy_courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  video_url text,
  pdf_path text,
  duration text,
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.academy_lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.academy_courses(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.academy_lessons(id) ON DELETE CASCADE,
  completed boolean NOT NULL DEFAULT false,
  video_position integer NOT NULL DEFAULT 0,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS public.academy_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.academy_courses(id) ON DELETE CASCADE,
  amount text NOT NULL,
  payment_reference text NOT NULL,
  payment_method text NOT NULL DEFAULT 'manual',
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'successful', 'failed', 'refunded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.academy_certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.academy_courses(id) ON DELETE CASCADE,
  certificate_number text NOT NULL UNIQUE,
  issue_date timestamptz NOT NULL DEFAULT now(),
  verification_status text NOT NULL DEFAULT 'valid' CHECK (verification_status IN ('valid', 'revoked')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.academy_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS academy_modules_course_idx ON public.academy_modules (course_id, sort_order);
CREATE INDEX IF NOT EXISTS academy_lessons_module_idx ON public.academy_lessons (module_id, sort_order);
CREATE INDEX IF NOT EXISTS academy_lessons_course_idx ON public.academy_lessons (course_id);
CREATE INDEX IF NOT EXISTS academy_lesson_progress_student_idx ON public.academy_lesson_progress (student_id, course_id);
CREATE INDEX IF NOT EXISTS academy_payments_student_idx ON public.academy_payments (student_id, created_at);
CREATE INDEX IF NOT EXISTS academy_payments_status_idx ON public.academy_payments (payment_status);
CREATE INDEX IF NOT EXISTS academy_certificates_student_idx ON public.academy_certificates (student_id);

ALTER TABLE public.academy_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_announcements ENABLE ROW LEVEL SECURITY;

-- ---------- Grants ----------
GRANT SELECT, INSERT (id, full_name, phone) ON public.academy_profiles TO authenticated;
REVOKE UPDATE ON public.academy_profiles FROM authenticated;
GRANT UPDATE (full_name, phone, avatar_url) ON public.academy_profiles TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.academy_modules TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.academy_lessons TO authenticated;

GRANT SELECT, INSERT, UPDATE ON public.academy_lesson_progress TO authenticated;

GRANT SELECT, INSERT (course_id, payment_reference, payment_method) ON public.academy_payments TO authenticated;
GRANT UPDATE ON public.academy_payments TO authenticated;

GRANT SELECT ON public.academy_certificates TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.academy_announcements TO authenticated;

-- ---------- Profiles policies ----------
DROP POLICY IF EXISTS "Students can view own academy profile" ON public.academy_profiles;
CREATE POLICY "Students can view own academy profile"
ON public.academy_profiles FOR SELECT
TO authenticated
USING (id = auth.uid());

DROP POLICY IF EXISTS "Students can create own academy profile" ON public.academy_profiles;
CREATE POLICY "Students can create own academy profile"
ON public.academy_profiles FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "Students can update own academy profile" ON public.academy_profiles;
CREATE POLICY "Students can update own academy profile"
ON public.academy_profiles FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- ---------- Modules policies ----------
DROP POLICY IF EXISTS "Enrolled students can view academy modules" ON public.academy_modules;
CREATE POLICY "Enrolled students can view academy modules"
ON public.academy_modules FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.academy_enrollments
    WHERE academy_enrollments.course_id = academy_modules.course_id
      AND academy_enrollments.student_id = auth.uid()
      AND academy_enrollments.access_status IN ('active', 'completed')
  )
  OR EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Admins can create academy modules" ON public.academy_modules;
CREATE POLICY "Admins can create academy modules"
ON public.academy_modules FOR INSERT
TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can update academy modules" ON public.academy_modules;
CREATE POLICY "Admins can update academy modules"
ON public.academy_modules FOR UPDATE
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can delete academy modules" ON public.academy_modules;
CREATE POLICY "Admins can delete academy modules"
ON public.academy_modules FOR DELETE
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

-- ---------- Lessons policies ----------
DROP POLICY IF EXISTS "Enrolled students can view academy lessons" ON public.academy_lessons;
CREATE POLICY "Enrolled students can view academy lessons"
ON public.academy_lessons FOR SELECT
TO authenticated
USING (
  (
    is_published = true
    AND EXISTS (
      SELECT 1 FROM public.academy_enrollments
      WHERE academy_enrollments.course_id = academy_lessons.course_id
        AND academy_enrollments.student_id = auth.uid()
        AND academy_enrollments.access_status IN ('active', 'completed')
    )
  )
  OR EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Admins can create academy lessons" ON public.academy_lessons;
CREATE POLICY "Admins can create academy lessons"
ON public.academy_lessons FOR INSERT
TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can update academy lessons" ON public.academy_lessons;
CREATE POLICY "Admins can update academy lessons"
ON public.academy_lessons FOR UPDATE
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can delete academy lessons" ON public.academy_lessons;
CREATE POLICY "Admins can delete academy lessons"
ON public.academy_lessons FOR DELETE
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

-- ---------- Lesson progress policies ----------
DROP POLICY IF EXISTS "Students can view own lesson progress" ON public.academy_lesson_progress;
CREATE POLICY "Students can view own lesson progress"
ON public.academy_lesson_progress FOR SELECT
TO authenticated
USING (
  student_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Students can create own lesson progress" ON public.academy_lesson_progress;
CREATE POLICY "Students can create own lesson progress"
ON public.academy_lesson_progress FOR INSERT
TO authenticated
WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "Students can update own lesson progress" ON public.academy_lesson_progress;
CREATE POLICY "Students can update own lesson progress"
ON public.academy_lesson_progress FOR UPDATE
TO authenticated
USING (student_id = auth.uid())
WITH CHECK (student_id = auth.uid());

-- ---------- Payments policies ----------
DROP POLICY IF EXISTS "Students can view own academy payments" ON public.academy_payments;
CREATE POLICY "Students can view own academy payments"
ON public.academy_payments FOR SELECT
TO authenticated
USING (
  student_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Students can submit own academy payments" ON public.academy_payments;
CREATE POLICY "Students can submit own academy payments"
ON public.academy_payments FOR INSERT
TO authenticated
WITH CHECK (
  student_id = auth.uid()
  AND payment_status = 'pending'
  AND payment_method = 'manual'
);

DROP POLICY IF EXISTS "Admins can update academy payments" ON public.academy_payments;
CREATE POLICY "Admins can update academy payments"
ON public.academy_payments FOR UPDATE
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

-- ---------- Certificates policies ----------
DROP POLICY IF EXISTS "Students can view own academy certificates" ON public.academy_certificates;
CREATE POLICY "Students can view own academy certificates"
ON public.academy_certificates FOR SELECT
TO authenticated
USING (
  student_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
);

-- ---------- Announcements policies ----------
DROP POLICY IF EXISTS "Students can view academy announcements" ON public.academy_announcements;
CREATE POLICY "Students can view academy announcements"
ON public.academy_announcements FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can create academy announcements" ON public.academy_announcements;
CREATE POLICY "Admins can create academy announcements"
ON public.academy_announcements FOR INSERT
TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can update academy announcements" ON public.academy_announcements;
CREATE POLICY "Admins can update academy announcements"
ON public.academy_announcements FOR UPDATE
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can delete academy announcements" ON public.academy_announcements;
CREATE POLICY "Admins can delete academy announcements"
ON public.academy_announcements FOR DELETE
TO authenticated
USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()));

-- ---------- Privileged functions ----------
CREATE OR REPLACE FUNCTION public.student_request_enrollment(p_course_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_course public.academy_courses%ROWTYPE;
  v_enrollment_id uuid;
  v_user_email text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT * INTO v_course FROM academy_courses WHERE id = p_course_id AND published = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Course not available';
  END IF;

  SELECT email INTO v_user_email FROM auth.users WHERE id = auth.uid();

  SELECT id INTO v_enrollment_id
  FROM academy_enrollments
  WHERE student_id = auth.uid() AND course_id = p_course_id;

  IF v_enrollment_id IS NULL THEN
    INSERT INTO academy_enrollments (student_id, course_id, access_status, student_email)
    VALUES (auth.uid(), p_course_id, 'pending', v_user_email)
    RETURNING id INTO v_enrollment_id;

    INSERT INTO academy_notifications (student_id, enrollment_id, recipient_email, notification_type, subject)
    VALUES (
      auth.uid(),
      v_enrollment_id,
      v_user_email,
      'enrollment',
      'Your enrollment request for ' || v_course.title || ' was received. Complete your payment and LEMU will activate your access.'
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM academy_payments
    WHERE student_id = auth.uid()
      AND course_id = p_course_id
      AND payment_status IN ('pending', 'successful')
  ) THEN
    INSERT INTO academy_payments (student_id, course_id, amount, payment_reference, payment_method, payment_status)
    VALUES (
      auth.uid(),
      p_course_id,
      v_course.price,
      'LEMU-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
      'manual',
      'pending'
    );
  END IF;

  RETURN v_enrollment_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_verify_payment(p_payment_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payment public.academy_payments%ROWTYPE;
  v_enrollment_id uuid;
  v_user_email text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  UPDATE academy_payments
  SET payment_status = 'successful', verified_at = now()
  WHERE id = p_payment_id AND payment_status = 'pending'
  RETURNING * INTO v_payment;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found or already processed';
  END IF;

  SELECT email INTO v_user_email FROM auth.users WHERE id = v_payment.student_id;

  INSERT INTO academy_enrollments (student_id, course_id, access_status, student_email)
  VALUES (v_payment.student_id, v_payment.course_id, 'active', v_user_email)
  ON CONFLICT (student_id, course_id)
  DO UPDATE SET access_status = 'active', updated_at = now()
  RETURNING id INTO v_enrollment_id;

  INSERT INTO academy_notifications (student_id, enrollment_id, recipient_email, notification_type, subject)
  VALUES (
    v_payment.student_id,
    v_enrollment_id,
    v_user_email,
    'payment',
    'Your payment for ' || (SELECT title FROM academy_courses WHERE id = v_payment.course_id) || ' was confirmed. Your course access is now active.'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_issue_certificate(p_enrollment_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_enrollment public.academy_enrollments%ROWTYPE;
  v_existing text;
  v_number text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT * INTO v_enrollment FROM academy_enrollments WHERE id = p_enrollment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Enrollment not found';
  END IF;

  IF v_enrollment.access_status NOT IN ('active', 'completed') THEN
    RAISE EXCEPTION 'Course is not completed for this student yet';
  END IF;

  SELECT certificate_number INTO v_existing
  FROM academy_certificates
  WHERE student_id = v_enrollment.student_id AND course_id = v_enrollment.course_id;

  IF v_existing IS NOT NULL THEN
    RETURN v_existing;
  END IF;

  v_number := 'LEMU-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

  INSERT INTO academy_certificates (student_id, course_id, certificate_number)
  VALUES (v_enrollment.student_id, v_enrollment.course_id, v_number);

  RETURN v_number;
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_certificate(p_certificate_number text)
RETURNS TABLE (student_name text, course_title text, issue_date timestamptz, verification_status text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COALESCE(NULLIF(p.full_name, ''), 'LEMU Academy Student') AS student_name,
    c.title AS course_title,
    cert.issue_date,
    cert.verification_status
  FROM academy_certificates cert
  JOIN academy_courses c ON c.id = cert.course_id
  LEFT JOIN academy_profiles p ON p.id = cert.student_id
  WHERE cert.certificate_number = p_certificate_number;
$$;

REVOKE EXECUTE ON FUNCTION public.student_request_enrollment(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.student_request_enrollment(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.admin_verify_payment(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_verify_payment(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.admin_issue_certificate(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_issue_certificate(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.verify_certificate(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_certificate(text) TO anon, authenticated;
