---
name: copiar-estilo
description: Mede cortes, zoom, cor, ritmo e volume de um vídeo de referência e monta as gravações da pessoa com a mesma edição. Use quando pedirem para editar igual a este vídeo, copiar ou clonar um estilo de edição, seguir uma referência.
---
# Copiar estilo de edição
Leia antes `~/.claude/video-kit/GUIA.md`. Copia-se a gramática (ritmo, movimento, cor), não o conteúdo: nada de reaproveitar imagens, marca ou voz do original. A referência deve ser um arquivo local fornecido pela pessoa.

## Passos
1. `node KIT/estilo.mjs medir ref.mp4 receita.json` e `node KIT/folha.mjs ref.mp4 ref.png --n 20`. Abra a folha.
2. Descreva o que os números não dizem: tipo de plano em cada corte (aberto, detalhe, rosto), direção do movimento, legenda (posição, tamanho, cor, fonte), textos, grão, velocidade alterada, transições que não são corte seco. Planos com `certeza` abaixo de 0.55 não tiveram o movimento medido: olhe os quadros e preencha `zoom`, `dx`, `dy`.
3. `node KIT/estilo.mjs planejar receita.json montagem.json clipe1.mp4 clipe2.mp4 ...`
4. **Escolha os momentos.** O planejamento automático só distribui os clipes. Gere folha de cada clipe e troque `clipe` e `inicio` para casar tipo de plano, com o ápice da ação dentro do trecho.
5. `node KIT/estilo.mjs montar montagem.json mudo.mp4 --audio musica.mp3 --cor 0.8` (`--cor` 0 a 1: força da cor; pele estranha, use 0.4).
6. `node KIT/estilo.mjs conferir receita.json mudo.mp4`: todos os cortes devem cair no mesmo quadro (±1). Cor e contraste próximos, não idênticos.
7. Legenda no estilo observado: `legenda.mjs` gera o .ass; efeitos com `som-video`. Grão: filtro `noise=alls=8:allf=t`.

Com outra música, alinhe pelo andamento: `node KIT/audio.mjs musica.mp3`; se `cortesNaBatida` da referência for alto, ajuste `dur` dos planos para múltiplos da batida nova.
Relate o resultado do conferir com os números, inclusive o que não bateu.
