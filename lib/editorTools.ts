/**
 * Small, honest client-side helpers for the code-editor side tools.
 *
 * formatJavaCode reindents Java in the browser (brace-based, string/comment
 * aware). fixJavaCode only tidies the mechanical breakages beginners hit
 * most: duplicate or missing imports and a public class name that does not
 * match the file it will be compiled as. It deliberately does NOT try to
 * fix logic mistakes - those still need a run to see.
 *
 * extractEditableSolution pulls just the Solution class out of a pasted or
 * walkthrough solution so it can drop into the just-logic editor, where the
 * imports and Main harness stay fixed and read-only.
 */

/** Blank out string/char literals and comments (same length, newlines kept)
 * so brace counting and keyword searches never trip over their contents. */
function maskCode(source: string): string {
  const chars = source.split('');
  const n = source.length;
  const blank = (index: number) => {
    if (index >= 0 && index < n && chars[index] !== '\n') chars[index] = ' ';
  };
  let i = 0;
  while (i < n) {
    const c = source[i];
    const next = source[i + 1] ?? '';
    if (c === '/' && next === '/') {
      while (i < n && source[i] !== '\n') { blank(i); i++; }
      continue;
    }
    if (c === '/' && next === '*') {
      blank(i); blank(i + 1); i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) { blank(i); i++; }
      if (i < n) { blank(i); blank(i + 1); i += 2; }
      continue;
    }
    if (c === '"') {
      if (source.startsWith('"""', i)) {
        blank(i); blank(i + 1); blank(i + 2); i += 3;
        while (i < n && !source.startsWith('"""', i)) { blank(i); i++; }
        if (i < n) { blank(i); blank(i + 1); blank(i + 2); i += 3; }
        continue;
      }
      blank(i); i++;
      while (i < n && source[i] !== '\n') {
        const ch = source[i];
        if (ch === '\\') { blank(i); blank(i + 1); i += 2; continue; }
        blank(i); i++;
        if (ch === '"') break;
      }
      continue;
    }
    if (c === "'") {
      blank(i); i++;
      while (i < n && source[i] !== '\n') {
        const ch = source[i];
        if (ch === '\\') { blank(i); blank(i + 1); i += 2; continue; }
        blank(i); i++;
        if (ch === "'") break;
      }
      continue;
    }
    i++;
  }
  return chars.join('');
}

function netBraces(maskedLine: string): number {
  let delta = 0;
  for (const ch of maskedLine) {
    if (ch === '{') delta++;
    else if (ch === '}') delta--;
  }
  return delta;
}

/**
 * Reindent Java with 4 spaces, brace-based. Trims trailing whitespace and
 * collapses runs of blank lines to one. Lines that sit fully inside a
 * string literal or block comment are left untouched.
 */
/**
 * Split crammed one-liner code onto separate lines at statement boundaries
 * ({, } and depth-0 semicolons), decided on the masked copy so braces and
 * semicolons inside strings/comments never split. Array initializers and
 * empty blocks stay on one line. Positions map 1:1 onto the original.
 */
function splitStatements(source: string): string {
  const masked = maskCode(source);
  const n = source.length;
  const breaks = new Set<number>(); // insert a newline before this index
  const nextNonWs = (from: number): number => {
    let j = from;
    while (j < n && /\s/.test(masked[j])) j++;
    return j;
  };
  const prevNonWs = (from: number): number => {
    let j = from - 1;
    while (j >= 0 && /\s/.test(masked[j])) j--;
    return j;
  };
  let parenDepth = 0;
  for (let i = 0; i < n; i++) {
    const ch = masked[i];
    if (ch === '(') parenDepth++;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === '{') {
      const nx = nextNonWs(i + 1);
      const pv = prevNonWs(i);
      const prevChar = pv >= 0 ? masked[pv] : '';
      const prevWord = /([A-Za-z_$][\w$]*)$/.exec(masked.slice(Math.max(0, pv - 20), pv + 1))?.[1] ?? '';
      const isArrayInit = prevChar === ']' || prevChar === '=' || prevChar === ',' || prevChar === '(' || prevChar === '!' || prevChar === '&' || prevChar === '|';
      if (nx < n && masked[nx] !== '}' && !isArrayInit && prevWord !== 'return') breaks.add(i + 1);
    } else if (ch === '}') {
      const pv = prevNonWs(i);
      if (pv >= 0 && masked[pv] !== '{') breaks.add(i);
      const nx = nextNonWs(i + 1);
      const word = /^([A-Za-z_$][\w$]*)/.exec(masked.slice(nx, nx + 10))?.[1] ?? '';
      if (['else', 'catch', 'finally', 'while'].includes(word)) breaks.add(i + 1);
      else if (nx < n && masked[nx] !== '}') breaks.add(i + 1);
    } else if (ch === ';' && parenDepth === 0) {
      const nx = nextNonWs(i + 1);
      if (nx < n && masked[nx] !== '}') breaks.add(i + 1);
    }
  }
  if (breaks.size === 0) return source;
  let out = '';
  for (let i = 0; i < n; i++) {
    // Skip a break that would double an existing newline (allowing the
    // indentation spaces already sitting after that newline).
    if (breaks.has(i) && out.length > 0 && source[i] !== '\n') {
      let j = i - 1;
      while (j >= 0 && (source[j] === ' ' || source[j] === '\t')) j--;
      if (j < 0 || source[j] !== '\n') out += '\n';
    }
    out += source[i];
  }
  return out;
}

export function formatJavaCode(source: string): string {
  const normalized = splitStatements(source.replace(/\r\n?/g, '\n'));
  const maskedLines = maskCode(normalized).split('\n');
  const lines = normalized.split('\n');
  const out: string[] = [];
  let depth = 0;
  let blankRun = 0;
  for (let idx = 0; idx < lines.length; idx++) {
    const raw = lines[idx];
    const trimmed = raw.trim();
    const maskedLine = maskedLines[idx] ?? '';
    if (!trimmed) {
      blankRun++;
      if (blankRun <= 1) out.push('');
      continue;
    }
    blankRun = 0;
    if (maskedLine.trim() === '') {
      // Fully inside a string literal or block comment: keep as written.
      out.push(raw.replace(/[ \t]+$/, ''));
      continue;
    }
    let closers = 0;
    for (const ch of maskedLine.trimStart()) {
      if (ch === '}') closers++;
      else break;
    }
    const indent = Math.max(0, depth - closers);
    out.push('    '.repeat(indent) + trimmed);
    depth = Math.max(0, depth + netBraces(maskedLine));
  }
  while (out.length > 0 && out[out.length - 1] === '') out.pop();
  while (out.length > 0 && out[0] === '') out.shift();
  return out.length > 0 ? out.join('\n') + '\n' : '';
}

const UTIL_TYPES = [
  'Scanner', 'List', 'ArrayList', 'LinkedList', 'Map', 'HashMap', 'TreeMap',
  'Set', 'HashSet', 'TreeSet', 'Deque', 'ArrayDeque', 'Queue', 'PriorityQueue',
  'Stack', 'Arrays', 'Collections', 'Comparator', 'Optional',
  'StringTokenizer', 'Random', 'UUID', 'BitSet', 'Iterator', 'ListIterator',
  'AbstractList', 'AbstractMap', 'AbstractSet', 'EnumSet', 'Objects',
];

export interface FixOptions {
  /** The public class name the compiled file will expect ('Main' in the
   * playground). In logic mode the harness owns Main, so the editable
   * Solution class is made non-public instead. */
  publicClassName: string;
  /** True in just-logic mode, where fixed imports are already supplied. */
  logicMode?: boolean;
}

export interface FixResult {
  code: string;
  changes: string[];
}

/**
 * Mechanical tidy-up only: remove duplicate imports, drop java.util imports
 * a wildcard already covers (or that the fixed logic-mode prefix supplies),
 * add `import java.util.*;` when java.util types are used without it, and
 * align the public class name. Never touches logic.
 */
export function fixJavaCode(source: string, options: FixOptions): FixResult {
  const changes: string[] = [];
  const note = (msg: string) => { if (!changes.includes(msg)) changes.push(msg); };

  let lines = source.replace(/\r\n?/g, '\n').split('\n');

  const importMatch = (line: string) => line.match(/^\s*import\s+(static\s+)?([\w.]+);?\s*$/);

  // 1) Remove exact duplicate imports.
  const seen = new Set<string>();
  lines = lines.filter((line) => {
    const m = importMatch(line);
    if (!m) return true;
    const key = `${m[1] ?? ''}${m[2]}`;
    if (seen.has(key)) { note('Removed a duplicate import.'); return false; }
    seen.add(key);
    return true;
  });

  const hasWildcardUtil = () => lines.some((l) => /^\s*import\s+java\.util\.\*;\s*$/.test(l));

  if (options.logicMode) {
    // 2a) Logic mode: the fixed prefix already imports java.util.*.
    const before = lines.length;
    lines = lines.filter((l) => !/^\s*import\s+(static\s+)?java\.util\.[\w.*;]+\s*;?\s*$/.test(l));
    if (lines.length !== before) {
      note('Removed java.util imports - the fixed imports above already cover them.');
    }
  } else {
    // 2b) A java.util.* wildcard makes specific java.util.X imports redundant.
    if (hasWildcardUtil()) {
      const before = lines.length;
      lines = lines.filter((l) => {
        const m = importMatch(l);
        if (!m) return true;
        const name = m[2];
        return !(name.startsWith('java.util.') && name !== 'java.util.*');
      });
      if (lines.length !== before) {
        note('Removed java.util imports already covered by import java.util.*;');
      }
    }
    // 3) Add the wildcard when java.util types are used but never imported.
    if (!hasWildcardUtil()) {
      const bodyText = maskCode(lines.filter((l) => !importMatch(l)).join('\n'));
      const specificallyImported = new Set(
        lines.map((l) => importMatch(l)?.[2]).filter(Boolean) as string[],
      );
      const used = UTIL_TYPES.filter(
        (t) =>
          new RegExp(`\\b${t}\\b`).test(bodyText) &&
          ![...specificallyImported].some((imp) => imp.endsWith(`.${t}`)),
      );
      if (used.length > 0) {
        lines.unshift('import java.util.*;');
        note(`Added import java.util.*; (for ${used.slice(0, 3).join(', ')}${used.length > 3 ? '...' : ''}).`);
      }
    }
  }

  let code = lines.join('\n');

  // 4) Public class name alignment.
  const classDecls = [...maskCode(code).matchAll(/\bclass\s+(\w+)/g)].map((m) => m[1]);
  if (options.logicMode) {
    const hasSolution = classDecls.includes('Solution');
    let renamed = false;
    code = code.replace(/\bpublic\s+(?:final\s+)?class\s+(\w+)/g, (_m, name: string) => {
      if (name === 'Solution') {
        note('Made class Solution non-public (the harness file is Main.java).');
        return 'class Solution';
      }
      if (!hasSolution && classDecls.length === 1 && !renamed) {
        renamed = true;
        note(`Renamed public class ${name} to class Solution.`);
        return 'class Solution';
      }
      note('Removed public from a class name (the harness file is Main.java).');
      return `class ${name}`;
    });
  } else {
    const maskedNow = maskCode(code);
    const allClasses = [...maskedNow.matchAll(/\bclass\s+(\w+)/g)].map((m) => m[1]);
    if (!allClasses.includes(options.publicClassName) && allClasses.length === 1) {
      const only = allClasses[0];
      const at = maskedNow.search(new RegExp(`\\bclass\\s+${only}\\b`));
      if (at >= 0) {
        const nameAt = maskedNow.indexOf(only, at);
        code = code.slice(0, nameAt) + options.publicClassName + code.slice(nameAt + only.length);
        note(`Renamed class ${only} to class ${options.publicClassName}.`);
      }
    }
    const pub = code.match(/\bpublic\s+(?:final\s+)?class\s+(\w+)/);
    if (pub && pub[1] !== options.publicClassName) {
      code = code.replace(
        /\bpublic\s+(?=(?:final\s+)?class\s+\w+)/,
        'public ',
      ).replace(
        new RegExp(`\\bpublic\\s+(final\\s+)?class\\s+${pub[1]}\\b`),
        (_m, fin: string | undefined) =>
          `public ${fin ?? ''}class ${options.publicClassName}`.replace('  ', ' '),
      );
      note(`Renamed public class ${pub[1]} to public class ${options.publicClassName}.`);
    }
  }

  code = code.replace(/^\n+/, '').replace(/\s+$/, '');
  return { code: code ? code + '\n' : '', changes };
}

/**
 * Extract the editable part of a solution for just-logic mode: import lines
 * dropped, and if a `class Solution` exists, just that class (brace-matched,
 * string/comment aware). Falls back to the import-stripped text.
 */
export function extractEditableSolution(code: string): string {
  const cleaned = code
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter((line) => !/^\s*import\s+/.test(line))
    .join('\n')
    .trim();
  const masked = maskCode(cleaned);
  const m = masked.search(/\bclass\s+Solution\b/);
  if (m === -1) return cleaned ? cleaned + '\n' : '';
  const openBrace = masked.indexOf('{', m);
  if (openBrace === -1) return cleaned.slice(m).trim() + '\n';
  let depth = 0;
  for (let i = openBrace; i < masked.length; i++) {
    if (masked[i] === '{') depth++;
    else if (masked[i] === '}') {
      depth--;
      if (depth === 0) return cleaned.slice(m, i + 1).trim() + '\n';
    }
  }
  return cleaned.slice(m).trim() + '\n';
}
