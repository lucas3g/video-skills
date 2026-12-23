# Skills de vídeo para o Claude Code

Sete skills que criam e editam vídeo conversando em português, rodando no seu computador.

| Skill | O que faz |
|---|---|
| `filme-particulas` | filme de pontos de luz: texto, número, foto, globo, gráfico, drones |
| `comercial-3d` | produto modelado e filmado no Blender, mais o arquivo GLB |
| `reel-motion` | reel em motion, uma forma vira a outra, com voz e legenda |
| `corte-fala` | tira silêncio, erro e tomada repetida; legenda e som |
| `copiar-estilo` | mede uma referência e monta o seu vídeo no mesmo ritmo e cor |
| `som-video` | efeitos no instante certo, trilha e volume |
| `remix-audio` | remix de música ou fala, com canais separados |

## Instalar

Requisitos: Node 22+, Python 3.10+, Google Chrome e ffmpeg completo (no Windows: `winget install Gyan.FFmpeg`).

```
gh repo clone lucas3g/video-skills
cd video-skills
node instalar.mjs
```

Ou peça ao Claude: "clone lucas3g/video-skills e rode o instalador".

**Outra conta no mesmo computador:** o kit é compartilhado, só faltam as skills.

```
node instalar.mjs --listar
node instalar.mjs --so-skills --destino "PASTA DA CONTA"
```

A primeira instalação baixa cerca de 4,5 GB e ocupa perto de 2,5 GB. `--sem-blender` e `--sem-biblioteca` reduzem; `--voz-natural` acrescenta a voz local expressiva. Fora do Windows, instale o Blender manualmente.

## Voz do Gemini (opcional)

Crie uma chave em https://aistudio.google.com/apikey e defina a variável `GEMINI_API_KEY`. No PowerShell:

```
[Environment]::SetEnvironmentVariable('GEMINI_API_KEY','SUA_CHAVE','User')
```

Nunca coloque a chave neste repositório.

## Atualizar

`git pull` e `node instalar.mjs --so-skills`. Licenças do que é baixado: `kit/LICENCAS.md`.
