'use client';

import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

const SPACE_ARCHITECTS = [
  { rank: 1, medal: '🥇', name: 'Ananya R.', initials: 'AR', complexity: 'O(1) Space' },
  { rank: 2, medal: '🥈', name: 'Jake M.', initials: 'JM', complexity: 'O(log N) Space' },
  { rank: 3, medal: '🥉', name: 'Chloe T.', initials: 'CT', complexity: 'O(N) Space' },
];

const COMMUNITY_CHOICE = [
  { rank: 1, name: 'Marcus L.', initials: 'ML', votes: 142 },
  { rank: 2, name: 'Sarah K.', initials: 'SK', votes: 98 },
  { rank: 3, name: 'David W.', initials: 'DW', votes: 76 },
];

export default function OptimizationLeaderboard() {
  return (
    <Card className="w-full border-hairline bg-surface-pearl shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-ink">
          Top Community Approaches
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <Tabs defaultValue="space" className="w-full">
          <TabsList className="inline-flex h-8 items-center rounded-md bg-[#f2ead9] p-0.5 gap-0.5 mb-4 w-full">
            <TabsTrigger
              value="space"
              className="flex-1 rounded-sm px-3 py-1 text-[11px] font-medium transition-all data-[state=active]:bg-surface-pearl data-[state=active]:text-ink data-[state=active]:shadow-sm data-[state=inactive]:text-ink-muted-48"
            >
              Space Architects
            </TabsTrigger>
            <TabsTrigger
              value="community"
              className="flex-1 rounded-sm px-3 py-1 text-[11px] font-medium transition-all data-[state=active]:bg-surface-pearl data-[state=active]:text-ink data-[state=active]:shadow-sm data-[state=inactive]:text-ink-muted-48"
            >
              Community Choice
            </TabsTrigger>
          </TabsList>

          {/* Space Architects */}
          <TabsContent value="space" className="mt-0">
            <div className="flex flex-col divide-y divide-[rgba(140, 110, 70, 0.12)]">
              {SPACE_ARCHITECTS.map((entry) => (
                <div
                  key={entry.rank}
                  className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <span className="text-base w-6 text-center shrink-0">
                    {entry.medal}
                  </span>
                  <Avatar className="h-6 w-6 shrink-0">
                    <AvatarFallback className="text-[9px] font-medium">
                      {entry.initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-xs font-medium text-ink truncate flex-1">
                    {entry.name}
                  </span>
                  <span className="font-fragment text-[11px] font-medium text-primary bg-[rgba(194, 65, 12, 0.07)] px-1.5 py-0.5 rounded shrink-0">
                    {entry.complexity}
                  </span>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Community Choice */}
          <TabsContent value="community" className="mt-0">
            <div className="flex flex-col divide-y divide-[rgba(140, 110, 70, 0.12)]">
              {COMMUNITY_CHOICE.map((entry) => (
                <div
                  key={entry.rank}
                  className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <span className="font-fragment text-xs text-ink-muted-48 w-4 text-center shrink-0">
                    {entry.rank}
                  </span>
                  <Avatar className="h-6 w-6 shrink-0">
                    <AvatarFallback className="text-[9px] font-medium">
                      {entry.initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-xs font-medium text-ink truncate flex-1">
                    {entry.name}
                  </span>
                  <span className="text-[11px] text-ink-muted-48 shrink-0">
                    ♥ <span className="font-fragment font-medium">{entry.votes}</span>
                  </span>
                  <button className="text-[10px] text-primary hover:text-primary-focus transition-colors shrink-0">
                    View Code
                  </button>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
