/*
 * Studio ( /studio ) — restricted scene-code parsing + trace builders.
 *
 * The editor accepts ONLY plain assignments (`nums = [2, 7, 11]`,
 * `target = 9`, `speed = 1`, `k = 3`, `ops = ["push 4", "pop"]`).
 * Nothing is eval'd: values are parsed with strict regular expressions,
 * range-checked, and turned into a deterministic step trace that the
 * client-side SVG renderer draws. Invalid input raises a plain-text
 * error the page shows verbatim — it never runs, fetches, or hangs.
 */

export type StudioTemplateId =
  | 'two-pointers'
  | 'binary-search'
  | 'sliding-window'
  | 'stack';

export interface StudioPointer {
  label: string;
  index: number;
  color: string;
}

export interface StudioStep {
  caption: string;
  readout: string;
  highlights: number[];
  pointers: StudioPointer[];
  eliminated: number[];
  windowRange: [number, number] | null;
  found: number[];
  /** Stack templates only: stack contents after this step (bottom first). */
  stack: number[] | null;
}

export interface StudioConfig {
  templateId: StudioTemplateId;
  title: string;
  nums: number[];
  target: number | null;
  k: number | null;
  ops: string[];
  speed: number;
}

export interface StudioTrace {
  steps: StudioStep[];
  introCaption: string;
  answer: string;
}

/** Scene timeline (seconds, before playback-rate scaling). */
export const INTRO_DURATION = 1.4;
export const STEP_DURATION = 1.7;
export const OUTRO_DURATION = 1.8;

export function studioDuration(trace: StudioTrace): number {
  return INTRO_DURATION + trace.steps.length * STEP_DURATION + OUTRO_DURATION;
}

export interface StudioTemplate {
  id: StudioTemplateId;
  name: string;
  title: string;
  blurb: string;
  defaultCode: string;
  fields: { key: string; hint: string }[];
}

export const STUDIO_TEMPLATES: StudioTemplate[] = [
  {
    id: 'two-pointers',
    name: 'Two Pointers',
    title: 'Two Pointers — Pair Sum',
    blurb: 'L walks right on small sums, R walks left on big sums.',
    defaultCode: `# Two Pointers — Pair Sum
# sorted array; find two numbers that add to target
nums = [2, 7, 11, 15]
target = 9
speed = 1`,
    fields: [
      { key: 'nums', hint: 'sorted numbers, 2 to 10 of them' },
      { key: 'target', hint: 'the pair sum to find' },
      { key: 'speed', hint: '0.25 to 3 — playback speed' },
    ],
  },
  {
    id: 'binary-search',
    name: 'Binary Search',
    title: 'Binary Search',
    blurb: 'Every guess halves the part of the array still alive.',
    defaultCode: `# Binary Search
nums = [3, 8, 12, 19, 27, 34, 42]
target = 19
speed = 1`,
    fields: [
      { key: 'nums', hint: 'strictly increasing, 2 to 10 numbers' },
      { key: 'target', hint: 'the value to find' },
      { key: 'speed', hint: '0.25 to 3 — playback speed' },
    ],
  },
  {
    id: 'sliding-window',
    name: 'Sliding Window',
    title: 'Sliding Window — Max Sum',
    blurb: 'One fixed-size window slides along, adding and dropping.',
    defaultCode: `# Sliding Window — best sum of k in a row
nums = [4, 2, 1, 6, 3, 5]
k = 3
speed = 1`,
    fields: [
      { key: 'nums', hint: '2 to 10 numbers' },
      { key: 'k', hint: 'window size, 1 to len(nums)' },
      { key: 'speed', hint: '0.25 to 3 — playback speed' },
    ],
  },
  {
    id: 'stack',
    name: 'Stack',
    title: 'Stack — Push and Pop',
    blurb: 'Last in, first out: only the top can leave.',
    defaultCode: `# Stack — push and pop
ops = ["push 4", "push 7", "pop", "push 2"]
speed = 1`,
    fields: [
      { key: 'ops', hint: '"push 4" or "pop", up to 12 steps' },
      { key: 'speed', hint: '0.25 to 3 — playback speed' },
    ],
  },
];

export function getStudioTemplate(id: StudioTemplateId): StudioTemplate {
  return STUDIO_TEMPLATES.find((t) => t.id === id) ?? STUDIO_TEMPLATES[0];
}

class StudioParseError extends Error {}

function fail(message: string): never {
  throw new StudioParseError(message);
}

interface Assignment {
  raw: string;
  line: number;
}

function readAssignments(code: string): Map<string, Assignment> {
  if (code.length > 4000) {
    fail('Scene code is too long — keep it under 4000 characters.');
  }
  const lines = code.split('\n');
  if (lines.length > 60) fail('Scene code is too long — 60 lines max.');
  const map = new Map<string, Assignment>();
  lines.forEach((rawLine, i) => {
    const lineNo = i + 1;
    const withoutComment = rawLine.split('#')[0];
    const line = withoutComment.trim();
    if (!line) return;
    const match = line.match(/^([a-z_]+)\s*=\s*(.+)$/);
    if (!match) {
      fail(
        `Line ${lineNo}: use plain assignments like nums = [2, 7, 11] or target = 9.`,
      );
    }
    const key = match[1];
    if (map.has(key)) fail(`Line ${lineNo}: ${key} is set twice — keep one ${key} line.`);
    map.set(key, { raw: match[2].trim(), line: lineNo });
  });
  return map;
}

function checkKeys(
  map: Map<string, Assignment>,
  template: StudioTemplate,
): void {
  const allowed = new Set(template.fields.map((f) => f.key));
  for (const [key, entry] of map) {
    if (!allowed.has(key)) {
      fail(
        `Line ${entry.line}: unknown setting "${key}". This template uses: ${[...allowed].join(', ')}.`,
      );
    }
  }
}

function parseNumberList(entry: Assignment, key: string): number[] {
  const raw = entry.raw;
  if (!/^\[\s*(-?\d+\s*(,\s*-?\d+\s*)*)?\]$/.test(raw)) {
    fail(`Line ${entry.line}: ${key} must look like [2, 7, 11] — whole numbers, comma separated.`);
  }
  const inner = raw.slice(1, -1).trim();
  if (!inner) return [];
  return inner.split(',').map((part) => Number.parseInt(part.trim(), 10));
}

function parseIntValue(entry: Assignment, key: string): number {
  if (!/^-?\d+$/.test(entry.raw)) {
    fail(`Line ${entry.line}: ${key} must be a whole number like ${key} = 9.`);
  }
  return Number.parseInt(entry.raw, 10);
}

function parseSpeed(map: Map<string, Assignment>): number {
  const entry = map.get('speed');
  if (!entry) return 1;
  if (!/^\d+(?:\.\d+)?$/.test(entry.raw)) {
    fail(`Line ${entry.line}: speed must be a number like speed = 1.5.`);
  }
  const speed = Number.parseFloat(entry.raw);
  if (speed < 0.25 || speed > 3) {
    fail(`Line ${entry.line}: speed must be between 0.25 and 3.`);
  }
  return speed;
}

function parseOps(entry: Assignment): string[] {
  const raw = entry.raw;
  if (!/^\[\s*("(?:[^"]*)"\s*(,\s*"[^"]*"\s*)*)?\]$/.test(raw)) {
    fail(`Line ${entry.line}: ops must look like ["push 4", "pop"] — quoted steps, comma separated.`);
  }
  const ops = [...raw.matchAll(/"([^"]*)"/g)].map((m) => m[1].trim());
  if (ops.length === 0) fail(`Line ${entry.line}: ops needs at least one step like "push 4".`);
  if (ops.length > 12) fail(`Line ${entry.line}: ops has ${ops.length} steps — keep it to 12 or fewer.`);
  ops.forEach((op, i) => {
    if (op === 'pop') return;
    if (/^push\s+-?\d+$/.test(op)) {
      const value = Number.parseInt(op.split(/\s+/)[1], 10);
      if (value < -999 || value > 999) {
        fail(`ops step ${i + 1}: ${value} is off the stage — keep pushed numbers between -999 and 999.`);
      }
      return;
    }
    fail(`ops step ${i + 1}: use "push 4" or "pop" — got "${op}".`);
  });
  return ops;
}

function readNums(map: Map<string, Assignment>): number[] {
  const entry = map.get('nums');
  if (!entry) fail('Missing nums — add a line like nums = [2, 7, 11].');
  const nums = parseNumberList(entry, 'nums');
  if (nums.length < 2 || nums.length > 10) {
    fail(`Line ${entry.line}: nums needs 2 to 10 numbers — got ${nums.length}. Boxes must fit the stage.`);
  }
  for (const value of nums) {
    if (value < -999 || value > 999) {
      fail(`Line ${entry.line}: ${value} is off the stage — keep numbers between -999 and 999.`);
    }
  }
  return nums;
}

function checkSorted(nums: number[], strict: boolean, what: string): void {
  for (let i = 1; i < nums.length; i++) {
    const bad = strict ? nums[i] <= nums[i - 1] : nums[i] < nums[i - 1];
    if (bad) fail(`${what} — nums must be ${strict ? 'strictly ' : ''}sorted ascending: ${nums.join(', ')} is not.`);
  }
}

export type StudioParseResult =
  | { ok: true; config: StudioConfig; trace: StudioTrace }
  | { ok: false; error: string };

export function parseStudioCode(templateId: StudioTemplateId, code: string): StudioParseResult {
  const template = getStudioTemplate(templateId);
  try {
    const map = readAssignments(code);
    checkKeys(map, template);
    const speed = parseSpeed(map);
    let config: StudioConfig;
    if (templateId === 'stack') {
      const entry = map.get('ops');
      if (!entry) fail('Missing ops — add a line like ops = ["push 4", "pop"].');
      const ops = parseOps(entry);
      let depth = 0;
      ops.forEach((op, i) => {
        if (op === 'pop') {
          if (depth === 0) fail(`ops step ${i + 1}: pop needs something on the stack — push first.`);
          depth--;
        } else {
          depth++;
        }
      });
      config = {
        templateId,
        title: template.title,
        nums: [],
        target: null,
        k: null,
        ops,
        speed,
      };
    } else {
      const nums = readNums(map);
      let target: number | null = null;
      let k: number | null = null;
      if (templateId === 'two-pointers' || templateId === 'binary-search') {
        const entry = map.get('target');
        if (!entry) fail('Missing target — add a line like target = 9.');
        target = parseIntValue(entry, 'target');
        if (target < -9999 || target > 9999) fail(`Line ${entry.line}: target must be between -9999 and 9999.`);
      }
      if (templateId === 'sliding-window') {
        const entry = map.get('k');
        if (!entry) fail('Missing k — add a line like k = 3 (window size).');
        k = parseIntValue(entry, 'k');
        if (k < 1 || k > nums.length) {
          fail(`Line ${entry.line}: k = ${k} does not fit — window size must be 1 to ${nums.length}.`);
        }
      }
      if (templateId === 'two-pointers') checkSorted(nums, false, 'Two pointers needs a sorted array');
      if (templateId === 'binary-search') checkSorted(nums, true, 'Binary search needs a sorted array');
      config = { templateId, title: template.title, nums, target, k, ops: [], speed };
    }
    return { ok: true, config, trace: buildStudioTrace(config) };
  } catch (error) {
    if (error instanceof StudioParseError) return { ok: false, error: error.message };
    return { ok: false, error: 'That scene code could not be read — check the lines match the examples.' };
  }
}

function baseStep(partial: Partial<StudioStep>): StudioStep {
  return {
    caption: '',
    readout: '',
    highlights: [],
    pointers: [],
    eliminated: [],
    windowRange: null,
    found: [],
    stack: null,
    ...partial,
  };
}

function traceTwoPointers(config: StudioConfig): StudioTrace {
  const { nums } = config;
  const target = config.target ?? 0;
  const steps: StudioStep[] = [];
  let left = 0;
  let right = nums.length - 1;
  let answer = '';
  while (left < right) {
    const sum = nums[left] + nums[right];
    const pointers = [
      { label: 'L', index: left, color: '#7cc4ff' },
      { label: 'R', index: right, color: '#f7e94a' },
    ];
    if (sum === target) {
      steps.push(
        baseStep({
          caption: `${nums[left]} + ${nums[right]} = ${sum} — that is the target.`,
          readout: `sum = ${nums[left]} + ${nums[right]} = ${sum}`,
          highlights: [left, right],
          pointers,
          found: [left, right],
        }),
      );
      answer = `Pair found: ${nums[left]} + ${nums[right]} = ${target}`;
      break;
    }
    if (sum < target) {
      steps.push(
        baseStep({
          caption: `${nums[left]} + ${nums[right]} = ${sum} — too small, move L in.`,
          readout: `sum = ${nums[left]} + ${nums[right]} = ${sum} < ${target}`,
          highlights: [left, right],
          pointers,
        }),
      );
      left++;
    } else {
      steps.push(
        baseStep({
          caption: `${nums[left]} + ${nums[right]} = ${sum} — too big, move R in.`,
          readout: `sum = ${nums[left]} + ${nums[right]} = ${sum} > ${target}`,
          highlights: [left, right],
          pointers,
        }),
      );
      right--;
    }
    if (steps.length > 30) break;
  }
  if (!answer) {
    answer = `No pair sums to ${target}`;
    steps.push(
      baseStep({
        caption: `L and R met — no pair adds up to ${target}.`,
        readout: `target = ${target}`,
        pointers:
          left < nums.length
            ? [{ label: 'L', index: Math.min(left, nums.length - 1), color: '#7cc4ff' }]
            : [],
      }),
    );
  }
  return {
    steps,
    introCaption: 'L starts left, R starts right. Watch the sum walk to the target.',
    answer,
  };
}

function traceBinarySearch(config: StudioConfig): StudioTrace {
  const { nums } = config;
  const target = config.target ?? 0;
  const steps: StudioStep[] = [];
  let lo = 0;
  let hi = nums.length - 1;
  let answer = '';
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const eliminated: number[] = [];
    for (let i = 0; i < nums.length; i++) if (i < lo || i > hi) eliminated.push(i);
    const pointers = [
      { label: 'lo', index: lo, color: '#7cc4ff' },
      { label: 'hi', index: hi, color: '#ff7a7a' },
      { label: 'mid', index: mid, color: '#f7e94a' },
    ];
    const readout = `lo = ${lo} · hi = ${hi} · mid = ${mid}`;
    if (nums[mid] === target) {
      steps.push(
        baseStep({
          caption: `mid is ${nums[mid]} — that is the target.`,
          readout,
          highlights: [mid],
          pointers,
          eliminated,
          found: [mid],
        }),
      );
      answer = `Found ${target} at index ${mid}`;
      break;
    }
    if (nums[mid] < target) {
      steps.push(
        baseStep({
          caption: `${nums[mid]} is too small — search the right half.`,
          readout,
          highlights: [mid],
          pointers,
          eliminated,
        }),
      );
      lo = mid + 1;
    } else {
      steps.push(
        baseStep({
          caption: `${nums[mid]} is too big — search the left half.`,
          readout,
          highlights: [mid],
          pointers,
          eliminated,
        }),
      );
      hi = mid - 1;
    }
    if (steps.length > 30) break;
  }
  if (!answer) {
    answer = `${target} is not in the array`;
    steps.push(
      baseStep({
        caption: `lo passed hi — ${target} is not in the array.`,
        readout: `target = ${target}`,
        eliminated: nums.map((_, i) => i),
      }),
    );
  }
  return {
    steps,
    introCaption: 'Guess the middle. Too small goes right, too big goes left.',
    answer,
  };
}

function traceSlidingWindow(config: StudioConfig): StudioTrace {
  const { nums } = config;
  const k = config.k ?? 1;
  const steps: StudioStep[] = [];
  let best = Number.NEGATIVE_INFINITY;
  for (let start = 0; start + k <= nums.length; start++) {
    const window = nums.slice(start, start + k);
    const sum = window.reduce((acc, v) => acc + v, 0);
    if (sum > best) {
      best = sum;
    }
    steps.push(
      baseStep({
        caption:
          start === 0
            ? `Window takes the first ${k} numbers — sum ${sum}.`
            : `Slide right: drop ${nums[start - 1]}, add ${nums[start + k - 1]} — sum ${sum}.`,
        readout: `sum = ${sum} · best so far = ${best}`,
        highlights: window.map((_, i) => start + i),
        windowRange: [start, start + k - 1],
      }),
    );
  }
  return {
    steps,
    introCaption: `Slide a window of ${k} along the array and keep the biggest sum.`,
    answer: `Maximum sum = ${best}`,
  };
}

function traceStack(config: StudioConfig): StudioTrace {
  const steps: StudioStep[] = [];
  const stack: number[] = [];
  steps.push(
    baseStep({
      caption: 'Start with an empty stack.',
      readout: 'size = 0',
      stack: [],
    }),
  );
  for (const op of config.ops) {
    if (op === 'pop') {
      const value = stack.pop() as number;
      steps.push(
        baseStep({
          caption: `pop removes ${value} from the top.`,
          readout: `size = ${stack.length}${stack.length ? ` · top = ${stack[stack.length - 1]}` : ' · empty'}`,
          stack: [...stack],
        }),
      );
    } else {
      const value = Number.parseInt(op.split(/\s+/)[1], 10);
      stack.push(value);
      steps.push(
        baseStep({
          caption: `push ${value} — now ${value} is on top.`,
          readout: `size = ${stack.length} · top = ${value}`,
          stack: [...stack],
        }),
      );
    }
  }
  const answer = stack.length
    ? `Stack top = ${stack[stack.length - 1]} (size ${stack.length})`
    : 'Stack is empty';
  return {
    steps,
    introCaption: 'Boxes land on the stack. Only the top one can leave.',
    answer,
  };
}

export function buildStudioTrace(config: StudioConfig): StudioTrace {
  switch (config.templateId) {
    case 'two-pointers':
      return traceTwoPointers(config);
    case 'binary-search':
      return traceBinarySearch(config);
    case 'sliding-window':
      return traceSlidingWindow(config);
    case 'stack':
      return traceStack(config);
  }
}
