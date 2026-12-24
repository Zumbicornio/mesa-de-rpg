# QG do Aventureiro: melhorias do levantamento 2 (concorrentes)

Pedido de 2026-12-24: "pode fazer o 1, 3, 4, 5, 6 e 9; os pontos que sobraram marca eles para vermos depois".
Vem do segundo levantamento comparando o QG com os concorrentes (23/12, noite).
Feito no ramo `concorrentes2`, que sai do ramo `musica` (a música ainda espera aprovação). Testado no artifact de testes antes de ir ao QG.

| Item | O quê | Tamanho |
|------|-------|---------|
| 1 | Marcador de vez no mapa | pequeno |
| 3 | Saque e baú do grupo | médio |
| 4 | Mostrar imagem ou pista a todos | pequeno a médio |
| 5 | Tabelas roláveis do mestre | pequeno |
| 6 | Convocações, familiares e montarias como tokens do jogador | médio |
| 9 | Mensagem secreta entre jogador e mestre | médio |

## Para ver depois (marcados pelo usuário em 24/12)

- **2. Tela da mesa / modo TV** para jogo presencial: um link que mostra só o mapa como os jogadores veem, em tela cheia.
- **7. Clima no mapa**: chuva, neve, neblina e brasas animadas, que combinam com a música.
- **8. Névoa desenhada à mão** para masmorras feitas a partir de imagem.
- **10. Dados 3D** com física.
- **11. Criador de classe e subclasse** com características por nível. Antes, conferir o que o Homebrew já faz.

## Fase 0: decisões

Respostas do usuário (24/12), todas as recomendadas:

| # | Pergunta | Decisão |
|---|----------|---------|
| A | Saque: como os itens do baú chegam às fichas? | **O jogador pega sozinho**: o item vai direto para a ficha dele e todos veem quem pegou. As moedas, o mestre divide em partes iguais. |
| B | Pistas: para quem o mestre mostra? | **Todos ou só alguns**: por padrão todos, e dá para escolher alguns jogadores. Abre na tela deles e fica numa lista para rever. |
| C | Mensagem secreta: em que sentido? | **Nos dois sentidos**: o jogador escreve ao mestre, e o mestre responde ou escreve primeiro. Entre jogadores fica de fora (o banco não guarda o segredo). |
| D | Convocações: quem cria e com quanto detalhe? | **O jogador cria, com PV**: pela ficha dele, da lista de monstros ou com nome livre. Age na vez dele, ele move e controla os PV; o mestre também mexe. |

Escolhas minhas, para o usuário conferir no artifact de testes:

- **Marcador de vez (1):**
  - anel dourado grosso, com brilho, em volta do token de quem joga; todos veem;
  - monstro escondido continua escondido: o anel só aparece para quem vê o token;
  - grupo de monstros sem token ligado ("3× Goblin"): o anel vai em todos os tokens com esse nome;
  - convocações do personagem (item 6) ganham o anel junto com o dono, porque agem na vez dele.
- **Tabelas (5):**
  - o QG já vem com algumas tabelas prontas, escritas para o QG (rumores de taverna, nomes, clima, complicações de viagem, bolsos e bugigangas, nomes de taverna), e o mestre cria as dele;
  - para criar, ele cola uma lista, uma linha por resultado; faixas como "01–10" são aceitas;
  - cada rolagem pode ser às claras (entra no histórico de todos) ou em segredo (só os mestres veem);
  - ficam numa mini aba nova, **Tabelas**, dentro da aba Mestre.
- **Segredo:** as mensagens e as pistas para alguns ficam no banco com o mesmo nível de segredo das masmorras. Um jogador da organização não consegue ler as de outro. Um convidado de fora entra como Editor e, com as ferramentas do navegador, conseguiria ver, como já acontece com as masmorras.

## Técnica (rascunho, ajusta com as respostas)

- **1:** `MESA_API.filaMov(mid).vezTok` já diz o token da vez. O `desenhar()` do mesa-tokens.js pinta o anel antes da borda. Teste 110.
- **5:**
  - coleção nova `tabelas` (read admin, write admin), um documento por tabela `{nome, dado, linhas:[{de, ate, txt}], at}`;
  - as prontas ficam num arquivo `dados-tabelas.js`;
  - a rolagem usa o histórico de rolagens que já existe (às claras = `rolagens`; em segredo = `rolagensOcultas`);
  - teste 111.
- **9:**
  - coleção nova `segredos` (read admin, write admin) e `segredos/{self}` (read interact, write interact), um documento por jogador, com as mensagens das duas pontas em chaves separadas (sem uma apagar a outra);
  - botão ✉️ no topo, com contador de não lidas;
  - teste 112.
- **4:**
  - coleção nova `pistas` (read view, write admin) para as pistas de todos; as de alguns vão no documento `segredos/<pessoa>` de cada um;
  - imagem pelo assets, como as imagens dos monstros (reduzida a 1600 px);
  - aparece numa janela na tela de quem recebe e fica numa lista para rever;
  - teste 113.
- **3:**
  - coleção nova `saque` (read view, write admin), um baú por grupo (campanha) `{moedas, itens:{<id>:{nome, qtd, de, at}}, feitos}`;
  - botão "📦 Para o baú do grupo" no tesouro da sala;
  - o item que o jogador pega vai para a ficha pelo caminho sem aprovação que já existe (`estado/<pessoa>.extras`), e o baú some com ele na tela de todos;
  - o QG do mestre consolida o baú quando abre;
  - teste 114.
- **6:**
  - a criatura fica no estado do jogador (`estado/<pessoa>.chars[<ficha>].conv`) e a posição no `tokensJog/<pessoa>`, sem regra nova;
  - age na vez do dono (regra de 2024 para familiar, corcel e convocações);
  - teste 115.
- Todas as coleções novas entram no backup e no `TESTES/regras-banco.json`, e as regras são declaradas antes de publicar o código.

## Fases

1. Marcador de vez (1).
2. Tabelas (5).
3. Mensagens secretas (9).
4. Pistas e imagens (4).
5. Saque e baú (3).
6. Convocações (6).
7. Artifact de testes → aprovação do usuário → suíte inteira (avisar antes) → QG.

## Como ficou (24/12)

Tudo no ramo `concorrentes2` e no artifact de testes (versão 1798110385-658d, regras novas já declaradas lá). Casos ligados: 892 testes passaram.

- **1. Marcador de vez:** anel dourado com brilho no token da vez, para todos. Grupo sem token ligado marca todos os tokens com o nome; monstro escondido só o mestre vê. Teste 110.
- **5. Tabelas:** mini aba **Tabelas** na aba Mestre e atalho no Início (Na mesa).
  - 10 prontas: rumores, nomes de pessoas, nomes de taverna, clima, complicações na estrada, bolsos, bugigangas, jeito do NPC, encontros no caminho e tesouro miúdo (d100).
  - O mestre cria colando uma linha por resultado ou com faixas ("1-3: …"); copia, esconde e apaga.
  - Rolar às claras ou em segredo: vai ao histórico de rolagens e o dado animado mostra o resultado. Teste 111.
- **9. Mensagens secretas:** botão ✉️ no topo, com o número de não lidas.
  - O jogador escreve ao mestre; o mestre vê a lista de jogadores, responde, escreve primeiro e apaga a conversa.
  - Aviso quando chega mensagem. No computador, Enter envia; no celular, o botão envia. Teste 112.
- **4. Pistas:** ✉️ › Pistas.
  - O mestre mostra título, texto e imagem (escolher ou colar) para todos ou para alguns jogadores.
  - Abre sozinha na tela de quem recebe (se tiver chegado há menos de 15 min) e fica na lista; também dá para mostrar de novo e apagar.
  - Entra no Diário (a pista de alguns como segredo do mestre). Teste 113.
- **3. Baú do grupo:** painel no **Grupo** (jogador) e em **Fichas** (mestre).
  - O botão "📦 Para o baú do grupo" fica no Tesouro da sala.
  - O jogador pega o item, que vai na hora para a ficha (escolhe o personagem se tiver mais de um).
  - "Já pegos" mostra quem pegou. Se dois pegarem o mesmo item, vale o primeiro e o mestre é avisado.
  - O mestre divide as moedas em partes iguais (a sobra fica no baú), põe e tira itens e moedas. Teste 114.
- **6. Criaturas:** botão "✦ Criatura" no token do personagem.
  - Escolhe da lista de monstros (PV e tamanho da ficha) ou dá um nome livre; o deslocamento é informado em metros.
  - A criatura fica ao lado do dono até ser movida; borda dourada tracejada e barra de PV.
  - No combate, só anda na vez do dono e ganha o anel junto com ele.
  - O dono e o mestre mudam os PV e dispensam. Teste 115.
- Regras novas (48 no total): `tabelas` (admin), `mensagens` (admin) + `mensagens/{self}` (read/write interact), `pistas` (view) e `saque` (view). Todas entram no backup; `pistas` e `saque` também vão pela via rápida.
- Fica para depois:
  - a criatura não entra como alvo dos ataques do QG (o mestre muda os PV à mão);
  - o deslocamento da criatura vale por arraste (não soma no turno);
  - as mensagens chegam com o atraso do banco (até ~12 s), porque o segredo não pode passar pela via rápida.
