/* Ações e resistências lendárias (pedido de 26/12, mesa-lendarias.js): leitura das fichas, contador na fila, "Fim do turno de X",
   volta no início do turno, a janela antes do turno do monstro, covil, área, efeito com resistência, jogador e combate seguinte. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const btn = async (act, i, ms = 400) => { document.body.insertAdjacentHTML('beforeend', `<button id="t132" data-act="${act}" data-i="${i}"></button>`); const b = $q('#t132'); b.click(); b.remove(); await w(ms); };
const T = MESA_API.lend.teste;

/* 1. todas as fichas com lendárias são lidas */
const SRD = window.MESA_SRD, com = Object.keys(SRD).filter(k => /Lendária/.test(JSON.stringify(SRD[k].secoes)));
const ruins = com.filter(k => { const F = T.ficha(k), tx = JSON.stringify(SRD[k].secoes); return !F || /Usos de Ação Lend/.test(tx) !== !!(F.ac && F.ac.ops.length) || /Resistência Lendária \(/.test(tx) !== !!F.res; });
ok('1a. lê todas as fichas com lendárias', com.length >= 30 && !ruins.length, com.length + ' fichas; ruins: ' + ruins.join(', '));
const V = T.ficha('Adult Red Dragon');
ok('1b. dragão vermelho adulto: 3 ações (4 no covil), 3 resistências (4 no covil)', V.ac.n === 3 && V.ac.covil === 4 && V.res.n === 3 && V.res.covil === 4 && V.ac.ops.map(o => o.nome).join() === 'Presença Imperiosa,Raios Ígneos,Bote', JSON.stringify([V.ac.n, V.ac.covil, V.res]));
ok('1c. Bote rola o ataque Dilacerar; Raios Ígneos não rola nada', T.rolaveis(V, V.ac.ops[2]).length === 1 && /^Dilacerar/.test(T.rolaveis(V, V.ac.ops[2])[0]) && !T.rolaveis(V, V.ac.ops[1]).length);
const C = T.lerLinhas(['Resistência Lendária (3/dia). Imune.', 'Cauda. Corpo a corpo +9 (3 m). Acerto: 12 (2d6+5) Contundente.', 'Ações Lendárias (3). Detectar, Golpe de Cauda, Drenar Psíquico (2 ações).']);
ok('1d. resumo numa linha, com custo', C.res.n === 3 && C.ac.n === 3 && C.ac.ops[2].nome === 'Drenar Psíquico' && C.ac.ops[2].custo === 2 && T.rolaveis(C, C.ac.ops[1]).length === 1);
const H = T.lerLinhas(['— Ações —', 'Garra. Golpe.', '— Ações lendárias —', 'Rugido. Assusta todos.']);
ok('1e. monstro próprio sem a linha de usos: 3 ações', H.ac.n === 3 && H.ac.ops.length === 1 && !H.res);
ok('1f. monstro comum não tem nada', T.ficha('Goblin Warrior') === null && T.ficha('Wolf') === null);

/* 2. combate */
entrarAba('masmorras'); render(true); await w(500); await btn('salvar', '', 900);
const d = MAS.mt.cur(), mid = d.id; await w(700);
const A = d.salas.map((s, i) => i).find(i => i !== ((d.grupoEm || {}).sala ?? 0) && d.salas[i].tipo !== 'chefe'), X = d.salas.findIndex(s => s.tipo === 'chefe');
const grupo = {dif:0, xp:0, orcamento:0, comport:'', grupos:[{cr:'17', en:'Adult Red Dragon', pt:'Dragão Vermelho Adulto', qtd:1, xp:18000}]};
await btn('tok-enc-tirar', A, 250); d.salas[A].encontro = grupo; await btn('tok-enc', A, 500);
const tk = MAS.tok.monstrosPv(mid).find(t => t.en === 'Adult Red Dragon' && t.sala === A);
ok('2a. o dragão está no mapa', !!tk);
const pj = S.chars[0];
const comecar = async () => { if (cmbDoc(mid)) cmbMexer(mid, x => { x.ativo = false; }); await btn('cmb-come', A, 700);
  cmbMexer(mid, x => { x.pjs = []; x.mons = [{id:'m:h1', nome:'Batedor', bonus:0, total:30, nat:10, qtd:1}, {...x.mons.find(m => m.en === 'Adult Red Dragon'), total:20}, {id:'m:h2', nome:'Capanga', bonus:0, total:10, nat:10, qtd:1}]; }); render(true); await w(250); };
await comecar();
const dr = () => cmbDoc(mid).mons.find(m => m.en === 'Adult Red Dragon').id;
const cont = q => $$(`.lend-l .lend-p[data-q="${q}"].on`).length + '/' + $$(`.lend-l .lend-p[data-q="${q}"]`).length;
const prox = async () => { cmbProximo(mid); await w(250); };
const J = () => $q('.lend-j'), op = n => $$('[data-lend="usar"]').find(b => b.textContent.trim().startsWith(n));
const clic = async (el, ms = 250) => { if (el) el.click(); await w(ms); return !!el; };
ok('2b. a fila mostra 3 ações e 3 resistências, só no dragão', cont('a') === '3/3' && cont('r') === '3/3' && $$('.lend-l').length === 1, cont('a') + ' ' + cont('r'));
await prox(); ok('2c. no começo do combate ninguém acabou um turno: sem aviso', !J() && cmbDoc(mid).vez === 'm:h1');
await prox(); /* Batedor acabou, vez do dragão: a janela é antes do turno dele */
ok('2d. fim do turno do Batedor com o dragão em seguida: avisa que é antes do turno dele', !!J() && /Fim do turno de Batedor/.test(J().textContent) && /antes do turno/.test(J().textContent));
await clic(op('Raios'));
ok('2e. usar antes do turno não gasta os usos novos', cont('a') === '3/3' && /usou Raios Ígneos/.test(J().textContent), cont('a'));
await prox(); ok('2f. fim do turno do próprio dragão: sem aviso', !J() && cmbDoc(mid).vez === 'm:h2');
await prox();
ok('2g. fim do turno do Capanga: avisa, e a ação usada antes do turno voltou', !!J() && /Capanga/.test(J().textContent) && !op('Raios').disabled);
await clic(op('Bote'));
ok('2h. Bote gasta 1 e oferece 🎲 Dilacerar', cont('a') === '2/3' && !!$q('[data-lend="rolar"]') && /Dilacerar/.test($q('[data-lend="rolar"]').textContent), cont('a'));
const nR = rolFeed().length; await clic($q('[data-lend="rolar"]'), 400);
const rr = rolFeed().find(r => r.mon === 'Adult Red Dragon');
ok('2i. o 🎲 rola o ataque com o dano do dragão', !!rr && rolFeed().length > nR && rr.danoN > 0 && rr.bonus === 14, rr && rr.rot);
ok('2j. só uma por turno: não há outra opção para usar', !op('Raios') && !op('Presença'));
await clic($q('[data-lend="voltar"]')); ok('2k. Desfazer devolve o uso e as opções', cont('a') === '3/3' && !!op('Bote'));
await clic(op('Raios')); await prox(); /* fim do Batedor → vez do dragão */
ok('2l. "não pode de novo até o próximo turno": Raios Ígneos desligado, as outras não', op('Raios') && op('Raios').disabled && !op('Bote').disabled);
await clic($q('[data-lend="fora"]')); ok('2m. "Não usar" fecha o aviso', !J());
ok('2n. as ações voltaram no início do turno do dragão', cont('a') === '3/3', cont('a'));
await prox(); await prox();
EF.aplicar({tipo:'condicao', k:'atordoado', visivel:true}, [{tipo:'mon', id:tk.id, nome:tk.nome, mid}], {quieto:true}); render(true); await w(250);
ok('2o. dragão Atordoado não recebe o aviso', !J());
EF.doAlvoTodos('mon', tk.id).forEach(e => EF.remover(e.id, 'teste')); render(true); await w(250); ok('2p. sem a condição, o aviso volta', !!J());

/* 3. bolinhas e covil */
await clic($q('.lend-p[data-q="a"].on')); ok('3a. tocar numa bolinha cheia gasta', cont('a') === '2/3');
await clic($q('.lend-p[data-q="a"]:not(.on)')); ok('3b. tocar numa vazia devolve', cont('a') === '3/3');
const cx = $q('[data-lend-covil]'); ok('3c. fora da sala do chefe, "no covil" vem desmarcado', !!cx && !cx.checked && (X < 0 || MAS.salaTipo(mid, X, d.andar || 0) === 'chefe'));
await clic(cx); ok('3d. no covil: 4 ações e 4 resistências', cont('a') === '4/4' && cont('r') === '4/4'); await clic($q('[data-lend-covil]'));

/* 4. Resistência Lendária na área */
const area = () => { const a = DANO.teste.D.area[mid]; a.sel = {['mon:' + tk.id]:true}; a.ab = 'DES'; a.cd = 60; a.expr = '20'; a.tipo = 'frio'; a.metade = true; a.partes = null; a.fixo = null; return a; };
DANO.area(mid); area(); render(true); await w(200); await clic($q('[data-dn="area-rolar"]'), 400);
const bR = () => $q('[data-lend="res"]');
ok('4a. o dragão falhou: botão de Resistência Lendária e dano inteiro', !!bR() && /Aplicar −20/.test($q('.dn-area-r').textContent), $q('.dn-area-r') && $q('.dn-area-r').textContent.replace(/\s+/g, ' ').slice(0, 160));
await clic(bR());
ok('4b. passa: metade do dano e gasta 1', cont('r') === '2/3' && /Aplicar −10/.test($q('.dn-area-r').textContent) && !bR(), cont('r'));
await clic($q('[data-dn="area-aplicar"]')); ok('4c. aplica a metade', MAS.tok.monstrosPv(mid).find(t => t.id === tk.id).pv === tk.pv - 10);

ok('4d. a linha cabe na barra do combate, sem rolar para o lado', $q('.lend-l').scrollWidth <= $q('.lend-l').clientWidth + 1);
/* 5. efeito com resistência no fim do turno */
EF.aplicar({tipo:'condicao', k:'paralisado', visivel:true, dur:{tipo:'ate_resistencia', atr:'SAB', cd:15, ref:{id:dr(), nome:tk.nome}}}, [{tipo:'mon', id:tk.id, nome:tk.nome, mid}], {quieto:true}); await w(200);
while (cmbDoc(mid).vez !== dr()) await prox(); await prox();
ok('5a. fim do turno do dragão: o efeito pendente tem o botão', !!$q('.cmb-res [data-lend="res"]'));
await clic($q('.cmb-res [data-lend="res"]')); ok('5b. passa: a condição sai e gasta 1', !EF.doAlvoTodos('mon', tk.id).length && cont('r') === '1/3', cont('r'));

/* 5c. Contramágica: o dragão falhou na resistência de Constituição */
{ const RC = MESA_API.reac.teste.R, x = {id:'ct1', mid, nome:'Lyra', cd:99, at:Date.now(), res:{id:tk.id, nome:tk.nome, total:15, ok:false}}; RC.contra = [x]; render(true); await w(250);
  const b = $q('[data-lend="res"][data-onde="contra"]'); await clic(b);
  ok('5c. Contramágica: passa, a magia acontece e gasta 1', !!b && x.res.ok && cont('r') === '0/3' && /a magia acontece/.test(document.body.textContent), cont('r'));
  RC.contra = []; await clic($q('.lend-p[data-q="r"]:not(.on)')); }

/* 6. próximo combate: as resistências gastas continuam (são por dia), as ações não */
await clic($q('.lend-p[data-q="a"].on')); await comecar();
ok('6a. combate novo: resistências 1/3, ações 3/3', cont('r') === '1/3' && cont('a') === '3/3', cont('r') + ' ' + cont('a'));
/* 7. tirar da fila quem está na vez conta como fim do turno dele */
await prox(); await clic($q('[data-act="cmb-tirar"][data-id="m:h1"]'));
ok('7. tirar o Batedor na vez dele abre a janela', !!J() && /Batedor/.test(J().textContent));
/* 8. o jogador não vê */
const era = S.isMaster; S.isMaster = false; const htmlJ = cmbBarra(d, []); S.isMaster = era;
ok('8. nada disso aparece para o jogador', htmlJ.length > 50 && !/lend|Lendári/i.test(htmlJ));
/* 9. dragão caído */
MAS.tok.danoMon(mid, tk.id, 999); render(true); await w(250); ok('9. dragão a 0 PV: sem aviso e sem bolinhas', !J() && !$q('.lend-l'));
return R;
