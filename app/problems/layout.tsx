import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Coding Problem Walkthroughs — intCP',
  description:
    'Browse coding problem walkthroughs by title, difficulty, or algorithmic pattern. Learn the reasoning, compare approaches, and explore interactive visualizations.',
};

export default function ProblemsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
