# WorkCompanion

Um dragãozinho 16-bits que vive em uma janelinha sempre visível, se vira sozinho enquanto você trabalha, cresce e deixa descendentes.

## Como usar

1. Abra `WorkCompanion.html` no Edge ou no Chrome (dois cliques).
2. Clique em **Soltar a janelinha** ou em qualquer lugar da página. Ela fica por cima dos outros programas.
3. Arraste-a para o canto que preferir e minimize a aba de origem. **Não feche a aba:** a janelinha fecha junto.

A barra aparece ao passar o mouse, ao tocar ou pelo teclado (Tab). Clicar no dragão é carinho. Com a bolinha em jogo, clique no cenário para jogá-la ali.

| Tecla | Ação |
|---|---|
| 1 a 5 | Alimentar, dar água, brincar, fazer carinho, dormir ou acordar |
| 6 | Modo quieto: ele deita e para tudo |
| M | Menu, lojinha e álbum |
| Esc | Fecha o painel |

No menu: nome, barra sempre visível, texto maior, menos movimento, atalhos, pausas e cópia de segurança.

## Como ele é

**Ele não fala.** Fome, sede, sono, tédio, carência, orgulho e irritação aparecem no corpo e no rosto.

**Ele tem paciência, mas não muita.** Termina o que está fazendo antes de atender outro pedido. Se você repetir o mesmo pedido ou insistir quando ele está satisfeito, ele se irrita, e pode soprar na barra. Os botões se recuperam aos poucos.

**Sozinho,** ele dorme, bebe, caça um ratinho, assa a comida, brinca, plana, acende uma fogueira à noite e busca moedas quando está entediado e sem atenção. Moeda no chão vem antes de qualquer pedido.

| Elemento | Sopro | Efeito |
|---|---|---|
| Normal e Fogo | Fogo | Assam a comida e acendem a fogueira |
| Gelo | Ar gelado | Traz um inverno passageiro |
| Terra | Poeira | Brotam flores |
| Trovão | Faíscas | Chuva com raios ao longe |

## A vida dele

O tempo passa pelo relógio, com a janela aberta ou fechada.

| Fase | Quando |
|---|---|
| Filhote | Até 2 dias |
| Jovem | De 2 a 7 dias |
| Adulto | A partir de 7 dias. Todo dragão é imortal |
| Ovo | Aos 15 dias; abre depois de 3 horas, ou menos se você o aquecer |

O ovo só abre quando você clicar. O adulto se despede, voa para o horizonte e manda cartões-postais. O filhote pode puxar ao pai no elemento e no temperamento.

Voltar depois de muito tempo nunca encontra um dragão em apuros. Os enfeites da lojinha vão embora com o dono; os de época (Carnaval, Páscoa, Festa Junina, Dia das Crianças, Natal e Ano-Novo) ficam na casa.

## Seus dados

Tudo é salvo a cada poucos segundos no navegador, em duas cópias. Se o navegador limpar os dados, ou se você trocar de navegador ou de máquina, o dragão não vai junto: baixe uma **cópia de segurança** no menu de vez em quando.

## O que o navegador não permite

- Tirar a faixa fina no topo da janelinha.
- Abrir a janelinha sem um clique ou tecla.
- Fundo transparente.

## Para a equipe de segurança

- É um arquivo HTML local. Não há executável, instalação, serviço, extensão nem servidor.
- Não faz nenhuma requisição de rede. Há testes automáticos que conferem isso.
- Não pede permissões, e não lê tela, teclado de outros programas nem área de transferência.
- Só lê ou grava arquivo quando o usuário baixa ou abre uma cópia de segurança.
- Guarda o estado do dragão e as preferências no `localStorage` do navegador.
- A janela sempre visível usa a API padrão [Document Picture-in-Picture](https://developer.mozilla.org/docs/Web/API/Document_Picture-in-Picture_API).
- O código-fonte está em `src/`. O desenvolvimento usa pacotes públicos do npm; o uso diário, não.

## Desenvolvimento

```bash
npm install
npm run dev          # desenvolvimento
npm test             # regras do dragão (use o PowerShell; no Git Bash o Vitest pode falhar ao iniciar)
npm run build        # gera o WorkCompanion.html
npm run test:e2e     # testa o WorkCompanion.html no Edge e salva telas em test-results/telas
```

Os testes de navegador abrem janelas na terceira tela. Em outra máquina, defina `PW_WINDOW=0,0`.

Para trocar a arte por imagens de IA, veja [art-kit/README.md](art-kit/README.md).
