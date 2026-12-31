/*
 * /studio full-scene engine: restricted interpreter for Manim-style
 * programs (classes, helper methods, loops, tuple returns, numpy-lite
 * vectors, self.* storage). No eval, no server Python, no network.
 * Every bug-budget is bounded so a runaway scene cannot freeze the
 * tab; unsupported lines fail plainly with a line number.
 */
import type {
  ActionKind, ShapeKind, StudioProgram, StudioStep, StepAction,
} from './studioLogic';
import {
  parseProgram, failAt, StudioParseError,
  type Expr, type Stmt, type Param,
} from './studioPy';
import {
  Vec, COLORS, resolveColor, defaultSpec, clonePlaced, cloneMob, assignMob,
  bboxOf, centerOf, applyShift, applyScale, applyMoveTo, applyRotate,
  applyToEdge, applyToCorner, applyNextTo, prettyTex,
  type Mob, type BBox,
} from './studioMobs';
import type { PlacedObject } from './studioLogic';

export { StudioParseError };

const MAX_OBJECTS = 400;
const MAX_STEPS = 160;
const MAX_TOTAL = 240;
const MAX_PLAY = 30;
const MAX_WAIT = 60;
const MAX_EXEC = 60000;
const MAX_LOOP = 20000;
const MAX_DEPTH = 64;

interface UserClass { __cls: true; name: string; methods: Map<string, UserFunction> }
interface UserInstance { __inst: true; cls: UserClass; dict: Map<string, Value>; scene?: boolean }
interface UserFunction { __ufn: true; name: string; params: Param[]; body: Stmt[]; env: Env }
interface NativeFn { __nat: true; name: string; fn: (a: Value[], k: Map<string, Value>, line: number) => Value }
interface BoundMethod { __bound: true; inst: UserInstance; fn: UserFunction }
interface AnimValue { __anim: true; kind: ActionKind; target: Mob; targetState?: Mob; shiftX: number; shiftY: number }
interface AnimateBuilder { __animate: true; target: Mob; state: Mob }
interface ModuleObj { __mod: true; name: string }
interface CameraObj { __camera: true; background_color: string }
type MapVal = Map<Value, Value>;
type Value =
  | number | string | boolean | null | Vec | Mob | Value[] | MapVal
  | UserClass | UserInstance | UserFunction | NativeFn | BoundMethod
  | AnimValue | AnimateBuilder | ModuleObj | CameraObj;

class Env {
  vars = new Map<string, Value>();
  constructor(private parent?: Env) {}
  get(name: string): Value | undefined {
    return this.vars.has(name) ? this.vars.get(name) : this.parent?.get(name);
  }
  setLocal(name: string, v: Value): void { this.vars.set(name, v); }
}
const nat = (name: string, fn: NativeFn['fn']): NativeFn => ({ __nat: true, name, fn });
const isMob = (v: Value): v is Mob =>
  typeof v === 'object' && v !== null && (v as { __mob?: unknown }).__mob === true;
class ReturnSignal { constructor(public value: Value) {} }
class BreakSignal {}
class ContinueSignal {}

function toNum(v: Value, line: number, what: string): number {
  if (typeof v !== 'number' || Number.isNaN(v)) failAt(line, `${what} must be a number.`);
  return v;
}
function toVec(v: Value, line: number): Vec {
  if (v instanceof Vec) return v;
  if (isMob(v)) return centerOf(v);
  if (Array.isArray(v)) {
    return new Vec(
      v.length > 0 ? toNum(v[0], line, 'a point') : 0,
      v.length > 1 ? toNum(v[1], line, 'a point') : 0,
      v.length > 2 ? toNum(v[2], line, 'a point') : 0,
    );
  }
  failAt(line, 'expected a point like (1.5, 0) or a vector like RIGHT * 2.');
}
function truthy(v: Value): boolean {
  if (v === null || v === false) return false;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') return v.length > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (v instanceof Vec) return v.x !== 0 || v.y !== 0 || v.z !== 0;
  return true;
}
function iterableToArray(v: Value, line: number): Value[] {
  if (Array.isArray(v)) return v;
  if (v instanceof Vec) return [v.x, v.y, v.z];
  if (typeof v === 'string') return [...v];
  if (v instanceof Map) return [...v.keys()];
  failAt(line, 'this value cannot be looped over — expected a list or range.');
}
function deepEq(a: Value, b: Value): boolean {
  if (a === b) return true;
  if (a instanceof Vec && b instanceof Vec) return a.x === b.x && a.y === b.y && a.z === b.z;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((x, i) => deepEq(x, b[i]));
  }
  return false;
}
function describe(v: Value): string {
  if (v === null) return 'nothing (None)';
  if (v instanceof Vec) return 'a vector';
  if (isMob(v)) return 'a shape';
  if (Array.isArray(v)) return 'a list';
  if (typeof v === 'string') return 'text';
  if (typeof v === 'number') return 'a number';
  return 'that value';
}

class Interpreter {
  steps: StudioStep[] = [];
  total = 0;
  scene = new Map<string, Mob>();
  globals = new Env();
  created = 0;
  uidSeq = 0;
  execCount = 0;
  loopCount = 0;
  depth = 0;
  sceneClass: UserClass | null = null;
  rngState = 123456789;

  constructor() { this.buildGlobals(); }

  tick(line: number): void {
    if (++this.execCount > MAX_EXEC) {
      failAt(line, `too many executed steps (over ${MAX_EXEC}) — the scene looks like it loops forever.`);
    }
  }
  loopTick(line: number): void {
    if (++this.loopCount > MAX_LOOP) {
      failAt(line, `too many loop steps (over ${MAX_LOOP}) — check the loop ends.`);
    }
  }
  nextRandom(): number {
    let t = (this.rngState = (this.rngState + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  makeMob(kind: ShapeKind): Mob {
    if (++this.created > MAX_OBJECTS) {
      failAt(1, `too many shapes (over ${MAX_OBJECTS}) — Studio caps a scene there so it stays smooth.`);
    }
    return {
      __mob: true, name: `o${++this.uidSeq}`, spec: defaultSpec(kind),
      x: 0, y: 0, scale: 1, opacity: 1, rot: 0,
    };
  }
  snapshot(): PlacedObject[] {
    return [...this.scene.values()].map(clonePlaced);
  }
  commitStep(duration: number, actions: StepAction[], before: PlacedObject[], after: PlacedObject[]): void {
    if (this.steps.length >= MAX_STEPS) {
      failAt(1, `too many animation steps (over ${MAX_STEPS}) — Studio caps a scene there.`);
    }
    this.total += duration;
    if (this.total > MAX_TOTAL) {
      failAt(1, `the scene runs over ${MAX_TOTAL}s total — Studio caps it there so playback stays snappy.`);
    }
    this.steps.push({ duration, before, after, actions });
  }

  execBlock(stmts: Stmt[], env: Env): void {
    for (const s of stmts) { this.tick(s.line); this.execStmt(s, env); }
  }

  execStmt(s: Stmt, env: Env): void {
    switch (s.t) {
      case 'import': case 'pass': return;
      case 'break': throw new BreakSignal();
      case 'continue': throw new ContinueSignal();
      case 'expr': this.evalExpr(s.e, env); return;
      case 'return': {
        const vals = s.values.map((v) => this.evalExpr(v, env));
        throw new ReturnSignal(vals.length === 0 ? null : vals.length === 1 ? vals[0] : vals);
      }
      case 'assign': {
        const val = this.evalExpr(s.value, env);
        if (s.targets.length === 1) this.assignTarget(env, s.targets[0], val, s.line);
        else {
          const items = iterableToArray(val, s.line);
          if (items.length !== s.targets.length) {
            failAt(s.line, `cannot unpack ${items.length} values into ${s.targets.length} names.`);
          }
          s.targets.forEach((t, i) => this.assignTarget(env, t, items[i], s.line));
        }
        return;
      }
      case 'augassign': {
        const cur = this.evalExpr(s.target, env);
        const rhs = this.evalExpr(s.value, env);
        this.assignTarget(env, s.target, this.binop(s.op, cur, rhs, s.line), s.line);
        return;
      }
      case 'def':
        env.setLocal(s.name, { __ufn: true, name: s.name, params: s.params, body: s.body, env } as UserFunction);
        return;
      case 'class': {
        const methods = new Map<string, UserFunction>();
        for (const bs of s.body) {
          if (bs.t === 'def') {
            methods.set(bs.name, { __ufn: true, name: bs.name, params: bs.params, body: bs.body, env });
          } else this.execStmt(bs, env);
        }
        const cls: UserClass = { __cls: true, name: s.name, methods };
        env.setLocal(s.name, cls);
        if (methods.has('construct') && !this.sceneClass) this.sceneClass = cls;
        return;
      }
      case 'if': {
        if (truthy(this.evalExpr(s.cond, env))) { this.execBlock(s.body, env); return; }
        for (const el of s.elifs) {
          if (truthy(this.evalExpr(el.cond, env))) { this.execBlock(el.body, env); return; }
        }
        this.execBlock(s.elseBody, env);
        return;
      }
      case 'for': {
        const items = iterableToArray(this.evalExpr(s.iter, env), s.line);
        for (const item of items) {
          this.loopTick(s.line);
          this.assignTarget(env, s.target, item, s.line);
          try { this.execBlock(s.body, env); }
          catch (e) {
            if (e instanceof BreakSignal) break;
            if (e instanceof ContinueSignal) continue;
            throw e;
          }
        }
        return;
      }
      case 'while': {
        while (truthy(this.evalExpr(s.cond, env))) {
          this.loopTick(s.line);
          try { this.execBlock(s.body, env); }
          catch (e) {
            if (e instanceof BreakSignal) break;
            if (e instanceof ContinueSignal) continue;
            throw e;
          }
        }
        return;
      }
    }
  }
  assignTarget(env: Env, target: Expr, value: Value, line: number): void {
    if (target.t === 'name') { env.setLocal(target.name, value); return; }
    if (target.t === 'tuple' || target.t === 'list') {
      const items = iterableToArray(value, line);
      if (items.length !== target.items.length) {
        failAt(line, `cannot unpack ${items.length} values into ${target.items.length} names.`);
      }
      target.items.forEach((t, i) => this.assignTarget(env, t, items[i], line));
      return;
    }
    if (target.t === 'attr') {
      const obj = this.evalExpr(target.obj, env);
      this.setAttr(obj, target.name, value, line);
      return;
    }
    if (target.t === 'index' && target.index) {
      const obj = this.evalExpr(target.obj, env);
      const idx = this.evalExpr(target.index, env);
      if (Array.isArray(obj) && typeof idx === 'number') {
        let i = Math.floor(idx);
        if (i < 0) i += obj.length;
        while (obj.length <= i) obj.push(null);
        obj[i] = value; return;
      }
      if (obj instanceof Map) { obj.set(idx, value); return; }
      failAt(line, 'this value cannot be assigned by index.');
    }
    failAt(line, 'this assignment target is not supported.');
  }

  setAttr(obj: Value, name: string, value: Value, line: number): void {
    const inst = obj as UserInstance;
    if (typeof obj === 'object' && obj !== null && '__inst' in obj) { inst.dict.set(name, value); return; }
    const cam = obj as CameraObj;
    if (typeof obj === 'object' && obj !== null && '__camera' in obj) {
      if (name !== 'background_color') failAt(line, `camera.${name} is not supported in Studio.`);
      if (typeof value !== 'string') failAt(line, 'camera.background_color must be text like "#1a1a2e".');
      cam.background_color = value;
      return;
    }
    if (isMob(obj)) {
      if (name in obj.spec) { (obj.spec as unknown as Record<string, unknown>)[name] = value; return; }
      if (name in obj) { (obj as unknown as Record<string, unknown>)[name] = value; return; }
      failAt(line, `cannot set .${name} on a shape in Studio.`);
    }
    if (obj instanceof Vec && (name === 'x' || name === 'y' || name === 'z')) {
      obj[name] = toNum(value, line, `vector.${name}`);
      return;
    }
    failAt(line, `cannot set .${name} on ${describe(obj)}.`);
  }
  evalExpr(e: Expr, env: Env): Value {
    switch (e.t) {
      case 'num': return e.v;
      case 'str': return e.v;
      case 'lit': return e.v;
      case 'name': {
        const v = env.get(e.name);
        if (v === undefined) {
          failAt(e.line, `"${e.name}" is not defined — typo, or a name Studio does not support yet.`);
        }
        return v as Value;
      }
      case 'list': return e.items.map((x) => this.evalExpr(x, env));
      case 'tuple': return e.items.map((x) => this.evalExpr(x, env));
      case 'dict': {
        const m: MapVal = new Map();
        for (const [k, v] of e.pairs) m.set(this.evalExpr(k, env), this.evalExpr(v, env));
        return m;
      }
      case 'attr': return this.evalAttr(this.evalExpr(e.obj, env), e.name, e.line);
      case 'index': return this.evalIndex(e, env);
      case 'call': {
        const fn = this.evalExpr(e.fn, env);
        const args = e.args.map((a) => this.evalExpr(a, env));
        const kwargs = new Map<string, Value>();
        for (const [k, v] of e.kwargs) kwargs.set(k, this.evalExpr(v, env));
        const label = e.fn.t === 'name' ? e.fn.name : e.fn.t === 'attr' ? e.fn.name : 'that';
        return this.callValue(fn, args, kwargs, e.line, label);
      }
      case 'bin': {
        if (e.op === 'and') {
          const l = this.evalExpr(e.l, env);
          return truthy(l) ? this.evalExpr(e.r, env) : l;
        }
        if (e.op === 'or') {
          const l = this.evalExpr(e.l, env);
          return truthy(l) ? l : this.evalExpr(e.r, env);
        }
        return this.binop(e.op, this.evalExpr(e.l, env), this.evalExpr(e.r, env), e.line);
      }
      case 'unary': {
        const v = this.evalExpr(e.e, env);
        if (e.op === 'not') return !truthy(v);
        if (v instanceof Vec) return e.op === '-' ? new Vec(-v.x, -v.y, -v.z) : v;
        const n = toNum(v, e.line, 'a number');
        return e.op === '-' ? -n : n;
      }
      case 'compare': return this.compare(e.op, this.evalExpr(e.l, env), this.evalExpr(e.r, env), e.line);
      case 'ifexp': return truthy(this.evalExpr(e.cond, env)) ? this.evalExpr(e.then, env) : this.evalExpr(e.alt, env);
    }
  }
  evalIndex(e: Extract<Expr, { t: 'index' }>, env: Env): Value {
    const obj = this.evalExpr(e.obj, env);
    const sliceArr = (items: Value[]): Value => {
      const lo = e.index ? Math.floor(toNum(this.evalExpr(e.index, env), e.line, 'a slice bound')) : 0;
      const hi = e.hi ? Math.floor(toNum(this.evalExpr(e.hi, env), e.line, 'a slice bound')) : items.length;
      return items.slice(lo, hi);
    };
    if (e.slice) {
      if (Array.isArray(obj)) return sliceArr(obj);
      if (typeof obj === 'string') return [...obj].slice(
        e.index ? Math.floor(toNum(this.evalExpr(e.index, env), e.line, 'a slice bound')) : 0,
        e.hi ? Math.floor(toNum(this.evalExpr(e.hi, env), e.line, 'a slice bound')) : obj.length,
      ).join('');
      if (obj instanceof Vec) return sliceArr([obj.x, obj.y, obj.z]);
      failAt(e.line, 'this value cannot be sliced.');
    }
    if (!e.index) failAt(e.line, 'missing index.');
    const idx = this.evalExpr(e.index, env);
    if (obj instanceof Vec) {
      const i = Math.floor(toNum(idx, e.line, 'an index'));
      const comps = [obj.x, obj.y, obj.z];
      const j = i < 0 ? i + 3 : i;
      if (j < 0 || j > 2) failAt(e.line, `vector index ${i} is out of range (0..2).`);
      return comps[j];
    }
    if (Array.isArray(obj)) {
      const i = Math.floor(toNum(idx, e.line, 'an index'));
      const j = i < 0 ? i + obj.length : i;
      if (j < 0 || j >= obj.length) failAt(e.line, `list index ${i} is out of range.`);
      return obj[j];
    }
    if (typeof obj === 'string') {
      const i = Math.floor(toNum(idx, e.line, 'an index'));
      const j = i < 0 ? i + obj.length : i;
      if (j < 0 || j >= obj.length) failAt(e.line, `text index ${i} is out of range.`);
      return obj[j];
    }
    if (obj instanceof Map) return obj.has(idx) ? (obj.get(idx) as Value) : null;
    failAt(e.line, `${describe(obj)} cannot be indexed.`);
  }

  compare(op: string, l: Value, r: Value, line: number): boolean {
    if (op === '==') return deepEq(l, r);
    if (op === '!=') return !deepEq(l, r);
    if (op === 'in' || op === 'not in') {
      let found = false;
      if (Array.isArray(r)) found = r.some((x) => deepEq(x, l));
      else if (typeof r === 'string' && typeof l === 'string') found = r.includes(l);
      else if (r instanceof Map) found = r.has(l);
      else failAt(line, 'the "in" check needs a list or text on the right.');
      return op === 'in' ? found : !found;
    }
    const a = toNum(l, line, 'a comparison');
    const b = toNum(r, line, 'a comparison');
    switch (op) {
      case '<': return a < b;
      case '<=': return a <= b;
      case '>': return a > b;
      case '>=': return a >= b;
      default: return failAt(line, `unsupported comparison "${op}".`);
    }
  }
  binop(op: string, l: Value, r: Value, line: number): Value {
    const vec = (v: Value): Vec | null => {
      if (v instanceof Vec) return v;
      if (Array.isArray(v) && (l instanceof Vec || r instanceof Vec)) {
        const ns = v.map((x) => (typeof x === 'number' ? x : NaN));
        if (ns.some((n) => Number.isNaN(n))) return null;
        return new Vec(ns[0] ?? 0, ns[1] ?? 0, ns[2] ?? 0);
      }
      return null;
    };
    const lv = vec(l); const rv = vec(r);
    if (lv && rv) {
      switch (op) {
        case '+': return new Vec(lv.x + rv.x, lv.y + rv.y, lv.z + rv.z);
        case '-': return new Vec(lv.x - rv.x, lv.y - rv.y, lv.z - rv.z);
        case '*': failAt(line, 'vectors cannot be multiplied together — scale one with a number.');
        case '/': failAt(line, 'vectors cannot be divided by vectors.');
        default: failAt(line, `unsupported vector operation "${op}".`);
      }
    }
    if (lv && typeof r === 'number') {
      if (op === '*') return new Vec(lv.x * r, lv.y * r, lv.z * r);
      if (op === '/') { if (r === 0) failAt(line, 'division by zero.'); return new Vec(lv.x / r, lv.y / r, lv.z / r); }
      if (op === '//') { if (r === 0) failAt(line, 'division by zero.'); return new Vec(Math.floor(lv.x / r), Math.floor(lv.y / r), Math.floor(lv.z / r)); }
      if (op === '%') { if (r === 0) failAt(line, 'division by zero.'); return new Vec(lv.x % r, lv.y % r, lv.z % r); }
      if (op === '**') return new Vec(Math.pow(lv.x, r), Math.pow(lv.y, r), Math.pow(lv.z, r));
      failAt(line, `unsupported vector operation "${op}".`);
    }
    if (rv && typeof l === 'number') {
      if (op === '*') return new Vec(l * rv.x, l * rv.y, l * rv.z);
      failAt(line, `unsupported operation "${op}" for a number and a vector.`);
    }
    if (typeof l === 'string' && typeof r === 'string' && op === '+') return l + r;
    if (Array.isArray(l) && Array.isArray(r) && op === '+') return [...l, ...r];
    if (Array.isArray(l) && typeof r === 'number' && op === '*') {
      const n = Math.floor(r);
      if (n < 0 || l.length * n > 10000) failAt(line, 'that list repeat is too large.');
      return Array.from({ length: n }, () => [...l]).flat();
    }
    const a = toNum(l, line, 'a number');
    const b = toNum(r, line, 'a number');
    switch (op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': if (b === 0) failAt(line, 'division by zero.'); return a / b;
      case '//': if (b === 0) failAt(line, 'division by zero.'); return Math.floor(a / b);
      case '%': if (b === 0) failAt(line, 'division by zero.'); return a % b;
      case '**': return Math.pow(a, b);
      default: return failAt(line, `unsupported operation "${op}".`);
    }
  }
  evalAttr(obj: Value, name: string, line: number): Value {
    if (isMob(obj)) {
      if (name === 'animate') {
        return { __animate: true, target: obj, state: cloneMob(obj) } as AnimateBuilder;
      }
      if (MOB_METHODS.has(name)) {
        return nat(name, (args, kwargs) => this.applyMobMethod(obj, name, args, kwargs, line));
      }
      if (name in obj) return (obj as unknown as Record<string, Value>)[name] as Value;
      if (name in obj.spec) return (obj.spec as unknown as Record<string, Value>)[name] as Value;
      failAt(line, `.${name}() is not supported on shapes in Studio yet — see the supported list below the editor.`);
    }
    const builder = obj as AnimateBuilder;
    if (typeof obj === 'object' && obj !== null && '__animate' in obj) {
      if (MOB_METHODS.has(name)) {
        return nat(name, (args, kwargs) => {
          this.applyMobMethod(builder.state, name, args, kwargs, line);
          return builder;
        });
      }
      failAt(line, `.animate.${name}() is not supported in Studio yet.`);
    }
    const inst = obj as UserInstance;
    if (typeof obj === 'object' && obj !== null && '__inst' in obj) {
      if (inst.dict.has(name)) return inst.dict.get(name) as Value;
      const m = inst.cls.methods.get(name);
      if (m) return { __bound: true, inst, fn: m } as BoundMethod;
      if (inst.scene && (name === 'play' || name === 'wait' || name === 'add' || name === 'remove')) {
        return nat(name, (args, kwargs) => this.sceneMethod(inst, name, args, kwargs, line));
      }
      failAt(line, `the scene has no .${name} — check for a typo or define it with def ${name}(self):.`);
    }
    const mod = obj as ModuleObj;
    if (typeof obj === 'object' && obj !== null && '__mod' in obj) return this.moduleAttr(mod, name, line);
    const cam = obj as CameraObj;
    if (typeof obj === 'object' && obj !== null && '__camera' in obj) {
      if (name === 'background_color') return cam.background_color;
      failAt(line, `camera.${name} is not supported in Studio.`);
    }
    if (obj instanceof Vec) {
      if (name === 'x') return obj.x;
      if (name === 'y') return obj.y;
      if (name === 'z') return obj.z;
      failAt(line, `vectors have no .${name} in Studio.`);
    }
    if (Array.isArray(obj)) {
      if (name === 'append') return nat('append', (args) => { obj.push(args[0] ?? null); return null; });
      if (name === 'extend') return nat('extend', (args, _k, ln) => { obj.push(...iterableToArray(args[0] ?? null, ln)); return null; });
      if (name === 'copy') return nat('copy', () => [...obj]);
      if (name === 'pop') return nat('pop', () => (obj.length ? obj.pop() as Value : null));
      failAt(line, `lists have no .${name}() in Studio yet (append works).`);
    }
    if (typeof obj === 'string') {
      if (name === 'upper') return nat('upper', () => obj.toUpperCase());
      if (name === 'lower') return nat('lower', () => obj.toLowerCase());
      if (name === 'strip') return nat('strip', () => obj.trim());
      failAt(line, `text has no .${name}() in Studio yet.`);
    }
    failAt(line, `${describe(obj)} has no .${name} in Studio.`);
  }
  callValue(fn: Value, args: Value[], kwargs: Map<string, Value>, line: number, label: string): Value {
    const nf = fn as NativeFn;
    if (typeof fn === 'object' && fn !== null && '__nat' in fn) return nf.fn(args, kwargs, line);
    const bm = fn as BoundMethod;
    if (typeof fn === 'object' && fn !== null && '__bound' in fn) {
      return this.callUserFunction(bm.fn, bm.inst, args, kwargs, line);
    }
    const uf = fn as UserFunction;
    if (typeof fn === 'object' && fn !== null && '__ufn' in fn) {
      return this.callUserFunction(uf, null, args, kwargs, line);
    }
    const cls = fn as UserClass;
    if (typeof fn === 'object' && fn !== null && '__cls' in fn) {
      const inst: UserInstance = { __inst: true, cls, dict: new Map() };
      const init = cls.methods.get('__init__');
      if (init) this.callUserFunction(init, inst, args, kwargs, line);
      else if (args.length || kwargs.size) failAt(line, `${cls.name} takes no arguments here.`);
      return inst;
    }
    failAt(line, `${label} is ${describe(fn)}, not something that can be called.`);
  }

  callUserFunction(
    fn: UserFunction, inst: UserInstance | null,
    args: Value[], kwargs: Map<string, Value>, line: number,
  ): Value {
    if (this.depth >= MAX_DEPTH) failAt(line, 'method calls nested too deep (over 64) — likely infinite recursion.');
    const local = new Env(fn.env);
    if (inst) local.setLocal('self', inst);
    for (let i = 0; i < fn.params.length; i++) {
      const param = fn.params[i];
      let v: Value | undefined;
      const argIdx = i - (inst ? 1 : 0);
      if (inst && i === 0) v = inst;
      else if (argIdx >= 0 && argIdx < args.length) v = args[argIdx];
      else if (kwargs.has(param.name)) v = kwargs.get(param.name);
      else if (param.default) v = this.evalExpr(param.default, fn.env);
      if (v === undefined) failAt(line, `${fn.name}() is missing its "${param.name}" argument.`);
      local.setLocal(param.name, v as Value);
      kwargs.delete(param.name);
    }
    if (args.length > fn.params.length - (inst ? 1 : 0)) failAt(line, `${fn.name}() got too many arguments.`);
    if (kwargs.size) failAt(line, `${fn.name}() got an unexpected argument "${[...kwargs.keys()][0]}".`);
    this.depth++;
    try {
      this.execBlock(fn.body, local);
    } catch (e) {
      if (e instanceof ReturnSignal) return e.value;
      if (e instanceof BreakSignal || e instanceof ContinueSignal) {
        failAt(line, 'break/continue outside a loop.');
      }
      throw e;
    } finally {
      this.depth--;
    }
    return null;
  }
  applyMobMethod(mob: Mob, name: string, args: Value[], kwargs: Map<string, Value>, line: number): Value {
    const num01 = (v: Value, what: string): number => {
      const n = toNum(v, line, what);
      if (n < 0 || n > 1) failAt(line, `${what} must be between 0 and 1.`);
      return n;
    };
    switch (name) {
      case 'scale': {
        const f = toNum(args[0], line, 'a scale factor');
        if (!(f > 0) || f > 20) failAt(line, 'scale factor must be between 0 and 20.');
        applyScale(mob, f); return mob;
      }
      case 'shift': {
        const sum = new Vec(0, 0, 0);
        for (const a of args) { const v = toVec(a, line); sum.x += v.x; sum.y += v.y; sum.z += v.z; }
        applyShift(mob, sum); return mob;
      }
      case 'move_to': applyMoveTo(mob, toVec(args[0], line)); return mob;
      case 'rotate': {
        const ang = toNum(args[0], line, 'an angle');
        const about = kwargs.get('about_point') ? toVec(kwargs.get('about_point') as Value, line)
          : args[2] !== undefined ? toVec(args[2], line) : undefined;
        applyRotate(mob, ang, about); return mob;
      }
      case 'set_color': {
        const c = resolveColor(args[0] ?? kwargs.get('color'), line);
        mob.spec.color = c; mob.spec.fillColor = c; return mob;
      }
      case 'set_fill': {
        const c = kwargs.get('color') ?? kwargs.get('fill_color')
          ?? (typeof args[0] === 'string' ? args[0] : undefined);
        if (c !== undefined) mob.spec.fillColor = resolveColor(c, line);
        const o = kwargs.get('fill_opacity') ?? kwargs.get('opacity')
          ?? (typeof args[1] === 'number' ? args[1] : typeof args[0] === 'number' ? args[0] : undefined);
        if (o !== undefined) mob.spec.fillOpacity = num01(o, 'fill opacity');
        return mob;
      }
      case 'set_stroke': {
        const c = kwargs.get('color') ?? kwargs.get('stroke_color')
          ?? (typeof args[0] === 'string' ? args[0] : undefined);
        if (c !== undefined) mob.spec.color = resolveColor(c, line);
        const w = kwargs.get('width') ?? kwargs.get('stroke_width')
          ?? (typeof args[1] === 'number' ? args[1] : typeof args[0] === 'number' ? args[0] : undefined);
        if (w !== undefined) mob.spec.strokeWidth = toNum(w, line, 'stroke width');
        return mob;
      }
      case 'set_opacity': {
        const o = args[0] ?? kwargs.get('opacity');
        if (o === undefined) failAt(line, 'set_opacity needs a number between 0 and 1.');
        mob.opacity = num01(o as Value, 'opacity'); return mob;
      }
      case 'to_edge': {
        const dir = toVec(args[0], line);
        const buff = typeof kwargs.get('buff') === 'number' ? (kwargs.get('buff') as number)
          : typeof args[1] === 'number' ? args[1] : 0.5;
        applyToEdge(mob, dir, buff); return mob;
      }
      case 'to_corner': {
        const dir = toVec(args[0], line);
        const b = kwargs.get('buff') ?? args[1];
        let bx = 0.5; let by = 0.5;
        if (typeof b === 'number') { bx = b; by = b; }
        else if (b !== undefined) { const v = toVec(b, line); bx = v.x; by = v.y; }
        applyToCorner(mob, dir, bx, by); return mob;
      }
      case 'next_to': {
        const target = args[0];
        const tb: BBox = isMob(target) ? bboxOf(target) : (() => {
          const p = toVec(target, line);
          return { minX: p.x, minY: p.y, maxX: p.x, maxY: p.y };
        })();
        const dir = args[1] !== undefined ? toVec(args[1], line) : new Vec(1, 0, 0);
        const buff = typeof kwargs.get('buff') === 'number' ? (kwargs.get('buff') as number)
          : typeof args[2] === 'number' ? args[2] : 0.25;
        applyNextTo(mob, tb, dir, buff); return mob;
      }
      case 'get_center': return centerOf(mob);
      case 'get_width': { const b = bboxOf(mob); return b.maxX - b.minX; }
      case 'get_height': { const b = bboxOf(mob); return b.maxY - b.minY; }
      case 'copy': {
        const c = cloneMob(mob);
        const rename = (m: Mob): void => {
          m.name = `o${++this.uidSeq}`;
          m.children?.forEach(rename);
        };
        rename(c);
        if (++this.created > MAX_OBJECTS) failAt(line, `too many shapes (over ${MAX_OBJECTS}).`);
        return c;
      }
      case 'set_points_as_corners': {
        const pts = iterableToArray(args[0], line);
        mob.spec.kind = 'path';
        mob.spec.closed = false;
        mob.spec.points = pts.map((p) => { const v = toVec(p, line); return [v.x, v.y] as [number, number]; });
        mob.x = 0; mob.y = 0; mob.scale = 1; mob.rot = 0;
        return mob;
      }
      case 'add': {
        if (mob.spec.kind !== 'group') failAt(line, '.add() works on VGroup shapes in Studio.');
        for (const a of args) {
          if (!isMob(a)) failAt(line, 'VGroup.add() takes shapes.');
          (mob.children ??= []).push(a);
        }
        return mob;
      }
      case 'remove': {
        if (mob.spec.kind !== 'group') failAt(line, '.remove() works on VGroup shapes in Studio.');
        mob.children = (mob.children ?? []).filter((c) => !args.includes(c));
        return mob;
      }
      case 'set_z_index': return mob;
      default: return failAt(line, `.${name}() is not supported in Studio yet.`);
    }
  }
  collectFadeUids(mob: Mob): string[] {
    const out: string[] = [];
    const walk = (m: Mob): void => {
      if (this.scene.has(m.name)) out.push(m.name);
      m.children?.forEach(walk);
    };
    walk(mob);
    return [...new Set(out)];
  }

  sceneMethod(
    inst: UserInstance, name: string,
    args: Value[], kwargs: Map<string, Value>, line: number,
  ): Value {
    if (name === 'wait') {
      const dur = args[0] !== undefined ? toNum(args[0], line, 'a wait time') : 1;
      if (dur < 0 || dur > MAX_WAIT) failAt(line, `wait time must be between 0 and ${MAX_WAIT}s.`);
      this.commitStep(dur, [], this.snapshot(), this.snapshot());
      return null;
    }
    if (name === 'add') {
      for (const a of args) {
        if (!isMob(a)) failAt(line, 'self.add() takes shapes.');
        this.scene.set(a.name, a);
      }
      return inst;
    }
    if (name === 'remove') {
      for (const a of args) {
        if (!isMob(a)) failAt(line, 'self.remove() takes shapes.');
        for (const uid of this.collectFadeUids(a)) this.scene.delete(uid);
      }
      return inst;
    }
    // play
    const rt = kwargs.get('run_time');
    const duration = rt !== undefined ? toNum(rt, line, 'run_time') : 1;
    if (!(duration > 0) || duration > MAX_PLAY) {
      failAt(line, `run_time must be between 0 and ${MAX_PLAY}s.`);
    }
    if (!args.length) failAt(line, 'self.play() needs at least one animation, like Create(shape).');
    const before = this.snapshot();
    const actions: StepAction[] = [];
    for (const arg of args) {
      const builder = arg as AnimateBuilder;
      if (typeof arg === 'object' && arg !== null && '__animate' in arg) {
        assignMob(builder.target, cloneMob(builder.state));
        this.scene.set(builder.target.name, builder.target);
        actions.push({ kind: 'transform', name: builder.target.name, shiftX: 0, shiftY: 0 });
        continue;
      }
      const anim = arg as AnimValue;
      if (typeof arg !== 'object' || arg === null || !('__anim' in arg)) {
        failAt(line, 'self.play() arguments must be animations like Create(shape), FadeIn(shape) or shape.animate.scale(2).');
      }
      const t = anim.target;
      switch (anim.kind) {
        case 'create': case 'grow': case 'write': case 'fadein': case 'add':
          this.scene.set(t.name, t);
          actions.push({ kind: anim.kind, name: t.name, shiftX: anim.shiftX, shiftY: anim.shiftY });
          break;
        case 'fadeout': {
          const uids = this.collectFadeUids(t);
          if (!uids.length) failAt(line, 'FadeOut target is not on stage yet.');
          for (const uid of uids) {
            this.scene.delete(uid);
            actions.push({ kind: 'fadeout', name: uid, shiftX: 0, shiftY: 0 });
          }
          break;
        }
        case 'transform': {
          if (!anim.targetState) failAt(line, 'Transform needs a target shape.');
          assignMob(t, cloneMob(anim.targetState));
          this.scene.set(t.name, t);
          actions.push({ kind: 'transform', name: t.name, shiftX: 0, shiftY: 0 });
          break;
        }
      }
    }
    this.commitStep(duration, actions, before, this.snapshot());
    return null;
  }
  constructShape(name: string, args: Value[], kwargs: Map<string, Value>, line: number): Mob {
    const kw = (k: string): Value | undefined => kwargs.get(k);
    const firstStr = (): Value | undefined => args.find((a) => typeof a === 'string');
    const numAt = (i: number, dflt: number): number => (typeof args[i] === 'number' ? (args[i] as number) : dflt);
    const kwNum = (k: string, dflt: number): number => {
      const v = kw(k);
      return v === undefined ? dflt : toNum(v, line, k);
    };
    const style = (mob: Mob, colorVal: Value | undefined): Mob => {
      if (colorVal !== undefined) {
        const c = resolveColor(colorVal, line);
        mob.spec.color = c; mob.spec.fillColor = c;
      }
      const fo = kw('fill_opacity');
      if (fo !== undefined) {
        const n = toNum(fo, line, 'fill_opacity');
        if (n < 0 || n > 1) failAt(line, 'fill_opacity must be between 0 and 1.');
        mob.spec.fillOpacity = n;
      }
      const sw = kw('stroke_width');
      if (sw !== undefined) mob.spec.strokeWidth = toNum(sw, line, 'stroke_width');
      const fc = kw('fill_color');
      if (fc !== undefined) mob.spec.fillColor = resolveColor(fc, line);
      const sc = kw('stroke_color');
      if (sc !== undefined) mob.spec.color = resolveColor(sc, line);
      const op = kw('opacity');
      if (op !== undefined) {
        const n = toNum(op, line, 'opacity');
        if (n < 0 || n > 1) failAt(line, 'opacity must be between 0 and 1.');
        mob.opacity = n;
      }
      return mob;
    };
    const colorVal = (): Value | undefined => kw('color') ?? firstStr();
    const vecArgs = (): Value[] => args.filter((a) => a instanceof Vec || Array.isArray(a) || isMob(a));

    switch (name) {
      case 'Circle': {
        const mob = this.makeMob('circle');
        mob.spec.radius = kwNum('radius', numAt(0, 1));
        const c = kw('arc_center') ?? vecArgs()[0];
        if (c !== undefined && !(typeof c === 'number')) { const v = toVec(c, line); mob.x = v.x; mob.y = v.y; }
        return style(mob, colorVal());
      }
      case 'Square': {
        const mob = this.makeMob('square');
        const side = kwNum('side_length', numAt(0, 2));
        mob.spec.width = side; mob.spec.height = side;
        return style(mob, colorVal());
      }
      case 'Rectangle': {
        const mob = this.makeMob('rectangle');
        mob.spec.width = kwNum('width', numAt(0, 3));
        mob.spec.height = kwNum('height', typeof args[1] === 'number' ? (args[1] as number) : 2);
        return style(mob, colorVal());
      }
      case 'Triangle': {
        const mob = this.makeMob('triangle');
        mob.spec.radius = kwNum('radius', numAt(0, 1));
        return style(mob, colorVal());
      }
      case 'RegularPolygon': {
        const mob = this.makeMob('polygon');
        const nRaw = kw('n') ?? kw('sides') ?? numAt(0, 5);
        const n = Math.round(toNum(nRaw, line, 'sides'));
        if (n < 3 || n > 32) failAt(line, 'RegularPolygon sides must be between 3 and 32.');
        mob.spec.sides = n;
        mob.spec.radius = kwNum('radius', typeof args[1] === 'number' ? (args[1] as number) : 1);
        return style(mob, colorVal());
      }
      case 'Dot': {
        const mob = this.makeMob('dot');
        const c = vecArgs()[0];
        if (c !== undefined) { const v = toVec(c, line); mob.x = v.x; mob.y = v.y; }
        mob.spec.radius = kwNum('radius', 0.12);
        return style(mob, colorVal());
      }
      case 'Line': case 'DashedLine': case 'Arrow': {
        const mob = this.makeMob(name === 'Arrow' ? 'arrow' : 'line');
        const start = kw('start') ?? vecArgs()[0];
        const end = kw('end') ?? vecArgs()[1];
        if (start === undefined || end === undefined) {
          failAt(line, `${name} needs a start and an end point, like ${name}(LEFT, RIGHT).`);
        }
        let p1 = toVec(start as Value, line);
        let p2 = toVec(end as Value, line);
        const buff = kw('buff');
        if (buff !== undefined) {
          const b = toNum(buff, line, 'buff');
          const dx = p2.x - p1.x; const dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy);
          if (len > 0 && b > 0) {
            const trim = Math.min(b, len * 0.45);
            const ux = dx / len; const uy = dy / len;
            p1 = new Vec(p1.x + ux * trim, p1.y + uy * trim, 0);
            p2 = new Vec(p2.x - ux * trim, p2.y - uy * trim, 0);
          }
        }
        mob.spec.points = [[p1.x, p1.y], [p2.x, p2.y]];
        if (kw('stroke_width') === undefined) mob.spec.strokeWidth = 4;
        if (name === 'DashedLine') {
          mob.spec.dashed = true;
          mob.spec.dashLength = kw('dash_length') !== undefined ? toNum(kw('dash_length') as Value, line, 'dash_length') : 0.12;
        }
        if (name === 'Arrow') {
          const tr = kw('max_tip_length_to_length_ratio');
          if (tr !== undefined) mob.spec.tipRatio = toNum(tr, line, 'max_tip_length_to_length_ratio');
        }
        return style(mob, colorVal());
      }
      case 'Polygon': {
        const mob = this.makeMob('path');
        const pts = vecArgs().map((a) => { const v = toVec(a, line); return [v.x, v.y] as [number, number]; });
        if (pts.length < 3) failAt(line, 'Polygon needs at least 3 points.');
        mob.spec.points = pts;
        mob.spec.closed = true;
        return style(mob, colorVal());
      }
      case 'VMobject': {
        const mob = this.makeMob('path');
        mob.spec.closed = false;
        return style(mob, colorVal());
      }
      case 'Ellipse': {
        const mob = this.makeMob('ellipse');
        mob.spec.width = kwNum('width', numAt(0, 2));
        mob.spec.height = kwNum('height', typeof args[1] === 'number' ? (args[1] as number) : 1);
        return style(mob, colorVal());
      }
      case 'Text': case 'MathTex': {
        const mob = this.makeMob('text');
        let textVal: Value | undefined = kw('text') ?? args[0];
        if (name === 'MathTex') {
          const parts = args.filter((a) => typeof a === 'string') as string[];
          if (!parts.length) failAt(line, 'MathTex needs text like MathTex(r"\\theta_1").');
          textVal = prettyTex(parts.join(' '));
        }
        if (typeof textVal !== 'string') failAt(line, `${name} needs text, like ${name}("hello").`);
        if ((textVal as string).length > 200) failAt(line, 'that text is over 200 characters — Studio caps labels there.');
        mob.spec.text = textVal as string;
        const fs = kw('font_size') !== undefined ? toNum(kw('font_size') as Value, line, 'font_size') : 48;
        if (fs < 6 || fs > 300) failAt(line, 'font_size must be between 6 and 300.');
        mob.spec.fontSize = fs;
        const c = kw('color') ?? (name === 'Text' && typeof args[1] === 'string' ? args[1] : args.find((a) => typeof a === 'string' && a !== textVal));
        return style(mob, c);
      }
      case 'VGroup': {
        const mob = this.makeMob('group');
        const kids = args.filter((a) => isMob(a)) as Mob[];
        if (kids.length !== args.length) failAt(line, 'VGroup() takes only shapes.');
        mob.children = kids;
        return mob;
      }
      case 'Angle': {
        const l1 = args[0]; const l2 = args[1];
        if (!isMob(l1) || !isMob(l2) || l1.spec.points.length < 2 || l2.spec.points.length < 2) {
          failAt(line, 'Angle needs two Line shapes, like Angle(line1, line2).');
        }
        const ends = (m: Mob) => m.spec.points.slice(0, 2) as [number, number][];
        let best: { d: number; v: [number, number]; a: [number, number]; b: [number, number] } | null = null;
        for (const pa of ends(l1)) for (const pb of ends(l2)) {
          const d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]);
          if (!best || d < best.d) {
            best = {
              d, v: pa,
              a: ends(l1).find((p) => p !== pa) ?? pa,
              b: ends(l2).find((p) => p !== pb) ?? pb,
            };
          }
        }
        const vx = best!.v[0]; const vy = best!.v[1];
        const a1 = Math.atan2(best!.a[1] - vy, best!.a[0] - vx);
        const a2 = Math.atan2(best!.b[1] - vy, best!.b[0] - vx);
        let sweep = a2 - a1;
        while (sweep > Math.PI) sweep -= 2 * Math.PI;
        while (sweep < -Math.PI) sweep += 2 * Math.PI;
        const radius = kw('radius') !== undefined ? toNum(kw('radius') as Value, line, 'radius') : 0.6;
        const steps = Math.max(8, Math.ceil(Math.abs(sweep) / 0.12));
        const pts: [number, number][] = [];
        for (let i = 0; i <= steps; i++) {
          const a = a1 + (sweep * i) / steps;
          pts.push([vx + radius * Math.cos(a), vy + radius * Math.sin(a)]);
        }
        void a2;
        const mob = this.makeMob('path');
        mob.spec.points = pts;
        mob.spec.closed = false;
        return style(mob, colorVal());
      }
      default:
        return failAt(line, `${name} is not supported in Studio yet.`);
    }
  }
  animConstructor(label: string, kind: ActionKind): NativeFn {
    return nat(label, (args, kwargs, line) => {
      const target = args[0];
      if (!isMob(target)) failAt(line, `${label} needs a shape, like ${label}(my_shape).`);
      const av: AnimValue = { __anim: true, kind, target: target as Mob, shiftX: 0, shiftY: 0 };
      if (kind === 'fadein') {
        const sh = kwargs.get('shift');
        if (sh !== undefined) { const v = toVec(sh, line); av.shiftX = v.x; av.shiftY = v.y; }
      }
      if (kind === 'transform') {
        const t = args[1];
        if (!isMob(t)) failAt(line, 'Transform needs a target shape second, like Transform(a, b).');
        av.targetState = cloneMob(t as Mob);
      }
      return av;
    });
  }

  moduleAttr(mod: ModuleObj, name: string, line: number): Value {
    const oneNum = (label: string, f: (n: number) => number): NativeFn =>
      nat(label, (args, _k, ln) => f(toNum(args[0], ln, 'a number')));
    if (mod.name === 'np') {
      if (name === 'array') return nat('array', (args, _k, ln) => {
        const v = args[0];
        if (!Array.isArray(v)) failAt(ln, 'np.array needs a list like np.array([1, 0, 0]).');
        const arr = v as Value[];
        if (arr.every((x) => typeof x === 'number')) {
          return new Vec((arr[0] as number) ?? 0, (arr[1] as number) ?? 0, (arr[2] as number) ?? 0);
        }
        return arr;
      });
      if (name === 'arctan2') return nat('arctan2', (args, _k, ln) =>
        Math.atan2(toNum(args[0], ln, 'a number'), toNum(args[1], ln, 'a number')));
      if (name === 'sin') return oneNum('sin', Math.sin);
      if (name === 'cos') return oneNum('cos', Math.cos);
      if (name === 'sqrt') return oneNum('sqrt', (n) => { if (n < 0) failAt(line, 'sqrt of a negative number.'); return Math.sqrt(n); });
      if (name === 'abs') return oneNum('abs', Math.abs);
      if (name === 'floor') return oneNum('floor', Math.floor);
      if (name === 'ceil') return oneNum('ceil', Math.ceil);
      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      if (name === 'random') return { __mod: true, name: 'np.random' } as ModuleObj;
      if (name === 'linalg') return { __mod: true, name: 'np.linalg' } as ModuleObj;
      if (name === 'zeros' || name === 'ones') {
        const fill = name === 'zeros' ? 0 : 1;
        return nat(name, (args, _k, ln) => {
          const n = Math.floor(toNum(args[0], ln, 'a size'));
          if (n < 0 || n > 10000) failAt(ln, 'that array size is too large.');
          return Array.from({ length: n }, () => fill);
        });
      }
      failAt(line, `np.${name} is not supported in Studio yet (array, arctan2, random, sin/cos work).`);
    }
    if (mod.name === 'np.random') {
      if (name === 'seed') return nat('seed', (args, _k, ln) => {
        this.rngState = (Math.floor(toNum(args[0], ln, 'a seed')) >>> 0) || 123456789;
        return null;
      });
      if (name === 'rand') return nat('rand', (args, _k, ln) => {
        if (!args.length) return this.nextRandom();
        let count = 1;
        for (const a of args) {
          const n = Math.floor(toNum(a, ln, 'a size'));
          if (n < 0 || n > 10000) failAt(ln, 'that random array is too large.');
          count *= n;
        }
        return Array.from({ length: count }, () => this.nextRandom());
      });
      if (name === 'randint') return nat('randint', (args, _k, ln) => {
        const lo = toNum(args[0], ln, 'a number');
        const hi = args[1] !== undefined ? toNum(args[1], ln, 'a number') : 0;
        return hi > lo ? Math.floor(lo + this.nextRandom() * (hi - lo)) : Math.floor(this.nextRandom() * lo);
      });
      if (name === 'uniform') return nat('uniform', (args, _k, ln) => {
        const a = toNum(args[0], ln, 'a number');
        const b = args[1] !== undefined ? toNum(args[1], ln, 'a number') : 1;
        return a + this.nextRandom() * (b - a);
      });
      failAt(line, `np.random.${name} is not supported in Studio yet (seed, rand, randint work).`);
    }
    if (mod.name === 'np.linalg') {
      if (name === 'norm') return nat('norm', (args, _k, ln) => {
        const v = args[0];
        if (v instanceof Vec) return Math.hypot(v.x, v.y, v.z);
        if (Array.isArray(v)) return Math.hypot(...v.map((x) => toNum(x, ln, 'a number')));
        failAt(ln, 'np.linalg.norm needs a vector.');
      });
      failAt(line, `np.linalg.${name} is not supported in Studio yet (norm works).`);
    }
    return failAt(line, `module "${mod.name}" has no .${name} in Studio.`);
  }
  buildGlobals(): void {
    const g = this.globals;
    const set = (name: string, v: Value): void => { g.setLocal(name, v); };
    for (const [k, hex] of Object.entries(COLORS)) set(k, hex);
    const D = Math.SQRT1_2;
    set('RIGHT', new Vec(1, 0, 0)); set('LEFT', new Vec(-1, 0, 0));
    set('UP', new Vec(0, 1, 0)); set('DOWN', new Vec(0, -1, 0));
    set('ORIGIN', new Vec(0, 0, 0));
    set('DL', new Vec(-D, -D, 0)); set('DR', new Vec(D, -D, 0));
    set('UL', new Vec(-D, D, 0)); set('UR', new Vec(D, D, 0));
    set('PI', Math.PI); set('E', Math.E); set('TAU', Math.PI * 2);
    set('Scene', { __cls: true, name: 'Scene', methods: new Map() } as UserClass);
    set('np', { __mod: true, name: 'np' } as ModuleObj);
    set('normalize', nat('normalize', (args, _k, ln) => {
      const v = toVec(args[0], ln);
      const len = Math.hypot(v.x, v.y, v.z);
      if (len === 0) failAt(ln, 'cannot normalize a zero vector.');
      return new Vec(v.x / len, v.y / len, v.z / len);
    }));
    set('range', nat('range', (args, _k, ln) => {
      const nums = args.map((a) => Math.floor(toNum(a, ln, 'a number')));
      let [start, stop, step] = [0, 0, 1];
      if (nums.length === 1) { stop = nums[0]; }
      else if (nums.length >= 2) { [start, stop] = nums; step = nums[2] ?? 1; }
      if (step === 0) failAt(ln, 'range step cannot be 0.');
      const out: Value[] = [];
      for (let x = start; step > 0 ? x < stop : x > stop; x += step) {
        out.push(x);
        if (out.length > 10000) failAt(ln, 'that range is too large.');
      }
      return out;
    }));
    set('len', nat('len', (args, _k, ln) => {
      const v = args[0];
      if (Array.isArray(v) || typeof v === 'string') return v.length;
      if (v instanceof Vec) return 3;
      if (v instanceof Map) return v.size;
      return failAt(ln, 'len() needs a list or text.');
    }));
    const fold = (label: string, f: (a: number, b: number) => number): NativeFn =>
      nat(label, (args, _k, ln) => {
        if (!args.length) failAt(ln, `${label}() needs at least one number.`);
        return args.map((a) => toNum(a, ln, 'a number')).reduce(f);
      });
    set('min', fold('min', Math.min));
    set('max', fold('max', Math.max));
    set('abs', nat('abs', (args, _k, ln) => Math.abs(toNum(args[0], ln, 'a number'))));
    set('int', nat('int', (args, _k, ln) => {
      const v = args[0];
      if (typeof v === 'number') return Math.floor(v);
      if (typeof v === 'string') { const n = Number.parseFloat(v); if (Number.isNaN(n)) failAt(ln, `int("${v}") does not parse.`); return Math.floor(n); }
      return failAt(ln, 'int() needs a number or text.');
    }));
    set('float', nat('float', (args, _k, ln) => toNum(args[0] ?? (typeof args[0] === 'string' ? Number.parseFloat(args[0] as string) : NaN), ln, 'a number')));
    set('str', nat('str', (args) => {
      const v = args[0];
      if (v === null) return 'None';
      if (v instanceof Vec) return `[${v.x} ${v.y} ${v.z}]`;
      if (Array.isArray(v)) return `[${v.map((x) => (typeof x === 'string' ? x : String(x))).join(', ')}]`;
      return String(v);
    }));
    set('print', nat('print', () => null));
    set('list', nat('list', (args, _k, ln) => iterableToArray(args[0], ln)));
    set('tuple', nat('tuple', (args, _k, ln) => iterableToArray(args[0], ln)));
    set('enumerate', nat('enumerate', (args, _k, ln) =>
      iterableToArray(args[0], ln).map((x, i) => [i, x] as Value[])));
    set('zip', nat('zip', (args, _k, ln) => {
      const lists = args.map((a) => iterableToArray(a, ln));
      const n = Math.min(...lists.map((l) => l.length), 10000);
      return Array.from({ length: Math.max(0, n) }, (_x, i) => lists.map((l) => l[i]) as Value[]);
    }));
    set('bool', nat('bool', (args) => truthy(args[0] ?? null)));
    set('sum', nat('sum', (args, _k, ln) =>
      iterableToArray(args[0], ln).reduce<number>((acc, x) => acc + toNum(x, ln, 'a number'), 0)));
    const shapes = [
      'Circle', 'Square', 'Rectangle', 'Triangle', 'RegularPolygon', 'Line',
      'DashedLine', 'Arrow', 'Polygon', 'VMobject', 'Ellipse', 'Dot',
      'Text', 'MathTex', 'VGroup', 'Angle',
    ];
    for (const name of shapes) {
      set(name, nat(name, (args, kwargs, ln) => this.constructShape(name, args, kwargs, ln)));
    }
    set('Create', this.animConstructor('Create', 'create'));
    set('FadeIn', this.animConstructor('FadeIn', 'fadein'));
    set('FadeOut', this.animConstructor('FadeOut', 'fadeout'));
    set('Write', this.animConstructor('Write', 'write'));
    set('GrowFromCenter', this.animConstructor('GrowFromCenter', 'grow'));
    set('Transform', this.animConstructor('Transform', 'transform'));
    set('ReplacementTransform', this.animConstructor('ReplacementTransform', 'transform'));
  }
}

const MOB_METHODS = new Set([
  'scale', 'shift', 'move_to', 'set_color', 'set_fill', 'set_stroke',
  'set_opacity', 'rotate', 'to_edge', 'to_corner', 'next_to', 'get_center',
  'copy', 'get_width', 'get_height', 'set_points_as_corners', 'add',
  'remove', 'set_z_index',
]);

function prettify(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').trim() || name;
}

export function compileStudioProgram(code: string): StudioProgram {
  if (code.length > 40000) failAt(1, 'that code is over 40000 characters — Studio caps a scene there.');
  if (code.split('\n').length > 800) failAt(1, 'that code is over 800 lines — Studio caps a scene there.');
  const stmts = parseProgram(code);
  const interp = new Interpreter();
  try {
    interp.execBlock(stmts, interp.globals);
  } catch (e) {
    if (e instanceof ReturnSignal) failAt(1, 'return outside a method does nothing here — put it inside a def.');
    if (e instanceof BreakSignal || e instanceof ContinueSignal) failAt(1, 'break/continue outside a loop.');
    throw e;
  }
  const cls = interp.sceneClass;
  if (!cls) {
    failAt(1, 'no Scene class with a construct method was found — the program needs "class MyScene(Scene):" with "def construct(self):".');
  }
  const construct = cls.methods.get('construct') as UserFunction;
  const cam: CameraObj = { __camera: true, background_color: '#000000' };
  const inst: UserInstance = {
    __inst: true, cls, dict: new Map<string, Value>([['camera', cam]]), scene: true,
  };
  interp.callUserFunction(construct, inst, [], new Map(), 1);
  if (!interp.steps.length) {
    failAt(1, 'no animation yet — add a self.play(...) or self.wait(...) inside construct.');
  }
  const program: StudioProgram = {
    title: prettify(cls.name), steps: interp.steps, duration: interp.total,
  };
  if (cam.background_color.toLowerCase() !== '#000000') program.background = cam.background_color;
  return program;
}
