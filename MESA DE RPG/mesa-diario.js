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
   - "🗑️ Apagar diários antigos" (mestre, pedido de 25/12): apaga a sessão encerrada inteira (sessoes, diarios, diariosMestre e r-, eventosArq, eventosMestre).
     Antes grava a lápide sessoes/_apagadas {lista:[{id, inicio, fim, at}]} (todos leem): os outros aparelhos tiram da tela (as leituras do banco mesclam com
     o que já tinham) e absorver() não copia de volta os eventos daquela sessão que ainda estão em eventos/<pessoa> (nem cria uma sessão nova para eles).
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
  teste_solicitado:'Teste pedido', iniciativa:'Iniciativa', mudanca_ficha:'Mudança na ficha', anotacao_mestre:'Anotação do mestre', subida_nivel:'Subida de nível',
  condicao_aplicada:'Condição aplicada', condicao_removida:'Condição removida', dano:'Dano em combate', pista:'Pista mostrada', jogada:'Jogada', viagem:'Viagem'};
const ICO = {rolagem:'🎲', item_adicionado:'🎒', item_removido:'🗑️', sala_visitada:'🚪', teste_solicitado:'🎯', iniciativa:'⚔️', mudanca_ficha:'📝', anotacao_mestre:'🖋️', subida_nivel:'⭐', condicao_aplicada:'🩹', condicao_removida:'✖️', dano:'💥', pista:'📜', jogada:'⚡', viagem:'🧭'};

const S = {db:null, dbAdm:null, demo:false, sessoes:{}, marcas:[], arq:{}, sec:{}, buf:{}, leuArq:false, leuBuf:false, leuSes:false,
  subM:false, fila:Promise.resolve(), ver:'', tipo:'', criando:null,
  diarios:{}, diariosM:{}, rasc:null, ia:null, ultimoPrompt:'', ret:{}, retGerando:{}, lembra:[],
  nomeNovo:'', retRasc:null, /* digitados e ainda não salvos: a tela pode ser redesenhada no meio da digitação */
  apagadas:new Map(), apSel:new Set(), apConf:false, apAberto:false, apagando:false}; /* sessões apagadas (lápide) e a escolha no "Apagar diários antigos" */

/* ---------- banco de mentira (demonstração): mesmas regras do banco de verdade ---------- */
function bancoDemo(admin){
  const ler = () => { try { return JSON.parse(localStorage.getItem(DEMO) || '{}'); } catch { return {}; } };
  const gravar = m => { try { localStorage.setItem(DEMO, JSON.stringify(m)); } catch {} };
  const negado = () => Object.assign(new Error('Sem permissão.'), {code:'permission-denied'});
  const mestre = () => admin || M.isMestre();
  const podeLer = col => (col !== 'eventosMestre' && col !== 'diariosMestre') || mestre();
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
      async update(v){ if (!podeGravar(col, id)) throw negado(); const m = ler(); if (!(p in m)) throw Object.assign(new Error('Não existe.'), {code:'not-found'}); m[p] = mesclar(m[p], limpo(v)); gravar(m); avisar(col); },
      async delete(){ if (!podeGravar(col, id)) throw negado(); const m = ler(); delete m[p]; gravar(m); avisar(col); }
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
  setTimeout(() => { prepararRetomada(s).catch(err => console.warn('Diário: retomada', err)); });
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
/* ---------- apagar diários antigos (sessões encerradas inteiras) ---------- */
/* evento guardado por um jogador que era de uma sessão apagada (pelo id ou, sem sessão válida, pela hora) */
const daApagada = e => { if (!S.apagadas.size) return false; if (e.sessao && S.apagadas.has(e.sessao)) return true;
  if (e.sessao && S.sessoes[e.sessao]) return false; const t = e.at || 0; return [...S.apagadas.values()].some(x => t >= (x.inicio || 0) && t <= (x.fim || 0)); };
/* tira da memória o que a lápide diz que foi apagado (as leituras do banco juntam com o que já havia) */
function limparApagadas(){
  S.apagadas.forEach((_, id) => { delete S.sessoes[id]; delete S.diarios[id]; delete S.diariosM[id]; delete S.arq[id]; delete S.sec[id]; delete S.ret[id]; S.apSel.delete(id); });
  if (S.ver && S.apagadas.has(S.ver)) S.ver = '';
  if (S.rasc && S.apagadas.has(S.rasc.sid)){ S.rasc = null; guardarRasc(); }
}
async function apagarSessoes(ids){
  if (!M.isMestre() || S.apagando) return {ok:false};
  ids = ids.filter(id => S.sessoes[id] && S.sessoes[id].fim); if (!ids.length) return {ok:false};
  S.apagando = true; render();
  const db = S.dbAdm || S.db, agora = Date.now(); let feitas = 0, erro = '';
  try {
    const lista = [...[...S.apagadas.values()].filter(x => !ids.includes(x.id)), ...ids.map(id => ({id, inicio:S.sessoes[id].inicio || 0, fim:S.sessoes[id].fim || 0, at:agora}))].slice(-500);
    await db.doc('sessoes/_apagadas').set({lista:limpo(lista)}); /* primeiro a lápide: se algo falhar depois, a sessão já não aparece */
    S.apagadas = new Map(lista.map(x => [x.id, x]));
    for (const id of ids){
      for (const p of ['diarios/' + id, 'diariosMestre/' + id, 'diariosMestre/r-' + id, 'eventosArq/' + id, 'eventosMestre/' + id, 'sessoes/' + id]){
        try { await db.doc(p).delete(); } catch (err){ if ((err && err.code) !== 'not-found') throw err; } }
      feitas++;
    }
  } catch (err){ erro = (err && err.code) || 'erro'; }
  limparApagadas(); S.apagando = false; S.apConf = false; render();
  return {ok:!erro, feitas, erro};
}
function apagarHtml(L){
  const velhas = L.filter(s => s.fim); if (!velhas.length) return '';
  const n = [...S.apSel].filter(id => velhas.some(s => s.id === id)).length, dis = S.apagando ? ' disabled' : '';
  return `<details class="panel dr-ap-p" data-drap-det${S.apAberto ? ' open' : ''}><summary><b>🗑️ Apagar diários antigos</b> <span class="muted small">· ${velhas.length} ${velhas.length === 1 ? 'sessão encerrada' : 'sessões encerradas'}</span></summary>
    <p class="small muted" style="margin:8px 0">Marque as sessões que quer apagar. Some tudo delas, para você e para os jogadores: o diário escrito, a lista do que aconteceu e as lembranças. A sessão aberta não aparece aqui.</p>
    <div class="dr-ap-lista">${velhas.map(s => { const ne = eventosDe(s.id).length;
      return `<label class="dr-ap"><input type="checkbox" data-drap="${h(s.id)}"${S.apSel.has(s.id) ? ' checked' : ''}${dis}><span><b>${h(s.nome)}</b> <span class="muted small">· ${dataBr(s.inicio)} · ${S.diarios[s.id] || S.diariosM[s.id] ? 'com diário' : 'sem diário'} · ${ne} ${ne === 1 ? 'evento' : 'eventos'}</span></span></label>`; }).join('')}</div>
    ${S.apConf && n ? `<div class="dr-ap-conf"><b>Apagar ${n} ${n === 1 ? 'sessão' : 'sessões'}?</b> <span class="small">Não dá para desfazer pelo diário; a cópia automática de cada dia (Mestre › Backup) ainda guarda o que foi apagado.</span>
        <span class="row" style="gap:6px"><button class="btn sm danger" data-act="dr-ap-sim"${dis}>${S.apagando ? 'Apagando…' : 'Apagar mesmo'}</button><button class="btn sm" data-act="dr-ap-nao"${dis}>Cancelar</button></span></div>`
      : `<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm" data-act="dr-ap-todas"${dis}>${n === velhas.length ? 'Desmarcar todas' : 'Marcar todas'}</button><button class="btn sm danger" data-act="dr-ap"${n ? '' : ' disabled'}${dis}>Apagar as marcadas${n ? ' (' + n + ')' : ''}</button></div>`}
  </details>`;
}

function absorver(){
  if (absorvendo || !S.leuArq || !S.leuBuf || !S.leuSes || !S.dbAdm) return;
  const feitos = new Set(); Object.values(S.arq).forEach(d => Object.keys(obj(d && d.ev)).forEach(id => feitos.add(id)));
  const novos = []; Object.values(S.buf).forEach(d => arr(d && d.lista).forEach(e => { if (e && e.id && !feitos.has(e.id) && !daApagada(e)) novos.push(e); }));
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
  const s = await criarSessao(Date.now(), false, nome); S.nomeNovo = ''; M.toast('Sessão iniciada: ' + s.nome + '.'); render(); return s;
}
async function encerrar(){
  const a = sessaoAtiva(); if (!a) return null;
  const s = {...a, fim:Date.now()}; S.sessoes[s.id] = s;
  await (S.dbAdm || S.db).doc('sessoes/' + s.id).set(s);
  S.nomeNovo = ''; S.retRasc = null; M.toast('Sessão encerrada: ' + s.nome + '.'); render(); return s;
}
/* "Não precisa de diário": marca a sessão encerrada (s.semDiario); nada é apagado e valor false desfaz.
   semDiario() = sessões encerradas que ainda pedem diário (sem diário público nem só do mestre, e não dispensadas) */
async function dispensar(sid, valor){
  const s = S.sessoes[sid]; if (!s || !s.fim) return null;
  const n = {...s, semDiario:!!valor}; S.sessoes[sid] = n;
  await (S.dbAdm || S.db).doc('sessoes/' + sid).set(limpo(n)); render(); return n;
}
const semDiario = () => sessoesLista().filter(s => s.fim && !s.semDiario && !S.diarios[s.id] && !S.diariosM[s.id]);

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
  if (id){ const L = lembrancas(o.texto, d.npcs); if (L.length) setTimeout(() => mostrarLembranca(L)); return {ok:true, id, lembrancas:L}; }
  return {ok:false, erro:'Não foi possível registrar a anotação.'};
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
/* ---------- diário da sessão (Fase 3) ----------
   Ao encerrar a sessão, os eventos dela vão para a IA, que devolve um resumo narrativo e fatos marcantes.
   O resultado é um RASCUNHO (só nesta tela e no localStorage do mestre): nada vai ao banco antes de "Salvar diário".
   Salvo: diarios/<sessão> {sid, nome, inicio, fim, resumo, fatos públicos, salvoEm, ia} (todos leem)
          diariosMestre/<sessão> {sid, fatos só mestre, salvoEm} (só mestres).
   Fato: {id, texto, tipo, personagens:[{id,nome}], npcs:[nomes], soMestre, origem ia|importante|mestre, nota?, fontes?}.
   O resumo pede só os eventos públicos; fato que vem de evento secreto ou de anotação já nasce "só mestre".
   Anotação importante sempre vira fato, mesmo se a IA não a devolver. fatos() deixa a ligação pronta para os ganchos. */
const TIPOS_F = {npc:'NPC', promessa:'Promessa', traicao:'Traição', item:'Item importante', local:'Local', pergunta:'Pergunta em aberto', outro:'Outro'};
const RASC = 'mesa-diario-rascunho';
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
function pjsDe(x){
  const fichas = M.fichas() || [];
  return (Array.isArray(x) ? x : String(x || '').split(/[,;\n]/)).map(y => typeof y === 'object' && y ? y.nome : String(y).trim()).filter(Boolean).slice(0, 12)
    .map(n => { const c = fichas.find(f => norm(f.nome) === norm(n)) || fichas.find(f => norm(f.nome).split(' ')[0] === norm(n).split(' ')[0]); return c ? {id:c.id, nome:c.nome} : {id:'', nome:String(n).slice(0, 60)}; });
}
const txtNomes = l => arr(l).map(p => typeof p === 'object' && p ? p.nome : p).filter(Boolean).join(', ');
function linhaPrompt(e, cod){
  const d = obj(e.dados), quem = e.autor && e.autor.papel === 'mestre' ? 'mestre' : e.charNome || 'jogador';
  let t = e.texto || TIPOS[e.tipo];
  if (e.tipo === 'anotacao_mestre'){ const env = [...arr(d.personagens).map(p => p.nome), ...arr(d.npcs)]; t = 'Anotação do mestre' + (d.importante ? ' (IMPORTANTE)' : '') + ': ' + e.texto + (env.length ? ' [envolvidos: ' + env.join(', ') + ']' : ''); }
  return `${cod} [${e.segredo ? 'só mestre' : 'público'}] ${horaBr(e.at)} · ${TIPOS[e.tipo] || e.tipo} · ${String(t).slice(0, 300)}${e.tipo === 'rolagem' ? '' : ' (' + quem + ')'}`;
}
function montarPrompt(sid, evs){
  const s = S.sessoes[sid] || {}, codigos = {};
  const L = evs.slice(0, 400).map((e, i) => { const c = 'E' + (i + 1); codigos[c] = e; return linhaPrompt(e, c); });
  const pjs = [...new Set(evs.map(e => e.charNome).filter(Boolean))];
  const prompt = `Você é o cronista de uma campanha de RPG de mesa da 5ª edição jogada em português. Abaixo estão os eventos registrados numa sessão de jogo, em ordem.
Cada linha começa com um código (E1, E2...) e diz se o evento é [público] (os jogadores viram) ou [só mestre] (segredo do mestre).

Tarefa:
1. "resumo": um resumo narrativo curto (1 a 3 parágrafos, até 180 palavras), em tom de crônica, em português do Brasil, usando SÓ os eventos [público]. Nunca revele nada que esteja só em eventos [só mestre]. Não invente o que não está nos eventos; rolagens só contam quando mudaram algo.
2. "fatos": de 0 a 12 fatos marcantes que valem para as próximas sessões: NPCs encontrados, promessas, traições, itens importantes, locais descobertos, perguntas em aberto. Para cada fato: "texto" (uma frase), "tipo" (npc, promessa, traicao, item, local, pergunta ou outro), "personagens" (nomes dos personagens dos jogadores ligados ao fato), "npcs" (nomes de NPCs ou lugares ligados), "fontes" (códigos dos eventos de onde o fato saiu, ex.: ["E3"]). Os fatos podem usar eventos [só mestre]. Toda anotação marcada IMPORTANTE deve virar um fato.

Responda SÓ com JSON, sem texto antes ou depois, neste formato:
{"resumo":"...","fatos":[{"texto":"...","tipo":"npc","personagens":["..."],"npcs":["..."],"fontes":["E1"]}]}

Sessão: ${s.nome || ''} (${s.inicio ? dataBr(s.inicio) : ''})
Personagens que aparecem: ${pjs.join(', ') || 'nenhum'}
Eventos:
${L.join('\n')}`;
  return {prompt, codigos};
}
/* lê a resposta da IA sem confiar no formato */
function lerResposta(texto, codigos){
  const out = {resumo:'', fatos:[], erro:''};
  let j = null; const t = String(texto || '').replace(/```(json)?/gi, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a){ try { j = JSON.parse(t.slice(a, b + 1)); } catch {} }
  if (!j || typeof j !== 'object'){ out.erro = 'A resposta da IA veio num formato inesperado. Escreva o diário à mão; os eventos continuam guardados.'; return out; }
  if (typeof j.resumo === 'string') out.resumo = j.resumo.trim().slice(0, 4000);
  const F = Array.isArray(j.fatos) ? j.fatos : [];
  F.slice(0, 20).forEach(f => {
    if (!f || typeof f !== 'object' || typeof f.texto !== 'string' || !f.texto.trim()) return;
    const fontes = arr(f.fontes).map(c => codigos[String(c).trim().toUpperCase()]).filter(Boolean);
    const nota = fontes.find(e => e.tipo === 'anotacao_mestre');
    out.fatos.push({id:novoId('f'), texto:f.texto.trim().slice(0, 400), tipo:TIPOS_F[f.tipo] ? f.tipo : 'outro', personagensTxt:txtNomes(arr(f.personagens).map(String)),
      npcsTxt:npcsDe(arr(f.npcs).map(String)).join(', '), soMestre:fontes.some(e => e.segredo), origem:'ia', fontes:fontes.map(e => e.id), ...(nota ? {nota:nota.id} : {})});
  });
  if (!out.resumo && !out.fatos.length) out.erro = 'A resposta da IA veio sem resumo nem fatos. Escreva o diário à mão; os eventos continuam guardados.';
  else if (!out.resumo) out.erro = 'A IA não mandou o resumo: escreva-o antes de salvar.';
  else if (j.fatos != null && !Array.isArray(j.fatos)) out.erro = 'Os fatos vieram num formato inesperado: confira a lista.';
  return out;
}
const fatoDaNota = n => { const d = obj(n.dados);
  return {id:novoId('f'), texto:n.texto, tipo:'outro', personagensTxt:txtNomes(d.personagens), npcsTxt:arr(d.npcs).join(', '), soMestre:true, origem:'importante', nota:n.id, fontes:[n.id]}; };
const paraEditar = f => ({...f, personagensTxt:f.personagensTxt ?? txtNomes(f.personagens), npcsTxt:f.npcsTxt ?? arr(f.npcs).join(', ')});
function guardarRasc(){ try { if (S.rasc && !S.rasc.gerando) localStorage.setItem(RASC, JSON.stringify(S.rasc)); else if (!S.rasc) localStorage.removeItem(RASC); } catch {} }
function lerRasc(){ try { const r = JSON.parse(localStorage.getItem(RASC) || 'null'); if (r && r.sid && Array.isArray(r.fatos)) S.rasc = {...r, gerando:false}; } catch {} }

async function gerarRascunho(sid){
  if (!M.isMestre() || !sid) return null;
  const evs = eventosDe(sid);
  const imp = evs.filter(e => e.tipo === 'anotacao_mestre' && obj(e.dados).importante);
  S.rasc = {sid, resumo:'', fatos:[], erro:'', gerando:true, ia:false}; render();
  let res = null, erro = '';
  if (!evs.length) erro = 'Nenhum evento nesta sessão: escreva o diário à mão.';
  else if (!S.ia) erro = 'A IA não está disponível aqui. Escreva o diário à mão; os eventos continuam guardados.';
  else {
    try { const {prompt, codigos} = montarPrompt(sid, evs); S.ultimoPrompt = prompt;
      const r = await S.ia(prompt, {modelTier:'default', cache:false});
      res = lerResposta(r && r.text, codigos); erro = res.erro;
      if (r && r.truncated && !erro) erro = 'A resposta da IA veio cortada: confira o texto antes de salvar.'; }
    catch (err){ res = null; erro = 'A IA não respondeu (' + ((err && (err.code || err.message)) || 'erro') + '). Escreva o diário à mão; os eventos continuam guardados.'; }
  }
  const fatos = res ? res.fatos : [];
  imp.forEach(n => { const f = fatos.find(x => x.nota === n.id); if (f) f.soMestre = true; else fatos.push(fatoDaNota(n)); });
  if (!S.rasc || S.rasc.sid !== sid) return null; /* o mestre descartou enquanto a IA pensava */
  S.rasc = {sid, resumo:res ? res.resumo : '', fatos, erro, gerando:false, ia:!!(res && res.resumo)};
  guardarRasc(); render(); return S.rasc;
}
function editarDiario(sid){
  const p = S.diarios[sid], m = S.diariosM[sid]; if (!p && !m) return;
  S.rasc = {sid, resumo:(p && p.resumo) || '', fatos:[...arr(p && p.fatos), ...arr(m && m.fatos)].map(paraEditar), erro:'', gerando:false, ia:!!(p && p.ia), editando:true};
  guardarRasc(); render();
}
async function salvarDiario(){
  const R = S.rasc;
  if (!M.isMestre()) return {ok:false, erro:'Só o mestre salva o diário.'};
  if (!R || R.gerando) return {ok:false, erro:'Não há rascunho para salvar.'};
  const resumo = String(R.resumo || '').trim();
  if (!resumo) return {ok:false, erro:'Escreva o resumo da sessão antes de salvar.'};
  const fatos = arr(R.fatos).map(f => ({id:f.id || novoId('f'), texto:String(f.texto || '').trim().slice(0, 400), tipo:TIPOS_F[f.tipo] ? f.tipo : 'outro',
    personagens:pjsDe(f.personagensTxt), npcs:npcsDe(f.npcsTxt), soMestre:!!f.soMestre, origem:f.origem || 'mestre', ...(f.nota ? {nota:f.nota} : {}), fontes:arr(f.fontes)})).filter(f => f.texto);
  const s = S.sessoes[R.sid] || {}, agora = Date.now();
  const pub = {sid:R.sid, nome:s.nome || '', inicio:s.inicio || 0, fim:s.fim || 0, resumo, salvoEm:agora, ia:!!R.ia,
    fatos:fatos.filter(f => !f.soMestre).map(({nota, fontes, ...f}) => f)};
  const sec = {sid:R.sid, salvoEm:agora, fatos:fatos.filter(f => f.soMestre)};
  const db = S.dbAdm || S.db;
  await db.doc('diarios/' + R.sid).set(limpo(pub));
  await db.doc('diariosMestre/' + R.sid).set(limpo(sec));
  S.diarios[R.sid] = pub; S.diariosM[R.sid] = sec; S.rasc = null; guardarRasc(); S.ver = pub.sid;
  render(); return {ok:true};
}
/* fatos salvos (ligação para o futuro sistema de ganchos): o jogador recebe só os públicos */
function fatos(){
  const out = [];
  Object.values(S.diarios).forEach(d => arr(d && d.fatos).forEach(f => out.push({...f, sid:d.sid})));
  if (M.isMestre()) Object.values(S.diariosM).forEach(d => arr(d && d.fatos).forEach(f => out.push({...f, sid:d.sid})));
  return out;
}
const diariosLista = () => Object.values(S.diarios).filter(d => d && d.sid).sort((a, b) => (b.inicio || 0) - (a.inicio || 0));
const temDiario = () => diariosLista().length > 0;
/* diários que este aparelho ainda não abriu (contador na aba do jogador); abrir a aba marca todos como lidos */
const LIDOS = 'mesa-diario-lidos';
const lidos = () => { try { return new Set(JSON.parse(localStorage.getItem(LIDOS) || '[]')); } catch { return new Set(); } };
const novos = () => { const L = lidos(); return diariosLista().filter(d => !L.has(d.sid)).length; };
const novosAgora = new Set(); /* os que eram novos quando o jogador abriu: o selo "novo" fica até ele sair da página */
async function lerDiario(sid){
  const out = {publico:null, mestre:null, erro:''};
  const a = await S.db.doc('diarios/' + sid).get(); out.publico = a.exists ? a.data() : null;
  try { const b = await S.db.doc('diariosMestre/' + sid).get(); out.mestre = b.exists ? b.data() : null; } catch (err){ out.erro = (err && err.code) || 'erro'; }
  return out;
}

/* ---------- tela ---------- */
const paragrafos = t => String(t || '').split(/\n{2,}|\r?\n/).map(p => p.trim()).filter(Boolean).map(p => `<p>${h(p)}</p>`).join('');
function fatoLinha(f){
  const env = [txtNomes(f.personagens), arr(f.npcs).join(', ')].filter(Boolean).join(' · ');
  return `<li class="dr-fato-l">${f.soMestre ? '🔒 ' : ''}<span class="badge">${h(TIPOS_F[f.tipo] || 'Outro')}</span> ${h(f.texto)}${env ? `<span class="muted small"> · ${h(env)}</span>` : ''}</li>`;
}
function diarioHtml(d, m, mestre){
  const F = [...arr(d && d.fatos), ...(mestre ? arr(m && m.fatos) : [])];
  return `<div class="dr-diario">${d && d.ia ? `<p class="small muted" style="margin:0 0 4px">${(window.IA_TAG||'')} Resumo escrito com IA a partir dos eventos da sessão e revisado pelo mestre.</p>` : ''}<div class="prose">${paragrafos(d && d.resumo)}</div>
    ${F.length ? `<h4 style="margin:10px 0 4px">Fatos marcantes</h4><ul class="dr-fatos">${F.map(fatoLinha).join('')}</ul>` : ''}</div>`;
}
function rascHtml(){
  const R = S.rasc, s = S.sessoes[R.sid] || {};
  if (R.gerando) return `<div class="panel dr-rasc"><h3>Diário · ${h(s.nome || '')}</h3><div class="row" style="gap:8px"><span class="dr-girando" aria-hidden="true">⏳</span><span>A IA está escrevendo o resumo da sessão…</span></div>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-act="dr-descartar">Cancelar</button></div></div>`;
  const opcoes = v => Object.entries(TIPOS_F).map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${t}</option>`).join('');
  const fatosH = R.fatos.map((f, i) => `<div class="dr-fato">
      <div class="row" style="justify-content:space-between;gap:6px"><span class="small muted">${f.origem === 'importante' ? '⭐ da anotação importante' : f.origem === 'ia' ? 'sugerido pela IA' : 'escrito pelo mestre'}</span>
        <span class="row" style="gap:6px"><label class="small row" style="gap:4px"><input type="checkbox" data-drr="soMestre" data-i="${i}"${f.soMestre ? ' checked' : ''}> 🔒 Só mestre</label><button class="btn sm" data-act="dr-fato-tirar" data-i="${i}" aria-label="Tirar este fato">✕</button></span></div>
      <textarea id="dr-f-${i}" data-drr="texto" data-i="${i}" rows="2" aria-label="Fato ${i + 1}">${h(f.texto)}</textarea>
      <div class="dr-fato-c"><select class="btn sm" data-drr="tipo" data-i="${i}" aria-label="Tipo do fato">${opcoes(f.tipo)}</select>
        <input id="dr-fp-${i}" data-drr="personagensTxt" data-i="${i}" value="${h(f.personagensTxt || '')}" placeholder="Personagens" aria-label="Personagens do fato">
        <input id="dr-fn-${i}" data-drr="npcsTxt" data-i="${i}" value="${h(f.npcsTxt || '')}" placeholder="NPCs e lugares" aria-label="NPCs e lugares do fato"></div></div>`).join('');
  return `<div class="panel dr-rasc"><h3>Diário · ${h(s.nome || '')} <span class="badge">rascunho</span></h3>
    ${R.erro ? `<div class="notice" role="alert">${h(R.erro)}</div>` : `<p class="small muted" style="margin-top:0">${R.ia ? 'Rascunho escrito pela IA a partir dos eventos.' : ''} Revise, edite e salve. Nada vai para os jogadores antes de você salvar.</p>`}
    <label for="dr-resumo" class="small muted">Resumo da sessão (os jogadores leem)</label>
    <textarea id="dr-resumo" data-drr="resumo" rows="7" style="width:100%;margin-top:4px">${h(R.resumo)}</textarea>
    <h4 style="margin:12px 0 6px">Fatos marcantes</h4>
    <p class="small muted" style="margin-top:0">🔒 Só mestre: o fato fica fora do diário dos jogadores. Os que vêm de anotações ou segredos já começam marcados.</p>
    <div class="dr-fatos-ed">${fatosH || '<div class="small muted">Nenhum fato.</div>'}</div>
    <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm" data-act="dr-fato-add">+ Adicionar fato</button></div>
    <div id="dr-rasc-erro" class="small" style="color:var(--red);min-height:1.2em;margin-top:8px" role="alert"></div>
    <div class="row" style="gap:6px;justify-content:flex-end;flex-wrap:wrap">
      <button class="btn" data-act="dr-descartar">${R.editando ? 'Cancelar' : 'Descartar rascunho'}</button>
      ${S.ia ? `<button class="btn" data-act="dr-gerar" data-sid="${h(R.sid)}">Gerar de novo com a IA</button>` : ''}
      <button class="btn pri" data-act="dr-salvar">Salvar diário</button></div></div>`;
}
function viewJogador(){
  const L = diariosLista();
  if (!L.length) return '<div class="empty"><h2>Diário da campanha</h2><p>O diário de cada sessão aparece aqui depois que o mestre revisa e aprova o resumo.</p></div>';
  const lid = lidos(), nov = L.filter(d => !lid.has(d.sid)).map(d => d.sid);
  nov.forEach(x => novosAgora.add(x));
  if (nov.length){ try { localStorage.setItem(LIDOS, JSON.stringify([...lid, ...nov])); } catch {} setTimeout(() => M.render(), 0); } /* tira o contador da aba */
  return `<div class="stack dr" style="max-width:860px"><p class="small muted" style="margin:0">Resumo de cada sessão, revisado pelo mestre. A mais recente fica em cima.</p>${L.map(d => `<div class="panel"><h3>${h(d.nome || 'Sessão')}${d.inicio ? ` <span class="muted small">· ${dataBr(d.inicio)}</span>` : ''}${novosAgora.has(d.sid) ? ' <span class="badge gold">novo</span>' : ''}</h3>${diarioHtml(d, null, false)}</div>`).join('')}</div>`;
}
function view(){
  if (!S.db) return '<div class="empty">O diário ainda está carregando.</div>';
  if (!M.isMestre()) return viewJogador();
  const a = sessaoAtiva(), L = sessoesLista();
  const ver = S.ver && S.sessoes[S.ver] ? S.ver : (a || L[0] || {}).id || '';
  const evs = ver ? eventosDe(ver) : [], tipos = [...new Set(evs.map(e => e.tipo))];
  const lista = S.tipo ? evs.filter(e => e.tipo === S.tipo) : evs;
  const ses = a
    ? `<div class="row" style="justify-content:space-between;gap:8px"><span>🎲 <b>${h(a.nome)}</b> <span class="muted small">· começou ${dataBr(a.inicio)} às ${horaBr(a.inicio)}${a.auto ? ' · aberta sozinha com o primeiro evento' : ''}</span></span>
        <span class="row" style="gap:6px"><button class="btn sm" data-dra="abrir">🖋️ Anotar</button><button class="btn sm" data-act="dr-encerrar">Encerrar sessão</button></span></div>`
    : `<div class="row" style="justify-content:space-between;gap:8px"><span class="muted">Nenhuma sessão aberta. Se algo acontecer na mesa (uma rolagem, um item), uma sessão se abre sozinha.</span>
        <span class="row" style="gap:6px"><input id="dr-nome" value="${h(S.nomeNovo)}" maxlength="80" placeholder="Nome (opcional)" style="width:170px" aria-label="Nome da sessão"><button class="btn sm pri" data-act="dr-iniciar">Iniciar sessão</button><button class="btn sm" data-dra="abrir" title="Abre uma sessão sozinha">🖋️ Anotar</button></span></div>`;
  const sel = L.length ? `<select class="btn sm" data-drf="ver" aria-label="Sessão">${L.map(s => `<option value="${h(s.id)}"${s.id === ver ? ' selected' : ''}>${h(s.nome)}${s.fim ? (S.diarios[s.id] ? ' · com diário' : s.semDiario ? ' · não precisa de diário' : '') : ' (aberta)'}</option>`).join('')}</select>` : '';
  const selT = `<select class="btn sm" data-drf="tipo" aria-label="Tipo de evento"><option value="">Todos os tipos</option>${tipos.map(t => `<option value="${t}"${t === S.tipo ? ' selected' : ''}>${h(TIPOS[t])}</option>`).join('')}</select>`;
  const sv = S.sessoes[ver], dv = S.diarios[ver] || null, mv = S.diariosM[ver] || null;
  const diarioP = !ver || (S.rasc && S.rasc.sid === ver) ? '' : (dv || mv)
    ? `<div class="panel"><div class="row" style="justify-content:space-between;gap:8px"><h3 style="margin:0">Diário · ${h(sv ? sv.nome : '')}</h3><button class="btn sm" data-act="dr-editar" data-sid="${h(ver)}">Editar diário</button></div>${diarioHtml(dv, mv, true)}</div>`
    : sv && sv.fim && sv.semDiario ? `<div class="panel"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><span class="muted">Esta sessão foi marcada como “não precisa de diário”.</span><span class="row" style="gap:6px"><button class="btn sm" data-act="dr-dispensar" data-v="0" data-sid="${h(ver)}">Desfazer</button><button class="btn sm" data-act="dr-gerar" data-sid="${h(ver)}">Escrever mesmo assim</button></span></div></div>`
    : sv && sv.fim ? `<div class="panel"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><span class="muted">Esta sessão ainda não tem diário.</span><span class="row" style="gap:6px"><button class="btn sm" data-act="dr-dispensar" data-v="1" data-sid="${h(ver)}">Não precisa de diário</button><button class="btn sm pri" data-act="dr-gerar" data-sid="${h(ver)}">${S.ia ? 'Escrever o diário com a IA' : 'Escrever o diário'}</button></span></div></div>` : '';
  return `<div class="stack dr" style="max-width:860px">
    <div class="panel"><h3>Sessão</h3>${ses}${retomadaHtml(a)}</div>
    ${S.rasc ? rascHtml() : ''}${diarioP}
    <div class="panel"><h3>O que aconteceu</h3>
      ${L.length ? `<div class="row" style="gap:6px;margin-bottom:8px">${sel}${selT}<span class="muted small">${evs.length} ${evs.length === 1 ? 'evento' : 'eventos'}</span></div>` : ''}
      ${lista.length ? `<div class="dr-lista">${lista.slice().reverse().map(linha).join('')}</div>` : '<div class="small muted">Nenhum evento registrado.</div>'}
      <div class="small muted" style="margin-top:8px">Rolagens, itens, testes, iniciativa, salas reveladas e mudanças de ficha entram aqui sozinhos. Limpar o histórico de rolagens não apaga nada daqui. 🔒 = só os mestres veem.</div>
    </div>${apagarHtml(L)}</div>`;
}
async function encerrarEGerar(){
  const s = await encerrar(); if (!s) return null;
  return gerarRascunho(s.id);
}
document.addEventListener('click', e => {
  if (!M.abaDiario()) return;
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act, erroDe = err => '(' + ((err && err.code) || 'erro') + ')';
  if (a === 'dr-iniciar'){ const n = document.getElementById('dr-nome'); iniciar(n ? n.value : '').catch(err => M.toast('Não foi possível iniciar ' + erroDe(err) + '.')); }
  else if (a === 'dr-encerrar') encerrarEGerar().catch(err => M.toast('Não foi possível encerrar ' + erroDe(err) + '.'));
  else if (a === 'dr-gerar') gerarRascunho(t.dataset.sid);
  else if (a === 'dr-dispensar') dispensar(t.dataset.sid, t.dataset.v === '1').catch(err => M.toast('Não foi possível marcar a sessão ' + erroDe(err) + '.'));
  else if (a === 'dr-editar') editarDiario(t.dataset.sid);
  else if (a === 'dr-descartar'){ S.rasc = null; guardarRasc(); render(); }
  else if (a === 'dr-fato-add' && S.rasc){ S.rasc.fatos.push({id:novoId('f'), texto:'', tipo:'outro', personagensTxt:'', npcsTxt:'', soMestre:false, origem:'mestre', fontes:[]}); guardarRasc(); render();
    const n = document.getElementById('dr-f-' + (S.rasc.fatos.length - 1)); if (n) n.focus(); }
  else if (a === 'dr-fato-tirar' && S.rasc){ S.rasc.fatos.splice(+t.dataset.i, 1); guardarRasc(); render(); }
  else if (a === 'dr-ap'){ if (S.apSel.size){ S.apConf = true; render(); } }
  else if (a === 'dr-ap-nao'){ S.apConf = false; render(); }
  else if (a === 'dr-ap-todas'){ const v = sessoesLista().filter(s => s.fim).map(s => s.id), todas = v.every(id => S.apSel.has(id));
    S.apSel = todas ? new Set() : new Set(v); S.apConf = false; render(); }
  else if (a === 'dr-ap-sim') apagarSessoes([...S.apSel]).then(r => { if (r.feitas == null) return;
    M.toast(r.ok ? (r.feitas === 1 ? 'Sessão apagada do diário.' : r.feitas + ' sessões apagadas do diário.') : `Apaguei ${r.feitas} e não consegui apagar o resto (${r.erro}). O que ficou já não aparece na tela.`); });
  else if (a === 'dr-salvar') salvarDiario().then(r => { if (r.ok) M.toast('Diário salvo. Os jogadores já podem ler.'); else { const el = document.getElementById('dr-rasc-erro'); if (el) el.textContent = r.erro; } },
    err => { const el = document.getElementById('dr-rasc-erro'); if (el) el.textContent = 'Não foi possível salvar ' + erroDe(err) + '. O rascunho continua aqui.'; });
});
/* edição do rascunho: guarda sem redesenhar (não tira o foco de quem digita) */
const editaRasc = e => {
  const f = e.target; if (!f.dataset || !f.dataset.drr || !S.rasc) return;
  const k = f.dataset.drr, v = f.type === 'checkbox' ? f.checked : f.value;
  if (k === 'resumo') S.rasc.resumo = v; else { const x = S.rasc.fatos[+f.dataset.i]; if (x) x[k] = v; }
  guardarRasc();
};
document.addEventListener('input', editaRasc);
document.addEventListener('input', e => {
  if (e.target.id === 'dr-nome') S.nomeNovo = e.target.value;
  else if (e.target.id === 'dr-ret'){ const a = sessaoAtiva(); if (a) S.retRasc = {sid:a.id, texto:e.target.value}; }
});
/* "Apagar diários antigos": marcar sessões e lembrar se o quadro está aberto (a tela é redesenhada) */
document.addEventListener('change', e => {
  const f = e.target; if (!f.dataset || !f.dataset.drap || !M.abaDiario() || !M.isMestre()) return;
  if (f.checked) S.apSel.add(f.dataset.drap); else S.apSel.delete(f.dataset.drap); S.apConf = false; render();
});
document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && 'drapDet' in d.dataset) S.apAberto = d.open; }, true);
document.addEventListener('change', e => {
  editaRasc(e);
  const f = e.target; if (!f.dataset || !f.dataset.drf || !M.abaDiario()) return;
  if (f.dataset.drf === 'ver'){ S.ver = f.value; S.tipo = ''; }
  if (f.dataset.drf === 'tipo') S.tipo = f.value;
  render();
});

/* ---------- retomada e lembranças (Fase 4) ----------
   Retomada: quando o app do mestre abre uma sessão, prepara um texto "Na última sessão..." a partir do último diário salvo
   (só resumo e fatos PÚBLICOS, porque o texto é para ler aos jogadores). Sem IA, ou se ela falhar, usa o próprio resumo.
   Fica em diariosMestre/r-<sessão> {tipo:'retomada', sid, de, texto, ia, at, editado?} (só mestres). Sem diário anterior: nada.
   Lembranças: NPCs e lugares dos fatos salvos (inclusive só mestre). Quando o mestre os marca numa anotação ou eles aparecem
   no nome, descrição ou notas de uma sala, a Mesa mostra ao mestre os fatos ligados. */
const diarioAnterior = s => diariosLista().find(d => d.sid !== s.id && (d.inicio || 0) < (s.inicio || Date.now())) || null;
const retomadaDe = sid => S.ret[sid] || null;
function retomadaModelo(d){
  const r = String(d.resumo || '').trim();
  return 'Na última sessão... ' + (r ? r.charAt(0).toLowerCase() + r.slice(1) : 'o grupo seguiu sua jornada.');
}
async function prepararRetomada(s, forcar){
  if (!M.isMestre() || !s || !s.id) return null;
  if (!forcar && (S.ret[s.id] || S.retGerando[s.id])) return S.ret[s.id] || null;
  const d = diarioAnterior(s); if (!d) return null;
  S.retGerando[s.id] = true; if (M.abaDiario()) render();
  let texto = '', ia = false, aviso = '';
  if (S.ia){
    const F = arr(d.fatos).map(f => '- ' + f.texto + (arr(f.npcs).length ? ' (' + f.npcs.join(', ') + ')' : '')).join('\n');
    const prompt = `Você ajuda o mestre de uma campanha de RPG de mesa da 5ª edição jogada em português. Escreva o texto que ele vai ler em voz alta no começo da sessão de hoje, para lembrar os jogadores do que aconteceu.
Regras: comece com "Na última sessão..."; de 60 a 120 palavras; tom de narrador; português do Brasil; use SÓ o resumo e os fatos abaixo, sem inventar nada; termine com uma frase que puxe para a sessão de hoje. Responda só com o texto.

Sessão anterior: ${d.nome || ''}
Resumo: ${d.resumo || ''}
Fatos:
${F || '- (nenhum)'}`;
    S.ultimoPrompt = prompt;
    try { const r = await S.ia(prompt, {modelTier:'default', cache:false}); texto = String((r && r.text) || '').replace(/^["“\s]+|["”\s]+$/g, '').trim().slice(0, 2000); ia = !!texto; }
    catch (err){ aviso = 'A IA não respondeu: este é o resumo da última sessão, para você adaptar.'; }
    if (!texto && !aviso) aviso = 'A IA não mandou o texto: este é o resumo da última sessão, para você adaptar.';
  }
  if (!texto) texto = retomadaModelo(d);
  const doc = {tipo:'retomada', sid:s.id, de:d.sid, deNome:d.nome || '', texto, ia, at:Date.now(), ...(aviso ? {aviso} : {})};
  S.ret[s.id] = doc; S.retRasc = null; delete S.retGerando[s.id];
  try { await (S.dbAdm || S.db).doc('diariosMestre/r-' + s.id).set(limpo(doc)); } catch (err){ console.warn('Diário: retomada', err); }
  M.toast('📜 Retomada da última sessão pronta na aba Diário.'); render();
  return doc;
}
async function salvarRetomada(sid, texto){
  if (!M.isMestre()) return {ok:false, erro:'Só o mestre muda a retomada.'};
  const r = S.ret[sid]; if (!r) return {ok:false, erro:'Não há retomada nesta sessão.'};
  const t = String(texto || '').trim(); if (!t) return {ok:false, erro:'O texto está vazio.'};
  const doc = {...r, texto:t.slice(0, 2000), editado:Date.now()}; S.ret[sid] = doc;
  await (S.dbAdm || S.db).doc('diariosMestre/r-' + sid).set(limpo(doc));
  if (S.retRasc && S.retRasc.sid === sid && S.retRasc.texto === texto) S.retRasc = null;
  render(); return {ok:true};
}
function retomadaHtml(a){
  if (!a) return '';
  if (S.retGerando[a.id]) return `<div class="dr-ret"><span aria-hidden="true">⏳</span> Preparando o texto de retomada a partir do último diário…</div>`;
  const r = S.ret[a.id];
  if (!r) return diarioAnterior(a) ? `<div class="row" style="margin-top:10px"><button class="btn sm" data-act="dr-ret-gerar">📜 Preparar a retomada da última sessão</button></div>` : '';
  return `<div class="dr-ret"><h4 style="margin:0 0 4px">📜 Para ler no começo · <span class="muted small">a partir de ${h(r.deNome || 'a última sessão')}${r.ia ? ', escrito pela IA' : ''}${r.editado ? ', editado' : ''}</span></h4>
    ${r.aviso ? `<div class="small muted" style="margin-bottom:4px">${h(r.aviso)}</div>` : ''}
    <textarea id="dr-ret" rows="5" style="width:100%" aria-label="Texto de retomada">${h(S.retRasc && S.retRasc.sid === a.id ? S.retRasc.texto : r.texto)}</textarea>
    <div class="row" style="gap:6px;justify-content:flex-end;margin-top:6px;flex-wrap:wrap"><button class="btn sm" data-act="dr-ret-copiar">Copiar</button>${S.ia ? `<button class="btn sm" data-act="dr-ret-gerar">Gerar de novo</button>` : ''}<button class="btn sm pri" data-act="dr-ret-salvar">Salvar alterações</button></div></div>`;
}

/* nomes já registrados (NPCs e lugares dos fatos salvos) → fatos ligados */
function indiceNomes(){
  const m = new Map();
  fatos().forEach(f => arr(f.npcs).forEach(n => { const k = norm(n).replace(/[^a-z0-9]+/g, ' ').trim(); if (k.length < 3) return;
    if (!m.has(k)) m.set(k, {nome:n, fatos:[]}); const x = m.get(k); if (!x.fatos.some(y => y.id === f.id)) x.fatos.push(f); }));
  return m;
}
function lembrancas(texto, nomes){
  if (!M.isMestre()) return [];
  const t = ' ' + norm(texto).replace(/[^a-z0-9]+/g, ' ') + ' ', marcados = new Set(arr(nomes).map(n => norm(n).replace(/[^a-z0-9]+/g, ' ').trim()));
  const out = []; indiceNomes().forEach((v, k) => { if (marcados.has(k) || t.includes(' ' + k + ' ')) out.push(v); });
  return out;
}
function lembrancaHtml(L){
  if (!arr(L).length) return '';
  const nomeS = sid => (S.sessoes[sid] || S.diarios[sid] || {}).nome || 'sessão anterior';
  return `<div class="panel dr-lembra"><h3 style="margin-top:0">📚 Já visto na campanha <span class="muted small">· só você vê</span></h3>${L.map(x => `<div style="margin-top:6px"><b>${h(x.nome)}</b>
    <ul class="dr-fatos">${x.fatos.map(f => `<li class="dr-fato-l">${f.soMestre ? '🔒 ' : ''}${h(f.texto)} <span class="muted small">· ${h(nomeS(f.sid))}</span></li>`).join('')}</ul></div>`).join('')}</div>`;
}
/* cartão flutuante depois de uma anotação que marca alguém já conhecido */
function mostrarLembranca(L){
  let el = document.getElementById('dr-lembra');
  if (!L || !L.length || !M.isMestre()){ if (el) el.remove(); S.lembra = []; return; }
  S.lembra = L;
  if (!el){ el = document.createElement('div'); el.id = 'dr-lembra'; document.body.appendChild(el); }
  el.innerHTML = `<div class="dr-lembra-card">${lembrancaHtml(L)}<button class="btn sm dr-lembra-x" data-dra="lembra-fechar" aria-label="Fechar lembranças">✕</button></div>`;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-dra="lembra-fechar"]'); if (t) mostrarLembranca(null);
  if (!M.abaDiario()) return;
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = sessaoAtiva(); if (!a) return;
  if (b.dataset.act === 'dr-ret-salvar') salvarRetomada(a.id, (document.getElementById('dr-ret') || {}).value).then(r => M.toast(r.ok ? 'Retomada salva.' : r.erro));
  else if (b.dataset.act === 'dr-ret-gerar') prepararRetomada(a, true);
  else if (b.dataset.act === 'dr-ret-copiar'){ const v = (document.getElementById('dr-ret') || {}).value || '';
    Promise.resolve(navigator.clipboard && navigator.clipboard.writeText(v)).then(() => M.toast('Texto copiado.'), () => M.toast('Não deu para copiar: selecione o texto e copie.')); }
});

/* ---------- banco ---------- */
const mapa = sn => { const m = {}; sn.docs.forEach(d => { if (d.exists) m[d.id] = limpo(d.data()); }); return m; };
function papel(){
  if (!S.db || S.subM || !M.podeMestrar()) return;
  S.subM = true;
  const db = S.dbAdm;
  db.collection('eventosArq').onSnapshot(sn => { const m = mapa(sn); for (const [k, v] of Object.entries(S.arq)) if (!m[k]) m[k] = v; else m[k] = {ev:{...obj(v.ev), ...obj(m[k].ev)}};
    S.arq = m; limparApagadas(); S.leuArq = true; absorver(); if (M.abaDiario()) render(); }, falhouLeitura('diário (arquivo de eventos)'));
  db.collection('eventosMestre').onSnapshot(sn => { const m = mapa(sn); for (const [k, v] of Object.entries(S.sec)) m[k] = {ev:{...obj(v.ev), ...obj(m[k] && m[k].ev)}};
    S.sec = m; limparApagadas(); if (M.abaDiario()) render(); }, falhouLeitura('diário (segredos)'));
  db.collection('diariosMestre').onSnapshot(sn => { const m = mapa(sn), d = {}, r = {};
    Object.entries(m).forEach(([k, v]) => { if (k.startsWith('r-')) r[k.slice(2)] = v; else d[k] = v; });
    S.diariosM = {...S.diariosM, ...d}; S.ret = {...r, ...S.ret}; limparApagadas(); if (M.abaDiario()) render(); }, falhouLeitura('diário (só mestre)'));
  db.collection('eventos').onSnapshot(sn => { S.buf = mapa(sn); S.leuBuf = true; absorver(); if (M.abaDiario()) render(); }, falhouLeitura('diário (eventos)'));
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
.dr-fato{display:flex;flex-direction:column;gap:6px;padding:10px;border:1px solid var(--line,#382e25);border-radius:8px;margin-bottom:8px}
.dr-fato textarea,.dr-rasc textarea{width:100%}
.dr-fato-c{display:grid;grid-template-columns:auto minmax(0,1fr) minmax(0,1fr);gap:6px}
@media (max-width:600px){.dr-fato-c{grid-template-columns:minmax(0,1fr)}}
.dr-fatos{margin:0;padding-left:18px}.dr-fato-l{margin:4px 0}
.dr-ret{margin-top:12px;padding:10px;border:1px solid var(--gold,#d1a84e);border-radius:8px}
#dr-lembra .dr-lembra-card{position:fixed;right:16px;bottom:76px;z-index:45;width:min(380px,calc(100vw - 32px));max-height:50vh;overflow:auto;box-shadow:0 6px 20px rgba(0,0,0,.5)}
@media (max-width:720px){#dr-lembra .dr-lembra-card{bottom:144px}}
.dr-lembra-x{position:absolute;top:8px;right:8px}
.dr-chip{display:inline-flex;gap:4px;align-items:center;padding:4px 10px;border:1px solid var(--line2,#4b3e32);border-radius:99px;font-size:14px;cursor:pointer}
.dr-ap-p summary{cursor:pointer}.dr-ap-lista{display:flex;flex-direction:column;gap:4px;max-height:40vh;overflow:auto}
.dr-ap{display:flex;gap:8px;align-items:flex-start;padding:6px 4px;border-bottom:1px solid var(--line,rgba(127,127,127,.2));cursor:pointer}.dr-ap input{width:auto;margin:3px 0 0}
.dr-ap-conf{display:flex;flex-direction:column;gap:6px;margin-top:8px;padding:8px 10px;border:1px solid var(--red,#c0504d);border-radius:8px}`;
  document.head.appendChild(st);
}
function start(db){
  estilo();
  if (!db){ S.demo = true; db = bancoDemo(false); S.dbAdm = bancoDemo(true); } else S.dbAdm = db;
  S.db = db;
  S.db.collection('sessoes').onSnapshot(sn => { const m = mapa(sn); S.marcas = arr(m._rolagens && m._rolagens.marcas);
    S.apagadas = new Map(arr(m._apagadas && m._apagadas.lista).filter(x => x && x.id).map(x => [x.id, x])); /* lápide do "Apagar diários antigos" */
    Object.keys(m).forEach(k => { if (k[0] === '_') delete m[k]; }); /* _rolagens, _musica (mesa-musica.js), _apagadas: não são sessões */
    for (const [k, v] of Object.entries(S.sessoes)) if (!m[k] || (v.fim && !m[k].fim)) m[k] = v;
    S.sessoes = m; limparApagadas(); S.leuSes = true; absorver(); render(); }, () => { S.leuSes = true; });
  S.db.collection('diarios').onSnapshot(sn => { S.diarios = {...S.diarios, ...mapa(sn)}; limparApagadas(); render(); }, falhouLeitura('diários'));
  lerRasc();
  if (window.claude && typeof window.claude.use === 'function')
    Promise.resolve(window.claude.use('sample')).then(x => { S.ia = typeof x === 'function' ? x : null; if (M.abaDiario()) render(); }, () => {});
  papel();
}
return {novos, view, start, apagarSessoes, apagadas:() => [...S.apagadas.keys()], papel, sync, dispensar, semDiario, sessoesLidas:() => !!S.leuSes, prepararRetomada, retomada:retomadaDe, salvarRetomada, lembrancas, lembrancaHtml, gerarRascunho, salvarDiario, editarDiario, encerrarEGerar, fatos, diarios:diariosLista, temDiario, lerDiario, rascunho:() => S.rasc, TIPOS_F, anotar, editarNota, apagarNota, NOTA_MAX, publicar, eventosDe, lerSessao, sessaoAtiva, sessoes:sessoesLista, iniciar, encerrar, marcas, esconder, TIPOS,
  teste:{db:() => S.db, ia:fn => { S.ia = fn; }, prompt:() => S.ultimoPrompt}};
};
