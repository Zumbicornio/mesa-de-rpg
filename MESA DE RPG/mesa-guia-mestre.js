/* ===== Guias do mestre (pedido de 27/12), no padrão da ficha guiada (mesa-ficha-guiada.js) =====
   1. MESA_GUIA_MESTRE: roteiro de 10 passos no Início (preparar, jogar, depois). Cada passo explica, leva ao lugar certo e ganha ✓ sozinho
      quando o QG percebe que foi feito (M.sinais()). O ✓ fica guardado neste aparelho; nada vai para o banco.
      localStorage mesa-guia-mestre: {modo:'' | 'guiado' | 'sozinho', passo:k, feitos:{k:'auto' | 'mao' | 'pulou'}}
   2. MESA_GUIA_MASMORRA: criação de masmorra passo a passo, dentro do Gerador (Mestre → Homebrew); as duas últimas etapas ficam na aba Masmorras, com o mapa. Usa os mesmos S.params, campos (data-p) e botões do formulário
      (gerar, usar-grupo, salvar, sessao), então as regras do gerador não mudam. localStorage mesa-guia-masmorra: '1' = a pergunta já foi respondida.
   Textos próprios; CDs e dificuldade dos encontros conferidos no SRD 5.2.1. Sem IA. */
(function(){
'use strict';
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ler = k => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const seguro = (fn, padrao) => { try { const v = fn(); return v === undefined ? padrao : v; } catch { return padrao; } };
/* "O que isso significa?" recolhido; lembra se está aberto, porque a tela é redesenhada o tempo todo */
const ABERTOS = new Set();
const explica = (k, L) => `<details class="gm-expl" data-gmx="${h(k)}"${ABERTOS.has(k) ? ' open' : ''}><summary>O que isso significa?</summary><dl>${L.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl></details>`;
document.addEventListener('toggle', e => { const t = e.target; if (t && t.dataset && t.dataset.gmx) ABERTOS[t.open ? 'add' : 'delete'](t.dataset.gmx); }, true);
const barra = (n, tot, rot) => `<div class="guia-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${n}" aria-label="${h(rot)}"><span style="width:${Math.round(n / tot * 100)}%"></span></div>`;

/* ================= 1. roteiro do mestre ================= */
const PASSOS = [
  {k:'convidar', fase:'Preparar', nome:'Convidar os jogadores',
    txt:'Cada jogador entra no QG com a própria conta e cria o próprio personagem.',
    faca:['No menu <b>Compartilhar</b> do Claude, convide cada jogador com acesso de <b>Editor</b>. Quem só pode ver não consegue gravar a ficha.', 'Peça para cada um abrir o QG uma vez. A pessoa entra como jogador.', 'Se alguém for mestrar junto com você, o dono da mesa marca essa pessoa em <b>Mestre → Mestres da mesa</b>.'],
    exp:[['Mestre', 'Quem descreve o mundo, interpreta os outros personagens e os monstros e decide o que os dados resolvem.'], ['Quantos jogadores?', 'De 3 a 5 é o mais fácil para começar. Com mais gente, cada turno do combate demora mais a voltar.'], ['Sessão zero', 'Uma conversa antes do jogo: que tipo de história vocês querem, que assuntos ficam de fora e quando vão jogar.']],
    ir:[['Ver as fichas', 'fichas']]},
  {k:'fichas', fase:'Preparar', nome:'Receber as fichas',
    txt:'O jogador cria o personagem (a ficha guiada ajuda) e o pedido chega para você aprovar.',
    faca:['Em <b>Fichas → Aprovações</b>, abra cada ficha nova e confira o nível, a classe e o equipamento.', 'Ali mesmo o dono da mesa escolhe quando as mudanças da ficha são aprovadas: <b>Imediata</b> ou <b>No fim da sessão</b>.', 'E como passam os ataques e magias durante o jogo: <b>Aprovar tudo</b> (você confere cada um), <b>Personalizado</b> (o simples passa sozinho) ou <b>Não aprovar nada</b>. Para a primeira vez, <b>Aprovar tudo</b> ajuda a acompanhar o que acontece.'],
    exp:[['Nível', 'O quanto o personagem já evoluiu. Para aprender, comecem todos no nível 1.'], ['CA', 'Classe de Armadura: o número que um ataque precisa alcançar para acertar.'], ['PV', 'Pontos de vida. Com 0 PV o personagem cai, mas ainda pode ser salvo.']],
    ir:[['Abrir as aprovações', 'fichas', 'aprovacoes']]},
  {k:'aventura', fase:'Preparar', nome:'Escolher a aventura',
    txt:'A aventura é o motivo de os personagens estarem ali: quem pede ajuda, qual é o problema e o que acontece se ninguém agir.',
    faca:['Em <b>Mestre → Aventuras</b>, conte a sua ideia e peça uma aventura ao QG (só funciona dentro do claude.ai).', 'Se quiser ver como fica antes, abra o exemplo que aparece enquanto a lista está vazia.', 'Já tem uma história sua ou de um livro? Marque este passo como feito e siga.'],
    exp:[['Gancho', 'O que puxa os personagens para a história: um pedido, um boato, uma carta.'], ['Quanto preparar?', 'Um começo, um lugar perigoso e um vilão já rendem uma sessão. Os jogadores vão mudar o resto.']],
    ir:[['Abrir Aventuras', 'aventuras']], mao:true},
  {k:'masmorra', fase:'Preparar', nome:'Criar a masmorra',
    txt:'O QG desenha o mapa e preenche as salas com monstros, armadilhas e tesouro para o nível do seu grupo.',
    faca:['Use a criação <b>com ajuda</b>: são poucas perguntas, com explicação em cada uma.', 'Para a primeira sessão, prefira o tamanho <b>Pequena</b>, com um andar.', 'No fim, confira as salas e toque em <b>Salvar</b>.', 'O gerador fica em <b>Mestre → Homebrew → Gerador de masmorras</b>, e o mapa pronto abre na aba <b>Masmorras</b>.'],
    exp:[['Masmorra', 'Qualquer lugar perigoso para explorar: uma cripta, um castelo, um esgoto ou até uma floresta.'], ['Encontro', 'Uma cena com criaturas. Costuma virar combate, mas os jogadores podem conversar, enganar ou fugir.']],
    ir:[['🧭 Criar masmorra com ajuda', '@masmorra'], ['Ir ao Gerador', '@gerador']]},
  {k:'marcar', fase:'Preparar', nome:'Marcar a masmorra de hoje',
    txt:'Os jogadores só veem a aba Masmorra quando uma delas está marcada para a sessão.',
    faca:['Abra a masmorra salva e toque em <b>🎲 Usar na sessão de hoje</b> (no celular, o botão fica dentro do <b>⚙</b>, no alto).', 'Confira o quadro <b>O que os jogadores veem</b>: com a névoa de guerra ligada, eles só enxergam as salas que você revelar.', 'Faça isto perto da hora do jogo, porque a aba aparece para eles na hora.'],
    exp:[['Névoa de guerra', 'A parte do mapa que os personagens ainda não viram fica escondida dos jogadores.'], ['Ver como', 'O botão <b>Jogador</b>, no topo, mostra o QG do jeito que eles veem. Toque em <b>Mestre</b> para voltar.']],
    ir:[['Abrir Masmorras', 'masmorras']]},
  {k:'sessao', fase:'Na mesa', nome:'Começar a sessão',
    txt:'Com a sessão aberta, o QG anota sozinho o que acontece, e isso vira o diário depois.',
    faca:['Toque em <b>Iniciar sessão</b> aqui no Início.', 'Abra a masmorra de hoje e leia a descrição da sala 1 para os jogadores.', 'Pergunte: “O que vocês fazem?”. Quando o grupo mudar de lugar, abra a sala nova e use <b>Revelar aos jogadores</b> e <b>O grupo está aqui</b>.'],
    exp:[['O ritmo do jogo', 'Você descreve a cena, os jogadores dizem o que fazem e você conta o que acontece. Só role dados quando houver dúvida.'], ['Esqueceu uma regra?', 'Decida na hora o que parecer justo, siga o jogo e confira depois.']],
    ir:[['Abrir a masmorra', 'masmorras']]},
  {k:'testes', fase:'Na mesa', nome:'Pedir testes e rolar dados',
    txt:'Peça um teste quando a ação pode dar errado e a falha muda alguma coisa.',
    faca:['Diga ao jogador qual perícia rolar. Ele toca no nome dela na própria ficha e o resultado aparece para a mesa.', 'Compare o total com a CD: se for igual ou maior, o personagem consegue.', 'Em armadilhas e portas secretas, o painel da sala já traz a CD e o botão para pedir o teste aos jogadores.'],
    exp:[['CD', 'Classe de Dificuldade: o número a alcançar. Fácil 10, média 15, difícil 20. Na dúvida, use 10 ou 15.'], ['Vantagem e desvantagem', 'Role dois d20. Com vantagem vale o maior; com desvantagem, o menor.'], ['E se falhar?', 'A história continua: demora mais, faz barulho ou custa alguma coisa. Não deixe a aventura depender de um único teste.']],
    ir:[['Abrir a masmorra', 'masmorras']]},
  {k:'combate', fase:'Na mesa', nome:'Conduzir um combate',
    txt:'O QG cuida da ordem dos turnos, do dano e das condições. Você decide o que os monstros fazem.',
    faca:['Na sala com monstros, abra a mini aba <b>Eventos</b> e toque em <b>⚔️ Rolar iniciativa</b>.', 'Quando todos tiverem rolado, comece a primeira rodada. A cada vez, diga de quem é o turno e toque em <b>Próximo turno</b> no fim.', 'Os ataques dos jogadores chegam para você aprovar, conforme a opção que o dono da mesa escolheu.', 'Quando acabar, toque em <b>Encerrar combate</b>. Os monstros também podem fugir ou se render.'],
    exp:[['Iniciativa', 'Um teste de Destreza que decide a ordem dos turnos no combate.'], ['O que cabe num turno', 'Mover-se e fazer uma ação, como atacar. Algumas habilidades também usam uma ação bônus.'], ['Condição', 'Um estado que atrapalha, como Caído ou Envenenado. O QG mostra na ficha e no mapa.'], ['Ficou difícil demais?', 'Pode ajustar no meio: um monstro foge, ou chega ajuda.']],
    ir:[['Abrir a masmorra', 'masmorras'], ['⚔️ Combate de treino', '@treino']]},
  {k:'tesouro', fase:'Na mesa', nome:'Entregar o tesouro',
    txt:'O tesouro de cada sala já vem pronto e fica escondido até você mostrar.',
    faca:['No quadro <b>Tesouro</b> da sala, use <b>Para o baú do grupo</b>.', 'Os jogadores pegam os itens pelo baú, e as moedas podem ser divididas entre todos.', 'Você também pode entregar um item direto a alguém pelo baú, em <b>Fichas</b>.'],
    exp:[['PO', 'Peças de ouro, a moeda mais comum. 1 PO vale 10 de prata ou 100 de cobre.'], ['Sintonia', 'Alguns itens mágicos precisam de uma ligação com o dono. Cada personagem mantém no máximo três.']],
    ir:[['Abrir a masmorra', 'masmorras'], ['Ver o baú', 'fichas']]},
  {k:'encerrar', fase:'Depois', nome:'Encerrar e guardar',
    txt:'Uns minutos no fim deixam a próxima sessão bem mais fácil.',
    faca:['No <b>Diário</b>, toque em <b>Encerrar sessão</b> e escreva o resumo (ou marque que não precisa de diário).', 'Revise os pedidos que ficaram em <b>Fichas → Aprovações</b>.', 'O dono da mesa baixa uma cópia da campanha em <b>Mestre → Backup</b>.'],
    exp:[['O que anotar', 'Quem o grupo conheceu, o que prometeu e o que deixou para trás. Isso vira a próxima aventura.'], ['Subir de nível', 'Você decide quando. O mais simples é subir ao terminar uma parte importante da história.']],
    ir:[['Abrir o Diário', 'diario'], ['Ver as aprovações', 'fichas', 'aprovacoes']]}
];
const FASES = [['Preparar', 'antes da sessão'], ['Na mesa', 'durante o jogo'], ['Depois', 'fim da sessão']];

/* M = {sinais() -> {k:true}, ir(aba, tab), masmorra() (abre a criação com ajuda), gerador() (abre o formulário), render()} */
window.MESA_GUIA_MESTRE = function(M){
  const CH = 'mesa-guia-mestre';
  const carregar = () => { const v = seguro(() => JSON.parse(ler(CH) || '{}'), {}) || {}; return {modo:['guiado', 'sozinho'].includes(v.modo) ? v.modo : '', passo:String(v.passo || ''), feitos:v.feitos && typeof v.feitos === 'object' ? v.feitos : {}}; };
  let G = carregar();
  const salvar = () => gravar(CH, JSON.stringify(G));
  const ok = k => G.feitos[k] === 'auto' || G.feitos[k] === 'mao', resolvido = k => !!G.feitos[k];
  const proximo = depois => { const i = PASSOS.findIndex(p => p.k === depois), L = [...PASSOS.slice(i + 1), ...PASSOS.slice(0, i + 1)]; return (L.find(p => !resolvido(p.k)) || {k:''}).k; };
  /* olha o que já aconteceu na mesa; o ✓ fica mesmo que o sinal suma depois (combate encerrado, masmorra desmarcada) */
  function vigia(){
    if (G.modo !== 'guiado') return;
    const s = seguro(() => M.sinais(), {}) || {}; let mudou = false;
    PASSOS.forEach(p => { if (s[p.k] && !ok(p.k)){ G.feitos[p.k] = 'auto'; mudou = true; if (G.passo === p.k) G.passo = proximo(p.k); } });
    if (mudou) salvar();
  }
  const aberto = () => G.modo === 'guiado';
  function passoHtml(p, i){
    const on = G.passo === p.k, f = G.feitos[p.k];
    const marca = ok(p.k) ? '✓' : String(i + 1);
    return `<li class="gm-passo${on ? ' on' : ''}${ok(p.k) ? ' ok' : ''}"><button type="button" class="gm-cab" data-gm="passo" data-k="${p.k}" aria-expanded="${on}"><span class="gm-n" aria-hidden="true">${marca}</span><span>${h(p.nome)}</span>${f ? `<span class="small muted">${ok(p.k) ? 'feito' : 'pulado'}</span>` : ''}</button>
      ${on ? `<div class="gm-corpo"><p>${p.txt}</p><ol>${p.faca.map(x => `<li>${x}</li>`).join('')}</ol>${explica('m:' + p.k, p.exp)}
        <div class="row gm-bts">${p.ir.map(([rot, aba, tab], j) => `<button type="button" class="btn sm${j ? '' : ' pri'}" data-gm="ir" data-aba="${aba}" data-tab="${tab || ''}">${rot}</button>`).join('')}
          ${ok(p.k) ? (f === 'mao' ? `<button type="button" class="btn sm" data-gm="desfazer" data-k="${p.k}">Desmarcar</button>` : '') : `<button type="button" class="btn sm" data-gm="feito" data-k="${p.k}">Marcar como feito</button>${f ? '' : `<button type="button" class="btn sm" data-gm="pular" data-k="${p.k}">Pular</button>`}`}</div>
        ${ok(p.k) || p.mao ? '' : '<p class="small muted">O ✓ aparece sozinho quando o QG perceber que este passo foi feito.</p>'}</div>` : ''}</li>`;
  }
  function view(){
    if (!G.modo) return `<section class="panel gm" aria-labelledby="gm-per"><h3 id="gm-per">Quer ajuda para mestrar?</h3>
      <div class="guia-grade"><button type="button" class="guia-op" data-gm="modo" data-m="guiado"><b>🧭 Quero ajuda</b><span>Um roteiro passo a passo, do convite aos jogadores até o fim da sessão.</span></button>
      <button type="button" class="guia-op" data-gm="modo" data-m="sozinho"><b>🎲 Já sei mestrar</b><span>O guia fica fechado. Dá para abrir quando quiser, no fim desta página.</span></button></div></section>`;
    if (!aberto()) return '';
    vigia();
    const n = PASSOS.filter(p => ok(p.k)).length, fim = PASSOS.every(p => resolvido(p.k));
    return `<section class="panel gm" aria-labelledby="gm-tit"><div class="row between" style="gap:8px"><h3 id="gm-tit" style="margin:0">🧭 Guia do mestre</h3><button type="button" class="btn sm" data-gm="modo" data-m="sozinho">Fechar o guia</button></div>
      <div class="small muted" style="margin:6px 0">${n} de ${PASSOS.length} passos feitos</div>${barra(n, PASSOS.length, 'Passos feitos')}
      ${fim ? '<div class="notice" role="status" style="margin-top:10px"><b>Você passou por todo o roteiro.</b> Feche o guia quando quiser; ele continua no fim desta página.</div>' : ''}
      ${FASES.map(([f, sub]) => `<h4 class="gm-fase">${f} <span class="muted small">· ${sub}</span></h4><ol class="gm-lista">${PASSOS.map((p, i) => p.fase === f ? passoHtml(p, i) : '').join('')}</ol>`).join('')}</section>`;
  }
  /* guia fechado: botão no fim do Início */
  const treino = () => { const T = M.treino && M.treino(); return T && !T.on ? T.botao() : ''; };
  const botao = () => G.modo === 'sozinho' ? `<div class="row" style="gap:6px"><button type="button" class="btn sm" data-gm="modo" data-m="guiado">🧭 Abrir o guia do mestre</button>${treino()}</div>` : '';
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-gm]'); if (!t) return;
    const a = t.dataset.gm, k = t.dataset.k;
    if (a === 'ir'){ if (t.dataset.aba === '@masmorra') M.masmorra(); else if (t.dataset.aba === '@gerador') M.gerador(); else if (t.dataset.aba === '@treino'){ const T = M.treino && M.treino(); if (T) T.perguntar(); } else M.ir(t.dataset.aba, t.dataset.tab || ''); return; }
    if (a === 'modo'){ G.modo = t.dataset.m; if (aberto()){ vigia(); if (!G.passo || resolvido(G.passo)) G.passo = proximo(''); } }
    else if (a === 'passo') G.passo = G.passo === k ? '' : k;
    else if (a === 'feito' || a === 'pular'){ G.feitos[k] = a === 'feito' ? 'mao' : 'pulou'; G.passo = proximo(k); }
    else if (a === 'desfazer') delete G.feitos[k];
    salvar(); M.render();
    if (a === 'modo' && aberto()){ const x = document.querySelector('.gm'); if (x) x.scrollIntoView({block:'start'}); }
  });
  return {view, botao, vigia, PASSOS, estado:() => G};
};

/* ================= 2. masmorra passo a passo ================= */
const LUGAR = {
  cripta:'Túmulos, corredores apertados e mortos que não descansam.', caverna:'Passagens naturais, escuridão e criaturas do subterrâneo.', fortaleza:'Muralhas caídas, ocupadas por bandos e soldados.',
  templo:'Altares proibidos, cultistas e rituais.', esgoto:'Túneis alagados debaixo da cidade.', covil:'O esconderijo de goblins e seus aliados. Um clássico para começar.', arcana:'Laboratórios antigos, magia instável e guardiões.',
  cidade:'Becos, telhados e gente perigosa.', estalagem:'Quartos, salão e adega, com hóspedes que escondem algo.', docas:'Armazéns, barcos e contrabandistas à beira da água.', mansao:'Salões elegantes cheios de segredos.', floresta:'Clareiras e trilhas entre feras e seres da mata.', pantano:'Água parada, névoa e coisas escondidas na lama.',
  montanha:'Trilhas estreitas, penhascos e predadores.', ermos:'Estradas, ruínas e emboscadas no caminho.'};
const TAMANHO = {pequena:['Uma sessão curta. A melhor para a primeira vez.'], media:['Uma ou duas sessões, conforme o ritmo do grupo.'], grande:['Várias sessões no mesmo lugar.']};
const RITMO = [['leve', 'Leve', 'A maioria dos combates é de dificuldade baixa. Bom para quem está aprendendo.'], ['padrao', 'Equilibrado', 'Mistura de combates baixos e moderados, com alguns altos.'], ['pesado', 'Pesado', 'A maior parte é moderada ou alta, e o chefe vem mais forte. Para grupos experientes.']];
const ITENS = {poucos:'Itens mágicos são raros e marcantes.', normal:'A quantidade comum para o nível do grupo.', muitos:'Achados mágicos aparecem com frequência.', fartura:'Muita magia. Os personagens ficam mais fortes que o normal.'};
const ETAPAS = [['lugar', 'Lugar'], ['tamanho', 'Tamanho'], ['grupo', 'Grupo'], ['combates', 'Combates'], ['tesouro', 'Tesouro'], ['gerar', 'Nome e revisão'], ['conferir', 'Conferir as salas'], ['usar', 'Salvar e usar']];
const EXP = {
  lugar:[['Tema', 'Decide o desenho do mapa, os monstros, as armadilhas e as descrições.'], ['Campo aberto', 'Floresta, pântano, montanha e estradas têm áreas e trilhas no lugar de salas e corredores, e um andar só.']],
  tamanho:[['Sala', 'Cada parada do mapa: pode ter um combate, uma armadilha, um tesouro, um mistério ou nada.'], ['Andar', 'Cada andar tem o tamanho escolhido. Cada um abaixo do primeiro conta como 1 nível a mais de dificuldade, e o chefe fica no último.']],
  grupo:[['Por que o nível importa?', 'O QG usa o nível e o número de personagens para escolher os monstros, a dificuldade das armadilhas e o tesouro.'], ['Alguém faltou?', 'Gere com o número de pessoas que vão jogar de verdade.']],
  combates:[['Baixa', 'Um ou dois sustos, mas o grupo deve vencer sem perder ninguém.'], ['Moderada', 'Pode dar errado: alguém mais fraco pode cair, com pequena chance de morte.'], ['Alta', 'Pode matar um ou mais personagens. Pede tática e um pouco de sorte. O combate do chefe é sempre desta dificuldade.'], ['Níveis 1 e 2', 'Os personagens têm poucos PV e caem rápido. Prefira o ritmo Leve.']],
  tesouro:[['Item mágico', 'Equipamento com poder especial, como uma espada que acerta mais fácil ou uma poção de cura.'], ['E as moedas?', 'Elas vêm de qualquer jeito, pelo nível do grupo. Esta escolha muda só os itens mágicos.']],
  gerar:[['Semente', 'Um código que repete o mesmo sorteio: a mesma semente com as mesmas escolhas dá a mesma masmorra. Pode deixar vazio.']],
  conferir:[['Preciso decorar tudo?', 'Não. Leia a sala 1, a do chefe e as que têm combate. O resto você lê durante o jogo.'], ['Névoa de guerra', 'Esconde dos jogadores as salas que você ainda não revelou.'], ['Porta secreta', 'Só você vê no mapa (marcada com S), até os jogadores encontrarem.']],
  usar:[['Salvar', 'Guarda a masmorra para depois. Os jogadores ainda não veem nada.'], ['Usar na sessão de hoje', 'Salva, mostra a aba Masmorra aos jogadores e avisa que eles podem entrar.']]
};
/* X = {params(), temas(), tamanhos(), itens(), andaresMax, difs, cur(), armado(), sujo(), sessao(), grupoForm(), grupoInfo(), render()} */
window.MESA_GUIA_MASMORRA = function(X){
  const CH = 'mesa-guia-masmorra', g = {on:false, i:0, feita:null};
  const idDe = d => d ? d.semente + '|' + d.criada : '';
  const cartao = (on, campo, v, t, d) => `<button type="button" class="guia-op guia-card${on ? ' on' : ''}" aria-pressed="${on}" data-gz="set" data-campo="${campo}" data-v="${h(v)}"><b>${h(t)}</b><span>${h(d)}</span></button>`;
  const sel = (id, campo, rot, L, cur) => `<label class="f" for="${id}">${rot}<select id="${id}" data-p="${campo}">${L.map(([v, t]) => `<option value="${h(v)}"${String(v) === String(cur) ? ' selected' : ''}>${h(t)}</option>`).join('')}</select></label>`;
  const nivelTxt = p => 'nível ' + p.nivel + ', ' + p.jogadores + (+p.jogadores === 1 ? ' personagem' : ' personagens');
  const aberto = p => !!(X.temas()[p.tema] || {}).aberto;
  function corpo(k){
    const p = X.params(), T = X.temas();
    if (k === 'lugar'){
      const bloco = (tit, f) => `<h4 class="gm-fase">${tit}</h4><div class="guia-grade">${Object.entries(T).filter(([, t]) => f(t)).map(([c, t]) => cartao(p.tema === c, 'tema', c, t.nome, LUGAR[c] || '')).join('')}</div>`;
      return `<p>Onde a aventura acontece?</p>${bloco('Masmorras', t => !t.aberto && !t.urbano)}${bloco('Cidade e prédios', t => t.urbano && !t.aberto)}${bloco('Campo aberto', t => t.aberto)}`;
    }
    if (k === 'tamanho') return `<p>Quanto maior, mais sessões ela rende. O tempo varia muito de grupo para grupo.</p><div class="guia-grade">${Object.entries(X.tamanhos()).map(([c, z]) => cartao(p.tamanho === c, 'tamanho', c, z.nome, (TAMANHO[c] || [''])[0])).join('')}</div>
      ${aberto(p) ? '<p class="small muted">Campo aberto tem um andar só.</p>' : `<div class="form" style="margin-top:12px">${sel('gz-andares', 'andares', 'Andares', Array.from({length:X.andaresMax}, (_, i) => [i + 1, (i + 1) + (i ? ' andares' : ' andar')]), p.andares || 1)}</div>`}`;
    if (k === 'grupo') return `<p>Quem vai entrar? Se as fichas já estão no QG, toque em <b>Usar nível e quantidade</b>.</p><div class="form">${X.grupoForm()}
      ${sel('gz-nivel', 'nivel', 'Nível do grupo', Array.from({length:20}, (_, i) => [i + 1, 'Nível ' + (i + 1)]), p.nivel)}${sel('gz-jog', 'jogadores', 'Personagens', Array.from({length:8}, (_, i) => [i + 1, (i + 1) + (i ? ' personagens' : ' personagem')]), p.jogadores)}</div>${X.grupoInfo()}`;
    if (k === 'combates') return `<p>O quanto os combates devem apertar o grupo?</p><div class="guia-grade">${RITMO.map(([c, t, d]) => cartao(p.ritmo === c, 'ritmo', c, t, d)).join('')}</div>`;
    if (k === 'tesouro') return `<p>Quantos itens mágicos os personagens vão achar?</p><div class="guia-grade">${Object.entries(X.itens()).map(([c, q]) => cartao((p.itens || 'normal') === c, 'itens', c, q.nome, ITENS[c] || '')).join('')}</div>`;
    if (k === 'gerar'){
      const r = [['lugar', 'Lugar', (T[p.tema] || {}).nome], ['tamanho', 'Tamanho', (X.tamanhos()[p.tamanho] || {}).nome + (aberto(p) || +(p.andares || 1) === 1 ? '' : ', ' + p.andares + ' andares')], ['grupo', 'Grupo', nivelTxt(p)], ['combates', 'Combates', (RITMO.find(x => x[0] === p.ritmo) || [])[1]], ['tesouro', 'Itens mágicos', (X.itens()[p.itens || 'normal'] || {}).nome]];
      return `<p>Confira as escolhas. O nome e a semente são opcionais.</p><ul class="gm-rev">${r.map(([c, t, v]) => `<li><span><b>${t}:</b> ${h(v)}</span><button type="button" class="btn sm" data-gz="ir" data-k="${c}">Mudar</button></li>`).join('')}</ul>
        <div class="form" style="margin-top:12px"><label class="f" for="gz-nome">Nome (opcional)<input id="gz-nome" data-p="nome" value="${h(p.nome)}" placeholder="gerado com o tema" autocomplete="off"></label><label class="f" for="gz-sem">Semente (opcional)<input id="gz-sem" data-p="semente" value="${h(p.semente)}" placeholder="aleatória" autocomplete="off"></label></div>
        ${X.armado() ? '<p class="dirty">A masmorra aberta na aba Masmorras tem alterações não salvas. Toque de novo para gerar outra mesmo assim.</p>' : ''}`;
    }
    const d = X.cur();
    if (k === 'conferir'){
      const An = d.andares || [d], conta = f => An.reduce((n, A) => n + (A.salas || []).filter(f).length, 0), dif = i => conta(s => s.encontro && +s.encontro.dif === i);
      const aqui = (d.salas || []).map((s, i) => ({s, i})), chefe = aqui.find(x => x.s.tipo === 'chefe'), combates = aqui.filter(x => x.s.encontro && x.s.tipo !== 'chefe');
      const bt = (x, rot) => `<button type="button" class="btn sm" data-act="sel" data-i="${x.i}">${rot}</button>`;
      return `<p>Masmorra pronta: <b>${h(d.nome)}</b>, com ${conta(() => true)} salas e ${conta(s => s.encontro)} encontros (${[0, 1, 2].filter(i => dif(i)).map(i => dif(i) + ' de dificuldade ' + X.difs[i].toLowerCase()).join(', ')}). O mapa está logo abaixo.</p>
        <ol><li>Leia a <b>entrada</b>: é a primeira coisa que os jogadores vão ouvir. ${aqui[0] ? bt(aqui[0], 'Abrir a sala 1') : ''}</li>
        <li>Leia o <b>chefe</b>: quem é e o que quer. ${chefe ? bt(chefe, 'Abrir a sala do chefe') : 'Ele fica no último andar; troque de andar nos botões acima do mapa.'}</li>
        <li>Passe pelos <b>combates</b> e toque no nome de cada monstro para ver a ficha dele. ${combates.map(x => bt(x, 'Sala ' + (x.i + 1))).join(' ')}</li>
        <li>Não gostou de algo? No painel da sala, use <b>Trocar encontro</b> ou <b>Gerar sala de novo</b>. Para trocar tudo, volte em <b>Mudar as escolhas</b> e gere outra.</li>
        <li>Veja o quadro <b>O que os jogadores veem</b>, na visão geral. A névoa de guerra está <b>${d.nevoa === true ? 'ligada' : 'desligada'}</b>${d.nevoa === true ? '.' : ': sem ela, os jogadores veem o mapa inteiro.'}</li></ol>`;
    }
    const salva = !!d.id && !X.sujo();
    return `<p>${d.sessao ? '<b>✓ Esta é a masmorra da sessão de hoje.</b> Os jogadores já podem entrar pela aba Masmorra.' : salva ? '<b>✓ Masmorra salva.</b> Se o jogo for hoje, marque para a sessão. Se for outro dia, pode concluir: ela fica em <b>Masmorras salvas</b>.' : 'Falta salvar. Se o jogo for hoje, marque direto para a sessão, que ela já é salva junto.'}</p>
      <div class="row gm-bts">${salva ? '' : '<button type="button" class="btn pri" data-act="salvar">Salvar para depois</button>'}${d.sessao ? '' : '<button type="button" class="btn" data-act="sessao">🎲 Usar na sessão de hoje</button>'}</div>`;
  }
  /* a masmorra gerada pelo guia ainda é a que está aberta? */
  const vale = () => !!X.cur() && idDe(X.cur()) === g.feita;
  function ativo(){ if (g.on && g.i >= 6 && !vale()) g.on = false; return g.on; }
  function view(){
    const [k, nome] = ETAPAS[g.i], n = ETAPAS.length;
    const prox = k === 'gerar' ? `<button type="button" class="btn pri" data-act="gerar">${X.armado() ? 'Gerar e descartar alterações' : 'Gerar masmorra'}</button>` : g.i < n - 1 ? '<button type="button" class="btn pri" data-gz="prox">Próximo →</button>' : '<button type="button" class="btn" data-gz="fim">Concluir o guia</button>';
    const volta = !g.i ? '' : k === 'conferir' ? '<button type="button" class="btn" data-gz="volta">← Mudar as escolhas</button>' : '<button type="button" class="btn" data-gz="volta">← Voltar</button>';
    return `<section class="panel gm gz" data-gz-passo="${k}"><div class="row between" style="gap:8px"><span class="small muted">Nova masmorra com ajuda · etapa ${g.i + 1} de ${n}</span><button type="button" class="btn sm" data-gz="sair">${g.i < 6 ? 'Ir para o formulário completo' : 'Fechar o guia'}</button></div>
      ${barra(g.i + 1, n, 'Etapa ' + (g.i + 1) + ' de ' + n + ': ' + nome)}<h3 style="margin:10px 0 4px">${nome}</h3><div class="gm-corpo">${corpo(k)}${explica('z:' + k, EXP[k])}</div>
      <div class="row guia-nav" style="gap:8px;margin-top:14px">${volta}${prox}</div></section>`;
  }
  /* com o guia fechado: a pergunta na primeira vez, depois só o botão */
  const botao = () => '<div class="gz-bt"><button type="button" class="btn sm" data-gz="abrir">🧭 Criar masmorra com ajuda</button></div>';
  const convite = () => ler(CH) ? botao()
    : `<section class="panel gm gz-per" aria-labelledby="gz-per"><h3 id="gz-per">Como você quer criar a masmorra?</h3><div class="guia-grade"><button type="button" class="guia-op" data-gz="abrir"><b>🧭 Quero ajuda</b><span>O QG pergunta uma coisa de cada vez e explica cada escolha.</span></button>
      <button type="button" class="guia-op" data-gz="sozinho"><b>📝 Faço sozinho</b><span>Você usa o formulário completo do Gerador.</span></button></div></section>`;
  const topo = () => { const x = document.querySelector('.gz'); if (x) x.scrollIntoView({block:'start'}); };
  function abrir(){ gravar(CH, '1'); g.on = true; g.i = 0; g.feita = null; X.aoAbrir(); X.render(); topo(); }
  /* chamado pelo Gerador depois de "Gerar masmorra" */
  function gerou(d){ if (!g.on) return; g.feita = idDe(d); g.i = 6; }
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-gz]'); if (!t) return;
    const a = t.dataset.gz;
    if (a === 'abrir') return abrir();
    if (a === 'set'){ X.params()[t.dataset.campo] = t.dataset.v; X.render(); return; }
    if (a === 'sozinho') gravar(CH, '1');
    else if (a === 'prox') g.i = Math.min(ETAPAS.length - 1, g.i + 1);
    else if (a === 'volta') g.i = Math.max(0, g.i - 1);
    else if (a === 'ir') g.i = Math.max(0, ETAPAS.findIndex(x => x[0] === t.dataset.k));
    else if (a === 'sair' || a === 'fim'){ if (a === 'sair' && g.i < 6) X.aoSair(); g.on = false; }
    X.render(); if (['prox', 'volta', 'ir'].includes(a)) topo();
  });
  return {ativo, view, convite, botao, abrir, gerou, comMapa:() => g.i >= 6, ETAPAS, estado:() => g, textos:{LUGAR, TAMANHO, ITENS, EXP}};
};

(function css(){
  const c = document.createElement('style');
  c.textContent = `
.gm h3{margin-top:0}.gm-fase{margin:14px 0 6px;color:var(--gold2)}
.gm-lista{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.gm-passo{border:1px solid var(--line);border-radius:10px}.gm-passo.on{border-color:var(--gold,#d4a94a)}
.gm-cab{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:8px 12px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.gm-cab .small{margin-left:auto}.gm-cab:focus-visible{outline:2px solid var(--gold2);outline-offset:2px;border-radius:10px}
.gm-n{flex:none;width:26px;height:26px;border-radius:50%;border:1px solid var(--line2,#777);display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:700}
.gm-passo.ok .gm-n{border-color:var(--green,#6fae6f);color:var(--green,#6fae6f)}
.gm-corpo{line-height:1.5}.gm-passo .gm-corpo{padding:0 12px 12px}
.gm-corpo p{margin:0 0 8px}.gm-corpo ol{margin:0 0 10px;padding-left:22px}.gm-corpo ol li{margin:5px 0}
.gm .guia-prog{margin-top:8px}
.gm-bts{gap:8px;flex-wrap:wrap;margin:10px 0}
.gm-expl{margin:10px 0}.gm-expl summary{cursor:pointer;color:var(--gold2)}
.gm-expl dl{margin:8px 0 0;font-size:14px}.gm-expl dt{font-weight:700}.gm-expl dd{margin:0 0 8px;color:var(--muted)}
.gm-rev{list-style:none;margin:0;padding:0}.gm-rev li{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 0;border-top:1px solid var(--line)}
.gm-rev li:first-child{border-top:0}
.mas .gz,.mas .gz-per,.gz-bt{margin-bottom:12px}`;
  document.head.appendChild(c);
})();
})();
