/**
 * O que mudou, para quem já joga: aparece uma vez no menu inicial, até a pessoa ler. Das mais novas às mais antigas.
 * Só entra o que dá para ver ou usar, em uma frase. Cada publicação com novidade ganha o próximo número.
 */
export const NEWS: { n: number; list: [what: string, how: string][] }[] = [
  {
    n: 2, list: [
      ['Dentro da casinha', 'clique na moradia, ou aperte C, para ver o lado de dentro. Cada nível tem o seu cômodo.'],
      ['Móveis', 'dez novos, na Lojinha, todos com uso: lareira, estante, pufe, relógio e outros.'],
    ],
  },
  {
    n: 1, list: [
      ['Cachorro', 'um terceiro animal: busca a bolinha, desenterra ossos e abana o rabo. Dá para trocar em Opções, sem perder o seu pet.'],
      ['Capivaras de cinco pelagens', 'castanha, dourada, escura, acinzentada ou malhada, que passam de pai para filho.'],
      ['Raros', 'de vez em quando nasce um albino ou um brilhante, e a chance é maior em família.'],
      ['Carinho com resposta', 'ele reage à cabeça, à barriga, às costas e ao rabo, e cada um do seu jeito. Passar o mouse de um lado para o outro também vale.'],
      ['Arremesso', 'na brincadeira, segure a bolinha, puxe e solte.'],
      ['Estações do ano', 'o quintal muda no outono, no inverno, na primavera e no verão, e ele nota.'],
      ['Visitas que brincam', 'os dois passeiam, jogam a bolinha, bebem e cochilam juntos.'],
      ['Cópia automática', 'em Opções, o jogo pode guardar tudo em um arquivo do seu computador.'],
      ['Tempo da cidade', 'com uma cidade escolhida, o jogo já abre com a última leitura ou a previsão dela, e nunca com um tempo inventado.'],
      ['Telescópio de dia', 'agora ele também serve para ver pássaros e montanhas.'],
    ],
  },
];
