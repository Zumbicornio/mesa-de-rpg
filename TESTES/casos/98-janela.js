/* Janela no editor (pedido de 23/12): num quadrado de passagem (como a porta) ou numa linha da grade. Ninguém passa, ataca ou lança
   magia por ela; a visão e a luz passam quando ela está aberta (começa aberta; o mestre fecha e abre tocando nela). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const PW = window.MESA_PAREDES, A = window.MESA_AREAS;
try {
const LZ = window.MESA_LUZ({toast(){}, myId:() => 'eu'}, {mestre:() => true, tema:() => ({}), dv:() => 0, luzExtra:() => null, mudou(){}, render(){}, mapa:() => null});
const W = 14, H = 7;
/* sala A (1..5 × 1..5), sala B (7..12 × 1..5), passagem (6,3) com a janela */
const mapa = () => { const g = '0'.repeat(W*H).split(''); for (let y = 1; y <= 5; y++) for (let x = 1; x <= 12; x++) if (x !== 6) g[y*W+x] = '1'; g[3*W+6] = '2';
  return {w:W, h:H, grid:g.join(''), rooms:[{x:1, y:1, w:5, h:5}, {x:7, y:1, w:6, h:5}], doors:[{x:6, y:3, o:'h', t:'janela'}], conex:[], secretas:[], abertas:[], luzes:[]}; };
const dm = (m, amb, on) => ({id:'teste-jan', mapa:m, salas:[], luz:{on:on !== false, amb:amb || 'claro', pj:{}}, params:{tema:'cripta'}, semente:'x'});
const olho = [{pj:true, cid:'a', x:3, y:3, tam:1, andar:0, pv:10, max:10}];
{ const m = mapa(), d = dm(m);
  let v = LZ.ver(d, olho).vis;
  ok('1. janela aberta: a visão passa', v[3*W+9] > 0, v[3*W+9]);
  ok('2. ninguém passa pela janela aberta (nem sem iluminação)', !LZ.passa(d, 3, 3, 9, 3) && !LZ.passa(dm(m, 'claro', false), 3, 3, 9, 3));
  ok('3. a magia não passa (a área para na janela)', A.gradeDe(d).bloq[3*W+6] === 1);
  LZ.clique(d, 6, 3, 6.5, 3.5);
  ok('4. o mestre toca na janela: ela fecha', m.doors[0].f === true);
  v = LZ.ver(d, olho).vis;
  ok('5. janela fechada: a visão não passa', v[3*W+9] === 0 && v[3*W+4] > 0, [v[3*W+9], v[3*W+4]].join());
  const dl = dm(m, 'escuro'); m.luzes = [{x:9, y:3}];
  const r1 = LZ.ver(dl, []); delete m.doors[0].f; const r2 = LZ.ver(dl, []); /* sem ninguém olhando: só a luz da tocha (o personagem leva luz) */
  ok('6. a luz da tocha só passa pela janela aberta', r1.lit[3*W+4] === 0 && r2.lit[3*W+4] > 0, [r1.lit[3*W+4], r2.lit[3*W+4]].join());
  m.luzes = []; m.doors[0].t = 'normal'; m.abertas = [3*W+6];
  ok('7. comparação: uma porta aberta no mesmo lugar deixa passar', LZ.passa(d, 3, 3, 9, 3)); }

/* janela na linha (com parede fina) */
{ const m = mapa(); m.doors = []; m.grid = m.grid.split('').map((ch, n) => n % W >= 1 && n % W <= 12 && Math.floor(n / W) >= 1 && Math.floor(n / W) <= 5 ? '1' : ch).join('');
  m.paredes = [{i:'w1', a:[7, 0], b:[7, 7]}]; m.janelas = [{i:'j1', a:[7, 3], b:[7, 4]}];
  const d = dm(m); let v = LZ.ver(d, olho).vis;
  ok('8. janela na linha aberta: vê através, não através da parede', v[3*W+10] > 0 && v[1*W+10] === 0, [v[3*W+10], v[1*W+10]].join());
  ok('9. ninguém passa nem ataca pela janela na linha', !PW.passo(PW.bloq(m, () => true), 6, 3, 1, 0) && PW.corta(PW.bloq(m, () => true), 6.5, 3.5, 7.5, 3.5));
  LZ.clique(d, 7, 3, 7.02, 3.5); v = LZ.ver(d, olho).vis;
  ok('10. o mestre fecha a janela na linha: a visão não passa', m.janelas[0].f === true && v[3*W+10] === 0, v[3*W+10]);
  LZ.clique(d, 7, 3, 7.02, 3.5);
  ok('11. e abre de novo', !m.janelas[0].f && LZ.ver(d, olho).vis[3*W+10] > 0); }

/* ---------------- editor ---------------- */
const clicar = async sel => { const b = document.querySelector(sel); if (b) b.click(); await w(250); return !!b; };
const ferr = f => clicar(`[data-act="mt-ferr"][data-f="${f}"]`);
const cv = () => document.getElementById('mapa'), M_ = () => MAS.mt.cur();
const ptf = (tipo, fx, fy) => { const c = cv(), rc = c.getBoundingClientRect(), q = rc.width / M_().mapa.w;
  c.dispatchEvent(new PointerEvent(tipo, {clientX:rc.left + fx * q, clientY:rc.top + fy * q, bubbles:true, pointerId:1, button:0, pointerType:'mouse'})); };
const toque = async (fx, fy) => { ptf('pointerdown', fx, fy); ptf('pointerup', fx, fy); cv().dispatchEvent(new MouseEvent('click', {bubbles:true})); await w(250); };
const pt = (tipo, i, j) => ptf(tipo, i + .5, j + .5);
const arrastar = async pts => { pt('pointerdown', ...pts[0]); for (const p of pts.slice(1)) pt('pointermove', ...p); pt('pointerup', ...pts[pts.length - 1]); await w(250); };
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!MAS.mt.estado()) await clicar('[data-act="mt-nova"]');
ok('12. ferramenta 🪟 Janela no editor', !!document.querySelector('[data-act="mt-ferr"][data-f="janela"]') && /🪟 Janela/.test(document.querySelector('[data-act="mt-ferr"][data-f="janela"]').textContent));
await ferr('sala'); await arrastar([[4, 4], [8, 8]]); await arrastar([[10, 4], [14, 8]]);
await ferr('corredor'); await arrastar([[9, 6], [9, 6]]);
const lig = () => MAS.mt.ligacoes(M_().mapa, true)[0].has(1);
ok('13. com a passagem, as salas se ligam', lig(), JSON.stringify(M_().mapa.grid[6 * M_().mapa.w + 9]));
await ferr('janela');
ok('14. a ferramenta explica a janela', /a visão e a luz passam quando ela está aberta/.test(document.querySelector('.mt-barra').textContent));
await toque(9.5, 6.5);
const jq = () => (M_().mapa.doors || []).find(p => p.x === 9 && p.y === 6);
ok('15. tocar na passagem põe a janela (aberta)', jq() && jq().t === 'janela' && !jq().f && jq().o === 'h', JSON.stringify(jq()) + ' ' + MAS.mt.estado().msg);
ok('16. a janela não liga as salas (o Pronto pede outro caminho)', !lig());
await toque(9.5, 6.5);
ok('17. tocar de novo tira a janela', !jq() && lig());
await toque(6.5, 6.5);
ok('18. dentro da sala não cabe janela de quadrado', !jq() && /passagem logo fora da sala/.test(MAS.mt.estado().msg), MAS.mt.estado().msg);
await toque(6.03, 5.5);
const jl = () => M_().mapa.janelas || [];
ok('19. tocar numa linha põe janela na linha', jl().length === 1 && jl()[0].a.join() === '6,5' && jl()[0].b.join() === '6,6', JSON.stringify(jl()));
await toque(6.03, 5.5);
ok('20. e tocar nela de novo tira', !jl().length);
await toque(9.5, 6.5); await ferr('porta'); await toque(9.5, 6.5);
ok('21. a ferramenta Porta numa janela troca por porta', jq() && jq().t === 'normal' && !jq().f, JSON.stringify(jq()));
await ferr('janela'); await toque(9.5, 6.5);
ok('22. a ferramenta Janela numa porta troca por janela', jq() && jq().t === 'janela');
/* o desenho: a janela aparece com o vidro azul */
{ const c = cv(), q = c.width / M_().mapa.w, x = c.getContext('2d'), px = [...x.getImageData(Math.round(9.5*q), Math.round(6.5*q) - Math.round(q*.2), 1, 1).data].slice(0, 3);
  ok('23. a janela é desenhada (vidro azul)', px[2] > px[0] + 40, px.join() + ' q=' + q); }
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
