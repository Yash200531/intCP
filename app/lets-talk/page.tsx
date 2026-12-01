import type { Metadata } from 'next';
import PostCard from '@/components/PostCard';

export const metadata: Metadata = {
  title: "Let's Talk — intCP",
  description: 'Community discussions, code reviews, and shared learning.',
};

const FEED_POSTS = [
  {
    id: '1',
    author: { name: 'Tony Stark', initials: 'TS' },
    timestamp: '2 hours ago',
    problemBadge: '#1 Target Pair Match',
    title: 'One-pass HashMap vs Two-pass — which scales better?',
    content:
      'I initially tried the brute force O(n²) approach, then realized the complement lookup pattern. The one-pass HashMap solution felt elegant, but I wonder if the two-pass version is more readable for interviews. Sometimes clarity beats cleverness.',
    code: `// My one-pass approach\nfor (int i = 0; i < nums.length; i++) {\n    int complement = target - nums[i];\n    if (map.containsKey(complement)) {\n        return new int[] { map.get(complement), i };\n    }\n    map.put(nums[i], i);\n}`,
    upvotes: 12,
    replies: 3,
  },
  {
    id: '2',
    author: { name: 'Neo', initials: 'NE' },
    timestamp: '5 hours ago',
    problemBadge: '#209 Minimal Threshold Window',
    title: 'The variable sliding window clicked for me today',
    content:
      "I spent 3 days stuck on this pattern. The key insight was that shrinking from the left is O(1) amortized because each element is added/removed at most once. Drawing it out on paper finally made it click. There is no spoon... but there is a window.",
    code: null,
    upvotes: 24,
    replies: 7,
  },
  {
    id: '3',
    author: { name: 'Ellen Ripley', initials: 'ER' },
    timestamp: '1 day ago',
    problemBadge: '#3 Distinct Character Span',
    title: 'Why the >= left check matters in the hash map approach',
    content:
      "I got a wrong answer because I forgot to check if the duplicate was actually inside my current window. The condition `map.get(c) >= left` is crucial — without it, you might jump left backwards which breaks the invariant. Trust the protocol.",
    code: `// The critical check\nif (map.containsKey(c) && map.get(c) >= left) {\n    left = map.get(c) + 1;\n}`,
    upvotes: 18,
    replies: 5,
  },
  {
    id: '4',
    author: { name: 'Bruce Wayne', initials: 'BW' },
    timestamp: '2 days ago',
    problemBadge: '#9 Symmetrical Integer Check',
    title: 'Half-reversal approach is underrated',
    content:
      "Everyone talks about the string conversion approach but the mathematical half-reversal is so much more elegant. No extra space, no overflow risk, and the symmetry check is beautiful. It's not who I am underneath, it's what I optimize that defines me.",
    code: null,
    upvotes: 31,
    replies: 9,
  },
];

export default function LetsTalkPage() {
  return (
    <>
      <main className="min-h-screen bg-canvas-parchment">
        {/* Header */}
        <section className="bg-surface-pearl border-b border-hairline px-6 py-10">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
              Let&apos;s Talk
            </h1>
            <p className="mt-2 text-sm text-ink-muted-48">
              Share approaches, ask questions, and learn from each other.
            </p>
          </div>
        </section>

        {/* Feed */}
        <section className="mx-auto max-w-2xl px-6 py-8">
          <div className="flex flex-col gap-4">
            {FEED_POSTS.map((post) => (
              <PostCard
                key={post.id}
                author={post.author}
                timestamp={post.timestamp}
                problemBadge={post.problemBadge}
                title={post.title}
                content={post.content}
                code={post.code}
                initialVotes={post.upvotes}
                replies={post.replies}
              />
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
