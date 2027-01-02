import { useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  Clock3,
  Download,
  ExternalLink,
  GraduationCap,
  LogIn,
  Mail,
  MessageCircle,
  PlayCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useReveal } from '@/hooks/useReveal';

type AuthMode = 'sign-in' | 'sign-up';

type AcademyCourse = {
  id: string;
  slug: string;
  title: string;
  description: string;
  duration: string;
  level: string;
  format: string;
  price: string;
  featured: boolean;
};

type StudentNotification = {
  id: string;
  subject: string;
  status: 'queued' | 'sent' | 'failed';
  created_at: string;
};

type StudentEnrollment = {
  id: string;
  access_status: 'pending' | 'active' | 'paused' | 'completed';
  whatsapp_access_granted: boolean;
  enrolled_at: string;
  academy_courses: {
    id: string;
    title: string;
    slug: string;
    description: string;
    duration: string;
    whatsapp_group_link: string | null;
  } | null;
};

type StudentPayment = {
  id: string;
  course_id: string;
  amount: string;
  payment_reference: string;
  payment_status: 'pending' | 'successful' | 'failed' | 'refunded';
  created_at: string;
};

type CourseModule = {
  id: string;
  title: string;
  description: string | null;
  sort_order: number;
  academy_lessons: CourseLesson[];
};

type CourseLesson = {
  id: string;
  title: string;
  description: string | null;
  video_url: string | null;
  pdf_path: string | null;
  duration: string | null;
  sort_order: number;
};

type LessonProgressRow = {
  id: string;
  lesson_id: string;
  completed: boolean;
  video_position: number;
};

type ClassroomState = {
  enrollment: StudentEnrollment;
  modules: CourseModule[];
  progress: LessonProgressRow[];
};

function embedUrl(raw: string): string | null {
  const url = raw.trim();
  const youtube = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  if (youtube) return `https://www.youtube.com/embed/${youtube[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return url.startsWith('https://') ? url : null;
}

const courseAccents = ['from-primary-500 to-sky-400', 'from-secondary-500 to-orange-400', 'from-accent-500 to-teal-300'];

export default function Academy() {
  const { ref, revealed } = useReveal<HTMLDivElement>();
  const [courses, setCourses] = useState<AcademyCourse[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [payments, setPayments] = useState<StudentPayment[]>([]);
  const [notifications, setNotifications] = useState<StudentNotification[]>([]);
  const [classroom, setClassroom] = useState<ClassroomState | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [enrollingCourseId, setEnrollingCourseId] = useState<string | null>(null);
  const [enrollFeedback, setEnrollFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [studentLoading, setStudentLoading] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadCatalog() {
      const { data, error } = await supabase
        .from('academy_courses')
        .select('id, slug, title, description, duration, level, format, price, featured')
        .eq('published', true)
        .order('featured', { ascending: false })
        .order('created_at', { ascending: false });

      if (!active) return;
      if (error) {
        console.error('Academy catalogue could not be loaded', error);
        setCourses([]);
      } else {
        setCourses((data ?? []) as AcademyCourse[]);
      }
      setLoading(false);
    }

    void loadCatalog();
    supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setEnrollments([]);
        setPayments([]);
        setNotifications([]);
        setClassroom(null);
        setActiveLessonId(null);
        setPdfUrl(null);
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) return;

    let active = true;
    const userId = session.user.id;
    setStudentLoading(true);

    async function loadStudentPortal() {
      const [enrollmentResult, paymentResult, notificationResult] = await Promise.all([
        supabase
          .from('academy_enrollments')
          .select('id, access_status, whatsapp_access_granted, enrolled_at, academy_courses(id, title, slug, description, duration, whatsapp_group_link)')
          .eq('student_id', userId)
          .order('updated_at', { ascending: false }),
        supabase
          .from('academy_payments')
          .select('id, course_id, amount, payment_reference, payment_status, created_at')
          .eq('student_id', userId)
          .order('created_at', { ascending: false }),
        supabase
          .from('academy_notifications')
          .select('id, subject, status, created_at')
          .eq('student_id', userId)
          .order('created_at', { ascending: false })
          .limit(4),
      ]);

      if (!active) return;
      if (enrollmentResult.error || paymentResult.error || notificationResult.error) {
        console.error('Student portal could not be loaded', enrollmentResult.error ?? paymentResult.error ?? notificationResult.error);
        setEnrollments([]);
        setPayments([]);
        setNotifications([]);
      } else {
        const normalized = (enrollmentResult.data ?? []).map((row) => ({
          ...row,
          academy_courses: Array.isArray(row.academy_courses) ? row.academy_courses[0] ?? null : row.academy_courses,
        }));
        setEnrollments(normalized as unknown as StudentEnrollment[]);
        setPayments((paymentResult.data ?? []) as StudentPayment[]);
        setNotifications((notificationResult.data ?? []) as StudentNotification[]);
      }
      setStudentLoading(false);
    }

    void loadStudentPortal();
    return () => {
      active = false;
    };
  }, [session]);

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError(null);
    setAuthMessage(null);

    const normalizedEmail = email.trim().toLowerCase();
    const result = authMode === 'sign-in'
      ? await supabase.auth.signInWithPassword({ email: normalizedEmail, password })
      : await supabase.auth.signUp({ email: normalizedEmail, password });

    if (result.error) {
      console.error('Student authentication failed', result.error);
      setAuthError('We could not complete that request. Check your details and try again.');
      return;
    }

    if (authMode === 'sign-up' && !result.data.session) {
      setAuthMessage('Your student account is ready. Check your email if confirmation is required, then sign in.');
    }
  }

  async function requestEnrollment(courseId: string) {
    setEnrollingCourseId(courseId);
    setEnrollFeedback(null);
    const { data, error } = await supabase.rpc('student_request_enrollment', { p_course_id: courseId });
    setEnrollingCourseId(null);

    if (error) {
      console.error('Enrollment request failed', error);
      setEnrollFeedback('Your request could not be saved. Please try again or contact LEMU on WhatsApp.');
      return;
    }

    setEnrollFeedback('Request received. Send your payment and LEMU will activate your access.');
    if (session) {
      setStudentLoading(true);
      const userId = session.user.id;
      const [enrollmentResult, paymentResult] = await Promise.all([
        supabase
          .from('academy_enrollments')
          .select('id, access_status, whatsapp_access_granted, enrolled_at, academy_courses(id, title, slug, description, duration, whatsapp_group_link)')
          .eq('student_id', userId)
          .order('updated_at', { ascending: false }),
        supabase
          .from('academy_payments')
          .select('id, course_id, amount, payment_reference, payment_status, created_at')
          .eq('student_id', userId)
          .order('created_at', { ascending: false }),
      ]);
      if (!enrollmentResult.error && !paymentResult.error) {
        const normalized = (enrollmentResult.data ?? []).map((row) => ({
          ...row,
          academy_courses: Array.isArray(row.academy_courses) ? row.academy_courses[0] ?? null : row.academy_courses,
        }));
        setEnrollments(normalized as unknown as StudentEnrollment[]);
        setPayments((paymentResult.data ?? []) as StudentPayment[]);
      }
      setStudentLoading(false);
    }
  }

  async function openClassroom(enrollment: StudentEnrollment) {
    const course = enrollment.academy_courses;
    if (!course || !session) return;
    setEnrollFeedback(null);
    setPdfUrl(null);

    const [moduleResult, progressResult] = await Promise.all([
      supabase
        .from('academy_modules')
        .select('id, title, description, sort_order, academy_lessons(id, title, description, video_url, pdf_path, duration, sort_order)')
        .eq('course_id', course.id)
        .order('sort_order'),
      supabase
        .from('academy_lesson_progress')
        .select('id, lesson_id, completed, video_position')
        .eq('student_id', session.user.id),
    ]);

    if (moduleResult.error || progressResult.error) {
      console.error('Classroom could not be loaded', moduleResult.error ?? progressResult.error);
      setEnrollFeedback('Your classroom could not be loaded. Please try again.');
      return;
    }

    const normalizedModules = ((moduleResult.data ?? []) as unknown as { id: string; title: string; description: string | null; sort_order: number; academy_lessons: CourseLesson[] | null }[])
      .map((row) => ({ ...row, academy_lessons: (row.academy_lessons ?? []).slice().sort((a, b) => a.sort_order - b.sort_order) }))
      .sort((a, b) => a.sort_order - b.sort_order);

    setClassroom({ enrollment, modules: normalizedModules, progress: (progressResult.data ?? []) as LessonProgressRow[] });
    const firstLesson = normalizedModules[0]?.academy_lessons[0];
    setActiveLessonId(firstLesson?.id ?? null);
  }

  async function openLessonPdf(lesson: CourseLesson) {
    if (!lesson.pdf_path) return;
    const { data, error } = await supabase.storage.from('academy-materials').createSignedUrl(lesson.pdf_path, 300);
    if (error || !data) {
      console.error('PDF could not be opened', error);
      setEnrollFeedback('That document could not be opened. Please try again.');
      return;
    }
    setPdfUrl(data.signedUrl);
  }

  async function markLessonComplete(lessonId: string, completed: boolean) {
    if (!classroom || !session) return;
    const courseId = classroom.enrollment.academy_courses?.id;
    if (!courseId) return;

    const existing = classroom.progress.find((row) => row.lesson_id === lessonId);
    if (existing) {
      const { error } = await supabase
        .from('academy_lesson_progress')
        .update({ completed, completed_at: completed ? new Date().toISOString() : null, updated_at: new Date().toISOString() })
        .eq('id', existing.id);
      if (error) {
        console.error('Progress could not be saved', error);
        return;
      }
      setClassroom({ ...classroom, progress: classroom.progress.map((row) => row.lesson_id === lessonId ? { ...row, completed } : row) });
    } else {
      const { data, error } = await supabase
        .from('academy_lesson_progress')
        .insert({ lesson_id: lessonId, course_id: courseId, completed })
        .select('id, lesson_id, completed, video_position')
        .maybeSingle();
      if (error || !data) {
        console.error('Progress could not be saved', error);
        return;
      }
      setClassroom({ ...classroom, progress: [...classroom.progress, data as LessonProgressRow] });
    }
  }

  return (
    <section id="academy" className="relative overflow-hidden bg-neutral-950 py-24 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(51,119,246,0.18),transparent_35%),radial-gradient(circle_at_85%_75%,rgba(245,158,11,0.12),transparent_32%)]" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div ref={ref} className={revealed ? 'revealed' : 'reveal'}>
          <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-secondary-400/25 bg-secondary-400/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-secondary-300">
                <GraduationCap className="h-4 w-4" />
                LEMU Online Academy
              </span>
              <h2 className="mt-6 max-w-xl text-4xl font-bold leading-tight sm:text-5xl">
                A digital classroom built around your next opportunity.
              </h2>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/65">
                Learn to build, create, and work smarter with Web Development, AI Content Creation, and AI + Web Combo — with DeepSeek, Claude, ChatGPT, and Gemini included in the journey.
              </p>
              <div className="mt-8 flex flex-wrap gap-3 text-sm text-white/70">
                {['Live online classes', 'Practical projects', 'Support from LEMU'].map((item) => (
                  <span key={item} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2">
                    <CheckCircle2 className="h-4 w-4 text-accent-300" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-5 shadow-2xl shadow-black/20 backdrop-blur-xl sm:p-7">
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/40">Student portal</p>
                  <h3 className="mt-1 text-xl font-bold">Your learning desk</h3>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-500/20 text-primary-200">
                  <BookOpen className="h-5 w-5" />
                </div>
              </div>

              {session ? (
                <div className="pt-5">
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-accent-400/20 bg-accent-400/10 p-4">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-accent-200">Signed in as</p>
                      <p className="mt-1 break-all text-sm font-semibold text-white">{session.user.email}</p>
                    </div>
                    <button type="button" onClick={() => void supabase.auth.signOut()} className="rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-white/70 transition hover:border-white/30 hover:text-white">
                      Sign out
                    </button>
                  </div>

                  {studentLoading ? (
                    <div className="flex items-center gap-3 py-10 text-sm text-white/60"><span className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-secondary-400" />Loading your access</div>
                  ) : enrollments.length === 0 ? (
                    <div className="py-8 text-center">
                      <ShieldCheck className="mx-auto h-8 w-8 text-secondary-300" />
                      <p className="mt-3 font-semibold">Your account is ready</p>
                      <p className="mt-2 text-sm leading-relaxed text-white/55">LEMU will activate your course here after your application and enrollment are confirmed.</p>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-3">
                      {enrollments.map((enrollment) => {
                        const course = enrollment.academy_courses;
                        if (!course) return null;
                        const activeAccess = enrollment.access_status === 'active' || enrollment.access_status === 'completed';
                        return (
                          <div key={enrollment.id} className="rounded-2xl border border-white/10 bg-black/10 p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="font-semibold text-white">{course.title}</p>
                                <p className="mt-1 text-xs text-white/45">{course.duration}</p>
                              </div>
                              <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${activeAccess ? 'bg-accent-400/15 text-accent-200' : 'bg-secondary-400/15 text-secondary-200'}`}>
                                {enrollment.access_status}
                              </span>
                            </div>
                            <div className="mt-4 flex flex-wrap gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs text-white/55"><BookOpen className="h-3.5 w-3.5" />Course access</span>
                              {activeAccess && (
                                <button type="button" onClick={() => void openClassroom(enrollment)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-400"><PlayCircle className="h-3.5 w-3.5" />Open classroom</button>
                              )}
                              {activeAccess && enrollment.whatsapp_access_granted && course.whatsapp_group_link ? (
                                <a href={course.whatsapp_group_link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-accent-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-accent-600"><MessageCircle className="h-3.5 w-3.5" />Join WhatsApp group</a>
                              ) : <span className="text-xs text-white/40">Group access will appear after activation</span>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {payments.length > 0 && (
                    <div className="mt-5 rounded-2xl border border-white/10 bg-black/10 p-4">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-white/45"><Mail className="h-3.5 w-3.5 text-secondary-300" />Payments</div>
                      <div className="mt-3 space-y-2">
                        {payments.map((payment) => (
                          <div key={payment.id} className="rounded-xl bg-white/[0.04] px-3 py-2.5">
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-xs font-semibold text-white/80">{payment.amount}</p>
                              <span className={`whitespace-nowrap text-[10px] font-bold uppercase ${payment.payment_status === 'successful' ? 'text-accent-300' : payment.payment_status === 'pending' ? 'text-secondary-300' : 'text-red-300'}`}>{payment.payment_status}</span>
                            </div>
                            <p className="mt-1 text-[11px] text-white/40">Ref {payment.payment_reference}</p>
                          </div>
                        ))}
                        <p className="pt-1 text-[11px] leading-relaxed text-white/40">After sending your payment by bank transfer or POS at the LEMU office, LEMU confirms it here and your course opens.</p>
                      </div>
                    </div>
                  )}

                  {notifications.length > 0 && (
                    <div className="mt-5 rounded-2xl border border-white/10 bg-black/10 p-4">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-white/45"><Bell className="h-3.5 w-3.5 text-secondary-300" />Updates</div>
                      <div className="mt-3 space-y-2">
                        {notifications.map((notification) => (
                          <div key={notification.id} className="flex items-start justify-between gap-3 rounded-xl bg-white/[0.04] px-3 py-2.5">
                            <p className="text-xs leading-relaxed text-white/70">{notification.subject}</p>
                            <span className={`whitespace-nowrap text-[10px] font-bold uppercase ${notification.status === 'sent' ? 'text-accent-300' : notification.status === 'failed' ? 'text-red-300' : 'text-secondary-300'}`}>{notification.status}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <form className="space-y-4 pt-5" onSubmit={handleAuthSubmit}>
                  <div className="grid grid-cols-2 rounded-xl bg-black/15 p-1">
                    {(['sign-in', 'sign-up'] as AuthMode[]).map((mode) => (
                      <button key={mode} type="button" onClick={() => { setAuthMode(mode); setAuthError(null); setAuthMessage(null); }} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${authMode === mode ? 'bg-white text-primary-900' : 'text-white/55 hover:text-white'}`}>
                        {mode === 'sign-in' ? 'Sign in' : 'Create account'}
                      </button>
                    ))}
                  </div>
                  <label className="block text-sm font-medium text-white/75">Email address<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required autoComplete="email" placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-white/10 bg-black/15 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-secondary-400" /></label>
                  <label className="block text-sm font-medium text-white/75">Password<input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required minLength={6} autoComplete={authMode === 'sign-in' ? 'current-password' : 'new-password'} placeholder="At least 6 characters" className="mt-2 w-full rounded-xl border border-white/10 bg-black/15 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-secondary-400" /></label>
                  {authError && <p className="rounded-xl border border-red-300/20 bg-red-400/10 p-3 text-sm text-red-200">{authError}</p>}
                  {authMessage && <p className="rounded-xl border border-accent-300/20 bg-accent-400/10 p-3 text-sm text-accent-200">{authMessage}</p>}
                  <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-secondary-500/20 transition hover:-translate-y-0.5 hover:bg-secondary-600"><LogIn className="h-4 w-4" />{authMode === 'sign-in' ? 'Open student portal' : 'Create student account'}</button>
                  <p className="text-center text-xs leading-relaxed text-white/40">Your course access and learning updates will appear here when LEMU activates your account.</p>
                </form>
              )}
            </div>
          </div>

          {classroom && (
            <div className="mt-10 rounded-[2rem] border border-white/10 bg-white/[0.05] p-5 shadow-2xl shadow-black/20 backdrop-blur-xl sm:p-7">
              <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-secondary-300">Learning classroom</p>
                  <h3 className="mt-1 text-xl font-bold">{classroom.enrollment.academy_courses?.title ?? 'Course'}</h3>
                </div>
                <button type="button" onClick={() => { setClassroom(null); setPdfUrl(null); }} className="self-start rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-white/70 transition hover:border-white/30 hover:text-white">Close classroom</button>
              </div>
              {(() => {
                const allLessons = classroom.modules.flatMap((module) => module.academy_lessons);
                const completedCount = allLessons.filter((lesson) => classroom.progress.some((row) => row.lesson_id === lesson.id && row.completed)).length;
                const percent = allLessons.length === 0 ? 0 : Math.round((completedCount / allLessons.length) * 100);
                const activeLesson = allLessons.find((lesson) => lesson.id === activeLessonId) ?? null;
                const activeProgress = activeLesson ? classroom.progress.find((row) => row.lesson_id === activeLesson.id) : undefined;

                return (
                  <div className="mt-5">
                    <div className="flex items-center justify-between gap-3 text-xs text-white/55">
                      <span>{completedCount} of {allLessons.length} lessons completed</span>
                      <span className="font-bold text-accent-300">{percent}%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-primary-500 to-accent-400 transition-all duration-500" style={{ width: `${percent}%` }} />
                    </div>

                    <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
                      <nav className="space-y-4">
                        {classroom.modules.length === 0 && <p className="rounded-2xl border border-white/10 bg-black/10 p-4 text-sm text-white/50">Your instructor has not published lessons for this course yet. Check back soon.</p>}
                        {classroom.modules.map((module, moduleIndex) => (
                          <div key={module.id} className="rounded-2xl border border-white/10 bg-black/10 p-4">
                            <p className="text-xs font-bold uppercase tracking-wider text-white/45">Module {moduleIndex + 1}</p>
                            <p className="mt-1 text-sm font-semibold text-white">{module.title}</p>
                            <ul className="mt-3 space-y-1.5">
                              {module.academy_lessons.map((lesson, lessonIndex) => {
                                const done = classroom.progress.some((row) => row.lesson_id === lesson.id && row.completed);
                                const isActive = lesson.id === activeLessonId;
                                return (
                                  <li key={lesson.id}>
                                    <button type="button" onClick={() => { setActiveLessonId(lesson.id); setPdfUrl(null); }} className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${isActive ? 'bg-secondary-500/20 text-white' : 'text-white/60 hover:bg-white/[0.06]'}`}>
                                      {done ? <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0 text-accent-300" /> : <PlayCircle className="h-3.5 w-3.5 flex-shrink-0 text-white/35" />}
                                      <span className="flex-1">{moduleIndex + 1}.{lessonIndex + 1} {lesson.title}</span>
                                      {lesson.duration && <span className="whitespace-nowrap text-[10px] text-white/35">{lesson.duration}</span>}
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        ))}
                      </nav>

                      <div>
                        {activeLesson ? (
                          <div>
                            <h4 className="text-lg font-bold text-white">{activeLesson.title}</h4>
                            {activeLesson.description && <p className="mt-2 text-sm leading-relaxed text-white/60">{activeLesson.description}</p>}
                            {activeLesson.video_url && embedUrl(activeLesson.video_url) && (
                              <div className="mt-4 aspect-video overflow-hidden rounded-2xl border border-white/10 bg-black">
                                <iframe src={embedUrl(activeLesson.video_url) as string} title={activeLesson.title} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                              </div>
                            )}
                            {activeLesson.pdf_path && (
                              <div className="mt-4">
                                {pdfUrl && <iframe src={pdfUrl} title={`${activeLesson.title} material`} className="h-72 w-full rounded-2xl border border-white/10 bg-white" />}
                                <div className="mt-2 flex flex-wrap gap-2">
                                  {!pdfUrl && <button type="button" onClick={() => void openLessonPdf(activeLesson)} className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"><BookOpen className="h-3.5 w-3.5" />Open lesson PDF</button>}
                                  {pdfUrl && <a href={pdfUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"><Download className="h-3.5 w-3.5" />Open in new tab</a>}
                                </div>
                              </div>
                            )}
                            <div className="mt-5 flex flex-wrap items-center gap-3">
                              <button
                                type="button"
                                onClick={() => void markLessonComplete(activeLesson.id, !(activeProgress?.completed ?? false))}
                                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${activeProgress?.completed ? 'bg-accent-500 text-white hover:bg-accent-600' : 'bg-secondary-500 text-white hover:bg-secondary-600'}`}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                {activeProgress?.completed ? 'Completed' : 'Mark as completed'}
                              </button>
                              {(() => {
                                const index = allLessons.findIndex((lesson) => lesson.id === activeLesson.id);
                                const previous = allLessons[index - 1];
                                const next = allLessons[index + 1];
                                return (
                                  <div className="flex gap-2">
                                    <button type="button" disabled={!previous} onClick={() => { setActiveLessonId(previous?.id ?? null); setPdfUrl(null); }} className="rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-semibold text-white/70 transition hover:border-white/30 hover:text-white disabled:opacity-30">Previous</button>
                                    <button type="button" disabled={!next} onClick={() => { setActiveLessonId(next?.id ?? null); setPdfUrl(null); }} className="rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-semibold text-white/70 transition hover:border-white/30 hover:text-white disabled:opacity-30">Next</button>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        ) : (
                          <p className="rounded-2xl border border-white/10 bg-black/10 p-6 text-sm text-white/50">Select a lesson from the list to start learning.</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {loading ? <div className="md:col-span-3 rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center text-sm text-white/50">Loading the current learning paths...</div> : courses.map((course, index) => (
              <article key={course.id} className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.05] p-6 transition duration-300 hover:-translate-y-1 hover:border-secondary-300/40 hover:bg-white/[0.08]">
                <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${courseAccents[index % courseAccents.length]}`} />
                {course.featured && <span className="absolute right-5 top-5 rounded-full bg-secondary-400/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-secondary-200">Featured</span>}
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-500/15 text-primary-200"><Sparkles className="h-5 w-5" /></div>
                <h3 className="mt-5 text-xl font-bold">{course.title}</h3>
                <p className="mt-3 min-h-[72px] text-sm leading-relaxed text-white/55">{course.description}</p>
                <div className="mt-5 flex flex-wrap gap-2 text-xs text-white/55"><span className="inline-flex items-center gap-1.5 rounded-lg bg-black/15 px-2.5 py-2"><Clock3 className="h-3.5 w-3.5 text-secondary-300" />{course.duration}</span><span className="rounded-lg bg-black/15 px-2.5 py-2">{course.level}</span></div>
                <button
                  type="button"
                  disabled={!session || enrollingCourseId === course.id}
                  onClick={() => void requestEnrollment(course.id)}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-secondary-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-secondary-600 disabled:opacity-50"
                >
                  {enrollingCourseId === course.id ? 'Sending...' : session ? 'Enroll in this course' : 'Sign in to enroll'}
                </button>
              </article>
            ))}
            {enrollFeedback && <p className="mt-4 rounded-xl border border-accent-300/20 bg-accent-400/10 p-4 text-sm text-accent-200 md:col-span-3">{enrollFeedback}</p>}
          </div>
          <div className="mt-8 flex flex-col justify-between gap-5 rounded-2xl border border-white/10 bg-primary-900/50 p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="flex items-start gap-3"><Mail className="mt-0.5 h-5 w-5 flex-shrink-0 text-secondary-300" /><p className="text-sm leading-relaxed text-white/65">After activation, your student desk keeps your course access, updates, and WhatsApp learning community in one place.</p></div>
            <a href="#contact" className="inline-flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-white transition hover:text-secondary-300">Talk to LEMU <ExternalLink className="h-4 w-4" /></a>
          </div>
        </div>
      </div>
    </section>
  );
}
