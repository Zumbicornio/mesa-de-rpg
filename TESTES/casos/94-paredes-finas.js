/* Paredes finas e portas na linha (DOCUMENTOS/melhorias-masmorras.md, Parte 3, Bloco A).
   Mapa de teste 14 × 6, todo chão, com uma parede fina em pé na linha x = 7 (de cima a baixo) e uma porta na linha em (7,2)–(7,3).
   Confere: pedaços, visão, luz, caminho, passagem, linha reta (ataques), áreas de magia, diagonal, masmorra sem paredes finas,
   editor (ferramentas Parede fina e Porta na linha), salas separadas pela parede e o desenho no mapa. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const PW = window.MESA_PAREDES;
try {
ok('0. módulo carregado', !!PW && typeof PW.bloq === 'function');
const W = 14, H = 6;
const mapa = () => ({w:W, h:H, grid:'1'.repeat(W*H), rooms:[], doors:[], conex:[], secretas:[], abertas:[], luzes:[],
  paredes:[{i:'w1', a:[7, 0], b:[7, 6]}], portasL:[{i:'p1', a:[7, 2], b:[7, 3], t:'normal'}]});
const dm = (m, amb) => ({id:'teste-pf', mapa:m, salas:[], luz:{on:true, amb:amb || 'claro', pj:{}}, params:{tema:'cripta'}, semente:'x'});
const LZ = window.MESA_LUZ({toast(){}, myId:() => 'eu'}, {mestre:() => true, tema:() => ({}), dv:() => 0, luzExtra:() => null, mudou(){}, render(){}, mapa:() => null});
const m1 = mapa(), d1 = dm(m1);
const pc = PW.pecas(m1);
ok('1. a parede vira 5 pedaços e a porta toma o lugar do sexto', pc.filter(q => !q.p).length === 5 && pc.filter(q => q.p).length === 1, pc.map(q => q.k).join(' '));
/* visão: quem está em (2,2) */
const vis = d => LZ.ver(d, [{pj:true, cid:'a', x:2, y:2, tam:1, andar:0, pv:10, max:10}]).vis;
let v = vis(d1);
ok('2. porta fechada: do outro lado da parede ninguém vê', v[2*W+3] > 0 && v[2*W+6] > 0 && v[2*W+7] === 0 && v[2*W+12] === 0 && v[5*W+10] === 0, [v[2*W+6], v[2*W+7], v[2*W+12]].join());
m1.abertas = ['P' + 'p1']; v = vis(d1);
ok('3. porta aberta: vê pela porta, mas não através da parede', v[2*W+9] > 0 && v[2*W+12] > 0 && v[0*W+12] === 0 && v[5*W+8] === 0, [v[2*W+9], v[0*W+12], v[5*W+8]].join());
m1.abertas = [];
/* luz: tocha do outro lado */
{ const m = mapa(), d = dm(m, 'escuro'); m.luzes = [{x:9, y:2}];
  const r = LZ.ver(d, [{pj:true, cid:'a', x:2, y:2, tam:1, andar:0, pv:10, max:10}]);
  ok('4. a luz da tocha não passa a parede fina (porta fechada)', r.lit[2*W+8] > 0 && r.lit[2*W+6] === 0 && r.lit[3*W+6] === 0, [r.lit[2*W+8], r.lit[2*W+6]].join());
  m.abertas = ['Pp1']; const r2 = LZ.ver(d, [{pj:true, cid:'a', x:2, y:2, tam:1, andar:0, pv:10, max:10}]);
  ok('5. com a porta aberta a luz entra', r2.lit[2*W+6] > 0 && r2.lit[0*W+5] === 0, [r2.lit[2*W+6], r2.lit[0*W+5]].join()); }
/* movimento */
ok('6. porta fechada: não dá para passar para o outro lado', LZ.passa(d1, 2, 4, 10, 4) === false && LZ.passa(d1, 2, 4, 5, 0) === true);
m1.abertas = ['Pp1'];
{ const cam = LZ.caminho(d1, 2, 4, 10, 4), pela = cam.some(([x, y]) => x === 6 && y === 2) && cam.some(([x, y]) => x === 7 && y === 2);
  ok('7. porta aberta: o caminho passa pela porta', LZ.passa(d1, 2, 4, 10, 4) === true && pela, cam.map(p => p.join(',')).join(' ')); }
m1.abertas = [];
{ const m = mapa(), d = {...dm(m), luz:{on:false, pj:{}}};
  ok('8. sem a iluminação, a parede fina continua barrando (e a porta não)', LZ.passa(d, 2, 0, 10, 0) === true && LZ.caminho(d, 2, 0, 10, 0).some(([x, y]) => x === 7 && y === 2)); }
/* linha reta (ataques) e canto */
{ const B = PW.bloq(m1, p => !PW.aberta(m1, p));
  ok('9. linha reta cruzando a parede é barrada; do mesmo lado, livre', PW.corta(B, 2.5, 4.5, 9.5, 4.5) && !PW.corta(B, 2.5, 4.5, 6.5, 0.5));
  ok('10. linha que passa exatamente na junta de dois pedaços também é barrada', PW.corta(B, 6.5, 0.5, 7.5, 1.5) && PW.corta(B, 5.5, 4.5, 8.5, 1.5));
  const m = {w:6, h:6, paredes:[{i:'a', a:[3, 3], b:[3, 6]}]}, B2 = PW.bloq(m, () => true);
  ok('11. passar rente à ponta da parede não é barrado', !PW.corta(B2, 2.5, 2.5, 3.5, 3.5) && !PW.corta(B2, 1.5, 2.5, 5.5, 2.5) && PW.corta(B2, 2.5, 4.5, 3.5, 4.5));
  ok('12. passo: andar em diagonal sem cortar a quina', PW.passo(B2, 2, 3, 1, 0) === false && PW.passo(B2, 2, 2, 1, 1) === false && PW.passo(B2, 2, 1, 1, 1) === true); }
/* área de magia: esfera de 6 m em (4,3) */
{ const m = mapa(), d = dm(m), A = window.MESA_AREAS, fo = {f:'esfera', t:6, x:4, y:3};
  const q = A.quadrados(fo, A.gradeDe(d), []), alem = [...q].filter(k => +k.split(',')[0] >= 7);
  ok('13. a esfera não atravessa a parede fina', q.size > 10 && alem.length === 0, q.size + ' quadrados, além: ' + alem.join(' '));
  m.abertas = ['Pp1']; const q2 = A.quadrados(fo, A.gradeDe(d), []), alem2 = [...q2].filter(k => +k.split(',')[0] >= 7);
  ok('14. com a porta aberta, passa só pela porta', alem2.length > 0 && alem2.every(k => { const [x, y] = k.split(',').map(Number); return y >= 1 && y <= 4; }), alem2.join(' ')); }
/* diagonal: corta o quadrado ao meio, ele fica bloqueado */
{ const m = {w:8, h:8, grid:'1'.repeat(64), rooms:[], doors:[], paredes:[{i:'d', a:[0, 0], b:[8, 8]}]}, B = PW.bloq(m, () => true);
  ok('15. parede em diagonal bloqueia os quadrados que corta', B.diag.size === 8 && B.diag.has(0) && B.diag.has(9) && B.diag.has(63), [...B.diag].join());
  const d = dm(m); ok('16. ninguém atravessa a diagonal', LZ.passa(d, 0, 3, 3, 0) === false && LZ.passa(d, 0, 3, 0, 7) === true);
  const m3 = {w:8, h:8, paredes:[{i:'e', a:[0, 0], b:[4, 2]}]}, P3 = PW.pecas(m3);
  ok('17. trecho inclinado vira uma escadinha de pedaços', P3.length === 4 && P3.every(q => Math.abs(q.x2 - q.x1) + Math.abs(q.y2 - q.y1) >= 1), P3.map(q => q.k).join(' ')); }
/* masmorra sem paredes finas: tudo como antes */
{ const m = mapa(); delete m.paredes; delete m.portasL; const d = dm(m);
  const v0 = vis(d); ok('18. sem paredes finas: sem bloqueio novo, visão do mapa todo', !PW.tem(m) && PW.bloq(m, () => true) === null && v0[2*W+12] > 0 && LZ.passa(d, 2, 4, 10, 4)); }
/* desempenho: mapa grande com várias paredes */
{ const m = {w:120, h:90, grid:'1'.repeat(120*90), rooms:[], doors:[], abertas:[], luzes:[], paredes:[]};
  for (let k = 0; k < 60; k++) m.paredes.push({i:'g' + k, a:[(k*7) % 118 + 1, (k*11) % 80], b:[(k*7) % 118 + 1, (k*11) % 80 + 8]});
  const d = dm(m), t0 = performance.now(); LZ.ver(d, [{pj:true, cid:'a', x:60, y:45, tam:1, andar:0, pv:1, max:1}, {pj:true, cid:'b', x:10, y:10, tam:1, andar:0, pv:1, max:1}]); const ms = performance.now() - t0;
  ok('19. visão de 2 personagens num mapa 120 × 90 com 60 paredes finas: rápida', ms < 400, Math.round(ms) + ' ms'); }

/* ---------------- editor ---------------- */
const clicar = async sel => { const b = document.querySelector(sel); if (b) b.click(); await w(250); return !!b; };
const ferr = f => clicar(`[data-act="mt-ferr"][data-f="${f}"]`);
const cv = () => document.getElementById('mapa'), M_ = () => MAS.mt.cur();
const ptf = (tipo, fx, fy) => { const c = cv(), rc = c.getBoundingClientRect(), q = rc.width / M_().mapa.w;
  c.dispatchEvent(new PointerEvent(tipo, {clientX:rc.left + fx * q, clientY:rc.top + fy * q, bubbles:true, pointerId:1, button:0, pointerType:'mouse'})); };
const arr = async (a, b) => { ptf('pointerdown', ...a); ptf('pointermove', (a[0] + b[0])/2, (a[1] + b[1])/2); ptf('pointermove', ...b); ptf('pointerup', ...b); await w(250); };
const toque = async (fx, fy) => { ptf('pointerdown', fx, fy); ptf('pointerup', fx, fy); cv().dispatchEvent(new MouseEvent('click', {bubbles:true})); await w(250); };
const pt = (tipo, i, j) => ptf(tipo, i + .5, j + .5);
const arrastar = async pts => { pt('pointerdown', ...pts[0]); for (const p of pts.slice(1)) pt('pointermove', ...p); pt('pointerup', ...pts[pts.length - 1]); await w(250); };
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!MAS.mt.estado()) await clicar('[data-act="mt-nova"]');
ok('20. ferramentas novas no editor', !!document.querySelector('[data-act="mt-ferr"][data-f="parede"]') && !!document.querySelector('[data-act="mt-ferr"][data-f="portaL"]'));
await ferr('sala'); await arrastar([[4, 4], [9, 9]]); await arrastar([[10, 4], [15, 9]]);
ok('21. duas salas encostadas ficam ligadas', MAS.mt.ligacoes(M_().mapa, true)[0].has(1));
await ferr('parede'); await arr([10.1, 3.9], [9.9, 10.1]);
const pr = M_().mapa.paredes || [];
ok('22. arrastar cria um trecho de canto a canto', pr.length === 1 && pr[0].a.join() === '10,4' && pr[0].b.join() === '10,10', JSON.stringify(pr) + ' ' + MAS.mt.estado().msg);
ok('23. a parede fina separa as duas salas', !MAS.mt.ligacoes(M_().mapa, true)[0].has(1));
await ferr('portaL'); await toque(10.05, 6.5);
const pl = () => M_().mapa.portasL || [];
ok('24. tocar na linha põe uma porta de 1 quadrado', pl().length === 1 && pl()[0].a.join() === '10,6' && pl()[0].b.join() === '10,7' && pl()[0].t === 'normal', JSON.stringify(pl()) + ' ' + MAS.mt.estado().msg);
ok('25. com a porta, as salas voltam a ficar ligadas', MAS.mt.ligacoes(M_().mapa, true)[0].has(1));
await toque(10.05, 6.5); await toque(10.05, 6.5); await toque(10.05, 6.5);
ok('26. cada toque troca o tipo: depois de 3, secreta', pl()[0] && pl()[0].t === 'secreta', pl()[0] && pl()[0].t);
ok('27. porta secreta só liga com as secretas abertas', MAS.mt.ligacoes(M_().mapa, true)[0].has(1) && !MAS.mt.ligacoes(M_().mapa, false)[0].has(1));
/* desenho: a linha da parede aparece no mapa */
{ const c = cv(), q = c.width / M_().mapa.w, x = c.getContext('2d'), px = (fx, fy) => [...x.getImageData(Math.round(fx*q), Math.round(fy*q), 1, 1).data].slice(0, 3).join();
  ok('28. a parede fina é desenhada na linha', px(10, 8.5) !== px(10.5, 8.5) && px(10, 8.5) === px(10, 4.5), px(10, 8.5) + ' / ' + px(10.5, 8.5)); }
await toque(10.05, 6.5);
ok('29. o quinto toque tira a porta', !pl().length);
await ferr('parede'); await toque(10.02, 8.3);
ok('30. tocar na parede fina apaga o trecho', !(M_().mapa.paredes || []).length, MAS.mt.estado().msg);
await clicar('[data-act="mt-desfazer"]');
ok('31. desfazer traz a parede de volta', (M_().mapa.paredes || []).length === 1);
await ferr('parede'); await arr([20.2, 2.1], [24.1, 6.2]);
ok('32. parede em diagonal no editor', (M_().mapa.paredes || []).length === 2 && M_().mapa.paredes[1].b.join() === '24,6', JSON.stringify(M_().mapa.paredes));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 600) : String(e)); }
return R;
