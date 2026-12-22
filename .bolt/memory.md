# Project memory

## Product intent & audience

- LEMU Digital Services — agency landing page; audience is prospective clients and now online course students.
- Core flows: contact inquiries (name, phone, email, service, message) persisted to database; online course interest booking (name, email, phone) persisted per course.
- New "LEMU Online Academy" offerings: AI Content Creation (₦25,000), Website Development (₦45,000), AI + Web Combo (₦60,000) — online live-class format.
- External academy portal: https://academy.innotechideationhub.org/courses — linked from Courses section banner and booking success screen.
- Online payments are desired but not yet implemented; Stripe not set up (user was given bolt.new/setup/stripe instructions). Current flow captures interest; payment collected on follow-up.

## Brand personality & voice

- Professional, service-oriented agency tone; reassuring, clear copy (errors suggest retry or WhatsApp fallback).
- Academy section positions the brand as an AI-forward tech educator.

## Visual design & UX direction

- Vite + React + Tailwind + lucide-react icons; `@/` path alias.
- Cinematic dark hero: animated headline that "types" and cycles through AI names (Claude, ChatGPT, DeepSeek, Gemini), ambient moving lights, subtle grid, glowing effects; hero links to courses.
- Dark-themed Courses section with course cards (topics, duration, format, level).
- Navbar includes "Courses" link and "Enroll Now" CTA.
- Contact form async states: "Sending..." button loading, green success confirmation, red inline errors; failure copy points to WhatsApp fallback.
- Services dropdown mirrors services listed on the site — keep in sync.
- Booking form: opens per course, success screen after submit, prevents duplicate booking of the same course by the same person.

## Decisions, constraints & rationale

- Supabase is the database; client helper exists for app access.
- `contact_messages`-style table: name, phone, email, service, message, timestamp. RLS: anon INSERT only; reads reserved for trusted/server-side or future admin flow.
- New table for course interest bookings (name, email, phone, course) — used for follow-up until payments are automated.
- No Stripe integration yet; no checkout code added pending user setup.
- Sticking to lucide-react, no extra UI packages (per `.bolt/prompt`).

## Open questions & assumptions

- No admin UI for viewing contact messages or bookings; may be requested next.
- Stripe integration pending — user must create account and provide setup before checkout can be wired.
- Assume WhatsApp contact link exists on site (referenced in error copy).