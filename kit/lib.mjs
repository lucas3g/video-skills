// Funções comuns do kit. Sem dependências npm.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const KIT = path.dirname(fileURLToPath(import.meta.url));
export const SR = 48000;
export function args(def = {}) {
  const o = { _: [], ...def }, a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith('--')) { const k = a[i].slice(2); const v = a[i + 1]; if (v === undefined || v.startsWith('--')) o[k] = true; else { o[k] = typeof def[k] === 'number' ? +v : v; i++; } }
    else o._.push(a[i]);
  }
  return o;
}
export function morrer(m) { console.error('ERRO: ' + m); process.exit(1); }
export function run(cmd, a, opt = {}) {
  const r = spawnSync(cmd, a, { maxBuffer: 1 << 30, windowsHide: true, ...opt });
  if (r.error) morrer(`${cmd}: ${r.error.message}`);
  if (r.status !== 0 && !opt.tolerar) morrer(`${path.basename(cmd)} saiu com ${r.status}\n${String(r.stderr).slice(-2500)}`);
  return r;
}
export const ff = (a, opt) => run('ffmpeg', ['-hide_banner', '-y', '-nostdin', ...a], opt);
export const lerJSON = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { morrer(`não li ${f}: ${e.message}`); } };
export const gravarJSON = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 1));
export function info(f) {
  if (!fs.existsSync(f)) morrer(`arquivo não existe: ${f}`);
  const j = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', f]).stdout);
  const v = j.streams.find(s => s.codec_type === 'video' && !s.disposition?.attached_pic), a = j.streams.find(s => s.codec_type === 'audio');
  const fr = v ? v.avg_frame_rate.split('/').map(Number) : [0, 1];
  let w = v?.width || 0, h = v?.height || 0;
  const rot = Math.abs(v?.side_data_list?.find(s => s.rotation)?.rotation || 0); if (rot === 90 || rot === 270) [w, h] = [h, w];
  return { dur: +j.format.duration, w, h, fps: fr[1] ? fr[0] / fr[1] : 0, video: !!v, audio: !!a };
}
/** Decodifica o áudio em Float32Array por canal */
export function lerAudio(f, canais = 1, sr = SR) {
  const b = ff(['-v', 'error', '-i', f, '-vn', '-ac', canais, '-ar', sr, '-f', 'f32le', '-']).stdout;
  const x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)));
  if (canais === 1) return [x];
  const n = Math.floor(x.length / canais), o = Array.from({ length: canais }, () => new Float32Array(n));
  for (let i = 0; i < n; i++) for (let c = 0; c < canais; c++) o[c][i] = x[i * canais + c];
  return o;
}
/** Grava wav 16 bits; ch = [L] ou [L,R] */
export function gravarWav(f, ch, sr = SR) {
  const n = ch[0].length, c = ch.length, b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  let p = 44; for (let i = 0; i < n; i++) for (let k = 0; k < c; k++, p += 2) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, ch[k][i] || 0)) * 32767), p);
  fs.writeFileSync(f, b);
}
/** Quadros cinza reduzidos: {w,h,n,q(i)} */
export function quadrosCinza(f, fps, w = 96, extra = []) {
  const i = info(f), h = Math.max(2, Math.round(w * i.h / i.w / 2) * 2);
  const b = ff(['-v', 'error', ...extra, '-i', f, '-an', '-vf', `fps=${fps},scale=${w}:${h}:flags=area,format=gray`, '-f', 'rawvideo', '-']).stdout;
  return { w, h, n: Math.floor(b.length / (w * h)), q: k => b.subarray(k * w * h, (k + 1) * w * h) };
}
/** Cortes por diferença de quadros: pico isolado frente à vizinhança */
export function acharCortes(f, sens = 1) {
  const fps = Math.min(60, info(f).fps || 30), g = quadrosCinza(f, fps, 96), d = [0];
  for (let k = 1; k < g.n; k++) { const a = g.q(k - 1), b = g.q(k); let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); d.push(s / a.length); }
  const cortes = [];
  for (let k = 1; k < d.length; k++) {
    const viz = d.slice(Math.max(1, k - 6), k + 7).filter((_, i, v) => true).sort((a, b) => a - b), med = viz[viz.length >> 1];
    const pico = d[k] >= Math.max(...d.slice(Math.max(1, k - 3), k + 4));
    if (pico && d[k] > 7 / sens && d[k] > med * 3.2 + 2 && (!cortes.length || k - cortes.at(-1) > 2)) cortes.push(k);
  }
  return { fps, cortes: cortes.map(k => +(k / fps).toFixed(4)), quadros: cortes, energia: d };
}
export const hex2 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export function lufs(f) { const e = String(ff(['-i', f, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr); const s = e.slice(e.lastIndexOf('Summary')); return { I: +(/I:\s+(-?[\d.]+)/.exec(s)?.[1]), LRA: +(/LRA:\s+(-?[\d.]+)/.exec(s)?.[1]), pico: +(/Peak:\s+(-?[\d.]+)/.exec(s)?.[1]) }; }
/** Caminho seguro dentro de filtros do ffmpeg */
export const escFiltro = f => path.resolve(f).replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
export function chrome() {
  const c = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean).find(p => fs.existsSync(p));
  return c || morrer('Chrome não encontrado. Defina a variável CHROME.');
}
