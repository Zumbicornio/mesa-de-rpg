# QG do Aventureiro: Compêndio, importar ficha e armadilhas no mapa

Pedido de 2026-12-23: "pode fazer o compêndio, importar ficha; depois quero que as armadilhas sejam postas em blocos no mapa, e não só na descrição da sala".
Feito no ramo `compendio`, testado no artifact de testes antes de ir ao QG.

## Fase 0: decisões do usuário (23/12)

| # | Pergunta | Decisão |
|---|----------|---------|
| A | Jogadores veem os monstros no Compêndio? | **Não.** Monstros só para o mestre. Jogadores buscam regras, condições, magias, itens e personagem. |
| B | De onde vêm as fichas para importar? | **PDF preenchido** (o do D&D Beyond; exemplo real em Downloads, usado só localmente) e **arquivo do próprio QG**. Texto colado ficou de fora. |
| C | Token pisa numa armadilha escondida | **Avisa o mestre e oferece rolar.** O token para na armadilha; os jogadores só ficam sabendo quando o mestre rolar. |
| D | Armadilha encontrada aparece para os jogadores? | **Sim**, marcada nos quadrados. Desarmada muda de cor. |

## 1. Compêndio (`mesa-compendio.js`, `dados-compendio.js`)

- Botão 🔍 no topo, em qualquer aba (no celular só a lupa). Atalhos: Ctrl+K e "/".
- O índice junta tudo o que o QG já tem:
  - glossário novo com 92 regras em português (ações, combate, testes, dano e cura, movimento, exploração, descanso, magia, equipamento e perigos), conferido no SRD 5.2.1;
  - condições, magias e itens mágicos;
  - armas, armaduras, escudo e itens do Homebrew;
  - classes com características por nível, subclasses, espécies e traços, antecedentes, talentos, maestrias, propriedades de arma e perícias;
  - monstros, só para o mestre.
- Busca sem acento, por nome em português ou em inglês, e também por palavras do texto. Filtros por tipo, com a contagem de cada um.
- O detalhe abre dentro da janela, com links (por exemplo, condição → "traz junto", classe → características) e botão de voltar. Magia vem com os dados para rolar.
- Monstro abre a ficha das masmorras (editar, imagem, mostrar aos jogadores), por cima do Compêndio, em qualquer aba.
- Mostra também o "texto do mestre" (regras/{slug}), quando houver um com o mesmo nome.
- Teste 100.

## 2. Importar ficha (`mesa-importar.js`)

- Onde fica: na pergunta "Como você quer criar seu personagem?" há a terceira opção "📥 Importar uma ficha pronta". Também há um botão na ficha completa.
- **PDF do D&D Beyond:**
  - O QG lê os campos do formulário sozinho, sem pdf.js e sem internet. Lê objetos soltos e fluxos de objetos comprimidos (DecompressionStream). Textos em UTF-16 e PDFDocEncoding também.
  - O que traduz: nome (tira o "Copy of"), classe e nível, subclasse ("Wizard Subclass | Evoker"), espécie e linhagem ("Cthonic Legacy"), ordem, antecedente, atributos e perícias (marcas P/E; sem marca, pelo bônus), talentos da lista "FEATS", armas (com bônus mágico), armadura e escudo (a combinação que dá a CA do PDF), inventário, magias, moedas, alinhamento e anotações (história, defeitos, aparência, idiomas).
  - O PV máximo fica igual ao do PDF.
  - Avisos do que não deu para trazer: multiclasse, especialização, magias que o QG não tem, espécie ou subclasse fora do QG.
- **Arquivo do QG:** a ficha exportada já leva o bloco `dados-da-ficha`. Volta igual, com id e histórico novos.
- **Segurança:** tudo passa por `limpar()`, também na aprovação, porque o pedido guardado não é confiado. Só aceita dados simples, com limites de tamanho e valores conferidos.
- **Quem salva:** o mestre cria direto, escolhendo o dono. O jogador envia o pedido `importar` (fora do modo de lote), e o mestre vê o resumo na aprovação.
- Teste 101 (PDF montado no próprio teste). A ficha real do usuário nunca vai para o repositório.

## 3. Armadilhas no mapa (`mesa-masmorras.js`, `mesa-tokens.js`)

- Cada armadilha ocupa quadrados (`cel`). Sem `cel` gravado, o QG calcula a partir do mapa, sempre igual, o que vale também para masmorras antigas:
  - sala: no meio do caminho entre as entradas, com 2 quadrados de través;
  - fosso, poço ou alçapão: 2×2;
  - "mexer no tesouro": no baú;
  - corredor: o quadrado sorteado, mais 1 se for fosso.
- Mestre: na sala, mini aba Eventos, ficam "Mover no mapa" (toca o canto de cima à esquerda) e o tamanho (1×1 até 3×3).
- Desenho:
  - o mestre vê todas: tracejada vermelha = escondida, laranja = encontrada, cinza com ✓ = desarmada;
  - o jogador vê só as encontradas, pela cópia dos jogadores (`armAchada.cel` e `armAchCorr`).
- Pisou: a conferência acontece no QG do mestre, porque o jogador não sabe onde estão as armadilhas.
  - Quando o mestre move um personagem, ou quando chega a posição nova de um jogador, o QG confere o caminho.
  - Na primeira armadilha escondida e armada, o token para (o mestre grava uma posição mais nova).
  - O aviso aparece em qualquer aba, com três botões:
    - "Rolar a resistência de Fulano": rola pela ficha, marca encontrada e disparada e abre a sala em Eventos;
    - "Ver a armadilha";
    - "Não disparou": aquele personagem passa livre dali em diante.
- Teste 102.

### Pôr, trocar e tirar (pedido de 30/12)

- Vale para armadilhas e perigos, em masmorras já criadas. Numa sala cabe uma armadilha e um perigo; nos corredores, quantos o mestre quiser.
- Na sala: "＋ Armadilha" e "＋ Perigo" (somem quando ela já tem). Na visão geral: escolher e tocar no mapa, numa sala ou num corredor.
- A escolha é por sorteio (do tema; perigo também do nível) ou pelo nome, com o texto já no nível do andar. Perigos só existem no Homebrew.
- Entram escondidos dos jogadores. "Trocar" mantém o lugar; "Tirar" pede confirmação.
- O que o mestre pôs à mão (`mao`) fica ao gerar a sala de novo, mudar o tipo dela, editar a planta ou recalcular os encontros.
- Pôr armadilha numa sala Vazia muda o tipo para Armadilha; ao tirar, o tipo volta para o que sobrou (Combate, Tesouro ou Vazia).
- Tirar uma de corredor renumera as seguintes: testes, avisos e pedidos abertos acompanham (`arnChaves`).
- Teste 159.

## Ideias para depois (só se o usuário pedir)

- Compêndio: favoritos e regras da casa como entradas próprias.
- Importar: texto colado; PDF da ficha oficial com caixinhas (hoje a perícia sai pelo bônus); multiclasse de verdade.
- Armadilhas: armadilha desenhada no editor à mão; área de efeito ligada à armadilha (dardos em linha, gás em esfera).
