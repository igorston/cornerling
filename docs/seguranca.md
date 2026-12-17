# Nota para a equipe de segurança

O Cornerling é um bichinho virtual que roda em uma página do navegador. Esta nota resume o que ele faz e o que não faz.

| Pergunta | Resposta |
|---|---|
| Instala algo? | Não. Não há executável, serviço, extensão nem pedido de administrador |
| Acessa a rede? | O site baixa a própria página do GitHub Pages. Depois disso, e sempre no arquivo local, não faz nenhuma requisição |
| Envia dados? | Não. Não há servidor, cadastro, cookies, telemetria nem anúncios |
| Pede permissões? | Não. Não usa localização, câmera, microfone, notificações nem área de transferência |
| Vê outros programas? | Não. Uma página não tem acesso à tela nem ao teclado de outros programas |
| Lê ou grava arquivos? | Só quando a pessoa baixa ou abre uma cópia de segurança do pet, um arquivo de texto |
| O que guarda? | O estado do pet e as preferências, no `localStorage` do navegador |
| Como fica por cima das janelas? | Com a API padrão [Document Picture-in-Picture](https://developer.mozilla.org/docs/Web/API/Document_Picture-in-Picture_API), após um clique |

## Como conferir

- O código está todo em `src/`, sem ofuscação. O `Cornerling.html` é gerado a partir dele por `npm run build`.
- A publicação do site é feita pelo GitHub Actions, em [.github/workflows/pages.yml](../.github/workflows/pages.yml).
- Os testes em `tests/e2e/` verificam que não há requisições de rede.
- As bibliotecas incluídas e suas licenças estão em [THIRD-PARTY.md](../THIRD-PARTY.md). Elas vêm do npm, com versões fixadas em `package-lock.json`.

Se o site for bloqueado, o arquivo `Cornerling.html` funciona sozinho, sem internet.
