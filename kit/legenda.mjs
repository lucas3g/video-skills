// Gera .ass com legenda por palavra. Usado por outras skills e pela linha de comando:
// node legenda.mjs palavras.json legenda.ass --w 1080 --h 1920 [--cor #FFD400] [--fonte "Arial Black"] [--max 3] [--y 0.72] [--modo destaque|bloco]
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
import { args, lerJSON } from './lib.mjs';
const tc = t => { const c = Math.max(0, Math.round(t * 100)); return `${Math.floor(c / 360000)}:${String(Math.floor(c / 6000) % 60).padStart(2, '0')}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`; };
const cor = h => '&H00' + h.slice(5, 7) + h.slice(3, 5) + h.slice(1, 3) + '&';
export function fazerAss(pal, { w = 1080, h = 1920, cor: c = '#FFD400', fonte = 'Arial Black', max = 3, y = .72, tam, modo = 'destaque', caixa = true } = {}) {
  max = +max; y = +y; const T = +tam || Math.round(Math.min(w, h) * (w > h ? .062 : .078)), limpa = s => s.replace(/[{}\\]/g, '');
  const g = []; let a = [];
  for (const p of pal) { const u = a.at(-1); if (u && (a.length >= max || p.i - u.f > .45 || /[.!?…]$/.test(u.p) || (a.map(x => x.p).join(' ') + p.p).length > w / T * 1.35)) { g.push(a); a = []; } a.push(p); }
  if (a.length) g.push(a);
  let s = `[Script Info]\nScriptType: v4.00+\nPlayResX: ${w}\nPlayResY: ${h}\nWrapStyle: 0\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: L,${fonte},${T},&H00FFFFFF,&H00FFFFFF,&H00101010,&H80000000,0,0,0,0,100,100,0,0,1,${(T * .075).toFixed(1)},${(T * .03).toFixed(1)},5,${w * .06 | 0},${w * .06 | 0},0,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;
  g.forEach((q, k) => {
    const fim = Math.min(q.at(-1).f + .25, g[k + 1]?.[0].i ?? 1e9), tx = x => caixa ? limpa(x.p).toUpperCase() : limpa(x.p);
    if (modo === 'bloco') { s += `Dialogue: 0,${tc(q[0].i)},${tc(fim)},L,,0,0,0,,{\\an5\\pos(${w / 2},${h * y | 0})}${q.map(tx).join(' ')}\n`; return; }
    q.forEach((p, n) => {
      const f = n + 1 < q.length ? q[n + 1].i : fim; if (f <= p.i) return;
      s += `Dialogue: 0,${tc(p.i)},${tc(f)},L,,0,0,0,,{\\an5\\pos(${w / 2},${h * y | 0})${n ? '' : '\\fscx82\\fscy82\\t(0,90,\\fscx100\\fscy100)'}}` + q.map((x, m) => m === n ? `{\\1c${cor(c)}}${tx(x)}{\\1c&H00FFFFFF&}` : tx(x)).join(' ') + '\n';
    });
  });
  return s;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { const o = args({ w: 1080, h: 1920, max: 3 }); fs.writeFileSync(o._[1] || 'legenda.ass', fazerAss(lerJSON(o._[0]), o)); console.log('ok'); }
