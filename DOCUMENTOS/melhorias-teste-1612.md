# Mesa de RPG: melhorias depois do teste de 16/12

Spec para implementar no terminal. Escrita em 2026-12-16, com base na versão `1797468929-bb60` do artefato "Mesa de RPG".
Complementa a spec `magias-rolagens-spec.md` (rolagens nas magias), da qual o item 8 depende.

> **Validada e corrigida em 2026-12-17** contra o código da v187 e o SRD 5.2.1. As mudanças estão marcadas com **[corrigido]**.

Ordem: **0 (correções) → 5 → 6 → 1 → 9 → 2 → 3 + 4 → 10 → 7 → 8**.

A spec das magias (`magias-rolagens-spec.md`) já está toda na Mesa desde a v175: a dependência do item 8 está resolvida.

---

## 0. Correções antes do limite de movimento [corrigido]

- A **Exaustão** aplicada como efeito não reduzia o deslocamento (`derive` lia só o campo antigo `estado.exaustao`).
- Os talentos **Veloz** (+3 m) e **Dádiva da Velocidade** (+9 m) não somavam no deslocamento.

---

## 1. "O que fazer agora" na ficha do jogador

**Hoje:** o mestre tem a aba Início (`mesa-inicio.js`, `window.MESA_INICIO`), com "Precisa de você", o grupo e as ferramentas. O jogador não tem nada parecido.

**Fazer:** um quadro no topo da ficha do jogador (só para o dono da ficha), lendo apenas o que já existe:
- pedido de teste do mestre esperando rolagem (com o botão de rolar ali mesmo);
- **é a sua vez** na iniciativa (fila do combate), ou "você é o próximo";
- teste de concentração pendente (`est(c).concPend`, botão `conc-rolar`);
- mudanças da ficha esperando aprovação do mestre (e as recusadas, com o motivo);
- condições e efeitos ativos (chips do `mesa-efeitos.js`), com o lembrete curto;
- espaços de magia e recursos zerados ("sem espaços de 1º círculo");
- (depois do item 8) pedido de ataque ou magia aprovado ou recusado pelo mestre.

**[corrigido]** Os alertas de iniciativa, teste pedido, resistência e concentração já aparecem em todas as abas (`cmbAlerta`, `concAlerta`). O quadro reúne esses alertas; não pode mostrar a mesma coisa duas vezes.

Regras:
- Não grava nada novo no banco.
- Se não houver nada, o quadro some ou mostra uma linha discreta ("Nada pendente").
- Ordem: o que trava o jogo primeiro (vez dele, teste pedido, concentração), depois avisos.
- No celular, no máximo 3 itens visíveis, com "ver mais".

**Aceite:** o mestre pede Percepção a um jogador → o quadro aparece no topo da ficha dele com o botão de rolar; depois de rolar, o item some.

---

## 2. Resumo das subclasses na escolha

**Hoje:** no nível 3, a ficha mostra `<select name="subclasse" data-sub-sel>` com `subOpts(c.classe,'')` (index.html, perto da linha 3019). As opções vêm de `SUB_RES` (12 classes × 4 subclasses do Livro do Jogador 2024). Os talentos do modo guiado já mostram um resumo perto da escolha (`.guia-det`, em `mesa-ficha-guiada.js`).

**Fazer:**
- Acrescentar um texto curto a cada subclasse: um campo `resumo` em cada objeto de `SUB_RES` ou um mapa novo em `dados-guia.js` (`SUBCLASSE[classe][nome]`).
- O texto tem 1 ou 2 frases em português simples: o estilo de jogo e o que ela ganha no nível 3.
- Mostrar o resumo embaixo do `<select>` ao mudar a opção (mesmo visual de `.guia-det`), tanto no modo guiado quanto na subida de nível normal.
- **[corrigido]** Os textos próprios de nível 3 já existem em `window.MESA_SUBCLASSES` (dados-regras.js) e servem de base. O resumo aparece também na criação de ficha de nível 3 ou mais (`data-f="subclasse"`).
- A opção "outra (combinada com o mestre)" não tem resumo.
- Textos próprios. As subclasses fora do SRD 5.2 (só no Livro do Jogador) ficam com um resumo genérico próprio, sem copiar texto do livro.

**Aceite:** um Guerreiro de nível 3 escolhe "Mestre de Batalha" → aparece embaixo algo como "Usa dados de superioridade para manobras: derrubar, desarmar, empurrar. Bom para quem gosta de tática."

---

## 3 + 4. Movimento limitado pelo deslocamento e sem atravessar paredes

**Hoje:**
- `mesa-tokens.js`: ao arrastar, desenha o destino (verde/vermelho) e uma régua com a distância em **linha reta** (`metros(max(dx,dy))`). `mover(d,t,nx,ny)` grava a posição.
- `mesa-luz.js` já tem `caminho(d,x0,y0,x1,y1)`: menor caminho pela grade, em 8 direções, sem atravessar parede (`grid==='0'`) nem porta fechada (`m.doors` fora de `m.abertas`) e sem cortar quina.

### Decisões do usuário (16/12)
- O limite vale **dentro e fora de combate**.
- **O mestre arrasta qualquer distância**, sem limite.
- **Em combate:** cada personagem gasta até o próprio deslocamento no seu turno; zera no começo do turno dele.
- **Fora de combate:** cada jogador move até o próprio deslocamento. **Só depois que todos os jogadores se moverem**, o movimento de todos zera e pode andar de novo.
- **Disparada:** quem ativa é o **mestre**, para um personagem. Ela dobra o deslocamento daquele personagem no turno atual (em combate) ou na rodada de movimento atual (fora de combate).

### Fazer
1. **[corrigido]** `caminho()` hoje devolve uma linha reta quando não há passagem. O arrasto precisa de uma versão que responda "sem caminho" e, para o jogador, trate a área não revelada (`X.ocultas`) como parede, para a régua não entregar corredores escondidos.
   **Distância pelo caminho:** mover `caminho()` para um lugar comum aos dois módulos (por exemplo, exportar pelo `X` ou criar `window.MESA_CAMINHO`) e usar no arrasto:
   - destino sem caminho (atrás de parede, porta fechada) → vermelho, e o jogador não pode soltar ali;
   - distância = número de passos do caminho × 1,5 m;
   - **diagonal:** seguir a regra padrão do D&D 5.5 (cada quadrado custa 1,5 m, inclusive na diagonal). Deixar uma constante para a regra opcional 1,5/3 m, se o usuário quiser depois.
   - a régua desenha o **caminho** (linha tracejada passando pela porta), não a reta.
2. **Deslocamento da ficha:** o deslocamento do personagem já está calculado na ficha (`SPECIES[].desl`, em pés, mais efeitos). Converter para quadrados: `desl/5`.
3. **Gasto:** guardar o quanto cada personagem já andou:
   - campo novo `gasto` (em quadrados) por personagem, na masmorra, ao lado da posição (`tokens/<masmorra>.pj[ficha]` e o espelho do jogador em `tokensJog`). **[corrigido]** Um doc `movimento/<masmorra>` não serve: o jogador só pode gravar em documentos com o próprio id. O gasto vai em `tokensJog/<pessoa>` junto da posição, como `{rodada, gasto}`; o número da rodada de movimento e a Disparada são do mestre, em `tokens`/`tokensPub`. Gasto de rodada antiga vale zero, então ninguém precisa zerar o documento dos outros. Quem avança a rodada é a tela do mestre.
   - Ao arrastar: `restante = desl×(disparada?2:1) − gasto`. Destino com caminho maior que o restante → vermelho; a régua mostra "6 m de 9 m".
   - O jogador pode andar em partes (andar 4,5 m, atacar, andar mais 4,5 m) até gastar tudo.
4. **Zerar:**
   - **Em combate:** quando a fila da iniciativa passa para o personagem (`cmb-prox`), zera `gasto` e `disparada` dele.
   - **Fora de combate:** quando todos os jogadores com token naquela masmorra (e andar) tiverem gastado algum movimento, zera todos.
   - **Confirmado pelo usuário (17/12):** "se moveu" = moveu **qualquer distância** (não precisa gastar o deslocamento todo).
   - **Botão do mestre "Nova rodada de movimento"**, para zerar na mão (jogador ausente, alguém que não quer andar). Aprovado pelo usuário.
   - Mostrar para os jogadores quem ainda falta mover ("Faltam: Lyra, Thorin"). Aprovado pelo usuário.
5. **Disparada:** botão do mestre no token selecionado ou na fila do combate. Marca `disparada:true` e aparece um selo no token e na régua.
6. **Mestre:** o arrasto do mestre ignora o limite e o caminho (pode pôr em qualquer lugar, como hoje), mas a régua continua mostrando a distância pelo caminho, só como informação. Mover um personagem como mestre **não gasta** o movimento do jogador.
7. **[corrigido]** Com a iluminação desligada as portas não têm estado e não bloqueiam, como hoje.
   **Portas:** aberta deixa passar e fechada bloqueia, usando o mesmo `m.abertas` da iluminação. Porta secreta não descoberta conta como parede.
8. **Outros tokens:** aliados podem ser atravessados; inimigos e espaço ocupado não podem ser o destino. Regra do D&D: não dá para terminar o movimento no espaço de outra criatura, e atravessar inimigo só se ele estiver Incapacitado, for Miúdo ou tiver dois tamanhos de diferença **[corrigido: Acrobacia não vale nas regras de 2024]**. Primeira versão: o caminho ignora tokens, e só o destino ocupado fica vermelho, como hoje.
9. **Mapas enviados pelo mestre (imagem, sem grade de paredes):** sem paredes conhecidas, mede só a distância (passos), sem bloqueio.

**Aceite:**
- Elfo com 9 m de deslocamento, fora de combate: arrasta 6 m (verde), solta; tenta mais 4,5 m → vermelho ("restam 3 m").
- Sala ao lado, atrás da parede, com porta aberta: o caminho contorna pela porta e a distância conta o contorno.
- Porta fechada: destino vermelho.
- Os 5 jogadores se movem → todos zeram e aparece "Nova rodada de movimento".
- Mestre ativa Disparada no Thorin → ele pode andar o dobro naquele turno.

---

## 5. Primeiro nome no topo do token

**Hoje:** `mesa-tokens.js` monta `rot:(g.nome||'?').trim().charAt(0).toUpperCase()` para o personagem (perto da linha 103) e desenha `t.rot` no centro do círculo.

**Fazer:**
- Para personagens: etiqueta com o **primeiro nome** (`nome.trim().split(/\s+/)[0]`) **acima** do token, com fundo escuro semitransparente e texto claro, como a régua de distância.
- Nomes longos: cortar com "…" na largura de cerca de 2 quadrados.
- Com zoom pequeno (quadrado < ~18 px), esconder a etiqueta e voltar para a inicial no centro.
- Monstros continuam como hoje (número ou inicial).
- Se houver retrato no token, a etiqueta fica por cima da imagem, sem cobrir o rosto.
- A etiqueta não pode ficar escondida pela neblina/escuro da iluminação para quem vê o token.

**Aceite:** "Aldric Ventoalto" aparece como "Aldric" acima do token; tokens vizinhos com etiquetas não se cobrem a ponto de ficarem ilegíveis.

---

## 6. Sons nas rolagens

**Hoje:** a Mesa não tem som nenhum (não há `AudioContext` nem `Audio`). A animação do dado (`.dz`) aparece para toda a mesa desde a v171 **[corrigido]**; o som é só para quem rolou.

**Fazer:**
- Gerar os sons no navegador com Web Audio (sem arquivos para baixar):
  - **rolagem normal:** chocalhar curto (ruído filtrado em pulsos, ~0,5 s);
  - **20 natural:** chocalhar + acorde brilhante subindo;
  - **1 natural:** chocalhar + nota grave descendo.
- Tocar junto com a animação `.dz`, **só para quem rolou** (não tocar para a mesa toda a cada rolagem de outro).
- **Acréscimo do usuário (17/12):** nos ataques e magias à vista dos jogadores, um som quando **acerta** e outro quando **erra**, para a mesa toda. O resultado sai quando o mestre aplica o dano ou marca "❌ Errou" (botão novo); 20 e 1 natural tocam na hora; efeito em área toca uma vez, quando todos rolaram (acerto = alguém falhou). Alvo escondido: só o mestre ouve. Vai em `combate/<masmorra>.som`. No item 8, com o alvo já escolhido, o resultado passa a sair sozinho.
- Crítico e falha crítica valem só para o d20 natural (ataque, teste, resistência, iniciativa), não para dados de dano.
- Botão de som (🔊/🔇) no topo, salvo no `localStorage` do aparelho. Começa ligado.
- Respeitar `prefers-reduced-motion` não é preciso, mas o volume deve ser moderado.
- iPhone/Safari: o `AudioContext` só libera depois de um toque. Criar e dar `resume()` no primeiro toque da página.

**Aceite:** rolar Percepção → som de dado; tirar 20 natural num ataque → som de crítico; 1 natural → som de falha; com 🔇, nada toca.

---

## 7. Alcance nos ataques

**Hoje:** `WEAPONS` já tem `alc` em pés (`'20/60'`, `'80/320'`) e a propriedade "alcance" (+1,5 m). `attackPanel` já mostra o alcance em metros (`pesM(a.alc)`). As magias têm o alcance como texto (`'18 m'`, `'Toque'`, `'Pessoal'`).

**Fazer:**
- Calcular para cada ataque:
  - corpo a corpo: 1,5 m (3 m com a propriedade "alcance");
  - à distância/arremesso: normal / longo (`20/60` → 6 m / 18 m);
  - magia: ler o alcance do texto (`N m`, `Toque` = 1,5 m, `Pessoal` = sem alvo).
- Mostrar na linha do ataque e da magia (já aparece para armas; acrescentar às magias com o item 8).
- Com um alvo escolhido no mapa (item 8), medir a distância entre os tokens (quadrados × 1,5 m, como a régua) e avisar:
  - dentro do normal → ok;
  - entre o normal e o longo → **desvantagem** (lembrete, sugerido na rolagem, como os de condição);
  - além do longo ou fora do corpo a corpo → bloqueia o pedido ("fora de alcance").
  - Ataque à distância com inimigo a 1,5 m → lembrete de desvantagem **[corrigido]** Talentos que tiram a desvantagem: Atirador Mágico (magias a 1,5 m), Atirador de Elite (armas a 1,5 m **e** alcance longo), Especialista em Besta (bestas a 1,5 m). Não vale se o inimigo estiver Incapacitado ou não vir o atacante.
- Linha de visão: se `mesa-luz.js` disser que o alvo não é visível, avisar "sem linha de visão" (não bloquear, o mestre decide).

**Aceite:** arco curto (24/96 m) contra alvo a 30 m → pedido com lembrete de desvantagem; a 15 m → normal; adaga corpo a corpo contra alvo a 4,5 m → "fora de alcance", com a opção de arremessar (6/18 m). **[corrigido]**

---

## 8. Jogador escolhe o alvo, mestre aprova

**Depende de:** `magias-rolagens-spec.md`, fases 2 a 4 (rolador com `+`, dados das magias, botão Conjurar) e do item 7.

### Decisões do usuário (16/12, confirmadas em 17/12)
- O jogador escolhe **o ataque ou a magia e o alvo**, e então a solicitação vai para o mestre.
- **O mestre aprova antes da rolagem:** nenhum dado rola antes da aprovação. Aprovado → a Mesa rola; recusado → nada rola e nada é gasto.

### Fluxo
1. Na ficha, o jogador toca em **Atacar** (arma) ou **Conjurar** (magia).
2. Escolhe o alvo:
   - tocando num token no mapa da masmorra (modo "escolher alvo"); ou
   - numa lista dos tokens visíveis para ele, com a distância de cada um.
   - Magia em área: escolhe o ponto/centro e a Mesa mostra quem está dentro (lista que o mestre pode ajustar). **[corrigido]** Forma e tamanho da área só existem no texto das magias: na primeira versão o jogador marca os alvos numa lista.
   - Magia com vários alvos (Mísseis Mágicos, Raio Ardente): escolhe vários.
3. A Mesa valida o alcance (item 7) e o espaço de magia disponível. Ainda **não gasta** o espaço.
4. Sai um **pedido** para o mestre: quem, o quê, alvo(s), distância, lembretes (desvantagem por alcance, condição, linha de visão).
   - **[corrigido]** O canal dos pedidos de teste não serve: só o mestre grava em `combate` e cabe um pedido por masmorra. Coleção nova `pedidosJogo/{self}` (regra em `TESTES/regras-banco.json` + backup).
   - O jogador vê "esperando o mestre" no quadro do item 1 e pode cancelar.
5. O mestre vê o pedido (alerta no combate e na aba Início) com **Aprovar** / **Recusar** (motivo opcional) e pode trocar o alvo ou marcar vantagem/desvantagem antes de aprovar.
6. **Aprovado:**
   - gasta o espaço de magia ou o recurso;
   - rola: ataque (d20 contra a CA do alvo, que só o mestre vê) e, se acertar, o dano; magia de resistência → abre o Efeito em área já preenchido com os alvos escolhidos;
   - **[corrigido]** quem rola é o aparelho do mestre, no momento em que aprova (a CA não sai de lá);
   - a rolagem é feita pela Mesa em nome do jogador e aparece no histórico como dele, com a animação e o som (item 6) **no aparelho do jogador**;
   - "🎯 Aplicar dano" já vem com o alvo certo marcado; o mestre confirma.
7. **Recusado:** o jogador vê o motivo e nada é gasto.
8. Em combate, de preferência só na vez do personagem, mas reações fora da vez (ataque de oportunidade) também podem ser pedidas.

### Cuidados
- A CA e os PV do monstro continuam escondidos do jogador (`tokensPub` não tem PV).
- O mestre pode desligar a aprovação (preferência da mesa), e aí a rolagem sai direto. Útil na mesa presencial e mais rápido. Aprovado pelo usuário (17/12); o padrão é **ligada**.
- Nada de rolagem antes da aprovação, para não dar margem a "rolar de novo".
- Pedido velho (o turno passou) expira ou fica marcado.

**Aceite:** a jogadora escolhe "Raio de Fogo" contra o Goblin 2 a 12 m → o mestre recebe o pedido, aprova → no celular dela o dado gira, 17 + 5 = 22 contra a CA 15, acerta, 2d10 = 13 de fogo → o mestre toca em Aplicar e o PV do Goblin 2 cai.

---

## 9. "O que fazer agora" também ajuda a completar a ficha

Pedido do usuário (17/12): o quadro do item 1 também aparece **na aba Ficha** e lista o que falta preencher.

**Hoje:**
- `spellWarnings(c)` (index.html) só avisa quando algo **passa** do limite: truques, preparadas, círculo máximo.
- `attackPanel` já avisa quando falta escolher maestria de arma (`mf`).
- A validação da criação (`errors.push(...)`) cobre atributos, perícias e afins, mas só na criação.

**Fazer:** uma função `pendenciasFicha(c)` que devolve itens `{txt, onde, acao}` e alimenta o quadro. Cada item tem um botão que leva direto ao lugar certo ("Aprender magia", "Escolher armas"…):
- **Magias faltando**, separadas por tipo e com os círculos que o personagem já pode usar:
  - "Faltam 2 truques (3/5)";
  - "Faltam 3 magias preparadas (6/9). Você pode escolher do 1º ao 3º círculo";
  - mostrar quantas magias ele tem em cada círculo, para ajudar a escolher ("1º: 4 · 2º: 2 · 3º: 0").
  - Observação de regra: no D&D 2024 o limite de preparadas é **um total**, não por círculo. A Mesa mostra a contagem por círculo só como ajuda e não exige nada por círculo.
  - Bruxo: magias de pacto. Paladino e Patrulheiro: só a partir do nível em que conjuram.
- **Subclasse** não escolhida a partir do nível 3.
- ~~Aumento de atributo / talento pendente~~ **[corrigido: fora]**: a subida de nível já obriga a escolher, e a ficha não guarda quais melhorias foram feitas.
- **Maestria em armas** faltando (reaproveitar `maeQtd`/`maeLista`).
- **Escolhas de classe pendentes:** estilo de luta, Ordem Divina/Primal, Invocações do Bruxo, Metamagia, Especialização etc., quando a ficha já tiver o campo.
- **Perícias** a escolher (classe, antecedente, espécie) que ficaram em branco.
- **Equipamento:** nenhuma arma ou armadura equipada; munição zerada nas armas que usam.
- **Opcional e discreto:** sem retrato, sem idiomas, sem história/aparência.
- Itens que dependem do mestre (mudança esperando aprovação) aparecem como "esperando o mestre", não como pendência do jogador.

Regras:
- Separar visualmente **"Agora"** (vez, testes, concentração, item 1) de **"Completar a ficha"** (este item). Na aba Ficha, "Completar a ficha" vem aberto; nas outras abas, recolhido.
- O mestre vê as mesmas pendências ao abrir a ficha de um jogador e um resumo por personagem na aba Início ("Lyra: faltam 2 magias").
- Some quando estiver tudo completo.

**Aceite:** um Mago de nível 5 com 3 truques e 6 preparadas vê "Faltam 1 truque (3/4)" e "Faltam 3 magias preparadas (6/9). Você pode escolher do 1º ao 3º círculo", e o botão abre "Aprender magia" já filtrado.

---

## 10. Fúria como condição com efeitos contados nas jogadas

Pedido do usuário (17/12): a Fúria vira uma condição/efeito no personagem, e **enquanto ela estiver ativa a Mesa conta as melhorias nas jogadas**.

**Exceção à regra geral:** hoje condições e efeitos **só lembram** vantagem/desvantagem (decisão de 2026-12). A Fúria é a primeira exceção: os bônus dela são aplicados de verdade. Deixar isso documentado no código.

**Hoje:**
- Fúria existe só como recurso com usos: `CLASS_RES.barbaro` (`k:'furia'`, 2 a 6 usos, volta 1 no descanso curto).
- Os efeitos com duração ficam em `mesa-efeitos.js` (EfeitoAtivo, `tipo:'efeito'`, com `dur`, `origem`, `conc`).
- `derive(c)` já soma efeitos de itens (`itemEfeitos(c)` → `d.ief`) e as fichas já levam vantagem da própria ficha (`fm`). É o caminho natural para somar a Fúria.

**Fazer:**
1. **[corrigido]** Não dá para entrar em Fúria com armadura pesada. Só o mestre grava efeitos: o estado ativo fica em `estado/<dono>.chars[ficha].furia` (o jogador já pode gravar) e aparece como selo junto dos efeitos. A concentração é encerrada pela tela do mestre, como hoje.
   **Ativar:** botão "Entrar em Fúria" na linha do recurso (e no quadro "Agora" durante o combate, para Bárbaros).
   - Gasta 1 uso de `furia`; sem uso → botão desligado.
   - Cria um EfeitoAtivo `{tipo:'efeito', k:'furia', nome:'Fúria', ico:'😡', alvo: o personagem, origem: ele mesmo}`, visível para todos.
   - Quem ativa: **o jogador** (é uma ação bônus dele), **sem aprovação do mestre** (confirmado pelo usuário em 17/12). O mestre vê o efeito e pode encerrar.
   - Ao entrar em Fúria: encerra a concentração que estiver ativa (aviso), porque o Bárbaro não pode se concentrar em Fúria.
2. **Efeitos aplicados enquanto ativa** (regras de 2024, SRD 5.2):
   - **Dano de Fúria:** soma +2 (níveis 1 a 8), +3 (9 a 15), +4 (16+) ao dano de ataques com arma ou ataque desarmado **que usam Força**. Aparece na linha do ataque em `attackPanel` ("+2 Fúria") e entra no **modificador** do dano, não nos dados: não dobra no crítico **[corrigido]**. Vale também para arma de arremesso usando Força.
   - **Vantagem** em testes de Força e testes de resistência de Força: entra como `fm:['vant']` em `rolAlvo` para `atr:FOR`, `res:FOR` e perícias de Força (Atletismo).
   - **Resistência** a dano de concussão, perfurante e cortante: `pjResist(id)` (usado por `mesa-dano.js` ao aplicar dano no personagem) passa a incluir esses tipos enquanto a Fúria estiver ativa. O dano sugerido já vem pela metade.
   - **Sem magia:** o botão Conjurar (spec das magias) fica desligado, com o motivo.
   - O selo 😡 aparece no token, na ficha e na fila do combate.
3. **Subclasses e níveis que mexem na Fúria** (aplicar quando a ficha tiver a subclasse ou o nível):
   - Berserker: **Frenesi** (dano extra de d6 em quantidade igual ao bônus de dano de Fúria, uma vez por turno, ao usar Ataque Imprudente). Mostrar como botão extra de dano.
   - Fanático: **Fúria Divina** (dano extra necrótico ou radiante, uma vez por turno, no primeiro acerto). Mesmo padrão.
   - Coração Selvagem e Árvore do Mundo: escolhas ao entrar em Fúria. Primeira versão: lembretes no efeito, sem aplicar.
   - Nível 11 **Fúria Implacável** e nível 15 **Fúria Persistente** (dura 10 minutos sem precisar estender; só termina Inconsciente ou com armadura pesada **[corrigido]**): lembretes (o teste de Constituição ao cair a 0 PV pode usar o motor de pedido de teste).
4. **Duração e fim** (lembretes, o mestre ou o jogador encerra):
   - dura até o fim do próximo turno e se estende ao atacar, forçar um teste de resistência ou usar a ação bônus; no máximo 10 minutos;
   - termina se ficar Incapacitado ou vestir armadura pesada;
   - em combate, no **fim** do turno do Bárbaro (menos no turno em que entrou em Fúria) **[corrigido]**, a fila pergunta "A Fúria continua?" (Sim/Encerrar);
   - fim do combate ou descanso → encerra.
5. **Histórico:** as rolagens feitas em Fúria mostram "😡 Fúria: +2 dano / vantagem (FOR)", para o mestre conferir.

**Aceite:**
- Bárbaro de nível 5 com machado grande entra em Fúria → gasta 1 uso, o token mostra 😡, o ataque mostra "1d12+3+2 cortante".
- Teste de Atletismo em Fúria → rola com vantagem sozinho, e o histórico diz por quê.
- O mestre aplica 10 de dano cortante nele → o sugerido é 5.
- Ele tenta conjurar → bloqueado ("Em Fúria você não pode conjurar").
- O mestre encerra a Fúria → os bônus somem na hora.

---

## Cuidados gerais
- Arquivos `.js` separados: **não declarar `const`/`let` no nível de cima** (colide com o index.html), como diz o topo de `mesa-tokens.js` e `mesa-efeitos.js`.
- Erros novos passam por `falhou(onde, erro)` para aparecer no ⚠.
- A ficha segue as regras oficiais à risca. Gastar movimento, espaço e recurso é estado de jogo (como PV) e **não** passa pela aprovação de mudanças da ficha. O pedido de ataque do item 8 é outra coisa: é uma aprovação de jogada.
- Testar no celular: até 720px a barra de abas fica no rodapé, e o mapa fica preso no topo (42vh).
- Testar com duas abas (o modo demonstração sincroniza pelo `localStorage`) para ver o mestre e o jogador ao mesmo tempo.
