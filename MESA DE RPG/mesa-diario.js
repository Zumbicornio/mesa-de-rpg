/* ================= DIÁRIO DA CAMPANHA (aba Diário, só mestres) =================
   Arquivo separado do mesa.html. Fase 1: sessões e registro de eventos.
   - Sessão é da mesa inteira (cada artifact é uma mesa, com banco próprio). sessoes/<id> {nome, inicio, fim (0 = aberta), auto}.
     Sem sessão aberta, o primeiro evento abre uma sozinha (auto: true).
   - Evento: {id, sessao, tipo, autor:{id, papel jogador|mestre|ia}, charId, charNome, dados, texto, at, segredo?}.
   - Onde fica:
       eventosArq/<sessão>    {ev:{id: evento}}   arquivo da sessão (só mestres gravam; todos leem)
       eventosMestre/<sessão> {ev:{id: evento}}   eventos secretos (rolagens ocultas, anotações): só mestres leem e gravam
       eventos/<pessoa>       {lista:[...]}       o que o jogador registrou (cada um grava o seu, máx. EV_BUF);
                                                   o app do mestre copia para o arquivo da sessão (absorver)
   - "Limpar histórico" de rolagens só esconde: marcas em sessoes/_rolagens {marcas:[{esc, mid, dia, ate}]}.
   No modo demonstração um banco de mentira (bancoDemo) guarda tudo no localStorage e confere as mesmas permissões. */
window.MESA_DIARIO = function(M){
'use strict';
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr = x => Array.isArray(x) ? x : [];
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const limpo = x => JSON.parse(JSON.stringify(x ?? null));
const novoId = p => (p || 'e') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const render = () => M.render();
const EV_BUF = 300, DEMO = 'mesa-diario-demo';
const TIPOS = {rolagem:'Rolagem', item_adicionado:'Item adicionado', item_removido:'Item removido', sala_visitada:'Sala visitada',
  teste_solicitado:'Teste pedido', iniciativa:'Iniciativa', mudanca_ficha:'Mudança na ficha', anotacao_mestre:'Anotação do mestre', subida_nivel:'Subida de nível'};
const ICO = {rolagem:'🎲', item_adicionado:'🎒', item_removido:'🗑️', sala_visitada:'🚪', teste_solicitado:'🎯', iniciativa:'⚔️', mudanca_ficha:'📝', anotacao_mestre:'🖋️', subida_nivel:'⭐'};

const S = {db:null, dbAdm:null, demo:false, sessoes:{}, marcas:[], arq:{}, sec:{}, buf:{}, leuArq:false, leuBuf:false, leuSes:false,
  subM:false, fila:Promise.resolve(), ver:'', tipo:'', criando:null};

/* ---------- banco de mentira (demonstração): mesmas regras do banco de verdade ---------- */
function bancoDemo(admin){
  const ler = () => { try { return JSON.parse(localStorage.getItem(DEMO) || '{}'); } catch { return {}; } };
  const gravar = m => { try { localStorage.setItem(DEMO, JSON.stringify(m)); } catch {} };
  const negado = () => Object.assign(new Error('Sem permissão.'), {code:'permission-denied'});
  const mestre = () => admin || M.isMestre();
  const podeLer = col => col !== 'eventosMestre' || mestre();
  const podeGravar = (col, id) => mestre() || (col === 'eventos' && id === M.myId());
  const ouvintes = bancoDemo.ouvintes || (bancoDemo.ouvintes = []);
  const avisar = col => ouvintes.filter(o => o.col === col).forEach(o => o.emitir());
  const mesclar = (a, b) => { const r = {...obj(a)}; for (const [k, v] of Object.entries(obj(b))) r[k] = v && typeof v === 'object' && !Array.isArray(v) ? mesclar(r[k], v) : v; return r; };
  const snap = col => { const m = ler(); return {metadata:{}, docs:Object.keys(m).filter(p => p.startsWith(col + '/')).map(p => ({id:p.slice(col.length + 1), exists:true, data:() => limpo(m[p])}))}; };
  return {
    collection(col){ return {onSnapshot(cb, err){
      if (!podeLer(col)){ setTimeout(() => err && err(negado())); return () => {}; }
      const o = {col, emitir:() => setTimeout(() => cb(snap(col)))}; ouvintes.push(o); o.emitir();
      return () => { const i = ouvintes.indexOf(o); if (i >= 0) ouvintes.splice(i, 1); }; }}; },
    doc(p){ const [col, id] = p.split('/'); return {
      async get(){ if (!podeLer(col)) throw negado(); const m = ler(); return {exists:p in m, data:() => limpo(m[p])}; },
      async set(v){ if (!podeGravar(col, id)) throw negado(); const m = ler(); m[p] = limpo(v); gravar(m); avisar(col); },
      async update(v){ if (!podeGravar(col, id)) throw negado(); const m = ler(); if (!(p in m)) throw Object.assign(new Error('Não existe.'), {code:'not-found'}); m[p] = mesclar(m[p], limpo(v)); gravar(m); avisar(col); }
    }; }
  };
}

/* ---------- gravação ---------- */
const filaP = {};
const emFila = (p, fn) => (filaP[p] = (filaP[p] || Promise.resolve()).catch(() => {}).then(fn));
/* acrescenta eventos num doc {ev:{...}} sem regravar os outros (update mescla) */
function guardarEv(db, col, sid, lista){
  const p = col + '/' + sid, ev = {}; lista.forEach(e => { ev[e.id] = limpo(e); });
  return emFila(p, async () => { const ref = db.doc(p), sn = await ref.get(); return sn.exists ? ref.update({ev}) : ref.set({ev}); });
}
const sessoesLista = () => Object.values(S.sessoes).filter(s => s && s.id && !String(s.id).startsWith('_')).sort((a, b) => (b.inicio || 0) - (a.inicio || 0));
const sessaoAtiva = () => sessoesLista().find(s => !s.fim) || null;
const sessaoDoMomento = at => sessoesLista().find(s => (s.inicio || 0) <= at + 1 && (!s.fim || at <= s.fim)) || null;
const dataBr = t => new Date(t).toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit', year:'numeric'});
const horaBr = t => new Date(t).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});

async function criarSessao(inicio, auto, nome){
  const n = sessoesLista().length + 1;
  const s = {id:novoId('s'), nome:String(nome || '').trim().slice(0, 80) || 'Sessão ' + n + ' · ' + dataBr(inicio), inicio, fim:0, auto:!!auto};
  S.sessoes[s.id] = s;
  await (S.dbAdm || S.db).doc('sessoes/' + s.id).set(s);
  return s;
}
/* sessão aberta, ou uma nova aberta sozinha (só o app do mestre cria) */
function garantirSessao(at){
  const a = sessaoAtiva(); if (a) return Promise.resolve(a);
  if (!S.criando) S.criando = criarSessao(at || Date.now(), true).finally(() => { S.criando = null; });
  return S.criando;
}

/* ponto central: todos os módulos registram por aqui. Devolve o id do evento na hora (a gravação segue na fila). */
function publicar(tipo, o){
  o = o || {};
  if (!TIPOS[tipo]){ console.warn('Diário: tipo de evento desconhecido', tipo); return ''; }
  if (!S.db) return '';
  const mestre = M.isMestre();
  if (tipo === 'anotacao_mestre' && !mestre) return '';
  const e = {id:o.id || novoId('e'), sessao:'', tipo,
    autor:{id:o.autorId || M.myId() || '', papel:o.papel || (o.autorId && o.autorId !== M.myId() ? 'jogador' : mestre ? 'mestre' : 'jogador'), ...(o.aprovadoPor ? {aprovadoPor:o.aprovadoPor} : {})},
    charId:o.charId || '', charNome:o.charNome || '', dados:limpo(obj(o.dados)), texto:String(o.texto || '').slice(0, 500), at:o.at || Date.now()};
  if (o.segredo) e.segredo = true;
  S.fila = S.fila.catch(() => {}).then(async () => {
    if (mestre){
      const s = await garantirSessao(e.at); e.sessao = s.id;
      const col = e.segredo ? 'eventosMestre' : 'eventosArq', cache = e.segredo ? S.sec : S.arq;
      ((cache[s.id] ||= {ev:{}}).ev ||= {})[e.id] = e;
      await guardarEv(S.dbAdm || S.db, col, s.id, [e]);
    } else {
      const a = sessaoAtiva(); e.sessao = a ? a.id : '';
      if (e.segredo) delete e.segredo; /* jogador não grava segredo: a rolagem oculta dele vai sem números (rolPub) */
      const me = M.myId(), p = 'eventos/' + me;
      await emFila(p, async () => { const ref = S.db.doc(p), sn = await ref.get();
        const lista = [e, ...arr(sn.exists && sn.data().lista).filter(x => x && x.id !== e.id)].slice(0, EV_BUF);
        S.buf[me] = {lista}; await ref.set({lista}); });
    }
    if (M.abaDiario()) render();
  }).catch(err => { console.warn('Diário', err); M.toast('Não foi possível registrar no diário (' + ((err && err.code) || 'erro') + ').'); });
  return e.id;
}

/* app do mestre: copia os eventos dos jogadores para o arquivo da sessão em que aconteceram */
let absorvendo = false;
function absorver(){
  if (absorvendo || !S.leuArq || !S.leuBuf || !S.leuSes || !S.dbAdm) return;
  const feitos = new Set(); Object.values(S.arq).forEach(d => Object.keys(obj(d && d.ev)).forEach(id => feitos.add(id)));
  const novos = []; Object.values(S.buf).forEach(d => arr(d && d.lista).forEach(e => { if (e && e.id && !feitos.has(e.id)) novos.push(e); }));
  if (!novos.length) return;
  absorvendo = true;
  S.fila = S.fila.catch(() => {}).then(async () => {
    novos.sort((a, b) => (a.at || 0) - (b.at || 0));
    const porSessao = {};
    for (const e of novos){
      let s = e.sessao && S.sessoes[e.sessao] ? S.sessoes[e.sessao] : sessaoDoMomento(e.at || 0);
      if (!s) s = await garantirSessao(e.at);
      const x = {...e, sessao:s.id}; (porSessao[s.id] ||= []).push(x);
      ((S.arq[s.id] ||= {ev:{}}).ev ||= {})[x.id] = x;
    }
    for (const [sid, l] of Object.entries(porSessao)) await guardarEv(S.dbAdm, 'eventosArq', sid, l);
  }).catch(err => console.warn('Diário: absorver', err)).finally(() => { absorvendo = false; if (M.abaDiario()) render(); });
}

/* eventos de uma sessão: arquivo + segredos (mestre) + os dos jogadores que ainda não foram copiados */
function eventosDe(sid){
  const m = new Map(), add = e => { if (e && e.id && !m.has(e.id)) m.set(e.id, e); };
  Object.values(obj(S.arq[sid] && S.arq[sid].ev)).forEach(add);
  if (M.isMestre()) Object.values(obj(S.sec[sid] && S.sec[sid].ev)).forEach(add);
  const s = S.sessoes[sid];
  Object.values(S.buf).forEach(d => arr(d && d.lista).forEach(e => {
    if (!e) return; if (e.sessao === sid || (!e.sessao && s && (s.inicio || 0) <= (e.at || 0) && (!s.fim || e.at <= s.fim))) add({...e, sessao:sid}); }));
  return [...m.values()].filter(e => !e.apagada).sort((a, b) => (a.at || 0) - (b.at || 0));
}
/* leitura direta do banco com as permissões de quem está olhando (jogador não lê os segredos) */
async function lerSessao(sid){
  const out = {publicos:[], segredos:null, erro:''};
  const a = await S.db.doc('eventosArq/' + sid).get(); out.publicos = a.exists ? Object.values(obj(a.data().ev)) : [];
  try { const b = await S.db.doc('eventosMestre/' + sid).get(); out.segredos = b.exists ? Object.values(obj(b.data().ev)) : []; }
  catch (err){ out.erro = (err && err.code) || 'erro'; }
  return out;
}

/* ---------- sessões (mestre) ---------- */
async function iniciar(nome){
  const a = sessaoAtiva(); if (a){ M.toast('Já há uma sessão aberta: ' + a.nome + '.'); return a; }
  const s = await criarSessao(Date.now(), false, nome); M.toast('Sessão iniciada: ' + s.nome + '.'); render(); return s;
}
async function encerrar(){
  const a = sessaoAtiva(); if (!a) return null;
  const s = {...a, fim:Date.now()}; S.sessoes[s.id] = s;
  await (S.dbAdm || S.db).doc('sessoes/' + s.id).set(s);
  M.toast('Sessão encerrada: ' + s.nome + '.'); render(); return s;
}

/* ---------- "limpar histórico" das rolagens: só esconde ---------- */
const marcas = () => S.marcas;
async function esconder(m){
  const marca = {esc:m.esc || 'tudo', mid:m.mid || '', dia:m.dia || '', ate:m.ate || Date.now()};
  S.marcas = [...S.marcas, marca].slice(-200);
  await (S.dbAdm || S.db).doc('sessoes/_rolagens').set({marcas:limpo(S.marcas)});
}

/* ---------- anotações do mestre (Fase 2) ----------
   Evento anotacao_mestre, sempre secreto (eventosMestre): dados {importante, personagens:[{id,nome}], npcs:[nomes], origem texto|voz}.
   origem 'voz' fica pronta para quando houver ditado: o texto transcrito entra pelo mesmo anotar(). Apagar = marca apagada (o update do banco mescla). */
const NOTA_MAX = 280;
const A = {aberta:false, id:'', erro:'', apagando:''};
function validarNota(o){
  const t = String((o && o.texto) || '').trim();
  if (!t) return 'Escreva a anotação.';
  if (t.length > NOTA_MAX) return `A anotação tem ${t.length} caracteres e o limite é ${NOTA_MAX}. Encurte o texto.`;
  return '';
}
const npcsDe = x => (Array.isArray(x) ? x : String(x || '').split(/[,;\n]/)).map(y => String(y).trim()).filter(Boolean).slice(0, 12).map(y => y.slice(0, 60));
function dadosNota(o){
  const fichas = M.fichas() || [];
  const personagens = arr(o.personagens).map(id => { const c = fichas.find(x => x.id === id); return c ? {id:c.id, nome:c.nome} : null; }).filter(Boolean);
  return {importante:!!o.importante, personagens, npcs:npcsDe(o.npcs), origem:o.origem === 'voz' ? 'voz' : 'texto'};
}
function anotar(o){
  o = o || {};
  if (!M.isMestre()) return {ok:false, erro:'Só o mestre faz anotações.'};
  const erro = validarNota(o); if (erro) return {ok:false, erro};
  const d = dadosNota(o);
  const id = publicar('anotacao_mestre', {segredo:true, texto:String(o.texto).trim(), dados:d, charId:d.personagens.length === 1 ? d.personagens[0].id : '', charNome:d.personagens.length === 1 ? d.personagens[0].nome : ''});
  return id ? {ok:true, id} : {ok:false, erro:'Não foi possível registrar a anotação.'};
}
const acharNota = id => Object.keys(S.sec).find(sid => { const e = obj(S.sec[sid] && S.sec[sid].ev)[id]; return e && e.tipo === 'anotacao_mestre'; }) || '';
async function mudarNota(id, fn){
  if (!M.isMestre()) return {ok:false, erro:'Só o mestre muda anotações.'};
  await S.fila.catch(() => {});
  const sid = acharNota(id); if (!sid) return {ok:false, erro:'Anotação não encontrada.'};
  const e = fn({...S.sec[sid].ev[id]}); if (typeof e === 'string') return {ok:false, erro:e};
  S.sec[sid].ev[id] = e; await guardarEv(S.dbAdm || S.db, 'eventosMestre', sid, [e]); render(); return {ok:true};
}
const editarNota = (id, o) => mudarNota(id, e => { const erro = validarNota(o); if (erro) return erro; const d = dadosNota(o);
  return {...e, texto:String(o.texto).trim(), dados:d, charId:d.personagens.length === 1 ? d.personagens[0].id : '', charNome:d.personagens.length === 1 ? d.personagens[0].nome : '', editadoEm:Date.now()}; });
const apagarNota = id => mudarNota(id, e => ({...e, apagada:true, apagadaEm:Date.now()}));
const notaDe = id => { const sid = acharNota(id); return sid ? S.sec[sid].ev[id] : null; };

/* janela da anotação e botão flutuante: ficam fora do #app (o render da Mesa não apaga o que se digita) */
function notaHtml(){
  const e = A.id ? notaDe(A.id) : null, d = obj(e && e.dados), marcados = new Set(arr(d.personagens).map(p => p.id));
  const fichas = (M.fichas() || []).slice().sort((a, b) => String(a.nome).localeCompare(String(b.nome)));
  const txt = e ? e.texto : '';
  return `<div class="dr-modal-bg" data-dra="fechar"></div><div class="dr-modal panel" role="dialog" aria-modal="true" aria-labelledby="dr-nota-tit">
    <h3 id="dr-nota-tit" style="margin-top:0">🖋️ ${e ? 'Editar anotação' : 'Anotação do mestre'}</h3>
    <label for="dr-nota-txt" class="small muted">O que aconteceu? Só os mestres veem. Também aceita texto ditado colado aqui.</label>
    <textarea id="dr-nota-txt" rows="4" style="width:100%;margin-top:4px">${h(txt)}</textarea>
    <div class="row" style="justify-content:flex-end"><span id="dr-nota-cont" class="small muted">${txt.length}/${NOTA_MAX}</span></div>
    ${fichas.length ? `<div class="small muted" style="margin-top:6px">Personagens envolvidos</div><div class="dr-pjs">${fichas.map(c => `<label class="dr-chip"><input type="checkbox" data-drpj="${h(c.id)}"${marcados.has(c.id) ? ' checked' : ''}> ${h(c.nome)}</label>`).join('')}</div>` : ''}
    <label for="dr-nota-npcs" class="small muted" style="display:block;margin-top:8px">NPCs ou lugares (separe por vírgula)</label>
    <input id="dr-nota-npcs" style="width:100%;margin-top:4px" maxlength="400" value="${h(arr(d.npcs).join(', '))}" placeholder="ex.: Irmã Maren, Capela afundada">
    <label class="row small" style="gap:6px;margin-top:10px"><input type="checkbox" id="dr-nota-imp"${d.importante ? ' checked' : ''}> ⭐ Importante (entra como fato marcante no diário da sessão)</label>
    <div id="dr-nota-erro" class="small" style="color:var(--red);min-height:1.2em;margin-top:6px" role="alert">${h(A.erro)}</div>
    <div class="row" style="gap:6px;justify-content:flex-end"><button class="btn" data-dra="fechar">Cancelar</button><button class="btn pri" data-dra="salvar">Salvar</button></div></div>`;
}
function abrirNota(id){
  A.aberta = true; A.id = id || ''; A.erro = '';
  let el = document.getElementById('dr-nota'); if (!el){ el = document.createElement('div'); el.id = 'dr-nota'; document.body.appendChild(el); }
  el.innerHTML = notaHtml(); const t = document.getElementById('dr-nota-txt'); if (t){ t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
}
function fecharNota(){ A.aberta = false; A.id = ''; A.erro = ''; const el = document.getElementById('dr-nota'); if (el) el.innerHTML = ''; }
async function salvarNota(){
  const o = {texto:(document.getElementById('dr-nota-txt') || {}).value || '', npcs:(document.getElementById('dr-nota-npcs') || {}).value || '',
    importante:!!(document.getElementById('dr-nota-imp') || {}).checked, personagens:[...document.querySelectorAll('#dr-nota [data-drpj]')].filter(x => x.checked).map(x => x.dataset.drpj)};
  const r = A.id ? await editarNota(A.id, o) : anotar(o);
  if (!r.ok){ A.erro = r.erro; const er = document.getElementById('dr-nota-erro'); if (er) er.textContent = r.erro; return; }
  M.toast(A.id ? 'Anotação atualizada.' : 'Anotação guardada no diário da sessão.'); fecharNota(); render();
}
/* chamado a cada render da Mesa: mostra o botão Anotar ao mestre durante a sessão */
function sync(){
  let b = document.getElementById('dr-fab');
  const ver = !!S.db && M.isMestre() && !!sessaoAtiva();
  if (!ver){ if (b) b.remove(); if (A.aberta && !M.isMestre()) fecharNota(); return; }
  if (!b){ b = document.createElement('button'); b.id = 'dr-fab'; b.className = 'btn dr-fab'; b.dataset.dra = 'abrir'; b.title = 'Anotar algo que aconteceu na sessão (só os mestres veem)'; b.textContent = '🖋️ Anotar'; document.body.appendChild(b); }
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-dra]'); if (!t) return;
  const a = t.dataset.dra;
  if (a === 'abrir') abrirNota('');
  else if (a === 'fechar') fecharNota();
  else if (a === 'salvar') salvarNota();
  else if (a === 'editar') abrirNota(t.dataset.id);
  else if (a === 'apagar'){ A.apagando = t.dataset.id; render(); }
  else if (a === 'apagar-nao'){ A.apagando = ''; render(); }
  else if (a === 'apagar-sim'){ const id = A.apagando; A.apagando = ''; apagarNota(id).then(r => M.toast(r.ok ? 'Anotação apagada.' : r.erro)); }
});
document.addEventListener('input', e => {
  if (e.target.id !== 'dr-nota-txt') return;
  const n = e.target.value.trim().length, c = document.getElementById('dr-nota-cont');
  if (c){ c.textContent = n + '/' + NOTA_MAX; c.style.color = n > NOTA_MAX ? 'var(--red)' : ''; }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && A.aberta) fecharNota(); });

/* ---------- tela ---------- */
function linha(e){
  if (e.tipo === 'anotacao_mestre'){
    const d = obj(e.dados), env = [...arr(d.personagens).map(p => p.nome), ...arr(d.npcs)];
    const ctl = A.apagando === e.id
      ? `<span class="row" style="gap:4px"><span class="small">Apagar?</span><button class="btn sm" style="color:var(--red)" data-dra="apagar-sim">Apagar</button><button class="btn sm" data-dra="apagar-nao">Cancelar</button></span>`
      : `<span class="row" style="gap:4px"><button class="btn sm" data-dra="editar" data-id="${h(e.id)}">Editar</button><button class="btn sm" data-dra="apagar" data-id="${h(e.id)}" aria-label="Apagar anotação">✕</button></span>`;
    return `<div class="dr-ev seg dr-nota-ev"><span class="dr-h muted small">${horaBr(e.at)}</span><span class="dr-i" aria-hidden="true">${d.importante ? '⭐' : ICO.anotacao_mestre}</span>
      <span class="dr-t">🔒 ${h(e.texto)}<span class="muted small"> · Anotação${d.importante ? ' importante' : ''}${env.length ? ' · com ' + h(env.join(', ')) : ''}${e.editadoEm ? ' · editada' : ''}</span>${ctl}</span></div>`;
  }
  const quem = e.autor && e.autor.id ? (e.autor.papel === 'mestre' ? 'Mestre' : e.autor.papel === 'ia' ? 'IA' : (M.nomeDe(e.autor.id) || 'Jogador')) : '';
  return `<div class="dr-ev${e.segredo ? ' seg' : ''}"><span class="dr-h muted small">${horaBr(e.at)}</span><span class="dr-i" aria-hidden="true">${ICO[e.tipo] || '•'}</span>
    <span class="dr-t">${e.segredo ? '🔒 ' : ''}${h(e.texto || TIPOS[e.tipo])}<span class="muted small"> · ${h(TIPOS[e.tipo] || e.tipo)}${quem ? ' · ' + h(quem) : ''}${e.autor && e.autor.aprovadoPor ? ' · aprovado pelo mestre' : ''}</span></span></div>`;
}
function view(){
  if (!M.isMestre()) return '<div class="empty">O diário é do mestre.</div>';
  if (!S.db) return '<div class="empty">O diário ainda está carregando.</div>';
  const a = sessaoAtiva(), L = sessoesLista();
  const ver = S.ver && S.sessoes[S.ver] ? S.ver : (a || L[0] || {}).id || '';
  const evs = ver ? eventosDe(ver) : [], tipos = [...new Set(evs.map(e => e.tipo))];
  const lista = S.tipo ? evs.filter(e => e.tipo === S.tipo) : evs;
  const ses = a
    ? `<div class="row" style="justify-content:space-between;gap:8px"><span>🎲 <b>${h(a.nome)}</b> <span class="muted small">· começou ${dataBr(a.inicio)} às ${horaBr(a.inicio)}${a.auto ? ' · aberta sozinha com o primeiro evento' : ''}</span></span>
        <span class="row" style="gap:6px"><button class="btn sm" data-dra="abrir">🖋️ Anotar</button><button class="btn sm" data-act="dr-encerrar">Encerrar sessão</button></span></div>`
    : `<div class="row" style="justify-content:space-between;gap:8px"><span class="muted">Nenhuma sessão aberta. Se algo acontecer na mesa (uma rolagem, um item), uma sessão se abre sozinha.</span>
        <span class="row" style="gap:6px"><input id="dr-nome" maxlength="80" placeholder="Nome (opcional)" style="width:170px" aria-label="Nome da sessão"><button class="btn sm pri" data-act="dr-iniciar">Iniciar sessão</button><button class="btn sm" data-dra="abrir" title="Abre uma sessão sozinha">🖋️ Anotar</button></span></div>`;
  const sel = L.length ? `<select class="btn sm" data-drf="ver" aria-label="Sessão">${L.map(s => `<option value="${h(s.id)}"${s.id === ver ? ' selected' : ''}>${h(s.nome)}${s.fim ? '' : ' (aberta)'}</option>`).join('')}</select>` : '';
  const selT = `<select class="btn sm" data-drf="tipo" aria-label="Tipo de evento"><option value="">Todos os tipos</option>${tipos.map(t => `<option value="${t}"${t === S.tipo ? ' selected' : ''}>${h(TIPOS[t])}</option>`).join('')}</select>`;
  return `<div class="stack dr" style="max-width:860px">
    <div class="panel"><h3>Sessão</h3>${ses}</div>
    <div class="panel"><h3>O que aconteceu</h3>
      ${L.length ? `<div class="row" style="gap:6px;margin-bottom:8px">${sel}${selT}<span class="muted small">${evs.length} ${evs.length === 1 ? 'evento' : 'eventos'}</span></div>` : ''}
      ${lista.length ? `<div class="dr-lista">${lista.slice().reverse().map(linha).join('')}</div>` : '<div class="small muted">Nenhum evento registrado.</div>'}
      <div class="small muted" style="margin-top:8px">Rolagens, itens, testes, iniciativa, salas reveladas e mudanças de ficha entram aqui sozinhos. Limpar o histórico de rolagens não apaga nada daqui. 🔒 = só os mestres veem.</div>
    </div></div>`;
}
document.addEventListener('click', e => {
  if (!M.abaDiario()) return;
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act;
  if (a === 'dr-iniciar'){ const n = document.getElementById('dr-nome'); iniciar(n ? n.value : '').catch(err => M.toast('Não foi possível iniciar (' + ((err && err.code) || 'erro') + ').')); }
  else if (a === 'dr-encerrar') encerrar().catch(err => M.toast('Não foi possível encerrar (' + ((err && err.code) || 'erro') + ').'));
});
document.addEventListener('change', e => {
  const f = e.target; if (!f.dataset || !f.dataset.drf || !M.abaDiario()) return;
  if (f.dataset.drf === 'ver'){ S.ver = f.value; S.tipo = ''; }
  if (f.dataset.drf === 'tipo') S.tipo = f.value;
  render();
});

/* ---------- banco ---------- */
const mapa = sn => { const m = {}; sn.docs.forEach(d => { if (d.exists) m[d.id] = limpo(d.data()); }); return m; };
function papel(){
  if (!S.db || S.subM || !M.podeMestrar()) return;
  S.subM = true;
  const db = S.dbAdm;
  db.collection('eventosArq').onSnapshot(sn => { const m = mapa(sn); for (const [k, v] of Object.entries(S.arq)) if (!m[k]) m[k] = v; else m[k] = {ev:{...obj(v.ev), ...obj(m[k].ev)}};
    S.arq = m; S.leuArq = true; absorver(); if (M.abaDiario()) render(); }, () => {});
  db.collection('eventosMestre').onSnapshot(sn => { const m = mapa(sn); for (const [k, v] of Object.entries(S.sec)) m[k] = {ev:{...obj(v.ev), ...obj(m[k] && m[k].ev)}};
    S.sec = m; if (M.abaDiario()) render(); }, () => {});
  db.collection('eventos').onSnapshot(sn => { S.buf = mapa(sn); S.leuBuf = true; absorver(); if (M.abaDiario()) render(); }, () => {});
}
function estilo(){
  if (document.getElementById('dr-estilo')) return;
  const st = document.createElement('style'); st.id = 'dr-estilo';
  st.textContent = `.dr-lista{display:flex;flex-direction:column;gap:2px;max-height:60vh;overflow:auto}
.dr-ev{display:grid;grid-template-columns:3.2em 1.6em 1fr;gap:6px;align-items:baseline;padding:5px 4px;border-bottom:1px solid var(--line,rgba(127,127,127,.2))}
.dr-ev.seg{background:rgba(127,127,127,.08)}
.dr-t{min-width:0;overflow-wrap:anywhere}
.dr-nota-ev .dr-t{display:flex;flex-wrap:wrap;gap:6px;justify-content:space-between;align-items:baseline}
.dr-fab{position:fixed;right:16px;bottom:16px;z-index:40;border-radius:99px;padding:10px 16px;min-height:44px;box-shadow:0 4px 14px rgba(0,0,0,.45);border-color:var(--gold,#d1a84e)}
@media (max-width:720px){.dr-fab{bottom:84px}}
.dr-modal-bg{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.55)}
.dr-modal{position:fixed;z-index:61;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto}
.dr-modal textarea,.dr-modal input:not([type=checkbox]){font-size:16px}
.dr-pjs{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.dr-chip{display:inline-flex;gap:4px;align-items:center;padding:4px 10px;border:1px solid var(--line2,#4b3e32);border-radius:99px;font-size:14px;cursor:pointer}`;
  document.head.appendChild(st);
}
function start(db){
  estilo();
  if (!db){ S.demo = true; db = bancoDemo(false); S.dbAdm = bancoDemo(true); } else S.dbAdm = db;
  S.db = db;
  S.db.collection('sessoes').onSnapshot(sn => { const m = mapa(sn); S.marcas = arr(m._rolagens && m._rolagens.marcas); delete m._rolagens;
    for (const [k, v] of Object.entries(S.sessoes)) if (!m[k] || (v.fim && !m[k].fim)) m[k] = v;
    S.sessoes = m; S.leuSes = true; absorver(); render(); }, () => { S.leuSes = true; });
  papel();
}
return {view, start, papel, sync, anotar, editarNota, apagarNota, NOTA_MAX, publicar, eventosDe, lerSessao, sessaoAtiva, sessoes:sessoesLista, iniciar, encerrar, marcas, esconder, TIPOS,
  teste:{db:() => S.db}};
};
