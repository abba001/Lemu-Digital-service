# Project memory

## Product intent & audience

- LEMU Digital Services — agency landing page; audience is prospective clients and now online course students.
- Core flows: contact inquiries (name, phone, email, service, message) persisted to database; online course interest booking (name, email, phone) persisted per course.
- "LEMU Online Academy" offerings: AI Content Creation (₦25,000), Website Development (₦45,000), AI + Web Combo (₦60,000) — online live-class format.
- External academy portal: https://academy.innotechideationhub.org/courses — linked from Courses section banner and booking success screen.
- Online payments desired but not implemented; current flow captures interest, payment on follow-up.

## Brand personality & voice

- Professional, service-oriented agency tone; reassuring copy (errors suggest retry or WhatsApp fallback).
- Academy section positions the brand as an AI-forward tech educator.

## Visual design & UX direction

- Vite + React + Tailwind + lucide-react icons; `@/` path alias.
- Cinematic dark hero: typing headline cycling through AI names (Claude, ChatGPT, DeepSeek, Gemini), ambient moving lights, subtle grid, glowing effects; hero links to courses.
- Above the headline: floating AI/digital tool cards with slow inward/outward drift, gentle scale "breathing," staggered timing, and a soft halo that expands/contracts — kept subtle, responsive on mobile/desktop, matching the dark glowing hero.
- Dark-themed Courses section with cards (topics, duration, format, level). Navbar has "Courses" link and "Enroll Now" CTA.
- Contact form async states: "Sending..." loading, green success, red inline errors; failure copy points to WhatsApp fallback.
- Services dropdown must stay in sync with services listed on the site.
- Booking form opens per course; success screen after submit; prevents duplicate booking of same course by same person.

## Decisions, constraints & rationale

- Supabase is the database; client helper exists.
- Contact-style table: name, phone, email, service, message, timestamp. RLS: anon INSERT only; reads reserved for trusted/server-side or future admin flow.
- Course interest bookings table (name, email, phone, course) used for follow-up until payments are automated.
- No Stripe integration yet; no checkout code pending user setup.
- Stick to lucide-react, no extra UI packages (per `.bolt/prompt`).
- Hero animation additions done with CSS/Tailwind keyframes only — no animation libraries.

## Open questions & assumptions

- No admin UI for viewing contact messages or bookings; may be requested next.
- Stripe integration pending user account setup before checkout can be wired.
- Assume WhatsApp contact link exists on site (referenced in error copy).