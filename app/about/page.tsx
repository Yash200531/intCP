import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About — intCP',
  description:
    'About intCP — an open source community for understanding algorithmic thought processes through multiple approaches, visualizations, and shared learning.',
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-container px-6 py-12">
      {/* Hero */}
      <section className="mb-12">
        <h1 className="text-ink text-3xl font-semibold tracking-tight mb-4">About</h1>
        <p className="text-[17px] max-w-[600px] text-ink-muted-80 leading-[1.47]">
          <strong className="text-ink font-semibold">intCP</strong> is an open source
          platform for exploring how people think through algorithmic problems. Each walkthrough
          examines the thought process, multiple approaches, and the reasoning behind every
          decision.
        </p>
      </section>

      {/* Philosophy */}
      <section className="mb-12">
        <div className="bg-canvas-parchment border border-hairline rounded-lg p-8 text-center">
          <span className="text-primary text-4xl block mb-3">❝</span>
          <blockquote className="text-ink text-[clamp(20px,3vw,26px)] font-semibold tracking-tight mb-3">
            Understanding over memorization. Thought process over syntax. Multiple perspectives
            over a single correct approach.
          </blockquote>
          <p className="text-ink-muted-48 text-sm font-medium uppercase tracking-wider">
            intCP philosophy
          </p>
        </div>
      </section>

      {/* Vision & Community */}
      <section className="mb-12">
        <h2 className="text-ink-muted-48 text-xs font-semibold uppercase tracking-wider mb-4">
          Vision &amp; community
        </h2>
        <div className="bg-canvas border border-hairline rounded-lg p-6">
          <p className="text-ink-muted-80 text-[15px] leading-relaxed mb-3">
            intCP aims to be a community-driven knowledge base where learners explore thought
            processes, not just solutions. Every contributor is encouraged to answer:
          </p>
          <ul className="text-ink-muted-80 text-sm leading-[1.8] list-disc list-inside space-y-1">
            <li>How did you think about this problem?</li>
            <li>Why did this approach make sense to you?</li>
            <li>What mistakes did you initially make?</li>
            <li>What alternative strategies did you consider?</li>
            <li>Where else can this idea be reused?</li>
          </ul>
        </div>
      </section>

      {/* How to Contribute */}
      <section className="mb-12">
        <h2 className="text-ink-muted-48 text-xs font-semibold uppercase tracking-wider mb-4">
          How to contribute
        </h2>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5">
          <ContributeCard
            icon="✏️"
            title="Improve Explanations"
            description="Rewrite sections that could be clearer. Add beginner tips. Fix gaps in the reasoning."
          />
          <ContributeCard
            icon="🔀"
            title="Add Alternative Approaches"
            description="Share a different solution strategy. Explain the trade-offs compared to the existing approach."
          />
          <ContributeCard
            icon="👁️"
            title="Build Visualizations"
            description="Create GSAP animations that help others see how algorithms execute step by step."
          />
          <ContributeCard
            icon="🤝"
            title="Share Your Perspective"
            description="Submit community insights: common pitfalls, lessons learned, or how you recognized the pattern."
          />
        </div>
      </section>

      {/* Beyond Academics */}
      <section className="mb-12">
        <h2 className="text-ink-muted-48 text-xs font-semibold uppercase tracking-wider mb-4">
          Beyond academics
        </h2>
        <div className="bg-canvas-parchment border border-dashed border-hairline rounded-lg p-8 text-center">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted-80 bg-canvas border border-hairline rounded-full px-3 py-1 mb-4">
            ⏳ Will be updated soon
          </span>
          <p className="text-4xl block mb-3">🚧</p>
          <p className="text-ink-muted-80 text-sm max-w-[380px] mx-auto leading-relaxed">
            Personal details, hobbies, and life outside of code are currently being compiled.
            Check back later for a more holistic view.
          </p>
        </div>
      </section>
    </div>
  );
}

function ContributeCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-canvas border border-hairline rounded-lg p-5 transition-shadow hover:shadow-product">
      <span className="text-2xl block mb-2">{icon}</span>
      <h4 className="text-ink text-[15px] font-semibold mb-1.5">{title}</h4>
      <p className="text-ink-muted-80 text-[13px] leading-relaxed">{description}</p>
    </div>
  );
}
