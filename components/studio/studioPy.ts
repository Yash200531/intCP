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
  | {
      t: 'fstring';
      parts: ({ t: 'text'; v: string } | { t: 'expr'; e: Expr; format?: string; conv?: string })[];
      line: number;
    }
  | { t: 'listcomp'; elt: Expr; target: Expr; iter: Expr; cond: Expr | null; line: number }
  | { t: 'star'; e: Expr; line: number }
  | { t: 'lambda'; params: Param[]; body: Expr; line: number }
  | { t: 'walrus'; name: string; value: Expr; line: number }
  | { t: 'comparechain'; first: Expr; pairs: [string, Expr][]; line: number }
  | { t: 'attr'; obj: Expr; name: string; line: number }
  | {
      t: 'index';
      obj: Expr;
      index: Expr | null;
      slice: boolean;
      hi: Expr | null;
      step: Expr | null;
      line: number;
    }
  | { t: 'call'; fn: Expr; args: Expr[]; kwargs: [string, Expr][]; kwstar?: Expr | null; line: number }
  | { t: 'bin'; op: string; l: Expr; r: Expr; line: number }
  | { t: 'unary'; op: string; e: Expr; line: number }
  | { t: 'compare'; op: string; l: Expr; r: Expr; line: number }
  | { t: 'ifexp'; cond: Expr; then: Expr; alt: Expr; line: number };

export interface Param {
  name: string;
  default?: Expr;
  variadic?: 'args' | 'kwargs';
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
  | { t: 'class'; name: string; bases?: string[]; body: Stmt[]; line: number }
  | {
      t: 'import';
      module?: string;
      alias?: string;
      names?: { name: string; alias: string }[];
      star?: boolean;
      line: number;
    }
  | { t: 'pass'; line: number }
  | { t: 'break'; line: number }
  | { t: 'continue'; line: number };

/* --------------------------- Tokenizer --------------------------- */

interface Tok {
  kind: 'num' | 'str' | 'name' | 'op';
  text: string;
  num?: number;
  f?: boolean;
  line: number;
}

const OPS = [
  '**=', '//=', ':=', '**', '//', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '->',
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
      toks.push({ kind: 'str', text: r.value, f: /f/i.test(sm[1] ?? ''), line });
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
    if (this.atName('lambda')) return this.parseLambda();
    const first = this.parseOr();
    if (this.atName('if')) {
      this.next();
      const cond = this.parseOr();
      if (!this.atName('else')) failAt(this.line, 'expected "else" in conditional expression.');
      this.next();
      const alt = this.parseExpr();
      return { t: 'ifexp', cond, then: first, alt, line: this.line };
    }
    if (this.atOp(':=')) {
      if (first.t !== 'name') failAt(this.line, 'the walrus operator needs a name before ":=".');
      this.next();
      return { t: 'walrus', name: first.name, value: this.parseExpr(), line: this.line };
    }
    return first;
  }
  parseLambda(): Expr {
    this.next(); // lambda
    const params: Param[] = [];
    if (!this.atOp(':')) {
      for (;;) {
        let variadic: Param['variadic'];
        if (this.atOp('**')) { this.next(); variadic = 'kwargs'; }
        else if (this.atOp('*')) { this.next(); variadic = 'args'; }
        const nm = this.next();
        if (nm.kind !== 'name') failAt(this.line, 'could not read this lambda parameter.');
        const param: Param = { name: nm.text };
        if (variadic) param.variadic = variadic;
        // A ':' right after the name is the body separator unless another
        // top-level ':' follows (that makes the first one an annotation).
        let hasAnnotation = false;
        if (this.atOp(':')) {
          let lookDepth = 0;
          for (let li = this.pos + 1; li < this.toks.length; li++) {
            const lt = this.toks[li];
            if (lt.kind === 'op' && ['(', '[', '{'].includes(lt.text)) lookDepth++;
            else if (lt.kind === 'op' && [')', ']', '}'].includes(lt.text)) lookDepth--;
            else if (lookDepth === 0 && lt.kind === 'op' && lt.text === ':') { hasAnnotation = true; break; }
            else if (lookDepth === 0 && lt.kind === 'op' && (lt.text === ',' || lt.text === '=')) break;
          }
        }
        if (hasAnnotation) {
          this.next();
          let depth = 0;
          while (this.peek()) {
            if (depth === 0 && (this.atOp('=') || this.atOp(',') || this.atOp(':'))) break;
            const tk = this.peek()!;
            if (tk.kind === 'op' && ['(', '[', '{'].includes(tk.text)) depth++;
            if (tk.kind === 'op' && [')', ']', '}'].includes(tk.text)) depth--;
            this.next();
          }
        }
        if (this.atOp('=')) { this.next(); param.default = this.parseOr(); }
        params.push(param);
        if (this.atOp(',')) { this.next(); continue; }
        break;
      }
    }
    if (!this.atOp(':')) failAt(this.line, 'expected ":" in this lambda.');
    this.next();
    return { t: 'lambda', params, body: this.parseExpr(), line: this.line };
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
    const first = this.parseAdd();
    const pairs: [string, Expr][] = [];
    for (;;) {
      const t = this.peek();
      if (!t) break;
      if (t.kind === 'op' && ['==', '!=', '<=', '>=', '<', '>'].includes(t.text)) {
        this.next(); pairs.push([t.text, this.parseAdd()]); continue;
      }
      if (t.kind === 'name' && t.text === 'in') {
        this.next(); pairs.push(['in', this.parseAdd()]); continue;
      }
      if (t.kind === 'name' && t.text === 'not' && this.peek(1)?.text === 'in') {
        this.next(); this.next(); pairs.push(['not in', this.parseAdd()]); continue;
      }
      if (t.kind === 'name' && t.text === 'is') {
        this.next();
        if (this.atName('not')) { this.next(); pairs.push(['is not', this.parseAdd()]); }
        else pairs.push(['is', this.parseAdd()]);
        continue;
      }
      break;
    }
    if (!pairs.length) return first;
    if (pairs.length === 1) return { t: 'compare', op: pairs[0][0], l: first, r: pairs[0][1], line: this.line };
    return { t: 'comparechain', first, pairs, line: this.line };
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
        let step: Expr | null = null;
        let slice = false;
        if (!this.atOp(':') && !this.atOp(']')) index = this.parseExpr();
        if (this.atOp(':')) {
          slice = true; this.next();
          if (!this.atOp(']') && !this.atOp(':')) hi = this.parseExpr();
          if (this.atOp(':')) { this.next(); if (!this.atOp(']')) step = this.parseExpr(); }
        }
        this.expectOp(']');
        e = { t: 'index', obj: e, index, slice, hi, step, line: this.line }; continue;
      }
      if (this.atOp('(')) {
        this.next();
        const args: Expr[] = [];
        const kwargs: [string, Expr][] = [];
        let kwstar: Expr | null = null;
        if (!this.atOp(')')) {
          for (;;) {
            if (this.atOp('**')) {
              this.next();
              kwstar = this.parseExpr();
            } else if (this.atOp('*')) {
              this.next();
              args.push({ t: 'star', e: this.parseExpr(), line: this.line });
            } else {
            const t0 = this.peek(0); const t1 = this.peek(1);
            if (t0?.kind === 'name' && t1?.kind === 'op' && t1.text === '=') {
              this.next(); this.next();
              kwargs.push([t0.text, this.parseExpr()]);
            } else args.push(this.parseExpr());
            }
            if (this.atOp(',')) { this.next(); if (this.atOp(')')) break; continue; }
            break;
          }
        }
        this.expectOp(')');
        e = { t: 'call', fn: e, args, kwargs, kwstar, line: this.line }; continue;
      }
      break;
    }
    return e;
  }
  parsePrimary(): Expr {
    const t = this.next();
    if (t.kind === 'num') return { t: 'num', v: t.num ?? 0, line: t.line };
    if (t.kind === 'str') {
      const parts: Extract<Expr, { t: 'fstring' }>['parts'] = [];
      let cur: Tok = t;
      for (;;) {
        if (cur.f) parts.push(...parseFStringParts(cur.text, this.line));
        else parts.push({ t: 'text', v: cur.text });
        const nx = this.peek();
        if (nx && nx.kind === 'str') { cur = this.next(); continue; }
        break;
      }
      if (parts.length === 1 && parts[0].t === 'text') return { t: 'str', v: parts[0].v, line: t.line };
      return { t: 'fstring', parts, line: t.line };
    }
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
          if (this.atOp('*')) {
            this.next();
            items.push({ t: 'star', e: this.parseExpr(), line: this.line });
          } else {
            const firstItem = this.parseExpr();
            if (this.atName('for')) {
              this.next();
              const firstTarget = this.parseAdd();
              const targetItems = [firstTarget];
              while (this.atOp(',')) { this.next(); targetItems.push(this.parseAdd()); }
              const target: Expr = targetItems.length === 1 ? firstTarget : { t: 'tuple', items: targetItems, line: this.line };
              if (!this.atName('in')) failAt(this.line, 'expected "in" in this list comprehension.');
              this.next();
              const iter = this.parseOr();
              let cond: Expr | null = null;
              if (this.atName('if')) { this.next(); cond = this.parseOr(); }
              if (this.atName('for') || this.atName('if')) {
                failAt(this.line, 'Studio supports one for/if in a list comprehension — split it with a normal loop.');
              }
              this.expectOp(']');
              return { t: 'listcomp', elt: firstItem, target, iter, cond, line: t.line };
            }
            items.push(firstItem);
          }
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

export function parseFStringParts(raw: string, line: number): Extract<Expr, { t: 'fstring' }>['parts'] {
  const parts: Extract<Expr, { t: 'fstring' }>['parts'] = [];
  let buf = '';
  let i = 0;
  const flush = (): void => { if (buf) { parts.push({ t: 'text', v: buf }); buf = ''; } };
  while (i < raw.length) {
    const ch = raw[i];
    if (ch === '{' && raw[i + 1] === '{') { buf += '{'; i += 2; continue; }
    if (ch === '}' && raw[i + 1] === '}') { buf += '}'; i += 2; continue; }
    if (ch !== '{') { buf += ch; i++; continue; }
    // find matching close, respecting nested braces and quotes
    let depth = 1;
    let j = i + 1;
    let quote: string | null = null;
    while (j < raw.length && depth > 0) {
      const cj = raw[j];
      if (quote) {
        if (cj === '\\') j++;
        else if (cj === quote) quote = null;
      } else if (cj === '"' || cj === "'") quote = cj;
      else if (cj === '{') depth++;
      else if (cj === '}') depth--;
      j++;
    }
    if (depth !== 0) failAt(line, 'unterminated {...} in this f-string.');
    const inner = raw.slice(i + 1, j - 1);
    // split conversion / format at top level
    let cut = inner.length;
    let conv: string | undefined;
    let format: string | undefined;
    let d2 = 0;
    let q2: string | null = null;
    for (let k = 0; k < inner.length; k++) {
      const ck = inner[k];
      if (q2) { if (ck === '\\') k++; else if (ck === q2) q2 = null; continue; }
      if (ck === '"' || ck === "'") { q2 = ck; continue; }
      if (ck === '(' || ck === '[' || ck === '{') d2++;
      else if (ck === ')' || ck === ']' || ck === '}') d2--;
      else if (d2 === 0 && (ck === '!' || ck === ':')) { cut = k; break; }
    }
    const exprText = inner.slice(0, cut).trim();
    if (!exprText) failAt(line, 'this f-string has an empty {} — put a value inside.');
    if (cut < inner.length && inner[cut] === '!') {
      conv = inner[cut + 1];
      const rest = inner.slice(cut + 2);
      if (rest.startsWith(':')) format = rest.slice(1);
    } else if (cut < inner.length && inner[cut] === ':') {
      format = inner.slice(cut + 1);
    }
    flush();
    parts.push({ t: 'expr', e: parseExprText(exprText, line), format, conv });
    i = j;
  }
  flush();
  return parts;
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

/** Index of a depth-0, non-string char in text, or -1. */
function topLevelIndex(text: string, ch: string): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    else if (depth === 0 && c === ch) return i;
  }
  return -1;
}

/** Split one-line suites: "if x: do()" -> header line + indented body line. */
function expandInlineSuites(lines: LLine[]): LLine[] {
  const out: LLine[] = [];
  for (const l of lines) {
    const isHeader = /^(class|def|for|while|if|elif)\b/.test(l.text) || /^else\b/.test(l.text);
    if (!isHeader) { out.push(l); continue; }
    const colon = topLevelIndex(l.text, ':');
    if (colon < 0 || !l.text.slice(colon + 1).trim()) { out.push(l); continue; }
    if (l.text[colon + 1] === '=') { out.push(l); continue; }
    out.push({ indent: l.indent, text: l.text.slice(0, colon + 1), line: l.line });
    const body: LLine = { indent: l.indent + 4, text: l.text.slice(colon + 1).trim(), line: l.line };
    out.push(...expandInlineSuites([body]));
  }
  return out;
}

/** Split depth-0 semicolons into separate logical lines. */
function splitSemicolons(lines: LLine[]): LLine[] {
  const out: LLine[] = [];
  for (const l of lines) {
    let rest = l.text;
    for (;;) {
      const at = topLevelIndex(rest, ';');
      if (at < 0) { if (rest.trim()) out.push({ ...l, text: rest.trim() }); break; }
      const head = rest.slice(0, at).trim();
      if (head) out.push({ ...l, text: head });
      rest = rest.slice(at + 1);
      if (!rest.trim()) break;
    }
  }
  return out;
}

function logicalLines(code: string): LLine[] {
  const rawLines = code.split('\n');
  const out: LLine[] = [];
  let decoratorDepth: number | null = null;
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
    if (decoratorDepth !== null) {
      decoratorDepth += bracketDelta(stripped);
      if (decoratorDepth <= 0) decoratorDepth = null;
      continue;
    }
    if (!buf && stripped.startsWith('@')) {
      decoratorDepth = bracketDelta(stripped);
      if (decoratorDepth <= 0) decoratorDepth = null;
      continue;
    }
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
  return splitSemicolons(expandInlineSuites(out));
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
    if (text.startsWith('**=', i) || text.startsWith('//=', i)) {
      return { lhs: text.slice(0, i).trim(), op: text.slice(i, i + 3), rhs: text.slice(i + 3).trim() };
    }
    if (text.startsWith('+=', i) || text.startsWith('-=', i) || text.startsWith('*=', i) || text.startsWith('/=', i) || text.startsWith('%=', i)) {
      return { lhs: text.slice(0, i).trim(), op: text.slice(i, i + 2), rhs: text.slice(i + 2).trim() };
    }
    if (ch === '=') {
      if (text[i + 1] === '=') { i++; continue; }
      const prev = text[i - 1];
      if (prev === '<' || prev === '>' || prev === '!' || prev === ':') continue;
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
    if (/^from\s+.+\s+import\s/.test(text)) {
      const m = text.match(/^from\s+([\w.]+)\s+import\s+(.+)$/);
      if (m) {
        const rest = m[2].trim().replace(/^\(|\)$/g, '');
        if (rest === '*') return { t: 'import', module: m[1], star: true, line };
        const names = splitTopLevel(rest).map((part) => {
          const mm = part.match(/^([A-Za-z_]\w*)(?:\s+as\s+([A-Za-z_]\w*))?$/);
          return mm ? { name: mm[1], alias: mm[2] ?? mm[1] } : { name: part, alias: part };
        });
        return { t: 'import', module: m[1], names, line };
      }
      return { t: 'import', line };
    }
    if (/^import\s/.test(text)) {
      const first = splitTopLevel(text.slice(6).trim())[0] ?? '';
      const m = first.match(/^([\w.]+)(?:\s+as\s+([A-Za-z_]\w*))?$/);
      if (m) return { t: 'import', module: m[1], alias: m[2], line };
      return { t: 'import', line };
    }
    if (text === 'pass') return { t: 'pass', line };
    if (text === 'break') return { t: 'break', line };
    if (text === 'continue') return { t: 'continue', line };
    if (/^class\s/.test(text)) {
      const h = this.headerOf(l);
      const m = h.match(/^class\s+([A-Za-z_]\w*)\s*(?:\((.*)\))?$/);
      if (!m) failAt(line, 'could not read this class line.');
      const body = this.parseSuite(indent, line);
      const bases = m[2]
        ? splitTopLevel(m[2]).map((b) => b.trim()).filter(Boolean)
        : undefined;
      return { t: 'class', name: m[1], bases, body, line };
    }
    if (/^def\s/.test(text)) {
      const h = this.headerOf(l);
      const m = h.match(/^def\s+([A-Za-z_]\w*)\s*\((.*)\)\s*(?:->\s*.+)?$/);
      if (!m) failAt(line, 'could not read this def line.');
      const params = this.parseParams(m[2], line);
      const body = this.parseSuite(indent, line);
      return { t: 'def', name: m[1], params, body, line };
    }
    if (/^for\s/.test(text)) {
      const h = this.headerOf(l);
      const m = h.match(/^for\s+(.+?)\s+in\s+(.+)$/);
      if (!m) failAt(line, 'could not read this for line — try "for item in items:".');
      const targetParts = splitTopLevel(m[1].trim());
      const target: Expr = targetParts.length > 1
        ? { t: 'tuple', items: targetParts.map((p) => parseExprText(p, line)), line }
        : parseExprText(m[1], line);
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
    if (/^[A-Za-z_]\w*(\.[A-Za-z_]\w*)?\s*:\s*[\w\[\], .|]+$/.test(text) && !text.includes('=')) {
      return { t: 'pass', line };
    }
    if (text.endsWith(':')) failAt(line, 'this block line is not supported in Studio yet.');
    const asg = findAssign(text);
    if (asg) {
      const cleanLhs = (lhs: string): string => lhs.replace(/^([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)?)\s*:[^:\[\]=]+$/, '$1').trim();
      const lhsTexts = [cleanLhs(asg.lhs)];
      let rhs = asg.rhs;
      if (asg.op === '=') {
        for (;;) {
          const nxt = findAssign(rhs);
          if (!nxt || nxt.op !== '=') break;
          if (!/^[A-Za-z_][\w.\[\], ]*$/.test(nxt.lhs)) break;
          lhsTexts.push(cleanLhs(nxt.lhs));
          rhs = nxt.rhs;
        }
      }
      const rhsParts = splitTopLevel(rhs);
      const value: Expr = rhsParts.length <= 1
        ? parseExprText(rhs, line)
        : { t: 'tuple', items: rhsParts.map((p) => parseExprText(p, line)), line };
      if (asg.op === '=') {
        const targets = lhsTexts.flatMap((lhs) => splitTopLevel(lhs).map((p) => parseExprText(p, line)));
        return { t: 'assign', targets, value, line };
      }
      const target = parseExprText(cleanLhs(asg.lhs), line);
      const baseOp = asg.op === '**=' ? '**' : asg.op === '//=' ? '//' : asg.op.slice(0, 1);
      return { t: 'augassign', target, op: baseOp, value, line };
    }
    return { t: 'expr', e: parseExprText(text, line), line };
  }

  parseParams(text: string, line: number): Param[] {
    if (!text.trim()) return [];
    return splitTopLevel(text).map((part) => {
      let variadic: Param['variadic'];
      let body = part.trim();
      if (body.startsWith('**')) { variadic = 'kwargs'; body = body.slice(2).trim(); }
      else if (body.startsWith('*')) { variadic = 'args'; body = body.slice(1).trim(); }
      const m = body.match(/^([A-Za-z_]\w*)\s*(?::[^=]+)?(?:=(.+))?$/);
      if (!m) failAt(line, `could not read parameter "${part}".`);
      const param: Param = { name: m[1] };
      if (variadic) param.variadic = variadic;
      if (m[2] !== undefined) param.default = parseExprText(m[2].trim(), line);
      return param;
    });
  }
}

export function parseProgram(code: string): Stmt[] {
  return new BlockParser(logicalLines(code)).parseProgram();
}
