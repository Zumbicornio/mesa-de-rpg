/* QG do Aventureiro — clima no mapa das masmorras (pedido de 27/12): chuva, tempestade, neve, neblina, brasas e areia.
   Camada animada no canvas #clima: por cima do mapa e por baixo do escuro da iluminação, das áreas e dos tokens (que ficam no canvas #tokens).
   É cenário: o efeito nas regras aparece só como lembrete, e a neblina não muda o que cada um enxerga.
   Carregado antes do script principal; o mesa-tokens.js chama window.MESA_CLIMA(M, X).
   Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html).

   Banco (sem regra nova): clima em tokens/<masmorra> e na cópia dos jogadores tokensPub/<masmorra>:
     {<andar>: {t: tipo, f: força 1 a 3, em: ['x,y', ...]}}; sem "em" = no mapa todo. Cada item de "em" é o quadrado do meio de uma sala marcada
     (e não o número dela: mexer na planta muda os números).
   Mapa todo: em lugar aberto (floresta, por exemplo) e com imagem de fundo cai em tudo; em masmorra fechada, só no chão, não na rocha.
   Jogador: nunca aparece nada em área escondida, nem o nome do clima se ele só cai em salas não reveladas. */
window.MESA_CLIMA = function(M, X){
'use strict';
const K_DEV = 'mesa-clima-fora', K_NAO = 'mesa-clima-nao', QUADRO = 55 /* ms entre quadros: uns 18 por segundo */, LADRILHO = 360;
const FORCA = ['', 'Fraca', 'Média', 'Forte'];
const CHUVA_F = 'Área levemente obscurecida: Desvantagem em Sabedoria (Percepção). A chuva forte apaga chamas abertas.';
const VENTO_F = 'Vento forte: Desvantagem em ataques à distância com armas; apaga chamas abertas; quem voa precisa pousar no fim do turno ou cai.';
const NADA = 'Só cenário: nenhum efeito nas regras.';
const TIPOS = {
  chuva:{n:'Chuva', i:'🌧️', ef:[NADA, NADA, CHUVA_F]},
  tempestade:{n:'Tempestade', i:'⛈️', ef:[CHUVA_F, CHUVA_F + ' ' + VENTO_F, CHUVA_F + ' ' + VENTO_F]},
  neve:{n:'Neve', i:'🌨️', ef:[NADA, NADA, 'Área levemente obscurecida: Desvantagem em Sabedoria (Percepção).']},
  neblina:{n:'Neblina', i:'🌫️', ef:['Área levemente obscurecida: Desvantagem em Sabedoria (Percepção) para ver algo ali.', 'Área levemente obscurecida: Desvantagem em Sabedoria (Percepção) para ver algo ali.', 'Área densamente obscurecida: quem tenta ver algo ali fica, na prática, Cego.']},
  brasas:{n:'Brasas', i:'🔥', ef:[NADA, NADA, NADA]},
  areia:{n:'Areia', i:'🏜️', ef:[NADA, 'Desvantagem em Sabedoria (Percepção). ' + VENTO_F, 'Desvantagem em Sabedoria (Percepção). ' + VENTO_F]}
};
const C = {ab:false, raf:0, ult:0, G:null, cl:null, area:null, chArea:'', custo:0, n:0, lento:false, vistoJog:{}, quadros:0};
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const le = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const grava = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch {} };
const desligado = () => le(K_DEV) === '1';
const menosMov = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/* ---------------- dados ---------------- */
function limpo(v){
  if (!v || typeof v !== 'object' || !Object.prototype.hasOwnProperty.call(TIPOS, v.t)) return null;
  const o = {t:v.t, f:Math.max(1, Math.min(3, Math.round(+v.f) || 2))};
  if (Array.isArray(v.em)) o.em = v.em.filter(p => typeof p === 'string' && /^\d{1,3},\d{1,3}$/.test(p)).slice(0, 200);
  return o;
}
const atual = d => d && d.id ? limpo((X.ler(d.id) || {})[d.andar || 0]) : null;
function gravar(d, cl){
  if (!X.mestre() || !d || !d.id) return false;
  if (!X.gravar(d.id, d.andar || 0, cl)){ M.toast('Os tokens desta masmorra ainda estão carregando. Tente de novo em instantes.'); return false; }
  return true;
}
const partes = r => [r, ...(r.partes || [])];
const meio = r => Math.floor(r.x + r.w / 2) + ',' + Math.floor(r.y + r.h / 2);
const naSala = (r, p) => { const [x, y] = p.split(',').map(Number); return partes(r).some(q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h); };
const marcada = (cl, r) => !!(cl && cl.em && cl.em.some(p => naSala(r, p)));

/* quadrados onde o clima aparece para esta pessoa */
function celulas(d, cl){
  const m = d.mapa, W = m.w, H = m.h, G = m.grid, oc = X.ocultas(d), s = new Uint8Array(W * H);
  if (!cl.em){
    const tudo = m.fundo ? X.mestre() : X.aberto(d); /* lugar aberto: cair também na parte escondida não mostra nada (lá o jogador vê só a mata) */
    for (let n = 0; n < W * H; n++) if (tudo || (G[n] !== '0' && !(oc && oc.has(n)))) s[n] = 1;
    if (m.fundo && !tudo){ /* imagem de fundo: o jogador vê o chão e um quadrado em volta (mesma conta do desenhaFundo) */
      const b = s.slice(); for (let n = 0; n < W * H; n++) if (b[n]) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++){ const p = n % W + i, q = Math.floor(n / W) + j; if (p >= 0 && q >= 0 && p < W && q < H) s[q * W + p] = 1; } }
    return s;
  }
  m.rooms.forEach((r, i) => { if (!marcada(cl, r) || !X.visivel(d, i)) return;
    partes(r).forEach(q => { for (let y = Math.max(0, q.y); y < Math.min(H, q.y + q.h); y++) for (let x = Math.max(0, q.x); x < Math.min(W, q.x + q.w); x++){ const n = y * W + x; if (G[n] !== '0' && !(oc && oc.has(n))) s[n] = 1; } }); });
  return s;
}
/* o jogador só fica sabendo do clima que cai em algum lugar que ele já pode ver */
const aVista = (d, cl) => !!cl && (X.mestre() || !cl.em || d.mapa.rooms.some((r, i) => marcada(cl, r) && X.visivel(d, i)));
function recorte(d, cl, c){
  const s = celulas(d, cl), W = d.mapa.w, H = d.mapa.h, p = new Path2D(); let n = 0;
  const ab = new Map(); /* faixas iguais em linhas seguidas viram um retângulo só */
  for (let y = 0; y <= H; y++){
    const L = new Set();
    if (y < H) for (let x = 0; x < W;){ if (!s[y * W + x]){ x++; continue; } let f = x; while (f < W && s[y * W + f]) f++; L.add(x + ',' + f); n += f - x; x = f; }
    for (const [k, y0] of ab) if (!L.has(k)){ const [a, b] = k.split(',').map(Number); p.rect(a * c, y0 * c, (b - a) * c + .4, (y - y0) * c + .4); ab.delete(k); }
    L.forEach(k => { if (!ab.has(k)) ab.set(k, y); });
  }
  return {p, n};
}

/* ---------------- desenho ----------------
   As gotas não ficam guardadas: a posição sai do tempo e do número da gota, dentro de um ladrilho que se repete. Rolar o mapa não muda nada e só se
   desenha a parte que está na tela. */
const ale = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const mod = (a, b) => ((a % b) + b) % b;
function espalhar(v, n, vx, vy, t, fn, sem){
  const L = LADRILHO;
  for (let i = 0; i < n; i++){
    const k = .75 + ale(i, sem + 3) * .5, bx = mod(ale(i, sem) * L + vx * k * t, L), by = mod(ale(i, sem + 1) * L + vy * k * t, L);
    for (let y = Math.floor((v.y - by) / L) * L + by; y < v.y + v.h + 30; y += L) for (let x = Math.floor((v.x - bx) / L) * L + bx; x < v.x + v.w + 30; x += L) fn(x, y, i, k);
  }
}
const veu = (x, v, cor) => { x.fillStyle = cor; x.fillRect(v.x, v.y, v.w, v.h); };
let bolha = null;
function nuvem(){
  if (bolha) return bolha; bolha = document.createElement('canvas'); bolha.width = bolha.height = 128; const x = bolha.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(222,228,234,.9)'); g.addColorStop(.5, 'rgba(214,221,229,.45)'); g.addColorStop(1, 'rgba(210,218,226,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return bolha;
}
function gotas(x, v, f, t, s, vento, sem){
  const n = [0, 45, 90, 150][f], comp = (9 + f * 3) * s, vy = 620 * s, vx = -vento * s, q = Math.hypot(vx, vy);
  x.strokeStyle = 'rgba(200,222,246,.78)'; x.lineWidth = Math.max(1, 1.25 * s); x.lineCap = 'round'; x.beginPath();
  espalhar(v, n, vx, vy, t, (a, b, i, k) => { x.moveTo(a, b); x.lineTo(a - vx / q * comp * k, b - vy / q * comp * k); }, sem);
  x.stroke();
  /* respingos no chão: cada um nasce, abre e some no mesmo lugar */
  x.strokeStyle = 'rgba(205,224,245,.5)'; x.lineWidth = 1; x.beginPath();
  espalhar(v, Math.round(n * .45), 0, 0, 0, (a, b, i) => { const fase = mod(t * 2.2 + ale(i, 40), 1), r = (1 + fase * 3.5) * s; if (fase < .7){ x.moveTo(a + r, b); x.ellipse(a, b, r, r * .5, 0, 0, Math.PI * 2); } }, sem + 50);
  x.stroke();
}
const PINTA = {
  chuva(x, v, f, t, s){ veu(x, v, `rgba(28,44,70,${[0, .08, .14, .22][f]})`); gotas(x, v, f, t, s, 90, 1); },
  tempestade(x, v, f, t, s, parado){
    veu(x, v, `rgba(16,26,48,${[0, .2, .27, .34][f]})`); gotas(x, v, Math.min(3, f + 1), t, s, 260, 7);
    /* clarão suave e raro (um a cada 9 s, sem piscar) */
    const k = mod(t, 9); if (!parado && k < .5) veu(x, v, `rgba(214,226,255,${(.2 * (1 - k / .5)).toFixed(3)})`); },
  neve(x, v, f, t, s){
    veu(x, v, `rgba(226,236,246,${[0, .07, .13, .22][f]})`); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath();
    espalhar(v, [0, 60, 125, 220][f], -14 * f * s, 42 * s, t, (a, b, i, k) => { const r = (.9 + ale(i, 9) * 1.5) * s, px = a + Math.sin(t * 1.3 + i) * 5 * s; x.moveTo(px + r, b); x.arc(px, b, r, 0, Math.PI * 2); }, 13);
    x.fill(); },
  neblina(x, v, f, t){
    veu(x, v, `rgba(205,213,221,${[0, .1, .2, .34][f]})`); const b = nuvem(); x.globalAlpha = [0, .4, .55, .75][f];
    const L = LADRILHO; for (let i = 0; i < 5; i++){ const r = 130 + ale(i, 21) * 90, bx = mod(ale(i, 22) * L + (6 + 8 * ale(i, 23)) * t, L), by = mod(ale(i, 24) * L + Math.sin(t * .12 + i * 2) * 16, L);
      for (let y = Math.floor((v.y - by - r) / L) * L + by; y < v.y + v.h + r; y += L) for (let a = Math.floor((v.x - bx - r) / L) * L + bx; a < v.x + v.w + r; a += L) x.drawImage(b, a - r, y - r * .7, r * 2, r * 1.4); }
    x.globalAlpha = 1; },
  brasas(x, v, f, t, s){
    veu(x, v, `rgba(96,34,10,${[0, .08, .14, .2][f]})`);
    [['rgba(255,150,50,.28)', 2.6], ['rgba(255,196,96,.95)', 1]].forEach(([cor, g]) => { x.fillStyle = cor; x.beginPath();
      espalhar(v, [0, 40, 80, 140][f], 12 * s, -36 * s, t, (a, b, i, k) => { const r = (1 + ale(i, 31) * 1.2) * s * g * (.65 + .35 * Math.sin(t * 5 + i * 1.7)), px = a + Math.sin(t * 1.6 + i) * 7 * s; x.moveTo(px + r, b); x.arc(px, b, r, 0, Math.PI * 2); }, 29); x.fill(); }); },
  areia(x, v, f, t, s){
    veu(x, v, `rgba(196,152,86,${[0, .12, .22, .34][f]})`); x.strokeStyle = 'rgba(246,220,166,.75)'; x.lineWidth = Math.max(1, 1.1 * s); x.beginPath();
    espalhar(v, [0, 45, 95, 160][f], 330 * s, 34 * s, t, (a, b, i, k) => { x.moveTo(a, b); x.lineTo(a - (6 + 9 * k) * s, b - .8 * s); }, 37); x.stroke(); }
};
/* parte do mapa que está na tela (rolagem do quadro e da página), em pixels do mapa; null = nada à vista */
function janela(G){
  const a = G.cv.getBoundingClientRect(), b = G.mapa.parentElement.getBoundingClientRect();
  const x0 = Math.max(a.left, b.left, 0), y0 = Math.max(a.top, b.top, 0), x1 = Math.min(a.right, b.right, innerWidth), y1 = Math.min(a.bottom, b.bottom, innerHeight);
  return x1 - x0 < 1 || y1 - y0 < 1 ? null : {x:x0 - a.left, y:y0 - a.top, w:x1 - x0, h:y1 - y0};
}
const parado = () => C.lento || menosMov();
function quadro(ts){
  const {G, cl, area} = C, cv = G && G.cv; if (!cv || !cv.isConnected || !cl) return false;
  const fixo = parado(), v = fixo ? {x:0, y:0, w:G.cssW, h:G.cssH} : janela(G); if (!v) return true;
  const x = cv.getContext('2d'), k = cv.width / G.cssW, t0 = performance.now();
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(k, 0, 0, k, 0, 0);
  if (area.n){ x.save(); x.clip(area.p); PINTA[cl.t](x, v, cl.f, fixo ? 3 : ts / 1000, Math.max(.65, Math.min(1.7, G.c / 18)), fixo); x.restore(); }
  C.quadros++;
  /* aparelho lento: se desenhar ou esperar o próximo quadro pesa demais, o clima fica parado até recarregar a página */
  if (!fixo){ C.custo += Math.max(performance.now() - t0 > 14 ? 1 : 0, C.ult && ts - C.ult > 170 && ts - C.ult < 1500 ? 1 : 0); if (++C.n >= 40){ if (C.custo > 24){ C.lento = true; quadro(ts); } C.custo = C.n = 0; } }
  return true;
}
function rodar(){
  if (C.raf) return;
  const passo = ts => { C.raf = 0; if (!C.cl || parado() || !C.G.cv.isConnected) return; if (ts - C.ult >= QUADRO){ if (!quadro(ts)) return; C.ult = ts; } C.raf = requestAnimationFrame(passo); };
  C.raf = requestAnimationFrame(passo);
}
/* chamado a cada desenho dos tokens */
function pintar(){
  const cv = document.getElementById('clima'); if (!cv) return;
  if (X.arrastando() && C.cl && C.G && C.G.cv === cv) return; /* arrastando um token: a chuva segue, sem refazer a conta das áreas */
  const g = X.geo(), d = g && g.d, cl0 = g && !cv.parentElement.classList.contains('mt-on') ? atual(d) : null, cl = cl0 && aVista(d, cl0) ? cl0 : null;
  /* jogador: o mestre ligou, trocou ou tirou o clima -> o aviso embaixo do mapa muda (só o canvas é redesenhado quando os tokens chegam) */
  if (g && !X.mestre()){ const k = d.id + '|' + (d.andar || 0), z = cl ? cl.t + cl.f : ''; if (C.vistoJog[k] !== undefined && C.vistoJog[k] !== z) setTimeout(X.render); C.vistoJog[k] = z; }
  if (!cl || desligado()){ C.cl = null; if (cv.width !== 1){ cv.width = cv.height = 1; cv.style.width = cv.style.height = '1px'; } return; }
  const {cssW, cssH, c} = g, k = Math.min(1.5, window.devicePixelRatio || 1, 2600 / Math.max(cssW, cssH)), W = Math.round(cssW * k), H = Math.round(cssH * k);
  if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; } cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
  const oc = X.ocultas(d), ch = JSON.stringify([d.id, d.andar || 0, cl.em || 0, c, X.mestre(), X.aberto(d), d.mapa.grid, d.mapa.rooms, !!d.mapa.fundo, d.mapa.rooms.map((r, i) => X.visivel(d, i) ? 1 : 0), oc ? [...oc] : 0]);
  if (ch !== C.chArea){ C.area = recorte(d, cl, c); C.chArea = ch; }
  C.G = {cv, d, cssW, cssH, c, mapa:g.mapa}; C.cl = cl; quadro(performance.now()); if (!parado()) rodar();
}

/* ---------------- viagem: o clima do dia vira sugestão ---------------- */
function sugestao(d, cl){
  const v = M.climaViagem && M.climaViagem(); if (!v || !v.mp || !TIPOS[v.mp[0]]) return null;
  if (cl && cl.t === v.mp[0] && cl.f === v.mp[1]) return null;
  return v;
}
const chaveSug = (d, v) => d.id + '|' + (d.andar || 0) + '|' + v.dia;
const sugHtml = (v, fechar) => `<span class="row cl-sug" style="gap:6px;flex-wrap:wrap;align-items:center"><span class="small">Hoje na viagem: <b>${h(v.txt.toLowerCase())}</b>.</span><button class="btn sm" data-act="tok-cl-viagem">${TIPOS[v.mp[0]].i} Usar neste mapa</button>${fechar ? '<button class="btn sm" data-act="tok-cl-nao" aria-label="Não usar o clima da viagem">✕</button>' : ''}</span>`;

/* ---------------- tela ---------------- */
const nome = cl => `${TIPOS[cl.t].n} ${FORCA[cl.f].toLowerCase()}${cl.t === 'brasas' ? 's' : ''}`;
const botaoDev = () => `<button class="btn sm" data-act="tok-cl-dev" aria-pressed="${!desligado()}" title="Vale só para este aparelho">${desligado() ? 'Mostrar a animação aqui' : 'Desligar a animação aqui'}</button>`;
function barra(d){
  if (!d || !d.id || !d.mapa) return '';
  const cl = atual(d);
  if (!X.mestre()) return '';
  const v = !cl && !C.ab ? sugestao(d, cl) : null;
  return `<button class="btn sm${cl ? ' pri' : ''}" data-act="tok-cl" aria-expanded="${C.ab}" title="Chuva, neve, neblina e outros por cima do mapa, para todos">${cl ? TIPOS[cl.t].i + ' ' + nome(cl) : '🌦️ Clima'}</button>${v && le(K_NAO) !== chaveSug(d, v) ? sugHtml(v, true) : ''}`;
}
function painel(d){
  if (!d || !d.id || !d.mapa) return '';
  const cl = atual(d);
  if (!X.mestre()) return aVista(d, cl) ? `<div class="tokbar cl-aviso"><span class="small"><b>${TIPOS[cl.t].i} ${nome(cl)}</b>${cl.em ? ' em parte do mapa' : ''}. <span class="muted">${h(TIPOS[cl.t].ef[cl.f - 1])}</span></span>${botaoDev()}</div>` : '';
  if (!C.ab) return '';
  const v = sugestao(d, cl), bt = (on, act, val, txt, rot) => `<button class="btn sm${on ? ' pri' : ''}" data-act="${act}" data-v="${val}" aria-pressed="${on}"${rot ? ` aria-label="${rot}"` : ''}>${txt}</button>`;
  return `<div class="tokbar cl-painel" role="group" aria-label="Clima no mapa">
    ${v ? sugHtml(v) : ''}
    <span class="row" style="gap:6px;flex-wrap:wrap">${bt(!cl, 'tok-cl-t', '', 'Nenhum')}${Object.entries(TIPOS).map(([k, x]) => bt(!!cl && cl.t === k, 'tok-cl-t', k, x.i + ' ' + x.n)).join('')}</span>
    ${cl ? `<span class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><span class="muted small">Força</span>${[1, 2, 3].map(n => bt(cl.f === n, 'tok-cl-f', n, FORCA[n])).join('')}</span>
    <span class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><span class="muted small">Onde</span>${bt(!cl.em, 'tok-cl-em', 'todo', 'Mapa todo')}${bt(!!cl.em, 'tok-cl-em', 'salas', 'Só nas que eu marcar')}</span>
    ${cl.em ? `<span class="row" style="gap:5px;flex-wrap:wrap">${d.mapa.rooms.map((r, i) => bt(marcada(cl, r), 'tok-cl-sala', i, i + 1, h((d.salas[i] || {}).nome || '') + ' ' + (i + 1))).join('')}</span>${d.mapa.rooms.some(r => marcada(cl, r)) ? '' : '<span class="small" style="color:var(--gold2)">Toque no número de cada sala onde o clima deve aparecer.</span>'}` : ''}
    <span class="small"><b>Lembrete:</b> ${h(TIPOS[cl.t].ef[cl.f - 1])} <span class="muted">O QG não aplica sozinho.</span></span>` : '<span class="small muted">Todos veem o clima que você escolher. Ele aparece por baixo dos tokens.</span>'}
    <span class="row" style="gap:6px;flex-wrap:wrap">${cl ? botaoDev() : ''}<button class="btn sm" data-act="tok-cl">Fechar</button></span></div>`;
}
function acao(a, el, d){
  if (!a.startsWith('tok-cl')) return false; const v = el && el.dataset ? el.dataset.v : '';
  if (a === 'tok-cl-dev'){ grava(K_DEV, desligado() ? '' : '1'); X.render(); return true; }
  if (!X.mestre() || !d || !d.id) return true;
  const cl = atual(d);
  if (a === 'tok-cl') C.ab = !C.ab;
  else if (a === 'tok-cl-t'){ if (!v) gravar(d, null); else if (TIPOS[v]) gravar(d, {...(cl || {f:2}), t:v}); }
  else if (a === 'tok-cl-viagem'){ const s = sugestao(d, cl); if (s) gravar(d, {...(cl || {}), t:s.mp[0], f:s.mp[1]}); }
  else if (a === 'tok-cl-nao'){ const s = sugestao(d, cl); if (s) grava(K_NAO, chaveSug(d, s)); }
  else if (cl && a === 'tok-cl-f') gravar(d, {...cl, f:+v});
  else if (cl && a === 'tok-cl-em'){ const n = {...cl}; if (v === 'todo') delete n.em; else n.em = cl.em || []; gravar(d, n); }
  else if (cl && cl.em && a === 'tok-cl-sala'){ const r = d.mapa.rooms[+v]; if (r) gravar(d, {...cl, em:marcada(cl, r) ? cl.em.filter(p => !naSala(r, p)) : [...cl.em, meio(r)]}); }
  X.render(); return true;
}
return {pintar, barra, painel, acao, teste:{C, TIPOS, atual, celulas, limpo, sugestao, parado, meio}};
};
