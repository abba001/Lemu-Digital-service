import { useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { BookOpen, Check, Link2, Mail, Plus, Save, Send, Users, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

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
  published: boolean;
  whatsapp_group_link: string | null;
};

type Enrollment = {
  id: string;
  student_id: string;
  student_email: string | null;
  access_status: 'pending' | 'active' | 'paused' | 'completed';
  whatsapp_access_granted: boolean;
  enrolled_at: string;
  academy_courses: { title: string; slug: string } | null;
};

type Props = { session: Session };

type CourseForm = Omit<AcademyCourse, 'id' | 'whatsapp_group_link' | 'featured' | 'published'> & { whatsapp_group_link: string; featured: boolean; published: boolean };

const emptyCourse: CourseForm = {
  slug: '', title: '', description: '', duration: '', level: 'Beginner friendly', format: 'Live online classes', price: '', whatsapp_group_link: '', featured: false, published: true,
};

function slugify(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export default function AcademyAdmin({ session }: Props) {
  const [courses, setCourses] = useState<AcademyCourse[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [queuedNotifications, setQueuedNotifications] = useState(0);
  const [courseForm, setCourseForm] = useState<CourseForm>(emptyCourse);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [studentEmail, setStudentEmail] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadAcademyData() {
    setLoading(true);
    setError(null);
    const [courseResult, enrollmentResult, notificationResult] = await Promise.all([
      supabase.from('academy_courses').select('id, slug, title, description, duration, level, format, price, featured, published, whatsapp_group_link').order('created_at', { ascending: false }),
      supabase.from('academy_enrollments').select('id, student_id, student_email, access_status, whatsapp_access_granted, enrolled_at, academy_courses(title, slug)').order('updated_at', { ascending: false }),
      supabase.from('academy_notifications').select('id').eq('status', 'queued'),
    ]);

    if (courseResult.error || enrollmentResult.error || notificationResult.error) {
      console.error('Academy management data could not be loaded', courseResult.error ?? enrollmentResult.error ?? notificationResult.error);
      setError('Academy management data could not be loaded. Please try again.');
    } else {
      setCourses((courseResult.data ?? []) as AcademyCourse[]);
      const normalizedEnrollments = (enrollmentResult.data ?? []).map((row) => ({
        ...row,
        academy_courses: Array.isArray(row.academy_courses) ? row.academy_courses[0] ?? null : row.academy_courses,
      }));
      setEnrollments(normalizedEnrollments as unknown as Enrollment[]);
      setQueuedNotifications(notificationResult.data?.length ?? 0);
      setSelectedCourseId((current) => current || (courseResult.data?.[0]?.id ?? ''));
    }
    setLoading(false);
  }

  useEffect(() => {
    if (session) void loadAcademyData();
  }, [session]);

  function startEdit(course: AcademyCourse) {
    setEditingId(course.id);
    setCourseForm({ ...course, whatsapp_group_link: course.whatsapp_group_link ?? '' });
    setMessage(null);
    setError(null);
  }

  function resetForm() {
    setEditingId(null);
    setCourseForm(emptyCourse);
  }

  async function saveCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    const payload = { ...courseForm, slug: slugify(courseForm.slug || courseForm.title), whatsapp_group_link: courseForm.whatsapp_group_link.trim() || null };
    const result = editingId
      ? await supabase.from('academy_courses').update(payload).eq('id', editingId)
      : await supabase.from('academy_courses').insert(payload);

    if (result.error) {
      console.error('Academy course could not be saved', result.error);
      setError('The course could not be saved. Check the details and try again.');
    } else {
      setMessage(editingId ? 'Course updated successfully.' : 'Course added to the Academy.');
      resetForm();
      await loadAcademyData();
    }
    setSaving(false);
  }

  async function togglePublished(course: AcademyCourse) {
    const { error: updateError } = await supabase.from('academy_courses').update({ published: !course.published }).eq('id', course.id);
    if (updateError) {
      console.error('Course publishing state could not be updated', updateError);
      setError('The course visibility could not be updated.');
    } else {
      setCourses((current) => current.map((item) => item.id === course.id ? { ...item, published: !item.published } : item));
    }
  }

  async function enrollStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    if (!selectedCourseId) return;
    const { error: enrollError } = await supabase.rpc('admin_enroll_student', { p_email: studentEmail.trim().toLowerCase(), p_course_id: selectedCourseId });
    if (enrollError) {
      console.error('Student could not be enrolled', enrollError);
      setError('That student account could not be enrolled. Ask the student to create an account first, then try again.');
    } else {
      setMessage('Student access is active. A notification is queued for delivery.');
      setStudentEmail('');
      await loadAcademyData();
    }
  }

  async function updateEnrollment(enrollment: Enrollment, changes: Partial<Pick<Enrollment, 'access_status' | 'whatsapp_access_granted'>>) {
    const { error: updateError } = await supabase.from('academy_enrollments').update(changes).eq('id', enrollment.id);
    if (updateError) {
      console.error('Student access could not be updated', updateError);
      setError('Student access could not be updated.');
    } else {
      setEnrollments((current) => current.map((item) => item.id === enrollment.id ? { ...item, ...changes } : item));
    }
  }

  if (loading) return <div className="rounded-2xl border border-neutral-200 bg-white p-12 text-center text-sm text-neutral-500">Loading Academy management...</div>;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Metric icon={BookOpen} label="Courses" value={courses.length.toString()} />
        <Metric icon={Users} label="Student access" value={enrollments.length.toString()} />
        <Metric icon={Mail} label="Email queue" value={queuedNotifications.toString()} />
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {message && <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">{message}</div>}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-600">Academy catalogue</p><h2 className="mt-1 text-xl font-bold text-primary-950">Manage learning paths</h2></div><button type="button" onClick={resetForm} className="inline-flex items-center gap-2 rounded-xl bg-primary-900 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-800"><Plus className="h-4 w-4" />Add course</button></div>
          <div className="mt-5 space-y-3">
            {courses.map((course) => <div key={course.id} className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-primary-950">{course.title}</h3><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${course.published ? 'bg-green-100 text-green-700' : 'bg-neutral-200 text-neutral-500'}`}>{course.published ? 'Published' : 'Hidden'}</span></div><p className="mt-1 text-sm text-neutral-500">{course.duration} · {course.level} · {course.price}</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => startEdit(course)} className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-primary-700 transition hover:border-primary-300">Edit</button><button type="button" onClick={() => void togglePublished(course)} className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-600 transition hover:border-primary-300">{course.published ? 'Hide' : 'Publish'}</button></div></div><p className="mt-3 line-clamp-2 text-sm leading-relaxed text-neutral-600">{course.description}</p></div>)}
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-secondary-600">Course editor</p><h2 className="mt-1 text-xl font-bold text-primary-950">{editingId ? 'Update course' : 'Add a new course'}</h2></div>{editingId && <button type="button" onClick={resetForm} className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700" aria-label="Cancel editing"><X className="h-4 w-4" /></button>}</div>
          <form className="mt-5 space-y-3" onSubmit={saveCourse}>
            <Field label="Course title" value={courseForm.title} onChange={(value) => setCourseForm((current) => ({ ...current, title: value, slug: current.slug || slugify(value) }))} required />
            <Field label="Short description" value={courseForm.description} onChange={(value) => setCourseForm((current) => ({ ...current, description: value }))} textarea required />
            <div className="grid gap-3 sm:grid-cols-2"><Field label="Duration" value={courseForm.duration} onChange={(value) => setCourseForm((current) => ({ ...current, duration: value }))} required /><Field label="Fee" value={courseForm.price} onChange={(value) => setCourseForm((current) => ({ ...current, price: value }))} required /></div>
            <div className="grid gap-3 sm:grid-cols-2"><Field label="Level" value={courseForm.level} onChange={(value) => setCourseForm((current) => ({ ...current, level: value }))} required /><Field label="Format" value={courseForm.format} onChange={(value) => setCourseForm((current) => ({ ...current, format: value }))} required /></div>
            <Field label="WhatsApp group link (optional)" value={courseForm.whatsapp_group_link} onChange={(value) => setCourseForm((current) => ({ ...current, whatsapp_group_link: value }))} />
            <div className="flex flex-wrap gap-4 text-sm text-neutral-600"><label className="flex items-center gap-2"><input type="checkbox" checked={courseForm.featured} onChange={(event) => setCourseForm((current) => ({ ...current, featured: event.target.checked }))} className="h-4 w-4 accent-primary-600" />Featured</label><label className="flex items-center gap-2"><input type="checkbox" checked={courseForm.published} onChange={(event) => setCourseForm((current) => ({ ...current, published: event.target.checked }))} className="h-4 w-4 accent-primary-600" />Published</label></div>
            <button type="submit" disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-secondary-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-secondary-600 disabled:opacity-60"><Save className="h-4 w-4" />{saving ? 'Saving...' : editingId ? 'Save course changes' : 'Add course to Academy'}</button>
          </form>
        </section>
      </div>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-accent-700">Student access</p><h2 className="mt-1 text-xl font-bold text-primary-950">Activate a student and their learning community</h2><p className="mt-2 text-sm text-neutral-500">The student must create a portal account first. Activation makes the course available immediately and queues an update for the student portal. External Gmail delivery can be connected to this queue when the email service is enabled.</p></div>
        <form className="mt-5 grid gap-3 lg:grid-cols-[1fr_1fr_auto]" onSubmit={enrollStudent}><input type="email" value={studentEmail} onChange={(event) => setStudentEmail(event.target.value)} required placeholder="student@gmail.com" className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-800 outline-none focus:border-primary-500" /><select value={selectedCourseId} onChange={(event) => setSelectedCourseId(event.target.value)} required className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-800 outline-none focus:border-primary-500"><option value="">Choose a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select><button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-800"><Send className="h-4 w-4" />Activate student</button></form>
        <div className="mt-6 space-y-3">{enrollments.length === 0 ? <p className="rounded-xl bg-neutral-50 p-5 text-center text-sm text-neutral-500">No student access has been activated yet.</p> : enrollments.map((enrollment) => <div key={enrollment.id} className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-sm font-semibold text-primary-950">{enrollment.student_email ?? `Student account ending ${enrollment.student_id.slice(0, 8)}`}</p><p className="mt-1 text-xs text-neutral-500">{enrollment.academy_courses?.title ?? 'Course unavailable'} · Added {new Date(enrollment.enrolled_at).toLocaleDateString('en-NG')}</p></div><div className="flex flex-wrap items-center gap-2"><select value={enrollment.access_status} onChange={(event) => void updateEnrollment(enrollment, { access_status: event.target.value as Enrollment['access_status'] })} className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700"><option value="pending">Pending</option><option value="active">Active</option><option value="paused">Paused</option><option value="completed">Completed</option></select><button type="button" onClick={() => void updateEnrollment(enrollment, { whatsapp_access_granted: !enrollment.whatsapp_access_granted })} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${enrollment.whatsapp_access_granted ? 'bg-accent-100 text-accent-700' : 'border border-neutral-200 bg-white text-neutral-600'}`}>{enrollment.whatsapp_access_granted ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}{enrollment.whatsapp_access_granted ? 'WhatsApp enabled' : 'Enable WhatsApp'}</button></div></div>)}</div>
      </section>
    </div>
  );
}

function Field({ label, value, onChange, textarea = false, required = false }: { label: string; value: string; onChange: (value: string) => void; textarea?: boolean; required?: boolean }) {
  const className = 'mt-1.5 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-100';
  return <label className="block text-xs font-semibold text-neutral-600">{label}{textarea ? <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={3} required={required} className={className} /> : <input value={value} onChange={(event) => onChange(event.target.value)} required={required} className={className} />}</label>;
}

function Metric({ icon: Icon, label, value }: { icon: typeof BookOpen; label: string; value: string }) {
  return <div className="flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600"><Icon className="h-5 w-5" /></div><div><p className="text-xs font-bold uppercase tracking-wider text-neutral-400">{label}</p><p className="mt-1 text-xl font-bold text-primary-950">{value}</p></div></div>;
}
