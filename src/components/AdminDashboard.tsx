import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  ArrowDownUp,
  BookOpen,
  Check,
  CheckCircle2,
  Clock3,
  ExternalLink,
  GraduationCap,
  LogOut,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import AcademyAdmin from '@/components/AcademyAdmin';

type AuthMode = 'sign-in' | 'sign-up';
type SortMode = 'newest' | 'oldest' | 'course' | 'name';
type ApplicationStatus = 'new' | 'reviewed' | 'contacted';

interface CourseApplication {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  course_slug: string;
  course_title: string;
  education_level: string | null;
  learning_goals: string | null;
  preferred_schedule: string | null;
  status: ApplicationStatus;
  created_at: string;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function statusLabel(status: ApplicationStatus) {
  if (status === 'reviewed') return 'Reviewed';
  if (status === 'contacted') return 'Contacted';
  return 'New';
}

export default function AdminDashboard() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [applications, setApplications] = useState<CourseApplication[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<CourseApplication | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [courseFilter, setCourseFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'applications' | 'academy'>('applications');

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setAuthLoading(false);
      }
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setApplications([]);
        setIsAdmin(false);
        setSelectedApplication(null);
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
    setDashboardLoading(true);
    setDataError(null);

    async function verifyAdminAndLoad() {
      const { data: claimedAdmin, error: claimError } = await supabase.rpc('claim_first_admin');

      if (!active) return;

      if (claimError || !claimedAdmin) {
        if (claimError) console.error('Admin access check failed', claimError);
        setIsAdmin(false);
        setDashboardLoading(false);
        return;
      }

      setIsAdmin(true);
      const { data, error } = await supabase
        .from('course_interests')
        .select('id, name, email, phone, course_slug, course_title, education_level, learning_goals, preferred_schedule, status, created_at')
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error) {
        console.error('Course applications could not be loaded', error);
        setDataError('Applications could not be loaded right now. Please try again.');
        setApplications([]);
      } else {
        setApplications((data ?? []) as CourseApplication[]);
      }

      setDashboardLoading(false);
    }

    void verifyAdminAndLoad();

    return () => {
      active = false;
    };
  }, [session]);

  const courseOptions = useMemo(
    () => Array.from(new Set(applications.map((application) => application.course_title))).sort(),
    [applications]
  );

  const visibleApplications = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    const filtered = applications.filter((application) => {
      const matchesCourse = courseFilter === 'all' || application.course_title === courseFilter;
      const searchableText = `${application.name} ${application.email} ${application.course_title}`.toLowerCase();
      return matchesCourse && (!normalizedSearch || searchableText.includes(normalizedSearch));
    });

    return filtered.sort((first, second) => {
      if (sortMode === 'oldest') return first.created_at.localeCompare(second.created_at);
      if (sortMode === 'course') return first.course_title.localeCompare(second.course_title);
      if (sortMode === 'name') return first.name.localeCompare(second.name);
      return second.created_at.localeCompare(first.created_at);
    });
  }, [applications, courseFilter, searchTerm, sortMode]);

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError(null);
    setAuthMessage(null);

    const normalizedEmail = email.trim().toLowerCase();
    const result = authMode === 'sign-in'
      ? await supabase.auth.signInWithPassword({ email: normalizedEmail, password })
      : await supabase.auth.signUp({ email: normalizedEmail, password });

    if (result.error) {
      console.error('Admin authentication failed', result.error);
      setAuthError('We could not complete that request. Check your details and try again.');
      return;
    }

    if (authMode === 'sign-up' && !result.data.session) {
      setAuthMessage('Your account was created. Check your email to finish setting it up, then sign in here.');
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setSession(null);
    setIsAdmin(false);
  }

  async function markReviewed(application: CourseApplication) {
    if (application.status === 'reviewed') return;

    setUpdatingId(application.id);
    const { error } = await supabase
      .from('course_interests')
      .update({ status: 'reviewed' })
      .eq('id', application.id);

    if (error) {
      console.error('Application status could not be updated', error);
      setDataError('The application status could not be updated. Please try again.');
      setUpdatingId(null);
      return;
    }

    const updatedApplication = { ...application, status: 'reviewed' as const };
    setApplications((current) => current.map((item) => item.id === application.id ? updatedApplication : item));
    setSelectedApplication((current) => current?.id === application.id ? updatedApplication : current);
    setUpdatingId(null);
  }

  if (authLoading) {
    return <LoadingScreen label="Checking secure access" />;
  }

  if (!session) {
    return (
      <main className="min-h-screen bg-primary-950 flex items-center justify-center px-4 py-12 relative overflow-hidden">
        <div className="absolute -top-40 -right-40 w-[30rem] h-[30rem] rounded-full bg-primary-500/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-[30rem] h-[30rem] rounded-full bg-secondary-500/10 blur-3xl" />
        <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 sm:p-10">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-primary-600 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-secondary-600">LEMU Digital</p>
              <h1 className="text-xl font-bold text-primary-950">Admin Dashboard</h1>
            </div>
          </div>

          <div className="mb-7">
            <h2 className="text-3xl font-bold text-primary-950">
              {authMode === 'sign-in' ? 'Welcome back' : 'Create admin access'}
            </h2>
            <p className="mt-2 text-sm text-neutral-500 leading-relaxed">
              {authMode === 'sign-in'
                ? 'Sign in to review course applications and candidate details.'
                : 'The first account created here becomes the initial dashboard admin.'}
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleAuthSubmit}>
            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-neutral-700 mb-1.5">Email address</label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoComplete="email"
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-xl border border-neutral-200 bg-neutral-50 text-sm text-neutral-800 placeholder:text-neutral-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-neutral-700 mb-1.5">Password</label>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={6}
                autoComplete={authMode === 'sign-in' ? 'current-password' : 'new-password'}
                placeholder="At least 6 characters"
                className="w-full px-4 py-3 rounded-xl border border-neutral-200 bg-neutral-50 text-sm text-neutral-800 placeholder:text-neutral-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
              />
            </div>

            {authError && <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{authError}</div>}
            {authMessage && <div className="p-3.5 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm">{authMessage}</div>}

            <button type="submit" className="w-full py-3.5 rounded-xl bg-secondary-500 hover:bg-secondary-600 text-white font-semibold shadow-lg shadow-secondary-500/20 transition-all duration-300 hover:-translate-y-0.5">
              {authMode === 'sign-in' ? 'Sign in securely' : 'Create admin account'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setAuthMode(authMode === 'sign-in' ? 'sign-up' : 'sign-in');
              setAuthError(null);
              setAuthMessage(null);
            }}
            className="w-full mt-5 text-sm font-medium text-primary-700 hover:text-primary-900 transition-colors"
          >
            {authMode === 'sign-in' ? 'First time here? Create the admin account' : 'Already have access? Sign in'}
          </button>

          <a href="#home" className="mt-6 flex items-center justify-center gap-2 text-xs text-neutral-400 hover:text-primary-600 transition-colors">
            Return to website
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="min-h-screen bg-neutral-100 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-5">
            <ShieldCheck className="w-8 h-8 text-amber-600" />
          </div>
          <h1 className="text-2xl font-bold text-primary-950">Admin access is restricted</h1>
          <p className="mt-3 text-sm text-neutral-600 leading-relaxed">
            This account is signed in, but it is not registered as a dashboard administrator.
          </p>
          <button onClick={handleSignOut} className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-900 text-white text-sm font-semibold hover:bg-primary-800 transition-colors">
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-neutral-100">
      <header className="bg-primary-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-secondary-500 flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-xs text-secondary-300 uppercase tracking-[0.2em] font-semibold">LEMU Online Academy</p>
                <h1 className="text-2xl font-bold">Course Applications</h1>
              </div>
            </div>
            <p className="mt-4 text-sm text-white/60">Review candidate goals, contact details, and enrollment interest in one place.</p>
          </div>
          <div className="flex items-center gap-3">
            <a href="#home" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white transition-colors">
              Website
              <ExternalLink className="w-4 h-4" />
            </a>
            <button onClick={handleSignOut} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-medium transition-colors">
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="bg-white border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-2 py-3">
          <button type="button" onClick={() => setActiveView('applications')} className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${activeView === 'applications' ? 'bg-primary-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}><BookOpen className="mr-2 inline h-4 w-4" />Applications</button>
          <button type="button" onClick={() => setActiveView('academy')} className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${activeView === 'academy' ? 'bg-primary-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}><GraduationCap className="mr-2 inline h-4 w-4" />Academy management</button>
        </div>
      </div>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeView === 'academy' ? <AcademyAdmin session={session} /> : <>
        <div className="grid sm:grid-cols-3 gap-4 mb-7">
          <SummaryCard icon={BookOpen} label="Total applications" value={applications.length.toString()} />
          <SummaryCard icon={Clock3} label="Awaiting review" value={applications.filter((application) => application.status === 'new').length.toString()} />
          <SummaryCard icon={CheckCircle2} label="Reviewed" value={applications.filter((application) => application.status !== 'new').length.toString()} />
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 mb-6">
          <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search candidates or courses"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-sm text-neutral-800 placeholder:text-neutral-400 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <select value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)} className="px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-white text-sm text-neutral-700 focus:ring-2 focus:ring-primary-500 outline-none">
                <option value="all">All courses</option>
                {courseOptions.map((course) => <option key={course}>{course}</option>)}
              </select>
              <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-white text-sm text-neutral-700">
                <ArrowDownUp className="w-4 h-4 text-neutral-400" />
                <span className="sr-only">Sort applications</span>
                <select value={sortMode} onChange={(event) => setSortMode(event.target.value as SortMode)} className="bg-transparent outline-none">
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="course">Sort by course</option>
                  <option value="name">Sort by name</option>
                </select>
              </label>
            </div>
          </div>
        </div>

        {dataError && <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{dataError}</div>}

        {dashboardLoading ? (
          <LoadingScreen label="Loading applications" compact />
        ) : visibleApplications.length === 0 ? (
          <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-7 h-7 text-primary-600" />
            </div>
            <h2 className="text-xl font-bold text-primary-950">No applications found</h2>
            <p className="mt-2 text-sm text-neutral-500">New course applications will appear here after candidates submit the form.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleApplications.map((application) => (
              <article key={application.id} className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-5 sm:p-6 hover:border-primary-200 transition-colors">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center flex-shrink-0">
                      <UserRound className="w-5 h-5 text-primary-600" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-primary-950">{application.name}</h2>
                        <StatusBadge status={application.status} />
                      </div>
                      <p className="mt-1 text-sm font-medium text-secondary-700">{application.course_title}</p>
                      <p className="mt-1 text-xs text-neutral-400">Applied {formatDate(application.created_at)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => setSelectedApplication(application)} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-900 hover:bg-primary-800 text-white text-sm font-semibold transition-colors">
                      Review details
                    </button>
                    {application.status === 'new' && (
                      <button disabled={updatingId === application.id} onClick={() => void markReviewed(application)} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-green-200 text-green-700 hover:bg-green-50 disabled:opacity-50 text-sm font-semibold transition-colors">
                        <Check className="w-4 h-4" />
                        {updatingId === application.id ? 'Saving...' : 'Mark reviewed'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <DetailItem icon={Mail} label="Email" value={application.email} />
                  <DetailItem icon={Phone} label="Phone / WhatsApp" value={application.phone || 'Not provided'} />
                  <DetailItem label="Education / work" value={application.education_level || 'Not provided'} />
                  <DetailItem label="Preferred schedule" value={application.preferred_schedule || 'Not provided'} />
                </div>

                <div className="mt-4 rounded-xl bg-neutral-50 border border-neutral-100 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">Learning goals</p>
                  <p className="text-sm text-neutral-700 leading-relaxed">{application.learning_goals || 'No learning goals were provided.'}</p>
                </div>
              </article>
            ))}
          </div>
        )}
        </>}
      </section>

      {selectedApplication && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary-950/70 backdrop-blur-sm" onClick={() => setSelectedApplication(null)}>
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-3xl shadow-2xl p-7 sm:p-9" onClick={(event) => event.stopPropagation()}>
            <button onClick={() => setSelectedApplication(null)} className="absolute right-5 top-5 p-2 rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 transition-colors" aria-label="Close candidate details">
              <X className="w-5 h-5" />
            </button>
            <div className="pr-10">
              <p className="text-xs uppercase tracking-[0.2em] font-semibold text-secondary-600">Candidate application</p>
              <h2 className="mt-2 text-3xl font-bold text-primary-950">{selectedApplication.name}</h2>
              <p className="mt-1 text-primary-600 font-medium">{selectedApplication.course_title}</p>
            </div>

            <div className="mt-7 grid sm:grid-cols-2 gap-4">
              <DetailItem icon={Mail} label="Email" value={selectedApplication.email} link={`mailto:${selectedApplication.email}`} />
              <DetailItem icon={Phone} label="Phone / WhatsApp" value={selectedApplication.phone || 'Not provided'} link={selectedApplication.phone ? `tel:${selectedApplication.phone}` : undefined} />
              <DetailItem label="Education / work" value={selectedApplication.education_level || 'Not provided'} />
              <DetailItem label="Preferred schedule" value={selectedApplication.preferred_schedule || 'Not provided'} />
            </div>

            <div className="mt-5 rounded-2xl bg-primary-50 border border-primary-100 p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary-500 mb-2">Learning goals</p>
              <p className="text-sm text-primary-950 leading-relaxed">{selectedApplication.learning_goals || 'No learning goals were provided.'}</p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-neutral-200">
              <p className="text-xs text-neutral-400">Submitted {formatDate(selectedApplication.created_at)}</p>
              {selectedApplication.status === 'new' && (
                <button disabled={updatingId === selectedApplication.id} onClick={() => void markReviewed(selectedApplication)} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors">
                  <Check className="w-4 h-4" />
                  {updatingId === selectedApplication.id ? 'Saving...' : 'Mark as reviewed'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function SummaryCard({ icon: Icon, label, value }: { icon: typeof BookOpen; label: string; value: string }) {
  return (
    <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-5 flex items-center gap-4">
      <div className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center">
        <Icon className="w-5 h-5 text-primary-600" />
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">{label}</p>
        <p className="mt-1 text-2xl font-bold text-primary-950">{value}</p>
      </div>
    </div>
  );
}

function DetailItem({ icon: Icon, label, value, link }: { icon?: typeof Mail; label: string; value: string; link?: string }) {
  const content = <p className="mt-1 text-sm text-neutral-700 break-words">{value}</p>;

  return (
    <div className="rounded-xl border border-neutral-100 bg-neutral-50 p-3.5">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-400">
        {Icon && <Icon className="w-3.5 h-3.5" />}
        {label}
      </p>
      {link ? <a href={link} className="block hover:text-primary-600 transition-colors">{content}</a> : content}
    </div>
  );
}

function StatusBadge({ status }: { status: ApplicationStatus }) {
  const styles = status === 'new'
    ? 'bg-amber-50 text-amber-700 border-amber-200'
    : status === 'reviewed'
      ? 'bg-green-50 text-green-700 border-green-200'
      : 'bg-primary-50 text-primary-700 border-primary-200';

  return <span className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-semibold ${styles}`}>{statusLabel(status)}</span>;
}

function LoadingScreen({ label, compact = false }: { label: string; compact?: boolean }) {
  return (
    <div className={compact ? 'bg-white rounded-2xl border border-neutral-200 p-12 text-center' : 'min-h-screen bg-neutral-100 flex items-center justify-center'}>
      <div className="flex items-center justify-center gap-3 text-sm text-neutral-500">
        <span className="w-5 h-5 rounded-full border-2 border-primary-200 border-t-primary-600 animate-spin" />
        {label}
      </div>
    </div>
  );
}
