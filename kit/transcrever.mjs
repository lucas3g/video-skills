// Fala -> palavras com tempo. node transcrever.mjs entrada.mp4 palavras.json [--lang pt]
// O Whisper acerta o texto mas arredonda tempos e esconde pausas. Aqui o áudio é dividido em pausas reais
// e as palavras são alinhadas às "ilhas" de som, então começo e fim de cada trecho vêm do próprio áudio.
import fs from 'node:fs'; import path from 'node:path';
import { args, ff, KIT, morrer, gravarJSON, gravarWav, info, lerAudio } from './lib.mjs';
const o = args({ lang: 'pt' }), [ent, sai = 'palavras.json'] = o._; if (!ent) morrer('uso: transcrever.mjs entrada saida.json');
if (!fs.existsSync(path.join(KIT, 'modelos/whisper.bin'))) morrer('modelo ausente: rode instalar.mjs'); if (!info(ent).audio) morrer('o arquivo não tem áudio');
const sr = 16000, H = 160, Q = 28, [a] = lerAudio(ent, 1, sr), nv = Math.floor(a.length / H);
// ---- ilhas de som: volume a cada 10 ms na faixa da voz ----
const v = new Float32Array(nv); { let l = 0, h = 0; for (let k = 0; k < nv; k++) { let e = 0; for (let j = 0; j < H; j++) { const x = a[k * H + j]; l += (x - l) * .04; h = x - l; e += h * h; } v[k] = Math.sqrt(e / H); } }
const sv = v.map((_, k) => (Math.max(0, v[k - 1] || 0) + v[k] + (v[k + 1] || 0)) / 3), ord = [...sv].sort((x, y) => x - y), piso = ord[nv * .08 | 0] || 0, alto = ord[nv * .9 | 0] || .1, lim = Math.max(Math.min(piso * 2.5, alto * .3), alto * .07, .0008);
let il = []; for (let k = 0; k < nv; k++) if (sv[k] > lim) { const u = il.at(-1); if (u && k - u[1] <= 20) u[1] = k + 1; else il.push([k, k + 1]); }
il = il.filter(([i, f]) => f - i >= 8).map(([i, f]) => [Math.max(0, i - 2) / 100, Math.min(nv, f + 3) / 100]); if (!il.length) { gravarJSON(sai, []); console.log('0 palavras: nenhum som de fala'); process.exit(); }
// ---- blocos de até 26 s terminando na maior pausa disponível, cada um completado até 28 s ----
const bl = []; { let i = 0; const fim = a.length / sr; while (i < fim - .05) { let f = Math.min(fim, i + 26); if (f < fim) { let m = 0, c = null; for (let k = 0; k + 1 < il.length; k++) { const p = il[k][1], q = il[k + 1][0], x = (p + q) / 2; if (x > i + 10 && x < i + 26 && q - p > m) { m = q - p; c = x; } } if (c) f = c; else { let b = 1e9; for (let k = (i + 18) * 100 | 0; k < (i + 26) * 100; k++) if (sv[k] < b) { b = sv[k]; f = k / 100; } } } bl.push([i, f]); i = f; } }
function ouvir(bl) { // transcreve cada bloco [início, fim] isolado; devolve palavras com o índice do bloco em b
  const y = new Float32Array(bl.length * Q * sr); bl.forEach(([i, f], k) => y.set(a.subarray(i * sr | 0, Math.min(a.length, f * sr | 0)), k * Q * sr));
  const nome = `.fala-${process.pid}`, tw = path.join(KIT, nome + '.wav'), tj = path.join(KIT, nome + '.tmp'); gravarWav(tw, [y], sr);
  ff(['-v', 'error', '-i', nome + '.wav', '-af', `asetnsamples=1600,whisper=model=modelos/whisper.bin:language=${o.lang}:queue=${Q}:max_len=1:format=json:destination=${nome}.tmp`, '-f', 'null', '-'], { cwd: KIT });
  const brutos = fs.readFileSync(tj, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); fs.rmSync(tw); fs.rmSync(tj);
  const p = [];
  for (const b of brutos) {
    const t = (b.text || '').trim(), k = Math.min(bl.length - 1, Math.floor(b.start / 1000 / Q)), i = b.start / 1000 - k * Q, d = bl[k][1] - bl[k][0]; if (!t || /^[\[(<♪]/.test(t) || i > d + .4) continue; // depois do fim do bloco é invenção sobre o silêncio
    if (p.length && /^[^\p{L}\p{N}]/u.test(t)) p.at(-1).p += t; else p.push({ p: t, i: bl[k][0] + Math.min(i, d), f: bl[k][0] + Math.min(b.end / 1000 - k * Q, d), b: k });
  }
  return p.filter(x => /[\p{L}\p{N}]/u.test(x.p));
}
let w = ouvir(bl); if (!w.length) { gravarJSON(sai, []); console.log('0 palavras'); process.exit(); }
// ---- alinhamento: reparte as palavras de cada bloco entre as ilhas do bloco ----
const peso = s => { const d = s.replace(/\D/g, '').length; return .6 + (s.normalize('NFD').match(/[aeiouy]+/gi) || []).length + d * 1.8; };
function alinhar(w, bl) { for (let k = 0; k < bl.length; k++) {
  const ws = w.filter(x => x.b === k), I = il.map(([i, f]) => [Math.max(i, bl[k][0]), Math.min(f, bl[k][1])]).filter(([i, f]) => f - i > .05); if (!ws.length || !I.length) continue;
  const n = ws.length, m = I.length, ac = [0]; ws.forEach(x => ac.push(ac.at(-1) + peso(x.p))); const r = I.reduce((s, [i, f]) => s + f - i, 0) / ac[n], C = Array.from({ length: m + 1 }, () => new Float64Array(n + 1).fill(1e12)), P = Array.from({ length: m + 1 }, () => new Int32Array(n + 1)); C[0][0] = 0;
  for (let j = 1; j <= m; j++) { const [i, f] = I[j - 1], D = f - i; for (let q = 0; q <= n; q++) for (let z = Math.max(0, q - 90); z <= q; z++) { if (C[j - 1][z] >= 1e12) continue; const S = (ac[q] - ac[z]) * r; let c = (D - S) ** 2 / (.12 * (D + S) + .05); if (q > z) { for (let g = z; g < q; g++) { const t = i + D * ((ac[g] + ac[g + 1]) / 2 - ac[z]) / (ac[q] - ac[z]), e = Math.abs(t - (ws[g].i + ws[g].f) / 2); c += Math.min(e * e * 1.5, e, 2); } if (j < m && /[.!?]$/.test(ws[q - 1].p)) c -= 2.2; else if (/[,;:]$/.test(ws[q - 1].p)) c -= .4; } else c = Math.min(c, D * 3); if (C[j - 1][z] + c < C[j][q]) { C[j][q] = C[j - 1][z] + c; P[j][q] = z; } } }
  let q = n; for (let j = m; j > 0; j--) { const z = P[j][q], [i, f] = I[j - 1]; if (q > z) { // dentro da ilha: metade tempo do Whisper, metade proporção de sílabas
      const lm = [i]; for (let g = z + 1; g < q; g++) { const s = i + (f - i) * (ac[g] - ac[z]) / (ac[q] - ac[z]), h = Math.max(i, Math.min(f, ws[g].i)); lm.push(Math.abs(h - s) < .5 ? (s + h) / 2 : s); } lm.push(f); for (let g = 1; g < lm.length - 1; g++) lm[g] = Math.max(lm[g], lm[g - 1] + .03);
      for (let g = lm.length - 2; g > 0; g--) lm[g] = Math.min(lm[g], lm[g + 1] - .02); for (let g = z; g < q; g++) { ws[g].i = +lm[g - z].toFixed(3); ws[g].f = +lm[g - z + 1].toFixed(3); } } q = z; }
} }
alinhar(w, bl);
// ---- segunda escuta: o Whisper pula frase repetida e recomeço. Onde há som demais para o texto, ouve o trecho sozinho ----
{
  const taxa = il.map(([i, f]) => { const q = w.filter(x => (x.i + x.f) / 2 >= i && (x.i + x.f) / 2 <= f); return { i, f, q, n: q.reduce((s, x) => s + peso(x.p), 0) }; }), rs = taxa.filter(t => t.n > 3).map(t => t.n / (t.f - t.i)).sort((x, y) => x - y), med = rs[rs.length >> 1] || 5;
  // junta ilhas próximas para dar contexto à segunda escuta
  const g = []; for (const t of taxa) { const u = g.at(-1); if (u && t.i - u.f < .5 && t.f - u.i < 12 && !/[.!?]$/.test(u.q.at(-1)?.p || '')) { u.f = t.f; u.n += t.n; u.q = u.q.concat(t.q); } else g.push({ ...t }); }
  const falta = g.filter(t => t.f - t.i > .6 && t.f - t.i < 26 && t.n < (t.f - t.i) * med * .62).slice(0, 40);
  if (falta.length) { const b2 = falta.map(t => [Math.max(0, t.i - .1), t.f + .1]), n2 = ouvir(b2); alinhar(n2, b2); let c = 0; falta.forEach((t, k) => { const q = n2.filter(x => x.b === k); if (q.reduce((s, x) => s + peso(x.p), 0) > t.n * 1.25 + 1) { w = w.filter(x => !t.q.includes(x)).concat(q); c++; } }); w.sort((x, y) => x.i - y.i); if (c) console.log(`segunda escuta recuperou ${c} trecho(s)`); }
}
w.forEach(x => delete x.b); gravarJSON(sai, w); console.log(`${w.length} palavras em ${sai}\n${w.map(x => x.p).join(' ').slice(0, 1500)}`);
