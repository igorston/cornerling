# Nota para a equipe de segurança

O Cornerling é um bichinho virtual que roda em uma página do navegador. Esta nota resume o que ele faz e o que não faz.

| Pergunta | Resposta |
|---|---|
| Instala algo? | Não. Não há executável, serviço, extensão nem pedido de administrador |
| Acessa a rede? | O site baixa a própria página do GitHub Pages. Depois disso, e sempre no arquivo local, não faz nenhuma requisição, a menos que a pessoa ligue o tempo da cidade (veja abaixo) |
| Envia dados? | Não. Não há servidor próprio, cadastro, cookies, telemetria nem anúncios |
| Pede permissões? | Só para gravar em um arquivo, e só se a pessoa ligar a cópia automática (veja a linha abaixo). Não usa localização, câmera, microfone, notificações nem área de transferência |
| Vê outros programas? | Não. Uma página não tem acesso à tela nem ao teclado de outros programas |
| Lê ou grava arquivos? | Só a cópia de segurança do pet, um arquivo de texto. Quando a pessoa baixa ou abre uma cópia ou, se ela ligar a cópia automática, em **um único arquivo**, escolhido por ela na janela do sistema. O navegador pede a permissão, grava direto no disco e não dá acesso a nenhum outro arquivo. Vem desligada, e nada é enviado. A empresa pode bloquear o recurso pela política `DefaultFileSystemWriteGuardSetting` do Edge e do Chrome; o resto do jogo continua igual |
| O que guarda? | O estado do pet e as preferências, no `localStorage` do navegador. Com a cópia automática ligada, também a referência ao arquivo escolhido, no IndexedDB |
| Como fica por cima das janelas? | Com a API padrão [Document Picture-in-Picture](https://developer.mozilla.org/docs/Web/API/Document_Picture-in-Picture_API), após um clique |

Em Opções há dois links comuns, para o Open-Meteo e para a página de sugestões no GitHub. Eles só abrem com um clique, em outra aba, sem enviar nada do jogo nem dizer de onde vieram (`noreferrer`).

## A única opção que usa a internet

Em Opções, "Tempo lá fora" vem em **Imaginário, sem internet**. Se a pessoa escolher uma cidade da lista, o jogo passa a fazer, uma vez por hora, uma consulta como esta:

```
GET https://api.open-meteo.com/v1/forecast?latitude=-15.8&longitude=-47.9&current=weather_code,wind_speed_10m,temperature_2m&hourly=weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7
```

- Pede o tempo, o vento e a temperatura de agora, e a previsão de 7 dias, no fuso da própria cidade (`timezone=auto`). A resposta tem cerca de 5 KB.
- Para saber se é calor ou frio fora do comum, o jogo compara com a temperatura normal da cidade em cada mês. Essa tabela já vem dentro do jogo (`src/data/normals.ts`); não há consulta extra.
- A coordenada é a da cidade escolhida, arredondada em cerca de 10 km. Não usa GPS nem a localização do computador.
- Vai sem cookies e sem a página de origem (`no-referrer`). Como em qualquer acesso, o serviço vê o endereço IP da rede.
- Nada sobre a pessoa, o computador ou o pet é enviado.
- Se o endereço estiver bloqueado ou sem resposta, o jogo segue a previsão que já tinha guardado e, sem ela, o céu de costume da cidade naquele mês (outra tabela que vem dentro do jogo). Não mostra erro nem insiste antes de uma hora.
- A última resposta fica guardada no navegador, com as opções. Reabrir o jogo dentro da mesma hora não faz outra consulta.
- Todo o acesso à rede está em um único arquivo: [src/net/weather.ts](../src/net/weather.ts).

## Como conferir

- O código está todo em `src/`, sem ofuscação. O `Cornerling.html` é gerado a partir dele por `npm run build`.
- A publicação do site é feita pelo GitHub Actions, em [.github/workflows/pages.yml](../.github/workflows/pages.yml).
- Os testes em `tests/e2e/` verificam que não há requisições de rede com a opção desligada, e que há só uma por hora, para esse endereço, com ela ligada.
- As bibliotecas incluídas e suas licenças estão em [THIRD-PARTY.md](../THIRD-PARTY.md). Elas vêm do npm, com versões fixadas em `package-lock.json`.

Se o site for bloqueado, o arquivo `Cornerling.html` funciona sozinho, sem internet.
