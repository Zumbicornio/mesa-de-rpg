# QG do Aventureiro: áreas de magia no mapa

Spec para implementar no terminal. Escrita em 2026-12-20, com base no código da Mesa depois do commit `1a0fd6e` (teste 72).
Regras conferidas no SRD 5.2.1 (glossário: Cone, Cube, Cylinder, Emanation, Line, Sphere) e no Livro do Mestre (Areas of Effect na grade).

Ordem: **0 (decisões) → 1 → 2 → 3 → 4 → 5**. A fase 6 é opcional, só se o usuário pedir.

---

## O que já existe (não refazer)

- **Efeito em área** (`mesa-dano.js`, parte 2, `areaDe(mid)`, `alvosArea(mid)`, `rolarArea(mid)`): o mestre escolhe resistência, CD,
  dano, tipo e metade; **marca à mão** quem está na área (`A.sel['pj:<id>' | 'mon:<id>']`), rola os monstros e pede aos jogadores.
- **Magia de resistência pelo jogador** (`mesa-conjurar.js`, modo `res`): rola o dano e manda `r.area`; o mestre abre o Efeito em
  área já preenchido (`abrirAreaDe(rid)`), e se a rolagem trouxer `r.alvos` eles já vêm marcados.
- **Ação de monstro com resistência** (`areaDeMon`): o sopro do dragão preenche o Efeito em área, mas os alvos são marcados à mão.
- **Mapa com tokens** (`mesa-tokens.js`): canvas, quadrado de 1,5 m (`metros()`), tamanho do token em quadrados (`tam`), régua ao
  arrastar, tokens públicos (`tokensPub`, sem os monstros escondidos) e do mestre (`tokens`).
- **Grade que bloqueia a visão** (`mesa-luz.js`, "grade: o que bloqueia a visão"): paredes, portas fechadas e objetos altos.

**Falta só:** desenhar a forma no mapa e descobrir sozinho quem está dentro. O resto do fluxo (rolar, pedir, aplicar) não muda.

---

## Fase 0. Decisões

> **Feita em 2026-12-20:** o usuário aprovou as quatro propostas abaixo (A, B, C e D).

| # | Pergunta | Proposta |
|---|----------|----------|
| A | Quem põe a área no mapa? | **O jogador põe ao conjurar** (ele sabe onde quer a Bola de Fogo); o mestre confere e pode mover antes de rolar. O mestre também põe nas magias e ações dos monstros. |
| B | Paredes protegem? | **Sim.** Pelo SRD, a área não passa por cobertura total: quem está atrás de parede ou porta fechada (vista da origem) fica fora. Usa a grade do `mesa-luz.js`. |
| C | Aliados na área | **Entram marcados**, como manda a regra. O mestre desmarca se quiser (por exemplo, Esculpir Magias). |
| D | Quem vê a área desenhada | **A mesa toda** vê a forma por alguns segundos depois de conjurada (como o dado animado). Os monstros escondidos nunca aparecem na contagem do jogador. |

Outras escolhas já tomadas nesta spec (mudar só se o usuário pedir):
- Mapa plano: **altura ignorada** (voo, cilindro alto e esfera acima do chão contam como no chão).
- Fora do alcance da magia: o **jogador não consegue confirmar**; o mestre consegue, com aviso.
- "Ponto que você possa ver": **não é conferido** nesta versão (fica com o mestre).

---

## Fase 1. Forma e tamanho de cada magia (dados)

> **Feita em 2026-12-20** (teste 73, 29 conferências). 71 magias com forma no `dados-magias-rolagem.js` (6 magias novas entraram como modo `nada` só pela área; nenhuma rolagem antiga mudou).
> Leitor de texto em `mesa-areas.js` (`window.MESA_AREAS`: `deTexto`, `valida`, `rot`, `FORMAS`), carregado antes do `mesa-masmorras.js`. A forma vai em `r.area.forma` (magia, com o raio que cresce por círculo, e item) e em `A.forma` no Efeito em área, que mostra "📐 Área: ...".
> Monstros: `lerResistencia` devolve `forma` (64 de 67 ações com resistência leem a área; as 3 restantes não são área). Itens: campo "Área no mapa" no editor do Homebrew, "Preencher pelo texto" lê a área; varinhas de Bolas de Fogo e de Relâmpagos e o Colar de Bolas de Fogo já vêm com a forma (`mesa-itens.js`).
> Ficaram de fora de propósito (`FORMA_AJ` = null): objeto, ilusão, utilidade e muralhas em painéis. Muralhas retas viram linha; Chuva de Meteoros e Tempestade de Fogo põem uma forma por vez.

Em `FERRAMENTAS/srd/magias-rolagem.js`: ler a área do texto e do alcance de cada magia e gravar no `dados-magias-rolagem.js` gerado:

```
"Fireball":     {..., "forma":{"f":"esfera","t":6}}                       // raio 6 m, ponto ao alcance
"Burning Hands":{..., "forma":{"f":"cone","t":4.5,"pessoal":true}}        // sai do conjurador
"Lightning Bolt":{..., "forma":{"f":"linha","t":30,"l":1.5,"pessoal":true}}
"Thunderwave":  {..., "forma":{"f":"cubo","t":4.5,"pessoal":true}}
"Spirit Guardians":{..., "forma":{"f":"emanacao","t":4.5}}
"Moonbeam":     {..., "forma":{"f":"cilindro","t":1.5}}                   // só o raio da base importa
```

- Padrões do texto: "esfera de X m de raio", "cone de X m", "linha de X m (de comprimento) e Y m de largura", "cubo de X m",
  "cilindro de X m de raio", "emanação de X m". Alcance "Pessoal (...)" → `pessoal:true`. Alcance em metros → `alc` (para conferir).
- Hoje o texto tem cerca de 100 dessas menções (esfera 32, cubo 21, raio 22, emanação 8, cone 7, cilindro 7, linha 5).
  O que o leitor não entender vai para o relatório com `revisar`, e as correções à mão ficam em `AJUSTES`.
- A forma vale também para as magias de modo `nada` (Névoa, Teia, Emaranhar, Fogo das Fadas): elas desenham e marcam, sem dano.
- **Monstros:** o mesmo leitor no `lerResistencia(linha)` do `mesa-dano.js` ("cone de 9 m", "linha de 18 m e 1,5 m de largura").
- **Itens do Homebrew com `r.area`:** campo opcional de forma no editor do item (as mesmas 6 formas e o tamanho).

Teste 73 (caso novo): Bola de Fogo, Mãos Flamejantes, Relâmpago, Onda Trovejante, Espíritos Guardiões e o sopro de um dragão
saem com a forma certa; nenhuma magia de área do SRD fica sem forma, a não ser as listadas em `AJUSTES`.

---

## Fase 2. Quem está dentro (geometria, sem tela)

> **Feita em 2026-12-20** (teste 74, 19 conferências). Em `mesa-areas.js`: `gradeDe(masmorra)`, `quadrados(forma, grade, toks)`, `quem(forma, grade, toks)`, `origemBorda(tok, ang)`, `distancia(tok, forma)`.
> Posição da forma: esfera e cilindro em `x, y` (interseção); cubo em `x, y` (canto de cima à esquerda); cone e linha com `de` (tid) e `ang` (graus, 0 = leste, 90 = sul), ou `x, y` sem ninguém; emanação com `de`, ou `x, y` de um quadrado (objeto).
> Conferido: esfera de 6 m = 52 quadrados; cone de 4,5 m = 1 + 1 + 3 (a regra da metade deixa o 1º quadrado ao lado no limite); emanação de 4,5 m = 44; parede no meio da esfera corta o lado de trás.
> **Diagonal:** as formas usam a distância real (a linha de 30 m na diagonal pega cerca de 14 quadrados), enquanto a régua do QG conta cada diagonal como 1,5 m. Fica assim, a não ser que o usuário peça para contar como a régua.

Um módulo novo, **`mesa-areas.js`** (`window.MESA_AREAS`), sem desenho, só cálculo, para dar para testar sozinho:

```
quadrados(forma, grade) -> Set de "x,y"        quem(forma, tokens, grade) -> [tid]
forma = {f, t, l, x, y, ang, de, andar}   // x,y em quadrados (5,0 = interseção; 5,5 = centro); ang em graus; de = tid do conjurador
```

Regras na grade (quadrado = 1,5 m):
- **Um quadrado entra se pelo menos metade dele está coberta** (Livro do Mestre). Na conta: 16 pontos (4×4) em cada quadrado; entra com 8 ou mais.
  A mesma regra para todas as formas, então a linha na diagonal e a borda do cone não somem.
- **Esfera e cilindro:** origem **numa interseção** da grade; círculo de raio `t`. A origem entra (SRD).
- **Cubo:** quadrado de lado `t`, alinhado à grade. Com `pessoal`, uma face encosta no conjurador (que fica fora, como diz o SRD).
- **Cone:** origem num ponto da borda do conjurador, na direção `ang`. A largura em cada ponto é igual à distância até a origem
  (meio-ângulo de cerca de 26,6°) e o comprimento máximo é `t`. A origem fica fora.
- **Linha:** retângulo de comprimento `t` e largura `l` (padrão 1,5 m) a partir da borda do conjurador, na direção `ang`.
- **Emanação:** tudo a até `t` da borda do espaço da criatura `de`. A própria criatura fica fora (SRD), mas o mestre pode marcá-la.
- **Paredes (decisão B):** um quadrado só entra se a linha da origem até o centro dele não atravessa quadrado que bloqueia
  (mesma grade do `mesa-luz.js`, sem os objetos altos, porque eles não dão cobertura total).
- **Criatura Grande ou maior:** está na área se **qualquer** quadrado do espaço dela estiver.
- Só conta o **andar** da forma.

Teste 74 (caso novo, só cálculo): contagem de quadrados conhecida para cada forma em campo aberto; cone e linha em 8 direções;
esfera com parede no meio (metade de trás fica fora); token Grande com só um quadrado dentro conta; conjurador fora do próprio cone.

---

## Fase 3. O mestre põe a área no mapa

> **Feita em 2026-12-20** (teste 75, 20 conferências). No Efeito em área: linha "📐 Área" com a forma (6 opções ou "sem área no mapa"), o tamanho em metros e o botão **📐 Pôr no mapa** (`porNoMapa` no `mesa-dano.js`). O mapa abre a área pelo `MAS.tok.area.abrir({mid, forma, de, tipo, nome, ao})` (`mesa-tokens.js`, `T.area`): desenho translúcido na cor do tipo de dano, contorno exato, ponto de origem e a barra com "N criaturas na área", **✔ Marcar quem está na área** e **✖ Cancelar**. Enquanto a área está aberta, tocar no mapa mexe nela (os tokens não andam).
> Origem: a ação de monstro usa o 1º token dele de pé (`A.origem`); a magia ou o item do jogador usa o token do personagem; sem origem, a barra pede "Toque no token de onde a área sai" e o botão fica desligado. Tocar em outro token troca a origem.
> Depois de confirmar, a área fica no mapa tracejada ("marcada no mapa", **Mover** ou **Tirar do mapa**). Trocar a forma ou o tamanho, "Novo efeito" e "Rolar de novo aqui" tiram a área do mapa.
> Nota: cone saindo de criatura Grande corre pela linha da grade, então a 1ª coluna ao lado dela fica de fora (só um quarto coberto). É a regra da metade, não erro.

No **Efeito em área** (barra do combate), botão novo **📐 Pôr no mapa**:
1. Forma e tamanho vêm preenchidos quando o efeito veio de magia, monstro ou item; senão o mestre escolhe (6 botões + metros).
2. O mapa mostra a forma por cima dos tokens, translúcida, **com a cor do tipo de dano** (fogo laranja, frio azul-claro, etc.),
   e a contagem: **"4 criaturas na área"**.
3. **Esfera, cilindro e cubo:** tocar põe, arrastar move (encaixa na interseção ou no quadrado).
   **Cone e linha:** saem do token escolhido como origem (o monstro do sopro, já escolhido); arrastar o dedo gira a forma em volta
   dele, de 15 em 15°. **Emanação:** presa ao token.
4. **Confirmar** marca `A.sel` com quem está dentro (personagens e monstros, os escondidos também) e fecha o desenho.
   As caixas continuam lá para ajustar à mão. **Cancelar** não muda nada.
5. A forma fica no mapa do mestre enquanto o Efeito em área estiver aberto, para conferir na hora de rolar.

Nada novo no banco nesta fase.

Teste 75 (caso novo): o mestre põe uma esfera sobre dois monstros e um personagem e os três ficam marcados; mover a esfera troca as marcas.

---

## Fase 4. O jogador põe a área ao conjurar

Em `mesa-conjurar.js`, quando a magia tem `forma` (e o jogador tem token na masmorra do combate):
1. Depois de escolher o círculo, o quadro de conjurar mostra **"📐 Escolher onde"** e leva ao mapa, com a faixa
   "Toque onde a Bola de Fogo vai explodir" e os botões **✔ Conjurar aqui** e **✖ Voltar**.
2. O mesmo manuseio da fase 3. Com `pessoal`, a forma já nasce colada no token dele.
3. **Alcance:** fora do alcance a forma fica vermelha, aparece "Fora do alcance (45 m)" e o botão não deixa confirmar.
   A distância é contada como a régua conta.
4. Ao confirmar, a rolagem leva:
   - `r.forma = {f, t, l, x, y, ang, de, andar, mid}` (pequeno, vai junto na rolagem que já sincroniza; **sem coleção nova**);
   - `r.alvos` = quem o jogador vê dentro (só os tokens públicos).
5. **Todos da mesa** veem a forma desenhada por 4 s depois da rolagem (decisão D), sumindo devagar.
6. Quando o mestre abre o Efeito em área (`abrirAreaDe`), **a conta é refeita com os tokens do mestre**: os monstros escondidos
   dentro da área entram marcados. O jogador nunca vê os nomes deles (o evento já sai em segredo).
7. Sem token ou fora do combate: conjura como hoje, sem passo de mapa.
8. Pedido de jogada (`mesa-jogada.js`): a forma vai no pedido e aparece para o mestre ao aprovar.

Teste 76 (caso novo): o jogador conjura Bola de Fogo sobre dois monstros visíveis e um escondido; a rolagem leva 2 alvos;
o mestre abre e vê 3 marcados; fora do alcance o botão fica travado; Mãos Flamejantes sai colada no token.

**Feita em 2026-12-20.** O passo de mapa vale nas magias de resistência e nas que só registram (Teia, Névoa), com o mapa da masmorra na tela, o token do personagem nele e combate rolando ali. O quadro mostra "📐 Escolher onde" e "Conjurar sem o mapa". A forma não troca de dono (`fixo`); alcance pelo `MESA_AREAS.alcance` (no cubo, até o quadrado mais perto). Com a aprovação de jogadas ligada, "✔ Conjurar aqui" manda o pedido direto com `areaF` e os alvos que o jogador vê. O mestre refaz a conta com `tok.area.quemEm` (masmorra pelo id em `X.masmorra`). O desenho de 4 s (`tok.area.mostrar`) sai para quem conjura e, pelo `dzNovas`, para os outros. Teste 76 (30 conferências).

---

## Fase 5. Acabamento

- **Celular:** a faixa e os botões ficam fixos embaixo; o mapa acompanha o dedo; a contagem fica sempre visível.
- **Desfazer:** se o mestre mover a forma depois de rolar, aparece o aviso "As resistências já foram roladas para os alvos antigos".
- Tocar na forma durante os 4 s mostra o nome da magia e quem conjurou.
- Guia (`dados-guia.js`): explicar como pôr a área e por que o aliado também é marcado.
- Rodar a suíte inteira (avisar o usuário antes: cerca de 3 min), commit e publicação da Mesa.

**Feita em 2026-12-20.** No celular, a faixa da área fica fixa acima das abas (`.tok-sel.tok-area`), o mapa rola quando o dedo chega à borda e sobe para o topo ao escolher onde. Mexer na área confirmada depois de rolar deixa o aviso no resultado do Efeito em área (`A.depois`; "Novo efeito" tira). Tocar no desenho dos 4 s mostra a magia e quem conjurou (`flashToque`). O texto do "Como funciona?" está em `dados-guia.js` (`AREA`): o guia da criação de ficha não tem lugar para regras de combate, então ele aparece na própria faixa da área. Teste 77; suíte com 1544 conferências.

---

## Fase 6 (opcional). Áreas que ficam

Só se o usuário pedir. Névoa, Teia, Escuridão, Espíritos Guardiões e Luar ficam desenhadas no mapa enquanto durar a concentração:
- O mestre grava em `tokens/<masmorra>` e `tokensPub/<masmorra>` → `areas:{<id>:{forma, nome, conc:<ficha>}}`. Nenhuma regra nova,
  porque só o mestre grava, como o resto do documento.
- A área some quando o efeito "Concentrando: <magia>" acaba (`op.juntarConc` no `mesa-efeitos.js`, como a Bruxaria).
- A emanação anda com o token.
- Névoa e Escuridão bloqueiam a visão no `mesa-luz.js`.
- Aviso para o mestre quando uma criatura entra na área ou começa o turno nela (Espíritos Guardiões, Luar).

**Feita em 2026-12-20.** O mestre grava a área (`tok.area.fixar`) quando vê a rolagem com `r.forma` e `r.conc` (no `vigiar` ou ao conjurar/aprovar). Ela sai quando o efeito `conc-<rolagem>` acaba, com 20 s de folga para o efeito entrar (`areasVarrer`, a cada 1,5 s). O mestre também pode usar "Tirar" na linha "🧠 No mapa". Encobrem a visão (`bloq`, só com a iluminação ligada): Nuvem de Névoa, Escuridão, Névoa Fétida, Névoa Mortal, Tempestade de Granizo, Fome de Hadar e Nuvem Incendiária. Avisam (`aviso`): as de dano (com `r.area`) e Teia, Crescer Espinhos, Névoa Fétida, Tempestade de Granizo, Fome de Hadar, Tentáculos Negros, Constrição, Silêncio e Graxa. O aviso de "começa o turno" usa `filaMov(mid).vezTok`, então só vale para quem está na fila com token (grupo de monstros sem token não avisa). "💥 Efeito em área" no aviso abre o efeito com a regra da magia, o dano por rolar e só aquela criatura marcada. Teste 78; suíte com 1559 conferências.

---

## Fora desta spec

- Altura e voo (área em 3D).
- Conferir se o conjurador vê o ponto escolhido.
- Grade hexagonal.
