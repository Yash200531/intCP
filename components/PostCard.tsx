'use client';

import { useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

interface PostCardProps {
  author: { name: string; initials: string };
  timestamp: string;
  problemBadge: string;
  title: string;
  content: string;
  code: string | null;
  initialVotes: number;
  replies: number;
}

export default function PostCard({
  author,
  timestamp,
  problemBadge,
  title,
  content,
  code,
  initialVotes,
  replies,
}: PostCardProps) {
  const [voteCount, setVoteCount] = useState(initialVotes);
  const [userVote, setUserVote] = useState<1 | 0 | -1>(0);
  const [showReplyBox, setShowReplyBox] = useState(false);

  function handleUpvote() {
    if (userVote === 1) {
      // Undo upvote
      setVoteCount(voteCount - 1);
      setUserVote(0);
    } else {
      // Apply upvote (undo downvote if active)
      setVoteCount(voteCount + (userVote === -1 ? 2 : 1));
      setUserVote(1);
    }
  }

  function handleDownvote() {
    if (userVote === -1) {
      // Undo downvote
      setVoteCount(voteCount + 1);
      setUserVote(0);
    } else {
      // Apply downvote (undo upvote if active)
      setVoteCount(voteCount - (userVote === 1 ? 2 : 1));
      setUserVote(-1);
    }
  }

  return (
    <article className="border border-hairline rounded-lg bg-surface-pearl overflow-hidden shadow-sm">
      {/* Post header */}
      <div className="px-5 pt-5 pb-3">
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-[11px] font-medium">
              {author.initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <span className="text-sm font-medium text-ink">{author.name}</span>
            <span className="text-xs text-ink-muted-48">{timestamp}</span>
          </div>
          <span className="ml-auto text-xs font-medium text-primary bg-[rgba(194, 65, 12, 0.07)] px-2 py-0.5 rounded-full">
            {problemBadge}
          </span>
        </div>
      </div>

      {/* Post content */}
      <div className="px-5 pb-4">
        <h2 className="text-[15px] font-medium text-ink leading-snug">
          {title}
        </h2>
        <p className="mt-2 text-sm text-ink-muted-80 leading-relaxed">
          {content}
        </p>

        {code && (
          <pre className="mt-3 font-fragment bg-[#fdfaf3] border border-hairline rounded-sm p-4 text-[13px] text-ink leading-relaxed overflow-x-auto">
            <code>{code}</code>
          </pre>
        )}
      </div>

      {/* Interaction row */}
      <div className="px-5 pb-4 flex items-center gap-1">
        {/* Upvote */}
        <button
          type="button"
          onClick={handleUpvote}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors ${
            userVote === 1
              ? 'text-primary bg-[rgba(194, 65, 12, 0.09)]'
              : 'text-ink-muted-48 hover:text-ink hover:bg-canvas-parchment'
          }`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m18 15-6-6-6 6" />
          </svg>
          <span className="font-fragment font-medium">{voteCount}</span>
        </button>

        {/* Downvote */}
        <button
          type="button"
          onClick={handleDownvote}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors ${
            userVote === -1
              ? 'text-red-500 bg-red-50'
              : 'text-ink-muted-48 hover:text-ink hover:bg-canvas-parchment'
          }`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {/* Reply toggle */}
        <button
          type="button"
          onClick={() => setShowReplyBox(!showReplyBox)}
          className={`ml-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors ${
            showReplyBox
              ? 'text-primary bg-[rgba(194, 65, 12, 0.09)]'
              : 'text-ink-muted-48 hover:text-ink hover:bg-canvas-parchment'
          }`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <span>{replies} {replies === 1 ? 'reply' : 'replies'}</span>
        </button>
      </div>

      {/* Reply input box */}
      {showReplyBox && (
        <div className="px-5 pb-5 border-t border-[rgba(140, 110, 70, 0.12)] pt-4">
          <textarea
            placeholder="Write a reply..."
            className="w-full resize-none rounded-md border border-[rgba(140, 110, 70, 0.18)] bg-[#fdfaf3] px-3 py-2 text-sm text-ink placeholder:text-ink-muted-48 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
            rows={3}
          />
          <button className="mt-2 px-3 py-1.5 text-xs font-medium text-white bg-primary rounded-md hover:bg-primary-focus transition-colors">
            Post Reply
          </button>
        </div>
      )}
    </article>
  );
}
