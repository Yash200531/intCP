import type { Metadata } from 'next';
import Image from 'next/image';

export const metadata: Metadata = {
  title: 'About — intCP',
  description:
    'About intCP and its creator Yash — a CS student building security-focused software and practical learning systems.',
};

/* ── Projects pulled from GitHub (Yash200531) — own repos only ── */
const PROJECTS = [
  {
    name: 'CyberSentryAI',
    description:
      'AI-assisted threat detection with Red-Team analysis and Cyber DNA fingerprinting. Unified FastAPI backend with structured logging and modular engines for text, URL, image, and email scanning.',
    url: 'https://github.com/Yash200531/CyberSentryAI',
    tags: ['Python', 'FastAPI', 'ML', 'Security'],
  },
  {
    name: 'intCP',
    description:
      'A modern DSA practice platform with interactive visualizations, step-by-step GSAP animations, and community walkthroughs for algorithmic problem solving.',
    url: 'https://github.com/Yash200531/intCP',
    tags: ['TypeScript', 'Next.js', 'GSAP'],
  },
  {
    name: 'C-Programming-Learning',
    description:
      'Structured C learning path with exercises, lab work, and small projects. Includes documented scenarios, algorithms, and build instructions for Windows.',
    url: 'https://github.com/Yash200531/C-Programming-Learning',
    tags: ['C', 'Systems', 'Algorithms'],
  },
  {
    name: 'DSV-Practical-Lab',
    description:
      'Data Science & Visualization practical lab record (Exp 01–11) in Python & Google Colab — GLA University, Mathura.',
    url: 'https://github.com/Yash200531/DSV-Practical-Lab',
    tags: ['Python', 'Data Science', 'Colab'],
  },
  {
    name: 'SIH-Internals',
    description:
      'Smart India Hackathon internal project — Python-based backend work with structured problem-solving and documentation.',
    url: 'https://github.com/Yash200531/SIH-internals',
    tags: ['Python', 'Hackathon'],
  },
];

const SKILLS = [
  { group: 'Languages', items: ['C', 'C++', 'Python', 'TypeScript', 'JavaScript'] },
  { group: 'Backend & APIs', items: ['FastAPI', 'Flask', 'SQLAlchemy'] },
  { group: 'ML / Data', items: ['scikit-learn', 'NumPy', 'pandas'] },
  { group: 'Tooling', items: ['Git', 'Next.js', 'GSAP', 'Tailwind CSS'] },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-container px-6 py-12">

      {/* ── Creator section ── */}
      <section className="mb-16">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48 mb-4">
          Built by
        </p>

        <div className="flex flex-col sm:flex-row items-start gap-8 bg-canvas border border-hairline rounded-xl p-8">
          {/* Avatar */}
          <div className="shrink-0">
            <Image
              src="https://avatars.githubusercontent.com/u/67813982?v=4"
              alt="Yash"
              width={96}
              height={96}
              className="rounded-full border-2 border-hairline"
              unoptimized
            />
          </div>

          {/* Bio */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <h1 className="text-2xl font-semibold text-ink tracking-tight">Yash</h1>
              <span className="text-xs font-medium bg-canvas-parchment border border-hairline rounded-full px-3 py-1 text-ink-muted-80">
                CS Student · GLA University
              </span>
            </div>

            <p className="text-[15px] text-ink-muted-80 leading-relaxed mb-5 max-w-[560px]">
              Second-year Computer Science student focused on cybersecurity automation,
              ML-assisted threat analysis, systems programming in C, and Java/Spring Boot
              backends. I build small, complete systems with clear documentation and
              reproducible setups.
            </p>

            {/* Current focus */}
            <div className="flex flex-wrap gap-2 mb-6">
              {['Security tooling', 'Threat intelligence pipelines', 'Clean backend APIs in Python', 'CS fundamentals in C/C++'].map((f) => (
                <span
                  key={f}
                  className="text-xs font-medium bg-canvas-parchment border border-hairline rounded-full px-3 py-1 text-ink-muted-80"
                >
                  {f}
                </span>
              ))}
            </div>

            {/* Links */}
            <div className="flex flex-wrap gap-3">
              <a
                href="https://github.com/Yash200531"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-pill bg-ink text-on-dark text-sm font-medium no-underline transition-opacity hover:opacity-80"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                </svg>
                GitHub
              </a>

              <a
                href="https://www.linkedin.com/in/yashy31"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-pill bg-[#0a66c2] text-white text-sm font-medium no-underline transition-opacity hover:opacity-80"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
                LinkedIn
              </a>

              <a
                href="mailto:deewayyash@gmail.com"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-pill border border-hairline bg-canvas text-ink text-sm font-medium no-underline transition-colors hover:border-primary hover:text-primary"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                </svg>
                deewayyash@gmail.com
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── Skills ── */}
      <section className="mb-16">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48 mb-4">
          Skills
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SKILLS.map((s) => (
            <div key={s.group} className="bg-canvas border border-hairline rounded-lg p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48 mb-3">
                {s.group}
              </p>
              <div className="flex flex-wrap gap-2">
                {s.items.map((item) => (
                  <span
                    key={item}
                    className="text-xs font-medium bg-canvas-parchment border border-hairline rounded-full px-3 py-1 text-ink-muted-80"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Projects ── */}
      <section className="mb-16">
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48">
            Selected projects
          </p>
          <a
            href="https://github.com/Yash200531?tab=repositories"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-primary hover:text-primary-focus no-underline flex items-center gap-1"
          >
            All repos
            <span className="material-symbols-outlined text-sm">open_in_new</span>
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {PROJECTS.map((p) => (
            <a
              key={p.name}
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block no-underline group"
            >
              <div className="h-full bg-canvas border border-hairline rounded-lg p-5 transition-all hover:border-primary/50 hover:shadow-product">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="text-[15px] font-semibold text-ink group-hover:text-primary transition-colors">
                    {p.name}
                  </h3>
                  <span className="material-symbols-outlined text-base text-ink-muted-48 shrink-0 mt-0.5">
                    open_in_new
                  </span>
                </div>
                <p className="text-sm text-ink-muted-80 leading-relaxed mb-3">
                  {p.description}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {p.tags.map((t) => (
                    <span
                      key={t}
                      className="text-[11px] font-medium bg-canvas-parchment border border-hairline rounded-full px-2.5 py-0.5 text-ink-muted-80"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* ── About intCP ── */}
      <section className="mb-16">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48 mb-4">
          About intCP
        </p>

        <div className="bg-canvas-parchment border border-hairline rounded-lg p-8 text-center mb-6">
          <span className="text-primary text-4xl block mb-3">❝</span>
          <blockquote className="text-ink text-[clamp(18px,2.5vw,24px)] font-semibold tracking-tight mb-3">
            Understanding over memorization. Thought process over syntax.
            Multiple perspectives over a single correct approach.
          </blockquote>
          <p className="text-ink-muted-48 text-sm font-medium uppercase tracking-wider">
            intCP philosophy
          </p>
        </div>

        <div className="bg-canvas border border-hairline rounded-lg p-6">
          <p className="text-ink-muted-80 text-[15px] leading-relaxed mb-3">
            intCP aims to be a community-driven knowledge base where learners explore thought
            processes, not just solutions. Every walkthrough answers:
          </p>
          <ul className="text-ink-muted-80 text-sm leading-[1.8] list-disc list-inside space-y-1">
            <li>How did you think about this problem?</li>
            <li>Why did this approach make sense?</li>
            <li>What mistakes did you initially make?</li>
            <li>What alternative strategies did you consider?</li>
            <li>Where else does this idea apply?</li>
          </ul>
        </div>
      </section>

      {/* ── Contribute ── */}
      <section className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-48 mb-4">
          Contribute
        </p>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
          {[
            { icon: '✏️', title: 'Improve Explanations', desc: 'Rewrite sections that could be clearer. Add beginner tips. Fix gaps in reasoning.' },
            { icon: '🔀', title: 'Add Approaches', desc: 'Share a different solution strategy. Explain trade-offs vs the existing approach.' },
            { icon: '👁️', title: 'Build Visualizations', desc: 'Create GSAP animations that show how algorithms execute step by step.' },
            { icon: '🤝', title: 'Share Your Perspective', desc: 'Submit community insights: pitfalls, lessons learned, or how you spotted the pattern.' },
          ].map((c) => (
            <div key={c.title} className="bg-canvas border border-hairline rounded-lg p-5 hover:shadow-product transition-shadow">
              <span className="text-2xl block mb-2">{c.icon}</span>
              <h4 className="text-ink text-[15px] font-semibold mb-1.5">{c.title}</h4>
              <p className="text-ink-muted-80 text-[13px] leading-relaxed">{c.desc}</p>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
