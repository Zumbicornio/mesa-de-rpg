/* Via rápida: cada gravação no banco das coleções que TODOS podem ler também sai na hora como mensagem direta
   (capability room) para quem está com a Mesa aberta. Quem recebe vê a mudança logo, como se o banco já tivesse avisado.
   Por quê: o banco entrega as mudanças por um canal ao vivo "quando disponível" e, sem ele, relê a cada ~30 s; os jogadores
   viam rolagens e tokens uns 12 s depois. O banco continua sendo a fonte da verdade: quem entra depois, ou perde uma
   mensagem, recebe pelo caminho normal. Sem a room (ou desligada), tudo funciona como antes.
   Nunca vão pela via rápida as coleções só do mestre (masmorras, tokens, rolagensOcultas...): a room chega a todos.

   Camada: o que chega fica por cima do que o banco trouxe, até o banco trazer o mesmo conteúdo. Cada mensagem leva a
   impressão (hash) das versões que ela substitui; quem recebe guarda as versões já vistas (pela via rápida e a que o banco
   mostrava). Banco com uma versão já vista = atrasado, a camada fica; banco com uma versão NUNCA vista = alguém gravou sem
   a via rápida, o banco vence na hora. Camada sem mensagem nova por VIDA ms sai sozinha.

   window.VIA: envolver(db) devolve um db com a mesma cara; ligar(room) liga as mensagens; avisar(caminho, op, dados)
   manda antes da gravação (quando a gravação espera numa fila); medidas() mostra os tempos; desligar(v) para comparar.
   sinal(tipo, dados) e aoSinal(tipo, f): mensagens que não são documentos (o traço da caneta no mapa, mesa-desenho.js), pela mesma
   room e na mesma fila com ritmo; não passam pelo banco e só chegam a quem está ligado agora. */
(function(){
'use strict';
/* coleções com read:'view' em TESTES/regras-banco.json (TESTES/regras.js confere que nenhuma secreta entrou aqui) */
const PUB = new Set(['config','regras','characters','estado','requests','publicas','monstros','homebrew','imagens','mundosPub',
  'tokensPub','tokensJog','rolagens','combate','pedidosJogo','lojasPub','sessoes','eventos','eventosArq','diarios','efeitos','desenhos','pistas','saque']);
const TOPICO = 'db';
const CHAVE = 'config/via'; /* interruptor geral: passa pela via rápida mesmo desligada (senão desligar ou ligar para todos levaria o tempo do banco) */
const VIDA = 45000;        /* camada sem mensagem nova por 45 s sai (o banco relê a cada ~30 s quando o canal ao vivo falha) */
const MAX = 96 * 1024;     /* documento maior que isso só vai pelo banco */
const PEDACO = 3300;       /* bytes por mensagem (o limite da room é 4 KiB) */
const ENTRE = 90;          /* o mesmo documento sai no máximo a cada 90 ms por pedaço (vai só a última versão) */
const RITMO = 0.03, FOLGA = 50; /* no máximo ~30 mensagens por segundo, com folga de 50 (a room aceita ~40/s) */

const clone = o => o == null ? null : JSON.parse(JSON.stringify(o));
const plano = o => !!o && typeof o === 'object' && !Array.isArray(o);
/* igual ao update do banco: objetos aninhados se mesclam; o resto (listas inclusive) troca inteiro */
const mesclar = (a, b) => { a = plano(a) ? a : {}; for (const [k, v] of Object.entries(b || {})){ a[k] = plano(v) && plano(a[k]) ? mesclar(a[k], v) : clone(v); } return a; };
const estavel = o => Array.isArray(o) ? '[' + o.map(estavel).join(',') + ']'
  : plano(o) ? '{' + Object.keys(o).filter(k => o[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + estavel(o[k])).join(',') + '}'
  : JSON.stringify(o === undefined ? null : o);
const hashTxt = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
const impressao = v => hashTxt(estavel(v == null ? null : v));
const enc = new TextEncoder(), bytes = s => enc.encode(s).length;
const colDe = p => String(p).split('/')[0];
const idDe = p => String(p).slice(String(p).indexOf('/') + 1);
const valido = p => typeof p === 'string' && /^[A-Za-z]+\/[A-Za-z0-9_\-.~:@+]+$/.test(p) && !/\/\.\.?$/.test(p) && PUB.has(colDe(p));

const V = {room:null, ligada:false, off:false, cols:new Map(), docs:new Map(), over:new Map(), ult:new Map(), pend:new Map(), cheio:new Map(), local:false, geral:true, partes:new Map(),
  med:{env:0, rec:0, via:[], banco:[], grav:[], erros:0}, seq:0, ouvintes:new Set()};
const guarda = (arr, v) => { arr.push(Math.round(v)); if (arr.length > 40) arr.shift(); };

/* ---------- o que o banco trouxe por último (para mesclar updates e saber o que já foi visto) ---------- */
function realDe(p){
  const c = V.cols.get(colDe(p)), id = idDe(p);
  if (c) for (const L of c) if (L.docs) return L.docs.has(id) ? L.docs.get(id) : null;
  const d = V.docs.get(p); if (d) for (const L of d) if (L.tem) return L.v;
  return null;
}
const temOuvinte = p => { const c = V.cols.get(colDe(p)), d = V.docs.get(p); return !!((c && c.size) || (d && d.size)); };

/* ---------- o que chega pela via rápida vira uma camada por cima do que o banco trouxe ---------- */
function aplicar(m, t0){
  if (!plano(m) || !valido(m.p) || !['set','update','delete'].includes(m.o)) return;
  if (m.o !== 'delete' && !plano(m.d)) return;
  const p = m.p; if (!temOuvinte(p)) return; /* ninguém aqui olha esse documento: o banco traz quando precisar */
  const ant = V.over.get(p), real = realDe(p), kReal = impressao(real);
  const v = m.o === 'set' ? clone(m.d) : m.o === 'update' ? mesclar(clone(ant ? ant.v : real) || {}, m.d) : null;
  const k = impressao(v), kRem = typeof m.h === 'string' && m.h.length < 16 ? m.h : k; /* kRem: o documento inteiro do lado de quem mandou */
  V.med.rec++; if (typeof m.t === 'number' && t0) guarda(V.med.via, Math.max(0, t0 - m.t));
  if (k === kReal || kRem === kReal){ if (ant){ V.over.delete(p); entregarCaminho(p); } return; } /* o banco já mostra isso */
  const vistas = ant ? ant.vistas : new Set([kReal]);
  if (ant){ vistas.add(ant.k); vistas.add(ant.kRem); }
  if (Array.isArray(m.a)) m.a.slice(0, 20).forEach(x => { if (typeof x === 'string' && x.length < 16) vistas.add(x); });
  while (vistas.size > 60) vistas.delete(vistas.values().next().value);
  V.over.set(p, {v, k, kRem, t:Date.now(), vistas});
  entregarCaminho(p);
}
function entregarCaminho(p){
  const c = V.cols.get(colDe(p)); if (c) c.forEach(entregarCol);
  const d = V.docs.get(p); if (d) d.forEach(entregarDoc);
}
/* o banco trouxe uma versão: igual à camada = alcançou (mede quanto demorou); já vista = atrasado; nunca vista = o banco vence */
function conferir(p, real){
  const o = V.over.get(p); if (!o) return;
  const k = impressao(real);
  if (k === o.k || k === o.kRem){ V.over.delete(p); guarda(V.med.banco, Date.now() - o.t); return; }
  if (o.vistas.has(k) && Date.now() - o.t < VIDA) return;
  V.over.delete(p);
}
const snapDoc = (id, v, meta) => ({id, exists:v != null, data:() => v == null ? undefined : clone(v), metadata:meta, ref:null});
function entregarCol(L){
  if (!L.docs) return;
  const col = L.c, m = new Map(L.docs), meta = L.meta || {fromCache:false, hasPendingWrites:false};
  for (const [p, o] of V.over) if (colDe(p) === col){ const id = idDe(p); if (o.v == null) m.delete(id); else m.set(id, o.v); }
  const docs = [...m.keys()].sort().map(id => snapDoc(id, m.get(id), meta));
  try { L.cb({docs, size:docs.length, empty:!docs.length, metadata:meta, docChanges:() => []}); } catch (e){ console.warn('via rápida', e); }
}
function entregarDoc(L){
  if (!L.tem) return;
  const o = V.over.get(L.p), v = o ? o.v : L.v, meta = L.meta || {fromCache:false, hasPendingWrites:false};
  try { L.cb(snapDoc(idDe(L.p), v, meta)); } catch (e){ console.warn('via rápida', e); }
}
/* camada que ficou sem mensagem nova e sem o banco alcançar (gravação que falhou, por exemplo): sai sozinha */
setInterval(() => { const ag = Date.now(); for (const [p, o] of [...V.over]) if (ag - o.t > VIDA){ V.over.delete(p); entregarCaminho(p); } }, 5000);

/* ---------- o db envolvido: mesma cara do db da plataforma ---------- */
function envolver(db){
  if (!db || db.__via) return db;
  const ouvirCol = (c, real, cb, err) => {
    const L = {c, cb, docs:null, meta:null};
    if (!V.cols.has(c)) V.cols.set(c, new Set()); V.cols.get(c).add(L);
    const un = real.onSnapshot(s => {
      L.docs = new Map(); s.docs.forEach(x => { if (x.exists) L.docs.set(x.id, x.data()); }); L.meta = s.metadata;
      let camada = false;
      for (const p of [...V.over.keys()]) if (colDe(p) === c){ conferir(p, L.docs.has(idDe(p)) ? L.docs.get(idDe(p)) : null); if (V.over.has(p)) camada = true; }
      if (!camada){ try { cb(s); } catch (e){ console.warn('via rápida', e); } }
      else entregarCol(L);
    }, err);
    return () => { const s = V.cols.get(c); if (s) s.delete(L); if (typeof un === 'function') un(); };
  };
  const ouvirDoc = (p, real, cb, err) => {
    const L = {p, cb, tem:false, v:null, meta:null};
    if (!V.docs.has(p)) V.docs.set(p, new Set()); V.docs.get(p).add(L);
    const un = real.onSnapshot(s => { L.tem = true; L.v = s.exists ? s.data() : null; L.meta = s.metadata; conferir(p, L.v);
      if (!V.over.has(p)){ try { cb(s); } catch (e){ console.warn('via rápida', e); } } else entregarDoc(L); }, err);
    return () => { const s = V.docs.get(p); if (s) s.delete(L); if (typeof un === 'function') un(); };
  };
  const medir = pr => { const t = Date.now(); if (pr && pr.then) pr.then(() => guarda(V.med.grav, Date.now() - t), () => {}); return pr; };
  const doc = p => { const real = db.doc(p); return {
    id:idDe(p), path:p,
    get: (...a) => real.get(...a),
    set: (d, op) => { avisar(p, op && op.merge ? 'update' : 'set', d); return medir(real.set(d, op)); },
    update: d => { avisar(p, 'update', d); return medir(real.update(d)); },
    delete: () => { avisar(p, 'delete'); return medir(real.delete()); },
    onSnapshot: (cb, err) => ouvirDoc(p, real, cb, err)
  }; };
  const collection = c => { const real = db.collection(c); return {
    path:c,
    onSnapshot: (cb, err) => ouvirCol(c, real, cb, err),
    doc: id => id === undefined ? real.doc() : doc(c + '/' + id), /* id novo: direto no banco (o app não usa) */
    get: (...a) => real.get(...a)
  }; };
  return {__via:true, doc, collection};
}

/* ---------- mandar ---------- */
/* cada mensagem leva a impressão (h) do documento INTEIRO depois da mudança. Num update, quem manda calcula o documento
   inteiro a partir do último que calculou (ou do que o banco trouxe), então quem recebe reconhece qualquer versão que o
   banco mostrar, até as do meio de um arrasto que não saíram (vão em "a"). */
const juntarMsg = (a, b) => b.o !== 'update' || a.o === 'delete' ? b : {o:a.o, d:mesclar(clone(a.d), b.d)};
function avisar(p, o, d){
  if ((V.off && p !== CHAVE) || !V.room || !valido(p) || !['set','update','delete'].includes(o)) return;
  if (o !== 'delete' && !plano(d)) return;
  const agora = Date.now(), c = V.cheio.get(p), pe = V.pend.get(p);
  const base = c && agora - c.t < 10000 ? c.v : realDe(p);
  if (o === 'delete' && base == null && !pe) return; /* nada a apagar para ninguém */
  const v = o === 'set' ? clone(d) : o === 'update' ? mesclar(clone(base) || {}, d) : null, h = impressao(v);
  V.cheio.set(p, {v, t:agora});
  const novo = {o, d:o === 'delete' ? null : clone(d)};
  if (pe){ if (pe.h !== h) pe.ant.push(pe.h); pe.m = juntarMsg(pe.m, novo); pe.h = h; return; } /* ainda não saiu: vai junto */
  const ult = V.ult.get(p);
  if (ult && ult.h === h) return; /* a gravação que esperava na fila: já saiu igual */
  const falta = ult ? ENTRE * (ult.n || 1) - (agora - ult.t) : 0, reg = {m:novo, h, ant:[]}; /* documento grande espera mais entre uma e outra */
  V.pend.set(p, reg);
  const vai = () => { if (V.pend.get(p) !== reg) return; V.pend.delete(p); enviar(p, reg); };
  if (falta > 0) setTimeout(vai, falta); else Promise.resolve().then(vai);
}
function enviar(p, reg){
  const r = V.room; if (!r || !V.ligada || (V.off && p !== CHAVE)) return;
  const ult = V.ult.get(p); if (ult && ult.h === reg.h) return;
  const ul = {t:Date.now(), h:reg.h, n:1}; V.ult.set(p, ul);
  const txt = JSON.stringify({p, o:reg.m.o, d:reg.m.d, h:reg.h, a:reg.ant.filter(x => x !== reg.h).slice(-20), t:Date.now()});
  if (txt.length > MAX) return;
  if (bytes(txt) <= PEDACO){ V.med.env++; emitir([{m:txt}], p === CHAVE); return; }
  /* documento grande: vai em pedaços, montados do outro lado */
  const k = (++V.seq).toString(36) + Math.random().toString(36).slice(2, 6), ps = [];
  let i = 0; while (i < txt.length){ let n = Math.min(PEDACO, txt.length - i); while (n > 1 && bytes(JSON.stringify(txt.substr(i, n))) > PEDACO) n = Math.floor(n * 0.8); ps.push(txt.substr(i, n)); i += n; }
  if (ps.length > 40) return;
  ul.n = ps.length; V.med.env++; emitir(ps.map((s, j) => ({k, i:j, n:ps.length, s})), p === CHAVE);
}

/* fila com ritmo: os pedaços de uma mensagem saem juntos, em ordem; acima do ritmo esperam um pouco */
const FILA = [], BALDE = {n:FOLGA, t:Date.now()}; let bombaT = 0;
const erroEnvio = e => { V.med.erros++; if (e && /not_permitted|not_granted|revoked|capability/.test(e.code || '')){ V.ligada = false; avisarOuvintes(); } };
function emitir(lista, sempre){ FILA.push(...lista.map(x => ({x, s:!!sempre}))); if (FILA.length > 400) FILA.splice(0, FILA.length - 400); bombear(); }
function bombear(){
  const ag = Date.now(); BALDE.n = Math.min(FOLGA, BALDE.n + (ag - BALDE.t) * RITMO); BALDE.t = ag;
  if (!V.room || !V.ligada){ FILA.length = 0; return; }
  if (V.off) for (let i = FILA.length - 1; i >= 0; i--) if (!FILA[i].s) FILA.splice(i, 1);
  while (FILA.length && BALDE.n >= 1){ BALDE.n--; const it = FILA.shift(); Promise.resolve().then(() => V.room.emit(TOPICO, it.x)).catch(erroEnvio); }
  if (FILA.length && !bombaT) bombaT = setTimeout(() => { bombaT = 0; bombear(); }, 50);
}

/* ---------- sinais: mensagens que não são documentos do banco ---------- */
const SINAIS = new Map();
function sinal(tipo, dados){
  if (V.off || !V.room || !V.ligada || typeof tipo !== 'string') return false;
  const txt = JSON.stringify({g:tipo, d:dados, t:Date.now()}); if (bytes(txt) > PEDACO) return false;
  V.med.env++; emitir([{g:txt}]); return true;
}
function receberSinal(txt, peer){
  if (V.off) return; let m; try { m = JSON.parse(txt); } catch { return; }
  const fs = plano(m) && typeof m.g === 'string' && SINAIS.get(m.g); if (!fs) return; V.med.rec++;
  fs.forEach(f => { try { f(m.d, peer); } catch (e){ console.warn('via rápida', e); } });
}

/* ---------- receber ---------- */
function receber(msg){
  if (!msg || msg.sameTab || !plano(msg.data)) return;
  const t0 = Date.now(), x = msg.data;
  if (typeof x.g === 'string'){ receberSinal(x.g, msg.peer); return; }
  const ler = txt => { let m; try { m = JSON.parse(txt); } catch { return; } if (V.off && (!plano(m) || m.p !== CHAVE)) return; try { aplicar(m, t0); } catch (e){ console.warn('via rápida', e); } };
  if (typeof x.m === 'string'){ ler(x.m); return; }
  if (V.off) return; /* desligada: pedaços nem são montados */
  if (typeof x.k !== 'string' || typeof x.s !== 'string' || !(x.n > 0 && x.n <= 40) || !(x.i >= 0 && x.i < x.n) || x.i % 1) return;
  const chave = String(msg.peer) + ':' + x.k; let b = V.partes.get(chave);
  if (!b){ b = {n:x.n, s:[], c:0, t:t0}; V.partes.set(chave, b); }
  if (b.n === x.n && b.s[x.i] == null){ b.s[x.i] = x.s; b.c++; }
  if (b.c === b.n){ V.partes.delete(chave); ler(b.s.join('')); }
  for (const [kk, bb] of V.partes) if (t0 - bb.t > 15000) V.partes.delete(kk);
}
function ligar(room){
  if (!room || V.room) return;
  V.room = room;
  const caiu = () => { V.ligada = false; avisarOuvintes(); };
  try { V.ligada = !!room.connected(); room.onConnection(c => { V.ligada = !!c; avisarOuvintes(); }, caiu); } catch { V.ligada = false; }
  try { room.on(TOPICO, receber, caiu); } catch (e){ console.warn('via rápida', e); }
  try { room.onPeers(() => avisarOuvintes()); } catch {}
  avisarOuvintes();
}
/* desligada (neste aparelho ou para todos): tira as camadas e volta ao que o banco trouxe, exatamente como antes */
function aplicarOff(){
  const era = V.off; V.off = V.local || !V.geral;
  if (V.off && !era){
    for (const p of [...V.over.keys()]) if (p !== CHAVE) V.over.delete(p);
    for (const p of [...V.pend.keys()]) if (p !== CHAVE) V.pend.delete(p);
    V.cheio.clear(); V.partes.clear();
    V.cols.forEach(s => s.forEach(entregarCol)); V.docs.forEach((s, p) => { if (p !== CHAVE) s.forEach(entregarDoc); });
  }
  avisarOuvintes();
}
function avisarOuvintes(){ V.ouvintes.forEach(f => { try { f(); } catch {} }); }
const media = a => a.length ? Math.round(a.reduce((s, v) => s + v, 0) / a.length) : null;
function medidas(){
  const r = V.room; let pessoas = 0; try { pessoas = r ? r.peers().filter(p => p.kind === 'viewer').length : 0; } catch {}
  return {ligada:!!(r && V.ligada), desligada:V.local, geralDesligada:!V.geral, pessoas, enviadas:V.med.env, recebidas:V.med.rec, erros:V.med.erros,
    via:media(V.med.via), banco:media(V.med.banco), gravar:media(V.med.grav), amostras:{via:V.med.via.slice(-8), banco:V.med.banco.slice(-8), gravar:V.med.grav.slice(-8)}};
}

window.VIA = {envolver, ligar, avisar, medidas, PUB, aoMudar:f => { V.ouvintes.add(f); return () => V.ouvintes.delete(f); },
  sinal, aoSinal:(tipo, f) => { if (!SINAIS.has(tipo)) SINAIS.set(tipo, new Set()); SINAIS.get(tipo).add(f); return () => SINAIS.get(tipo).delete(f); },
  desligar:v => { V.local = !!v; aplicarOff(); }, /* só neste aparelho, até recarregar (para comparar) */
  geral:v => { V.geral = v !== false; aplicarOff(); }, /* interruptor geral (config/via) */
  /* para os testes: simula uma mensagem chegando de outra pessoa */
  teste:{receber, aplicar, impressao, estado:() => ({over:[...V.over.keys()], pend:[...V.pend.keys()]})}};
})();
