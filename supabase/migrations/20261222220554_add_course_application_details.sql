/*
# Add detailed course application fields

1. Purpose
This migration expands the existing `course_interests` table so every course
application can include enough context for LEMU to understand the candidate
and follow up with the right enrollment details.

2. Modified Tables
- `course_interests`
  - `education_level` (text, nullable) — the candidate's current education or
    professional level.
  - `learning_goals` (text, nullable) — what the candidate wants to achieve
    from the selected course.
  - `preferred_schedule` (text, nullable) — when the candidate prefers to
    attend live online classes.

3. Security
- Row Level Security remains enabled on `course_interests`.
- The existing anonymous INSERT policy remains in place so public visitors can
  apply without signing in.
- Visitors still have no SELECT, UPDATE, or DELETE access to applications.
- Existing grants remain unchanged because the public form only inserts rows.

4. Notes
- Columns are added conditionally so this migration can be safely re-run.
- Existing applications are preserved; the new fields are optional for older
  records and for any future form that does not collect them.
*/

ALTER TABLE course_interests
  ADD COLUMN IF NOT EXISTS education_level text,
  ADD COLUMN IF NOT EXISTS learning_goals text,
  ADD COLUMN IF NOT EXISTS preferred_schedule text;
