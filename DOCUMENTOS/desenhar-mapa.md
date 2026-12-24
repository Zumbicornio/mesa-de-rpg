# QG do Aventureiro: desenhar no mapa

Pedido de 2026-12-23: item 3 da lista de melhorias comparando com os concorrentes ("o mestre risca, marca, aponta durante a sessão").
Feito no ramo `desenho`, testado no artifact de testes antes de ir ao QG.

## Fase 0: decisões do usuário (23/12)

| # | Pergunta | Decisão |
|---|----------|---------|
| A | Quem desenha? | **Mestre e jogadores**, cada um com a sua cor. |
| B | O desenho fica ou some? | **Some sozinho**, como um laser. Nada fica guardado na masmorra. |
| C | Ferramentas | **Só caneta livre**, com algumas cores, e apagar. |
| D | Rodada pendente da aba Magias | Roda a suíte inteira **junto com o desenho**, no fim. |

Escolhas minhas, para o usuário conferir no artifact de testes:

- Só no mapa das masmorras (onde ficam os tokens). O mapa do mundo fica de fora.
- O traço fica **2 s** depois de terminado e some aos poucos no último 0,9 s. (Eram 8 s; o usuário pediu 2 s ao testar, em 23/12.)
- Quem está vendo outro andar ou outra masmorra não vê o traço.
- O traço fica por cima de tudo (névoa, escuro e tokens), com o primeiro nome de quem desenhou na ponta.

## Como funciona

- Botão **✏️ Desenhar** junto dos botões do mapa (Ampliar, Foco). Ligado:
  - o dedo ou o mouse risca, em vez de mover tokens e rolar o mapa;
  - aparecem as cores (6) e **🧽 Apagar**;
  - o botão vira **✏️ Parar de desenhar** (Esc também para).
- Cor: a de cada pessoa. O jogador começa com a cor do token do personagem; o mestre, com dourado. A escolha fica guardada no aparelho.
- **Apagar**: o jogador apaga os próprios traços; o mestre apaga os de todo mundo.
- Os outros veem o traço **sendo feito**, ao vivo, pela via rápida.
- Se a via rápida estiver desligada ou não chegar a alguém, o traço vai também pelo banco ao terminar. Chega com o atraso do banco (até ~12 s) e fica os mesmos 2 s a partir de quando chegou. O que já estava no banco quando a página abriu não aparece (assim não depende do relógio de cada aparelho).

## Técnica

- Módulo novo `mesa-desenho.js` (`window.MESA_DESENHO(M, X)`), ligado no `TOK` do mesa-tokens.js: pinta num canvas próprio, `#desenho`, por cima do `#tokens`, e recebe o toque antes do arraste dos tokens.
- Pontos em quadrados da grade (1 casa decimal), para servir em qualquer zoom e tela. Até 300 pontos por traço; um traço mais comprido continua num novo, do mesmo ponto.
- Ao vivo: `VIA.sinal('dz', dados)` e `VIA.aoSinal('dz', cb)` no mesa-via.js, no mesmo tópico `db` da room e na mesma fila com ritmo (sem declarar tópico novo). Durante o traço, um pedaço a cada ~100 ms.
- Banco: coleção nova `desenhos`, um documento por pessoa (`desenhos/<id>`), com os traços dos últimos 30 s. Regras: `desenhos` read view, write admin; `desenhos/{self}` write interact. Fora do backup (os traços somem em segundos). Entra na lista PUB da via rápida.
- Modo demonstração: as abas se veem pelo evento `storage` (como os tokens).

## Fases

1. **Caneta neste aparelho**: botão, cores, riscar com mouse e dedo, sumir sozinho, apagar; não mexe nos tokens nem rola o mapa. Teste 103.
2. **Para todos**: traço ao vivo pela via rápida, cópia pelo banco, regra nova, demonstração entre abas. Teste 104.
3. **Acabamento**: nome na ponta, dica na própria barra ("Risque no mapa. Todos veem; o traço some em 2 s."), celular, limites. Teste 105.
4. Artifact de testes → aprovação do usuário → suíte inteira → QG (declarar as regras antes de publicar o código).

## Depois (23/12)

- Traço passou de 8 s para **2 s** a pedido do usuário.
- **O mestre deixa ou não os jogadores desenharem** em cada masmorra: botão "👥 Jogadores desenham: sim/não" ao lado do ✏️ Desenhar. Fica em `dzJog:false` no documento de tokens e na cópia dos jogadores. Desligado: o jogador perde a caneta na hora (com aviso) e traço de jogador que chega é ignorado. Teste 108.
