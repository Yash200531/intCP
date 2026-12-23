import type { Metadata } from 'next';
import SubjectStarterPage from '@/components/subjects/SubjectStarterPage';
import { getSubjectBySlug } from '@/lib/subjects';

export const metadata: Metadata = {
  title: 'Python — Collections — intCP',
  description:
    'Python on intCP: a roadmap from values and control flow through built-in collections, functions and files — lessons coming inside Collections.',
};

export default function PythonPage() {
  const subject = getSubjectBySlug('python');
  if (!subject) return null;
  return <SubjectStarterPage subject={subject} />;
}
