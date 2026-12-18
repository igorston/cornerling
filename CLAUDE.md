# CLAUDE.md

**Cornerling** (antes WorkCompanion): bichinho virtual em PixiJS 8 + Svelte 5 + TypeScript, entregue como um único HTML, no GitHub Pages e por `file://`. O dragão é o primeiro pet; outros virão, um por vez na janelinha.

## Regras do projeto

- **Sem rede de fábrica e sem arquivo externo** no resultado. A única exceção é o tempo da cidade, que a pessoa liga em Ajustes. Mudou o que ele envia? Atualize `docs/seguranca.md`. `scripts/finish-build.mjs` e os testes e2e conferem.
- **Não pode distrair:** sem som, sem tela piscando, sem notificação. Pausas longas entre ações.
- **Ele não fala.** Nada de balões ou frases dele na tela; tudo é expressão e animação. Os textos `did`, `events` e `mood` são a interface narrando para leitores de tela.
- **Todo dragão é imortal.** Adulto é o último estágio; ele parte, não morre. Ele bota o ovo sozinho ("o pai", nunca "os pais").
- **Ninguém fica sem a sua versão:** cada elemento tem sopro (`breath`), poder do clima (`power`), o que faz ao anoitecer (`night`), comida (`meal`) e uma reação a cada um dos nove climas (`feels`). Os campos são obrigatórios de propósito; não os torne opcionais.
- **Sopro e clima são separados.** O sopro é sempre para a frente, deixa uma marca no chão e não mexe no tempo. O clima muda só pelo ritual das asas (`ritual`). Normal, fogo e trovão acendem a fogueira direto na lenha; não complique com nuvem.
- **Clima detestado provoca o poder**, mas só alivia por uns 3 minutos, com pelo menos 2 horas entre rituais (`powerAgain`). Clima ruim nunca conta como falta de cuidado. Na chuva, o de fogo fica sem chama (`doused`).
- **Sopro:** as regras só dizem para onde (`pet.blow(aim, alvo)`: frente, chão ou barra; vale para aquele passo). A cena pergunta a boca à montagem (`Rig.mouth()`); nunca calcule a posição dela nas regras. O tamanho vem de `force`, na espécie.
- **O tempo do poder toma o lugar do de fora**, com céu, nuvens e paisagem próprios; não some os dois.
- **Raios:** quem decide quando é `Pet.strike()`, com intervalo mínimo (`boltAgain`). O brilho da cena não pode saltar: há um teste e2e que mede.
- **No foco, só fome e sede o tiram do livro**, e ele volta para o mesmo. Sono e diversão esperam; no foco sem hora para acabar (`end: 0`), o sono também vale. É o único modo de silêncio: não crie outro.
- **Nada fora de `src/species/` conhece o dragão.** Há um teste para isso.
- **Mexeu em `balance.ts`?** Rode `npm run balance`. Com 2 cuidados por dia, ele deve passar 60% do tempo bem e menos de 10% carente.
- **Nada importante acontece escondido:** o ovo só abre, e o adulto só parte, com um clique do usuário.
- **Nada de chão acontece no ar:** `begin()` pousa antes, venha o pedido de onde vier.
- **Comer e beber:** ele pega a comida e a leva à boca com as patas (`Scene.food`); só para beber a cabeça desce até o pote (`View.bite`). Nunca puxe a cabeça para trás, sobre o corpo.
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
| `src/main.ts` | Ponto de partida: liga o pet à cena, à interface, ao salvamento, ao tempo da cidade e ao teclado |
| `src/core/pet.ts` | Estado, pedidos, passagem do tempo, `decide()`, troca de ações e salvamento |
| `src/core/acts/` | Uma função por ação, por tema: `idle`, `care`, `scenes`, `weather`, `family`, `together` |
| `src/demo.ts` | `?demo`: escolhe elemento, idade e cena sem ler nem gravar o pet |
| `src/core/requests.ts` | Paciência e barra estragada |
| `src/core/mood.ts` | Humor, pose de cada um, e sinais de necessidade leve (`hintOf`) |
| `src/core/life.ts`, `visit.ts` | Idade, ovo, herança, álbum; visitas |
| `src/core/shop.ts` | Enfeites, casa, petiscos e tamanho do tesouro |
| `src/core/sky.ts` | Tempo imaginário, sorteado pela data |
| `src/core/save.ts` | Versão 3: um estado por espécie, duas cópias com verificação, trava entre abas |
| `src/data/calendar.ts` | Datas especiais da lojinha (Carnaval, Páscoa, Festa Junina, Dia das Crianças, Natal, Ano-Novo) |
| `src/data/cities.ts` | Cidades do tempo lá fora, com coordenada de uma casa decimal (cerca de 10 km) |
| `src/net/weather.ts` | **Único arquivo que acessa a rede**, e só com uma cidade escolhida |
| `src/species/species.ts` | O contrato de uma espécie |
| `src/species/dragon/` | `index.ts` (dados), `feels.ts` (reação de cada elemento aos nove climas), `parts.ts` e `art.ts` (desenho), `Rig.ts` (poses) |
| `src/species/{index,arts,rigs}.ts` | Registros: dados, arte (sem Pixi) e montagem (com Pixi) |
| `src/art/draw.ts`, `px.ts`, `manifest.ts` | Desenho por código do que é comum, paleta, lista de artes |
| `src/art/textures.ts` | Monta as texturas: usa o PNG de `assets/` quando existe, ou o desenho por código, e troca as cores de cada elemento |
| `src/art/Scene.ts` | Monta tudo: casa, pets, livro, partículas, escala |
| `src/art/Sky.ts` | Céu, nuvens, montanhas, chuva, neve, raios. Sol, lua, aurora e ar quente. Um `Look` por tempo, de fora ou trazido pelo poder |
| `src/art/Jet.ts` | O sopro de todos os elementos, a partir da boca, no tamanho de quem sopra |
| `src/window/pip.ts` | Janelinha e laço |
| `src/ui/` | Barra, lista do menu e telas. `state.svelte.ts` é a ponte com o jogo |
| `scripts/sim.ts` | Simulação de semanas de trabalho, usada por `npm run balance` e pelos testes |

Pontos que não são óbvios:

- **O laço usa o `requestAnimationFrame` e o `setTimeout` da janelinha** (`Loop`). Os da aba de origem param ou atrasam quando ela é minimizada; por isso, não use os globais nem o ticker do Pixi.
- **O palco inteiro muda de documento** (canvas e interface). Os estilos são copiados para a janelinha, então CSS novo precisa estar em uma tag `<style>`. Use `ownerDocument`, não `document`, em código de interface.
- **Erros no laço aparecem na janelinha**, não na aba. O teste e2e escuta as duas.
- **`pet.now` é o relógio do dragão** e nunca anda para trás. `sync()` o acerta pelo do computador e chama `away()` quando há um buraco de mais de 1 minuto.
- **Acontecimentos** (crescer, botar ovo, despedida) entram em `must` e esperam a ação atual acabar.
- **Campo novo no Pet** precisa entrar em `SIMPLE` ou `SAVED` (fim de `pet.ts`) para ser salvo.
- **As cores do elemento são trocadas na textura** (`tex(id, "especie:variacao")`), então a arte existe só na cor normal.
- **Não mude `ui` dentro de eventos de foco** sem `queueMicrotask`: eles disparam quando o Svelte remove um painel.
- A cena é desenhada em cerca de 100 px de altura e ampliada por CSS em múltiplos inteiros de pixel da tela. `pet.y` é a altura acima do chão; na tela, o y do Pixi é negativo.

## Como fazer

- **Nova ação:** função em `src/core/acts/`, registro em `acts/index.ts`, peso em `decide()`, pose em `Rig.ts`, teste. Se ele puder largá-la para atender você, entre em `CASUAL`.
- **Novo pet:** pasta em `src/species/`, com dados, arte e montagem, e uma linha em cada registro. A opção de trocar aparece sozinha em Ajustes.
- **Novo item da lojinha:** `src/core/shop.ts`, desenho em `item()`, `home()` ou `treat()` de `draw.ts`, `manifest.ts` e nome em `strings.ts`.
- **Nova biblioteca de produção:** rode `node scripts/third-party.mjs`.
- **Imagens do README:** `npx tsx scripts/readme-art.ts`. Poses lado a lado, para achar peça desalinhada: `node scripts/poses.mjs saida.png`. Batida de asa, quadro a quadro: `node scripts/flight.mjs saida.png`.
- **Asas:** cinco formas em `parts.ts` (`fold`, em repouso sobre as costas; `wrap`, enrolada no corpo; `half`, `up` e `down`, no voo). Parado, nunca penduradas para baixo.
- **Nova arte:** entrada em `manifest.ts`, desenho, `npm run art:kit`. Para ver tudo: `npx tsx scripts/sheet.ts saida.png`.

Com `?debug=1`, `window.__pet`, `__scene`, `__ui` e `__speed(n)` ficam disponíveis; `&speed=60` acelera o tempo. Cuidado: usa o mesmo salvamento do uso normal.
