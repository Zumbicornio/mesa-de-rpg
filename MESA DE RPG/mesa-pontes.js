/* Mesa de RPG — vãos (rio, abismo, lava) e pontes no mapa das masmorras (pedido de 28/12).
   Carregado antes do script principal. Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html).

   Dados no mapa de cada andar (n = y*m.w + x):
     m.vaos   = {n: 'r' | 'l' | 'a<metros>'}  rio, lava ou abismo com a altura da queda; um '*' no fim = o quadrado era parede antes
                                              do vão (apagar o vão devolve a parede)
     m.pontes = [{i, c:[n, ...], o:'h'|'v', m:'madeira'|'pedra'|'corda', e}]  ponte sobre quadrados de vão; e: sem nada = abaixada
                                              (dá para passar), 'levantada' ou 'quebrada' (ninguém passa)
   O quadrado do vão continua sendo chão em m.grid: a visão, a luz, os ataques e as magias passam por cima sem mudar nada nesses módulos.
   Só o movimento muda: bloq(m) = os quadrados de vão sem ponte abaixada (mesa-tokens.js, mesa-luz.js e obstaculos em mesa-masmorras.js). */
window.MESA_PONTES = (function(){
'use strict';
const TIPOS = {r:'Rio', a:'Abismo', l:'Lava'}, MATS = {madeira:'madeira', pedra:'pedra', corda:'corda'};
const tem = m => !!(m && m.vaos && Object.keys(m.vaos).length);
const assin = m => tem(m) ? JSON.stringify([m.vaos, (m.pontes || []).map(p => [p.c, p.e || ''])]) : '';
const tipo = (m, n) => (m.vaos && m.vaos[n] ? String(m.vaos[n])[0] : '');
const altura = (m, n) => tipo(m, n) === 'a' ? Math.max(0, parseFloat(String(m.vaos[n]).slice(1)) || 0) : 0;
const ponteEm = (m, n) => (m.pontes || []).find(p => p.c.includes(n)) || null;
const CB = new WeakMap();
/* quadrados por onde ninguém passa (Set) ou null, se o mapa não tem vão */
function bloq(m){
  if (!tem(m)) return null;
  const s = assin(m), c = CB.get(m); if (c && c.s === s) return c.B;
  const B = new Set(Object.keys(m.vaos).map(Number)); (m.pontes || []).forEach(p => { if (!p.e) p.c.forEach(n => B.delete(n)); });
  CB.set(m, {s, B}); return B;
}
/* tira o que ficou solto: vão em cima de parede (a passagem foi apagada) e ponte sem vão embaixo */
function limpar(m){
  if (m.vaos){ Object.keys(m.vaos).forEach(n => { if (m.grid[n] === '0' || m.grid[n] === undefined) delete m.vaos[n]; }); if (!Object.keys(m.vaos).length) delete m.vaos; }
  if (m.pontes){ m.pontes.forEach(p => { p.c = p.c.filter(n => m.vaos && m.vaos[n]); }); m.pontes = m.pontes.filter(p => p.c.length); if (!m.pontes.length) delete m.pontes; }
}
/* editor: v = 'r' | 'l' | 'a<metros>' põe; '' apaga. naSala(x, y) = o quadrado é de uma sala. Devolve true se mudou */
function pintar(m, x, y, v, naSala){
  if (x < 1 || y < 1 || x >= m.w - 1 || y >= m.h - 1) return false;
  const n = y*m.w + x, atual = m.vaos && m.vaos[n], poe = ch => { m.grid = m.grid.slice(0, n) + ch + m.grid.slice(n + 1); };
  if (!v){ if (!atual) return false; delete m.vaos[n]; if (String(atual).endsWith('*') && !naSala(x, y)) poe('0'); limpar(m); return true; }
  const era = atual ? String(atual).endsWith('*') : m.grid[n] === '0', novo = v + (era ? '*' : ''); if (atual === novo) return false;
  if (m.grid[n] === '0') poe('2');
  m.doors = (m.doors || []).filter(d => !(d.x === x && d.y === y));
  (m.vaos || (m.vaos = {}))[n] = novo; return true;
}
/* editor: ponte no retângulo de a até b (só os quadrados de vão ainda sem ponte entram). Devolve '' ou o motivo */
function por(m, a, b, mat){
  const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]), c = [];
  const ja = a[0] === b[0] && a[1] === b[1] && a[0] >= 0 && a[0] < m.w ? ponteEm(m, a[1]*m.w + a[0]) : null;
  if (ja){ m.pontes.splice(m.pontes.indexOf(ja), 1); if (!m.pontes.length) delete m.pontes; return ''; }
  for (let y = Math.max(0, y0); y <= Math.min(m.h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(m.w - 1, x1); x++){ const n = y*m.w + x; if (m.vaos && m.vaos[n] && !ponteEm(m, n)) c.push(n); }
  if (!c.length) return 'A ponte vai em cima de um vão. Desenhe antes um rio, abismo ou lava e arraste a ponte de uma margem à outra.';
  const firme = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && m.grid[y*m.w + x] !== '0' && !(m.vaos && m.vaos[y*m.w + x]);
  const x = c[0] % m.w, y = Math.floor(c[0] / m.w), o = x1 - x0 > y1 - y0 ? 'h' : x1 - x0 < y1 - y0 ? 'v' : firme(x, y - 1) || firme(x, y + 1) ? (firme(x - 1, y) || firme(x + 1, y) ? 'h' : 'v') : 'h';
  let k = 1; while ((m.pontes || []).some(p => p.i === 'p' + k)) k++;
  (m.pontes || (m.pontes = [])).push({i:'p' + k, c, o, m:MATS[mat] ? mat : 'madeira'}); return '';
}
/* o que há embaixo do token (tam quadrados de lado) em (x, y): null se algum quadrado é firme; senão {t, alt} do pior quadrado */
function queda(m, x, y, tam){
  const B = bloq(m); if (!B) return null; let t = '', alt = 0;
  for (let j = 0; j < tam; j++) for (let i = 0; i < tam; i++){ const n = (y + j)*m.w + x + i; if (!B.has(n)) return null;
    const k = tipo(m, n); if (!t || k === 'l' || (k === 'a' && t === 'r')) t = k; alt = Math.max(alt, altura(m, n)); }
  return {t, alt};
}
/* queda (SRD 5.2.1): 1d6 a cada 3 m, até 20d6; menos de 3 m não machuca */
const dados = alt => Math.min(20, Math.floor((+alt || 0) / 3));

/* ---------------- gerador (pedido de 30/12) ----------------
   Um vão atravessa o mapa de ponta a ponta, numa linha que serpenteia, e só aparece onde já era chão (salas e corredores): a rocha não abre,
   então nenhuma passagem nova surge. Cada lugar cortado ganha a sua ponte abaixada, e no fim se confere que dá para andar até tudo a que se
   chegava antes (com as portas secretas fechadas e com elas abertas). Não passa pela entrada, pelas salas de o.fora nem encostado em porta.
   o = {v:'r'|'l'|'a<metros>', larg, mats:[...], reto, fora:[salas]}. Devolve true se pôs (m.vaos e m.pontes); false deixa o mapa como estava. */
const V4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/* pedaços ligados (4 lados) de um conjunto de quadrados */
function pedacos(S, W){
  const vis = new Set(), out = [];
  for (const n0 of S){ if (vis.has(n0)) continue; vis.add(n0); const c = [n0];
    for (let q = 0; q < c.length; q++){ const n = c[q], x = n % W; for (const [dx, dy] of V4){ if (x + dx < 0 || x + dx >= W) continue; const k = n + dx + dy*W; if (S.has(k) && !vis.has(k)){ vis.add(k); c.push(k); } } }
    out.push(c); }
  return out;
}
/* até onde se anda a partir de n0, com nao(n) = barrado */
function alcance(m, n0, nao){
  const W = m.w, vis = new Set([n0]), f = [n0];
  for (let q = 0; q < f.length; q++){ const n = f[q], x = n % W; for (const [dx, dy] of V4){ if (x + dx < 0 || x + dx >= W) continue; const k = n + dx + dy*W; if (k < 0 || k >= m.grid.length || m.grid[k] === '0' || vis.has(k) || nao(k)) continue; vis.add(k); f.push(k); } }
  return vis;
}
function gerar(m, rng, o){
  if (tem(m) || !m.rooms || m.rooms.length < 3) return false;
  for (let t = 0; t < 60; t++){ const r = tentar(m, rng, o); if (r){ m.vaos = {}; r.vao.forEach(n => { m.vaos[n] = o.v; }); m.pontes = r.pontes; return true; } }
  return false;
}
function tentar(m, rng, o){
  const W = m.w, H = m.h, G = m.grid, larg = o.larg || 2, chao = n => G[n] !== '0', fora = new Set([0, ...(o.fora || [])]);
  const naSala = (r, x, y) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
  const alvos = m.rooms.map((r, i) => i).filter(i => !fora.has(i) && Math.min(m.rooms[i].w, m.rooms[i].h) >= 7); if (!alvos.length) return null;
  const A = m.rooms[rng.pick(alvos)], vert = rng.chance(.5), L = vert ? H : W, lim = vert ? W : H;
  /* a linha: passa pelo meio da sala sorteada e vai para os dois lados mudando de rumo aos poucos */
  const meio = vert ? A.x + Math.floor(A.w/2) : A.y + Math.floor(A.h/2), ini = vert ? A.y + (A.h >> 1) : A.x + (A.w >> 1), pos = new Array(L);
  pos[ini] = meio - (larg >> 1) + rng.int(-1, 1);
  [1, -1].forEach(s => { let p = pos[ini], rumo = rng.pick([-1, 0, 1]); for (let k = ini + s; k >= 0 && k < L; k += s){ if (!o.reto){ if (rng.chance(.12)) rumo = rng.pick([-1, 0, 0, 1]); if (rumo && rng.chance(.35)) p += rumo; } pos[k] = p; } });
  const porta = new Set((m.doors || []).map(d => d.y*W + d.x)), pertoPorta = (x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (porta.has((y + b)*W + x + a)) return true; return false; };
  let faixa = new Set();
  for (let k = 1; k < L - 1; k++) for (let j = 0; j < larg; j++){ const p = pos[k] + j; if (p < 1 || p >= lim - 1) continue; const x = vert ? p : k, y = vert ? k : p, n = y*W + x; if (chao(n)) faixa.add(n); }
  const vao = new Set();
  for (const c of pedacos(faixa, W)){
    const salas = new Set(); let nCorr = 0, ruim = false;
    c.forEach(n => { const x = n % W, y = (n - x)/W, i = m.rooms.findIndex(r => naSala(r, x, y)); if (i >= 0) salas.add(i); else nCorr++; if (pertoPorta(x, y)) ruim = true; });
    if (ruim || nCorr > larg*3 || [...salas].some(i => fora.has(i)) || (salas.size ? c.length < 6 : c.length < larg)) continue; /* não corre ao longo de um corredor nem passa na porta */
    /* a sala fica com dois lados de verdade: vão raspando na parede não entra */
    const cS = new Set(c); let raspa = false;
    salas.forEach(i => { const r = m.rooms[i], S = new Set(); for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++){ const n = y*W + x; if (chao(n) && !cS.has(n)) S.add(n); } if (pedacos(S, W).filter(p => p.length >= 10).length < 2) raspa = true; });
    if (raspa) continue;
    c.forEach(n => vao.add(n));
  }
  if (![...vao].some(n => naSala(A, n % W, Math.floor(n / W)))) return null;
  /* ilhotas de até 3 quadrados entre o vão e a parede viram vão */
  const chaoS = new Set(); for (let n = 0; n < G.length; n++) if (chao(n)) chaoS.add(n);
  const firme = () => { const S = new Set(chaoS); vao.forEach(n => S.delete(n)); return S; };
  for (const c of pedacos(firme(), W)) if (c.length <= 3 && !c.some(n => porta.has(n)) && c.some(n => V4.some(([dx, dy]) => vao.has(n + dx + dy*W)))) c.forEach(n => vao.add(n));
  if ([...vao].some(n => pertoPorta(n % W, Math.floor(n / W)))) return null;
  /* uma ponte para cada lugar cortado: os lados do vão naquele lugar (até 3 quadrados em volta) ficam ligados ali mesmo */
  const pontes = [], usada = new Set();
  for (const K of pedacos(vao, W)){
    const kS = new Set(K), salas = new Set(K.map(n => m.rooms.findIndex(r => naSala(r, n % W, Math.floor(n / W)))).filter(i => i >= 0)), perto = new Set();
    K.forEach(n => { const x = n % W, y = Math.floor(n / W); for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++){ const i = x + a, j = y + b, k = j*W + i; if (i >= 0 && j >= 0 && i < W && j < H && chao(k)) perto.add(k); } });
    salas.forEach(i => { const r = m.rooms[i]; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (chao(y*W + x)) perto.add(y*W + x); });
    vao.forEach(n => perto.delete(n));
    const lados = pedacos(perto, W).filter(c => c.some(n => V4.some(([dx, dy]) => kS.has(n + dx + dy*W)))), dono = new Map(); lados.forEach((c, i) => c.forEach(n => dono.set(n, i)));
    if (salas.size && lados.length > 4) return null;
    const grupo = lados.map((_, i) => i), raiz = i => grupo[i] === i ? i : raiz(grupo[i]);
    while (new Set(grupo.map((_, i) => raiz(i))).size > 1){
      const cand = [];
      dono.forEach((i, n) => { [[1, 0], [0, 1]].forEach(([dx, dy]) => { const passo = dx + dy*W, c = []; let k = n + passo; while (kS.has(k) && c.length <= larg + 2){ c.push(k); k += passo; }
        if (!c.length || c.length > larg + 2 || !dono.has(k) || raiz(dono.get(k)) === raiz(i) || c.some(q => usada.has(q))) return;
        /* longe das paredes de lado: a ponte fica no meio do vão, não raspando na parede */
        const lado = dx ? W : 1, livres = [1, 2, 3].filter(z => kS.has(c[0] + lado*z)).length + [1, 2, 3].filter(z => kS.has(c[0] - lado*z)).length; cand.push({c, o:dx ? 'h' : 'v', a:i, b:dono.get(k), lado, nota:c.length*4 - livres + rng.f()*2}); }); });
      if (!cand.length) return null;
      const p = cand.sort((a, b) => a.nota - b.nota)[0], cels = [...p.c];
      /* às vezes com 2 quadrados de largura */
      if (rng.chance(.4)) for (const s of rng.chance(.5) ? [p.lado, -p.lado] : [-p.lado, p.lado]){ const x = p.c.map(n => n + s), passo = p.o === 'h' ? 1 : W; if (x.every(n => kS.has(n) && !usada.has(n)) && dono.has(x[0] - passo) && dono.has(x[x.length - 1] + passo)){ cels.push(...x); break; } }
      cels.forEach(n => usada.add(n)); grupo[raiz(p.a)] = raiz(p.b);
      pontes.push({i:'p' + (pontes.length + 1), c:cels.sort((a, b) => a - b), o:p.o, m:rng.pick(o.mats || ['madeira'])});
      if (pontes.length > 8) return null;
    }
  }
  if (!pontes.length) return null;
  /* confere: tudo a que se chegava andando continua ligado, com as portas secretas fechadas e com elas abertas */
  const e = m.rooms[0], n0 = (e.y + (e.h >> 1))*W + e.x + (e.w >> 1); if (!chao(n0)) return null; /* o meio da entrada: na beira das clareiras há quadrados soltos */
  const sec = new Set((m.doors || []).filter(d => d.t === 'secreta').map(d => d.y*W + d.x)), agua = n => vao.has(n) && !usada.has(n);
  for (const S of [sec, new Set()]){ const antes = alcance(m, n0, n => S.has(n)), depois = alcance(m, n0, n => S.has(n) || agua(n)); for (const n of antes) if (!agua(n) && !depois.has(n)) return null; }
  return {vao:[...vao].sort((a, b) => a - b), pontes};
}

/* ---------------- desenho ---------------- */
const COR = {r:['#2f6f96', '#63a9cc'], l:['#a8320f', '#ffb13b'], a:['#0b090c', '#2b2430']};
function desenhar(x, c, m, oculto, op){
  if (!tem(m)) return; op = op || {};
  const W = m.w, esc = n => !!(oculto && oculto.has(n)), cel = Object.keys(m.vaos).map(Number).filter(n => !esc(n));
  x.save(); x.lineJoin = 'round';
  if (!op.semVao){
    x.globalAlpha = op.alfa || 1;
    cel.forEach(n => { x.fillStyle = COR[tipo(m, n)][0]; x.fillRect((n % W)*c, Math.floor(n / W)*c, c + .5, c + .5); });
    if (c >= 5) cel.forEach(n => { const i = n % W, j = Math.floor(n / W), px = i*c, py = j*c, t = tipo(m, n), s = (i*7 + j*13) % 5; x.strokeStyle = COR[t][1]; x.fillStyle = COR[t][1]; x.lineWidth = Math.max(.8, c*.06);
      if (t === 'a'){ x.globalAlpha = (op.alfa || 1)*.6; x.beginPath(); x.arc(px + c*(.25 + s*.12), py + c*(.7 - s*.1), c*.05, 0, Math.PI*2); x.fill(); x.globalAlpha = op.alfa || 1; return; }
      const oy = py + c*(.3 + s*.09); x.beginPath(); x.moveTo(px + c*.12, oy); x.quadraticCurveTo(px + c*.31, oy - c*.16, px + c*.5, oy); x.quadraticCurveTo(px + c*.69, oy + c*.16, px + c*.88, oy); x.stroke(); });
    /* margem: sombra do lado de dentro da borda */
    const viz = [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]];
    x.lineCap = 'round'; x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = Math.max(1.5, c*.16); x.beginPath();
    cel.forEach(n => { const i = n % W, j = Math.floor(n / W), t = tipo(m, n); viz.forEach(([dx, dy, a, b, e, f]) => { if (tipo(m, (j + dy)*W + i + dx) === t) return; x.moveTo((i + a)*c, (j + b)*c); x.lineTo((i + e)*c, (j + f)*c); }); });
    x.stroke(); x.globalAlpha = 1;
  }
  (m.pontes || []).forEach(p => { if (p.c.some(esc)) return; desenhaPonte(x, c, W, p, p.i === op.sel); });
  x.restore();
}
function caixa(W, p){ const xs = p.c.map(n => n % W), ys = p.c.map(n => Math.floor(n / W)); return {x:Math.min(...xs), y:Math.min(...ys), w:Math.max(...xs) - Math.min(...xs) + 1, h:Math.max(...ys) - Math.min(...ys) + 1}; }
function desenhaPonte(x, c, W, p, sel){
  const [cor, esc_] = {madeira:['#8a5a32', '#3b2614'], pedra:['#a39d92', '#4a453e'], corda:['#a98652', '#4b3719']}[p.m] || ['#8a5a32', '#3b2614'], h = p.o === 'h', S = new Set(p.c);
  /* n inteiro abaixada; levantada ou quebrada: só um toco em cada margem */
  const faixa = (n, de, ate) => { const px = (n % W)*c, py = Math.floor(n / W)*c, g = c*.07; x.fillStyle = cor;
    if (h) x.fillRect(px + c*de, py + g, c*(ate - de) + (ate === 1 ? .5 : 0), c - g*2); else x.fillRect(px + g, py + c*de, c - g*2, c*(ate - de) + (ate === 1 ? .5 : 0));
    x.strokeStyle = esc_; x.lineWidth = Math.max(.8, c*.05); x.beginPath();
    for (let k = Math.ceil(de*4 - .01); k <= ate*4 + .01; k++){ const v = c*k/4; if (h){ x.moveTo(px + v, py + g); x.lineTo(px + v, py + c - g); } else { x.moveTo(px + g, py + v); x.lineTo(px + c - g, py + v); } }
    if (h){ if (!S.has(n - W)){ x.moveTo(px + c*de, py + g); x.lineTo(px + c*ate, py + g); } if (!S.has(n + W)){ x.moveTo(px + c*de, py + c - g); x.lineTo(px + c*ate, py + c - g); } }
    else { if (!S.has(n - 1)){ x.moveTo(px + g, py + c*de); x.lineTo(px + g, py + c*ate); } if (!S.has(n + 1)){ x.moveTo(px + c - g, py + c*de); x.lineTo(px + c - g, py + c*ate); } }
    x.stroke(); };
  if (!p.e) p.c.forEach(n => faixa(n, 0, 1));
  else p.c.forEach(n => { const ant = S.has(n - (h ? 1 : W)), dep = S.has(n + (h ? 1 : W)); if (!ant) faixa(n, 0, p.e === 'quebrada' ? .35 : .2); if (!dep) faixa(n, p.e === 'quebrada' ? .65 : .8, 1); });
  const q = caixa(W, p);
  if (p.e || sel){ x.save(); x.strokeStyle = sel ? '#ffd257' : p.e === 'quebrada' ? '#d0483a' : '#e0b555'; x.lineWidth = Math.max(1.2, c*(sel ? .12 : .07)); if (!sel) x.setLineDash([Math.max(2, c*.2), Math.max(2, c*.15)]); x.strokeRect(q.x*c + 1, q.y*c + 1, q.w*c - 2, q.h*c - 2); x.restore(); }
}
return {TIPOS, MATS, tem, assin, tipo, altura, ponteEm, bloq, limpar, pintar, por, queda, dados, desenhar, gerar, alcance};
})();
