// Instrumentos gravados (VCSL, CC0) com a mesma assinatura dos sintetizados. Sem a biblioteca, musica.mjs usa os sintetizados.
import fs from 'node:fs'; import path from 'node:path'; import { KIT, SR, lerAudio } from './lib.mjs'; import { nota } from './sons.mjs';
const B = path.join(KIT, 'biblioteca/instrumentos'), mem = new Map();
export const temGravados = !process.env.KIT_SINTETICO && fs.existsSync(path.join(B, 'Upright-Piano-Yamaha'));
/** lê, corta o silêncio antes do ataque e normaliza */
function ler(f, pico = .8) { if (mem.has(f)) return mem.get(f); const [x] = lerAudio(path.join(B, f), 1); let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); let i = 0; while (i < x.length && Math.abs(x[i]) < m * .04) i++; const y = x.slice(Math.max(0, i - 40)).map(v => v * pico / (m || 1)); mem.set(f, y); return y; }
/** muda a altura por reamostragem e corta em d segundos com saída suave */
function tocar(x, raz, d, solta = .03) { const n = Math.min(Math.floor((x.length - 2) / raz), Math.ceil((d + solta) * SR)), o = new Float32Array(Math.max(1, n)), s = solta * SR; for (let i = 0; i < n; i++) { const p = i * raz, k = p | 0, f = p - k; o[i] = (x[k] * (1 - f) + x[k + 1] * f) * Math.min(1, (n - i) / s); } return o; }
const um = (r, v) => v[Math.floor(r() * v.length)], P = {}; for (let o = 0; o <= 6; o++) { P[12 * (o + 2)] = `C${o}`; if (o < 6) P[12 * (o + 2) + 7] = `G${o}`; } // o arquivo "C3" soa como dó central (medido)
let vaca = 0;
export const gravados = {
  piano: (m, d) => { const b = Object.keys(P).map(Number).reduce((a, k) => Math.abs(k - m) < Math.abs(a - m) ? k : a), n = ['vl2_rr1', 'vl2_rr2', 'vl3_rr1'].map(v => `Upright-Piano-Yamaha/Sustains-Upright1_Sus_${P[b]}_${v}.ogg`).find(f => fs.existsSync(path.join(B, f))); return tocar(ler(n, .55), nota(m) / nota(b), d, .35); },
  caixa: r => tocar(ler(`Snare-Drum-Modern-1/Snare2_HitSN_v${um(r, [7, 9])}_rr${um(r, [1, 2])}_Mid.ogg`, .85), 1, .35, .1),
  palma: r => { const v = [1, 2, 3, 4, 5, 6].map(i => `Claps/Clap_rr${i}.ogg`); return tocar(ler(um(r, v), .85), 1, .4, .15); },
  chimbal: (r, ab = 0) => ab ? tocar(ler(`Hi-Hat-Cymbal/HiHat_HitO_rr${um(r, [1, 2])}_Mid.ogg`, .5), 1, .22, .1) : tocar(ler(`Hi-Hat-Cymbal/HiHat_HitC_v${um(r, [3, 4])}_rr${um(r, [1, 2])}_Mid.ogg`, .5), 1, .1, .04),
  prato: r => tocar(ler('Suspended-Cymbal-1/susCymb1_hit_stick_f1.ogg', .6), 1, 3, 1.2),
  tambor: (r, f = 150) => f < 120 ? tocar(ler(`Tom-1/Mallet-TomH_HitM_v4_rr${um(r, [1, 2])}_Mid.ogg`, .9), f / 110, .7, .3) : tocar(ler(`Conga/${f > 250 ? 'Quinto' : 'Conga'}_HitN_v3_rr${um(r, [1, 2])}_Sum.ogg`, .85), 1, .35, .1),
  bloco: r => tocar(ler(`Woodblock/wood_click_f_rr${um(r, [1, 2])}.ogg`, .8), 1, .15, .05),
  sinoVaca: (r, m = 72) => { const x = ler('Cowbells/Cowbell1_Hit_v4_rr1_Mid.ogg', .8); if (!vaca) { let b = 0; for (let f = 300; f < 1600; f *= 1.004) { let c = 0, s = 0; for (let i = 600; i < 9600; i++) { c += x[i] * Math.cos(6.28318 * f * i / SR); s += x[i] * Math.sin(6.28318 * f * i / SR); } const v = c * c + s * s; if (v > b) { b = v; vaca = f; } } } let q = nota(m) / vaca; while (q > 1.8) q /= 2; while (q < .6) q *= 2; return tocar(x, q, .4, .15); },
};
