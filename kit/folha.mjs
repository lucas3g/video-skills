// Folha de contato de um vídeo pronto: node folha.mjs video.mp4 folha.png --n 16 [--t 1.2,3.4]
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { args, ff, info, morrer } from './lib.mjs';
const o = args({ n: 16 }), [v, out = 'folha.png'] = o._; if (!v) morrer('uso: folha.mjs video.mp4 folha.png');
const i = info(v), ts = o.t ? String(o.t).split(',').map(Number) : Array.from({ length: o.n }, (_, k) => (k + .5) / o.n * i.dur);
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'folha-')), col = Math.min(ts.length, i.h > i.w ? 8 : 4);
ts.forEach((t, k) => ff(['-v', 'error', '-ss', t, '-i', v, '-frames:v', 1, '-vf', `scale=${i.h > i.w ? 220 : 440}:-2`, path.join(d, String(k).padStart(3, '0') + '.png')]));
ff(['-v', 'error', '-i', path.join(d, '%03d.png'), '-vf', `tile=${col}x${Math.ceil(ts.length / col)}:padding=6`, '-frames:v', 1, out]);
fs.rmSync(d, { recursive: true }); console.log(out, ts.map(t => t.toFixed(2)).join(' '));
