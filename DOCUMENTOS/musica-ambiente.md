# QG do Aventureiro: música por ambiente

Pedido de 2026-12-23: item 2 da lista de melhorias comparando com os concorrentes ("trilha que muda com a sala ou o tema da masmorra").
Feito no ramo `musica`, testado no artifact de testes antes de ir ao QG.

## Limite técnico (23/12)

- O servidor do QG não aceita arquivos de áudio enviados (só imagem, vídeo, PDF e texto). O mestre não pode subir as músicas dele.
- Música baixada da internet também não entra: não dá para conferir um MP3 antes de publicar, e o QG só usa conteúdo legalizado.
- Por isso o som é **gerado na hora pelo próprio QG** (Web Audio), como os sons das rolagens (`mesa-som.js`). Sem arquivos e sem licença de terceiros. Soa mais como clima do que como orquestra.

## Fase 0: decisões do usuário (23/12)

| # | Pergunta | Decisão |
|---|----------|---------|
| A | O que toca? | **Ambiente + trilha**: sons do lugar (vento, goteiras, fogo, taverna, água, bichos) e uma trilha suave de acordes, mais tensa no combate. |
| B | Quem ouve? | **Todos da mesa**, igual para todos. Cada pessoa baixa o volume ou desliga só no aparelho dela. |
| C | Como muda? | **Sozinha + mestre**: segue o tema da masmorra, muda no combate e na sala do chefe; o mestre pode pausar ou escolher outro ambiente. |

## Ambientes (os 15 temas do gerador)

| Tema | Sons do lugar | Trilha |
|------|---------------|--------|
| Cripta | vento grave, goteiras, sino distante | frígio, escura |
| Cavernas | goteiras com eco, ronco grave, pedras caindo | eólio, eco longo |
| Fortaleza em ruínas | vento forte, rangidos, correntes | dórico |
| Templo profano | coro grave, sino, goteiras | frígio |
| Esgotos | água correndo, goteiras, ratos | eólio |
| Covil goblinoide | fogueira, tambores distantes | frígio |
| Ruínas arcanas | zumbido mágico, brilhos | lídio |
| Floresta selvagem | folhas ao vento, pássaros | dórico |
| Pântano | sapos, grilos, água parada | eólio |
| Montanhas e penhascos | vento forte, ave rara | dórico |
| Estradas e ermos | vento, grilos | dórico |
| Ruas da cidade | burburinho, sinos | mixolídio |
| Mansão nobre | relógio, rangidos, lareira | eólio |
| Taverna e estalagem | burburinho, lareira, copos | mixolídio, mais alegre |
| Armazéns e docas | ondas, gaivotas, madeira rangendo | dórico |

Climas: **Explorar** (ambiente cheio, trilha calma), **Combate** (ambiente mais baixo, tambores e baixo marcando o ritmo), **Chefe** (ambiente mais baixo ainda, drone grave, tambores pesados). A troca é suave (3 s).

## Fases

1. **Motor de som e amostras**: `mesa-musica.js` (`window.MESA_MUSICA`), os 15 ambientes e os 3 climas, botão 🎵 no topo com volume, ligar/desligar neste aparelho e "Ouvir amostras". Teste 106 (cada ambiente desenhado sem o navegador tocar: não fica mudo e não estoura). **Parada para o usuário ouvir no artifact de testes.**
2. **Ligada à mesa**: com masmorra na sessão de hoje, toca o tema dela; combate ativo nessa masmorra = Combate; grupo na sala do chefe = Chefe. O mestre escolhe outro ambiente ou clima, ou pausa para todos (documento `sessoes/_musica`, coleção que já existe; sem regra nova). Teste 107.
3. **Acabamento**: celular (o navegador só libera o som depois de um toque), aviso "toque para ouvir a música" (já no painel), ajustes do que o usuário pedir. Teste 109 (o 108 ficou com a permissão de desenhar).
4. Artifact de testes → aprovação → suíte inteira → QG.

## Como ficou (23/12)

- **Fase 1** (commit bedbd8a): motor, 15 ambientes, 3 climas, painel 🎵. Níveis equilibrados medindo cada som e cada cena (teste 106).
- **Fase 2**: `MESA_MUSICA.conectar(...)` no mesa.html; `MAS.musica()` dá o tema da masmorra da sessão e se o grupo está na sala do chefe; `musicaAuto()` junta com o combate (`CMB.docs[mid].ativo`).
  - Clima: sala do chefe = Chefe (vale mais que o combate); combate ativo = Combate; senão Explorar. Sem masmorra na sessão de hoje: silêncio.
  - `sessoes/_musica` = {modo, esc, auto, at}. O QG do mestre grava o automático quando muda. O jogador usa o automático do mestre quando é a mesma masmorra (só o mestre sabe qual é a sala do chefe); senão, o que ele mesmo calcula.
  - Painel do mestre: **Automática / Escolher / Pausar** para a mesa toda. Escolha e pausa valem 12 h. O jogador só tem volume e desligar.
  - O Diário passou a ignorar os documentos `_…` da coleção `sessoes`.
  - Teste 107.
