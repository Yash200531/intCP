'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import styles from './TextType.module.css';

/**
 * TextType - own-code typing effect for the Playground intro line.
 * A static muted prefix, then rotating sentences that type in
 * (each new glyph rises into place), pause, and backspace away.
 * The bar cursor sits solid while typing/erasing and softly
 * blinks while a finished line pauses. Reduced motion renders
 * the prefix plus the first text, complete and still, with no
 * cursor. Screen readers get every phrase once as plain text;
 * the animated visuals are aria-hidden.
 */

interface TextTypeProps {
  texts: string[];
  prefix?: string;
  typingSpeed?: number;
  deletingSpeed?: number;
  pauseDuration?: number;
  cursorColor?: string;
  prefixColor?: string;
}

type Phase = 'typing' | 'paused' | 'deleting';

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';
function subscribeReduced(callback: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}
function getReducedSnapshot() {
  return window.matchMedia(REDUCED_QUERY).matches;
}
function getReducedServerSnapshot() {
  return false;
}

export default function TextType({
  texts,
  prefix = '',
  typingSpeed = 90,
  deletingSpeed = 40,
  pauseDuration = 1800,
  cursorColor = '#ff5a36',
  prefixColor,
}: TextTypeProps) {
  const reduced = useSyncExternalStore(
    subscribeReduced,
    getReducedSnapshot,
    getReducedServerSnapshot,
  );
  const [textIndex, setTextIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [phase, setPhase] = useState<Phase>('typing');

  const current = texts[textIndex % Math.max(texts.length, 1)] ?? '';

  useEffect(() => {
    if (reduced || texts.length === 0) return;
    let delay: number;
    if (phase === 'typing') {
      delay = typingSpeed;
    } else if (phase === 'paused') {
      delay = pauseDuration;
    } else {
      delay = deletingSpeed;
    }
    const timer = window.setTimeout(() => {
      if (phase === 'typing') {
        if (charCount < current.length) {
          setCharCount(charCount + 1);
        } else {
          setPhase('paused');
        }
      } else if (phase === 'paused') {
        setPhase('deleting');
      } else if (charCount > 0) {
        setCharCount(charCount - 1);
      } else {
        setTextIndex((textIndex + 1) % texts.length);
        setPhase('typing');
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [reduced, texts, textIndex, charCount, phase, current.length, typingSpeed, deletingSpeed, pauseDuration]);

  if (texts.length === 0) return null;

  if (reduced) {
    return (
      <span className={styles.root}>
        <span className={styles.prefix} style={prefixColor ? { color: prefixColor } : undefined}>
          {prefix}
        </span>
        <span>{texts[0]}</span>
      </span>
    );
  }

  const typed = current.slice(0, charCount);
  return (
    <span className={styles.root}>
      <span className="sr-only" aria-hidden="false">
        {prefix}
        {texts.join(' ')}
      </span>
      <span aria-hidden="true">
        <span className={styles.prefix} style={prefixColor ? { color: prefixColor } : undefined}>
          {prefix}
        </span>
        <span className={styles.typed}>
          {typed.split('').map((char, index) => (
            <span key={index} className={styles.char}>
              {char === ' ' ? ' ' : char}
            </span>
          ))}
        </span>
        <span
          aria-hidden="true"
          className={phase === 'paused' ? `${styles.cursor} ${styles.cursorBlink}` : styles.cursor}
          style={{ backgroundColor: cursorColor }}
        />
      </span>
    </span>
  );
}
