/* Mesa de RPG — tokens no mapa das masmorras (personagens e monstros), com movimento sincronizado.
   Carregado antes do script principal; o módulo MAS chama window.MESA_TOKENS(MESA_API, X).
   Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html).

   Banco:
   - tokens/<masmorra>    (só mestres)  {at, mon:{<id>:{nome,en,n,x,y,andar,tam,vis,pv,max,caido,sala}}, pj:{<ficha>:{x,y,andar,at}}}
   - tokensPub/<masmorra> (todos leem)  a mesma coisa sem os monstros escondidos e sem os PV dos monstros
   - tokensJog/<pessoa>   (cada jogador grava o seu) {pos:{"<masmorra>__<ficha>":{x,y,andar,at}}}
   - areas (em tokens e tokensPub; só o mestre grava): {<rolagem>:{forma, nome, tipo, conc:<ficha>, quem, at, bloq, aviso, res}} = área de magia de concentração
     que fica no mapa enquanto dura a concentração (spec areas-magia-mapa.md, Fase 6)
   Movimento (só limita o jogador): pos.mv = {k:'r<andar>' (fora de combate) ou 'c<início>.<zeradas>' (combate), n:rodada, g:quadrados andados}; gasto de rodada antiga vale zero.
   Do mestre, em tokens/tokensPub: mov = {rod:{<andar>:n}, z:n (vezes que zerou em combate), disp:{<ficha>:'<k>|<n>'} (Disparada naquela rodada)}. Ver estadoMov.
   A posição de um personagem é a mais recente (at) entre a do mestre e a do dono da ficha. */
window.MESA_TOKENS = function(M, X){
'use strict';
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const CORES = ['#3b7dd8','#3f9b5a','#b0559c','#d9822b','#2aa0a4','#8a6bd1','#c9a227','#4f6fa8','#a0643a'];
const corDe = id => { let a = 7; for (const ch of String(id)) a = (a*31 + ch.charCodeAt(0))>>>0; return CORES[a % CORES.length]; };
const chave = (mid, cid) => mid + '__' + cid;
const novoId = () => 't' + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const TAM_NOME = {1:'Médio ou menor', 2:'Grande', 3:'Enorme', 4:'Imenso'};
const metros = n => String(Math.round(n*1.5*10)/10).replace('.', ',') + ' m';

const T = {store:null, mest:{}, pub:{}, jog:{}, jogLocal:{}, mestLocalAt:{}, sel:null, drag:null, engolir:0, unsubM:null, imgs:new Map(), oc:null, msg:''};
/* caneta no mapa (mesa-desenho.js, spec DOCUMENTOS/desenhar-mapa.md): os toques do mapa passam por ela primeiro quando está ligada */
const DZ = window.MESA_DESENHO ? window.MESA_DESENHO(M, {geo: () => geometria(), mapa: () => X.mapa(), mestre: () => X.mestre(), render: () => X.render(),
  engolir: () => { T.engolir = Date.now() + 450; },
  corPadrao: d => { if (X.mestre()) return '#e0b555'; const meu = d && d.mapa ? lista(d).find(t=>t.pj && t.dono && t.dono===M.myId()) : null; return meu ? meu.cor : corDe(M.myId() || 'demo'); },
  /* o mestre deixa ou não os jogadores desenharem nesta masmorra (dzJog:false no documento de tokens e na cópia dos jogadores) */
  jogPode: mid => (((X.mestre() ? T.mest[mid] : T.pub[mid]) || {}).dzJog !== false),
  setJogPode: (mid, v) => { if (!X.mestre() || !mid) return; const doc = docMest(mid); if (v) delete doc.dzJog; else doc.dzJog = false; gravarMest(mid, doc); },
  ehMestreId: id => !!(M.ehMestreId && M.ehMestreId(id)),
  meuNome: d => { if (X.mestre()) return 'Mestre'; const meu = d && d.mapa ? lista(d).find(t=>t.pj && t.dono && t.dono===M.myId()) : null; return primeiroNome(meu ? meu.nome : (M.nomeDe ? M.nomeDe(M.myId()) : '')) || 'Jogador'; }}) : null;

/* clima no mapa (mesa-clima.js): guardado por andar no documento de tokens e na cópia dos jogadores. gravar devolve false se os tokens ainda não
   chegaram do banco (gravar antes apagaria os que estão lá) */
const CLI = window.MESA_CLIMA ? window.MESA_CLIMA(M, {geo: () => geometria(), mestre: () => X.mestre(), render: () => X.render(), arrastando: () => !!T.drag,
  ocultas: d => X.ocultas ? X.ocultas(d) : null, visivel: (d, i) => X.salaVis ? X.salaVis(d, i) : true, aberto: d => !!(X.aberto && X.aberto(d)),
  ler: mid => ((X.mestre() ? T.mest[mid] : T.pub[mid]) || {}).clima || null,
  gravar: (mid, andar, cl) => { if (!T.store || !T.mestPronto) return false; const doc = docMest(mid), c = {...(doc.clima||{})}; if (cl) c[andar] = cl; else delete c[andar];
    if (Object.keys(c).length) doc.clima = c; else delete doc.clima; gravarMest(mid, doc); return true; }}) : null;

/* formulário "✦ Criatura" (familiar, montaria ou convocação) no painel do personagem selecionado */
function cvForm(t){
  const f = T.cv, L = X.monLista ? X.monLista() : [];
  return `<div class="tok-sel tok-cv-form" data-cv-form><b>✦ Criatura de ${h(t.nome)}</b>
    <label class="small">Criatura<input id="tok-cv-nome" list="tok-cv-lista" maxlength="40" value="${h(f.nome)}" placeholder="Ex.: Coruja, Lobo, Cavalo de Guerra" autocomplete="off"></label>
    <datalist id="tok-cv-lista">${L.map(m=>`<option value="${h(m.pt)}"></option>`).join('')}</datalist>
    <label class="small">PV<input id="tok-cv-pv" type="number" min="1" max="999" inputmode="numeric" value="${h(f.pv)}" placeholder="${f.pvSug ? f.pvSug : '—'}" style="width:70px"></label>
    <label class="small">Tamanho<select id="tok-cv-tam">${[1,2,3,4].map(n=>`<option value="${n}" ${n===(+f.tam||1)?'selected':''}>${TAM_NOME[n]}</option>`).join('')}</select></label>
    <label class="small">Desloc. (m)<input id="tok-cv-desl" type="number" min="1.5" max="60" step="1.5" inputmode="decimal" value="${h(f.desl)}" placeholder="9" style="width:70px"></label>
    <span id="tok-cv-livre"${!f.nome || cvMonDe(f.nome) ? ' hidden' : ''}>${M.cria ? M.cria.campos(f, 'novo') : ''}</span>
    <button class="btn sm pri" data-act="tok-cv-ok">Pôr no mapa</button><button class="btn sm" data-act="tok-cv-x">Cancelar</button>
    <span class="muted small" style="flex-basis:100%">Familiar, montaria ou criatura convocada: aparece ao lado e age na vez do personagem. Da lista, o PV, a CA, os ataques e o tamanho vêm da ficha do monstro. Fora da lista, preencha a CA e o ataque.</span></div>`;
}
function cvMonDe(nome){ const n = nomeBase(nome); return (X.monLista ? X.monLista() : []).find(m=>nomeBase(m.pt)===n || nomeBase(m.en)===n) || null; }
document.addEventListener('input', e=>{ const x = e.target; if (!T.cv || !x || !x.closest || !x.closest('[data-cv-form]')) return;
  if (x.id==='tok-cv-nome'){ T.cv.nome = x.value; const m = cvMonDe(x.value), pv = document.getElementById('tok-cv-pv'), tm = document.getElementById('tok-cv-tam');
    { const lv = document.getElementById('tok-cv-livre'); if (lv) lv.hidden = !String(x.value).trim() || !!m; }
    T.cv.pvSug = m && X.pv ? X.pv(m.en) || '' : ''; if (pv) pv.placeholder = T.cv.pvSug || '—';
    if (m && tm && X.tamanho){ T.cv.tam = String(X.tamanho(m.en) || 1); tm.value = T.cv.tam; } }
  else if (x.id==='tok-cv-pv') T.cv.pv = x.value; else if (x.id==='tok-cv-desl') T.cv.desl = x.value; else if (x.id==='tok-cv-tam') T.cv.tam = x.value; });
document.addEventListener('change', e=>{ if (T.cv && e.target && e.target.id==='tok-cv-tam') T.cv.tam = e.target.value; });
/* ---------------- banco ---------------- */
function makeStore(db){
  if (db){
    const chain = {};
    const q = (k, fn) => (chain[k] = (chain[k]||Promise.resolve()).catch(()=>{}).then(fn));
    /* só a última versão: enquanto uma gravação espera na fila, a nova toma o lugar dela (a velha nem vai ao banco).
       Sem isso, arrastar ou mexer rápido enfileirava cada passo e a posição final chegava aos outros só depois de todos. */
    const ult = {};
    const qUlt = (k, fn) => new Promise((res, rej) => { const w = ult[k]; if (w){ w.fn = fn; w.esp.push([res, rej]); return; }
      ult[k] = {fn, esp:[[res, rej]]};
      q(k, async () => { const x = ult[k]; delete ult[k]; try { await x.fn(); x.esp.forEach(([r]) => r()); } catch (e){ x.esp.forEach(([, j]) => j(e)); } }); });
    const jogPend = {};
    const toMap = s => { const m = {}; s.docs.forEach(x=>{ if (x.exists) m[x.id] = clone(x.data()); }); return m; };
    return {
      onMest: (cb, err) => db.collection('tokens').onSnapshot(s=>cb(toMap(s)), err),
      onPub: (cb, err) => db.collection('tokensPub').onSnapshot(s=>cb(toMap(s)), err),
      onJog: (cb, err) => db.collection('tokensJog').onSnapshot(s=>cb(toMap(s)), err),
      saveMest: (id, doc, pub) => (globalThis.VIA && VIA.avisar('tokensPub/'+id, 'set', pub), qUlt('t:'+id, ()=>Promise.all([db.doc('tokens/'+id).set(doc), db.doc('tokensPub/'+id).set(pub)]))),
      /* update mescla os objetos aninhados: cada personagem fica na sua chave. Grava direto (sem ler antes); só o documento que
         ainda não existe cai no set. As posições que chegam enquanto uma gravação espera vão juntas na próxima. */
      saveJog: (uid, k, pos) => { (jogPend[uid] ||= {})[k] = pos; if (globalThis.VIA) VIA.avisar('tokensJog/'+uid, 'update', {pos:{[k]:pos}});
        return qUlt('j:'+uid, async ()=>{ const p = jogPend[uid] || {}; delete jogPend[uid]; if (!Object.keys(p).length) return; const ref = db.doc('tokensJog/'+uid);
          try { await ref.update({pos:p}); } catch (e){ const sn = await ref.get(); if (sn.exists) throw e; await ref.set({pos:p}); } }); }
    };
  }
  /* demonstração: guarda no navegador e avisa as outras abas abertas (dá para testar com duas abas) */
  const K = 'mesa-tokens-demo'; let mem;
  const load = () => { try { mem = JSON.parse(localStorage.getItem(K) || 'null'); } catch { mem = null; } mem = mem || {mest:{}, pub:{}, jog:{}}; };
  const persist = () => { try { localStorage.setItem(K, JSON.stringify(mem)); } catch {} };
  const L = {m:[], p:[], j:[]};
  const fire = () => { L.m.forEach(f=>f(clone(mem.mest))); L.p.forEach(f=>f(clone(mem.pub))); L.j.forEach(f=>f(clone(mem.jog))); };
  load();
  window.addEventListener('storage', e=>{ if (e.key===K){ load(); fire(); } });
  return {
    onMest(cb){ L.m.push(cb); setTimeout(()=>cb(clone(mem.mest))); return ()=>{ const i = L.m.indexOf(cb); if (i>=0) L.m.splice(i,1); }; },
    onPub(cb){ L.p.push(cb); setTimeout(()=>cb(clone(mem.pub))); },
    onJog(cb){ L.j.push(cb); setTimeout(()=>cb(clone(mem.jog))); },
    async saveMest(id, doc, pub){ mem.mest[id] = clone(doc); mem.pub[id] = clone(pub); persist(); fire(); },
    async saveJog(uid, k, pos){ const j = mem.jog[uid] = mem.jog[uid] || {pos:{}}; j.pos[k] = clone(pos); persist(); fire(); }
  };
}
function erro(e){ T.msg = 'Não foi possível salvar o token (' + h(e && (e.code||e.message) || 'erro') + ').'; X.render(); }

/* cópia dos jogadores: só monstros à vista, sem os PV */
function pubDe(doc){
  const mon = {};
  Object.entries(doc.mon||{}).forEach(([k,t])=>{ if (t.vis) mon[k] = {nome:t.nome, en:t.en||'', n:t.n||0, x:t.x, y:t.y, andar:t.andar||0, tam:t.tam||1, caido:!!t.caido || (t.max>0 && t.pv<=0), cond:Array.isArray(t.cond)?t.cond:[], ex:+t.ex||0}; });
  return {at:doc.at||0, mon, pj:clone(doc.pj||{}), ...(doc.mov ? {mov:clone(doc.mov)} : {}), ...(doc.areas && Object.keys(doc.areas).length ? {areas:clone(doc.areas)} : {}), ...(doc.dzJog === false ? {dzJog:false} : {}), ...(doc.clima ? {clima:clone(doc.clima)} : {})};
}
function docMest(id){ return clone(T.mest[id] || {at:0, mon:{}, pj:{}}); }
function gravarMest(id, doc){
  doc.at = Date.now(); doc.mon = doc.mon||{}; doc.pj = doc.pj||{};
  T.mest[id] = doc; T.mestLocalAt[id] = doc.at;
  T.store.saveMest(id, doc, pubDe(doc)).catch(erro);
}

/* ---------------- tokens do mapa aberto ---------------- */
function grupoDe(d){ return M.grupo((d.params && d.params.campanha) || '', (d.params && d.params.extras) || [], (d.params && d.params.fora) || []); }
/* quadrados de uma sala, do meio para fora */
function celulasSala(d, i){
  const r = d.mapa.rooms[i]; if (!r) return [];
  const cx = r.x + (r.w-1)/2, cy = r.y + (r.h-1)/2, out = [];
  /* sala juntada (masmorra por imagem): as partes (r.partes) vêm depois do retângulo principal */
  [r, ...(r.partes||[])].forEach((q, n)=>{ for (let y=q.y; y<q.y+q.h; y++) for (let x=q.x; x<q.x+q.w; x++) out.push({x, y, k:(n ? 1e4 : 0) + Math.max(Math.abs(x-cx), Math.abs(y-cy))*10 + Math.abs(x-cx) + Math.abs(y-cy)}); });
  return out.sort((a,b)=>a.k-b.k);
}
/* personagens sem posição guardada ficam juntos na sala do G (ou na entrada) */
function posPadrao(d, n){
  const g = d.grupoEm || {andar:0, sala:0}, andar = g.andar||0;
  const A = d.andares ? d.andares[andar] : d; if (!A) return [];
  const dd = {mapa:A.mapa};
  const ob = X.obstaculos ? X.obstaculos({mapa:A.mapa, salas:A.salas}) : null;
  const cel = celulasSala(dd, g.sala).filter(c=>A.mapa.grid[c.y*A.mapa.w+c.x]!=='0' && !(ob && ob.has(c.y*A.mapa.w+c.x)));
  /* uma casa de folga entre eles quando a sala comporta */
  const esp = cel.filter(c=>(c.x+c.y)%2===0), lista = esp.length>=n ? esp : cel;
  return Array.from({length:n}, (_,k)=>lista[k] ? {x:lista[k].x, y:lista[k].y, andar} : null);
}
let icoCache = null;
const condIco = () => icoCache || (icoCache = Object.fromEntries((M.condLista ? M.condLista() : []).map(x=>[x.k, x.ico])));
/* última posição gravada pelo próprio jogador (traz o gasto de movimento, mesmo que o mestre tenha mexido no token depois) */
function posJog(id, cid){
  const k = chave(id, cid); let p = null;
  Object.values(T.jog).forEach(j=>{ const q = j && j.pos && j.pos[k]; if (q && (!p || (q.at||0)>(p.at||0))) p = q; });
  const lq = T.jogLocal[k]; return lq && (!p || lq.at>(p.at||0)) ? lq : p;
}
/* ---------------- movimento dos jogadores ----------------
   Combate: só na vez do personagem, até o deslocamento; cada rodada da fila começa do zero.
   Fora de combate: cada um anda até o deslocamento; quando todos os personagens de jogador do andar se moveram (qualquer distância),
   começa outra rodada. A conta sai dos dados que todos leem, então funciona mesmo com o mestre em outra tela.
   Diagonal custa 1 quadrado, como as outras direções (regra padrão). O mestre não tem limite, e mover como mestre não gasta. */
const MOV_VALE = 6*3600e3; /* gasto fora de combate esquecido de outra sessão não prende ninguém */
function estadoMov(d){
  if (!d || !d.id || !d.mapa) return null;
  const andar = d.andar||0, doc = (X.mestre() ? T.mest[d.id] : T.pub[d.id]) || {}, mov = doc.mov||{}, F = M.filaMov ? M.filaMov(d.id) : null, agora = Date.now();
  const toks = lista(d).filter(t=>t.pj), kr = 'r'+andar, mv = t => { const q = posJog(d.id, t.cid); return q && q.mv ? {...q.mv, at:q.at||0} : null; };
  const fora = toks.filter(t=>t.dono && !(M.ehMestre && M.ehMestre(t.dono)) && !(F && F.pjs.includes(t.cid)));
  const nDe = t => { const q = mv(t); return q && q.k===kr && q.g>0 && agora-q.at < MOV_VALE ? q.n : 0; };
  const topo = Math.max(1, +(mov.rod||{})[andar]||1, ...fora.map(nDe)), todos = fora.length>0 && fora.every(t=>nDe(t)===topo), rod = todos ? topo+1 : topo;
  const de = t => {
    const emC = !!(F && F.pjs.includes(t.cid)), tid = 'pj:'+t.cid, vez = emC && F.vez===tid;
    /* quem já jogou nesta rodada do combate: a Disparada marcada agora vale no próximo turno dele */
    const passou = emC && !vez && F.vez && F.fila.indexOf(tid)>=0 && F.fila.indexOf(tid) < F.fila.indexOf(F.vez);
    const k = emC ? 'c'+F.inicio+'.'+(mov.z||0) : kr, n = emC ? F.rodada + (passou ? 1 : 0) : rod, q = mv(t);
    const gasto = q && q.k===k && q.n===n && (emC || agora-q.at < MOV_VALE) ? Math.max(0, +q.g||0) : 0, disp = (mov.disp||{})[t.cid]===k+'|'+n;
    const lim = (M.desloc ? M.desloc(t.cid) : 0)*(disp ? 2 : 1);
    return {k, n, emC, vez, disp, lim, gasto, resta:Math.max(0, lim-gasto),
      bloq:!emC || vez ? '' : !F.vez || F.fila.indexOf(tid)<0 ? 'O combate está começando: role a iniciativa e espere a sua vez para mover.' : 'Espere a sua vez para mover. Agora é a vez de '+F.nome+'.'};
  };
  return {F, rod, andar, fora, faltam:todos ? fora : fora.filter(t=>nDe(t)!==topo), de};
}
const vaos = m => window.MESA_PONTES ? window.MESA_PONTES.bloq(m) : null;
const chRota = m => (m.abertas||[]).join(',') + (window.MESA_PAREDES ? window.MESA_PAREDES.assin(m) : '') + (window.MESA_PONTES ? window.MESA_PONTES.assin(m) : '');
/* tudo o que dá para alcançar a partir do token. Para o jogador, vis = só pelo que ele já vê; todo = também por trechos que ele não vê
   (sem porta secreta escondida): nesse caso a régua mostra a distância, mas não desenha por onde passa. */
function rotas(d, t){
  if (!X.luz || !X.luz.inundar) return null;
  const m = d.mapa, W = m.w, oc = X.mestre() ? null : (T.oc || X.ocultas(d)), ab = new Set(m.abertas||[]), fech = new Set();
  (m.doors||[]).forEach(p=>{ const n = p.y*W+p.x; if (p.t==='janela' || (X.luz.ativa(d) ? !ab.has(n) : !!(oc && oc.has(n) && p.t==='secreta'))) fech.add(n); }); /* janela: ninguém passa */
  /* paredes finas (mesa-paredes.js): sempre barram; portas na linha, como as de quadrado (fechadas com a iluminação; sem ela, só a secreta escondida do jogador) */
  const PW = window.MESA_PAREDES, B = PW && PW.bloq(m, p => X.luz.ativa(d) ? !PW.aberta(m, p) : !X.mestre() && p.t==='secreta' && !PW.aberta(m, p));
  const VB = vaos(m); /* vão sem ponte abaixada (mesa-pontes.js) */
  const chao = (x, y) => m.grid[y*W+x]!=='0' && !(VB && VB.has(y*W+x)) && !fech.has(y*W+x) && !(B && B.diag.has(y*W+x)), liga = B ? (x, y, dx, dy) => PW.passo(B, x, y, dx, dy) : null;
  const todo = X.luz.inundar(W, m.h, chao, t.x, t.y, -1, liga);
  return {ch:chRota(m), todo, vis:oc ? X.luz.inundar(W, m.h, (x, y)=>chao(x, y) && !oc.has(y*W+x), t.x, t.y, -1, liga) : todo};
}
/* passos e desenho do caminho até um quadrado; null = sem caminho */
function rotaAte(R, x, y){ if (!R) return null; const v = R.vis.ate(x, y); if (v) return {n:v.length-1, cam:v}; const a = R.todo.ate(x, y); return a ? {n:a.length-1, cam:null} : null; }
const seuMov = v => `restam ${metros(v.resta)} de ${metros(v.lim)}${v.disp ? ' 💨' : ''}`;
function movHtml(d){
  const E = estadoMov(d); if (!E) return '';
  const meus = lista(d).filter(t=>t.pj && t.dono===M.myId()), mestre = X.mestre(), F = E.F, out = [];
  if (!mestre) meus.forEach(t=>{ const v = E.de(t); out.push(v.bloq ? `<b>${h(primeiroNome(t.nome))}:</b> ${h(v.bloq)}` : `<b>${h(primeiroNome(t.nome))}${v.emC ? ', é a sua vez' : ''}:</b> ${seuMov(v)}`); });
  if (F){ if (mestre){ const t = F.vez && lista(d).find(x=>x.tid===F.vez); out.push(t ? `Vez de <b>${h(t.nome)}</b>: ${seuMov(E.de(t))}` : 'Em combate, cada jogador só anda na vez dele.'); } }
  else if (E.fora.length>1 || mestre && E.fora.length) out.push(E.faltam.length===E.fora.length ? 'Ninguém se moveu nesta rodada.' : `Faltam mover: <b>${E.faltam.map(t=>h(primeiroNome(t.nome))).join(', ')}</b>`);
  if (!out.length) return '';
  return `<span>🏃 ${out.join(' · ')}</span>${mestre ? ` <button class="btn sm" data-act="tok-mov-zerar" title="Zera o movimento de todos os jogadores">Nova rodada de movimento</button>` : ''}`;
}
/* barra do personagem no celular (mesa-celular.js): quanto ele ainda anda, já escrito em metros */
function movDe(d, cid){
  const E = estadoMov(d), t = E && lista(d).find(x=>x.pj && x.cid===cid); if (!t) return null;
  const v = E.de(t); return {resta:metros(v.resta), lim:metros(v.lim), bloq:v.bloq};
}
/* a linha do movimento muda sem redesenhar a página; avisa quando começa outra rodada fora de combate */
function atualizarMov(d){
  const el = document.getElementById('tok-mov'); if (el){ const n = movHtml(d); if (n!==el._mov){ el.innerHTML = n; el._mov = n; } }
  { const cel = M.celular && M.celular(); if (cel) cel.mov(); }
  const E = estadoMov(d); if (!E) return;
  { const es = document.getElementById('tok-mov-sel'), t = es && lista(d).find(x=>x.tid===T.sel && x.pj); if (t){ const v = E.de(t); es.textContent = `🏃 andou ${metros(v.gasto)} de ${metros(v.lim)}`; } }
  const k = d.id+'|'+E.andar;
  if (!E.F && T.movUlt && T.movUlt.k===k && E.rod>T.movUlt.rod && E.fora.length>1) M.toast('🏃 Nova rodada de movimento: todos podem andar de novo.');
  T.movUlt = {k, rod:E.F && T.movUlt && T.movUlt.k===k ? Math.max(E.rod, T.movUlt.rod) : E.rod};
}
/* jogador: por que não pode ir até ali ('' = pode); a mesma conta vale para arrastar e para as setas */
function barrado(d, t, r, v){
  if (v && v.bloq) return v.bloq;
  if (!r) return X.luz && !X.luz.passa(d, t.x, t.y, t.nx, t.ny) ? (vaos(d.mapa) ? 'Aí não dá: um vão ou uma porta fechada está no caminho.' : 'Aí não dá: uma porta fechada está no caminho. Peça ao mestre para abrir.') : 'Aí não dá: não há caminho até esse lugar.';
  if (v && r.n>v.resta) return v.resta ? `Longe demais: são ${metros(r.n)} e restam ${metros(v.resta)} de movimento.` : v.emC ? 'Você já usou todo o seu movimento neste turno.' : 'Você já usou todo o seu movimento. Espere os outros se moverem.';
  return '';
}
function lista(d, todosAndares, semLuz){
  if (!d || !d.mapa) return [];
  const mestre = X.mestre(), id = d.id, out = [];
  const doc = id ? (mestre ? T.mest[id] : T.pub[id]) : null;
  const grupo = grupoDe(d), fichas = new Map((M.fichas()||[]).map(c=>[c.id, c])), pad = posPadrao(d, grupo.length);
  grupo.forEach((g, k)=>{
    let p = doc && doc.pj && doc.pj[g.id] || null;
    { const q = id && posJog(id, g.id); if (q && (!p || (q.at||0)>(p.at||0))) p = q; }
    const pos = p || pad[k]; if (!pos) return;
    const f = fichas.get(g.id);
    out.push({tid:'pj:'+g.id, pj:true, cid:g.id, nome:g.nome, rot:(g.nome||'?').trim().charAt(0).toUpperCase(), x:pos.x, y:pos.y, andar:pos.andar||0, tam:1,
      conds:[...(g.cond||[]).map(x=>x.ico), ...(g.ex ? ['😩'] : []), ...(g.conc ? ['🧠'] : [])], conc:g.conc||'', cor:corDe(g.id), img:f && typeof f.retrato==='string' && f.retrato.startsWith('data:image/') ? f.retrato : '', pv:g.pv, max:g.max, segredo:!!g.segredo, dono:f && f.ownerId, padrao:!p});
    /* Forma Selvagem (mesa-forma.js): figura e tamanho da fera. Sem espaço ali (encostado na parede), o desenho recua um quadrado */
    const F = M.formaPj ? M.formaPj(g.id) : null;
    if (F){ const u = out[out.length-1], img = X.img(F.en), ico = X.ico ? X.ico(F.en) : null; u.forma = F.nome; u.tam = F.tam;
      if (img) u.img = img; else if (ico){ u.img = ''; u.ico = ico; }
      const q = F.tam>1 && [[0,0],[-1,0],[0,-1],[-1,-1]].map(([a, b])=>[u.x+a, u.y+b]).find(([x, y])=>x>=0 && y>=0 && cabe(d, x, y, F.tam, true)); if (q){ u.x = q[0]; u.y = q[1]; } }
  });
  /* convocações, familiares e montarias (spec concorrentes-lote2, item 6): vêm do estado da ficha (M.convDe), posição em tokens/tokensJog com a chave
     "<ficha>~<criatura>". Sem posição guardada, ficam num quadrado livre ao lado do dono (e o seguem até serem movidas). */
  if (M.convDe) grupo.forEach(g=>{ const L = M.convDe(g.id); if (!L.length) return; const dono = out.find(t=>t.pj && t.cid===g.id); if (!dono) return;
    L.forEach(v=>{
      const key = g.id + '~' + v.id, tam = Math.max(1, Math.min(4, +v.tam||1));
      let p = doc && doc.pj && doc.pj[key] || null; { const q = id && posJog(id, key); if (q && (!p || (q.at||0)>(p.at||0))) p = q; }
      const pos = p || pertoDe(d, dono, tam, out);
      const ico = v.en && X.ico ? X.ico(v.en) : null, img = v.en ? X.img(v.en) : '';
      out.push({tid:'cv:'+key, conv:true, cid:g.id, ckey:key, cvid:v.id, nome:v.nome, en:v.en||'', rot:(v.nome||'?').trim().charAt(0).toUpperCase(), x:pos.x, y:pos.y, andar:pos.andar||0, tam,
        conds:[], cor:dono.cor, img, ico:!img && ico ? ico : null, pv:v.pv, max:v.max||0, dono:dono.dono, donoNome:dono.nome, desl:v.desl||6, caido:v.max>0 && v.pv<=0, padrao:!p});
    }); });
  const oc = mestre ? null : X.ocultas(d), w = d.mapa.w;
  Object.entries(doc && doc.mon || {}).forEach(([k, t])=>{
    const tam = Math.max(1, Math.min(4, +t.tam||1));
    if (oc && (t.andar||0)===(d.andar||0)){ let esc = false; for (let j=0;j<tam && !esc;j++) for (let i=0;i<tam;i++) if (oc.has((t.y+j)*w + t.x+i)){ esc = true; break; } if (esc) return; }
    out.push({tid:'mon:'+k, mon:true, mid:k, nome:t.nome, en:t.en||'', rot:t.n ? String(t.n) : (t.nome||'?').charAt(0).toUpperCase(), x:t.x, y:t.y, andar:t.andar||0, tam,
      cond:Array.isArray(t.cond)?t.cond:[], ex:+t.ex||0, conds:[...(Array.isArray(t.cond)?t.cond:[]).map(k=>(condIco()[k]||'')).filter(Boolean), ...(+t.ex ? ['😩'] : []), ...(M.efDoMon ? M.efDoMon(k).map(e=>e.ico||'✨') : [])],
      cor:'#8e2b22', img:t.en ? X.img(t.en) : '', ico:t.en && X.ico ? X.ico(t.en) : null, pv:t.pv, max:t.max||0, vis:mestre ? !!t.vis : true, caido:!!t.caido || (t.max>0 && t.pv<=0), sala:t.sala});
    { const u = out[out.length-1]; if (!u.img && u.ico) u.cor = u.ico.cor; else u.ico = null; }
  });
  const res = todosAndares ? out : out.filter(t=>t.andar===(d.andar||0));
  return X.luz && !semLuz ? X.luz.filtrar(d, res) : res; /* iluminação: monstros no escuro somem para os jogadores */
}
/* algum quadrado do token fica num vão sem ponte? */
function noVao(d, x0, y0, tam){ const V = vaos(d.mapa); if (!V) return false; for (let j=0;j<tam;j++) for (let i=0;i<tam;i++) if (V.has((y0+j)*d.mapa.w + x0+i)) return true; return false; }
/* quadrado livre perto do dono para uma criatura sem posição guardada (anel de 1, depois de 2 quadrados) */
function pertoDe(d, dono, tam, ja){
  const livre = (x, y) => cabe(d, x, y, tam, true) && !noVao(d, x, y, tam) && !ja.some(t=>(t.andar||0)===(dono.andar||0) && x < t.x+t.tam && t.x < x+tam && y < t.y+t.tam && t.y < y+tam);
  for (let r = 1; r <= 2; r++) for (const [dx, dy] of [[r,0],[0,r],[-tam,0],[0,-tam],[r,r],[-tam,r],[r,-tam],[-tam,-tam],[r,1],[1,r]]){ const x = dono.x+dx, y = dono.y+dy; if (livre(x, y)) return {x, y, andar:dono.andar||0}; }
  return {x:dono.x, y:dono.y, andar:dono.andar||0};
}
/* movimento de uma criatura: no combate, só na vez do dono (age na vez dele, regra de 2024); cada arraste até o deslocamento dela */
function movConv(d, t){
  const F = M.filaMov ? M.filaMov(d.id) : null, tid = 'pj:'+t.cid, emC = !!(F && F.pjs.includes(t.cid)), vez = emC && F.vez===tid, lim = Math.max(1, +t.desl||6);
  return {k:'cv', n:0, emC, vez, disp:false, lim, gasto:0, resta:lim,
    bloq:!emC || vez ? '' : !F.vez || F.fila.indexOf(tid)<0 ? 'O combate está começando: ' + t.nome + ' age na vez de ' + (t.donoNome||'quem a convocou') + '.' : t.nome + ' age na vez de ' + (t.donoNome||'quem a convocou') + '. Agora é a vez de ' + F.nome + '.'};
}
/* alvos para uma jogada do personagem (mesa-jogada.js), só com o que ele vê no andar aberto: {L:[{tid, nome, pj, dist, livre, caido, ks}], perto} ou {aviso}.
   dist em quadrados, de borda a borda, diagonal = 1; livre = há uma linha reta sem parede nem porta fechada; perto = monstro que pode agir a 1,5 m. */
function alvosDe(cid){ /* cid = ficha, ou o tid de uma criatura do jogador ('cv:...'): tudo medido a partir dela */
  const d = X.ativo() && X.mapa(); if (!d || !d.id || !d.mapa) return {aviso:'Abra a masmorra para escolher no mapa.'};
  const L = lista(d), eu = L.find(t=>String(cid).startsWith('cv:') ? t.tid===cid : t.cid===cid && !t.conv); if (!eu) return {aviso:'Seu personagem não está neste andar do mapa: o QG não mede a distância.'};
  const out = L.filter(t=>t!==eu).map(t=>{
    const eixo = (a, ta, b, tb) => Math.max(0, b-(a+ta-1), a-(b+tb-1)), dist = Math.max(eixo(eu.x, eu.tam, t.x, t.tam), eixo(eu.y, eu.tam, t.y, t.tam));
    const ks = [...new Set([...(t.mon ? [...(t.cond||[]), ...(M.efDoMon ? M.efDoMon(t.mid).map(e=>e.k) : [])] : t.pj && M.condsPj ? M.condsPj(t.cid) : [])].filter(Boolean))];
    const cb = cobertura(d, eu, t, L), livre = cb.livre;
    return {tid:t.tid, nome:t.nome, pj:!!t.pj, ...(t.conv ? {cria:true} : {}), dist, livre, caido:!!t.caido, ks, en:t.en||'', tam:t.tam||1, ...(livre && cb.n ? {cob:cb.n, cobPor:cb.por} : {})}; });
  return {L:out, perto:out.some(t=>!t.pj && !t.cria && !t.caido && t.dist<=1 && !t.ks.some(k=>M.incapacita && M.incapacita(k)))};
}
/* cobertura do alvo b contra quem ataca de a, no mapa aberto (regras de 2024; método da grade): do canto do espaço de a que vê melhor, linhas até os
   4 cantos de um quadrado de b (o que aparece mais). 1 ou 2 linhas barradas por parede, porta fechada, janela ou parede fina = meia cobertura (+2 na CA
   e nas resistências de Destreza); 3 ou 4 = três quartos (+5). Sem parede no caminho, outra criatura de pé cortando a linha de centro a centro dá meia.
   Alcança (livre) se há a linha de centro (linhaLivre) ou alguma linha de canto a canto: alvo na quina da parede ou ao lado da porta entra, com cobertura.
   Sem nenhuma é cobertura total: o alvo nem entra na lista. {livre, n:0|2|5, por:'parede' ou o nome da criatura} */
function cobertura(d, a, b, L){
  const c = cobertura0(d, a, b, L), centro = linhaLivre(d, a, b);
  return {...c, livre:centro || c.menos < 4, n:centro || c.menos < 4 ? c.n : 0};
}
function cobertura0(d, a, b, L){
  const m = d.mapa, W = m.w, ab = new Set(m.abertas||[]), fech = new Set([...(X.luz && X.luz.ativa(d) ? (m.doors||[]).map(p=>p.y*W+p.x).filter(n=>!ab.has(n)) : []), ...(m.doors||[]).filter(p=>p.t==='janela').map(p=>p.y*W+p.x)]);
  const B = X.luz && X.luz.bloq ? X.luz.bloq(d) : null;
  const barra = (x0, y0, x1, y1) => { const n = Math.ceil(Math.max(Math.abs(x1-x0), Math.abs(y1-y0))*6);
    for (let k=1;k<n;k++){ const q = Math.floor(y0+(y1-y0)*k/n)*W + Math.floor(x0+(x1-x0)*k/n); if (m.grid[q]==='0' || fech.has(q) || (B && B.diag.has(q))) return true; }
    return !!(B && window.MESA_PAREDES.corta(B, x0, y0, x1, y1)); };
  const e = .08, cantos = (x, y, s) => [[x+e, y+e], [x+s-e, y+e], [x+e, y+s-e], [x+s-e, y+s-e]];
  let menos = 4;
  for (const [x0, y0] of cantos(a.x, a.y, a.tam||1)){
    for (let j=0;j<(b.tam||1) && menos;j++) for (let i=0;i<(b.tam||1) && menos;i++){ const nb = cantos(b.x+i, b.y+j, 1).filter(([x1, y1]) => barra(x0, y0, x1, y1)).length; if (nb < menos) menos = nb; }
    if (!menos) break; }
  if (menos) return {menos, n:menos <= 2 ? 2 : 5, por:'parede'};
  /* criatura no caminho: a linha do centro de a ao centro de b passa por dentro do espaço dela */
  const x0 = a.x+(a.tam||1)/2, y0 = a.y+(a.tam||1)/2, x1 = b.x+(b.tam||1)/2, y1 = b.y+(b.tam||1)/2, n = Math.ceil(Math.max(Math.abs(x1-x0), Math.abs(y1-y0))*6), f = .12;
  const o = (L||[]).find(o=>o!==a && o!==b && o.tid!==a.tid && o.tid!==b.tid && !o.caido && (o.andar||0)===(b.andar||0) && (()=>{ const s = o.tam||1;
    for (let k=1;k<n;k++){ const x = x0+(x1-x0)*k/n, y = y0+(y1-y0)*k/n; if (x > o.x+f && x < o.x+s-f && y > o.y+f && y < o.y+s-f) return true; } return false; })());
  return o ? {menos:0, n:2, por:o.nome||'outra criatura'} : {menos:0, n:0, por:''};
}
/* cobertura de um token contra o personagem cid, no mapa aberto da masmorra mid (aplicar dano, mesa-dano.js): {n, por} ou null sem o mapa */
function coberturaDe(mid, cid, tid){
  const d = X.ativo() && X.mapa(); if (!d || !d.id || d.id!==mid || !d.mapa) return null;
  const L = lista(d), eu = L.find(t=>t.cid===cid && t.pj), t = L.find(x=>x.tid===tid); if (!eu || !t) return null;
  const cb = cobertura(d, eu, t, L); return cb.livre ? cb : {n:0, por:''};
}
/* ações de combate aprovadas pelo mestre (mesa-acoes.js), no andar aberto */
/* Disparada do personagem: o deslocamento dobra no turno dele (o mesmo botão 💨 do token) */
function disparadaDe(cid){
  const d = X.ativo() && X.mapa(); if (!d || !d.id || !X.mestre()) return false;
  const pj = lista(d).find(x=>x.pj && x.cid===cid), E = estadoMov(d); if (!pj || !E) return false;
  const v = E.de(pj); if (v.disp) return true;
  const dz = docMest(d.id); dz.mov = dz.mov||{}; dz.mov.disp = {...(dz.mov.disp||{}), [cid]:v.k+'|'+v.n}; gravarMest(d.id, dz); X.render(); return true;
}
/* Empurrar: o alvo anda 1 quadrado para longe de quem empurra, se o espaço estiver livre. {ok} ou {nao: motivo} */
function empurrarDe(tid, deTid){
  const d = X.ativo() && X.mapa(); if (!d || !d.id || !X.mestre()) return {nao:'sem o mapa aberto'};
  const L = lista(d), t = L.find(x=>x.tid===tid), a = L.find(x=>x.tid===deTid); if (!t || !a) return {nao:'o token não está neste andar'};
  const c = (p, n) => p + (n-1)/2, sx = Math.sign(c(t.x, t.tam) - c(a.x, a.tam)), sy = Math.sign(c(t.y, t.tam) - c(a.y, a.tam));
  if (!sx && !sy) return {nao:'os tokens estão no mesmo lugar'};
  const nx = t.x + sx, ny = t.y + sy;
  /* para dentro de um vão (rio, abismo, lava): vai e cai, se não há parede fina entre os dois quadrados; o aviso da queda sai do mover */
  if (noVao(d, nx, ny, t.tam)){
    const PW = window.MESA_PAREDES, B = X.luz && X.luz.bloq ? X.luz.bloq(d) : null;
    if (!cabe(d, nx, ny, t.tam, true) || ocupado(d, t, nx, ny) || (B && !PW.passo(B, t.x, t.y, sx, sy))) return {nao:'o espaço atrás está ocupado ou é parede'};
    mover(d, t, nx, ny); X.render(); return {ok:true, vao:true};
  }
  if (!cabe(d, nx, ny, t.tam) || ocupado(d, t, nx, ny) || (X.luz && !X.luz.passa(d, t.x, t.y, nx, ny))) return {nao:'o espaço atrás está ocupado ou é parede'};
  mover(d, t, nx, ny); X.render(); return {ok:true};
}
/* alguma linha reta do centro do atacante até um quadrado do alvo sem passar por parede ou porta fechada? */
function linhaLivre(d, a, b){
  const m = d.mapa, ab = new Set(m.abertas||[]), fech = new Set([...(X.luz && X.luz.ativa(d) ? (m.doors||[]).map(p=>p.y*m.w+p.x).filter(n=>!ab.has(n)) : []), ...(m.doors||[]).filter(p=>p.t==='janela').map(p=>p.y*m.w+p.x)]); /* janela: não se ataca por ela */
  const B = X.luz && X.luz.bloq ? X.luz.bloq(d) : null; /* paredes finas: a linha também não pode cruzar uma delas */
  for (let j=0;j<b.tam;j++) for (let i=0;i<b.tam;i++){
    const x0 = a.x+a.tam/2, y0 = a.y+a.tam/2, x1 = b.x+i+.5, y1 = b.y+j+.5, n = Math.ceil(Math.max(Math.abs(x1-x0), Math.abs(y1-y0))*6); let ok = true;
    for (let k=1;k<n && ok;k++){ const q = Math.floor(y0+(y1-y0)*k/n)*m.w + Math.floor(x0+(x1-x0)*k/n); if (m.grid[q]==='0' || fech.has(q) || (B && B.diag.has(q))) ok = false; }
    if (ok && B && window.MESA_PAREDES.corta(B, x0, y0, x1, y1)) ok = false;
    if (ok) return true; }
  return false;
}
/* jogador escolhendo o alvo: anel dourado em quem foi escolhido (com a conta, se for mais de um) e véu em quem está fora de alcance */
function pintarAlvos(x, c, toks){
  const A = M.alvoMarcas && M.alvoMarcas(); if (!A) return;
  toks.forEach(t=>{ const cx = (t.x+t.tam/2)*c, cy = (t.y+t.tam/2)*c, r = raio(c, t.tam), n = A.sel[t.tid]||0;
    if (A.fora.has(t.tid)){ x.beginPath(); x.arc(cx, cy, r, 0, Math.PI*2); x.fillStyle = 'rgba(20,16,12,.6)'; x.fill(); }
    if (!n) return;
    x.beginPath(); x.arc(cx, cy, r+4, 0, Math.PI*2); x.lineWidth = 3; x.strokeStyle = '#ffd257'; x.stroke();
    if (n>1){ const br = Math.max(8, r*.5); x.beginPath(); x.arc(cx+r*.8, cy+r*.8, br, 0, Math.PI*2); x.fillStyle = '#ffd257'; x.fill(); x.fillStyle = '#2a1d10'; x.font = `800 ${Math.round(br*1.2)}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), cx+r*.8, cy+r*.8); } });
}
const podeMover = (d, t) => !!(d && d.id) && (X.mestre() || ((t.pj || t.conv) && t.dono && t.dono===M.myId()));

/* ---------------- desenho (canvas por cima do mapa) ---------------- */
function imagem(src){
  if (!src) return null;
  let im = T.imgs.get(src);
  if (!im){ im = new Image(); im.onload = () => desenhar(); im.onerror = () => {}; im.src = src; T.imgs.set(src, im); }
  return im.complete && im.naturalWidth ? im : null;
}
/* ícone do game-icons.net (caminho SVG em 512x512), guardado já pronto para o canvas */
const caminhos = new Map();
function caminho(dd){ let p = caminhos.get(dd); if (!p){ try { p = new Path2D(dd); } catch(e){ p = null; } caminhos.set(dd, p); } return p; }
function geometria(){
  const mapa = document.getElementById('mapa'), cv = document.getElementById('tokens'), d = X.mapa();
  if (!mapa || !cv || !d || !d.mapa) return null;
  const cssW = parseFloat(mapa.style.width) || mapa.clientWidth, cssH = parseFloat(mapa.style.height) || mapa.clientHeight;
  if (!cssW) return null;
  return {mapa, cv, d, m:d.mapa, cssW, cssH, c:cssW/d.mapa.w};
}
function raio(c, tam){ return Math.max(c*tam*.46, 7*Math.min(tam, 2)); }

/* ---------------- área de efeito no mapa (spec DOCUMENTOS/areas-magia-mapa.md, Fase 3) ----------------
   T.area = {mid, andar, forma (com x, y, ang, de), tipo (do dano, dá a cor), nome, conf (já marcada: só mostra), ao(forma, tids), fim()}
   T.adrag = o dedo ou o mouse que está mexendo na área. A conta de quem está dentro vem do mesa-areas.js (MESA_AREAS). */
const AR = () => window.MESA_AREAS;
function areaAqui(d){ return T.area && AR() && d && d.id === T.area.mid && (d.andar||0) === T.area.andar ? T.area : null; }
/* quem está dentro: tokens do andar, sem os monstros caídos */
function areaConta(d){
  const a = areaAqui(d); if (!a || AR().precisaDono(a.forma)) return {tids:[], n:0};
  const tids = AR().quem(a.forma, AR().gradeDe(d), lista(d).filter(t=>!(t.mon && t.caido))); return {tids, n:tids.length};
}
/* alcance (Fase 4, jogador conjurando): a.alc = {de:tid de quem conjura, m:metros}; devolve os metros até a forma quando passa do alcance, senão 0 */
function areaFora(a, d){
  if (!a || !a.alc || !(+a.alc.m > 0)) return 0;
  const t = lista(d).find(q=>q.tid===a.alc.de); if (!t) return 0;
  const m = AR().alcance(t, a.forma); return m > +a.alc.m ? m : 0;
}
const mTxt = n => String(Math.round(n*10)/10).replace('.', ',') + ' m';
function textoConta(d){
  const a = areaAqui(d); if (!a) return '';
  if (AR().precisaDono(a.forma)) return 'Toque no token de onde a área sai.';
  { const f = areaFora(a, d); if (f) return 'Fora do alcance (' + mTxt(f) + '; alcance ' + mTxt(+a.alc.m) + ')'; }
  const n = areaConta(d).n; return n === 1 ? '1 criatura na área' : n + ' criaturas na área';
}
function pintarArea(x, c, d, toks){
  const a = areaAqui(d), A = AR(); if (!a) return;
  if (!A.precisaDono(a.forma)){
    const cor = areaFora(a, d) ? '#d2463c' : A.cor(a.tipo), S = A.quadrados(a.forma, A.gradeDe(d), toks);
    x.save(); x.globalAlpha = a.conf ? .26 : .36; x.fillStyle = cor; S.forEach(k=>{ const [i, j] = k.split(',').map(Number); x.fillRect(i*c, j*c, c, c); }); x.restore();
    const k = A.contorno(a.forma, toks);
    if (k){
      x.save(); x.strokeStyle = cor; x.lineWidth = 2; x.setLineDash(a.conf ? [6,4] : []); x.beginPath();
      if (k.circ) x.arc(k.circ[0]*c, k.circ[1]*c, k.circ[2]*c, 0, Math.PI*2);
      else if (k.poli){ k.poli.forEach(([px, py], i)=> i ? x.lineTo(px*c, py*c) : x.moveTo(px*c, py*c)); x.closePath(); }
      else if (k.ret){ const [x0, y0, x1, y1, r] = k.ret; if (r && x.roundRect) x.roundRect(x0*c, y0*c, (x1-x0)*c, (y1-y0)*c, r*c); else x.rect(x0*c, y0*c, (x1-x0)*c, (y1-y0)*c); }
      x.stroke(); x.setLineDash([]);
      x.beginPath(); x.arc(k.ox*c, k.oy*c, Math.max(3, c*.12), 0, Math.PI*2); x.fillStyle = cor; x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#2a1d10'; x.stroke();
      x.restore();
    }
  }
  const el = document.getElementById('tok-area-n'); if (el) el.textContent = textoConta(d);
}
/* começar a mexer na área: no toque num token, as formas que saem de alguém passam a sair dele; o resto segue o dedo */
function areaPegar(G, cx, cy, id, folgaPx){
  const a = areaAqui(G.d); if (!a || a.conf) return false;
  const {px, py} = noPonto(G, {clientX:cx, clientY:cy}), toks = lista(G.d);
  if ((a.forma.pessoal || a.forma.f === 'emanacao') && !a.fixo){
    const t = acertou(G, px, py, folgaPx);
    if (t && t.tid !== a.forma.de){ a.forma = {...a.forma, de:t.tid}; delete a.forma.x; delete a.forma.y; T.adrag = id; desenhar(); areaBar(G.d); return true; }
  }
  T.adrag = id; areaMexer(cx, cy); return true;
}
function areaMexer(cx, cy){
  const G = geometria(), a = G && areaAqui(G.d); if (!a){ T.adrag = null; return; }
  /* o mapa acompanha o dedo: perto da borda do quadro (foco ou zoom), ele rola para aquele lado */
  { const w = G.mapa.parentElement; if (w && (w.scrollWidth > w.clientWidth || w.scrollHeight > w.clientHeight)){ const r = w.getBoundingClientRect(), B = 36, p = 14;
    const dx = cx < r.left + B ? -p : cx > r.right - B ? p : 0, dy = cy < r.top + B ? -p : cy > r.bottom - B ? p : 0; if (dx || dy) w.scrollBy(dx, dy); } }
  const {px, py} = noPonto(G, {clientX:cx, clientY:cy}), antes = !!AR().precisaDono(a.forma);
  a.forma = AR().posicionar(a.forma, px, py, lista(G.d)); desenhar();
  areaBar(G.d);
}
function areaSoltar(id){ if (!T.adrag || T.adrag !== id) return; T.adrag = null; T.engolir = Date.now() + 450; }
/* a barra da área troca o botão de confirmar sem redesenhar a página (no meio do arraste) */
const areaTrava = (a, d) => !!(a && (AR().precisaDono(a.forma) || areaFora(a, d)));
function areaBar(d){ const b = document.querySelector('[data-act="tok-area-ok"]'); if (b) b.disabled = areaTrava(areaAqui(d), d); }
/* "Como funciona?" (texto no dados-guia.js, AREA) */
function areaAjuda(){
  const G = window.MESA_GUIA_DADOS && MESA_GUIA_DADOS.AREA; if (!G) return '';
  const l = [...G.comum, ...(X.mestre() ? G.mestre : G.jogador)];
  return `<details class="tok-area-aj small"><summary>Como funciona?</summary><ul>${l.map(t=>`<li>${h(t)}</li>`).join('')}</ul></details>`;
}
function areaHtml(d){
  const a = areaAqui(d); if (!a) return '';
  const A = AR(), cor = A.cor(a.tipo), dono = a.forma.de ? lista(d).find(t=>t.tid===a.forma.de) : null, nm = dono ? h(dono.nome) : 'quem usa';
  const dica = a.dica ? h(a.dica) : a.fixo && (a.forma.pessoal || a.forma.f === 'emanacao') ? (a.forma.f === 'emanacao' ? `Fica em volta de ${nm}.` : `Arraste em volta de ${nm} para girar.`)
    : a.forma.f === 'emanacao' ? `Fica em volta de ${nm}; toque em outro token para trocar.`
    : a.forma.pessoal ? `Arraste em volta de ${nm} para girar; toque em outro token para trocar de onde sai.`
    : a.forma.f === 'cone' || a.forma.f === 'linha' ? 'Toque onde começa; depois arraste para girar.' : 'Toque ou arraste no mapa para pôr.';
  const cab = `<span class="tok-dot" style="background:${cor}"></span><b>📐 ${h(a.nome || 'Área')}</b> <span class="small muted">${h(A.rot(a.forma))}</span>
    <span class="small num" id="tok-area-n" aria-live="polite">${h(textoConta(d))}</span>`;
  return a.conf
    ? `<div class="tok-sel tok-area">${cab}<span class="small muted">marcada no mapa</span><button class="btn sm" data-act="tok-area-mover">Mover</button><button class="btn sm" data-act="tok-area-x">Tirar do mapa</button></div>`
    : `<div class="tok-sel tok-area" role="group" aria-label="Área no mapa">${cab}<span class="small muted">${dica}</span>${areaAjuda()}
      <button class="btn sm pri" data-act="tok-area-ok"${areaTrava(a, d) ? ' disabled' : ''}>${h(a.okRot || '✔ Marcar quem está na área')}</button><button class="btn sm" data-act="tok-area-x">${h(a.xRot || '✖ Cancelar')}</button></div>`;
}
/* abrir a área no mapa da masmorra aberta. op = {mid, forma, tipo, nome, de, ao(forma, tids), fim()}; false se o mapa aberto não é o da masmorra.
   Jogador conjurando (Fase 4): fixo (a forma não troca de dono), alc (metros; conta desde op.de), okRot, xRot, dica, sai (a área some ao confirmar). */
function areaAbrir(op){
  const d = X.mapa(), A = AR(); if (!A || !d || !d.mapa || !op || d.id !== op.mid) return false;
  let fo = {...op.forma}; if (!A.valida(fo)) return false;
  const toks = lista(d);
  if (op.de && toks.some(t=>t.tid===op.de)) fo.de = op.de;
  if (fo.de && !toks.some(t=>t.tid===fo.de)) delete fo.de;
  if (!fo.de && (fo.pessoal || fo.f === 'emanacao')){ const s = T.sel && toks.find(t=>t.tid===T.sel); if (s) fo.de = s.tid; }
  if (!('ang' in fo)) fo.ang = 0;
  if (!fo.pessoal && fo.f !== 'emanacao' && !(isFinite(+fo.x) && isFinite(+fo.y))){ const g = alvo(d); const p = g ? g.t : {x:Math.floor(d.mapa.w/2), y:Math.floor(d.mapa.h/2), tam:1};
    fo = A.posicionar(fo, p.x + (p.tam||1)/2 + (fo.f === 'cone' || fo.f === 'linha' ? 0 : 3), p.y + (p.tam||1)/2, toks); }
  T.area = {mid:op.mid, andar:d.andar||0, forma:fo, tipo:op.tipo||'', nome:op.nome||'', conf:false, ao:op.ao||null, fim:op.fim||null,
    fixo:!!op.fixo, sai:!!op.sai, okRot:op.okRot||'', xRot:op.xRot||'', dica:op.dica||'', alc:+op.alc > 0 && fo.de ? {de:fo.de, m:+op.alc} : null};
  T.sel = null; T.pend = null; X.render(); return true;
}
function areaFechar(mid){ if (!T.area || (mid && T.area.mid !== mid)) return; T.area = null; T.adrag = null; X.render(); }
/* o mapa aberto (e à vista) é o desta masmorra e tem o token tid? (o jogador só escolhe onde a magia cai com o mapa na tela) */
function areaPode(mid, tid){ const d = X.ativo() && X.mapa(); return !!(AR() && d && d.mapa && d.id === mid && lista(d).some(t=>t.tid===tid)); }
/* depois da rolagem, todos da mesa veem a forma por 4 s, sumindo devagar (decisão D). fo = {f, t, x, y, ang, de, mid, andar} */
const FLASH_MS = 4000;
function areaMostrar(fo, tipo, nome, quem){
  if (!AR() || !fo || !AR().valida(fo)) return false;
  T.flash = (T.flash || []).filter(x=>x.ate > Date.now()); T.flash.push({forma:clone(fo), tipo:tipo||'', nome:nome||'', quem:quem||'', ate:Date.now() + FLASH_MS});
  if (!T.flashT) T.flashT = setInterval(()=>{ T.flash = (T.flash || []).filter(x=>x.ate > Date.now()); desenhar(); if (!T.flash.length){ clearInterval(T.flashT); T.flashT = 0; } }, 80);
  desenhar(); return true;
}
function pintarFlash(x, c, d, toks){
  const A = AR(), agora = Date.now(); if (!A || !T.flash || !T.flash.length) return;
  T.flash.forEach(fl=>{
    const fo = fl.forma; if (fl.ate <= agora || fo.mid !== d.id || (fo.andar||0) !== (d.andar||0) || A.precisaDono(fo)) return;
    const resta = fl.ate - agora, k = Math.min(1, resta / 1500), cor = A.cor(fl.tipo); /* some no último 1,5 s */
    x.save(); x.globalAlpha = .34 * k; x.fillStyle = cor; A.quadrados(fo, A.gradeDe(d), toks).forEach(q=>{ const [i, j] = q.split(',').map(Number); x.fillRect(i*c, j*c, c, c); });
    const o = A.contorno(fo, toks); x.globalAlpha = k; x.strokeStyle = cor; x.lineWidth = 2;
    if (o){ x.beginPath();
      if (o.circ) x.arc(o.circ[0]*c, o.circ[1]*c, o.circ[2]*c, 0, Math.PI*2);
      else if (o.poli){ o.poli.forEach(([px, py], i)=> i ? x.lineTo(px*c, py*c) : x.moveTo(px*c, py*c)); x.closePath(); }
      else if (o.ret){ const [x0, y0, x1, y1] = o.ret; x.rect(x0*c, y0*c, (x1-x0)*c, (y1-y0)*c); }
      x.stroke(); }
    x.restore();
  });
}
/* toque na área durante os 4 s: o nome da magia e quem conjurou (Fase 5) */
function flashEm(G, px, py){
  const A = AR(); if (!A || !T.flash) return null; const k = Math.floor(px) + ',' + Math.floor(py), toks = lista(G.d);
  return T.flash.find(fl => fl.ate > Date.now() && fl.forma.mid === G.d.id && (fl.forma.andar||0) === (G.d.andar||0) && A.quadrados(fl.forma, A.gradeDe(G.d), toks).has(k)) || null;
}
function flashToque(G, px, py){
  const fl = flashEm(G, px, py); if (!fl) return false;
  M.toast('📐 ' + (fl.nome || 'Área de magia') + (fl.quem ? ' · conjurada por ' + fl.quem : '')); return true;
}
/* ---------------- Fase 6: áreas que ficam enquanto dura a concentração ----------------
   O mestre grava a área quando vê a rolagem com r.forma e r.conc (mesa-conjurar.js); ela some quando o efeito "conc-<rolagem>" acaba.
   A emanação anda com o token (a forma sai de forma.de). bloq = encobre a visão (mesa-luz.js); aviso = o mestre é avisado quando
   uma criatura entra na área ou começa o turno nela. */
const AREA_BLOQ = {'Fog Cloud':1, 'Darkness':1, 'Stinking Cloud':1, 'Cloudkill':1, 'Sleet Storm':1, 'Hunger of Hadar':1, 'Incendiary Cloud':1};
const AREA_AVISO = {'Web':1, 'Spike Growth':1, 'Stinking Cloud':1, 'Sleet Storm':1, 'Hunger of Hadar':1, "Evard's Black Tentacles":1, 'Entangle':1, 'Silence':1, 'Grease':1};
const fixasDoc = id => ((X.mestre() ? T.mest[id] : T.pub[id]) || {}).areas || {};
function areaFixar(r, en){
  if (!X.mestre() || !T.mestPronto || !AR() || !r || !r.id || !r.forma || !r.conc || !r.charId) return false;
  const fo = r.forma, mid = fo.mid; if (!mid || !AR().valida(fo)) return false;
  if (fixasDoc(mid)[r.id]) return false;
  const doc = docMest(mid); doc.areas = doc.areas || {};
  const ar = r.area || null;
  doc.areas[r.id] = {forma:clone(fo), nome:(r.conc && r.conc.magia) || r.magia || '', tipo:ar ? ar.tipo || '' : '', conc:r.charId, quem:r.nome || '', at:Date.now(),
    bloq:!!AREA_BLOQ[en], aviso:!!(ar || AREA_AVISO[en]), ...(ar ? {res:{ab:ar.ab, cd:+ar.cd||0, tipo:ar.tipo||'', metade:!!ar.metade, expr:(ar.dano && ar.dano.expr) || ''}} : {})};
  gravarMest(mid, doc); X.render(); return true;
}
function areaTirarFixa(mid, id){ if (!X.mestre()) return false; const doc = docMest(mid); if (!doc.areas || !doc.areas[id]) return false; delete doc.areas[id]; delete T.dentro[id]; gravarMest(mid, doc); X.render(); return true; }
/* a concentração acabou? (o efeito do mestre "conc-<rolagem>"); 20 s de folga para o efeito entrar */
function concViva(a, id){
  if (Date.now() - (+a.at||0) < 20000) return true;
  const ef = typeof EF !== 'undefined' ? EF : null; if (!ef || !ef.pronto || !ef.pronto()) return true;
  return ef.doAlvoTodos('pj', a.conc).some(x=>x.id === 'conc-' + id);
}
function areasVarrer(){
  if (!X.mestre() || !T.mestPronto) return;
  Object.entries(T.mest).forEach(([mid, doc])=>{ const A = doc && doc.areas; if (!A) return;
    const mortas = Object.keys(A).filter(id=>!concViva(A[id], id)); if (!mortas.length) return;
    const d2 = docMest(mid); mortas.forEach(id=>{ delete d2.areas[id]; delete T.dentro[id]; }); gravarMest(mid, d2); X.render(); });
}
/* tokens de uma forma guardada (masmorra pelo id, mesmo fechada), sem o filtro da luz */
function areaToks(fo){
  const ab = X.mapa(), andar = fo.andar||0;
  const d = ab && ab.id === fo.mid && (ab.andar||0) === andar ? ab : X.masmorra ? X.masmorra(fo.mid, andar) : null; if (!d || !d.mapa) return null;
  return {d, toks:lista(d, true, true).filter(t=>(t.andar||0) === andar)};
}
/* avisos do mestre: entrou na área ou começou o turno nela */
T.dentro = {}; T.vezK = {}; T.avisos = [];
function avisar(mid, id, a, t, como){
  if (T.avisos.some(v=>v.id === id && v.tid === t.tid && v.como === como && Date.now() - v.at < 4000)) return;
  T.avisos.unshift({mid, id, tid:t.tid, nome:t.nome, como, area:a.nome, quem:a.quem, res:!!a.res, at:Date.now()}); T.avisos = T.avisos.slice(0, 6);
  M.toast('📐 ' + t.nome + (como === 'turno' ? ' começa o turno em ' : ' entrou em ') + a.nome + '.'); X.render();
}
function areasAvisos(){
  if (!X.mestre() || !T.mestPronto || !AR()) return;
  Object.entries(T.mest).forEach(([mid, doc])=>{ const A = doc && doc.areas; if (!A || !M.cmbAtivo || !M.cmbAtivo(mid)) return;
    const fila = M.filaMov ? M.filaMov(mid) : null, k = fila ? fila.inicio + '|' + fila.rodada + '|' + fila.vez : '', virou = fila && T.vezK[mid] !== undefined && T.vezK[mid] !== k; T.vezK[mid] = k;
    Object.entries(A).forEach(([id, a])=>{ if (!a.aviso) return;
      const z = areaToks(a.forma); if (!z) return;
      const vivos = z.toks.filter(t=>!(t.mon && t.caido)), ids = AR().quem(a.forma, AR().gradeDe(z.d), vivos), antes = T.dentro[id];
      T.dentro[id] = ids;
      if (antes) ids.filter(x=>!antes.includes(x)).forEach(x=>{ const t = vivos.find(q=>q.tid === x); if (t) avisar(mid, id, a, t, 'entrou'); });
      if (virou && fila.vezTok && ids.includes(fila.vezTok)){ const t = vivos.find(q=>q.tid === fila.vezTok); if (t) avisar(mid, id, a, t, 'turno'); } });
  });
}
function avisosHtml(){
  if (!X.mestre() || !T.avisos.length) return '';
  return `<div class="mas-ficha" data-ficha="">${T.avisos.map((v, i)=>`<div class="cmb-alerta" role="alert"><b>📐 ${h(v.nome)} ${v.como === 'turno' ? 'começa o turno em' : 'entrou em'} ${h(v.area)}</b>${v.quem ? ` <span class="small muted">(de ${h(v.quem)})</span>` : ''}
    <span class="row" style="gap:6px">${v.res ? `<button class="btn sm pri" data-dn="area-fixa" data-mid="${h(v.mid)}" data-id="${h(v.id)}" data-tid="${h(v.tid)}">💥 Efeito em área</button>` : ''}<button class="btn sm" data-dn="area-aviso-x" data-i="${i}">Ok</button></span></div>`).join('')}</div>`;
}
/* quadrados que encobrem a visão neste andar (Névoa, Escuridão...): índices y*W+x */
function areasOpacas(d){
  if (!AR() || !d || !d.id || !d.mapa) return [];
  const A = fixasDoc(d.id), andar = d.andar||0, out = []; let toks = null;
  Object.values(A).forEach(a=>{ if (!a.bloq || (a.forma.andar||0) !== andar) return; toks = toks || lista(d, false, true);
    AR().quadrados(a.forma, AR().gradeDe(d), toks).forEach(q=>{ const [i, j] = q.split(',').map(Number); out.push(j*d.mapa.w + i); }); });
  return out;
}
function pintarFixas(x, c, d, toks){
  const A = AR(); if (!A || !d.id) return; const F = fixasDoc(d.id), andar = d.andar||0;
  Object.values(F).forEach(a=>{ const fo = a.forma; if ((fo.andar||0) !== andar || A.precisaDono(fo)) return;
    const cor = a.bloq ? (/Darkness|Escurid|Hadar|Fome/i.test(a.nome) ? '#0c0a10' : '#b9c2cc') : A.cor(a.tipo);
    x.save(); x.globalAlpha = a.bloq ? .55 : .17; x.fillStyle = cor; A.quadrados(fo, A.gradeDe(d), toks).forEach(q=>{ const [i, j] = q.split(',').map(Number); x.fillRect(i*c, j*c, c, c); });
    const o = A.contorno(fo, toks); x.globalAlpha = .8; x.strokeStyle = a.bloq ? '#8a93a0' : cor; x.lineWidth = 1.5; x.setLineDash([5,4]);
    if (o){ x.beginPath();
      if (o.circ) x.arc(o.circ[0]*c, o.circ[1]*c, o.circ[2]*c, 0, Math.PI*2);
      else if (o.poli){ o.poli.forEach(([px, py], i)=> i ? x.lineTo(px*c, py*c) : x.moveTo(px*c, py*c)); x.closePath(); }
      else if (o.ret){ const [x0, y0, x1, y1] = o.ret; x.rect(x0*c, y0*c, (x1-x0)*c, (y1-y0)*c); }
      x.stroke(); x.setLineDash([]);
      if (c >= 14){ x.globalAlpha = .95; x.font = '600 ' + Math.max(10, Math.round(c*.38)) + 'px system-ui,sans-serif'; x.textAlign = 'center'; x.fillStyle = '#f4ead2'; x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 3;
        x.strokeText('🧠 ' + a.nome, o.ox*c, o.oy*c - c*.3); x.fillText('🧠 ' + a.nome, o.ox*c, o.oy*c - c*.3); } }
    x.restore(); });
}
setInterval(()=>{ try { areasVarrer(); areasAvisos(); } catch (e){ console.warn('áreas', e); } }, 1500);
/* mestre: quem está dentro de uma forma já posta, com os tokens dele (monstros escondidos inclusive). null sem a masmorra */
function areaQuemEm(fo){
  if (!AR() || !fo || !fo.mid || !AR().valida(fo) || AR().precisaDono(fo)) return null;
  const ab = X.mapa(), andar = fo.andar||0;
  const d = ab && ab.id === fo.mid && (ab.andar||0) === andar ? ab : X.masmorra ? X.masmorra(fo.mid, andar) : null; if (!d || !d.mapa) return null;
  const toks = lista(d, true).filter(t=>(t.andar||0) === andar && !(t.mon && t.caido));
  return AR().quem(fo, AR().gradeDe(d), toks);
}
/* marcador de vez (spec DOCUMENTOS/concorrentes-lote2.md, item 1): anel dourado no token de quem joga agora, para todos.
   Monstro da fila sem token ligado ("3× Goblin"): todos os tokens com esse nome. Convocações do personagem (item 6) agem na vez dele e ganham o anel junto.
   Só pinta o que a pessoa vê (a lista já tira monstro escondido e no escuro). */
const nomeBase = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+\d+$/, '').trim();
function vezToks(d, toks){
  const F = d && d.id && M.filaMov ? M.filaMov(d.id) : null, out = new Set(); if (!F || !F.vez) return out;
  if (F.vezTok){ if (toks.some(t=>t.tid===F.vezTok)) out.add(F.vezTok); }
  else if (F.vezToks){ F.vezToks.forEach(k=>{ const t = toks.find(q=>q.tid===k); if (t && !t.caido) out.add(k); }); } /* grupo ligado aos tokens da sala */
  else if (/^m:/.test(F.vez)){ const n = nomeBase(F.nome), s = F.vezSala; toks.forEach(t=>{ if (t.mon && !t.caido && nomeBase(t.nome)===n && (!s || (t.sala===s.sala && (t.andar||0)===s.andar))) out.add(t.tid); }); }
  if (F.vezTok && F.vezTok.startsWith('pj:')) toks.forEach(t=>{ if (t.conv && 'pj:'+t.cid===F.vezTok) out.add(t.tid); });
  return out;
}
function desenhar(){
  const G = geometria(); if (!G) return;
  const {cv, d, m, cssW, cssH, c} = G, dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(cssW*dpr) || cv.height !== Math.round(cssH*dpr)){ cv.width = Math.round(cssW*dpr); cv.height = Math.round(cssH*dpr); }
  cv.style.width = cssW+'px'; cv.style.height = cssH+'px';
  /* token selecionado: o dedo no mapa não rola a página (o arraste funciona mesmo onde o navegador só manda pointer events) */
  G.mapa.style.touchAction = T.sel || (areaAqui(d) && !T.area.conf) || (DZ && DZ.on()) ? 'none' : '';
  const x = cv.getContext('2d'); x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,cssW,cssH);
  const toks = lista(d), dr = T.drag && T.drag.moveu ? T.drag : null;
  { const E = estadoMov(d); if (E) toks.forEach(t=>{ if (t.pj && E.de(t).disp) t.conds = [...t.conds, '💨']; }); } /* selo da Disparada */
  /* jogador: o token dele mudou de lugar (e não está sendo arrastado) -> o mapa no foco acompanha */
  if (!X.mestre() && X.seguir && !T.drag){ const meu = toks.find(t=>t.pj && t.dono && t.dono===M.myId()), k = (d.id||'') + '|' + (d.andar||0);
    if (meu){ const p = meu.x + ',' + meu.y; if (T.ultMeu && T.ultMeu.k===k && T.ultMeu.p!==p) X.seguir(meu); T.ultMeu = {k, p}; } }
  if (X.luz) X.luz.pintar(x, c, cssW, cssH, d, toks, dr); /* iluminação: escuro e luz por baixo dos tokens */
  pintarFixas(x, c, d, toks); /* áreas que ficam (concentração, Fase 6) */
  pintarFlash(x, c, d, toks); /* área de uma magia que acabou de ser conjurada (4 s, para todos) */
  pintarArea(x, c, d, toks); /* área de efeito (Fase 3 das áreas de magia): por cima da luz, por baixo dos tokens */
  if (X.mestre() && d.id && T.mestPronto && !(T.mest[d.id] && T.mest[d.id].auto && T.mest[d.id].auto[d.andar||0])) setTimeout(()=>autoMonstros(X.mapa()));
  /* arrastando: quadrado de destino (verde = pode, vermelho = não) e régua desde a posição de origem */
  if (dr){
    const t = dr.t, nx = dr.nx, ny = dr.ny, ok = dr.ok, ow = dr.obj ? dr.obj.w : t.tam, oh = dr.obj ? dr.obj.h : t.tam;
    x.fillStyle = ok ? 'rgba(90,190,110,.30)' : 'rgba(210,70,60,.30)'; x.strokeStyle = ok ? '#5abe6e' : '#d2463c'; x.lineWidth = 2;
    x.fillRect(nx*c, ny*c, ow*c, oh*c); x.strokeRect(nx*c+1, ny*c+1, ow*c-2, oh*c-2);
    const ox = (t.x+ow/2)*c, oy = (t.y+oh/2)*c, tx = (nx+ow/2)*c, ty = (ny+oh/2)*c, r = dr.rota, sem = !dr.obj && !X.mestre() && !r;
    if (!sem){ x.setLineDash([6,4]); x.strokeStyle = 'rgba(255,244,220,.85)'; x.beginPath(); x.moveTo(ox, oy);
      if (r && r.cam) r.cam.slice(1).forEach(([i, j])=>x.lineTo((i+ow/2)*c, (j+oh/2)*c)); else x.lineTo(tx, ty); x.stroke(); x.setLineDash([]); }
    const reta = metros(r ? r.n : Math.max(Math.abs(nx-t.x), Math.abs(ny-t.y))), dist = T.regua = sem ? 'sem caminho' : dr.mv ? reta+' de '+metros(dr.mv.resta)+(dr.mv.disp ? ' 💨' : '') : reta;
    x.font = '700 13px system-ui, sans-serif'; const tw = x.measureText(dist).width + 12;
    const lx = Math.min(cssW - tw - 2, Math.max(2, tx + 14)), ly = Math.max(2, ty - 30);
    x.fillStyle = 'rgba(20,16,12,.85)'; x.fillRect(lx, ly, tw, 20); x.fillStyle = '#fff4dc'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(dist, lx+6, ly+10);
  }
  /* mestre confirmando pôr um token em espaço ocupado: destino em âmbar */
  if (T.pend){ const p = T.pend, pt = toks.find(t=>t.tid===p.tid);
    if (pt){ x.fillStyle = 'rgba(224,181,85,.28)'; x.strokeStyle = '#e0b555'; x.lineWidth = 2; x.setLineDash([5,3]);
      x.fillRect(p.nx*c, p.ny*c, pt.tam*c, pt.tam*c); x.strokeRect(p.nx*c+1, p.ny*c+1, pt.tam*c-2, pt.tam*c-2); x.setLineDash([]); } }
  const ordem = [...toks.filter(t=>t.mon && t.caido), ...toks.filter(t=>t.mon && !t.caido), ...toks.filter(t=>t.conv), ...toks.filter(t=>t.pj)]; /* corpos embaixo, personagens por cima */
  /* tokens no mesmo espaço: o de baixo sai um pouco para cima/esquerda, o de cima para baixo/direita, e o de cima ganha um selo com quantos há ali */
  const sobre = (a, b) => a.x < b.x+b.tam && b.x < a.x+a.tam && a.y < b.y+b.tam && b.y < a.y+a.tam;
  const fixos = ordem.filter(t=>!(dr && dr.t.tid===t.tid));
  const pilha = new Map(fixos.map((t, i)=>[t.tid, {baixo:fixos.slice(i+1).some(o=>sobre(t, o)), n:1 + fixos.filter(o=>o!==t && sobre(t, o)).length}]));
  const nomes = [], vz = vezToks(d, toks);
  ordem.forEach(t=>{
    const emDrag = dr && dr.t.tid===t.tid, pl = pilha.get(t.tid);
    let cx = (t.x + t.tam/2)*c, cy = (t.y + t.tam/2)*c;
    const r = raio(c, t.tam);
    if (pl && pl.n>1){ const k = r*.24*(pl.baixo ? -1 : 1); cx += k; cy += k; }
    if (emDrag){ cx = dr.px*c; cy = dr.py*c; }
    x.save();
    if (t.mon && !t.vis) x.globalAlpha = .55; /* escondido dos jogadores (só o mestre vê) */
    if (emDrag) x.globalAlpha = .85;
    if (vz.has(t.tid)){ /* marcador de vez: anel dourado com brilho, por baixo do token */
      x.save(); x.globalAlpha = 1; x.shadowColor = 'rgba(255,214,110,.95)'; x.shadowBlur = Math.max(8, r*.9);
      x.lineWidth = Math.max(3, r*.26); x.strokeStyle = '#ffd66e'; x.beginPath(); x.arc(cx, cy, r + Math.max(3, r*.24), 0, Math.PI*2); x.stroke(); x.restore(); }
    x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 4; x.shadowOffsetY = 1;
    x.beginPath(); x.arc(cx, cy, r, 0, Math.PI*2); x.fillStyle = t.caido ? '#6b6560' : t.cor; x.fill();
    x.shadowColor = 'transparent';
    const im = imagem(t.img);
    if (im){ x.save(); x.beginPath(); x.arc(cx, cy, r*.9, 0, Math.PI*2); x.clip();
      const s = Math.min(im.naturalWidth, im.naturalHeight), d2 = r*1.8;
      x.drawImage(im, (im.naturalWidth-s)/2, (im.naturalHeight-s)/2, s, s, cx-d2/2, cy-d2/2, d2, d2);
      if (t.caido){ x.fillStyle = 'rgba(60,60,60,.55)'; x.fillRect(cx-r, cy-r, 2*r, 2*r); }
      x.restore(); }
    const pc = !im && t.ico ? caminho(t.ico.d) : null;
    if (pc){ const s = r*1.24/512; x.save(); x.translate(cx - r*.62, cy - r*.62); x.scale(s, s); x.fillStyle = t.caido ? '#d8d2ca' : '#fff'; x.fill(pc); x.restore(); }
    else if (!pc) { x.fillStyle = '#fff'; x.font = `700 ${Math.max(9, r*(t.rot.length>1?.9:1.1))}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t.rot, cx, cy + r*.05); }
    /* borda: dourada para os personagens, tracejada para monstro escondido, mais grossa no selecionado */
    x.lineWidth = T.sel===t.tid ? Math.max(3, r*.28) : Math.max(1.5, r*.14);
    x.strokeStyle = T.sel===t.tid ? '#fff4dc' : t.pj || t.conv ? '#e0b555' : '#2a1d10';
    if ((t.mon && !t.vis) || (t.conv && T.sel!==t.tid)) x.setLineDash(t.conv ? [3,2] : [4,3]); /* criatura do jogador: borda dourada tracejada */
    x.beginPath(); x.arc(cx, cy, r, 0, Math.PI*2); x.stroke(); x.setLineDash([]);
    if ((im || pc) && t.mon && t.rot){ /* número do monstro num selo quando há imagem */
      const br = Math.max(6, r*.42), bx = cx + r*.72, by = cy - r*.72;
      x.beginPath(); x.arc(bx, by, br, 0, Math.PI*2); x.fillStyle = '#8e2b22'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#fff4dc'; x.stroke();
      x.fillStyle = '#fff'; x.font = `700 ${Math.max(8, br*1.2)}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t.rot, bx, by+.5); }
    if (t.caido){ x.strokeStyle = '#d2463c'; x.lineWidth = Math.max(2, r*.2); x.beginPath(); x.moveTo(cx-r*.55, cy-r*.55); x.lineTo(cx+r*.55, cy+r*.55); x.moveTo(cx+r*.55, cy-r*.55); x.lineTo(cx-r*.55, cy+r*.55); x.stroke(); }
    /* barra de vida: personagens (todos veem, como no painel do grupo) e monstros (só o mestre) */
    const mostraPv = t.max>0 && !t.segredo && (t.pj || t.conv || X.mestre());
    if (mostraPv){ const bw = r*1.8, bh = Math.max(3, r*.22), bx = cx - bw/2, by = cy + r + 2, k = Math.max(0, Math.min(1, t.pv/t.max));
      x.fillStyle = 'rgba(20,16,12,.85)'; x.fillRect(bx-1, by-1, bw+2, bh+2);
      x.fillStyle = k>.5 ? '#5abe6e' : k>.25 ? '#e0b555' : '#d2463c'; x.fillRect(bx, by, bw*k, bh); }
    if (t.conds && t.conds.length){ /* condições: até 3 ícones em cima do token, +n se tiver mais */
      const vis = t.conds.length>3 ? [...t.conds.slice(0,2), '+'+(t.conds.length-2)] : t.conds, s = Math.max(10, r*.62);
      vis.forEach((ic, i)=>{ const bx = cx + (i - (vis.length-1)/2)*s*1.05, by = cy - r - s*.2;
        x.beginPath(); x.arc(bx, by, s/2, 0, Math.PI*2); x.fillStyle = 'rgba(20,16,12,.88)'; x.fill(); x.lineWidth = 1; x.strokeStyle = '#b5653a'; x.stroke();
        x.fillStyle = '#fff'; x.font = `${ic.startsWith('+') ? '700 '+Math.round(s*.5) : Math.round(s*.62)}px system-ui, "Segoe UI Emoji", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ic, bx, by+1); }); }
    if (pl && pl.n>1 && !pl.baixo){ /* selo âmbar embaixo à esquerda: quantos tokens dividem este espaço */
      const br = Math.max(7, r*.45), bx = cx - r*.78, by = cy + r*.62;
      x.beginPath(); x.arc(bx, by, br, 0, Math.PI*2); x.fillStyle = '#e0b555'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#2a1d10'; x.stroke();
      x.fillStyle = '#2a1d10'; x.font = `800 ${Math.max(8, br*1.25)}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(pl.n), bx, by+.5); }
    x.restore();
    if (t.pj && c >= ROT_MIN) nomes.push({t, cx, topo:cy - r - (t.conds && t.conds.length ? Math.max(10, r*.62)*.7 : 0), alfa:emDrag ? .85 : 1});
  });
  nomesPj(x, c, cssW, nomes);
  if (!X.mestre()) pintarAlvos(x, c, toks);
  if (!T.drag) atualizarMov(d);
  if (DZ) DZ.pintar(); /* traços da caneta, no canvas de cima */
  if (CLI) CLI.pintar(); /* clima, no canvas de baixo */
}
/* primeiro nome dos personagens acima do token, por cima de tudo (a luz é pintada antes dos tokens e não o esconde).
   Quadrado menor que ROT_MIN px: fica só a inicial no centro. Etiquetas que se cobririam sobem uma linha. */
const ROT_MIN = 18;
function nomesPj(x, c, cssW, L){
  const fs = Math.max(9, Math.min(13, c*.4)), alt = Math.round(fs + 5), max = Math.max(34, c*2), postos = [];
  x.save(); x.font = `700 ${fs}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  L.forEach(({t, cx, topo, alfa})=>{
    const nome = primeiroNome(t.nome); if (!nome) return;
    let txt = nome; if (x.measureText(txt).width > max - 8){ let n = [...nome]; while (n.length>1 && x.measureText(n.join('')+'…').width > max - 8) n.pop(); txt = n.join('') + '…'; }
    const w = x.measureText(txt).width + 8, lx = Math.max(1, Math.min(cssW - w - 1, cx - w/2)); let ly = topo - alt - 2;
    for (let k=0; k<6; k++){ const b = postos.filter(p=>lx < p.x+p.w+1 && p.x < lx+w+1 && ly < p.y+p.h+1 && p.y < ly+alt+1); if (!b.length) break; ly = Math.min(...b.map(p=>p.y)) - alt - 2; }
    ly = Math.max(1, ly); postos.push({x:lx, y:ly, w, h:alt, txt, cid:t.cid});
    x.globalAlpha = alfa; x.fillStyle = 'rgba(20,16,12,.82)'; x.beginPath(); if (x.roundRect) x.roundRect(lx, ly, w, alt, 4); else x.rect(lx, ly, w, alt); x.fill();
    x.fillStyle = '#fff4dc'; x.fillText(txt, lx + w/2, ly + alt/2 + .5);
  });
  x.restore(); T.nomes = postos;
}
const primeiroNome = n => String(n||'').trim().split(/\s+/)[0] || '';

/* ---------------- monstros da masmorra no mapa por padrão ----------------
   Na primeira vez que o mestre abre um andar de uma masmorra salva, os encontros de todas as salas entram no mapa
   (menos a sala onde o grupo está e as que já têm tokens). Fica marcado em doc.auto[andar]: o que o mestre tirar não volta.
   Entram à mostra se a iluminação ou a névoa decidem o que os jogadores veem; senão, escondidos. */
function autoMonstros(d){
  if (!d || !d.id || !d.mapa || !X.mestre() || !T.mestPronto || !T.store || T.drag) return;
  const andar = d.andar||0, d0 = T.mest[d.id];
  if (d0 && d0.auto && d0.auto[andar]) return;
  const vis = !!(X.luz && X.luz.ativa(d)) || d.nevoa===true;
  let n = 0;
  d.salas.forEach((s, i)=>{
    if (!s || !s.encontro || !(s.encontro.grupos||[]).length) return;
    if (d.grupoEm && (d.grupoEm.andar||0)===andar && d.grupoEm.sala===i) return;
    if (Object.values((T.mest[d.id]||{}).mon||{}).some(t=>t.sala===i && (t.andar||0)===andar)) return;
    n += porEncontro(d, i, {quieto:true, vis, auto:true}) || 0;
  });
  const doc = docMest(d.id); doc.auto = Object.assign({}, doc.auto||{}, {[andar]:true}); gravarMest(d.id, doc);
  if (n) M.toast(n + (n>1 ? ' monstros postos' : ' monstro posto') + ' no mapa' + (vis ? '' : ', escondidos dos jogadores') + '. Para tirar, use "Tirar do mapa" no encontro da sala.');
  X.render();
}
/* iluminação ligada depois: os monstros postos sozinhos passam a aparecer quando a luz alcança */
function mostrarAuto(d){
  if (!d || !d.id || !X.mestre()) return;
  const doc = docMest(d.id); let m = false;
  Object.values(doc.mon).forEach(t=>{ if (t.auto && !t.vis){ t.vis = true; m = true; } });
  if (m) gravarMest(d.id, doc);
}

/* ---------------- mover ---------------- */
function cabe(d, x0, y0, tam, semObj){
  const m = d.mapa, mestre = X.mestre(), oc = mestre ? null : (T.oc || X.ocultas(d)), ob = semObj || !X.obstaculos ? null : X.obstaculos(d);
  /* paredes finas (pedido de 23/12): o token não fica em cima de uma diagonal nem de uma janela, e o grande não tem parede passando por dentro */
  const PW = window.MESA_PAREDES, B = PW && PW.tem(m) && X.luz && X.luz.bloq ? X.luz.bloq(d) : null, jan = (m.doors||[]).some(p=>p.t==='janela') ? new Set((m.doors||[]).filter(p=>p.t==='janela').map(p=>p.y*m.w+p.x)) : null;
  for (let j=0;j<tam;j++) for (let i=0;i<tam;i++){
    const x = x0+i, y = y0+j;
    if (x<0 || y<0 || x>=m.w || y>=m.h) return false;
    if (m.grid[y*m.w+x]==='0') return false;
    if (oc && oc.has(y*m.w+x)) return false;
    if (ob && ob.has(y*m.w+x)) return false;
    if (jan && jan.has(y*m.w+x)) return false;
    if (B && (B.diag.has(y*m.w+x) || (i && B.orto.has('v'+x+','+y)) || (j && B.orto.has('h'+x+','+y)))) return false;
  }
  return true;
}
/* dois tokens não ocupam o mesmo espaço; monstro caído (corpo) não bloqueia. O jogador só esbarra no que ele vê. */
function ocupado(d, t, x0, y0){
  const tam = t.tam||1;
  return lista(d).some(o=>o.tid!==t.tid && !(o.mon && o.caido) && x0 < o.x+(o.tam||1) && o.x < x0+tam && y0 < o.y+(o.tam||1) && o.y < y0+tam);
}
/* reações (mesa-reacoes.js): de quem o token saiu do alcance andando de (t.x, t.y) até (nx, ny) pelo caminho cam. Só em combate;
   personagem Desengajado não provoca. Personagem foge de monstros; monstro foge de personagens. */
function saidas(d, t, nx, ny, cam){
  const RE = M.reac; if (!RE || !d || !d.id || !(M.cmbAtivo && M.cmbAtivo(d.id))) return [];
  try {
    if (t.pj && RE.desengajado(t.cid)) return [];
    const L = lista(d).filter(e=>e.tid!==t.tid && !e.caido && (t.pj ? e.mon : e.pj));
    return RE.saiu({...t, nx, ny}, cam, L, e=>e.pj ? RE.alcPj(e.cid) : RE.alcMon(e.en), livreDe(d, t.tam||1));
  } catch (err){ console.warn('reações no movimento', err); return []; }
}
/* um token de tamanho ta no quadrado (x, y) alcança e? Não se houver parede fina ou porta fechada na linha entre os quadrados mais
   próximos de cada um (pedido de 23/12). null = mapa sem paredes finas (vale só a distância) */
function livreDe(d, ta){
  const B = X.luz && X.luz.bloq ? X.luz.bloq(d) : null, PW = window.MESA_PAREDES, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  return !B || !PW ? null : (x, y, e) => { const te = e.tam||1, mx = cl(e.x + te/2, x + .5, x + ta - .5), my = cl(e.y + te/2, y + .5, y + ta - .5);
    return !PW.corta(B, mx, my, cl(mx, e.x + .5, e.x + te - .5), cl(my, e.y + .5, e.y + te - .5)); };
}
/* armadilhas no mapa (pedido de 23/12): primeiro quadrado de armadilha escondida e armada no caminho (sem contar o de saída). Só no QG do mestre:
   o jogador não sabe onde elas estão. cam = caminho [[x, y], ...]; sem caminho, a linha reta. */
function linhaCel(x0, y0, x1, y1){ const out = [], n = Math.max(Math.abs(x1-x0), Math.abs(y1-y0)); for (let i=0;i<=n;i++){ const t = n ? i/n : 0; out.push([Math.round(x0+(x1-x0)*t), Math.round(y0+(y1-y0)*t)]); } return out; }
function armNoCaminho(d, t, cam, nx, ny){
  if (!X.armadilhas || !X.mestre() || !t || !t.pj) return null;
  const A = X.armadilhas(d, t.cid); if (!A || !A.size) return null;
  const W = d.mapa.w, passos = cam && cam.length > 1 ? cam : linhaCel(t.x, t.y, nx, ny);
  for (let i = 1; i < passos.length; i++){ const [x, y] = passos[i], k = A.get(y*W+x); if (k) return {x, y, k}; }
  return null;
}
/* perigos já encontrados (28/12): quem entra na área vindo de fora gera aviso ao mestre, sem parar o token. Vale até o quadrado final (fx, fy) */
function perEntrou(d, t, cam, fx, fy){
  if (!X.perigos || !X.armPisou || !X.mestre() || !t || !t.pj) return;
  const A = X.perigos(d); if (!A.size) return;
  const W = d.mapa.w, passos = cam && cam.length > 1 ? cam : linhaCel(t.x, t.y, fx, fy), ja = new Set();
  for (let i = 1; i < passos.length; i++){ const [x, y] = passos[i], k = A.get(y*W+x), a = A.get(passos[i-1][1]*W+passos[i-1][0]);
    if (k && k!==a && !ja.has(k)){ ja.add(k); X.armPisou(d, t, k); }
    if (x===fx && y===fy) return; }
}
/* QG do mestre: chegou a posição nova de um jogador. Se o caminho desde a posição anterior passa por uma armadilha escondida, o token para nela
   (o mestre grava a posição, mais nova que a do jogador) e o mestre recebe o aviso. soRegistrar: só guarda as posições (snapshot do mestre). */
function armChegou(soRegistrar){
  if (!X.mestre() || !X.armadilhas) return;
  const d = X.mapa(); if (!d || !d.id || !d.mapa) return;
  T.armAnt = T.armAnt || {};
  const A = soRegistrar ? null : X.armadilhas(d);
  lista(d).filter(t=>t.pj).forEach(t=>{
    const k = d.id+'|'+t.cid, ant = T.armAnt[k], an = t.andar||0; T.armAnt[k] = {x:t.x, y:t.y, andar:an};
    if (!A || !ant || ant.andar!==an || (ant.x===t.x && ant.y===t.y) || !(A.size || (X.perigos && X.perigos(d).size))) return;
    const de = {...t, x:ant.x, y:ant.y}, r = rotaAte(rotas(d, de), t.x, t.y), pis = armNoCaminho(d, de, r && r.cam, t.x, t.y);
    perEntrou(d, de, r && r.cam, pis ? pis.x : t.x, pis ? pis.y : t.y);
    if (!pis) return;
    if (pis.x!==t.x || pis.y!==t.y){ const doc = docMest(d.id); doc.pj[t.cid] = {x:pis.x, y:pis.y, andar:an, at:Date.now()}; gravarMest(d.id, doc); T.armAnt[k] = {x:pis.x, y:pis.y, andar:an}; }
    if (X.armPisou) X.armPisou(d, t, pis.k);
  });
}
function mover(d, t, nx, ny){
  if (!podeMover(d, t)) return;
  const andar = d.andar||0, at = Date.now();
  if (X.mestre()){
    let r0 = rotaAte(rotas(d, t), nx, ny);
    const pis = armNoCaminho(d, t, r0 && r0.cam, nx, ny); /* personagem pisou numa armadilha escondida: para nela */
    if (pis && (pis.x!==nx || pis.y!==ny)){ nx = pis.x; ny = pis.y; r0 = rotaAte(rotas(d, t), nx, ny); }
    const sai = saidas(d, t, nx, ny, r0 && r0.cam);
    const doc = docMest(d.id);
    if (t.pj) doc.pj[t.cid] = {x:nx, y:ny, andar, at};
    else if (t.conv) doc.pj[t.ckey] = {x:nx, y:ny, andar, at};
    else if (doc.mon[t.mid]){ doc.mon[t.mid].x = nx; doc.mon[t.mid].y = ny; doc.mon[t.mid].andar = andar; }
    gravarMest(d.id, doc);
    if (t.pj){ T.armAnt = T.armAnt || {}; T.armAnt[d.id+'|'+t.cid] = {x:nx, y:ny, andar}; }
    perEntrou(d, t, r0 && r0.cam, nx, ny);
    if (pis && X.armPisou) X.armPisou(d, t, pis.k);
    if (sai.length && M.reac) M.reac.movido(d, t, sai);
    /* ficou em cima de um vão, vindo de chão firme: aviso de queda ao mestre */
    if (X.caiu && window.MESA_PONTES){ const P = window.MESA_PONTES, q = P.queda(d.mapa, nx, ny, t.tam||1); if (q && !P.queda(d.mapa, t.x, t.y, t.tam||1)) X.caiu(d, t, q); }
  } else {
    const E = estadoMov(d), v = E && !t.conv && E.de(t), r = rotaAte(rotas(d, t), nx, ny), mv = v ? {k:v.k, n:v.n, g:v.gasto + (r ? r.n : Math.max(Math.abs(nx-t.x), Math.abs(ny-t.y)))} : null;
    /* saiu do alcance de monstros: vai junto na posição (pos.sai) e o QG do mestre avisa do ataque de oportunidade */
    const sai = t.conv ? [] : saidas(d, t, nx, ny, r && r.cam).filter(e=>e.mon);
    const k = chave(d.id, t.conv ? t.ckey : t.cid), pos = {x:nx, y:ny, andar, at, ...(mv ? {mv} : {}), ...(sai.length ? {sai:{at, mons:sai.map(e=>e.mid)}} : {})};
    T.jogLocal[k] = pos; T.store.saveJog(M.myId(), k, pos).catch(erro);
  }
  desenhar();
}
/* modo foco (mapa ampliado num quadro do tamanho normal): ao arrastar perto da borda do quadro, o mapa anda junto */
function seguir(G, cx, cy){
  const w = G.mapa.parentElement; if (!w || !w.classList.contains('foco')) return;
  const r = w.getBoundingClientRect(), m = 40, p = 7; /* passo da rolagem por movimento (era 14; o usuário pediu metade em 2026-12-12) */
  if (cx < r.left + m) w.scrollLeft -= p; else if (cx > r.right - m) w.scrollLeft += p;
  if (cy < r.top + m) w.scrollTop -= p; else if (cy > r.bottom - m) w.scrollTop += p;
}
/* em quem o foco centraliza: jogador = o token do seu personagem; mestre = o token selecionado; senão o grupo */
function alvo(d){
  if (!d || !d.mapa) return null;
  const ts = lista(d), sel = ts.find(t=>t.tid===T.sel);
  const meu = !X.mestre() && ts.find(t=>t.pj && t.dono===M.myId());
  if (meu) return {t:meu, tipo:'meu'};
  if (sel) return {t:sel, tipo:'sel'};
  const pj = ts.filter(t=>t.pj); if (!pj.length) return null;
  const x = pj.reduce((a,t)=>a+t.x,0)/pj.length, y = pj.reduce((a,t)=>a+t.y,0)/pj.length;
  return {t:{x:Math.round(x), y:Math.round(y), tam:1}, tipo:'grupo'};
}
function noPonto(G, ev){
  const rc = G.mapa.getBoundingClientRect();
  return {px:(ev.clientX-rc.left)/rc.width*G.m.w, py:(ev.clientY-rc.top)/rc.height*G.m.h};
}
/* token mais perto do ponto; no toque a área é maior (o dedo cobre vários quadrados) */
function acertou(G, px, py, folgaPx){
  const toks = lista(G.d), folga = (folgaPx||0)/G.c;
  let melhor = null, md = Infinity;
  [...toks.filter(t=>t.pj), ...toks.filter(t=>t.conv), ...toks.filter(t=>t.mon)].forEach((t, k)=>{
    const r = raio(G.c, t.tam)/G.c + folga, cx = t.x + t.tam/2, cy = t.y + t.tam/2, d2 = (px-cx)**2 + (py-cy)**2;
    if (d2 <= r*r && d2 < md - 1e-9){ md = d2; melhor = t; } });
  return melhor;
}
/* clique ou toque no mapa: o token tem prioridade sobre a sala. Havendo token no ponto (no toque, com 14 px de folga), ele é
   selecionado (ou perde a seleção) e a sala não abre. Vale também onde o aparelho só manda o clique, sem os eventos de arrastar. */
function tocou(ev){
  const G = geometria(); if (!G) return false;
  const toque = ev.pointerType==='touch' || !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
  const {px, py} = noPonto(G, ev), t = acertou(G, px, py, toque ? 14 : 0);
  if (!t) return flashToque(G, px, py);
  if (M.alvoToque && M.alvoToque(t.tid)) return true;
  T.sel = T.sel===t.tid ? null : t.tid; T.msg = ''; T.pend = null; X.render(); return true;
}
/* mestre arrastando um objeto da sala (modo Mover no mapa) */
function pegarObj(G, cx, cy, id, px, py){
  const i = X.objEdit ? X.objEdit() : null; if (i==null) return null;
  const l = X.objetos(G.d, i), k = l.findIndex(o=>px>=o.x && px<o.x+o.w && py>=o.y && py<o.y+o.h); if (k<0) return null;
  const o = l[k], t = {tid:'obj', x:o.x, y:o.y, tam:1};
  T.drag = {obj:{i, k, w:o.w, h:o.h}, t, sx:cx, sy:cy, ox:px - o.x, oy:py - o.y, px, py, nx:o.x, ny:o.y, ok:true, moveu:false, pode:true, id, avisou:false};
  return t;
}
function pegar(G, cx, cy, id, folgaPx){
  const {px, py} = noPonto(G, {clientX:cx, clientY:cy}), t = acertou(G, px, py, folgaPx); if (!t) return pegarObj(G, cx, cy, id, px, py);
  T.oc = X.mestre() ? null : X.ocultas(G.d);
  const limpou = !!T.pend; T.pend = null; /* a barra do aviso some quando soltar (redesenhar a página agora quebraria o arraste) */
  T.drag = {limpou, t, sx:cx, sy:cy, ox:px - t.x, oy:py - t.y, px, py, nx:t.x, ny:t.y, ok:true, moveu:false, pode:podeMover(G.d, t), id, avisou:false};
  return t;
}
function arrastar(cx, cy){
  const dr = T.drag; if (!dr) return;
  const G = geometria(); if (!G){ T.drag = null; return; }
  if (!dr.moveu && Math.hypot(cx-dr.sx, cy-dr.sy) < 8) return;
  if (dr.pode && dr.mv===undefined && !dr.obj){ const E = X.mestre() ? null : estadoMov(G.d); dr.mv = E ? (dr.t.conv ? movConv(G.d, dr.t) : E.de(dr.t)) : null; }
  if (dr.pode && dr.mv && dr.mv.bloq){ if (!dr.avisou){ dr.avisou = true; M.toast(dr.mv.bloq); } return; }
  if (!dr.pode){ if (!dr.avisou){ dr.avisou = true; M.toast(!G.d.id ? 'Salve a masmorra para mover os tokens.' : 'Você só pode mover o token do seu personagem (e as criaturas dele).'); } return; }
  dr.moveu = true; G.mapa.style.cursor = 'grabbing'; seguir(G, cx, cy);
  const {px, py} = noPonto(G, {clientX:cx, clientY:cy});
  dr.px = px - dr.ox + dr.t.tam/2; dr.py = py - dr.oy + dr.t.tam/2;
  dr.nx = Math.round(px - dr.ox); dr.ny = Math.round(py - dr.oy);
  if (dr.obj){ dr.ok = X.objCabe(G.d, dr.obj.i, dr.obj.k, dr.nx, dr.ny); dr.ocupado = dr.obst = false; desenhar(); return; }
  dr.ocupado = cabe(G.d, dr.nx, dr.ny, dr.t.tam) && (dr.nx!==dr.t.x || dr.ny!==dr.t.y) && ocupado(G.d, dr.t, dr.nx, dr.ny);
  dr.obst = !cabe(G.d, dr.nx, dr.ny, dr.t.tam) && cabe(G.d, dr.nx, dr.ny, dr.t.tam, true);
  dr.ok = cabe(G.d, dr.nx, dr.ny, dr.t.tam) && !dr.ocupado;
  /* iluminação ligada: porta fechada no caminho barra o token */
  if (!dr.rotas || dr.rotas.ch!==chRota(G.m)) dr.rotas = rotas(G.d, dr.t);
  dr.rota = rotaAte(dr.rotas, dr.nx, dr.ny); dr.porta = false; dr.nao = '';
  if (!X.mestre()){ if (dr.ok && dr.rotas){ dr.nao = barrado(G.d, {...dr.t, nx:dr.nx, ny:dr.ny}, dr.rota, dr.mv); if (dr.nao) dr.ok = false; } desenhar(); return; }
  if ((dr.ok || dr.ocupado) && X.luz && !X.luz.passa(G.d, dr.t.x, dr.t.y, dr.nx, dr.ny)){ dr.porta = true; dr.ok = false; dr.ocupado = false; }
  desenhar();
}
function soltar(id, cancelou){
  const dr = T.drag; if (!dr || id!==dr.id) return;
  T.drag = null; T.engolir = Date.now() + 450; /* o clique que vem depois não abre a sala */
  if (dr.limpou) setTimeout(()=>X.render());
  const G = geometria(); if (G) G.mapa.style.cursor = '';
  if (!G) return;
  if (cancelou){ desenhar(); return; }
  if (dr.obj){
    if (dr.moveu && dr.ok && (dr.nx!==dr.t.x || dr.ny!==dr.t.y)) X.objMover(G.d, dr.obj.i, dr.obj.k, dr.nx, dr.ny);
    else { if (dr.moveu && !dr.ok) M.toast('Aí não dá: o objeto fica dentro da sala, no chão livre, sem encostar em outro objeto.'); desenhar(); }
    return;
  }
  if (dr.moveu){
    /* a vez pode ter passado durante o arraste */
    if (dr.ok && dr.mv){ const E = estadoMov(G.d), v = E && (dr.t.conv ? movConv(G.d, dr.t) : E.de(dr.t)); if (v){ dr.nao = barrado(G.d, {...dr.t, nx:dr.nx, ny:dr.ny}, dr.rota, v); if (dr.nao) dr.ok = false; } }
    if (dr.ok && (dr.nx!==dr.t.x || dr.ny!==dr.t.y)) mover(G.d, dr.t, dr.nx, dr.ny);
    else if ((dr.ocupado || dr.obst || dr.porta) && X.mestre()){ T.pend = {tid:dr.t.tid, nx:dr.nx, ny:dr.ny, obj:!!dr.obst, porta:!!dr.porta}; T.sel = null; X.render(); }
    else { if (!dr.ok) M.toast(dr.nao ? dr.nao : dr.porta ? 'Aí não dá: uma porta fechada está no caminho. Peça ao mestre para abrir.' : dr.ocupado ? 'Aí não dá: esse espaço já tem outro token.' : dr.obst && noVao(G.d, dr.nx, dr.ny, dr.t.tam) ? 'Aí não dá: é um vão. Atravesse por uma ponte; para nadar, pular ou voar, peça ao mestre.' : dr.obst ? 'Aí não dá: tem um objeto nesse espaço (móvel, pilar, rocha…).' : X.mestre() ? 'Aí não dá: o token precisa ficar no chão.' : 'Aí não dá: o token precisa ficar no chão que vocês já veem.'); desenhar(); }
    return;
  }
  if (M.alvoToque && M.alvoToque(dr.t.tid)) return; /* escolhendo o alvo de um ataque ou magia */
  /* toque sem arrastar: seleciona (ou tira a seleção) */
  T.sel = T.sel===dr.t.tid ? null : dr.t.tid; T.msg = ''; X.render();
}
let ligado = null;
function ligar(mapa){
  if (!mapa || mapa===ligado) return; ligado = mapa;
  /* mouse e caneta: pointer events. Toque: touch events (mais confiáveis dentro do app do Claude no celular) */
  mapa.addEventListener('pointerdown', ev=>{
    if (ev.button && ev.button!==0) return;
    const toque = ev.pointerType==='touch';
    /* caneta ligada: o mapa é dela (não move token, não rola o quadro, não abre a sala) */
    if (DZ && DZ.on()){ if (toque && DZ.emCurso()) return; const G = geometria(); if (G && DZ.comecar(G, ev.clientX, ev.clientY, 'p'+ev.pointerId)){ try { mapa.setPointerCapture(ev.pointerId); } catch {} } return; }
    if (toque && (T.drag || T.adrag)) return;
    const G = geometria(); if (!G) return;
    /* área de efeito sendo posta: o mapa é dela (os tokens não andam) */
    if (areaPegar(G, ev.clientX, ev.clientY, 'p'+ev.pointerId, toque ? 14 : 0)){ try { mapa.setPointerCapture(ev.pointerId); } catch {} return; }
    /* toque: pega aqui também; se os touch events chegarem, o touchstart assume o arraste (id 'toque') */
    if (pegar(G, ev.clientX, ev.clientY, 'p'+ev.pointerId, toque ? 14 : 0)){ try { mapa.setPointerCapture(ev.pointerId); } catch {} }
    /* mapa no foco: dedo no chão vazio rola o quadro (o navegador não rola sozinho, por causa do touch-action:none) */
    else if (toque && mapa.parentElement && mapa.parentElement.classList.contains('foco')){
      const w = mapa.parentElement; T.pan = {id:'p'+ev.pointerId, x:ev.clientX, y:ev.clientY, l:w.scrollLeft, t:w.scrollTop, moveu:false};
      try { mapa.setPointerCapture(ev.pointerId); } catch {} }
  });
  mapa.addEventListener('pointermove', ev=>{
    if (DZ && DZ.on() && ev.pointerType==='mouse'){ mapa.style.cursor = 'crosshair'; return; }
    if (T.drag || ev.pointerType!=='mouse') return;
    const G = geometria(); if (!G) return;
    const {px, py} = noPonto(G, ev), t = acertou(G, px, py, 0);
    mapa.style.cursor = t ? (podeMover(G.d, t) ? 'grab' : 'pointer') : '';
  });
  /* tocar num token não rola a página nem dá zoom: o dedo fica com o token até soltar.
     Os ouvintes ficam no próprio canvas: continuam valendo mesmo se a página for redesenhada no meio do toque */
  mapa.addEventListener('touchstart', ev=>{
    if (DZ && DZ.on()){
      if (ev.touches.length!==1){ DZ.soltar(null); return; } /* dois dedos: termina o traço (o navegador pode dar zoom) */
      ev.preventDefault(); if (DZ.trocar('p', 'toque')) return;
      const G = geometria(), tc = ev.touches[0]; if (G) DZ.comecar(G, tc.clientX, tc.clientY, 'toque'); return; }
    if (ev.touches.length!==1){ if (T.drag && (T.drag.id==='toque' || T.drag.id.startsWith('p'))) soltar(T.drag.id, true); return; }
    if (T.drag && T.drag.id.startsWith('p')){ T.drag.id = 'toque'; ev.preventDefault(); return; }
    if (T.adrag && T.adrag.startsWith('p')){ T.adrag = 'toque'; ev.preventDefault(); return; }
    const G = geometria(); if (!G) return;
    const tc = ev.touches[0];
    if (areaPegar(G, tc.clientX, tc.clientY, 'toque', 14)){ ev.preventDefault(); return; }
    if (pegar(G, tc.clientX, tc.clientY, 'toque', 14)) ev.preventDefault();
  }, {passive:false});
  mapa.addEventListener('touchmove', ev=>{
    if (DZ && DZ.emCurso('toque')){ ev.preventDefault(); const tc = ev.touches[0]; if (tc) DZ.mexer(tc.clientX, tc.clientY, 'toque'); return; }
    if (T.adrag==='toque'){ ev.preventDefault(); const tc = ev.touches[0]; if (tc) areaMexer(tc.clientX, tc.clientY); return; }
    if (!T.drag || T.drag.id!=='toque') return;
    ev.preventDefault(); const tc = ev.touches[0]; if (tc) arrastar(tc.clientX, tc.clientY);
  }, {passive:false});
  mapa.addEventListener('touchend', ev=>{ if (DZ && DZ.emCurso('toque')){ ev.preventDefault(); DZ.soltar('toque'); return; } if (T.adrag==='toque'){ ev.preventDefault(); areaSoltar('toque'); return; } if (T.drag && T.drag.id==='toque'){ ev.preventDefault(); soltar('toque', false); } }, {passive:false});
  mapa.addEventListener('touchcancel', ()=>{ if (DZ) DZ.soltar('toque'); areaSoltar('toque'); if (T.drag && T.drag.id==='toque') soltar('toque', true); });
}
window.addEventListener('pointermove', ev=>{ if (DZ && DZ.emCurso('p'+ev.pointerId)){ DZ.mexer(ev.clientX, ev.clientY, 'p'+ev.pointerId); return; } if (T.adrag && T.adrag==='p'+ev.pointerId) areaMexer(ev.clientX, ev.clientY); else if (T.drag && T.drag.id==='p'+ev.pointerId) arrastar(ev.clientX, ev.clientY); else if (T.pan && T.pan.id==='p'+ev.pointerId) rolarPan(ev); });
window.addEventListener('pointerup', ev=>{ if (DZ) DZ.soltar('p'+ev.pointerId); areaSoltar('p'+ev.pointerId); fimPan(ev); soltar('p'+ev.pointerId, false); });
window.addEventListener('pointercancel', ev=>{ if (DZ) DZ.soltar('p'+ev.pointerId); areaSoltar('p'+ev.pointerId); fimPan(ev); soltar('p'+ev.pointerId, true); });
/* rolar o quadro do foco com o dedo; o quadro é procurado de novo a cada movimento (a página pode ter sido redesenhada) */
function rolarPan(ev){
  const p = T.pan, dx = ev.clientX - p.x, dy = ev.clientY - p.y;
  if (!p.moveu && Math.hypot(dx, dy) < 8) return; p.moveu = true;
  const cv = document.getElementById('mapa'), w = cv && cv.parentElement; if (!w) return;
  w.scrollLeft = p.l - dx; w.scrollTop = p.t - dy;
}
function fimPan(ev){ if (!T.pan || T.pan.id!=='p'+ev.pointerId) return; if (T.pan.moveu) T.engolir = Date.now() + 450; /* rolar não abre a sala */ T.pan = null; }
/* setas do teclado movem o token selecionado */
document.addEventListener('keydown', ev=>{
  if (!T.sel || !X.ativo()) return;
  const tg = ev.target; if (tg && (tg.tagName==='INPUT' || tg.tagName==='TEXTAREA' || tg.tagName==='SELECT' || tg.isContentEditable)) return;
  const dir = {ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0]}[ev.key];
  if (ev.key==='Escape'){ T.sel = null; X.render(); return; }
  if (!dir) return;
  const d = X.mapa(), t = lista(d).find(x=>x.tid===T.sel); if (!t || !podeMover(d, t)) return;
  ev.preventDefault(); T.oc = null;
  const nx = t.x+dir[0], ny = t.y+dir[1];
  if (!X.mestre() && cabe(d, nx, ny, t.tam)){ const E = estadoMov(d), nao = barrado(d, {...t, nx, ny}, rotaAte(rotas(d, t), nx, ny), E && E.de(t)); if (nao){ M.toast(nao); return; } }
  if (cabe(d, nx, ny, t.tam) && (!X.luz || X.luz.passa(d, t.x, t.y, nx, ny))) mover(d, t, nx, ny);
});

/* ---------------- painel e ações ---------------- */
function painel(d, edit){
  if (!d || !d.mapa) return '';
  const mestre = X.mestre(), toks = lista(d), t = T.sel ? toks.find(x=>x.tid===T.sel) : null;
  if (T.sel && !t) T.sel = null;
  const msg = T.msg ? `<p class="dirty" role="alert" style="margin:0">${T.msg}</p>` : '';
  if (!d.id) return `<div class="tokbar">${mestre ? '<span class="muted small">Salve a masmorra para usar os tokens.</span>' : ''}</div>`;
  let sel = '';
  const pt = T.pend && mestre ? toks.find(x=>x.tid===T.pend.tid) : null;
  if (T.pend && !pt) T.pend = null;
  if (areaAqui(d)) sel = areaHtml(d); /* área de efeito sendo posta ou marcada no mapa */
  else if (pt) sel = `<div class="tok-sel" role="alert">${T.pend.porta && vaos(d.mapa) ? '<b>⚠ Um vão ou uma porta fechada está no caminho.</b> <span class="small muted">Ponha mesmo assim se a criatura voa, pula ou dá a volta.</span>' : T.pend.obj && noVao(d, T.pend.nx, T.pend.ny, pt.tam) ? '<b>⚠ Aí é um vão.</b> <span class="small muted">Se a criatura voa ou nada, ponha mesmo assim. O QG pergunta se ela caiu.</span>' : T.pend.porta ? '<b>⚠ Uma porta fechada está no caminho.</b> <span class="small muted">Toque na porta no mapa para abrir, ou ponha mesmo assim.</span>' : T.pend.obj ? '<b>⚠ Esse espaço tem um objeto (móvel, pilar, rocha…).</b> <span class="small muted">Dá para pôr mesmo assim, por exemplo se a criatura subiu na mesa.</span>' : '<b>⚠ Esse espaço já tem outro token.</b> <span class="small muted">Alguns monstros podem dividir o espaço (enxames, criaturas que engolem ou atravessam).</span>'}
      <button class="btn sm pri" data-act="tok-pend-ok">Pôr ${h(pt.nome)} mesmo assim</button><button class="btn sm" data-act="tok-pend-x">Cancelar</button></div>`;
  else if (t && t.pj){
    const meu = t.dono && t.dono===M.myId(), E = estadoMov(d), mv = E && (mestre || meu) ? E.de(t) : null;
    sel = `<div class="tok-sel"><span class="tok-dot" style="background:${t.cor}"></span><b>${h(t.nome)}</b>${t.segredo ? '' : `<span class="muted small num">PV ${t.pv}/${t.max}</span>`}
      ${t.padrao ? '<span class="muted small">(na sala do grupo)</span>' : ''}
      ${t.conds && t.conds.length ? `<span class="small">${t.conds.join(' ')}</span>` : ''}
      ${t.conc ? `<span class="small tok-conc">🧠 Concentrando em ${h(t.conc)}</span>` : ''}
      ${mv ? `<span class="small num" id="tok-mov-sel">🏃 andou ${metros(mv.gasto)} de ${metros(mv.lim)}</span>` : ''}
      ${mestre && mv ? `<button class="btn sm${mv.disp ? ' pri' : ''}" data-act="tok-disp" aria-pressed="${mv.disp}" title="Dobra o deslocamento ${mv.emC ? 'no turno dele' : 'nesta rodada de movimento'}">💨 Disparada</button>` : ''}
      ${(mestre || meu) && !t.segredo ? `<button class="btn sm" data-act="abrir-ficha" data-id="${h(t.cid)}">Abrir ficha</button>` : ''}
      ${(mestre || meu) && M.convAdd && !(T.cv && T.cv.cid===t.cid) ? `<button class="btn sm" data-act="tok-cv-nova" title="Familiar, montaria ou criatura convocada">✦ Criatura</button>` : ''}
      <button class="btn sm" data-act="tok-sel-x" aria-label="Fechar">✕</button></div>${T.cv && T.cv.cid===t.cid ? cvForm(t) : ''}`;
  } else if (t && t.conv){
    const pode = mestre || (t.dono && t.dono===M.myId());
    sel = `<div class="tok-sel"><span class="tok-dot" style="background:${t.cor};border-style:dashed"></span><b>✦ ${h(t.nome)}</b><span class="muted small">de ${h(t.donoNome||'')}</span>
      ${t.max>0 ? `<span class="small num">PV <b>${Math.max(0, t.pv)}</b>/${t.max}</span>` : ''}
      ${pode && t.max>0 ? `<input id="tok-cv-n" type="number" min="1" inputmode="numeric" placeholder="Qtd." aria-label="Pontos" style="width:70px">
        <button class="btn sm danger" data-act="tok-cv-pv" data-mode="dano">Dano</button><button class="btn sm" data-act="tok-cv-pv" data-mode="cura">Cura</button>` : ''}
      ${M.cria ? M.cria.painel(t, pode, mestre ? '' : movConv(d, t).bloq) : ''}
      ${t.en && (mestre ? X.temFicha(t.en) : X.fichaJog && X.fichaJog(t.en)) ? `<button class="btn sm" data-act="${mestre ? 'mon' : 'jog-ver'}" data-en="${h(t.en)}">Ficha</button>` : ''}
      ${pode ? (T.cvFim===t.tid ? `<span class="small">Dispensar ${h(t.nome)}?</span><button class="btn sm danger" data-act="tok-cv-fim" data-ok="1">Sim, dispensar</button><button class="btn sm" data-act="tok-cv-fim-nao">Não</button>`
        : `<button class="btn sm" data-act="tok-cv-fim">Dispensar</button>`) : ''}
      <span class="muted small" style="flex-basis:100%">Age na vez de ${h(t.donoNome||'quem a convocou')}${t.padrao ? ' · fica ao lado até você mover' : ''}.</span>
      <button class="btn sm" data-act="tok-sel-x" aria-label="Fechar">✕</button></div>`;
  } else if (t && t.mon){
    const caido = t.caido;
    sel = `<div class="tok-sel"><span class="tok-dot" style="background:${t.cor}"></span><b>${h(t.nome)}</b>
      ${mestre ? `${t.max>0 ? `<span class="small num">PV <b>${Math.max(0, t.pv)}</b>/${t.max}</span>
        <input id="tok-pv-n" type="number" min="1" inputmode="numeric" placeholder="Qtd." aria-label="Pontos" style="width:70px">
        <button class="btn sm danger" data-act="tok-pv" data-mode="dano">Dano</button><button class="btn sm" data-act="tok-pv" data-mode="cura">Cura</button>` : ''}
        <button class="btn sm" data-act="tok-caido">${caido ? 'Levantar' : 'Derrubado'}</button>
        <button class="btn sm ${t.vis ? '' : 'pri'}" data-act="tok-vis">${t.vis ? 'Esconder dos jogadores' : 'Mostrar aos jogadores'}</button>
        <select class="btn sm" data-tok="tam" aria-label="Tamanho">${[1,2,3,4].map(n=>`<option value="${n}" ${n===t.tam?'selected':''}>${TAM_NOME[n]}</option>`).join('')}</select>
        ${t.en && X.temFicha(t.en) ? `<button class="btn sm" data-act="mon" data-en="${h(t.en)}">Ficha</button>` : ''}
        <button class="btn sm danger" data-act="tok-del">Tirar do mapa</button>
        <span class="row" style="gap:4px;flex-basis:100%">${M.efChips ? M.efChips(M.efDoMon(t.mid)) : ''}${(t.cond||[]).map(k=>{ const x = (M.condLista()||[]).find(y=>y.k===k); return x ? `<button class="cond-chip" data-act="tok-cond-x" data-k="${k}" title="Tirar ${h(x.nome)} (marcada antes das condições com duração)">${x.ico} ${h(x.nome)} ✕</button>` : ''; }).join('')}
          ${t.ex ? `<button class="cond-chip ex" data-act="tok-ex" data-d="-1" title="Tirar 1 nível (marcada antes das condições com duração)">😩 Exaustão ${t.ex} −</button>` : ''}
          <button class="btn sm" data-efa="abrir" data-mid="${h(d.id)}" data-foco="${h(t.mid)}">🩹 Condição ou efeito</button></span>` : `${caido ? '<span class="chip t-chefe">Caído</span>' : ''}${t.en && X.fichaJog && X.fichaJog(t.en) ? `<button class="btn sm" data-act="jog-ver" data-en="${h(t.en)}">Ficha</button>` : ''}${(t.cond||[]).map(k=>{ const x = (M.condLista()||[]).find(y=>y.k===k); return x ? `<span class="cond-chip" title="${h(x.txt)}">${x.ico} ${h(x.nome)}</span>` : ''; }).join('')}${M.efChips ? M.efChips(M.efDoMon(t.mid)) : ''}`}
      <button class="btn sm" data-act="tok-sel-x" aria-label="Fechar">✕</button></div>`;
  }
  const monAndar = toks.filter(x=>x.mon), escondidos = monAndar.filter(x=>!x.vis).length;
  const ctl = mestre && edit ? `<div class="row">
      ${d.grupoEm ? `<button class="btn sm" data-act="tok-reunir">Reunir os tokens na sala do grupo</button>` : ''}
      ${monAndar.length ? `<button class="btn sm" data-act="tok-vis-todos" data-v="${escondidos?1:0}">${escondidos ? 'Mostrar todos os monstros do andar' : 'Esconder todos os monstros do andar'}</button>
      <button class="btn sm" data-act="tok-limpar-caidos">Tirar os derrubados</button>` : ''}</div>` : '';
  const dica = mestre
    ? 'Arraste os tokens para mover; toque num token para ver as opções. Monstros entram pelo botão "Pôr no mapa" do encontro de cada sala e ficam escondidos dos jogadores até você mostrar.'
    : 'Arraste o token do seu personagem para mover, até o deslocamento da ficha. O mestre e os outros jogadores veem na hora.';
  /* áreas de concentração neste andar (Fase 6): o mestre pode tirar à mão */
  const fx = Object.entries(fixasDoc(d.id)).filter(([, a])=>(a.forma.andar||0) === (d.andar||0));
  const fixas = fx.length ? `<div class="row small" style="gap:6px;flex-wrap:wrap;align-items:center"><span class="muted">🧠 No mapa:</span>${fx.map(([id, a])=>`<span class="chip" style="text-transform:none;letter-spacing:0">${h(a.nome)}${a.quem ? ' · ' + h(a.quem) : ''}</span>${mestre ? `<button class="btn sm" data-act="tok-fixa-x" data-id="${h(id)}" aria-label="Tirar ${h(a.nome)} do mapa">Tirar</button>` : ''}`).join('')}</div>` : '';
  return {sel: sel || msg ? `<div class="tokbar">${sel}${msg}</div>` : '', ctl:`<div class="tokbar"><div id="tok-mov" class="row small" style="gap:6px 10px;align-items:center;flex-wrap:wrap">${movHtml(d)}</div>${fixas}${ctl}<span class="muted small">${dica}</span></div>`};
}
/* quadro do token selecionado (em cima do mapa) e controles + dica (embaixo) */
function selecao(d, edit){ const p = painel(d, edit); return typeof p==='string' ? '' : p.sel; }
function controles(d, edit){ const p = painel(d, edit); return typeof p==='string' ? p : p.ctl; }
function botaoEnc(d, i){
  if (!d || !d.id || !X.mestre()) return '';
  const s = d.salas[i]; if (!s || !s.encontro) return '';
  const tem = Object.values((T.mest[d.id]||{}).mon||{}).some(t=>t.sala===i && (t.andar||0)===(d.andar||0));
  return tem ? `<button class="btn sm" data-act="tok-enc-tirar" data-i="${i}">Tirar do mapa</button>` : `<button class="btn sm pri" data-act="tok-enc" data-i="${i}">Pôr no mapa</button>`;
}
function porEncontro(d, i, op){
  op = op || {};
  const s = d.salas[i], enc = s && s.encontro; if (!enc) return;
  const doc = docMest(d.id), andar = d.andar||0, m = d.mapa;
  const ocupado = new Set();
  const marca = (x0, y0, tam) => { for (let j=0;j<tam;j++) for (let k=0;k<tam;k++) ocupado.add((y0+j)*m.w + x0+k); };
  lista(d).forEach(t=>marca(t.x, t.y, t.tam));
  if (X.obstaculos) X.obstaculos(d).forEach(n=>ocupado.add(n)); /* objetos das salas */
  const cel = celulasSala(d, i), livre = (x0, y0, tam) => { for (let j=0;j<tam;j++) for (let k=0;k<tam;k++){ const x = x0+k, y = y0+j;
    if (x>=m.w || y>=m.h || m.grid[y*m.w+x]==='0' || ocupado.has(y*m.w+x)) return false; } return true; };
  const r = m.rooms[i], dentro = (x, y, tam) => [r, ...(r.partes||[])].some(q=>x>=q.x && y>=q.y && x+tam<=q.x+q.w && y+tam<=q.y+q.h);
  let n = 0, total = enc.grupos.reduce((a,g)=>a+(+g.qtd||1), 0), falta = 0;
  enc.grupos.forEach(g=>{
    const tam = X.tamanho(g.en), pv = X.pv(g.en), q = +g.qtd||1;
    for (let k=0;k<q;k++){
      n++;
      /* um quadrado de folga entre os monstros quando cabe */
      let p = cel.find(c=>dentro(c.x, c.y, tam) && livre(c.x, c.y, tam) && (tam>1 || (c.x+c.y)%2===1)) || cel.find(c=>dentro(c.x, c.y, tam) && livre(c.x, c.y, tam)) || cel.find(c=>livre(c.x, c.y, 1));
      if (!p){ falta++; continue; }
      const t = p && dentro(p.x, p.y, tam) && livre(p.x, p.y, tam) ? tam : 1;
      marca(p.x, p.y, t);
      doc.mon[novoId()] = {nome:g.pt + (total>1 ? ' ' + n : ''), en:g.en||'', n:total>1 ? n : 0, x:p.x, y:p.y, andar, tam:t, vis:!!op.vis, pv:pv, max:pv, caido:false, sala:i, ...(op.auto ? {auto:true} : {})};
    }
  });
  gravarMest(d.id, doc);
  if (op.quieto) return n - falta;
  M.toast(falta ? `Não coube todo mundo na sala (${falta} ficaram de fora).` : 'Monstros no mapa, escondidos dos jogadores. Toque num token para mostrar.');
}
function acao(a, el, d){
  if (!d) return;
  if (DZ && DZ.acao(a, el)) return; /* caneta: ligar, cor, apagar */
  if (CLI && CLI.acao(a, el, d)) return; /* clima */
  T.msg = '';
  if (a==='tok-sel-x'){ T.sel = null; T.cv = null; T.cvFim = null; X.render(); return; }
  /* criaturas do jogador (item 6) */
  if (a==='tok-cv-nova'){ const t = lista(d).find(x=>x.tid===T.sel); if (t && t.pj){ T.cv = {cid:t.cid, nome:'', pv:'', tam:'1', desl:'', pvSug:''}; X.render(); const i = document.getElementById('tok-cv-nome'); if (i) i.focus(); } return; }
  if (a==='tok-cv-x'){ T.cv = null; X.render(); return; }
  if (a==='tok-cv-ok'){ const f = T.cv; if (!f) return; const nome = String(f.nome||'').trim().slice(0, 40); if (!nome){ M.toast('Escreva o nome da criatura.'); return; }
    const m = cvMonDe(nome), pv = Math.max(0, Math.min(999, Math.floor(+f.pv || (m && X.pv ? X.pv(m.en) : 0) || 0))), tam = Math.max(1, Math.min(4, +f.tam||1)), desl = Math.max(1, Math.round((+String(f.desl||'').replace(',', '.') || 9)/1.5));
    const lv = !m && M.cria ? M.cria.ler(f) : {}; if (lv.erro){ M.toast(lv.erro); return; }
    Promise.resolve(M.convAdd(f.cid, {nome:m ? m.pt : nome, en:m ? m.en : '', pv, max:pv, tam, desl, ...lv})).then(()=>{ T.cv = null; M.toast((m ? m.pt : nome) + ' está no mapa, ao lado do personagem.'); X.render(); }, e=>M.toast('Não foi possível (' + (e && (e.code||e.message) || 'erro') + ').'));
    return; }
  if (a==='tok-cv-pv'){ const t = lista(d).find(x=>x.tid===T.sel); const n = Math.floor(+((document.getElementById('tok-cv-n')||{}).value)||0); if (!t || !t.conv || n<1) return;
    M.convPv(t.cid, t.cvid, el.dataset.mode==='cura' ? n : -n); return; }
  if (a==='tok-cv-fim'){ const t = lista(d).find(x=>x.tid===T.sel); if (!t || !t.conv) return; if (!el.dataset.ok){ T.cvFim = t.tid; X.render(); return; }
    T.cvFim = null; T.sel = null; Promise.resolve(M.convFim(t.cid, t.cvid)).then(()=>{ M.toast(t.nome + ' foi dispensada.'); X.render(); }); return; }
  if (a==='tok-cv-fim-nao'){ T.cvFim = null; X.render(); return; }
  if (a==='tok-pend-x'){ T.pend = null; X.render(); return; }
  if (a==='tok-area-ok'){ const ar = areaAqui(d); if (!ar || areaTrava(ar, d)) return; const {tids} = areaConta(d); ar.conf = true;
    const fo = {...clone(ar.forma), mid:ar.mid, andar:ar.andar}; if (ar.sai){ T.area = null; T.adrag = null; }
    if (ar.ao) ar.ao(fo, tids); X.render(); return; }
  if (a==='tok-area-mover'){ const ar = areaAqui(d); if (ar){ ar.conf = false; X.render(); } return; }
  if (a==='tok-area-x'){ const ar = T.area; T.area = null; T.adrag = null; if (ar && ar.fim) ar.fim(); X.render(); return; }
  if (!X.mestre() || !d.id) return;
  if (a==='tok-fixa-x'){ areaTirarFixa(d.id, el.dataset.id); return; }
  if (a==='tok-pend-ok'){ const p = T.pend, pt = p && lista(d).find(x=>x.tid===p.tid); T.pend = null; if (pt && cabe(d, p.nx, p.ny, pt.tam, true)) mover(d, pt, p.nx, p.ny); X.render(); return; }
  if (a==='tok-mov-zerar'){ const E = estadoMov(d), dz = docMest(d.id), mv = dz.mov = dz.mov||{}; if (!E) return;
    if (E.F) mv.z = (mv.z||0) + 1; mv.rod = {...(mv.rod||{}), [E.andar]:E.rod+1}; gravarMest(d.id, dz); if (E.F || E.fora.length<2) M.toast('Movimento de todos zerado.'); X.render(); return; }
  if (a==='tok-disp'){ const pj = lista(d).find(x=>x.tid===T.sel && x.pj), E = estadoMov(d); if (!pj || !E) return; const v = E.de(pj), dz = docMest(d.id); dz.mov = dz.mov||{}; dz.mov.disp = {...(dz.mov.disp||{})};
    if (v.disp) delete dz.mov.disp[pj.cid]; else dz.mov.disp[pj.cid] = v.k+'|'+v.n;
    gravarMest(d.id, dz); M.toast(v.disp ? 'Disparada cancelada: '+pj.nome+'.' : '💨 '+pj.nome+' pode andar o dobro '+(v.emC ? 'no turno dele.' : 'nesta rodada de movimento.')); X.render(); return; }
  const doc = docMest(d.id), mid = T.sel && T.sel.startsWith('mon:') ? T.sel.slice(4) : null, t = mid ? doc.mon[mid] : null;
  if (a==='tok-enc'){ porEncontro(d, +el.dataset.i); X.render(); return; }
  if (a==='tok-enc-tirar'){ const i = +el.dataset.i; Object.keys(doc.mon).forEach(k=>{ const x = doc.mon[k]; if (x.sala===i && (x.andar||0)===(d.andar||0)) delete doc.mon[k]; });
    gravarMest(d.id, doc); X.render(); return; }
  if (a==='tok-reunir'){ const g = grupoDe(d), pad = posPadrao(d, g.length), at = Date.now();
    g.forEach((p, k)=>{ if (pad[k]) doc.pj[p.id] = {...pad[k], at}; }); gravarMest(d.id, doc);
    if (d.grupoEm && (d.grupoEm.andar||0)!==(d.andar||0)) M.toast('O grupo foi para o andar ' + ((d.grupoEm.andar||0)+1) + '.');
    X.render(); return; }
  if (a==='tok-vis-todos'){ const v = el.dataset.v==='1'; Object.values(doc.mon).forEach(x=>{ if ((x.andar||0)===(d.andar||0)) x.vis = v; }); gravarMest(d.id, doc); X.render(); return; }
  if (a==='tok-limpar-caidos'){ Object.keys(doc.mon).forEach(k=>{ const x = doc.mon[k]; if ((x.andar||0)===(d.andar||0) && (x.caido || (x.max>0 && x.pv<=0))) delete doc.mon[k]; });
    gravarMest(d.id, doc); X.render(); return; }
  if (!t) return;
  if (a==='tok-vis') t.vis = !t.vis;
  else if (a==='tok-caido'){ if (t.caido || (t.max>0 && t.pv<=0)){ t.caido = false; if (t.max>0 && t.pv<=0) t.pv = 1; } else t.caido = true; }
  else if (a==='tok-del'){ delete doc.mon[mid]; T.sel = null; }
  else if (a==='tok-cond-x'){ t.cond = (t.cond||[]).filter(k=>k!==el.dataset.k); }
  else if (a==='tok-ex'){ t.ex = Math.max(0, Math.min(6, (+t.ex||0) + (+el.dataset.d||0))); }
  else if (a==='tok-pv'){ const inp = document.getElementById('tok-pv-n'), n = Math.floor(+(inp && inp.value) || 0);
    if (n<1){ M.toast('Digite a quantidade.'); if (inp) inp.focus(); return; }
    if (el.dataset.mode==='cura' && (t.cond||[]).includes('semcura')){ M.toast(t.nome+' está com Sem cura: tire a condição para curar.'); return; }
    t.pv = el.dataset.mode==='dano' ? Math.max(0, (t.pv||0) - n) : Math.min(t.max, (t.pv||0) + n);
    if (t.pv>0) t.caido = false; }
  else return;
  gravarMest(d.id, doc); X.render();
}
function mudou(el, d){
  if (!d || !d.id || !X.mestre() || (el.dataset.tok!=='tam' && el.dataset.tok!=='cond')) return;
  const mid = T.sel && T.sel.startsWith('mon:') ? T.sel.slice(4) : null, doc = docMest(d.id), t = mid && doc.mon[mid]; if (!t) return;
  if (el.dataset.tok==='cond'){ if (!el.value) return; t.cond = [...new Set([...(t.cond||[]), el.value])]; gravarMest(d.id, doc); X.render(); return; }
  t.tam = Math.max(1, Math.min(4, +el.value||1)); gravarMest(d.id, doc); X.render();
}

/* ---------------- início ---------------- */
/* QG do mestre: o jogador saiu do alcance de monstros (pos.sai, gravado pelo mover do jogador): aviso de ataque de oportunidade */
function saiChegou(){
  if (!X.mestre() || !M.reac) return;
  const d = X.ativo() && X.mapa(); if (!d || !d.id) return;
  T.saiVisto = T.saiVisto || {};
  Object.values(T.jog).forEach(j=>Object.entries((j && j.pos) || {}).forEach(([k, p])=>{
    if (!p || !p.sai || !k.startsWith(d.id + '__') || (p.sai.at||0) <= (T.saiVisto[k]||0)) return;
    T.saiVisto[k] = p.sai.at; if (Date.now() - p.sai.at > 60e3) return;
    const cid = k.slice(d.id.length + 2), L = lista(d), t = L.find(x=>x.pj && x.cid===cid); if (!t) return;
    M.reac.chegouSai(d, t, L.filter(e=>e.mon && (p.sai.mons||[]).includes(e.mid)));
  }));
}
/* depois de um snapshot só o canvas dos tokens é redesenhado (o mapa por baixo não muda) */
function chegou(){ if (!T.drag) desenhar(); }
function start(db){
  T.store = makeStore(db); if (DZ) DZ.start(db);
  T.store.onPub(m=>{ T.pub = m||{}; chegou(); }, falhouLeitura('tokens visíveis'));
  T.store.onJog(m=>{ T.jog = m||{}; saiChegou(); try { armChegou(); } catch(e){ console.warn('armadilhas no movimento', e); }
    /* posição local mais velha que a do banco já não serve */
    Object.keys(T.jogLocal).forEach(k=>{ const meu = (T.jog[M.myId()]||{}).pos; if (meu && meu[k] && (meu[k].at||0) >= T.jogLocal[k].at) delete T.jogLocal[k]; });
    chegou(); }, falhouLeitura('tokens dos jogadores'));
  papel();
}
function papel(){
  if (!T.store) return;
  const pode = M.podeMestrar(), mestre = X.mestre();
  if (mestre!==T.eraMestre){ T.sel = null; T.eraMestre = mestre; } /* trocou de papel: sem token selecionado */
  if (pode && !T.unsubM) T.unsubM = T.store.onMest(m=>{
    const n = m||{};
    /* uma gravação minha ainda a caminho vale mais que o snapshot antigo */
    Object.keys(T.mestLocalAt).forEach(id=>{ if (n[id] && (n[id].at||0) >= T.mestLocalAt[id]) delete T.mestLocalAt[id]; else if (T.mest[id]) n[id] = T.mest[id]; });
    T.mest = n; T.mestPronto = true; try { armChegou(true); } catch {} chegou(); }, falhouLeitura('tokens do mestre')) || (()=>{});
  if (!pode && T.unsubM){ try { T.unsubM(); } catch {} T.unsubM = null; T.mest = {}; }
}
/* ---------------- os monstros de uma sala (25/12, caso real da sala 4: a sala foi gerada de novo depois que os tokens foram postos) ----------------
   naSala: os tokens de monstro em pé que são da sala i do andar aberto: vieram do encontro dela (t.sala) ou estão dentro dela no mapa.
   "Rolar iniciativa" da sala usa estes (o que o mestre vê no mapa); sem nenhum, usa o encontro.
   daSala: quantos tokens vieram do encontro da sala. trocarSala: a sala foi gerada de novo ou trocou de encontro: os tokens que vieram do
   encontro dela saem e os do encontro novo entram (à mostra se os de antes estavam). Sem tokens antes, nada muda. */
function dentroSala(d, i, t){
  const r = d.mapa && d.mapa.rooms && d.mapa.rooms[i]; if (!r) return false; const tam = Math.max(1, +t.tam||1);
  return [r, ...(r.partes||[])].some(q=>t.x+tam>q.x && t.y+tam>q.y && t.x<q.x+q.w && t.y<q.y+q.h);
}
function naSala(d, i){
  if (!d || !d.id || !X.mestre()) return [];
  const andar = d.andar||0;
  return Object.entries((T.mest[d.id]||{}).mon||{}).filter(([, t])=>(t.andar||0)===andar && !(t.caido || (t.max>0 && t.pv<=0)) && (t.sala===i || dentroSala(d, i, t)))
    .map(([k, t])=>({id:k, nome:t.nome||'', en:t.en||'', vis:!!t.vis, n:+t.n||0}))
    .sort((a, b)=>(a.n - b.n) || a.nome.localeCompare(b.nome, 'pt', {numeric:true}));
}
function daSala(d, i){ if (!d || !d.id) return 0; const andar = d.andar||0; return Object.values((T.mest[d.id]||{}).mon||{}).filter(t=>t.sala===i && (t.andar||0)===andar).length; }
function trocarSala(d, i){
  if (!d || !d.id || !X.mestre() || !T.store) return null;
  const andar = d.andar||0, doc = docMest(d.id), velhos = Object.entries(doc.mon).filter(([, t])=>t.sala===i && (t.andar||0)===andar);
  if (!velhos.length) return null;
  const vis = velhos.some(([, t])=>t.vis), auto = velhos.some(([, t])=>t.auto);
  velhos.forEach(([k])=>{ delete doc.mon[k]; }); gravarMest(d.id, doc);
  const n = porEncontro(d, i, {quieto:true, vis, ...(auto ? {auto:true} : {})}) || 0;
  X.render();
  return {saiu:velhos.length, entrou:n};
}
/* Recalcular encontros (DOCUMENTOS/melhorias-masmorras.md, Parte 2, Etapa 5): os monstros dos encontros saem e os novos entram
   (menos na sala onde o grupo está, como na primeira abertura). monFoto guarda os de antes para o Desfazer. */
function monTrocar(d){
  if (!d || !d.id || !X.mestre() || !T.store) return 0;
  const andar = d.andar||0, doc = docMest(d.id);
  Object.keys(doc.mon).forEach(k=>{ const x = doc.mon[k]; if ((x.andar||0)===andar && x.sala!=null) delete doc.mon[k]; });
  doc.auto = Object.assign({}, doc.auto||{}, {[andar]:true}); gravarMest(d.id, doc);
  const vis = !!(X.luz && X.luz.ativa(d)) || d.nevoa===true; let n = 0;
  d.salas.forEach((s, i)=>{ if (!s || !s.encontro || !(s.encontro.grupos||[]).length) return;
    if (d.grupoEm && (d.grupoEm.andar||0)===andar && d.grupoEm.sala===i) return;
    n += porEncontro(d, i, {quieto:true, vis, auto:true}) || 0; });
  return n;
}
return {
  start, papel, desenhar, ligar, selecao, controles, botaoEnc, acao, mudou, mostrarAuto, monTrocar,
  monFoto: id => clone((T.mest[id] || {}).mon || {}),
  monVolta: (id, mon) => { if (!X.mestre() || !T.store) return; const doc = docMest(id); doc.mon = clone(mon || {}); gravarMest(id, doc); },
  lista: () => lista(X.mapa()), /* usado nos testes */ alvosDe,
  vez: () => { const d = X.mapa(); return [...vezToks(d, lista(d))]; }, /* tokens com o marcador de vez (testes) */
  cvRasc: () => T.cv, /* rascunho do formulário "✦ Criatura" (mesa-criaturas.js guarda a CA e o ataque nele) */
  selTeste: tid => { T.sel = tid || null; X.render(); }, /* escolher um token como se tivesse tocado nele (testes) */
  convMov: tid => { const d = X.mapa(), t = lista(d).find(x=>x.tid===tid); return t && t.conv ? movConv(d, t) : null; }, /* movimento de uma criatura (testes) */
  /* distância em quadrados entre dois tokens do andar aberto (borda a borda, diagonal = 1), ou null fora do mapa (Interceptação, mesa-reacoes.js) */
  dist: (ta, tb) => { const L = lista(X.mapa()), a = L.find(t=>t.tid===ta), b = L.find(t=>t.tid===tb); if (!a || !b) return null;
    const eixo = (p, tp, q, tq) => Math.max(0, q-(p+tp-1), p-(q+tq-1)); return Math.max(eixo(a.x, a.tam||1, b.x, b.tam||1), eixo(a.y, a.tam||1, b.y, b.tam||1)); },
  /* distância entre dois personagens numa masmorra salva, em qualquer andar e sem ela estar aberta na tela (Aura de Proteção).
     null = as posições ainda não chegaram, um deles não está no grupo ou estão em andares diferentes */
  distPj: (mid, ia, ib) => {
    const doc = mid && (X.mestre() ? T.mest[mid] : T.pub[mid]), d = doc && X.masmorra(mid, 0); if (!d) return null;
    const g = grupoDe(d), pad = posPadrao(d, g.length), um = cid => { const k = g.findIndex(x=>x.id===cid); if (k < 0) return null;
      let p = doc.pj && doc.pj[cid] || null; { const q = posJog(mid, cid); if (q && (!p || (q.at||0) > (p.at||0))) p = q; }
      const pos = p || pad[k], F = M.formaPj ? M.formaPj(cid) : null; return pos ? {x:pos.x, y:pos.y, andar:pos.andar||0, tam:F ? F.tam||1 : 1} : null; };
    const a = um(ia), b = um(ib); if (!a || !b || a.andar !== b.andar) return null;
    const eixo = (p, tp, q, tq) => Math.max(0, q-(p+tp-1), p-(q+tq-1)); return Math.max(eixo(a.x, a.tam, b.x, b.tam), eixo(a.y, a.tam, b.y, b.tam)); },
  /* testes: mover um token como se tivesse sido arrastado (mesmo caminho do soltar) */
  armChegouTeste: soReg => armChegou(soReg),
  moverTeste: (tid, x, y) => { const d = X.mapa(), t = lista(d).find(q=>q.tid===tid); if (!t) return false; mover(d, t, x, y); return true; },
  livreTeste: (ta, x, y, e) => { const f = livreDe(X.mapa(), ta); return f ? f(x, y, e) : true; }, cabeTeste: (x, y, tam) => cabe(X.mapa(), x, y, tam, true),
  mov: () => { const d = X.mapa(), E = estadoMov(d); return E ? {rod:E.rod, faltam:E.faltam.map(t=>t.cid), de:cid=>{ const t = lista(d).find(x=>x.cid===cid); return t ? E.de(t) : null; }} : null; },
  disparada: cid => disparadaDe(cid), empurrar: (tid, de) => empurrarDe(tid, de), arraste: () => T.drag ? {ok:T.drag.ok, nao:T.drag.nao||'', n:T.drag.rota ? T.drag.rota.n : null, cam:T.drag.rota ? T.drag.rota.cam : null, regua:T.regua} : null, mapaTeste: () => X.mapa(),
  nomesNoMapa: () => T.nomes || [], /* etiquetas desenhadas por último (testes) */
  /* monstros de uma masmorra (todos os andares), para ligar condições da fila de iniciativa aos tokens */
  /* dano em combate (mesa-dano.js, só o mestre): PV dos monstros e descontar dano */
  /* centro do token tid no mapa aberto (em quadrados), para a área da munição que explode no alvo (mesa.html rolExec) */
  cobertura:(mid, cid, tid) => coberturaDe(mid, cid, tid),
  centro:(mid, tid) => { const d = X.mapa(); if (!d || d.id !== mid) return null; const t = lista(d, true).find(x=>x.tid === tid); return t ? {x:t.x + (t.tam||1)/2, y:t.y + (t.tam||1)/2, andar:t.andar||0} : null; },
  monstrosPv: id => X.mestre() ? Object.entries((T.mest[id] || {}).mon || {}).map(([k, m])=>({id:k, nome:m.nome||'', en:m.en||'', pv:+m.pv||0, max:+m.max||0, vis:!!m.vis, andar:m.andar||0, sala:m.sala, caido:!!m.caido || (m.max>0 && m.pv<=0)})) : [],
  danoMon: (id, tid, n) => { if (!X.mestre()) return null; const doc = docMest(id), t = doc.mon[tid]; if (!t) return null;
    t.pv = Math.max(0, (+t.pv||0) - Math.max(0, Math.floor(+n||0))); if (t.pv>0) t.caido = false; gravarMest(id, doc); X.render(); return {nome:t.nome, pv:t.pv, max:t.max||0, vis:!!t.vis}; },
  curaMon: (id, tid, n) => { if (!X.mestre()) return null; const doc = docMest(id), t = doc.mon[tid]; if (!t) return null;
    if ((t.cond||[]).includes('semcura')) return {erro:t.nome + ' está com Sem cura: tire a condição para curar.'};
    t.pv = Math.min(t.max||0, (+t.pv||0) + Math.max(0, Math.floor(+n||0))); if (t.pv>0) t.caido = false; gravarMest(id, doc); X.render(); return {nome:t.nome, pv:t.pv, max:t.max||0, vis:!!t.vis}; },
  /* desfazer um dano já aplicado (jogada aprovada sozinha desfeita pelo mestre, mesa-jogada.js): devolve os PV, sem passar pela regra de Sem cura */
  devolverPv: (id, tid, n) => { if (!X.mestre()) return null; const doc = docMest(id), t = doc.mon[tid]; if (!t) return null;
    t.pv = Math.min(t.max||0, (+t.pv||0) + Math.max(0, Math.floor(+n||0))); if (t.pv>0) t.caido = false; gravarMest(id, doc); X.render(); return {nome:t.nome, pv:t.pv, max:t.max||0, vis:!!t.vis}; },
  monstros: id => Object.entries(((X.mestre() ? T.mest[id] : T.pub[id]) || {}).mon || {}).map(([k, m])=>({id:k, nome:m.nome||'', vis:!!m.vis, andar:m.andar||0, sala:m.sala})),
  naSala, daSala, trocarSala,
  tamMapa: () => { const d = X.mapa(); return d && d.mapa ? {w:d.mapa.w, h:d.mapa.h} : null; }, /* usado nos testes */
  alvo: () => alvo(X.mapa()), movDe: cid => movDe(X.mapa(), cid),
  engoliu: () => Date.now() < T.engolir || !!(DZ && DZ.on()), tocou, /* caneta ligada: o clique no mapa não abre sala nem escolhe token */
  climaBarra: d => CLI ? CLI.barra(d) : '', climaPainel: d => CLI ? CLI.painel(d) : '', clima: CLI ? CLI.teste : null,
  dzBarra: d => DZ ? DZ.barra(d) : '', desenho: DZ ? DZ.teste : null,
  /* área de efeito no mapa (Fase 3 das áreas de magia): abrir(op) -> true se o mapa aberto é o da masmorra; fechar(mid); atual();
     conta() = quem está dentro agora; por(px, py) = como um toque nesse ponto do mapa (em quadrados; testes) */
  area: {abrir:areaAbrir, fechar:areaFechar, pode:areaPode, mostrar:areaMostrar, fixar:areaFixar, tirarFixa:areaTirarFixa, fixas:id => clone(fixasDoc(id)), opacas:areasOpacas,
    varrer:() => { areasVarrer(); areasAvisos(); }, avisos:() => T.avisos.map(v=>({...v})), avisosHtml, avisoTirar:i => { T.avisos.splice(+i, 1); X.render(); }, tocarFlash:(px, py) => { const G = geometria(); return !!G && flashToque(G, px, py); }, quemEm:areaQuemEm, fora:() => areaFora(T.area, X.mapa()),
    flash:() => (T.flash || []).filter(x=>x.ate > Date.now()).map(x=>({...x, forma:clone(x.forma)})), atual:() => T.area ? {...T.area, forma:clone(T.area.forma)} : null, conta:() => areaConta(X.mapa()),
    por:(px, py) => { const G = geometria(); if (!G || !areaAqui(G.d)) return false; const rc = G.mapa.getBoundingClientRect(), cx = rc.left + px/G.m.w*rc.width, cy = rc.top + py/G.m.h*rc.height;
      const ok = areaPegar(G, cx, cy, 'teste', 0); areaSoltar('teste'); return ok; }},
  limparSel: () => { const tinha = !!T.sel; T.sel = null; return tinha; }
};
};
