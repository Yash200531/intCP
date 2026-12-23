import type { Metadata } from 'next';
import SubjectStarterPage from '@/components/subjects/SubjectStarterPage';
import { getSubjectBySlug } from '@/lib/subjects';

export const metadata: Metadata = {
  title: 'Operating System — Collections — intCP',
  description:
    'Operating System on intCP: processes, CPU scheduling, synchronisation, deadlock, paging and file systems — a planned roadmap inside Collections.',
};

export default function OperatingSystemPage() {
  const subject = getSubjectBySlug('operating-system');
  if (!subject) return null;
  return <SubjectStarterPage subject={subject} />;
}
