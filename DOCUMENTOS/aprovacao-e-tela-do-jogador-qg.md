# Aprovação flexível das jogadas e tela simples do jogador — QG do Aventureiro

> Cópia do arquivo baixado em 25/12/2026, com as respostas da Fase 0 e os ajustes sugeridos (seções marcadas "25/12").

## ⚠️ Regra deste arquivo: confirmar SEMPRE antes de cada mudança

- **Antes de QUALQUER alteração** (criar, editar ou apagar arquivo, mudar regras do banco, mudar o formato de dados), mostre o que vai mudar, em quais arquivos e o que pode ser afetado, e **espere minha confirmação explícita**.
- Uma confirmação vale só para a mudança apresentada. Se aparecer algo fora do combinado, **pare e pergunte**.
- Ler arquivos, rodar testes e fazer diagnóstico não precisam de confirmação.

## Ordem de trabalho

1. **Observação na mesa (sem programar):** eu jogo uma ou duas sessões e preencho o roteiro de observação da Parte A.
2. **Diagnóstico (Fase 0):** o agente lê o código e responde às perguntas, sem alterar nada.
3. **Decisão:** com as anotações e o diagnóstico, eu confirmo quais regras e quais abas entram.
4. **Implementação:** Partes B e C, uma fase por vez, com testes e confirmação.
5. **Nova sessão de teste** para ver se o ritmo melhorou.

---

## Parte A — Roteiro de observação (para mim, na próxima sessão)

### Aprovação das jogadas
- [ ] Quanto tempo, em média, um pedido de jogada fica esperando a minha aprovação? (anotar 3 ou 4 exemplos)
- [ ] Quais tipos de pedido eu aprovo **sempre sem pensar**? (ataque comum, truque, esquivar...)
- [ ] Quais pedidos eu **já recusei ou alterei**, e por quê?
- [ ] Os jogadores reclamaram ou ficaram esperando parados?
- [ ] Teve momento em que vários pedidos se acumularam ao mesmo tempo?

### Tela do jogador
- [ ] Quais abas cada jogador realmente abriu durante a sessão?
- [ ] Alguém se perdeu procurando algo? O quê?
- [ ] Alguém abriu uma aba que não precisava e se confundiu?
- [ ] No combate, quantas vezes o jogador trocou de aba no próprio turno?

### Divisão do baú (Garreth)
- [ ] Confirmar se o Garreth não recebeu moedas por ser personagem do mestre.

---

## Fase 0 — Diagnóstico (sem alterar código)

### Aprovação
- [x] Confirme como funciona hoje `config/jogadas` (`aprovar: true/false`) e onde ele é lido.
- [x] Liste todos os tipos de pedido (`arma`, `magia`, `item`, `acao` e as ações de combate) e o que cada um gasta ao ser aprovado.
- [x] Confirme que **a rolagem é feita no aparelho do mestre ao aprovar** (para a CA não sair de lá). Isso vale para pedidos que venham a ser aprovados automaticamente também?
- [x] O que acontece hoje se um pedido chega e **o app do mestre está fechado**?

### Tela do jogador
- [x] Liste as abas que o jogador vê hoje, no computador e no celular, e o que fica no "☰ Mais".
- [x] Existe hoje alguma preferência por jogador guardada no banco (ex.: em `pessoas/{self}`)?

### Baú do grupo
- [x] Em `mesa-saque.js`, confirme a regra que decide quem entra na divisão de moedas. Personagens do mestre ficam de fora? Isso é intencional e está visível na tela?

**Entrega:** respostas, riscos encontrados e o plano das Partes B e C adaptado ao código.

### Respostas da Fase 0 (25/12)

**Aprovação**
- `config/jogadas` guarda `{aprovar: true/false}`. Sem o documento, vale ligada. É lido e gravado em `mesa-jogada.js` (`start` e `ligar`); só o dono muda, na aba Aprovações (`opcao()`).
- O que cada pedido gasta ao ser aprovado (nada é gasto antes; `custoBase` em `mesa-acoes.js`):
  - `arma`: um ataque da ação de Ataque (ou a ação bônus, na segunda arma Leve).
  - `magia`: ação, ação bônus ou reação, pelo tempo de conjuração, + o espaço de magia (truque não gasta espaço).
  - `item`: a ação + a carga ou o uso do dia.
  - `acao`: a ação. Agarrar e Empurrar gastam um ataque. Disparada, Desengajar e Esconder vão na ação bônus com Ação Ardilosa. Surto de Ação dá uma ação a mais.
- A rolagem é feita no aparelho do mestre ao aprovar (`aprovar()` em `mesa-jogada.js`). Uma aprovação automática feita pelo app do mestre usaria o mesmo caminho: a CA continua sem sair de lá.
- App do mestre fechado: o pedido fica pendente por até 1 hora e depois some (`VALE`). O jogador vê "⏳ Esperando o mestre" com Cancelar. Quando o mestre abre, os cartões aparecem no topo de qualquer aba dele.

**Tela do jogador**
- Abas do jogador (`abas()` em `mesa.html`): Minha ficha, Grupo e Diário sempre; Masmorra só com uma masmorra marcada como sessão de hoje; Mundo e Loja só se o mestre publicou. No máximo 6.
- No celular o "☰ Mais" só aparece com 7 abas ou mais (`abasPrincipais`), então hoje o jogador nunca tem o "☰ Mais": tudo cabe na barra. O modo simples precisa ligar o "☰ Mais" para o jogador.
- Preferência por jogador: existe `pessoas/{self}` (regra interact: cada um lê e grava o seu), mas hoje só guarda `{visto}`, e o QG regrava o documento inteiro a cada entrada (`registrar`, `set` sem mesclar). Uma preferência guardada ali seria apagada: `registrar` precisa passar a mesclar.
- Avisos em qualquer aba: iniciativa, teste pedido, resistência de fim de turno, pedido esperando ou recusado e o resultado das ações de combate já aparecem no topo de qualquer aba. Mensagem secreta dá aviso e um número no ✉️ da barra. Pista nova aparece sozinha na tela.
- Combate numa tela só: a aba Masmorra já tem o mapa e, embaixo, a ficha resumida em mini abas (Ficha, Ataques, Perícias, Notas). Na vez do jogador, tocar no inimigo abre o painel com ataques e ações. Um turno comum (mover + atacar) já é feito sem trocar de aba.

**Baú do grupo**
- Entram na divisão só as fichas ativas cujo dono não é mestre (dono ou co-mestre): `fichas()` passado ao `MESA_SAQUE` em `mesa.html` filtra `!isMasterId(c.ownerId)`. O personagem do mestre fica de fora da divisão das moedas e também da lista "Entregar a" dos itens.
- No código é de propósito (o comentário diz "fichas ativas dos jogadores"), mas não foi uma decisão do usuário e não aparece na tela: os nomes só aparecem no `title` do botão "Dividir entre N" (passando o mouse); no celular, nem isso. Vale o caminho "intencional" da Parte D.

**Banco:** nenhuma regra nova necessária. A escolha da tela padrão fica em `config` (só o dono muda, como `config/jogadas`); a preferência do jogador em `pessoas/{self}`.

**Tamanho estimado:** D pequena; B1 pequena; C2 pequena; C1 média; B2 a maior.

### Ajustes sugeridos na spec (25/12)

1. **Dois aparelhos de mestre abertos** (computador e celular, ou um co-mestre) poderiam aprovar sozinhos o mesmo pedido e rolar duas vezes: o banco não tem como travar um pedido. Sugestão: só aprova sozinho o aparelho em que o mestre ligar "Este aparelho aprova sozinho".
2. **Celular do mestre com a tela apagada** ou o QG em segundo plano: o navegador pausa a página, e o pedido espera como se o app estivesse fechado. Deixar isso escrito na tela.
3. **Desfazer** é menor do que parece: o dano não entra sozinho (o mestre toca "🎯 Aplicar"), e as regras sugeridas para "passa sozinho" (ataque com arma, truque, Esquivar, Desengajar) não gastam espaço nem item. Desfazer = devolver o ataque ou a ação do turno, tirar o Esquivando e marcar a rolagem como desfeita no diário. Decisão pendente: se o dano já foi aplicado, o desfazer devolve os PV (é preciso guardar o que o Aplicar mudou) ou fica travado.
4. **A lista "aprovados automaticamente"** pode ser a caixa "Jogadas aprovadas" que o mestre já vê, com a marca "⚡ automático", em vez de uma tela nova.

### Plano das Partes B e C adaptado ao código (25/12)

- **B1:** `config/jogadas` ganha `modo` ('tudo' | 'personalizado' | 'nada') e `regras`; leitura antiga: `aprovar:false` → 'nada', `aprovar:true` ou sem documento → 'tudo'. Tela em `opcao()`.
- **B2:** no aparelho marcado (ajuste 1), um pedido novo que se encaixa nas regras passa por `aprovar()` sozinho; o pedido guarda `auto:true`, e a rolagem leva a marca para a caixa "Jogadas aprovadas" e o diário. Alcance longo precisa virar campo do pedido (hoje só vai como lembrete).
- **C1:** preferência do jogador em `pessoas/{self}` (com `registrar` mesclando) e padrão do mestre em `config`; o modo simples usa a folha "☰ Mais" que já existe.
- **C2:** medir as trocas de aba num turno comum na aba Masmorra; ajuste provável: abrir a mini aba Ataques sozinha na vez do jogador.

---

## Parte B — Aprovação flexível das jogadas

### Ideia
Trocar o "liga/desliga para tudo" por três modos:

| Modo | Comportamento |
|---|---|
| **Aprovar tudo** | Como hoje com a aprovação ligada. |
| **Personalizado** | O mestre escolhe o que passa sozinho e o que espera aprovação. |
| **Não aprovar nada** | Como hoje com a aprovação desligada. |

### Fase B1 — Configuração
**Requisitos:**
- `config/jogadas` passa a guardar o modo e, no personalizado, uma lista de regras. Sugestão inicial (confirmar comigo):
  - **Passam sozinhos:** ataque com arma em alcance normal, contra um único alvo, na vez do jogador; truques de ataque contra um único alvo dentro do alcance; ações Esquivar e Desengajar.
  - **Sempre esperam o mestre:** magias com espaço de magia, magias de área, uso de itens, ataques em alcance longo, pedidos fora da vez, Agarrar, Empurrar, Esconder e qualquer pedido que gaste recurso limitado.
- **Compatibilidade:** `aprovar: false` antigo vira "Não aprovar nada"; `aprovar: true` ou ausente vira "Aprovar tudo". Nada muda para a mesa até eu escolher o personalizado.
- Só o dono da mesa altera a configuração, como hoje.

**Testes:**
- [x] Configuração antiga continua funcionando igual após a mudança.
- [x] Só o dono consegue mudar o modo e as regras.

### Fase B2 — Aprovação automática
**Requisitos:**
- Um pedido que se encaixa numa regra de "passa sozinho" é **aprovado automaticamente pelo app do mestre**, mantendo a rolagem no aparelho do mestre (a CA continua sem sair de lá).
- **Se o app do mestre estiver fechado**, o pedido fica pendente normalmente, como hoje, e o jogador vê "aguardando o mestre".
- Pedidos aprovados automaticamente aparecem para o mestre numa lista "aprovados automaticamente", com o resultado.
- O mestre pode **desfazer** o último pedido aprovado automaticamente de cada jogador, enquanto o turno não avançar (devolvendo o que foi gasto e retirando o dano aplicado). Se isso for complexo demais, me avise antes de implementar.
- Todo pedido aprovado automaticamente entra no diário como os outros, marcado como "automático".

**Testes:**
- [x] Ataque com arma em alcance normal na vez do jogador é aprovado e rolado sem ação do mestre.
- [x] O mesmo ataque em alcance longo fica esperando o mestre.
- [x] Magia com espaço de magia fica esperando o mestre.
- [x] Pedido fora da vez fica esperando o mestre.
- [x] Com o app do mestre fechado, o pedido fica pendente e é processado quando o mestre abre.
- [x] A CA do alvo não aparece em nenhum dado gravado para o jogador.
- [x] Desfazer devolve o que foi gasto e retira o dano aplicado.
- [x] O diário marca o pedido como "automático".

**Como ficou (25/12, decisões do usuário: só o aparelho marcado aprova sozinho; desfazer devolve os PV; direto no QG, sem ramo):**
- Aba Aprovações: Aprovar tudo / Personalizado / Não aprovar nada. No personalizado, 4 marcadores (Ataque com arma, Truque de ataque, Esquivar, Desengajar) e "Este aparelho aprova sozinho" (fica em config/jogadas.aparelho; marcar outro aparelho tira o anterior). config/jogadas continua gravando aprovar (personalizado = aprovar:true nas versões antigas).
- Passa sozinho: na vez do personagem, turno atual, não reação, com a ação livre; arma e truque de ataque com um inimigo, distância medida no mapa e sem alcance longo (pedido.alvos[].longo). Sem o mapa, espera o mestre.
- O pedido aprovado sozinho grava sozinho:true e rids; a rolagem leva r.sozinho (r.auto já era a falha automática das resistências): "⚡ automático" na caixa Jogadas aprovadas e no histórico, "(automático)" no diário.
- Desfazer (↩ na caixa Jogadas aprovadas): o último aprovado sozinho de cada personagem enquanto a vez dele não passar; status desfeito (o turno devolve a ação), tira Esquivando/Desengajado, devolve os PV do dano aplicado neste aparelho, risca a rolagem e anota no diário (tipo novo Jogada). Se o dano foi aplicado em outro aparelho, o QG avisa para ajustar à mão. A vantagem da ação Ajudar gasta no ataque não volta.
- Arquivos: mesa-jogada.js, mesa-acoes.js, mesa-dano.js, mesa-tokens.js, mesa-golpe.js, mesa-diario.js, mesa.html. Sem regra nova. Testes 121 e 122.

---

## Parte C — Tela simples do jogador

### Ideia
O jogador passa a ter dois modos de tela:

- **Simples (padrão para jogadores):** só as abas essenciais na barra (sugestão: Ficha, Masmorra/Mapa e Diário). O resto fica no "☰ Mais".
- **Completo:** todas as abas, como hoje.

O mestre continua vendo tudo.

### Fase C1 — Modo simples
**Requisitos:**
- Definir as abas do modo simples com base na observação da Parte A (confirmar comigo a lista final).
- Cada jogador pode trocar entre simples e completo. A preferência fica salva só para ele.
- O mestre escolhe qual modo os jogadores novos recebem por padrão.
- Avisos importantes (pedido aprovado, alerta de iniciativa, mensagem secreta, pista nova) aparecem para o jogador **em qualquer aba**, sem que ele precise procurar.

**Testes:**
- [ ] Um jogador novo entra no modo padrão definido pelo mestre.
- [ ] Trocar o modo vale só para aquele jogador e continua salvo ao reabrir.
- [ ] No modo simples, as abas fora da barra continuam acessíveis pelo "☰ Mais".
- [ ] O alerta de iniciativa e uma mensagem secreta aparecem mesmo com o jogador em outra aba.
- [ ] O mestre não é afetado pelo modo dos jogadores.

### Fase C2 — Combate sem trocar de aba
**Requisitos:**
- Durante o turno do jogador, o essencial fica numa única tela: o painel "o que fazer agora", os ataques e magias prontos para pedir e o mapa.
- Medir, antes e depois, quantas trocas de aba o jogador precisa para fazer um turno comum (atacar e se mover).

**Testes:**
- [ ] Um turno comum (mover + atacar) é feito sem sair da tela de combate.

---

## Parte D — Baú do grupo (Garreth)

Só depois do diagnóstico:
- **Se a exclusão do personagem do mestre for intencional:** mostrar na tela da divisão "Garreth (personagem do mestre) não participa da divisão" e uma opção para o mestre incluí-lo naquela divisão.
- **Se não for intencional:** descrever o bug e propor a correção, sem aplicar antes da minha confirmação.

**Testes:**
- [x] A tela da divisão mostra quem ficou de fora e por quê.
- [x] Incluir o personagem do mestre numa divisão recalcula as partes corretamente.

**Como ficou (25/12):** exclusão intencional. O aviso "Garreth (personagem do mestre) não participa da divisão" aparece com o marcador "Incluir nesta divisão" (vale só para aquela divisão); o botão mostra por escrito quem recebe ("Dividir entre 3: …"). Pedido do usuário: os personagens do mestre que fazem parte do grupo (ativos, visíveis para os jogadores e da campanha do baú) também entram em "Entregar a" para itens e tesouros. Ficha do mestre oculta dos jogadores (personagem secreto) fica fora. Sem regra nova nem dado novo no banco. Arquivos: mesa-saque.js, mesa.html; teste 119 (18 verificações) + 114.

---

## Resultado

| Parte / Fase | Status (OK / FALHA / BLOQUEADA / NÃO INICIADA) | Testes passando | Observações |
|---|---|---|---|
| A — Observação na mesa | NÃO INICIADA | — | Próxima sessão |
| 0 — Diagnóstico | OK | — | 25/12: respostas e 4 ajustes acima |
| B1 — Configuração da aprovação | OK | 121: 17/17 | 25/12 |
| B2 — Aprovação automática | OK | 122: 26/26 | 25/12: só o aparelho marcado; desfazer devolve os PV |
| C1 — Modo simples | NÃO INICIADA | | Espera a Parte A |
| C2 — Combate sem trocar de aba | NÃO INICIADA | | Espera a Parte A |
| D — Baú do grupo | OK | 119: 18/18 · 114: 19/19 | 25/12: aviso, Incluir nesta divisão e Entregar a; falta ir ao QG |

**Ao final de cada fase:** liste o que foi criado ou alterado, o que ficou pendente e qualquer decisão que precise da minha resposta. **Nenhuma mudança sem confirmação prévia.**
