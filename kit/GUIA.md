# Regras comuns às skills de vídeo

`KIT` = `~/.claude/video-kit`. Use caminhos absolutos e entre aspas. No Windows, chame `node "C:/Users/<usuário>/.claude/video-kit/arquivo.mjs"`.

1. **Marca.** Leia `KIT/marca.json` se existir. Se não existir e o vídeo for da marca da pessoa, pergunte de uma vez só: cores (hex), fonte, tom de voz e @. Grave `{"cores":[],"fundos":[],"fonte":"","tom":"","perfil":""}`. Se ela não quiser definir, siga com uma paleta sua e diga qual foi.
2. **Pasta.** Trabalhe em `videos/<assunto>/` dentro da pasta atual. Nunca sobrescreva material original.
3. **Fatos.** Não invente número, depoimento, preço ou nome. Falta dado: pergunte ou escreva sem ele.
4. **Quadros antes do vídeo.** Gere a folha de contato (`--folha`), abra com Read e corrija antes do render completo. Olhe também o meio das passagens.
5. **Confira o final.** `node KIT/folha.mjs saida.mp4 folha.png --n 16`, abra a imagem, e confirme duração e volume com ffprobe/ebur128. Você não ouve: diga o que foi medido e peça para a pessoa escutar.
6. **Ajuste localizado.** Pedido de mudança altera só o trecho citado do JSON.
7. **Tempo.** Renders acima de 2 minutos vão em segundo plano.
8. **Direitos.** Música e gravação de terceiros: avise que publicar depende de licença. Não clone nem imite voz de pessoa real sem autorização dela.
9. Algo faltando? `node KIT/instalar.mjs --so-conferir`.

## Peças úteis em qualquer skill
- Narração: `node KIT/voz.mjs --arquivo texto.txt voz.wav --ritmo 1.05`. Números e siglas por extenso. **Para o vídeo final use voz expressiva:** `--voz gemini:Leda` (também Aoede, Sulafat, Laomedeia, Kore; exige `GEMINI_API_KEY`, envia o texto ao Google e no plano grátis ele pode ser usado para melhorar produtos: não mande dado sigiloso) ou `--voz natural` (local, minutos por reel, `--estilo` descreve a pessoa). `faber` `dora` `alex` `santa` soam robóticas: só rascunho. Escreva a fala como se fala ("esse", "pra", "só"), com frases curtas e pontuação. Nunca grave a chave em arquivo. Pergunte a preferência na primeira vez e guarde em `marca.json` (`voz`). Se a pessoa tiver gravação própria, prefira a dela.
- Palavras com tempo: `node KIT/transcrever.mjs voz.wav palavras.json`. Corrija a grafia de nomes no JSON; os tempos ficam.
- Trilha original: `node KIT/musica.mjs trilha.wav --estilo cinema|house|pop|lofi|trap|phonk|funk|slowed --dur 30 --tom Am --semente 2`. Devolve `batida` e `drops`, úteis para sincronizar.
- Sons gravados: `node KIT/biblioteca.mjs buscar "porta madeira"` (3.753 sons CC0; `resumo` lista as categorias).
- Som final: skill `som-video`.
- Licenças de tudo: `KIT/LICENCAS.md`. Trabalho pago ou para cliente: consulte antes.

## Roteiro curto que funciona
Gancho nos 2 primeiros segundos (resultado, contraste ou pergunta concreta), uma ideia por cena, prova antes da promessa, um único pedido no fim. Fala em torno de 2,5 palavras por segundo. Leia em voz alta: se soa como anúncio genérico, reescreva com um detalhe que só essa pessoa teria.
