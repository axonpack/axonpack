import { scriptText } from './script-text.util';

/**
 * TeX as plain Unicode text, for math with no renderer of the app's: `x^2` reads `x²`, `\Delta`
 * reads `Δ`, `\frac{a}{b}` reads `a/b`. It covers the symbols chat replies use most, not TeX layout,
 * so an app that needs real typesetting passes a `math` or `mathBlock` renderer.
 */
// prettier-ignore
const SYMBOLS: Record<string, string> = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ',
  eta: 'η', theta: 'θ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π',
  rho: 'ρ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ',
  omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ',
  Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
  pm: '±', mp: '∓', times: '×', div: '÷', cdot: '·', le: '≤', leq: '≤', ge: '≥', geq: '≥',
  ne: '≠', neq: '≠', approx: '≈', equiv: '≡', sim: '∼', propto: '∝', infty: '∞', to: '→',
  rightarrow: '→', leftarrow: '←', Rightarrow: '⇒', Leftarrow: '⇐', iff: '⇔', implies: '⇒',
  sum: '∑', prod: '∏', int: '∫', oint: '∮', partial: '∂', nabla: '∇', in: '∈', notin: '∉',
  subset: '⊂', subseteq: '⊆', cup: '∪', cap: '∩', emptyset: '∅', forall: '∀', exists: '∃',
  neg: '¬', land: '∧', lor: '∨', ldots: '…', cdots: '⋯', dots: '…', circ: '∘', degree: '°',
  angle: '∠', perp: '⊥', parallel: '∥', sqrt: '√', log: 'log', ln: 'ln', sin: 'sin', cos: 'cos',
  tan: 'tan', lim: 'lim', max: 'max', min: 'min', exp: 'exp',
};

const GROUP = String.raw`\{([^{}]*)\}`;

export function texText(tex: string): string {
  let out = tex;
  // Innermost groups first, so `\frac{\sqrt{x}}{2}` works from the inside out.
  for (let n = 0; n < 5; n += 1) {
    const before = out;
    out = out
      .replace(
        new RegExp(String.raw`\\[dt]?frac\s*${GROUP}\s*${GROUP}`, 'g'),
        (_, a, b) => `${wrap(a)}/${wrap(b)}`
      )
      .replace(new RegExp(String.raw`\\sqrt\s*${GROUP}`, 'g'), (_, a) => `√${wrap(a)}`)
      .replace(
        new RegExp(String.raw`\\(?:text|mathrm|mathbf|mathit|operatorname)\s*${GROUP}`, 'g'),
        '$1'
      )
      .replace(new RegExp(String.raw`([\^_])${GROUP}`, 'g'), (_, op, a) => script(a, op));
    if (out === before) break;
  }
  return out
    .replace(/([\^_])(\\?[A-Za-z0-9])/g, (_, op, a) => script(a, op))
    .replace(/\\(?:left|right|displaystyle)\b/g, '')
    .replace(/\\(?:,|;|:|!|quad|qquad| )/g, ' ')
    .replace(/\\([A-Za-z]+)/g, (all, name) => SYMBOLS[name] ?? all)
    .replace(/\\([{}%$&#_])/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/ {2,}/g, ' ')
    .trim();
}

const wrap = (s: string) => (/^[\w.√]+$/.test(s.trim()) ? s.trim() : `(${s.trim()})`);

function script(text: string, op: string) {
  const plain = text.replace(/\\([A-Za-z]+)/g, (all, name) => SYMBOLS[name] ?? all);
  return scriptText(plain, op === '^' ? 'sup' : 'sub') ?? `${op}${wrap(plain)}`;
}
