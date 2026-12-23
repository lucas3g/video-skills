// node produto.mjs folha cena.json folha.png | node produto.mjs video cena.json saida.mp4 | node produto.mjs glb cena.json produto.glb
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { args, ff, run, lerJSON, morrer, KIT } from './lib.mjs';
const o = args(), [modo, cena, sai] = o._; if (!['folha', 'video', 'glb'].includes(modo) || !cena || !sai) morrer('uso: produto.mjs folha|video|glb cena.json saida');
const bl = [process.env.BLENDER, path.join(KIT, 'ferramentas/blender/blender.exe'), '/Applications/Blender.app/Contents/MacOS/Blender', '/usr/bin/blender'].filter(Boolean).find(p => fs.existsSync(p)) || morrer('Blender ausente: rode instalar.mjs');
const D = lerJSON(cena), tmp = modo === 'glb' ? path.resolve(sai) : fs.mkdtempSync(path.join(os.tmpdir(), 'produto-')), t0 = Date.now();
const r = run(bl, ['-b', '--factory-startup', '--python-exit-code', '1', '-P', path.join(KIT, 'produto.py'), '--', path.resolve(cena), tmp, modo], { tolerar: true }), log = String(r.stdout) + String(r.stderr);
if (r.status !== 0 || !/QUADROS|GLB/.test(log)) morrer(log.split('\n').filter(l => /ERRO|Error|line \d+/.test(l)).slice(-12).join('\n') || log.slice(-2000));
if (modo === 'folha') { const n = fs.readdirSync(tmp).length, c = (D.formato?.[0] ?? 1080) > (D.formato?.[1] ?? 1920) ? 3 : 6; ff(['-v', 'error', '-i', path.join(tmp, '%05d.png'), '-vf', `scale=${c === 6 ? 300 : 600}:-2,tile=${Math.min(c, n)}x${Math.ceil(n / c)}:padding=6`, '-frames:v', 1, sai]); }
if (modo === 'video') ff(['-v', 'error', '-framerate', D.fps || 30, '-i', path.join(tmp, '%05d.png'), '-vf', `scale=${D.formato?.[0] ?? 1080}:${D.formato?.[1] ?? 1920}:flags=lanczos:out_color_matrix=bt709,format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', 16, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', sai]);
if (modo !== 'glb') fs.rmSync(tmp, { recursive: true }); console.log(`${sai} em ${((Date.now() - t0) / 1000).toFixed(0)}s`);
