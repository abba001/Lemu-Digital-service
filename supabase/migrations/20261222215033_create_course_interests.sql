/*
# Create course_interests table for LEMU Digital Services

1. Purpose
This migration creates the storage for the website's new Courses section.
When a visitor is interested in an online course and clicks "Book Interest",
their details are saved here so LEMU can contact them about the course.

2. New Tables
- `course_interests`
  - `id` (uuid, primary key, auto-generated) — unique identifier of the booking.
  - `name` (text, not null) — person's full name.
  - `email` (text, not null) — email to send course access/details to.
  - `phone` (text, nullable) — optional phone number for WhatsApp follow-up.
  - `course_slug` (text, not null) — which course they booked (stable key).
  - `course_title` (text, not null) — human-readable course name.
  - `status` (text, not null, default 'new') — tracking: 'new' or 'contacted'.
  - `created_at` (timestamp with time zone, default now) — when they booked.

3. Security
- Row Level Security (RLS) is ENABLED on `course_interests`.
- The website has no sign-in screen, so policies are scoped `TO anon, authenticated`:
  - INSERT is allowed for anyone (visitors book interest), WITH CHECK (true).
  - SELECT / UPDATE / DELETE are intentionally NOT allowed for anon —
    visitors can never read or tamper with other people's bookings.
  - Only the service-role key (trusted server code) can read or manage bookings.

4. Notes
- The migration is idempotent: safe to run again on an existing database.
- No user accounts are involved, so there is no `user_id` column.
- A unique index on (email, course_slug) prevents double-booking the same
  course with the same email address.
*/

CREATE TABLE IF NOT EXISTS course_interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  course_slug text NOT NULL,
  course_title text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_course_interests_created_at
  ON course_interests (created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_course_interests_email_course
  ON course_interests (email, course_slug);

ALTER TABLE course_interests ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON course_interests TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON course_interests TO service_role;

DROP POLICY IF EXISTS "anon_can_book_course_interest" ON course_interests;
CREATE POLICY "anon_can_book_course_interest"
ON course_interests FOR INSERT
TO anon, authenticated
WITH CHECK (true);
