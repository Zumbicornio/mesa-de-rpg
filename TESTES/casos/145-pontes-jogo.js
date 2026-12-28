/* Pontes no jogo (pedido de 28/12): o mestre toca na ponte e levanta, baixa ou quebra; quem perde o chão gera aviso de queda, com a rolagem
   descontada dos PV; rio só avisa. Empurrar para dentro do vão. A cópia dos jogadores leva os vãos e as pontes. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), TK = MAS.tok, P = window.MESA_PONTES;
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };
try {
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 20, H = 8; let g = ''; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += y >= 1 && y <= 6 && (x >= 1 && x <= 8 || x >= 11 && x <= 18) ? '1' : y >= 1 && y <= 6 && (x === 9 || x === 10) ? '2' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:8, h:6}, {x:11, y:1, w:8, h:6}], doors:[], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]});
  ['planta', 'chanfros', 'escombros', 'fundo', 'paredes', 'portasL', 'janelas'].forEach(k => delete m[k]);
  for (let y = 1; y <= 6; y++) for (const x of [9, 10]) P.pintar(m, x, y, 'a12', () => false); for (let y = 1; y <= 6; y++) P.pintar(m, 15, y, 'r', () => true);
  P.por(m, [8, 3], [11, 3], 'madeira');
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; delete s.perigo; delete s.armadilha; });
  d.armCorr = []; d.perCorr = []; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; d.luz = {on:false, pj:{}}; delete d.andares; }
render(true); await w(300);
[...document.querySelectorAll('button')].find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
$('[data-act="sessao"]') && $('[data-act="sessao"]').click(); await w(800);
const d = TK.mapaTeste(), W = d.mapa.w, pos = tid => { const t = TK.lista().find(x => x.tid === tid); return t.x + ',' + t.y; };
const tocar = async (x, y) => { const c = $('#mapa'), rc = c.getBoundingClientRect(), q = rc.width / W; c.dispatchEvent(new MouseEvent('click', {clientX:rc.left + (x + .5)*q, clientY:rc.top + (y + .5)*q, bubbles:true})); await w(350); };
const estado = async e => { if (!$('[data-act="pte-estado"]')) await tocar(10, 3); $(`[data-act="pte-estado"][data-e="${e}"]`).click(); await w(500); };
const [A, B] = TK.lista().filter(t => t.pj);
ok('1. dois personagens, nenhum começa num vão', A && B && [A, B].every(t => !P.queda(d.mapa, t.x, t.y, 1)));
TK.moverTeste(A.tid, 9, 3); TK.moverTeste(B.tid, 2, 5); await w(200);
ok('2. em cima da ponte: sem aviso', pos(A.tid) === '9,3' && !MAS.quedas().length);
await tocar(10, 3);
ok('3. tocar na ponte abre o painel (abaixada)', /Ponte de madeira/.test(document.body.textContent) && !!$('[data-act="pte-estado"][data-e="levantada"]') && !!$('[data-act="pte-estado"][data-e="quebrada"]') && !$('[data-act="pte-estado"][data-e=""]'));
await estado('quebrada');
ok('4. quebrou com Toren em cima: aviso com 4d6 para 12 m', d.mapa.pontes[0].e === 'quebrada' && MAS.quedas().length === 1 && /sem chão, a 12 m/.test(($('.arm-aviso') || {}).textContent || '') && /4d6/.test($('.arm-aviso').textContent), ($('.arm-aviso') || {}).textContent);
const pv = () => TK.lista().find(t => t.tid === A.tid).pv, n0 = S.rolls.length, max = pv();
$('[data-act="arm-av-queda"]').click(); await w(900);
const rl = S.rolls.find(r => /Queda de 12 m/.test(r.rot || ''));
ok('5. a queda é rolada (4 dados) e desconta os PV', rl && rl.dados.length === 4 && rl.total >= 4 && rl.total <= 24 && pv() === Math.max(0, max - rl.total) && !MAS.quedas().length, [max, rl && rl.total, pv()].join());
ok('6. a rolagem não oferece aplicar o dano de novo', S.rolls.length === n0 + 1 && rl.tipo !== 'dano');
TK.moverTeste(A.tid, 8, 5); await w(100); TK.moverTeste(B.tid, 2, 2); await w(100);
await estado(''); ok('7. Consertar: a ponte volta', !d.mapa.pontes[0].e);
await estado('levantada'); ok('8. Levantar com a ponte vazia: sem aviso', d.mapa.pontes[0].e === 'levantada' && !MAS.quedas().length);
const cp = MAS.arm.copia(); ok('9. a cópia dos jogadores leva vãos e ponte levantada', P.tem(cp.mapa) && cp.mapa.pontes[0].e === 'levantada');
/* empurrar para dentro do abismo */
TK.moverTeste(B.tid, 7, 5); await w(200); const e = TK.empurrar(A.tid, B.tid); await w(300);
ok('10. Empurrar para o abismo: vai e avisa a queda', e.ok && e.vao && pos(A.tid) === '9,5' && MAS.quedas().length === 1, JSON.stringify(e) + pos(A.tid));
$('[data-act="arm-av-voa"]').click(); await w(300); ok('11. "Não caiu" fecha sem dano', !MAS.quedas().length && S.rolls.filter(r => /Queda/.test(r.rot || '')).length === 1);
TK.moverTeste(A.tid, 14, 2); await w(100); TK.moverTeste(A.tid, 15, 2); await w(300);
ok('12. no rio: só o aviso, sem dados de queda', /caiu na água/.test(($('.arm-aviso') || {}).textContent || '') && !$('[data-act="arm-av-queda"]'), ($('.arm-aviso') || {}).textContent);
$('[data-act="arm-av-voa"]').click(); await w(300);
/* jogador */
ok('13. o token não para sozinho no vão nem na ponte levantada, e para na ponte abaixada', !P.bloq(d.mapa).has(3*W + 8) && P.bloq(d.mapa).has(3*W + 9));
await estado(''); ok('13b. abaixada', !P.bloq(d.mapa).has(3*W + 9));
await verComo('Jogador'); entrarAba('masmorra'); render(true); await w(700);
{ const g = TK.mapaTeste(); ok('14. o jogador vê o mapa com a ponte e sem o painel dela', g && P.tem(g.mapa) && !$('[data-act="pte-estado"]')); if ($('#mapa')){ await tocar(10, 3); ok('15. tocar na ponte não faz nada para o jogador', !$('[data-act="pte-estado"]') && !g.mapa.pontes[0].e); } }
} catch (e){ ok('erro no caso', false, (e && e.stack || e).toString().slice(0, 400)); }
return R;
