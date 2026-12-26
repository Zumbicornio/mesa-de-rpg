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

**Do livro do mestre (acrescentados em 26/12, a partir do livro de 2014):**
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

No mesmo dia, o usuário trocou o livro do mestre de 2014 pelo de 2024. Os 26 itens existem no de 2024 e os textos foram conferidos e ajustados para ele.

O que mudou em 2024:
- O Globo Flutuante não exige sintonia.
- A Pomada só cura PV e Envenenado.
- A Armadura do Marinheiro recupera 1d4 PV a 0 PV debaixo da água.
- O Bastão de Tentáculos causa dano Psíquico e Contém o alvo.
- A Espada da Resposta não exige alinhamento.
- A Harpa Menor tem Tempestade de Gelo no lugar de Controlar o Clima.
- O Rubi do Mago de Guerra exige sintonia por um conjurador.
- A Espada Tocada pela Lua aceita glaive.
- A Vela das Profundezas não se apaga na água.

## Não colocados

Ficaram de fora os artefatos e as armas com nome e personalidade próprios do livro do mestre.
São únicos, levam nomes da marca e não saem em tesouro.

O livro de 2024 tem ainda cerca de 65 itens que o QG não tem, quase todos comuns curiosos. Eles não foram acrescentados: esperam a decisão do usuário.

## O que fazer na validação (etapa do app)

1. Para cada item da lista, decidir uma destas opções:
   - tirar o item;
   - trocar por um item próprio com outro nome e outra regra;
   - manter, se a licença permitir.
2. Tirar o nome da lista `MESA_ITENS_FORA` e da raridade em `MESA_ITENS_RAR`.
3. Se o item tiver efeito na ficha, tirar também de `ITEM_EF` (mesa.html), `CARGAS` e `POCOES` (mesa-itens.js).
4. Masmorras salvas que já sorteiam o item continuam com o nome no tesouro, mas sem a descrição. Conferir nelas.

## Tesouro

Em 26/12 o tesouro das masmorras passou para as tabelas do livro do mestre de 2024: covil do chefe, raridade por faixa, gemas e as cinco faixas de obras de arte. Os nomes das gemas são os das pedras. As obras de arte têm descrições inventadas, não as do livro.
