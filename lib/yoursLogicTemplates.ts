import type { ProblemData } from './problems';
import { getLogicTemplate, type LogicTemplate } from './logicMode';

const IMPORTS = 'import java.util.*;\n\n';
const UNPARSEABLE = Symbol('unparseable');
type Literal = null | boolean | number | string | Literal[];

interface MethodParam {
  name: string;
  type: string;
}

interface MethodInfo {
  returnType: string;
  name: string;
  params: MethodParam[];
  match: RegExpExecArray;
}

interface TestCase {
  input: Record<string, Literal>;
  expected: Literal;
  label: string;
}

function decodeHtml(value: string): string {
  return value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)));
}

function plainText(html: string): string {
  return decodeHtml(
    html
      .replace(/<br\s*\/?\s*>/gi, '\n')
      .replace(/<\/(?:p|li|div|pre|h\d)>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  ).replace(/\r/g, '').trim();
}

function splitTopLevel(value: string, separator = ','): string[] {
  const parts: string[] = [];
  let start = 0;
  let square = 0;
  let round = 0;
  let curly = 0;
  let angle = 0;
  let quote = '';
  let escaped = false;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '[') square++;
    else if (ch === ']') square--;
    else if (ch === '(') round++;
    else if (ch === ')') round--;
    else if (ch === '{') curly++;
    else if (ch === '}') curly--;
    else if (ch === '<') angle++;
    else if (ch === '>') angle--;
    else if (ch === separator && square === 0 && round === 0 && curly === 0 && angle === 0) {
      parts.push(value.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(value.slice(start).trim());
  return parts.filter(Boolean);
}

function parseLiteral(raw: string): Literal | typeof UNPARSEABLE {
  const text = raw.trim().replace(/;$/, '').trim();
  if (text === 'null') return null;
  if (text === 'true') return true;
  if (text === 'false') return false;
  if (/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) {
    const n = Number(text);
    return Number.isFinite(n) ? n : UNPARSEABLE;
  }
  if (text.startsWith('[') && text.endsWith(']')) {
    const inner = text.slice(1, -1).trim();
    if (!inner) return [];
    const values = splitTopLevel(inner).map(parseLiteral);
    return values.some((v) => v === UNPARSEABLE) ? UNPARSEABLE : (values as Literal[]);
  }
  if (text.startsWith('"') && text.endsWith('"')) {
    try {
      return JSON.parse(text) as string;
    } catch {
      return UNPARSEABLE;
    }
  }
  if (text.startsWith("'") && text.endsWith("'")) {
    const body = text.slice(1, -1);
    return body.replace(/\\(['"\\])/g, '$1').replace(/\\n/g, '\n').replace(/\\t/g, '\t');
  }
  return UNPARSEABLE;
}

function parseAssignments(text: string): Record<string, Literal> | null {
  const normalized = text.replace(/[\n\r]+/g, ' ').trim();
  const firstLine = normalized.split('\n', 1)[0].trim();
  if (firstLine.startsWith('[') && firstLine.endsWith(']')) {
    const single = parseLiteral(firstLine);
    return single === UNPARSEABLE ? null : { __single: single };
  }
  const out: Record<string, Literal> = {};
  for (const part of splitTopLevel(normalized)) {
    const match = part.match(/^([A-Za-z_$][\w$]*)\s*=\s*([\s\S]+)$/);
    if (!match) return null;
    const value = parseLiteral(match[2]);
    if (value === UNPARSEABLE) return null;
    out[match[1]] = value;
  }
  return Object.keys(out).length ? out : null;
}

function collectExamples(problem: ProblemData): TestCase[] {
  const html = problem.sections.find((section) => section.id === 'problem')?.content ?? '';
  const blocks = [...html.matchAll(/<(?:div|pre)\b[^>]*>([\s\S]*?)<\/(?:div|pre)>/gi)];
  const cases: TestCase[] = [];
  blocks.forEach((match, index) => {
    const text = plainText(match[1]);
    const inputMatch = text.match(/\bInput:\s*([\s\S]*?)(?=\bOutput:\s*)/i);
    const outputMatch = text.match(/\bOutput:\s*([\s\S]*?)(?=\bExplanation:\s*|$)/i);
    if (inputMatch && outputMatch) {
      const input = parseAssignments(inputMatch[1]);
      const expected = parseLiteral(outputMatch[1].trim());
      if (!input || expected === UNPARSEABLE) return;
      cases.push({ input, expected, label: `Example ${index + 1}` });
      return;
    }
    const arrowCases = [...text.matchAll(/([A-Za-z_$][\w$]*\s*=\s*[^,]+(?:,\s*[A-Za-z_$][\w$]*\s*=\s*[^→]+)?)\s*→\s*([^\n]+)/g)];
    for (let arrowIndex = 0; arrowIndex < arrowCases.length; arrowIndex++) {
      const input = parseAssignments(arrowCases[arrowIndex][1]);
      const expected = parseLiteral(arrowCases[arrowIndex][2].trim());
      if (input && expected !== UNPARSEABLE) cases.push({ input, expected, label: `Example ${arrowIndex + 1}` });
    }
  });
  return cases;
}

function parseParams(text: string): MethodParam[] | null {
  if (!text.trim()) return [];
  const params: MethodParam[] = [];
  for (const part of splitTopLevel(text)) {
    const match = part.trim().match(/^(?:final\s+)?([A-Za-z_$][\w$]*(?:\s*<[^;]+>)?(?:\s*\[\s*\])*)\s+([A-Za-z_$][\w$]*)$/);
    if (!match) return null;
    params.push({ type: match[1].replace(/\s+/g, ''), name: match[2] });
  }
  return params;
}

function findEntryMethod(source: string): MethodInfo | null {
  const methodPattern = /\bpublic\s+(?:static\s+)?([A-Za-z_$][\w$]*(?:\s*<[^;{}]+>)?(?:\s*\[\s*\])*)\s+([A-Za-z_$][\w$]*(?:\s*\[\s*\])*)\s*\(([^)]*)\)\s*\{/g;
  const match = methodPattern.exec(source);
  if (!match) return null;
  const params = parseParams(match[3]);
  if (!params) return null;
  return {
    returnType: match[1].replace(/\s+/g, ''),
    name: match[2],
    params,
    match,
  };
}

function matchingBrace(source: string, open: number): number {
  let depth = 0;
  let quote = '';
  let escaped = false;
  let lineComment = false;
  let blockComment = false;
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];
    if (lineComment) {
      if (ch === '\n') lineComment = false;
      continue;
    }
    if (blockComment) {
      if (ch === '*' && next === '/') {
        blockComment = false;
        i++;
      }
      continue;
    }
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '/' && next === '/') {
      lineComment = true;
      i++;
    } else if (ch === '/' && next === '*') {
      blockComment = true;
      i++;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return i;
  }
  return -1;
}

function extractClass(source: string): string | null {
  const match = source.match(/\b(?:public\s+)?class\s+Solution\b[^\{]*\{/);
  if (!match || match.index === undefined) return null;
  const open = match.index + match[0].lastIndexOf('{');
  const close = matchingBrace(source, open);
  if (close < 0) return null;
  return source.slice(match.index, close + 1).replace(/^\s*public\s+class\s+Solution/, 'class Solution');
}

function blankEntryMethod(classSource: string, methodName: string): string | null {
  const method = findEntryMethod(classSource);
  if (!method || method.name !== methodName) return null;
  return `class Solution {\n    ${method.match[0]}\n        // Write only this method's logic. intCP supplies the fixed test harness.\n        throw new UnsupportedOperationException("Write your logic");\n    }\n}`;
}

function javaString(value: string): string {
  return JSON.stringify(value).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

function toJavaLiteral(value: Literal, type: string): string | null {
  const cleanType = type.replace(/\s+/g, '');
  if (value === null) return cleanType.endsWith('[]') || cleanType.startsWith('List<') || cleanType === 'ListNode' || cleanType === 'TreeNode' ? 'null' : null;
  if (cleanType === 'String') return typeof value === 'string' ? javaString(value) : null;
  if (cleanType === 'char') return typeof value === 'string' && value.length === 1 ? `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'` : null;
  if (cleanType === 'boolean') return typeof value === 'boolean' ? String(value) : null;
  if (/^(byte|short|int|long|float|double|Integer|Long|Double)$/.test(cleanType)) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    return cleanType === 'long' || cleanType === 'Long' ? `${Math.trunc(value)}L` : String(value);
  }
  if (cleanType === 'ListNode') {
    if (!Array.isArray(value) || value.some((item) => typeof item !== 'number' || !Number.isInteger(item))) return null;
    return `buildList(new int[]{${value.join(',')}})`;
  }
  if (cleanType === 'TreeNode') {
    if (!Array.isArray(value) || value.some((item) => item !== null && (typeof item !== 'number' || !Number.isInteger(item)))) return null;
    return `buildTree(new Integer[]{${value.map((item) => item === null ? 'null' : String(item)).join(',')}})`;
  }
  if (cleanType.endsWith('[]')) {
    if (!Array.isArray(value)) return null;
    const innerType = cleanType.slice(0, -2);
    const values = value.map((item) => toJavaLiteral(item, innerType));
    if (values.some((item) => item === null)) return null;
    return `new ${innerType}[]{${values.join(',')}}`;
  }
  if (cleanType.startsWith('List<') && cleanType.endsWith('>')) {
    if (!Array.isArray(value)) return null;
    const innerType = cleanType.slice(5, -1);
    const values = value.map((item) => toJavaLiteral(item, innerType));
    if (values.some((item) => item === null)) return null;
    return `new ArrayList<${innerType}>(Arrays.asList(${values.join(',')}))`;
  }
  return null;
}

function inputJavaValue(param: MethodParam, input: Record<string, Literal>): string | null {
  const value = input[param.name] ?? input.__single;
  if (value === undefined) return null;
  if (param.type === 'ListNode' && input.pos !== undefined && Array.isArray(value)) {
    if (value.some((item) => typeof item !== 'number' || !Number.isInteger(item)) || typeof input.pos !== 'number' || !Number.isInteger(input.pos)) return null;
    return `buildList(new int[]{${value.join(',')}}, ${input.pos})`;
  }
  return toJavaLiteral(value, param.type);
}

function formatHelpers(needsListNode: boolean, needsTreeNode: boolean): string {
  const listNode = needsListNode ? `
    static ListNode buildList(int[] values) { return buildList(values, -1); }
    static ListNode buildList(int[] values, int pos) {
        ListNode dummy = new ListNode(0); ListNode tail = dummy; ListNode cycle = null;
        for (int i = 0; i < values.length; i++) { tail.next = new ListNode(values[i]); tail = tail.next; if (i == pos) cycle = tail; }
        if (pos >= 0 && tail != dummy) tail.next = cycle;
        return dummy.next;
    }
    static String listNodeText(ListNode head) {
        StringBuilder out = new StringBuilder("["); java.util.IdentityHashMap<ListNode, Boolean> seen = new java.util.IdentityHashMap<>();
        for (ListNode node = head; node != null && seen.size() < 10000; node = node.next) {
            if (seen.containsKey(node)) { if (out.length() > 1) out.append(','); out.append("cycle"); break; }
            seen.put(node, true); if (out.length() > 1) out.append(','); out.append(node.val);
        }
        return out.append(']').toString();
    }` : '';
  const treeNode = needsTreeNode ? `
    static TreeNode buildTree(Integer[] values) {
        if (values.length == 0 || values[0] == null) return null;
        TreeNode root = new TreeNode(values[0]); java.util.ArrayDeque<TreeNode> queue = new java.util.ArrayDeque<>(); queue.add(root);
        int i = 1;
        while (!queue.isEmpty() && i < values.length) {
            TreeNode node = queue.remove();
            if (i < values.length && values[i] != null) { node.left = new TreeNode(values[i]); queue.add(node.left); } i++;
            if (i < values.length && values[i] != null) { node.right = new TreeNode(values[i]); queue.add(node.right); } i++;
        }
        return root;
    }
    static String treeNodeText(TreeNode root) {
        if (root == null) return "[]";
        java.util.ArrayList<TreeNode> queue = new java.util.ArrayList<>(); queue.add(root); StringBuilder out = new StringBuilder("[");
        for (int i = 0; i < queue.size() && i < 10000; i++) { TreeNode node = queue.get(i); if (i > 0) out.append(','); if (node == null) out.append("null"); else { out.append(node.val); queue.add(node.left); queue.add(node.right); } }
        while (out.length() >= 5 && out.substring(out.length() - 5).equals(",null")) out.setLength(out.length() - 5);
        return out.append(']').toString();
    }` : '';
  return `${listNode}${treeNode}
    static String quote(String s) { return "\\\"" + s.replace("\\\\", "\\\\\\\\").replace("\\\"", "\\\\\\\"").replace("\\n", "\\\\n").replace("\\r", "\\\\r") + "\\\""; }
    static String format(Object value) {
        if (value == null) return "null";
        if (value instanceof String) return quote((String)value);
        if (value instanceof Character) return quote(String.valueOf(value));
        ${needsListNode ? 'if (value instanceof ListNode) return listNodeText((ListNode)value);' : ''}
        ${needsTreeNode ? 'if (value instanceof TreeNode) return treeNodeText((TreeNode)value);' : ''}
        if (value instanceof Iterable<?>) { StringBuilder out = new StringBuilder("["); for (Object item : (Iterable<?>)value) { if (out.length() > 1) out.append(','); out.append(format(item)); } return out.append(']').toString(); }
        if (value.getClass().isArray()) { StringBuilder out = new StringBuilder("["); int n = java.lang.reflect.Array.getLength(value); for (int i = 0; i < n; i++) { if (i > 0) out.append(','); out.append(format(java.lang.reflect.Array.get(value, i))); } return out.append(']').toString(); }
        return String.valueOf(value);
    }
    static boolean same(Object a, Object b) {
        if (a == b) return true; if (a == null || b == null) return false;
        if (a instanceof Number && b instanceof Number) return Math.abs(((Number)a).doubleValue() - ((Number)b).doubleValue()) <= 0.000001;
        if (${needsListNode ? '(a instanceof ListNode || b instanceof ListNode)' : 'false'} || ${needsTreeNode ? '(a instanceof TreeNode || b instanceof TreeNode)' : 'false'}) return format(a).equals(format(b));
        if (a.getClass().isArray() && b.getClass().isArray()) { int n = java.lang.reflect.Array.getLength(a); if (n != java.lang.reflect.Array.getLength(b)) return false; for (int i=0;i<n;i++) if(!same(java.lang.reflect.Array.get(a,i),java.lang.reflect.Array.get(b,i))) return false; return true; }
        if (a instanceof Iterable<?> && b instanceof Iterable<?>) { java.util.Iterator<?> x=((Iterable<?>)a).iterator(), y=((Iterable<?>)b).iterator(); while(x.hasNext() && y.hasNext()) if(!same(x.next(),y.next())) return false; return !x.hasNext() && !y.hasNext(); }
        return a.equals(b);
    }`;
}

function buildGenericTemplate(problem: ProblemData): LogicTemplate | null {
  if (problem.slug === 'tallest-triangle-you-can-build') return null;
  const javaCode = problem.solutions.find((solution) => solution.language === 'java')?.code;
  if (!javaCode || /\bclass\s+Solution\s+extends\s+/.test(javaCode)) return null;
  const method = findEntryMethod(javaCode);
  const classSource = extractClass(javaCode);
  if (!method || !classSource || method.returnType === 'void' && method.params.length === 0) return null;
  if (method.returnType.startsWith('Node') || method.returnType.startsWith('My')) return null;
  if (method.params.some((param) => /\bNode\b|My[A-Z]/.test(param.type))) return null;
  const testCases = collectExamples(problem);
  if (testCases.length === 0 || testCases.length > 8) return null;

  const usableCases: { source: string; expected: Literal; label: string; input: Record<string, Literal> }[] = [];
  for (const test of testCases) {
    if (method.params.length > 1 && method.params.filter((p) => p.type === 'ListNode').length > 1) continue;
    const args = method.params.map((param) => inputJavaValue(param, test.input));
    if (args.some((value) => value === null)) continue;
    let actualExpr: string;
    let expectedType = method.returnType;
    if (method.returnType === 'void') {
      const first = method.params[0];
      const value = test.input[first.name] ?? test.input.__single;
      if (value === undefined) continue;
      const localNames = method.params.map((param) => `arg_${param.name}`);
      const declarations = method.params.map((param, index) => `${param.type} ${localNames[index]} = ${args[index]};`);
      actualExpr = `${declarations.join(' ')} s.${method.name}(${localNames.join(', ')}); Object actual = ${localNames[0]};`;
      expectedType = first.type;
    } else {
      actualExpr = `Object actual = s.${method.name}(${args.join(', ')});`;
    }
    const expected = toJavaLiteral(test.expected, expectedType);
    if (expected === null) continue;
    usableCases.push({
      source: `${actualExpr}\n            Object expected = ${expected};\n            boolean passed = same(actual, expected);\n            System.out.println(passed ? "PASS" : "FAIL ${test.label}: expected " + format(expected) + " but got " + format(actual));`,
      expected: test.expected,
      label: test.label,
      input: test.input,
    });
  }
  if (usableCases.length === 0) return null;

  const needsListNode = method.params.some((p) => p.type === 'ListNode') || method.returnType === 'ListNode';
  const needsTreeNode = method.params.some((p) => p.type === 'TreeNode') || method.returnType === 'TreeNode';
  const blank = blankEntryMethod(classSource, method.name);
  if (!blank) return null;
  const solution = blank.trim();
  const helperClasses = `${needsListNode ? '\nclass ListNode { int val; ListNode next; ListNode() {} ListNode(int val) { this.val = val; } ListNode(int val, ListNode next) { this.val = val; this.next = next; } }' : ''}${needsTreeNode ? '\nclass TreeNode { int val; TreeNode left; TreeNode right; TreeNode() {} TreeNode(int val) { this.val = val; } TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; } }' : ''}`;
  const harness = `\n\nclass Main {\n    public static void main(String[] args) {\n        Solution s = new Solution();\n${usableCases.map((test) => `        {\n            ${test.source.split('\n').join('\n            ')}\n        }`).join('\n')}\n    }\n${formatHelpers(needsListNode, needsTreeNode)}\n}\n${helperClasses}`;
  return {
    slug: problem.slug,
    title: `${problem.title} · Logic practice`,
    instructions: `Implement ${method.name} in the Solution class. intCP runs the ${usableCases.length} compatible example test${usableCases.length === 1 ? '' : 's'} shown below; your run is saved to Yours only when every included test passes.`,
    prefix: IMPORTS,
    starter: solution,
    suffix: harness,
    expectedLines: usableCases.map(() => 'PASS'),
    testCases: usableCases.map((test) => ({
      label: test.label,
      input: JSON.stringify(test.input),
      expected: JSON.stringify(test.expected),
    })),
  };
}

function blankStaticTemplate(template: LogicTemplate): LogicTemplate | null {
  const classSource = extractClass(template.starter);
  if (!classSource) return null;
  const method = findEntryMethod(template.starter);
  if (!method) return null;
  const blank = blankEntryMethod(classSource, method.name);
  if (!blank) return null;
  return { ...template, title: template.title.replace(/^Try the logic:/, 'Logic practice:'), starter: blank };
}

/**
 * Build a no-solution starter and a fixed, visible Java harness for Yours.
 * Only conservative Java signatures and fully parsed examples are supported;
 * unsupported cases stay in logic mode but cannot silently fall back to the
 * full-code editor or record a run as accepted.
 */
export function buildYoursLogicTemplate(problem: ProblemData): LogicTemplate | null {
  const known = getLogicTemplate(problem.slug);
  if (known) return blankStaticTemplate(known);
  return buildGenericTemplate(problem);
}
