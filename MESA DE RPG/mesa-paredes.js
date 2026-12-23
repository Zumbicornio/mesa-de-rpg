/* Mesa de RPG — paredes finas e portas na linha entre dois quadrados (DOCUMENTOS/melhorias-masmorras.md, Parte 3, Bloco A).
   Carregado antes do script principal. Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html).

   Dados no mapa de cada andar (coordenadas nos cantos da grade: x de 0 a m.w, y de 0 a m.h):
     m.paredes = [{i, a:[x,y], b:[x,y]}]   trecho reto de parede, de um canto a outro (reto, diagonal ou inclinado)
     m.portasL = [{i, a:[x,y], b:[x,y], t}] porta numa linha (t: normal | trancada | emperrada | secreta); 1 quadrado no editor,
                                            mais no mapa importado (porta dupla: abre e fecha inteira)
     m.janelas = [{i, a:[x,y], b:[x,y], f}] janela (Parte 4, fase 2): ninguém passa, ataca ou lança magia por ela; a visão e a luz passam
                                            quando está aberta (f = true: fechada, o mestre fecha e abre tocando nela)
     porta na linha aberta: 'P' + i dentro de m.abertas (junto dos índices das portas de quadrado)
   Cada trecho vira pedaços de 1 quadrado (em pé, deitados ou em diagonal; um trecho inclinado vira uma escadinha).
   Pedaço reto fica na borda entre dois quadrados. Pedaço diagonal corta o quadrado ao meio: esse quadrado fica bloqueado,
   como uma parede (o token não para em cima da linha). Uma porta no mesmo lugar de um pedaço de parede toma o lugar dele.

   window.MESA_PAREDES = {tem(m), assin(m), pecas(m), pontos(trecho), bloq(m, fechada, vis), passo(B, x, y, dx, dy), corta(B, px, py, qx, qy),
                          fino(B, op, livre), perto(m, fx, fy, so), aberta(m, porta), chaveP(porta)}
   bloq: fechada(porta) diz se a porta barra (cada módulo decide: iluminação, mestre, secreta...); vis = true para a visão e a luz
     (as janelas ficam de fora). Devolve B =
     {W, H, orto:Set de bordas barradas, diag:Set de quadrados cortados por diagonal, segs:[pedaços que barram], viz:Map canto → pedaços}
   Masmorra sem paredes finas: tem(m) = false e os módulos seguem com a conta de sempre. */
window.MESA_PAREDES = (function(){
'use strict';
const E = 1e-7;
const tem = m => !!m && ((Array.isArray(m.paredes) && m.paredes.length > 0) || (Array.isArray(m.portasL) && m.portasL.length > 0) || (Array.isArray(m.janelas) && m.janelas.length > 0));
const assin = m => tem(m) ? JSON.stringify([m.paredes || [], m.portasL || [], m.janelas || []]) : '';
const chaveP = p => 'P' + p.i;
const aberta = (m, p) => (m.abertas || []).indexOf(chaveP(p)) >= 0;
/* chave de um pedaço de 1 quadrado: hX,Y = deitado de (X,Y) a (X+1,Y); vX,Y = em pé de (X,Y) a (X,Y+1);
   dX,Y\ ou dX,Y/ = diagonal dentro do quadrado (X,Y) */
function chave(x1, y1, x2, y2){
  if (y1 === y2) return 'h' + Math.min(x1, x2) + ',' + y1;
  if (x1 === x2) return 'v' + x1 + ',' + Math.min(y1, y2);
  return 'd' + Math.min(x1, x2) + ',' + Math.min(y1, y2) + ((x1 - x2)*(y1 - y2) > 0 ? '\\' : '/');
}
/* cantos por onde passa o trecho, de 1 em 1 (cada passo anda 1 em x, em y ou nos dois) */
function pontos(t){
  const a = t.a, b = t.b, dx = b[0] - a[0], dy = b[1] - a[1], n = Math.max(Math.abs(dx), Math.abs(dy)), out = [[a[0], a[1]]];
  for (let k = 1; k <= n; k++) out.push([Math.round(a[0] + dx*k/n), Math.round(a[1] + dy*k/n)]);
  return out;
}
/* pedaços de 1 quadrado: {k, x1, y1, x2, y2, w (índice do trecho de parede) | p (a porta) | j (índice da janela)}.
   No mesmo lugar, porta ganha de janela, que ganha de parede. */
const CP = new WeakMap();
function pecas(m){
  const s = assin(m), c = CP.get(m); if (c && c.s === s) return c.L;
  const L = [], visto = new Set();
  const poe = (t, extra) => { if (!t || !t.a || !t.b) return; const P = pontos(t);
    for (let q = 1; q < P.length; q++){ const [x1, y1] = P[q-1], [x2, y2] = P[q]; if (x1 === x2 && y1 === y2) continue;
      const k = chave(x1, y1, x2, y2); if (visto.has(k)) continue; visto.add(k); L.push({k, x1, y1, x2, y2, ...extra}); } };
  (m.portasL || []).forEach(p => poe(p, {p}));
  (m.janelas || []).forEach((t, j) => poe(t, {j}));
  (m.paredes || []).forEach((t, w) => poe(t, {w}));
  CP.set(m, {s, L}); return L;
}
/* o que barra, com as portas fechadas segundo fechada(porta) */
const CB = new WeakMap(), CBV = new WeakMap();
function bloq(m, fechada, vis){
  if (!tem(m)) return null;
  const L = pecas(m), fech = [...new Set(L.filter(q => q.p && fechada(q.p)).map(q => q.p.i))].join(','), s = assin(m) + '|' + fech + '|' + m.w + 'x' + m.h, cc = vis ? CBV : CB, c = cc.get(m);
  if (c && c.s === s) return c.B;
  const W = m.w, H = m.h, orto = new Set(), diag = new Set(), segs = [], viz = new Map();
  const canto = (x, y, q) => { const k = x + ',' + y; let a = viz.get(k); if (!a) viz.set(k, a = []); a.push(q); };
  L.forEach(q => {
    if (q.p && !fechada(q.p)) return;
    if (vis && q.j != null && !(m.janelas[q.j] && m.janelas[q.j].f)) return; /* janela aberta: a visão passa */
    segs.push(q); canto(q.x1, q.y1, q); canto(q.x2, q.y2, q);
    if (q.k[0] === 'd'){ const x = Math.min(q.x1, q.x2), y = Math.min(q.y1, q.y2); if (x >= 0 && y >= 0 && x < W && y < H) diag.add(y*W + x); }
    else orto.add(q.k);
  });
  const B = {W, H, orto, diag, segs, viz};
  cc.set(m, {s, B}); return B;
}
/* dá para passar do quadrado (x,y) para o vizinho (x+dx, y+dy) sem cruzar parede fina? Diagonal: as 4 bordas do canto livres (sem cortar quina) */
function borda(B, x, y, dx, dy){
  if (dx === 1) return !B.orto.has('v' + (x+1) + ',' + y);
  if (dx === -1) return !B.orto.has('v' + x + ',' + y);
  if (dy === 1) return !B.orto.has('h' + x + ',' + (y+1));
  return !B.orto.has('h' + x + ',' + y);
}
function passo(B, x, y, dx, dy){
  if (!B) return true;
  if (!dx || !dy) return borda(B, x, y, dx, dy);
  return borda(B, x, y, dx, 0) && borda(B, x + dx, y, 0, dy) && borda(B, x, y, 0, dy) && borda(B, x, y + dy, dx, 0);
}
/* a linha reta de p até q cruza alguma parede fina ou porta fechada? Encostar na ponta ou correr junto da parede não conta;
   passar exatamente por um canto conta quando há parede dos dois lados da linha naquele canto (uma parede reta, uma quina fechada) */
function corta(B, px, py, qx, qy){
  if (!B || !B.segs.length) return false;
  const dx = qx - px, dy = qy - py, cantos = new Set();
  for (const s of B.segs){
    const ex = s.x2 - s.x1, ey = s.y2 - s.y1, den = dx*ey - dy*ex; if (Math.abs(den) < E) continue;
    const ax = s.x1 - px, ay = s.y1 - py, t = (ax*ey - ay*ex)/den, u = (ax*dy - ay*dx)/den;
    if (t <= 1e-6 || t >= 1 - 1e-6) continue;
    if (u > 1e-6 && u < 1 - 1e-6) return true;
    if (Math.abs(u) <= 1e-6) cantos.add(s.x1 + ',' + s.y1); else if (Math.abs(u - 1) <= 1e-6) cantos.add(s.x2 + ',' + s.y2);
  }
  if (!cantos.size) return false;
  const T = 2*Math.PI, rel = (a, b) => ((a - b) % T + T) % T;
  for (const k of cantos){
    const [vx, vy] = k.split(',').map(Number), a0 = Math.atan2(py - vy, px - vx), r1 = rel(Math.atan2(qy - vy, qx - vx), a0);
    let lado1 = false, lado2 = false;
    (B.viz.get(k) || []).forEach(s => { const ox = s.x1 === vx && s.y1 === vy ? s.x2 : s.x1, oy = s.x1 === vx && s.y1 === vy ? s.y2 : s.y1, r = rel(Math.atan2(oy - vy, ox - vx), a0);
      if (r > 1e-6 && r < r1 - 1e-6) lado1 = true; else if (r > r1 + 1e-6 && r < T - 1e-6) lado2 = true; });
    if (lado1 && lado2) return true;
  }
  return false;
}
/* grade fina para a visão: (2W+1) × (2H+1). Centro do quadrado (x,y) = (2x+1, 2y+1); bordas e cantos nos números pares.
   op = quadrados que bloqueiam (paredes, portas de quadrado fechadas, objetos altos); livre = índice de um quadrado que fica de fora (a fonte de luz, quem olha) */
function fino(B, op, livre){
  const W = B.W, H = B.H, FW = 2*W + 1, FH = 2*H + 1, F = new Uint8Array(FW*FH);
  for (let n = 0; n < W*H; n++){ if (!op[n] || n === livre) continue; const x = n % W, y = (n - x)/W;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) F[(2*y + j)*FW + 2*x + i] = 1; }
  /* o canto só fecha onde se encontram 2 ou mais pedaços (junta, quina): a ponta solta e o batente de uma porta aberta ficam livres,
     para a abertura de 1 quadrado não virar uma fresta de meio quadrado */
  B.segs.forEach(s => { F[(s.y1 + s.y2)*FW + s.x1 + s.x2] = 1; });
  B.viz.forEach((L, k) => { if (L.length < 2) return; const [x, y] = k.split(',').map(Number); F[2*y*FW + 2*x] = 1; });
  return {F, FW, FH};
}
/* o que está perto do toque (fx, fy em quadrados): {porta}, {janela: índice} ou {parede: índice do trecho}, até 0,35 de distância.
   so: 'porta', 'parede', 'janela' ou 'linha' (porta ou janela); sem so, qualquer um */
function perto(m, fx, fy, so){
  let best = null, bd = .35;
  const quer = t => !so || so === t || (so === 'linha' && t !== 'parede');
  const dist = (x1, y1, x2, y2) => { const ex = x2 - x1, ey = y2 - y1, l = ex*ex + ey*ey, t = l ? Math.max(0, Math.min(1, ((fx - x1)*ex + (fy - y1)*ey)/l)) : 0; return Math.hypot(fx - x1 - ex*t, fy - y1 - ey*t); };
  if (quer('porta')) (m.portasL || []).forEach(p => { const v = dist(p.a[0], p.a[1], p.b[0], p.b[1]); if (v < bd){ bd = v; best = {porta:p}; } });
  if (quer('janela')) (m.janelas || []).forEach((t, j) => { const v = dist(t.a[0], t.a[1], t.b[0], t.b[1]); if (v < bd){ bd = v; best = {janela:j}; } });
  if (quer('parede')) pecas(m).forEach(q => { if (q.w == null) return; const v = dist(q.x1, q.y1, q.x2, q.y2); if (v < bd){ bd = v; best = {parede:q.w}; } });
  return best;
}
return {tem, assin, pecas, pontos, bloq, passo, corta, fino, perto, aberta, chaveP, chave};
})();
