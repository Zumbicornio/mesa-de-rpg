/* Iluminação dinâmica nas masmorras (teste).
   window.MESA_LUZ(M, X) devolve o módulo. X vem do gerador de masmorras (MAS):
   mapa(), mestre(), render(), mudou() (salva o que os jogadores veem), tema(d), dv(fichaId) = visão no escuro em metros,
   luzExtra(fichaId) = luz de um item aceso da ficha ({b, f} em quadrados, ou null).
   Dados guardados na masmorra:
     d.luz = {on, amb:'escuro'|'penumbra'|'claro', pj:{fichaId:'tocha'|...}, indiv} (indiv: cada jogador vê só pelo próprio personagem; padrão ligado, só false desliga)
     mapa de cada andar: m.luzes = [{x,y}] (tochas que o mestre põe; as importadas de um mapa VTT trazem também b e f, o alcance
     em quadrados), m.abertas = [índices das portas abertas]
   Visão: sombreamento simétrico na grade (paredes, portas fechadas e objetos altos bloqueiam).
   O que cada jogador já viu fica só no aparelho dele (localStorage). */
window.MESA_LUZ = function(M, X){
'use strict';
/* paredes finas (mesa-paredes.js): com a iluminação, porta na linha barra enquanto está fechada; sem ela, nenhuma porta barra (como as de quadrado) */
const PW = window.MESA_PAREDES || null;
const BQ = d => PW && d && d.mapa ? PW.bloq(d.mapa, ativa(d) ? p => !PW.aberta(d.mapa, p) : () => false) : null;
/* para a visão e a luz: as janelas (Parte 4, fase 2) deixam ver; para andar, atacar e lançar magia, BQ (janela barra) */
const BV = d => PW && d && d.mapa ? PW.bloq(d.mapa, ativa(d) ? p => !PW.aberta(d.mapa, p) : () => false, true) : null;
const indiv = d => !!(d && d.luz) && d.luz.indiv !== false;
const h = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* raios em quadrados de 1,5 m: b = luz plena, f = penumbra depois dela */
const LUZ_PJ = {
  nada:{nome:'Sem luz', b:0, f:0}, vela:{nome:'Vela (1,5 m + 1,5 m)', b:1, f:1}, tocha:{nome:'Tocha (6 m + 6 m)', b:4, f:4},
  luz:{nome:'Magia Luz (6 m + 6 m)', b:4, f:4}, lanterna:{nome:'Lanterna com capuz (9 m + 9 m)', b:6, f:6}
};
const FIXA = {b:4, f:4};                                    /* tocha na parede */
const OBJ_LUZ = {braseiro:{b:4, f:4}, lareira:{b:3, f:3}};  /* objetos que iluminam sozinhos (braseiro = luz de tocha) */
/* 10% dos pilares de cada andar têm uma tocha presa (sempre os mesmos, pela semente da masmorra) */
/* corredores: cada trecho de corredor (quadrados de passagem fora das salas, separados por portas e salas) tem 25% de chance
   de ter 1 tocha, num ponto dele. Sempre o mesmo resultado para a mesma masmorra (semente + posição). Campo aberto não tem. */
const CORR_T = new WeakMap();
function tochasCorredor(d){
  const m = d.mapa, t = X.tema(d) || {}; if (t.aberto) return [];
  if (CORR_T.has(m)) return CORR_T.get(m);
  const W = m.w, H = m.h, G = m.grid, sala = new Uint8Array(W*H), comp = new Uint8Array(W*H), out = []; let trechos = 0;
  (m.rooms||[]).forEach(r=>{ for (let y=r.y;y<r.y+r.h;y++) for (let x=r.x;x<r.x+r.w;x++) sala[y*W+x] = 1; });
  const fora = new Set([...(m.doors||[]).map(p=>p.y*W+p.x), ...(m.escombros||[])]);
  const passa = n => G[n]!=='0' && !sala[n] && !fora.has(n);
  const sem = String(d.semente||d.id||''), hs = [...sem].reduce((a,ch)=>(Math.imul(a, 31) + ch.charCodeAt(0))|0, 11);
  const hx = (n, k) => { let v = Math.imul(n+1, 2654435761) ^ hs ^ Math.imul(k, 40503); v ^= v>>>15; v = Math.imul(v, 2246822519); v ^= v>>>13; return v>>>0; };
  for (let n=0;n<W*H;n++){ if (!passa(n) || comp[n]) continue;
    const cel = [n], f = [n]; comp[n] = 1;
    while (f.length){ const c = f.pop(), x = c%W, y = (c-x)/W;
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const i = x+dx, j = y+dy, k = j*W+i; if (i<0||j<0||i>=W||j>=H||comp[k]||!passa(k)) continue; comp[k] = 1; cel.push(k); f.push(k); } }
    if (cel.length < 3) continue; trechos++;
    if (hx(n, 1) % 100 >= 25) continue;
    const c = cel[hx(n, 2) % cel.length]; out.push({x:c%W, y:(c-c%W)/W});
  }
  out.trechos = trechos; /* usado nos testes */
  CORR_T.set(m, out); return out;
}
const tochasFixas = d => [...tochasPilar(d), ...tochasCorredor(d)];
function tochasPilar(d){
  const sem = String(d.semente||d.id||''), hs = [...sem].reduce((a,ch)=>(Math.imul(a, 31) + ch.charCodeAt(0))|0, 7);
  const pil = []; (d.salas||[]).forEach(s=>{ if (s && Array.isArray(s.obj)) s.obj.forEach(o=>{ if (o.t==='pilar') pil.push(o); }); });
  const hx = o => ((Math.imul(o.x+1, 73856093) ^ Math.imul(o.y+1, 19349663) ^ hs) >>> 0) % 1000003;
  return pil.sort((a,b)=>hx(a)-hx(b)).slice(0, Math.round(pil.length*.1)).map(o=>({x:o.x, y:o.y}));
}
const opacoObj = o => o.t==='pilar' || o.t==='estalagmite' || o.t==='estante' || o.t==='arvore' || (o.t==='rocha' && o.w>=2 && o.h>=2);
const AMB = {escuro:'Escuro', penumbra:'Penumbra', claro:'Claro (luz do dia)'};
const L = {prev:false, por:false, cache:null, vistos:null, salvarT:0};

const ativa = d => !!(d && d.mapa && d.luz && d.luz.on);
function ambiente(d){
  if (d.luz && AMB[d.luz.amb]) return d.luz.amb;
  const t = X.tema(d) || {}; return t.aberto || t.urbano ? 'claro' : 'escuro';
}
const dvQ = cid => Math.floor((+X.dv(cid)||0)/1.5);
function luzDe(d, cid){ const k = d.luz && d.luz.pj && d.luz.pj[cid]; return LUZ_PJ[k] ? k : 'vela'; } /* padrão: todo personagem tem ao menos uma vela */
/* luz que o personagem carrega: a escolhida pelo mestre ou, se for maior, a de um item aceso da ficha (Língua Flamejante: X.luzExtra) */
function luzPj(d, cid){ const z = LUZ_PJ[luzDe(d, cid)], x = X.luzExtra && X.luzExtra(cid); return x && x.b + x.f > z.b + z.f ? x : z; }

/* ---------------- grade: o que bloqueia a visão ---------------- */
const areaOp = d => (X.opacasArea && X.opacasArea(d)) || [];
function opacos(d){
  const m = d.mapa, W = m.w, H = m.h, G = m.grid, op = new Uint8Array(W*H), ab = new Set(m.abertas||[]);
  for (let n=0;n<W*H;n++) if (G[n]==='0') op[n] = 1;
  (m.doors||[]).forEach(p=>{ const n = p.y*W+p.x; if (p.t==='janela' ? p.f : !ab.has(n)) op[n] = 1; }); /* janela: só a fechada tapa a visão */
  (d.salas||[]).forEach(s=>{ if (s && Array.isArray(s.obj)) s.obj.forEach(o=>{ if (!opacoObj(o)) return;
    for (let j=0;j<o.h;j++) for (let i=0;i<o.w;i++){ const x = o.x+i, y = o.y+j; if (x>=0 && y>=0 && x<W && y<H) op[y*W+x] = 1; } }); });
  areaOp(d).forEach(n=>{ if (n>=0 && n<W*H) op[n] = 1; }); /* área de magia que encobre (Névoa, Escuridão): ninguém vê através dela */
  { const B = BV(d); if (B) B.diag.forEach(n=>{ op[n] = 1; }); } /* quadrado cortado por parede fina em diagonal */
  return op;
}
/* sombreamento simétrico (symmetric shadowcasting), por quadrante. ver(x, y, distância) para cada quadrado visto */
function fov(ox, oy, W, H, op, maxR, ver){
  if (ox>=0 && oy>=0 && ox<W && oy<H) ver(ox, oy, 0);
  const E = 1e-9, opaco = (x,y) => x<0 || y<0 || x>=W || y>=H || op[y*W+x]===1;
  for (let q=0;q<4;q++){
    const tr = (r, c) => q===0 ? [ox+c, oy-r] : q===1 ? [ox+r, oy+c] : q===2 ? [ox+c, oy+r] : [ox-r, oy+c];
    const scan = (r, s0, s1) => {
      if (r > maxR) return;
      let prev = -1;
      const c0 = Math.floor(r*s0 + .5 + E), c1 = Math.ceil(r*s1 - .5 - E);
      for (let c=c0; c<=c1; c++){
        const [x, y] = tr(r, c), w = opaco(x, y);
        if (w || (c >= r*s0 - E && c <= r*s1 + E)){ if (x>=0 && y>=0 && x<W && y<H){ const dd = Math.hypot(r, c); if (dd <= maxR + .5) ver(x, y, dd); } }
        if (prev===1 && !w) s0 = (2*c-1)/(2*r);
        if (prev===0 && w) scan(r+1, s0, (2*c-1)/(2*r));
        prev = w ? 1 : 0;
      }
      if (prev===0) scan(r+1, s0, s1);
    };
    scan(1, -1, 1);
  }
}

/* com paredes finas: a mesma conta numa grade fina (bordas e cantos viram casas, ver mesa-paredes.js) e volta para os quadrados.
   Quadrado de chão aparece pelo centro (como na conta de sempre); parede, porta e objeto alto aparecem por qualquer parte vista. */
let FC = null;
function fovP(ox, oy, W, H, op, maxR, ver, B){
  if (!B) return fov(ox, oy, W, H, op, maxR, ver);
  const n0 = oy*W+ox; let G;
  if (op[n0]) G = PW.fino(B, op, n0);
  else if (FC && FC.op===op && FC.B===B) G = FC.G;
  else { G = PW.fino(B, op, -1); FC = {op, B, G}; }
  const {F, FW, FH} = G, best = new Float64Array(W*H).fill(-1);
  const marca = (x, y, v) => { if (x<0 || y<0 || x>=W || y>=H) return; const n = y*W+x; if (best[n]<0 || v<best[n]) best[n] = v; };
  fov(2*ox+1, 2*oy+1, FW, FH, F, 2*maxR+1, (fx, fy, dd)=>{
    const v = dd/2, ix = fx & 1, iy = fy & 1;
    if (ix && iy){ marca((fx-1)/2, (fy-1)/2, v); return; }
    if (F[fy*FW+fx]!==1) return; /* borda ou canto aberto: nada */
    const viz = ix ? [[(fx-1)/2, fy/2-1], [(fx-1)/2, fy/2]] : iy ? [[fx/2-1, (fy-1)/2], [fx/2, (fy-1)/2]] : [[fx/2-1, fy/2-1], [fx/2, fy/2-1], [fx/2-1, fy/2], [fx/2, fy/2]];
    viz.forEach(([x, y])=>{ if (x>=0 && y>=0 && x<W && y<H && op[y*W+x]) marca(x, y, v); });
  });
  for (let n=0;n<W*H;n++) if (best[n]>=0) ver(n%W, (n-n%W)/W, best[n]);
}

/* ---------------- cálculo: luz no mapa e o que os personagens veem ----------------
   pjs = tokens de personagem neste andar ({cid,x,y}); quem = os que enxergam (todos ou só os do jogador).
   vis: 0 = não vê, 1 = só pela visão no escuro (cinza), 2 = penumbra, 3 = luz plena */
function calcular(d, pjs, quem){
  const m = d.mapa, W = m.w, H = m.h, N = W*H, amb = ambiente(d);
  const chave = JSON.stringify([d.id, d.andar||0, amb, pjs.map(p=>{ const z = luzPj(d, p.cid); return [p.cid, p.x, p.y, z.b, z.f, dvQ(p.cid)]; }), quem.map(p=>p.cid), m.abertas||[], m.luzes||[],
    (d.salas||[]).map(s=>s && s.obj ? s.obj.map(o=>o.t+o.x+','+o.y).join(';') : ''), areaOp(d).join(','), PW ? PW.assin(m) : '', janQ(m)]);
  if (L.cache && L.cache.chave===chave && L.cache.m===m) return L.cache.r;
  const op = opacos(d), B = BV(d), base = amb==='claro' ? 2 : amb==='penumbra' ? 1 : 0, lit = new Uint8Array(N), fogo = new Uint8Array(N);
  if (base < 2){
    const fontes = [...(m.luzes||[]), ...tochasFixas(d)].map(l=>({x:l.x, y:l.y, ...FIXA, ...(l.b != null ? {b:Math.max(0, +l.b||0), f:Math.max(0, +l.f||0)} : {})}));
    (d.salas||[]).forEach(s=>{ if (s && Array.isArray(s.obj)) s.obj.forEach(o=>{ const z = OBJ_LUZ[o.t]; if (z) fontes.push({x:o.x, y:o.y, ...z}); }); });
    pjs.forEach(p=>{ const z = luzPj(d, p.cid); if (z.b+z.f>0) fontes.push({x:p.x, y:p.y, b:z.b, f:z.f}); });
    fontes.forEach(f=>{
      /* fonte dentro de um quadrado que bloqueia (braseiro ao lado da parede, tocha posta numa porta): a luz sai pelos vizinhos */
      const opF = op[f.y*W+f.x] ? (()=>{ const c = op.slice(); c[f.y*W+f.x] = 0; return c; })() : op;
      fovP(f.x, f.y, W, H, opF, f.b+f.f, (x, y, dd)=>{ const n = y*W+x, v = dd <= f.b + .5 ? 2 : 1; if (v > lit[n]) lit[n] = v; fogo[n] = 1; }, B);
    });
  }
  const vis = new Uint8Array(N);
  quem.forEach(p=>{
    const dv = dvQ(p.cid);
    fovP(p.x, p.y, W, H, op, Math.max(W, H), (x, y, dd)=>{
      const n = y*W+x, l = Math.max(base, lit[n]), perto = dd <= dv + .5 && dv > 0;
      const s = l===2 ? 3 : l===1 ? (perto ? 3 : 2) : (perto ? 1 : 0);
      if (s > vis[n]) vis[n] = s;
    }, B);
    vis[p.y*W+p.x] = Math.max(vis[p.y*W+p.x], 1); /* o próprio quadrado sempre aparece */
  });
  const r = {vis, lit, fogo, base, W, H};
  L.cache = {chave, m, r}; return r;
}
/* quem enxerga: personagens de pé neste andar. Jogador com "cada um vê pelo seu" usa só os dele */
function olhos(d, toks, drag){
  const andar = d.andar||0;
  const pjs = toks.filter(t=>t.pj && (t.andar||0)===andar).map(t=>{
    const p = {cid:t.cid, x:t.x, y:t.y, dono:t.dono, caido:t.max>0 && t.pv<=0};
    return p; });
  let quem = pjs.filter(p=>!p.caido);
  if (!X.mestre() && indiv(d)){ const meus = quem.filter(p=>p.dono && p.dono===M.myId()); if (meus.length) quem = meus; }
  return {pjs, quem};
}
function ver(d, toks, drag){
  if (!ativa(d)) return null;
  const o = olhos(d, toks, drag); return calcular(d, o.pjs, o.quem);
}

/* ---------------- rastro: o que o personagem viu pelo caminho ----------------
   Enquanto arrasta, a visão fica onde o token estava. Quando a posição muda (soltou, ou chegou a jogada de outro jogador),
   cada aparelho refaz o caminho mais curto pelo chão (sem atravessar parede nem porta fechada) e junta o que o personagem
   veria em cada quadrado dele, com a luz que carrega. */
const ULT = new Map();
/* menor caminho pela grade em 8 direções, sem cortar quina, a partir de um quadrado (usado também pelos tokens): prev = de onde veio, dist = passos */
function inundar(W, H, anda, x0, y0, fimN, liga){
  const ini = y0*W+x0, prev = new Int32Array(W*H).fill(-1), dist = new Int32Array(W*H).fill(-1), f = [ini]; prev[ini] = ini; dist[ini] = 0;
  for (let q=0;q<f.length && !(fimN>=0 && prev[fimN]>=0);q++){ const c = f[q], x = c%W, y = (c-x)/W;
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){ const i = x+dx, j = y+dy, k = j*W+i;
      if (i<0 || j<0 || i>=W || j>=H || prev[k]>=0 || !anda(i, j)) continue; if (dx && dy && !(anda(x+dx, y) && anda(x, y+dy))) continue;
      if (liga && !liga(x, y, dx, dy)) continue; /* parede fina entre os dois quadrados */
      prev[k] = c; dist[k] = dist[c]+1; f.push(k); } }
  return {W, ini, prev, dist, ate:(x, y)=>{ const k = y*W+x; if (!(prev[k]>=0)) return null; const out = []; for (let c=k; c!==ini; c=prev[c]) out.push([c%W, (c-c%W)/W]); out.push([x0, y0]); return out.reverse(); }};
}
/* janelas de quadrado (m.doors com t 'janela'): ninguém passa por elas, abertas ou fechadas; f = fechada (tapa a visão) */
const janQ = m => (m.doors||[]).filter(p=>p.t==='janela').map(p=>p.x+','+p.y+(p.f?'f':'')).join(';');
/* vão sem ponte abaixada (mesa-pontes.js): ninguém passa; a visão e a luz passam */
const vaosDe = m => window.MESA_PONTES ? window.MESA_PONTES.bloq(m) : null;
function caminho(d, x0, y0, x1, y1){
  const m = d.mapa, W = m.w, H = m.h, ab = new Set(m.abertas||[]), portas = new Set((m.doors||[]).map(p=>p.y*W+p.x)), jan = new Set((m.doors||[]).filter(p=>p.t==='janela').map(p=>p.y*W+p.x));
  const B = BQ(d), VB = vaosDe(m), anda = (x, y) => !(VB && VB.has(y*W+x)) && x>=0 && y>=0 && x<W && y<H && m.grid[y*W+x]!=='0' && !jan.has(y*W+x) && !(portas.has(y*W+x) && !ab.has(y*W+x)) && !(B && B.diag.has(y*W+x));
  const cam = inundar(W, H, anda, x0, y0, y1*W+x1, B ? (x, y, dx, dy) => PW.passo(B, x, y, dx, dy) : null).ate(x1, y1); if (cam) return cam;
  /* sem caminho pelo chão (o mestre pôs mesmo assim): linha reta */
  const out = [], n = Math.max(Math.abs(x1-x0), Math.abs(y1-y0)); for (let k=0;k<=n;k++) out.push([Math.round(x0+(x1-x0)*k/n), Math.round(y0+(y1-y0)*k/n)]); return out;
}
function rastros(d, r, quem){
  const m = d.mapa, W = m.w, H = m.h, B = BV(d); let out = null, op = null;
  quem.forEach(p=>{
    const k = (d.id||'') + '|' + (d.andar||0) + '|' + p.cid, u = ULT.get(k); ULT.set(k, {x:p.x, y:p.y});
    if (!u || (u.x===p.x && u.y===p.y) || Math.max(Math.abs(u.x-p.x), Math.abs(u.y-p.y)) > 80) return;
    const cam = caminho(d, u.x, u.y, p.x, p.y), z = luzPj(d, p.cid), dv = dvQ(p.cid);
    if (!out) out = new Uint8Array(W*H); if (!op) op = opacos(d);
    cam.forEach(([cx, cy])=> fovP(cx, cy, W, H, op, Math.max(W, H), (x, y, dd)=>{
      const n = y*W+x, prop = dd <= z.b + .5 ? 2 : dd <= z.b + z.f + .5 ? 1 : 0;
      if (Math.max(r.base, r.lit[n], prop) > 0 || (dv > 0 && dd <= dv + .5)) out[n] = 1; }, B));
  });
  return out;
}

/* ---------------- o que o jogador já viu (só neste aparelho) ---------------- */
const KV = 'mesa-luz-vistos', A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function vistosCarregar(){ if (L.vistos) return; try { L.vistos = JSON.parse(localStorage.getItem(KV) || '{}') || {}; } catch { L.vistos = {}; } }
const chaveV = d => (d.id||'') + '|' + (d.andar||0) + '|' + (M.myId()||'');
function vistosDe(d, N){
  vistosCarregar(); const s = L.vistos[chaveV(d)] || '', out = new Uint8Array(N);
  for (let k=0;k<s.length;k++){ const v = A64.indexOf(s[k]); for (let b=0;b<6;b++) if (v & (1<<b)){ const n = k*6+b; if (n<N) out[n] = 1; } }
  return out;
}
function vistosGuardar(d, arr){
  let s = ''; for (let k=0;k<arr.length;k+=6){ let v = 0; for (let b=0;b<6;b++) if (arr[k+b]) v |= 1<<b; s += A64[v]; }
  L.vistos[chaveV(d)] = s;
  clearTimeout(L.salvarT); L.salvarT = setTimeout(()=>{ try { localStorage.setItem(KV, JSON.stringify(L.vistos)); } catch {} }, 600);
}
function esquecer(d){ vistosCarregar(); Object.keys(L.vistos).forEach(k=>{ if (k.startsWith((d.id||'')+'|')) delete L.vistos[k]; }); try { localStorage.setItem(KV, JSON.stringify(L.vistos)); } catch {} }

/* ---------------- desenho (no canvas dos tokens, antes deles) ---------------- */
let off = null;
function pintar(x, c, cssW, cssH, d, toks, drag){
  if (!ativa(d)) return;
  const mestre = X.mestre(), modo = mestre ? (L.prev ? 'prev' : 'mestre') : 'jog';
  const r = ver(d, toks, drag); if (!r) return;
  const {vis, lit, fogo, base, W, H} = r, N = W*H, quente = base===0;
  let vist = null;
  const rs = rastros(d, r, olhos(d, toks).quem); /* posição mudou: o que foi visto pelo caminho */
  if (mestre && X.revelar){ X.revelar(d, vis); if (rs) X.revelar(d, rs); } /* névoa por salas: o que o grupo enxerga vai sendo revelado */
  if (modo==='jog'){ vist = vistosDe(d, N); let mudou = false; for (let n=0;n<N;n++) if ((vis[n] || (rs && rs[n])) && !vist[n]){ vist[n] = 1; mudou = true; } if (mudou) vistosGuardar(d, vist); }
  if (!off) off = document.createElement('canvas');
  off.width = W; off.height = H;
  const ox = off.getContext('2d'), img = ox.createImageData(W, H), px = img.data;
  const pon = (n, r_, g, b, a) => { const k = n*4; px[k] = r_; px[k+1] = g; px[k+2] = b; px[k+3] = Math.round(a*255); };
  for (let n=0;n<N;n++){
    if (modo==='mestre'){ const l = Math.max(base, lit[n]); if (l===0) pon(n, 6, 5, 4, .34); else if (l===1) pon(n, 6, 5, 4, .15); else if (quente && fogo[n]) pon(n, 255, 150, 50, .07); continue; }
    const v = vis[n];
    if (v===3){ if (quente && fogo[n]) pon(n, 255, 150, 50, .08); }
    else if (v===2) pon(n, 6, 5, 4, .4);
    else if (v===1) pon(n, 22, 27, 40, .44);
    else if (modo==='jog' && vist[n]) pon(n, 6, 5, 4, .74);
    else pon(n, 6, 5, 4, modo==='prev' ? .84 : 1);
  }
  ox.putImageData(img, 0, 0);
  x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(off, 0, 0, W, H, 0, 0, cssW, cssH); x.restore();
  /* o escuro é suavizado entre os quadrados; atrás de parede ou porta fechada isso deixava ver um pouco da sala vizinha:
     o quadrado não visto que só encosta em parede ou porta vistas fica todo preto */
  if (modo==='jog'){
    const G = d.mapa.grid, ab = new Set(d.mapa.abertas||[]), fech = new Set((d.mapa.doors||[]).filter(p=>p.t==='janela' ? p.f : !ab.has(p.y*W+p.x)).map(p=>p.y*W+p.x)), B = BV(d);
    const visto = n => vis[n] || vist[n];
    x.fillStyle = 'rgb(6,5,4)';
    for (let j=0;j<H;j++) for (let i=0;i<W;i++){ const n = j*W+i; if (visto(n)) continue;
      let toca = false, chao = false;
      for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++){ const u = i+a, v = j+b, k = v*W+u; if ((!a && !b) || u<0 || v<0 || u>=W || v>=H || !visto(k)) continue; toca = true; if ((!a || !b) && G[k]!=='0' && !fech.has(k) && !(B && (B.diag.has(k) || !PW.passo(B, i, j, a, b)))) chao = true; }
      if (toca && !chao) x.fillRect(i*c, j*c, c+.5, c+.5); }
  }
  /* tochas da parede: chama pequena (jogador só vê as que estão à vista) */
  [...(d.mapa.luzes||[]), ...tochasFixas(d)].forEach(l=>{ const n = l.y*W+l.x; if (modo!=='mestre' && !vis[n] && !(vist && vist[n])) return;
    const cx = (l.x+.5)*c, cy = (l.y+.5)*c, rr = Math.max(4, c*.3);
    x.save(); x.shadowColor = 'rgba(255,170,60,.9)'; x.shadowBlur = c*.6;
    x.fillStyle = '#e0702a'; x.beginPath(); x.moveTo(cx, cy-rr*1.3); x.quadraticCurveTo(cx+rr, cy, cx, cy+rr); x.quadraticCurveTo(cx-rr, cy, cx, cy-rr*1.3); x.fill();
    x.shadowColor = 'transparent'; x.fillStyle = '#ffd36b'; x.beginPath(); x.arc(cx, cy+rr*.25, rr*.38, 0, Math.PI*2); x.fill(); x.restore(); });
  if (modo==='mestre' && L.por){ x.save(); x.strokeStyle = 'rgba(224,181,85,.9)'; x.lineWidth = 3; x.setLineDash([8,5]); x.strokeRect(1.5, 1.5, cssW-3, cssH-3); x.restore(); }
}
/* monstros que os jogadores não enxergam somem do mapa deles */
function filtrar(d, toks){
  if (X.mestre() || !ativa(d)) return toks;
  const r = ver(d, toks); if (!r) return toks;
  const {vis, W, H} = r, andar = d.andar||0;
  return toks.filter(t=>{ if (!t.mon || (t.andar||0)!==andar) return true;
    for (let j=0;j<t.tam;j++) for (let i=0;i<t.tam;i++){ const x = t.x+i, y = t.y+j; if (x<W && y<H && vis[y*W+x]) return true; }
    return false; });
}

/* ---------------- portas fechadas barram os tokens ----------------
   passa(d, x0,y0, x1,y1): dá para ir de um quadrado ao outro andando pelo chão sem atravessar porta fechada */
let walk = null;
function passa(d, x0, y0, x1, y1){
  const B = BQ(d), jq = janQ(d.mapa), VB = vaosDe(d.mapa); if (!ativa(d) && !B && !jq && !VB) return true; /* paredes finas e janelas barram mesmo sem a iluminação */
  const m = d.mapa, W = m.w, H = m.h, chave = (m.abertas||[]).join(',') + '|' + ativa(d) + '|' + (PW ? PW.assin(m) : '') + '|' + jq + '|' + (VB ? window.MESA_PONTES.assin(m) : '');
  if (!walk || walk.m!==m || walk.chave!==chave || walk.n!==(m.doors||[]).length){
    const ab = new Set(m.abertas||[]), bloq = new Uint8Array(W*H), comp = new Int32Array(W*H).fill(-1);
    for (let n=0;n<W*H;n++) if (m.grid[n]==='0') bloq[n] = 1;
    (m.doors||[]).forEach(p=>{ const n = p.y*W+p.x; if (p.t==='janela' || (ativa(d) && !ab.has(n))) bloq[n] = 1; });
    if (B) B.diag.forEach(n=>{ bloq[n] = 1; });
    if (VB) VB.forEach(n=>{ bloq[n] = 1; });
    for (let n=0;n<W*H;n++){ if (bloq[n] || comp[n]>=0) continue; comp[n] = n; const f = [n];
      while (f.length){ const c = f.pop(), x = c%W, y = (c-x)/W;
        for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const i = x+dx, j = y+dy, k = j*W+i; if (i<0||j<0||i>=W||j>=H||bloq[k]||comp[k]>=0) continue; if (B && !PW.passo(B, x, y, dx, dy)) continue; comp[k] = n; f.push(k); } } }
    walk = {m, chave, n:(m.doors||[]).length, comp};
  }
  if (x0<0||y0<0||x1<0||y1<0||x0>=W||x1>=W||y0>=H||y1>=H) return true;
  const a = walk.comp[y0*W+x0], b = walk.comp[y1*W+x1];
  if (a<0) return true; /* token parado em cima de uma porta que fechou: pode sair */
  return a===b;
}

/* ---------------- mestre: toques no mapa ---------------- */
function clique(d, i, j, fx, fy){
  if (!X.mestre() || !ativa(d)) return false;
  const m = d.mapa, W = m.w;
  if (i<0 || j<0 || i>=W || j>=m.h) return false;
  /* porta na linha (paredes finas): o toque perto dela abre ou fecha */
  if (!L.por && PW && fx!=null && ((m.portasL||[]).length || (m.janelas||[]).length)){ const q = PW.perto(m, fx, fy, 'linha');
    if (q && q.porta){ const ab = new Set(m.abertas||[]), k = PW.chaveP(q.porta); if (ab.has(k)) ab.delete(k); else { ab.add(k); if (q.porta.t==='trancada') M.toast('Porta trancada aberta.'); }
      m.abertas = [...ab]; X.mudou(); return true; }
    /* janela na linha: abre ou fecha (fechada tapa a visão; aberta ou fechada, ninguém passa) */
    if (q && q.janela != null){ const jn = m.janelas[q.janela]; if (jn.f) delete jn.f; else jn.f = true; M.toast(jn.f ? 'Janela fechada.' : 'Janela aberta.'); X.mudou(); return true; } }
  if (L.por){
    if (m.grid[j*W+i]==='0') return true;
    const l = m.luzes || (m.luzes = []), k = l.findIndex(p=>p.x===i && p.y===j);
    if (k>=0) l.splice(k, 1); else l.push({x:i, y:j});
    X.mudou(); return true;
  }
  /* porta: o quadrado tocado ou um vizinho (porta é pequena no celular) */
  const doors = m.doors||[], dentroSala = (m.rooms||[]).some(r=>i>=r.x && i<r.x+r.w && j>=r.y && j<r.y+r.h);
  let p = doors.find(q=>q.x===i && q.y===j);
  if (!p && !dentroSala) p = doors.find(q=>Math.abs(q.x-i)<=1 && Math.abs(q.y-j)<=1);
  if (!p) return false;
  if (p.t==='janela'){ if (p.f) delete p.f; else p.f = true; M.toast(p.f ? 'Janela fechada.' : 'Janela aberta.'); X.mudou(); return true; }
  const n = p.y*W+p.x, ab = new Set(m.abertas||[]);
  if (ab.has(n)) ab.delete(n); else ab.add(n);
  m.abertas = [...ab];
  if (p.t==='trancada' && ab.has(n)) M.toast('Porta trancada aberta.');
  X.mudou(); return true;
}

/* ---------------- controles ---------------- */
/* "⚙ mais" da barra de iluminação: continua aberto de um desenho para outro */
document.addEventListener('toggle', e=>{ const t = e.target; if (t && t.classList && t.classList.contains('luz-mais')) L.mais = t.open; }, true);
function controles(d, edit){
  if (!d || !d.mapa) return '';
  const mestre = X.mestre() && edit;
  if (!mestre){
    if (!ativa(d)) return '';
    return `<div class="tokbar luzbar"><span class="muted small">💡 Iluminação: você vê o que a luz e a visão no escuro do grupo alcançam${indiv(d)?' (pelo seu personagem)':''}. Partes apagadas = já exploradas. Cinza azulado = visto só pela visão no escuro.</span>
      <span class="row" style="gap:6px"><button class="btn sm" data-act="luz-esquecer">Esquecer o que já explorei</button></span></div>`;
  }
  if (!ativa(d)) return `<div class="tokbar luzbar"><span class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm" data-act="luz-on">💡 Ligar iluminação dinâmica</button><span class="muted small">Teste: paredes e portas fechadas bloqueiam a visão; tochas e visão no escuro definem o que os jogadores enxergam.</span></span></div>`;
  const amb = ambiente(d), toks = X.tokens ? X.tokens(d) : [], pjs = toks.filter(t=>t.pj);
  const m = d.mapa, nPortas = (m.doors||[]).filter(p=>p.t!=='janela').length + (m.portasL||[]).length, nAb = (m.abertas||[]).length;
  const sel = (cid) => `<select class="btn sm" data-luz="pj" data-id="${h(cid)}" aria-label="Luz que este personagem carrega">${Object.entries(LUZ_PJ).map(([k,z])=>`<option value="${k}" ${luzDe(d,cid)===k?'selected':''}>${h(z.nome)}</option>`).join('')}</select>`;
  /* barra compacta junto do mapa (pedido de 23/12): o dia a dia numa linha; a luz de cada personagem e as explicações em "⚙ mais" */
  return `<div class="tokbar luzbar">
    <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><b class="small" style="color:var(--gold2)">💡<span class="hide-cel"> Iluminação</span></b>
      <select class="btn sm" data-luz="amb" aria-label="Luz do ambiente">${Object.entries(AMB).map(([k,n])=>`<option value="${k}" ${amb===k?'selected':''}>${n}</option>`).join('')}</select>
      <button class="btn sm${L.prev?' pri':''}" data-act="luz-prev" title="${L.prev?'Voltar à visão do mestre':'Ver o que o grupo vê'}">${L.prev?'<span class="hide-cel">Voltar à visão do mestre</span><span class="so-cel">👁 Mestre</span>':'<span class="hide-cel">Ver o que o grupo vê</span><span class="so-cel">👁 Grupo</span>'}</button>
      <button class="btn sm${L.por?' pri':''}" data-act="luz-por">${L.por?'Pronto (tochas)':'🔥 <span class="hide-cel">Pôr tochas</span><span class="so-cel">Tochas</span>'}</button>
      ${nPortas ? `<span class="muted small" title="Toque numa porta no mapa para abrir ou fechar"><span class="hide-cel">Portas abertas: ${nAb} de ${nPortas}</span><span class="so-cel">🚪 ${nAb}/${nPortas}</span></span><button class="btn sm" data-act="luz-portas" data-v="1" title="Abrir todas as portas">Abrir<span class="hide-cel"> todas</span></button><button class="btn sm" data-act="luz-portas" data-v="0" title="Fechar todas as portas">Fechar<span class="hide-cel"> todas</span></button>` : ''}
      <button class="btn sm danger hide-cel" data-act="luz-off">Desligar</button>
      <details class="luz-mais"${L.mais?' open':''}><summary class="btn sm" aria-label="Mais opções da iluminação">⚙ mais</summary><div class="luz-mais-in">
    <div class="so-cel"><button class="btn sm danger" data-act="luz-off">Desligar a iluminação</button></div>
    ${pjs.length ? `<div class="row" style="gap:6px 12px;flex-wrap:wrap;align-items:center">${pjs.map(t=>{ const dv = +X.dv(t.cid)||0;
      return `<span class="row" style="gap:4px;align-items:center"><span class="small">${h(t.nome)}</span>${sel(t.cid)}${dv?`<span class="muted small">visão no escuro ${String(dv).replace('.',',')} m</span>`:''}</span>`; }).join('')}</div>` : ''}
    <label class="small row" style="gap:6px;align-items:center"><input type="checkbox" data-luz="indiv" ${indiv(d)?'checked':''}> Cada jogador vê só pelo próprio personagem (sem marcar: todos veem o que o grupo vê)</label>
    <span class="muted small">Toque numa porta ou janela no mapa para abrir ou fechar. Braseiros (luz de tocha), lareiras, 10% dos pilares e 1 em cada 4 corredores (com tocha) iluminam sozinhos. Porta fechada barra os tokens. Pilares, estantes, árvores e rochas grandes fazem sombra. ${amb==='escuro'?'Na sua visão normal, o mapa fica mais escuro onde a luz não chega.':''}</span>
    ${d.nevoa===true ? `<span class="small" style="color:var(--gold2)">A névoa por salas está ligada: com a iluminação, o mapa dos jogadores segue a luz (eles podem entrar em qualquer sala que enxergarem). Nome, descrição e objetos de uma sala aparecem quando ela é revelada: sozinha, quando o grupo a enxerga com esta tela aberta, ou à mão.</span>` : ''}
      </div></details></div>
    ${L.por ? `<span class="small" style="color:var(--gold2)">Toque num quadrado do mapa para pôr ou tirar uma tocha na parede (6 m de luz plena + 6 m de penumbra).</span>` : ''}
  </div>`;
}
function acao(a, el, d){
  if (!d) return;
  if (a==='luz-esquecer'){ esquecer(d); L.cache = null; X.render(); return; }
  if (!X.mestre()) return;
  if (a==='luz-on'){ d.luz = Object.assign({pj:{}}, d.luz||{}, {on:true}); if (X.mostrarAuto) X.mostrarAuto(d); X.mudou(); return; }
  if (a==='luz-off'){ if (d.luz) d.luz.on = false; L.por = false; L.prev = false; X.mudou(); return; }
  if (a==='luz-prev'){ L.prev = !L.prev; L.por = false; X.render(); return; }
  if (a==='luz-por'){ L.por = !L.por; if (L.por) L.prev = false; X.render(); return; }
  if (a==='luz-portas'){ const m = d.mapa; m.abertas = el.dataset.v==='1' ? [...(m.doors||[]).filter(p=>p.t!=='janela').map(p=>p.y*m.w+p.x), ...(m.portasL||[]).map(p=>'P'+p.i)] : []; X.mudou(); return; }
}
function mudou(el, d){
  if (!d || !X.mestre() || !ativa(d)) return;
  const k = el.dataset.luz;
  if (k==='amb') d.luz.amb = el.value;
  else if (k==='indiv') d.luz.indiv = el.checked;
  else if (k==='pj'){ d.luz.pj = d.luz.pj || {}; d.luz.pj[el.dataset.id] = el.value; }
  X.mudou();
}
return {
  ativa, pintar, filtrar, clique, controles, acao, mudou, passa, inundar, tochasPilar, tochasCorredor,
  porTochas: () => L.por && X.mestre(),
  reset: () => { L.prev = false; L.por = false; L.cache = null; },
  ver: (d, toks) => ver(d, toks), fov, fovP, caminho, bloq: BQ, vistos: d => vistosDe(d, d.mapa.w*d.mapa.h) /* usados nos testes */
};
};
