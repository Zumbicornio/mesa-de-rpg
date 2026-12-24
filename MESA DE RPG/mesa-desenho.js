/* QG do Aventureiro — desenhar no mapa das masmorras (spec DOCUMENTOS/desenhar-mapa.md).
   Mestre e jogadores riscam com a caneta, cada um com a sua cor; o traço some sozinho 2 s depois de terminado (pedido do usuário em 23/12; eram 8 s).
   Nada fica guardado na masmorra. Carregado antes do script principal; o mesa-tokens.js chama window.MESA_DESENHO(M, X).
   Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html).

   Traço: {id, por, nome, cor, mid, andar, p:[[x, y], ...]}, pontos em quadrados da grade (1 casa decimal), para servir em qualquer zoom.
   Caminhos até os outros:
   - ao vivo: VIA.sinal('dz', pedaço) pela room (mesa-via.js), um pedaço a cada ~100 ms enquanto o dedo risca.
     Pedaço = o traço sem os pontos já mandados: {id, por, nome, cor, mid, andar, i:<primeiro ponto>, p, fim}. Apagar = {apagar:1, por, todos, mid}.
   - pelo banco: desenhos/<pessoa> = {at, t:[traços terminados nos últimos 30 s], limpo:{at, todos, mid}}, gravado ao terminar.
     Quem não está na room recebe com o atraso do banco; o traço fica os mesmos 2 s a partir de quando chegou.
     O que o banco já tinha quando a página abriu é velho: não aparece (assim a conta não depende do relógio de cada aparelho).
   - demonstração (sem banco): localStorage 'mesa-desenho-vivo' + evento storage, para ver em duas abas. */
window.MESA_DESENHO = function(M, X){
'use strict';
const DURA = 2000, SOME = 900, PARADO = 10000, MAX_PTS = 300, JANELA = 30000, MAX_TR = 60, ENVIO = 100, PASSO = .15;
const CORES = [['#e0b555', 'Dourado'], ['#e0503c', 'Vermelho'], ['#3b7dd8', 'Azul'], ['#3f9b5a', 'Verde'], ['#a46bd1', 'Roxo'], ['#f4efe6', 'Branco']];
const K_COR = 'mesa-dz-cor', K_VIVO = 'mesa-desenho-vivo';
const D = {ultPode:{}, on:false, tr:new Map(), cur:null, db:null, demo:true, conhecidos:new Set(), limpos:{}, primeira:true, timer:0, envT:0, bancoT:0, meus:[], limpo:null, enviados:0};

const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const r1 = v => Math.round(v * 10) / 10;
const novoId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const corOk = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const eu = () => (M.myId && M.myId()) || 'demo';
const primeiroNome = n => String(n || '').trim().split(/\s+/)[0] || '';

/* ---------------- cor da caneta ---------------- */
function minhaCor(d){ let c = null; try { c = localStorage.getItem(K_COR); } catch {} return corOk(c) ? c : X.corPadrao(d); }
function paleta(d){ const p = X.corPadrao(d), L = CORES.slice(); if (corOk(p) && !L.some(([c]) => c.toLowerCase() === p.toLowerCase())) L.unshift([p, 'Sua cor']); return L; }

/* ---------------- conferir o que chega de fora (room, banco ou outra aba) ---------------- */
function pontos(p){
  if (!Array.isArray(p) || p.length > MAX_PTS * 2) return null;
  const out = [];
  for (const q of p){ if (!Array.isArray(q) || q.length !== 2) return null; const [x, y] = q.map(Number); if (!isFinite(x) || !isFinite(y) || x < -2 || y < -2 || x > 2000 || y > 2000) return null; out.push([r1(x), r1(y)]); }
  return out;
}
function limpar(m){
  if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
  const txt = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const id = typeof m.id === 'string' && /^[A-Za-z0-9_-]{4,32}$/.test(m.id) ? m.id : null, mid = txt(m.mid, 80);
  const p = pontos(m.p); if (!id || !mid || !p) return null;
  return {id, por:txt(m.por, 80), nome:txt(m.nome, 30), cor:corOk(m.cor) ? m.cor : '#e0b555', mid, andar:Math.max(0, Math.floor(+m.andar || 0)), p,
    i:Math.max(0, Math.floor(+m.i || 0)), fim:!!m.fim};
}

/* ---------------- receber ---------------- */
function receber(m){
  if (m && m.apagar){ if (typeof m.por === 'string') apagarDe(m.por, !!m.todos, typeof m.mid === 'string' ? m.mid : ''); return; }
  const v = limpar(m); if (!v) return;
  if (!X.jogPode(v.mid) && !X.ehMestreId(v.por)) return; /* o mestre não deixa os jogadores desenharem nesta masmorra */
  let t = D.tr.get(v.id);
  if (t && t.meu) return; /* o meu traço voltando (outra aba minha, por exemplo) */
  if (!t){
    if (D.tr.size >= MAX_TR){ const velho = [...D.tr.values()].filter(x => x !== D.cur).sort((a, b) => a.ate - b.ate)[0]; if (velho) D.tr.delete(velho.id); }
    t = {id:v.id, por:v.por, nome:v.nome, cor:v.cor, mid:v.mid, andar:v.andar, p:[], fim:false, meu:false, ate:0};
    D.tr.set(v.id, t);
  }
  /* pedaço repetido ou atrasado (já coberto pelos pontos que chegaram) não encurta o traço */
  if (v.i + v.p.length > t.p.length) t.p = v.i <= t.p.length ? t.p.slice(0, v.i).concat(v.p) : t.p.concat(v.p);
  if (t.p.length > MAX_PTS * 2) t.p = t.p.slice(0, MAX_PTS * 2);
  t.fim = t.fim || v.fim; t.ate = Date.now() + (t.fim ? DURA : PARADO);
  D.conhecidos.add(v.id);
  pintar(); animar();
}
function apagarDe(por, todos, mid){
  let n = 0;
  for (const [k, t] of D.tr) if (t !== D.cur && (todos ? (!mid || t.mid === mid) : t.por === por)){ D.tr.delete(k); n++; }
  if (todos || por === eu()) D.meus = D.meus.filter(t => mid && t.mid !== mid);
  pintar(); return n;
}
/* banco: um documento por pessoa. O primeiro retrato só marca o que já existia */
function doBanco(mapa){
  const ag = Date.now();
  Object.entries(mapa || {}).forEach(([uid, doc]) => {
    if (!doc || typeof doc !== 'object') return;
    const lim = doc.limpo && typeof doc.limpo === 'object' ? doc.limpo : null, kLim = lim ? String(lim.at || '') : '';
    const lista = Array.isArray(doc.t) ? doc.t.slice(-12) : [];
    if (!D.primeira && kLim && D.limpos[uid] !== kLim) apagarDe(uid, !!lim.todos, typeof lim.mid === 'string' ? lim.mid : '');
    D.limpos[uid] = kLim;
    lista.forEach(x => {
      const id = x && x.id; if (typeof id !== 'string' || D.conhecidos.has(id)) return; D.conhecidos.add(id);
      if (D.primeira || D.tr.has(id)) return;
      const v = limpar({...x, por:uid, i:0, fim:1}); if (!v) return;
      if (!X.jogPode(v.mid) && !X.ehMestreId(uid)) return;
      if (D.tr.size >= MAX_TR) return;
      D.tr.set(v.id, {id:v.id, por:uid, nome:v.nome, cor:v.cor, mid:v.mid, andar:v.andar, p:v.p, fim:true, meu:false, ate:ag + DURA});
    });
  });
  D.primeira = false;
  pintar(); animar();
}

/* ---------------- mandar ---------------- */
function canal(msg){
  D.enviados++;
  if (D.demo){ try { localStorage.setItem(K_VIVO, JSON.stringify({n:Math.random(), m:msg})); } catch {} return; }
  if (window.VIA && VIA.sinal) VIA.sinal('dz', msg);
}
function enviarPedaco(t, fim){
  const novos = t.p.slice(t.env); if (!novos.length && !fim) return;
  /* pedaços de até 120 pontos (a mensagem da room tem limite de tamanho) */
  for (let k = 0; k < Math.max(1, novos.length); k += 120){
    const p = novos.slice(k, k + 120), ult = k + 120 >= novos.length;
    canal({id:t.id, por:t.por, nome:t.nome, cor:t.cor, mid:t.mid, andar:t.andar, i:t.env + k, p, fim:fim && ult ? 1 : 0});
  }
  t.env = t.p.length;
}
function agendar(){ if (!D.envT) D.envT = setTimeout(() => { D.envT = 0; if (D.cur) enviarPedaco(D.cur, false); }, ENVIO); }
/* cópia pelo banco, para quem não recebe pela room: os meus traços dos últimos 30 s, gravados juntos no máximo a cada 0,6 s */
function gravar(){
  if (!D.db || D.bancoT) return;
  D.bancoT = setTimeout(() => {
    D.bancoT = 0; const ag = Date.now();
    D.meus = D.meus.filter(t => t.fimAt > ag - JANELA).slice(-8);
    const doc = {at:ag, t:D.meus.map(t => ({id:t.id, nome:t.nome, cor:t.cor, mid:t.mid, andar:t.andar, p:t.p}))};
    if (D.limpo) doc.limpo = D.limpo;
    try { const pr = D.db.doc('desenhos/' + eu()).set(doc); if (pr && pr.catch) pr.catch(e => console.warn('desenho no banco', e)); } catch (e){ console.warn('desenho no banco', e); }
  }, 600);
}

/* ---------------- riscar (o mesa-tokens.js manda os toques do mapa para cá) ---------------- */
function ponto(G, cx, cy){ const rc = G.mapa.getBoundingClientRect(); return [r1((cx - rc.left) / rc.width * G.m.w), r1((cy - rc.top) / rc.height * G.m.h)]; }
function comecar(G, cx, cy, ptr){
  if (!D.on || !G || !G.d || !G.d.id) return false;
  if (!X.mestre() && !X.jogPode(G.d.id)) return false;
  if (D.cur) return true; /* outro dedo enquanto risca: ignora */
  const d = G.d;
  D.cur = {id:novoId(), ptr, por:eu(), nome:X.meuNome(d), cor:minhaCor(d), mid:d.id, andar:d.andar || 0, p:[ponto(G, cx, cy)], fim:false, meu:true, ate:0, env:0};
  D.tr.set(D.cur.id, D.cur); agendar(); pintar(); animar(); return true;
}
function mexer(cx, cy, ptr){
  const t = D.cur; if (!t || t.ptr !== ptr) return false;
  const G = X.geo(); if (!G || G.d.id !== t.mid) return true;
  const q = ponto(G, cx, cy), u = t.p[t.p.length - 1];
  if (Math.hypot(q[0] - u[0], q[1] - u[1]) < PASSO) return true;
  if (t.p.length >= MAX_PTS){ /* traço comprido: termina este e segue num novo, do mesmo ponto */
    terminar(t); D.cur = {...t, id:novoId(), p:[u], fim:false, ate:0, env:0}; D.tr.set(D.cur.id, D.cur); }
  D.cur.p.push(q); agendar(); pintar(); return true;
}
function terminar(t){
  t.fim = true; t.fimAt = Date.now(); t.ate = t.fimAt + DURA;
  if (D.envT){ clearTimeout(D.envT); D.envT = 0; }
  enviarPedaco(t, true);
  D.meus.push(t); gravar();
}
function soltar(ptr){
  const t = D.cur; if (!t || (ptr != null && t.ptr !== ptr)) return false;
  D.cur = null; terminar(t); X.engolir(); pintar(); animar(); return true;
}
const emCurso = ptr => !!D.cur && (ptr == null || D.cur.ptr === ptr);
/* o toque começou como pointer event ('p<id>') e o touchstart assume (mesmo jeito do arraste dos tokens) */
function trocar(prefixo, novo){ if (D.cur && String(D.cur.ptr).startsWith(prefixo)){ D.cur.ptr = novo; return true; } return false; }

/* ---------------- apagar ---------------- */
function apagar(){
  const d = X.mapa(); if (!d || !d.id) return 0;
  const todos = !!X.mestre(), por = eu(), mid = d.id;
  if (D.cur){ const t = D.cur; D.cur = null; terminar(t); }
  const n = apagarDe(por, todos, mid);
  for (const [k, t] of D.tr) if (t.meu && t.mid === mid){ D.tr.delete(k); }
  D.meus = D.meus.filter(t => t.mid !== mid);
  canal({apagar:1, por, todos, mid});
  D.limpo = {at:Date.now(), todos, mid}; gravar();
  pintar(); return n;
}

/* ---------------- pintar (canvas #desenho, por cima dos tokens) ---------------- */
function linha(x, p, c){
  x.beginPath(); x.moveTo(p[0][0] * c, p[0][1] * c);
  if (p.length === 2) x.lineTo(p[1][0] * c, p[1][1] * c);
  for (let i = 1; i < p.length - 1; i++){ const a = p[i], b = p[i + 1]; x.quadraticCurveTo(a[0] * c, a[1] * c, (a[0] + b[0]) / 2 * c, (a[1] + b[1]) / 2 * c); }
  if (p.length > 2){ const z = p[p.length - 1]; x.lineTo(z[0] * c, z[1] * c); }
}
function pintar(){
  const cv = document.getElementById('desenho'); if (!cv) return;
  const G = X.geo(); if (!G){ cv.width = cv.width; return; }
  const {d, c, cssW, cssH} = G, dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(cssW * dpr) || cv.height !== Math.round(cssH * dpr)){ cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr); }
  cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, cssW, cssH);
  /* jogador: o mestre ligou ou desligou o desenho dos jogadores nesta masmorra -> a caneta some ou volta */
  if (!X.mestre()){ const p = X.jogPode(d.id), u = D.ultPode[d.id];
    if (u !== undefined && u !== p){ if (!p && D.on){ D.on = false; if (D.cur){ const t = D.cur; D.cur = null; terminar(t); } if (M.toast) M.toast('O mestre desligou o desenho dos jogadores nesta masmorra.'); } setTimeout(X.render); }
    D.ultPode[d.id] = p; }
  const ag = Date.now(), lw = Math.max(2.5, Math.min(7, c * .16)), rot = [];
  for (const t of D.tr.values()){
    if (t.mid !== d.id || t.andar !== (d.andar || 0) || !t.p.length) continue;
    const a = t.fim ? Math.max(0, Math.min(1, (t.ate - ag) / SOME)) : 1; if (a <= 0) continue;
    x.save(); x.globalAlpha = a; x.lineCap = 'round'; x.lineJoin = 'round';
    if (t.p.length === 1){ const [px, py] = t.p[0]; x.beginPath(); x.arc(px * c, py * c, lw * 1.6, 0, Math.PI * 2); x.fillStyle = t.cor; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(20,16,12,.7)'; x.stroke(); }
    else { linha(x, t.p, c); x.strokeStyle = 'rgba(20,16,12,.55)'; x.lineWidth = lw + 3; x.stroke(); x.strokeStyle = t.cor; x.lineWidth = lw; x.stroke(); }
    x.restore();
    if (!t.meu && t.nome) rot.push({t, a});
  }
  /* primeiro nome de quem desenhou, na ponta do traço */
  if (rot.length){
    x.save(); x.font = '700 11px system-ui, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left';
    rot.forEach(({t, a}) => { const nome = primeiroNome(t.nome); if (!nome) return; const [px, py] = t.p[t.p.length - 1], w = x.measureText(nome).width + 18;
      const lx = Math.max(1, Math.min(cssW - w - 1, px * c + 8)), ly = Math.max(1, Math.min(cssH - 19, py * c - 24));
      x.globalAlpha = a; x.fillStyle = 'rgba(20,16,12,.85)'; x.beginPath(); if (x.roundRect) x.roundRect(lx, ly, w, 18, 4); else x.rect(lx, ly, w, 18); x.fill();
      x.fillStyle = t.cor; x.beginPath(); x.arc(lx + 7, ly + 9, 3.5, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#fff4dc'; x.fillText(nome, lx + 13, ly + 9.5); });
    x.restore();
  }
}
/* enquanto houver traço, repinta a cada 80 ms (o sumiço aos poucos) e tira os que acabaram */
function animar(){
  if (D.timer || !D.tr.size) return;
  D.timer = setInterval(() => {
    const ag = Date.now();
    for (const [k, t] of D.tr) if (t !== D.cur && t.ate && t.ate <= ag) D.tr.delete(k);
    pintar();
    if (!D.tr.size){ clearInterval(D.timer); D.timer = 0; }
  }, 80);
}

/* ---------------- botões (fila de botões embaixo do mapa) ---------------- */
function barra(d){
  if (!d || !d.id) return '';
  const mestre = X.mestre(), pode = X.jogPode(d.id);
  if (!mestre && !pode) return '';
  const jog = mestre ? `<button class="btn sm" data-act="tok-dz-jog" aria-pressed="${pode}" title="Deixar ou não os jogadores desenharem nesta masmorra">👥 Jogadores desenham: ${pode ? 'sim' : 'não'}</button>` : '';
  if (!D.on) return `<button class="btn sm" data-act="tok-dz" aria-pressed="false" title="Riscar no mapa: todos veem, e o traço some sozinho">✏️ Desenhar</button>${jog}`;
  const cor = minhaCor(d);
  return `<span class="row dz-barra" style="gap:6px;flex-wrap:wrap;align-items:center"><button class="btn sm pri" data-act="tok-dz" aria-pressed="true">✏️ Parar de desenhar</button>
    <span class="row dz-cores" role="group" aria-label="Cor da caneta" style="gap:5px">${paleta(d).map(([c, n]) => `<button class="dz-cor${c.toLowerCase() === cor.toLowerCase() ? ' on' : ''}" data-act="tok-dz-cor" data-cor="${h(c)}" style="background:${h(c)}" aria-label="${h(n)}" aria-pressed="${c.toLowerCase() === cor.toLowerCase()}" title="${h(n)}"></button>`).join('')}</span>
    <button class="btn sm" data-act="tok-dz-apagar">🧽 ${X.mestre() ? 'Apagar tudo' : 'Apagar os meus'}</button>
    ${jog}<span class="muted small dz-dica">Risque no mapa. Todos veem; o traço some em ${DURA / 1000} s.</span></span>`;
}
function alternar(v){
  const on = v == null ? !D.on : !!v; if (on === D.on) return;
  D.on = on; if (!on && D.cur) soltar(null);
  X.render();
}
function acao(a, el){
  if (a === 'tok-dz'){ alternar(); return true; }
  if (a === 'tok-dz-cor'){ const c = el && el.dataset.cor; if (corOk(c)){ try { localStorage.setItem(K_COR, c); } catch {} X.render(); } return true; }
  if (a === 'tok-dz-jog'){ const d = X.mapa(); if (!X.mestre() || !d || !d.id) return true; const v = !X.jogPode(d.id); X.setJogPode(d.id, v);
    if (M.toast) M.toast(v ? 'Os jogadores podem desenhar nesta masmorra.' : 'Agora só você desenha nesta masmorra.'); X.render(); return true; }
  if (a === 'tok-dz-apagar'){ apagar(); if (M.toast) M.toast(X.mestre() ? 'Traços apagados para todos.' : 'Seus traços foram apagados.'); return true; }
  return false;
}
document.addEventListener('keydown', ev => {
  if (!D.on || ev.key !== 'Escape') return;
  const tg = ev.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
  alternar(false);
});

/* ---------------- ligar ---------------- */
let ligado = false;
function start(db){
  if (ligado) return; ligado = true;
  D.demo = !db; D.db = db || null;
  if (window.VIA && VIA.aoSinal) VIA.aoSinal('dz', m => receber(m)); /* ao vivo pela room (na demonstração não há room: só os testes mandam) */
  if (db){
    try { db.collection('desenhos').onSnapshot(s => { const m = {}; s.docs.forEach(x => { if (x.exists) m[x.id] = x.data(); }); doBanco(m); }, e => console.warn('desenhos', e)); } catch (e){ console.warn('desenhos', e); }
  } else {
    D.primeira = false;
    window.addEventListener('storage', e => { if (e.key === K_VIVO && e.newValue){ try { receber(JSON.parse(e.newValue).m); } catch {} } });
  }
}

return {start, barra, acao, alternar, pintar, comecar, mexer, soltar, trocar, emCurso, on:() => D.on,
  /* testes */
  teste:{tracos:() => [...D.tr.values()].map(t => ({id:t.id, por:t.por, nome:t.nome, cor:t.cor, mid:t.mid, andar:t.andar, n:t.p.length, fim:t.fim, meu:t.meu, resta:t.ate ? t.ate - Date.now() : null})),
    usarDb:db => { const v = D.db; D.db = db; return v; }, /* banco falso nos testes (a demonstração não grava) */
    receber, doBanco, apagar, bancoDoZero:() => { D.primeira = true; D.conhecidos.clear(); D.limpos = {}; }, enviados:() => D.enviados, meus:() => D.meus.map(t => t.id), limpar:() => { D.tr.clear(); D.meus = []; D.cur = null; pintar(); },
    envelhecer:ms => { for (const t of D.tr.values()) if (t.ate) t.ate -= ms; }, DURA}};
};
