/* Munição no ataque (pedido de 25/12): arco e besta escolhem a munição do inventário e gastam 1 sozinhos.
   Ficha: seletor só com a munição que serve, a última escolha fica no aparelho, "+1" soma no ataque e no dano, Matadora rola o extra, sem munição trava.
   Pedido de jogada: a munição vai no pedido, nada é gasto antes de aprovar, munição especial não passa sozinha, o desfazer devolve.
   Homebrew: munição com dano extra (outra parte do dano) e com área (Efeito em área com o alvo marcado); quadro Munição no cadastro.
   Lista de itens: Munição +1/+2/+3 e Munição Matadora com a escolha do tipo. Mapa e combate como no caso 122. */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste;
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const toast_ = () => ($('#toast') || {}).textContent || '', limpo = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); };
const mestre = async (ms = 900) => { await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(ms); };
const clica = async (s, ms = 250) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const mudar = (sel, v, ev = 'input') => { const el = $(sel); if (!el) return false; if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new Event(ev, {bubbles:true})); return true; };
const P = o => JSON.parse(JSON.stringify(o));
const comDado = async (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return await fn(); } finally { crypto.getRandomValues = g0; } };
const todosP = () => Object.values(JT.J.docs || {}).flatMap(d => Object.values((d && d.itens) || {}));
const ped = id => todosP().find(p => p.id === id);
const ultimo = cid => todosP().filter(p => p.charId === cid).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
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
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid]; if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()}; else if (D.mon[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y, vis:true}); else if (d === 'pub') D.mon[k.slice(4)] = {...P(s.mest[mid].mon[k.slice(4)]), x, y, vis:true, pv:undefined, max:undefined}; });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
const [e1, e2, e3] = E.map(x => 'mon:' + x.id);
await poe('pj:' + idA, 10, 2); await poe('pj:' + idB, 10, 7); await poe(e1, 11, 2); await poe(e2, 20, 2); await poe(e3, 20, 3);

/* Homebrew: duas munições (dano extra no alvo; explosão em área) */
const L0 = JSON.parse(localStorage.getItem('mesa-homebrew-demo')); Object.keys(L0).forEach(k => { L0[k] = {...L0[k], id:k}; });
MAS.hb.aplicar({...L0,
  'i-flecha-brasa':{id:'i-flecha-brasa', tipo:'item', nome:'Flecha de Brasa', raridade:'incomum', linhas:['Brasa. A ponta queima.'], tesouro:false, usos:0, fonte:{nome:'x'}, municao:{tipo:'flecha', bonus:0, dano:'1d4', dt:'fogo'}},
  'i-flecha-exp':{id:'i-flecha-exp', tipo:'item', nome:'Flecha Explosiva', raridade:'rara', linhas:['Explode ao acertar.'], tesouro:false, usos:0, fonte:{nome:'x'}, municao:{tipo:'flecha', bonus:1, dano:'2d6', dt:'fogo', area:{f:'esfera', t:3, ab:'DES', cd:13, metade:true}}}}); await w(200);
ok('0b. o catálogo do Homebrew leva a munição validada', HB_ITEMF['Flecha Explosiva'] && HB_ITEMF['Flecha Explosiva'].mun && HB_ITEMF['Flecha Explosiva'].mun.area.cd === 13 && HB_ITEMF['Flecha de Brasa'].mun.dano === '1d4' && !HB_ITEMF['Flecha de Brasa'].mun.area, JSON.stringify(HB_ITEMF['Flecha Explosiva'] && HB_ITEMF['Flecha Explosiva'].mun));

const W_ = (id, nome, base, o) => ({id, nome, base, dado:'1d6', dano:'perfurante', dist:false, cat:'s', bonus:0, props:[], alc:'', ...o});
const INV = [{nome:'Flechas', qtd:3, obs:'', municao:true}, {nome:'Flechas +1', qtd:2, obs:'', municao:true}, {nome:'Virotes', qtd:5, obs:'', municao:true}, {nome:'Flechas Matadoras', qtd:1, obs:'', municao:true},
  {nome:'Flecha de Brasa', qtd:2, obs:'', hb:'i-flecha-brasa'}, {nome:'Flecha Explosiva', qtd:2, obs:'', hb:'i-flecha-exp'}];
await store.saveCharacter({...P(A()), armas:[W_('aa', 'Adaga', 'adaga', {dado:'1d4', props:['acuidade', 'leve', 'arremesso'], alc:'20/60'}), W_('ac', 'Arco curto', 'arco_curto', {dist:true, props:['munição', 'duas mãos'], alc:'80/320'})], inventario:INV, talentos:[], maestrias:[], magias:[]}); await w(200);
await changeEstado(A(), e => { e.municao = {}; }); await w(150);
const at = id => derive(efetiva(A())).ataques.find(x => x.id === id);
const gastas = () => P(est(A()).municao || {});
localStorage.removeItem('qg-mun:' + idA + ':ac');

/* 1. ficha */
ok('1a. o arco usa munição (flechas) e a adaga não', at('ac').usaMun === true && at('ac').munK === 'flecha' && !at('aa').usaMun);
{ const L = munOpcoes(A(), at('ac')).map(o => o.it.nome);
  ok('1b. só a munição que serve no arco (sem os virotes), as do Homebrew incluídas sem a marca de munição', L.length === 5 && !L.includes('Virotes') && L.includes('Flecha Explosiva') && isAmmo(INV[5]), L.join(', ')); }
await mestre(500); abrirFicha(idA); await w(300);
{ const s = $('[data-munsel][data-w="ac"]'), ops = s ? [...s.options].map(o => o.textContent) : [];
  ok('1c. a ficha mostra a escolha da munição com quantas restam e o efeito', ops.length === 5 && ops[0] === 'Flechas (3)' && ops.some(t => /^Flechas \+1 \(2\) · \+1 no ataque e no dano$/.test(t)) && ops.some(t => /Flecha Explosiva \(2\).*em área \(esfera de 3 m de raio, Destreza CD 13/.test(t)), ops.join(' | '));
  ok('1d. o padrão é a comum', munDe(A(), at('ac'), '').k === 'flechas'); }
const r1 = await comDado(9, async () => rolExec(A(), {atk:'ac'}, {modo:''})); await w(250);
ok('1e. rolar gasta 1 flecha comum e a rolagem diz qual foi', r1 && r1.mun && r1.mun.k === 'flechas' && gastas().flechas === 1 && /🏹 Flechas · restam 2/.test(limpo(rolLinha(r1))), JSON.stringify({mun:r1 && r1.mun, g:gastas()}));
mudar('[data-munsel][data-w="ac"]', 'flechas +1', 'change'); await w(250);
ok('1f. a escolha fica guardada neste aparelho', localStorage.getItem('qg-mun:' + idA + ':ac') === 'flechas +1' && munDe(A(), at('ac'), '').k === 'flechas +1' && ($('[data-munsel][data-w="ac"]') || {}).value === 'flechas +1');
const r2 = await comDado(9, async () => rolExec(A(), {atk:'ac'}, {modo:''})); await w(250);
ok('1g. Flechas +1: +1 no ataque e no dano, e gasta uma delas', r2 && r2.total === r1.total + 1 && r2.danoN === r1.danoN + 1 && r2.mun.k === 'flechas +1' && gastas()['flechas +1'] === 1 && /\+1 no ataque e no dano/.test(r2.mun.txt), [r1 && r1.total, r2 && r2.total, r1 && r1.danoN, r2 && r2.danoN].join(' '));
await comDado(9, async () => rolExec(A(), {atk:'ac'}, {modo:''})); await w(250);
ok('1h. acabou a escolhida: o próximo usa a comum', gastas()['flechas +1'] === 2 && munDe(A(), at('ac'), '').k === 'flechas');
const r3 = await comDado(9, async () => rolExec(A(), {atk:'ac'}, {modo:''}, {})); await w(100);
const r4 = await comDado(9, async () => rolExec(A(), {atk:'ac'}, {modo:'', mun:'flecha de brasa'})); await w(250);
ok('1i. munição do Homebrew com dano extra: outra parte do dano, do tipo dela', r4 && r4.danoPartes && r4.danoPartes.length === 2 && r4.danoPartes[1].tipo === 'fogo' && r4.danoN === r1.danoN + r4.danoPartes[1].n && /🏹 1d4/.test(r4.extra), JSON.stringify(r4 && r4.danoPartes));
const r5 = await comDado(9, async () => rolExec(A(), {atk:'ac'}, {modo:'', mun:'flechas matadoras'})); await w(250);
ok('1j. Munição Matadora: rola os 6d10 e lembra a resistência de Constituição CD 17', r5 && /Constituição CD 17 ou \+60 de energia/.test(r5.mun.mata || '') && /Matadora/.test(limpo(rolLinha(r5))), r5 && r5.mun.mata);
/* tudo gasto: trava */
await changeEstado(A(), e => { e.municao = {flechas:3, 'flechas +1':2, 'flechas matadoras':1, 'flecha de brasa':2, 'flecha explosiva':2}; }); await w(250); render(true); await w(200);
const n0 = rolFeed().length, r6 = rolExec(A(), {atk:'ac'}, {modo:''}); await w(200);
const bt = $('[data-act="atk"][data-id="ac"]');
ok('1k. sem flechas: não rola, avisa e o botão do arco fica travado (a adaga continua)', r6 === null && rolFeed().length === n0 && /Sem flechas para Arco curto/.test(toast_()) && bt && bt.disabled && !$('[data-act="atk"][data-id="aa"]').disabled && /Sem flechas/.test(($('.mun-falta') || {}).textContent || ''), toast_());
ok('1l. "O que fazer agora" continua avisando', semMunicao(A()).some(x => x.nome === 'Flechas'));
await changeEstado(A(), e => { e.municao = {}; }); await w(200);

/* 2. pedido de jogada (aprovação ligada: o mestre aprova tudo) */
cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(300);
[[idA, 20], [idB, 15]].forEach(([c, t]) => registrarRolagem({charId:c, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true)); await w(200);
const vez = async (v, novo) => { const d = P(CMB.docs[mid]); d.vez = v; d.rodada = (d.rodada || 1) + (novo ? 1 : 0); cmbSalvar(mid, d); await w(200); };
await vez('pj:' + idA, true);
const pede = async (o, alvo) => { await jogador(); JT.J.q = null; JT.J.menu = null; S.charId = idA; JOGADA.iniciar(A(), o); await w(250);
  if (alvo) JT.tocar(alvo, 0); await w(80); if (JT.J.q) await JT.enviar(); await w(250); return ultimo(idA); };
await jogador(); S.charId = idA; JT.J.q = null; JT.J.menu = {charId:idA, tid:e2, aba:'atk'}; render(true); await w(300);
{ const b = $$('.aco-b').find(x => x.querySelector('b').textContent.trim() === 'Arco curto'), t = b ? limpo(b.innerHTML) : '';
  ok('2a. painel do alvo: o arco mostra a munição que vai usar (a última usada neste aparelho)', /🏹 Flechas Matadoras \(1\)/.test(t), t); }
JT.J.menu = null; JOGADA.iniciar(A(), {tipo:'arma', ref:'ac'}); await w(300);
{ const s = $('[data-jogmun]');
  ok('2b. no pedido dá para trocar a munição', s && s.options.length === 5, s ? [...s.options].map(o => o.value).join(',') : 'sem seletor');
  if (s){ s.value = 'flechas +1'; s.dispatchEvent(new Event('change', {bubbles:true})); await w(250); } }
ok('2c. a linha do pedido mostra a escolhida', /🏹 Flechas \+1 \(2\)/.test(($('.jog-p') || {}).textContent || ''), limpo(($('.jog-p') || {}).innerHTML).slice(0, 160));
JT.tocar(e2, 0); await w(80); await JT.enviar(); await w(250);
let p = ultimo(idA);
ok('2d. o pedido leva a munição (especial) e nada foi gasto ainda', p && p.mun === 'flechas +1' && p.munEsp === true && /🏹 Flechas \+1/.test(p.det) && !gastas()['flechas +1'], JSON.stringify(p && {mun:p.mun, esp:p.munEsp, det:p.det}));
await mestre();
ok('2e. o mestre vê a munição no pedido', /Flechas \+1/.test(($('.jog-c') || {}).textContent || ''));
let rs = await comDado(9, () => JOGADA.aprovar(p.id)); await w(300);
ok('2f. ao aprovar: gasta a escolhida e a rolagem leva o bônus', rs && rs[0] && rs[0].mun && rs[0].mun.k === 'flechas +1' && gastas()['flechas +1'] === 1 && rs[0].total === r2.total, JSON.stringify({g:gastas(), t:rs && rs[0] && rs[0].total}));
/* a escolhida acaba antes de o mestre aprovar (turno novo: a ação já foi usada) */
await vez('pj:' + idA, true);
p = await pede({tipo:'arma', ref:'ac', mun:'flechas +1'}, e2);
await changeEstado(A(), e => { e.municao = {...(e.municao || {}), 'flechas +1':2}; }); await w(200);
await mestre();
rs = await JOGADA.aprovar(p.id); await w(250);
ok('2g. acabou antes de aprovar: não rola e o mestre sabe por quê', rs === null && ped(p.id).status === 'pendente' && /Acabou: Flechas \+1/.test(toast_()), toast_());

/* 3. aprovação sozinha: a comum passa, a especial espera; o desfazer devolve a flecha */
await JT.salvarCfg({modo:'personalizado', aparelho:{id:JT.meuAparelho(), nome:'Computador', at:Date.now()}}); await w(200);
await vez('pj:' + idA, true);
await changeEstado(A(), e => { e.municao = {}; }); await w(200);
localStorage.setItem('qg-mun:' + idA + ':ac', 'flechas');
p = await pede({tipo:'arma', ref:'ac'}, e2);
await comDado(9, () => mestre(1300));
const pa = ped(p.id);
ok('3a. flecha comum: aprovada sozinha e gasta', pa && pa.status === 'feito' && pa.sozinho === true && !pa.munEsp && gastas().flechas === 1, JSON.stringify({st:pa && pa.status, g:gastas()}));
await clica(`[data-jog="desfazer"][data-id="${p.id}"]`, 800);
ok('3b. o desfazer devolve a flecha', ped(p.id).status === 'desfeito' && !gastas().flechas && /munição devolvida: Flechas/.test(toast_()), toast_() + ' ' + JSON.stringify(gastas()));
p = await pede({tipo:'arma', ref:'ac', mun:'flechas +1'}, e2);
await mestre(1300);
ok('3c. munição especial espera o mestre', ped(p.id).status === 'pendente' && !!$('.jog-c'), ped(p.id).status);
await JT.salvarCfg({modo:'tudo'}); await w(200);

/* 4. munição com área (Homebrew): acertou, abre o Efeito em área com o alvo marcado e a área centrada nele */
await vez('pj:' + idA, true);
p = await pede({tipo:'arma', ref:'ac', mun:'flecha explosiva'}, e2);
await mestre();
const n1 = rolFeed().length;
rs = await comDado(19, () => JOGADA.aprovar(p.id)); await w(400);
{ const ef = rolFeed().find(r => r.tipo === 'efeito' && r.area && /Flecha Explosiva/.test(r.rot || '')), A0 = DANO.teste.D.area[mid] || {};
  ok('4a. a explosão vira um efeito em área: Destreza CD 13, 2d6 de fogo, sem somar no dano do alvo', rs && rs[0].acertou === true && ef && ef.area.ab === 'DES' && ef.area.cd === 13 && ef.area.tipo === 'fogo' && ef.area.metade === true && !(rs[0].danoPartes || []).some(x => x.tipo === 'fogo'), JSON.stringify(ef && ef.area));
  ok('4b. com o alvo marcado e a área centrada nele (o outro esqueleto ao lado também entra)', ef && (ef.alvos || []).includes(e2) && ef.forma && ef.forma.x === 21 && ef.forma.y === 3 && A0.sel && A0.sel[e2] && A0.sel[e3] && !A0.sel[e1], JSON.stringify({f:ef && ef.forma, sel:A0.sel}));
  ok('4c. o +1 da flecha entrou no ataque e a flecha foi gasta', rs[0].mun.k === 'flecha explosiva' && gastas()['flecha explosiva'] === 1 && /explode/.test(limpo(rolLinha(ef))), JSON.stringify(gastas())); }
await vez('pj:' + idA, true);
p = await pede({tipo:'arma', ref:'ac', mun:'flecha explosiva'}, e2);
await mestre();
const n2 = rolFeed().filter(r => r.tipo === 'efeito' && r.area).length;
rs = await comDado(0, () => JOGADA.aprovar(p.id)); await w(300);
ok('4d. errou: não explode, mas a flecha foi gasta', rs && rs[0].acertou === false && rolFeed().filter(r => r.tipo === 'efeito' && r.area).length === n2 && gastas()['flecha explosiva'] === 2);

/* 5. lista de itens: munição mágica com a escolha do tipo */
{ const g = itemCatalogo().find(x => x.nome === 'Munição'), ks = g ? g.itens.map(i => i.k) : [];
  ok('5a. a lista tem Munição +1, +2, +3 e Matadora', ['mn:1', 'mn:2', 'mn:3', 'mm'].every(k => ks.includes(k)), ks.join(','));
  const p1 = {cat:'mn:2', base:'Virotes', qtd:'10'}; resolveCat(p1); const p2 = {cat:'mm', base:'Virotes', qtd:'1'}; resolveCat(p2);
  let erro = ''; try { resolveCat({cat:'mn:1', qtd:'1'}); } catch (e){ erro = e.message; }
  ok('5b. escolhe o tipo: "Virotes +2" e "Virotes Matadores", marcados como munição; sem o tipo, pede', p1.nome === 'Virotes +2' && p1.municao === 'on' && !p1.base && p2.nome === 'Virotes Matadores' && /tipo de munição/.test(erro), [p1.nome, p2.nome, erro].join(' | '));
  ok('5c. os efeitos saem do nome', munEf({nome:'Virotes +2'}).bonus === 2 && munEf({nome:'Virotes Matadores'}).mata === true && munEf({nome:'Flechas'}) === null && munServe(MUN_TIPO[1], {nome:'Virotes +2'}) && !munServe(MUN_TIPO[0], {nome:'Virotes +2'})); }

/* 6. cadastro no Homebrew: quadro Munição */
MESA_API.irAba('homebrew'); await w(300);
await clica('[data-act="hb-editar"][data-id="i-pocao-cd34"]', 400);
mudar('[data-hbc="rev.mun.on"]', true, 'change'); await w(200);
ok('6a. marcar "É munição" mostra tipo, bônus, dano extra e tipo do dano', ['mun.tipo', 'mun.bonus', 'mun.dano', 'mun.dt'].every(k => !!$(`[data-hbf="${k}"]`)));
mudar('[data-hbc="rev.mun.area"]', true, 'change'); await w(200);
ok('6b. marcar "em área" mostra forma, raio, resistência e CD', ['mun.af', 'mun.at', 'mun.ab', 'mun.cd'].every(k => !!$(`[data-hbf="${k}"]`)) && !!$('[data-hbc="rev.mun.metade"]'));
await clica('[data-act="hb-salvar"]', 600);
ok('6c. área sem dano extra não salva', /escreva o dano extra da explosão/i.test(document.body.innerText));
mudar('[data-hbf="mun.dano"]', '2d6'); mudar('[data-hbf="mun.dt"]', 'trovejante', 'change'); mudar('[data-hbf="mun.tipo"]', 'virote', 'change'); mudar('[data-hbf="mun.bonus"]', '1', 'change');
mudar('[data-hbf="mun.at"]', '4,5'); mudar('[data-hbf="mun.ab"]', 'CON', 'change'); mudar('[data-hbf="mun.cd"]', '15');
await clica('[data-act="hb-salvar"]', 1200);
const doc = JSON.parse(localStorage.getItem('mesa-homebrew-demo') || '{}')['i-pocao-cd34'] || {};
ok('6d. salvo no item: tipo, bônus, dano, tipo do dano e a área', doc.municao && doc.municao.tipo === 'virote' && doc.municao.bonus === 1 && doc.municao.dano === '2d6' && doc.municao.dt === 'trovejante' && doc.municao.area && doc.municao.area.t === 4.5 && doc.municao.area.ab === 'CON' && doc.municao.area.cd === 15 && doc.municao.area.metade === true, JSON.stringify(doc.municao));
ok('6e. o catálogo da ficha já trata o item como munição de besta', HB_ITEMF['Poção de Teste Verde'] && HB_ITEMF['Poção de Teste Verde'].mun && HB_ITEMF['Poção de Teste Verde'].mun.tipo === 'virote' && isAmmo({nome:'Poção de Teste Verde', qtd:1}));
} catch (e){ R['ERRO'] = 'FALHA · ' + (e && e.stack || e); }
return R;
