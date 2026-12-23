// Efeitos e instrumentos sintetizados na hora. Tudo gerado por código: sem amostras de terceiros, uso livre.
// node sons.mjs lista | node sons.mjs impacto saida.wav [--semente 3] | node sons.mjs biblioteca pasta [--var 6]
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { SR, gravarWav, args, morrer } from './lib.mjs';
const T = Math.PI * 2, { sin, exp, pow, min, max, abs, tanh, random } = Math;
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const buf = d => new Float32Array(Math.ceil(d * SR));
const gera = (d, fn) => { const b = buf(d); for (let i = 0; i < b.length; i++) b[i] = fn(i / SR, i); return b; };
/** Filtro de estado variável com corte modulável. tipo: lp|bp|hp */
export function svf(x, fc, q = .8, tipo = 'lp') {
  let a = 0, b = 0; const o = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) { const f = typeof fc === 'function' ? fc(i / SR) : fc, g = Math.tan(Math.PI * min(f, SR * .45) / SR), k = 1 / q, h = 1 / (1 + g * (g + k)), v3 = x[i] - b, v1 = h * a + g * h * v3, v2 = b + g * h * a + g * g * h * v3; a = 2 * v1 - a; b = 2 * v2 - b; o[i] = tipo === 'lp' ? v2 : tipo === 'bp' ? v1 : x[i] - k * v1 - v2; }
  return o;
}
const ruido = (d, r) => gera(d, () => r() * 2 - 1);
const env = (x, f) => { for (let i = 0; i < x.length; i++) x[i] *= f(i / SR); return x; };
const soma = (...v) => { const o = new Float32Array(max(...v.map(x => x.length))); for (const x of v) for (let i = 0; i < x.length; i++) o[i] += x[i]; return o; };
const varre = (d, f, amp, h = [1]) => { let p = 0; return gera(d, t => { p += f(t) / SR; let s = 0; h.forEach((a, n) => s += a * sin(T * p * (n + 1))); return s * amp(t); }); };
const em = (x, t) => { const n = Math.round(t * SR), o = new Float32Array(x.length + n); o.set(x, n); return o; };
/** Reverb simples (combs + allpass) estéreo */
export function reverb(x, dec = 1.5, mix = .3, r = rng(7)) {
  const n = x.length + Math.round(dec * SR * .8), out = [0, 1].map(c => {
    const s = new Float32Array(n), ds = [1557, 1617, 1491, 1422, 1277, 1356].map(v => v + c * 23 + (r() * 20 | 0));
    for (const d of ds) { const g = pow(10, -3 * d / SR / dec), b = new Float32Array(d); let lp = 0, p = 0; for (let i = 0; i < n; i++) { const y = b[p]; lp = y * .7 + lp * .3; b[p] = (x[i] || 0) + lp * g; p = (p + 1) % d; s[i] += y / 6; } }
    for (const d of [225, 556, 441]) { const b = new Float32Array(d); let p = 0; for (let i = 0; i < n; i++) { const y = b[p], v = s[i] + y * .5; b[p] = v; s[i] = y - v * .5; p = (p + 1) % d; } }
    for (let i = 0; i < n; i++) s[i] = (x[i] || 0) * (1 - mix * .4) + s[i] * mix * 1.6; return s;
  }); return out;
}
const sino = (t, a, d) => t < a ? t / a : exp(-(t - a) / d);
// Cada receita devolve [mono, instante do pico em s, reverb (decaimento, mistura), panorâmica em movimento]
const R = {
  passagem: r => { const d = .55 + r() * .25, p = d * .5; return [env(svf(ruido(d, r), t => 300 + 5200 * exp(-pow((t - p) / (d * .2), 2)), 1.3, 'bp'), t => pow(max(0, sin(Math.PI * t / d)), 2.2) * 1.8), p, 1, .15, 1]; },
  'passagem-curta': r => { const d = .26 + r() * .1, p = d * .45; return [env(svf(ruido(d, r), t => 900 + 7000 * exp(-pow((t - p) / (d * .22), 2)), 1, 'bp'), t => pow(max(0, sin(Math.PI * t / d)), 2) * 1.6), p, .6, .1, 1]; },
  'passagem-grave': r => { const d = .9, p = .45; return [env(svf(ruido(d, r), t => 90 + 900 * exp(-pow((t - p) / .16, 2)), 1.6, 'lp'), t => pow(sin(Math.PI * t / d), 2) * 3), p, 1.4, .25, 1]; },
  vento: r => { const d = 3, f = .4 + r() * .4; return [env(svf(ruido(d, r), t => 420 + 260 * sin(T * f * t) + 120 * sin(T * 1.7 * t), 2.2, 'bp'), t => min(1, t / .8, (d - t) / 1) * 1.6), 1.2, 1.5, .2, 1]; },
  impacto: r => { const f = 44 + r() * 14; return [soma(varre(1.6, t => f + 130 * exp(-t * 28), t => exp(-t * 3.2) * 1.1), env(svf(ruido(.5, r), 1800, .7), t => exp(-t * 26) * 1.1), env(svf(ruido(1.2, r), 220, .8), t => exp(-t * 5) * 1.5)).map(v => tanh(v * 1.6) * .8), .004, 2.4, .35, 0]; },
  trovao: r => { const b = svf(ruido(3.4, r), t => 1400 * exp(-t * 2.4) + 70, .8); const g = Array.from({ length: 7 }, () => [r() * 1.6, .3 + r() * .7]); return [env(b, t => (exp(-t * 14) * 1.4 + g.reduce((s, [q, a]) => s + (t > q ? a * exp(-(t - q) * 5) : 0), 0) + .5 * exp(-t)) * 1.7).map(v => tanh(v * 1.5)), .01, 3, .4, 0]; },
  batida: () => [soma(varre(.4, t => 52 + 50 * exp(-t * 40), t => exp(-t * 13)), em(varre(.4, t => 46 + 40 * exp(-t * 40), t => .7 * exp(-t * 13)), .22)), .005, .8, .12, 0],
  pop: r => { const f = 380 + r() * 340; return [varre(.12, t => f * (1 + 1.5 * t / .06), t => sino(t, .003, .022)), .005, .4, .08, 0]; },
  bolha: r => { const f = 260 + r() * 300; return [varre(.22, t => f + 900 * t * 4, t => sino(t, .01, .05)), .02, .6, .15, 0]; },
  clique: r => [soma(env(svf(ruido(.03, r), 3600 + r() * 1500, 2, 'bp'), t => exp(-t * 420) * 2.4), varre(.03, () => 1900 + r() * 1, t => exp(-t * 300) * .3)), .001, .3, .05, 0],
  tique: r => [varre(.04, () => 2600 + 500 * .5, t => exp(-t * 190) * .7), .001, .3, .08, 0],
  teclado: r => { let o = buf(.9), t = 0; while (t < .75) { const k = em(env(svf(ruido(.05, r), 1500 + r() * 2500, 1.4, 'bp'), q => exp(-q * 130) * (1 + r() * .02) * 1.5), t); o = soma(o, k); t += .06 + r() * .07; } return [o, .002, .3, .06, 0]; },
  camera: r => [soma(env(svf(ruido(.05, r), 3200, 1.2, 'bp'), t => exp(-t * 120) * 2), em(env(svf(ruido(.09, r), 2100, 1.1, 'bp'), t => exp(-t * 60) * 2), .075), varre(.06, () => 190, t => exp(-t * 70) * .5)), .003, .4, .1, 0],
  sino: r => { const f = 780 * pow(2, (r() * 5 | 0) / 12); return [soma(...[[1, 1, 1.1], [2.01, .5, .7], [2.99, .32, .45], [4.21, .2, .28], [5.43, .12, .16]].map(([k, a, d]) => varre(2, () => f * k, t => a * .5 * sino(t, .002, d)))), .003, 2.2, .3, 0]; },
  brilho: r => { let o = buf(1); const e = [0, 2, 4, 7, 9, 12, 14, 16, 19, 24]; for (let i = 0; i < 12; i++) o = soma(o, em(varre(.5, () => 1200 * pow(2, e[r() * 10 | 0] / 12), t => .3 * sino(t, .002, .11)), i * .05 + r() * .02)); return [o, .25, 2.2, .4, 1]; },
  subida: r => { const d = 2; return [soma(env(svf(ruido(d, r), t => 250 + 7000 * pow(t / d, 2.4), 1.6, 'bp'), t => pow(t / d, 2) * 1.5 * min(1, (d - t) / .015)), varre(d, t => 110 * pow(2, 2 * t / d), t => .3 * pow(t / d, 1.6) * min(1, (d - t) / .015), [1, .5, .33, .25])), d - .02, 1, .15, 1]; },
  descida: r => { const d = 1.6; return [soma(varre(d, t => 700 * exp(-t * 2.4) + 34, t => .7 * exp(-t * 1.6), [1, .4, .2]), env(svf(ruido(d, r), t => 5000 * exp(-t * 3) + 90, 1), t => .6 * exp(-t * 2.4))), .01, 1.8, .3, 0]; },
  grave: () => [varre(2, t => 38 + 42 * exp(-t * 6), t => sino(t, .01, .7) * 1.1).map(v => tanh(v * 1.5)), .02, 1, .08, 0],
  falha: r => { let o = buf(.4), t = 0; while (t < .36) { const f = 100 + r() * 2600, q = .012 + r() * .04; o = soma(o, em(gera(q, x => (sin(T * f * x) > 0 ? .5 : -.5) * (r() > .1 ? 1 : 0)), t)); t += q + r() * .02; } return [svf(o, 6000, .7), .01, .4, .06, 1]; },
  choque: r => [env(gera(.45, t => tanh(6 * sin(T * (1400 * exp(-t * 7) + 80) * t + 5 * (r() - .5)))), t => .7 * exp(-t * 8)), .005, .8, .15, 1],
  sucesso: () => [soma(...[0, 4, 7, 12].map((s, i) => em(varre(.7, () => 660 * pow(2, s / 12), t => .35 * sino(t, .004, .2), [1, .3, .1]), i * .075))), .23, 1.4, .25, 0],
  erro: () => [soma(...[0, 1].map(i => em(varre(.16, () => 196 - i * 28, t => .5 * min(1, t / .005, (.16 - t) / .02), [1, .6, .5, .3, .3]), i * .17))), .01, .4, .06, 0],
  papel: r => { const g = Array.from({ length: 26 }, () => [r() * .35, r()]); return [env(svf(ruido(.45, r), 3800, .8, 'hp'), t => g.reduce((s, [q, a]) => s + (t > q ? a * exp(-(t - q) * 90) : 0), 0) * .7 + .1 * sin(Math.PI * t / .45)), .1, .4, .06, 1]; },
  fita: r => [soma(varre(.9, t => 420 * pow(max(.02, 1 - t / .9), 1.5), t => .6 * min(1, (.9 - t) / .05), [1, .6, .4, .3]), env(svf(ruido(.9, r), 2500, 1, 'bp'), t => .25 * (1 - t / .9))), .02, .5, .08, 0],
};
export const nomes = Object.keys(R);
const cache = new Map();
export function efeito(nome, semente = 1) {
  if (!R[nome]) morrer(`efeito desconhecido: ${nome}. Existem: ${nomes.join(', ')}`);
  const k = nome + semente; if (cache.has(k)) return cache.get(k);
  const r = rng(semente * 7919 + nome.length * 131), [m, pico, dec, mix, mov] = R[nome](r), [L, D] = reverb(m, dec, mix, r), dir = r() > .5 ? 1 : -1;
  if (mov) for (let i = 0; i < L.length; i++) { const p = dir * (min(1, i / m.length) * 2 - 1) * .7; L[i] *= Math.sqrt((1 - p) / 2) * 1.414; D[i] *= Math.sqrt((1 + p) / 2) * 1.414; }
  let mx = 0; for (let i = 0; i < L.length; i++) mx = max(mx, abs(L[i]), abs(D[i])); const g = .89 / (mx || 1), fd = .03 * SR;
  for (let i = 0; i < L.length; i++) { const f = min(1, (L.length - i) / fd) * g; L[i] *= f; D[i] *= f; }
  const o = { L, R: D, pico }; cache.set(k, o); return o;
}
// ---------- instrumentos para trilha e remix ----------
export const nota = m => 440 * pow(2, (m - 69) / 12);
const serra = (f, t) => { let s = 0; for (let h = 1; h < 14 && f * h < 14000; h++) s += sin(T * f * h * t) / h; return s * .6; };
export const inst = {
  bumbo: (r, forte = 1) => soma(varre(.45, t => 47 + 160 * exp(-t * 38), t => exp(-t * 8.5) * 1.05), env(ruido(.01, r), t => exp(-t * 500) * .4)).map(v => tanh(v * 1.5 * forte) * .85),
  bumboFunk: r => soma(varre(.3, t => 58 + 240 * exp(-t * 46), t => exp(-t * 13) * 1.2), env(ruido(.012, r), t => exp(-t * 380) * .5)).map(v => tanh(v * 2.4) * .8),
  caixa: r => soma(varre(.2, t => 185 + 70 * exp(-t * 50), t => exp(-t * 22) * .6), env(svf(ruido(.28, r), 1500, .7, 'hp'), t => exp(-t * 17) * .75)),
  palma: r => env(svf(ruido(.3, r), 1500, 1.4, 'bp'), t => 2.2 * (t < .03 ? exp(-(t % .01) * 260) : exp(-(t - .03) * 17))),
  chimbal: (r, ab = 0) => env(svf(ruido(ab ? .3 : .07, r), 7800, .9, 'hp'), t => exp(-t * (ab ? 13 : 75)) * .5),
  tambor: (r, f = 150) => soma(varre(.3, t => f + f * .7 * exp(-t * 30), t => exp(-t * 14)), env(svf(ruido(.05, r), 1800, 1, 'bp'), t => exp(-t * 90) * .7)).map(v => tanh(v * 1.7) * .8),
  bloco: (r, f = 820) => varre(.09, () => f, t => exp(-t * 55) * .8, [1, .25]),
  sinoVaca: (r, m = 72) => { const f = nota(m); return svf(gera(.42, t => ((sin(T * f * t) > 0 ? 1 : -1) + (sin(T * f * 1.483 * t) > 0 ? 1 : -1)) * .34 * exp(-t * 8.5)), 2600, 1.3, 'bp').map(v => tanh(v * 2.4) * .7); },
  prato: r => env(svf(ruido(2.2, r), 4200, .7, 'hp'), t => exp(-t * 2) * .6),
  oito08: (m, d) => varre(d, t => nota(m) * (1 + .9 * exp(-t * 45)), t => min(1, t / .003) * exp(-t * 1.3) * min(1, (d - t) / .03), [1, .16]).map(v => tanh(v * 2.1) * .75),
  baixo: (m, d) => svf(gera(d, t => serra(nota(m), t) * min(1, t / .005, (d - t) / .02)), t => 240 + 1500 * exp(-t * 11), 1.8).map(v => tanh(v * 1.6) * .75),
  piano: (m, d) => { const f = nota(m), D = d + .5; return gera(D, t => { let s = 0; for (let h = 1; h < 8 && f * h < 12000; h++) s += sin(T * f * h * (1 + .00035 * h * h) * t) * pow(h, -1.35) * exp(-t * (.9 + h * .75 + f / 900)); return s * .5 * min(1, t / .002) * (t > d ? exp(-(t - d) * 11) : 1); }); },
  tecla: (m, d) => { const f = nota(m); return gera(d + .3, t => sin(T * f * t + 1.6 * exp(-t * 5) * sin(T * f * 2 * t)) * .5 * exp(-t * 1.7) * min(1, t / .003, max(0, d + .3 - t) / .3)); },
  colchao: (m, d) => svf(gera(d, t => (serra(nota(m) * .996, t) + serra(nota(m) * 1.004, t)) * .28 * min(1, t / .5, (d - t) / .5)), 1100, .7),
  arpejo: (m, d) => svf(gera(d, t => serra(nota(m), t) * .5 * exp(-t * 9) * min(1, t / .002)), t => 700 + 4200 * exp(-t * 18), 1.7),
  lead: (m, d) => svf(gera(d, t => (serra(nota(m), t) + serra(nota(m) * 1.007, t)) * .33 * min(1, t / .006, (d - t) / .03)), 3600, 1),
};
/** Soma x (mono ou {L,R}) numa pista estéreo */
export function por(pista, x, t, g = 1, pan = 0) { const [l, r] = pista, a = x.L || x, b = x.R || x, i0 = Math.round(t * SR), gl = g * min(1, 1 - pan), gr = g * min(1, 1 + pan); for (let i = max(0, -i0); i < a.length; i++) { const k = i0 + i; if (k >= l.length) break; l[k] += a[i] * gl; r[k] += b[i] * gr; } }
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const o = args({ semente: 1, var: 4 }), [c, s] = o._;
  if (!c || c === 'lista') console.log(nomes.join('\n'));
  else if (c === 'biblioteca') { let n = 0; for (const k of nomes) { fs.mkdirSync(path.join(s || 'sons', k), { recursive: true }); for (let v = 1; v <= o.var; v++, n++) { const e = efeito(k, v); gravarWav(path.join(s || 'sons', k, `${k}-${v}.wav`), [e.L, e.R]); } } console.log(n + ' sons'); }
  else { const e = efeito(c, o.semente); gravarWav(s || c + '.wav', [e.L, e.R]); console.log(`${s || c + '.wav'} pico em ${e.pico.toFixed(3)}s`); }
}
