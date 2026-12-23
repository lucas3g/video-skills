---
name: som-video
description: Faz o desenho de som de um vídeo, coloca efeitos no instante exato de cortes e movimentos, trilha que abaixa sob a voz e volume final padronizado. Use quando pedirem para pôr som, efeitos sonoros, sonoplastia, sound design ou trilha num vídeo.
---
# Som para vídeo
Leia antes `~/.claude/video-kit/GUIA.md`.

## Passos
1. `node KIT/sonorizar.mjs sugerir video.mp4 som.json` (com `--roteiro roteiro.json` se o vídeo veio de `reel-motion` ou `filme-particulas`: usa os tempos exatos).
2. Gere a folha de contato nos tempos sugeridos (`folha.mjs video.mp4 f.png --t 1.2,3.4`) e **troque cada som pelo que a imagem mostra**. Apague os que não têm motivo.
3. Trilha: arquivo da pessoa ou `musica.mjs`. Ponha o caminho em `trilha`.
4. `node KIT/sonorizar.mjs aplicar som.json final.mp4`. Não altera a imagem.

`{"t":2.4,"som":"impacto","ganho":-9,"semente":3}` : `t` é o instante do pico do som, já compensado. `semente` muda a variação. `"arquivo":"x.wav"` usa som próprio e `"biblioteca":"efeitos/...ogg"` um som gravado; os dois são normalizados e alinhados pelo ataque (`pico:false` desliga) e aceitam `dur` para cortar. Gerais: `trilhaGanho` (dB) `voz` (false descarta o áudio original) `alvo` (LUFS, padrão -14).

## Sons
passagem passagem-curta passagem-grave vento impacto trovao batida pop bolha clique tique teclado camera sino brilho subida descida grave falha choque sucesso erro papel fita. Ouvir todos: `node KIT/sons.mjs biblioteca pasta --var 6`. São sintetizados por código, livres para uso.

**Gravados (3.753, CC0):** `node KIT/biblioteca.mjs buscar "vidro quebrar" --n 15`. Prefira os gravados para objeto real na tela (porta, passo, moeda, vidro, água, papel) e os sintetizados para movimento de câmera e transição. Leia o nome e a duração antes de escolher.

## Critério
- Corte seco pede clique ou passagem curta e baixa; objeto que surge, pop; revelação, `subida` com pico no corte + `impacto` + `grave`; número final, `sucesso`; tela de app, `clique`/`teclado`.
- Nem todo corte leva som: 1 a cada 2 basta em vídeo falado. Não repita a mesma semente seguida.
- Com fala: efeitos entre -18 e -14 dB e `trilhaGanho` em -12. Sem fala: -12 a -6.
- Silêncio de 0,3 s antes do impacto principal vale mais que outro efeito.
- Resultado esperado: -14 LUFS (±1), pico abaixo de -1 dB. O comando mostra os dois.
