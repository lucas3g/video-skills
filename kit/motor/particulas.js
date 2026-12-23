// Filme de pontos de luz. Lê /dados.json (formato em SKILL.md). Tudo é função de t: o mesmo t dá sempre o mesmo quadro.
const D = await (await fetch('/dados.json')).json(), W = innerWidth, H = innerHeight, N = Math.min(D.pontos || 90000, 200000), AR = W / H;
const gl = document.getElementById('gl'), g = gl.getContext('webgl2', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
const v2 = document.getElementById('v2'), c2 = v2.getContext('2d'); gl.width = v2.width = W; gl.height = v2.height = H;
if (!g) throw new Error('WebGL2 indisponível');
const PAL = D.cores || ['#7cc4ff', '#ffffff', '#ffb36b'], FONTE = D.fonte || 'Arial Black, Arial, sans-serif', FUNDO = D.fundo || '#03040a';
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
let sd = D.semente || 7; const rnd = () => { sd |= 0; sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd());
const url = f => '/d/' + f.split('/').map(encodeURIComponent).join('/');
const img = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('imagem não encontrada: ' + f)); i.src = url(f); });
// unidade: altura visível = 2 no plano z=0; largura = 2*AR
const LX = AR * .86, vazio = () => ({ p: new Float32Array(N * 3), c: null });
/** Sorteia pontos numa imagem desenhada em canvas, com peso por brilho/alfa */
function amostra(desenha, { larg = 1000, alt = 1000, esc, corDaImagem = false, prof = .04, por = 'alfa' }) {
  const c = new OffscreenCanvas(larg, alt), x = c.getContext('2d', { willReadFrequently: true }); desenha(x, larg, alt); const d = x.getImageData(0, 0, larg, alt).data;
  const ac = new Float32Array(larg * alt); let s = 0; for (let i = 0; i < ac.length; i++) { const a = d[i * 4 + 3] / 255, l = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255; s += por === 'brilho' ? a * (.03 + l * l) : a > .4 ? a : 0; ac[i] = s; }
  if (!s) throw new Error('forma vazia');
  const o = vazio(); if (corDaImagem) o.c = new Float32Array(N * 3);
  for (let k = 0; k < N; k++) { const q = rnd() * s; let a = 0, b = ac.length - 1; while (a < b) { const m = a + b >> 1; ac[m] < q ? a = m + 1 : b = m; } const px = a % larg, py = a / larg | 0; o.p[k * 3] = ((px + rnd()) / larg - .5) * 2 * esc * larg / alt; o.p[k * 3 + 1] = -((py + rnd()) / alt - .5) * 2 * esc; o.p[k * 3 + 2] = gauss() * prof; if (o.c) for (let j = 0; j < 3; j++) o.c[k * 3 + j] = d[a * 4 + j] / 255; }
  return o;
}
function texto(v, tam = 1) {
  const L = String(v).split('\n'), F = 220, m = new OffscreenCanvas(8, 8).getContext('2d'); m.font = `900 ${F}px ${FONTE}`; const w = Math.ceil(Math.max(...L.map(l => m.measureText(l).width)) + 40), h = Math.ceil(F * 1.12 * L.length + 40);
  const esc = Math.min(LX / (w / h), .78, .3 * L.length * (1 + (AR < 1 ? .3 : 0))) * tam;
  return amostra((x, W, H) => { x.font = `900 ${F}px ${FONTE}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; L.forEach((l, i) => x.fillText(l, W / 2, 20 + F * 1.12 * (i + .52))); }, { larg: w, alt: h, esc, prof: .025 });
}
const R0 = Math.min(.72, AR * .8);
const F = {
  texto: s => texto(s.valor, s.tam), numero: s => texto(s.valor ?? s.ate, s.tam),
  imagem: async s => { const i = await img(s.arquivo), k = Math.min(1, 900 / Math.max(i.width, i.height)), w = i.width * k | 0, h = i.height * k | 0; return amostra(x => x.drawImage(i, 0, 0, w, h), { larg: w, alt: h, esc: Math.min(.85, LX / (w / h)) * (s.tam || 1), corDaImagem: s.cores !== false, por: s.silhueta ? 'alfa' : 'brilho', prof: .03 }); },
  svg: s => amostra((x, W) => { const p = new Path2D(s.caminho), v = s.caixa || [0, 0, 24, 24], k = W / Math.max(v[2], v[3]); x.scale(k, k); x.translate(-v[0], -v[1]); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = s.traco || 0; s.traco ? x.stroke(p) : x.fill(p); }, { esc: R0 * .9 * (s.tam || 1), prof: .05 }),
  globo: s => { const o = vazio(); for (let k = 0; k < N; k++) { const i = k * 3, r = R0 * (s.tam || 1); let y, a; if (k % 3) { if (k % 2) { y = Math.sin((Math.floor(rnd() * 13) - 6) / 7 * 1.5708); a = rnd() * 6.2832; } else { a = Math.floor(rnd() * 24) / 24 * 6.2832; y = rnd() * 2 - 1; } } else { y = rnd() * 2 - 1; a = rnd() * 6.2832; } const q = Math.sqrt(1 - y * y), j = r * (1 + (k % 11 ? 0 : Math.abs(gauss()) * .12)); o.p[i] = Math.cos(a) * q * j; o.p[i + 1] = y * j; o.p[i + 2] = Math.sin(a) * q * j; } return o; },
  galaxia: s => { const o = vazio(); for (let k = 0; k < N; k++) { const i = k * 3, r = Math.pow(rnd(), .7) * R0 * 1.7, a = r * 4.2 + (k % 3) * 2.0944 + gauss() * .28 * (1.2 - r * .4); o.p[i] = Math.cos(a) * r; o.p[i + 2] = Math.sin(a) * r; o.p[i + 1] = gauss() * .07 * Math.exp(-r) + (k % 9 ? 0 : gauss() * .1); const c = Math.cos(.95), n = Math.sin(.95), y = o.p[i + 1], z = o.p[i + 2]; o.p[i + 1] = y * c - z * n * .75; o.p[i + 2] = y * n + z * c; } return o; },
  poeira: () => { const o = vazio(); for (let k = 0; k < N; k++) { o.p[k * 3] = (rnd() * 2 - 1) * AR * 1.7; o.p[k * 3 + 1] = (rnd() * 2 - 1) * 1.6; o.p[k * 3 + 2] = (rnd() * 2 - 1) * 1.6; } return o; },
  tunel: () => { const o = vazio(); for (let k = 0; k < N; k++) { const a = k % 4 ? Math.floor(rnd() * 28) / 28 * 6.2832 : rnd() * 6.2832, r = .75 + (k % 7 ? 0 : rnd() * .5); o.p[k * 3] = Math.cos(a) * r; o.p[k * 3 + 1] = Math.sin(a) * r; o.p[k * 3 + 2] = 2.6 - (k % 4 ? rnd() * 12 : Math.floor(rnd() * 26) / 26 * 12); } return o; },
  barras: s => { const v = s.valores, m = Math.max(...v), n = v.length, o = vazio(), t = v.reduce((a, b) => a + b, 0), w = LX * 1.8 / n; const ac = []; v.reduce((a, b, i) => ac[i] = a + b / t, 0); for (let k = 0; k < N; k++) { const q = rnd(), b = Math.max(0, ac.findIndex(x => q <= x)), i = k * 3, h = v[b] / m * 1.15; o.p[i] = -LX * .9 + w * (b + .5) + (rnd() - .5) * w * .66; o.p[i + 1] = -.6 + (k % 12 ? rnd() * h : h); o.p[i + 2] = (rnd() - .5) * w * .5; } return o; },
  linha: s => { const v = s.valores, m = Math.max(...v), a = Math.min(...v), o = vazio(); for (let k = 0; k < N; k++) { const u = rnd() * (v.length - 1), j = u | 0, f = u - j, y = v[j] + ((v[j + 1] ?? v[j]) - v[j]) * f, Y = -.5 + (y - a) / (m - a || 1); o.p[k * 3] = (u / (v.length - 1) - .5) * LX * 1.8; o.p[k * 3 + 1] = k % 3 ? Y + gauss() * .007 : -.62 + rnd() * (Y + .62); o.p[k * 3 + 2] = gauss() * .03; } return o; },
  anel: () => { const o = vazio(); for (let k = 0; k < N; k++) { const a = rnd() * 6.2832, b = rnd() * 6.2832, r = .09 * Math.sqrt(rnd()); const R = R0 + r * Math.cos(b); o.p[k * 3] = Math.cos(a) * R; o.p[k * 3 + 1] = Math.sin(a) * R; o.p[k * 3 + 2] = r * Math.sin(b); } return o; },
  coracao: () => { const o = vazio(); for (let k = 0; k < N; k++) { const a = rnd() * 6.2832, q = k % 3 ? Math.sqrt(rnd()) : 1, e = R0 / 17; o.p[k * 3] = 16 * Math.sin(a) ** 3 * q * e; o.p[k * 3 + 1] = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2) * q * e; o.p[k * 3 + 2] = gauss() * .13 * Math.sqrt(1.01 - q); } return o; },
  drones: async s => { const o = await (s.valor ? texto(s.valor, s.tam) : F.svg(s)); const M = s.drones || 700, p0 = o.p.slice(), ix = Array.from({ length: M }, () => (rnd() * N | 0) * 3); for (let k = 0; k < N; k++) { const j = ix[k % M]; for (let q = 0; q < 3; q++) o.p[k * 3 + q] = p0[j + q] + gauss() * .0035; } return o; },
};
const vs = `#version 300 es
precision highp float;layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec3 ca;layout(location=3)in vec3 cb;layout(location=4)in vec4 s;
uniform float m,t,ar,px,modo,tun,brilho,ps,pulso;uniform vec3 cam;uniform vec2 rot;out vec3 cor;out float al;
vec3 onda(vec3 p){return vec3(sin(p.y*2.3+t*.6+s.x*6.)+cos(p.z*3.1-t*.4),sin(p.z*2.7+t*.5+s.y*6.)+cos(p.x*2.1+t*.7),sin(p.x*2.9-t*.6+s.z*6.)+cos(p.y*3.3+t*.3))*.5;}
void main(){float at=s.w*.45,k=clamp((m-at)/(1.-.45),0.,1.);k=k*k*k*(k*(k*6.-15.)+10.);float v=sin(k*3.14159);vec3 A=a,p;
if(tun>0.){A.z=mod(A.z+tun*2.2+9.4,12.)-9.4;}
p=mix(A,b,k);vec3 n=onda(p);
if(modo<.5)p+=n*v*.42;
else if(modo<1.5){float q=v*2.6*(.4+s.x);p.xz=mat2(cos(q),-sin(q),sin(q),cos(q))*p.xz;p+=n*v*.16;}
else if(modo<2.5){p+=normalize(p+vec3(s.xyz-.5))*v*(.35+s.y*1.1);}
else if(modo<3.5){p.y+=v*(-.9*s.x)+v*.25;p.x+=n.x*v*.12;}
else{p*=1.-v*.86;p+=n*v*.1;}
p+=n*(.006+pulso*.03);
p.xz=mat2(cos(rot.x),-sin(rot.x),sin(rot.x),cos(rot.x))*p.xz;p.yz=mat2(cos(rot.y),-sin(rot.y),sin(rot.y),cos(rot.y))*p.yz;p-=cam;
float d=2.6-p.z;gl_Position=vec4(p.x*2.6/ar,p.y*2.6,(d-1.)*.02*d,d);if(d<.05)gl_Position=vec4(9.,9.,9.,1.);
float foco=abs(d-2.6);gl_PointSize=clamp(px*ps*(.55+s.z*.9)*2.6/d*(1.+foco*.55),1.,px*26.);
al=brilho/(1.+foco*foco*1.3)*(.6+.4*sin(t*(1.+s.y*3.)+s.x*40.))*smoothstep(.05,.6,d)*(1.+v*.3);cor=mix(ca,cb,k);}`;
const fs = `#version 300 es
precision highp float;in vec3 cor;in float al;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float a=exp(-r*3.2)*al;o=vec4(cor*a,a*.35);}`;
const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; };
const prog = (v, f) => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, v)); g.attachShader(p, sh(g.FRAGMENT_SHADER, f)); g.linkProgram(p); return p; };
const P = prog(vs, fs), U = n => g.getUniformLocation(P, n);
// brilho difuso: cena -> textura reduzida borrada -> soma
const vq = `#version 300 es
out vec2 u;void main(){u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(u*2.-1.,0.,1.);}`;
const pb = prog(vq, `#version 300 es
precision highp float;in vec2 u;uniform sampler2D x;uniform vec2 d;out vec4 o;void main(){vec4 s=vec4(0.);float w=0.;for(int i=-9;i<=9;i++){float k=exp(-float(i*i)/28.);s+=texture(x,u+d*float(i))*k;w+=k;}o=s/w;}`);
const pf = prog(vq, `#version 300 es
precision highp float;in vec2 u;uniform sampler2D x,y;uniform float b;out vec4 o;void main(){vec4 c=texture(x,u)+texture(y,u)*b;vec3 m=1.-exp(-c.rgb*1.5);o=vec4(m,clamp(max(max(m.r,m.g),max(m.b,c.a*.6)),0.,1.));}`);
g.getExtension('EXT_color_buffer_float'); g.getExtension('OES_texture_float_linear');
const alvo = (w, h) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.HALF_FLOAT, null); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t, f, w, h }; };
const A0 = alvo(W, H), B1 = alvo(W >> 2, H >> 2), B2 = alvo(W >> 2, H >> 2);
const VA = g.createVertexArray(), va = g.createVertexArray(); g.bindVertexArray(va);
const bufs = [0, 1, 2, 3, 4].map(i => { const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, i === 4 ? 4 : 3, g.FLOAT, false, 0, 0); return b; });
const sobe = (i, d) => { g.bindBuffer(g.ARRAY_BUFFER, bufs[i]); g.bufferData(g.ARRAY_BUFFER, d, g.DYNAMIC_DRAW); };
sobe(4, Float32Array.from({ length: N * 4 }, rnd));
const MODOS = { fluir: 0, girar: 1, explodir: 2, cair: 3, colapsar: 4 };
const cenas = D.cenas; let T0 = 0; const vids = new Map();
async function preparar() {
  await document.fonts.ready; if (!cenas?.length) throw new Error('roteiro sem cenas');
  for (const [i, s] of cenas.entries()) {
    s.t0 = s.inicio ?? T0; T0 = s.t0 + s.dur; s.trans = Math.min(s.trans ?? 1.3, s.dur * .8);
    if (!F[s.tipo]) throw new Error(`cena ${i}: tipo "${s.tipo}" não existe. Tipos: ${Object.keys(F).join(', ')}`);
    s.f = await F[s.tipo](s);
    if (!s.f.c) { s.f.c = new Float32Array(N * 3); const cs = (s.cores && s.cores !== false && Array.isArray(s.cores) ? s.cores : PAL).map(rgb); for (let k = 0; k < N; k++) { const u = Math.min(.999, Math.max(0, (s.f.p[k * 3] / (AR * 1.2) + s.f.p[k * 3 + 1] * .5) * .5 + .5 + gauss() * .13)) * (cs.length - 1), j = u | 0, f = u - j; for (let q = 0; q < 3; q++) s.f.c[k * 3 + q] = cs[j][q] + ((cs[j + 1] || cs[j])[q] - cs[j][q]) * f; } }
    if (s.tipo === 'numero' && s.ate != null) s.anima = true;
    if (s.fundo) { if (/\.(mp4|webm|mov)$/i.test(s.fundo)) { const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = url(s.fundo); await new Promise((ok, no) => { v.oncanplaythrough = ok; v.onerror = () => no(new Error('o Chrome não abre ' + s.fundo + '; converta para mp4 h264')); }); vids.set(s, v); } else vids.set(s, await img(s.fundo)); }
  }
  window.duracao = D.duracao || T0;
}
window.pronto = preparar();
let par = -1; const e3 = x => x < 0 ? 0 : x > 1 ? 1 : 1 - (1 - x) ** 3;
const inicio = F.poeira(); inicio.c = new Float32Array(N * 3).fill(.6);
const L = document.getElementById('leg'); L.style.cssText += `;font-family:${FONTE};font-size:${Math.min(W, H) * .058}px;${D.legendaTopo ? 'top' : 'bottom'}:${AR < 1 ? 15 : 9}%`;
const GR = []; if (D.palavras) { let a = []; for (const p of D.palavras) { const u = a.at(-1); if (u && (a.length >= 5 || p.i - u.f > .5 || /[.!?]$/.test(u.p))) { GR.push(a); a = []; } a.push(p); } if (a.length) GR.push(a); }
window.quadro = async t => {
  let i = 0; while (i < cenas.length - 1 && t >= cenas[i + 1].t0) i++; const s = cenas[i], ant = cenas[i - 1], tl = t - s.t0;
  if (par !== i) { if (ant?.anima) { const g0 = sd; sd = 99; ant.f.p = texto((ant.antes || '') + ant.ate.toLocaleString('pt-BR') + (ant.depois || ''), ant.tam).p; sd = g0; } const a = ant?.f || inicio; sobe(0, a.p); sobe(1, s.f.p); sobe(2, a.c); sobe(3, s.f.c); par = i; }
  if (s.anima) { // contagem: refaz o número na tela 12 vezes por segundo
    const q = e3((tl - s.trans * .5) / (s.dur * .55)), de = s.de ?? 0, v = Math.round((de + (s.ate - de) * Math.floor(q * 24) / 24) * 10 ** (s.casas || 0)) / 10 ** (s.casas || 0), tx = (s.antes || '') + (q >= 1 ? s.ate : v).toLocaleString('pt-BR') + (s.depois || '');
    if (s._u !== tx) { s._u = tx; const g0 = sd; sd = 99; s.f.p = texto(tx, s.tam).p; sd = g0; sobe(1, s.f.p); } }
  const m = Math.min(1, tl / s.trans), fim = window.duracao - t, bright = Math.min(1, t / .5 + .05) * (D.apagar === false ? 1 : Math.min(1, fim / .7));
  const cam = s.camera || 'deriva', u = tl / s.dur; let z = 0, x = 0, r = Math.sin(t * .35) * .16, ry = Math.sin(t * .27) * .05;
  if (cam === 'aproximar') z = -u * .55; if (cam === 'afastar') z = -.6 + u * .6; if (cam === 'orbita') r = (u - .5) * 1.5; if (cam === 'lateral') x = (u - .5) * .35; if (cam === 'parada') r = ry = 0; if (s.tipo === 'globo' && cam === 'deriva') r = tl * .5;
  const quieto = s.tipo === 'tunel' ? 0 : 1;
  // fundo
  c2.globalAlpha = 1; const f = c2.createRadialGradient(W / 2, H * .45, 0, W / 2, H * .45, Math.max(W, H) * .75), fc = rgb(s.corFundo || FUNDO).map(v => v * 255); f.addColorStop(0, `rgb(${fc.map(v => Math.min(255, v * 2.4 + 5) | 0)})`); f.addColorStop(1, `rgb(${fc.map(v => v | 0)})`); c2.fillStyle = f; c2.fillRect(0, 0, W, H);
  for (const [q, el] of vids) { const w = t - q.t0, a = Math.min(1, w / .6, (q.dur - w) / .4 + .0) * (q.fundoForca ?? .45); if (w < 0 || w > q.dur || a <= 0) continue; if (el.tagName === 'VIDEO') { const alvoT = Math.min(el.duration - .05, w + (q.fundoInicio || 0)); if (Math.abs(el.currentTime - alvoT) > .004) await new Promise(ok => { el.onseeked = ok; el.currentTime = alvoT; }); } const vw = el.videoWidth || el.width, vh = el.videoHeight || el.height, k = Math.max(W / vw, H / vh) * (1.04 + w * .012); c2.globalAlpha = a; c2.drawImage(el, (W - vw * k) / 2, (H - vh * k) / 2, vw * k, vh * k); c2.globalAlpha = 1; }
  // pontos
  g.bindFramebuffer(g.FRAMEBUFFER, A0.f); g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.useProgram(P); g.bindVertexArray(va);
  const bt = D.batida ? Math.exp(-((t - (D.batidaInicio || 0) + 1e6 * D.batida) % D.batida) * 9) : 0, set = (n, ...v) => g['uniform' + v.length + 'f'](U(n), ...v);
  set('m', m); set('t', t); set('ar', AR); set('px', Math.min(W, H) / 1080); set('ps', (s.ponto || D.ponto || 1) * 3.1); set('modo', MODOS[s.transicao || 'fluir'] ?? 0); set('tun', ant?.tipo === 'tunel' && m < 1 ? t - ant.t0 : 0); set('pulso', bt); set('cam', x, 0, quieto ? z : 0); set('rot', r, ry);
  if (s.tipo === 'tunel') { set('tun', 0); if (m >= 1) { sobe(0, s.f.p); sobe(2, s.f.c); par = -1; set('m', 0); set('tun', tl); } }
  set('brilho', (s.brilho || D.brilho || 1) * bright * (1 + bt * .35) * .72 * Math.sqrt(90000 / N) * (s.tipo === 'texto' || s.tipo === 'numero' ? 1.3 : s.tipo === 'tunel' ? 5 : ant?.tipo === 'tunel' && m < 1 ? 1 + 4 * (1 - m) : 1));
  g.drawArrays(g.POINTS, 0, N);
  g.disable(g.BLEND); g.bindVertexArray(VA); const passa = (p, tex, dst, dx, dy) => { g.useProgram(p); g.bindFramebuffer(g.FRAMEBUFFER, dst.f); g.viewport(0, 0, dst.w, dst.h); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex); g.uniform1i(g.getUniformLocation(p, 'x'), 0); g.uniform2f(g.getUniformLocation(p, 'd'), dx, dy); g.drawArrays(g.TRIANGLES, 0, 3); };
  passa(pb, A0.t, B1, 1.6 / B1.w, 0); passa(pb, B1.t, B2, 0, 1.6 / B1.h);
  g.useProgram(pf); g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, A0.t); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, B2.t); g.uniform1i(g.getUniformLocation(pf, 'x'), 0); g.uniform1i(g.getUniformLocation(pf, 'y'), 1); g.uniform1f(g.getUniformLocation(pf, 'b'), D.halo ?? .9); g.drawArrays(g.TRIANGLES, 0, 3); g.finish();
  // legenda: por palavra (D.palavras) ou fixa na cena (s.legenda)
  const q = GR.findLast(x => t >= x[0].i - .05), viva = q && t < q.at(-1).f + .35;
  if (viva) { L.style.opacity = 1; L.innerHTML = q.map(p => { const k = e3((t - p.i) / .18); return `<span style="opacity:${.0 + k};transform:translateY(${(1 - k) * .5}em);${t < p.f + .05 && t >= p.i ? 'color:' + PAL[0] : ''}">${p.p.replace(/</g, '&lt;')}</span>`; }).join(''); }
  else if (s.legenda && !D.palavras) { const k = e3((tl - s.trans * .55) / .5) * Math.min(1, (s.dur - tl) / .3); L.style.opacity = k; L.innerHTML = s.legenda.split(' ').map((p, n) => { const z = e3((tl - s.trans * .55 - n * .07) / .4); return `<span style="opacity:${z};transform:translateY(${(1 - z) * .6}em)">${p.replace(/</g, '&lt;')}</span>`; }).join(''); }
  else L.style.opacity = 0;
};
