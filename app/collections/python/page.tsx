import type { Metadata } from 'next';
import PythonNotebook from '@/components/subjects/PythonNotebook';
import { getSubjectBySlug } from '@/lib/subjects';

export const metadata: Metadata = {
  title: 'Python — Collections — intCP',
  description:
    'Python on intCP, as a notebook you run: predict each cell, run it, and watch the variable inspector fill — loops, dicts and scope — with all 10 topics honestly planned in order.',
};

export default function PythonPage() {
  const subject = getSubjectBySlug('python');
  if (!subject) return null;
  return <PythonNotebook subject={subject} />;
}
