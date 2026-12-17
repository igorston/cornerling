# CLAUDE.md

**Cornerling** (antes WorkCompanion): bichinho virtual em PixiJS 8 + Svelte 5 + TypeScript, entregue como um único HTML, no GitHub Pages e por `file://`. O dragão é o primeiro pet; outros virão, um por vez na janelinha.

## Regras do projeto

- **Sem rede e sem arquivo externo** no resultado. `scripts/finish-build.mjs` e os testes e2e conferem.
- **Não pode distrair:** sem som, sem tela piscando, sem notificação. Pausas longas entre ações.
- **Ele não fala.** Nada de balões ou frases dele na tela; tudo é expressão e animação. Os textos `did`, `events` e `mood` são a interface narrando para leitores de tela.
- **Todo dragão é imortal.** Adulto é o último estágio; ele parte, não morre. Ele bota o ovo sozinho ("o pai", nunca "os pais").
- **Só normal e fogo cospem fogo**, assam e acendem a fogueira.
- **Nada importante acontece escondido:** o ovo só abre, e o adulto só parte, com um clique do usuário.
- **Nada salta:** troca de ação passa por `leave()`/`finish()`, nunca por `begin()` direto no meio de outra. Os testes conferem a continuidade de posição.
- **Moeda no chão vem antes de qualquer pedido.**
- **`src/core/` não importa Pixi nem toca no navegador**; `src/data/` só importa tipos.
- Números de ajuste ficam em `src/data/balance.ts`. Textos em pt-BR ficam em `src/data/strings.ts`.
- **A `main` publica o site** (`.github/workflows/pages.yml`). Trabalho em andamento fica em outra branch. O repositório é público: nada pessoal em código, commits ou imagens.
- **As chaves `work-companion` do `localStorage` não mudam**, para ninguém perder o pet.
- Nada licenciado em código, arte ou prompts.
- Depois de mudar código ou `assets/`, rode `npm run build`: o usuário abre o `Cornerling.html`.

## Arquitetura

| Arquivo | Conteúdo |
|---|---|
| `src/core/pet.ts` | Ações e entidades. Cada ação é um caso em `run()`, com etapas (`step`) |
| `src/core/requests.ts` | Paciência e barra estragada |
| `src/core/mood.ts` | Humor e a pose de cada um |
| `src/core/life.ts` | Idade, ovo, herança, álbum |
| `src/core/save.ts` | Duas cópias com verificação e trava entre abas |
| `src/data/traits.ts` | Elementos, temperamentos e medidas de cada idade |
| `src/art/dragon.ts`, `draw.ts`, `px.ts` | Desenho por código, na paleta de 16 cores. Roda também no Node |
| `src/art/manifest.ts` | Lista de artes: tamanho, apoio, prompt |
| `src/art/Rig.ts` | Dragão em peças: poses, expressões, enfeites |
| `src/art/Scene.ts` | Cenário, hora, clima, partículas, escala |
| `src/window/pip.ts` | Janelinha e laço |
| `src/ui/` | Barra, lista suspensa do menu, lojinha, álbum, ajustes. `state.svelte.ts` é a ponte com o jogo |

Pontos que não são óbvios:

- **O laço usa o `requestAnimationFrame` e o `setTimeout` da janelinha** (`Loop`). Os da aba de origem param ou atrasam quando ela é minimizada; por isso, não use os globais nem o ticker do Pixi.
- **O palco inteiro muda de documento** (canvas e interface). Os estilos são copiados para a janelinha, então CSS novo precisa estar em uma tag `<style>`. Use `ownerDocument`, não `document`, em código de interface.
- **Erros no laço aparecem na janelinha**, não na aba. O teste e2e escuta as duas.
- **`pet.now` é o relógio do dragão** e nunca anda para trás. `sync()` o acerta pelo do computador e chama `away()` quando há um buraco de mais de 1 minuto.
- **Acontecimentos** (crescer, botar ovo, despedida) entram em `must` e esperam a ação atual acabar.
- **Campo novo no Pet** precisa entrar em `SIMPLE` ou `SAVED` (fim de `pet.ts`) para ser salvo.
- **As cores do elemento são trocadas na textura** (`tex(id, elemento)`), então a arte existe só na cor normal.
- **Não mude `ui` dentro de eventos de foco** sem `queueMicrotask`: eles disparam quando o Svelte remove um painel.
- A cena é desenhada em cerca de 100 px de altura e ampliada por CSS em múltiplos inteiros de pixel da tela. `pet.y` é a altura acima do chão; na tela, o y do Pixi é negativo.

## Como fazer

- **Nova ação:** nome em `ACTS`, caso em `run()`, peso em `decide()`, pose em `Rig.ts`, teste em `tests/pet.test.ts`.
- **Novo enfeite:** `src/core/shop.ts`, desenho em `item()` de `draw.ts`, `manifest.ts` e nome em `strings.ts`.
- **Nova biblioteca de produção:** rode `node scripts/third-party.mjs`.
- **Imagens do README:** `npx tsx scripts/readme-art.ts`. Poses lado a lado, para achar peça desalinhada: `node scripts/poses.mjs saida.png`.
- **Nova arte:** entrada em `manifest.ts`, desenho, `npm run art:kit`. Para ver tudo: `npx tsx scripts/sheet.ts saida.png`.

Com `?debug=1`, `window.__pet`, `__scene`, `__ui` e `__speed(n)` ficam disponíveis; `&speed=60` acelera o tempo. Cuidado: usa o mesmo salvamento do uso normal.
