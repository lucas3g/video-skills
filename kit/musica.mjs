// Compositor por estilo. Exporta compor(); CLI gera trilha original:
// node musica.mjs trilha.wav --estilo house --dur 20 [--bpm 124] [--tom Am] [--semente 2] [--canais pasta]
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { SR, args, gravarWav, morrer, ff } from './lib.mjs'; import { inst as sint, por, rng, efeito, reverb } from './sons.mjs'; import { gravados, temGravados } from './gravados.mjs';
const inst = temGravados ? { ...sint, ...gravados } : sint; // 808, baixo e sintetizadores continuam gerados por código
export const estilos = {
  funk: { bpm: 130, prog: [0, 0, 5, 3] }, phonk: { bpm: 140, prog: [0, 0, 5, 3] }, trap: { bpm: 142, prog: [0, 5, 3, 4] }, house: { bpm: 124, prog: [0, 5, 2, 6] },
  lofi: { bpm: 80, prog: [3, 4, 2, 5] }, slowed: { bpm: 76, prog: [0, 5, 3, 4] }, cinema: { bpm: 100, prog: [0, 5, 2, 6] }, pop: { bpm: 112, prog: [0, 5, 2, 6] },
};
const N = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
export function lerTom(s) { const m = /^([A-G][#b]?)(m?)$/.exec(s) || morrer('tom inválido: ' + s + ' (ex.: Am, F#, Bbm)'); return { pc: N[m[1]], menor: !!m[2] }; }
/** secoes: [{nome:'intro'|'subida'|'drop'|'quebra'|'fim', comp}] devolve {canais, bpm, drops, dur} */
export function compor({ estilo = 'house', bpm, tom = 'Am', secoes, dur, semente = 1 }) {
  const E = estilos[estilo] || morrer('estilos: ' + Object.keys(estilos).join(', ')); bpm ||= E.bpm;
  const r = rng(semente * 991), { pc, menor } = lerTom(tom), esc = menor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const bt = 60 / bpm, cp = bt * 4, s16 = bt / 4;
  if (!secoes) { const c = Math.max(4, Math.ceil(dur / cp)), i = Math.max(1, Math.round(c * .2)), s = Math.max(1, Math.round(c * .15)), f = c > 5 ? 1 : 0; secoes = [{ nome: 'intro', comp: i }, { nome: 'subida', comp: s }, { nome: 'drop', comp: c - i - s - f }, ...(f ? [{ nome: 'fim', comp: 1 }] : [])]; }
  const tot = secoes.reduce((a, s) => a + s.comp, 0), D = dur || tot * cp + 1.5, nova = () => [new Float32Array(Math.ceil(D * SR)), new Float32Array(Math.ceil(D * SR))];
  const C = { bateria: nova(), baixo: nova(), harmonia: nova(), melodia: nova(), efeitos: nova() };
  const grau = (g, o = 0) => pc + esc[((g % 7) + 7) % 7] + 12 * (Math.floor(g / 7) + o);
  const acorde = g => [grau(g, 4), grau(g + 2, 4), grau(g + 4, 4), ...(estilo === 'lofi' ? [grau(g + 6, 4)] : [])].map(m => m > pc + 60 ? m - 12 : m).map(m => m + 12);
  const motivo = Array.from({ length: 16 }, (_, i) => r() < (i % 4 ? .38 : .8) ? [0, 2, 4, 4, 7, 6, 2][r() * 7 | 0] : null), sw = estilo === 'lofi' ? .16 : estilo === 'house' ? .05 : 0;
  const mem = new Map(), k = (n, f) => mem.get(n) || (mem.set(n, f()), mem.get(n)), drops = []; let c0 = 0;
  const viradas = [];
  for (const S of secoes) {
    if (S.nome === 'drop') { drops.push(c0 * cp); por(C.efeitos, efeito('impacto', semente), c0 * cp, .55); por(C.bateria, inst.prato(r), c0 * cp, .4); }
    if (S.nome === 'subida') { const e = efeito('subida', semente); por(C.efeitos, e, (c0 + S.comp) * cp - e.pico, .4); }
    for (let c = 0; c < S.comp; c++) {
      const t0 = (c0 + c) * cp, g = E.prog[(c0 + c) % 4], ch = acorde(g);
      const raiz = grau(g, 2) > 40 ? grau(g, 1) + 0 : grau(g, 2), cheio = S.nome === 'drop', meio = S.nome === 'quebra', ini = S.nome === 'intro', sub = S.nome === 'subida', fim = S.nome === 'fim';
      const em = i => t0 + i * s16 + (i % 2 ? sw * bt : 0), B = (n, f, i, v, p = 0) => por(C.bateria, k(n + (temGravados ? r() * 3 | 0 : ''), f), em(i), v * (.92 + r() * .16), p);
      const bum = i => { B('b', () => inst.bumbo(r), i, .85); viradas.push(em(i)); };
      if (fim) { ch.forEach((m, i) => por(C.harmonia, inst.piano(m, cp), t0, .2, (i - 1) * .3)); por(C.baixo, inst.oito08(raiz, cp), t0, .5); if (c === 0) por(C.bateria, inst.bumbo(r), t0, .8); continue; }
      if (sub) { const p = c / S.comp; for (let i = 0; i < 16; i += p >= .5 || S.comp === 1 && i >= 8 ? 1 : 2) if (!(c === S.comp - 1 && i >= 14)) B('cx', () => inst.caixa(r), i, .1 + .35 * (p + i / 16 / S.comp)); }
      if (cheio || meio && estilo === 'lofi' || ini && ['lofi'].includes(estilo)) {
        if (estilo === 'house' || estilo === 'pop') { for (let i = 0; i < 16; i += 4) { bum(i); B('ca', () => inst.chimbal(r, 1), i + 2, .5, .2); } [4, 12].forEach(i => B('p', () => inst.palma(r), i, .5)); for (let i = 0; i < 16; i++) if (i % 4 !== 2) B('cf', () => inst.chimbal(r), i, i % 2 ? .22 : .32, -.25); }
        if (estilo === 'funk') { [0, 6, 12].forEach(i => { B('bf', () => inst.bumboFunk(r), i, .9); viradas.push(em(i)); }); [3, 6, 10, 12].forEach((i, n) => B('t' + n % 2, () => inst.tambor(r, n % 2 ? 210 : 280), i, .5, n % 2 ? .25 : -.25)); [4, 12].forEach(i => B('p', () => inst.palma(r), i, .4)); [0, 3, 6, 8, 11, 14].forEach(i => B('bl', () => inst.bloco(r, 900), i, .22, .35)); for (let i = 2; i < 16; i += 4) B('cf', () => inst.chimbal(r), i, .35, -.3); }
        if (estilo === 'phonk') { [0, 3, 8, 10].forEach(bum); [4, 12].forEach(i => { B('cx', () => inst.caixa(r), i, .55); B('p', () => inst.palma(r), i, .35); }); for (let i = 0; i < 16; i += 1) B('cf', () => inst.chimbal(r), i, i % 2 ? .18 : .34, -.2); }
        if (estilo === 'trap' || estilo === 'slowed') { (c % 2 ? [0, 6, 10] : [0, 7]).forEach(bum); B('p', () => inst.palma(r), 8, .6); B('cx', () => inst.caixa(r), 8, .35); for (let i = 0; i < 16; i += estilo === 'slowed' ? 4 : 2) B('cf', () => inst.chimbal(r), i, .38, .2); if (c % 2 && estilo === 'trap') for (let i = 0; i < 6; i++) B('cf', () => inst.chimbal(r), 12 + i * .667, .18 + i * .04, .2); }
        if (estilo === 'lofi') { [0, 7, 10].forEach(i => { B('b', () => inst.bumbo(r, .7), i, .6); viradas.push(em(i)); }); [4, 12].forEach(i => B('cx', () => svfLo(inst.caixa(r)), i, .45)); for (let i = 0; i < 16; i += 2) B('cf', () => inst.chimbal(r), i, i % 4 ? .24 : .15, .2); }
        if (estilo === 'cinema') { [0, 6, 8, 14].forEach((i, n) => B('t' + n % 2, () => inst.tambor(r, n % 2 ? 90 : 65), i, .8, n % 2 ? .2 : -.2)); }
      }
      if (cheio || meio) {
        if (['trap', 'slowed', 'phonk'].includes(estilo)) { [[0, 6], [7, 3], [10, 6]].forEach(([i, d]) => por(C.baixo, inst.oito08(raiz, d * s16), em(i), .72)); }
        else if (estilo === 'funk') [[0, 3], [6, 3], [12, 3]].forEach(([i, d]) => por(C.baixo, inst.oito08(raiz + 12, d * s16), em(i), .62));
        else if (estilo === 'lofi') [[0, 6], [8, 3], [11, 4]].forEach(([i, d], n) => por(C.baixo, inst.baixo(raiz + (n === 2 ? 7 : 0), d * s16), em(i), .42));
        else if (estilo === 'cinema') por(C.baixo, inst.baixo(raiz, cp * .98), t0, .45);
        else for (let i = 2; i < 16; i += 4) { por(C.baixo, inst.baixo(raiz + 12, s16 * 1.8), em(i), .5); por(C.baixo, inst.baixo(raiz + 12, s16 * .9), em(i + 1), .32); }
      }
      if (estilo === 'house' && cheio) [0, 3, 6, 10, 13].forEach(i => ch.forEach((m, n) => por(C.harmonia, inst.piano(m, s16 * 1.6), em(i), .2, (n - 1) * .35)));
      else if (estilo === 'lofi') ch.forEach((m, n) => { por(C.harmonia, inst.tecla(m, bt * 2.4), em(0) + n * .012, .22, (n - 1.5) * .25); por(C.harmonia, inst.tecla(m, bt), em(10) + n * .01, .15, (n - 1.5) * .25); });
      else { ch.forEach((m, n) => por(C.harmonia, inst.colchao(m, cp * 1.05), t0, cheio ? .2 : .26, (n - 1) * .5)); if (!cheio || estilo === 'pop') ch.forEach((m, n) => por(C.harmonia, inst.piano(m, bt * 2), t0 + n * .01, .17, (n - 1) * .3)); }
      motivo.forEach((q, i) => {
        if (q == null || ini && i % 4 || meio && i % 2) return; const m = grau(g + q, 5);
        if (estilo === 'phonk' && !ini) por(C.melodia, inst.sinoVaca(r, m), em(i), .4, i % 2 ? .15 : -.15);
        else if (estilo === 'funk' && cheio) por(C.melodia, inst.lead(m, s16 * .9), em(i), .22);
        else if (estilo === 'cinema' || estilo === 'lofi') { if (i % 2 === 0) por(C.melodia, inst.piano(m, bt), em(i), .24, .15); }
        else por(C.melodia, estilo === 'trap' || estilo === 'slowed' ? inst.tecla(m, bt * .8) : inst.arpejo(m, s16 * 2), em(i), .22, i % 2 ? .3 : -.3);
      });
    }
    c0 += S.comp;
  }
  // bombeio: harmonia e baixo abaixam a cada bumbo
  viradas.sort((a, b) => a - b); const prof = { house: .75, pop: .6, funk: .4, phonk: .5, lofi: .3 }[estilo] ?? .3;
  for (const n of ['harmonia', 'melodia', 'baixo']) for (const x of C[n]) for (const t of viradas) { const i0 = Math.round(t * SR), l = Math.round(.22 * SR); for (let i = 0; i < l && i0 + i < x.length; i++) x[i0 + i] *= 1 - prof * (n === 'melodia' ? .4 : 1) * Math.pow(1 - i / l, 1.5); }
  for (const n of ['harmonia', 'melodia']) { const [l, d] = C[n], m = l.map((v, i) => (v + d[i]) / 2), [a, b] = reverb(m, 1.8, .55); for (let i = 0; i < l.length; i++) { l[i] += (a[i] - m[i] * .78) * .6; d[i] += (b[i] - m[i] * .78) * .6; } }
  if (dur) for (const p of Object.values(C)) for (const x of p) { const f = Math.min(x.length, SR * .5 | 0); for (let i = 0; i < f; i++) x[x.length - 1 - i] *= i / f; }
  return { canais: C, bpm, drops, dur: D, batida: bt };
}
function svfLo(x) { let y = 0; return x.map(v => y += (v - y) * .35); }
export function misturar(canais, ganhos = {}) { const n = Math.max(...Object.values(canais).map(p => p[0].length)), o = [new Float32Array(n), new Float32Array(n)]; for (const [k, p] of Object.entries(canais)) por(o, { L: p[0], R: p[1] }, 0, ganhos[k] ?? 1); return o.map(x => x.map(v => Math.tanh(v * .8))); }
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const o = args({ dur: 20, semente: 1, bpm: 0 }), sai = o._[0] || 'trilha.wav', m = compor(o), tmp = sai + '.tmp.wav'; gravarWav(tmp, misturar(m.canais));
  ff(['-v', 'error', '-i', tmp, '-af', `loudnorm=I=${o.lufs || -14}:TP=-1.2`, '-ar', 48000, sai]); fs.rmSync(tmp);
  if (o.canais) { fs.mkdirSync(o.canais, { recursive: true }); for (const [k, p] of Object.entries(m.canais)) gravarWav(path.join(o.canais, k + '.wav'), p); }
  console.log(JSON.stringify({ arquivo: sai, bpm: m.bpm, batida: +m.batida.toFixed(4), drops: m.drops.map(x => +x.toFixed(3)), dur: +m.dur.toFixed(2) }));
}
