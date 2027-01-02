/* Vãos e pontes (pedido de 28/12), regras e editor: rio, abismo e lava deixam ver e atacar por cima, mas não andar; só a ponte abaixada
   deixa passar. No editor: 🌊 Vão (com a altura do abismo), 🌉 Ponte (material, largura), apagar e desfazer. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), P = window.MESA_PONTES;
try {
const LZ = window.MESA_LUZ({toast(){}, myId:() => 'eu'}, {mestre:() => true, tema:() => ({}), dv:() => 0, luzExtra:() => null, mudou(){}, render(){}, mapa:() => null});
{ const W = 12, H = 6; let g = ''; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += x >= 1 && x <= 10 && y >= 1 && y <= 4 ? '1' : '0';
  const m = {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:10, h:4}], doors:[], conex:[], secretas:[], abertas:[], luzes:[]}, dm = on => ({id:'t', mapa:m, salas:[], luz:{on, amb:'claro', pj:{}}, params:{tema:'cripta'}, semente:'x'}), sala = () => true;
  ok('1. mapa sem vão: nada muda', !P.tem(m) && P.bloq(m) === null && P.assin(m) === '' && LZ.passa(dm(false), 2, 2, 9, 2));
  for (let y = 1; y <= 4; y++) for (const x of [5, 6]) P.pintar(m, x, y, 'a12', sala);
  ok('2. abismo de margem a margem: ninguém passa, com ou sem iluminação', !LZ.passa(dm(false), 2, 2, 9, 2) && !LZ.passa(dm(true), 2, 2, 9, 2) && LZ.passa(dm(false), 2, 2, 4, 4));
  ok('3. mas a visão passa por cima, e a magia também', LZ.ver(dm(true), [{pj:true, cid:'a', x:2, y:2, tam:1, andar:0, pv:9, max:9}]).vis[2*W + 9] > 0 && window.MESA_AREAS.gradeDe(dm(true)).bloq[2*W + 5] === 0);
  const e0 = P.por(m, [4, 2], [7, 2], 'corda');
  ok('4. a ponte pega só os quadrados do vão, deitada', !e0 && m.pontes.length === 1 && m.pontes[0].c.join() === [2*W + 5, 2*W + 6].join() && m.pontes[0].o === 'h' && m.pontes[0].m === 'corda', JSON.stringify(m.pontes));
  ok('5. pela ponte abaixada passa, e o caminho vai por ela', LZ.passa(dm(true), 2, 4, 9, 4) && LZ.caminho(dm(true), 2, 4, 9, 4).filter(([x]) => x === 5 || x === 6).every(([, y]) => y === 2));
  m.pontes[0].e = 'levantada'; const lev = LZ.passa(dm(true), 2, 2, 9, 2); m.pontes[0].e = 'quebrada'; const queb = LZ.passa(dm(true), 2, 2, 9, 2); delete m.pontes[0].e;
  ok('6. levantada ou quebrada: não passa; baixou de novo, passa', !lev && !queb && LZ.passa(dm(true), 2, 2, 9, 2));
  ok('7. queda: só quando todo o espaço da criatura está no vão', P.queda(m, 5, 1, 1).alt === 12 && P.queda(m, 5, 2, 1) === null && P.queda(m, 4, 3, 2) === null && P.queda(m, 5, 3, 2).t === 'a');
  ok('8. dados da queda: 1d6 a cada 3 m, até 20d6', [0, 2, 3, 12, 14, 60, 300].map(P.dados).join() === '0,0,1,4,4,20,20', [0, 2, 3, 12, 14, 60, 300].map(P.dados).join());
  ok('9. ponte fora de um vão é recusada com explicação', /em cima de um vão/.test(P.por(m, [1, 1], [3, 1], 'pedra')));
}
/* ---- editor ---- */
const clicar = async sel => { const b = $(sel); if (b) b.click(); await w(200); return !!b; }, ferr = f => clicar(`[data-act="mt-ferr"][data-f="${f}"]`);
const cv = () => document.getElementById('mapa'), m = () => MAS.mt.cur().mapa, N = (x, y) => y*m().w + x;
const pt = (tipo, i, j) => { const c = cv(), rc = c.getBoundingClientRect(), q = rc.width / m().w; c.dispatchEvent(new PointerEvent(tipo, {clientX:rc.left + (i + .5)*q, clientY:rc.top + (j + .5)*q, bubbles:true, pointerId:1, button:0, pointerType:'mouse'})); };
const arrastar = async pts => { pt('pointerdown', ...pts[0]); for (const p of pts.slice(1)) pt('pointermove', ...p); pt('pointerup', ...pts[pts.length - 1]); await w(200); };
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!MAS.mt.estado()) await clicar('[data-act="mt-nova"]');
await ferr('sala'); await arrastar([[4, 4], [10, 9]]); await arrastar([[18, 4], [25, 9]]);
await ferr('vao'); ok('10. ferramenta Vão com rio, abismo e lava', document.querySelectorAll('[data-act="mt-vao-op"][data-k="vaoT"]').length === 3 && !$('#mt-vao-alt'));
await clicar('[data-act="mt-vao-op"][data-v="a"]');
{ const i = $('#mt-vao-alt'); i.value = '18'; i.dispatchEvent(new Event('change', {bubbles:true})); await w(200); }
ok('11. abismo pede a altura e mostra os dados da queda', $('#mt-vao-alt').value === '18' && /6d6/.test($('.mt-barra').textContent));
for (let y = 5; y <= 8; y++) await arrastar([[11, y], [17, y]]);
ok('12. abismo pintado na rocha entre as duas salas: vira passagem com vão', m().vaos && m().vaos[N(14, 6)] === 'a18*' && m().grid[N(14, 6)] === '2' && Object.keys(m().vaos).length === 28, m().vaos && Object.keys(m().vaos).length);
const px = (x, y) => { const c = cv(), k = c.width / m().w, p = c.getContext('2d').getImageData(Math.floor((x + .5)*k), Math.floor((y + .5)*k), 1, 1).data; return p[0] + p[1] + p[2]; };
await w(100); const esc = px(14, 6), piso = px(6, 8);
ok('13. o abismo aparece escuro no mapa', esc < 160 && piso > esc + 100, esc + ' ' + piso);
await ferr('ponte'); await clicar('[data-act="mt-vao-op"][data-v="pedra"]'); await arrastar([[10, 6], [14, 7], [18, 7]]);
ok('14. ponte de pedra de 2 quadrados de largura', m().pontes && m().pontes.length === 1 && m().pontes[0].c.length === 14 && m().pontes[0].m === 'pedra', JSON.stringify(m().pontes));
await w(100); ok('15. a ponte aparece por cima do abismo', px(14, 6) > esc + 100, px(14, 6));
await ferr('sala'); await arrastar([[4, 14], [10, 18]]); await ferr('corredor'); await arrastar([[7, 10], [7, 13]]);
await ferr('vao'); await clicar('[data-act="mt-vao-op"][data-v="r"]'); await arrastar([[4, 16], [10, 16]]);
ok('16. rio dentro de uma sala: o chão continua da sala', m().vaos[N(6, 16)] === 'r' && m().grid[N(6, 16)] === '1');
await ferr('apagar'); await arrastar([[4, 16], [6, 16]]);
ok('17. Apagar em cima do vão só tira o vão (a sala fica)', !m().vaos[N(5, 16)] && m().vaos[N(8, 16)] === 'r' && m().rooms.length === 3 && m().grid[N(5, 16)] === '1');
await clicar('[data-act="mt-desfazer"]'); ok('18. Desfazer volta o rio', m().vaos[N(5, 16)] === 'r');
await ferr('ponte'); pt('pointerdown', 14, 6); pt('pointerup', 14, 6); await w(200); ok('19. tocar na ponte tira a ponte', !m().pontes && !!m().vaos[N(14, 6)]);
await clicar('[data-act="mt-desfazer"]');
await ferr('apagar'); await arrastar([[11, 5], [12, 5]]); ok('20. apagar o vão que era rocha devolve a rocha', m().grid[N(11, 5)] === '0' && !m().vaos[N(11, 5)]);
await ferr('chefe'); pt('pointerdown', 22, 6); pt('pointerup', 22, 6); await w(200);
const P0 = JSON.stringify(m().pontes); delete m().pontes; await clicar('[data-act="mt-pronto"]');
ok('20b. sem a ponte, a conferência avisa da sala isolada (e deixa seguir)', /Sem ponte: a sala \d só se alcança/.test(($('.mt-ilha') || {}).textContent || '') && !!$('[data-act="mt-pronto-ok"]'), ($('.mt-ilha') || {}).textContent);
await clicar('[data-act="mt-previa-x"]'); m().pontes = JSON.parse(P0); await clicar('[data-act="mt-pronto"]'); const avisou = !!$('.mt-ilha'); await clicar('[data-act="mt-pronto-ok"]'); await w(300);
const d = MAS.tok.mapaTeste();
ok('21. Pronto preenche as salas e guarda vãos e ponte', !MAS.mt.estado() && d.salas.every(s => !s.mt) && d.mapa.pontes.length === 1 && P.tem(d.mapa), MAS.mt.estado() && MAS.mt.estado().msg);
ok('22. nenhum objeto nem armadilha em cima de vão', d.salas.every(s => !(s.obj || []).some(o => { for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) if (d.mapa.vaos[y*d.mapa.w + x]) return true; return false; })) && MAS.arm.lista(d).every(a => a.cel.every(([x, y]) => !d.mapa.vaos[y*d.mapa.w + x])));
ok('23. com a ponte, sem aviso de sala isolada', !avisou);
} catch (e){ ok('erro no caso', false, (e && e.stack || e).toString().slice(0, 400)); }
return R;
