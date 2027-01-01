import { useReveal } from '@/hooks/useReveal';
import { ArrowUpRight, Clock, Eye, Heart, ShieldCheck, Target, Zap } from 'lucide-react';

const values = [
  { icon: Target, title: 'Our mission', text: 'Make digital services and practical technology education accessible, clear, and useful.' },
  { icon: Eye, title: 'Our vision', text: 'Build a trusted learning and service brand for people and businesses across Borno State.' },
  { icon: Heart, title: 'Our promise', text: 'Treat every learner and client with patience, accuracy, and genuine care.' },
];

export default function About() {
  const { ref, revealed } = useReveal<HTMLDivElement>();

  return (
    <section id="about" className="relative overflow-hidden bg-white py-24">
      <div className="absolute right-0 top-0 h-96 w-96 rounded-full bg-secondary-100/50 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div ref={ref} className={revealed ? 'revealed' : 'reveal'}>
          <div className="grid gap-14 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <div className="relative mx-auto w-full max-w-md">
              <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-primary-100 via-white to-secondary-100 blur-xl" />
              <div className="relative overflow-hidden rounded-[2rem] border border-primary-100 bg-primary-950 p-3 shadow-2xl shadow-primary-900/15">
                <img src="/Polished_Developer_Portrait_with_Neon_Code.png" alt="LEMU Digital Services and Academy CEO and founder" className="aspect-[4/5] w-full rounded-[1.5rem] object-cover" />
                <div className="absolute inset-x-7 bottom-7 rounded-2xl border border-white/15 bg-primary-950/75 p-4 text-white backdrop-blur-md">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary-300">Founder&apos;s note</p>
                  <p className="mt-2 text-sm font-semibold leading-relaxed">Technology becomes powerful when people can actually use it.</p>
                </div>
              </div>
              <div className="absolute -bottom-5 -right-4 flex items-center gap-3 rounded-2xl border border-white bg-white p-4 shadow-xl sm:-right-8"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-500 text-white"><Zap className="h-5 w-5" /></div><div><p className="text-xl font-bold text-primary-900">5+</p><p className="text-[11px] text-neutral-500">Years serving Maiduguri</p></div></div>
            </div>

            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-primary-700"><ShieldCheck className="h-4 w-4" />About LEMU</span>
              <h2 className="mt-5 max-w-3xl text-4xl font-bold leading-tight text-primary-950 sm:text-5xl">A service center growing into a digital learning community.</h2>
              <p className="mt-6 text-lg leading-relaxed text-neutral-600">LEMU Digital Services &amp; Academy was built to make everyday digital tasks easier and to help more people gain the confidence to create, work, and learn online.</p>
              <p className="mt-4 leading-relaxed text-neutral-500">From exam registration and document services to AI content creation and website development, our work is grounded in practical help. The Academy extends that same care into live, hands-on learning for the next generation of digital creators.</p>

              <div className="mt-8 rounded-2xl border border-primary-100 bg-primary-50/70 p-5 sm:p-6"><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-600">CEO / Founder</p><h3 className="mt-2 text-2xl font-bold text-primary-950">Building access, one learner at a time.</h3><p className="mt-3 text-sm leading-relaxed text-neutral-600">The founder leads LEMU with a simple belief: modern tools should not feel distant or intimidating. Every class, service, and learner experience is designed to turn technology into a real opportunity.</p><a href="#academy" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary-700 transition hover:gap-3">Meet the Academy <ArrowUpRight className="h-4 w-4" /></a></div>

              <div className="mt-8 grid gap-4 sm:grid-cols-3">{values.map((value) => <div key={value.title} className="rounded-2xl border border-neutral-200 bg-white p-5 transition hover:-translate-y-1 hover:border-primary-200 hover:shadow-lg"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600"><value.icon className="h-5 w-5" /></div><h3 className="mt-4 text-sm font-bold text-primary-900">{value.title}</h3><p className="mt-2 text-xs leading-relaxed text-neutral-500">{value.text}</p></div>)}</div>

              <div className="mt-8 flex flex-wrap gap-6 text-sm font-semibold text-neutral-700"><span className="inline-flex items-center gap-2"><Clock className="h-5 w-5 text-accent-600" />Fast turnaround</span><span className="inline-flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-accent-600" />Trusted guidance</span><span className="inline-flex items-center gap-2"><Zap className="h-5 w-5 text-accent-600" />Modern tools</span></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
