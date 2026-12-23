import type { Metadata } from 'next';
import SubjectStarterPage from '@/components/subjects/SubjectStarterPage';
import { getSubjectBySlug } from '@/lib/subjects';

export const metadata: Metadata = {
  title: 'DBMS — Collections — intCP',
  description:
    'DBMS on intCP: SQL, joins and aggregation, normal forms, indexes, transactions and ACID — a planned roadmap inside Collections.',
};

export default function DbmsPage() {
  const subject = getSubjectBySlug('dbms');
  if (!subject) return null;
  return <SubjectStarterPage subject={subject} />;
}
