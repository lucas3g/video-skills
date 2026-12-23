---
name: remix-audio
description: Transforma música, áudio de WhatsApp, fala ou barulho em remix funk, phonk, trap, house, lofi, pop, cinema ou slowed, separando a voz e entregando wav, mp3 e canais separados. Use quando pedirem remix, beat, versão funk ou phonk, slowed, separar voz de música ou fazer trilha.
---
# Remix
Leia antes `~/.claude/video-kit/GUIA.md`.

## Passos
1. `node KIT/audio.mjs entrada.mp3` mostra andamento, tom provável e confiança. O tom pode sair como o relativo (Am/C), que usa as mesmas notas e não atrapalha o remix. Se soar desafinado, veja `tons`. Se a pessoa souber o tom, use o dela.
2. `node KIT/remix.mjs entrada.mp3 pasta --estilo funk [--bpm 130] [--tom Am] [--modo musica|fala] [--max 75] [--semente 2] [--grito 0.5-1.4] [--separador limpo]`
   - `modo musica` estica a voz para o andamento novo; `fala` encaixa cada frase na cabeça do tempo sem esticar.
   - `--grito` escolhe o pedaço (segundos do áudio original) picotado na subida. Transcreva e escolha a palavra mais marcante; não deixe no automático quando houver fala clara.
   - Aviso de deformação: aproxime `--bpm` do original ou escolha outro estilo.
   - Só desacelerar com reverb: `--estilo slowed --puro`.
3. Saída: `remix.wav`, `remix.mp3`, `remix.json` (batida, drops, seções) e `canais/` (voz, bateria, baixo, harmonia, melodia, efeitos, voz-original, base-original).
   - `--separador limpo` usa modelo com licença MIT (trabalho comercial); separa um pouco pior que o padrão, cuja licença não foi declarada.
   - Piano, caixa, palma, pratos, congas e sino de vaca são gravados; 808, baixo e bumbo são sintetizados.
4. Ajuste de volume entre canais: remisture com ffmpeg `amix` a partir de `canais/` em vez de refazer tudo.

Estilos e bpm padrão: funk 130, phonk 140, trap 142, house 124, pop 112, cinema 100, lofi 80, slowed 76.

## Vídeo na batida
Use `batida` e `drops` do remix.json: cortes em múltiplos da batida (4 na intro, 2 na subida, 1 no drop) numa montagem no formato da skill `copiar-estilo`, ou `batida` no roteiro de `reel-motion`/`filme-particulas`.

Você não escuta o resultado: diga isso, informe tom e andamento usados e peça retorno. Se a voz soar fora do tom, gere com a segunda e a terceira opção de `tons`. Só separar a voz: pegue `canais/voz-original.wav` e `base-original.wav`. Remix de música alheia: publicar exige autorização do dono.
