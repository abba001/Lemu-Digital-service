# Project memory

## Product intent & audience

- LEMU Digital Services — agency landing page with a "Send Us a Message" contact form; audience is prospective clients.
- Core flow now: visitors submit contact inquiries (name, phone, email, service needed, message) into a database.

## Brand personality & voice

- Professional, service-oriented agency tone; user-facing copy is reassuring and clear (e.g., error messages suggest retry or WhatsApp fallback).

## Visual design & UX direction

- Landing page built with Vite + React + Tailwind + lucide-react icons.
- Contact form shows full async states: "Sending..." loading state on the button, green success/thank-you confirmation, red inline error on failure.
- A services dropdown in the form mirrors the services listed on the site (keep options in sync if services change).
- Form failure path encourages WhatsApp as a human fallback channel.

## Decisions, constraints & rationale

- Supabase is provisioned for the session and used as the database; client helper created to access it from the app.
- Database table `contact_messages`-style schema stores name, phone, email, service, message, timestamp.
- Row-level security: public (anon) can INSERT only — no read/update/delete from the client; reads reserved for trusted/server-side access (e.g., future admin view).
- Form previously just reset on submit (messages lost); now persists every submission.
- Sticking to lucide-react for icons and no extra UI packages (see `.bolt/prompt`).

## Open questions & assumptions

- No admin UI yet; user may want a page to view and mark messages as handled (suggested next step).
- Reading submissions is assumed to be handled outside the client app or via a future admin auth flow.
- Assume WhatsApp contact link exists in the site (referenced in error copy).