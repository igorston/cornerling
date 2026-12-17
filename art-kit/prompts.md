# Prompts de arte

> Gerado por `npm run art:kit`. Não edite à mão: altere `src/art/manifest.ts`.

Leia antes o [STYLE.md](STYLE.md). Para usar outra IA, copie o prompt, salve a imagem com o nome da coluna "Arquivo" e rode `python generate.py --finish pasta` (veja o [README](README.md)).

- **Estilo** (no começo de cada prompt): 16-bit pixel art game sprite, SNES era, crisp large pixels, thick dark outline, two tone cel shading, saturated colors, light from the top right, side view facing right
- **Estilo do cenário:** 16-bit pixel art game background, SNES era, crisp large pixels, limited palette, side scrolling game
- **Fundo** (no fim de cada prompt, menos no cenário): single isolated object, centered, plain flat magenta background
- **Negativo:** text, letters, watermark, logo, signature, frame, border, multiple objects, sprite sheet, blurry, photo, 3d render, gradient background, shadow on background, realistic

"Apoio" é o ponto que o jogo usa para posicionar e girar (0,0 = alto à esquerda; 1,1 = baixo à direita).

## Filhote (em peças)

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/dragon/head.png` | cabeça normal; as outras saem dela (filhote) | 32x30 | 0.4, 0.85 | transparente | only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, calm closed mouth |
| `assets/dragon/head-happy.png` | cabeça: feliz (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, happy closed eye, big smile |
| `assets/dragon/head-sad.png` | cabeça: carente (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, sad teary eye, drooping eyebrow, frown |
| `assets/dragon/head-closed.png` | cabeça: olhos fechados: dormir e piscar (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, sleeping, closed eye, peaceful |
| `assets/dragon/head-open.png` | cabeça: boca aberta: comer e caçar (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, open eye, mouth wide open |
| `assets/dragon/head-blow.png` | cabeça: soprando (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, open eye, puckered lips blowing |
| `assets/dragon/head-angry.png` | cabeça: bravo (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, angry eye, slanted eyebrow, gritted teeth |
| `assets/dragon/head-sleepy.png` | cabeça: sonolento (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, half closed sleepy eye, small mouth |
| `assets/dragon/head-yawn.png` | cabeça: bocejando (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, closed eye, wide open yawning mouth |
| `assets/dragon/head-tongue.png` | cabeça: língua de fora: sede e lamber (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, open eye, red tongue hanging out |
| `assets/dragon/head-side.png` | cabeça: olhar de lado (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, eye glancing back over the shoulder |
| `assets/dragon/head-back.png` | cabeça de costas (filhote) | 32x30 | 0.5, 0.85 | transparente | only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, seen from behind, no face visible, orange crest down the middle |
| `assets/dragon/body.png` | tronco (filhote) | 26x24 | 0.5, 0.9 | transparente | only the torso of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, pear shaped, small orange spikes on the back at the left, belly at the right, no head, no arms, no legs, no tail, no wings |
| `assets/dragon/body-back.png` | tronco de costas (filhote) | 26x24 | 0.5, 0.9 | transparente | only the torso of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, seen from behind, orange spikes down the middle, no belly, no head, no arms, no legs, no wings |
| `assets/dragon/tail.png` | cauda; a base fica à direita (filhote) | 26x18 | 0.8, 0.72 | transparente | only the tail of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, thick base at the right, thin at the left, orange leaf shaped tip |
| `assets/dragon/tail-back.png` | cauda de costas; a base fica no alto, no meio (filhote) | 19x14 | 0.5, 0.15 | transparente | only the tail of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, seen from behind, starting at the top center, hanging down and curling to the right, orange leaf shaped tip |
| `assets/dragon/wing.png` | asa; a junta fica embaixo, à direita (filhote) | 26x24 | 0.85, 0.85 | transparente | only one dragon wing, orange membrane with red shading, green bones, shoulder joint at the bottom right |
| `assets/dragon/arm.png` | braço; usado duas vezes (filhote) | 11x11 | 0.3, 0.3 | transparente | only one short arm of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, shoulder at the top left, small white claws at the bottom right |
| `assets/dragon/leg.png` | perna; usada duas vezes (filhote) | 15x13 | 0.4, 0.3 | transparente | only one short chubby leg of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round thigh at the top, foot pointing right, small white claws |
| `assets/dragon/leg-back.png` | perna de costas; usada duas vezes, uma espelhada (filhote) | 13x12 | 0.45, 0.3 | transparente | only one short chubby leg of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, seen from behind, foot pointing slightly right, no claws |

## Jovem (em peças)

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/teen/head.png` | cabeça normal; as outras saem dela (jovem) | 38x35 | 0.4, 0.85 | transparente | only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, calm closed mouth |
| `assets/teen/head-happy.png` | cabeça: feliz (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, happy closed eye, big smile |
| `assets/teen/head-sad.png` | cabeça: carente (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, sad teary eye, drooping eyebrow, frown |
| `assets/teen/head-closed.png` | cabeça: olhos fechados: dormir e piscar (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, sleeping, closed eye, peaceful |
| `assets/teen/head-open.png` | cabeça: boca aberta: comer e caçar (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, open eye, mouth wide open |
| `assets/teen/head-blow.png` | cabeça: soprando (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, open eye, puckered lips blowing |
| `assets/teen/head-angry.png` | cabeça: bravo (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, angry eye, slanted eyebrow, gritted teeth |
| `assets/teen/head-sleepy.png` | cabeça: sonolento (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, half closed sleepy eye, small mouth |
| `assets/teen/head-yawn.png` | cabeça: bocejando (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, closed eye, wide open yawning mouth |
| `assets/teen/head-tongue.png` | cabeça: língua de fora: sede e lamber (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, open eye, red tongue hanging out |
| `assets/teen/head-side.png` | cabeça: olhar de lado (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, eye glancing back over the shoulder |
| `assets/teen/head-back.png` | cabeça de costas (jovem) | 38x35 | 0.5, 0.85 | transparente | only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, seen from behind, no face visible, orange crest down the middle |
| `assets/teen/body.png` | tronco (jovem) | 31x28 | 0.5, 0.9 | transparente | only the torso of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, pear shaped, small orange spikes on the back at the left, belly at the right, no head, no arms, no legs, no tail, no wings |
| `assets/teen/body-back.png` | tronco de costas (jovem) | 31x28 | 0.5, 0.9 | transparente | only the torso of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, seen from behind, orange spikes down the middle, no belly, no head, no arms, no legs, no wings |
| `assets/teen/tail.png` | cauda; a base fica à direita (jovem) | 31x21 | 0.8, 0.72 | transparente | only the tail of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, thick base at the right, thin at the left, orange leaf shaped tip |
| `assets/teen/tail-back.png` | cauda de costas; a base fica no alto, no meio (jovem) | 22x17 | 0.5, 0.15 | transparente | only the tail of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, seen from behind, starting at the top center, hanging down and curling to the right, orange leaf shaped tip |
| `assets/teen/wing.png` | asa; a junta fica embaixo, à direita (jovem) | 31x28 | 0.85, 0.85 | transparente | only one dragon wing, orange membrane with red shading, green bones, shoulder joint at the bottom right |
| `assets/teen/arm.png` | braço; usado duas vezes (jovem) | 13x13 | 0.3, 0.3 | transparente | only one short arm of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, shoulder at the top left, small white claws at the bottom right |
| `assets/teen/leg.png` | perna; usada duas vezes (jovem) | 18x15 | 0.4, 0.3 | transparente | only one short chubby leg of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round thigh at the top, foot pointing right, small white claws |
| `assets/teen/leg-back.png` | perna de costas; usada duas vezes, uma espelhada (jovem) | 15x14 | 0.45, 0.3 | transparente | only one short chubby leg of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, seen from behind, foot pointing slightly right, no claws |

## Adulto (em peças)

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/adult/head.png` | cabeça normal; as outras saem dela (adulto) | 46x41 | 0.4, 0.85 | transparente | only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, calm closed mouth |
| `assets/adult/head-happy.png` | cabeça: feliz (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, happy closed eye, big smile |
| `assets/adult/head-sad.png` | cabeça: carente (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, sad teary eye, drooping eyebrow, frown |
| `assets/adult/head-closed.png` | cabeça: olhos fechados: dormir e piscar (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, sleeping, closed eye, peaceful |
| `assets/adult/head-open.png` | cabeça: boca aberta: comer e caçar (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, open eye, mouth wide open |
| `assets/adult/head-blow.png` | cabeça: soprando (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, open eye, puckered lips blowing |
| `assets/adult/head-angry.png` | cabeça: bravo (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, angry eye, slanted eyebrow, gritted teeth |
| `assets/adult/head-sleepy.png` | cabeça: sonolento (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, half closed sleepy eye, small mouth |
| `assets/adult/head-yawn.png` | cabeça: bocejando (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, closed eye, wide open yawning mouth |
| `assets/adult/head-tongue.png` | cabeça: língua de fora: sede e lamber (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, open eye, red tongue hanging out |
| `assets/adult/head-side.png` | cabeça: olhar de lado (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, eye glancing back over the shoulder |
| `assets/adult/head-back.png` | cabeça de costas (adulto) | 46x41 | 0.5, 0.85 | transparente | only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, seen from behind, no face visible, orange crest down the middle |
| `assets/adult/body.png` | tronco (adulto) | 37x34 | 0.5, 0.9 | transparente | only the torso of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, pear shaped, small orange spikes on the back at the left, belly at the right, no head, no arms, no legs, no tail, no wings |
| `assets/adult/body-back.png` | tronco de costas (adulto) | 37x34 | 0.5, 0.9 | transparente | only the torso of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, seen from behind, orange spikes down the middle, no belly, no head, no arms, no legs, no wings |
| `assets/adult/tail.png` | cauda; a base fica à direita (adulto) | 37x26 | 0.8, 0.72 | transparente | only the tail of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, thick base at the right, thin at the left, orange leaf shaped tip |
| `assets/adult/tail-back.png` | cauda de costas; a base fica no alto, no meio (adulto) | 27x20 | 0.5, 0.15 | transparente | only the tail of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, seen from behind, starting at the top center, hanging down and curling to the right, orange leaf shaped tip |
| `assets/adult/wing.png` | asa; a junta fica embaixo, à direita (adulto) | 42x38 | 0.85, 0.85 | transparente | only one dragon wing, orange membrane with red shading, green bones, shoulder joint at the bottom right |
| `assets/adult/arm.png` | braço; usado duas vezes (adulto) | 16x16 | 0.3, 0.3 | transparente | only one short arm of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, shoulder at the top left, small white claws at the bottom right |
| `assets/adult/leg.png` | perna; usada duas vezes (adulto) | 21x18 | 0.4, 0.3 | transparente | only one short chubby leg of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round thigh at the top, foot pointing right, small white claws |
| `assets/adult/leg-back.png` | perna de costas; usada duas vezes, uma espelhada (adulto) | 18x17 | 0.45, 0.3 | transparente | only one short chubby leg of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, seen from behind, foot pointing slightly right, no claws |

## Enfeites

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/item/hat.png` | chapéu | 22x13 | 0.5, 0.9 | transparente | one dark grey top hat with a red band, side view |
| `assets/item/scarf.png` | cachecol | 22x13 | 0.5, 0.3 | transparente | one red winter scarf with yellow stripes, wrapped, one end hanging at the left |
| `assets/item/glasses.png` | óculos | 17x8 | 0.5, 0.5 | transparente | one pair of round glasses with light blue lenses, side view |
| `assets/item/mask.png` | máscara de Carnaval | 21x14 | 0.52, 0.62 | transparente | one purple carnival eye mask with green and yellow feathers at the left |
| `assets/item/bunny.png` | orelhas de coelho, Páscoa | 20x20 | 0.5, 0.9 | transparente | headband with two white bunny ears |
| `assets/item/straw.png` | chapéu de palha, Festa Junina | 28x12 | 0.5, 0.85 | transparente | one yellow straw hat with a red ribbon |
| `assets/item/propeller.png` | boné de hélice, Dia das Crianças | 20x14 | 0.5, 0.85 | transparente | one colorful beanie with a propeller on top |
| `assets/item/santa.png` | gorro de Natal | 22x17 | 0.5, 0.85 | transparente | one red santa hat with white trim, pompom at the left |
| `assets/item/party.png` | chapéu de festa, Ano-Novo | 16x18 | 0.5, 0.9 | transparente | one blue cone party hat with colored stripes and a yellow pompom |

## Objetos e ratinho

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/thing/mouse-1.png` | ratinho, quadro 1 | 20x12 | 0.5, 1 | transparente | cute small grey mouse running to the right, side view, long pink tail |
| `assets/thing/mouse-2.png` | ratinho, quadro 2 | 20x12 | 0.5, 1 | transparente | (a partir de `thing/mouse-1`) cute small grey mouse running to the right, side view, legs apart, long pink tail |
| `assets/thing/coin.png` | moeda | 10x10 | 0.5, 1 | transparente | one shiny gold coin, front view, no text, no symbol |
| `assets/thing/ball.png` | bolinha | 12x12 | 0.5, 0.5 | transparente | one red rubber ball with a yellow stripe |
| `assets/thing/meat.png` | carne assada | 18x14 | 0.5, 1 | transparente | cartoon roasted meat on a bone, bone at the right |
| `assets/thing/meat-raw.png` | carne crua | 18x14 | 0.5, 1 | transparente | cartoon raw pink meat on a bone, bone at the right |
| `assets/thing/bowl-full.png` | pote cheio | 24x12 | 0.5, 1 | transparente | blue pet bowl full of water, side view, no text |
| `assets/thing/bowl-empty.png` | pote vazio | 24x12 | 0.5, 1 | transparente | (a partir de `thing/bowl-full`) blue pet bowl, empty, side view, no text |
| `assets/thing/bed.png` | caminha | 50x16 | 0.5, 1 | transparente | round red pet bed with a cream cushion, side view, low and wide |
| `assets/thing/egg.png` | ovo; as manchas verdes mudam de cor com o elemento | 20x24 | 0.5, 1 | transparente | one white dragon egg with green spots |
| `assets/thing/egg-cracked.png` | ovo rachando | 20x24 | 0.5, 1 | transparente | (a partir de `thing/egg`) one white dragon egg with green spots, cracked across the middle |
| `assets/thing/logs.png` | lenha | 24x9 | 0.5, 1 | transparente | small pile of two crossed wooden logs for a campfire, no fire |
| `assets/thing/ashes.png` | cinzas | 24x9 | 0.5, 1 | transparente | small pile of grey ashes of a burnt out campfire |
| `assets/thing/fire-1.png` | fogueira, quadro 1 | 18x22 | 0.5, 1 | transparente | one campfire flame, red orange and yellow, no logs |
| `assets/thing/fire-2.png` | fogueira, quadro 2 | 18x22 | 0.5, 1 | transparente | one campfire flame leaning right, red orange and yellow, no logs |
| `assets/thing/fire-3.png` | fogueira, quadro 3 | 18x22 | 0.5, 1 | transparente | one campfire flame leaning left, red orange and yellow, no logs |
| `assets/thing/flower.png` | flor | 9x12 | 0.5, 1 | transparente | one small orange flower with a green stem |

## Efeitos

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/fx/heart.png` | coração | 7x6 | 0.5, 0.5 | transparente | one simple red heart |
| `assets/fx/smoke.png` | fumacinha | 5x5 | 0.5, 0.5 | transparente | one small round puff of white smoke |
| `assets/fx/zzz.png` | letra do sono; prefira manter o desenho do jogo | 5x5 | 0.5, 0.5 | transparente | one white letter Z |

## Ícones da barra

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/icon/feed.png` | Alimentar | 16x16 | 0.5, 0.5 | transparente | simple game icon, roasted meat on a bone |
| `assets/icon/water.png` | Água | 16x16 | 0.5, 0.5 | transparente | simple game icon, one blue water drop |
| `assets/icon/play.png` | Brincar | 16x16 | 0.5, 0.5 | transparente | simple game icon, red ball with a yellow stripe |
| `assets/icon/pet.png` | Carinho | 16x16 | 0.5, 0.5 | transparente | simple game icon, red heart |
| `assets/icon/sleep.png` | Dormir | 16x16 | 0.5, 0.5 | transparente | simple game icon, yellow crescent moon |
| `assets/icon/quiet.png` | Modo quieto | 16x16 | 0.5, 0.5 | transparente | simple game icon, grey loudspeaker muted with a red cross |

## Cenário

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/bg/sky-day.png` | céu de dia | 256x112 | 0, 0 | opaco | clear blue sky with two small fluffy clouds, empty, no ground, seamless horizontally |
| `assets/bg/sky-dusk.png` | céu do amanhecer e do entardecer | 256x112 | 0, 0 | opaco | sunset sky gradient from dark blue to orange and yellow, empty, no ground, seamless horizontally |
| `assets/bg/sky-night.png` | céu da noite | 256x112 | 0, 0 | opaco | dark blue night sky with small stars, empty, no moon, no ground, seamless horizontally |
| `assets/bg/hills.png` | montanhas; fundo transparente no alto | 256x48 | 0, 0 | transparente | distant rolling hills, grey blue mountains behind green hills, seamless horizontally, plain empty sky above |
| `assets/bg/ground.png` | chão; a grama fica nos 4 pixels do alto | 64x20 | 0, 0 | opaco | side view of a grass strip on top of dark purple soil, seamless horizontally |
