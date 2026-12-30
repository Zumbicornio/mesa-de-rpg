/* Pôr, trocar e tirar armadilhas e perigos (pedido de 30/12): numa sala cabe uma armadilha e um perigo; nos corredores, quantos o mestre quiser,
   escolhendo o lugar com um toque no mapa. Entram escondidos e não somem quando a sala é gerada de novo.
   Mapa do caso 147: sala A (x 2–8, y 1–5) e sala B (x 13–18), corredores na linha y = 3 (x 0–1, só da sala A, e x 9–12, entre as duas). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), TK = MAS.tok, A_ = MAS.arm, igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const papel = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };
const clica = async s => { const e = typeof s === 'string' ? $(s) : s; if (!e) throw new Error('não achei ' + s); e.click(); await w(200); };
const toca = async (x, y) => { const cv = $('#mapa'), r = cv.getBoundingClientRect(), c = r.width / TK.mapaTeste().mapa.w; cv.dispatchEvent(new MouseEvent('click', {bubbles:true, clientX:r.left + (x + .5) * c, clientY:r.top + (y + .5) * c})); await w(250); };
const escolhe = async v => { const s = $('[data-act-change="arn-v"]'); s.value = v; s.dispatchEvent(new Event('change', {bubbles:true})); await w(150); };
try {
MAS.hb.aplicar({'p-gelo':{id:'p-gelo', tipo:'perigo', nome:'Gelo de teste', descricao:'Placa lisa.', efeito:'Destreza CD {sv}: falha, a criatura fica Caída.', temas:['caverna'], nivelMin:'', nivelMax:''},
  'p-limo':{id:'p-limo', tipo:'perigo', nome:'Limo de teste', descricao:'Verde.', efeito:'Constituição CD 15: falha, 2d10 de dano Ácido.', temas:['cripta'], nivelMin:'9', nivelMax:'12'},
  'a-urtiga':{id:'a-urtiga', tipo:'armadilha', nome:'Urtiga de teste', gatilho:'Encostar', efeito:'Constituição CD {sv}: falha, {leve} de dano Venenoso.', temas:['floresta']}});
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 22, H = 8; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += (y >= 1 && y <= 5 && (x >= 2 && x <= 8 || x >= 13 && x <= 18)) ? '1' : (y === 3 && (x <= 1 || x >= 9 && x <= 12)) ? '2' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:2, y:1, w:7, h:5}, {x:13, y:1, w:6, h:5}], doors:[], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]});
  ['planta', 'chanfros', 'escombros', 'fundo', 'paredes', 'portasL', 'janelas', 'vaos', 'pontes'].forEach(k => delete m[k]);
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.tesouro = null; s.obj = []; s.revelada = true; delete s.perigo; delete s.armadilha; });
  d.salas[0].tipo = 'vazia'; d.salas[1].tipo = 'misterio'; d.params = {...d.params, tema:'caverna', nivel:3};
  delete d.armCorr; delete d.perCorr; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; d.luz = {on:false, pj:{}}; delete d.andares; }
render(true); await w(300);
[...document.querySelectorAll('button')].find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
$('[data-act="sessao"]') && $('[data-act="sessao"]').click(); await w(800);
const d = TK.mapaTeste(), de = k => A_.lista(d).find(a => a.k === k), aba = async k => clica(`[data-act="mini-aba"][data-k="${k}"]`),
  geral = async () => { if ($('[data-act="mini-aba"][data-k="sala"]')) await aba('sala'); if ($('[data-act="sel"][data-i=""]')) await clica('[data-act="sel"][data-i=""]'); },
  vai = async i => { await geral(); await clica(`[data-act="sel"][data-i="${i}"]`); };

/* 1. sala: armadilha */
await vai(0);
ok('1a. sala sem nada: os dois botões, sem a aba Eventos', !!$('[data-act="arn-abre"][data-tipo="armadilha"][data-i="0"]') && !!$('[data-act="arn-abre"][data-tipo="perigo"][data-i="0"]') && !$('[data-act="mini-aba"][data-k="eventos"]'));
await clica('[data-act="arn-abre"][data-tipo="armadilha"]');
{ const gs = [...document.querySelectorAll('[data-act-change="arn-v"] optgroup')].map(o => [o.label, [...o.children].map(x => x.value)]), todos = gs.flatMap(x => x[1]);
  ok('1b. lista: as do tema primeiro, depois as outras, sem repetir', gs.length === 2 && gs[0][0] === 'Do tema' && gs[0][1].includes('Fosso com estacas') && gs[1][1].includes('Armadilha de urso') && gs[1][1].includes('Urtiga de teste') && new Set(todos).size === todos.length, todos.length + ' armadilhas'); }
await escolhe('Fosso com estacas');
ok('1c. mostra o texto já com a CD do nível', /Destreza CD 13/.test($('.arn').textContent) && !/\{/.test($('.arn').textContent));
await clica('[data-act="arn-por"]');
ok('1d. entrou na sala, 2 × 2 e escondida', de('a0') && de('a0').nome === 'Fosso com estacas' && de('a0').cel.length === 4 && !de('a0').achada, JSON.stringify(de('a0')));
ok('1e. abre a aba Eventos com o painel; a sala Vazia vira Armadilha', !!$('[data-act="arm-mover"][data-k="a0"]') && d.salas[0].tipo === 'armadilha');
ok('1f. os jogadores não recebem nada', !A_.copia().salas[0].armAchada && !A_.copia().salas[0].armadilha);
ok('1g. o botão de armadilha some, o de perigo fica', !$('[data-act="arn-abre"][data-tipo="armadilha"][data-i="0"]') && !!$('[data-act="arn-abre"][data-tipo="perigo"][data-i="0"]'));

/* 2. perigo na mesma sala */
await clica('[data-act="arn-abre"][data-tipo="perigo"][data-i="0"]');
{ const gs = [...document.querySelectorAll('[data-act-change="arn-v"] optgroup')].map(o => o.label + ': ' + [...o.children].map(x => x.textContent).join(', '));
  ok('2a. perigos do Homebrew, separados pelo tema e nível', gs.length === 2 && /Gelo de teste/.test(gs[0]) && /Limo de teste \(níveis 9 a 12\)/.test(gs[1]), gs.join(' | ')); }
await clica('[data-act="arn-por"]');
const c0 = de('p0') && de('p0').cel;
ok('2b. sorteio só entre os do tema; não encosta na armadilha', de('p0') && de('p0').nome === 'Gelo de teste' && c0.length > 1 && !c0.some(c => de('a0').cel.map(String).includes(String(c))), JSON.stringify(c0));
ok('2c. sala completa: sem botões de pôr', !$('[data-act="arn-abre"][data-i="0"]'));

/* 3. trocar e tirar */
de('a0'); d.salas[0].armadilha.achada = true; d.salas[0].armadilha.cel = [[3, 1], [4, 1]]; render(true); await w(200);
await clica('[data-act="arn-abre"][data-k="a0"]'); await escolhe('Urtiga de teste'); await clica('[data-act="arn-trocar"]');
ok('3a. trocar: outra armadilha no mesmo lugar, escondida de novo', de('a0').nome === 'Urtiga de teste' && igual(de('a0').cel, [[3, 1], [4, 1]]) && !de('a0').achada);
await aba('sala'); await clica('[data-act="reroll-sala"][data-i="0"]');
ok('3b. gerar a sala de novo mantém as postas à mão', de('a0') && de('a0').nome === 'Urtiga de teste' && de('p0') && de('p0').nome === 'Gelo de teste');
d.salas[0].encontro = null; d.salas[0].tesouro = null; delete d.salas[0].perigo.cel; d.salas[0].obj = []; const antesP = JSON.stringify(de('p0').cel); render(true); await w(200);
await aba('eventos'); await clica('[data-act="arn-tirar"][data-k="a0"]');
ok('3c. tirar pede confirmação', !!de('a0') && !!$('[data-act="arn-tirar-ok"][data-k="a0"]'));
await clica('[data-act="arn-x"]'); ok('3d. cancelar não tira', !!de('a0') && !!$('[data-act="arn-tirar"][data-k="a0"]'));
await clica('[data-act="arn-tirar"][data-k="a0"]'); await clica('[data-act="arn-tirar-ok"]');
ok('3e. saiu; o perigo não muda de lugar e a sala volta a Vazia', !de('a0') && JSON.stringify(de('p0').cel) === antesP && d.salas[0].tipo === 'vazia', antesP + ' ' + d.salas[0].tipo);
await clica('[data-act="arn-tirar"][data-k="p0"]'); await clica('[data-act="arn-tirar-ok"]');
ok('3f. perigo também sai, e a aba Eventos some', !de('p0') && !d.salas[0].perigo && !$('[data-act="mini-aba"][data-k="eventos"]'));

/* 4. visão geral: lugar com um toque */
await geral();
await clica('[data-act="arn-abre"][data-tipo="armadilha"][data-i=""]'); await escolhe('Lâmina pendular'); await clica('[data-act="arn-tocar"]');
ok('4a. pede o toque no mapa', /Toque no mapa/.test($('.arn').textContent));
await toca(20, 7); ok('4b. parede: não põe e continua esperando', !A_.lista(d).length && /Toque no mapa/.test($('.arn').textContent));
await toca(11, 3);
ok('4c. corredor: no quadrado tocado, com as salas certas e o gatilho de corredor', de('c0') && igual(de('c0').cel, [[11, 3]]) && igual(d.armCorr[0].salas, [1, 2]) && d.armCorr[0].gatilho === 'Ladrilho solto no corredor', JSON.stringify(d.armCorr));
await clica('[data-act="arn-abre"][data-tipo="armadilha"][data-i=""]'); await escolhe('Runa de fogo'); await clica('[data-act="arn-tocar"]');
await toca(11, 3); ok('4d. quadrado ocupado: recusa', d.armCorr.length === 1);
await toca(1, 3); ok('4e. segunda armadilha, noutro corredor', d.armCorr.length === 2 && igual(d.armCorr[1].salas, [1]));
await clica('[data-act="arn-abre"][data-tipo="perigo"][data-i=""]'); await escolhe('Gelo de teste'); await clica('[data-act="arn-tocar"]'); await toca(9, 3);
ok('4f. perigo no corredor, sem cobrir a armadilha', de('q0') && de('q0').cel.map(String).includes('9,3') && !de('q0').cel.map(String).includes('11,3'), JSON.stringify(de('q0')));
await clica('[data-act="arn-abre"][data-tipo="perigo"][data-i=""]'); await escolhe('Limo de teste'); await clica('[data-act="arn-tocar"]'); await toca(15, 2);
ok('4g. toque numa sala: fica nela, em volta do quadrado, e abre os Eventos', de('p1') && de('p1').cel.map(String).includes('15,2') && !!$('[data-act="arm-mover"][data-k="p1"]'), JSON.stringify(de('p1')));
await geral(); await clica('[data-act="arn-abre"][data-tipo="perigo"][data-i=""]'); await clica('[data-act="arn-tocar"]'); await toca(17, 5);
ok('4h. sala que já tem perigo: recusa', de('p1').nome === 'Limo de teste' && A_.lista(d).filter(a => a.k[0] === 'p').length === 1);
await clica('[data-act="arn-x"]'); await toca(4, 4); ok('4i. cancelado: o toque volta a abrir a sala', !de('p0') && !!$('[data-act="arn-abre"][data-i="0"]'));

/* 5. funciona como as outras: para o token, avisa; tirar a primeira não confunde a segunda */
const P1 = TK.lista().filter(t => t.pj)[0], onde = () => TK.lista().find(t => t.tid === P1.tid);
delete d.salas[0].armadilha; TK.moverTeste(P1.tid, 3, 3); await w(200); TK.moverTeste(P1.tid, 0, 3); await w(300);
ok('5a. o token para na armadilha posta à mão e o mestre é avisado', onde().x === 1 && A_.avisos().length === 1 && A_.avisos()[0].k === 'c1', onde().x + ' ' + JSON.stringify(A_.avisos().map(a => a.k)));
d.armCorr[1].achada = true; await vai(1); await aba('eventos'); await clica('[data-act="arn-tirar"][data-k="c0"]'); await clica('[data-act="arn-tirar-ok"]');
ok('5b. tirou a primeira: a segunda assume a chave, com o estado e o aviso dela', d.armCorr.length === 1 && de('c0').nome === 'Runa de fogo' && de('c0').achada && A_.avisos().length === 1 && A_.avisos()[0].k === 'c0', JSON.stringify(A_.avisos().map(a => [a.k, a.arm])));
render(true); await w(150); await clica('[data-act="arm-av-ver"]'); ok('5c. "Ver a armadilha" abre a certa', !!$('[data-act="arm-mover"][data-k="c0"]') && /Runa de fogo/.test($('.mas').textContent));
await clica('[data-act="arm-mover"][data-k="c0"]'); await toca(12, 3); ok('5d. mover para outro corredor acerta as salas', igual(d.armCorr[0].salas, [1, 2]), JSON.stringify(d.armCorr[0].salas));

/* 6. gravação e tela do jogador */
{ const cp = A_.copia(); ok('6a. cópia dos jogadores: só a encontrada, sem marcas do mestre', cp.armAchCorr.length === 1 && cp.armAchCorr[0].nome === 'Runa de fogo' && !cp.armCorr && !(cp.perAchCorr || []).length && !/mao/.test(JSON.stringify(cp))); }
{ const sv = [...document.querySelectorAll('button')].find(x => x.dataset.act === 'salvar'); if (sv) sv.click(); await w(700);
  const g = JSON.parse(localStorage.getItem('gerador-masmorras-demo') || '{}').masmorras[d.id]; ok('6b. salva com a masmorra', g && g.armCorr.length === 1 && g.perCorr.length === 1 && g.salas[1].perigo.nome === 'Limo de teste'); }
/* editar a planta: as postas à mão em corredor ficam; a que ficou sem chão sai */
{ const D = TK.mapaTeste(); D.salas[0].tipo = 'entrada'; D.salas[1].tipo = 'chefe'; D.armCorr.push({...D.armCorr[0], x:20, y:7, cel:[[20, 7]], nome:'Sem chão'}); render(true); await w(200);
  await clica('[data-act="mt-abrir"]'); await clica('[data-act="mt-pronto"]'); const msg = MAS.mt.estado() && MAS.mt.estado().msg; await clica('[data-act="mt-pronto-ok"]');
  const E = TK.mapaTeste(), L = (E.armCorr || []).map(a => a.nome);
  ok('6d. editar a planta mantém as postas à mão e tira a que ficou sem chão', !MAS.mt.estado() && L.includes('Runa de fogo') && !L.includes('Sem chão') && igual(E.armCorr[0].salas, [1, 2]) && (E.perCorr || []).length === 1 && E.salas[1].perigo.nome === 'Limo de teste', JSON.stringify([msg, L, (E.perCorr || []).map(a => a.salas)]));
  const sv = $('[data-act="salvar"]'); if (sv) sv.click(); await w(600); }
await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(500);
ok('6c. jogador não tem os botões', !!$('#mapa') && !$('[data-act^="arn-"]'));
await papel('Mestre');

/* 7. dois andares: fica no andar aberto, com a dificuldade dele */
{ const g = MAS.av.gerar({tema:'caverna', tamanho:'pequena', andares:2, nivel:4, jogadores:4, ritmo:'padrao', itens:'normal', semente:'arn-andares'});
  g.andares.forEach(a => { a.armCorr = []; delete a.perCorr; }); g.andares[1].salas.forEach(s => { delete s.perigo; });
  await MAS.av.guardar(g); await w(400); MAS.av.abrir(g.id, true); entrarAba('masmorras'); render(true); await w(500); await geral(); await clica('[data-act="andar"][data-k="1"]'); await geral();
  const D = TK.mapaTeste(), G = D.mapa.grid, W = D.mapa.w, n = [...G].findIndex((c, i) => c === '2' && !(D.mapa.doors || []).some(p => p.y * W + p.x === i));
  await clica('[data-act="arn-abre"][data-tipo="perigo"][data-i=""]'); await escolhe('Gelo de teste'); await clica('[data-act="arn-tocar"]'); await toca(n % W, Math.floor(n / W));
  ok('7a. o perigo entra só no andar aberto', D.andar === 1 && (D.andares[1].perCorr || []).length === 1 && !(D.andares[0].perCorr || []).length, JSON.stringify(D.andares.map(a => (a.perCorr || []).length)));
  ok('7b. a dificuldade é a do andar (nível 5: CD 15)', /CD 15/.test(D.andares[1].perCorr[0].efeito), D.andares[1].perCorr[0].efeito);
  await clica('[data-act="andar"][data-k="0"]'); ok('7c. no outro andar não aparece', !A_.lista(D).some(a => a.nome === 'Gelo de teste' && a.k[0] === 'q')); await clica('[data-act="andar"][data-k="1"]');
  ok('7d. voltando, continua lá', A_.lista(D).some(a => a.k === 'q0')); }

/* 8. sem perigo no Homebrew */
MAS.hb.aplicar({}); await w(300); entrarAba('masmorras'); render(true); await w(400);
{ await geral(); await clica('[data-act="arn-abre"][data-tipo="perigo"]');
  ok('8. sem perigos cadastrados: explica que vêm do Homebrew', !!$('.arn') && /Homebrew/.test($('.arn').textContent) && !$('[data-act-change="arn-v"]')); }
} catch (e) { R.erro = 'FALHA · ' + String(e && e.stack || e); }
return R;
