# Prompts de arte

> Gerado por `npm run art:kit`. Não edite à mão: altere `src/art/manifest.ts`.

Leia antes o [STYLE.md](STYLE.md). Para usar outra IA, copie o prompt, salve a imagem com o nome da coluna "Arquivo" e rode `python generate.py --finish pasta` (veja o [README](README.md)).

- **Estilo** (no começo de cada prompt): 16-bit pixel art game sprite, SNES era, crisp large pixels, thick dark outline, two tone cel shading, saturated colors, light from the top right, side view facing right
- **Estilo do cenário:** 16-bit pixel art game background, SNES era, crisp large pixels, limited palette, side scrolling game
- **Fundo** (no fim de cada prompt, menos no cenário): single isolated object, centered, plain flat magenta background
- **Negativo:** text, letters, watermark, logo, signature, frame, border, multiple objects, sprite sheet, blurry, photo, 3d render, gradient background, shadow on background, realistic

"Apoio" é o ponto que o jogo usa para posicionar e girar (0,0 = alto à esquerda; 1,1 = baixo à direita).

## Dragão filhote (em peças)

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/dragon/baby/head.png` | cabeça normal; as outras saem dela (filhote) | 32x30 | 0.4, 0.85 | transparente | only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, calm closed mouth |
| `assets/dragon/baby/head-happy.png` | cabeça: feliz (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/baby/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, happy closed eye, big smile |
| `assets/dragon/baby/head-sad.png` | cabeça: carente (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/baby/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, sad teary eye, drooping eyebrow, frown |
| `assets/dragon/baby/head-closed.png` | cabeça: olhos fechados: dormir e piscar (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/baby/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, sleeping, closed eye, peaceful |
| `assets/dragon/baby/head-open.png` | cabeça: boca aberta: comer e caçar (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/baby/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, open eye, mouth wide open |
| `assets/dragon/baby/head-blow.png` | cabeça: soprando (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/baby/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, open eye, puckered lips blowing |
| `assets/dragon/baby/head-angry.png` | cabeça: bravo (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/baby/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, angry eye, slanted eyebrow, gritted teeth |
| `assets/dragon/baby/head-sleepy.png` | cabeça: sonolento (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/baby/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, half closed sleepy eye, small mouth |
| `assets/dragon/baby/head-yawn.png` | cabeça: bocejando (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/baby/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, closed eye, wide open yawning mouth |
| `assets/dragon/baby/head-tongue.png` | cabeça: língua de fora: sede e lamber (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/baby/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, open eye, red tongue hanging out |
| `assets/dragon/baby/head-side.png` | cabeça: olhar de lado (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/baby/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, eye glancing back over the shoulder |
| `assets/dragon/baby/head-lap.png` | cabeça: bebendo com a língua (filhote) | 32x30 | 0.4, 0.85 | transparente | (a partir de `dragon/baby/head`) only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round head, short snout, one big eye, closed eye, red tongue hanging down to drink |
| `assets/dragon/baby/head-back.png` | cabeça de costas (filhote) | 32x30 | 0.5, 0.85 | transparente | only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, seen from behind, no face visible, orange crest down the middle |
| `assets/dragon/baby/head-front.png` | cabeça de frente (filhote) | 32x30 | 0.5, 0.85 | transparente | only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, front view facing the viewer, symmetrical, open eyes |
| `assets/dragon/baby/head-front-closed.png` | cabeça de frente, olhos fechados (filhote) | 32x30 | 0.5, 0.85 | transparente | only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, front view facing the viewer, symmetrical, closed eyes |
| `assets/dragon/baby/head-front-happy.png` | cabeça de frente, feliz (filhote) | 32x30 | 0.5, 0.85 | transparente | only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, front view facing the viewer, symmetrical, happy closed eyes, smile |
| `assets/dragon/baby/head-front-sad.png` | cabeça de frente, triste (filhote) | 32x30 | 0.5, 0.85 | transparente | only the head of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, front view facing the viewer, symmetrical, sad eyes, frown |
| `assets/dragon/baby/body-front.png` | tronco de frente (filhote) | 26x24 | 0.5, 0.9 | transparente | only the torso of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, front view, big belly in the middle, no head, no arms, no legs, no wings |
| `assets/dragon/baby/leg-front.png` | perna de frente; usada duas vezes, uma espelhada (filhote) | 13x12 | 0.45, 0.3 | transparente | only one short chubby leg of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, front view, foot with three small white claws pointing at the viewer |
| `assets/dragon/baby/body.png` | tronco (filhote) | 26x24 | 0.5, 0.9 | transparente | only the torso of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, pear shaped, small orange spikes on the back at the left, belly at the right, no head, no arms, no legs, no tail, no wings |
| `assets/dragon/baby/body-back.png` | tronco de costas (filhote) | 26x24 | 0.5, 0.9 | transparente | only the torso of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, seen from behind, orange spikes down the middle, no belly, no head, no arms, no legs, no wings |
| `assets/dragon/baby/tail.png` | cauda; a base fica à direita (filhote) | 26x18 | 0.8, 0.72 | transparente | only the tail of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, thick base at the right, thin at the left, orange leaf shaped tip |
| `assets/dragon/baby/tail-back.png` | cauda de costas; a base fica no alto, no meio (filhote) | 19x14 | 0.5, 0.15 | transparente | only the tail of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, seen from behind, starting at the top center, hanging down and curling to the right, orange leaf shaped tip |
| `assets/dragon/baby/wing-fold.png` | asa em repouso, dobrada sobre as costas; a junta fica embaixo, à direita (filhote) | 28x18 | 0.7857142857142857, 0.7777777777777778 | transparente | only one dragon wing neatly folded along the back, wrist joint pointing up, wing tips pointing back to the left, orange membrane with red shading, green bones, shoulder joint at the bottom right |
| `assets/dragon/baby/wing-wrap.png` | asa enrolada no corpo; a junta fica em cima, à direita (filhote) | 15x23 | 0.7333333333333333, 0.17391304347826086 | transparente | only one dragon wing folded and closed, narrow, hanging down, orange membrane with red shading, green bones, shoulder joint at the top right |
| `assets/dragon/baby/wing-half.png` | asa meio aberta; a junta fica embaixo, à direita (filhote) | 26x24 | 0.8461538461538461, 0.8333333333333334 | transparente | only one dragon wing half open, orange membrane with red shading, green bones, shoulder joint at the bottom right |
| `assets/dragon/baby/wing-up.png` | asa aberta para cima; a junta fica embaixo, à direita (filhote) | 31x35 | 0.8709677419354839, 0.8857142857142857 | transparente | only one dragon wing fully open and raised, tall, orange membrane with red shading, green bones, shoulder joint at the bottom right |
| `assets/dragon/baby/wing-down.png` | asa aberta para baixo; a junta fica em cima, à direita (filhote) | 30x26 | 0.8666666666666667, 0.15384615384615385 | transparente | only one dragon wing fully open on the downstroke, wide, orange membrane with red shading, green bones, shoulder joint at the top right |
| `assets/dragon/baby/arm.png` | braço; usado duas vezes (filhote) | 11x11 | 0.3, 0.3 | transparente | only one short arm of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, shoulder at the top left, small white claws at the bottom right |
| `assets/dragon/baby/leg.png` | perna; usada duas vezes (filhote) | 15x13 | 0.4, 0.3 | transparente | only one short chubby leg of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, round thigh at the top, foot pointing right, small white claws |
| `assets/dragon/baby/leg-back.png` | perna de costas; usada duas vezes, uma espelhada (filhote) | 13x12 | 0.45, 0.3 | transparente | only one short chubby leg of a cute chubby baby dragon, green scales, cream yellow belly, orange fins, small yellow horns, seen from behind, foot pointing slightly right, no claws |

## Dragão jovem (em peças)

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/dragon/teen/head.png` | cabeça normal; as outras saem dela (jovem) | 38x35 | 0.4, 0.85 | transparente | only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, calm closed mouth |
| `assets/dragon/teen/head-happy.png` | cabeça: feliz (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `dragon/teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, happy closed eye, big smile |
| `assets/dragon/teen/head-sad.png` | cabeça: carente (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `dragon/teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, sad teary eye, drooping eyebrow, frown |
| `assets/dragon/teen/head-closed.png` | cabeça: olhos fechados: dormir e piscar (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `dragon/teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, sleeping, closed eye, peaceful |
| `assets/dragon/teen/head-open.png` | cabeça: boca aberta: comer e caçar (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `dragon/teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, open eye, mouth wide open |
| `assets/dragon/teen/head-blow.png` | cabeça: soprando (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `dragon/teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, open eye, puckered lips blowing |
| `assets/dragon/teen/head-angry.png` | cabeça: bravo (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `dragon/teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, angry eye, slanted eyebrow, gritted teeth |
| `assets/dragon/teen/head-sleepy.png` | cabeça: sonolento (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `dragon/teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, half closed sleepy eye, small mouth |
| `assets/dragon/teen/head-yawn.png` | cabeça: bocejando (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `dragon/teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, closed eye, wide open yawning mouth |
| `assets/dragon/teen/head-tongue.png` | cabeça: língua de fora: sede e lamber (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `dragon/teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, open eye, red tongue hanging out |
| `assets/dragon/teen/head-side.png` | cabeça: olhar de lado (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `dragon/teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, eye glancing back over the shoulder |
| `assets/dragon/teen/head-lap.png` | cabeça: bebendo com a língua (jovem) | 38x35 | 0.4, 0.85 | transparente | (a partir de `dragon/teen/head`) only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round head, short snout, one big eye, closed eye, red tongue hanging down to drink |
| `assets/dragon/teen/head-back.png` | cabeça de costas (jovem) | 38x35 | 0.5, 0.85 | transparente | only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, seen from behind, no face visible, orange crest down the middle |
| `assets/dragon/teen/head-front.png` | cabeça de frente (jovem) | 38x35 | 0.5, 0.85 | transparente | only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, front view facing the viewer, symmetrical, open eyes |
| `assets/dragon/teen/head-front-closed.png` | cabeça de frente, olhos fechados (jovem) | 38x35 | 0.5, 0.85 | transparente | only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, front view facing the viewer, symmetrical, closed eyes |
| `assets/dragon/teen/head-front-happy.png` | cabeça de frente, feliz (jovem) | 38x35 | 0.5, 0.85 | transparente | only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, front view facing the viewer, symmetrical, happy closed eyes, smile |
| `assets/dragon/teen/head-front-sad.png` | cabeça de frente, triste (jovem) | 38x35 | 0.5, 0.85 | transparente | only the head of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, front view facing the viewer, symmetrical, sad eyes, frown |
| `assets/dragon/teen/body-front.png` | tronco de frente (jovem) | 31x28 | 0.5, 0.9 | transparente | only the torso of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, front view, big belly in the middle, no head, no arms, no legs, no wings |
| `assets/dragon/teen/leg-front.png` | perna de frente; usada duas vezes, uma espelhada (jovem) | 15x14 | 0.45, 0.3 | transparente | only one short chubby leg of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, front view, foot with three small white claws pointing at the viewer |
| `assets/dragon/teen/body.png` | tronco (jovem) | 31x28 | 0.5, 0.9 | transparente | only the torso of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, pear shaped, small orange spikes on the back at the left, belly at the right, no head, no arms, no legs, no tail, no wings |
| `assets/dragon/teen/body-back.png` | tronco de costas (jovem) | 31x28 | 0.5, 0.9 | transparente | only the torso of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, seen from behind, orange spikes down the middle, no belly, no head, no arms, no legs, no wings |
| `assets/dragon/teen/tail.png` | cauda; a base fica à direita (jovem) | 31x21 | 0.8, 0.72 | transparente | only the tail of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, thick base at the right, thin at the left, orange leaf shaped tip |
| `assets/dragon/teen/tail-back.png` | cauda de costas; a base fica no alto, no meio (jovem) | 22x17 | 0.5, 0.15 | transparente | only the tail of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, seen from behind, starting at the top center, hanging down and curling to the right, orange leaf shaped tip |
| `assets/dragon/teen/wing-fold.png` | asa em repouso, dobrada sobre as costas; a junta fica embaixo, à direita (jovem) | 33x21 | 0.7857142857142857, 0.7777777777777778 | transparente | only one dragon wing neatly folded along the back, wrist joint pointing up, wing tips pointing back to the left, orange membrane with red shading, green bones, shoulder joint at the bottom right |
| `assets/dragon/teen/wing-wrap.png` | asa enrolada no corpo; a junta fica em cima, à direita (jovem) | 18x27 | 0.7333333333333333, 0.17391304347826086 | transparente | only one dragon wing folded and closed, narrow, hanging down, orange membrane with red shading, green bones, shoulder joint at the top right |
| `assets/dragon/teen/wing-half.png` | asa meio aberta; a junta fica embaixo, à direita (jovem) | 31x28 | 0.8461538461538461, 0.8333333333333334 | transparente | only one dragon wing half open, orange membrane with red shading, green bones, shoulder joint at the bottom right |
| `assets/dragon/teen/wing-up.png` | asa aberta para cima; a junta fica embaixo, à direita (jovem) | 37x41 | 0.8709677419354839, 0.8857142857142857 | transparente | only one dragon wing fully open and raised, tall, orange membrane with red shading, green bones, shoulder joint at the bottom right |
| `assets/dragon/teen/wing-down.png` | asa aberta para baixo; a junta fica em cima, à direita (jovem) | 35x31 | 0.8666666666666667, 0.15384615384615385 | transparente | only one dragon wing fully open on the downstroke, wide, orange membrane with red shading, green bones, shoulder joint at the top right |
| `assets/dragon/teen/arm.png` | braço; usado duas vezes (jovem) | 13x13 | 0.3, 0.3 | transparente | only one short arm of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, shoulder at the top left, small white claws at the bottom right |
| `assets/dragon/teen/leg.png` | perna; usada duas vezes (jovem) | 18x15 | 0.4, 0.3 | transparente | only one short chubby leg of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, round thigh at the top, foot pointing right, small white claws |
| `assets/dragon/teen/leg-back.png` | perna de costas; usada duas vezes, uma espelhada (jovem) | 15x14 | 0.45, 0.3 | transparente | only one short chubby leg of a cute slender young dragon, green scales, cream yellow belly, orange fins, curved yellow horns, seen from behind, foot pointing slightly right, no claws |

## Dragão adulto (em peças)

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/dragon/adult/head.png` | cabeça normal; as outras saem dela (adulto) | 46x41 | 0.4, 0.85 | transparente | only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, calm closed mouth |
| `assets/dragon/adult/head-happy.png` | cabeça: feliz (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `dragon/adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, happy closed eye, big smile |
| `assets/dragon/adult/head-sad.png` | cabeça: carente (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `dragon/adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, sad teary eye, drooping eyebrow, frown |
| `assets/dragon/adult/head-closed.png` | cabeça: olhos fechados: dormir e piscar (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `dragon/adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, sleeping, closed eye, peaceful |
| `assets/dragon/adult/head-open.png` | cabeça: boca aberta: comer e caçar (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `dragon/adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, open eye, mouth wide open |
| `assets/dragon/adult/head-blow.png` | cabeça: soprando (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `dragon/adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, open eye, puckered lips blowing |
| `assets/dragon/adult/head-angry.png` | cabeça: bravo (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `dragon/adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, angry eye, slanted eyebrow, gritted teeth |
| `assets/dragon/adult/head-sleepy.png` | cabeça: sonolento (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `dragon/adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, half closed sleepy eye, small mouth |
| `assets/dragon/adult/head-yawn.png` | cabeça: bocejando (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `dragon/adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, closed eye, wide open yawning mouth |
| `assets/dragon/adult/head-tongue.png` | cabeça: língua de fora: sede e lamber (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `dragon/adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, open eye, red tongue hanging out |
| `assets/dragon/adult/head-side.png` | cabeça: olhar de lado (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `dragon/adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, eye glancing back over the shoulder |
| `assets/dragon/adult/head-lap.png` | cabeça: bebendo com a língua (adulto) | 46x41 | 0.4, 0.85 | transparente | (a partir de `dragon/adult/head`) only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round head, short snout, one big eye, closed eye, red tongue hanging down to drink |
| `assets/dragon/adult/head-back.png` | cabeça de costas (adulto) | 46x41 | 0.5, 0.85 | transparente | only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, seen from behind, no face visible, orange crest down the middle |
| `assets/dragon/adult/head-front.png` | cabeça de frente (adulto) | 46x41 | 0.5, 0.85 | transparente | only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, front view facing the viewer, symmetrical, open eyes |
| `assets/dragon/adult/head-front-closed.png` | cabeça de frente, olhos fechados (adulto) | 46x41 | 0.5, 0.85 | transparente | only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, front view facing the viewer, symmetrical, closed eyes |
| `assets/dragon/adult/head-front-happy.png` | cabeça de frente, feliz (adulto) | 46x41 | 0.5, 0.85 | transparente | only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, front view facing the viewer, symmetrical, happy closed eyes, smile |
| `assets/dragon/adult/head-front-sad.png` | cabeça de frente, triste (adulto) | 46x41 | 0.5, 0.85 | transparente | only the head of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, front view facing the viewer, symmetrical, sad eyes, frown |
| `assets/dragon/adult/body-front.png` | tronco de frente (adulto) | 37x34 | 0.5, 0.9 | transparente | only the torso of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, front view, big belly in the middle, no head, no arms, no legs, no wings |
| `assets/dragon/adult/leg-front.png` | perna de frente; usada duas vezes, uma espelhada (adulto) | 18x17 | 0.45, 0.3 | transparente | only one short chubby leg of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, front view, foot with three small white claws pointing at the viewer |
| `assets/dragon/adult/body.png` | tronco (adulto) | 37x34 | 0.5, 0.9 | transparente | only the torso of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, pear shaped, small orange spikes on the back at the left, belly at the right, no head, no arms, no legs, no tail, no wings |
| `assets/dragon/adult/body-back.png` | tronco de costas (adulto) | 37x34 | 0.5, 0.9 | transparente | only the torso of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, seen from behind, orange spikes down the middle, no belly, no head, no arms, no legs, no wings |
| `assets/dragon/adult/tail.png` | cauda; a base fica à direita (adulto) | 37x26 | 0.8, 0.72 | transparente | only the tail of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, thick base at the right, thin at the left, orange leaf shaped tip |
| `assets/dragon/adult/tail-back.png` | cauda de costas; a base fica no alto, no meio (adulto) | 27x20 | 0.5, 0.15 | transparente | only the tail of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, seen from behind, starting at the top center, hanging down and curling to the right, orange leaf shaped tip |
| `assets/dragon/adult/wing-fold.png` | asa em repouso, dobrada sobre as costas; a junta fica embaixo, à direita (adulto) | 39x25 | 0.7857142857142857, 0.7777777777777778 | transparente | only one dragon wing neatly folded along the back, wrist joint pointing up, wing tips pointing back to the left, orange membrane with red shading, green bones, shoulder joint at the bottom right |
| `assets/dragon/adult/wing-wrap.png` | asa enrolada no corpo; a junta fica em cima, à direita (adulto) | 24x37 | 0.7333333333333333, 0.17391304347826086 | transparente | only one dragon wing folded and closed, narrow, hanging down, orange membrane with red shading, green bones, shoulder joint at the top right |
| `assets/dragon/adult/wing-half.png` | asa meio aberta; a junta fica embaixo, à direita (adulto) | 42x38 | 0.8461538461538461, 0.8333333333333334 | transparente | only one dragon wing half open, orange membrane with red shading, green bones, shoulder joint at the bottom right |
| `assets/dragon/adult/wing-up.png` | asa aberta para cima; a junta fica embaixo, à direita (adulto) | 50x56 | 0.8709677419354839, 0.8857142857142857 | transparente | only one dragon wing fully open and raised, tall, orange membrane with red shading, green bones, shoulder joint at the bottom right |
| `assets/dragon/adult/wing-down.png` | asa aberta para baixo; a junta fica em cima, à direita (adulto) | 48x42 | 0.8666666666666667, 0.15384615384615385 | transparente | only one dragon wing fully open on the downstroke, wide, orange membrane with red shading, green bones, shoulder joint at the top right |
| `assets/dragon/adult/arm.png` | braço; usado duas vezes (adulto) | 16x16 | 0.3, 0.3 | transparente | only one short arm of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, shoulder at the top left, small white claws at the bottom right |
| `assets/dragon/adult/leg.png` | perna; usada duas vezes (adulto) | 21x18 | 0.4, 0.3 | transparente | only one short chubby leg of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, round thigh at the top, foot pointing right, small white claws |
| `assets/dragon/adult/leg-back.png` | perna de costas; usada duas vezes, uma espelhada (adulto) | 18x17 | 0.45, 0.3 | transparente | only one short chubby leg of a friendly strong adult dragon, green scales, cream yellow belly, large orange fins, long curved yellow horns, seen from behind, foot pointing slightly right, no claws |

## Enfeites

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/item/hat.png` | chapéu | 22x13 | 0.5, 0.9 | transparente | one dark grey top hat with a red band, side view |
| `assets/item/scarf.png` | cachecol | 22x13 | 0.5, 0.3 | transparente | one red winter scarf with yellow stripes, wrapped, one end hanging at the left |
| `assets/item/glasses.png` | óculos | 17x8 | 0.5, 0.5 | transparente | one pair of round glasses with light blue lenses, side view |
| `assets/item/bow.png` | laço | 18x13 | 0.5, 0.8 | transparente | one red ribbon bow |
| `assets/item/beret.png` | boina | 22x11 | 0.5, 0.85 | transparente | one red beret, side view |
| `assets/item/crown.png` | coroa de flores | 22x9 | 0.5, 0.75 | transparente | one flower crown with orange, yellow, red and white flowers |
| `assets/item/bowtie.png` | gravata-borboleta | 16x10 | 0.2, 0.2 | transparente | one blue bow tie with a yellow knot |
| `assets/item/shades.png` | óculos escuros | 17x8 | 0.5, 0.5 | transparente | one pair of black sunglasses, side view |
| `assets/item/cape.png` | capa | 28x26 | 0.72, 0.16 | transparente | one red hero cape flowing to the left, yellow collar |
| `assets/item/mask.png` | máscara de Carnaval | 21x14 | 0.52, 0.62 | transparente | one purple carnival eye mask with green and yellow feathers at the left |
| `assets/item/bunny.png` | orelhas de coelho, Páscoa | 20x20 | 0.5, 0.9 | transparente | headband with two white bunny ears |
| `assets/item/straw.png` | chapéu de palha, Festa Junina | 28x12 | 0.5, 0.85 | transparente | one yellow straw hat with a red ribbon |
| `assets/item/propeller.png` | boné de hélice, Dia das Crianças | 20x14 | 0.5, 0.85 | transparente | one colorful beanie with a propeller on top |
| `assets/item/santa.png` | gorro de Natal | 22x17 | 0.5, 0.85 | transparente | one red santa hat with white trim, pompom at the left |
| `assets/item/party.png` | chapéu de festa, Ano-Novo | 16x18 | 0.5, 0.9 | transparente | one blue cone party hat with colored stripes and a yellow pompom |

## Casa

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/home/tree.png` | árvore | 56x64 | 0.5, 1 | transparente | one round leafy green tree with a short brown trunk |
| `assets/home/windmill.png` | catavento, na vitrine | 25x60 | 0.5, 1 | transparente | one tall garden pinwheel with four colorful blades |
| `assets/home/windmill-pole.png` | mastro do catavento | 18x52 | 0.5, 1 | transparente | one tall wooden pole for a pinwheel, no blades |
| `assets/home/blades.png` | pás do catavento; giram | 25x25 | 0.5, 1 | transparente | four colorful pinwheel blades, front view |
| `assets/home/rock.png` | pedra com musgo | 34x15 | 0.5, 1 | transparente | one grey boulder with green moss on top, flat top |
| `assets/home/lantern.png` | lanterna | 14x32 | 0.5, 1 | transparente | one garden lantern on a short pole, warm light |
| `assets/home/rug.png` | tapete | 80x8 | 0.5, 1 | transparente | one red woven rug with yellow fringe, seen from the side, very flat |
| `assets/home/fence.png` | cerca florida | 84x17 | 0.5, 1 | transparente | low white picket fence with small colorful flowers, side view |
| `assets/home/toadstool.png` | cogumelo gigante | 32x34 | 0.5, 1 | transparente | one giant red mushroom house with white dots and a small door |
| `assets/home/lights.png` | varal de luzes; o brilho é do jogo | 126x50 | 0.5, 1 | transparente | string of colorful party lights hanging between two wooden poles |
| `assets/home/boat.png` | barquinho da lagoa | 36x30 | 0.5, 1 | transparente | one small red sailboat with white and orange sails, side view |
| `assets/home/swing.png` | balanço, na vitrine | 48x48 | 0.5, 1 | transparente | wooden swing set with one yellow seat, front view |
| `assets/home/swing-frame.png` | armação do balanço | 48x48 | 0.5, 1 | transparente | wooden swing set frame without the seat, front view |
| `assets/home/seat.png` | assento do balanço; balança | 16x32 | 0.5, 0 | transparente | one yellow swing seat hanging from two ropes |
| `assets/home/fountain.png` | fonte; a água é do jogo | 36x30 | 0.5, 1 | transparente | one small grey stone garden fountain with two basins |
| `assets/home/castle.png` | mini castelo | 60x62 | 0.5, 1 | transparente | one small grey stone castle with three towers, red roofs and a yellow flag |
| `assets/home/hearth.png` | lareira; o fogo é do jogo | 38x44 | 0.5, 1 | transparente | one small stone fireplace with a wooden mantel and logs, no fire, front view |
| `assets/home/shelf.png` | estante | 34x42 | 0.5, 1 | transparente | one wooden bookshelf with three rows of colorful books, front view |
| `assets/home/pouf.png` | pufe | 30x17 | 0.5, 1 | transparente | one round blue pouf, side view |
| `assets/home/table.png` | mesinha | 32x22 | 0.5, 1 | transparente | one small wooden table with a mug and cookies, side view |
| `assets/home/lamp.png` | luminária; a luz é do jogo | 18x42 | 0.5, 1 | transparente | one floor lamp with a yellow shade, turned off |
| `assets/home/vase.png` | vaso de planta | 22x32 | 0.5, 1 | transparente | one potted green plant in a clay pot |
| `assets/home/basket.png` | cesto de brinquedos | 26x20 | 0.5, 1 | transparente | one wicker basket full of toys, side view |
| `assets/home/cushions.png` | almofadas | 44x12 | 0.5, 1 | transparente | three soft cushions on the floor: red, yellow and green |
| `assets/home/painting.png` | quadro | 26x20 | 0.5, 1 | transparente | one small framed painting of a sunset over hills |
| `assets/home/clock.png` | relógio de parede; os ponteiros são do jogo | 18x26 | 0.5, 1 | transparente | one wooden wall clock without hands, small pendulum |
| `assets/home/telescope.png` | telescópio | 30x32 | 0.5, 1 | transparente | one blue and gold telescope on a wooden tripod pointing up to the right |
| `assets/home/bed-leaf.png` | ninho de folhas, caminha (filhote) | 50x16 | 0.5, 1 | transparente | round nest of leaves and twigs, side view, low and wide |
| `assets/home/bed-leaf-teen.png` | ninho de folhas, caminha (jovem) | 60x18 | 0.5, 1 | transparente | round nest of leaves and twigs, side view, low and wide, medium size |
| `assets/home/bed-leaf-adult.png` | ninho de folhas, caminha (adulto) | 74x21 | 0.5, 1 | transparente | round nest of leaves and twigs, side view, low and wide, extra large and wide |
| `assets/home/bed-cushion.png` | almofadão, caminha (filhote) | 50x16 | 0.5, 1 | transparente | big round blue cushion with yellow tassels, side view, low and wide |
| `assets/home/bed-cushion-teen.png` | almofadão, caminha (jovem) | 60x18 | 0.5, 1 | transparente | big round blue cushion with yellow tassels, side view, low and wide, medium size |
| `assets/home/bed-cushion-adult.png` | almofadão, caminha (adulto) | 74x21 | 0.5, 1 | transparente | big round blue cushion with yellow tassels, side view, low and wide, extra large and wide |
| `assets/home/bed-cloud.png` | nuvem, caminha (filhote) | 50x16 | 0.5, 1 | transparente | fluffy white cloud bed, side view, low and wide |
| `assets/home/bed-cloud-teen.png` | nuvem, caminha (jovem) | 60x18 | 0.5, 1 | transparente | fluffy white cloud bed, side view, low and wide, medium size |
| `assets/home/bed-cloud-adult.png` | nuvem, caminha (adulto) | 74x21 | 0.5, 1 | transparente | fluffy white cloud bed, side view, low and wide, extra large and wide |

## Petiscos

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/treat/chili.png` | pimenta | 14x14 | 0.5, 1 | transparente | one red chili pepper |
| `assets/treat/icecream.png` | sorvete | 14x14 | 0.5, 1 | transparente | one pink ice cream cone |
| `assets/treat/mushroom.png` | cogumelo | 14x14 | 0.5, 1 | transparente | one red mushroom with white dots |
| `assets/treat/cheesebread.png` | pão de queijo | 14x14 | 0.5, 1 | transparente | one round golden cheese bread |

## Objetos e ratinho

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/thing/mouse-1.png` | ratinho, quadro 1 | 20x12 | 0.5, 1 | transparente | cute small grey mouse running to the right, side view, long pink tail |
| `assets/thing/mouse-2.png` | ratinho, quadro 2 | 20x12 | 0.5, 1 | transparente | (a partir de `thing/mouse-1`) cute small grey mouse running to the right, side view, legs apart, long pink tail |
| `assets/thing/coin.png` | moeda | 10x10 | 0.5, 1 | transparente | one shiny gold coin, front view, no text, no symbol |
| `assets/thing/ball.png` | bolinha | 12x12 | 0.5, 0.5 | transparente | one red rubber ball with a yellow stripe |
| `assets/thing/bone.png` | osso | 16x8 | 0.5, 1 | transparente | one white cartoon bone, side view |
| `assets/thing/kibble.png` | tigela de ração | 18x9 | 0.5, 1 | transparente | small blue pet bowl full of brown kibble, side view |
| `assets/thing/meat.png` | carne assada | 18x14 | 0.5, 1 | transparente | cartoon roasted meat on a bone, bone at the right |
| `assets/thing/meat-raw.png` | carne crua | 18x14 | 0.5, 1 | transparente | cartoon raw pink meat on a bone, bone at the right |
| `assets/thing/meat-ice.png` | carne congelada | 18x14 | 0.5, 1 | transparente | cartoon raw meat frozen inside a light blue ice block |
| `assets/thing/meat-toast.png` | carne tostada pelo choque | 18x14 | 0.5, 1 | transparente | cartoon very toasted dark meat on a bone, bone at the right |
| `assets/thing/meat-herbs.png` | carne temperada com ervas | 18x14 | 0.5, 1 | transparente | cartoon roasted meat on a bone covered with green herbs, bone at the right |
| `assets/thing/crystal-1.png` | cristal de gelo, etapa 1 de 3 | 24x30 | 0.5, 1 | transparente | one small glowing blue ice crystal |
| `assets/thing/crystal-2.png` | cristal de gelo, etapa 2 de 3 | 24x30 | 0.5, 1 | transparente | a medium cluster of glowing blue ice crystals |
| `assets/thing/crystal-3.png` | cristal de gelo, etapa 3 de 3 | 24x30 | 0.5, 1 | transparente | a tall cluster of glowing blue ice crystals |
| `assets/thing/shroom.png` | cogumelo de luz | 13x14 | 0.5, 1 | transparente | one glowing green mushroom with white dots and white stem |
| `assets/thing/shroom-off.png` | cogumelo apagado | 13x14 | 0.5, 1 | transparente | one small dull grey mushroom |
| `assets/thing/puddle.png` | poça do cristal derretido | 24x9 | 0.5, 1 | transparente | one small flat puddle of water, side view |
| `assets/thing/cloud-light.png` | nuvem clara; a primeira é também a da neve | 72x26 | 0.5, 0.5 | transparente | one fluffy white cloud with a flat shaded bottom |
| `assets/thing/cloud-dark.png` | nuvem escura; a primeira é também a da chuva | 72x26 | 0.5, 0.5 | transparente | one dark grey storm cloud with a flat darker bottom |
| `assets/thing/cloud-light-2.png` | nuvem clara; a primeira é também a da neve | 54x20 | 0.5, 0.5 | transparente | one fluffy white cloud with a flat shaded bottom |
| `assets/thing/cloud-dark-2.png` | nuvem escura; a primeira é também a da chuva | 54x20 | 0.5, 0.5 | transparente | one dark grey storm cloud with a flat darker bottom |
| `assets/thing/cloud-light-3.png` | nuvem clara; a primeira é também a da neve | 92x24 | 0.5, 0.5 | transparente | one fluffy white cloud with a flat shaded bottom |
| `assets/thing/cloud-dark-3.png` | nuvem escura; a primeira é também a da chuva | 92x24 | 0.5, 0.5 | transparente | one dark grey storm cloud with a flat darker bottom |
| `assets/thing/pond.png` | lagoa: só a margem esquerda; a direita segue para fora da tela, e a superfície fica rente ao chão | 80x14 | 0, 0 | transparente | edge of a lake of clear blue water sunk into the ground, side cross-section: sloping bank at the left, deep water continuing to the right edge, flat water surface at the top edge |
| `assets/thing/pond-ice.png` | gelo por cima da lagoa | 80x14 | 0, 0 | transparente | thin sheet of light blue ice with white streaks over the edge of a lake, side cross-section, sloping bank at the left, flat top |
| `assets/thing/bed.png` | caminha (filhote) | 50x16 | 0.5, 1 | transparente | round red pet bed with a cream cushion, side view, low and wide |
| `assets/thing/bed-teen.png` | caminha (jovem) | 60x18 | 0.5, 1 | transparente | round red pet bed with a cream cushion, side view, low and wide, medium size |
| `assets/thing/bed-adult.png` | caminha (adulto) | 74x21 | 0.5, 1 | transparente | round red pet bed with a cream cushion, side view, low and wide, extra large and wide |
| `assets/thing/melon.png` | fatia de melancia, a comida da capivara | 16x12 | 0.5, 1 | transparente | one slice of watermelon, red with black seeds and green rind, side view |
| `assets/thing/grass.png` | tufo de capim; encolhe enquanto ele pasta | 16x12 | 0.5, 1 | transparente | one small tuft of fresh green grass, side view |
| `assets/thing/logs.png` | lenha | 24x9 | 0.5, 1 | transparente | small pile of two crossed wooden logs for a campfire, no fire |
| `assets/thing/ashes.png` | cinzas | 24x9 | 0.5, 1 | transparente | small pile of grey ashes of a burnt out campfire |
| `assets/thing/fire-1.png` | fogueira, quadro 1 | 18x22 | 0.5, 1 | transparente | one campfire flame, red orange and yellow, no logs |
| `assets/thing/fire-2.png` | fogueira, quadro 2 | 18x22 | 0.5, 1 | transparente | one campfire flame leaning right, red orange and yellow, no logs |
| `assets/thing/fire-3.png` | fogueira, quadro 3 | 18x22 | 0.5, 1 | transparente | one campfire flame leaning left, red orange and yellow, no logs |
| `assets/thing/flower.png` | flor | 9x12 | 0.5, 1 | transparente | one small orange flower with a green stem |
| `assets/thing/hoard-1.png` | tesouro, tamanho 1 de 5 | 40x22 | 0.5, 1 | transparente | a few scattered gold coins, side view |
| `assets/thing/hoard-2.png` | tesouro, tamanho 2 de 5 | 40x22 | 0.5, 1 | transparente | a small pile of gold coins, side view |
| `assets/thing/hoard-3.png` | tesouro, tamanho 3 de 5 | 40x22 | 0.5, 1 | transparente | a pile of gold coins, side view |
| `assets/thing/hoard-4.png` | tesouro, tamanho 4 de 5 | 40x22 | 0.5, 1 | transparente | a big pile of gold coins with a red gem, side view |
| `assets/thing/hoard-5.png` | tesouro, tamanho 5 de 5 | 40x22 | 0.5, 1 | transparente | a huge treasure pile of gold coins with a red gem, side view |
| `assets/thing/bug-1.png` | borboleta, quadro 1 | 9x8 | 0.5, 0.5 | transparente | one tiny orange butterfly, wings open |
| `assets/thing/bug-2.png` | borboleta, quadro 2 | 9x8 | 0.5, 0.5 | transparente | one tiny orange butterfly, wings closed |
| `assets/thing/book.png` | livro aberto de perfil, com as páginas para a esquerda; a capa muda de cor | 20x22 | 0.5, 0.5 | transparente | one open magic book in side view, tilted, red cover facing the viewer, white pages facing left, held up for a reader at the left |
| `assets/thing/candle.png` | castiçal; a vela é desenhada pelo jogo | 10x7 | 0.5, 1 | transparente | one small brass candle holder, no candle |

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
| `assets/icon/focus.png` | Foco | 16x16 | 0.5, 0.5 | transparente | simple game icon, open book with white pages |
| `assets/icon/spirit.png` | Humor bom | 16x16 | 0.5, 0.5 | transparente | simple game icon, round yellow smiling face |
| `assets/icon/spirit-mid.png` | Humor médio | 16x16 | 0.5, 0.5 | transparente | simple game icon, round yellow face with a straight mouth |
| `assets/icon/spirit-low.png` | Humor baixo | 16x16 | 0.5, 0.5 | transparente | simple game icon, round grey sad face with a small tear |

## Cenário

| Arquivo | O que é | Tamanho final | Apoio | Fundo | Prompt |
|---|---|---|---|---|---|
| `assets/bg/sky-day.png` | céu de dia | 256x112 | 0, 0 | opaco | clear blue sky gradient, no clouds, empty, no ground, seamless horizontally |
| `assets/bg/sky-pale.png` | céu de neve e de neblina | 256x112 | 0, 0 | opaco | pale white blue winter sky gradient, no clouds, empty, no ground, seamless horizontally |
| `assets/bg/sky-lead.png` | céu de chuva e de tempestade | 256x112 | 0, 0 | opaco | dark lead grey stormy sky gradient, no clouds, empty, no ground, seamless horizontally |
| `assets/bg/sky-hot.png` | céu de calor | 256x112 | 0, 0 | opaco | very hot orange summer sky gradient, no clouds, no sun, empty, no ground, seamless horizontally |
| `assets/bg/sky-warm.png` | céu de primavera | 256x112 | 0, 0 | opaco | warm spring sky gradient from light blue to pale yellow, no clouds, empty, no ground, seamless horizontally |
| `assets/bg/sky-dusk.png` | céu do amanhecer e do entardecer | 256x112 | 0, 0 | opaco | sunset sky gradient from dark blue to orange and yellow, empty, no ground, seamless horizontally |
| `assets/bg/sky-night.png` | céu da noite | 256x112 | 0, 0 | opaco | dark blue night sky with small stars, empty, no moon, no ground, seamless horizontally |
| `assets/bg/range.png` | serra distante, a camada que menos anda; fundo transparente no alto | 256x48 | 0, 0 | transparente | very distant pale mountain range fading into white mist at the bottom, seamless horizontally, plain empty sky above |
| `assets/bg/hills.png` | montanhas; fundo transparente no alto | 256x48 | 0, 0 | transparente | grey blue mountains with lit and shaded slopes, seamless horizontally, plain empty sky above |
| `assets/bg/woods.png` | colinas com bosque; fundo transparente no alto | 256x30 | 0, 0 | transparente | low green hills with groups of small pines and round trees, seamless horizontally, plain empty sky above |
| `assets/bg/bushes.png` | arbustos atrás do gramado; fundo transparente no alto | 256x16 | 0, 0 | transparente | a row of round dark green bushes, seamless horizontally, empty above |
| `assets/bg/meadow.png` | gramado; vai do fundo do quintal até a frente. Os 9 pixels do alto são o capim do horizonte, com fundo vazio | 256x52 | 0, 0 | transparente | green grass field seen from slightly above, soft patches of darker and lighter grass, small grass blades and tiny flowers, uneven tufts of tall grass along the top edge with transparent background above them, seamless horizontally |
| `assets/bg/ground.png` | chão; a grama fica nos 4 pixels do alto | 128x20 | 0, 0 | opaco | side view of a grass strip on top of dark purple soil, seamless horizontally |
