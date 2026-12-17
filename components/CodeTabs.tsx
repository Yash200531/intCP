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
 * Handles keywords, strings, comments, numbers, types, and punctuation.
 */
function highlightCode(code: string, language: string): string {
  // Escape HTML first
  let escaped = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Apply syntax highlighting with token classes
  // Order matters: comments and strings first to avoid highlighting inside them

  // Single-line comments
  escaped = escaped.replace(
    /(\/\/[^\n]*)/g,
    '<span class="token-comment">$1</span>'
  );

  // Multi-line comments
  escaped = escaped.replace(
    /(\/\*[\s\S]*?\*\/)/g,
    '<span class="token-comment">$1</span>'
  );

  // Strings (double-quoted)
  escaped = escaped.replace(
    /("(?:[^"\\]|\\.)*")/g,
    '<span class="token-string">$1</span>'
  );

  // Strings (single-quoted)
  escaped = escaped.replace(
    /('(?:[^'\\]|\\.)*')/g,
    '<span class="token-string">$1</span>'
  );

  // Numbers
  escaped = escaped.replace(
    /\b(\d+(?:\.\d+)?)\b/g,
    '<span class="token-number">$1</span>'
  );

  // Language keywords
  const javaKeywords = 'abstract|assert|boolean|break|byte|case|catch|char|class|const|continue|default|do|double|else|enum|extends|final|finally|float|for|goto|if|implements|import|instanceof|int|interface|long|native|new|package|private|protected|public|return|short|static|strictfp|super|switch|synchronized|this|throw|throws|transient|try|void|volatile|while|true|false|null';
  const cppKeywords = 'alignas|alignof|and|and_eq|asm|auto|bitand|bitor|bool|break|case|catch|char|char8_t|char16_t|char32_t|class|compl|concept|const|consteval|constexpr|constinit|const_cast|continue|co_await|co_return|co_yield|decltype|default|delete|do|double|dynamic_cast|else|enum|explicit|export|extern|false|float|for|friend|goto|if|inline|int|long|mutable|namespace|new|noexcept|not|not_eq|nullptr|operator|or|or_eq|private|protected|public|register|reinterpret_cast|requires|return|short|signed|sizeof|static|static_assert|static_cast|struct|switch|template|this|thread_local|throw|true|try|typedef|typeid|typename|union|unsigned|using|virtual|void|volatile|wchar_t|while|xor|xor_eq|string|vector|unordered_map|map|set';

  const keywords = language === 'java' ? javaKeywords : cppKeywords;
  const keywordRegex = new RegExp(`\\b(${keywords})\\b`, 'g');
  escaped = escaped.replace(keywordRegex, '<span class="token-keyword">$1</span>');

  // Common types (capitalized identifiers like Map, Integer, Solution, etc.)
  escaped = escaped.replace(
    /\b([A-Z][a-zA-Z0-9]*)\b/g,
    '<span class="token-type">$1</span>'
  );

  return escaped;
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
