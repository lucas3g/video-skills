---
name: comercial-3d
description: Modela, ilumina e filma um produto em 3D no Blender e entrega o comercial em vídeo e o arquivo GLB. Use quando pedirem vídeo 3D de produto, comercial de perfume, lata, embalagem, celular, vista explodida, raio X, render de produto ou modelo 3D para site.
---
# Comercial de produto em 3D
Leia antes `~/.claude/video-kit/GUIA.md`.

## Passos
1. Peça fotos (frente, lado, topo), medidas e o rótulo em PNG. Meça proporções nas fotos: 1 unidade ≈ a largura do produto, produto com 1 a 2 unidades de altura.
2. Escreva `cena.json`. Comece pelo modelo pronto mais próximo ou descreva em `pecas`.
3. `node KIT/produto.mjs folha cena.json folha.png` (3 quadros por tomada). Compare com as fotos lado a lado e corrija silhueta, depois material, depois luz.
4. `node KIT/produto.mjs video cena.json mudo.mp4` em segundo plano. O padrão `cycles` tem vidro real e leva perto de 4 s por quadro em 1080x1920 numa RX 6750 XT (10 s de vídeo ≈ 20 min; com `fps: 24`, 16 min). `"qualidade":"maxima"` leva cerca de 3 vezes mais e quase não muda a imagem; `"motor":"eevee"` é rascunho, perto de 2 s por quadro. Avise o tempo antes.
5. Som pela skill `som-video`. Se quiserem: `node KIT/produto.mjs glb cena.json produto.glb`.

## cena.json
```json
{"formato":[1080,1920],"fps":30,"estudio":"escuro",
 "produtos":[{"modelo":"perfume","texto":"AURORA","cor":"#e8a24a"},
  {"nome":"copo","pecas":[
   {"nome":"corpo","forma":"perfil","pontos":[[0,0],[0.3,0],[0.42,1.1],[0.4,1.1],[0.28,0.04],[0,0.04]],"curva":0.02,"material":"vidro"},
   {"nome":"tampa","forma":"cilindro","raio":0.44,"altura":0.08,"pos":[0,0,1.1],"material":{"tipo":"plastico","cor":"#111111"},"explode":[0,0,0.6]}]}],
 "tomadas":[{"camera":"macro","foco":0,"dur":2},{"camera":"orbita","dur":3},{"camera":"explodir","foco":0,"dur":3},{"camera":"aproximar","foco":0,"dur":2}]}
```
- **modelo**: `perfume` (texto, cor, metal, tampa, corTexto) `lata` (cor, rotulo, texto, gotas) `pote` (material, tampa, texto) `celular` (material, tela). Aceita `pecas` extras.
- **forma**: `perfil` (pontos [raio, altura] de baixo para cima, gira no eixo: garrafas, copos, lentes, potes) `cilindro` (raio, altura) `caixa` (medidas) `esfera` (raio) `anel` (raio, espessura) `placa` (medidas; recebe imagem) `texto` (valor, tam, fonte .ttf, `envolve`: raio) `arquivo` (glb, obj, stl; escala). Comuns: `pos` `giro` (graus) `curva` `gotas` `explode` (deslocamento na vista explodida). Frente = -Y, altura = Z.
- **material**: nome ou `{"tipo","cor","rugosidade","imagem"}`. Vidros: vidro vidro-fosco vidro-ambar vidro-fume cristal liquido agua. Metais: aluminio cromo ouro ouro-rosa cobre aco titanio metal-preto. Outros: plastico plastico-brilho borracha silicone ceramica porcelana madeira madeira-escura couro tecido papel papelao marmore pedra tinta-carro perolado cera tela-ligada luz.
- **estudio**: `escuro` `claro` `neon` `por-do-sol`; ajuste com `luz` `clarao` `fundo` `exposicao`.
- **camera**: `orbita` `aproximar` `afastar` `macro` `topo` `giro` `explodir` (`montar:true` faz o inverso) `subir` `lateral` `parada`. Por tomada: `foco` (índice do produto; esconde os demais, `todos:true` mantém) `angulo` `altura` `distancia` `lente` `abertura` `raiox:true`.

## Cuidados
Líquido precisa ser peça própria, um pouco menor que o frasco. Peças não podem ocupar o mesmo plano (pisca): afaste 0.002. Vidro pede estúdio escuro. Não diga que o modelo é fiel se faltaram fotos: liste o que foi suposto.
