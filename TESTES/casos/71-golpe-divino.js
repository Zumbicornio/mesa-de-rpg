/* Golpe Divino (mesa-golpe.js), pedido de 20/12: logo depois do acerto corpo a corpo do paladino, um aviso com o círculo; usar gasta a ação
   bônus e o espaço (ou o uso grátis do Golpe do Paladino), rola 2d8 radiante (+1d8 por círculo, dados dobrados no crítico) e o mestre soma no
   🎯 do ataque, com +1d8 contra Corruptor ou Morto-vivo. Se o dano do ataque já foi aplicado, o Golpe Divino tem o seu próprio 🎯.
   Mapa como o do caso 69: esqueletos (Morto-vivo). */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste;
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const limpo = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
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
const mid = MAS.ctx().mid, js = S.chars.filter(c => !isMasterId(c.ownerId)), idA = js[0].id, idB = js.find(c => c.id !== idA).id, A = () => S.chars.find(c => c.id === idA), B = () => S.chars.find(c => c.id === idB);
if (!TK.monstrosPv(mid).length){ await clica('[data-act="sel"][data-i="1"]'); await clica('[data-act="tok-enc"]', 500); }
const E = TK.monstrosPv(mid).sort((a, b) => a.nome.localeCompare(b.nome));
ok('0. três esqueletos e os dois personagens no mapa', E.length === 3 && TK.lista().filter(t => t.pj).length === 2);
if (E.length < 3) return R;
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid]; if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()}; else if (D.mon[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y, vis:true}); else if (d === 'pub') D.mon[k.slice(4)] = {...P(s.mest[mid].mon[k.slice(4)]), x, y, vis:true}; });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
const [e1, e2, e3] = E.map(x => 'mon:' + x.id);
await poe('pj:' + idA, 10, 2); await poe('pj:' + idB, 10, 7); await poe(e1, 11, 2); await poe(e2, 10, 3); await poe(e3, 28, 2);
const W_ = (id, nome, base, o) => ({id, nome, base, dado:'1d8', dano:'cortante', dist:false, cat:'m', bonus:0, props:['versátil'], alc:'', ...o});
await store.saveCharacter({...P(A()), classe:'paladino', nivel:3, subclasse:'', armas:[W_('ls', 'Espada Longa', 'espada longa')], talentos:[], maestrias:[],
  magias:[{id:'gd', nome:'Golpe Divino', circ:1, prep:true, obs:''}, {id:'bx', nome:'Bruxaria', circ:1, prep:true, obs:''}]});
await store.saveCharacter({...P(B()), classe:'guerreiro', nivel:3, subclasse:'', armas:[W_('lb', 'Espada Longa', 'espada longa')], talentos:[], maestrias:[], magias:[]}); await w(200);
await changeEstado(A(), e => { e.espacos = [0, 0, 0, 0, 0, 0, 0, 0, 0]; e.recursos = {}; e.dano = 0; }); await changeEstado(B(), e => { e.dano = 0; }); await w(100);
cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(300);
[[idA, 20], [idB, 15]].forEach(([c, t]) => registrarRolagem({charId:c, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true)); await w(200);
const vez = async (v, novo) => { const d = P(CMB.docs[mid]); d.vez = v; d.rodada = (d.rodada || 1) + (novo ? 1 : 0); cmbSalvar(mid, d); await w(200); };
const GD = MESA_API.golpe, AC = JOGADA.acoes;
ok('1. Golpe do Paladino: 1 uso sem espaço na ficha do paladino de nível 3 (e nenhum no guerreiro)', classRes(A()).some(r => r.k === 'golpe' && r.total === 1) && !classRes(B()).some(r => r.k === 'golpe'));

/* ---- 1. ataque com pedido: acerta, o paladino usa o Golpe Divino de 1º círculo, o mestre aplica tudo junto ---- */
await vez('pj:' + idA);
await jogador(); S.charId = idA; render(true); await w(300);
{ const t = {tid:e1, nome:'Esqueleto', dist:1, ks:[]}, L = (AC.opcoes(A(), t, false).G.mag || []).map(o => o.nome);
  ok('2. o Golpe Divino não aparece antes do ataque nas opções contra o alvo (a Bruxaria, sim)', !L.some(n => /Golpe Divino/.test(n)) && L.some(n => /Bruxaria/.test(n)), L.join(', ')); }
JOGADA.iniciar(A(), {tipo:'arma', ref:'ls', forma:'', sel:{[e1]:1}}); await w(200); await JT.enviar(); await w(400);
await mestre();
{ const p = JT.pendentes().find(x => x.charId === idA && x.tipo === 'arma'); if (p) await comDado(14, async () => { await JOGADA.aprovar(p.id); }); await w(400); }
const r1 = S.rolls.find(x => x.charId === idA && x.tipo === 'ataque' && x.alvo && x.alvo.tid === e1);
ok('3. o ataque corpo a corpo aprovado acerta e vem marcado como corpo a corpo', r1 && r1.acertou === true && r1.cac === 1, r1 && JSON.stringify({a:r1.acertou, c:r1.cac, t:r1.total}));
ok('4. o mestre não vê o aviso do Golpe Divino', !$('[data-golpe="usar"]'));
await jogador(); S.charId = idA; render(true); await w(300);
{ const b = $('[data-golpe="usar"]'), sel = r1 && document.getElementById('golpe-c-' + r1.id), ops = sel ? [...sel.options].map(o => o.value) : [];
  ok('5. o jogador vê o aviso "Golpe Divino" com o uso grátis e o espaço de 1º círculo', !!b && /Golpe Divino/.test(limpo(b.closest('.cmb-alerta').innerHTML)) && ops[0] === 'gratis' && ops.includes('1'), ops.join(','));
  if (sel) sel.value = '1'; if (b) await comDado(3, async () => { b.click(); await w(500); }); }
const s1 = S.rolls.find(x => r1 && x.golpe === r1.id);
ok('6. Golpe Divino rolado: 2d8 radiante (4 + 4) e o +1d8 guardado para Corruptor ou Morto-vivo', s1 && s1.danoN === 8 && s1.danoTipo === 'radiante' && s1.mais.n === 4 && s1.alvo.tid === e1, s1 && s1.extra);
ok('7. gastou o espaço de 1º círculo e a ação bônus; o uso grátis ficou', est(A()).espacos[0] === 1 && !(+(est(A()).recursos || {}).golpe) && AC.bonusLivre(A()).ok === false, JSON.stringify({e:est(A()).espacos[0], r:est(A()).recursos, b:AC.bonusLivre(A())}));
ok('8. o aviso some depois de usar', !$('[data-golpe="usar"]'));
await mestre();
{ const bs = DANO.botao(s1), br = DANO.botao(r1);
  ok('9. no histórico do mestre, o Golpe Divino "entra no 🎯 do ataque"', /entra no 🎯 do ataque/.test(bs), limpo(bs));
  ok('10. o 🎯 do ataque soma: dano da arma + 8 + 4 (esqueleto é Morto-vivo)', new RegExp('Aplicar −' + (r1.danoN + 12) + ' em').test(br) && /Golpe Divino \+12 radiante/.test(br) && /Morto-vivo/.test(br), limpo(br));
  const pv0 = TK.monstrosPv(mid).find(t => 'mon:' + t.id === e1).pv;
  DANO.aplicar(r1.id, e1.slice(4), mid); await w(300);
  const pv1 = TK.monstrosPv(mid).find(t => 'mon:' + t.id === e1).pv;
  ok('11. aplicar desconta o ataque e o Golpe Divino juntos', pv0 - pv1 === Math.min(pv0, r1.danoN + 12), `PV ${pv0} → ${pv1}, arma ${r1.danoN}`);
  ok('12. o Golpe Divino fica "somado ao ataque", sem 🎯 próprio', /somado ao ataque/.test(DANO.botao(s1)) && !/data-dn/.test(DANO.botao(s1)), limpo(DANO.botao(s1))); }

/* ---- 2. próxima rodada: crítico, o mestre aplica o ataque antes; o paladino usa o grátis e ele ganha o próprio 🎯 ---- */
await vez('pj:' + idB); await vez('pj:' + idA, true);
await jogador(); S.charId = idA; render(true); await w(300);
JOGADA.iniciar(A(), {tipo:'arma', ref:'ls', forma:'', sel:{[e2]:1}}); await w(200); await JT.enviar(); await w(400);
await mestre();
{ const p = JT.pendentes().find(x => x.charId === idA && x.tipo === 'arma'); if (p) await comDado(19, async () => { await JOGADA.aprovar(p.id); }); await w(400); }
const r2 = S.rolls.find(x => x.charId === idA && x.tipo === 'ataque' && x.alvo && x.alvo.tid === e2 && !x.golpe);
ok('13. segundo ataque: crítico no outro esqueleto', r2 && r2.nat === 20 && r2.acertou, r2 && r2.extra);
DANO.aplicar(r2.id, e2.slice(4), mid); await w(300);
await jogador(); S.charId = idA; render(true); await w(300);
{ const b = $('[data-golpe="usar"]'); ok('14. nova rodada: o aviso volta (ação bônus livre de novo)', !!b && /crítico/.test(limpo(b.closest('.cmb-alerta').innerHTML)));
  if (b) await comDado(3, async () => { b.click(); await w(500); }); }
const s2 = S.rolls.find(x => r2 && x.golpe === r2.id);
ok('15. no crítico os dados dobram: 2d8 ×2 = 4 dados (16) e +1d8 ×2 (8)', s2 && s2.dados.length === 4 && s2.danoN === 16 && s2.mais.n === 8 && s2.mais.dados.length === 2, s2 && s2.extra);
ok('16. o uso grátis foi gasto; o espaço não', +(est(A()).recursos || {}).golpe === 1 && est(A()).espacos[0] === 1, JSON.stringify(est(A()).recursos));
{ const G2 = GD.opcoes(A()); ok('17. com o grátis usado, só sobram os espaços', G2.length && !G2.some(o => o.v === 'gratis'), G2.map(o => o.v).join(',')); }
await mestre();
{ const bs = DANO.botao(s2); ok('18. ataque já aplicado: o Golpe Divino tem o próprio 🎯 com o +1d8 do Morto-vivo (−24)', /Aplicar −24 em/.test(bs), limpo(bs));
  const pv0 = TK.monstrosPv(mid).find(t => 'mon:' + t.id === e2).pv; DANO.aplicar(s2.id, e2.slice(4), mid); await w(300);
  const pv1 = TK.monstrosPv(mid).find(t => 'mon:' + t.id === e2).pv; ok('19. aplicar o Golpe Divino à parte desconta o PV', pv0 - pv1 === Math.min(pv0, 24), `PV ${pv0} → ${pv1}`); }

/* ---- 3. quem não pode ---- */
ok('20. ataque à distância (sem corpo a corpo) não serve', !GD.serve({tipo:'ataque', charId:idA, acertou:true, nat:15}, A()) && GD.serve({tipo:'ataque', charId:idA, acertou:true, nat:15, cac:1}, A()));
ok('21. ataque que errou ou 1 natural não serve', !GD.serve({tipo:'ataque', charId:idA, acertou:false, nat:5, cac:1}, A()) && !GD.serve({tipo:'ataque', charId:idA, nat:1, cac:1}, A()));
await jogador(); S.charId = idB; render(true); await w(200);
{ const r = await comDado(14, () => rolExec(B(), {atk:'lb'}, {modo:''})); render(true); await w(300);
  ok('22. o guerreiro acerta corpo a corpo e não ganha aviso de Golpe Divino', r && r.cac === 1 && !$(`[data-golpe="usar"][data-rid="${r.id}"]`)); }
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 600) : String(e)); }
return R;
