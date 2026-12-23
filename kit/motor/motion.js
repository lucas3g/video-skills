// Motion contínuo: uma única forma protagonista se transforma cena a cena. Lê /dados.json (formato em SKILL.md).
const D = await (await fetch('/dados.json')).json(), W = innerWidth, H = innerHeight, cv = document.getElementById('c'), x = cv.getContext('2d'); cv.width = W; cv.height = H;
const M = D.marca || {}, FT = M.fonte || 'Arial Black, Arial, sans-serif', PESO = M.peso || 900, CORES = M.cores || ['#ff5a36', '#ffd23f', '#3bceac', '#5b5bff'], FUNDOS = M.fundos || ['#111014', '#f4efe6'], TR = M.traco || 0;
const U = Math.min(W, H), { PI, sin, cos, min, max, abs, exp, hypot } = Math, lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
const io = k => (k = lim(k), k < .5 ? 16 * k ** 5 : 1 - (-2 * k + 2) ** 5 / 2), out = k => 1 - (1 - lim(k)) ** 4, mola = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 - exp(-6.5 * k) * cos(k * 11) * (1 - k ** 6), volta = k => (k = lim(k), 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), css = c => `rgb(${c.map(v => lim(v, 0, 255) | 0)})`, lum = c => (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255, cmix = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const rnd = i => { const s = sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// formas em caixa 100x100; vários contornos são permitidos (furos por par/ímpar)
const FORMAS = {
  circulo: 'M50 4A46 46 0 1 1 49.9 4Z', quadrado: 'M18 8H82Q92 8 92 18V82Q92 92 82 92H18Q8 92 8 82V18Q8 8 18 8Z', pilula: 'M26 28H74A22 22 0 0 1 74 72H26A22 22 0 0 1 26 28Z', cartao: 'M12 22H88Q96 22 96 30V70Q96 78 88 78H12Q4 78 4 70V30Q4 22 12 22Z',
  celular: 'M34 2H66Q76 2 76 12V88Q76 98 66 98H34Q24 98 24 88V12Q24 2 34 2Z', tela: 'M6 14H94Q98 14 98 18V72Q98 76 94 76H60L64 90H36L40 76H6Q2 76 2 72V18Q2 14 6 14Z',
  estrela: 'M50 3L63.5 35.5L98 38L71.500 60.500L80 95L50 76.500L20 95L28.500 60.500L2 38L36.500 35.500Z', coracao: 'M50 92C20 68 4 52 4 32C4 16 16 7 28 7C38 7 46 12 50 21C54 12 62 7 72 7C84 7 96 16 96 32C96 52 80 68 50 92Z', raio: 'M58 2L18 56H45L36 98L82 38H54Z',
  balao: 'M16 10H84Q96 10 96 22V62Q96 74 84 74H48L26 94V74H16Q4 74 4 62V22Q4 10 16 10Z', casa: 'M50 6L96 48H84V92H60V64H40V92H16V48H4Z', play: 'M20 8Q20 2 26 5L88 45Q94 50 88 55L26 95Q20 98 20 92Z', seta: 'M4 38H54V14L96 50L54 86V62H4Z', check: 'M10 52L24 38L42 56L78 18L92 32L42 84Z', x: 'M22 8L50 36L78 8L92 22L64 50L92 78L78 92L50 64L22 92L8 78L36 50L8 22Z',
  mais: 'M38 6H62V38H94V62H62V94H38V62H6V38H38Z', gota: 'M50 4C70 32 84 48 84 64A34 34 0 0 1 16 64C16 48 30 32 50 4Z', nuvem: 'M26 80C12 80 3 71 3 59C3 48 11 40 21 39C23 24 35 14 49 14C62 14 73 22 77 34C89 35 97 44 97 57C97 70 87 80 75 80Z', lampada: 'M50 4C70 4 84 18 84 37C84 51 74 58 69 68H31C26 58 16 51 16 37C16 18 30 4 50 4ZM33 74H67V84Q67 87 64 87H60Q58 97 50 97Q42 97 40 87H36Q33 87 33 84Z',
  alvo: 'M50 4A46 46 0 1 1 49.9 4ZM50 20A30 30 0 1 0 50.1 20ZM50 34A16 16 0 1 1 49.9 34Z', moeda: 'M50 4A46 46 0 1 1 49.9 4ZM50 14A36 36 0 1 0 50.1 14ZM50 20A30 30 0 1 1 49.9 20Z', engrenagem: 'M43 3H57L60 16L70 20L81 13L91 23L84 34L88 43L98 46V58L86 61L81 71L88 82L78 91L67 85L58 89L55 98H43L39 87L29 82L18 88L9 78L15 67L11 58L2 55V43L14 39L18 29L12 18L22 9L33 15L40 12ZM50 34A16 16 0 1 0 50.1 34Z',
  camera: 'M32 18L38 8H62L68 18H86Q96 18 96 28V78Q96 88 86 88H14Q4 88 4 78V28Q4 18 14 18ZM50 32A20 20 0 1 0 50.1 32Z', cadeado: 'M28 44V30C28 14 38 5 50 5C62 5 72 14 72 30V44H76Q84 44 84 52V88Q84 96 76 96H24Q16 96 16 88V52Q16 44 24 44ZM40 44H60V30C60 22 56 17 50 17C44 17 40 22 40 30Z', sacola: 'M30 32V26C30 13 39 4 50 4C61 4 70 13 70 26V32H84L92 88Q93 96 85 96H15Q7 96 8 88L16 32ZM40 32H60V26C60 19 56 14 50 14C44 14 40 19 40 26Z',
  grafico: 'M6 62H26V94H6ZM40 38H60V94H40ZM74 8H94V94H74Z', relogio: 'M50 4A46 46 0 1 1 49.9 4ZM45 22V54L68 68L73 60L55 49V22Z', pessoa: 'M50 6A20 20 0 1 1 49.9 6ZM12 94C12 68 28 54 50 54C72 54 88 68 88 94Z', envelope: 'M10 18H90Q96 18 96 24V76Q96 82 90 82H10Q4 82 4 76V24Q4 18 10 18ZM16 28L50 56L84 28L88 33L50 65L12 33Z', foguete: 'M50 2C66 14 72 32 70 52L84 66V84L66 76H34L16 84V66L30 52C28 32 34 14 50 2ZM50 28A9 9 0 1 0 50.1 28ZM40 80H60L50 98Z',
  ponto: 'M50 40A10 10 0 1 1 49.9 40Z', linha: 'M4 47H96V53H4Z',
};
const NP = 180, svg = document.createElementNS('http://www.w3.org/2000/svg', 'path');
function contornos(d, livre) {
  let cs = d.match(/[Mm][^Mm]+/g).map(s => { svg.setAttribute('d', s); const L = svg.getTotalLength(), p = []; for (let i = 0; i < NP; i++) { const q = svg.getPointAtLength(L * i / NP); p.push([q.x, q.y]); } return p; });
  let b = [0, 0, 100, 100]; if (livre) { const a = cs.flat(), X = a.map(p => p[0]), Y = a.map(p => p[1]); b = [min(...X), min(...Y), max(...X), max(...Y)]; }
  const e = 2 / max(b[2] - b[0], b[3] - b[1]), mx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2;
  cs = cs.map(p => p.map(([a, c]) => [(a - mx) * e, (c - my) * e])).map(p => { let A = 0; for (let i = 0; i < NP; i++) { const q = p[(i + 1) % NP]; A += p[i][0] * q[1] - q[0] * p[i][1]; } return A < 0 ? p.reverse() : p; });
  return cs;
}
const centro = p => [p.reduce((s, q) => s + q[0], 0) / NP, p.reduce((s, q) => s + q[1], 0) / NP];
/** alinha o ponto inicial de b ao de a e completa contornos que faltam */
function casar(a, b) {
  const n = max(a.length, b.length), A = [], B = []; for (let i = 0; i < n; i++) {
    const p = a[i] || Array(NP).fill(centro(b[i])), q = b[i] || Array(NP).fill(centro(a[i])); let m = 1e9, k = 0;
    for (let d = 0; d < NP; d += 3) { let s = 0; for (let j = 0; j < NP; j += 6) { const u = q[(j + d) % NP]; s += (p[j][0] - u[0]) ** 2 + (p[j][1] - u[1]) ** 2; } if (s < m) { m = s; k = d; } }
    A.push(p); B.push(q.map((_, j) => q[(j + k) % NP]));
  } return [A, B];
}
const PASSAGENS = ['direto', 'giro', 'gota', 'mola', 'esticar', 'virar', 'estilhaco', 'enxame', 'mergulho', 'salto', 'fatias', 'eco', 'encolher', 'onda', 'rolar', 'redemoinho'];
const ENTRADAS = ['subir', 'maquina', 'escala', 'mascara', 'onda', 'desfoque', 'girar', 'palavra'];
const C = D.cenas || []; const imgs = new Map();
const carrega = f => imgs.get(f) || new Promise((ok, no) => { const i = new Image(); i.onload = () => { imgs.set(f, i); ok(i); }; i.onerror = () => no(new Error('imagem não encontrada: ' + f)); i.src = '/d/' + f.split('/').map(encodeURIComponent).join('/'); });
let T0 = 0, ultima = -1;
window.pronto = (async () => {
  if (M.fonteArquivo) { const f = new FontFace('Marca', `url(/d/${encodeURI(M.fonteArquivo)})`); await f.load(); document.fonts.add(f); }
  if (!C.length) throw new Error('roteiro sem cenas');
  C.forEach((s, i) => {
    s.t0 = s.inicio ?? T0; T0 = s.t0 + s.dur; s.trans = min(s.trans ?? .7, s.dur * .8); const f = s.forma = typeof s.forma === 'string' ? { tipo: s.forma } : s.forma || { tipo: 'circulo' };
    if (!f.caminho && !FORMAS[f.tipo]) throw new Error(`cena ${i}: forma "${f.tipo}" não existe. Formas: ${Object.keys(FORMAS).join(', ')}`);
    f.p = contornos(f.caminho || FORMAS[f.tipo], !!f.caminho); f.cor = rgb(f.cor || CORES[i % CORES.length]); s.bg = rgb(s.fundo || FUNDOS[i % FUNDOS.length]);
    const v = H > W; f.x ??= s.texto && !v ? (i % 2 ? .3 : .7) : .5; f.y ??= s.texto && v ? .4 : .5; f.tam ??= s.texto ? (v ? .27 : .25) : .33; f.giro ??= 0;
    if (!s.passagem || !PASSAGENS.includes(s.passagem)) { if (s.passagem) throw new Error(`passagem "${s.passagem}" não existe. Existem: ${PASSAGENS.join(', ')}`); ultima = (ultima + 1) % PASSAGENS.length; s.passagem = PASSAGENS[ultima]; }
    if (s.entrada && !ENTRADAS.includes(s.entrada)) throw new Error(`entrada "${s.entrada}" não existe. Existem: ${ENTRADAS.join(', ')}`); s.entrada ||= ENTRADAS[i % ENTRADAS.length];
  });
  C.forEach((s, i) => { if (i) s.par = casar(C[i - 1].forma.p, s.forma.p); });
  await Promise.all(C.map(s => s.forma.imagem).filter(Boolean).map(carrega)); await document.fonts.ready; window.duracao = D.duracao || T0;
})();
const tracar = (cs, f = p => p) => { x.beginPath(); for (const c of cs) { c.forEach((p, i) => { const q = f(p, i); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.closePath(); } };
function pintar(cs, px, py, r, g, sx, sy, cor, s, alfa = 1, extra) {
  x.save(); x.globalAlpha *= alfa; const c = cos(g), n = sin(g), T = p => { if (extra) p = extra(p); const a = p[0] * r * sx, b = p[1] * r * sy; return [px + a * c - b * n, py + a * n + b * c]; };
  if (M.volume !== false) { const Q = r * .13, esc = cor.map(v => v * .55); for (let i = 7; i > 0; i--) { x.save(); x.translate(Q * i / 7 * .6, Q * i / 7); tracar(cs, T); x.fillStyle = css(esc); x.fill('evenodd'); x.restore(); } }
  tracar(cs, T); if (TR) { x.lineWidth = TR * U / 1080; x.lineJoin = 'round'; x.strokeStyle = css(cor); x.stroke(); } else { const gr = x.createLinearGradient(px - r, py - r, px + r, py + r); gr.addColorStop(0, css(cor.map(v => v * 1.0 + 22))); gr.addColorStop(1, css(cor.map(v => v * .88))); x.fillStyle = gr; x.fill('evenodd'); }
  x.restore(); return T;
}
const textoLinhas = (t, tam, larg) => { x.font = `${PESO} ${tam}px ${FT}`; return t.split('\n').flatMap(l => { const o = []; let a = ''; for (const w of l.split(' ')) { const n = a ? a + ' ' + w : w; if (x.measureText(n).width > larg && a) { o.push(a); a = w; } else a = n; } o.push(a); return o; }); };
function escrever(s, tl, cor, dest) {
  if (!s.texto) return; const v = H > W, larg = v ? W * .84 : W * .42; let tam = (s.tamTexto || (v ? .115 : .1)) * U, L = textoLinhas(s.texto, tam, larg);
  const lm = () => max(...L.map(l => x.measureText(l).width)); while ((lm() > larg || L.length > 4) && tam > 20) { tam *= .93; L = textoLinhas(s.texto, tam, larg); }
  const cx = (s.textoX ?? (v ? .5 : s.forma.x > .5 ? .27 : .73)) * W, cy = (s.textoY ?? (v ? .7 : .5)) * H, lh = tam * 1.06, t = tl - s.trans * .45, sai = lim((s.dur - tl) / .22), vai = s.ultima ? 1 : sai; let n = 0;
  x.textBaseline = 'middle'; x.textAlign = 'left'; const forte = new Set((s.destaque || '').toLowerCase().split(' ').filter(Boolean));
  L.forEach((l, li) => { let px = cx - x.measureText(l).width / 2; const py = cy + (li - (L.length - 1) / 2) * lh; const porLetra = ['maquina', 'onda', 'girar'].includes(s.entrada);
    for (const w of l.split(' ')) { const cw = forte.has(w.toLowerCase().replace(/[.,!?]/g, '')) ? dest : cor; const un = porLetra ? [...w] : [w]; let qx = px;
      for (const u of un) { const k0 = (t - n * (porLetra ? .022 : .075)) / .42, k = lim(k0), wu = x.measureText(u).width; n++; if (k <= 0) { qx += wu; continue; } x.save(); x.fillStyle = css(cw); x.globalAlpha = vai * (s.entrada === 'maquina' ? 1 : lim(k * 2.2)); x.translate(qx + wu / 2, py - (1 - vai) * tam * .5);
        const e = s.entrada; if (e === 'subir') x.translate(0, (1 - out(k)) * tam); if (e === 'escala') { const z = max(.01, volta(k)); x.scale(z, z); } if (e === 'onda') x.translate(0, -sin(k * PI) * tam * .45 * (1 - k * .3)); if (e === 'desfoque') x.filter = `blur(${(1 - out(k)) * tam * .28}px)`; if (e === 'girar') { x.rotate((1 - volta(k)) * -1.1); x.translate(0, (1 - out(k)) * tam * .5); } if (e === 'mascara') { x.beginPath(); x.rect(-wu, -tam * .6, wu * 2, tam * 1.2); x.clip(); x.translate(0, (1 - out(k)) * tam * 1.2); } if (e === 'palavra') { const z = 1 + (1 - out(k)) * 1.3; x.scale(z, z); }
        x.fillText(u, -wu / 2, 0); x.restore(); qx += wu; }
      px += x.measureText(w + ' ').width; } });
}
const GR = []; if (D.palavras) { let a = []; for (const p of D.palavras) { const u = a.at(-1); if (u && (a.length >= 4 || p.i - u.f > .45 || /[.!?]$/.test(u.p))) { GR.push(a); a = []; } a.push(p); } if (a.length) GR.push(a); }
window.quadro = t => {
  let i = 0; while (i < C.length - 1 && t >= C[i + 1].t0) i++; const s = C[i], a = C[i - 1], tl = t - s.t0, f = s.forma, k = a ? lim(tl / s.trans) : 1, e = io(k), vv = sin(k * PI), P = a ? s.passagem : '';
  s.ultima = i === C.length - 1; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.filter = 'none';
  const F0 = a?.forma || f, X = mix(F0.x, f.x, e) * W, Y = mix(F0.y, f.y, e) * H, R = mix(F0.tam, f.tam, e) * U; let cor = cmix(F0.cor, f.cor, e), bg = s.bg;
  x.fillStyle = css(a && k < 1 ? a.bg : bg); x.fillRect(0, 0, W, H);
  if (a && k < 1) { const d = hypot(W, H) * 1.05; x.fillStyle = css(bg); x.beginPath(); if (P === 'fatias') { for (let j = 0; j < 7; j++) { const q = io(k * 1.5 - j * .07); x.rect(0, H * j / 7, W * q, H / 7 + 1); } } else if (P === 'rolar') x.rect(0, H * (1 - e), W, H); else if (P === 'esticar') x.rect(W * (1 - e), 0, W, H); else x.arc(X, Y, d * io(k * 1.02) + .001, 0, 7); x.fill(); }
  // vida própria entre passagens: respira, flutua, reage à batida
  const bt = D.batida ? exp(-((t - (D.batidaInicio || 0) + 1e6 * D.batida) % D.batida) * 8) : 0, vida = 1 + sin(t * 2.1) * .012 + bt * .045, flu = sin(t * 1.5) * U * .008;
  let g = mix(F0.giro, f.giro, e) * PI / 180 + sin(t * .9) * .035, sx = vida, sy = vida, px = X, py = Y + flu, ex = null, cs = a && k < 1 ? s.par[0].map((c, m) => c.map((p, j) => { const q = s.par[1][m][j]; return [mix(p[0], q[0], e), mix(p[1], q[1], e)]; })) : f.p;
  const morf = kk => s.par[0].map((c, m) => c.map((p, j) => { const q = s.par[1][m][j]; return [mix(p[0], q[0], kk), mix(p[1], q[1], kk)]; }));
  if (!a) { const q = mola(tl / .8); sx *= q; sy *= q; }
  let feito = false;
  if (a && k < 1) switch (P) {
    case 'giro': g += e * PI * 2; sx *= 1 - vv * .25; sy *= 1 - vv * .25; break;
    case 'gota': ex = p => { const h = hypot(...p) || 1, w = 1 + vv * .3 * sin(Math.atan2(p[1], p[0]) * 3 + k * 9), l = mix(1, .75 / h, vv * .75); return [p[0] * w * l, p[1] * w * l]; }; break;
    case 'mola': cs = morf(mola(k)); sx *= 1 + vv * .18; sy *= 1 - vv * .18; break;
    case 'esticar': sx *= 1 + vv * 1.5; sy *= 1 - vv * .72; break;
    case 'virar': { const c = cos(e * PI); cs = c > 0 ? s.par[0] : s.par[1]; cor = c > 0 ? F0.cor : f.cor; sx *= max(.03, abs(c)); sy *= 1 + vv * .08; break; }
    case 'salto': py -= vv * U * .3; sy *= 1 + vv * .15 - exp(-((k - .93) ** 2) * 400) * .28; sx *= 1 - vv * .1 + exp(-((k - .93) ** 2) * 400) * .22; g += e * .5 * vv; break;
    case 'encolher': { const q = max(.05, abs(cos(k * PI))); cs = k < .5 ? s.par[0] : s.par[1]; cor = k < .5 ? F0.cor : f.cor; sx *= q; sy *= q; if (k > .5) { const z = volta((k - .5) * 2) / max(q, .05) * .999; sx *= z; sy *= z; } break; }
    case 'onda': ex = p => [p[0] + sin(p[1] * 6 + k * 14) * vv * .22, p[1]]; break;
    case 'rolar': g += e * PI * 2 * (f.x >= F0.x ? 1 : -1); px += vv * W * .12; break;
    case 'redemoinho': ex = p => { const h = hypot(...p), q = vv * 3.2 * (1.3 - h); return [p[0] * cos(q) - p[1] * sin(q), p[0] * sin(q) + p[1] * cos(q)]; }; break;
    case 'eco': for (let j = 6; j > 0; j--) { const kk = io(k - j * .06); pintar(morf(kk), mix(F0.x, f.x, kk) * W + vv * j * U * .022, py - vv * j * U * .022, R * (1 + j * .05 * vv), g, sx, sy, cmix(F0.cor, CORES.map(rgb)[j % CORES.length], vv), s, .5 * vv); } break;
    case 'mergulho': { if (k < .5) { const z = 1 + (k * 2) ** 3 * 9; cs = s.par[0]; cor = F0.cor; x.fillStyle = css(a.bg); x.fillRect(0, 0, W, H); px = mix(F0.x * W, W / 2, k * 2); py = mix(F0.y * H, H / 2, k * 2); pintar(cs, px, py, F0.tam * U * z, g, 1, 1, cor, s); } else { const q = (k - .5) * 2; x.fillStyle = css(F0.cor); x.fillRect(0, 0, W, H); x.fillStyle = css(bg); x.beginPath(); x.arc(f.x * W, f.y * H, hypot(W, H) * io(q), 0, 7); x.fill(); const z = max(.01, volta(q)); pintar(s.par[1], f.x * W, f.y * H + flu, f.tam * U * z, g, 1, 1, f.cor, s); } feito = true; break; }
    case 'estilhaco': { const NQ = 6, l = [[s.par[0], F0, 1 - io(k * 1.2)], [s.par[1], f, io(k * 1.2 - .2)]]; for (const [q, fo, al] of l) if (al > .001) for (let r = 0; r < NQ; r++) for (let c = 0; c < NQ; c++) { const id = r * NQ + c, d = 1 - al, dx = (c - 2.5 + rnd(id) - .5) * d * U * .16, dy = (r - 2.5 + rnd(id + 50) - .5) * d * U * .16, RR = fo.tam * U, bx = fo.x * W, by = fo.y * H + flu, z = RR * 2.3 / NQ; x.save(); x.translate(bx + dx + (c - 2.5) * z, by + dy + (r - 2.5) * z); x.rotate(d * (rnd(id + 9) - .5) * 5); x.scale(al, al); x.beginPath(); x.rect(-z / 2 - .6, -z / 2 - .6, z + 1.2, z + 1.2); x.clip(); x.translate(-(c - 2.5) * z, -(r - 2.5) * z); pintar(q, 0, 0, RR, 0, 1, 1, fo.cor, s); x.restore(); } feito = true; break; }
    case 'enxame': { const q = s.par, n = q[0].length; x.fillStyle = css(cor); for (let m = 0; m < n; m++) for (let j = 0; j < NP; j++) for (let h = 0; h < 5; h++) { const id = m * 977 + j * 5 + h, z = io(k * 1.5 - rnd(id) * .5), u = 1 - h * .2, w = sin(z * PI), p = q[0][m][j], r = q[1][m][j]; const ax = F0.x * W + p[0] * u * F0.tam * U, ay = F0.y * H + p[1] * u * F0.tam * U, bx = f.x * W + r[0] * u * f.tam * U, by = f.y * H + r[1] * u * f.tam * U, an = rnd(id + 3) * 6.28 + z * 5; x.beginPath(); x.arc(mix(ax, bx, z) + cos(an) * w * U * .2, mix(ay, by, z) + sin(an) * w * U * .2 + flu, U * (.006 + .006 * rnd(id + 7)) * (1.2 - .3 * w), 0, 7); x.fill(); } if (k < .16) pintar(q[0], px, py, R, g, sx, sy, cor, s, 1 - k / .16); if (k > .84) pintar(q[1], px, py, R, g, sx, sy, cor, s, (k - .84) / .16); feito = true; break; }
  }
  if (!feito) { const T = pintar(cs, px, py, R, g, sx, sy, cor, s, 1, ex);
    const q = lim((tl - s.trans * .6) / .35), im = f.imagem && imgs.get(f.imagem); if (im && q > 0) { x.save(); tracar(cs, p => T([p[0] * .93, p[1] * .96])); x.clip(); x.globalAlpha = q; const ks = cs.flat(), bw = max(...ks.map(p => abs(p[0]))) * R * 2, bh = max(...ks.map(p => abs(p[1]))) * R * 2, z = max(bw / im.width, bh / im.height) * (1.12 - .1 * out(tl / s.dur)); x.translate(px, py); x.rotate(g); x.drawImage(im, -im.width * z / 2, -im.height * z / 2, im.width * z, im.height * z); x.restore(); }
    if (f.dentro && q > 0) { const v = s.ate != null ? Math.round(mix(s.de || 0, s.ate, out((tl - s.trans * .5) / (s.dur * .5)))).toLocaleString('pt-BR') : f.dentro, tx = s.ate != null ? f.dentro.replace('#', v) : f.dentro; let z = R * .62; x.font = `${PESO} ${z}px ${FT}`; z = min(z, z * R * (f.tipo === 'moeda' ? 1.02 : 1.45) / x.measureText(s.ate != null ? f.dentro.replace('#', s.ate.toLocaleString('pt-BR')) : tx).width); x.save(); x.translate(px, py); x.rotate(g); const w = max(.01, volta(q)); x.scale(w, w); x.font = `${PESO} ${z}px ${FT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = lum(cor) > .55 ? '#111' : '#fff'; x.fillText(tx, 0, z * .04); x.restore(); } }
  if (a && tl < .22 && a.texto) { /* o texto anterior já saiu antes do corte */ }
  const claro = lum(bg) > .5, tinta = rgb(claro ? M.tintaClaro || '#141216' : M.tintaEscuro || '#ffffff'); escrever(s, tl, tinta, abs(lum(f.cor) - lum(bg)) > .2 ? f.cor : tinta);
  const q = GR.findLast(z => t >= z[0].i - .04); if (q && t < q.at(-1).f + .3) { const z = U * .052; x.font = `${PESO} ${z}px ${FT}`; x.textAlign = 'left'; x.textBaseline = 'middle'; const tot = x.measureText(q.map(p => p.p).join(' ')).width, y = H * (D.legendaY || .87); let qx = (W - tot) / 2; x.fillStyle = claro ? '#141216' : '#ffffff'; x.beginPath(); x.roundRect(qx - z * .5, y - z * .8, tot + z, z * 1.6, z * .4); x.fill(); for (const p of q) { x.fillStyle = claro ? '#fff' : '#141216'; x.globalAlpha = t >= p.i - .03 ? 1 : .35; x.fillText(p.p, qx, y); x.globalAlpha = 1; qx += x.measureText(p.p + ' ').width; } }
};
