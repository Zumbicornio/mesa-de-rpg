# Itens mágicos para validar antes do app

Decisão do usuário em 26/12/2026: os itens do livro do mestre podem ficar no QG, **marcados para validar quando o QG virar app**.
O app final só leva conteúdo livre (livro de regras livre 5.2.1 + conteúdo próprio).

No código, a marca é a lista `window.MESA_ITENS_FORA`, em `MESA DE RPG/dados-itens.js`.
Os textos de todos os itens são resumos próprios. Nenhum trecho dos livros foi copiado.

## Fora do livro de regras livre (26 itens)

**Comuns que o QG já tinha:**
- Espada Tocada pela Lua
- Manto de Muitas Modas
- Amuleto Mecânico
- Chave Misteriosa
- Rubi do Mago de Guerra
- Vela das Profundezas
- Grimório Durável

**Do livro do mestre de 2014 (acrescentados em 26/12):**
- Jarra Alquímica (incomum)
- Gorro de Respirar na Água (incomum)
- Globo Flutuante (incomum)
- Pomada Restauradora (incomum)
- Armadura do Marinheiro (incomum)
- Poção de Sopro de Fogo (incomum)
- Bastão do Guardião do Pacto +1, +2 e +3 (incomum, rara e muito rara)
- Sela do Cavaleiro (incomum)
- Espada da Resposta (lendária)
- Bastão de Tentáculos (rara)
- Instrumento dos Bardos, 7 tipos:
  - Alaúde, Bandurra e Cítola (incomuns)
  - Bandolim e Lira (raros)
  - Harpa Menor (muito rara)
  - Harpa Maior (lendária)

Os nomes estão em português e são descritivos, sem os nomes próprios do livro.

## Não colocados

Ficaram de fora os artefatos e as armas com nome e personalidade próprios do livro do mestre de 2014.
São únicos, levam nomes da marca e não saem em tesouro.

## O que fazer na validação (etapa do app)

1. Para cada item da lista, decidir uma destas opções:
   - tirar o item;
   - trocar por um item próprio com outro nome e outra regra;
   - manter, se a licença permitir.
2. Tirar o nome da lista `MESA_ITENS_FORA` e da raridade em `MESA_ITENS_RAR`.
3. Se o item tiver efeito na ficha, tirar também de `ITEM_EF` (mesa.html), `CARGAS` e `POCOES` (mesa-itens.js).
4. Masmorras salvas que já sorteiam o item continuam com o nome no tesouro, mas sem a descrição. Conferir nelas.

## Lembrete

O tesouro (moedas e raridades) segue como está: parte é a tabela de 2014, parte parece ser a de 2024.
O usuário pediu para ser lembrado de atualizar para 2024.
Para isso, é preciso a tabela de tesouro de 2024 do livro dele (páginas 121 e 218).
