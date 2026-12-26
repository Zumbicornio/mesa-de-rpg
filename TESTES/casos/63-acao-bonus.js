/* Ação e ação bônus do turno (mesa-acoes.js): na vez dele, cada pedido gasta do turno do personagem e o que passou do limite não dá para pedir.
   Ataque Extra (2 ataques por ação), ataque com outra arma Leve como ação bônus, Surto de Ação (+1 ação, um por turno, gasta o uso),
   magia pelo tempo de conjuração e um espaço de magia por turno, Ação Ardilosa, recusado não gasta, turno novo zera. Mapa como o do caso 62. */
/* o gerador e a iluminação ficam recolhidos durante a sessão de hoje: abre antes de usar os botões da luz */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };

const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste, AC = JOGADA.acoes;
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const toast_ = () => ($('#toast') || {}).textContent || '', limpo = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); };
const mestre = async () => { await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(350); };
const clica = async (s, ms = 250) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const P = o => JSON.parse(JSON.stringify(o));
const comDado = async (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return await fn(); } finally { crypto.getRandomValues = g0; } };
try {
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 30, H = 10; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += y >= 1 && y <= 8 && (x >= 1 && x <= 7 || x >= 9 && x <= 28) || x === 8 && y === 8 ? '1' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:7, h:8}, {x:9, y:1, w:20, h:8}], doors:[{x:8, y:8, o:'v', t:'normal'}], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]}); delete m.planta; delete m.chanfros; delete m.escombros;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; }); d.salas[1].encontro = {grupos:[{pt:'Esqueleto', en:'Skeleton', qtd:3}]}; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; delete d.andares; if (d.luz) d.luz.on = false; }
render(true); await w(300);
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
await clica('[data-act="sessao"]', 800);
{ const b = (abreGen(), $('[data-act="luz-off"]')); if (b){ b.click(); await w(400); } }
const mid = MAS.ctx().mid, js = S.chars.filter(c => !isMasterId(c.ownerId)), idA = js.find(c => c.classe !== 'druida').id, idB = js.find(c => c.id !== idA).id, A = () => S.chars.find(c => c.id === idA), B = () => S.chars.find(c => c.id === idB);
if (!TK.monstrosPv(mid).length){ await clica('[data-act="sel"][data-i="1"]'); await clica('[data-act="tok-enc"]', 500); }
const E = TK.monstrosPv(mid).sort((a, b) => a.nome.localeCompare(b.nome));
ok('0. três esqueletos e os dois personagens no mapa', E.length === 3 && TK.lista().filter(t => t.pj).length === 2);
if (E.length < 3) return R;
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid]; if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()}; else if (D.mon[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y, vis:true}); else if (d === 'pub') D.mon[k.slice(4)] = {...P(s.mest[mid].mon[k.slice(4)]), x, y, vis:true, pv:undefined, max:undefined}; D.at = Date.now(); });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
const [e1, e2] = E.map(x => 'mon:' + x.id);
await poe('pj:' + idA, 10, 2); await poe('pj:' + idB, 10, 7); await poe(e1, 11, 2); await poe(e2, 20, 2); await poe(E[2] && 'mon:' + E[2].id, 28, 2);
const W_ = (id, nome, base, o) => ({id, nome, base, dado:'1d6', dano:'perfurante', dist:false, cat:'s', bonus:0, props:[], alc:'', ...o});
/* A: Guerreiro 5 (Ataque Extra e Surto de Ação), duas armas Leves e um arco */
await store.saveCharacter({...P(A()), inventario:[...(A().inventario || []).filter(i => String(i.nome).toLowerCase() !== 'flechas'), {nome:'Flechas', qtd:40, obs:'', municao:true}] /* o arco gasta flechas (caso 126) */, classe:'guerreiro', subclasse:'', nivel:5, armas:[W_('aa', 'Adaga', 'adaga', {dado:'1d4', props:['acuidade', 'leve', 'arremesso'], alc:'20/60'}), W_('ec', 'Espada curta', 'espada_curta', {props:['acuidade', 'leve'], cat:'m'}), W_('ac', 'Arco curto', 'arco_curto', {dist:true, props:['munição', 'duas mãos'], alc:'80/320'})], talentos:[], maestrias:[], magias:[]});
await store.saveCharacter({...P(B()), talentos:[], magias:[{nome:'Raio de Fogo', circ:0, extra:true}, {nome:'Raio Ardente', circ:2, prep:true}, {nome:'Palavra Curativa', circ:1, prep:true}], nivel:5}); await w(200);
await changeEstado(B(), e => { e.espacos = []; }); await changeEstado(A(), e => { e.recursos = {}; }); await w(100);
cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(300);
[[idA, 20], [idB, 15]].forEach(([c, t]) => registrarRolagem({charId:c, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true)); await w(200);
const vez = async (v, novo) => { const d = P(CMB.docs[mid]); d.vez = v; d.rodada = (d.rodada || 1) + (novo ? 1 : 0); cmbSalvar(mid, d); await w(200); };
await vez('pj:' + idA, true);

const noMapa = async tid => { const t = TK.lista().find(x => x.tid === tid), cv = $('#mapa'), r = cv.getBoundingClientRect(), c = r.width / TK.tamMapa().w; cv.dispatchEvent(new PointerEvent('click', {clientX:r.left + (t.x + .5) * c, clientY:r.top + (t.y + .5) * c, bubbles:true, pointerType:'mouse'})); await w(250); };
const pn = () => $('.aco-p'), eco = () => ($('.aco-eco') || {}).textContent || '', aba = async k => { await clica(`[data-aco="aba"][data-k="${k}"]`, 200); };
const op = nome => $$('.aco-b').find(b => b.querySelector('b').textContent.trim() === nome), opTx = nome => op(nome) ? limpo(op(nome).innerHTML) : '(sem ' + nome + ')';
const painel = async (quem, k) => { await jogador(); S.charId = quem; { const v = $('[data-act="foco-sair"]'); if (v){ v.click(); await w(400); } } JT.J.q = null; await noMapa(e1); if (k) await aba(k); };
const fecha = async () => { await clica('[data-aco="fechar"]', 150); };
const ultimo = () => JT.pendentes()[JT.pendentes().length - 1];
const pedeArma = async (ref, quem = idA) => { await jogador(); S.charId = quem; JT.J.q = null; JT.J.menu = null; JOGADA.iniciar(S.chars.find(c => c.id === quem), {tipo:'arma', ref}); await w(150);
  if (!JT.J.q) return null; JT.tocar(e1, 0); await JT.enviar(false); await w(150); return ultimo(); };
const pedeAcao = async ref => { await jogador(); S.charId = idA; JT.J.q = null; JT.J.menu = {charId:idA, tid:e1, aba:'acao'}; JT.escolher({tipo:'acao', ref}); await w(150);
  if (JT.J.q) await JT.enviar(ref !== 'agarrar' && ref !== 'empurrar' && ref !== 'ajudar'); await w(150); return ultimo(); };
const aprova = async p => { await mestre(); await comDado(19, () => JOGADA.aprovar(p.id)); await w(200); };
const doc = id => Object.values(JT.J.docs).flatMap(d => Object.values(d.itens || {})).find(x => x.id === id);

/* 1. turno livre */
await painel(idA, 'atk');
ok('1. no começo do turno: ação e ação bônus livres; a adaga gasta a ação de Ataque (2 ataques)', /Ação livre/.test(eco()) && /Ação bônus livre/.test(eco()) && /gasta a ação de Ataque \(2 ataques\)/.test(opTx('Adaga')), eco() + ' | ' + opTx('Adaga'));
await fecha();

/* 2. Ataque Extra: dois ataques na mesma ação */
let p1 = await pedeArma('aa');
await painel(idA, 'atk');
ok('2. com o 1º ataque esperando o mestre, o 2º é "ataque 2 de 2"', p1 && /ataque 2 de 2 da ação de Ataque/.test(opTx('Espada curta')) && /Ação usada/.test(eco()), eco() + ' | ' + opTx('Espada curta'));
await aba('acao'); ok('3. Esquivar já não dá: a ação foi para o Ataque', /⛔ ação já usada neste turno/.test(opTx('🛡️ Esquivar')), opTx('🛡️ Esquivar')); await fecha();
await mestre(); ok('4. o cartão do mestre mostra o que o pedido gasta', /gasta a ação de Ataque/.test(limpo(($('.jog-c') || {}).innerHTML || '')));
await aprova(p1); ok('5. aprovado, o pedido guarda o que gastou', doc(p1.id).gasto && doc(p1.id).gasto.k === 'atq' && doc(p1.id).gasto.nova === 1 && doc(p1.id).gasto.leve === true, JSON.stringify(doc(p1.id).gasto));
let p2 = await pedeArma('ec'); await aprova(p2);
ok('6. o 2º ataque (espada curta) usa a mesma ação', doc(p2.id).gasto && doc(p2.id).gasto.k === 'atq' && !doc(p2.id).gasto.nova, JSON.stringify(doc(p2.id).gasto));

/* 3. arma Leve: ataque extra como ação bônus */
await painel(idA, 'atk');
ok('7. acabaram os ataques: com outra arma Leve vira ação bônus, com o lembrete do dano', /gasta a ação bônus \(outra arma Leve\)/.test(opTx('Adaga')) && /sem o modificador/.test(opTx('Adaga')) && /⛔ ação já usada/.test(opTx('Arco curto')), opTx('Adaga') + ' | ' + opTx('Arco curto'));
await fecha();
let p3 = await pedeArma('aa'); await aprova(p3);
ok('8. o ataque com a outra mão gasta a ação bônus', doc(p3.id).gasto && doc(p3.id).gasto.k === 'bonus' && doc(p3.id).gasto.mao === 1, JSON.stringify(doc(p3.id).gasto));
await painel(idA, 'atk'); ok('9. ação e ação bônus usadas: nenhum ataque dá mais', /Ação usada/.test(eco()) && /Ação bônus usada/.test(eco()) && /⛔/.test(opTx('Adaga')) && /⛔/.test(opTx('Espada curta')), eco()); await fecha();
{ const n = JT.pendentes().length; JOGADA.iniciar(A(), {tipo:'arma', ref:'ec'}); await w(150);
  ok('10. pedir pela ficha também é barrado, com o motivo', !JT.J.q && JT.pendentes().length === n && /ação já usada neste turno/.test(toast_()), toast_()); }

/* 4. Surto de Ação */
await painel(idA, 'acao'); ok('11. Surto de Ação aparece para o Guerreiro e não gasta a ação', /gasta nada/.test(opTx('⚡ Surto de Ação')) && !/⛔/.test(opTx('⚡ Surto de Ação')), opTx('⚡ Surto de Ação')); await fecha();
let p4 = await pedeAcao('surto'); ok('12. o pedido do Surto vai direto ao mestre', p4 && p4.ref === 'surto' && !$('.jog-p'));
await aprova(p4);
{ const r = classRes(A()).find(x => x.k === 'surto'), g = +(est(A()).recursos || {}).surto || 0;
  ok('13. aprovado: gasta o uso do Surto e o jogador vê o resultado', g === 1 && r.total === 1 && /uma ação a mais/.test(doc(p4.id).res || ''), g + ' · ' + doc(p4.id).res); }
await painel(idA, 'atk'); ok('14. com o Surto: 1 de 2 ações livres e os ataques voltam', /Ações: 1 de 2 livres/.test(eco()) && /gasta a ação de Ataque \(2 ataques\)/.test(opTx('Arco curto')), eco() + ' | ' + opTx('Arco curto'));
await aba('acao'); ok('15. o Surto não dá de novo (sem usos)', /⛔/.test(opTx('⚡ Surto de Ação')), opTx('⚡ Surto de Ação')); await fecha();

/* 5. recusado não gasta */
let p5 = await pedeAcao('esquivar'); await mestre(); await clica(`[data-jog="rec"][data-id="${p5.id}"]`); await JOGADA.recusar(p5.id); await w(200);
await painel(idA, 'acao'); ok('16. o mestre recusou o Esquivar: a ação continua livre', /Ações: 1 de 2 livres/.test(eco()) && !/⛔/.test(opTx('🛡️ Esquivar')), eco()); await fecha();

/* 6. fora da vez não conta; turno novo zera */
await vez('pj:' + idB); { const q = await pedeArma('aa'); ok('17. fora da vez dele o pedido não conta (reação)', q && q.fora && !AC.turno(A()), q && String(q.fora)); if (q) await JOGADA.recusar(q.id); }
await vez('pj:' + idA, true); await painel(idA, 'acao');
ok('18. turno novo: tudo livre de novo; o Surto continua sem uso até descansar', /Ação livre/.test(eco()) && /Ação bônus livre/.test(eco()) && /sem usos/.test(opTx('⚡ Surto de Ação')), eco() + ' | ' + opTx('⚡ Surto de Ação')); await fecha();
let p6 = await pedeAcao('agarrar'); ok('19. Agarrar ocupa um ataque da ação de Ataque', p6 && /ataque 2 de 2/.test((await painel(idA, 'atk'), opTx('Arco curto'))), opTx('Arco curto')); await fecha();
if (p6){ await mestre(); await JOGADA.recusar(p6.id); }

/* 7. magia: tempo de conjuração e um espaço de magia por turno */
await vez('pj:' + idB, true); await jogador(); S.charId = idB; JT.J.q = null;
JOGADA.iniciar(B(), {tipo:'magia', ref:'Raio Ardente', slot:'', gastar:true}); await w(200);
const fixo = JT.J.q && $('.jog-p') ? limpo($('.jog-p').innerHTML) : '';
ok('20. o quadro da magia diz o que gasta', /Gasta a ação/.test(fixo), fixo.slice(0, 200));
[1, 2, 3].forEach(() => JT.tocar(e1, 1)); await JT.enviar(false); await w(150); const pm = ultimo(); ok('21. Raio Ardente (2º círculo) pedido', pm && pm.ref === 'Raio Ardente');
{ const g = AC.custo({tipo:'magia', ref:'Palavra Curativa', gastar:true}, B()); ok('22. depois de gastar um espaço, magia de círculo como ação bônus não dá', g && /já gastou um espaço de magia/.test(g.nao), g && g.nao); }
JOGADA.iniciar(B(), {tipo:'magia', ref:'Palavra Curativa', slot:'', gastar:true}); await w(150); ok('23. e o pedido é barrado com o motivo', !JT.J.q && /espaço de magia/.test(toast_()), toast_());
{ const g = AC.custo({tipo:'magia', ref:'Raio de Fogo', gastar:true}, B()); ok('24. truque de 1 ação também não: a ação já foi', g && /ação já usada/.test(g.nao), g && g.nao); }
await mestre(); await JOGADA.recusar(pm.id);
await vez('pj:' + idB, true);
{ const g = AC.custo({tipo:'magia', ref:'Palavra Curativa', gastar:true}, B()); ok('25. Palavra Curativa gasta a ação bônus (tempo de conjuração)', g && g.k === 'bonus' && g.rot === 'a ação bônus' && !g.nao, g && g.rot); }

/* 8. Ação Ardilosa (Ladino): Disparada, Desengajar ou Esconder como ação bônus */
await store.saveCharacter({...P(A()), classe:'ladino', nivel:2}); await w(200);
await vez('pj:' + idA, true);
{ const g = AC.custo({tipo:'acao', ref:'esconder'}, A()); ok('26a. Ladino com tudo livre: Esconder gasta a ação bônus (Ação Ardilosa), não a ação', g && g.k === 'bonus' && /Ação Ardilosa/.test(g.rot) && !g.nao, g && g.rot); }
{ const g = AC.custo({tipo:'acao', ref:'buscar'}, A()); ok('26b. Buscar continua gastando a ação', g && g.k === 'acao' && g.rot === 'a ação', g && g.rot); }
let p7 = await pedeAcao('esquivar'); await aprova(p7);
await painel(idA, 'acao');
ok('26. Ladino com a ação usada: Disparada vira ação bônus (Ação Ardilosa); Buscar não dá', /gasta a ação bônus \(Ação Ardilosa\)/.test(opTx('💨 Disparada')) && /⛔ ação já usada/.test(opTx('🔎 Buscar')) && !op('⚡ Surto de Ação'), opTx('💨 Disparada') + ' | ' + opTx('🔎 Buscar')); await fecha();
let p8 = await pedeAcao('disparada'); await aprova(p8);
ok('27. aprovada, a Disparada gastou a ação bônus', doc(p8.id).gasto && doc(p8.id).gasto.k === 'bonus', JSON.stringify(doc(p8.id).gasto));
await painel(idA, 'acao'); ok('28. agora Desengajar não dá mais', /⛔/.test(opTx('🏃 Desengajar')), opTx('🏃 Desengajar')); await fecha();
await jogador(); ok('29. o jogador vê o resumo do turno no topo', /Turno de .*Ação usada.*Ação bônus usada/.test(limpo($('#app').innerHTML)));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
