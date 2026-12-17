# Kit de artes do Cornerling

Para gerar em casa, na sua placa de vídeo, as imagens que o jogo usa no lugar dos desenhos feitos por código.
Sem as imagens, o jogo funciona igual. Dá para trocar uma por vez.

Cada espécie tem a própria pasta. O dragão tem três idades: `dragon/baby`, `dragon/teen` e `dragon/adult`. Gere tudo na cor verde do dragão normal: o jogo troca as cores para os outros elementos.

| Arquivo | Para quê |
|---|---|
| `STYLE.md` | Estilo, configurações e o que conferir. Leia primeiro |
| `prompts.json`, `prompts.md` | A lista de artes, para o script e para ler. Gerados por `npm run art:kit` |
| `base/` | Contornos e máscaras que a IA segue. Gerados junto |
| `palette.json` | As 16 cores |
| `comfyui-workflow-api.json` | O fluxo do ComfyUI (SDXL) |
| `generate.py` | Gera, dá o acabamento em pixel art e salva com o nome certo |
| `seeds.json` | Sementes escolhidas, somadas à padrão. Exemplo: `{"dragon/baby/wing": 2}` |

## Com o ComfyUI

1. **No trabalho:** leve a pasta do projeto (sem `node_modules`) para casa. Se mudou `src/art/`, rode antes `npm run art:kit`.
2. **Em casa**, com o ComfyUI aberto, um modelo SDXL e o ControlNet [xinsir/controlnet-scribble-sdxl-1.0](https://huggingface.co/xinsir/controlnet-scribble-sdxl-1.0) em `models/controlnet/controlnet_scribble_sdxl_xinsir.safetensors` (o mesmo do ScottYard):
   ```
   python generate.py --name dragon/baby      # o filhote; a cabeça sai antes das expressões
   python generate.py --name dragon/teen
   python generate.py --name dragon/adult
   python generate.py --skip-existing         # o resto
   ```
3. Olhe cada imagem em `assets/`. Para refazer uma: `python generate.py --name dragon/baby/wing --seed-offset 1`. Anote a semente boa em `seeds.json`.
4. **De volta ao trabalho:** copie `assets/`, rode `npm run assets:check` e `npm run build`, e abra o `Cornerling.html`.

Para voltar ao desenho por código, apague o PNG e rode `npm run build`.

Opções: `--only dragon|item|home|treat|thing|fx|icon|bg`, `--checkpoint nome.safetensors`, `--strength 0.7` (quanto o rosto muda nas expressões), `--tolerance 60` (se o recorte do fundo comer o desenho) e `--out pasta`.

## Com outra IA

1. Copie o prompt de `prompts.md`. Se a ferramenta aceitar imagem de referência, envie também o contorno de `base/`.
2. Salve com o mesmo nome em uma pasta sua, por exemplo `minhas/dragon/baby/head.png`. Fundo liso ou transparente.
3. Rode `python generate.py --finish minhas`. Ele recorta o fundo, encaixa no tamanho, aplica a paleta e salva em `assets/`.

Precisa de Python com Pillow (`pip install pillow`).
