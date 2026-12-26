/* Conferência das regras de 26/12 (regras de 2024 / SRD 5.2.1), parte 2, aprovada pelo usuário:
   1. Recarga com Ataque Extra: a besta só dispara uma vez por ação (Especialista em Besta ignora); o gasto aprovado guarda a arma (gasto.rec).
   2. Acerto crítico a 0 PV conta duas falhas: 20 natural, ou ataque corpo a corpo de 1,5 m contra quem está Inconsciente; morte nas 3 falhas avisa.
   3. Dados de vida: "Gastar 1 dado" no quadro de PV (dado da classe + Constituição, mínimo 1), conta os gastos; o descanso longo devolve todos.
   4. Surpresa: monstros surpresos rolam a iniciativa com desvantagem; grupo surpreso recebe o lembrete e a sugestão de desvantagem.
   5. Cobertura no mapa: criatura no caminho = meia (+2); na quina da porta = três quartos (+5); o pedido leva a cobertura e a aprovação soma na CA.
   6. Ações: Ajudar num teste (num aliado: vantagem na perícia, sai quando o mestre rola), Influenciar, Estudar, Magia (outra) e Usar um objeto.
   7. Recompensas das aventuras da IA nas faixas de raridade do nível. Mapa como o do caso 62. */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste;
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const toast_ = () => ($('#toast') || {}).textContent || '', limpo = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); };
const mestre = async () => { await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(350); };
const clica = async (s, ms = 250) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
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
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid]; if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()}; else if (D.mon[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y, vis:true}); else if (d === 'pub') D.mon[k.slice(4)] = {...P(s.mest[mid].mon[k.slice(4)]), x, y, vis:true, pv:undefined}; });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
const [e1, e2, e3] = E.map(x => 'mon:' + x.id);
await poe('pj:' + idA, 10, 2); await poe('pj:' + idB, 10, 7); await poe(e1, 11, 2); await poe(e2, 20, 2); await poe(e3, 28, 2);
const W_ = (id, nome, base, o) => ({id, nome, base, dado:'1d6', dano:'perfurante', dist:false, cat:'s', bonus:0, props:[], alc:'', ...o});
const semMun = i => !/^(flechas|virotes)$/i.test(String(i.nome));
/* A: Guerreiro 5 (Ataque Extra), adaga, besta leve (Recarga) e arco curto */
await store.saveCharacter({...P(A()), inventario:[...(A().inventario || []).filter(semMun), {nome:'Flechas', qtd:40, obs:'', municao:true}, {nome:'Virotes', qtd:20, obs:'', municao:true}], classe:'guerreiro', subclasse:'', nivel:5,
  pericias:['atletismo', 'intimidacao'], armas:[W_('aa', 'Adaga', 'adaga', {dado:'1d4', props:['acuidade', 'leve', 'arremesso'], alc:'20/60'}), W_('bl', 'Besta leve', 'besta_leve', {dado:'1d8', dist:true, props:['munição', 'recarga', 'duas mãos'], alc:'80/320'}),
  W_('ac', 'Arco curto', 'arco_curto', {dist:true, props:['munição', 'duas mãos'], alc:'80/320'})], talentos:[], maestrias:[], magias:[]});
await store.saveCharacter({...P(B()), talentos:[], magias:[], nivel:5}); await w(200);
await changeEstado(A(), e => { e.recursos = {}; e.dano = 0; }); await changeEstado(B(), e => { e.dano = 0; e.dvGasto = 0; }); await w(100);
cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(300);
[[idA, 20], [idB, 15]].forEach(([c, t]) => registrarRolagem({charId:c, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true)); await w(200);
const vez = async (v, novo) => { const d = P(CMB.docs[mid]); d.vez = v; d.rodada = (d.rodada || 1) + (novo ? 1 : 0); cmbSalvar(mid, d); await w(200); };
await vez('pj:' + idA, true);

const noMapa = async tid => { const t = TK.lista().find(x => x.tid === tid), cv = $('#mapa'), r = cv.getBoundingClientRect(), c = r.width / TK.tamMapa().w; cv.dispatchEvent(new PointerEvent('click', {clientX:r.left + (t.x + .5) * c, clientY:r.top + (t.y + .5) * c, bubbles:true, pointerType:'mouse'})); await w(250); };
const pn = () => $('.aco-p'), aba = async k => { await clica(`[data-aco="aba"][data-k="${k}"]`, 200); };
const op = nome => $$('.aco-b').find(b => b.querySelector('b').textContent.trim() === nome), opTx = nome => op(nome) ? limpo(op(nome).innerHTML) : '(sem ' + nome + ')';
const painel = async (alvo, k) => { await jogador(); S.charId = idA; { const v = $('[data-act="foco-sair"]'); if (v){ v.click(); await w(400); } } JT.J.q = null; await noMapa(alvo || e1); if (k) await aba(k); };
const fecha = async () => { await clica('[data-aco="fechar"]', 150); };
const ultimo = () => JT.pendentes()[JT.pendentes().length - 1];
const doc = id => Object.values(JT.J.docs).flatMap(d => Object.values(d.itens || {})).find(x => x.id === id);
const pedeArma = async (ref, alvo) => { await jogador(); S.charId = idA; JT.J.q = null; JT.J.menu = null; JOGADA.iniciar(A(), {tipo:'arma', ref}); await w(150);
  if (!JT.J.q) return null; JT.tocar(alvo || e1, 0); await JT.enviar(false); await w(150); return ultimo(); };
const pede = async (ref, tid, extra) => { await vez('pj:' + idA, true); await jogador(); S.charId = idA; JT.J.q = null; JT.J.menu = {charId:idA, tid:tid || e1, aba:'acao'}; JT.escolher({tipo:'acao', ref, ...(extra || {})}); await w(200);
  if (JT.J.q){ Object.assign(JT.J.q, extra || {}); await JT.enviar(!tid); } await w(150); return ultimo(); };

/* 1. Recarga com Ataque Extra */
await painel(e1, 'atk');
ok('1a. no começo do turno a besta avisa: só um disparo nesta ação', /Recarga: só um disparo/.test(opTx('Besta leve')) && !/⛔/.test(opTx('Besta leve')), opTx('Besta leve'));
await fecha();
let p1 = await pedeArma('bl'); await mestre(); await comDado(19, () => JOGADA.aprovar(p1.id)); await w(200);
ok('1b. aprovado, o gasto guarda a arma de Recarga', doc(p1.id) && doc(p1.id).gasto && doc(p1.id).gasto.rec === 'bl' && doc(p1.id).gasto.nova === 1, JSON.stringify(doc(p1.id) && doc(p1.id).gasto));
await painel(e1, 'atk');
ok('1c. o 2º ataque da ação não pode ser com a besta, mas pode com a adaga', /⛔ Recarga/.test(opTx('Besta leve')) && /ataque 2 de 2/.test(opTx('Adaga')) && !/⛔/.test(opTx('Adaga')), opTx('Besta leve') + ' | ' + opTx('Adaga'));
await fecha();
await store.saveCharacter({...P(A()), talentos:['Especialista em Besta']}); await w(200);
await vez('pj:' + idA, true);
p1 = await pedeArma('bl'); await mestre(); await comDado(19, () => JOGADA.aprovar(p1.id)); await w(200);
await painel(e1, 'atk');
ok('1d. com Especialista em Besta a besta dispara de novo na mesma ação', /ataque 2 de 2/.test(opTx('Besta leve')) && !/⛔/.test(opTx('Besta leve')), opTx('Besta leve'));
await fecha();
await store.saveCharacter({...P(A()), talentos:[]}); await w(200);

/* 5. cobertura no mapa */
await vez('pj:' + idA, true); await jogador(); S.charId = idA;
{ const L = TK.alvosDe(idA).L, t2 = L.find(t => t.tid === e2), t1 = L.find(t => t.tid === e1);
  ok('5a. esqueleto atrás de outro: meia cobertura (+2), criatura no caminho', t2 && t2.cob === 2 && /Esqueleto/.test(t2.cobPor || '') && t1 && !t1.cob, JSON.stringify(t2 && {cob:t2.cob, por:t2.cobPor})); }
await poe('pj:' + idA, 12, 8); await poe(e3, 7, 7); await w(150);
{ const t3 = TK.alvosDe(idA).L.find(t => t.tid === e3);
  ok('5b. ao lado da porta, visto só pela quina: três quartos (+5), e entra na lista', t3 && t3.livre === true && t3.cob === 5 && t3.cobPor === 'parede', JSON.stringify(t3 && {livre:t3.livre, cob:t3.cob})); }
await jogador(); S.charId = idA; JT.J.q = null; JOGADA.iniciar(A(), {tipo:'arma', ref:'ac'}); await w(150);
{ const v = JT.avalia(JT.plano(JT.J.q), JT.cena(A()).L.find(t => t.tid === e3), false);
  ok('5c. o pedido lembra a cobertura', /Cobertura de três quartos: \+5 na CA/.test(v.lem.join(' | ')), v.lem.join(' | ')); }
JT.tocar(e3, 0); await JT.enviar(false); await w(150);
let pc = ultimo(); ok('5d. o pedido leva a cobertura do alvo', pc && pc.alvos[0].cob === 5, JSON.stringify(pc && pc.alvos[0]));
await mestre();
{ const ca0 = DANO.ca('Skeleton'), atk = derive(efetiva(A())).ataques.find(a => a.id === 'ac').atk, d20 = ca0 + 2 - atk;
  await comDado(Math.max(1, Math.min(19, d20)) - 1, () => JOGADA.aprovar(pc.id)); await w(250);
  const r = rolFeed().find(x => x.tipo === 'ataque' && x.alvo && x.alvo.tid === e3);
  ok('5e. aprovado: a cobertura entra na CA (passaria da CA sem ela, erra com ela)', r && r.total >= ca0 && r.total < ca0 + 5 && r.acertou === false && r.alvo.cob === 5 && /cobertura \+5/.test(limpo(rolLinha(r))), r && `total ${r.total} · CA ${ca0} · ${r.acertou}`); }
await poe('pj:' + idA, 10, 2); await poe(e3, 28, 2); await w(150);

/* 2. crítico a 0 PV */
await mestre();
const maxB = () => derive(B()).max, eB = () => est(B());
await changeEstado(B(), e => { e.dano = 999; e.temp = 0; e.morte = {s:0, f:0}; }); await w(200);
let ra = await comDado(19, () => DANO.rolarAtaqueMon('Skeleton', 'Esqueleto', 'Arco Curto. À distância +4 (24/96 m). Acerto: 5 (1d6 + 2) Perfurante.')); await w(150);
DANO.aplicar(ra.id, idB, mid); await w(400);
ok('2a. 20 natural num personagem a 0 PV: duas falhas', eB().morte.f === 2, JSON.stringify(eB().morte));
await changeEstado(B(), e => { e.morte = {s:0, f:0}; }); await w(150);
ra = await comDado(9, () => DANO.rolarAtaqueMon('Skeleton', 'Esqueleto', 'Arco Curto. À distância +4 (24/96 m). Acerto: 5 (1d6 + 2) Perfurante.')); await w(150);
DANO.aplicar(ra.id, idB, mid); await w(400);
ok('2b. ataque à distância normal a 0 PV: uma falha', eB().morte.f === 1, JSON.stringify(eB().morte));
ra = await comDado(9, () => DANO.rolarAtaqueMon('Skeleton', 'Esqueleto', 'Espada Curta. Corpo a corpo +4 (1,5 m). Acerto: 5 (1d6 + 2) Perfurante.')); await w(150);
ok('2c. o ataque corpo a corpo de 1,5 m fica marcado', ra && ra.cac15 === 1, JSON.stringify(ra && ra.cac15));
DANO.aplicar(ra.id, idB, mid); await w(500);
ok('2d. corpo a corpo contra quem está Inconsciente: crítico, duas falhas (1 + 2 = 3: morre e avisa)', eB().morte.f === 3 && /três falhas/.test(toast_()), JSON.stringify(eB().morte) + ' · ' + toast_());
await changeEstado(B(), e => { e.dano = 0; e.morte = {s:0, f:0}; }); await w(200);

/* 3. dados de vida */
await mestre(); abrirFicha(idB); await w(300);
const dvTxt = () => (($('.dv-linha') || {}).textContent || '').replace(/\s+/g, ' ');
ok('3a. o quadro de PV mostra os dados de vida e o botão (PV cheios: desligado)', /Dados de vida: 5 de 5/.test(dvTxt()) && $('[data-act="dv-gastar"]') && $('[data-act="dv-gastar"]').disabled, dvTxt());
await changeEstado(B(), e => { e.dano = 6; }); await w(200); render(true); await w(150);
{ const d0 = eB().dano; await comDado(9, () => clica('[data-act="dv-gastar"]', 400)); const r = rolFeed()[0];
  ok('3b. gastar 1 dado: rola o dado da classe + Constituição e recupera esse tanto', r && r.rot === 'Dado de vida' && eB().dvGasto === 1 && d0 - eB().dano === r.total && r.total >= 1, JSON.stringify({rol:r && r.total, antes:d0, depois:eB().dano}));
  ok('3c. o quadro conta o que sobrou', /Dados de vida: 4 de 5/.test(dvTxt()), dvTxt()); }
await changeEstado(B(), e => { e.dvGasto = 5; e.dano = 4; }); await w(200); render(true); await w(150);
ok('3d. sem dados sobrando o botão desliga', $('[data-act="dv-gastar"]').disabled && /Acabaram/.test($('[data-act="dv-gastar"]').title), $('[data-act="dv-gastar"]').title);
await clica('[data-act="rest"][data-tipo="longo"]', 500);
ok('3e. o descanso longo devolve todos', eB().dvGasto === 0 && /dados de vida/.test(toast_()), toast_());

/* 6. ações novas */
await vez('pj:' + idA, true);
await painel(e1, 'acao');
ok('6a. no inimigo: Influenciar; em você: Estudar, Magia (outra) e Usar um objeto; sem Ajudar num teste', !!op('🗣️ Influenciar') && !!op('📚 Estudar') && !!op('🪄 Magia (outra)') && !!op('🧰 Usar um objeto') && !op('🙌 Ajudar num teste'), $$('.aco-b b').map(b => b.textContent).join(', '));
await fecha();
await painel('pj:' + idB, 'acao');
ok('6b. tocar num aliado abre o painel com Ajudar num teste', !!pn() && !!op('🙌 Ajudar num teste') && !/⛔/.test(opTx('🙌 Ajudar num teste')) && /⛔/.test(opTx('✊ Agarrar')), opTx('🙌 Ajudar num teste'));
await fecha();
let p = await pede('ajudaTeste', 'pj:' + idB, {per:'intimidacao'});
ok('6c. o pedido vai com o aliado e a perícia', p && p.ref === 'ajudaTeste' && p.alvos[0].tid === 'pj:' + idB && p.per === 'intimidacao', JSON.stringify(p && {al:p.alvos, per:p.per}));
await mestre(); await JOGADA.aprovar(p.id); await w(200);
const efB = () => EF.doAlvo('pj', idB).filter(e => e.acao === 'ajudaTeste');
ok('6d. aprovado: o aliado fica Ajudado em Intimidação até o início do próximo turno de quem ajudou', efB().length === 1 && efB()[0].per === 'intimidacao' && efB()[0].dur.tipo === 'ate_inicio_turno', JSON.stringify(efB().map(e => ({per:e.per, dur:e.dur.tipo}))));
{ const l = rolLembretes(B(), 'teste', 'intimidacao', []), l2 = rolLembretes(B(), 'teste', 'atletismo', []);
  ok('6e. o teste de Intimidação dele sugere vantagem; o de Atletismo não', l.sug === 'vant' && l2.sug !== 'vant', l.sug + ' / ' + l2.sug); }
await comDado(9, () => rolExec(B(), {k:'per:intimidacao'}, {})); await w(200);
ok('6f. rolado o teste pelo mestre, a ajuda sai', efB().length === 0);
p = await pede('influenciar', e1, {per:'intimidacao'});
await mestre(); ok('6g. Influenciar: o mestre pode pôr a CD', !!$(`[data-acocd="${p.id}"]`));
{ const i = $(`[data-acocd="${p.id}"]`); i.value = '12'; i.dispatchEvent(new Event('input', {bubbles:true})); }
await comDado(19, () => JOGADA.aprovar(p.id)); await w(200);
ok('6h. aprovado: rola Intimidação contra a CD e o jogador lê como reage', rolFeed()[0].rot === 'Intimidação' && rolFeed()[0].cd === 12 && /como .*reage/.test(doc(p.id).res || ''), doc(p.id).res);
p = await pede('estudar', '', {per:'historia'}); await mestre(); await JOGADA.aprovar(p.id); await w(200);
ok('6i. Estudar: teste de História', rolFeed()[0].rot === 'História' && /lembra ou descobre/.test(doc(p.id).res || ''), doc(p.id).res);
await vez('pj:' + idA, true); await jogador(); S.charId = idA; JT.J.q = null; JT.J.menu = {charId:idA, tid:e1, aba:'acao'}; JT.escolher({tipo:'acao', ref:'usar'}); await w(200);
await clica('[data-jog="sem"]'); ok('6j. Usar um objeto sem dizer qual não vai', /qual objeto/.test(toast_()) && !JT.pendentes().some(x => x.ref === 'usar'), toast_());
await clica('[data-jog="fechar"]');
p = await pede('usar', '', {texto:'puxo a alavanca'}); await mestre(); await JOGADA.aprovar(p.id); await w(200);
ok('6k. Usar um objeto: o mestre aprova e o texto vai para o jogador', /Usou: puxo a alavanca/.test(doc(p.id).res || '') && doc(p.id).gasto && doc(p.id).gasto.k === 'acao', doc(p.id).res);
{ const g = JOGADA.acoes.custoBase({tipo:'acao', ref:'acaoMagia'}, A()); ok('6l. Magia (outra) conta como a ação Magia', g.k === 'acao' && g.mag === 1, JSON.stringify(g)); }

/* 4. surpresa */
await mestre(); cmbEncerrar(mid); await w(300);
cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [{nome:'Esqueleto', en:'Skeleton', bonus:2, qtd:1}], {surpresa:'mons'}); await w(300);
{ const r = rolFeed().find(x => x.tipo === 'iniciativa' && x.nome === 'Esqueleto');
  ok('4a. monstros surpresos: a iniciativa deles sai com desvantagem (dois d20, o menor)', r && r.modo === 'desv' && r.dados.length === 2 && r.nat === Math.min(...r.dados) && CMB.docs[mid].surpresa === 'mons', JSON.stringify(r && {modo:r.modo, dados:r.dados})); }
ok('4b. quem não foi surpreendido rola sem lembrete', rolLembretes(A(), 'ini', undefined, []).vazio);
cmbEncerrar(mid); await w(300);
cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [{nome:'Esqueleto', en:'Skeleton', bonus:2, qtd:1}], {surpresa:'pjs'}); await w(300);
{ const l = rolLembretes(A(), 'ini', undefined, []);
  ok('4c. grupo surpreso: o QG lembra e sugere desvantagem na iniciativa', l.sug === 'desv' && l.textos.some(t => /Surpreso/.test(t)), JSON.stringify(l.textos)); }
registrarRolagem({charId:idA, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:12, nat:12, bonus:0, dados:[12]}, true); await w(150);
ok('4d. depois de rolar, o lembrete sai', rolLembretes(A(), 'ini', undefined, []).vazio);
cmbEncerrar(mid); await w(300);
await mestre(); await clica('[data-act="sel"][data-i="1"]', 300); await clica('[data-act="mini-aba"][data-k="eventos"]', 300);
ok('4e. a sala tem a escolha da surpresa ao lado de "Rolar iniciativa"', !!$('[data-act-change="cmb-surp"]') && $$('[data-act-change="cmb-surp"] option').map(o => o.value).join() === ',mons,pjs');

/* 7. recompensas da IA */
{ const t1 = AV._teste.recompensasTxt(3), t3 = AV._teste.recompensasTxt(12), t4 = AV._teste.recompensasTxt(18), n = t => (t.split('exatamente assim: ')[1] || '').split(';')[0].split(', ').length;
  ok('7a. nível 3 (regras de 2024): comum ou incomum, com nomes que o QG conhece', /itens mágicos comum ou incomum \(/.test(t1) && /Poção de Cura Maior/.test(t1) && !/Tapete Voador/.test(t1) && /\+1/.test(t1), t1.slice(0, 160));
  ok('7b. nível 12: incomum, raro ou muito raro (lendário é raro demais para entrar); nível 18: raro, muito raro ou lendário', /itens mágicos incomum, raro ou muito raro \(/.test(t3) && /Poção de Cura Suprema/.test(t3) && !/lendário/.test(t3.split('(')[0]) && /itens mágicos raro, muito raro ou lendário \(/.test(t4), t3.slice(0, 120) + ' | ' + t4.slice(0, 90));
  ok('7c. no máximo 40 nomes por raridade', n(t3) <= 120 && n(t1) <= 80, n(t1) + ' / ' + n(t3)); }
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
