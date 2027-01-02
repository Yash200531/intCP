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
  bboxOf, centerOf, applyShift, applyScale, applyStretch, applyMoveTo, applyRotate,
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
interface CameraObj {
  __camera: true; background_color: string;
  frame_width: number; frame_height: number; frame: Mob;
  extra: Map<string, Value>;
}
interface ConfigObj { __config: true; values: Map<string, Value> }
interface LambdaValue { __lambda: true; params: Param[]; body: Expr; env: Env; line: number }
interface LaggedValue { __lagged: true; anims: Value[] }
interface TrackerObj { __tracker: true; value: number }
interface TrackerAnimate { __trackerAnimate: true; tracker: TrackerObj }
interface TrackerAnimValue { __trackerAnim: true; tracker: TrackerObj; value: number; delta?: number }
type MapVal = Map<Value, Value>;
type Value =
  | number | string | boolean | null | Vec | Mob | Value[] | MapVal
  | UserClass | UserInstance | UserFunction | NativeFn | BoundMethod
  | AnimValue | AnimateBuilder | ModuleObj | CameraObj | ConfigObj | LambdaValue | LaggedValue
  | TrackerObj | TrackerAnimate | TrackerAnimValue;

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
  if (isMob(v) && v.spec.kind === 'group') return [...(v.children ?? [])];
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
  if (typeof v === 'object' && '__config' in (v as object)) return 'config';
  if (typeof v === 'object' && '__lambda' in (v as object)) return 'a lambda';
  if (typeof v === 'object' && '__lagged' in (v as object)) return 'a lagged animation';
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
  configObj: ConfigObj = { __config: true, values: new Map() };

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
  refreshRedraw(mob: Mob, line: number): boolean {
    const fn = mob.redrawFn as Value | undefined;
    if (fn === undefined) return false;
    const result = this.callValue(fn, [], new Map(), line, 'always_redraw');
    if (!isMob(result)) failAt(line, 'always_redraw function must return a shape.');
    assignMob(mob, cloneMob(result as Mob));
    return true;
  }
  snapshot(): PlacedObject[] {
    for (const mob of this.scene.values()) {
      if (mob.redrawFn !== undefined) {
        try { this.refreshRedraw(mob, 1); } catch { /* keep last good frame */ }
      }
    }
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
      case 'pass': return;
      case 'import': this.execImport(s, env); return;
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
        for (const baseName of s.bases ?? []) {
          const short = baseName.trim().split('.').pop() ?? '';
          const bv = env.get(short);
          if (typeof bv === 'object' && bv !== null && '__cls' in bv) {
            for (const [mn, mf] of (bv as UserClass).methods) methods.set(mn, mf);
          }
        }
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
  execImport(s: Extract<Stmt, { t: 'import' }>, env: Env): void {
    const modName = (s.module ?? '').split('.')[0];
    if (s.star) {
      if (modName === 'math') {
        for (const fn of ['sin', 'cos', 'tan', 'sqrt', 'exp', 'log', 'floor', 'ceil', 'fabs', 'radians', 'degrees']) {
          try { env.setLocal(fn, this.moduleAttr({ __mod: true, name: 'math' }, fn, s.line)); } catch { /* name filled by the module */ }
        }
      }
      return; // manimlib * etc: the globals already provide the names
    }
    if (s.names) {
      for (const nm of s.names) {
        if (modName === 'math' || modName === 'numpy' || modName === 'random') {
          try {
            env.setLocal(nm.alias, this.moduleAttr(
              { __mod: true, name: modName === 'math' ? 'math' : modName === 'random' ? 'random' : 'np' }, nm.name, s.line));
          } catch { /* unknown name: leave undefined so the error names it */ }
        } else {
          const v = this.globals.get(nm.name);
          if (v !== undefined) env.setLocal(nm.alias, v);
        }
      }
      return;
    }
    if (modName === 'math') env.setLocal(s.alias ?? 'math', { __mod: true, name: 'math' } as ModuleObj);
    else if (modName === 'numpy') env.setLocal(s.alias ?? 'numpy', { __mod: true, name: 'np' } as ModuleObj);
    else if (modName === 'manimlib') env.setLocal(s.alias ?? 'manimlib', { __mod: true, name: 'manimlib' } as ModuleObj);
    else if (modName === 'random') env.setLocal(s.alias ?? 'random', { __mod: true, name: 'random' } as ModuleObj);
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
    const cfg = obj as ConfigObj;
    if (typeof obj === 'object' && obj !== null && '__config' in obj) {
      cfg.values.set(name, value);
      return;
    }
    const cam = obj as CameraObj;
    if (typeof obj === 'object' && obj !== null && '__camera' in obj) {
      if (name === 'background_color') {
        if (typeof value !== 'string') failAt(line, 'camera.background_color must be text like "#1a1a2e".');
        cam.background_color = value;
        return;
      }
      if (name === 'frame_width' || name === 'frame_height') {
        const n = toNum(value, line, name);
        if (name === 'frame_width') { cam.frame_width = n; cam.frame.spec.width = n; }
        else { cam.frame_height = n; cam.frame.spec.height = n; }
        return;
      }
      if (name === 'frame' && isMob(value)) { cam.frame = value as Mob; return; }
      cam.extra.set(name, value);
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
  pyStr(v: Value, line: number): string {
    if (v === null) return 'None';
    if (typeof v === 'string') return v;
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (v instanceof Vec) return `[${v.x} ${v.y} ${v.z}]`;
    if (Array.isArray(v)) return `[${v.map((x) => this.pyRepr(x, line)).join(', ')}]`;
    if (v instanceof Map) {
      return `{${[...v.entries()].map(([k, val]) => `${this.pyRepr(k, line)}: ${this.pyRepr(val, line)}`).join(', ')}}`;
    }
    if (isMob(v)) failAt(line, 'a shape cannot go inside text like that.');
    return failAt(line, `${describe(v)} cannot go inside text like that.`);
  }
  pyRepr(v: Value, line: number): string {
    if (typeof v === 'string') return JSON.stringify(v);
    return this.pyStr(v, line);
  }
  formatPy(v: Value, format: string | undefined, conv: string | undefined, line: number): string {
    let out = conv === 'r' ? this.pyRepr(v, line) : this.pyStr(v, line);
    if (!format) return out;
    const m = format.match(/^(?:(.)?([<>^]))?([+\- ])?(#)?(0)?(\d+)?([,_])?(?:\.(\d+))?([bcdeEfFgGnosxX%])?$/);
    if (!m) return out;
    const fillCh = m[1] ?? (m[5] ? '0' : ' ');
    let align = m[2] ?? (typeof v === 'number' ? '>' : '<');
    const signOpt = m[3];
    const width = m[6] ? Number.parseInt(m[6], 10) : 0;
    const groupCh = m[7];
    const prec = m[8] !== undefined ? Number.parseInt(m[8], 10) : undefined;
    const typ = m[9] ?? '';
    if (typeof v === 'number') {
      let numStr: string;
      if (typ === 'f' || typ === 'F') numStr = v.toFixed(prec ?? 6);
      else if (typ === 'e') numStr = v.toExponential(prec ?? 6);
      else if (typ === 'E') numStr = v.toExponential(prec ?? 6).toUpperCase();
      else if (typ === '%') numStr = `${(v * 100).toFixed(prec ?? 6)}%`;
      else if (typ === 'd' || typ === 'n' || typ === '') {
        numStr = typ === '' && prec !== undefined ? String(v) : String(Math.trunc(v));
      } else if (typ === 'x' || typ === 'X' || typ === 'o' || typ === 'b') {
        const radix = typ === 'x' || typ === 'X' ? 16 : typ === 'o' ? 8 : 2;
        numStr = Math.abs(Math.trunc(v)).toString(radix);
        if (typ === 'X') numStr = numStr.toUpperCase();
        if (v < 0) numStr = `-${numStr}`;
      } else if (typ === 'g' || typ === 'G') {
        numStr = prec !== undefined ? String(Number.parseFloat(v.toPrecision(prec))) : String(v);
        if (typ === 'G') numStr = numStr.toUpperCase();
      } else numStr = String(v);
      if (groupCh && /[.eE%]/.test(numStr) === false) {
        numStr = numStr.replace(/\B(?=(\d{3})+(?!\d))/g, groupCh === ',' ? ',' : '_');
      }
      if (!numStr.startsWith('-')) {
        if (signOpt === '+') numStr = `+${numStr}`;
        else if (signOpt === ' ') numStr = ` ${numStr}`;
      }
      out = numStr;
      if (fillCh === '0' && align === '>') align = '>';
    } else if (prec !== undefined) {
      out = out.slice(0, prec);
    }
    if (width > 0 && out.length < width) {
      const pad = width - out.length;
      if (align === '<') out = out + fillCh.repeat(pad);
      else if (align === '^') {
        const l = Math.floor(pad / 2);
        out = fillCh.repeat(l) + out + fillCh.repeat(pad - l);
      } else if (fillCh === '0' && typeof v === 'number' && /^[+\- ]/.test(out)) {
        out = out[0] + '0'.repeat(pad) + out.slice(1);
      } else out = fillCh.repeat(pad) + out;
    }
    return out;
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
      case 'list': {
        const out: Value[] = [];
        for (const x of e.items) {
          if (x.t === 'star') out.push(...iterableToArray(this.evalExpr(x.e, env), e.line));
          else out.push(this.evalExpr(x, env));
        }
        return out;
      }
      case 'tuple': {
        const out: Value[] = [];
        for (const x of e.items) {
          if (x.t === 'star') out.push(...iterableToArray(this.evalExpr(x.e, env), e.line));
          else out.push(this.evalExpr(x, env));
        }
        return out;
      }
      case 'fstring': {
        let out = '';
        for (const part of e.parts) {
          if (part.t === 'text') out += part.v;
          else out += this.formatPy(this.evalExpr(part.e, env), part.format, part.conv, e.line);
        }
        return out;
      }
      case 'listcomp': {
        const items = iterableToArray(this.evalExpr(e.iter, env), e.line);
        const child = new Env(env);
        const out: Value[] = [];
        for (const item of items) {
          this.loopTick(e.line);
          this.assignTarget(child, e.target, item, e.line);
          if (e.cond && !truthy(this.evalExpr(e.cond, child))) continue;
          out.push(this.evalExpr(e.elt, child));
          if (out.length > 10000) failAt(e.line, 'that list is too large (over 10000 items).');
        }
        return out;
      }
      case 'lambda': return { __lambda: true, params: e.params, body: e.body, env, line: e.line } as LambdaValue;
      case 'walrus': {
        const v = this.evalExpr(e.value, env);
        env.setLocal(e.name, v);
        return v;
      }
      case 'comparechain': {
        let left = this.evalExpr(e.first, env);
        for (const [op, rexpr] of e.pairs) {
          const right = this.evalExpr(rexpr, env);
          if (!this.compare(op, left, right, e.line)) return false;
          left = right;
        }
        return true;
      }
      case 'star': return this.evalExpr(e.e, env);
      case 'dict': {
        const m: MapVal = new Map();
        for (const [k, v] of e.pairs) m.set(this.evalExpr(k, env), this.evalExpr(v, env));
        return m;
      }
      case 'attr': return this.evalAttr(this.evalExpr(e.obj, env), e.name, e.line);
      case 'index': return this.evalIndex(e, env);
      case 'call': {
        const fn = this.evalExpr(e.fn, env);
        const args: Value[] = [];
        for (const a of e.args) {
          if (a.t === 'star') args.push(...iterableToArray(this.evalExpr(a.e, env), e.line));
          else args.push(this.evalExpr(a, env));
        }
        const kwargs = new Map<string, Value>();
        for (const [k, v] of e.kwargs) kwargs.set(k, this.evalExpr(v, env));
        if (e.kwstar) {
          const extra = this.evalExpr(e.kwstar, env);
          if (!(extra instanceof Map)) failAt(e.line, '** unpacking needs a dict like {"color": BLUE}.');
          for (const [k, v] of extra) {
            if (typeof k !== 'string') failAt(e.line, '** unpacking keys must be text names.');
            kwargs.set(k, v);
          }
        }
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
    const sliceArr = (items: Value[]): Value[] => {
      const step = e.step ? Math.floor(toNum(this.evalExpr(e.step, env), e.line, 'a slice step')) : 1;
      if (step === 0) failAt(e.line, 'slice step cannot be 0.');
      const len = items.length;
      const norm = (expr: Expr | null, dflt: number): number => {
        if (!expr) return dflt;
        let i = Math.floor(toNum(this.evalExpr(expr, env), e.line, 'a slice bound'));
        if (i < 0) i += len;
        return i;
      };
      const out: Value[] = [];
      if (step > 0) {
        const lo = Math.max(0, Math.min(len, norm(e.index, 0)));
        const hi = Math.max(0, Math.min(len, norm(e.hi, len)));
        for (let i = lo; i < hi; i += step) out.push(items[i]);
      } else {
        const lo = Math.max(-1, Math.min(len - 1, norm(e.index, len - 1)));
        const hi = e.hi ? Math.max(-1, Math.min(len - 1, norm(e.hi, -1))) : -1;
        for (let i = lo; i > hi; i += step) out.push(items[i]);
      }
      return out;
    };
    if (e.slice) {
      if (Array.isArray(obj)) return sliceArr(obj);
      if (typeof obj === 'string') return sliceArr([...obj]).join('');
      if (obj instanceof Vec) return sliceArr([obj.x, obj.y, obj.z]);
      if (isMob(obj)) {
        if (obj.spec.kind !== 'group') failAt(e.line, 'only VGroup shapes can be sliced like a list in Studio.');
        const g = this.makeMob('group');
        g.children = sliceArr(obj.children ?? []) as Mob[];
        return g;
      }
      failAt(e.line, 'this value cannot be sliced.');
    }
    if (isMob(obj)) {
      if (obj.spec.kind !== 'group') failAt(e.line, 'only VGroup shapes can be indexed like a list in Studio.');
      const idx = this.evalExpr(e.index as Expr, env);
      const i0 = Math.floor(toNum(idx, e.line, 'an index'));
      const kids = obj.children ?? [];
      const j = i0 < 0 ? i0 + kids.length : i0;
      if (j < 0 || j >= kids.length) failAt(e.line, `group index ${i0} is out of range.`);
      return kids[j];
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
    if (op === 'is' || op === 'is not') {
      const same = l === r || (l == null && r == null);
      return op === 'is' ? same : !same;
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
  resolveAxis(v: Value, line: number): Value {
    if (typeof v === 'object' && v !== null && '__axisMob' in v) {
      const a = v as unknown as { __axisMob: Mob; __axisName: string };
      return this.applyMobMethod(a.__axisMob, a.__axisName, [], new Map(), line);
    }
    return v;
  }
  evalAttr(obj: Value, name: string, line: number): Value {
    obj = this.resolveAxis(obj, line);
    if (isMob(obj)) {
      if (name === 'points') return obj.spec.points.map((pt) => new Vec(pt[0], pt[1], 0)) as Value[];
      if (name === 'children') return [...(obj.children ?? [])] as Value[];
      if (name === 'animate') {
        return { __animate: true, target: obj, state: cloneMob(obj) } as AnimateBuilder;
      }
      if (MOB_METHODS.has(name)) {
        const fn = nat(name, (args, kwargs) => this.applyMobMethod(obj, name, args, kwargs, line));
        if (name === 'x_axis' || name === 'y_axis') {
          const rec = fn as unknown as Record<string, unknown>;
          rec.__axisMob = obj; rec.__axisName = name;
        }
        return fn;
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
    const tracker = obj as TrackerObj;
    if (typeof obj === 'object' && obj !== null && '__tracker' in obj) {
      if (name === 'get_value') return nat('get_value', () => tracker.value);
      if (name === 'set_value') return nat('set_value', (args, _k, ln) => {
        tracker.value = toNum(args[0], ln, 'a number'); return tracker;
      });
      if (name === 'increment_value') return nat('increment_value', (args, _k, ln) => {
        tracker.value += toNum(args[0], ln, 'a number'); return tracker;
      });
      if (name === 'animate') return { __trackerAnimate: true, tracker } as TrackerAnimate;
      failAt(line, `ValueTracker has no .${name} in Studio.`);
    }
    const ta = obj as TrackerAnimate;
    if (typeof obj === 'object' && obj !== null && '__trackerAnimate' in obj) {
      if (name === 'set_value') return nat('set_value', (args, _k, ln) => ({
        __trackerAnim: true, tracker: ta.tracker,
        value: toNum(args[0], ln, 'a number'),
      }) as TrackerAnimValue);
      if (name === 'increment_value') return nat('increment_value', (args, _k, ln) => ({
        __trackerAnim: true, tracker: ta.tracker, value: ta.tracker.value,
        delta: toNum(args[0], ln, 'a number'),
      }) as TrackerAnimValue);
      failAt(line, `tracker.animate.${name}() is not supported in Studio.`);
    }
    const inst = obj as UserInstance;
    if (typeof obj === 'object' && obj !== null && '__inst' in obj) {
      if (inst.dict.has(name)) return inst.dict.get(name) as Value;
      const m = inst.cls.methods.get(name);
      if (m) return { __bound: true, inst, fn: m } as BoundMethod;
      if (inst.scene && (name === 'play' || name === 'wait' || name === 'add' || name === 'remove'
        || name === 'add_foreground_mobjects' || name === 'bring_to_front' || name === 'bring_to_back'
        || name === 'move_camera' || name === 'set_camera_orientation' || name === 'set_camera_position'
        || name === 'next_section' || name === 'embed')) {
        return nat(name, (args, kwargs) => this.sceneMethod(inst, name, args, kwargs, line));
      }
      failAt(line, `the scene has no .${name} — check for a typo or define it with def ${name}(self):.`);
    }
    const mod = obj as ModuleObj;
    if (typeof obj === 'object' && obj !== null && '__mod' in obj) return this.moduleAttr(mod, name, line);
    const cfg = obj as ConfigObj;
    if (typeof obj === 'object' && obj !== null && '__config' in obj) {
      if (cfg.values.has(name)) return cfg.values.get(name) as Value;
      const defaults: Record<string, Value> = {
        pixel_width: 1280, pixel_height: 720, frame_width: 14.222, frame_height: 8,
        background_color: '#000000',
      };
      return name in defaults ? defaults[name] : null;
    }
    const cam = obj as CameraObj;
    if (typeof obj === 'object' && obj !== null && '__camera' in obj) {
      if (name === 'background_color') return cam.background_color;
      if (name === 'frame_width') return cam.frame_width;
      if (name === 'frame_height') return cam.frame_height;
      if (name === 'frame') return cam.frame;
      if (cam.extra.has(name)) return cam.extra.get(name) as Value;
      failAt(line, `camera.${name} is not supported in Studio.`);
    }
    if (obj instanceof Vec) {
      if (name === 'x') return obj.x;
      if (name === 'y') return obj.y;
      if (name === 'z') return obj.z;
      if (name === 'length') return Math.hypot(obj.x, obj.y, obj.z);
      if (name === 'dot') return nat('dot', (a, _k, ln) => {
        const o = toVec(a[0], ln); return obj.x * o.x + obj.y * o.y + obj.z * o.z;
      });
      if (name === 'cross') return nat('cross', (a, _k, ln) => {
        const o = toVec(a[0], ln);
        return new Vec(obj.y * o.z - obj.z * o.y, obj.z * o.x - obj.x * o.z, obj.x * o.y - obj.y * o.x);
      });
      if (name === 'normalize') return nat('normalize', (_a, _k, ln) => {
        const l = Math.hypot(obj.x, obj.y, obj.z);
        if (l === 0) failAt(ln, 'cannot normalize a zero vector.');
        return new Vec(obj.x / l, obj.y / l, obj.z / l);
      });
      failAt(line, `vectors have no .${name} in Studio.`);
    }
    if (Array.isArray(obj)) {
      if (name === 'append') return nat('append', (args) => { obj.push(args[0] ?? null); return null; });
      if (name === 'extend') return nat('extend', (args, _k, ln) => { obj.push(...iterableToArray(args[0] ?? null, ln)); return null; });
      if (name === 'copy') return nat('copy', () => [...obj]);
      if (name === 'pop') return nat('pop', (args) => {
        if (!obj.length) return null;
        if (typeof args[0] === 'number') { const i = Math.floor(args[0]) < 0 ? obj.length + Math.floor(args[0] as number) : Math.floor(args[0] as number); return obj.splice(i, 1)[0] ?? null; }
        return obj.pop() as Value;
      });
      if (name === 'insert') return nat('insert', (args, _k, ln) => {
        let i = Math.floor(toNum(args[0], ln, 'an index'));
        if (i < 0) i = Math.max(0, obj.length + i);
        obj.splice(Math.min(i, obj.length), 0, args[1] ?? null); return null;
      });
      if (name === 'remove') return nat('remove', (args, _k, ln) => {
        const i = obj.findIndex((x) => deepEq(x, args[0] ?? null));
        if (i < 0) failAt(ln, 'list.remove(x): x is not in the list.');
        obj.splice(i, 1); return null;
      });
      if (name === 'clear') return nat('clear', () => { obj.length = 0; return null; });
      if (name === 'reverse') return nat('reverse', () => { obj.reverse(); return obj; });
      if (name === 'sort') return nat('sort', () => {
        obj.sort((a, b) => {
          if (typeof a === 'number' && typeof b === 'number') return a - b;
          return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
        });
        return obj;
      });
      if (name === 'index') return nat('index', (args, _k, ln) => {
        const i = obj.findIndex((x) => deepEq(x, args[0] ?? null));
        if (i < 0) failAt(ln, 'list.index(x): x is not in the list.');
        return i;
      });
      if (name === 'count') return nat('count', (args) => obj.filter((x) => deepEq(x, args[0] ?? null)).length);
      failAt(line, `lists have no .${name}() in Studio yet (append works).`);
    }
    if (obj instanceof Map) {
      if (name === 'get') return nat('get', (args, kw) => (obj.has(args[0]) ? obj.get(args[0]) as Value : (args[1] ?? kw.get('default') ?? null)));
      if (name === 'keys') return nat('keys', () => [...obj.keys()]);
      if (name === 'values') return nat('values', () => [...obj.values()]);
      if (name === 'items') return nat('items', () => [...obj.entries()].map(([k, v]) => [k, v] as Value[]));
      if (name === 'pop') return nat('pop', (args) => {
        const v = obj.has(args[0]) ? (obj.get(args[0]) as Value) : null;
        obj.delete(args[0]); return v;
      });
      failAt(line, `dicts have no .${name}() in Studio yet (get works).`);
    }
    if (typeof obj === 'string') {
      if (name === 'upper') return nat('upper', () => obj.toUpperCase());
      if (name === 'lower') return nat('lower', () => obj.toLowerCase());
      if (name === 'strip') return nat('strip', () => obj.trim());
      if (name === 'title') return nat('title', () => obj.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()));
      if (name === 'capitalize') return nat('capitalize', () => (obj ? obj[0].toUpperCase() + obj.slice(1).toLowerCase() : obj));
      if (name === 'replace') return nat('replace', (args) => obj.split(String(args[0] ?? '')).join(String(args[1] ?? '')));
      if (name === 'split') return nat('split', (args) => (args[0] === undefined ? obj.split(/\s+/).filter(Boolean) : obj.split(String(args[0]))));
      if (name === 'join') return nat('join', (args, _k, ln) => iterableToArray(args[0] ?? null, ln).map((x) => String(x)).join(obj));
      if (name === 'startswith') return nat('startswith', (args) => obj.startsWith(String(args[0] ?? '')));
      if (name === 'endswith') return nat('endswith', (args) => obj.endsWith(String(args[0] ?? '')));
      if (name === 'format') return nat('format', (args, kw) => obj.replace(/\{(\d+|[A-Za-z_]\w*)\}/g, (_m, key: string) => {
        const v = /^\d+$/.test(key) ? args[Number(key)] : kw.get(key);
        return v === undefined ? `{${key}}` : String(v);
      }));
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
    const lam = fn as LambdaValue;
    if (typeof fn === 'object' && fn !== null && '__lambda' in fn) {
      const synth: UserFunction = {
        __ufn: true, name: 'lambda', params: lam.params,
        body: [{ t: 'return', values: [lam.body], line: lam.line }], env: lam.env,
      };
      return this.callUserFunction(synth, null, args, kwargs, line);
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
    const bindsSelf = !!inst && fn.params[0]?.name === 'self';
    if (inst && bindsSelf) local.setLocal('self', inst);
    const kw = new Map(kwargs);
    let argCursor = 0;
    const paramCount = fn.params.filter((pp) => !pp.variadic).length - (inst ? 1 : 0);
    fn.params.forEach((param, i) => {
      if (bindsSelf && i === 0) { local.setLocal(param.name, inst as Value); return; }
      if (inst && !bindsSelf && i === 0 && param.name === 'cls') {
        local.setLocal('cls', inst.cls as Value);
        return;
      }
      if (param.variadic === 'args') {
        local.setLocal(param.name, args.slice(argCursor));
        argCursor = args.length;
        return;
      }
      if (param.variadic === 'kwargs') {
        local.setLocal(param.name, new Map(kw));
        kw.clear();
        return;
      }
      let v: Value | undefined;
      if (argCursor < args.length) { v = args[argCursor]; argCursor++; }
      else if (kw.has(param.name)) { v = kw.get(param.name); kw.delete(param.name); }
      else if (param.default) v = this.evalExpr(param.default, fn.env);
      if (v === undefined) failAt(line, `${fn.name}() is missing its "${param.name}" argument.`);
      local.setLocal(param.name, v as Value);
    });
    const hasVarArgs = fn.params.some((pp) => pp.variadic === 'args');
    const hasVarKwargs = fn.params.some((pp) => pp.variadic === 'kwargs');
    if (!hasVarArgs && argCursor < args.length) failAt(line, `${fn.name}() got too many arguments.`);
    if (!hasVarKwargs && kw.size) failAt(line, `${fn.name}() got an unexpected argument "${[...kw.keys()][0]}".`);
    void paramCount;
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
        const aboutRaw = kwargs.get('about_point')
          ?? (args[1] !== undefined && typeof args[1] !== 'number' ? args[1] : args[2]);
        if (aboutRaw !== undefined) {
          const about = toVec(aboutRaw, line);
          const c = centerOf(mob);
          applyScale(mob, f);
          const nc = new Vec(about.x + (c.x - about.x) * f, about.y + (c.y - about.y) * f, 0);
          applyShift(mob, new Vec(nc.x - c.x, nc.y - c.y, 0));
        } else applyScale(mob, f);
        return mob;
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
        const target = this.resolveAxis(args[0], line);
        const tb: BBox = isMob(target) ? bboxOf(target) : (() => {
          const p = toVec(target, line);
          return { minX: p.x, minY: p.y, maxX: p.x, maxY: p.y };
        })();
        const dir = args[1] !== undefined ? toVec(args[1], line) : new Vec(1, 0, 0);
        const buff = typeof kwargs.get('buff') === 'number' ? (kwargs.get('buff') as number)
          : typeof args[2] === 'number' ? args[2] : 0.25;
        applyNextTo(mob, tb, dir, buff); return mob;
      }
      case 'get_center': case 'center': return centerOf(mob);
      case 'get_start': case 'get_end': {
        const pk = mob.spec.kind === 'path' || mob.spec.kind === 'line' || mob.spec.kind === 'arrow';
        if (pk && mob.spec.points.length) {
          const gp = name === 'get_start' ? mob.spec.points[0] : mob.spec.points[mob.spec.points.length - 1];
          let px = mob.x + gp[0] * mob.scale; let py = mob.y + gp[1] * mob.scale;
          const ga = mob.rot ?? 0;
          if (ga) {
            const gc = Math.cos(ga); const gs = Math.sin(ga);
            const dx = px - mob.x; const dy = py - mob.y;
            px = mob.x + dx * gc - dy * gs; py = mob.y + dx * gs + dy * gc;
          }
          return new Vec(px, py, 0);
        }
        const gb = bboxOf(mob); const gy = (gb.minY + gb.maxY) / 2;
        return name === 'get_start' ? new Vec(gb.minX, gy, 0) : new Vec(gb.maxX, gy, 0);
      }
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
      case 'set_points_as_corners': case 'set_points_as_smooth_curve': {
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
      case 'arrange': {
        if (mob.spec.kind !== 'group') failAt(line, '.arrange() works on VGroup shapes in Studio.');
        const dir = toVec(kwargs.get('direction') ?? args[0] ?? new Vec(1, 0, 0), line);
        let buffNum = 0.25;
        const braw = kwargs.get('buff') ?? args[1];
        if (typeof braw === 'number') buffNum = braw;
        else if (braw !== undefined) {
          const bv = toVec(braw, line);
          buffNum = Math.abs(dir.x) >= Math.abs(dir.y) ? bv.x : bv.y;
        }
        const alignRaw = kwargs.get('aligned_edge') ?? kwargs.get('align_edge') ?? args[2];
        const kids = mob.children ?? [];
        if (!kids.length) return mob;
        const alongX = Math.abs(dir.x) >= Math.abs(dir.y);
        const boxes = kids.map((k) => bboxOf(k));
        const sizes = boxes.map((b) => (alongX ? b.maxX - b.minX : b.maxY - b.minY));
        const crossSizes = boxes.map((b) => (alongX ? b.maxY - b.minY : b.maxX - b.minX));
        const total = sizes.reduce((a, b) => a + b, 0) + buffNum * (kids.length - 1);
        const totalCross = Math.max(...crossSizes, 0);
        const sign = alongX ? (dir.x < 0 ? -1 : 1) : (dir.y < 0 ? -1 : 1);
        let cursor = -total / 2;
        kids.forEach((ch, i) => {
          const alongCenter = sign * (cursor + sizes[i] / 2);
          cursor += sizes[i] + buffNum;
          let crossCenter = 0;
          if (alignRaw !== undefined) {
            const av = toVec(alignRaw, line);
            const cs = alongX ? av.y : av.x;
            if (cs > 0.01) crossCenter = totalCross / 2 - crossSizes[i] / 2;
            else if (cs < -0.01) crossCenter = -totalCross / 2 + crossSizes[i] / 2;
          }
          applyMoveTo(ch, alongX ? new Vec(alongCenter, crossCenter, 0) : new Vec(crossCenter, alongCenter, 0));
        });
        return mob;
      }
      case 'set_x': {
        const c = centerOf(mob);
        applyMoveTo(mob, new Vec(toNum(args[0], line, 'x value'), c.y, 0));
        return mob;
      }
      case 'set_y': {
        const c = centerOf(mob);
        applyMoveTo(mob, new Vec(c.x, toNum(args[0], line, 'y value'), 0));
        return mob;
      }
      case 'set_width': case 'set_height': {
        const b = bboxOf(mob);
        const cur = name === 'set_width' ? b.maxX - b.minX : b.maxY - b.minY;
        if (!(cur > 0)) failAt(line, `.${name}() needs a shape with a measurable ${name === 'set_width' ? 'width' : 'height'}.`);
        const target = toNum(args[0], line, 'a target size');
        if (!(target > 0)) failAt(line, 'target size must be positive.');
        const f = target / cur;
        if (kwargs.get('stretch') === true) applyStretch(mob, f, name === 'set_width' ? 0 : 1);
        else applyScale(mob, f);
        return mob;
      }
      case 'match_width': case 'match_height': {
        const other = args[0];
        if (!isMob(other)) failAt(line, `.${name}() needs another shape.`);
        const tb = bboxOf(other as Mob); const b = bboxOf(mob);
        const cur = name === 'match_width' ? b.maxX - b.minX : b.maxY - b.minY;
        const tgt = name === 'match_width' ? tb.maxX - tb.minX : tb.maxY - tb.minY;
        if (!(cur > 0) || !(tgt > 0)) failAt(line, `.${name}() needs shapes with measurable size.`);
        applyScale(mob, tgt / cur);
        return mob;
      }
      case 'stretch': {
        const dimRaw = kwargs.get('dim') ?? args[1];
        let dim = 0;
        if (dimRaw instanceof Vec) dim = Math.abs(dimRaw.x) >= Math.abs(dimRaw.y) ? 0 : 1;
        else if (dimRaw !== undefined) dim = Math.floor(toNum(dimRaw, line, 'a dimension (0 or 1)'));
        if (dim < 0 || dim > 1) failAt(line, 'stretch dimension must be 0 (x) or 1 (y).');
        applyStretch(mob, toNum(args[0], line, 'a stretch factor'), dim);
        return mob;
      }
      case 'align_to': {
        const target = this.resolveAxis(args[0], line);
        const tb: BBox = isMob(target) ? bboxOf(target as Mob) : (() => {
          const pt = toVec(target, line);
          return { minX: pt.x, minY: pt.y, maxX: pt.x, maxY: pt.y };
        })();
        const dir = toVec(kwargs.get('direction') ?? args[1] ?? new Vec(0, 1, 0), line);
        const b = bboxOf(mob);
        const delta = new Vec(0, 0, 0);
        if (dir.x > 0.01) delta.x = tb.minX - b.minX;
        else if (dir.x < -0.01) delta.x = tb.maxX - b.maxX;
        if (dir.y > 0.01) delta.y = tb.minY - b.minY;
        else if (dir.y < -0.01) delta.y = tb.maxY - b.maxY;
        applyShift(mob, delta);
        return mob;
      }
      case 'set_color_by_gradient': {
        const findStr = (v: Value): string | undefined => {
          if (typeof v === 'string') return v;
          if (Array.isArray(v)) { for (const x of v) { const hit = findStr(x); if (hit) return hit; } }
          return undefined;
        };
        const c = findStr(args[0] ?? null) ?? args.map((a) => findStr(a)).find((x) => x !== undefined)
          ?? kwargs.get('color');
        if (c !== undefined) {
          const hex = resolveColor(c, line);
          mob.spec.color = hex; mob.spec.fillColor = hex;
        }
        return mob;
      }
      case 'get_x': return centerOf(mob).x;
      case 'get_y': return centerOf(mob).y;
      case 'get_top': { const b = bboxOf(mob); return new Vec((b.minX + b.maxX) / 2, b.maxY, 0); }
      case 'get_bottom': { const b = bboxOf(mob); return new Vec((b.minX + b.maxX) / 2, b.minY, 0); }
      case 'get_left': { const b = bboxOf(mob); return new Vec(b.minX, (b.minY + b.maxY) / 2, 0); }
      case 'get_right': { const b = bboxOf(mob); return new Vec(b.maxX, (b.minY + b.maxY) / 2, 0); }
      case 'get_corner': {
        const dir = toVec(kwargs.get('direction') ?? args[0] ?? new Vec(1, 1, 0), line);
        const b = bboxOf(mob);
        return new Vec(
          dir.x > 0.01 ? b.maxX : dir.x < -0.01 ? b.minX : (b.minX + b.maxX) / 2,
          dir.y > 0.01 ? b.maxY : dir.y < -0.01 ? b.minY : (b.minY + b.maxY) / 2, 0);
      }
      case 'apply_function': {
        const fn = args[0];
        if (fn === undefined) failAt(line, 'apply_function() needs a function like lambda p: p * 2.');
        const tx = (m: Mob): void => {
          if (m.spec.kind === 'group') { (m.children ?? []).forEach(tx); return; }
          if (m.spec.kind === 'path' || m.spec.kind === 'line' || m.spec.kind === 'arrow') {
            m.spec.points = m.spec.points.map((pt) => {
              const v = toVec(this.callValue(fn, [new Vec(pt[0], pt[1], 0)], new Map(), line, 'apply_function'), line);
              return [v.x, v.y] as [number, number];
            });
            return;
          }
          const v = toVec(this.callValue(fn, [new Vec(m.x, m.y, 0)], new Map(), line, 'apply_function'), line);
          m.x = v.x; m.y = v.y;
        };
        tx(mob);
        return mob;
      }
      case 'become': {
        const target = args[0];
        if (!isMob(target)) failAt(line, 'become() needs another shape.');
        assignMob(mob, cloneMob(target as Mob));
        return mob;
      }
      case 'fade': {
        const o = kwargs.get('opacity') ?? args[0];
        if (o !== undefined) mob.opacity = num01(o, 'opacity');
        return mob;
      }
      case 'set_sheen': return mob;
      case 'plot': {
        const fn = args[0];
        if (fn === undefined) failAt(line, 'plot() needs a function like lambda x: x * x.');
        let t0 = 0; let t1 = Math.PI * 2;
        const rangeVal = kwargs.get('x_range') ?? args[1];
        if (Array.isArray(rangeVal) && rangeVal.length >= 2) {
          t0 = toNum(rangeVal[0], line, 'x_range start');
          t1 = toNum(rangeVal[1], line, 'x_range end');
        }
        const path = this.makeMob('path');
        const pts: [number, number][] = [];
        const samples = 80;
        for (let i = 0; i <= samples; i++) {
          const x = t0 + ((t1 - t0) * i) / samples;
          const v = this.callValue(fn, [x], new Map(), line, 'plot');
          const pt = typeof v === 'number' ? new Vec(x, v, 0) : toVec(v, line);
          pts.push([pt.x, pt.y]);
        }
        path.spec.points = pts;
        path.spec.closed = false;
        const c = kwargs.get('color');
        if (c !== undefined) { const hex = resolveColor(c, line); path.spec.color = hex; path.spec.fillColor = hex; }
        return path;
      }
      case 'c2p': case 'p2c': {
        if (args.length === 1) return toVec(args[0], line);
        return new Vec(toNum(args[0], line, 'a number'), toNum(args[1] ?? 0, line, 'a number'), toNum(args[2] ?? 0, line, 'a number'));
      }
      case 'coords_to_point': {
        const cSpec = mob.spec as unknown as Record<string, unknown>;
        const cxr = cSpec.xRange as [number, number, number] | undefined;
        const cyr = cSpec.yRange as [number, number, number] | undefined;
        const cxl = typeof cSpec.xLength === 'number' ? (cSpec.xLength as number) : undefined;
        const cyl = typeof cSpec.yLength === 'number' ? (cSpec.yLength as number) : undefined;
        const cv = args.length === 1
          ? toVec(args[0], line)
          : new Vec(toNum(args[0], line, 'a number'), toNum(args[1] ?? 0, line, 'a number'), toNum(args[2] ?? 0, line, 'a number'));
        if (cxr && cyr && cxr[1] > cxr[0] && cyr[1] > cyr[0]) {
          if (cxl !== undefined && cyl !== undefined) {
            const cc = centerOf(mob);
            return new Vec(
              cc.x - cxl / 2 + ((cv.x - cxr[0]) / (cxr[1] - cxr[0])) * cxl,
              cc.y - cyl / 2 + ((cv.y - cyr[0]) / (cyr[1] - cyr[0])) * cyl, 0);
          }
          const cb = bboxOf(mob);
          return new Vec(
            cb.minX + ((cv.x - cxr[0]) / (cxr[1] - cxr[0])) * (cb.maxX - cb.minX),
            cb.minY + ((cv.y - cyr[0]) / (cyr[1] - cyr[0])) * (cb.maxY - cb.minY), 0);
        }
        return cv;
      }
      case 'add_coordinates': return mob;
      case 'set_z_index': return mob;
      case 'add_updater': case 'clear_updaters': case 'suspend_updaters': case 'resume_updaters':
        // Accepted but not run: Studio builds a static timeline, so an
        // updater's per-frame function is ignored (approximation) — the
        // shape stays where construct() puts it.
        return mob;
      case 'add_background_rectangle': return mob;
      case 'x_axis': case 'y_axis': {
        const b = bboxOf(mob);
        const axLine = this.makeMob('line');
        axLine.spec.points = name === 'x_axis'
          ? [[b.minX, (b.minY + b.maxY) / 2], [b.maxX, (b.minY + b.maxY) / 2]]
          : [[(b.minX + b.maxX) / 2, b.minY], [(b.minX + b.maxX) / 2, b.maxY]];
        axLine.spec.color = mob.spec.color;
        axLine.spec.fillColor = mob.spec.fillColor;
        axLine.spec.strokeWidth = 2.5;
        return axLine;
      }
      case 'get_x_axis_label': case 'get_y_axis_label': {
        const labelRaw = kwargs.get('label') ?? args[0];
        const txt = typeof labelRaw === 'string' ? labelRaw : (name === 'get_x_axis_label' ? 'x' : 'y');
        const b = bboxOf(mob);
        const tl = this.makeMob('text');
        tl.spec.text = txt;
        tl.spec.fontSize = 30;
        if (name === 'get_x_axis_label') { tl.x = b.maxX - 0.15; tl.y = (b.minY + b.maxY) / 2 - 0.32; }
        else { tl.x = (b.minX + b.maxX) / 2 + 0.32; tl.y = b.maxY - 0.15; }
        const c = kwargs.get('color');
        if (c !== undefined) { const hex = resolveColor(c, line); tl.spec.color = hex; tl.spec.fillColor = hex; }
        return tl;
      }
      case 'get_axis_labels': {
        const grp = this.makeMob('group');
        const kids: Mob[] = [];
        const fmt = (v: number): string => { const r = Math.round(v * 1000) / 1000; return String(r === 0 ? 0 : r); };
        const mkLabel = (txt: string, x: number, y: number): Mob => {
          const tl = this.makeMob('text');
          tl.spec.text = txt;
          tl.spec.fontSize = 30;
          tl.x = x; tl.y = y;
          const c = kwargs.get('color');
          if (c !== undefined) { const hex = resolveColor(c, line); tl.spec.color = hex; tl.spec.fillColor = hex; }
          return tl;
        };
        const specAny = mob.spec as unknown as Record<string, unknown>;
        const xr = specAny.xRange as [number, number, number] | undefined;
        const yr = specAny.yRange as [number, number, number] | undefined;
        const xl = typeof specAny.xLength === 'number' ? specAny.xLength : undefined;
        const yl = typeof specAny.yLength === 'number' ? specAny.yLength : undefined;
        const sane = (r: [number, number, number]): number => {
          let step = r[2] > 0 ? r[2] : 1;
          let guard = 0;
          while (step > 0 && (r[1] - r[0]) / step > 24 && guard++ < 40) step *= 2;
          return step;
        };
        if (Array.isArray(xr) && xl !== undefined) {
          const step = sane(xr);
          for (let v = xr[0]; v <= xr[1] + 1e-9; v += step) {
            kids.push(mkLabel(fmt(v), mob.x - xl / 2 + ((v - xr[0]) / ((xr[1] - xr[0]) || 1)) * xl, mob.y - (yl ?? 0) / 2 - 0.3));
          }
        } else {
          const b = bboxOf(mob);
          for (let v = Math.ceil(b.minX); v <= Math.floor(b.maxX); v++) kids.push(mkLabel(fmt(v), v, (b.minY + b.maxY) / 2 - 0.3));
        }
        if (Array.isArray(yr) && yl !== undefined) {
          const step = sane(yr);
          for (let v = yr[0]; v <= yr[1] + 1e-9; v += step) {
            kids.push(mkLabel(fmt(v), mob.x - (xl ?? 0) / 2 - 0.32, mob.y - yl / 2 + ((v - yr[0]) / ((yr[1] - yr[0]) || 1)) * yl));
          }
        }
        grp.children = kids;
        return grp;
      }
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
    if (name === 'set_camera_orientation' || name === 'set_camera_position' || name === 'next_section' || name === 'embed') {
      return inst;
    }
    if (name === 'add_foreground_mobjects') {
      for (const a of args) {
        if (!isMob(a)) failAt(line, 'add_foreground_mobjects() takes shapes.');
        this.scene.set((a as Mob).name, a as Mob);
      }
      return inst;
    }
    if (name === 'bring_to_front' || name === 'bring_to_back') {
      const selected = new Set<string>();
      for (const a of args) {
        if (!isMob(a)) failAt(line, `${name}() takes shapes.`);
        for (const uid of this.collectFadeUids(a as Mob)) selected.add(uid);
      }
      if (selected.size) {
        const entries = [...this.scene.entries()];
        const chosen = entries.filter(([k]) => selected.has(k));
        const rest = entries.filter(([k]) => !selected.has(k));
        this.scene = new Map(name === 'bring_to_front' ? [...rest, ...chosen] : [...chosen, ...rest]);
      }
      return inst;
    }
    if (name === 'move_camera') {
      const added = kwargs.get('added_anims');
      const anims: Value[] = Array.isArray(added) ? added
        : args.filter((a) => typeof a === 'object' && a !== null && ('__anim' in a || '__animate' in a || '__lagged' in a));
      if (anims.length) {
        const rt2 = kwargs.get('run_time');
        const kw2 = new Map<string, Value>();
        if (rt2 !== undefined) kw2.set('run_time', rt2);
        return this.sceneMethod(inst, 'play', anims, kw2, line);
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
    const flatArgs: Value[] = [];
    const flattenArg = (a: Value): void => {
      if (typeof a === 'object' && a !== null && '__lagged' in a) {
        for (const sub of (a as LaggedValue).anims) flattenArg(sub);
      } else flatArgs.push(a);
    };
    for (const a of args) flattenArg(a);
    for (const arg of flatArgs) {
      const tka = arg as TrackerAnimValue;
      if (typeof arg === 'object' && arg !== null && '__trackerAnim' in arg) {
        tka.tracker.value = tka.delta !== undefined ? tka.tracker.value + tka.delta : tka.value;
        for (const mob of this.scene.values()) {
          if (mob.redrawFn !== undefined && this.refreshRedraw(mob, line)) {
            actions.push({ kind: 'transform', name: mob.name, shiftX: 0, shiftY: 0 });
          }
        }
        continue;
      }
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
        case 'shrink': {
          const suids = this.collectFadeUids(t);
          if (!suids.length) failAt(line, 'ShrinkToCenter target is not on stage yet.');
          for (const uid of suids) {
            this.scene.delete(uid);
            actions.push({ kind: 'shrink', name: uid, shiftX: 0, shiftY: 0 });
          }
          break;
        }
        case 'fadeout': {
          const uids = this.collectFadeUids(t);
          if (!uids.length) break; // not on stage: nothing to fade (Manim warns and continues)
          for (const uid of uids) {
            this.scene.delete(uid);
            actions.push({ kind: 'fadeout', name: uid, shiftX: anim.shiftX, shiftY: anim.shiftY });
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
      case 'Rectangle': case 'RoundedRectangle': {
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
      case 'RegularPolygon': case 'Pentagon': case 'Hexagon': {
        const mob = this.makeMob('polygon');
        const nRaw = name === 'Pentagon' ? 5 : name === 'Hexagon' ? 6
          : (kw('n') ?? kw('sides') ?? numAt(0, 5));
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
      case 'DecimalNumber': case 'Integer': {
        const mob = this.makeMob('text');
        const raw = args[0] ?? kw('value') ?? 0;
        const v = typeof raw === 'string' ? Number.parseFloat(raw) : toNum(raw, line, 'a number');
        if (Number.isNaN(v)) failAt(line, `${name} needs a number.`);
        let textVal: string;
        if (name === 'Integer') textVal = String(Math.round(v));
        else {
          const placesRaw = kw('num_decimal_places');
          const places = placesRaw !== undefined
            ? Math.max(0, Math.min(6, Math.floor(toNum(placesRaw, line, 'decimal places')))) : 2;
          textVal = v.toFixed(places);
        }
        mob.spec.text = textVal;
        const fs = kw('font_size') !== undefined ? toNum(kw('font_size') as Value, line, 'font_size') : 48;
        mob.spec.fontSize = Math.max(6, Math.min(300, fs));
        return style(mob, colorVal());
      }
      case 'Text': case 'MathTex': case 'Tex': case 'TexText': {
        const mob = this.makeMob('text');
        let textVal: Value | undefined = kw('text') ?? args[0];
        if (name === 'MathTex' || name === 'Tex' || name === 'TexText') {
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
      case 'VGroup': case 'Group': {
        const mob = this.makeMob('group');
        const kids: Mob[] = [];
        const pushKid = (a: Value): void => {
          if (isMob(a)) { kids.push(a as Mob); return; }
          if (Array.isArray(a)) { for (const x of a) pushKid(x); return; }
          failAt(line, 'VGroup() takes only shapes (or a list of shapes).');
        };
        for (const a of args) pushKid(a);
        mob.children = kids;
        return style(mob, colorVal());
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
      case 'Arc': case 'Sector': case 'CircleSector': {
        const radius = kwNum('radius', numAt(0, 1));
        const start = kwNum('start_angle', typeof args[1] === 'number' ? (args[1] as number) : 0);
        const sweep = kwNum('angle', typeof args[2] === 'number' ? (args[2] as number) : Math.PI / 2);
        const centerRaw = kw('arc_center') ?? kw('center') ?? kw('arcCentre');
        const c = centerRaw !== undefined ? toVec(centerRaw, line) : new Vec(0, 0, 0);
        const steps = Math.max(8, Math.min(160, Math.ceil(Math.abs(sweep) / 0.08)));
        const pts: [number, number][] = [];
        if (name !== 'Arc') pts.push([c.x, c.y]);
        for (let i = 0; i <= steps; i++) {
          const a = start + (sweep * i) / steps;
          pts.push([c.x + radius * Math.cos(a), c.y + radius * Math.sin(a)]);
        }
        if (name !== 'Arc') pts.push([c.x, c.y]);
        const mob = this.makeMob('path');
        mob.spec.points = pts;
        mob.spec.closed = name !== 'Arc';
        return style(mob, colorVal());
      }
      case 'Annulus': {
        const mob = this.makeMob('circle');
        mob.spec.radius = kwNum('outer_radius', kwNum('radius', numAt(0, 1)));
        return style(mob, colorVal());
      }
      case 'Star': {
        const nRaw = kw('n') ?? kw('num_points') ?? numAt(0, 5);
        const n = Math.round(toNum(nRaw, line, 'points'));
        if (n < 3 || n > 24) failAt(line, 'Star points must be between 3 and 24.');
        const outer = kwNum('outer_radius', kwNum('radius', typeof args[1] === 'number' ? (args[1] as number) : 1));
        const innerRaw = kw('inner_radius');
        const inner = innerRaw !== undefined ? toNum(innerRaw, line, 'inner_radius') : outer * 0.5;
        const pts: [number, number][] = [];
        for (let i = 0; i < n * 2; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / n;
          const r = i % 2 === 0 ? outer : inner;
          pts.push([r * Math.cos(a), r * Math.sin(a)]);
        }
        const mob = this.makeMob('path');
        mob.spec.points = pts;
        mob.spec.closed = true;
        return style(mob, colorVal());
      }
      case 'Cross': {
        const size = kwNum('size', numAt(0, 2));
        const h = size / 2;
        const group = this.makeMob('group');
        const mkLine = (x1: number, y1: number, x2: number, y2: number): Mob => {
          const m = this.makeMob('line');
          m.spec.points = [[x1, y1], [x2, y2]];
          return m;
        };
        group.children = [mkLine(-h, 0, h, 0), mkLine(0, -h, 0, h)];
        const styled = style(group, colorVal());
        for (const ch of group.children) { ch.spec.color = styled.spec.color; ch.spec.fillColor = styled.spec.fillColor; }
        return styled;
      }
      case 'Vector': case 'DoubleArrow': {
        const mob = this.makeMob(name === 'Vector' ? 'arrow' : 'line');
        if (name === 'Vector') {
          const vraw = kw('vec') ?? kw('direction') ?? vecArgs()[0];
          if (vraw === undefined) failAt(line, 'Vector needs a vector like Vector(RIGHT * 2).');
          const v = toVec(vraw, line);
          mob.spec.points = [[0, 0], [v.x, v.y]];
        } else {
          const start = kw('start') ?? vecArgs()[0];
          const end = kw('end') ?? vecArgs()[1];
          if (start === undefined || end === undefined) failAt(line, 'DoubleArrow needs a start and an end point.');
          const p1 = toVec(start, line); const p2 = toVec(end, line);
          mob.spec.points = [[p1.x, p1.y], [p2.x, p2.y]];
        }
        if (kw('stroke_width') === undefined) mob.spec.strokeWidth = 4;
        return style(mob, colorVal());
      }
      case 'CurvedArrow': {
        const mob = this.makeMob('path');
        const pts: [number, number][] = [];
        if (kw('start_angle') !== undefined || kw('angle') !== undefined) {
          const radius = kwNum('radius', 1);
          const start = kwNum('start_angle', 0);
          const sweep = kwNum('angle', Math.PI / 2);
          const steps = 40;
          for (let i = 0; i <= steps; i++) {
            const a = start + (sweep * i) / steps;
            pts.push([radius * Math.cos(a), radius * Math.sin(a)]);
          }
        } else {
          const start = vecArgs()[0]; const end = vecArgs()[1];
          if (start === undefined || end === undefined) failAt(line, 'CurvedArrow needs a start and an end point.');
          const p1 = toVec(start, line); const p2 = toVec(end, line);
          const bulge = kwNum('angle', 0.6);
          const mx = (p1.x + p2.x) / 2; const my = (p1.y + p2.y) / 2;
          const dx = p2.x - p1.x; const dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy) || 1;
          const cxp = mx + (-dy / len) * len * bulge * 0.25;
          const cyp = my + (dx / len) * len * bulge * 0.25;
          const steps = 32;
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * cxp + t * t * p2.x;
            const y = (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * cyp + t * t * p2.y;
            pts.push([x, y]);
          }
        }
        mob.spec.points = pts;
        mob.spec.closed = false;
        return style(mob, colorVal());
      }
      case 'DashedVMobject': {
        const src = args[0];
        if (!isMob(src)) failAt(line, 'DashedVMobject needs a shape, like DashedVMobject(my_line).');
        if (++this.created > MAX_OBJECTS) failAt(line, `too many shapes (over ${MAX_OBJECTS}).`);
        const copy = cloneMob(src as Mob);
        copy.spec.dashed = true;
        const dl = kw('dash_length');
        copy.spec.dashLength = dl !== undefined ? toNum(dl, line, 'dash_length') : 0.12;
        return style(copy, colorVal());
      }
      case 'VMobjectFromPoints': case 'OpenVMobject': case 'ClosedVMobject': {
        const raw = args.find((a) => Array.isArray(a) && a.length && a.every((x) => x instanceof Vec || Array.isArray(x) || isMob(x)));
        const items = raw !== undefined ? iterableToArray(raw, line) : vecArgs();
        if (items.length < 2) failAt(line, `${name} needs a list of points.`);
        const mob = this.makeMob('path');
        mob.spec.points = items.map((pt) => { const v = toVec(pt, line); return [v.x, v.y] as [number, number]; });
        mob.spec.closed = name === 'ClosedVMobject';
        return style(mob, colorVal());
      }
      case 'Axes': case 'ThreeDAxes': {
        const rangeOf = (keyName: string, dflt: [number, number, number]): [number, number, number] => {
          const v = kw(keyName);
          if (Array.isArray(v) && v.length >= 2) {
            return [
              toNum(v[0], line, `${keyName} start`), toNum(v[1], line, `${keyName} end`),
              v[2] !== undefined ? toNum(v[2], line, `${keyName} step`) : dflt[2],
            ];
          }
          return dflt;
        };
        const xr = rangeOf('x_range', [-6, 6, 1]);
        const yr = rangeOf('y_range', [-3.5, 3.5, 1]);
        const width = kwNum('width', kwNum('x_length', 9));
        const height = kwNum('height', kwNum('y_length', 5.5));
        const group = this.makeMob('group');
        const mkLine = (x1: number, y1: number, x2: number, y2: number): Mob => {
          const m = this.makeMob('line');
          m.spec.points = [[x1, y1], [x2, y2]];
          m.spec.strokeWidth = 2.5;
          return m;
        };
        group.children = [mkLine(-width / 2, 0, width / 2, 0), mkLine(0, -height / 2, 0, height / 2)];
        const xToPx = (v: number): number => (xr[1] - xr[0] > 0 ? -width / 2 + ((v - xr[0]) / (xr[1] - xr[0])) * width : 0);
        const yToPx = (v: number): number => (yr[1] - yr[0] > 0 ? -height / 2 + ((v - yr[0]) / (yr[1] - yr[0])) * height : 0);
        let drawn = 0;
        if (xr[2] > 0) {
          for (let v = xr[0]; v <= xr[1] + 1e-9 && drawn < 40; v += xr[2]) {
            drawn++;
            if (Math.abs(v) < 1e-9) continue;
            (group.children ??= []).push(mkLine(xToPx(v), -0.06, xToPx(v), 0.06));
          }
        }
        drawn = 0;
        if (yr[2] > 0) {
          for (let v = yr[0]; v <= yr[1] + 1e-9 && drawn < 40; v += yr[2]) {
            drawn++;
            if (Math.abs(v) < 1e-9) continue;
            (group.children ??= []).push(mkLine(-0.06, yToPx(v), 0.06, yToPx(v)));
          }
        }
        (group.spec as unknown as Record<string, unknown>).xRange = xr;
        (group.spec as unknown as Record<string, unknown>).yRange = yr;
        (group.spec as unknown as Record<string, unknown>).xLength = width;
        (group.spec as unknown as Record<string, unknown>).yLength = height;
        const styled = style(group, colorVal());
        for (const ch of group.children ?? []) { ch.spec.color = styled.spec.color; ch.spec.fillColor = styled.spec.fillColor; }
        return styled;
      }
      case 'Surface': {
        const surf = this.makeMob('polygon');
        surf.spec.sides = 4;
        surf.spec.radius = kwNum('radius', 1.6);
        const styledSurf = style(surf, colorVal());
        if (kw('fill_opacity') === undefined && kw('opacity') === undefined) styledSurf.spec.fillOpacity = 0.5;
        return styledSurf;
      }
      case 'NumberPlane': {
        const rangeOf = (keyName: string, dflt: [number, number, number]): [number, number, number] => {
          const v = kw(keyName);
          if (Array.isArray(v) && v.length >= 2) {
            return [
              toNum(v[0], line, `${keyName} start`), toNum(v[1], line, `${keyName} end`),
              v[2] !== undefined ? toNum(v[2], line, `${keyName} step`) : dflt[2],
            ];
          }
          return dflt;
        };
        const xr = rangeOf('x_range', [-7, 7, 1]);
        const yr = rangeOf('y_range', [-4, 4, 1]);
        const saneStep = (r: [number, number, number]): number => {
          let step = r[2] > 0 ? r[2] : 1;
          let guard = 0;
          while (step > 0 && (r[1] - r[0]) / step > 45 && guard++ < 40) step *= 2;
          return step;
        };
        const xs = saneStep(xr); const ys = saneStep(yr);
        const group = this.makeMob('group');
        const mkLine = (x1: number, y1: number, x2: number, y2: number): Mob => {
          const m = this.makeMob('line');
          m.spec.points = [[x1, y1], [x2, y2]];
          m.spec.strokeWidth = 1.5;
          m.spec.color = '#4a4a5a'; m.spec.fillColor = '#4a4a5a';
          return m;
        };
        let guard = 0;
        for (let x = xr[0]; x <= xr[1] + 1e-9 && guard++ < 100; x += xs) (group.children ??= []).push(mkLine(x, yr[0], x, yr[1]));
        guard = 0;
        for (let y = yr[0]; y <= yr[1] + 1e-9 && guard++ < 100; y += ys) (group.children ??= []).push(mkLine(xr[0], y, xr[1], y));
        (group.spec as unknown as Record<string, unknown>).xRange = xr;
        (group.spec as unknown as Record<string, unknown>).yRange = yr;
        const styled = style(group, colorVal());
        if (kw('color') !== undefined) {
          for (const ch of group.children ?? []) { ch.spec.color = styled.spec.color; ch.spec.fillColor = styled.spec.fillColor; }
        }
        return styled;
      }
      case 'ParametricFunction': case 'FunctionGraph': {
        const fn = args[0];
        if (fn === undefined) failAt(line, `${name} needs a function like lambda t: np.array([t, np.sin(t), 0]).`);
        let t0 = 0; let t1 = Math.PI * 2;
        const rv = kw('t_range') ?? kw('x_range') ?? args[1];
        if (Array.isArray(rv) && rv.length >= 2) {
          t0 = toNum(rv[0], line, 'range start');
          t1 = toNum(rv[1], line, 'range end');
        }
        const mob = this.makeMob('path');
        const pts: [number, number][] = [];
        const samples = 80;
        for (let i = 0; i <= samples; i++) {
          const x = t0 + ((t1 - t0) * i) / samples;
          const v = this.callValue(fn, [x], new Map(), line, name);
          const pt = typeof v === 'number' ? new Vec(x, v, 0) : toVec(v, line);
          pts.push([pt.x, pt.y]);
        }
        mob.spec.points = pts;
        mob.spec.closed = false;
        return style(mob, colorVal());
      }
      case 'SurroundingRectangle': case 'BackgroundRectangle': {
        const target = args[0];
        if (!isMob(target)) failAt(line, `${name} needs a shape to surround.`);
        const buffRaw = kw('buff');
        const buff = buffRaw !== undefined ? toNum(buffRaw, line, 'buff') : (typeof args[1] === 'number' ? args[1] : 0.1);
        const b = bboxOf(target as Mob);
        const mob = this.makeMob('path');
        mob.spec.points = [
          [b.minX - buff, b.minY - buff], [b.maxX + buff, b.minY - buff],
          [b.maxX + buff, b.maxY + buff], [b.minX - buff, b.maxY + buff],
        ];
        mob.spec.closed = true;
        const styled = style(mob, colorVal());
        if (name === 'BackgroundRectangle' && kw('fill_opacity') === undefined) styled.spec.fillOpacity = 0.85;
        return styled;
      }
      case 'NumberLine': {
        const rv = kw('x_range');
        const xr: [number, number, number] = Array.isArray(rv) && rv.length >= 2
          ? [toNum(rv[0], line, 'x_range start'), toNum(rv[1], line, 'x_range end'), rv[2] !== undefined ? toNum(rv[2], line, 'x_range step') : 1]
          : [-6, 6, 1];
        const len = kwNum('length', 12);
        const group = this.makeMob('group');
        const mkLine = (x1: number, y1: number, x2: number, y2: number): Mob => {
          const m = this.makeMob('line');
          m.spec.points = [[x1, y1], [x2, y2]];
          m.spec.strokeWidth = 2.5;
          return m;
        };
        group.children = [mkLine(-len / 2, 0, len / 2, 0)];
        const xToPx = (v: number): number => (xr[1] - xr[0] > 0 ? -len / 2 + ((v - xr[0]) / (xr[1] - xr[0])) * len : 0);
        let step = xr[2] > 0 ? xr[2] : 1;
        let guard = 0;
        while (step > 0 && (xr[1] - xr[0]) / step > 40 && guard++ < 40) step *= 2;
        if (kw('include_numbers') === true) {
          for (let v = xr[0]; v <= xr[1] + 1e-9; v += step) {
            const tl = this.makeMob('text');
            const r = Math.round(v * 1000) / 1000;
            tl.spec.text = String(r === 0 ? 0 : r);
            tl.spec.fontSize = 30;
            tl.x = xToPx(v); tl.y = -0.3;
            (group.children ??= []).push(tl);
          }
        }
        for (let v = xr[0]; v <= xr[1] + 1e-9; v += step) {
          (group.children ??= []).push(mkLine(xToPx(v), -0.06, xToPx(v), 0.06));
          if ((group.children?.length ?? 0) > 60) break;
        }
        (group.spec as unknown as Record<string, unknown>).xRange = xr;
        (group.spec as unknown as Record<string, unknown>).xLength = len;
        const styled = style(group, colorVal());
        for (const ch of group.children ?? []) {
          if (ch.spec.kind === 'line') { ch.spec.color = styled.spec.color; ch.spec.fillColor = styled.spec.fillColor; }
        }
        return styled;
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
      if (kind === 'fadein' || kind === 'fadeout') {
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
    const applyNum = (label: string, f: (n: number, ln: number) => number): NativeFn =>
      nat(label, (args, _k, ln) => {
        const v = args[0];
        if (v instanceof Vec) return new Vec(f(v.x, ln), f(v.y, ln), f(v.z, ln));
        if (Array.isArray(v) && v.every((x) => typeof x === 'number')) {
          return v.map((x) => f(x as number, ln)) as Value[];
        }
        return f(toNum(v, ln, 'a number'), ln);
      });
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
      if (name === 'sin') return applyNum('sin', Math.sin);
      if (name === 'cos') return applyNum('cos', Math.cos);
      if (name === 'tan') return applyNum('tan', Math.tan);
      if (name === 'arcsin') return applyNum('arcsin', (n, ln) => { if (n < -1 || n > 1) failAt(ln, 'arcsin needs a value between -1 and 1.'); return Math.asin(n); });
      if (name === 'arccos') return applyNum('arccos', (n, ln) => { if (n < -1 || n > 1) failAt(ln, 'arccos needs a value between -1 and 1.'); return Math.acos(n); });
      if (name === 'arctan') return applyNum('arctan', Math.atan);
      if (name === 'sinh') return applyNum('sinh', Math.sinh);
      if (name === 'cosh') return applyNum('cosh', Math.cosh);
      if (name === 'tanh') return applyNum('tanh', Math.tanh);
      if (name === 'exp') return applyNum('exp', Math.exp);
      if (name === 'log') return applyNum('log', (n, ln) => { if (!(n > 0)) failAt(ln, 'log needs a positive number.'); return Math.log(n); });
      if (name === 'log10') return applyNum('log10', (n, ln) => { if (!(n > 0)) failAt(ln, 'log10 needs a positive number.'); return Math.log10(n); });
      if (name === 'sqrt') return applyNum('sqrt', (n, ln) => { if (n < 0) failAt(ln, 'sqrt of a negative number.'); return Math.sqrt(n); });
      if (name === 'abs') return applyNum('abs', Math.abs);
      if (name === 'sign') return applyNum('sign', Math.sign);
      if (name === 'floor') return applyNum('floor', Math.floor);
      if (name === 'ceil') return applyNum('ceil', Math.ceil);
      if (name === 'degrees') return applyNum('degrees', (n) => (n * 180) / Math.PI);
      if (name === 'radians') return applyNum('radians', (n) => (n * Math.PI) / 180);
      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      if (name === 'tau') return Math.PI * 2;
      if (name === 'inf') return Infinity;
      if (name === 'linspace') return nat('linspace', (args, kw2, ln) => {
        const start = toNum(args[0], ln, 'a start number');
        const stop = toNum(args[1], ln, 'an end number');
        const numRaw = kw2.get('num') ?? args[2];
        const num = numRaw !== undefined ? Math.floor(toNum(numRaw, ln, 'a count')) : 50;
        if (num < 0 || num > 10000) failAt(ln, 'linspace count must be between 0 and 10000.');
        if (num === 0) return [];
        if (num === 1) return [start];
        return Array.from({ length: num }, (_x, i) => start + ((stop - start) * i) / (num - 1)) as Value[];
      });
      if (name === 'arange') return nat('arange', (args, _k, ln) => {
        let start = 0; let stop = 0; let step = 1;
        if (args.length === 1) stop = toNum(args[0], ln, 'a number');
        else if (args.length >= 2) {
          start = toNum(args[0], ln, 'a number'); stop = toNum(args[1], ln, 'a number');
          step = args[2] !== undefined ? toNum(args[2], ln, 'a number') : 1;
        }
        if (step === 0) failAt(ln, 'arange step cannot be 0.');
        const out: Value[] = [];
        for (let x = start; step > 0 ? x < stop : x > stop; x += step) {
          out.push(x);
          if (out.length > 10000) failAt(ln, 'that arange is too large.');
        }
        return out;
      });
      if (name === 'clip') return nat('clip', (args, _k, ln) => {
        const lo = toNum(args[1], ln, 'a minimum'); const hi = toNum(args[2], ln, 'a maximum');
        const cl = (n: number): number => Math.min(hi, Math.max(lo, n));
        const v = args[0];
        if (v instanceof Vec) return new Vec(cl(v.x), cl(v.y), cl(v.z));
        if (Array.isArray(v)) return v.map((x) => cl(toNum(x, ln, 'a number'))) as Value[];
        return cl(toNum(v, ln, 'a number'));
      });
      if (name === 'dot') return nat('dot', (args, _k, ln) => {
        const a = args[0]; const b = args[1];
        if (a instanceof Vec && b instanceof Vec) return a.x * b.x + a.y * b.y + a.z * b.z;
        if (Array.isArray(a) && Array.isArray(b)) {
          if (a.length !== b.length) failAt(ln, 'np.dot needs lists of the same length.');
          return a.reduce<number>((acc, x, i) => acc + toNum(x, ln, 'a number') * toNum(b[i], ln, 'a number'), 0);
        }
        failAt(ln, 'np.dot needs two vectors or two lists.');
      });
      if (name === 'cross') return nat('cross', (args, _k, ln) => {
        const a = toVec(args[0], ln); const b = toVec(args[1], ln);
        return new Vec(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
      });
      if (name === 'mean' || name === 'sum' || name === 'min' || name === 'max') {
        return nat(name, (args, _k, ln) => {
          const arr = iterableToArray(args[0] ?? null, ln).map((x) => toNum(x, ln, 'a number'));
          if (!arr.length) failAt(ln, `np.${name} needs a non-empty list.`);
          if (name === 'mean') return arr.reduce((a, b) => a + b, 0) / arr.length;
          if (name === 'sum') return arr.reduce((a, b) => a + b, 0);
          return arr.reduce((a, b) => (name === 'min' ? Math.min(a, b) : Math.max(a, b)));
        });
      }
      if (name === 'concatenate') return nat('concatenate', (args, _k, ln) => {
        const out: Value[] = [];
        for (const part of iterableToArray(args[0] ?? null, ln)) {
          out.push(...iterableToArray(part, ln));
          if (out.length > 10000) failAt(ln, 'that combined list is too large.');
        }
        return out;
      });
      if (name === 'append') return nat('append', (args, _k, ln) => [
        ...iterableToArray(args[0] ?? null, ln), args[1] ?? null,
      ]);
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
      if (name === 'randn') return nat('randn', (args, _k, ln) => {
        const approx = (): number => {
          let s2 = 0;
          for (let i = 0; i < 12; i++) s2 += this.nextRandom();
          return s2 - 6;
        };
        if (!args.length) return approx();
        let count = 1;
        for (const a of args) {
          const n = Math.floor(toNum(a, ln, 'a size'));
          if (n < 0 || n > 10000) failAt(ln, 'that random array is too large.');
          count *= n;
        }
        return Array.from({ length: count }, () => approx());
      });
      if (name === 'choice') return nat('choice', (args, _k, ln) => {
        const seq = args[0];
        if (Array.isArray(seq)) {
          if (!seq.length) failAt(ln, 'np.random.choice needs a non-empty list.');
          return seq[Math.floor(this.nextRandom() * seq.length)];
        }
        if (typeof seq === 'number') {
          const n = Math.floor(seq);
          if (n <= 0) failAt(ln, 'np.random.choice needs a positive count.');
          return Math.floor(this.nextRandom() * n);
        }
        if (typeof seq === 'string' && seq.length) return seq[Math.floor(this.nextRandom() * seq.length)];
        return failAt(ln, 'np.random.choice needs a list or a count.');
      });
      if (name === 'shuffle') return nat('shuffle', (args, _k, ln) => {
        const arr = iterableToArray(args[0] ?? null, ln);
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(this.nextRandom() * (i + 1));
          const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
        }
        return null;
      });
      if (name === 'permutation') return nat('permutation', (args, _k, ln) => {
        const src = args[0];
        const arr = typeof src === 'number'
          ? Array.from({ length: Math.floor(src) }, (_x, i) => i) as Value[]
          : [...iterableToArray(src ?? null, ln)];
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(this.nextRandom() * (i + 1));
          const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
        }
        return arr;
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
      if (name === 'dot') return nat('dot', (args, _k, ln) => {
        const a = args[0]; const b = args[1];
        if (a instanceof Vec && b instanceof Vec) return a.x * b.x + a.y * b.y + a.z * b.z;
        if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
          return a.reduce<number>((acc, x, i) => acc + toNum(x, ln, 'a number') * toNum(b[i], ln, 'a number'), 0);
        }
        return failAt(ln, 'np.linalg.dot needs two matching vectors or lists.');
      });
      failAt(line, `np.linalg.${name} is not supported in Studio yet (norm works).`);
    }
    if (mod.name === 'math') {
      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      if (name === 'tau') return Math.PI * 2;
      if (name === 'inf') return Infinity;
      const table: Record<string, (n: number) => number> = {
        sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos,
        atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
        exp: Math.exp, log10: Math.log10, sqrt: Math.sqrt, fabs: Math.abs,
        floor: Math.floor, ceil: Math.ceil, trunc: Math.trunc, sign: Math.sign,
        degrees: (n) => (n * 180) / Math.PI, radians: (n) => (n * Math.PI) / 180,
      };
      if (name in table) return applyNum(name, table[name]);
      if (name === 'log') return applyNum('log', (n, ln) => { if (!(n > 0)) failAt(ln, 'math.log needs a positive number.'); return Math.log(n); });
      if (name === 'atan2') return nat('atan2', (args, _k, ln) =>
        Math.atan2(toNum(args[0], ln, 'a number'), toNum(args[1], ln, 'a number')));
      if (name === 'hypot') return nat('hypot', (args, _k, ln) =>
        Math.hypot(...args.map((a) => toNum(a, ln, 'a number'))));
      if (name === 'gcd') return nat('gcd', (args, _k, ln) => {
        let acc = 0;
        for (const a of args) {
          let x = Math.abs(Math.floor(toNum(a, ln, 'a number')));
          let y = acc;
          while (y) { const t = y; y = x % y; x = t; }
          acc = x;
        }
        return acc;
      });
      if (name === 'factorial') return nat('factorial', (args, _k, ln) => {
        const n = Math.floor(toNum(args[0], ln, 'a number'));
        if (n < 0 || n > 170) failAt(ln, 'math.factorial needs a whole number between 0 and 170.');
        let acc = 1;
        for (let i = 2; i <= n; i++) acc *= i;
        return acc;
      });
      if (name === 'isfinite') return nat('isfinite', (args, _k, ln) => Number.isFinite(toNum(args[0], ln, 'a number')));
      if (name === 'isnan') return nat('isnan', (args, _k, ln) => Number.isNaN(toNum(args[0], ln, 'a number')));
      failAt(line, `math.${name} is not supported in Studio yet.`);
    }
    if (mod.name === 'random') {
      if (name === 'seed') return nat('seed', (args, _k, ln) => {
        this.rngState = args[0] !== undefined ? ((Math.floor(toNum(args[0], ln, 'a seed')) >>> 0) || 123456789) : 123456789;
        return null;
      });
      if (name === 'random') return nat('random', () => this.nextRandom());
      if (name === 'randint') return nat('randint', (args, _k, ln) => {
        const lo = Math.ceil(toNum(args[0], ln, 'a number'));
        const hi = Math.floor(toNum(args[1] ?? 0, ln, 'a number'));
        return lo + Math.floor(this.nextRandom() * (hi - lo + 1));
      });
      if (name === 'uniform') return nat('uniform', (args, _k, ln) => {
        const a = toNum(args[0], ln, 'a number');
        const b = args[1] !== undefined ? toNum(args[1], ln, 'a number') : 1;
        return a + this.nextRandom() * (b - a);
      });
      if (name === 'choice') return nat('choice', (args, _k, ln) => {
        const seq = iterableToArray(args[0] ?? null, ln);
        if (!seq.length) failAt(ln, 'random.choice needs a non-empty sequence.');
        return seq[Math.floor(this.nextRandom() * seq.length)];
      });
      failAt(line, `random.${name} is not supported in Studio yet (seed, random, randint, uniform, choice work).`);
    }
    if (mod.name === 'manimlib') {
      const v = this.globals.get(name);
      if (v !== undefined) return v;
      failAt(line, `manimlib has no .${name} in Studio yet.`);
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
    set('BOLD', 'bold'); set('NORMAL', 'normal'); set('LIGHT', 'light');
    set('random', { __mod: true, name: 'random' } as ModuleObj);
    set('DEGREES', Math.PI / 180); set('RADIANS', 1);
    set('IN', new Vec(0, 0, -1)); set('OUT', new Vec(0, 0, 1));
    set('Scene', { __cls: true, name: 'Scene', methods: new Map() } as UserClass);
    for (const cn of ['ThreeDScene', 'MovingCameraScene', 'ZoomedScene', 'SceneFileWriter']) {
      set(cn, { __cls: true, name: cn, methods: new Map() } as UserClass);
    }
    set('config', this.configObj);
    set('math', { __mod: true, name: 'math' } as ModuleObj);
    set('np', { __mod: true, name: 'np' } as ModuleObj);
    set('normalize', nat('normalize', (args, _k, ln) => {
      const v = toVec(args[0], ln);
      const len = Math.hypot(v.x, v.y, v.z);
      if (len === 0) failAt(ln, 'cannot normalize a zero vector.');
      return new Vec(v.x / len, v.y / len, v.z / len);
    }));
    const lerpHex = (c1: Value, c2: Value, alpha: number, ln: number): string => {
      const parse = (v: Value): [number, number, number] => {
        const hex = resolveColor(v, ln).replace('#', '');
        return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
      };
      const ca = parse(c1); const cb = parse(c2);
      const tt = Math.min(1, Math.max(0, alpha));
      return '#' + ca.map((x, i) => Math.round(x + (cb[i] - x) * tt).toString(16).padStart(2, '0')).join('');
    };
    set('interpolate_color', nat('interpolate_color', (args, _k, ln) => {
      const alpha = args[2] !== undefined ? toNum(args[2], ln, 'alpha') : 0.5;
      return lerpHex(args[0], args[1], alpha, ln);
    }));
    set('color_gradient', nat('color_gradient', (args, _k, ln) => {
      const n = Math.max(2, Math.round(toNum(args[2] ?? 2, ln, 'a count')));
      const out: string[] = [];
      for (let i = 0; i < n; i++) out.push(lerpHex(args[0], args[1], i / (n - 1), ln));
      return out;
    }));
    set('ValueTracker', nat('ValueTracker', (args, _k, ln) => ({
      __tracker: true,
      value: args[0] === undefined ? 0 : toNum(args[0], ln, 'a number'),
    }) as TrackerObj));
    set('always_redraw', nat('always_redraw', (args, _k, ln) => {
      const fn = args[0];
      if (fn === undefined) failAt(ln, 'always_redraw needs a function like lambda: Circle().');
      const made = this.callValue(fn, [], new Map(), ln, 'always_redraw');
      if (!isMob(made)) failAt(ln, 'always_redraw function must return a shape.');
      (made as Mob).redrawFn = fn;
      return made;
    }));
    const mathTable: Record<string, (n: number) => number> = {
      sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos,
      atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, exp: Math.exp,
      log2: Math.log2, log10: Math.log10, sqrt: Math.sqrt, radians: (n) => (n * Math.PI) / 180,
      degrees: (n) => (n * 180) / Math.PI,
    };
    for (const [fnName, f] of Object.entries(mathTable)) {
      set(fnName, nat(fnName, (args, _k, ln) => f(toNum(args[0], ln, 'a number'))));
    }
    const clamp01 = (n: number): number => Math.max(0, Math.min(1, n));
    set('smooth', nat('smooth', (args, _k, ln) => { const t = clamp01(toNum(args[0], ln, 'a number')); return t * t * (3 - 2 * t); }));
    set('linear', nat('linear', (args, _k, ln) => clamp01(toNum(args[0], ln, 'a number'))));
    set('rush_into', nat('rush_into', (args, _k, ln) => { const t = clamp01(toNum(args[0], ln, 'a number')); return Math.sqrt(t); }));
    set('rush_from', nat('rush_from', (args, _k, ln) => { const t = clamp01(toNum(args[0], ln, 'a number')); return 1 - Math.sqrt(1 - t); }));
    set('there_and_back', nat('there_and_back', (args, _k, ln) => { const t = clamp01(toNum(args[0], ln, 'a number')); return t < 0.5 ? 2 * t : 2 - 2 * t; }));
    set('wiggle', nat('wiggle', (args, _k, ln) => clamp01(toNum(args[0], ln, 'a number'))));
    set('squareroot', nat('squareroot', (args, _k, ln) => Math.sqrt(clamp01(toNum(args[0], ln, 'a number')))));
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
      if (isMob(v) && v.spec.kind === 'group') return (v.children ?? []).length;
      return failAt(ln, 'len() needs a list or text.');
    }));
    const fold = (label: string, f: (a: number, b: number) => number): NativeFn =>
      nat(label, (args, _k, ln) => {
        if (!args.length) failAt(ln, `${label}() needs at least one number.`);
        return args.map((a) => toNum(a, ln, 'a number')).reduce((a, b) => f(a, b));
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
      'Circle', 'Square', 'Rectangle', 'RoundedRectangle', 'Triangle',
      'RegularPolygon', 'Pentagon', 'Hexagon', 'Line', 'DashedLine', 'Arrow',
      'Polygon', 'VMobject', 'Ellipse', 'Dot', 'Text', 'MathTex', 'Tex', 'TexText',
      'VGroup', 'Group', 'Angle', 'Arc', 'Sector', 'CircleSector', 'Annulus',
      'Star', 'Cross', 'Vector', 'DoubleArrow', 'CurvedArrow', 'DashedVMobject',
      'VMobjectFromPoints', 'OpenVMobject', 'ClosedVMobject', 'Axes', 'ThreeDAxes',
      'NumberPlane', 'ParametricFunction', 'FunctionGraph', 'DecimalNumber', 'Integer',
      'SurroundingRectangle', 'BackgroundRectangle', 'NumberLine', 'Surface',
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
    set('ShowCreation', this.animConstructor('ShowCreation', 'create'));
    set('GrowFromEdge', this.animConstructor('GrowFromEdge', 'grow'));
    set('GrowFromPoint', this.animConstructor('GrowFromPoint', 'grow'));
    set('Flash', this.animConstructor('Flash', 'create'));
    set('FadeTransform', this.animConstructor('FadeTransform', 'transform'));
    set('TransformFromCopy', this.animConstructor('TransformFromCopy', 'transform'));
    set('ShrinkToCenter', this.animConstructor('ShrinkToCenter', 'shrink'));
    const isAnimVal = (v: Value): boolean =>
      typeof v === 'object' && v !== null && ('__anim' in v || '__animate' in v || '__lagged' in v);
    const laggedNat = (label: string): NativeFn => nat(label, (args, _k, ln) => {
      for (const a of args) {
        if (!isAnimVal(a)) failAt(ln, `${label} takes animations like Create(shape).`);
      }
      return { __lagged: true, anims: args } as LaggedValue;
    });
    set('LaggedStart', laggedNat('LaggedStart'));
    set('AnimationGroup', laggedNat('AnimationGroup'));
    set('LaggedStartMap', nat('LaggedStartMap', (args, _k, ln) => {
      const fn = args[0]; const grp = args[1];
      if (fn === undefined || !isMob(grp)) failAt(ln, 'LaggedStartMap needs a function and a group, like LaggedStartMap(lambda m: FadeIn(m), my_group).');
      const kids = (grp as Mob).spec.kind === 'group' ? ((grp as Mob).children ?? []) : [grp as Mob];
      const anims = kids.map((k) => this.callValue(fn, [k], new Map(), ln, 'LaggedStartMap'));
      for (const a of anims) {
        if (!isAnimVal(a)) failAt(ln, 'LaggedStartMap function must return animations like FadeIn(shape).');
      }
      return { __lagged: true, anims } as LaggedValue;
    }));
    const stateAnim = (label: string, build: (state: Mob, args: Value[], ln: number) => void): NativeFn =>
      nat(label, (args, _k, ln) => {
        const t = args[0];
        if (!isMob(t)) failAt(ln, `${label} needs a shape first.`);
        const state = cloneMob(t as Mob);
        build(state, args, ln);
        return { __anim: true, kind: 'transform', target: t as Mob, targetState: state, shiftX: 0, shiftY: 0 } as AnimValue;
      });
    set('Rotate', stateAnim('Rotate', (state, args, ln) => {
      applyRotate(state, toNum(args[1], ln, 'an angle'));
    }));
    set('ScaleInPlace', stateAnim('ScaleInPlace', (state, args, ln) => {
      applyScale(state, toNum(args[1], ln, 'a scale factor'));
    }));
    set('Indicate', stateAnim('Indicate', (state) => { applyScale(state, 1.18); }));
    set('MoveAlongPath', nat('MoveAlongPath', (args, _k, ln) => {
      const t = args[0]; const path = args[1];
      if (!isMob(t) || !isMob(path)) failAt(ln, 'MoveAlongPath needs a shape and a path shape.');
      return {
        __anim: true, kind: 'transform', target: t as Mob,
        targetState: cloneMob(path as Mob), shiftX: 0, shiftY: 0,
      } as AnimValue;
    }));
  }
}

const MOB_METHODS = new Set([
  'scale', 'shift', 'move_to', 'set_color', 'set_fill', 'set_stroke',
  'set_opacity', 'rotate', 'to_edge', 'to_corner', 'next_to', 'get_center',
  'copy', 'get_width', 'get_height', 'set_points_as_corners', 'set_points_as_smooth_curve', 'add',
  'remove', 'set_z_index', 'arrange', 'set_x', 'set_y', 'set_width', 'set_height',
  'match_width', 'match_height', 'stretch', 'align_to', 'set_color_by_gradient',
  'get_x', 'get_y', 'get_top', 'get_bottom', 'get_left', 'get_right', 'get_corner',
  'apply_function', 'become', 'fade', 'set_sheen', 'plot', 'c2p', 'p2c', 'add_coordinates',
  'center', 'add_updater', 'clear_updaters', 'x_axis', 'y_axis', 'get_axis_labels',
  'get_x_axis_label', 'get_y_axis_label', 'add_background_rectangle',
  'get_start', 'get_end', 'coords_to_point',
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
  const frame = interp.makeMob('rectangle');
  frame.spec.width = 14.222; frame.spec.height = 8; frame.spec.fillOpacity = 0;
  const cfgBg = interp.configObj.values.get('background_color');
  const cam: CameraObj = {
    __camera: true,
    background_color: typeof cfgBg === 'string' ? cfgBg : '#000000',
    frame_width: 14.222, frame_height: 8, frame, extra: new Map(),
  };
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
