/*
# Secure the admin dashboard and candidate records

1. Purpose
This migration creates the protected admin membership table and changes the
existing application tables so public visitors can submit forms but cannot
read, edit, or delete private submissions.

2. New Tables
- `admin_users`
  - `user_id` (uuid, primary key, references auth.users) — the authenticated
    account that is allowed to use the admin dashboard.
  - `created_at` (timestamp with time zone, default now) — when admin access
    was granted.

3. Modified Tables
- `course_interests`
  - Public visitors retain INSERT access for the application form.
  - Authenticated admins gain SELECT access to review applications.
  - Authenticated admins may update only `status` for review tracking.
  - Public visitors and non-admin accounts cannot read, update, or delete rows.
- `contact_messages`
  - Public visitors retain INSERT access for the contact form.
  - Public visitors and regular authenticated accounts cannot read, update, or
    delete private contact submissions.

4. Security
- Row Level Security is enabled on `admin_users`.
- Admin membership is checked with the signed-in user's `auth.uid()`.
- A SECURITY DEFINER function named `claim_first_admin` lets the first
  authenticated account claim the only initial admin seat. It uses a database
  lock to prevent two people claiming it at the same time.
- The function is not executable by anonymous visitors and is not executable by
  the general PUBLIC role.
- Admin application reads and status updates are controlled by database policies,
  not only by the dashboard interface.
- Anonymous and authenticated form inserts are restricted to candidate/contact
  fields; audit fields and status cannot be forged by the browser.

5. Important Notes
- The dashboard uses Supabase email/password sign-in.
- The first account created through the dashboard's setup flow becomes the
  initial admin. Later accounts can sign in but cannot claim admin access.
- Existing records are preserved. No rows or columns are deleted.
*/

CREATE TABLE IF NOT EXISTS admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON admin_users FROM anon;
GRANT SELECT ON admin_users TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON admin_users TO service_role;

DROP POLICY IF EXISTS "admins_can_view_own_membership" ON admin_users;
CREATE POLICY "admins_can_view_own_membership"
ON admin_users FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.claim_first_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    RETURN false;
  END IF;

  PERFORM pg_advisory_xact_lock(8473921);

  IF EXISTS (SELECT 1 FROM admin_users) THEN
    RETURN EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = current_user_id
    );
  END IF;

  INSERT INTO admin_users (user_id)
  VALUES (current_user_id);

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_first_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_first_admin() TO authenticated;

REVOKE SELECT, INSERT, UPDATE, DELETE ON course_interests FROM anon, authenticated;
GRANT INSERT (
  name,
  email,
  phone,
  course_slug,
  course_title,
  education_level,
  learning_goals,
  preferred_schedule
) ON course_interests TO anon, authenticated;
GRANT SELECT ON course_interests TO authenticated;
GRANT UPDATE (status) ON course_interests TO authenticated;
GRANT SELECT, UPDATE, DELETE ON course_interests TO service_role;

DROP POLICY IF EXISTS "anon_can_book_course_interest" ON course_interests;
CREATE POLICY "anon_can_book_course_interest"
ON course_interests FOR INSERT
TO anon, authenticated
WITH CHECK (status = 'new');

DROP POLICY IF EXISTS "admins_can_view_course_interests" ON course_interests;
CREATE POLICY "admins_can_view_course_interests"
ON course_interests FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "admins_can_update_course_interest_status" ON course_interests;
CREATE POLICY "admins_can_update_course_interest_status"
ON course_interests FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.user_id = auth.uid()
  )
)
WITH CHECK (
  status IN ('new', 'reviewed', 'contacted')
  AND EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.user_id = auth.uid()
  )
);

REVOKE SELECT, INSERT, UPDATE, DELETE ON contact_messages FROM anon, authenticated;
GRANT INSERT (name, phone, email, service, message) ON contact_messages TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON contact_messages TO service_role;

DROP POLICY IF EXISTS "anon_can_submit_contact_messages" ON contact_messages;
CREATE POLICY "anon_can_submit_contact_messages"
ON contact_messages FOR INSERT
TO anon, authenticated
WITH CHECK (status = 'new');
