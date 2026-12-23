---
name: reel-motion
description: Cria reel ou vídeo em motion graphics no estilo da marca, em que uma forma vira a próxima num movimento contínuo, com narração, legenda, trilha e efeitos. Use quando pedirem reel, motion, animação explicativa, vídeo animado para Instagram, TikTok ou Shorts.
---
# Reel em motion
Leia antes `~/.claude/video-kit/GUIA.md`.

## Passos
1. Defina assunto, público e o pedido final. Ofereça 3 ganchos bem diferentes e siga com o melhor se a pessoa não quiser escolher.
2. Escreva a fala. Para cada frase, escolha o objeto que a representa; objetos seguidos devem ter relação (lâmpada → foguete), porque um vira o outro.
3. Gere voz e transcrição. O `inicio` de cada cena é o instante da palavra que o objeto representa menos 0,3 s.
4. `node KIT/render.mjs KIT/motor/motion.html --dados roteiro.json --folha folha.png --n 16`; use `--t 1.8,3.3` para ver o meio das passagens.
5. `--out mudo.mp4 --audio voz.wav`, depois `sonorizar.mjs sugerir ... --roteiro roteiro.json`, trilha e `aplicar`.

## roteiro.json
```json
{"formato":[1080,1920],"fps":30,"batida":0.5,"palavras":[],
 "marca":{"cores":["#ff5a36","#ffd23f","#3bceac","#5b5bff"],"fundos":["#111014","#f4efe6"],"fonte":"Arial Black","peso":900,"volume":true,"traco":0},
 "cenas":[
  {"dur":2,"forma":"lampada","texto":"Uma ideia por dia","destaque":"ideia","entrada":"escala"},
  {"dur":2,"forma":{"tipo":"celular","imagem":"tela.png","tam":0.36},"passagem":"mergulho"},
  {"dur":2.5,"forma":{"tipo":"moeda","dentro":"R$ #"},"ate":1500,"passagem":"salto","texto":"no primeiro mês"}]}
```
- **forma.tipo**: circulo quadrado pilula cartao celular tela estrela coracao raio balao casa play seta check x mais gota nuvem lampada alvo moeda engrenagem camera cadeado sacola grafico relogio pessoa envelope foguete ponto linha. Outra: `"caminho":"M..."` (qualquer path SVG, inclusive o logo). Mais: `cor` `x` `y` (0 a 1) `tam` `giro` `imagem` `dentro` (texto ou emoji; `#` recebe a contagem `de`→`ate`).
- **passagem**: direto giro gota mola esticar virar estilhaco enxame mergulho salto fatias eco encolher onda rolar redemoinho. Sem informar, alterna sozinho. Não repita no mesmo vídeo curto.
- **entrada** do texto: subir maquina escala mascara onda desfoque girar palavra.
- **marca**: `traco` > 0 desenha só contorno; `volume:false` deixa chapado; `fonteArquivo` usa .ttf da pasta; `tintaClaro`/`tintaEscuro` são as cores do texto em fundo claro/escuro.
- `palavras` liga a legenda; nesse caso use `texto` só em 2 ou 3 cenas de impacto.

## Cuidados
Cena mínima 1,2 s. Contraste entre forma e fundo. Para algo que o motor não faz, copie `motor/motion.js` e o html para a pasta do projeto e edite a cópia, mantendo `window.pronto`, `window.duracao` e `window.quadro(t)` determinístico (nada de Date, Math.random ou setTimeout).

## Vlog ou gravação com motion
Corte a fala com `corte-fala`, renderize o motion para os trechos sem rosto e una com ffmpeg `overlay` ou `concat`.
