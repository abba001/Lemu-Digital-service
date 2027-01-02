/*
# Revoke unused anon grants on the new LMS tables

Row level security already blocks every anonymous read or write (no policy is granted
to anon on these tables), but the blanket grants are unnecessary surface area. The only
anonymous interaction with the academy is reading published courses and verifying a
certificate through the public verifier function, both of which keep their access.

No records or columns are changed.
*/

REVOKE ALL ON public.academy_profiles FROM anon;
REVOKE ALL ON public.academy_modules FROM anon;
REVOKE ALL ON public.academy_lessons FROM anon;
REVOKE ALL ON public.academy_lesson_progress FROM anon;
REVOKE ALL ON public.academy_payments FROM anon;
REVOKE ALL ON public.academy_certificates FROM anon;
REVOKE ALL ON public.academy_announcements FROM anon;
