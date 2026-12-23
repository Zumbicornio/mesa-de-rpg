/* Mesa de RPG — áreas de efeito (spec DOCUMENTOS/areas-magia-mapa.md).
   Carregado antes do script principal. Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html).

   Fase 1 (dados): forma = {f, t, l, pessoal, alc}
     f        'esfera' | 'cilindro' | 'cubo' | 'cone' | 'linha' | 'emanacao'
     t        metros: raio (esfera, cilindro), lado (cubo), comprimento (cone, linha) ou distância (emanação)
     l        largura da linha (padrão 1,5 m)
     pessoal  sai de quem usa (cone, linha, cubo que começa em você, emanação em volta de você)
     alc      alcance em metros até o ponto de origem (quando não é pessoal)
   As magias trazem a forma pronta em MESA_SPELL_ROLL[en].forma (gerada por FERRAMENTAS/srd/magias-rolagem.js).
   Monstros e itens leem do texto com deTexto().

   window.MESA_AREAS = {FORMAS, deTexto(texto), rot(forma), valida(forma),
                        gradeDe(masmorra), quadrados(forma, grade, toks), quem(forma, grade, toks), origemBorda(tok, ang), distancia(tok, forma),
                        cor(tipo), contorno(forma, toks), posicionar(forma, px, py, toks), precisaDono(forma)}
   O desenho no mapa e o arraste ficam no mesa-tokens.js (T.area); o Efeito em área (mesa-dano.js) abre e recebe quem ficou dentro. */
window.MESA_AREAS = (function(){
'use strict';
const FORMAS = {esfera:'Esfera', cilindro:'Cilindro', cubo:'Cubo', cone:'Cone', linha:'Linha', emanacao:'Emanação'};
const PESSOAL = {cone:1, linha:1, emanacao:1};
const N = s => +String(s).replace(',', '.');
const num = n => String(Math.round(n * 100) / 100).replace('.', ',');

/* "cada criatura num Cone de 18 m", "numa Linha de 27 m de comprimento e 1,5 m de largura", "numa Emanação de 3 m a partir do balor",
   "numa Esfera de 6 m de raio centrada num ponto a até 36 m", "num Cilindro de 3 m de raio e 12 m de altura", "num quadrado de 6 m" */
const RE = /\b(esferas?|cilindro|cubo|quadrado|cone|linha|emanação)\b[^.\d]{0,30}?(\d+(?:,\d+)?) ?m\b( de (?:raio|diâmetro))?/i;
const F = {esfera:'esfera', esferas:'esfera', cilindro:'cilindro', cubo:'cubo', quadrado:'cubo', cone:'cone', linha:'linha', 'emanação':'emanacao'};
function deTexto(texto){
  const t = String(texto || '').replace(/\s+/g, ' ');
  for (const frase of t.split(/(?<=\.) /)){
    if (/luz plena|penumbra|caiba|cabe num|até um cubo/i.test(frase)) continue;
    const m = RE.exec(frase); if (!m) continue;
    const f = F[m[1].toLowerCase()];
    if ((f === 'esfera' || f === 'cilindro') && !m[3]) continue;
    const o = {f, t:N(m[2]) / (m[3] && /diâmetro/i.test(m[3]) ? 2 : 1)};
    if (f === 'linha'){ const w = /linha de [\d,]+ ?m (?:de comprimento )?(?:por|e) (\d+(?:,\d+)?) ?m/i.exec(frase); o.l = w ? N(w[1]) : 1.5; }
    if (PESSOAL[f] || /(?:começa|parte|sai) (?:em|de) (?:você|si)/i.test(frase)) o.pessoal = true;
    else { const a = /a até (\d+(?:,\d+)?) ?m/i.exec(frase.slice(m.index + m[0].length)); if (a) o.alc = N(a[1]); }
    return valida(o);
  }
  return null;
}
/* forma vinda de fora (item do Homebrew, banco): só o que é válido */
function valida(o){
  if (!o || !FORMAS[o.f]) return null;
  const t = +o.t; if (!(t > 0 && t <= 1500)) return null;
  const r = {f:o.f, t:Math.round(t * 100) / 100};
  if (o.f === 'linha'){ const l = +o.l; r.l = l > 0 && l <= 60 ? Math.round(l * 100) / 100 : 1.5; }
  if (o.pessoal || PESSOAL[o.f]) r.pessoal = true;
  else if (+o.alc > 0) r.alc = Math.round(+o.alc * 10) / 10;
  if (o.alvo) r.alvo = true;
  return r;
}
function rot(o){
  if (!o) return '';
  if (o.f === 'esfera') return 'esfera de ' + num(o.t) + ' m de raio';
  if (o.f === 'cilindro') return 'cilindro de ' + num(o.t) + ' m de raio';
  if (o.f === 'cubo') return 'cubo de ' + num(o.t) + ' m';
  if (o.f === 'cone') return 'cone de ' + num(o.t) + ' m';
  if (o.f === 'linha') return 'linha de ' + num(o.t) + ' m por ' + num(o.l || 1.5) + ' m';
  if (o.f === 'emanacao') return 'emanação de ' + num(o.t) + ' m';
  return '';
}
/* ================= Fase 2: quem está dentro (só cálculo, sem tela) =================
   Unidades em quadrados de 1,5 m; o quadrado (i, j) ocupa [i, i+1] × [j, j+1] (y cresce para baixo).
   Posição da forma no mapa (vai junto de f, t, l):
     esfera, cilindro  x, y = a interseção da grade no centro (inteiros)
     cubo              x, y = o canto de cima à esquerda (inteiros); o lado é t
     cone, linha       ang = direção em graus (0 = leste, 90 = sul); de = tid de quem usa (a origem fica na borda dele, na direção ang),
                       ou x, y = o ponto de origem, sem ninguém
     emanacao          de = tid da criatura no centro; sem de, x, y = um quadrado (objeto, como a Esfera Flamejante)
   grade = {w, h, bloq} (bloq: Uint8Array w*h, 1 = parede ou porta fechada), de gradeDe(masmorra); sem grade, campo aberto sem limite.
   toks  = [{tid, x, y, tam}] do mesmo andar (o canto de cima à esquerda e o tamanho em quadrados).
   Regras: um quadrado entra se pelo menos metade dele está coberta (16 pontos, 8 ou mais dentro: Livro do Mestre);
   a linha da origem até o centro do quadrado não pode atravessar parede nem porta fechada (cobertura total, SRD);
   parede e porta fechada nunca fazem parte da área; criatura Grande ou maior entra se qualquer quadrado dela entrar. */
const Q = 1.5, ANG_CONE = Math.atan(0.5), AMOSTRA = [0.125, 0.375, 0.625, 0.875];
const rad = g => (+g || 0) * Math.PI / 180;
/* parede, porta fechada (as abertas ficam livres) */
function gradeDe(d){
  const m = d && d.mapa; if (!m || !m.w || !m.h) return null;
  const W = m.w, H = m.h, G = m.grid || '', bloq = new Uint8Array(W*H), ab = new Set(m.abertas || []);
  for (let n = 0; n < W*H; n++) if (G[n] === '0') bloq[n] = 1;
  (m.doors || []).forEach(p => { const n = p.y*W + p.x; if (p.t === 'janela' || !ab.has(n)) bloq[n] = 1; }); /* janela: a magia não passa */
  /* paredes finas (mesa-paredes.js): porta na linha fechada barra; quadrado cortado por parede em diagonal fica de fora, como parede */
  const PW = window.MESA_PAREDES, fin = PW ? PW.bloq(m, p => !PW.aberta(m, p)) : null;
  if (fin) fin.diag.forEach(n => { bloq[n] = 1; });
  return {w:W, h:H, bloq, fin};
}
const tokDe = (toks, tid) => (toks || []).find(t => t.tid === tid) || null;
/* ponto da borda do espaço do token na direção ang (o espaço é um quadrado de lado tam) */
function origemBorda(t, ang){
  const s = (t.tam || 1) / 2, cx = t.x + s, cy = t.y + s, dx = Math.cos(rad(ang)), dy = Math.sin(rad(ang));
  const k = s / Math.max(Math.abs(dx), Math.abs(dy)); return {x:cx + dx*k, y:cy + dy*k};
}
/* a forma pronta para a conta: origem, caixa onde procurar e o teste de ponto */
function preparar(fo, toks){
  const o = valida(fo); if (!o) return null;
  const T = o.t / Q, ang = rad(fo.ang), dx = Math.cos(ang), dy = Math.sin(ang), dono = fo.de ? tokDe(toks, fo.de) : null;
  if (o.f === 'esfera' || o.f === 'cilindro'){
    const cx = +fo.x, cy = +fo.y; if (!isFinite(cx) || !isFinite(cy)) return null;
    return {ox:cx, oy:cy, caixa:[cx - T, cy - T, cx + T, cy + T], dentro:(px, py) => Math.hypot(px - cx, py - cy) <= T + 1e-9};
  }
  if (o.f === 'cubo'){
    const x0 = Math.round(+fo.x), y0 = Math.round(+fo.y); if (!isFinite(x0) || !isFinite(y0)) return null;
    const ori = dono ? {x:dono.x + (dono.tam||1)/2, y:dono.y + (dono.tam||1)/2} : {x:x0 + T/2, y:y0 + T/2};
    return {ox:ori.x, oy:ori.y, caixa:[x0, y0, x0 + T, y0 + T], dentro:(px, py) => px >= x0 && px <= x0 + T && py >= y0 && py <= y0 + T};
  }
  if (o.f === 'cone' || o.f === 'linha'){
    const p = dono ? origemBorda(dono, fo.ang) : {x:+fo.x, y:+fo.y}; if (!isFinite(p.x) || !isFinite(p.y)) return null;
    const W2 = (o.l || Q) / Q / 2;
    const dentro = o.f === 'cone'
      ? (px, py) => { const u = (px - p.x)*dx + (py - p.y)*dy, v = -(px - p.x)*dy + (py - p.y)*dx; return u > 1e-9 && u <= T + 1e-9 && Math.abs(v) <= u * Math.tan(ANG_CONE) + 1e-9; }
      : (px, py) => { const u = (px - p.x)*dx + (py - p.y)*dy, v = -(px - p.x)*dy + (py - p.y)*dx; return u > 1e-9 && u <= T + 1e-9 && Math.abs(v) <= W2 + 1e-9; };
    const R = T + W2; return {ox:p.x, oy:p.y, caixa:[p.x - R, p.y - R, p.x + R, p.y + R], dentro};
  }
  if (o.f === 'emanacao'){
    const b = dono ? {x0:dono.x, y0:dono.y, x1:dono.x + (dono.tam||1), y1:dono.y + (dono.tam||1)}
      : isFinite(+fo.x) && isFinite(+fo.y) ? {x0:Math.floor(+fo.x), y0:Math.floor(+fo.y), x1:Math.floor(+fo.x) + 1, y1:Math.floor(+fo.y) + 1} : null;
    if (!b) return null;
    const dist = (px, py) => Math.hypot(Math.max(b.x0 - px, 0, px - b.x1), Math.max(b.y0 - py, 0, py - b.y1));
    return {ox:(b.x0 + b.x1)/2, oy:(b.y0 + b.y1)/2, caixa:[b.x0 - T, b.y0 - T, b.x1 + T, b.y1 + T],
      dentro:(px, py) => { const e = dist(px, py); return e > 1e-9 && e <= T + 1e-9; }}; /* a origem (a própria criatura) fica fora */
  }
  return null;
}
const bloqueia = (g, x, y) => !!g && (x < 0 || y < 0 || x >= g.w || y >= g.h || g.bloq[y*g.w + x] === 1);
/* a linha da origem até o centro do quadrado passa por parede ou porta fechada? (encostar na quina não conta) */
function coberto(g, ox, oy, i, j){
  if (!g) return false;
  const tx = i + .5, ty = j + .5, L = Math.hypot(tx - ox, ty - oy), n = Math.ceil(L / 0.1);
  for (let k = 1; k < n; k++){
    const px = ox + (tx - ox)*k/n, py = oy + (ty - oy)*k/n, ci = Math.floor(px), cj = Math.floor(py);
    if (ci === i && cj === j) continue;
    if (!bloqueia(g, ci, cj)) continue;
    const fx = px - ci, fy = py - cj; if (Math.min(fx, 1 - fx, fy, 1 - fy) > 0.02) return true;
  }
  return !!g.fin && window.MESA_PAREDES.corta(g.fin, ox, oy, tx, ty);
}
/* Set de "x,y" dos quadrados da área */
function quadrados(fo, grade, toks){
  const P = preparar(fo, toks), out = new Set(); if (!P) return out;
  let [x0, y0, x1, y1] = P.caixa; x0 = Math.floor(x0) - 1; y0 = Math.floor(y0) - 1; x1 = Math.ceil(x1) + 1; y1 = Math.ceil(y1) + 1;
  if (grade){ x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(grade.w - 1, x1); y1 = Math.min(grade.h - 1, y1); }
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++){
    if (bloqueia(grade, i, j)) continue;
    let n = 0; for (const a of AMOSTRA) for (const b of AMOSTRA) if (P.dentro(i + a, j + b)) n++;
    if (n < 8) continue;
    if (coberto(grade, P.ox, P.oy, i, j)) continue;
    out.add(i + ',' + j);
  }
  return out;
}
/* tids dos tokens com pelo menos um quadrado na área */
function quem(fo, grade, toks){
  const S = quadrados(fo, grade, toks);
  return (toks || []).filter(t => { const s = Math.max(1, t.tam || 1); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (S.has((t.x + i) + ',' + (t.y + j))) return true; return false; }).map(t => t.tid);
}
/* distância (em metros, como a régua: maior lado) do token de quem usa até a origem, para conferir o alcance */
function distancia(t, fo){
  if (!t || !isFinite(+fo.x) || !isFinite(+fo.y)) return 0;
  const s = t.tam || 1, dx = Math.max(t.x - fo.x, 0, fo.x - (t.x + s)), dy = Math.max(t.y - fo.y, 0, fo.y - (t.y + s));
  return Math.round(Math.max(dx, dy) * Q * 10) / 10;
}
/* alcance da magia (Fase 4): de quem conjura até o ponto de origem; no cubo, até o quadrado do cubo mais perto (o ponto fica numa face).
   Conta como a régua (diagonal = 1,5 m). 0 quando a forma sai de quem conjura ou ainda não tem lugar. */
function alcance(t, fo){
  if (!t || !fo || fo.pessoal || fo.f === 'emanacao' || !isFinite(+fo.x) || !isFinite(+fo.y)) return 0;
  if (fo.f !== 'cubo') return distancia(t, fo);
  const n = Math.max(1, Math.round((+fo.t || 0) / Q)), s = t.tam || 1, eixo = (p, tp, q, tq) => Math.max(0, q - (p + tp), p - (q + tq));
  return Math.round(Math.max(eixo(t.x, s, +fo.x, n), eixo(t.y, s, +fo.y, n)) * Q * 10) / 10;
}
/* ================= Fase 3: desenho ================= */
/* cor da área pelo tipo de dano */
const COR = {fogo:'#e8742a', frio:'#7cc8f2', 'elétrico':'#f2d14b', 'ácido':'#8fd14f', venenoso:'#5fbf6a', veneno:'#5fbf6a', 'necrótico':'#9a7be0', radiante:'#fff0a0',
  'psíquico':'#e070c8', trovejante:'#7f9cf5', energia:'#c58af9', contundente:'#c9b8a0', 'concussão':'#c9b8a0', cortante:'#c9b8a0', perfurante:'#c9b8a0'};
const cor = tipo => COR[String(tipo || '').toLowerCase()] || '#e0b555';
/* o contorno exato da forma, em quadrados: {circ:[cx, cy, r]} | {poli:[[x, y], ...]} | {ret:[x0, y0, x1, y1, raio da quina]} + a origem */
function contorno(fo, toks){
  const o = valida(fo); if (!o) return null;
  const T = o.t / Q, a = rad(fo.ang), dx = Math.cos(a), dy = Math.sin(a), dono = fo.de ? tokDe(toks, fo.de) : null;
  if (o.f === 'esfera' || o.f === 'cilindro'){ if (!isFinite(+fo.x) || !isFinite(+fo.y)) return null; return {circ:[+fo.x, +fo.y, T], ox:+fo.x, oy:+fo.y}; }
  if (o.f === 'cubo'){ const x0 = Math.round(+fo.x), y0 = Math.round(+fo.y); if (!isFinite(x0) || !isFinite(y0)) return null; return {ret:[x0, y0, x0 + T, y0 + T, 0], ox:x0 + T/2, oy:y0 + T/2}; }
  if (o.f === 'cone' || o.f === 'linha'){
    const p = dono ? origemBorda(dono, fo.ang) : {x:+fo.x, y:+fo.y}; if (!isFinite(p.x) || !isFinite(p.y)) return null;
    const nx = -dy, ny = dx, fim = [p.x + dx*T, p.y + dy*T], w = o.f === 'cone' ? T/2 : (o.l || Q)/Q/2;
    const pts = o.f === 'cone' ? [[p.x, p.y], [fim[0] + nx*w, fim[1] + ny*w], [fim[0] - nx*w, fim[1] - ny*w]]
      : [[p.x + nx*w, p.y + ny*w], [fim[0] + nx*w, fim[1] + ny*w], [fim[0] - nx*w, fim[1] - ny*w], [p.x - nx*w, p.y - ny*w]];
    return {poli:pts, ox:p.x, oy:p.y};
  }
  if (o.f === 'emanacao'){
    const b = dono ? [dono.x, dono.y, dono.x + (dono.tam||1), dono.y + (dono.tam||1)] : isFinite(+fo.x) && isFinite(+fo.y) ? [Math.floor(+fo.x), Math.floor(+fo.y), Math.floor(+fo.x) + 1, Math.floor(+fo.y) + 1] : null;
    if (!b) return null; return {ret:[b[0] - T, b[1] - T, b[2] + T, b[3] + T, T], ox:(b[0] + b[2])/2, oy:(b[1] + b[3])/2};
  }
  return null;
}
/* onde a forma fica quando o dedo está em (px, py) (em quadrados). Devolve a forma com x, y, ang e de atualizados.
   Cone, linha e cubo pessoal giram em volta de quem usa (de); emanação fica presa nele; o resto segue o dedo. */
function posicionar(fo, px, py, toks){
  const o = {...fo}, dono = o.de ? tokDe(toks, o.de) : null, T = (+o.t || 0) / Q;
  if (o.f === 'esfera' || o.f === 'cilindro'){ o.x = Math.round(px); o.y = Math.round(py); return o; }
  if (o.f === 'emanacao'){ if (!dono){ o.x = Math.floor(px); o.y = Math.floor(py); } return o; }
  if (o.f === 'cubo'){
    const n = Math.max(1, Math.round(T));
    if (o.pessoal && dono){ /* o cubo encosta numa face de quem usa, do lado do dedo */
      const s = dono.tam || 1, cx = dono.x + s/2, cy = dono.y + s/2, ddx = px - cx, ddy = py - cy, cl = (v, a, b) => Math.max(a, Math.min(b, v));
      if (Math.abs(ddx) >= Math.abs(ddy)){ o.x = ddx >= 0 ? dono.x + s : dono.x - n; o.y = cl(Math.round(py - n/2), dono.y - n + 1, dono.y + s - 1); }
      else { o.y = ddy >= 0 ? dono.y + s : dono.y - n; o.x = cl(Math.round(px - n/2), dono.x - n + 1, dono.x + s - 1); }
      return o;
    }
    o.x = Math.round(px - n/2); o.y = Math.round(py - n/2); return o;
  }
  if (o.f === 'cone' || o.f === 'linha'){
    if (dono){ const s = dono.tam || 1, cx = dono.x + s/2, cy = dono.y + s/2; if (Math.hypot(px - cx, py - cy) < 0.2) return o;
      o.ang = ((Math.round(Math.atan2(py - cy, px - cx) * 180 / Math.PI / 15) * 15) + 360) % 360; return o; }
    if (!isFinite(+o.x) || !isFinite(+o.y)){ o.x = Math.round(px); o.y = Math.round(py); return o; }
    if (Math.hypot(px - o.x, py - o.y) >= 0.2) o.ang = ((Math.round(Math.atan2(py - o.y, px - o.x) * 180 / Math.PI / 15) * 15) + 360) % 360;
    return o;
  }
  return o;
}
/* a forma precisa de alguém de onde sair (cone, linha, cubo pessoal, emanação) e ainda não tem */
const precisaDono = fo => !!fo && !fo.de && (fo.pessoal || fo.f === 'emanacao') && !(fo.f === 'emanacao' && isFinite(+fo.x));
return {FORMAS, deTexto, rot, valida, gradeDe, quadrados, quem, origemBorda, distancia, alcance, cor, contorno, posicionar, precisaDono};
})();
