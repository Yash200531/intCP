'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import SlingButton from './SlingButton';
import styles from './GhostComposer.module.css';

/**
 * GhostComposer — own-code take on Yash's Ghost Complete reference: a
 * reply composer with inline ghost suggestions. No reference code or
 * assets are copied. Behaviour, in intCP's theme:
 *
 * - Suggestions are whole drafts matched against the typed prefix
 *   (case-insensitive); the unmatched remainder fades in as ghost text
 *   behind the caret after a short delay.
 * - Tab accepts the whole suggestion; Right-arrow accepts one word at
 *   a time (only while the caret is at the end, where the ghost sits).
 * - Ctrl/Command+Enter or the send pad sends the written draft only.
 * - If sending fails, the draft is preserved verbatim with an inline
 *   error and the send stays available for a retry.
 * - On success the composer clears itself.
 */

const SUGGEST_DELAY_MS = 240;
const MAX_ROWS_PX = 150;

export interface GhostComposerProps {
  value: string;
  onChange: (value: string) => void;
  /** Send the draft. Throw/reject to keep the draft and show the error. */
  onSend: (draft: string) => Promise<void>;
  suggestions: string[];
  placeholder: string;
  ariaLabel: string;
  sendLabel?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  disabledMessage?: string;
}

function nextGhost(value: string, suggestions: string[]): string {
  const typed = value.trimEnd();
  if (!typed) return '';
  const needle = typed.toLowerCase();
  const match = suggestions.find((s) => {
    const candidate = s.trimEnd();
    return candidate.length > typed.length && candidate.toLowerCase().startsWith(needle);
  });
  return match ? match.trimEnd().slice(typed.length) : '';
}

export default function GhostComposer({
  value,
  onChange,
  onSend,
  suggestions,
  placeholder,
  ariaLabel,
  sendLabel = 'Send message',
  autoFocus = false,
  disabled = false,
  disabledMessage = '',
}: GhostComposerProps) {
  const [ghost, setGhost] = useState('');
  const [ghostVisible, setGhostVisible] = useState(false);
  const [caretAtEnd, setCaretAtEnd] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Debounced suggestion lookup, like the reference's suggest delay.
  // An empty draft simply masks any stale ghost at render time below.
  useEffect(() => {
    if (!value) return undefined;
    const timer = window.setTimeout(() => {
      const found = nextGhost(value, suggestions);
      setGhost(found);
      setGhostVisible(Boolean(found));
    }, SUGGEST_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [value, suggestions]);

  // Grow up to MAX_ROWS_PX so the ghost mirror never has to scroll-sync.
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, MAX_ROWS_PX)}px`;
  }, [value]);

  useEffect(() => {
    if (!autoFocus) return;
    const ta = textareaRef.current;
    if (!ta) return;
    ta.focus();
    // A prefilled draft (playground failure summary) must start with the
    // caret at the end, where the ghost sits — otherwise Tab/ArrowRight
    // acceptance can never fire for the first suggestion.
    ta.selectionStart = ta.value.length;
    ta.selectionEnd = ta.value.length;
    setCaretAtEnd(true);
  }, [autoFocus]);

  const activeGhost = value.trim() ? ghost : '';
  const acceptGhost = useCallback(
    (whole: boolean) => {
      if (!activeGhost) return;
      let accepted = activeGhost;
      if (!whole) {
        const word = activeGhost.match(/^\s*\S+\s*|\s+/)?.[0] ?? activeGhost;
        accepted = word;
      }
      const base = value.trimEnd();
      onChange(base + accepted);
      setError(null);
      const complete = base + accepted === base + activeGhost;
      if (complete) {
        setGhost('');
        setGhostVisible(false);
      } else {
        setGhost(activeGhost.slice(accepted.length));
      }
      // Keep the caret at the end where the ghost continues.
      requestAnimationFrame(() => {
        const ta = textareaRef.current;
        if (ta) {
          ta.selectionStart = ta.value.length;
          ta.selectionEnd = ta.value.length;
        }
      });
    },
    [activeGhost, onChange, value],
  );

  const send = useCallback(async () => {
    if (busy || disabled) return;
    const draft = value.trim();
    if (!draft) {
      setError('Write a message first.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSend(draft);
      onChange('');
      setGhost('');
      setGhostVisible(false);
    } catch (sendError) {
      setError(
        sendError instanceof Error && sendError.message
          ? sendError.message
          : 'Could not send. Your draft is still here - try again.',
      );
    } finally {
      setBusy(false);
    }
  }, [busy, disabled, onChange, onSend, value]);

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      void send();
      return;
    }
    const ta = event.currentTarget;
    const atEnd = ta.selectionStart === ta.value.length && ta.selectionEnd === ta.value.length;
    if (activeGhost && atEnd && event.key === 'Tab') {
      event.preventDefault();
      acceptGhost(true);
    } else if (activeGhost && atEnd && event.key === 'ArrowRight') {
      event.preventDefault();
      acceptGhost(false);
    }
  }

  function syncCaret(event: React.SyntheticEvent<HTMLTextAreaElement>) {
    const ta = event.currentTarget;
    setCaretAtEnd(ta.selectionStart === ta.value.length && ta.selectionEnd === ta.value.length);
  }

  const showGhost = ghostVisible && activeGhost && caretAtEnd && !busy && !disabled;

  return (
    <div>
      <div className={styles.shell}>
        <div className={styles.fieldWrap}>
          <div className={styles.mirror} aria-hidden="true">
            <span className={styles.mirrorText}>{value}</span>
            {showGhost ? <span key={value + activeGhost} className={styles.ghost}>{activeGhost}</span> : null}
          </div>
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(event) => {
              onChange(event.target.value);
              setError(null);
              syncCaret(event);
            }}
            onKeyDown={handleKeyDown}
            onSelect={syncCaret}
            onClick={syncCaret}
            onKeyUp={syncCaret}
            placeholder={placeholder}
            aria-label={ariaLabel}
            rows={2}
            maxLength={4000}
            disabled={busy || disabled}
            className={styles.textarea}
          />
        </div>
        <SlingButton
          onFire={() => void send()}
          ariaLabel={busy ? 'Sending…' : sendLabel}
          disabled={busy || disabled || !value.trim()}
        />
      </div>
      {error ? (
        <p role="alert" className={styles.error}>
          {error}{' '}
          <button type="button" className={styles.retry} onClick={() => void send()} disabled={busy}>
            Try again
          </button>
        </p>
      ) : (
        <p className={styles.hint}>{disabled && disabledMessage ? disabledMessage : 'Tab finishes a suggestion · Ctrl+Enter sends'}</p>
      )}
    </div>
  );
}
