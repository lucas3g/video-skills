// Corte automático de gravação falada.
// 1) node cortar.mjs analisar gravacao.mp4 plano.json [--lang pt]   2) revisar "manter" no plano
// 3) node cortar.mjs montar plano.json saida.mp4 [--formato 9:16] [--centro 0.5] [--zoom 1.08] [--legenda nao] [--cor #FFD400] [--fonte F] [--y 0.72] [--max 3]
// 4) node cortar.mjs conferir plano.json saida.mp4
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { args, ff, run, info, lerJSON, gravarJSON, morrer, KIT, escFiltro, lufs } from './lib.mjs'; import { fazerAss } from './legenda.mjs';
const o = args({ lang: 'pt', zoom: 1.08, folga: .07, pausa: .35, cor: '#FFD400' }), [cmd, A, B] = o._;
const norma = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').trim();
const VICIOS = /^(e+h+|a+h+|h+u+m+|u+h+m*|h+m+|a+h+n+|e{2,}|a{2,}|ahn|hã|ham|err+)$/;
const transcrever = (v, j) => { run(process.execPath, [path.join(KIT, 'transcrever.mjs'), v, j, '--lang', o.lang]); return lerJSON(j); };
const parecido = (a, b) => { // quanto da frase mais curta reaparece, em ordem, na outra
  const m = Array(b.length + 1).fill(0); for (const x of a) { let d = 0; for (let j = 1; j <= b.length; j++) { const t = m[j]; m[j] = x === b[j - 1] ? d + 1 : Math.max(m[j], m[j - 1]); d = t; } } return m[b.length] / Math.max(1, Math.min(a.length, b.length)); };
if (cmd === 'analisar') {
  if (!A) morrer('faltou o vídeo'); const sai = B || 'plano.json', w = transcrever(A, sai + '.palavras.json'); if (!w.length) morrer('nenhuma fala encontrada');
  const fr = []; let a = [];
  w.forEach((p, k) => { a.push({ ...p }); const n = w[k + 1]; if (!n || n.i - p.f > o.pausa || /[.!?…]$/.test(p.p)) { fr.push(a); a = []; } });
  const trechos = fr.map((ps, id) => {
    ps.forEach((p, k) => { const n = norma(p.p); if (VICIOS.test(n)) p.fora = 'vício'; const q = ps[k + 1]; if (q && n && n === norma(q.p) && n.length < 9) p.fora = 'gaguejo'; });
    return { id, i: ps[0].i, f: ps.at(-1).f, texto: ps.map(p => p.fora ? `[${p.p}]` : p.p).join(' '), manter: ps.some(p => !p.fora), motivo: '', palavras: ps };
  });
  const N = t => norma(t.texto).split(' ').filter(Boolean);
  trechos.forEach((t, k) => { const x = N(t); if (x.length < 3) return; for (let j = k + 1; j < Math.min(trechos.length, k + 5); j++) { const y = N(trechos[j]); if (y.length < 3) continue; const ini = Math.min(4, x.length, y.length), mesmo = x.slice(0, ini).join(' ') === y.slice(0, ini).join(' '); if (parecido(x, y) >= .75 && y.length >= x.length * .6 || mesmo && ini >= 3) { t.manter = false; t.motivo = `repetida em #${trechos[j].id}`; break; } } });
  gravarJSON(sai, { video: path.resolve(A), dur: info(A).dur, trechos });
  for (const t of trechos) console.log(`${t.manter ? '✔' : '✘'} #${t.id} ${t.i.toFixed(2)}-${t.f.toFixed(2)} ${t.texto}${t.motivo ? '  (' + t.motivo + ')' : ''}`);
  console.log(`\nplano em ${sai}: leia tudo e ajuste "manter" (e "fora" nas palavras) antes de montar.`);
} else if (cmd === 'montar') {
  const P = lerJSON(A), sai = B || 'cortado.mp4', V = info(P.video), fps = Math.min(60, Math.round(V.fps || 30)); if (!V.video) morrer('a gravação não tem imagem');
  let w = V.w, h = V.h; if (o.formato) { const [a, b] = o.formato.split(':').map(Number), r = a / b; w / h > r ? w = h * r : h = w / r; const k = 1920 / Math.max(w, h); w *= k; h *= k; } else { const k = Math.min(1, 1920 / Math.max(w, h)); w *= k; h *= k; } w = Math.round(w / 2) * 2; h = Math.round(h / 2) * 2;
  // junta palavras mantidas em blocos contínuos
  const bl = []; for (const t of P.trechos) if (t.manter) for (const p of t.palavras) { if (p.fora) continue; const u = bl.at(-1); const corte = P.trechos.some(q => q.palavras.some(z => (z.fora || !q.manter) && z.i >= (u?.f ?? 0) - .01 && z.f <= p.i + .01)); if (u && p.i - u.f <= (o.respiro ? +o.respiro : .3) && p.i >= u.f - .05 && !corte) { u.f = p.f; u.ps.push(p); } else bl.push({ i: p.i, f: p.f, ps: [p] }); }
  if (!bl.length) morrer('nada para manter no plano');
  const todas = P.trechos.flatMap(t => t.palavras), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'corte-')); let T = 0; const leg = [], lista = [], cortes = [];
  const hdr = /arib-std-b67|smpte2084/.test(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=color_transfer', '-of', 'csv=p=0', P.video]).stdout + '');
  bl.forEach((b, n) => {
    const ant = Math.max(0, ...todas.filter(p => p.f <= b.i + .01 && !b.ps.includes(p)).map(p => p.f)), prox = Math.min(P.dur, ...todas.filter(p => p.i >= b.f - .01 && !b.ps.includes(p)).map(p => p.i));
    const i = Math.max(ant, b.i - o.folga), f = Math.min(prox, b.f + o.folga + .05), q = Math.max(1, Math.round((f - i) * fps)), d = q / fps, z = n % 2 ? o.zoom : 1, arq = path.join(dir, `${String(n).padStart(4, '0')}.mkv`);
    const cor = hdr ? 'zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,' : '';
    ff(['-v', 'error', '-ss', i.toFixed(4), '-i', P.video, '-frames:v', q, '-t', d.toFixed(5), '-map', '0:v:0', '-map', '0:a:0', '-vf', `fps=${fps},${cor}scale=${Math.round(w * z / 2) * 2}:${Math.round(h * z / 2) * 2}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h}:(iw-ow)*${o.centro ?? .5}:(ih-oh)*${z > 1 ? .38 : .5},setsar=1,format=yuv420p`, '-af', `aresample=48000,apad,atrim=0:${d.toFixed(5)},afade=t=in:d=0.008,afade=t=out:st=${Math.max(0, d - .012).toFixed(4)}:d=0.012`, '-ac', 2, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', 13, '-c:a', 'pcm_s16le', arq]);
    b.ps.forEach(p => leg.push({ p: p.p, i: +(T + Math.max(0, p.i - i)).toFixed(3), f: +(T + Math.min(d, p.f - i)).toFixed(3) })); lista.push(`file '${arq.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`); if (n) cortes.push(+T.toFixed(4)); T += d;
  });
  fs.writeFileSync(path.join(dir, 'l.txt'), lista.join('\n')); fs.writeFileSync(path.join(dir, 'l.ass'), fazerAss(leg, { ...o, w, h }));
  ff(['-v', 'error', '-f', 'concat', '-safe', 0, '-i', path.join(dir, 'l.txt'), ...(o.legenda === 'nao' ? [] : ['-vf', `ass='${escFiltro(path.join(dir, 'l.ass'))}'`]), '-af', 'highpass=f=75,afftdn=nr=10:nf=-45:tn=1,deesser=i=0.25,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=140,loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', 48000, '-c:v', 'libx264', '-preset', 'medium', '-crf', 18, '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', sai]);
  gravarJSON(sai + '.palavras.json', leg); gravarJSON(sai + '.cortes.json', cortes); fs.rmSync(dir, { recursive: true });
  console.log(`${sai}: ${P.dur.toFixed(1)}s -> ${T.toFixed(1)}s, ${bl.length} trechos, ${w}x${h}`);
} else if (cmd === 'conferir') {
  const P = lerJSON(A), alvo = P.trechos.filter(t => t.manter).flatMap(t => t.palavras.filter(p => !p.fora).map(p => norma(p.p))).filter(Boolean), oq = transcrever(B, B + '.conferido.json').map(p => norma(p.p)).filter(Boolean), l = lufs(B);
  console.log(`coincidência com o plano: ${(parecido(alvo, oq) * 100).toFixed(0)}%  palavras: plano ${alvo.length}, ouvidas ${oq.length}  volume ${l.I} LUFS, pico ${l.pico} dB\nouvido: ${oq.join(' ')}`);
} else morrer('comandos: analisar, montar, conferir');
