// Mede um vídeo de referência e monta outro com a mesma gramática.
// node estilo.mjs medir ref.mp4 receita.json
// node estilo.mjs planejar receita.json montagem.json clipe1.mp4 clipe2.mp4 ...
// node estilo.mjs montar montagem.json saida.mp4 [--audio musica.mp3] [--cor 0.8]
// node estilo.mjs conferir receita.json saida.mp4
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { args, ff, info, lerJSON, gravarJSON, morrer, acharCortes, quadrosCinza, lufs } from './lib.mjs'; import { analisar } from './audio.mjs';
const o = args({ cor: .8 }), [cmd, A, B, ...R] = o._;
/** média e desvio por canal RGB numa amostra de quadros */
function corDe(f, i = 0, d = 0) { const b = ff(['-v', 'error', ...(i ? ['-ss', i] : []), ...(d ? ['-t', d] : []), '-i', f, '-an', '-vf', `fps=${d && d < 4 ? 4 : 1},scale=64:36,format=rgb24`, '-f', 'rawvideo', '-']).stdout, n = b.length / 3 || 1, m = [0, 0, 0], s = [0, 0, 0]; for (let k = 0; k < b.length; k++) m[k % 3] += b[k]; for (let c = 0; c < 3; c++) m[c] /= n; for (let k = 0; k < b.length; k++) s[k % 3] += (b[k] - m[k % 3]) ** 2; return { media: m.map(v => +v.toFixed(2)), desvio: s.map(v => +Math.sqrt(v / n).toFixed(2)) }; }
/** escala e deslocamento entre dois quadros cinza, por busca do grosso ao fino */
function mover(a, b, w, h) {
  const e = (z, dx, dy) => { let s = 0, sa = 0, sb = 0, aa = 0, bb = 0, n = 0; for (let y = 4; y < h - 4; y += 2) for (let x = 4; x < w - 4; x += 2) { const u = Math.round((x - w / 2 - dx) / z + w / 2), v = Math.round((y - h / 2 - dy) / z + h / 2); if (u < 0 || v < 0 || u >= w || v >= h) continue; const p = a[v * w + u], q = b[y * w + x]; s += p * q; sa += p; sb += q; aa += p * p; bb += q * q; n++; } return n < w * h / 12 ? -1 : (n * s - sa * sb) / Math.sqrt((n * aa - sa * sa) * (n * bb - sb * sb) || 1); };
  let m = [e(1, 0, 0), 1, 0, 0]; for (let z = .76; z <= 1.33; z += .04) for (let dx = -20; dx <= 20; dx += 4) for (let dy = -20; dy <= 20; dy += 4) { const v = e(z, dx, dy); if (v > m[0] + .002) m = [v, z, dx, dy]; }
  const [, z0, x0, y0] = m; for (let z = z0 - .03; z <= z0 + .03; z += .01) for (let dx = x0 - 3; dx <= x0 + 3; dx++) for (let dy = y0 - 3; dy <= y0 + 3; dy++) { const v = e(z, dx, dy); if (v > m[0]) m = [v, z, dx, dy]; } return m;
}
function medir(f, leve) {
  const v = info(f), c = acharCortes(f), lim = [0, ...c.cortes, +v.dur.toFixed(4)], r = { arquivo: path.resolve(f), dur: v.dur, w: v.w, h: v.h, fps: +v.fps.toFixed(3), cortes: c.cortes, planoMedio: +(v.dur / (c.cortes.length + 1)).toFixed(2), cor: corDe(f), audio: v.audio ? lufs(f) : null };
  if (leve) return r; if (v.audio) { const a = analisar(f); r.musica = a; if (a.bpm) { const bt = 60 / a.bpm, g = c.cortes.filter(t => { const q = ((t - a.primeiraBatida) / bt * 2) % 1; return Math.min(Math.abs(q), 1 - Math.abs(q)) * bt / 2 < .06; }); r.cortesNaBatida = c.cortes.length ? +(g.length / c.cortes.length).toFixed(2) : 0; } }
  const g = quadrosCinza(f, Math.min(60, v.fps), 96);
  r.planos = lim.slice(0, -1).map((i, k) => { const F = lim[k + 1], a = Math.min(g.n - 1, Math.round(i * v.fps) + 1), b = Math.max(a, Math.min(g.n - 1, Math.round(F * v.fps) - 2)), [q, z, dx, dy] = b > a ? mover(g.q(a), g.q(b), g.w, g.h) : [0, 1, 0, 0], ok = q > .55; return { i, f: F, dur: +(F - i).toFixed(4), zoom: ok ? +z.toFixed(3) : 1, dx: ok ? +(dx / g.w).toFixed(3) : 0, dy: ok ? +(dy / g.h).toFixed(3) : 0, certeza: +q.toFixed(2) }; });
  return r;
}
if (cmd === 'medir') { const r = medir(A); gravarJSON(B || 'receita.json', r); console.log(JSON.stringify({ ...r, arquivo: undefined, planos: r.planos.map(p => `${p.i.toFixed(2)}+${p.dur.toFixed(2)} zoom ${p.zoom} dx ${p.dx} dy ${p.dy}`) }, null, 1)); }
else if (cmd === 'planejar') {
  const r = lerJSON(A); if (!R.length) morrer('faltaram os clipes'); const cl = R.map(f => ({ f: path.resolve(f), ...info(f) })), usos = cl.map(() => 0), n = r.planos.length;
  const quem = r.planos.map((p, k) => { let q = k % cl.length; for (let t = 0; t < cl.length && cl[q].dur < p.dur + .1; t++) q = (q + 1) % cl.length; return q; }), tot = cl.map((_, q) => quem.filter(x => x === q).length);
  const montagem = r.planos.map((p, k) => { const q = quem[k], c = cl[q], livre = Math.max(0, c.dur - p.dur - .1), ini = tot[q] > 1 ? livre * usos[q]++ / (tot[q] - 1) : livre / 2; return { dur: p.dur, clipe: c.f, inicio: +ini.toFixed(2), zoom: p.zoom, dx: p.dx, dy: p.dy }; });
  gravarJSON(B, { receita: path.resolve(A), w: r.w, h: r.h, fps: r.fps, cor: r.cor, lufs: r.audio?.I, montagem }); console.log(`${n} planos em ${B}. Troque "clipe" e "inicio" para escolher os melhores momentos.`);
} else if (cmd === 'montar') {
  const m = lerJSON(A), sai = B || 'estilo.mp4', d = fs.mkdtempSync(path.join(os.tmpdir(), 'estilo-')), fps = Math.min(60, Math.round(m.fps * 1000) / 1000), W = m.w & ~1, H = m.h & ~1, l = []; let T = 0, Q0 = 0;
  m.montagem.forEach((p, k) => {
    T += p.dur; const Q1 = Math.round(T * fps), q = Math.max(1, Q1 - Q0); Q0 = Q1; const c = corDe(p.clipe, p.inicio, Math.max(.5, p.dur)), F = +o.cor;
    // LUT linear por canal: leva média e contraste do clipe aos da referência, com limites para não estourar
    const lut = [0, 1, 2].map(i => { const g = Math.max(.6, Math.min(1.7, m.cor.desvio[i] / (c.desvio[i] || 1))); return v => { const x = (v * 255 - c.media[i]) * g + m.cor.media[i]; return Math.max(0, Math.min(1, v + (x / 255 - v) * F)); }; });
    let s = 'LUT_3D_SIZE 17\n'; for (let b = 0; b < 17; b++) for (let g = 0; g < 17; g++) for (let r = 0; r < 17; r++) s += `${lut[0](r / 16).toFixed(5)} ${lut[1](g / 16).toFixed(5)} ${lut[2](b / 16).toFixed(5)}\n`; fs.writeFileSync(path.join(d, 'c.cube'), s);
    const z = p.zoom || 1, u = `min(on/${Math.max(1, q - 1)},1)`, base = Math.max(1, 1 / z) * (1 + 2 * Math.max(Math.abs(p.dx || 0), Math.abs(p.dy || 0))), Z = `${base.toFixed(4)}*(1+${(z - 1).toFixed(4)}*${u})`;
    ff(['-v', 'error', '-ss', p.inicio, '-i', p.clipe, '-an', '-frames:v', q, '-vf', `fps=${fps},scale=${W * 2}:${H * 2}:force_original_aspect_ratio=increase:flags=bicubic,crop=${W * 2}:${H * 2},zoompan=z='${Z}':x='iw/2-iw/zoom/2-iw*${p.dx || 0}*${u}/zoom':y='ih/2-ih/zoom/2-ih*${p.dy || 0}*${u}/zoom':d=1:s=${W}x${H}:fps=${fps},lut3d=c.cube,tpad=stop=-1:stop_mode=clone,setsar=1,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', 14, `${k}.mkv`], { cwd: d }); l.push(`file '${k}.mkv'`);
  });
  fs.writeFileSync(path.join(d, 'l.txt'), l.join('\n')); const dur = Q0 / fps;
  ff(['-v', 'error', '-f', 'concat', '-safe', 0, '-i', path.join(d, 'l.txt'), ...(o.audio ? ['-i', o.audio, '-map', '0:v', '-map', '1:a', '-af', `apad,atrim=0:${dur},loudnorm=I=${Math.max(-24, Math.min(-9, m.lufs ?? -14))}:TP=-1.2,afade=t=out:st=${Math.max(0, dur - .4)}:d=0.4`, '-ar', 48000, '-c:a', 'aac', '-b:a', '256k'] : []), '-c:v', 'libx264', '-preset', 'medium', '-crf', 18, '-t', dur, '-movflags', '+faststart', sai]); fs.rmSync(d, { recursive: true }); console.log(`${sai} ${dur.toFixed(2)}s`);
} else if (cmd === 'conferir') {
  const r = lerJSON(A), n = medir(B, true), tol = 1.5 / r.fps, ac = r.cortes.filter(t => n.cortes.some(x => Math.abs(x - t) <= tol)).length;
  console.log(`duração: ${r.dur.toFixed(2)} / ${n.dur.toFixed(2)}s\ncortes no mesmo quadro (±1): ${ac} de ${r.cortes.length} (o resultado tem ${n.cortes.length})\ncor média RGB: ${r.cor.media.map(v => v | 0)} / ${n.cor.media.map(v => v | 0)}\ncontraste RGB: ${r.cor.desvio.map(v => v | 0)} / ${n.cor.desvio.map(v => v | 0)}\nvolume: ${r.audio?.I} / ${n.audio?.I} LUFS`);
} else morrer('comandos: medir, planejar, montar, conferir');
