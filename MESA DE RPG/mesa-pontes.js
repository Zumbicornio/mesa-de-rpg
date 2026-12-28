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
return {TIPOS, MATS, tem, assin, tipo, altura, ponteEm, bloq, limpar, pintar, por, queda, dados, desenhar};
})();
