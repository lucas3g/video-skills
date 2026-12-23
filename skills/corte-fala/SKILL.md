---
name: corte-fala
description: Edita gravação de pessoa falando, tira silêncio, engasgo e tomada repetida, põe legenda palavra por palavra, zoom nos cortes e trata o som. Use quando pedirem para cortar vídeo, tirar erros ou silêncios, legendar, editar gravação, podcast ou vídeo falado.
---
# Corte automático de fala
Leia antes `~/.claude/video-kit/GUIA.md`.

## Passos
1. `node KIT/cortar.mjs analisar gravacao.mp4 plano.json --lang pt`
2. **Leia a lista inteira como editor.** O script só marca o óbvio. Decida você:
   - entre tomadas da mesma frase, fica a mais completa e fluida, em geral a última; confira se não perdeu informação que só a anterior tinha;
   - tire recomeços, conversa com a câmera ("corta", "de novo"), frases sem conclusão e digressão;
   - o texto que sobra precisa fazer sentido lido de ponta a ponta. Se houver roteiro, compare.
   - Edite no JSON `manter` do trecho e `fora: "motivo"` em palavras soltas. Corrija a grafia em `p` (vai para a legenda).
3. `node KIT/cortar.mjs montar plano.json final.mp4 --cor "#FFD400"`
   Opções: `--formato 9:16` (recorte vertical) `--centro 0.5` (posição horizontal do recorte, 0 esquerda a 1 direita: olhe a folha do original e centralize o rosto) `--zoom 1.08` (1 desliga) `--legenda nao` `--fonte` `--max 3` (palavras por vez) `--y 0.72` `--modo bloco` `--caixa` `--folga 0.07` `--respiro 0.3` (pausa preservada; suba para 0.5 em fala emotiva).
4. `node KIT/cortar.mjs conferir plano.json final.mp4`: abaixo de 95% leia o que foi ouvido e ache a palavra comida; aumente `--folga` ou ajuste `i`/`f` da palavra.
5. Folha de contato: legenda não cobre boca nem texto da tela.

Entregue dizendo duração antes e depois e o que foi retirado além de silêncio. `final.mp4.palavras.json` e `final.mp4.cortes.json` servem para a skill `som-video`.

## Limites
Uma câmera e um arquivo por vez (junte antes com concat). Mais de uma pessoa falando junto exige revisão manual do plano.
