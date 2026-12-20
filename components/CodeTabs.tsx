'use client';

import { useState, useCallback, type KeyboardEvent } from 'react';
import type { CodeSolution } from '@/lib/problems';

interface CodeTabsProps {
  solutions: CodeSolution[];
}

const LANGUAGE_LABELS: Record<string, string> = {
  java: 'Java',
  cpp: 'C++',
};

/**
 * Basic syntax highlighting using token CSS classes from globals.css.
 * Handles keywords, strings, comments, numbers, and types.
 *
 * Tokenizes the raw code in a single left-to-right pass and escapes each
 * segment as it is emitted. The previous implementation ran sequential
 * regex replacements over HTML it had already inserted, so later passes
 * (e.g. the keyword pass, where `class` is a keyword) matched inside the
 * `class="token-..."` attributes of its own spans and corrupted them.
 * Browsers then rendered fragments like `class="token-number">0` as
 * visible text in the snippets.
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const JAVA_KEYWORDS = new Set(
  'abstract|assert|boolean|break|byte|case|catch|char|class|const|continue|default|do|double|else|enum|extends|final|finally|float|for|goto|if|implements|import|instanceof|int|interface|long|native|new|package|private|protected|public|return|short|static|strictfp|super|switch|synchronized|this|throw|throws|transient|try|void|volatile|while|true|false|null'.split(
    '|'
  )
);
const CPP_KEYWORDS = new Set(
  'alignas|alignof|and|and_eq|asm|auto|bitand|bitor|bool|break|case|catch|char|char8_t|char16_t|char32_t|class|compl|concept|const|consteval|constexpr|constinit|const_cast|continue|co_await|co_return|co_yield|decltype|default|delete|do|double|dynamic_cast|else|enum|explicit|export|extern|false|float|for|friend|goto|if|inline|int|long|mutable|namespace|new|noexcept|not|not_eq|nullptr|operator|or|or_eq|private|protected|public|register|reinterpret_cast|requires|return|short|signed|sizeof|static|static_assert|static_cast|struct|switch|template|this|thread_local|throw|true|try|typedef|typeid|typename|union|unsigned|using|virtual|void|volatile|wchar_t|while|xor|xor_eq|string|vector|unordered_map|map|set'.split(
    '|'
  )
);

// One pass over the raw code: comments and strings first (so their contents
// are never re-tokenized), then numbers, then identifiers/keywords.
const TOKEN_REGEX =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(\d+(?:\.\d+)?)\b|([A-Za-z_][A-Za-z0-9_]*)/g;

function highlightCode(code: string, language: string): string {
  const keywords = language === 'java' ? JAVA_KEYWORDS : CPP_KEYWORDS;
  let result = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  TOKEN_REGEX.lastIndex = 0;
  while ((match = TOKEN_REGEX.exec(code)) !== null) {
    result += escapeHtml(code.slice(lastIndex, match.index));
    const [, comment, stringLiteral, number, identifier] = match;

    if (comment) {
      result += `<span class="token-comment">${escapeHtml(comment)}</span>`;
    } else if (stringLiteral) {
      result += `<span class="token-string">${escapeHtml(stringLiteral)}</span>`;
    } else if (number) {
      result += `<span class="token-number">${escapeHtml(number)}</span>`;
    } else if (identifier) {
      if (keywords.has(identifier)) {
        result += `<span class="token-keyword">${escapeHtml(identifier)}</span>`;
      } else if (/^[A-Z]/.test(identifier)) {
        result += `<span class="token-type">${escapeHtml(identifier)}</span>`;
      } else {
        result += escapeHtml(identifier);
      }
    }

    lastIndex = TOKEN_REGEX.lastIndex;
    if (match[0] === '') {
      TOKEN_REGEX.lastIndex += 1;
      lastIndex = TOKEN_REGEX.lastIndex;
    }
  }

  result += escapeHtml(code.slice(lastIndex));
  return result;
}

export default function CodeTabs({ solutions }: CodeTabsProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    const activeCode = solutions[activeIndex]?.code;
    if (!activeCode) return;

    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: silently fail if clipboard API is unavailable
    }
  }, [solutions, activeIndex]);

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next =
      e.key === 'ArrowRight'
        ? (index + 1) % solutions.length
        : (index - 1 + solutions.length) % solutions.length;
    setActiveIndex(next);
    document.getElementById(`code-tab-${next}`)?.focus();
  };

  if (!solutions || solutions.length === 0) {
    return null;
  }

  return (
    <div className="code-block-wrapper">
      <div className="code-tabs" role="tablist" aria-label="Solution language">
        {solutions.map((sol, index) => (
          <button
            key={sol.language}
            id={`code-tab-${index}`}
            type="button"
            className={`code-tab-btn${index === activeIndex ? ' active' : ''}`}
            onClick={() => setActiveIndex(index)}
            onKeyDown={(e) => handleTabKeyDown(e, index)}
            aria-selected={index === activeIndex}
            aria-controls={`code-panel-${index}`}
            tabIndex={index === activeIndex ? 0 : -1}
            role="tab"
          >
            {LANGUAGE_LABELS[sol.language] || sol.language}
          </button>
        ))}
        <button
          type="button"
          className="code-copy-btn"
          onClick={handleCopy}
          aria-label="Copy code to clipboard"
        >
          <span aria-live="polite">{copied ? 'Copied!' : 'Copy'}</span>
        </button>
      </div>

      {solutions.map((sol, index) => (
        <div
          key={sol.language}
          id={`code-panel-${index}`}
          className={`code-tab-content${index === activeIndex ? ' active' : ''}`}
          role="tabpanel"
          aria-labelledby={`code-tab-${index}`}
          aria-hidden={index !== activeIndex}
          hidden={index !== activeIndex}
        >
          <pre>
            <code
              dangerouslySetInnerHTML={{
                __html: highlightCode(sol.code, sol.language),
              }}
            />
          </pre>
        </div>
      ))}
    </div>
  );
}
