// Página HTML -> vídeo, quadro a quadro. A página expõe window.pronto (Promise) e window.quadro(t).
// node render.mjs pagina.html --dados roteiro.json --w 1080 --h 1920 --fps 30 --dur 10 [--audio a.wav] --out v.mp4
// node render.mjs pagina.html ... --folha folha.png --n 12     (folha de contato, para conferir antes)
import { spawn } from 'node:child_process'; import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { once } from 'node:events';
import { args, morrer, chrome, ff, lerJSON, KIT, info } from './lib.mjs';
const o = args({ w: 1080, h: 1920, fps: 30, dur: 0, n: 12, crf: 17 });
if (!o._[0]) morrer('faltou a página HTML');
const pag = path.resolve(o._[0]), dados = o.dados ? lerJSON(o.dados) : {}, raizD = o.dados ? path.dirname(path.resolve(o.dados)) : path.dirname(pag);
if (dados.formato) { [o.w, o.h] = dados.formato; } if (dados.fps) o.fps = dados.fps;
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm' };
// servidor só em 127.0.0.1: /p = pasta da página, /m = motor do kit, /d = pasta do roteiro
const raizes = { p: path.dirname(pag), m: path.join(KIT, 'motor'), d: raizD };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/dados.json') { r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify(dados)); }
  const m = /^\/([pmd])\/(.+)$/.exec(u); if (!m) { r.statusCode = 404; return r.end(); }
  const f = path.resolve(raizes[m[1]], m[2]); if (!f.startsWith(raizes[m[1]] + path.sep) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', mime[path.extname(f).toLowerCase()] || 'application/octet-stream'); fs.createReadStream(f).pipe(r);
});
srv.listen(0, '127.0.0.1'); await once(srv, 'listening');
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'videokit-'));
const ch = spawn(chrome(), ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + perfil, '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=1', '--force-color-profile=srgb', '--ignore-gpu-blocklist', '--disable-extensions', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
const limpar = () => { try { ch.kill(); } catch {} srv.close(); setTimeout(() => { try { fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} process.exit(process.exitCode || 0); }, 400); };
const falhar = m => { console.error('ERRO: ' + m); process.exitCode = 1; limpar(); };
const porta = await new Promise((ok, no) => { let s = ''; ch.stderr.on('data', d => { s += d; const m = /ws:\/\/[^:]+:(\d+)/.exec(s); if (m) ok(m[1]); }); setTimeout(() => no(new Error('Chrome não abriu')), 20000).unref(); });
const alvo = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find(t => t.type === 'page');
const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); const erros = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p[1](new Error(m.error.message)) : p[0](m.result); } else if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled') console.log('[página]', ...m.params.args.map(a => a.value ?? a.description)); };
const cdp = (method, params = {}) => new Promise((ok, no) => { pend.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params })); });
const js = async x => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
try {
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: o.w, height: o.h, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/p/${encodeURIComponent(path.basename(pag))}` });
  for (let i = 0; i < 150 && !(await js('document.readyState==="complete" && typeof window.quadro==="function"').catch(() => false)); i++) await new Promise(r => setTimeout(r, 100));
  if (!(await js('typeof window.quadro==="function"'))) throw new Error('a página não definiu window.quadro. ' + erros.join('\n'));
  const d2 = await js('Promise.resolve(window.pronto).then(()=>window.duracao||0)');
  const dur = o.dur || d2 || (o.audio ? info(o.audio).dur : 0); if (!dur) throw new Error('sem duração: use --dur');
  const foto = async (t, fmt) => { await js(`Promise.resolve(window.quadro(${t}))`); return Buffer.from((await cdp('Page.captureScreenshot', { format: fmt, quality: fmt === 'jpeg' ? 95 : undefined, optimizeForSpeed: true })).data, 'base64'); };
  if (o.folha) {
    const n = o.n, col = Math.ceil(Math.sqrt(n * (o.h > o.w ? 2 : 0.8))), dir = path.join(perfil, 'f'); fs.mkdirSync(dir);
    const ts = o.t ? String(o.t).split(',').map(Number) : Array.from({ length: n }, (_, i) => (i + .5) / n * dur);
    for (let i = 0; i < ts.length; i++) fs.writeFileSync(path.join(dir, `${String(i).padStart(3, '0')}.jpg`), await foto(ts[i], 'jpeg'));
    const lin = Math.ceil(ts.length / col);
    ff(['-v', 'error', '-i', path.join(dir, '%03d.jpg'), '-vf', `scale=${Math.round(Math.min(360, 1800 / col) / 2) * 2}:-2,tile=${Math.min(col, ts.length)}x${lin}:padding=6`, '-frames:v', 1, o.folha]);
    console.log(`folha: ${o.folha}  tempos: ${ts.map(t => t.toFixed(2)).join(' ')}`);
  } else {
    const N = Math.round(dur * o.fps), out = o.out || 'video.mp4';
    const enc = spawn('ffmpeg', ['-hide_banner', '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', o.fps, '-i', '-', ...(o.audio ? ['-i', o.audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k'] : []), '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', o.crf, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-t', dur, '-movflags', '+faststart', out].map(String), { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let i = 0; i < N; i++) { if (!enc.stdin.write(await foto(i / o.fps, 'jpeg'))) await once(enc.stdin, 'drain'); if (i % (o.fps * 5) === 0) console.log(`${i}/${N} quadros`); }
    enc.stdin.end(); const [c] = await once(enc, 'close'); if (c) throw new Error('ffmpeg falhou');
    console.log(`pronto: ${out} (${dur.toFixed(2)}s, ${N} quadros, ${((Date.now() - t0) / 1000).toFixed(0)}s de render)`);
  }
  if (erros.length) console.log('erros da página:\n' + erros.join('\n'));
  limpar();
} catch (e) { falhar(e.message + '\n' + erros.join('\n')); }
