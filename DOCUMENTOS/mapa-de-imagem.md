# Masmorra a partir da imagem de um mapa

Escrita em 2026-12-20. Pedido: "tentar outra vez as imagens para masmorras", com a garantia de que, ao apagar, a imagem saia do servidor
(da última vez, em 12/12, a imagem de fundo das Cavernas de Cristal ficou guardada: 3,2 MB, arquivo `61dc869…`).

## O que deu errado da última vez

- A imagem foi enviada **por fora do app** (por mim, com a ferramenta de arquivos), e a mesma ferramenta foi recusada na hora de apagar,
  porque a Mesa tem convidados de fora. O app nunca soube que o arquivo existia, então nenhum botão do QG podia apagá-lo.
- O app já tem um caminho que apaga de verdade: as imagens dos monstros e as do mapa do mundo são enviadas e apagadas pelo próprio QG
  (`assets.upload` / `assets.delete`, que pela documentação do servidor "remove de vez").

## Fase 0. Decisões (feitas em 2026-12-20)

- **A.** A imagem vira planta: o mestre usa a imagem como referência para montar a masmorra no editor "Montar à mão", e o QG pode
  sugerir a planta a partir dela. A masmorra fica desenhada pelo QG, como as outras.
- **B.** **A imagem não é guardada.** Ela só existe no aparelho do mestre enquanto ele monta: não vai para o servidor, nem para o banco, nem
  para o rascunho, nem para o armazenamento do navegador. Fechar o editor ou recarregar a página a descarta. Não há o que apagar depois.
- **C.** A imagem que ficou da última vez é apagada **pelo app**, numa limpeza de "arquivos que nada usa", só para o mestre dono.

## Como a garantia é provada

1. **Limpeza (Fase 1):** depois de publicar, você toca em "Apagar" na imagem velha; eu confiro na lista de arquivos do servidor que ela
   sumiu (o tamanho usado cai 3,2 MB). Se o servidor recusar, eu digo, com a mensagem de erro, e nada é dado como feito.
2. **Imagem de referência (Fases 2 e 3):** o teste novo vigia o envio de arquivos e o banco: carrega uma imagem, monta, salva e confere que
   nenhum arquivo foi enviado, que a masmorra salva não tem imagem dentro e que nada ficou no navegador. Na Mesa, eu confiro de novo
   pela lista de arquivos do servidor depois do seu primeiro uso.

## Fase 1. Limpeza de arquivos sem uso

- Onde: aba Masmorras do mestre dono (perto das imagens dos monstros), botão **"🧹 Arquivos sem uso"**.
- O QG lista os arquivos do servidor (`assets.list()`) e marca como **em uso** os que aparecem nas imagens dos monstros (`imagens/*`) e
  nos mapas do mundo (`mundos/*` e `mundosPub/*`, qualquer `/_blob/<id>` dentro deles). Os outros aparecem com miniatura, tamanho e data.
- **Apagar** pede confirmação ("não dá para desfazer") e chama `assets.delete`; a lista é lida de novo do servidor e o arquivo some dela.
  Erro do servidor aparece como veio.
- Nada em uso pode ser apagado por aqui.
- Teste 79 (modo demonstração com um armazenamento de arquivos de mentira): em uso não aparece; apagar some da lista; erro aparece.

**Feita em 2026-12-20.** Ficou na aba Mestres, que é só do dono (`mesa-arquivos.js`, `ARQ.view()`), e não na aba Masmorras. Em uso = o id aparece no texto das imagens dos monstros, das masmorras (salvas, públicas e a aberta) e dos mapas do mundo; sem essas leituras prontas, a lista não abre. Depois de apagar, lê a lista de novo e mostra ✅ (sumiu), ℹ️ (já não existia) ou ⚠️ (o servidor ainda lista). Conferência no banco real antes de publicar: dos 18 arquivos, os 17 WebP são imagens de monstros (em uso); só o PNG `61dc869…` (3,2 MB) aparece como sem uso. Suíte: 1570.

## Fase 2. Imagem de referência no editor

- No editor "Montar à mão" (nova masmorra ou "Editar planta"): botão **"🖼 Usar imagem de um mapa"** (escolher arquivo ou colar).
- A imagem aparece por baixo da grade, semitransparente, com: transparência, **largura em quadrados** (para casar os quadrados da imagem
  com os da grade), deslocar e **"Tirar imagem"**. Aviso fixo: "A imagem fica só neste aparelho e some ao salvar ou sair."
- A imagem é reduzida no aparelho (no máximo 2048 px) e guardada só na memória da página (`ImageBitmap`/URL temporária, revogada ao tirar).
- Teste 80: nenhum `assets.upload`, masmorra salva e rascunho sem `data:image`/`blob:`, `localStorage` sem a imagem, recarregar descarta.

**Feita em 2026-12-20.** `MT_IMG` fica em `mesa-masmorras.js`, fora de `S`, e guarda um canvas reduzido a até 2048 px. Ela é desenhada por cima do mapa depois do cache (`mtImgPintar`), então nunca entra no cache do desenho. Ajuste à decisão B: salvar o rascunho NÃO tira a imagem da tela (ela nunca vai junto); ela some com "Tirar imagem", ao sair do editor ("Pronto", trocar de masmorra, nova masmorra) ou ao recarregar. Não cria URL de arquivo (`createObjectURL`): usa `createImageBitmap` e canvas. O teste 80 vigia `fetch`, `XMLHttpRequest`, `sendBeacon` e `createObjectURL` (todos 0) e confere que a masmorra salva e o `localStorage` não têm `data:image` nem `blob:`. Também testa colar (Ctrl+V) e a redução de 4000 px para 2048 px.

## Fase 3. O QG sugere a planta

- **"✨ Sugerir planta"**: para cada quadrado, a cor média da imagem diz chão ou parede (controle "mais chão / mais parede" e
  "o chão é claro / escuro"), com prévia por cima da grade antes de usar.
- **Usar** preenche a grade pelo caminho do editor (desfazer funciona); áreas de chão com pelo menos 3×3 viram salas, o resto vira
  corredor. Portas, entrada e chefe ficam com o mestre (o editor já tem as ferramentas).
- Tudo calculado no aparelho, sem IA e sem enviar nada.
- Teste 81 com uma imagem feita no próprio teste (duas salas e um corredor).

**Feita em 2026-12-20.** Funções em `mesa-masmorras.js`:
- `mtImgTons`: tom médio de 16 pontos por quadrado; pontos transparentes não contam. Guardado até mudar a largura ou o deslocamento.
- `mtOtsu`: o limite automático fica no meio entre o tom médio do escuro e o do claro. Com o limite exatamente no tom do fundo, uma imagem de duas cores dava erro no "chão escuro".
- `mtImgPiso`: os quadrados de chão.
- `mtMaiorRet` e `mtImgUsar`: maior retângulo de chão livre com pelo menos 3×3, repetido até 80 vezes, passando por `mtSala` (1 quadrado de folga entre salas). O resto do chão vira corredor (`'2'`). A troca passa por `mtFoto`, então o Desfazer volta.

A prévia em verde é desenhada por cima da imagem. Depois de usar, aparece o resumo "Planta sugerida: N salas e M quadrados de corredor". Teste 81 (17 conferências), que também confere que a sugestão acompanha a imagem deslocada.

## Fase 4. Acabamento

- Celular; texto de ajuda; suíte inteira (avisar antes), commit, publicação da Mesa; conferência da garantia no servidor (item "Como a garantia
  é provada").

**Feita em 2026-12-20.** Teste 82 em tela de celular: tudo cabe na tela, e os botões têm o mesmo tamanho dos outros do editor. Os rótulos dos controles ficam na mesma linha. Suíte: 1609. Na Mesa com `mesa-masmorras.js` (o `index.html` não mudou nas Fases 2 a 4).
