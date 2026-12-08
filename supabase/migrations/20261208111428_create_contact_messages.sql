/*
# Create contact_messages table for LEMU Digital Services

1. Purpose
This migration creates the storage needed for the website's "Send Us a Message"
contact form, so that every message a visitor sends is saved permanently instead
of disappearing when the page reloads.

2. New Tables
- `contact_messages`
  - `id` (uuid, primary key, auto-generated) — unique identifier of the message.
  - `name` (text, not null) — visitor's full name.
  - `phone` (text, not null) — visitor's phone number.
  - `email` (text, nullable) — visitor's email address (optional).
  - `service` (text, not null) — the service the visitor needs help with.
  - `message` (text, not null) — the message body.
  - `status` (text, not null, default 'new') — used to track handling: 'new' or 'handled'.
  - `created_at` (timestamp with time zone, default now) — when the message was sent.
- Index on `created_at` so messages can be listed newest-first quickly.

3. Security
- Row Level Security (RLS) is ENABLED on `contact_messages`.
- This website has no sign-in screen: the form is filled by anonymous visitors.
- Policies are scoped `TO anon, authenticated`:
  - INSERT is allowed for anyone (visitors submit the form), WITH CHECK (true).
  - SELECT / UPDATE / DELETE are intentionally NOT allowed for anon, so
    visitors can never read or tamper with other people's messages.
  - Only the service-role key (trusted server code, e.g. an admin dashboard
    later) can read or manage the messages.
- Grants: `anon` and `authenticated` get INSERT only; `service_role` gets full access.

4. Notes
- The migration is idempotent: safe to run again on an existing database.
- No user accounts are involved, so there is no `user_id` column.
*/

CREATE TABLE IF NOT EXISTS contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  email text,
  service text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at
  ON contact_messages (created_at DESC);

ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON contact_messages TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON contact_messages TO service_role;

DROP POLICY IF EXISTS "anon_can_submit_contact_messages" ON contact_messages;
CREATE POLICY "anon_can_submit_contact_messages"
ON contact_messages FOR INSERT
TO anon, authenticated
WITH CHECK (true);
