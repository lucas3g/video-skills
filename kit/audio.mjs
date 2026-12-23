// Andamento, tom e grade de batidas. node audio.mjs musica.mp3
import { pathToFileURL } from 'node:url'; import { lerAudio, morrer } from './lib.mjs';
export function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let l = 2; l <= n; l <<= 1) { const a = -2 * Math.PI / l, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += l) { let cr = 1, ci = 0; for (let k = 0; k < l / 2; k++) { const p = i + k, q = p + l / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } }
const NOT = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function tonalidade(x, sr) {
  const n = 8192, hop = 4096, Q = Math.floor((x.length - n) / hop), jan = Float64Array.from({ length: n }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / n)), pk = [];
  for (let q = 0; q < Q; q++) { const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = x[q * hop + i] * jan[i]; fft(re, im); const m = new Float64Array(n / 2); let tot = 0; for (let k = 0; k < n / 2; k++) { m[k] = Math.hypot(re[k], im[k]); tot += m[k]; }
    for (let k = 14; k < 2000 * n / sr; k++) if (m[k] > m[k - 1] && m[k] >= m[k + 1]) { let v = 0; for (let j = Math.max(1, k - 12); j <= k + 12; j++) v += m[j]; if (m[k] < v / 25 * 3) continue; const d = (m[k - 1] - m[k + 1]) / (2 * (m[k - 1] - 2 * m[k] + m[k + 1]) || 1), f = (k + d) * sr / n; pk.push([69 + 12 * Math.log2(f / 440), Math.sqrt(m[k] / (tot || 1)), q, f]); } }
  let sx = 0, sy = 0; for (const [p, w, , f] of pk) if (f > 150) { sx += w * Math.cos(2 * Math.PI * p); sy += w * Math.sin(2 * Math.PI * p); } const des = Math.atan2(sy, sx) / 2 / Math.PI, cr = new Float64Array(12), bx = new Float64Array(12);
  for (const [p0, w, , f] of pk) { const p = p0 - des, r = Math.round(p), c = ((r % 12) + 12) % 12, g = w * Math.exp(-(((p - r) / .22) ** 2)); if (f > 120) { cr[c] += g; cr[(c + 5) % 12] += g * .12; } if (f < 260) bx[c] += g; } // parte da energia de uma nota é o 3º harmônico da quinta abaixo
  const MA = [5, 2, 3.5, 2, 4.5, 4, 2, 4.5, 2, 3.5, 1.5, 4], ME = [5, 2, 3.5, 4.5, 2, 4, 2, 4.5, 3.5, 2, 3.2, 2.4], z = v => { const m = v.reduce((a, b) => a + b) / 12, s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0)) || 1; return [...v].map(q => (q - m) / s); }, c = z(cr), b = z(bx), cor = (p, r) => { const y = z(p); return y.reduce((s, v, i) => s + v * c[(i + r) % 12], 0) + .22 * b[r] + .08 * b[(r + 7) % 12]; };
  const t = []; for (let r = 0; r < 12; r++) t.push([cor(MA, r), NOT[r]], [cor(ME, r), NOT[r] + 'm']); t.sort((a, b) => b[0] - a[0]); return { t, bx };
}
export function analisar(f) {
  const sr = 22050, [x] = lerAudio(f, 1, sr), n = 2048, hop = 256, Q = Math.floor((x.length - n) / hop); if (Q < 60) return { bpm: 0, tom: null, confianca: 0, dur: x.length / sr };
  const jan = Float64Array.from({ length: n }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / n)), on = new Float64Array(Q), gv = new Float64Array(Q); let ant = new Float64Array(n / 2);
  for (let q = 0; q < Q; q++) { const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = x[q * hop + i] * jan[i]; fft(re, im); let s = 0, sg = 0; const m = new Float64Array(n / 2); for (let k = 1; k < n / 2; k++) { const a = Math.hypot(re[k], im[k]); m[k] = Math.log1p(a * 10); s += Math.max(0, m[k] - ant[k]) * (k < 20 ? 3 : 1); if (k < 9) sg += Math.max(0, a - (Math.expm1(ant[k]) / 10)); } ant = m; on[q] = q ? s : 0; gv[q] = q ? sg : 0; }
  const fq = sr / hop, loc = on.map((v, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - 40); j < Math.min(Q, i + 40); j++) { s += on[j]; c++; } return Math.max(0, v - s / c); });
  const ac = L => { const a = Math.floor(L), fr = L - a; let s = 0; for (let i = 0; i + a + 1 < Q; i++) s += loc[i] * (loc[i + a] * (1 - fr) + loc[i + a + 1] * fr); return s / (Q - a); }, z = ac(0) || 1;
  let mb = 0, mv = -1; for (let b = 60; b <= 190; b += .25) { const L = fq * 60 / b; const v = (ac(L) + .5 * ac(L * 2) + .25 * ac(L * 4)) * Math.exp(-.5 * (Math.log2(b / 118) / .75) ** 2); if (v > mv) { mv = v; mb = b; } }
  // refina pelo encaixe da grade inteira
  let bpm = mb, fase = 0, best = -1; for (let b = mb - .6; b <= mb + .6; b += .02) { const L = fq * 60 / b; for (let p = 0; p < L; p += 1) { let s = 0, c = 0; for (let t = p; t < Q; t += L, c++) s += loc[Math.round(t)] || 0; s /= c; if (s > best) { best = s; bpm = b; fase = p; } } }
  { // o bumbo decide qual metade do tempo é a cabeça
    const L = fq * 60 / bpm, forca = p => { let s = 0; for (let t = p; t < Q; t += L) for (let j = -3; j <= 3; j++) s += gv[Math.round(t) + j] || 0; return s; }; if (forca((fase + L / 2) % L) > forca(fase) * 1.15) fase = (fase + L / 2) % L; }
  if (Math.abs(bpm - Math.round(bpm)) < .07) bpm = Math.round(bpm);
  const { t, bx } = tonalidade(x, sr);
  return { bpm: +bpm.toFixed(2), primeiraBatida: +((fase * hop + n / 2) / sr % (60 / bpm)).toFixed(3), tom: t[0][1], tons: t.slice(0, 4).map(v => v[1]), confianca: +(ac(fq * 60 / mb) / z).toFixed(2), dur: +(x.length / sr).toFixed(2) };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { if (!process.argv[2]) morrer('faltou o arquivo'); console.log(JSON.stringify(analisar(process.argv[2]))); }
