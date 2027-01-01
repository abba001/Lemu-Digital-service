import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Bot,
  ChevronDown,
  FileCheck,
  Github,
  Layers,
  Printer,
  Sparkles,
  Terminal,
  Triangle,
  Users,
  Zap,
  Clock,
} from 'lucide-react';

const AI_NAMES = ['Web Development', 'AI Content Creation', 'AI + Web Combo', 'DeepSeek', 'Claude', 'ChatGPT', 'Gemini'] as const;
const TYPE_SPEED_MS = 70;
const HOLD_MS = 1600;
const ERASE_SPEED_MS = 35;

const designPrompts = [
  {
    label: 'AI launch',
    prompt: 'Create a cinematic AI product launch page',
    output: 'Cinematic product launch',
    palette: 'Midnight / amber',
    accentClass: 'bg-secondary-500/35',
  },
  {
    label: 'SaaS dashboard',
    prompt: 'Design a clean analytics dashboard for a growing team',
    output: 'Clear data, faster decisions',
    palette: 'Ocean / mint',
    accentClass: 'bg-sky-500/35',
  },
  {
    label: 'Creative studio',
    prompt: 'Build a bold portfolio for an independent creative studio',
    output: 'Ideas worth remembering',
    palette: 'Coral / rose',
    accentClass: 'bg-orange-500/35',
  },
  {
    label: 'Online academy',
    prompt: 'Create a warm enrollment page for an online academy',
    output: 'Learn something that moves you',
    palette: 'Emerald / gold',
    accentClass: 'bg-emerald-500/35',
  },
] as const;

const cinematicTools = [
  { label: 'AI automation', icon: Zap, className: 'bg-emerald-500 text-emerald-950', left: '7%', top: '44%' },
  { label: 'GitHub', icon: Github, className: 'bg-neutral-950 text-white', left: '27%', top: '16%' },
  { label: 'AI creation', icon: Sparkles, className: 'bg-orange-500 text-white', left: '50%', top: '0%' },
  { label: 'Web development', icon: Triangle, className: 'bg-black text-white', left: '73%', top: '16%' },
  { label: 'AI assistants', icon: Bot, className: 'bg-sky-100 text-primary-700', left: '93%', top: '44%' },
] as const;

function useTypewriter(words: readonly string[]) {
  const [wordIndex, setWordIndex] = useState(0);
  const [text, setText] = useState('');
  const [erasing, setErasing] = useState(false);

  useEffect(() => {
    const word = words[wordIndex];

    if (!erasing && text === word) {
      const hold = setTimeout(() => setErasing(true), HOLD_MS);
      return () => clearTimeout(hold);
    }

    if (erasing && text === '') {
      setErasing(false);
      setWordIndex((i) => (i + 1) % words.length);
      return;
    }

    const tick = setTimeout(
      () => {
        setText((prev) =>
          erasing ? word.slice(0, prev.length - 1) : word.slice(0, prev.length + 1)
        );
      },
      erasing ? ERASE_SPEED_MS : TYPE_SPEED_MS
    );
    return () => clearTimeout(tick);
  }, [text, erasing, wordIndex, words]);

  return text;
}

export default function Hero() {
  const typed = useTypewriter(AI_NAMES);
  const [selectedPrompt, setSelectedPrompt] = useState(0);
  const [generating, setGenerating] = useState(false);
  const selectedDesign = designPrompts[selectedPrompt];

  useEffect(() => {
    setGenerating(true);
    const generationTimer = window.setTimeout(() => setGenerating(false), 750);
    return () => window.clearTimeout(generationTimer);
  }, [selectedPrompt]);

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center overflow-hidden bg-primary-950"
    >
      {/* Background image + cinematic gradients */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://images.pexels.com/photos/17235421/pexels-photo-17235421.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
          alt="Modern digital services workspace"
          className="w-full h-full object-cover opacity-40 scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary-950/95 via-primary-900/90 to-primary-800/85" />
        <div className="absolute inset-0 bg-gradient-to-t from-primary-950 via-transparent to-primary-950/60" />
      </div>

      {/* Ambient glowing orbs */}
      <div className="absolute top-1/4 left-10 w-64 h-64 bg-secondary-500/15 rounded-full blur-3xl animate-pulse-slow" />
      <div className="absolute bottom-1/4 right-10 w-80 h-80 bg-primary-400/15 rounded-full blur-3xl animate-pulse-slow" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40rem] h-[40rem] bg-primary-500/10 rounded-full blur-3xl" />

      {/* Subtle animated grid */}
      <div
        className="absolute inset-0 z-[1] opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
        }}
      />

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 w-full">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr] items-center gap-12">
          <div className="max-w-3xl">
          <div className="relative mb-8 h-36 sm:h-48 w-full max-w-[680px] animate-fade-in" aria-label="AI and digital tools">
            <div className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-[90%] h-[78%] rounded-[50%] border border-white/10 bg-white/[0.03] blur-[1px] animate-cinematic-breathe" />
            <div className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-[72%] h-[58%] rounded-[50%] border border-secondary-400/10" />
            {cinematicTools.map((tool, index) => (
              <div
                key={tool.label}
                className="absolute -translate-x-1/2"
                style={{ left: tool.left, top: tool.top }}
              >
                <div
                  className={`w-12 h-12 sm:w-16 sm:h-16 rounded-2xl ${tool.className} flex items-center justify-center shadow-2xl border border-white/20 animate-cinematic-float`}
                  style={{ animationDelay: `${index * 0.55}s` }}
                  title={tool.label}
                >
                  <tool.icon className="w-6 h-6 sm:w-8 sm:h-8" strokeWidth={index === 2 ? 1.8 : 2.2} />
                </div>
              </div>
            ))}
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 mb-6 animate-fade-in">
            <span className="w-2 h-2 rounded-full bg-secondary-400 animate-pulse" />
            <span className="text-white/90 text-sm font-medium tracking-wide">
              LEMU DIGITAL SERVICES & ACADEMY · MAIDUGURI
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold text-white leading-tight text-balance animate-fade-in-up">
            We Teach You To Master
            <span className="block mt-3 text-secondary-400 min-h-[1.2em] sm:min-h-[1.1em] font-mono">
              {typed}
              <span className="inline-block w-[3px] h-[0.9em] ml-1 bg-secondary-400 align-[-0.05em] animate-pulse" />
            </span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-white/80 leading-relaxed max-w-2xl animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
            Hands-on learning in web development and AI content creation — from DeepSeek, Claude, ChatGPT, and Gemini to the skills that turn ideas into real digital work. Learn from anywhere and build with confidence.
          </p>

          <div className="mt-8 flex flex-wrap gap-4 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
            <a
              href="#courses"
              className="px-7 py-3.5 bg-secondary-500 hover:bg-secondary-600 text-white font-semibold rounded-xl shadow-lg shadow-secondary-500/30 transition-all duration-300 hover:scale-105 hover:shadow-xl"
            >
              Explore Our Courses
            </a>
            <a
              href="#services"
              className="px-7 py-3.5 bg-white/10 backdrop-blur-md border border-white/30 hover:bg-white/20 text-white font-semibold rounded-xl transition-all duration-300 hover:scale-105"
            >
              View Our Services
            </a>
          </div>

          {/* Quick stats */}
          <div className="mt-12 grid grid-cols-3 gap-6 max-w-lg animate-fade-in-up" style={{ animationDelay: '0.45s' }}>
            {[
              { icon: Printer, value: '500+', label: 'Documents Daily' },
              { icon: FileCheck, value: '5+', label: 'Registration Services' },
              { icon: Users, value: '100%', label: 'Online Courses' },
              { icon: Clock, value: 'Fast', label: 'Quick Turnaround' },
            ].slice(0, 3).map((stat) => (
              <div key={stat.label} className="text-center">
                <stat.icon className="w-7 h-7 text-secondary-400 mx-auto mb-2" />
                <div className="text-2xl font-bold text-white font-sans">{stat.value}</div>
                <div className="text-xs text-white/60 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

          {/* Cinematic AI design studio */}
          <div className="relative min-h-[620px] sm:min-h-[560px] max-w-xl mx-auto w-full" aria-label="AI website design preview">
            <div className="absolute inset-10 rounded-[3rem] bg-primary-500/10 blur-3xl animate-pulse-slow" />
            <div className="absolute left-1/2 top-[42%] w-80 h-80 -translate-x-1/2 -translate-y-1/2 rounded-full border border-secondary-400/20 animate-cinematic-ring" />
            <div className="absolute left-1/2 top-[42%] w-64 h-64 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 animate-cinematic-breathe" />

            <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 w-[19rem] rounded-3xl border border-white/15 bg-primary-950/80 backdrop-blur-xl shadow-2xl shadow-black/30 overflow-hidden animate-cinematic-float">
              <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-secondary-500 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-xs font-semibold text-white">LEMU Digital Studio</span>
                </div>
                <span className="flex items-center gap-1.5 text-[10px] text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live preview
                </span>
              </div>

              <div className="p-5">
                <div className="flex items-center gap-2 text-[10px] text-white/45 font-mono mb-4">
                  <Terminal className="w-3.5 h-3.5" />
                  /design/lemu-landing-page
                </div>
                <div className="mb-4 rounded-xl border border-secondary-400/15 bg-secondary-400/[0.06] px-3 py-2.5">
                  <p className="text-[9px] uppercase tracking-wider text-secondary-300/70">Active prompt</p>
                  <p className="mt-1 text-[11px] text-white/80 leading-relaxed">{selectedDesign.prompt}</p>
                </div>
                <div className="space-y-3 font-mono text-xs">
                  <div className="flex gap-2"><span className="text-secondary-400">01</span><span className="text-primary-300">const</span><span className="text-white/80"> vision = </span><span className="text-emerald-300">"build boldly"</span></div>
                  <div className="flex gap-2"><span className="text-secondary-400">02</span><span className="text-white/45">AI.generate(</span><span className="text-orange-300">{`{`}</span></div>
                  <div className="flex gap-2 pl-5"><span className="text-secondary-400">03</span><span className="text-white/60">style:</span><span className="text-sky-300"> "cinematic"</span></div>
                  <div className="flex gap-2 pl-5"><span className="text-secondary-400">04</span><span className="text-white/60">layout:</span><span className="text-sky-300"> "conversion-ready"</span></div>
                  <div className="flex gap-2"><span className="text-secondary-400">05</span><span className="text-orange-300">{`}`}</span><span className="text-white/45">)</span><span className="w-1.5 h-4 bg-secondary-400 animate-pulse" /></div>
                </div>

                <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] uppercase tracking-wider text-white/45">{generating ? 'Generating interface' : 'Generated interface'}</span>
                    <ArrowUpRight className={`w-4 h-4 text-secondary-400 ${generating ? 'animate-pulse' : ''}`} />
                  </div>
                  <div className="text-sm font-semibold text-white">{selectedDesign.output}</div>
                  <div className="mt-3 h-2 w-3/4 rounded-full bg-white/15" />
                  <div className="mt-2 h-2 w-1/2 rounded-full bg-white/10" />
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <div className="h-12 rounded-lg bg-primary-500/40" />
                    <div className={`h-12 rounded-lg ${selectedDesign.accentClass}`} />
                    <div className="h-12 rounded-lg bg-emerald-500/25" />
                  </div>
                  <p className="mt-3 text-[10px] text-white/40">Palette: {selectedDesign.palette}</p>
                </div>
              </div>
            </div>

            <div className="absolute top-10 right-0 flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md px-4 py-3 shadow-xl animate-cinematic-float" style={{ animationDelay: '1.2s' }}>
              <Layers className="w-4 h-4 text-secondary-400" />
              <div><p className="text-[10px] text-white/45">Stack</p><p className="text-xs font-semibold text-white">AI + Web</p></div>
            </div>
            <div className="absolute bottom-28 left-0 flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md px-4 py-3 shadow-xl animate-cinematic-float" style={{ animationDelay: '2.2s' }}>
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <div><p className="text-[10px] text-white/45">Experience</p><p className="text-xs font-semibold text-white">Made to convert</p></div>
            </div>

            <div className="absolute bottom-0 inset-x-0 rounded-2xl border border-white/15 bg-primary-950/75 backdrop-blur-xl p-3 shadow-2xl">
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="text-[10px] uppercase tracking-[0.18em] text-white/45">Try a design prompt</span>
                <span className={`text-[10px] font-semibold ${generating ? 'text-secondary-300' : 'text-emerald-300'}`}>
                  {generating ? 'Generating...' : 'Ready to explore'}
                </span>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {designPrompts.map((design, index) => (
                  <button
                    key={design.label}
                    type="button"
                    onClick={() => setSelectedPrompt(index)}
                    className={`flex-shrink-0 px-3 py-2 rounded-lg text-[11px] font-semibold transition-all ${selectedPrompt === index ? 'bg-secondary-500 text-white shadow-lg shadow-secondary-500/20' : 'bg-white/10 text-white/65 hover:bg-white/15 hover:text-white'}`}
                  >
                    {design.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Marquee strip */}
      <div className="absolute bottom-0 left-0 right-0 z-10 bg-primary-950/60 backdrop-blur-md border-t border-white/10 py-3 overflow-hidden">
        <div className="flex animate-marquee whitespace-nowrap">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex items-center gap-8 px-4 text-sm text-white/70 font-medium">
              <span>AI Content Creation</span>
              <span className="text-secondary-400">●</span>
              <span>Website Development</span>
              <span className="text-secondary-400">●</span>
              <span>NYSC Registration</span>
              <span className="text-secondary-400">●</span>
              <span>WAEC Registration</span>
              <span className="text-secondary-400">●</span>
              <span>NECO Registration</span>
              <span className="text-secondary-400">●</span>
              <span>Printing & Photocopying</span>
              <span className="text-secondary-400">●</span>
              <span>Internet Browsing</span>
              <span className="text-secondary-400">●</span>
              <span>CAC Company Registration</span>
              <span className="text-secondary-400">●</span>
              <span>Document Lamination</span>
              <span className="text-secondary-400">●</span>
              <span>AI Content Creation</span>
              <span className="text-secondary-400">●</span>
              <span>Website Development</span>
              <span className="text-secondary-400">●</span>
              <span>NYSC Registration</span>
              <span className="text-secondary-400">●</span>
              <span>WAEC Registration</span>
              <span className="text-secondary-400">●</span>
              <span>NECO Registration</span>
              <span className="text-secondary-400">●</span>
              <span>Printing & Photocopying</span>
              <span className="text-secondary-400">●</span>
              <span>Internet Browsing</span>
              <span className="text-secondary-400">●</span>
              <span>CAC Company Registration</span>
              <span className="text-secondary-400">●</span>
              <span>Document Lamination</span>
              <span className="text-secondary-400">●</span>
            </div>
          ))}
        </div>
      </div>

      {/* Scroll indicator */}
      <a
        href="#courses"
        className="absolute bottom-16 left-1/2 -translate-x-1/2 z-10 text-white/50 hover:text-white transition-colors hidden lg:block"
        aria-label="Scroll down to courses"
      >
        <ChevronDown className="w-7 h-7 animate-bounce" />
      </a>
    </section>
  );
}
