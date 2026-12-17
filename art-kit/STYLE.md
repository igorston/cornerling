# Estilo das artes

## O visual
- **Pixel art 16-bits**, era SNES: pixels grandes e nítidos, contorno escuro de 1 pixel (`#1a1c2c`), dois tons por cor.
- **Luz** do alto, à direita. **Tudo olha para a direita**; o jogo espelha quando precisa.
- **Paleta:** as 16 cores de `palette.json` (Sweetie 16). O acabamento converte sozinho.
- **O dragão:** bebê, gordinho, verde, barriga creme, barbatanas e asas laranja, chifres amarelos.
- **As três idades são o mesmo dragão:** o jovem é mais esguio, o adulto tem chifres e asas maiores.
- **Sempre em verde:** as cores de gelo, fogo, terra e trovão são trocadas pelo jogo, pela paleta. Uma peça fora da paleta não troca.
- **Nunca:** texto, logotipos, personagens existentes.

## Modelo e configurações
- **Modelo:** SDXL 1.0 base. Um modelo ou LoRA de pixel art para SDXL deve melhorar; troque com `--checkpoint`.
- **Amostrador:** `dpmpp_2m`, agendador `karras`, 30 passos, CFG 6.
- **Contorno:** ControlNet de rabisco, força 0,7 até 70% dos passos. Mantém cada peça na forma que o jogo espera.

Estes valores são um ponto de partida: ainda não foram testados com imagens reais. Anote aqui o que funcionar.

## Por que o dragão é em peças
A IA muda a aparência de um quadro para o outro. Com uma peça de cada, o jogo anima e o dragão continua o mesmo. Em cada idade, as outras 10 cabeças partem da normal e redesenham só o olho e a boca.

## O que conferir
- **Cabeça normal primeiro:** as outras dez saem dela.
- **Juntas:** a base da cauda à direita; a junta da asa embaixo, à direita; o ombro no alto do braço; a coxa no alto da perna.
- **Peça isolada:** um "tronco" não pode vir com cabeça ou braços.
- **Cores iguais entre as peças:** o verde da perna e o do tronco se tocam.
- **De costas:** `head-back` e `body-back` não podem ter rosto nem barriga.
- **Enfeites:** só o objeto, sem cabeça nem dragão.
- **Tesouro:** os cinco tamanhos precisam parecer o mesmo monte crescendo.
- **Catavento:** o mastro sem pás, e as pás sem mastro; o jogo junta os dois.
- **Céus sem nuvens:** o jogo desenha as nuvens por cima, e troca o céu conforme o tempo.
- **Cenário:** as laterais precisam emendar. Se aparecer uma linha vertical, gere outra semente.
- **`fx/zzz` e ícones pequenos:** o desenho do jogo costuma ficar mais nítido do que o da IA.
