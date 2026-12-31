/*
 * Restricted Python-subset parser for /studio (part 1: expressions).
 * Tokenizer + recursive-descent expression parser producing a small
 * AST. No eval anywhere — the interpreter in studioEngine.ts walks
 * this AST with hard budgets. Errors are plain and line-numbered.
 */

export class StudioParseError extends Error {}

export function failAt(line: number, message: string): never {
  throw new StudioParseError(`Line ${line}: ${message}`);
}

/* ------------------------------ AST ------------------------------ */

export type Expr =
  | { t: 'num'; v: number; line: number }
  | { t: 'str'; v: string; line: number }
  | { t: 'lit'; v: boolean | null; line: number }
  | { t: 'name'; name: string; line: number }
  | { t: 'list'; items: Expr[]; line: number }
  | { t: 'tuple'; items: Expr[]; line: number }
  | { t: 'dict'; pairs: [Expr, Expr][]; line: number }
  | { t: 'attr'; obj: Expr; name: string; line: number }
  | {
      t: 'index';
      obj: Expr;
      index: Expr | null;
      slice: boolean;
      hi: Expr | null;
      line: number;
    }
  | { t: 'call'; fn: Expr; args: Expr[]; kwargs: [string, Expr][]; line: number }
  | { t: 'bin'; op: string; l: Expr; r: Expr; line: number }
  | { t: 'unary'; op: string; e: Expr; line: number }
  | { t: 'compare'; op: string; l: Expr; r: Expr; line: number }
  | { t: 'ifexp'; cond: Expr; then: Expr; alt: Expr; line: number };

export interface Param {
  name: string;
  default?: Expr;
}

export type Stmt =
  | { t: 'expr'; e: Expr; line: number }
  | { t: 'assign'; targets: Expr[]; value: Expr; line: number }
  | { t: 'augassign'; target: Expr; op: string; value: Expr; line: number }
  | { t: 'return'; values: Expr[]; line: number }
  | { t: 'if'; cond: Expr; body: Stmt[]; elifs: { cond: Expr; body: Stmt[] }[]; elseBody: Stmt[]; line: number }
  | { t: 'for'; target: Expr; iter: Expr; body: Stmt[]; line: number }
  | { t: 'while'; cond: Expr; body: Stmt[]; line: number }
  | { t: 'def'; name: string; params: Param[]; body: Stmt[]; line: number }
  | { t: 'class'; name: string; body: Stmt[]; line: number }
  | { t: 'import'; line: number }
  | { t: 'pass'; line: number }
  | { t: 'break'; line: number }
  | { t: 'continue'; line: number };

/* --------------------------- Tokenizer --------------------------- */

interface Tok {
  kind: 'num' | 'str' | 'name' | 'op';
  text: string;
  num?: number;
  line: number;
}

const OPS = [
  '**', '//', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '->',
  '+', '-', '*', '/', '%', '<', '>', '=', '(', ')', '[', ']', '{', '}', ',', ':', '.',
];

const ESCAPES: Record<string, string> = {
  n: '\n', t: '\t', r: '\r', '\\': '\\', '"': '"', "'": "'", '0': '\0',
};

function unescape(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === '\\' && i + 1 < raw.length) {
      const nx = raw[i + 1];
      if (nx in ESCAPES) { out += ESCAPES[nx]; i++; continue; }
      out += nx; i++; continue;
    }
    out += ch;
  }
  return out;
}

/** Read a quoted string starting at text[i] (quote char q). */
function readString(
  text: string, i: number, q: string, raw: boolean, line: number,
): { value: string; next: number } {
  const triple = text.startsWith(q.repeat(3), i);
  const openLen = triple ? 3 : 1;
  let j = i + openLen;
  let body = '';
  while (j < text.length) {
    if (!raw && text[j] === '\\' && j + 1 < text.length) {
      body += text[j] + text[j + 1]; j += 2; continue;
    }
    if (triple && text.startsWith(q.repeat(3), j)) {
      return { value: raw ? body : unescape(body), next: j + 3 };
    }
    if (!triple && text[j] === q) {
      return { value: raw ? body : unescape(body), next: j + 1 };
    }
    body += text[j]; j++;
  }
  failAt(line, 'unterminated string literal.');
}

export function tokenize(text: string, line: number): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === ' ' || ch === '\t') { i++; continue; }
    if (ch === '#') break;
    // string with optional prefix r/b/f combinations
    const sm = text.slice(i).match(/^(rb|br|rf|fr|r|b|f)?(['"])/i);
    if (sm && (ch === '"' || ch === "'" || /[rbf]/i.test(ch))) {
      const q = sm[2];
      const raw = /r/i.test(sm[1] ?? '');
      const r = readString(text, i + (sm[1]?.length ?? 0), q, raw, line);
      toks.push({ kind: 'str', text: r.value, line });
      i = r.next; continue;
    }
    const nm = text.slice(i).match(/^\d+\.\d*(?:[eE][+-]?\d+)?|^\.\d+(?:[eE][+-]?\d+)?|^\d+(?:[eE][+-]?\d+)?/);
    if (nm) {
      toks.push({ kind: 'num', text: nm[0], num: Number.parseFloat(nm[0]), line });
      i += nm[0].length; continue;
    }
    const wm = text.slice(i).match(/^[A-Za-z_]\w*/);
    if (wm) { toks.push({ kind: 'name', text: wm[0], line }); i += wm[0].length; continue; }
    const op = OPS.find((o) => text.startsWith(o, i));
    if (op) { toks.push({ kind: 'op', text: op, line }); i += op.length; continue; }
    failAt(line, `unexpected character "${ch}" in code.`);
  }
  return toks;
}

class ExprParser {
  pos = 0;
  constructor(private toks: Tok[], private line: number) {}
  peek(k = 0): Tok | undefined { return this.toks[this.pos + k]; }
  next(): Tok {
    const t = this.toks[this.pos++];
    if (!t) failAt(this.line, 'unexpected end of expression.');
    return t;
  }
  atOp(v: string): boolean { const t = this.peek(); return !!t && t.kind === 'op' && t.text === v; }
  atName(v: string): boolean { const t = this.peek(); return !!t && t.kind === 'name' && t.text === v; }
  expectOp(v: string): void {
    if (!this.atOp(v)) failAt(this.line, `expected "${v}" in expression.`);
    this.pos++;
  }
  parseExpr(): Expr {
    const first = this.parseOr();
    if (this.atName('if')) {
      this.next();
      const cond = this.parseOr();
      if (!this.atName('else')) failAt(this.line, 'expected "else" in conditional expression.');
      this.next();
      const alt = this.parseExpr();
      return { t: 'ifexp', cond, then: first, alt, line: this.line };
    }
    return first;
  }
  parseOr(): Expr {
    let l = this.parseAnd();
    while (this.atName('or')) { this.next(); const r = this.parseAnd(); l = { t: 'bin', op: 'or', l, r, line: this.line }; }
    return l;
  }
  parseAnd(): Expr {
    let l = this.parseNot();
    while (this.atName('and')) { this.next(); const r = this.parseNot(); l = { t: 'bin', op: 'and', l, r, line: this.line }; }
    return l;
  }
  parseNot(): Expr {
    if (this.atName('not')) { this.next(); return { t: 'unary', op: 'not', e: this.parseNot(), line: this.line }; }
    return this.parseCompare();
  }
  parseCompare(): Expr {
    let l = this.parseAdd();
    for (;;) {
      const t = this.peek();
      if (!t) break;
      if (t.kind === 'op' && ['==', '!=', '<=', '>=', '<', '>'].includes(t.text)) {
        this.next(); const r = this.parseAdd();
        l = { t: 'compare', op: t.text, l, r, line: this.line }; continue;
      }
      if (t.kind === 'name' && t.text === 'in') {
        this.next(); const r = this.parseAdd();
        l = { t: 'compare', op: 'in', l, r, line: this.line }; continue;
      }
      if (t.kind === 'name' && t.text === 'not' && this.peek(1)?.text === 'in') {
        this.next(); this.next(); const r = this.parseAdd();
        l = { t: 'compare', op: 'not in', l, r, line: this.line }; continue;
      }
      break;
    }
    return l;
  }
  parseAdd(): Expr {
    let l = this.parseMul();
    while (this.atOp('+') || this.atOp('-')) {
      const op = this.next().text; const r = this.parseMul();
      l = { t: 'bin', op, l, r, line: this.line };
    }
    return l;
  }
  parseMul(): Expr {
    let l = this.parseUnary();
    while (this.atOp('*') || this.atOp('/') || this.atOp('//') || this.atOp('%')) {
      const op = this.next().text; const r = this.parseUnary();
      l = { t: 'bin', op, l, r, line: this.line };
    }
    return l;
  }
  parseUnary(): Expr {
    if (this.atOp('-') || this.atOp('+')) {
      const op = this.next().text;
      return { t: 'unary', op, e: this.parseUnary(), line: this.line };
    }
    return this.parsePower();
  }
  parsePower(): Expr {
    const l = this.parsePostfix();
    if (this.atOp('**')) { this.next(); const r = this.parseUnary(); return { t: 'bin', op: '**', l, r, line: this.line }; }
    return l;
  }
  parsePostfix(): Expr {
    let e = this.parsePrimary();
    for (;;) {
      if (this.atOp('.')) {
        this.next(); const nm = this.next();
        if (nm.kind !== 'name') failAt(this.line, 'expected a name after ".".');
        e = { t: 'attr', obj: e, name: nm.text, line: this.line }; continue;
      }
      if (this.atOp('[')) {
        this.next();
        let index: Expr | null = null;
        let hi: Expr | null = null;
        let slice = false;
        if (!this.atOp(':') && !this.atOp(']')) index = this.parseExpr();
        if (this.atOp(':')) {
          slice = true; this.next();
          if (!this.atOp(']') && !this.atOp(':')) hi = this.parseExpr();
          if (this.atOp(':')) { this.next(); if (!this.atOp(']')) this.parseExpr(); }
        }
        this.expectOp(']');
        e = { t: 'index', obj: e, index, slice, hi, line: this.line }; continue;
      }
      if (this.atOp('(')) {
        this.next();
        const args: Expr[] = [];
        const kwargs: [string, Expr][] = [];
        if (!this.atOp(')')) {
          for (;;) {
            if (this.atOp('*')) failAt(this.line, 'star arguments are not supported in Studio yet.');
            const t0 = this.peek(0); const t1 = this.peek(1);
            if (t0?.kind === 'name' && t1?.kind === 'op' && t1.text === '=') {
              this.next(); this.next();
              kwargs.push([t0.text, this.parseExpr()]);
            } else args.push(this.parseExpr());
            if (this.atOp(',')) { this.next(); if (this.atOp(')')) break; continue; }
            break;
          }
        }
        this.expectOp(')');
        e = { t: 'call', fn: e, args, kwargs, line: this.line }; continue;
      }
      break;
    }
    return e;
  }
  parsePrimary(): Expr {
    const t = this.next();
    if (t.kind === 'num') return { t: 'num', v: t.num ?? 0, line: t.line };
    if (t.kind === 'str') return { t: 'str', v: t.text, line: t.line };
    if (t.kind === 'name') {
      if (t.text === 'True') return { t: 'lit', v: true, line: t.line };
      if (t.text === 'False') return { t: 'lit', v: false, line: t.line };
      if (t.text === 'None') return { t: 'lit', v: null, line: t.line };
      return { t: 'name', name: t.text, line: t.line };
    }
    if (t.kind === 'op' && t.text === '(') {
      if (this.atOp(')')) { this.next(); return { t: 'tuple', items: [], line: t.line }; }
      const first = this.parseExpr();
      if (this.atOp(',')) {
        const items = [first];
        while (this.atOp(',')) { this.next(); if (this.atOp(')')) break; items.push(this.parseExpr()); }
        this.expectOp(')');
        return { t: 'tuple', items, line: t.line };
      }
      this.expectOp(')');
      return first;
    }
    if (t.kind === 'op' && t.text === '[') {
      const items: Expr[] = [];
      if (!this.atOp(']')) {
        for (;;) {
          items.push(this.parseExpr());
          if (this.atOp(',')) { this.next(); if (this.atOp(']')) break; continue; }
          break;
        }
      }
      this.expectOp(']');
      return { t: 'list', items, line: t.line };
    }
    if (t.kind === 'op' && t.text === '{') {
      const pairs: [Expr, Expr][] = [];
      if (!this.atOp('}')) {
        for (;;) {
          const k = this.parseExpr();
          this.expectOp(':');
          const v = this.parseExpr();
          pairs.push([k, v]);
          if (this.atOp(',')) { this.next(); if (this.atOp('}')) break; continue; }
          break;
        }
      }
      this.expectOp('}');
      return { t: 'dict', pairs, line: t.line };
    }
    failAt(this.line, `unexpected "${t.text}" in expression.`);
  }
}

export function parseExprText(text: string, line: number): Expr {
  const toks = tokenize(text, line);
  if (!toks.length) failAt(line, 'empty expression.');
  const p = new ExprParser(toks, line);
  const e = p.parseExpr();
  if (p.pos !== toks.length) failAt(line, `could not read "${text.trim()}".`);
  return e;
}

/** Split on commas not inside (), [] or {} (strings respected). */
export function splitTopLevel(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let inStr: string | null = null;
  let cur = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      cur += ch;
      if (ch === '\\' && i + 1 < text.length) { cur += text[++i]; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") { inStr = ch; cur += ch; continue; }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    if (ch === ')' || ch === ']' || ch === '}') depth--;
    if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function stripComment(line: string): string {
  let inStr: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inStr) {
      if (ch === '\\') { i++; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") { inStr = ch; continue; }
    if (ch === '#') return line.slice(0, i);
  }
  return line;
}

function bracketDelta(text: string): number {
  let d = 0;
  let inStr: string | null = null;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (ch === '\\') { i++; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") { inStr = ch; continue; }
    if (ch === '(' || ch === '[' || ch === '{') d++;
    if (ch === ')' || ch === ']' || ch === '}') d--;
  }
  return d;
}

interface LLine { indent: number; text: string; line: number }

function logicalLines(code: string): LLine[] {
  const rawLines = code.split('\n');
  const out: LLine[] = [];
  let buf: { text: string; line: number; indent: number } | null = null;
  const flush = () => { if (buf) out.push(buf); buf = null; };
  for (let idx = 0; idx < rawLines.length; idx++) {
    const raw = rawLines[idx].replace(/\r$/, '');
    let indent = 0;
    for (const ch of raw) {
      if (ch === ' ') indent++;
      else if (ch === '\t') indent += 4;
      else break;
    }
    const stripped = stripComment(raw).trim();
    if (!buf) {
      if (!stripped) continue;
      buf = { text: stripped, line: idx + 1, indent };
    } else {
      if (!stripped) continue;
      buf.text += ' ' + stripped;
    }
    const cont = buf.text.endsWith('\\');
    if (cont) buf.text = buf.text.slice(0, -1).trimEnd();
    if (!cont && bracketDelta(buf.text) <= 0) flush();
  }
  flush();
  return out;
}

function findAssign(text: string): { lhs: string; op: string; rhs: string } | null {
  let depth = 0;
  let inStr: string | null = null;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (ch === '\\') { i++; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") { inStr = ch; continue; }
    if (ch === '(' || ch === '[' || ch === '{') { depth++; continue; }
    if (ch === ')' || ch === ']' || ch === '}') { depth--; continue; }
    if (depth !== 0) continue;
    if (text.startsWith('+=', i) || text.startsWith('-=', i) || text.startsWith('*=', i) || text.startsWith('/=', i)) {
      return { lhs: text.slice(0, i).trim(), op: text.slice(i, i + 2), rhs: text.slice(i + 2).trim() };
    }
    if (ch === '=') {
      if (text[i + 1] === '=') { i++; continue; }
      const prev = text[i - 1];
      if (prev === '<' || prev === '>' || prev === '!') continue;
      return { lhs: text.slice(0, i).trim(), op: '=', rhs: text.slice(i + 1).trim() };
    }
  }
  return null;
}

class BlockParser {
  pos = 0;
  constructor(private lines: LLine[]) {}
  peek(): LLine | undefined { return this.lines[this.pos]; }

  parseProgram(): Stmt[] {
    if (!this.lines.length) failAt(1, 'the editor is empty — paste a scene program first.');
    const first = this.lines[0];
    if (first.indent !== 0) failAt(first.line, 'unexpected indentation at the start of the program.');
    return this.parseBlock(0);
  }

  parseBlock(indent: number): Stmt[] {
    const stmts: Stmt[] = [];
    for (;;) {
      const l = this.peek();
      if (!l || l.indent < indent) break;
      if (l.indent > indent) failAt(l.line, 'unexpected indentation — check the block layout.');
      stmts.push(this.parseStatement(indent));
    }
    return stmts;
  }

  parseSuite(parentIndent: number, headerLine: number): Stmt[] {
    const l = this.peek();
    if (!l || l.indent <= parentIndent) {
      failAt(headerLine, 'expected an indented block after this line.');
    }
    return this.parseBlock(l.indent);
  }

  headerOf(l: LLine): string {
    if (!l.text.endsWith(':')) failAt(l.line, 'expected ":" at the end of this block line.');
    return l.text.slice(0, -1).trim();
  }

  parseStatement(indent: number): Stmt {
    const l = this.lines[this.pos++];
    const text = l.text;
    const line = l.line;
    if (/^(import\s|from\s+.+\s+import\s)/.test(text)) return { t: 'import', line };
    if (text === 'pass') return { t: 'pass', line };
    if (text === 'break') return { t: 'break', line };
    if (text === 'continue') return { t: 'continue', line };
    if (/^class\s/.test(text)) {
      const h = this.headerOf(l);
      const m = h.match(/^class\s+([A-Za-z_]\w*)\s*(?:\((.*)\))?$/);
      if (!m) failAt(line, 'could not read this class line.');
      const body = this.parseSuite(indent, line);
      return { t: 'class', name: m[1], body, line };
    }
    if (/^def\s/.test(text)) {
      const h = this.headerOf(l);
      const m = h.match(/^def\s+([A-Za-z_]\w*)\s*\((.*)\)$/);
      if (!m) failAt(line, 'could not read this def line.');
      const params = this.parseParams(m[2], line);
      const body = this.parseSuite(indent, line);
      return { t: 'def', name: m[1], params, body, line };
    }
    if (/^for\s/.test(text)) {
      const h = this.headerOf(l);
      const m = h.match(/^for\s+(.+?)\s+in\s+(.+)$/);
      if (!m) failAt(line, 'could not read this for line — try "for item in items:".');
      const target = parseExprText(m[1], line);
      const iter = parseExprText(m[2], line);
      const body = this.parseSuite(indent, line);
      return { t: 'for', target, iter, body, line };
    }
    if (/^while\s/.test(text)) {
      const cond = parseExprText(this.headerOf(l).slice(5).trim(), line);
      const body = this.parseSuite(indent, line);
      return { t: 'while', cond, body, line };
    }
    if (/^if\s/.test(text)) {
      const cond = parseExprText(this.headerOf(l).slice(2).trim(), line);
      const body = this.parseSuite(indent, line);
      const elifs: { cond: Expr; body: Stmt[] }[] = [];
      let elseBody: Stmt[] = [];
      for (;;) {
        const n = this.peek();
        if (!n || n.indent !== indent) break;
        if (/^elif\s/.test(n.text)) {
          this.pos++;
          const c = parseExprText(this.headerOf(n).slice(4).trim(), n.line);
          const b = this.parseSuite(indent, n.line);
          elifs.push({ cond: c, body: b });
          continue;
        }
        if (/^else\s*:$/.test(n.text) || n.text === 'else:') {
          this.pos++;
          elseBody = this.parseSuite(indent, n.line);
        }
        break;
      }
      return { t: 'if', cond, body, elifs, elseBody, line };
    }
    if (/^elif\s/.test(text) || /^else\b/.test(text)) {
      failAt(line, 'this elif/else has no matching if above it.');
    }
    if (/^return\b/.test(text)) {
      const rest = text.slice(6).trim();
      const values = rest ? splitTopLevel(rest).map((p) => parseExprText(p, line)) : [];
      return { t: 'return', values, line };
    }
    if (text.endsWith(':')) failAt(line, 'this block line is not supported in Studio yet.');
    const asg = findAssign(text);
    if (asg) {
      const rhsParts = splitTopLevel(asg.rhs);
      const value: Expr = rhsParts.length <= 1
        ? parseExprText(asg.rhs, line)
        : { t: 'tuple', items: rhsParts.map((p) => parseExprText(p, line)), line };
      if (asg.op === '=') {
        const targets = splitTopLevel(asg.lhs).map((p) => parseExprText(p, line));
        return { t: 'assign', targets, value, line };
      }
      const target = parseExprText(asg.lhs, line);
      return { t: 'augassign', target, op: asg.op.slice(0, 1), value, line };
    }
    return { t: 'expr', e: parseExprText(text, line), line };
  }

  parseParams(text: string, line: number): Param[] {
    if (!text.trim()) return [];
    return splitTopLevel(text).map((part) => {
      const m = part.match(/^([A-Za-z_]\w*)\s*(?:=(.+))?$/);
      if (!m) failAt(line, `could not read parameter "${part}".`);
      const param: Param = { name: m[1] };
      if (m[2] !== undefined) param.default = parseExprText(m[2].trim(), line);
      return param;
    });
  }
}

export function parseProgram(code: string): Stmt[] {
  return new BlockParser(logicalLines(code)).parseProgram();
}
