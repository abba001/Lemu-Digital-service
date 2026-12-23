import { useState } from 'react';
import { useReveal } from '@/hooks/useReveal';
import { supabase } from '@/lib/supabase';
import {
  Sparkles,
  Code,
  Bot,
  GraduationCap,
  Clock,
  Video,
  Users,
  CalendarCheck,
  CheckCircle2,
  X,
} from 'lucide-react';

interface Course {
  slug: string;
  title: string;
  icon: typeof Sparkles;
  tagline: string;
  description: string;
  topics: string[];
  duration: string;
  format: string;
  level: string;
  price: string;
  badge: string | null;
}

const COURSES: Course[] = [
  {
    slug: 'ai-content-creation',
    title: 'AI Content Creation',
    icon: Sparkles,
    tagline: 'Write, design & create with Claude, ChatGPT & more',
    description:
      'Master the AI tools transforming how the world works. Learn to write professional copy, create graphics, and automate everyday tasks using Claude, ChatGPT, and DeepSeek — no tech background needed.',
    topics: [
      'Prompt engineering fundamentals',
      'Blog, social media & business copy',
      'AI graphics & social media design',
      'Using Claude, ChatGPT & DeepSeek effectively',
    ],
    duration: '4 weeks',
    format: 'Live online classes',
    level: 'Beginner friendly',
    price: '₦25,000',
    badge: 'Most Popular',
  },
  {
    slug: 'website-development',
    title: 'Website Development',
    icon: Code,
    tagline: 'Build real websites from scratch, step by step',
    description:
      'Go from zero to publishing your own website. Learn how modern sites are built, design pages that look professional, and put your first site live on the internet — with hands-on projects throughout.',
    topics: [
      'How the web works, explained simply',
      'Building pages with HTML, CSS & modern tools',
      'Designing clean, professional layouts',
      'Publishing your site live on the internet',
    ],
    duration: '8 weeks',
    format: 'Live online classes',
    level: 'Beginner to intermediate',
    price: '₦45,000',
    badge: null,
  },
  {
    slug: 'ai-web-combo',
    title: 'AI + Web Combo',
    icon: Bot,
    tagline: 'The complete digital skillset — both courses together',
    description:
      'Our full package: everything in AI Content Creation plus Website Development. Finish able to build websites AND fill them with AI-powered content — the most in-demand combination today.',
    topics: [
      'Everything in AI Content Creation',
      'Everything in Website Development',
      'Building AI-powered websites',
      'Portfolio project & certificate',
    ],
    duration: '10 weeks',
    format: 'Live online classes',
    level: 'Beginner friendly',
    price: '₦60,000',
    badge: 'Best Value',
  },
];

export default function Courses() {
  const { ref, revealed } = useReveal<HTMLDivElement>();
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleBooking(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedCourse) return;
    const data = new FormData(e.currentTarget);

    setSubmitting(true);
    setError(null);

    const { error: insertError } = await supabase.from('course_interests').insert({
      name: String(data.get('name') ?? '').trim(),
      email: String(data.get('email') ?? '').trim().toLowerCase(),
      phone: String(data.get('phone') ?? '').trim() || null,
      education_level: String(data.get('education_level') ?? '').trim() || null,
      learning_goals: String(data.get('learning_goals') ?? '').trim() || null,
      preferred_schedule: String(data.get('preferred_schedule') ?? '').trim() || null,
      course_slug: selectedCourse.slug,
      course_title: selectedCourse.title,
    });

    if (insertError) {
      if (insertError.code === '23505') {
        setError('You have already booked this course with this email. We have your details — we will reach out soon!');
      } else {
        setError("Sorry, something went wrong and your booking wasn't saved. Please try again, or reach us on WhatsApp.");
      }
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    setBooked(true);
  }

  function closeBooking() {
    setSelectedCourse(null);
    setBooked(false);
    setError(null);
    setSubmitting(false);
  }

  return (
    <section id="courses" className="py-24 bg-neutral-900 relative overflow-hidden">
      {/* Ambient background */}
      <div className="absolute -top-32 left-1/4 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-32 right-1/4 w-96 h-96 bg-secondary-500/10 rounded-full blur-3xl" />

      <div
        ref={ref}
        className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative ${revealed ? 'revealed' : 'reveal'}`}
      >
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-secondary-300 text-sm font-semibold mb-4 border border-white/10">
            <GraduationCap className="w-4 h-4" />
            LEMU Online Academy
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight">
            Learn AI & Web Skills Online
          </h2>
          <p className="mt-5 text-neutral-400 leading-relaxed text-lg">
            The same skills behind Claude, ChatGPT, and DeepSeek — taught live,
            online, in plain language. Book your interest and we'll enroll you
            in the next class.
          </p>
        </div>

        {/* Course cards */}
        <div className="grid md:grid-cols-3 gap-6">
          {COURSES.map((course) => (
            <div
              key={course.slug}
              className="group relative bg-neutral-800/80 backdrop-blur-sm rounded-2xl border border-white/10 p-6 hover:border-secondary-500/50 hover:shadow-2xl hover:shadow-secondary-500/5 transition-all duration-300 hover:-translate-y-2 flex flex-col"
            >
              {course.badge && (
                <span className="absolute -top-3 right-4 px-3 py-1 rounded-full bg-secondary-500 text-white text-[10px] font-bold uppercase tracking-wider shadow-lg">
                  {course.badge}
                </span>
              )}

              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center mb-5 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                <course.icon className="w-7 h-7 text-white" />
              </div>

              <h3 className="text-xl font-bold text-white mb-1">{course.title}</h3>
              <p className="text-sm text-secondary-400 font-medium mb-3">{course.tagline}</p>
              <p className="text-sm text-neutral-400 leading-relaxed mb-5 flex-1">
                {course.description}
              </p>

              <ul className="space-y-1.5 mb-5">
                {course.topics.map((topic) => (
                  <li key={topic} className="flex items-start gap-2 text-xs text-neutral-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-secondary-400 flex-shrink-0 mt-0.5" />
                    {topic}
                  </li>
                ))}
              </ul>

              <div className="flex items-center gap-4 text-xs text-neutral-400 mb-5 pb-5 border-b border-white/10">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-primary-400" />
                  {course.duration}
                </span>
                <span className="flex items-center gap-1.5">
                  <Video className="w-3.5 h-3.5 text-primary-400" />
                  {course.format}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-primary-400" />
                  {course.level}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-2xl font-bold text-white font-display">{course.price}</div>
                  <div className="text-[11px] text-neutral-500">full course fee</div>
                </div>
                <button
                  onClick={() => setSelectedCourse(course)}
                  className="px-5 py-2.5 rounded-xl bg-secondary-500 hover:bg-secondary-600 text-white text-sm font-semibold shadow-lg shadow-secondary-500/20 transition-all duration-300 hover:scale-105"
                >
                  Book Interest
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* LEMU enrollment guide */}
        <div className="mt-12 relative rounded-3xl overflow-hidden bg-gradient-to-br from-primary-800 via-primary-900 to-primary-950 border border-white/10 p-8 sm:p-10">
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.3) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />
          <div className="relative">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 text-secondary-300 text-xs font-bold uppercase tracking-[0.2em]">
                <CalendarCheck className="w-4 h-4" />
                Enrollment, by LEMU
              </span>
              <h3 className="mt-3 text-2xl sm:text-3xl font-bold text-white">
                Your next digital skill starts right here.
              </h3>
              <p className="mt-3 text-white/70 text-sm sm:text-base leading-relaxed">
                No confusing redirects and no unfinished pages. Choose a course,
                tell us what you want to learn, and our LEMU team will confirm
                your class schedule and payment details personally.
              </p>
            </div>

            <div className="mt-8 grid sm:grid-cols-3 gap-4">
              {[
                { number: '01', title: 'Choose your course', text: 'Compare the learning paths above and pick the right fit.' },
                { number: '02', title: 'Send your details', text: 'Complete the application form without leaving this website.' },
                { number: '03', title: 'Get confirmed', text: 'LEMU contacts you with the next class and payment steps.' },
              ].map((step) => (
                <div key={step.number} className="rounded-2xl bg-white/[0.06] border border-white/10 p-4">
                  <span className="text-secondary-400 text-xs font-bold tracking-wider">{step.number}</span>
                  <h4 className="mt-2 text-white font-semibold">{step.title}</h4>
                  <p className="mt-1.5 text-white/55 text-xs leading-relaxed">{step.text}</p>
                </div>
              ))}
            </div>

            <button
              onClick={() => setSelectedCourse(COURSES[0])}
              className="mt-8 inline-flex items-center gap-2 px-6 py-3.5 bg-secondary-500 hover:bg-secondary-600 text-white font-semibold rounded-xl shadow-lg shadow-secondary-500/20 transition-all duration-300 hover:scale-105"
            >
              Start your LEMU application
              <CalendarCheck className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Booking modal */}
      {selectedCourse && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-primary-950/80 backdrop-blur-sm animate-fade-in"
          onClick={closeBooking}
        >
          <div
            className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-3xl shadow-2xl p-8 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={closeBooking}
              className="absolute top-4 right-4 p-2 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors"
              aria-label="Close booking form"
            >
              <X className="w-5 h-5" />
            </button>

            {booked ? (
              <div className="text-center py-6">
                <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-5">
                  <CheckCircle2 className="w-9 h-9 text-green-600" />
                </div>
                <h3 className="text-2xl font-bold text-primary-900 mb-3">You're on the list!</h3>
                <p className="text-neutral-600 text-sm leading-relaxed mb-6">
                  We've saved your interest in{' '}
                  <span className="font-semibold text-primary-800">{selectedCourse.title}</span>.
                  Our team will contact you with payment and enrollment details
                  for the next class.
                </p>
                <div className="flex flex-col gap-3">
                  <button
                    onClick={closeBooking}
                    className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-xl transition-colors"
                  >
                    Back to course options
                  </button>
                  <a
                    href="#contact"
                    onClick={closeBooking}
                    className="px-6 py-3 border border-neutral-200 hover:bg-neutral-50 text-neutral-700 text-sm font-semibold rounded-xl transition-colors"
                  >
                    Contact LEMU directly
                  </a>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-2 pr-10">
                  <div className="w-10 h-10 rounded-xl bg-primary-600 flex items-center justify-center flex-shrink-0">
                    <CalendarCheck className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-primary-900">Book Your Interest</h3>
                </div>
                <p className="text-sm text-neutral-500 mb-1">{selectedCourse.title}</p>
                <p className="text-xs text-neutral-400 mb-6 leading-relaxed">
                  Leave your details and we'll reach out with payment and
                  enrollment details for the next batch.
                </p>

                <form className="space-y-4" onSubmit={handleBooking}>
                  <div>
                    <label htmlFor="booking-name" className="block text-sm font-medium text-neutral-700 mb-1.5">Full Name</label>
                    <input
                      id="booking-name"
                      name="name"
                      type="text"
                      required
                      placeholder="Your name"
                      className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-sm text-neutral-800 placeholder:text-neutral-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label htmlFor="booking-email" className="block text-sm font-medium text-neutral-700 mb-1.5">Email</label>
                    <input
                      id="booking-email"
                      name="email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-sm text-neutral-800 placeholder:text-neutral-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label htmlFor="booking-phone" className="block text-sm font-medium text-neutral-700 mb-1.5">
                      Phone / WhatsApp <span className="text-neutral-400 font-normal">(optional)</span>
                    </label>
                    <input
                      id="booking-phone"
                      name="phone"
                      type="tel"
                      placeholder="080..."
                      className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-sm text-neutral-800 placeholder:text-neutral-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="booking-education" className="block text-sm font-medium text-neutral-700 mb-1.5">
                        Education / Work Level <span className="text-neutral-400 font-normal">(optional)</span>
                      </label>
                      <select
                        id="booking-education"
                        name="education_level"
                        className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-sm text-neutral-800 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                      >
                        <option value="">Select level</option>
                        <option>Secondary school</option>
                        <option>Student</option>
                        <option>Graduate</option>
                        <option>Working professional</option>
                        <option>Business owner</option>
                        <option>Other</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="booking-schedule" className="block text-sm font-medium text-neutral-700 mb-1.5">
                        Preferred Schedule <span className="text-neutral-400 font-normal">(optional)</span>
                      </label>
                      <select
                        id="booking-schedule"
                        name="preferred_schedule"
                        className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-sm text-neutral-800 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                      >
                        <option value="">Choose schedule</option>
                        <option>Weekday mornings</option>
                        <option>Weekday evenings</option>
                        <option>Saturday</option>
                        <option>Sunday</option>
                        <option>Any schedule</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="booking-goals" className="block text-sm font-medium text-neutral-700 mb-1.5">
                      What do you want to achieve? <span className="text-neutral-400 font-normal">(optional)</span>
                    </label>
                    <textarea
                      id="booking-goals"
                      name="learning_goals"
                      rows={3}
                      placeholder="Tell us what you hope to learn or build..."
                      className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-sm text-neutral-800 placeholder:text-neutral-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
                    />
                  </div>

                  {error && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm leading-relaxed">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 bg-secondary-500 hover:bg-secondary-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-xl shadow-lg shadow-secondary-500/20 transition-all duration-300"
                  >
                    {submitting ? 'Booking...' : 'Book My Interest'}
                  </button>
                  <p className="text-[11px] text-neutral-400 text-center leading-relaxed">
                    No payment now — we'll use these details to confirm your
                    spot and send payment instructions before class starts.
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
