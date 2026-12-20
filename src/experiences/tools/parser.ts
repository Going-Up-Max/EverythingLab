/** Safe expression evaluator (no eval / Function). Supports + - * / ^ % ! ( ), constants, functions, variables. */
export type Vars = Record<string, number>;
export class MathError extends Error {}

const FUNCS: Record<string, (...a: number[]) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, ln: Math.log, log: Math.log10, log10: Math.log10, log2: Math.log2,
  sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, exp: Math.exp,
  min: Math.min, max: Math.max, pow: Math.pow, sign: Math.sign, fact: (n) => factorial(n), atan2: Math.atan2,
};
const TRIG_IN = new Set(['sin', 'cos', 'tan']);
const TRIG_OUT = new Set(['asin', 'acos', 'atan', 'atan2']);

export function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) throw new MathError('Factorial needs a whole number ≥ 0');
  if (n > 170) return Infinity;
  let r = 1; for (let i = 2; i <= n; i++) r *= i; return r;
}

type Tok = { t: 'num' | 'id' | 'op'; v: string };
function lex(src: string): Tok[] {
  const out: Tok[] = []; let i = 0;
  const s = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt');
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++;
      if (/[eE]/.test(s[j] ?? '') && /[0-9+-]/.test(s[j + 1] ?? '')) { j++; if (/[+-]/.test(s[j])) j++; while (j < s.length && /[0-9]/.test(s[j])) j++; }
      const txt = s.slice(i, j); if (isNaN(Number(txt))) throw new MathError(`Bad number "${txt}"`);
      out.push({ t: 'num', v: txt }); i = j; continue;
    }
    if (/[a-zA-Z_]/.test(c)) { let j = i; while (j < s.length && /[a-zA-Z0-9_]/.test(s[j])) j++; out.push({ t: 'id', v: s.slice(i, j) }); i = j; continue; }
    if ('+-*/^%!(),'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    throw new MathError(`Unexpected character "${c}"`);
  }
  return out;
}

const lexCache = new Map<string, Tok[]>();
function lexCached(src: string): Tok[] {
  let t = lexCache.get(src);
  if (!t) { t = lex(src); if (lexCache.size > 200) lexCache.clear(); lexCache.set(src, t); }
  return t;
}

export function evaluate(src: string, vars: Vars = {}, degrees = false): number {
  const toks = lexCached(src); let p = 0;
  const peek = () => toks[p]; const isOp = (v: string) => peek()?.t === 'op' && peek()!.v === v;
  const expect = (v: string) => { if (!isOp(v)) throw new MathError(`Expected "${v}"`); p++; };
  const consts: Vars = { pi: Math.PI, e: Math.E, tau: Math.PI * 2, phi: (1 + Math.sqrt(5)) / 2, ...vars };

  // precedence: + - < * / % < unary - < ^ (right assoc) < postfix ! < primary. Note -2^2 = -4.
  function expr(): number { let v = term(); while (isOp('+') || isOp('-')) { const o = toks[p++].v; const r = term(); v = o === '+' ? v + r : v - r; } return v; }
  function term(): number {
    let v = unary();
    for (;;) {
      if (isOp('*') || isOp('/') || isOp('%')) {
        const o = toks[p++].v; const r = unary();
        if (o === '*') v *= r; else if (o === '/') v /= r; else v %= r;
      } else if (peek() && (peek()!.t === 'num' || peek()!.t === 'id' || isOp('('))) { v *= unary(); } // implicit multiplication: 2pi, 3(4+1)
      else break;
    }
    return v;
  }
  function unary(): number { if (isOp('-')) { p++; return -unary(); } if (isOp('+')) { p++; return unary(); } return power(); }
  function power(): number { const b = postfix(); if (isOp('^')) { p++; return Math.pow(b, unary()); } return b; }
  function postfix(): number { let v = primary(); while (isOp('!')) { p++; v = factorial(v); } return v; }
  function primary(): number {
    const t = toks[p];
    if (!t) throw new MathError('Unexpected end of expression');
    if (t.t === 'num') { p++; return Number(t.v); }
    if (t.t === 'id') {
      p++;
      const name = t.v.toLowerCase();
      if (isOp('(')) {
        const f = FUNCS[name]; if (!f) throw new MathError(`Unknown function "${t.v}"`);
        p++; const args: number[] = [];
        if (!isOp(')')) { args.push(expr()); while (isOp(',')) { p++; args.push(expr()); } }
        expect(')');
        const a = TRIG_IN.has(name) && degrees ? args.map((x) => (x * Math.PI) / 180) : args;
        const r = f(...a); return TRIG_OUT.has(name) && degrees ? (r * 180) / Math.PI : r;
      }
      if (name in consts) return consts[name];
      if (t.v in consts) return consts[t.v];
      throw new MathError(`Unknown name "${t.v}"`);
    }
    if (t.v === '(') { p++; const v = expr(); expect(')'); return v; }
    throw new MathError(`Unexpected "${t.v}"`);
  }
  if (!toks.length) throw new MathError('Type an expression');
  const v = expr();
  if (p < toks.length) throw new MathError(`Unexpected "${toks[p].v}"`);
  return v;
}

export function formatResult(v: number): string {
  if (!isFinite(v)) return Number.isNaN(v) ? 'undefined' : v > 0 ? '∞' : '−∞';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e15 || a < 1e-9) return v.toExponential(10).replace(/\.?0+e/, 'e').replace('e+', ' × 10^').replace('e', ' × 10^');
  const r = Number(v.toPrecision(12));
  return r.toLocaleString('en-US', { maximumFractionDigits: 10 });
}
