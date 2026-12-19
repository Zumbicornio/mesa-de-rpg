/* Movimento dos jogadores: limite do deslocamento, caminho pelas portas, rodada fora de combate, vez no combate, Disparada, mestre sem limite.
   Mapa pequeno feito à mão: sala A (x 1–7) e sala B (x 9–18), parede em x=8 com uma porta em (8,8). */
/* o gerador e a iluminação ficam recolhidos durante a sessão de hoje: abre antes de usar os botões da luz */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };
const toast_ = () => ($('#toast') || {}).textContent || '', TK = MAS.tok;
try {
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 20, H = 10; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += y >= 1 && y <= 8 && (x >= 1 && x <= 7 || x >= 9 && x <= 18) || x === 8 && y === 8 ? '1' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:7, h:8}, {x:9, y:1, w:10, h:8}], doors:[{x:8, y:8, o:'v', t:'normal'}], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]}); delete m.planta; delete m.chanfros; delete m.escombros;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; }); d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; delete d.andares; }
render(true); await w(300);
[...document.querySelectorAll('button')].find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
$('[data-act="sessao"]').click(); await w(800);
const mid = MAS.ctx().mid, [A, B] = S.chars.filter(c => !isMasterId(c.ownerId)).sort((a, b) => (b.especie === 'elfo') - (a.especie === 'elfo')), tok = c => TK.lista().find(t => t.cid === c.id);
ok('0. mapa de teste com os dois personagens', TK.tamMapa().w === 20 && !!tok(A) && !!tok(B) && tok(A).x < 8);
const pos = (x, y) => { const cv = $('#mapa'), r = cv.getBoundingClientRect(), c = r.width / TK.tamMapa().w; return {x:r.left + (x + .5) * c, y:r.top + (y + .5) * c}; };
let info = null;
const arrasta = async (c, x, y, solta = true) => { const t = tok(c); if (!t) throw new Error('sem token ' + JSON.stringify({aba:S.aba, m:S.isMaster, map:TK.tamMapa(), id:(TK.mapaTeste()||{}).id, l:TK.lista().map(x=>x.tid+x.x+','+x.y), busca:c.id})); const a = pos(t.x, t.y), cv = $('#mapa'), pe = (n, p, al) => (al || window).dispatchEvent(new PointerEvent(n, {clientX:p.x, clientY:p.y, pointerId:1, pointerType:'mouse', bubbles:true, button:0}));
  $('#toast') && ($('#toast').textContent = ''); pe('pointerdown', a, cv); const q = pos(x, y); pe('pointermove', {x:(a.x + q.x) / 2, y:(a.y + q.y) / 2}); pe('pointermove', q); info = TK.arraste(); if (solta) pe('pointerup', q); await w(150); const n = tok(c); return n.x === x && n.y === y; };
const L = c => MESA_API.desloc(c.id), est_ = c => TK.mov().de(c.id), m = n => String(Math.round(n * 15) / 10).replace('.', ',') + ' m';

/* mestre: sem limite e não gasta */
ok('1. o mestre põe longe, sem limite', await arrasta(A, 1, 1) && await arrasta(B, 1, 3));
ok('2. mover como mestre não gasta', est_(A).gasto === 0 && est_(A).lim === L(A) && L(A) >= 6, L(A) + ' quadrados');

/* jogador, fora de combate */
await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(500); { const v = $('[data-act="foco-sair"]'); if (v) v.click(); await w(300); }
const E = () => $('#tok-mov').textContent.replace(/\s+/g, ' ');
ok('3. a linha mostra o movimento', E().includes('restam ' + m(L(A)) + ' de ' + m(L(A))) && /Ninguém se moveu/.test(E()), E());
ok('4. anda 4 quadrados (verde, régua "X de Y")', await arrasta(A, 5, 1) && info.ok && info.regua === m(4) + ' de ' + m(L(A)), info && info.regua);
ok('5. gastou 4 e falta o outro', est_(A).gasto === 4 && TK.mov().faltam.join() === B.id && /Faltam mover/.test(E()), E());
const longe = L(A) - 4 + 1; /* um a mais do que resta, para baixo */
ok('6. aceite: longe demais fica vermelho', !(await arrasta(A, 5, 1 + longe)) && !info.ok && /restam/.test(toast_()), toast_());
ok('7. diagonal custa um quadrado', await arrasta(A, 7, 3) && est_(A).gasto === 6, info.regua);
const foi = await arrasta(B, 2, 3); await w(200);
ok('8. todos se moveram: zera e avisa', foi && est_(A).gasto === 0 && est_(B).gasto === 0 && /Nova rodada de movimento/.test(toast_()), toast_());

/* parede e porta, iluminação desligada: a porta não bloqueia */
await verComo('Mestre'); entrarAba('masmorras'); render(true); await w(200); MAS.entrarSessao(); render(true); await w(400); { const b = (abreGen(), $('[data-act="luz-off"]')); if (b){ b.click(); await w(500); } } await arrasta(A, 7, 6); await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(400);
await arrasta(A, 9, 6, false); ok('9. contorna pela porta: 6 passos, não 2 (sem cortar quina)', info.ok && info.n === 6 && info.cam.some(p => p[0] === 8 && p[1] === 8), JSON.stringify(info)); window.dispatchEvent(new PointerEvent('pointercancel', {pointerId:1})); await w(100);
/* iluminação ligada com a porta fechada */
await verComo('Mestre'); entrarAba('masmorras'); render(true); await w(200); MAS.entrarSessao(); render(true); await w(400); (abreGen(), $('[data-act="luz-on"]')).click(); await w(500); await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(400);
ok('10. porta fechada: não passa', !(await arrasta(A, 9, 8)) && info.regua === 'sem caminho' && /porta fechada/.test(toast_()), toast_());
await verComo('Mestre'); entrarAba('masmorras'); render(true); await w(200); MAS.entrarSessao(); render(true); await w(400); (abreGen(), $('[data-act="luz-portas"][data-v="1"]')).click(); await w(500); await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(400);
ok('11. porta aberta: passa', await arrasta(A, 9, 8), info.regua);

/* Disparada fora de combate */
await verComo('Mestre'); entrarAba('masmorras'); render(true); await w(200); MAS.entrarSessao(); render(true); await w(400);
const sel = async c => { const p = pos(tok(c).x, tok(c).y); if (!$('.tok-sel') || !$('.tok-sel').textContent.includes(c.nome)) { $('#mapa').dispatchEvent(new PointerEvent('click', {clientX:p.x, clientY:p.y, bubbles:true, pointerType:'mouse'})); await w(250); } };
const g0 = est_(A).gasto; await w(500); await sel(A); $('[data-act="tok-disp"]').click(); await w(300);
ok('12. Disparada dobra e mantém o que já andou', est_(A).disp && est_(A).lim === 2 * L(A) && est_(A).gasto === g0 && g0 > 0);
$('[data-act="tok-mov-zerar"]').click(); await w(300); ok('13. "Nova rodada de movimento" zera tudo, inclusive a Disparada', est_(A).gasto === 0 && !est_(A).disp && TK.mov().faltam.length === 2);

/* combate */
await arrasta(A, 10, 1); await arrasta(B, 10, 4);
cmbIniciar(mid, [A, B].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(300);
await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(400);
ok('14. antes da iniciativa ninguém anda', !(await arrasta(A, 11, 1)) && /iniciativa/.test(toast_()), toast_());
[[A, 20], [B, 10]].forEach(([c, t]) => registrarRolagem({charId:c.id, nome:c.nome, rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true)); await w(200);
const prox = async () => { await verComo('Mestre'); cmbProximo(mid); await w(200); await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(400); };
await prox(); ok('15. na vez de A: A anda em partes, B espera', await arrasta(A, 12, 1) && await arrasta(A, 14, 1) && est_(A).gasto === 4 && !(await arrasta(B, 11, 4)) && /Agora é a vez de/.test(toast_()), toast_());
ok('16. até o limite', !(await arrasta(A, 14, 8)) && est_(A).gasto === 4, toast_());
await verComo('Mestre'); entrarAba('masmorras'); render(true); await w(200); MAS.entrarSessao(); render(true); await w(400); await arrasta(A, 15, 1); ok('17. o mestre empurrou A: o gasto continua', est_(A).gasto === 4 && tok(A).x === 15);
await prox(); ok('18. na vez de B, A já não anda', !(await arrasta(A, 14, 1)) && await arrasta(B, 12, 4) && est_(B).gasto === 2);
await verComo('Mestre'); entrarAba('masmorras'); render(true); await w(200); MAS.entrarSessao(); render(true); await w(700); await sel(A); $('[data-act="tok-disp"]').click(); await w(200);
await prox(); ok('19. nova rodada: A começa do zero, com a Disparada marcada antes', est_(A).vez && est_(A).gasto === 0 && est_(A).disp, JSON.stringify(est_(A)));
ok('20. setas também gastam', await (async () => { await sel(A); document.dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowLeft', bubbles:true})); await w(150); return est_(A).gasto === 1 && tok(A).x === 14; })());
await verComo('Mestre'); cmbMexer(mid, d => { d.ativo = false; }); await w(200); await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(400);
ok('21. acabou o combate: movimento livre de novo', !est_(A).emC && est_(A).gasto === 0 && est_(A).resta === L(A), E());

/* porta secreta escondida e trecho não revelado */
{ const d = TK.mapaTeste(); d.luz.on = false; d.mapa.doors[0].t = 'secreta'; d.mapa.abertas = []; }
await arrasta(A, 7, 8, false); ok('22. porta secreta não descoberta conta como parede', info && !info.ok && info.cam === null && info.n === null, JSON.stringify(info)); window.dispatchEvent(new PointerEvent('pointercancel', {pointerId:1}));
await arrasta(A, 9, 8); await arrasta(B, 12, 5); await w(200);
{ const d = TK.mapaTeste(), m = d.mapa; m.doors[0].t = 'normal'; m.rooms.push({x:8, y:8, w:1, h:1}); d.salas.push({...JSON.parse(JSON.stringify(d.salas[1])), revelada:false}); d.nevoa = true; }
await arrasta(A, 7, 6, false); ok('23. trecho não revelado: conta a distância, sem mostrar por onde passa', info && info.ok && info.n === 4 && info.cam === null, JSON.stringify(info)); window.dispatchEvent(new PointerEvent('pointercancel', {pointerId:1}));
{ const d = TK.mapaTeste(); d.mapa.rooms.pop(); d.salas.pop(); d.nevoa = false; }
render(true); await w(300); $('#mapa').scrollIntoView({block:'center'}); await arrasta(A, 9, 6, false); await w(200);
} catch (e){ ok('ERRO', false, e.message + ' ' + String(e.stack).split('\n')[1]); }
return R;
