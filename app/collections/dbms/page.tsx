import type { Metadata } from 'next';
import DbmsPlayground from '@/components/subjects/DbmsPlayground';
import { getSubjectBySlug } from '@/lib/subjects';

export const metadata: Metadata = {
  title: 'DBMS — Collections — intCP',
  description:
    'DBMS on intCP, as a working table engine: run filter, join and group-by queries on live sample tables, toggle a B-tree index, and crash a transfer mid-commit — with all 9 topics honestly planned in order.',
};

export default function DbmsPage() {
  const subject = getSubjectBySlug('dbms');
  if (!subject) return null;
  return <DbmsPlayground subject={subject} />;
}
