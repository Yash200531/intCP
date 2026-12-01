'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

interface ReviewItem {
  slug: string;
  title: string;
  pattern: string;
  status: string;
  overdueDays?: number;
}

// Mock data — in production, this would come from the spaced_rep_logs table
const MOCK_REVIEW_QUEUE: ReviewItem[] = [
  {
    slug: 'target-pair-match',
    title: 'Target Pair Match',
    pattern: 'Hash Map',
    status: 'Due Today',
  },
  {
    slug: 'minimal-threshold-window',
    title: 'Minimal Threshold Window',
    pattern: 'Sliding Window',
    status: 'Due Today',
  },
  {
    slug: 'distinct-character-span',
    title: 'Distinct Character Span',
    pattern: 'Sliding Window',
    status: 'Overdue',
    overdueDays: 2,
  },
  {
    slug: 'valid-palindrome',
    title: 'Valid Palindrome',
    pattern: 'Two Pointers',
    status: 'Due Today',
  },
  {
    slug: 'symmetrical-integer-check',
    title: 'Symmetrical Integer Check',
    pattern: 'Math',
    status: 'Due Today',
  },
];

const COMPLETED_COUNT = 2;
const TOTAL_COUNT = MOCK_REVIEW_QUEUE.length;

export default function ReviewQueue() {
  return (
    <Card className="w-full border-hairline bg-surface-pearl shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold text-ink">
            Due for Review
          </CardTitle>
          <span className="font-fragment text-xs text-ink-muted-48">
            <span className="font-medium text-primary">{COMPLETED_COUNT}</span>
            <span> / {TOTAL_COUNT} today</span>
          </span>
        </div>

        {/* Progress bar */}
        <div className="mt-3">
          <Progress
            value={(COMPLETED_COUNT / TOTAL_COUNT) * 100}
            className="h-1.5 bg-[#f2ead9] [&>div]:bg-primary"
          />
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="flex flex-col divide-y divide-[rgba(140, 110, 70, 0.12)]">
          {MOCK_REVIEW_QUEUE.map((item) => (
            <div
              key={item.slug}
              className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
            >
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-sm font-medium text-ink truncate">
                  {item.title}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium text-primary bg-[rgba(194, 65, 12, 0.07)] px-1.5 py-0.5 rounded">
                    {item.pattern}
                  </span>
                  <span
                    className={`font-fragment text-[11px] ${
                      item.status === 'Overdue'
                        ? 'text-red-500'
                        : 'text-ink-muted-48'
                    }`}
                  >
                    {item.status === 'Overdue'
                      ? `Overdue by ${item.overdueDays}d`
                      : item.status}
                  </span>
                </div>
              </div>

              <Link
                href={`/problems/${item.slug}`}
                className="shrink-0 ml-3 px-3 py-1.5 text-xs font-medium text-ink-muted-48 hover:text-ink hover:bg-canvas-parchment rounded-md transition-colors no-underline"
              >
                Review →
              </Link>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
