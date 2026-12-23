import type { Metadata } from 'next';
import ComputerNetworkFlow from '@/components/subjects/ComputerNetworkFlow';
import { getSubjectBySlug } from '@/lib/subjects';

export const metadata: Metadata = {
  title: 'Computer Network — Collections — intCP',
  description:
    'Computer Network on intCP, as a live packet graph: step one request from browser through DNS, TCP and TLS to the response — with all 9 topics honestly planned in order.',
};

export default function ComputerNetworkPage() {
  const subject = getSubjectBySlug('computer-network');
  if (!subject) return null;
  return <ComputerNetworkFlow subject={subject} />;
}
