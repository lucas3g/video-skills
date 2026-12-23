---
name: filme-particulas
description: Cria filme épico feito de pontos de luz que viram texto, número, foto, gráfico, globo, túnel e show de drones, com narração, legenda e trilha. Use quando pedirem filme épico, vídeo de partículas, pontos de luz, show de drones, retrospectiva ou contar a história de uma empresa ou pessoa em vídeo.
---
# Filme de partículas
Leia antes `~/.claude/video-kit/GUIA.md`.

## Passos
1. Levante a história: começo, virada, números reais, onde chegou. Escreva 8 a 12 cenas para 30 s.
2. Com narração: gere `voz.wav`, transcreva, e ajuste `inicio` de cada cena para ~0,4 s antes da palavra-chave.
3. Escreva `roteiro.json` e confira: `node KIT/render.mjs KIT/motor/particulas.html --dados roteiro.json --folha folha.png --n 16`
4. Trilha `cinema` com a duração do filme; copie `batida` para o roteiro.
5. Render: mesmo comando com `--out mudo.mp4 [--audio voz.wav]`. Depois `node KIT/sonorizar.mjs sugerir mudo.mp4 som.json --roteiro roteiro.json`, coloque a `trilha` e aplique.

## roteiro.json
```json
{"formato":[1080,1920],"fps":30,"pontos":120000,"cores":["#5aa9ff","#ffffff","#ff9d5c"],"fundo":"#03040a","batida":0.6,
 "palavras":[],
 "cenas":[
  {"tipo":"galaxia","dur":2.5,"legenda":"Tudo começou em 2019"},
  {"tipo":"texto","valor":"UMA\nIDEIA","dur":2.5,"transicao":"girar","camera":"aproximar"},
  {"tipo":"numero","antes":"+","ate":12500,"depois":"","dur":3,"transicao":"colapsar","legenda":"clientes"}]}
```
- **tipo**: `texto` `numero` (de, ate, casas, antes, depois) `imagem` (arquivo; `silhueta:true` para logo com transparência) `svg` (caminho, caixa, traco) `globo` `galaxia` `poeira` `tunel` `barras` e `linha` (valores) `anel` `coracao` `drones` (valor, ou caminho svg; `drones`: quantidade)
- **transicao** (como chega na cena): `fluir` `girar` `explodir` `cair` `colapsar`; `trans` = segundos (padrão 1.3)
- **camera**: `deriva` `aproximar` `afastar` `orbita` `lateral` `parada`
- Por cena: `cores` `brilho` `ponto` `tam` `legenda` `fundo` (foto ou mp4 h264 ao fundo, `fundoForca` 0 a 1, `fundoInicio` s). Gerais: `halo` `brilho` `pontos` (até 200000) `legendaTopo` `fonte`
- `palavras` (saída da transcrição) liga a legenda palavra por palavra e desliga as legendas fixas.
- Caminhos de arquivo são relativos à pasta do roteiro.

## Cuidados
Texto curto, até 3 palavras por linha. Cada cena precisa de `trans` + 1 s para ser lida. Fotos com fundo escuro e assunto claro funcionam melhor. Não repita a mesma transição em sequência. Em quadro claro demais, baixe `brilho`; em borrado, baixe `halo`.
