# CLAUDE.md

**Cornerling** (antes WorkCompanion): bichinho virtual em PixiJS 8 + Svelte 5 + TypeScript, entregue como um único HTML, no GitHub Pages e por `file://`. Há dois pets, o dragão e a capivara, um por vez na janelinha; outros podem vir.

## Regras do projeto

- **Sem rede de fábrica e sem arquivo externo** no resultado. A única exceção é o tempo da cidade, que a pessoa liga em Opções. Mudou o que ele envia? Atualize `docs/seguranca.md`. `scripts/finish-build.mjs` e os testes e2e conferem.
- **Não pode distrair:** sem som, sem tela piscando, sem notificação. Pausas longas entre ações.
- **Ele não fala.** Nada de balões ou frases dele na tela; tudo é expressão e animação. Os textos `did`, `events` e `mood` são a interface narrando para leitores de tela.
- **Todo pet é imortal.** Adulto é o último estágio; ele parte, não morre. O dragão bota o ovo sozinho ("o pai", nunca "os pais") e não tem sexo; a capivara tem sexo e precisa de par (`family: 'pair'`).
- **Modo de vida, em Opções, para todas as espécies:** "Ciclos" (deixa filhote e parte) ou "Para sempre" (`pet.forever`: fica adulto e nunca parte). Ligar o "para sempre" desfaz um ovo ou ninho em andamento. Vem das preferências, não do pet salvo.
- **Casal:** só com o pet adulto, na idade do ovo e nos ciclos chega uma pretendente de fora, do sexo oposto (`suitor`). Ela espera o clique; não há casal sem ele. Quem gesta é a fêmea: se for a parceira, ela fica no ninho (`egg.mate`, salva junto) até o parto. O filhote nasce com um clique e os dois partem juntos.
- **Ninguém fica sem a sua versão:** cada variação tem sopro (`breath`), poder do clima (`power`), o que faz ao anoitecer (`night`), comida (`meal`) e uma reação a cada um dos nove climas (`feels`). Os campos são obrigatórios de propósito; não os torne opcionais. Quem não tem a habilidade declara `null` (a capivara não sopra, não muda o tempo e não acende nada), e o núcleo pergunta antes de usar. `feels` nunca é nulo.
- **A espécie diz como vive:** `moves` (voa ou só anda), `family` (ovo ou par), `diet` (caça ou pasta), `holds` (segura a comida ou come do chão), `swims` (toma banho na lagoa ou só bebe na beira), `food`, `say` (textos próprios, que vencem os de `TXT`) e `places` (cartões-postais). Quem não voa nunca sai do chão, a não ser no colo; quem não sopra perde a paciência cavando e jogando terra na barra.
- **Sopro e clima são separados.** O sopro é sempre para a frente, deixa uma marca no chão e não mexe no tempo. O clima muda só pelo ritual das asas (`ritual`). Normal, fogo e trovão acendem a fogueira direto na lenha; não complique com nuvem. Sem `power`, o clima detestado só é aguentado (`feel`), nunca muda.
- **Clima detestado provoca o poder**, mas só alivia por uns 3 minutos, com pelo menos 2 horas entre rituais (`powerAgain`). Clima ruim nunca conta como falta de cuidado: abate o humor, sem limite e mais quanto mais dura, mas nunca leva à carência. Na chuva, o de fogo fica sem chama (`doused`).
- **Sopro:** as regras só dizem para onde (`pet.blow(aim, alvo)`: frente, chão ou barra; vale para aquele passo). A cena pergunta a boca à montagem (`Rig.mouth()`); nunca calcule a posição dela nas regras. O tamanho vem de `force`, na espécie.
- **O tempo do poder toma o lugar do de fora**, com céu, nuvens e paisagem próprios; não some os dois.
- **Raios:** quem decide quando é `Pet.strike()`, com intervalo mínimo (`boltAgain`). O brilho da cena não pode saltar: há um teste e2e que mede.
- **O foco não tem hora para acabar:** só liga e desliga pelo botão (`startFocus()`, `stopFocus()`; `end` é sempre 0, e focos antigos com hora viram sem hora). Só fome, sede e sono o tiram do livro, e ele volta para o mesmo. Esquecido por `focusForget`, reclama sem palavras a cada `focusNag` (`nag`). Ao encerrar, cada `focusPaid` minutos do dia valem 1 moeda, até `coins.focusMax`. De dia não há vela; à noite, uma vela mágica que não diminui; na chuva e na neve, uma redoma (`Scene.dome`, a chuva desvia por `Sky.dome`). É o único modo de silêncio: não crie outro.
- **Nada fora de `src/species/` conhece o dragão nem a capivara.** Há um teste para isso.
- **Mexeu em `balance.ts` ou criou uma espécie?** Rode `npm run balance`, que simula cada espécie. Com 2 cuidados por dia, cada uma deve passar 60% do tempo bem e menos de 10% carente.
- **Tela de início** (`Title.svelte`, estado em `ui.title`): a página abre no menu, com Continuar (abre a janelinha), Começar de novo e Opções; fechar a janelinha volta a ele. Sem nada salvo, há só Começar, Abrir uma cópia e Opções, e nada é guardado até a escolha do animal. O caminho de quem começa é escolher o animal, abrir o ovo, conhecer e dar nome ao filhote e soltar a janelinha. A variação, o temperamento, o tamanho e o sexo vêm de nascença, nunca se escolhem. O primeiro de cada espécie começa no ovo (`Pet.startAsEgg`, `unborn`) e nasce com um clique (`hatch`). "Começar de novo" avisa e só apaga quando o novo animal é escolhido (`act.choose`), sem mexer nas opções; "Recomeçar do zero", em Opções, apaga tudo (`Save.clear`). A demonstração não tem tela de início; a depuração, só com `&title` (e o ovo, com `&egg`).
- **Sem backend, nunca:** um único HTML estático, no GitHub Pages gratuito e por `file://`. Nada de servidor, conta, sincronização ou serviço pago.
- **Cópia automática** (`window/copy.ts`, desligada de fábrica): grava em um arquivo que a pessoa escolhe na janela do sistema, a cada 10 minutos e ao fechar a janelinha. Só no disco dela; a referência fica no IndexedDB. Nunca pede permissão sozinha: parada, espera um clique no menu inicial ou em Opções. "Começar de novo" e "Recomeçar do zero" a desligam, para o pet novo não apagar a cópia do antigo. O menu inicial mostra a data da última cópia, sem aviso durante o jogo.
- **Novidades** (`data/news.ts`): uma lista por publicação, no menu inicial, só para quem já jogava e só até ser lida (`prefs.news`). Nunca durante o jogo. Publicou algo que dá para ver ou usar? Acrescente uma entrada com o próximo número.
- **Missões do começo** (`core/steps.ts`): seis, uma única vez no jogo inteiro (`prefs.steps`), com moedas (`BAL.steps`). Aparecem só com a barra aberta, uma por vez, e dá para pular. Quem já jogava não as vê. Não crie missões diárias nem lembretes: o jogo não cobra.
- **Cara de jogo:** a interface usa a paleta da cena, molduras com quina de pixel (`.btn` e `.frame`, em `style.css`) e a letra própria (`--pix`, sempre em `--px`, múltiplo de 8) em títulos, botões e números; texto corrido fica em letra comum. Não crie botão nem moldura por fora dessas classes. Nada de som nem piscada para parecer jogo.
- **Cada necessidade mora no botão que cuida dela** (`Bar.svelte`), e o limite de "baixo" é o `BAL.low`, o mesmo do pet. Baixo, escolhido, ligado e em uso nunca dependem só da cor: levam listra, sinal, moldura ou texto.
- **Tudo cabe de 300 px para cima**, também com letra grande, e todo alvo tem 24 px ou mais: há um teste e2e que mede. O dado do pet (nome, jeito, humor e seus motivos, `Pet.spiritWhy`) fica na Ficha; Opções é só do jogo.
- **A lojinha é feita para a janelinha** (`Shop.svelte`): categorias em ícones, prateleira e painel do item, lado a lado. Em 420x190, cada categoria cabe inteira, sem rolar, com o botão de comprar à vista: há um teste e2e que mede. Escolher não compra; só o botão do painel. Categoria que não couber pede outra categoria, e descrição tem no máximo umas 20 letras.
- **Humor (`spirit`, de 0 a 100, a barra com a carinha e a palavra):** anda aos poucos rumo a `spiritGoal`, feito das necessidades (com os pesos `cares` do temperamento), do carinho, da irritação, dos bons momentos e do clima pelo `feels` do elemento. O ritmo é o `swing` do temperamento. Cada cuidado dá um empurrão e acalma o incômodo do clima (`soothe`); o ritual, mais (`relief`). Abaixo de `BAL.spirit.gloomy`, ele fica abatido (`gloomy`). Os números ficam em `BAL.spirit`.
- **Moradia** (`decor.den`, níveis 1 a 3, um depois do outro): cada espécie tem as suas, com nome e luz em `dens` e arte em `den.ts`. A caminha fica dentro da abertura (`DEN`, em `species/den.ts`), a beirada `-front` passa na frente dele e, lá dentro, não chove (`Sky.roof`). Abrigado (`shelter`, `indoors`), o clima detestado para de incomodar e o incômodo passa, mais a cada nível; não anula o clima ruim.
- **Nada importante acontece escondido:** o casal só se forma, o ovo só abre (ou o filhote só nasce), e o adulto só parte, com um clique do usuário.
- **Nada de chão acontece no ar:** `begin()` pousa antes, venha o pedido de onde vier.
- **Anda nas três dimensões:** quem vai mais para o fundo do que para o lado fica de costas; quem volta, de frente (`Pet.way`, decidido em `go()`). Toda espécie tem as três vistas (`-back` e `-front` na arte; `BEHIND` e `AHEAD` na montagem). Andando para um lugar fixo, contorna a base dos objetos (`core/path.ts`); atrás de algo que se move, vai direto.
- **Deitar e entrar em casa** (`acts/nest.ts`, para `sleep` e `shelter`): com moradia, para na soleira (cada nível tem o seu gesto), entra de costas, se vira e se ajeita; cada caminha tem o seu jeito de se deitar. A caminha tem um desenho por idade (`BAL.bed`, `-teen` e `-adult`), nunca esticado, e o tesouro (`BAL.hoardAt`) se afasta com ela; o corpo deitado cabe nela em toda idade (um teste e2e mede), e o `nap` da espécie o centraliza. Moradia ou caminha nova pede um gesto novo: há um teste que confere que nenhum se repete.
- **Visitas** (`acts/company.ts`): na chegada sorteia-se um roteiro (`planFor`): o olá, três ou quatro coisas juntos (passear, bolinha, brinquedo, beber, olhar as montanhas, cochilar), com uma conversa entre elas, e o aceno. `host` conduz os dois; um pedido seu interrompe, e depois retomam de onde pararam. A visita anda como ele (`roam`: três dimensões, `way`, desvio de objetos), nunca pisa na lagoa nem para dentro de um objeto (`openLane`). A pretendente não segue roteiro: espera o clique.
- **Parado também é vivo** (`acts/still.ts`): `rest` toma quase metade do dia, então cada descanso sorteia um jeito (`STILLS`), sem repetir o último e sem sair do lugar. Cada temperamento diz os seus (`idles`, obrigatório), e quem não está bem só faz os marcados com `low`. Nenhum pode passar de 15% do dia: há um teste. A cabeça segue `Pet.gaze` (um bichinho, a lagoa, um objeto, a chuva ou, às vezes, o cursor). Poses novas daqui entram em `STILL`, em `rhythm.ts`.
- **O tempo de agora tem ícone sempre à vista** (`Pet.seenSky`, `icon/sky-*`), com o nome quando a barra abre e a origem e o gosto dele na Ficha. Sem animação nem aviso quando muda.
- **O capim em pé é só paisagem** (`GRASS` e `REEDS`, na cena): sem contorno, para não competir com ele; se abre quando ele passa, some sob os objetos e não serve de comida. O de pastar é o `thing/grass`.
- **Comer e beber:** quem tem `holds` pega a comida e a leva à boca com as patas (`Scene.food`); quem não tem come do chão, onde ela caiu, baixando a cabeça. Para beber, a cabeça desce até a água da lagoa, logo depois da margem (`Pet.sip`, `View.bite`), e ele para a `stretch` dela, com o pescoço esticado e o corpo apoiado nas quatro patas; bebe em goles (`drink` e `gulp`); a pose precisa alcançar a água em toda idade (há um teste e2e que mede). Nunca puxe a cabeça para trás, sobre o corpo. Quem pasta (`graze`) também baixa a cabeça, até o tufo de capim.
- **A lagoa é viva sem piscar** (`Scene.lake`, `shine`, `mirrored`): margem de areia, água rasa e funda, espuma, trilha do sol ou da lua, e o reflexo de quem está na margem (uma segunda montagem, só quando ele está perto). O desenho da margem não muda `shore` nem `sip`. `node scripts/lake.mjs saida.png` mostra tudo.
- **Objetos têm matéria** (`art/texture.ts`: `wood`, `bricks`, `tiles`, `leaves`, `speckle`, e `soften` e `rim` em todos): o acabamento entra depois do desenho, e o contorno e a base não mudam. Meios-tons são sempre a mistura de duas cores da paleta (`mid`), para as trocas de cor continuarem funcionando.
- **Acabamento dos bichos** (`dragon/skin.ts`, com escamas e anéis nos chifres; `capybara/fur.ts`, com pelo curto): entra depois do desenho, com dobras nas junções no lugar do traço preto, deixa o rosto limpo e nunca muda o contorno (`tests/art.test.ts` confere). Espécie nova tem o seu. Antes e depois, montado: `node scripts/before.mjs saida.png antes.html baby`.
- **Lagoa e capim são de todos:** a lagoa fica no canto direito, não esvazia e congela na neve; fora do banho, ninguém entra nela: `go()` para em `Pet.dry` (patas na margem), e o que rola ou cai para em `Pet.bank`. Quem começa uma ação dentro d'água sai antes (`WET`, em `begin()`). Ratinho e visitas que andam chegam pela esquerda da vista. Os tufos de capim crescem sozinhos (`BAL.grassGrow`) e só quem pasta come; sem tufo maduro, a fome espera o seu cuidado.
- **O passo segue a distância, nunca o relógio** (`species/gait.ts`): a pata de apoio fica parada no chão. A cena diz quanto cada um andou (`View.gone`). Quem corre freia antes de virar (`skid`), e subir, descer e pousar passam por `Pet.fly` ou `Pet.sink`. `node scripts/motion.mjs --check` mede escorregão, passo irregular e trancos; o e2e roda isso.
- **O quintal é maior que a janelinha** (`BAL.world`: 420 de largura e 40 de fundo), e quem mostra um pedaço é a câmera (`art/Camera.ts`). `pet.width` é o quintal, nunca a janela. O que surge perto dele ou entra pela borda usa `pet.view` (o que a câmera mostra). A câmera só anda quando ele sai do meio da vista, e o zoom é do usuário (roda, + e -, lupa; `prefs.zoom`), sempre em ampliação inteira de pixel da tela.
- **Estações** (`Pet.season`, `acts/season.ts`, hemisfério sul): mudam o verde do gramado, do capim, do bosque e da árvore por troca de cores (`GREENS`, em `textures.ts`), e trazem folhas e montinhos no outono, geada até as 10 h no inverno, flores e uma borboleta na primavera, e vaga-lumes ao anoitecer no verão. Nos primeiros 12 dias, cada planta muda no seu dia (`turned`): nada muda de uma vez. Ele nota cada uma (ação `season`, com figurinha), sem ganhar nem pedir nada. O poder "primavera" do dragão é outra coisa, e mais forte. `node scripts/seasons.mjs saida.png` mostra todas.
- **Luz** (`Sky.rays`, `Sky.ambient`): o sol e a lua andam no céu (`orbit`) e ficam atrás do quintal, então as sombras caem para a frente, longas de manhã e à tarde, curtas ao meio-dia e fracas com nuvens. Objeto lança a sombra do próprio desenho (`Scene.cast`); bicho, uma mancha (`Scene.shadow`). Lanterna, varal, fogueira e moradia (`findLamps`) clareiam o chão e quem está perto (`lit`). Nada disso salta: o e2e mede o brilho.
- **O fundo tem quatro camadas** (`Sky.layers`: serra, montanhas, bosque e arbustos), cada uma no seu ritmo com a câmera.
- **Profundidade:** `z` vai de 0, na frente, a `BAL.world.deep`, no fundo; na tela, soma com a altura. Nada encolhe com a distância, porque borra o pixel art. Bichos e objetos ficam em uma camada só (`Scene.yard`), ordenada por `z`. Cada coisa tem a sua fileira (`BAL.world.lane`), `Pet.laneOf()` diz em qual fileira cada ação acontece, e quem persegue algo põe `p.tz` antes de `go()`. Efeitos e corpos novos levam `z`.
- **Os objetos do quintal ficam onde a pessoa quiser** (`pet.yard`: item, cópia, `x` e `z`), numa grade de 8 por 4 (`core/yard.ts`). `fits()` é a única regra do que cabe: nada se sobrepõe, entra na água ou cobre a moradia, o tesouro, o ovo, a fogueira ou o caminho até a água. Tapete e varal (`loose`) dividem o lugar. `decor` guarda só o cantinho: moradia, caminha e livro. Os pequenos têm até 3 cópias (`copies`), a 60% do preço (`BAL.world.again`), e cabem 16 objetos na cena (`BAL.world.most`); o resto fica guardado. Quem brinca com um objeto usa `pet.aim`, nunca uma posição fixa, e chega por um lado ou pelo outro.
- **Modo Arrumar** (`Arrange.svelte`, no menu): cada objeto é um botão sobre a cena, para o mouse e o teclado fazerem o mesmo. Mostra o quintal inteiro, sem mudar o zoom guardado.
- **O ritmo de quadros segue o movimento** (`window/rhythm.ts`), porque cada quadro acorda o navegador e a placa de vídeo: 30 correndo, voando, no colo ou andando com a câmera; 15 andando (um pixel por quadro, a 15 px/s); 10 parado; 6 dormindo. Só divisores de 60. `node scripts/cost.mjs` mede o consumo no uso real.
- **Nada que se compra para a casa é só enfeite:** todo item tem o que fazer com ele, em `acts/toys.ts` (gestos em sequência) ou em ação própria. Há um teste para todas as idades e espécies.
- **Nada salta:** troca de ação passa por `leave()`/`finish()`, nunca por `begin()` direto no meio de outra. Os testes conferem a continuidade de posição.
- **Álbum** (`core/stamps.ts`, `Album.svelte`): figurinhas do que a pessoa já viu desta espécie, em páginas que saem dos dados da própria espécie. Ninguém tem figurinha impossível: em "para sempre", ficam de fora as que dependem de outras gerações. Coisa nova entra com `pet.stamp('página:nome')` onde ela acontece; completar uma página rende moedas uma vez. Sem prazo, sem repetidas e sem aviso na tela: só uma marca discreta no menu. `npx tsx scripts/stamps.ts` simula quanto tempo leva e lista o que nunca aparece.
- **Moeda no chão vem antes de qualquer pedido.**
- **Cuidar rende mais do que ignorar** (`BAL.coins`): as moedas do chão caem de tempos em tempos, com ou sem cuidado; um cuidado de que ele precisava rende moedas, até um limite por dia; insistir não rende. Os limites do dia ficam em `pet.purse`. Há um teste que compara, nas duas espécies.
- **O que se compra é para sempre** (`pet.house`), e as moedas passam para o filhote: nada se perde na partida, nem nos ciclos. O adulto parte vestido como estava e volta assim nas visitas (`Relative.worn`). Só petisco acaba.
- **Mexeu em preço, ganho ou catálogo?** Rode `npm run economy`, que joga até comprar tudo. Com 2 cuidados por dia, a loja inteira deve levar de 6 a 9 meses, sem passar mais de 5 semanas úteis entre duas compras (o último nível da moradia é o item mais caro).
- **`src/core/` não importa Pixi nem toca no navegador**; `src/data/` só importa tipos.
- Números de ajuste ficam em `src/data/balance.ts`. Textos em pt-BR ficam em `src/data/strings.ts`.
- **Textos com gênero:** o que muda com o sexo usa marcas `{Ele|Ela}`, `satisfeit{o|a}`, inclusive nomes de idade e temperamento nas espécies. Passe sempre por `fit(texto, pet.life.sex)` antes de mostrar; sem sexo, vale a primeira forma. Há um teste que confere que nenhuma marca sobra.
- **A `main` publica o site** (`.github/workflows/pages.yml`). Trabalho em andamento fica em outra branch. O repositório é público: nada pessoal em código, commits ou imagens.
- **As chaves `work-companion` do `localStorage` não mudam**, para ninguém perder o pet.
- Nada licenciado em código, arte ou prompts.
- Depois de mudar código ou `assets/`, rode `npm run build`: o usuário abre o `Cornerling.html`.

## Arquitetura

| Arquivo | Conteúdo |
|---|---|
| `src/main.ts` | Ponto de partida: liga o pet à cena, à interface, ao salvamento, ao tempo da cidade e ao teclado |
| `src/core/pet.ts` | Estado, pedidos, passagem do tempo, `decide()`, troca de ações e salvamento |
| `src/core/acts/` | Uma função por ação, por tema: `idle`, `still`, `nest`, `care`, `scenes`, `weather`, `family`, `together` |
| `src/demo.ts` | `?demo`: escolhe elemento, idade e cena sem ler nem gravar o pet |
| `src/core/requests.ts` | Paciência e barra estragada |
| `src/core/mood.ts` | Humor, pose de cada um, e sinais de necessidade leve (`hintOf`) |
| `src/core/life.ts`, `visit.ts` | Idade, sexo, ovo ou ninho com a parceira, herança de um ou de dois, álbum; visitas e a pretendente |
| `src/core/shop.ts` | Enfeites, objetos do quintal, moradia, caminha, capa do livro, petiscos e tamanho do tesouro |
| `src/core/stamps.ts` | As figurinhas do álbum: o que cada espécie pode ter, por página |
| `src/core/path.ts` | O caminho mais curto em volta dos objetos |
| `src/core/yard.ts` | A grade do quintal: o que cabe onde, o lugar livre mais próximo e a conversão dos antigos lugares marcados |
| `src/core/sky.ts` | Tempo imaginário, sorteado pela data |
| `src/core/save.ts` | Versão 3: um estado por espécie, duas cópias com verificação, trava entre abas |
| `src/data/calendar.ts` | Datas especiais da lojinha (Carnaval, Páscoa, Festa Junina, Dia das Crianças, Natal, Ano-Novo) |
| `src/data/cities.ts` | Cidades do tempo lá fora, com coordenada de uma casa decimal (cerca de 10 km) |
| `src/net/weather.ts` | **Único arquivo que acessa a rede**, e só com uma cidade escolhida. Calor e frio vêm da máxima e da mínima do dia comparadas com `src/data/normals.ts` (gerado por `npx tsx scripts/normals.mjs`, só no desenvolvimento) |
| `src/species/species.ts` | O contrato de uma espécie |
| `src/species/dragon/` | `index.ts` (dados), `feels.ts` (reação de cada elemento aos nove climas), `parts.ts` e `art.ts` (desenho), `Rig.ts` (poses) |
| `src/species/capybara/` | O mesmo molde, mais simples: sem asas nem cauda, uma só pelagem; o ninho é a arte `capybara/egg` |
| `src/species/{index,arts,rigs}.ts` | Registros: dados, arte (sem Pixi) e montagem (com Pixi) |
| `src/art/draw.ts`, `px.ts`, `manifest.ts` | Desenho por código do que é comum, paleta, lista de artes |
| `src/art/textures.ts` | Monta as texturas: usa o PNG de `assets/` quando existe, ou o desenho por código, e troca as cores de cada elemento |
| `src/art/Scene.ts` | Monta tudo: casa, pets, livro, partículas, escala |
| `src/art/Camera.ts` | O pedaço do quintal que se vê, e como ele segue o pet |
| `src/art/Sky.ts` | Céu, nuvens, montanhas, chuva, neve, raios. Sol, lua, aurora e ar quente. Um `Look` por tempo, de fora ou trazido pelo poder |
| `src/art/Jet.ts` | O sopro de todos os elementos, a partir da boca, no tamanho de quem sopra |
| `src/window/pip.ts` | Janelinha e laço |
| `src/window/copy.ts` | Cópia automática em um arquivo do computador |
| `src/ui/` | Barra, lista do menu e telas em abas (`Card`, a Ficha; `Shop`, `Album`, `Settings`). `letter.css` é a letra pixelada, gerada por `node scripts/letter.mjs`. `state.svelte.ts` é a ponte com o jogo |
| `scripts/sim.ts` | Simulação de semanas de trabalho, usada por `npm run balance` e pelos testes |

Pontos que não são óbvios:

- **O laço usa o `requestAnimationFrame` e o `setTimeout` da janelinha** (`Loop`). Os da aba de origem param ou atrasam quando ela é minimizada; por isso, não use os globais nem o ticker do Pixi.
- **O palco inteiro muda de documento** (canvas e interface). Os estilos são copiados para a janelinha, então CSS novo precisa estar em uma tag `<style>`. Use `ownerDocument`, não `document`, em código de interface.
- **Erros no laço aparecem na janelinha**, não na aba. O teste e2e escuta as duas.
- **`pet.now` é o relógio do pet** e nunca anda para trás. `sync()` o acerta pelo do computador e chama `away()` quando há um buraco de mais de 1 minuto.
- **Acontecimentos** (crescer, botar ovo, despedida) entram em `must` e esperam a ação atual acabar.
- **Campo novo no Pet** precisa entrar em `SIMPLE` ou `SAVED` (fim de `pet.ts`) para ser salvo.
- **As cores do elemento são trocadas na textura** (`tex(id, "especie:variacao")`), então a arte existe só na cor normal.
- **Não mude `ui` dentro de eventos de foco** sem `queueMicrotask`: eles disparam quando o Svelte remove um painel.
- A cena é desenhada em cerca de 100 px de altura e ampliada por CSS em múltiplos inteiros de pixel da tela. `pet.y` é a altura acima do chão; na tela, o y do Pixi é negativo e inclui o `z`. Use `Scene.toWorld` e `Scene.toCss` para converter, nunca a escala direto.

## Como fazer

- **Nova ação:** função em `src/core/acts/`, registro em `acts/index.ts`, peso em `decide()`, pose em `Rig.ts`, teste. Se ele puder largá-la para atender você, entre em `CASUAL`.
- **Novo pet:** pasta em `src/species/`, com dados, arte e montagem, e uma linha em cada registro. A montagem desenha todas as poses de `Pose`, nem que seja com uma parecida. A arte inclui `<id>/egg` e `<id>/egg-cracked` (ovo ou ninho) e as cabeças `head` e `head-happy`, que o álbum usa. Cada temperamento diz a cabeça que o mostra no álbum (`face`). Acrescente a espécie ao teste de isolamento e rode `npm run balance`. A opção de trocar aparece sozinha em Opções.
- **Novo item da lojinha:** `src/core/shop.ts`, desenho em `item()`, `home()` ou `treat()` de `draw.ts`, `manifest.ts` e nome em `strings.ts`; se for do quintal, `base` (o que toca o chão) e `at` (lugar de costume) em `shop.ts`, e a brincadeira em `toys.ts`. Capas de livro são só cores, em `COVERS` (`textures.ts`).
- **Nova biblioteca de produção:** rode `node scripts/third-party.mjs`.
- **Imagens do README:** `npx tsx scripts/readme-art.ts`. Poses lado a lado, para achar peça desalinhada: `node scripts/poses.mjs saida.png` (com `capybara` como segundo argumento, a capivara; `ONLY=sit,eat BIG=1` mostra só algumas, maiores). Beber, andar para o fundo e entrar em casa, quadro a quadro: `node scripts/strip.mjs saida.png drink` (ou `depth`, `nest` e `beds`, com todas as caminhas). Batida de asa: `node scripts/flight.mjs saida.png`.
- **Capturas da interface:** `node scripts/ui.mjs pasta` junta todos os estados (largo, estreito, letra grande, alto contraste) em `tudo.png`, `tudo2.png` e `paginas.png`, e avisa se algo sai da janela.
- **O quintal em cada zoom, hora e clima:** `node scripts/yard.mjs saida.png`. A luz de cada hora: `node scripts/light.mjs saida.png dragon rain`.
- **Asas:** cinco formas em `parts.ts` (`fold`, em repouso sobre as costas; `wrap`, enrolada no corpo; `half`, `up` e `down`, no voo). Parado, nunca penduradas para baixo.
- **Nova arte:** entrada em `manifest.ts`, desenho, `npm run art:kit`. Para ver tudo: `npx tsx scripts/sheet.ts saida.png`.

Com `?debug=1`, `window.__pet`, `__scene`, `__ui` e `__speed(n)` ficam disponíveis; `&speed=60` acelera o tempo e `&pet=capybara` escolhe a espécie (vale também no `?demo`). Cuidado: a depuração usa o mesmo salvamento do uso normal.
