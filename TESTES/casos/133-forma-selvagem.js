/* Forma Selvagem do Druida (mesa-forma.js, pedido de 26/12): formas conhecidas, virar sem aprovação, números da fera na ficha (CA, atributos, ataques, deslocamento,
   perícias, resistências, visão), PV mantidos, PV temporários, sem conjurar, Círculo da Lua, ataques por ação, token, e os fins automáticos. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], P = o => JSON.parse(JSON.stringify(o));
const verComo = async q => { document.body.click(); $$('#badges button').find(b => b.textContent.trim() === q).click(); await w(400); };
const TK = MAS.tok, T = FORMA.teste;
try {
S.aprov = 'imediata'; S.rolModo = '';
/* mapa com uma sala larga e uma sala encostada na parede */
entrarAba('masmorras'); render(true); await w(400);
{ const d = TK.mapaTeste(), m = d.mapa, W = 22, H = 8; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += (y >= 1 && y <= 5 && x >= 2 && x <= 12) ? '1' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:2, y:1, w:11, h:5}], doors:[], conex:[], secretas:[], abertas:[], luzes:[]});
  delete m.planta; delete m.chanfros; delete m.escombros; delete m.fundo; delete m.paredes; delete m.portasL; delete m.janelas;
  d.salas = d.salas.slice(0, 1); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; delete s.perigo; delete s.armadilha; });
  d.armCorr = []; d.perCorr = []; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; d.luz = {on:false, pj:{}}; delete d.andares; }
render(true); await w(200);
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(700);
$('[data-act="sessao"]').click(); await w(700);
const mid = MAS.ctx().mid;
await verComo('Jogador');
const id = S.chars.find(c => c.ownerId === S.myId).id, a = () => S.chars.find(c => c.id === id), D = () => derive(efetiva(a())), E = () => est(a()), outro = S.chars.find(c => c.id !== id && !isMasterId(c.ownerId));
const muda = async o => { await store.saveCharacter({...P(a()), ...o}); await w(150); };
const abre = async () => { abrirFicha(id); await w(250); }, app = () => $('#app').textContent.replace(/\s+/g, ' ');
const zera = async o => { await changeEstado(a(), e => { Object.assign(e, {dano:0, temp:0, recursos:{forma:0}, forma:{on:false}, turnoBonus:{ch:'', n:0, o:''}, espacos:[0,0,0,0,0,0,0,0,0]}, o || {}); }); await w(150); };
await muda({classe:'druida', nivel:2, subclasse:'', especie:'anao', linhagem:'', armadura:'couro', escudo:true, caBonus:0, inventario:[{nome:'Amuleto da Saúde', qtd:1, magico:{desc:'', bonus:[], usos:0, sint:true, sintonizado:true}}], talentos:[], pericias:['percepcao', 'natureza'],
  magias:[{nome:'Luz', circ:0}, {nome:'Curar Ferimentos', circ:1, prep:true}, {nome:'Bom Fruto', circ:1, prep:true}], armas:[{id:'w1', nome:'Cajado', base:'bordao', dado:'1d6', dano:'concussão', props:[], dist:false, cat:'s', bonus:0}], atributos:{FOR:8, DES:12, CON:14, INT:10, SAB:16, CAR:10}});
await zera({formasC:[]});

/* 1. leitura das feras */
const todas = MAS.monLista().filter(m => /Fera/.test(m.tipo) && !/Enxame/.test(m.tipo)).map(m => T.fera(m.en));
ok('1a. todas as feras do livro têm ficha lida, com nome em português', todas.length >= 80 && todas.every(f => f && f.nome && f.ca >= 10 && f.ft > 0), todas.length);
ok('1b. todas com ataque, menos o cavalo-marinho comum (no livro ele não tem)', todas.filter(f => !f.ataques.length).map(f => f.en).join() === 'Seahorse');
const TIP = new Set(DANO_TIPOS); ok('1c. todo ataque com bônus, dado e tipo de dano do QG', todas.every(f => f.ataques.every(x => Number.isFinite(x.atk) && /^\d+(d\d+)?$/.test(x.dado) && TIP.has(x.dano) && x.mais.every(y => TIP.has(y.tipo)) && x.nome.length < 30)), todas.flatMap(f => f.ataques.filter(x => !TIP.has(x.dano) || x.nome.length >= 30).map(x => f.en + ':' + x.nome + ':' + x.dano)).join());
const ar = T.fera('Giant Spider').ataques[0]; ok('1d. Aranha Gigante: +5, 1d8+3 perfurante e 2d6 de veneno', ar.atk === 5 && ar.dado === '1d8' && ar.mod === 3 && ar.mais[0].dado === '2d6' && ar.mais[0].tipo === 'veneno', JSON.stringify(ar.mais));
const mu = n => T.fera(n).multi; ok('1e. Ataque Múltiplo: urso 2, escorpião 3, jiboia gigante 1, lobo 1', mu('Brown Bear') === 2 && mu('Giant Scorpion') === 3 && mu('Giant Constrictor Snake') === 1 && mu('Wolf') === 1);
const alce = T.fera('Elk').ataques[0], cm = T.fera('Giant Seahorse').ataques[0];
ok('1f. dano de investida vira "Com corrida"', alce.modos[0].extra === '1d6' && cm.modos[0].dado === '2d8' && cm.modos[0].mod === 2);
const mac = T.fera('Ape').ataques.find(x => x.dist); ok('1g. pedra do macaco: à distância, 7,5/15 m', !!mac && JOGADA.alcArma(mac).n === 5 && JOGADA.alcArma(mac).l === 10, mac && mac.nome);

/* 2. formas conhecidas */
const el = T.elegiveis(a()); ok('2a. nível 2: só ND até 1/4 e sem voo', el.length > 10 && el.every(f => f.nd <= .25 && !f.voa) && !el.some(f => f.en === 'Hawk' || f.en === 'Black Bear'), el.length);
await abre(); ok('2b. quadro na ficha, vazio, com as sugeridas', !!$('[data-forma]') && !!$('[data-act="forma-sug"]') && /0 de 4/.test($('[data-forma]').textContent));
$('[data-act="forma-sug"]').click(); await w(300);
ok('2c. sugeridas: rato, cavalo, aranha e lobo', T.conhecidas(a()).map(f => f.en).sort().join() === 'Rat,Riding Horse,Spider,Wolf');
await FORMA.aprender(a(), ['Boar']); ok('2d. passou do limite: não entra a quinta', T.conhecidas(a()).length === 4);
await FORMA.esquecer(a(), 'Spider'); await FORMA.aprender(a(), ['Black Bear']); ok('2e. ND alto demais não entra', T.conhecidas(a()).length === 3);
await FORMA.aprender(a(), ['Boar']); ok('2f. troca por uma que serve', T.conhecidas(a()).some(f => f.en === 'Boar'));

/* 3. virar lobo */
const antes = D(), ve0 = visaoEscuro(id), max0 = antes.max, tok0 = TK.lista().find(t => t.cid === id);
await changeEstado(a(), e => { e.dano = 5; }); await abre();
$('[data-act="forma-virar"][data-en="Wolf"]').click(); await w(400);
const d = D();
ok('3a. vira na hora, gasta 1 uso, sem pedido', E().forma.on && E().recursos.forma === 1 && !Object.values((S.reqDocs[S.myId] || {}).items || {}).some(i => i.status === 'pendente' && i.charId === id));
ok('3b. PV e máximo não mudam (nem com o Amuleto da Saúde); 2 temporários', d.max === max0 && E().dano === 5 && E().temp === 2, max0 + '→' + d.max);
ok('3c. Força, Destreza e Constituição do lobo; mentais do druida', d.atr.FOR === 14 && d.atr.DES === 15 && d.atr.CON === 12 && d.atr.SAB === 16);
ok('3d. CA 12 (sem armadura, escudo) e 12 m', d.ac === 12 && d.desl === 40 && antes.ac !== 12, antes.ac + '→' + d.ac);
ok('3e. só a Mordida: +4, 1d6+2 perfurante', d.ataques.length === 1 && d.ataques[0].nome === 'Mordida' && d.ataques[0].atk === 4 && d.ataques[0].mod === 2);
const sk = k => d.skills.find(s => s.k === k).v;
ok('3f. perícias: o maior valor (Percepção +5, Furtividade +4, Natureza do druida)', sk('percepcao') === 5 && sk('furtividade') === 4 && sk('natureza') === antes.skills.find(s => s.k === 'natureza').v && d.passiva === 15);
ok('3g. resistência de Sabedoria continua com proficiência', d.saves.find(s => s.a === 'SAB').v === antes.saves.find(s => s.a === 'SAB').v);
ok('3h. visão no escuro do lobo (18 m), não a do anão', visaoEscuro(id) === 18 && ve0 !== 18, ve0 + '→' + visaoEscuro(id));
ok('3i. sem a resistência a veneno do anão', !pjResist(id).includes('veneno'), pjResist(id).join());
await abre(); ok('3j. a ficha mostra a forma e o ataque', /Agora é Lobo/.test(app()) && /Mordida/.test(app()) && !/1d6 ?.{0,3} concussão/.test(app()) && $$('.ef-chip').some(x => /Forma de Lobo/.test(x.textContent)));
ok('3k. Conjurar desligado, com o motivo', $$('.conj-b').every(b => b.disabled) && /não dá para conjurar/.test(app()));
MESA_CJ.abrir(a(), 'Curar Ferimentos'); await w(100); ok('3l. nem por outro caminho', !S.conj);
const r = rolExec(a(), {atk:d.ataques[0].id}); ok('3m. rola a mordida', r.danoTipo === 'perfurante' && r.bonus === 4 && r.danoN >= 3, r.extra);
ok('3n. a ficha impressa sai com os números do personagem', derive({...a(), _semFuria:true}).ac === antes.ac);
ok('3o. sem usos sobrando para o descanso devolver errado: resta 1', /1 de 2 usos/.test($('[data-forma]').textContent));

/* 4. token e ataques por ação */
ok('4a. token: figura do lobo, um quadrado', (t => t && t.forma === 'Lobo' && t.tam === 1 && (t.img || t.ico))(TK.lista().find(t => t.cid === id)));
await FORMA.virar(a(), 'Riding Horse'); await w(300);
const tc = TK.lista().find(t => t.cid === id); ok('4b. troca direto para o cavalo: 2 usos, token de 2 quadrados dentro da sala', E().forma.en === 'Riding Horse' && E().recursos.forma === 2 && tc.tam === 2 && tc.x >= 2 && tc.y >= 1 && tc.x + 1 <= 12 && tc.y + 1 <= 5, JSON.stringify([tc.x, tc.y]));
ok('4c. deslocamento no mapa: 12 quadrados', MESA_API.desloc(id) === 12);
ok('4d. acabaram os usos: não vira', !(await FORMA.virar(a(), 'Wolf')) && E().forma.en === 'Riding Horse');
await abre(); $('[data-act="forma-fim"]').click(); await w(300);
ok('4e. voltar: números e token de antes; PV temporários ficam', !E().forma.on && D().ac === antes.ac && D().ataques.some(x => x.id === 'w1') && TK.lista().find(t => t.cid === id).tam === tok0.tam && E().temp === 2 && !!$('.conj-b:not([disabled])'));

/* 5. tempo, descanso e queda */
await zera(); await FORMA.virar(a(), 'Wolf'); await changeEstado(a(), e => FORMA.descanso(e, false)); ok('5a. nível 2: 1 hora; um descanso curto acaba com a forma', !E().forma.on);
await muda({nivel:6}); await zera(); await FORMA.virar(a(), 'Wolf'); await changeEstado(a(), e => FORMA.descanso(e, false)); ok('5b. nível 6: 3 horas; o curto só conta 1', E().forma.on && E().forma.min === 60);
await verComo('Mestre'); FORMA.tempo(60); await w(300); ok('5c. o mestre passa 1 hora: continua', E().forma.on && E().forma.min === 120);
FORMA.tempo(60); await w(300); render(true); await w(400); ok('5d. passa mais 1: volta ao normal', !E().forma.on && E().forma.fim === 'o tempo acabou', E().forma.fim);
await zera(); await FORMA.virar(a(), 'Wolf'); await aplicarPv(a(), 'dano', 6); ok('5e. o dano come primeiro os temporários', E().temp === 0 && E().dano === 0 && E().forma.on);
await aplicarPv(a(), 'dano', pvAtual(a())); await w(500); ok('5f. a 0 PV, volta ao normal', !E().forma.on && derive(a()).ac === antes.ac, E().forma.fim);
await zera(); await changeEstado(a(), e => FORMA.descanso(e, true));

/* 6. combate: ação bônus e ataques por ação */
await muda({nivel:8}); await zera(); await FORMA.aprender(a(), ['Brown Bear', 'Eagle']); ok('6a. nível 8: ND 1 e voo entram', T.conhecidas(a()).length === 6);
cmbIniciar(mid, [{charId:id, nome:a().nome, bonus:0}, {charId:outro.id, nome:outro.nome, bonus:0}], [{nome:'Ogro', bonus:0}], {}); await w(200);
[[id, 20], [outro.id, 15]].forEach(([c, t]) => registrarRolagem({charId:c, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true));
const vez = async (v, rod) => { const x = P(CMB.docs[mid]); x.mons.forEach(m => { m.total = 1; }); x.vez = v; x.rodada = rod; cmbSalvar(mid, x); await w(250); };
await vez('pj:' + id, 1); await verComo('Jogador'); await abre();
ok('6b. "O que fazer agora" oferece a forma', !!$('.agora li[data-k="forma"]'));
await FORMA.virar(a(), 'Brown Bear'); await w(200); const Tn = JOGADA.acoes.turno(a());
ok('6c. gastou a ação bônus; urso ataca 2 vezes por ação', Tn.bonus === 1 && Tn.n === 2, JSON.stringify(Tn));
ok('6d. voltar no mesmo turno também gasta a ação bônus: não dá', !(await FORMA.voltar(a(), '', {gasta:true})) && E().forma.on);
await verComo('Mestre'); ok('6e. o mestre vê o chip e pode encerrar', FORMA.virtuais().some(x => x.alvo.id === id) && await FORMA.voltar(a(), 'o mestre encerrou'));
cmbEncerrar(mid); await w(200);

/* 7. Círculo da Lua */
await muda({nivel:9, subclasse:'Círculo da Lua'}); await zera(); ok('7a. ND até 3 no nível 9', T.limite(a()).nd === 3);
await FORMA.virar(a(), 'Wolf'); const L = D(); ok('7b. CA 13 + Sabedoria e 27 temporários', L.ac === 16 && E().temp === 27, L.ac + ' ' + E().temp);
{ const s6 = L.saves.find(s => s.a === 'CON'), c6 = derive({...efetiva(a()), nivel:5}).saves.find(s => s.a === 'CON'); ok('7b2. nível 6+: soma Sabedoria na salvaguarda de Constituição', s6.v === c6.v + L.m.SAB && /Formas do Círculo/.test(s6.nota), s6.v + ' contra ' + c6.v); }
ok('7c. conjura só as magias do círculo', !naoConjura(a(), 'Curar Ferimentos') && !!naoConjura(a(), 'Bom Fruto') && !!naoConjura(a()));
await muda({nivel:18}); ok('7d. nível 18: conjura qualquer uma', !naoConjura(a(), 'Bom Fruto'));

/* 8. outro personagem não é afetado; mudar de classe encerra */
await muda({classe:'mago', subclasse:'', nivel:9}); render(true); await w(500); ok('8a. mudou de classe: a forma acaba e o quadro some', !E().forma.on && !FORMA.painel(a()));
} catch (e) { ok('ERRO', false, e.stack || e.message); }
return R;
