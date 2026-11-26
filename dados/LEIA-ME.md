# Lista de serviços (dados/servicos.json)

Todos os serviços do site vêm deste arquivo: menu suspenso, cartões da página inicial,
lista da página Serviços e opções do formulário. Não precisa mexer em HTML nem em JS.

## Como editar
- **Mudar um texto:** altere `titulo`, `chamada` (frase de destaque) ou `descricao` do serviço.
- **Adicionar um serviço:** copie um bloco `{ ... }` dentro de `servicos` e mude os campos.
  O `id` deve ser único, sem espaços nem acentos (ex.: `"peeling-de-diamante"`).
- **Remover:** apague o bloco do serviço (cuidado com as vírgulas entre os blocos).
- **Lista com marcadores** (como na Carboxiterapia): preencha `"lista": ["Item 1", "Item 2"]`; sem lista, deixe `[]`.
- `resumo` é o texto curto do cartão da categoria na página inicial.

## Testar no computador
O navegador não deixa um arquivo `.json` ser lido quando o site é aberto com duplo clique.
Para testar localmente, use um servidor simples: na pasta do site, rode `python3 -m http.server`
e abra `http://localhost:8000`, ou use a extensão **Live Server** do VS Code.
Publicado (GitHub Pages, Netlify etc.) funciona normalmente.
