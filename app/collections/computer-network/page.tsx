import type { Metadata } from 'next';
import SubjectStarterPage from '@/components/subjects/SubjectStarterPage';
import { getSubjectBySlug } from '@/lib/subjects';

export const metadata: Metadata = {
  title: 'Computer Network — Collections — intCP',
  description:
    'Computer Network on intCP: layers, IP and routing, TCP vs UDP, DNS, HTTP and sockets — tracing one request end to end, inside Collections.',
};

export default function ComputerNetworkPage() {
  const subject = getSubjectBySlug('computer-network');
  if (!subject) return null;
  return <SubjectStarterPage subject={subject} />;
}
