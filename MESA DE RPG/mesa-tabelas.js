/* ================= TABELAS ROLÁVEIS (mini aba Tabelas, dentro da aba Mestre; spec DOCUMENTOS/concorrentes-lote2.md, item 5)
   window.MESA_TABELAS_ABA(M) devolve {view, start, acao, teste}. Carregado antes do script principal.
   - Prontas: dados-tabelas.js (window.MESA_TABELAS_PRONTAS), escritas para o QG. Não se editam: "Copiar para editar" faz uma do mestre.
   - Do mestre: coleção "tabelas" (read admin, write admin), doc <id> = {nome, linhas:[{de, ate, txt}], at, autor}. Prontas escondidas: doc <id da pronta> = {oculta:true, at}.
     Na demonstração: localStorage 'mesa-tabelas-demo'.
   - Rolar: o resultado entra no histórico de rolagens (tipo 'tabela', formula 'dN', texto = a linha); em segredo = rolagem oculta (só os mestres veem).
     "NdM" no texto da linha é rolado junto ("1d4 lobos" -> "1d4 (3) lobos").
   M = {h, render, toast, mestre, myId, aba (a mini aba está aberta?), registrar(r) (registrarRolagem), falhou(onde, e)} ================= */
window.MESA_TABELAS_ABA = function(M){
'use strict';
const h = M.h, DEMO = 'mesa-tabelas-demo', LOCAL = 'mesa-tabelas-local', MAX_LIN = 200, MAX_HIST = 12;
const S = {db:null, docs:{}, lido:false, unsub:null, sel:'', ed:null, hist:[], oculta:false, apagar:'', erro:'', salvando:false, ocultas:false};
const novoId = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const arr = x => Array.isArray(x) ? x : [];

/* ---------- guardado neste aparelho: tabela aberta, segredo e últimos resultados ---------- */
function lerLocal(){ try { const o = JSON.parse(localStorage.getItem(LOCAL) || '{}') || {}; if (typeof o.sel === 'string') S.sel = o.sel; S.oculta = !!o.oculta; if (Array.isArray(o.hist)) S.hist = o.hist.slice(0, MAX_HIST); } catch {} }
function gravarLocal(){ try { localStorage.setItem(LOCAL, JSON.stringify({sel:S.sel, oculta:S.oculta, hist:S.hist})); } catch {} }
lerLocal();

/* ---------- banco ---------- */
function ligar(){
  if (S.unsub || S.lido && !S.db) return;
  if (!S.db){ try { S.docs = JSON.parse(localStorage.getItem(DEMO) || '{}') || {}; } catch { S.docs = {}; } S.lido = true; return; }
  if (!M.mestre()) return; /* só os mestres leem a coleção */
  S.unsub = S.db.collection('tabelas').onSnapshot(sn => { const m = {}; sn.docs.forEach(x => { if (x.exists) m[x.id] = x.data(); }); S.docs = m; S.lido = true; M.render(); },
    e => { S.lido = true; M.falhou('tabelas', e); M.render(); });
}
async function gravar(id, doc){
  S.docs = {...S.docs, [id]:doc};
  if (S.db) await S.db.collection('tabelas').doc(id).set(doc);
  else try { localStorage.setItem(DEMO, JSON.stringify(S.docs)); } catch {}
}
async function apagarDoc(id){
  const m = {...S.docs}; delete m[id]; S.docs = m;
  if (S.db) await S.db.collection('tabelas').doc(id).delete();
  else try { localStorage.setItem(DEMO, JSON.stringify(S.docs)); } catch {}
}

/* ---------- tabelas ---------- */
const PRONTAS = () => arr(window.MESA_TABELAS_PRONTAS).map(t => ({id:t.id, nome:t.nome, pronta:true, linhas:arr(t.linhas).map(([de, ate, txt]) => ({de, ate, txt}))}));
function lista(){
  const out = PRONTAS().filter(t => !(S.docs[t.id] && S.docs[t.id].oculta));
  Object.entries(S.docs).forEach(([id, d]) => { if (!d || d.oculta || !Array.isArray(d.linhas)) return; out.push({id, nome:String(d.nome || 'Sem nome'), pronta:false, linhas:d.linhas.filter(l => l && l.de > 0 && l.ate >= l.de), at:d.at || 0}); });
  return out.sort((a, b) => (a.pronta === b.pronta ? 0 : a.pronta ? 1 : -1) || a.nome.localeCompare(b.nome, 'pt'));
}
const escondidas = () => PRONTAS().filter(t => S.docs[t.id] && S.docs[t.id].oculta);
const tabDe = id => lista().find(t => t.id === id) || null;
const dadoDe = t => Math.max(0, ...t.linhas.map(l => l.ate));

/* texto colado -> linhas. "1-3: texto", "01–10 texto", "7. texto", "00 texto" (= 100); sem números, cada linha é um resultado. */
function ler(txt){
  const brutas = String(txt || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, MAX_LIN + 1);
  if (!brutas.length) return {erro:'Escreva pelo menos dois resultados, um por linha.'};
  if (brutas.length > MAX_LIN) return {erro:'No máximo ' + MAX_LIN + ' linhas.'};
  const RE = /^(\d{1,3})(?:\s*(?:-|–|—|a|até)\s*(\d{1,3}))?\s*(?:[:.)|\t–—-]\s*|\s+)(.+)$/i;
  const com = brutas.map(s => RE.exec(s)), n = com.filter(Boolean).length;
  let linhas;
  if (n === brutas.length){
    linhas = com.map(m => { const a = +m[1] || 100, b = m[2] != null ? (+m[2] || 100) : a; return {de:Math.min(a, b), ate:Math.max(a, b), txt:m[3].trim().slice(0, 300)}; });
    const max = Math.max(...linhas.map(l => l.ate)), dono = new Array(max + 1).fill(0);
    linhas.forEach(l => { for (let k = l.de; k <= l.ate; k++) dono[k]++; });
    const falta = [], dup = [];
    for (let k = 1; k <= max; k++){ if (!dono[k]) falta.push(k); else if (dono[k] > 1) dup.push(k); }
    if (dup.length) return {erro:'Números em mais de uma linha: ' + dup.slice(0, 8).join(', ') + (dup.length > 8 ? '…' : '') + '.'};
    if (falta.length) return {erro:'Faltam os números ' + falta.slice(0, 8).join(', ') + (falta.length > 8 ? '…' : '') + ' (cada número do dado precisa de uma linha).'};
  } else if (n === 0) linhas = brutas.map((s, i) => ({de:i + 1, ate:i + 1, txt:s.slice(0, 300)}));
  else return {erro:'Use números em todas as linhas ou em nenhuma.'};
  if (linhas.length < 2) return {erro:'Escreva pelo menos dois resultados, um por linha.'};
  return {linhas, dado:Math.max(...linhas.map(l => l.ate))};
}
const textoDe = t => t.linhas.map(l => (t.linhas.every(x => x.de === x.ate) && t.linhas.every((x, i) => x.de === i + 1)) ? l.txt : (l.de === l.ate ? l.de : l.de + '–' + l.ate) + ': ' + l.txt).join('\n');

/* "NdM" no texto da linha é rolado junto */
function dadosNoTexto(txt){
  return String(txt).replace(/\b(\d{0,2})d(\d{1,3})(?:\s*([+-])\s*(\d{1,3}))?\b/gi, (tudo, q, f, s, m) => {
    const n = Math.max(1, Math.min(20, +q || 1)), F = +f; if (!(F >= 2)) return tudo;
    let t = 0; for (let i = 0; i < n; i++) t += 1 + Math.floor(Math.random() * F);
    if (s) t += (s === '-' ? -1 : 1) * (+m || 0);
    return tudo + ' (' + Math.max(0, t) + ')'; });
}
function rolar(t){
  const N = dadoDe(t); if (!N) return null;
  const n = 1 + Math.floor(Math.random() * N), L = t.linhas.find(l => n >= l.de && n <= l.ate);
  const txt = L ? dadosNoTexto(L.txt) : '(nenhum resultado para ' + n + ')';
  try { M.registrar({nome:'Mestre', rot:t.nome, tipo:'tabela', formula:'d' + N, dados:[n], mod:0, total:n, texto:txt, oculta:!!S.oculta, at:Date.now()}); }
  catch (e){ M.falhou('rolar tabela', e); }
  const x = {id:t.id, nome:t.nome, N, n, txt, oculta:!!S.oculta, at:Date.now()};
  S.hist = [x, ...S.hist].slice(0, MAX_HIST); gravarLocal(); return x;
}

/* ---------- tela ---------- */
const horaBr = t => new Date(t).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});
function cartao(t){
  const on = t.id === S.sel;
  return `<button class="tb-item${on ? ' on' : ''}" data-act="tb-sel" data-id="${h(t.id)}" aria-pressed="${on}"><b>${h(t.nome)}</b><span class="muted small">d${dadoDe(t)} · ${t.linhas.length} resultados${t.pronta ? ' · pronta' : ''}</span></button>`;
}
function editor(){
  const e = S.ed, r = ler(e.txt), novo = !S.docs[e.id];
  return `<div class="panel tb-ed" data-tb-form>
    <h3 style="margin-top:0">${novo ? 'Nova tabela' : 'Editar tabela'}</h3>
    <label class="tb-lbl">Nome<input id="tb-nome" maxlength="60" value="${h(e.nome)}" placeholder="Ex.: Rumores do porto"></label>
    <label class="tb-lbl">Resultados, um por linha
      <textarea id="tb-txt" rows="12" placeholder="Um resultado por linha (o dado é o número de linhas)&#10;ou com faixas:&#10;1-3: Um mercador ambulante&#10;4-5: 1d4 lobos famintos&#10;6: Nada acontece">${h(e.txt)}</textarea></label>
    <p class="small ${r.erro ? 'tb-erro' : 'muted'}" id="tb-prev">${r.erro ? h(r.erro) : 'Dado: <b>d' + r.dado + '</b> · ' + r.linhas.length + ' resultados. "NdM" no texto é rolado junto.'}</p>
    ${S.erro ? `<p class="small tb-erro">${h(S.erro)}</p>` : ''}
    <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn pri" data-act="tb-salvar" ${r.erro || S.salvando ? 'disabled' : ''}>${S.salvando ? 'Salvando…' : 'Salvar'}</button><button class="btn" data-act="tb-cancelar">Cancelar</button></div>
  </div>`;
}
function aberta(t){
  if (!t) return `<div class="panel muted">Escolha uma tabela na lista.</div>`;
  const ult = S.hist.find(x => x.id === t.id), N = dadoDe(t);
  return `<div class="panel tb-aberta">
    <div class="row between" style="gap:8px;flex-wrap:wrap;align-items:flex-start"><div><h3 style="margin:0">${h(t.nome)}</h3><span class="muted small">d${N} · ${t.linhas.length} resultados${t.pronta ? ' · tabela pronta do QG' : ''}</span></div>
      <button class="btn pri" data-act="tb-rolar" data-id="${h(t.id)}">🎲 Rolar d${N}${S.oculta ? ' em segredo' : ''}</button></div>
    ${ult ? `<div class="tb-res" id="tb-res"><span class="tb-n">${ult.n}</span><span>${h(ult.txt)}</span>${ult.oculta ? '<span class="muted small"> · 🔒 em segredo</span>' : ''}</div>` : ''}
    <ol class="tb-linhas">${t.linhas.map(l => `<li class="${ult && ult.n >= l.de && ult.n <= l.ate ? 'on' : ''}"><span class="tb-faixa">${l.de === l.ate ? l.de : l.de + '–' + l.ate}</span><span>${h(l.txt)}</span></li>`).join('')}</ol>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">${t.pronta
      ? `<button class="btn sm" data-act="tb-copiar" data-id="${h(t.id)}">Copiar para editar</button><button class="btn sm" data-act="tb-esconder" data-id="${h(t.id)}">Esconder da lista</button>`
      : `<button class="btn sm" data-act="tb-editar" data-id="${h(t.id)}">Editar</button><button class="btn sm" data-act="tb-copiar" data-id="${h(t.id)}">Duplicar</button>${S.apagar === t.id
        ? `<span class="small">Apagar "${h(t.nome)}"?</span><button class="btn sm bad" data-act="tb-apagar" data-id="${h(t.id)}" data-ok="1">Sim, apagar</button><button class="btn sm" data-act="tb-apagar-nao">Não</button>`
        : `<button class="btn sm" data-act="tb-apagar" data-id="${h(t.id)}">Apagar</button>`}`}</div>
  </div>`;
}
function view(){
  ligar();
  if (!M.mestre()) return '<div class="panel empty">Só os mestres usam as tabelas.</div>';
  const L = lista(); if (!tabDe(S.sel) && L.length) S.sel = L[0].id;
  const esc = escondidas(), mine = L.filter(t => !t.pronta), prontas = L.filter(t => t.pronta);
  return `<div class="tb stack">
    <div class="panel"><div class="row between" style="gap:8px;flex-wrap:wrap"><div><h2 style="margin:0">🎲 Tabelas</h2>
      <span class="muted small">Role rumores, nomes, clima e o que mais quiser. O resultado vai para o histórico de rolagens.</span></div>
      <button class="btn" data-act="tb-nova">+ Nova tabela</button></div>
      <label class="tb-seg"><input type="checkbox" data-act="tb-oculta" ${S.oculta ? 'checked' : ''}> <span><b>Rolar em segredo</b> <span class="muted small">(só os mestres veem o resultado; os jogadores veem que você rolou)</span></span></label></div>
    ${S.ed ? editor() : ''}
    <div class="tb-cols">
      <div class="tb-lista">${mine.length ? `<p class="tb-sec">Suas tabelas</p>${mine.map(cartao).join('')}` : ''}<p class="tb-sec">Prontas do QG</p>${prontas.map(cartao).join('') || '<p class="muted small">Todas escondidas.</p>'}
        ${esc.length ? `<button class="btn sm" data-act="tb-mostrar-ocultas" style="margin-top:6px">${S.ocultas ? 'Fechar' : 'Mostrar'} as escondidas (${esc.length})</button>${S.ocultas ? esc.map(t => `<div class="row small" style="gap:6px;margin-top:4px"><span>${h(t.nome)}</span><button class="btn sm" data-act="tb-voltar" data-id="${h(t.id)}">Voltar à lista</button></div>`).join('') : ''}` : ''}</div>
      <div class="tb-dir">${aberta(tabDe(S.sel))}
        ${S.hist.length ? `<div class="panel"><div class="row between"><h3 style="margin:0">Últimos resultados</h3><button class="btn sm" data-act="tb-limpar">Limpar</button></div>
          <ul class="plain tb-hist">${S.hist.map(x => `<li><span class="muted small">${horaBr(x.at)}</span> <b>${h(x.nome)}</b> <span class="muted">d${x.N} = ${x.n}</span>${x.oculta ? ' 🔒' : ''}<br>${h(x.txt)}</li>`).join('')}</ul></div>` : ''}</div>
    </div></div>`;
}

/* ---------- ações ---------- */
async function salvarEd(){
  const e = S.ed; if (!e) return; const r = ler(e.txt), nome = String(e.nome || '').trim().slice(0, 60);
  if (r.erro){ S.erro = r.erro; M.render(); return; }
  if (!nome){ S.erro = 'Dê um nome à tabela.'; M.render(); return; }
  S.salvando = true; S.erro = ''; M.render();
  try { await gravar(e.id, {nome, linhas:r.linhas, at:Date.now(), autor:M.myId() || ''}); S.sel = e.id; S.ed = null; gravarLocal(); M.toast('Tabela salva.'); }
  catch (err){ S.erro = 'Não foi possível salvar (' + (err && (err.code || err.message) || 'erro') + ').'; }
  S.salvando = false; M.render();
}
async function acao(a, t){
  if (a !== 'tb-apagar') S.apagar = '';
  if (a === 'tb-sel'){ S.sel = t.dataset.id; gravarLocal(); M.render(); return; }
  if (a === 'tb-oculta'){ S.oculta = !!t.checked; gravarLocal(); M.render(); return; }
  if (a === 'tb-rolar'){ const tb = tabDe(t.dataset.id); if (tb && rolar(tb)) M.render(); return; }
  if (a === 'tb-nova'){ S.ed = {id:novoId(), nome:'', txt:''}; S.erro = ''; M.render(); return; }
  if (a === 'tb-editar'){ const tb = tabDe(t.dataset.id); if (tb && !tb.pronta){ S.ed = {id:tb.id, nome:tb.nome, txt:textoDe(tb)}; S.erro = ''; M.render(); } return; }
  if (a === 'tb-copiar'){ const tb = tabDe(t.dataset.id); if (tb){ S.ed = {id:novoId(), nome:(tb.nome + (tb.pronta ? '' : ' (cópia)')).slice(0, 60), txt:textoDe(tb)}; S.erro = ''; M.render(); } return; }
  if (a === 'tb-cancelar'){ S.ed = null; S.erro = ''; M.render(); return; }
  if (a === 'tb-salvar'){ await salvarEd(); return; }
  if (a === 'tb-apagar'){ const id = t.dataset.id; if (!t.dataset.ok){ S.apagar = id; M.render(); return; }
    S.apagar = ''; try { await apagarDoc(id); M.toast('Tabela apagada.'); } catch (e){ M.toast('Não foi possível apagar (' + (e.code || 'erro') + ').'); } M.render(); return; }
  if (a === 'tb-apagar-nao'){ M.render(); return; }
  if (a === 'tb-esconder'){ try { await gravar(t.dataset.id, {oculta:true, at:Date.now()}); } catch (e){ M.toast('Não foi possível esconder (' + (e.code || 'erro') + ').'); } S.sel = ''; M.render(); return; }
  if (a === 'tb-voltar'){ try { await apagarDoc(t.dataset.id); } catch (e){ M.toast('Não foi possível voltar (' + (e.code || 'erro') + ').'); } S.sel = t.dataset.id; M.render(); return; }
  if (a === 'tb-mostrar-ocultas'){ S.ocultas = !S.ocultas; M.render(); return; }
  if (a === 'tb-limpar'){ S.hist = []; gravarLocal(); M.render(); return; }
}
document.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (!t || !M.aba()) return; const a = t.dataset.act; if (!a || !a.startsWith('tb-')) return; acao(a, t); });
/* editor: guarda o rascunho enquanto digita e atualiza só a prévia (sem redesenhar a página, para o cursor não pular) */
document.addEventListener('input', e => {
  if (!S.ed || !M.aba() || !e.target.closest('[data-tb-form]')) return;
  const n = document.getElementById('tb-nome'), x = document.getElementById('tb-txt'); if (n) S.ed.nome = n.value; if (x) S.ed.txt = x.value;
  const r = ler(S.ed.txt), p = document.getElementById('tb-prev'), b = document.querySelector('[data-act="tb-salvar"]');
  if (p){ p.className = 'small ' + (r.erro ? 'tb-erro' : 'muted'); p.innerHTML = r.erro ? h(r.erro) : 'Dado: <b>d' + r.dado + '</b> · ' + r.linhas.length + ' resultados. "NdM" no texto é rolado junto.'; }
  if (b) b.disabled = !!r.erro || S.salvando;
});
function start(db){ S.db = db || null; if (S.unsub){ try { S.unsub(); } catch {} S.unsub = null; } S.lido = false; S.docs = {}; }
return {view, start, acao,
  /* encontros da viagem (mesa-viagem.js): sorteia sem registrar rolagem */
  nomes:() => { ligar(); return lista().map(t => ({id:t.id, nome:t.nome})); },
  sortear:id => { ligar(); const t = tabDe(id), N = t ? dadoDe(t) : 0; if (!N) return ''; const n = 1 + Math.floor(Math.random() * N), L = t.linhas.find(l => n >= l.de && n <= l.ate); return L ? dadosNoTexto(L.txt) : ''; },
  teste:{ler, lista:() => lista().map(t => ({id:t.id, nome:t.nome, pronta:t.pronta, dado:dadoDe(t), n:t.linhas.length})), rolar:id => { const t = tabDe(id); return t ? rolar(t) : null; }, dadosNoTexto, estado:() => S}};
};
