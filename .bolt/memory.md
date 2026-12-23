# Project memory

## Product intent & audience

- LEMU Digital Services — agency landing page; audience is prospective clients and online course students.
- Core flows: contact inquiries (name, phone, email, service, message) persisted to database; course applications (name, email, phone, education/work level, learning goals, preferred schedule, selected course) persisted per course.
- "LEMU Online Academy" offerings: AI Content Creation (₦25,000), Website Development (₦45,000), AI + Web Combo (₦60,000) — online live-class format.
- External academy portal: https://academy.innotechideationhub.org/courses — linked from Courses section banner and application success screen.
- Online payments desired but not implemented; current flow captures interest, payment on follow-up.
- Admin dashboard accessible via `/admin` path and legacy `#admin` route; footer now contains a link to the admin dashboard. First account created becomes administrator; admins can view all applications, search/sort by course, name, or date, review candidate details, and mark applications as reviewed.

## Brand personality & voice

- Professional, service-oriented agency tone; reassuring copy (errors suggest retry or WhatsApp fallback).
- Academy section positions the brand as an AI-forward tech educator.

## Visual design & UX direction

- Vite + React + Tailwind + lucide-react icons; `@/` path alias.
- Cinematic dark hero: typing headline cycling through AI names (Claude, ChatGPT, DeepSeek, Gemini), ambient moving lights, subtle grid, glowing effects; hero links to courses.
- Hero AI/digital tool cards float in a semi-circular arc around the headline — slow drift, gentle scale "breathing," soft halo, staggered timing; subtle on mobile/desktop.
- Section transitions are smooth dark-to-light blends — no hard white breaks.
- Dark-themed Courses section with cards (topics, duration, format, level). Navbar has "Courses" link and "Enroll Now" CTA.
- Forms: async states ("Sending..." loading, green success, red inline errors); failure copy points to WhatsApp fallback.
- Services dropdown must stay in sync with services listed on the site.
- Application form opens per course; success screen after submit; prevents duplicate application for same course by same person.

## Decisions, constraints & rationale

- Supabase is the database; client helper exists. Authentication required for admin access (credentials must never be stored in memory or code).
- Contact table: name, phone, email, service, message, timestamp. RLS: anon INSERT only; reads via authenticated admin flow.
- Course applications table includes candidate details alongside name, email, phone, course; backward-compatible with existing rows. Applications support a reviewed status.
- Admin route: app now supports both `/admin` and legacy `#admin` paths; footer contains the admin dashboard link. Deliberately kept low-profile otherwise.
- No Stripe integration yet; no checkout code pending user setup.
- Stick to lucide-react, no extra UI packages (per `.bolt/prompt`); hero animations use CSS/Tailwind keyframes only.

## Open questions & assumptions

- Whether admin panel needs contact-message viewing (currently applications-focused) or additional management features.
- Whether the footer admin link should be styled more discreetly or removed later.
- Stripe integration pending user account setup before checkout can be wired.
- Assume WhatsApp contact link exists on site (referenced in error copy).
- Admin account recovery flow undefined (single first-account bootstrap).