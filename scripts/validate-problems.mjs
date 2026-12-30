import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(root, 'lib', 'problems.ts'), 'utf8');

const DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);
const errors = [];
const warnings = [];

// Split the PROBLEMS array into one chunk per problem, keyed by its slug.
// The data file is hand-edited, so validate the source text directly
// instead of importing TypeScript (which pulls in walkthrough modules).
const slugPattern = /slug:\s*['"]([^'"]+)['"]/g;
const starts = [...source.matchAll(slugPattern)];
if (starts.length === 0) {
  console.error('No problems found in lib/problems.ts');
  process.exit(1);
}

const seenSlugs = new Map();
const seenNumbers = new Map();

function field(chunk, name) {
  const match = chunk.match(new RegExp(`${name}:\\s*['"]([^'"]*)['"]`));
  return match ? match[1] : null;
}

starts.forEach((start, index) => {
  const slug = start[1];
  const chunk = source.slice(start.index, starts[index + 1]?.index ?? source.length);
  const label = slug || `problem #${index + 1}`;

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    errors.push(`${label}: slug is not lowercase kebab-case`);
  }
  if (seenSlugs.has(slug)) errors.push(`${label}: duplicate slug`);
  seenSlugs.set(slug, true);

  const numberMatch = chunk.match(/number:\s*(\d+)/);
  const number = numberMatch ? Number(numberMatch[1]) : null;
  if (number === null) {
    errors.push(`${label}: missing numeric "number"`);
  } else if (seenNumbers.has(number)) {
    errors.push(`${label}: duplicate number ${number} (also ${seenNumbers.get(number)})`);
  } else {
    seenNumbers.set(number, slug);
  }

  const difficulty = field(chunk, 'difficulty');
  if (!DIFFICULTIES.has(difficulty)) {
    errors.push(`${label}: difficulty must be Easy, Medium or Hard (got ${difficulty ?? 'none'})`);
  }

  const leetcodeUrl = field(chunk, 'leetcodeUrl');
  if (!leetcodeUrl || !/^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/?$/.test(leetcodeUrl)) {
    errors.push(`${label}: leetcodeUrl is missing or malformed (${leetcodeUrl ?? 'none'})`);
  }

  const solutions = [...chunk.matchAll(/language:\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
  if (solutions.length === 0) {
    errors.push(`${label}: no solutions listed`);
  } else if (!solutions.includes('Python') && !solutions.includes('Java')) {
    warnings.push(`${label}: solutions include neither Python nor Java (${solutions.join(', ')})`);
  }

  const sections = [...chunk.matchAll(/heading:\s*['"]/g)].length;
  if (sections === 0) warnings.push(`${label}: no explanation sections`);
});

for (const warning of warnings) console.warn(`warning: ${warning}`);
if (errors.length > 0) {
  for (const error of errors) console.error(`error: ${error}`);
  console.error(`\n${errors.length} problem(s) failed validation.`);
  process.exit(1);
}
console.log(`OK: ${starts.length} problems validated, ${warnings.length} warning(s).`);
