# Project memory

## Product intent & audience

- LEMU Digital Services — agency landing page; audience is prospective clients and online course students.
- Core flows: contact inquiries (name, phone, email, service, message) and course applications persisted to database.
- "LEMU Online Academy" offerings: AI Content Creation (₦25,000), Website Development (₦45,000), AI + Web Combo (₦60,000) — online live-class format.
- External academy portal: https://academy.innotechideationhub.org/courses — linked from Courses section banner and application success screen.
- New requested build (pending Stripe setup): full LMS-style Academy — admin login, student accounts granted course access after payment, WhatsApp group link access, dedicated About Us CEO/founder section, modernized Academy page with final color palette.
- Hero AI-name cycling (Claude, ChatGPT, DeepSeek, Gemini) to be replaced with course names (Web Development, AI Web Content Creation, AI + Web Combo) under LEMU Online Academy branding.
- Admin dashboard at `/admin` and legacy `#admin` route; footer link exists. First account becomes administrator; admins view/search/sort applications, review candidate details, mark applications reviewed.

## Brand personality & voice

- Professional, service-oriented agency tone; reassuring copy (errors suggest retry or WhatsApp fallback).
- Academy positions brand as an AI-forward tech educator; new direction emphasizes a modern, founder-forward About section and finalized cohesive palette.

## Visual design & UX direction

- Vite + React + Tailwind + lucide-react icons; `@/` path alias.
- Cinematic dark hero: ambient moving lights, subtle grid, glowing effects; floating tool cards in semi-circular arc with drift/breathing/halo animation; hero links to courses. Course-name typing cycle will replace AI-name cycle.
- Smooth dark-to-light section transitions — no hard white breaks.
- Dark-themed Courses section with cards (topics, duration, format, level). Navbar has "Courses" link and "Enroll Now" CTA.
- Forms: async states ("Sending..." loading, green success, red inline errors); failure copy points to WhatsApp fallback.
- Services dropdown must stay in sync with services listed on the site.
- Application form opens per course; success screen after submit; prevents duplicate application per course/person.
- New Academy/about sections must feel color-coordinated with the existing site (user asked to "finalize all colors" — cohesive modern palette across new sections).

## Decisions, constraints & rationale

- Supabase is the database; client helper exists. Authentication required for admin access (credentials must never be stored in memory or code).
- Contact table: name, phone, email, service, message, timestamp. RLS: anon INSERT only; reads via authenticated admin flow.
- Course applications table includes candidate details alongside name, email, phone, course; backward-compatible. Applications support a reviewed status.
- Stripe is NOT configured; paid enrollment, student access gating, and payment-confirmed WhatsApp access were deferred until the user completes Stripe setup (https://bolt.new/setup/stripe). No files changed in the latest turn for this reason.
- No extra UI packages (per `.bolt/prompt`); animations via CSS/Tailwind keyframes only.
- Planned LMS data model (inferred, not yet built): students table with auth, payment/enrollment status per course, course content, and WhatsApp group links revealed post-payment.

## Open questions & assumptions

- Stripe integration pending user account setup before checkout, student access, and WhatsApp gating can be wired.
- CEO/founder section: needs portrait/image, bio copy, and name from user.
- WhatsApp group links: user must supply actual invite URLs (never hardcode secrets).
- How student enrollment relates to existing application flow (apply-then-pay vs. direct checkout) is undefined.
- Whether admin panel needs contact-message viewing (currently applications-focused).
- Admin account recovery flow undefined (single first-account bootstrap).
- Assume WhatsApp contact link exists on site (referenced in error copy).