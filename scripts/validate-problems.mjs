import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);
const LANGUAGES = new Set(['java', 'cpp']);

// lib/problems.ts is plain data plus interfaces. Load it (and the
// walkthrough modules it imports) by stripping the type syntax and
// evaluating the result, so validation runs on the real objects
// instead of on regex matches over the source text.
function stripInterfaces(source) {
  let output = '';
  let index = 0;
  const pattern = /export interface \w+ \{/g;
  let match;
  while ((match = pattern.exec(source)) !== null) {
    output += source.slice(index, match.index);
    let depth = 1;
    let cursor = pattern.lastIndex;
    while (cursor < source.length && depth > 0) {
      if (source[cursor] === '{') depth += 1;
      if (source[cursor] === '}') depth -= 1;
      cursor += 1;
    }
    index = cursor;
    pattern.lastIndex = cursor;
  }
  return output + source.slice(index);
}

function loadModule(file, cache = new Map()) {
  if (cache.has(file)) return cache.get(file);
  let source = readFileSync(file, 'utf8');
  const values = {};
  const importPattern = /import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+'(\.[^']+)';/g;
  for (const match of source.matchAll(importPattern)) {
    if (match[0].startsWith('import type')) continue;
    const imported = loadModule(resolve(dirname(file), `${match[2]}.ts`), cache);
    for (const name of match[1].split(',').map((part) => part.trim()).filter(Boolean)) {
      const [original, alias] = name.split(/\s+as\s+/);
      values[alias ?? original] = imported[original];
    }
  }
  source = source.replace(importPattern, '');
  const exports = [...source.matchAll(/export const (\w+)/g)].map((match) => match[1]);
  if (/\bconst baseProblems\b/.test(source)) exports.push('baseProblems');
  source = stripInterfaces(source)
    .replace(/export function (\w+)\(([^)]*)\)(?::\s*[^{]+)?\{/g, (whole, name, params) =>
      `function ${name}(${params.replace(/\?:[^,)]+/g, '').replace(/:[^,)]+/g, '')}) {`)
    .replace(/:\s*Record<string,\s*[A-Za-z]+>/g, '')
    .replace(/:\s*[A-Z]\w*\[\]/g, '')
    .replace(/\bexport const /g, 'const ')
    .replace(/:\s*[A-Z]\w*(?=\s*=)/g, '').replace(/\s+as const\b/g, '');
  const loaded = new Function(
    ...Object.keys(values),
    `${source}\nreturn { ${exports.join(', ')} };`,
  )(...Object.values(values));
  cache.set(file, loaded);
  return { ...values, ...loaded };
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function validate(problems, sources) {
  const errors = [];
  const seen = new Map();
  for (const [sourceName, entries] of Object.entries(sources)) {
    for (const slug of Object.keys(entries)) {
      if (seen.has(slug)) {
        errors.push(`${slug}: duplicate slug in ${seen.get(slug)} and ${sourceName}`);
      } else {
        seen.set(slug, sourceName);
      }
    }
  }
  for (const [slug, problem] of Object.entries(problems)) {
    const label = slug || '(empty slug)';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) errors.push(`${label}: slug is not lowercase kebab-case`);
    if (problem.slug !== slug) errors.push(`${label}: record key does not match slug '${problem.slug}'`);
    if (!Number.isInteger(problem.number) || problem.number <= 0) errors.push(`${label}: number must be a positive integer`);
    if (!isNonEmptyString(problem.title)) errors.push(`${label}: title is missing`);
    if (!DIFFICULTIES.has(problem.difficulty)) errors.push(`${label}: difficulty '${problem.difficulty}' is not Easy, Medium or Hard`);
    if (!Array.isArray(problem.tags) || problem.tags.length === 0 || !problem.tags.every(isNonEmptyString)) {
      errors.push(`${label}: tags must be a non-empty list of strings`);
    }
    if (!isNonEmptyString(problem.description)) errors.push(`${label}: description is missing`);
    let url = null;
    try { url = new URL(problem.leetcodeUrl); } catch { /* reported below */ }
    if (!url || url.protocol !== 'https:' || !['leetcode.com', 'www.leetcode.com'].includes(url.hostname)) {
      errors.push(`${label}: leetcodeUrl is not a valid https://leetcode.com URL`);
    }
    if (!Array.isArray(problem.solutions) || problem.solutions.length === 0) {
      errors.push(`${label}: solutions must be a non-empty list`);
    } else {
      for (const solution of problem.solutions) {
        if (!LANGUAGES.has(solution.language)) errors.push(`${label}: solution language '${solution.language}' is not java or cpp`);
        if (!isNonEmptyString(solution.code)) errors.push(`${label}: ${solution.language} solution code is empty`);
      }
    }
    if (!Array.isArray(problem.sections) || problem.sections.length === 0) {
      errors.push(`${label}: sections must be a non-empty list`);
    } else {
      const sectionIds = new Set();
      for (const section of problem.sections) {
        if (!isNonEmptyString(section.id) || !isNonEmptyString(section.title) || !isNonEmptyString(section.content)) {
          errors.push(`${label}: every section needs a non-empty id, title and content`);
        }
        if (sectionIds.has(section.id)) errors.push(`${label}: duplicate section id '${section.id}'`);
        sectionIds.add(section.id);
      }
    }
    if (problem.annotationTarget !== undefined) {
      const target = problem.annotationTarget;
      if (!LANGUAGES.has(target.language) || !isNonEmptyString(target.codeSnippet)) {
        errors.push(`${label}: annotationTarget needs a language and codeSnippet`);
      }
    }
  }
  return errors;
}

if (process.argv.includes('--self-test')) {
  const broken = {
    'bad-entry': {
      slug: 'other-slug', number: 0, title: '', difficulty: 'Extreme', tags: [],
      description: '', leetcodeUrl: 'https://notleetcode.com/problems/x/', solutions: [], sections: [], annotationTarget: { language: 'python', codeSnippet: 'x' },
    },
  };
  const errors = validate(broken, { baseProblems: broken, dailyWalkthroughs: broken });
  const valid = { 'two-sum': { slug: 'two-sum', number: 1, title: 'Two Sum', difficulty: 'Easy', tags: ['Array'], description: 'Find two numbers.', leetcodeUrl: 'https://leetcode.com/problems/two-sum/', solutions: [{ language: 'java', code: 'class Solution {}' }], sections: [{ id: 'approach', title: 'Approach', content: 'Hash map.' }] } }; if (validate(valid, { baseProblems: valid, dailyWalkthroughs: {} }).length > 0) { console.error('Self-test failed: valid fixture reported errors'); process.exit(1); } if (!errors.some((error) => error.includes('duplicate slug'))) { console.error('Self-test failed: duplicate slug across sources was not reported'); process.exit(1); } if (errors.length < 5) {
    console.error(`Self-test failed: expected several errors, got ${errors.length}`);
    process.exit(1);
  }
  console.log(`Self-test passed: broken fixture reported ${errors.length} errors.`);
} else {
  const { problems, dailyWalkthroughs, dec23Walkthroughs, dec24Walkthroughs, dec25Walkthroughs, dec26Walkthroughs, dec27Walkthroughs, dec28Walkthroughs, dec29Walkthroughs, dec30Walkthroughs, baseProblems } = loadModule(join(root, 'lib', 'problems.ts'));
  const errors = validate(problems, { baseProblems, dailyWalkthroughs, dec23Walkthroughs, dec24Walkthroughs, dec25Walkthroughs, dec26Walkthroughs, dec27Walkthroughs, dec28Walkthroughs, dec29Walkthroughs, dec30Walkthroughs });
  if (errors.length > 0) {
    console.error(`Problems data is invalid (${errors.length} error(s)):`);
    for (const error of errors) console.error(`- ${error}`);
    process.exit(1);
  }
  console.log(`Problems data is valid: ${Object.keys(problems).length} problem(s) checked.`);
}
