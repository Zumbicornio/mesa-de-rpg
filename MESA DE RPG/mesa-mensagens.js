/* ================= MENSAGENS SECRETAS E PISTAS (spec DOCUMENTOS/concorrentes-lote2.md, itens 9 e 4)
   window.MESA_MSG(M) devolve {botao, start, teste}. Botão ✉️ no topo (com o número de não lidas) e uma janela por cima (#msg), como a do Compêndio.
   Banco:
   - mensagens/<pessoa> (read admin + {self} read interact; write admin + {self} write interact): a conversa entre um jogador e os mestres
     {j:{<id>:{txt, at}}, m:{<id>:{txt, at, por, pista?, apagada?}}, lidoJ, lidoM, limpo}
     O jogador grava j.<id> e lidoJ; os mestres gravam m.<id> e lidoM, sempre com update (mescla), para uma ponta não apagar a outra.
     m.<id>.pista = {titulo, txt, img} é uma pista mostrada só a esse jogador. "Apagar a conversa" (mestre) regrava o documento.
   - pistas/<id> (read view, write admin): pista para todos {titulo, txt, img, por, at, mostrada}. "Mostrar de novo" muda mostrada.
   img = {asset} (arquivo do assets; src /_blob/<id>) ou {url} (demonstração: dataURL pequeno).
   A pista que chega há menos de 15 min, e que a pessoa ainda não viu neste aparelho, abre sozinha na tela. Vistas: localStorage 'mesa-pistas-vistas:<pessoa>'.
   Demonstração: localStorage 'mesa-msg-demo' = {mensagens:{<pessoa>:doc}, pistas:{<id>:doc}}; o evento storage liga as abas.
   Segredo: um jogador da organização não lê a conversa de outro. Convidado de fora entra como Editor e conseguiria, com as ferramentas do navegador
   (como já acontece com as masmorras).
   M = {h, mestre, myId, jogadores() -> [{id, nome}], nomeDe(id), toast, renderChrome, falhou(onde, e), diario(titulo, quem|null)} ================= */
window.MESA_MSG = function(M){
'use strict';
const h = M.h, DEMO = 'mesa-msg-demo', MAX_TXT = 1000, RECENTE = 15*60e3, DIA = 864e5;
const E = {db:null, assets:null, aberto:false, aba:'msg', conv:'', docs:{}, pistas:{}, rasc:{}, pf:null, ver:null, vistas:new Set(), vistasK:'',
  unsub:[], papelK:'', enviando:false, erro:'', limpar:'', apagarP:'', html:'', ultN:null, temDocs:false, fioK:''};
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const novoId = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const imgSrc = i => { i = obj(i); return typeof i.asset === 'string' && i.asset ? '/_blob/' + i.asset : typeof i.url === 'string' && i.url.startsWith('data:image/') ? i.url : ''; };
const quando = t => { if (!t) return ''; const d = new Date(t), hj = new Date().toDateString() === d.toDateString();
  return (hj ? '' : d.toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'}) + ' ') + d.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}); };
const eu = () => M.myId() || '';

/* ---------- pistas já vistas neste aparelho, por pessoa ---------- */
function vistas(){
  const k = 'mesa-pistas-vistas:' + eu(); if (k === E.vistasK) return E.vistas;
  E.vistasK = k; try { E.vistas = new Set(JSON.parse(localStorage.getItem(k) || '[]')); } catch { E.vistas = new Set(); } return E.vistas;
}
function marcarVista(p){ vistas().add(p.id + '@' + p.quando); try { localStorage.setItem(E.vistasK, JSON.stringify([...E.vistas].slice(-300))); } catch {} }

/* ---------- banco e demonstração ---------- */
function demo(){ try { return obj(JSON.parse(localStorage.getItem(DEMO) || '{}')); } catch { return {}; } }
function demoGravar(o){ try { localStorage.setItem(DEMO, JSON.stringify(o)); } catch (e){ M.toast('A demonstração não conseguiu guardar (falta espaço no navegador).'); } }
function mesclar(a, b){ const o = {...obj(a)}; Object.entries(b).forEach(([k, v]) => { o[k] = v && typeof v === 'object' && !Array.isArray(v) ? mesclar(o[k], v) : v; }); return o; }
function lerDemo(){ const d = demo(), ms = obj(d.mensagens); E.docs = M.mestre() ? ms : (ms[eu()] ? {[eu()]:ms[eu()]} : {}); E.pistas = obj(d.pistas); E.temDocs = true; }
/* muda de papel (Ver como) ou de pessoa: liga de novo as leituras */
function ligar(){
  const k = (E.db ? 'db' : 'demo') + '|' + (M.mestre() ? 'm' : 'j') + '|' + eu();
  if (k === E.papelK) return; E.papelK = k;
  E.unsub.forEach(u => { try { u(); } catch {} }); E.unsub = [];
  E.docs = {}; E.temDocs = false; E.ultN = null; E.conv = ''; E.aberto = false; E.ver = null; E.pf = null; E.erro = ''; E.aba = 'msg';
  if (!E.db){ lerDemo(); setTimeout(chegou); return; }
  const me = eu(), lido = sn => { const m = {}; sn.docs.forEach(x => { if (x.exists) m[x.id] = x.data(); }); return m; };
  if (M.mestre()) E.unsub.push(E.db.collection('mensagens').onSnapshot(sn => { E.docs = lido(sn); E.temDocs = true; chegou(); }, e => M.falhou('mensagens', e)));
  else if (me) E.unsub.push(E.db.doc('mensagens/' + me).onSnapshot(sn => { E.docs = sn.exists ? {[me]:sn.data()} : {}; E.temDocs = true; chegou(); }, e => M.falhou('mensagens', e)));
  E.unsub.push(E.db.collection('pistas').onSnapshot(sn => { E.pistas = lido(sn); chegou(); }, e => M.falhou('pistas', e)));
}
window.addEventListener('storage', ev => { if (!E.db && ev.key === DEMO){ lerDemo(); chegou(); } });
async function upd(pessoa, patch){
  if (!pessoa) throw new Error('sem destinatário');
  if (!E.db){ const d = demo(); d.mensagens = obj(d.mensagens); d.mensagens[pessoa] = mesclar(d.mensagens[pessoa], patch); demoGravar(d); lerDemo(); setTimeout(chegou); return; }
  const ref = E.db.doc('mensagens/' + pessoa);
  try { await ref.update(patch); } catch (e){ const sn = await ref.get().catch(() => null); if (sn && sn.exists) throw e; await ref.set(patch); }
}
async function gravarPista(id, doc){
  if (E.db){ await E.db.collection('pistas').doc(id).set(doc); return; }
  const d = demo(); d.pistas = {...obj(d.pistas), [id]:doc}; demoGravar(d); lerDemo(); setTimeout(chegou);
}
async function apagarPistaDoc(id){
  if (E.db){ await E.db.collection('pistas').doc(id).delete(); return; }
  const d = demo(); d.pistas = {...obj(d.pistas)}; delete d.pistas[id]; demoGravar(d); lerDemo(); setTimeout(chegou);
}

/* ---------- leitura ---------- */
function msgsDe(pessoa){
  const d = obj(E.docs[pessoa]), lim = +d.limpo || 0;
  const L = [...Object.entries(obj(d.j)).map(([id, x]) => ({...obj(x), id, de:'j'})), ...Object.entries(obj(d.m)).map(([id, x]) => ({...obj(x), id, de:'m'}))];
  return L.filter(x => (+x.at || 0) > lim && !x.apagada && (x.txt || x.pista)).sort((a, b) => (a.at || 0) - (b.at || 0));
}
const doOutro = x => M.mestre() ? x.de === 'j' : x.de === 'm';
const lidoDe = p => +(M.mestre() ? obj(E.docs[p]).lidoM : obj(E.docs[p]).lidoJ) || 0;
const naoLidasDe = p => msgsDe(p).filter(x => doOutro(x) && !x.pista && (x.at || 0) > lidoDe(p)).length;
const naoLidas = () => M.mestre() ? Object.keys(E.docs).reduce((s, p) => s + naoLidasDe(p), 0) : (eu() ? naoLidasDe(eu()) : 0);
/* pistas que a pessoa recebeu (todas para o mestre): públicas + as só para alguns (juntadas pelo id) */
function pistasTodas(){
  const out = [];
  Object.entries(E.pistas).forEach(([id, p]) => { p = obj(p); if (!p.titulo && !p.txt && !imgSrc(p.img)) return;
    out.push({id, titulo:String(p.titulo || ''), txt:String(p.txt || ''), img:p.img || null, at:+p.at || 0, quando:+p.mostrada || +p.at || 0, por:p.por || '', para:null}); });
  const priv = {};
  Object.entries(E.docs).forEach(([pessoa, d]) => { d = obj(d); const lim = +d.limpo || 0;
    Object.entries(obj(d.m)).forEach(([id, x]) => { x = obj(x); if (!x.pista || x.apagada || (+x.at || 0) <= lim) return; const p = obj(x.pista);
      const k = priv[id] || (priv[id] = {id, titulo:String(p.titulo || ''), txt:String(p.txt || ''), img:p.img || null, at:+x.at || 0, quando:+x.at || 0, por:x.por || '', para:[]});
      k.quando = Math.max(k.quando, +x.at || 0); k.para.push(pessoa); }); });
  return [...out, ...Object.values(priv)].sort((a, b) => b.quando - a.quando);
}
const naoVista = p => !vistas().has(p.id + '@' + p.quando) && p.por !== eu();
const pistasNovas = () => pistasTodas().filter(p => naoVista(p) && Date.now() - p.quando < DIA).length;
const pistaNova = () => pistasTodas().find(p => naoVista(p) && Date.now() - p.quando < RECENTE) || null;

/* ---------- o que chega ---------- */
function chegou(){
  if (E.temDocs){ const n = naoLidas();
    if (E.ultN != null && n > E.ultN && !(E.aberto && E.aba === 'msg')) M.toast(M.mestre() ? '✉️ Mensagem nova de um jogador.' : '✉️ Mensagem nova do mestre.');
    E.ultN = n; }
  if (!E.ver){ const p = pistaNova(); if (p) E.ver = p; }
  else { const p = pistasTodas().find(x => x.id === E.ver.id); if (p) E.ver = p; }
  marcarLido(); desenhar(); M.renderChrome();
}
function marcarLido(){
  if (!E.aberto || E.aba !== 'msg') return;
  const p = M.mestre() ? E.conv : eu(); if (!p) return;
  const outros = msgsDe(p).filter(doOutro), ult = Math.max(0, ...outros.map(x => +x.at || 0));
  if (!ult || ult <= lidoDe(p)) return;
  upd(p, {[M.mestre() ? 'lidoM' : 'lidoJ']:ult}).catch(e => M.falhou('marcar mensagens lidas', e));
}

/* ---------- ações ---------- */
async function enviar(){
  const p = M.mestre() ? E.conv : eu(), txt = String(E.rasc[p] || '').trim().slice(0, MAX_TXT); if (!p || !txt || E.enviando) return;
  E.enviando = true; desenhar();
  const id = novoId(), at = Date.now();
  try { await upd(p, M.mestre() ? {m:{[id]:{txt, at, por:eu()}}, lidoM:at} : {j:{[id]:{txt, at}}, lidoJ:at}); E.rasc[p] = ''; }
  catch (e){ M.toast('Não foi possível enviar (' + (e && (e.code || e.message) || 'erro') + ').'); }
  E.enviando = false; desenhar(); M.renderChrome();
  const t = document.getElementById('msg-txt'); if (t) t.focus();
}
async function reduzir(blob, max){
  const bmp = await createImageBitmap(blob), k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); if (bmp.close) bmp.close();
  let b = await new Promise(r => c.toBlob(r, 'image/webp', .85)); if (!b || b.type !== 'image/webp') b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
  return b;
}
const dataUrl = b => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = rej; f.readAsDataURL(b); });
async function lerImg(f){
  if (!E.pf) return;
  if (!f || !/^image\//.test(f.type || '')){ M.toast('Escolha um arquivo de imagem.'); return; }
  E.pf.lendo = true; E.erro = ''; desenhar();
  try {
    /* demonstração: imagem pequena vai como está (o localStorage é curto); grande é reduzida */
    const b = !E.db && f.size <= 300e3 ? f : await reduzir(f, E.db ? 1600 : 700);
    if (E.pf.prev) try { URL.revokeObjectURL(E.pf.prev); } catch {}
    E.pf.blob = b; E.pf.prev = URL.createObjectURL(b);
  } catch (e){ M.toast('Não foi possível ler a imagem.'); M.falhou('ler a imagem da pista', e); }
  if (E.pf) E.pf.lendo = false; desenhar();
}
function fecharForm(){ if (E.pf && E.pf.prev) try { URL.revokeObjectURL(E.pf.prev); } catch {} E.pf = null; E.erro = ''; }
async function mostrarPista(){
  const f = E.pf; if (!f || E.enviando) return;
  const titulo = String(f.titulo || '').trim().slice(0, 80), txt = String(f.txt || '').trim().slice(0, 2000);
  const quem = f.para === 'alguns' ? [...f.quem] : null;
  if (!titulo && !txt && !f.blob){ E.erro = 'Escreva um título ou um texto, ou escolha uma imagem.'; desenhar(); return; }
  if (quem && !quem.length){ E.erro = 'Escolha para quem vai a pista.'; desenhar(); return; }
  E.enviando = true; E.erro = ''; desenhar();
  try {
    let img = null;
    if (f.blob){ if (E.db){ if (!E.assets) throw {code:'sem_envio'}; const r = await E.assets.upload(f.blob, {type:f.blob.type}); img = {asset:r.id}; } else img = {url:await dataUrl(f.blob)}; }
    const id = novoId(), at = Date.now(), base = {titulo, txt, ...(img ? {img} : {})};
    if (!quem) await gravarPista(id, {...base, por:eu(), at, mostrada:at});
    else for (const p of quem) await upd(p, {m:{[id]:{txt:'', at, por:eu(), pista:base}}});
    try { M.diario(titulo || 'Pista sem título', quem); } catch (e){ M.falhou('pista no diário', e); }
    M.toast(quem ? 'Pista mostrada a ' + quem.map(M.nomeDe).join(', ') + '.' : 'Pista mostrada a todos.');
    fecharForm(); E.aba = 'pistas';
  } catch (e){ E.erro = e && e.code === 'sem_envio' ? 'Este aparelho não pode enviar imagens (só quem edita o QG envia arquivos). Mande sem imagem ou use outro aparelho.' : 'Não foi possível mostrar a pista (' + (e && (e.code || e.message) || 'erro') + ').'; }
  E.enviando = false; desenhar();
}
async function deNovo(id){
  const p = pistasTodas().find(x => x.id === id); if (!p) return; const at = Date.now();
  try { if (!p.para) await gravarPista(id, {...obj(E.pistas[id]), mostrada:at}); else for (const pessoa of p.para) await upd(pessoa, {m:{[id]:{at}}});
    M.toast('Pista mostrada de novo.'); } catch (e){ M.toast('Não foi possível (' + (e && (e.code || e.message) || 'erro') + ').'); }
  desenhar();
}
async function apagarPista(id){
  const p = pistasTodas().find(x => x.id === id); if (!p) return;
  try { if (!p.para) await apagarPistaDoc(id); else for (const pessoa of p.para) await upd(pessoa, {m:{[id]:{apagada:true}}});
    const a = obj(p.img).asset; if (a && E.assets && E.assets.delete) E.assets.delete(a).catch(e => M.falhou('apagar imagem da pista', e));
    M.toast('Pista apagada.'); } catch (e){ M.toast('Não foi possível apagar (' + (e && (e.code || e.message) || 'erro') + ').'); }
  E.apagarP = ''; desenhar();
}
async function apagarConversa(p){
  const d = obj(E.docs[p]), at = Date.now(), novo = {limpo:at, lidoM:at, lidoJ:+d.lidoJ || 0};
  try { if (E.db) await E.db.doc('mensagens/' + p).set(novo); else { const x = demo(); x.mensagens = {...obj(x.mensagens), [p]:novo}; demoGravar(x); lerDemo(); setTimeout(chegou); }
    M.toast('Conversa apagada.'); } catch (e){ M.toast('Não foi possível apagar (' + (e && (e.code || e.message) || 'erro') + ').'); }
  E.limpar = ''; desenhar();
}

/* ---------- tela ---------- */
function botao(){
  ligar();
  const n = naoLidas() + pistasNovas();
  return `<button class="btn sm msg-bt" data-msg="abrir" aria-label="Mensagens e pistas${n ? ': ' + n + ' novas' : ''}" title="Mensagens secretas e pistas">✉️${n ? `<span class="count">${n}</span>` : ''}</button>`;
}
function pistaCartao(p, mestre){
  const s = imgSrc(p.img), para = p.para ? p.para.map(M.nomeDe).join(', ') : 'todos';
  return `<li class="msg-pc"><button class="msg-pc-ab" data-msg="ver" data-id="${h(p.id)}">${s ? `<img src="${h(s)}" alt="">` : '<span class="msg-pc-ic" aria-hidden="true">📜</span>'}
    <span><b>${h(p.titulo || 'Pista')}</b><span class="muted small">${quando(p.quando)}${mestre ? ' · para ' + h(para) : p.para ? ' · só para você' : ''}</span>${p.txt ? `<span class="small msg-pc-t">${h(p.txt.slice(0, 120))}${p.txt.length > 120 ? '…' : ''}</span>` : ''}</span></button>
    ${mestre ? `<span class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm" data-msg="de-novo" data-id="${h(p.id)}">Mostrar de novo</button>${E.apagarP === p.id
      ? `<span class="small">Apagar?</span><button class="btn sm bad" data-msg="apagar-p" data-id="${h(p.id)}" data-ok="1">Sim</button><button class="btn sm" data-msg="apagar-p-nao">Não</button>`
      : `<button class="btn sm" data-msg="apagar-p" data-id="${h(p.id)}">Apagar</button>`}</span>` : ''}</li>`;
}
function fio(p){
  const L = msgsDe(p);
  if (!L.length) return `<p class="muted small msg-vazio">${M.mestre() ? 'Nenhuma mensagem ainda. Escreva a primeira.' : 'Nenhuma mensagem ainda. O que você escrever aqui só o mestre lê.'}</p>`;
  return `<ol class="msg-fio" id="msg-fio">${L.map(x => { const meu = !doOutro(x), quem = x.de === 'm' ? 'Mestre' : M.mestre() ? M.nomeDe(p) : 'Você';
    const pc = x.pista ? pistasTodas().find(q => q.id === x.id) : null;
    return `<li class="msg-b ${meu ? 'eu' : 'ele'}"><span class="msg-q">${h(quem)} · ${quando(x.at)}</span>${pc ? `<button class="msg-b-p" data-msg="ver" data-id="${h(pc.id)}">📜 Pista: <b>${h(pc.titulo || 'sem título')}</b></button>` : `<span class="msg-t">${h(x.txt)}</span>`}</li>`; }).join('')}</ol>`;
}
function escrever(p){
  return `<div class="msg-esc"><textarea id="msg-txt" rows="2" maxlength="${MAX_TXT}" placeholder="${M.mestre() ? 'Escreva para ' + h(M.nomeDe(p)) + '…' : 'Escreva ao mestre…'}" aria-label="Mensagem">${h(E.rasc[p] || '')}</textarea>
    <button class="btn pri" data-msg="enviar" ${E.enviando ? 'disabled' : ''}>${E.enviando ? 'Enviando…' : 'Enviar'}</button></div><p class="muted small msg-dica" style="margin:0">Enter envia · Shift+Enter pula linha</p>`;
}
function corpoMsg(){
  if (!M.mestre()) return `<p class="small msg-av">🔒 Só você e o mestre veem esta conversa.</p>${fio(eu())}${escrever(eu())}`;
  if (E.conv){ const p = E.conv;
    return `<div class="row between" style="gap:6px;flex-wrap:wrap"><button class="btn sm" data-msg="conv" data-p="">← Todos</button><b>${h(M.nomeDe(p))}</b>${E.limpar === p
      ? `<span class="row small" style="gap:6px">Apagar a conversa e as pistas só deste jogador? <button class="btn sm bad" data-msg="limpar" data-ok="1">Sim</button><button class="btn sm" data-msg="limpar-nao">Não</button></span>`
      : `<button class="btn sm" data-msg="limpar">Apagar conversa</button>`}</div>${fio(p)}${escrever(p)}`; }
  const ids = [...new Set([...M.jogadores().map(j => j.id), ...Object.keys(E.docs)])].filter(Boolean);
  if (!ids.length) return '<p class="muted">Nenhum jogador no grupo ainda.</p>';
  const ult = p => { const L = msgsDe(p); return L[L.length - 1] || null; };
  ids.sort((a, b) => ((ult(b) || {}).at || 0) - ((ult(a) || {}).at || 0) || M.nomeDe(a).localeCompare(M.nomeDe(b), 'pt'));
  return `<p class="small msg-av">🔒 Cada jogador só vê a conversa dele com o mestre.</p><ul class="plain msg-lista">${ids.map(p => { const u = ult(p), n = naoLidasDe(p);
    return `<li><button class="msg-pess${n ? ' nova' : ''}" data-msg="conv" data-p="${h(p)}"><b>${h(M.nomeDe(p))}</b>${n ? `<span class="count">${n}</span>` : ''}<span class="muted small">${u ? (u.de === 'm' ? 'Você: ' : '') + h(u.pista ? '📜 pista' : String(u.txt).slice(0, 70)) + ' · ' + quando(u.at) : 'sem mensagens'}</span></button></li>`; }).join('')}</ul>`;
}
function form(){
  const f = E.pf, J = M.jogadores();
  return `<div class="msg-form" data-msg-form>
    <label class="msg-lbl">Título<input id="pf-titulo" maxlength="80" value="${h(f.titulo)}" placeholder="Ex.: Carta do capitão"></label>
    <label class="msg-lbl">Texto (opcional)<textarea id="pf-txt" rows="3" maxlength="2000" placeholder="O que está escrito, o que eles percebem…">${h(f.txt)}</textarea></label>
    <div class="msg-lbl">Imagem (opcional)
      <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><label class="btn sm">${f.blob ? 'Trocar imagem' : 'Escolher imagem'}<input id="pf-img" type="file" accept="image/*" hidden></label>
        ${f.blob ? '<button class="btn sm" data-msg="pf-sem-img">Tirar imagem</button>' : ''}<span class="muted small">${f.lendo ? 'Lendo…' : 'ou cole com Ctrl+V'}</span></div>
      ${f.prev ? `<img class="msg-prev" src="${h(f.prev)}" alt="Imagem escolhida">` : ''}${M.avisoApp || ''}</div>
    <div class="msg-lbl">Para quem
      <label class="row" style="gap:6px"><input type="radio" name="pf-para" value="todos" ${f.para !== 'alguns' ? 'checked' : ''}> Todos da mesa</label>
      <label class="row" style="gap:6px"><input type="radio" name="pf-para" value="alguns" ${f.para === 'alguns' ? 'checked' : ''}> Só alguns jogadores</label>
      ${f.para === 'alguns' ? (J.length ? `<div class="msg-quem">${J.map(j => `<label class="row" style="gap:6px"><input type="checkbox" data-pf-quem="${h(j.id)}" ${f.quem.has(j.id) ? 'checked' : ''}> ${h(j.nome)}</label>`).join('')}</div>` : '<span class="muted small">Nenhum jogador no grupo.</span>') : ''}</div>
    ${E.erro ? `<p class="small msg-erro">${h(E.erro)}</p>` : ''}
    <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn pri" data-msg="pf-mostrar" ${E.enviando || f.lendo ? 'disabled' : ''}>${E.enviando ? 'Mostrando…' : '📜 Mostrar agora'}</button><button class="btn" data-msg="pf-cancelar">Cancelar</button></div></div>`;
}
function corpoPistas(){
  const L = pistasTodas(), m = M.mestre();
  if (!m) return L.length ? `<ul class="plain msg-pistas">${L.map(p => pistaCartao(p, false)).join('')}</ul>` : '<p class="muted">O mestre ainda não mostrou nenhuma pista.</p>';
  return `${E.pf ? form() : '<button class="btn pri" data-msg="pf-nova">+ Mostrar uma pista</button><p class="muted small" style="margin:4px 0 0">Uma carta, um mapa, o retrato de um NPC: abre na tela dos jogadores e fica guardada aqui.</p>'}
    ${L.length ? `<h4 style="margin:10px 0 4px">Pistas mostradas</h4><ul class="plain msg-pistas">${L.map(p => pistaCartao(p, true)).join('')}</ul>` : ''}`;
}
function verHtml(){
  const p = E.ver, s = imgSrc(p.img);
  return `<div class="msg-bg" data-msg="ver-fechar"></div><div class="msg-box msg-ver" role="dialog" aria-modal="true" aria-labelledby="msg-ver-t">
    <div class="row between" style="gap:8px"><h3 id="msg-ver-t" style="margin:0">📜 ${h(p.titulo || 'Pista')}</h3><button class="btn sm" data-msg="ver-fechar">Fechar</button></div>
    <div class="msg-ver-c">${s ? `<img src="${h(s)}" alt="${h(p.titulo || 'Imagem da pista')}">` : ''}${p.txt ? `<p class="msg-ver-t">${h(p.txt)}</p>` : ''}</div>
    <p class="muted small" style="margin:0">Mostrada pelo mestre · ${quando(p.quando)}${p.para && !M.mestre() ? ' · só para você' : ''} · Fica guardada em ✉️ › Pistas.</p></div>`;
}
function html(){
  if (E.ver) return verHtml();
  if (!E.aberto) return '';
  const nP = pistasNovas(), nM = naoLidas();
  return `<div class="msg-bg" data-msg="fechar"></div><div class="msg-box" role="dialog" aria-modal="true" aria-label="Mensagens e pistas">
    <div class="row between" style="gap:8px"><div class="msg-abas" role="tablist">
      <button role="tab" aria-selected="${E.aba === 'msg'}" class="${E.aba === 'msg' ? 'on' : ''}" data-msg="aba" data-a="msg">✉️ Mensagens${nM ? ` <span class="count">${nM}</span>` : ''}</button>
      <button role="tab" aria-selected="${E.aba === 'pistas'}" class="${E.aba === 'pistas' ? 'on' : ''}" data-msg="aba" data-a="pistas">📜 Pistas${nP ? ` <span class="count">${nP}</span>` : ''}</button></div>
      <button class="btn sm" data-msg="fechar" aria-label="Fechar">✕</button></div>
    <div class="msg-corpo">${E.aba === 'msg' ? corpoMsg() : corpoPistas()}</div></div>`;
}
function desenhar(){
  const el = document.getElementById('msg'); if (!el) return;
  const novo = html();
  if (!novo){ if (el.innerHTML) el.innerHTML = ''; el.hidden = true; E.html = ''; return; }
  if (novo === E.html) return;
  const a = document.activeElement, foco = a && el.contains(a) ? a.id : null, cur = foco && 'selectionStart' in a ? a.selectionStart : null;
  el.hidden = false; el.innerHTML = novo; E.html = novo;
  const fk = E.aba + '|' + E.conv + '|' + (document.getElementById('msg-fio') ? document.getElementById('msg-fio').children.length : 0);
  const f = document.getElementById('msg-fio'); if (f && fk !== E.fioK) f.scrollTop = f.scrollHeight; E.fioK = fk;
  if (foco){ const x = document.getElementById(foco); if (x){ x.focus(); if (cur != null && x.setSelectionRange) try { x.setSelectionRange(cur, cur); } catch {} } }
}
/* abre na aba do que é novo: mensagem não lida > pista não vista > a última aberta */
function abrir(aba){ E.aberto = true; E.aba = aba || (naoLidas() ? 'msg' : pistasNovas() ? 'pistas' : E.aba); marcarLido(); desenhar(); M.renderChrome(); const t = document.getElementById('msg-txt'); if (t && E.aba === 'msg') t.focus(); }
function fechar(){ E.aberto = false; E.limpar = ''; E.apagarP = ''; desenhar(); M.renderChrome(); }
function fecharVer(){ if (E.ver){ marcarVista(E.ver); E.ver = null; } const p = pistaNova(); if (p) E.ver = p; desenhar(); M.renderChrome(); }

async function acao(a, t){
  if (a !== 'apagar-p') E.apagarP = ''; if (a !== 'limpar') E.limpar = '';
  if (a === 'abrir'){ E.aberto ? fechar() : abrir(); return; }
  if (a === 'fechar'){ fechar(); return; }
  if (a === 'aba'){ E.aba = t.dataset.a === 'pistas' ? 'pistas' : 'msg'; marcarLido(); desenhar(); M.renderChrome(); return; }
  if (a === 'conv'){ E.conv = t.dataset.p || ''; marcarLido(); desenhar(); M.renderChrome(); const x = document.getElementById('msg-txt'); if (x) x.focus(); return; }
  if (a === 'enviar'){ await enviar(); return; }
  if (a === 'limpar'){ if (!t.dataset.ok){ E.limpar = E.conv; desenhar(); return; } await apagarConversa(E.conv); return; }
  if (a === 'limpar-nao'){ desenhar(); return; }
  if (a === 'ver'){ const p = pistasTodas().find(x => x.id === t.dataset.id); if (p){ E.ver = p; desenhar(); } return; }
  if (a === 'ver-fechar'){ fecharVer(); return; }
  if (!M.mestre()) return;
  if (a === 'pf-nova'){ E.pf = {titulo:'', txt:'', para:'todos', quem:new Set(), blob:null, prev:'', lendo:false}; E.erro = ''; desenhar(); const x = document.getElementById('pf-titulo'); if (x) x.focus(); return; }
  if (a === 'pf-cancelar'){ fecharForm(); desenhar(); return; }
  if (a === 'pf-sem-img'){ if (E.pf){ if (E.pf.prev) try { URL.revokeObjectURL(E.pf.prev); } catch {} E.pf.blob = null; E.pf.prev = ''; } desenhar(); return; }
  if (a === 'pf-mostrar'){ await mostrarPista(); return; }
  if (a === 'de-novo'){ await deNovo(t.dataset.id); return; }
  if (a === 'apagar-p'){ if (!t.dataset.ok){ E.apagarP = t.dataset.id; desenhar(); return; } await apagarPista(t.dataset.id); return; }
  if (a === 'apagar-p-nao'){ desenhar(); return; }
}
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-msg]'); if (!t) return; e.preventDefault(); acao(t.dataset.msg, t); });
document.addEventListener('input', e => {
  const x = e.target; if (!x || !x.closest || !x.closest('#msg')) return;
  if (x.id === 'msg-txt'){ E.rasc[M.mestre() ? E.conv : eu()] = x.value; return; }
  if (!E.pf) return;
  if (x.id === 'pf-titulo') E.pf.titulo = x.value; else if (x.id === 'pf-txt') E.pf.txt = x.value;
});
document.addEventListener('change', e => {
  const x = e.target; if (!x || !x.closest || !x.closest('#msg') || !E.pf) return;
  if (x.id === 'pf-img'){ lerImg(x.files && x.files[0]); return; }
  if (x.name === 'pf-para'){ E.pf.para = x.value === 'alguns' ? 'alguns' : 'todos'; desenhar(); return; }
  if (x.dataset && x.dataset.pfQuem){ if (x.checked) E.pf.quem.add(x.dataset.pfQuem); else E.pf.quem.delete(x.dataset.pfQuem); }
});
document.addEventListener('paste', e => {
  if (!E.pf || !E.aberto || E.aba !== 'pistas') return;
  const it = [...((e.clipboardData && e.clipboardData.items) || [])].find(i => i.kind === 'file' && /^image\//.test(i.type)); if (!it) return;
  e.preventDefault(); lerImg(it.getAsFile());
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && (E.ver || E.aberto)){ e.preventDefault(); if (E.ver) fecharVer(); else fechar(); return; }
  /* Enter envia no computador; no celular (toque) o Enter pula linha e quem envia é o botão */
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target && e.target.id === 'msg-txt' && !(window.matchMedia && matchMedia('(pointer:coarse)').matches)){ e.preventDefault(); enviar(); }
});
function start(db){
  E.db = db || null; E.papelK = '';
  if (E.db && window.claude && typeof window.claude.use === 'function') Promise.resolve(window.claude.use('assets')).then(a => { E.assets = a || null; }, () => {});
  ligar();
}
return {botao, start, aberto:() => E.aberto || !!E.ver,
  teste:{estado:() => E, msgs:msgsDe, naoLidas, pistas:pistasTodas, chegou, ligar:() => { E.papelK = ''; ligar(); }, lerImg}};
};
