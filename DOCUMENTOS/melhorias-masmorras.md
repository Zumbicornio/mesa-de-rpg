# Melhorias nas masmorras por imagem

QG do Aventureiro. Reúne as decisões de 21/12/2026 e substitui as versões separadas. Conferido com o código e o servidor em 22/12/2026. Andamento: Parte 5 feita (versão 250), Parte 1 feita (versões 251 e 252), Parte 4 fase 1 feita (versão 253), Parte 2 feita (Etapas 1 a 4 na versão 254, Etapa 5 na versão 255), Parte 3 feita (versões 256, 260, 261 e 263) e Parte 4 fase 2 feita (versão 262). **Todas as partes estão feitas** (23/12/2026).

| Parte | O que faz |
|---|---|
| 1. Alinhamento da grade | Encaixa os quadrados da imagem na grade e acerta a escala |
| 2. Controle de inimigos | Evita excesso de salas, combates e monstros |
| 3. Sugestão de planta sem IA e paredes finas | Melhora a planta sugerida e permite paredes entre quadrados |
| 4. Importar Universal VTT | Lê mapas prontos e guarda uma versão leve |
| 5. Correção: imagens esquecidas no servidor | Evita que fundos abandonados fiquem guardados |

## Ordem de construção

1. Alinhamento da grade (Parte 1), leitura básica do Universal VTT (Parte 4, fase 1) e correção das imagens esquecidas (Parte 5), porque as três mexem no mesmo fluxo da imagem.
2. Controle de inimigos (Parte 2).
3. Sugestão de planta e paredes finas (Parte 3), passos 1 a 3 da ordem descrita nela: amostras e salas por área contínua, paredes finas, paredes nas linhas.
4. Leitura completa do Universal VTT (Parte 4, fase 2), logo depois das paredes nas linhas.
5. Portas parecidas e dúvidas (Parte 3, passo 4).

## Vale para todas as partes

- Masmorras já salvas não mudam sozinhas, e o gerador automático continua igual.
- O mestre confere e confirma antes de aplicar, e pode desfazer.
- A análise das imagens roda no aparelho, sem IA.

## Parte 1: Alinhamento da grade nas masmorras por imagem

Aprovado pelo mestre em 21/12/2026. **Feita em 22/12/2026 (versão 251).**

Como ficou: botão **📐 Alinhar grade** na barra da imagem (`mtGradeDetectar`: perfil das bordas em cada direção; candidatos pela autocorrelação, medidos por um "pente" que conta em quantas posições há linha; ganha o menor tamanho perto do melhor; linhas alternadas viram 2× ou 3×; refino pela posição das linhas). A prévia é a grade do mapa em azul por cima da imagem. A faixa parcial de uma borda ganha quadrado próprio se tiver meio quadrado ou mais. Confirmar troca o tamanho da grade e marca `m.alinhada`; Desfazer guarda também a posição da imagem. Diferença do texto abaixo: tokens já postos no mapa **não** são tirados; o aviso antes de confirmar diz quantos são e pede para conferir a posição deles depois. Medido num mapa real (naufrágio, 1053 × 592, JPEG) com grades desenhadas por cima: acertou 5 de 6 (27,8 a 70 px, clara e escura); a grade de 2 px quase apagada caiu no "não tive certeza"; sem grade também avisa. Leva de 0,1 a 0,25 s. Referência para o corte (pedido de 22/12, versão 252): o retângulo do ✂ Cortar mostra quantos quadrados sobram, verde se cabe (até 134 × 94) e vermelho se passa; o painel da grade mostra o ideal (até 134 × 94 quadrados e pelo menos 20 px por quadrado), os px por quadrado da imagem e avisa "Grande demais" ou "Pouco nítida". Teste 88 (38 conferências).

### Problema

- O mestre ajusta a largura da imagem no olho até os quadrados dela casarem com os da grade.
- A grade tem tamanho fixo: 80 × 60 (pequena), 108 × 76 (média) ou 136 × 96 (grande). A imagem é ampliada para caber nela.
- Um mapa de 32 × 24 quadrados numa grade média pode ocupar cerca de três vezes mais quadrados em cada direção. Isso distorce deslocamento, alcance, luz e tamanho das salas.

### Como vai funcionar

#### Etapa 1: detectar os quadrados

O mestre sobe a imagem, corta e gira como hoje, e toca em **Alinhar grade**.

1. O app procura na imagem linhas que se repetem à mesma distância, na horizontal e na vertical.
2. A distância entre elas dá o tamanho do quadrado. A posição dá o encaixe.
3. As duas direções precisam chegar a tamanhos parecidos. Se não chegarem, ou se a repetição for fraca, o app avisa que não teve certeza e abre o ajuste manual.

O cálculo roda no próprio aparelho, sem IA e sem enviar a imagem.

#### Etapa 2: conferir

A grade aparece por cima da imagem, com o resultado:

> 32 × 24 quadrados · 48 × 36 m

Opções: **Confirmar**, **Dobrar**, **Dividir por 2** e **Ajustar**. Dobrar e dividir corrigem o erro mais provável, que é pular uma linha ou contar meio quadrado. Nada muda antes de confirmar.

#### Etapa 3: ajustar à mão, se precisar

- **Marcar quadrados:** o mestre arrasta sobre um trecho e diz quantos quadrados ele tem. Marcar 5 ou mais dá um resultado mais preciso que marcar 1.
- **Informar o tamanho:** o mestre digita largura e altura em quadrados, por exemplo 32 × 24.
- **Ajuste fino:** setas movem a grade aos poucos, e dois botões aumentam ou diminuem o quadrado.

#### Etapa 4: ajustar o tamanho do mapa

Ao confirmar, a grade da masmorra passa a ter o tamanho real da imagem, mais 1 quadrado de borda em cada lado. Um mapa de 32 × 24 vira uma grade de 34 × 26.

- Limites: de 10 × 10 a 136 × 96 quadrados. Acima disso, o app pede para cortar a imagem.
- Se já houver salas desenhadas, o app avisa que a planta será refeita e pede confirmação. **Desfazer** volta ao estado anterior.
- Se a masmorra já tiver tokens, monstros, tochas ou névoa revelada no mapa, o aviso diz isso também: com a grade em outro tamanho, essas posições deixam de valer e são tiradas do mapa. **Desfazer** traz tudo de volta.
- Depois do alinhamento, **Sugerir planta** lê cada quadrado no lugar certo.

### O que muda no código

| Arquivo | Mudança |
|---|---|
| `mesa-masmorras.js` | Detecção nova, prévia da grade e ajustes no painel da imagem; troca do tamanho da grade; Desfazer passa a guardar também a posição da imagem |
| `mesa-tokens.js` e `mesa-luz.js` | Conferir se funcionam com grades de qualquer tamanho dentro dos limites |

### O que não muda

- Masmorras já salvas continuam com a grade atual, inclusive o Mausoléu. Para corrigir a escala de uma delas, é preciso refazer a planta a partir da imagem.
- O gerador automático e seus três tamanhos continuam iguais.
- Os ajustes atuais (mover, zoom, cortar, girar e endireitar) continuam disponíveis.

### Limites conhecidos

- Mapas sem grade desenhada dependem do ajuste manual.
- Texturas repetidas, como piso de ladrilhos, podem confundir a detecção. Por isso o mestre sempre confirma.
- Fotos tiradas de lado precisam de correção de perspectiva, que fica para depois.
- Grade hexagonal fica de fora.

### Testes antes de publicar

1. Mapas com grade clara, escura, fina e quase apagada: comparar com o tamanho conhecido.
2. Mapa sem grade: o app deve avisar que não teve certeza.
3. Mapa com piso de ladrilhos: conferir o aviso e os botões Dobrar e Dividir por 2.
4. Imagem cortada no meio de um quadrado: conferir o encaixe.
5. Marcar quadrados, ajuste fino e Desfazer no celular.
6. Mover tokens, luz, névoa e áreas de magia numa grade pequena.
7. Abrir uma masmorra antiga e confirmar que nada mudou.

### Decisões aprovadas em 21/12/2026

1. **Valor do quadrado:** sempre 1,5 m, como no resto do app. Mapas com quadrados de 3 m ficam para depois.
2. **Alinhar antes de Sugerir planta:** não é obrigatório. O app recomenda quando o alinhamento ainda não foi feito.

## Parte 2: Controle de inimigos nas masmorras por imagem

Aprovado pelo mestre em 21/12/2026. **Etapas 1 a 4 feitas em 22/12/2026 (versão 254); Etapa 5 feita em 22/12/2026 (versão 255).**

Como ficou: ✨ Sugerir planta junta os pedaços (`mtJuntarPedacos`: abertura de 3+ quadrados, até 1 de distância, sem porta) e marca `m.daImagem`; área < 20 vira recanto (chão de corredor, `m.recantos` guarda os retângulos, contorno de pontinhos no editor). Ferramentas 🧩 Juntar, 🔀 Separar e 🏠 Virar sala só aparecem em masmorra da imagem (`m.daImagem` ou com fundo). Sala juntada = retângulo principal + `r.partes`; as partes contam para tocar na sala, névoa, ligações, portas secretas, armadilhas de corredor, tokens (`celulasSala`, `porEncontro`) e apagar. Pronto abre o resumo (cópia da masmorra; nada muda antes de Confirmar) com Menos/Mais inimigos (±10% da cota e ±2 no teto por personagem, até 2 passos), Sortear de novo e Voltar a editar. Cota e limites só no Pronto do editor (`mtCota`, `mtLimitarEnc`, `mtTeto`); `tiposAndar` e `buildEncounter` não mudaram, então o gerador e as sementes antigas ficam iguais. Simulação com a planta salva do Mausoléu: 30 pedaços → 12 salas e 11 recantos, igual à tabela abaixo. Teste 90 (21 conferências).

Etapa 5 (versão 255): botão **⚖️ Recalcular encontros** na barra da masmorra montada já salva (`mtRecalcular`, numa cópia): junta os pedaços (só se veio da imagem; a entrada, o chefe, as secretas e a sala do grupo nunca viram recanto, e a entrada não se junta com o chefe), renumera pelo mesmo Pronto do editor (`op.recalc`), aplica a cota, o limite por sala e o teto e troca os encontros. A sala que muda de tipo guarda nome, descrição, notas, revelada, objetos, perigo e tesouro; a do chefe fica inteira. Notas, tesouro e armadilha de um pedaço que deixa de ser sala vão para a sala que fica com ele (recanto: a mais próxima pela borda). O resumo mostra antes e depois, com Menos/Mais inimigos e Sortear de novo. Confirmar troca os monstros do mapa (`TOK.monTrocar`: saem os dos encontros, entram os novos, menos na sala do grupo) e salva; ↩ Desfazer volta a masmorra e os monstros até sair dela. Em combate o botão fica bloqueado. Diferença do texto abaixo: as salas que continuam de combate ganham encontro novo, mas o resto do conteúdo de todas as salas (armadilhas, tesouros, mistérios) fica; não é preciso salvar antes (Confirmar salva tudo). Simulação com a cópia do Mausoléu (7 sorteios): 30 → 12 salas e 11 recantos, 5 combates (4 com Menos, 6 com Mais), 12 a 20 monstros, 4.300 a 5.900 XP. Teste 91 (26 conferências).

Depende da Parte 1, porque os limites contam quadrados por sala. As 12 salas simuladas no Mausoléu usam a grade atual e podem mudar se a planta for refeita com a grade alinhada. O botão "Recalcular encontros" não corrige a escala.

### Problema

Caso medido: O Mausoléu de Lady Isembra Corvalto (4 personagens de nível 3, tamanho médio, ritmo equilibrado).

| Medida | Hoje |
|---|---|
| Salas | 30 |
| Encontros, com o chefe | 19 |
| Monstros | 101 |
| XP total | 15.200 |

Causas no código:

1. `mtImgUsar` transforma cada retângulo de chão de 3×3 ou mais numa sala. Uma sala irregular vira várias.
2. `tiposAndar` sorteia o tipo de cada sala separadamente. Mais salas geram mais combates, sem limite.
3. `buildEncounter` calcula o XP de cada encontro sem olhar o total da masmorra nem o tamanho da sala. Um encontro comum pode ter até 14 criaturas.

### Como vai funcionar

#### Etapa 1: juntar os pedaços de sala

- Dois pedaços viram uma sala só quando têm entre si uma abertura de 3 quadrados ou mais, com no máximo 1 quadrado de distância e sem porta no meio.
- Aberturas de 1 ou 2 quadrados continuam sendo passagens.
- Áreas com menos de 20 quadrados, depois de juntar, viram recantos: o chão continua lá, mas sem número e sem encontro.
- Juntar pedaços e criar recantos vale **só para masmorras que vieram da imagem**: a planta foi feita com **Sugerir planta** (o app passa a marcar isso na masmorra) ou a masmorra tem imagem de fundo, como o Mausoléu. Nas montadas só à mão, cada sala desenhada pelo mestre continua sendo sala, mesmo pequena.
- O mestre pode corrigir com três ações: **Juntar**, **Separar** e **Virar sala** (para um recanto).

Simulação com a planta salva do Mausoléu:

| Passo | Resultado |
|---|---|
| Planta atual | 30 salas |
| Depois de juntar | 23 áreas |
| Depois de separar os recantos | 12 salas e 11 recantos |

Uma masmorra média do gerador tem de 10 a 13 salas.

#### Etapa 2: limitar os combates da masmorra

A quantidade de combates passa a ser uma cota, em vez de um sorteio por sala:

| Ritmo | Salas comuns com combate | Teto de monstros no mapa |
|---|---|---|
| Leve | 25% | 4 por personagem |
| Equilibrado | 35% | 6 por personagem |
| Pesado | 45% | 8 por personagem |

- "Salas comuns" exclui a entrada, a do chefe e as secretas.
- O chefe fica fora da cota, mas os monstros dele contam no teto.
- Guardas da entrada e das salas secretas também contam no teto.
- As salas que deixam de ser combate viram armadilha, mistério, tesouro ou descanso.

#### Etapa 3: limitar os monstros pelo tamanho da sala

O máximo de monstros por sala é o menor destes três valores:

- 1 criatura Média para cada 6 quadrados (uma criatura Grande conta como 4)
- 2 por personagem
- 10

Quando o limite cortar o grupo, o gerador procura **menos criaturas, porém mais fortes**, dentro do mesmo XP. Se nenhuma servir, o encontro fica mais fácil.

Exemplo: uma sala de 5×5 tem 25 quadrados e recebe no máximo 4 criaturas Médias.

`buildEncounter` e `tiposAndar` também servem ao gerador automático. A cota e o limite entram como uma opção que só as masmorras montadas à mão ou por imagem ligam. Com a opção desligada, as duas funções fazem os mesmos sorteios, na mesma ordem, para as sementes antigas gerarem as mesmas masmorras.

#### Etapa 4: mostrar o resumo antes de confirmar

Ao tocar em **Pronto**, o mestre vê um resumo antes de aplicar:

> 12 salas · 5 combates · cerca de 20 monstros · 5.300 XP

Opções: **Menos inimigos**, **Mais inimigos**, **Sortear de novo** e **Confirmar**. Nada muda no mapa antes de confirmar.

#### Etapa 5: botão "Recalcular encontros"

Corrige uma masmorra montada à mão ou por imagem que já está salva, como o Mausoléu. Só age quando o mestre toca.

1. O app aplica as Etapas 1 a 3 à masmorra salva. A Etapa 1 (juntar e recantos) só entra se a masmorra veio da imagem; nas montadas só à mão, o botão aplica apenas as Etapas 2 e 3.
2. O mestre vê o resumo da Etapa 4, com o antes e o depois.
3. Ao confirmar, as salas são renumeradas e os encontros, trocados. Os monstros antigos saem do mapa e os novos entram.

- **Continuam iguais:** a planta, a imagem de fundo, o chefe, as notas do mestre, as salas já reveladas e a posição dos personagens.
- **Salas juntadas:** as notas de todos os pedaços são reunidas. O tesouro de um pedaço que deixa de ser sala passa para a sala mais próxima.
- **Durante um combate:** o botão fica bloqueado.
- **Desfazer:** volta ao estado anterior, inclusive os monstros no mapa, até o mestre sair da masmorra.

### Resultado esperado no Mausoléu

| Medida | Hoje | Estimativa |
|---|---|---|
| Salas | 30 | 12 |
| Combates, com o chefe | 19 | 5 |
| Monstros | 101 | até 24 |
| XP total | 15.200 | cerca de 5.300 |
| XP por personagem | 3.800 | cerca de 1.300 |

Do nível 3 ao 4 são necessários 1.800 XP por personagem. As 12 salas vêm da simulação. Os demais números são estimativas pelas regras acima e variam com o sorteio.

### O que muda no código

| Arquivo | Mudança |
|---|---|
| `mesa-masmorras.js` | Junção em `mtImgUsar` (e marca de que a planta veio da imagem), cota em `tiposAndar` e limite em `buildEncounter` (os dois só com a opção ligada), resumo antes de `mtPronto`, botão "Recalcular encontros" |
| `mesa-tokens.js` | `celulasSala` e `porEncontro` passam a usar a sala inteira; troca dos monstros no mapa ao recalcular |
| `mesa-luz.js` | Conferir a visão e as tochas nas salas com mais de uma parte |

Uma sala juntada guarda o retângulo maior como principal e os outros em `partes`. Salas sem `partes` funcionam como hoje.

### O que não muda

- Masmorras já salvas continuam iguais, inclusive o Mausoléu, até o mestre usar "Recalcular encontros".
- Monstros já postos no mapa só saem por esse botão.
- O gerador automático de masmorras não muda.
- Fichas, Homebrew, tesouros e regras de combate ficam como estão.

### Testes antes de publicar

1. Refazer a planta do Mausoléu numa cópia e conferir salas, monstros e XP.
2. Conferir que nenhuma sala passa do limite em 200 sorteios, nos três ritmos e nos níveis 1, 3, 5, 10 e 15.
3. Abrir uma masmorra antiga e confirmar que nada mudou.
4. Conferir névoa, luz, toque e monstros numa sala com mais de uma parte.
5. Conferir Juntar, Separar, Virar sala e Desfazer no celular.
6. Usar "Recalcular encontros" numa cópia do Mausoléu: conferir notas, tesouros, salas reveladas, posição dos personagens e Desfazer.
7. Gerar masmorras automáticas com sementes antigas e confirmar que saem iguais.

### Decisões aprovadas em 21/12/2026

1. **Onde vale:** só nas masmorras montadas à mão ou por imagem. O gerador automático continua como está, e as sementes antigas geram as mesmas masmorras.
2. **Juntar e recantos (decidido em 22/12/2026):** só nas masmorras que vieram da imagem. Nas montadas só à mão, valem apenas a cota e o limite de monstros.
3. **Limites:** valem os números das Etapas 2 e 3.
4. **Botão "Recalcular encontros":** entra no app, como descrito na Etapa 5.

## Parte 3: Sugestão de planta sem IA e paredes finas

Aprovado pelo mestre em 21/12/2026. A IA fica de fora por decisão do mestre. **Em teste (pedido de 22/12): feita no artifact de testes e no ramo git `parte3-planta`; só vai para a Mesa depois de aprovada.** Passo 1 (B1 e B3) feito em 22/12/2026 e levado à Mesa (versão 256). Passo 2 (Bloco A, paredes finas) feito em 23/12/2026 e levado à Mesa (versão 260). Passo 3 (B2, paredes nas linhas) feito em 23/12/2026 e levado à Mesa (versão 261). Passo 5 (B4 e B5, portas parecidas e dúvidas) e a janela no editor (pedido de 23/12) feitos em 23/12/2026 e levados à Mesa (versão 263). **A Parte 3 está completa.**

Como ficou o passo 1: na prévia do ✨ Sugerir planta, **🟩 Chão** e **🧱 Parede** marcam amostras tocando na imagem (até 8 de cada; tocar de novo tira; girar ou cortar a imagem limpa). Com pelo menos uma de cada, cada quadrado é comparado pela cor média e pela textura (variação do tom em 25 pontos), cada medida na escala da variação dela no mapa, com a amostra mais parecida de cada tipo (`mtImgPisoAmos`); limpeza leve (chão solto sai, buraco de 1 cercado entra). "mais chão / mais parede" passa a pesar um lado. Usar a planta com amostras: chão onde cabe um bloco de 3×3 é sala e cada área contínua vira uma sala (maior retângulo principal, o resto em `partes`); passagens de 1 ou 2 quadrados viram corredor (`mtSalasArea`); depois a mesma junção e os recantos da Parte 2. Sem amostras, tudo como antes. Medido no mapa real do naufrágio (108 × 76): análise em 6 ms, planta em 150 ms; navio, praia e caminho saem como áreas contínuas, mas rochas claras parecidas com o convés entram como chão (corrigir com mais amostras de parede ou o controle; o passo 5 resolve). Teste 92 (16 conferências; mapa texturizado em que o claro/escuro erra 204 de 319 quadrados e as amostras erram 0).

### Problema

- **Sugerir planta** só compara claro e escuro, com um limite único para a imagem toda. Erra com piso texturizado, sombras e mapas coloridos.
- Cada área de chão é cortada em retângulos, então uma sala irregular vira várias.
- Portas não são detectadas.
- No app, parede e porta ocupam um quadrado inteiro. Paredes finas, comuns nos mapas prontos, não têm como ser representadas.

Tudo abaixo roda no aparelho, sem IA e sem enviar a imagem para análise.

### Bloco A: paredes finas

O mapa passa a aceitar paredes e portas **na linha entre dois quadrados**, além das paredes atuais.

- Paredes retas na grade, em diagonal ou em trechos curtos que formam curvas.
- Ferramenta **Parede**: arrastar cria um trecho; tocar num trecho o apaga.
- Ferramenta **Porta** na linha: comum, trancada, emperrada ou secreta, como hoje.
- Visão, luz, movimento, alcance dos ataques e áreas de magia respeitam essas paredes.

Esta é a parte mais trabalhosa, porque os cálculos atuais consideram quadrados inteiros bloqueados. Masmorras sem paredes finas continuam com o cálculo de hoje.

Como ficou o passo 2 (23/12/2026): módulo novo `mesa-paredes.js`. No mapa, `m.paredes = [{i, a:[x,y], b:[x,y]}]` (trechos de canto a canto da grade) e `m.portasL = [{i, a, b, t}]` (porta de 1 quadrado numa linha); porta na linha aberta = `'P' + i` em `m.abertas`. Cada trecho vira pedaços de 1 quadrado: reto fica na borda entre dois quadrados; diagonal corta o quadrado ao meio e esse quadrado fica bloqueado, como parede; trecho inclinado vira escadinha. No editor: **📏 Parede fina** (arrastar de canto a canto; tocar no trecho apaga) e **🚪 Porta na linha** (cada toque troca comum, trancada, emperrada, secreta, sem porta). Visão e luz: a mesma conta de sempre numa grade fina (bordas e cantos viram casas); o canto só fecha onde se encontram dois pedaços, para a porta aberta não virar fresta. Movimento: os tokens não cruzam parede fina nem cortam quina (paredes finas barram mesmo sem a iluminação; portas na linha seguem a regra das portas de quadrado). Ataques (linha livre) e áreas de magia (cobertura total): a linha reta não pode cruzar parede fina nem porta fechada; passar exatamente por uma junta conta, passar rente à ponta não. O mestre abre e fecha a porta na linha tocando nela, como as outras. Paredes finas separam salas no Pronto (porta secreta na linha conta como as secretas). Com imagem de fundo, só o mestre vê as paredes finas, em dourado. Teste 94 (33 conferências; visão de 2 personagens num mapa 120 × 90 com 60 paredes em 12 ms). Masmorras sem paredes finas: nada muda.

### Bloco B: sugestão de planta melhor

1. **Mostrar o que é chão.** O mestre toca em 2 ou 3 pontos de chão e em 1 ou 2 de parede. O app compara cor e textura de cada quadrado com essas amostras.
2. **Procurar paredes nas linhas.** Com a grade alinhada, o app procura um traço contínuo entre cada par de quadrados vizinhos. As próprias linhas da grade são descontadas.
3. **Separar as salas.** Cada área contínua de chão vira uma sala, dividida onde a passagem estreita para 1 ou 2 quadrados. Vale a mesma regra da Parte 2, para as duas não se contradizerem.
4. **Achar portas parecidas.** O mestre toca numa porta, e o app procura desenhos parecidos nas paredes, em pé e deitados. Cada achado precisa de confirmação.
5. **Mostrar as dúvidas.** Quadrados incertos aparecem em amarelo. O mestre corrige com um pincel, e o app refaz a sugestão usando as correções como novas amostras.

Sem amostras, o botão continua funcionando como hoje. O alinhamento é recomendado, não obrigatório. Sem ele, os passos 2 e 4 ficam desligados.

Como ficou o passo 3 (B2, 23/12/2026): com a grade alinhada, a prévia do ✨ Sugerir planta ganha **🧱 Paredes nas linhas** (ligado; desligar volta ao de antes) e um controle "menos / mais". Cada borda entre dois quadrados de chão é medida em 8 pontos, longe das pontas: em cada ponto o app procura, até 20% do quadrado para cada lado da linha, uma faixa de cor própria, diferente das faixas logo ao lado e que não seja mistura das duas (a divisa entre dois pisos não conta). A borda vira parede quando o risco é contínuo (6 dos 8 pontos) e fica bem acima da borda típica do mapa, que é a própria linha da grade. Pedaço de 1 quadrado solto no meio do chão fica de fora; pedaços seguidos viram um trecho. As paredes achadas aparecem em vermelho na prévia e entram como paredes finas ao usar a planta (as finas de antes saem com a planta; Desfazer volta). Vão de 1 ou 2 quadrados na parede separa as salas e vão de 3 junta, nas salas por área (o bloco de 3×3 não pode ter parede dentro) e nos retângulos (o retângulo não atravessa parede); a junção da Parte 2 também respeita as paredes. Porta desenhada na linha vira parede: o mestre põe 🚪 Porta na linha em cima. Menos de 10 px por quadrado: não procura. Teste 95 (19 conferências, imagem de linhas: acha as 4 paredes certas, nenhuma falsa, em 45 ms). No mapa ilustrado de um .dd2vtt, comparado com as paredes do arquivo: nos andares de paredes claras sobre fundo escuro acha a maior parte; no térreo, com paredes claras e finas no meio de muita textura, acha pouco (mapa muito ilustrado ainda pede correção, como previsto).

Como ficou o passo 5 (B4 e B5, 23/12/2026), na prévia do ✨ Sugerir planta:

- **🚪 Portas parecidas** (só com a grade alinhada): o mestre toca numa porta desenhada na linha entre dois quadrados. Cada borda da grade vira um retrato pequeno da imagem em volta dela (10 × 8 pontos em cor, sempre na mesma posição em relação à linha, então em pé e deitada ficam iguais) e é comparada com o exemplo por correlação, também espelhada. As parecidas aparecem em laranja; tocar numa confirma (verde) ou desfaz; ✔ Confirmar todas e ✖ Nenhuma; controle "menos / mais". Só o exemplo e as verdes entram na planta, como portas na linha (tomam o lugar da parede achada ali). Tocar no exemplo tira a busca; parecidas demais avisam que o exemplo parece uma linha comum. Girar ou cortar a imagem tira a busca.
- **Dúvidas e pincel:** em amarelo, os quadrados em que o app ficou em dúvida (amostras: a de chão e a de parede mais parecidas quase à mesma distância, até 25%; sem amostras: o tom perto do limite, 12% da distância entre o chão e a parede médios). **🖌 Pincel: chão / parede** pinta arrastando; o quadrado pintado fica como o mestre pintou e vira amostra (até 64 de cada tipo), e a sugestão refaz a conta. Limpar pincel volta ao de antes.
- Teste 97 (27 conferências: as 3 portas achadas, sem a mesa e a janela; a mancha cinza em dúvida; pincel).

**Janela no editor (pedido de 23/12/2026):** ferramenta **🪟 Janela** no Montar à mão. Num quadrado de passagem entre paredes, como a porta (`m.doors` com `t: "janela"`), ou numa linha da grade (`m.janelas`). Ninguém passa, ataca ou lança magia por ela, com ou sem iluminação; a visão e a luz passam quando ela está aberta. Começa aberta; com a iluminação ligada, o mestre toca nela para fechar ou abrir (`f: true` = fechada; cinza com X no desenho). A janela não liga as salas no ✅ Pronto. A ferramenta Porta numa janela troca por porta, e a Janela numa porta troca por janela. As janelas do arquivo VTT também abrem e fecham. Teste 98 (23 conferências).

### Ordem de construção

1. Amostras de chão e parede, e salas por área contínua (B1 e B3).
2. Paredes finas (Bloco A).
3. Paredes nas linhas (B2), que dependem do Bloco A.
4. Fase 2 da importação (Parte 4), logo depois das paredes nas linhas.
5. Portas parecidas e dúvidas (B4 e B5).

### O que muda no código

| Arquivo | Mudança |
|---|---|
| `mesa-masmorras.js` | Análise da imagem, ferramentas novas, desenho das paredes finas |
| `mesa-luz.js` | Visão, luz e passagem por portas |
| `mesa-tokens.js` | Caminho dos tokens e linha livre dos ataques |
| `mesa-areas.js` | Cobertura nas áreas de magia |

### O que não muda

- Masmorras já salvas e o gerador automático.
- O mestre sempre confere e confirma antes de aplicar, e pode desfazer.

### Limites conhecidos

- Sem IA, o app não reconhece escadas, altares ou mesas.
- Mapas muito ilustrados, com sombras fortes ou móveis sobre o chão, ainda pedem correção.
- A busca de portas depende de elas terem desenho parecido no mesmo mapa.

### Testes antes de publicar

1. Mapa preto e branco, mapa colorido, mapa de caverna e mapa escuro: comparar a planta sugerida com uma feita à mão, antes e depois da mudança.
2. Token, luz, névoa, ataque e magia dos dois lados de uma parede fina e de uma porta aberta e fechada.
3. Mapa grande no celular: conferir se a análise e a visão continuam rápidas.
4. Masmorra antiga: confirmar que nada mudou.

### Decisão aprovada em 21/12/2026

A sugestão de planta não usa IA. As decisões sobre janelas e luzes estão na Parte 4.

## Parte 4: Importar mapas Universal VTT

Pedido do mestre em 21/12/2026. **Fase 1 feita em 22/12/2026 (versão 253). Fase 2 feita em 23/12/2026 e levada à Mesa (versão 262).**

Como ficou a fase 1: botão **📦 Importar mapa VTT** na barra do editor (aceita qualquer arquivo, porque o celular esconde extensões desconhecidas; o conteúdo é conferido). Resumo antes: quadrados, metros, px por quadrado, luzes, paredes e portas, tamanho do arquivo e da imagem leve (WebP) e o aviso de que o original não é guardado; opções "Usar as luzes" e "Usar a imagem como fundo". Importar troca o tamanho da grade (mesma regra e aviso do alinhamento), põe a imagem alinhada (1 quadrado do arquivo = 1 do mapa), as luzes no quadrado mais próximo (alcance do arquivo: metade luz plena, metade penumbra; `m.luzes` ganhou `b` e `f` e o `mesa-luz.js` usa quando existem) e, se marcado, a imagem como fundo (só sobe ao salvar, Parte 5). Sem imagem, só a grade e as luzes. `map_origin` desloca só as luzes. Desfazer volta tudo, inclusive o fundo que entrou. Limite do arquivo: 60 MB. Teste 89 (23 conferências), com arquivo montado no teste; ainda não testado com arquivo real do Dungeondraft.

Como ficou a fase 2: o resumo conta paredes, portas, portais abertos e objetos que tapam a visão, com as opções "Usar as paredes e portas do arquivo" (ligada), "Usar os objetos que tapam a visão" (ligada; viram paredes) e "Os portais abertos entram como janelas / portas abertas". No arquivo do Dungeondraft, portal fechado é porta e portal aberto é janela (conferido no Coastal Tower: as abertas eram as janelas e o parapeito). Tudo vai para os cantos da grade mais próximos, porque o QG só tem paredes de canto a canto: polilinha vira trechos seguidos (retos na mesma direção viram um só), curva vira degraus, porta com mais de 1 quadrado (porta dupla) abre e fecha inteira (`m.portasL` com trechos maiores). Janela nova: `m.janelas = [{i, a, b}]`, deixa ver e a luz passar, mas barra o movimento, os ataques e as áreas de magia (`MESA_PAREDES.bloq(m, fechada, vis)`: com `vis` as janelas ficam de fora; `mesa-luz.js` usa essa conta para a visão e a luz). Desenho: a parede com o vidro azul no meio. `m.finasVtt` marca que as paredes vieram do arquivo: o ✨ Sugerir planta mantém as paredes, portas e janelas do arquivo (sem a busca nas linhas) e elas separam as salas. A ferramenta 🚪 Porta na linha passou a trocar comum, trancada, emperrada, secreta, janela e nada, também nas portas e janelas importadas. No editor, com imagem por cima, as paredes finas são desenhadas de novo em dourado por cima dela (antes a imagem meio transparente as escondia). Coastal Tower (46 × 42): 62 trechos de parede, 14 portas e 34 janelas, todos no lugar; o mapa sem a imagem ficou com 7 KB; visão de 2 personagens com as 12 luzes em 14 ms. Teste 96 (26 conferências) e teste 89 ajustado. "Guardar só a planta" é desmarcar "Usar a imagem como fundo": a imagem fica só para a sugestão de planta.

### Objetivo

Ler arquivos `.dd2vtt`, `.df2vtt` e `.uvtt` uma única vez, converter para o formato do QG e **descartar o original**. O que fica guardado é leve.

### O que o arquivo traz

É um arquivo de texto (JSON) com a imagem embutida.

| No arquivo | No QG | Fase |
|---|---|---|
| `image` | Imagem convertida para WebP, usada como fundo se o mestre quiser | 1 |
| `resolution` | Tamanho da grade e alinhamento | 1 |
| `lights` | Tochas fixas, no quadrado mais próximo, com alcance aproximado (hoje todas as tochas fixas têm o alcance de uma tocha: 6 m + 6 m) | 1 |
| `line_of_sight` | Paredes finas | 2 |
| `objects_line_of_sight` | Objetos que bloqueiam a visão, com opção de ignorar | 2 |
| `portals` | Portas e janelas; o mestre confere as que vierem abertas | 2 |

O formato não traz salas nem monstros. As salas saem da sugestão de planta, e o conteúdo, do gerador atual.

### Fases

1. **Leitura básica**, junto com o alinhamento da grade: imagem, tamanho da grade e luzes. A planta ainda é desenhada ou sugerida.
2. **Leitura completa**, depois das paredes finas: paredes, portas e janelas na posição exata.

### O que guardar

O mestre escolhe ao importar. O app mostra o tamanho final de cada opção antes de confirmar.

| | Guardar com a arte (padrão) | Guardar só a planta |
|---|---|---|
| Tamanho esperado | cerca de 0,2 a 0,5 MB | cerca de 0,03 MB |
| O que fica | Grade, paredes, portas, luzes e imagem leve | Grade, paredes, portas e luzes |
| Aparência | O mapa original | Desenho do QG, no tema escolhido |
| O que se perde | Um pouco de nitidez | Móveis, texturas e decoração da arte |
| Disponível | Fase 1 | Fase 2, porque depende das paredes finas |

Os tamanhos são estimativas. Referências medidas em 21/12/2026, sem contar os tokens nem a cópia dos jogadores:

- Média das 17 masmorras salvas: 0,03 MB.
- Mausoléu de Lady Isembra, com imagem de fundo: 0,27 MB, dos quais 0,23 MB são da imagem.
- Imagens guardadas no QG: 1,3 MB em 18 arquivos (conferido em 22/12/2026), de um limite de 1 GB.

### Conversão

1. O navegador lê o arquivo no aparelho do mestre. O arquivo original não é enviado ao servidor.
2. O app valida o conteúdo e mostra o que encontrou, por exemplo: "35 × 30 quadrados, 64 paredes, 12 portas, 8 luzes".
3. O mestre escolhe o que guardar e confirma.
4. Com a arte, a imagem é reduzida e convertida para WebP. Só com a planta, ela é descartada. Hoje o QG usa o limite de 2048 pixels no lado maior.
5. Grade, paredes, portas e luzes viram dados da masmorra.
6. Ao salvar, só esses dados e, se escolhida, a imagem leve são guardados.

**Nitidez:** com 2048 pixels, um mapa de 40 quadrados fica com cerca de 50 pixels por quadrado. Um de 100 quadrados fica com cerca de 20 e pode borrar no zoom. Mapas grandes devem ter um limite maior, a definir nos testes.

### Cuidados

- Campos ausentes não impedem a importação.
- Arquivo inválido ou grande demais mostra uma mensagem, sem alterar a masmorra.
- Mapas acima do limite da grade (136 × 96) são recusados.
- A imagem de fundo só vai ao servidor quando a masmorra é salva (Parte 5).
- O QG não devolve o arquivo original. O mestre deve guardar o seu se quiser importar de novo.
- Se já houver planta desenhada, o app pede confirmação, e Desfazer volta ao estado anterior.

### O que muda no código

| Arquivo | Mudança |
|---|---|
| `mesa-masmorras.js` | Leitura, validação, conversão da imagem, resumo e confirmação |
| `mesa-luz.js` | Receber as luzes importadas: as tochas fixas (`m.luzes`, hoje só `{x, y}`) ganham um alcance por luz; sem ele, continua o alcance de tocha |

### Testes antes de publicar

1. Arquivos de pelo menos dois programas, um sem luzes e um sem imagem.
2. Arquivo inválido e arquivo muito grande, no computador e no celular.
3. Comparar o tamanho do original com o que ficou guardado, nas duas opções.
4. Conferir se grade, luzes e, na fase 2, paredes e portas caem no lugar certo.
5. Abrir o mapa como jogador no celular e conferir nitidez e velocidade.

### Decisões aprovadas em 21/12/2026

1. **Converter e descartar o original:** guardar só a versão leve, no formato do QG.
2. **Janelas:** funcionam como parede que deixa ver, mas não passar.
3. **Luzes importadas:** entram por padrão, com opção de desligar, porque alguns mapas já têm a luz pintada na imagem.
4. **O que guardar:** o mestre escolhe entre a versão com a arte, que é o padrão, e só a planta.

## Parte 5: Correção de imagens esquecidas no servidor

Aprovado pelo mestre em 21/12/2026. **Feita em 22/12/2026 (versão 250).** A versão 249 já apagava na hora um fundo enviado e nunca salvo, ao trocar ou tirar a imagem; a 250 faz o fundo só subir ao salvar.

Como ficou: "📌 Guardar como fundo" guarda a imagem só na memória da página (`m.fundo.pend`) e o mapa já a mostra; o editor diz "vai ao servidor ao salvar" e o aviso rápido diz que ela se perde se a página for fechada antes. `salvar` chama `fundoEnviar`: envia cada fundo pendente uma vez e troca por `asset`; se o envio falhar, a masmorra não é salva, a imagem continua marcada e aparece o aviso. Fechar a página com fundo pendente pede confirmação. No modo de demonstração (sem servidor) continua como antes. Teste 87 (15 conferências).

### Problema

O botão "📌 Guardar como fundo" envia a imagem ao servidor na hora, antes de a masmorra ser salva. Se o mestre recarregar a página, fechar o app ou começar outra masmorra sem salvar, nada aponta mais para o arquivo, e ele fica guardado sem uso. Trocar ou tirar o fundo antes de salvar já não deixa sobra (versão 249).

Caso visto: a imagem do Mausoléu de Lady Isembra foi enviada às 21:32 e de novo às 21:35 de 21/12/2026. Na conferência de 22/12, só a das 21:35 existe no servidor, e é ela que o Mausoléu usa: a das 21:32 foi apagada pela correção da versão 249 quando a imagem foi guardada de novo. Nenhum arquivo ficou sobrando.

### Como vai funcionar

1. "Guardar como fundo" marca a imagem e a mostra no mapa, mas ela continua só no aparelho.
2. Ao salvar a masmorra, o app envia a imagem e depois grava a masmorra.
3. Se a gravação falhar, a imagem recém-enviada é apagada ou reaproveitada na próxima tentativa.
4. Salvar de novo sem mudar a imagem não envia outra cópia.
5. O app avisa que a imagem se perde se a página for fechada antes de salvar.

### O que muda no código

| Arquivo | Mudança |
|---|---|
| `mesa-masmorras.js` | `fundoGuardar` deixa de enviar na hora; `salvar` passa a enviar a imagem pendente |

### Testes antes de publicar

1. Guardar como fundo e recarregar sem salvar: nenhum arquivo novo no servidor.
2. Guardar como fundo, salvar e salvar de novo: um único arquivo.
3. Trocar e tirar o fundo: o arquivo antigo é apagado depois de salvar.
4. Falha de conexão ao salvar: a masmorra não perde a imagem nem deixa cópia sobrando.
5. Jogador abre a masmorra publicada e vê o fundo.
