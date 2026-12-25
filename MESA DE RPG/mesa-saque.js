/* ================= SAQUE E BAÚ DO GRUPO (spec DOCUMENTOS/concorrentes-lote2.md, item 3)
   window.MESA_SAQUE(M) devolve {painel, start, daSala, salaHtml, teste}.
   - Um baú por grupo (campanha das fichas; "" = masmorra de todos os ativos): saque/<b-slug> (read view, write admin)
     {nome, moedas:{pl,po,pe,pp,pc}, itens:{<id>:{nome, nota, qtd, de, at, fora?, pego?:{charId, nome, at, mestre?}}}, at}
     Na demonstração: localStorage 'mesa-saque-demo'.
   - O mestre manda o tesouro da sala para o baú (botão no tesouro da sala), põe itens e moedas à mão e divide as moedas em partes iguais.
   - O jogador pega sozinho (decisão do usuário): o item vai para a ficha pelo caminho sem aprovação que já existe
     (estado/<pessoa>.extras, tipo item com payload.saque = {bau, item}). O baú some com o item na tela de todos na hora,
     porque todos leem os extras; o QG do mestre anota "pego" no baú. Dois pegaram o mesmo item ao mesmo tempo: vale o primeiro, e o mestre é avisado.
   - Personagens do mestre (Parte D da spec DOCUMENTOS/aprovacao-e-tela-do-jogador-qg.md, pedido de 25/12): as fichas do dono e dos co-mestres que fazem
     parte do grupo (ativas, visíveis para os jogadores e da campanha do baú; oculta = personagem secreto, fica fora)
     aparecem em "Entregar a" (itens e tesouros) e, na divisão das moedas, ficam fora com o aviso na tela; o mestre marca
     "Incluir nesta divisão" e a conta é refeita. A marca vale só para aquela divisão (S.incl, nada no banco).
   - Divisão (pedido de 25/12): partes iguais; a sobra de cada tipo de moeda é sorteada entre quem recebe (uma moeda por sorteado, embaralha com crypto),
     e o baú fica sem moedas. A última divisão fica no baú (divisao {at, n, parte, sorteio:[{charId, nome, moedas}]}) e todos veem quem ganhou a sobra.
   M = {h, mestre, myId, render, toast, falhou, fichas() -> fichas ativas dos jogadores [{id, nome, ownerId, campanha}],
        fichasMestre() -> fichas ativas do mestre e dos co-mestres, mesmo formato (só no QG do mestre),
        pegos() -> [{bau, item, charId, charNome, at}], pegar(charId, {nome, qtd, saque}) -> Promise, darMoedas(charId, {po:n…}) -> Promise} ================= */
window.MESA_SAQUE = function(M){
'use strict';
const h = M.h, DEMO = 'mesa-saque-demo', ABERTO = 'mesa-saque-aberto';
const COINS = [['pl', 'PL'], ['po', 'PO'], ['pe', 'PE'], ['pp', 'PP'], ['pc', 'PC']];
const S = {db:null, docs:{}, unsub:null, lido:false, add:null, moe:null, para:{}, ocupado:false, ultN:null, fechado:null, apagar:'', anotando:false, incl:{}};
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const junta = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1];
const doMestre = () => M.mestre() && M.fichasMestre ? M.fichasMestre() || [] : [];
/* quem recebe na divisão: os jogadores do grupo + os personagens do mestre marcados para esta divisão */
const incluidos = b => b.doMestre.filter(c => S.incl[b.id] && S.incl[b.id].has(c.id));
const recebem = b => [...b.membros, ...incluidos(b)];
const novoId = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const slug = c => 'b-' + (String(c || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'geral');
const quando = t => { const d = new Date(t), hj = new Date().toDateString() === d.toDateString();
  return (hj ? '' : d.toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'}) + ' ') + d.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}); };
const moedasTxt = m => COINS.filter(([k]) => +obj(m)[k] > 0).map(([k, ab]) => (+m[k]).toLocaleString('pt-BR') + ' ' + ab).join(' · ');
try { S.fechado = new Set(JSON.parse(localStorage.getItem(ABERTO) || '[]')); } catch { S.fechado = new Set(); }

/* ---------- banco ---------- */
function lerDemo(){ try { S.docs = obj(JSON.parse(localStorage.getItem(DEMO) || '{}')); } catch { S.docs = {}; } S.lido = true; }
function mesclar(a, b){ const o = {...obj(a)}; Object.entries(b).forEach(([k, v]) => { o[k] = v && typeof v === 'object' && !Array.isArray(v) ? mesclar(o[k], v) : v; }); return o; }
async function upd(id, patch){
  if (!S.db){ lerDemo(); S.docs[id] = mesclar(S.docs[id], patch); try { localStorage.setItem(DEMO, JSON.stringify(S.docs)); } catch {} chegou(); return; }
  const ref = S.db.collection('saque').doc(id);
  try { await ref.update(patch); } catch (e){ const sn = await ref.get().catch(() => null); if (sn && sn.exists) throw e; await ref.set(patch); }
}
window.addEventListener('storage', ev => { if (!S.db && ev.key === DEMO){ lerDemo(); chegou(); } });
/* itens novos no baú: aviso para os jogadores (não no primeiro carregamento) */
function chegou(){
  const n = baus().reduce((s, b) => s + vivos(b).length, 0);
  if (S.ultN != null && n > S.ultN && !M.mestre()) M.toast('📦 Itens novos no baú do grupo.');
  S.ultN = n; M.render();
}

/* ---------- leitura ---------- */
function pegosMap(){
  const m = new Map(); /* bau|item -> [pegos, mais antigo primeiro] */
  (M.pegos() || []).forEach(p => { if (!p || !p.bau || !p.item) return; const k = p.bau + '|' + p.item; m.set(k, [...(m.get(k) || []), p]); });
  m.forEach(L => L.sort((a, b) => String(a.at).localeCompare(String(b.at))));
  return m;
}
function itensDe(b, P){
  P = P || pegosMap();
  return Object.entries(obj(b.doc.itens)).map(([id, x]) => { x = obj(x); const ps = P.get(b.id + '|' + id) || [], pego = x.pego || (ps[0] ? {charId:ps[0].charId, nome:ps[0].charNome, at:ps[0].at} : null);
    return {id, nome:String(x.nome || 'Item'), nota:String(x.nota || ''), qtd:Math.max(1, +x.qtd || 1), de:String(x.de || ''), at:+x.at || 0, fora:!!x.fora, pego, conflito:ps.length > 1 ? ps : null}; })
    .filter(x => !x.fora).sort((a, b) => a.at - b.at);
}
const vivos = (b, P) => itensDe(b, P).filter(x => !x.pego);
/* grupos que a pessoa vê: o mestre, todos os das fichas ativas + os baús com algo; o jogador, os das fichas dele + o geral se tiver algo */
function baus(){
  const F = M.fichas() || [], meus = M.mestre() ? F : F.filter(c => c.ownerId === M.myId());
  const camps = new Map(); meus.forEach(c => camps.set(slug(c.campanha), c.campanha || ''));
  Object.entries(S.docs).forEach(([id, d]) => { if (camps.has(id)) return; d = obj(d); const tem = Object.values(obj(d.itens)).some(x => !obj(x).fora) || COINS.some(([k]) => +obj(d.moedas)[k] > 0);
    if (tem && (M.mestre() || id === 'b-geral')) camps.set(id, String(d.nome || '')); });
  const DM = doMestre(), doGrupo = id => c => id === 'b-geral' || slug(c.campanha) === id;
  return [...camps].map(([id, nome]) => ({id, nome, doc:obj(S.docs[id]), membros:F.filter(doGrupo(id)), doMestre:DM.filter(doGrupo(id))}))
    .sort((a, b) => (a.id === 'b-geral') - (b.id === 'b-geral') || a.nome.localeCompare(b.nome, 'pt'));
}
const nomeBau = b => b.id === 'b-geral' ? 'Grupo (masmorras de todos)' : b.nome || 'Grupo';

/* ---------- o QG do mestre anota no baú quem pegou ---------- */
function anotar(){
  if (!M.mestre() || S.anotando) return; const P = pegosMap(), falta = [];
  baus().forEach(b => Object.entries(obj(b.doc.itens)).forEach(([id, x]) => { const ps = P.get(b.id + '|' + id); if (ps && !obj(x).pego) falta.push([b.id, id, ps[0]]); }));
  if (!falta.length) return; S.anotando = true;
  setTimeout(async () => { try { for (const [bid, id, p] of falta) await upd(bid, {itens:{[id]:{pego:{charId:p.charId, nome:p.charNome, at:p.at}}}}); } catch (e){ M.falhou('anotar o saque pego', e); } S.anotando = false; }, 50);
}

/* ---------- ações ---------- */
function lerMoedas(txt){
  const m = {}; String(txt || '').replace(/(\d[\d.]*)\s*(PL|PO|PE|PP|PC)\b/gi, (t, n, k) => { k = k.toLowerCase(); m[k] = (m[k] || 0) + (parseInt(n.replace(/\./g, ''), 10) || 0); return t; });
  return m;
}
/* tesouro de uma sala (mestre): moedas somadas, um item por linha */
/* tesouro de várias salas numa gravação só ("📦 Mandar o tesouro de N salas", visão geral da masmorra, pedido de 25/12):
   com várias gravações seguidas, cada uma somaria as moedas sobre o baú lido antes da anterior chegar. lista = [{tes, de}] */
async function daSalas(campanha, lista){
  const id = slug(campanha), d = obj(S.docs[id]), m = {}, at = Date.now(), itens = {}; let k = 0;
  (lista || []).forEach(({tes, de}) => {
    Object.entries(lerMoedas(tes && tes.moedas)).forEach(([c, n]) => { m[c] = (m[c] || 0) + n; });
    (tes && tes.itens || []).forEach(t => { const [nome, nota] = String(t).split(' · '); itens[novoId() + k] = {nome:nome.trim(), nota:(nota || '').trim(), qtd:1, de, at:at + k}; k++; }); });
  const moedas = {}; COINS.forEach(([c]) => { moedas[c] = (+obj(d.moedas)[c] || 0) + (m[c] || 0); });
  await upd(id, {nome:campanha || '', moedas, itens, at});
  return {n:Object.keys(itens).length, moedas:moedasTxt(m)};
}
const daSala = (campanha, tes, de) => daSalas(campanha, [{tes, de}]);
async function pegar(bid, iid, charId){
  const b = baus().find(x => x.id === bid), it = b && itensDe(b).find(x => x.id === iid); if (!it || it.pego){ M.toast('Esse item já foi pego.'); return; }
  const c = [...(M.fichas() || []), ...doMestre()].find(x => x.id === charId); if (!c){ M.toast('Escolha o personagem.'); return; }
  S.ocupado = true; M.render();
  try {
    await M.pegar(charId, {nome:it.nome, qtd:it.qtd, saque:{bau:bid, item:iid}});
    if (M.mestre()) await upd(bid, {itens:{[iid]:{pego:{charId, nome:c.nome, at:new Date().toISOString(), mestre:true}}}});
    M.toast((M.mestre() ? 'Entregue a ' + c.nome : it.nome + ' foi para a ficha de ' + c.nome) + '.');
  } catch (e){ M.toast('Não foi possível pegar (' + (e && (e.message || e.code) || 'erro') + ').'); }
  S.ocupado = false; M.render();
}
async function dividir(bid){
  const b = baus().find(x => x.id === bid); if (!b || !M.mestre()) return;
  const L = recebem(b), N = L.length; if (!N){ M.toast('Nenhum personagem neste grupo.'); return; }
  const m = obj(b.doc.moedas); if (!COINS.some(([k]) => Math.floor(+m[k] || 0) > 0)){ M.toast('O baú não tem moedas para dividir.'); return; }
  /* partes iguais; a sobra de cada tipo é sorteada entre quem recebe, uma moeda por sorteado (pedido de 25/12): o baú fica sem moedas */
  const parte = {}, sorte = {};
  COINS.forEach(([k]) => { const tot = Math.max(0, Math.floor(+m[k] || 0)); parte[k] = Math.floor(tot / N); const resto = tot - parte[k] * N;
    if (resto > 0) embaralha(L).slice(0, resto).forEach(c => { (sorte[c.id] ||= {})[k] = 1; }); });
  S.ocupado = true; M.render();
  try {
    for (const c of L){ const s = sorte[c.id] || {}, ganho = {}; COINS.forEach(([k]) => { ganho[k] = parte[k] + (s[k] || 0); });
      if (COINS.some(([k]) => ganho[k] > 0)) await M.darMoedas(c.id, ganho, sorte[c.id] ? 'Parte do baú do grupo + sobra sorteada (' + moedasTxt(s) + ')' : ''); }
    const zero = {}; COINS.forEach(([k]) => { zero[k] = 0; });
    const sorteio = L.filter(c => sorte[c.id]).map(c => ({charId:c.id, nome:c.nome, moedas:sorte[c.id]}));
    await upd(bid, {moedas:zero, at:Date.now(), divisao:{at:Date.now(), n:N, parte:{...parte}, sorteio}});
    delete S.incl[bid]; /* a marca vale só para esta divisão */
    M.toast((moedasTxt(parte) ? 'Cada um recebeu ' + moedasTxt(parte) + '.' : 'Não deu uma moeda para cada um.') + (sorteio.length ? ' Sobra sorteada: ' + sorteioTxt(sorteio) + '.' : ''));
  } catch (e){ M.toast('Não foi possível dividir (' + (e && (e.message || e.code) || 'erro') + ').'); }
  S.ocupado = false; M.render();
}
/* embaralha sem repetir (Fisher-Yates com crypto): os primeiros ganham a sobra */
function embaralha(L){ const a = [...L], u = new Uint32Array(1);
  for (let i = a.length - 1; i > 0; i--){ crypto.getRandomValues(u); const j = u[0] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const sorteioTxt = L => L.map(x => x.nome + ' +' + moedasTxt(x.moedas)).join('; ');
/* a última divisão, para todos verem quem ganhou a sobra */
function divisaoHtml(b){
  const d = obj(b.doc.divisao); if (!d.at) return '';
  const pt = moedasTxt(d.parte), L = Array.isArray(d.sorteio) ? d.sorteio : [];
  return `<p class="small saq-ult">🎲 Última divisão (${h(quando(d.at))}): ${pt ? h(pt) + ' para cada um de ' + (+d.n || 0) : 'menos de uma moeda para cada um de ' + (+d.n || 0)}${L.length ? `; sobra sorteada: <b>${h(sorteioTxt(L))}</b>` : ''}.</p>`;
}

/* ---------- tela ---------- */
function bauHtml(b, P, varios){
  const mestre = M.mestre(), L = itensDe(b, P), vv = L.filter(x => !x.pego), pegos = L.filter(x => x.pego).sort((a, c) => String(c.pego.at).localeCompare(String(a.pego.at))).slice(0, 20);
  const meus = (M.fichas() || []).filter(c => c.ownerId === M.myId() && (b.id === 'b-geral' || slug(c.campanha) === b.id));
  /* "Entregar a" do mestre: os jogadores do grupo e, no fim, os personagens do mestre que fazem parte dele */
  const opts = (mestre ? [...b.membros, ...b.doMestre] : meus), sel = S.para[b.id] && opts.some(c => c.id === S.para[b.id]) ? S.para[b.id] : (opts[0] || {}).id || '';
  const ehMestre = c => mestre && b.doMestre.some(x => x.id === c.id), rotPara = c => c.nome + (ehMestre(c) ? ' (personagem do mestre)' : '');
  const conf = mestre ? L.filter(x => x.conflito) : [], mt = moedasTxt(b.doc.moedas), rec = mestre ? recebem(b) : [], inc = mestre ? incluidos(b) : [];
  return `<div class="saq-bau">${varios ? `<h4 style="margin:6px 0 4px">${h(nomeBau(b))}</h4>` : ''}
    <div class="row saq-moe" style="gap:8px;flex-wrap:wrap;align-items:center"><span>💰 ${mt ? `<b>${h(mt)}</b>` : '<span class="muted">sem moedas</span>'}</span>
      ${mestre ? `${mt ? `<button class="btn sm saq-div" data-saq="dividir" data-b="${h(b.id)}" ${S.ocupado ? 'disabled' : ''} title="Partes iguais; a sobra que não dá para dividir é sorteada entre quem recebe">Dividir entre ${rec.length}${rec.length ? `: <span class="saq-quem">${h(junta(rec.map(c => c.nome)))}</span>` : ''}</button>` : ''}<button class="btn sm" data-saq="moe" data-b="${h(b.id)}">Mudar moedas</button>`
        : mt ? '<span class="muted small">O mestre divide as moedas; a sobra é sorteada.</span>' : ''}</div>
    ${divisaoHtml(b)}
    ${mestre && mt && b.doMestre.length ? `<div class="saq-fora small">${b.doMestre.map(c => { const on = inc.some(x => x.id === c.id);
      return `<div class="saq-fora-l"><span>🛡️ <b>${h(c.nome)}</b> (personagem do mestre) ${on ? 'entra nesta divisão.' : 'não participa da divisão.'}</span><label class="saq-incl"><input type="checkbox" data-saq-incl="${h(b.id)}" value="${h(c.id)}" ${on ? 'checked' : ''} ${S.ocupado ? 'disabled' : ''}>Incluir nesta divisão</label></div>`; }).join('')}</div>` : ''}
    ${mestre && S.moe && S.moe.b === b.id ? `<div class="saq-form row" style="gap:6px;flex-wrap:wrap;align-items:flex-end">${COINS.map(([k, ab]) => `<label class="saq-c">${ab}<input type="number" min="0" step="1" data-saq-moe="${k}" value="${S.moe.v[k] || ''}" inputmode="numeric"></label>`).join('')}
      <button class="btn sm pri" data-saq="moe-por" data-b="${h(b.id)}">Pôr no baú</button><button class="btn sm" data-saq="moe-tirar" data-b="${h(b.id)}">Tirar</button><button class="btn sm" data-saq="moe-fechar">Cancelar</button></div>` : ''}
    ${conf.map(x => `<p class="small saq-av">⚠ ${h(x.conflito.map(p => p.charNome).join(' e '))} pegaram <b>${h(x.nome)}</b> ao mesmo tempo. Ficou com ${h(x.conflito[0].charNome)}: tire da ficha de ${h(x.conflito.slice(1).map(p => p.charNome).join(', '))}.</p>`).join('')}
    ${vv.length ? `${opts.length > 1 ? `<label class="row small" style="gap:6px;margin:6px 0">${mestre ? 'Entregar a' : 'Pegar para'} <select data-saq-para="${h(b.id)}">${opts.map(c => `<option value="${h(c.id)}" ${c.id === sel ? 'selected' : ''}>${h(rotPara(c))}</option>`).join('')}</select></label>` : ''}
      <ul class="plain saq-itens">${vv.map(x => `<li><span><b>${h(x.nome)}</b>${x.qtd > 1 ? ' ×' + x.qtd : ''}${x.nota ? ` <span class="muted small">(${h(x.nota)})</span>` : ''}${x.de ? `<br><span class="muted small">${h(x.de)}</span>` : ''}</span>
        <span class="row" style="gap:6px">${sel ? `<button class="btn sm ${mestre ? '' : 'pri'}" data-saq="pegar" data-b="${h(b.id)}" data-i="${h(x.id)}" ${S.ocupado ? 'disabled' : ''}>${mestre ? 'Entregar' : 'Pegar'}</button>` : ''}${mestre ? (S.apagar === x.id
          ? `<button class="btn sm bad" data-saq="tirar" data-b="${h(b.id)}" data-i="${h(x.id)}" data-ok="1">Tirar mesmo</button>` : `<button class="btn sm" data-saq="tirar" data-b="${h(b.id)}" data-i="${h(x.id)}">Tirar</button>`) : ''}</span></li>`).join('')}</ul>`
      : `<p class="muted small" style="margin:6px 0">${mestre ? 'Nenhum item no baú. Mande o tesouro de uma sala (botão no Tesouro da sala) ou ponha à mão.' : 'Nenhum item no baú. Quando o mestre mandar um tesouro para cá, ele aparece aqui.'}</p>`}
    ${!mestre && !meus.length && vv.length ? '<p class="muted small">Você não tem personagem neste grupo.</p>' : ''}
    ${mestre ? (S.add && S.add.b === b.id ? `<div class="saq-form row" style="gap:6px;flex-wrap:wrap;align-items:flex-end"><label class="saq-n">Item<input data-saq-add="nome" maxlength="80" value="${h(S.add.nome)}" placeholder="Ex.: Corda de seda"></label><label class="saq-c">Qtd.<input data-saq-add="qtd" type="number" min="1" max="999" value="${h(S.add.qtd)}"></label>
        <button class="btn sm pri" data-saq="add-ok" data-b="${h(b.id)}">Pôr no baú</button><button class="btn sm" data-saq="add-fechar">Cancelar</button></div>` : `<button class="btn sm" data-saq="add" data-b="${h(b.id)}" style="margin-top:6px">+ Pôr um item</button>`) : ''}
    ${pegos.length ? `<details class="saq-pegos"><summary class="small">Já pegos (${pegos.length})</summary><ul class="plain small">${pegos.map(x => `<li>${h(x.nome)}${x.qtd > 1 ? ' ×' + x.qtd : ''} → <b>${h(x.pego.nome || '?')}</b> <span class="muted">${x.pego.at ? quando(typeof x.pego.at === 'number' ? x.pego.at : Date.parse(x.pego.at)) : ''}</span></li>`).join('')}</ul></details>` : ''}
  </div>`;
}
function painel(){
  if (!S.lido && !S.db) lerDemo();
  const B = baus(); if (!B.length) return '';
  const P = pegosMap(), n = B.reduce((s, b) => s + vivos(b, P).length, 0), mt = B.map(b => moedasTxt(b.doc.moedas)).filter(Boolean).join(' + ');
  anotar();
  const k = M.mestre() ? 'm' : 'j', aberto = !S.fechado.has(k);
  return `<details class="panel saq" ${aberto ? 'open' : ''} data-saq-det="${k}"><summary><b>📦 Baú do grupo</b> <span class="muted small">${n ? n + (n > 1 ? ' itens' : ' item') : 'vazio'}${mt ? ' · ' + h(mt) : ''}</span></summary>
    ${B.map(b => bauHtml(b, P, B.length > 1)).join('')}</details>`;
}
/* botão no Tesouro da sala (módulo das masmorras, só o mestre) */
function salaHtml(s, i){
  if (!M.mestre() || !s || !s.tesouro) return '';
  if (s.tesouro.bau) return `<p class="small muted" style="margin:8px 0 0">📦 Foi para o baú do grupo ${quando(s.tesouro.bau)}.</p>`;
  return `<button class="btn sm" data-act="tes-bau" data-i="${i}" style="margin-top:8px">📦 Para o baú do grupo</button>`;
}

async function acao(a, t){
  const bid = t.dataset.b || '';
  if (a !== 'tirar') S.apagar = '';
  if (a === 'pegar'){ const sel = document.querySelector(`[data-saq-para="${bid}"]`), b = baus().find(x => x.id === bid);
    const ops = b ? (M.mestre() ? [...b.membros, ...b.doMestre] : (M.fichas() || []).filter(c => c.ownerId === M.myId() && (bid === 'b-geral' || slug(c.campanha) === bid))) : [];
    await pegar(bid, t.dataset.i, sel ? sel.value : (ops[0] || {}).id); return; }
  if (!M.mestre()) return;
  if (a === 'dividir'){ await dividir(bid); return; }
  if (a === 'add'){ S.add = {b:bid, nome:'', qtd:'1'}; M.render(); const i = document.querySelector('[data-saq-add="nome"]'); if (i) i.focus(); return; }
  if (a === 'add-fechar'){ S.add = null; M.render(); return; }
  if (a === 'add-ok'){ const nome = String(S.add && S.add.nome || '').trim().slice(0, 80), qtd = Math.max(1, Math.min(999, Math.floor(+(S.add && S.add.qtd) || 1)));
    if (!nome){ M.toast('Escreva o nome do item.'); return; }
    const b = baus().find(x => x.id === bid);
    try { await upd(bid, {nome:b ? b.nome : '', itens:{[novoId()]:{nome, nota:'', qtd, de:'Posto pelo mestre', at:Date.now()}}, at:Date.now()}); S.add = null; M.toast('Item no baú.'); } catch (e){ M.toast('Não foi possível (' + (e.code || 'erro') + ').'); }
    M.render(); return; }
  if (a === 'tirar'){ if (!t.dataset.ok){ S.apagar = t.dataset.i; M.render(); return; }
    try { await upd(bid, {itens:{[t.dataset.i]:{fora:true}}}); } catch (e){ M.toast('Não foi possível (' + (e.code || 'erro') + ').'); } M.render(); return; }
  if (a === 'moe'){ S.moe = {b:bid, v:{}}; M.render(); return; }
  if (a === 'moe-fechar'){ S.moe = null; M.render(); return; }
  if (a === 'moe-por' || a === 'moe-tirar'){ const b = baus().find(x => x.id === bid), m = obj(b && b.doc.moedas), sinal = a === 'moe-por' ? 1 : -1, novo = {};
    let algum = false; COINS.forEach(([k]) => { const v = Math.max(0, Math.floor(+S.moe.v[k] || 0)); if (v) algum = true; novo[k] = Math.max(0, (+m[k] || 0) + sinal * v); });
    if (!algum){ M.toast('Escreva quanto.'); return; }
    try { await upd(bid, {nome:b ? b.nome : '', moedas:novo, at:Date.now()}); S.moe = null; } catch (e){ M.toast('Não foi possível (' + (e.code || 'erro') + ').'); }
    M.render(); return; }
}
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-saq]'); if (!t) return; e.preventDefault(); acao(t.dataset.saq, t); });
document.addEventListener('input', e => { const x = e.target; if (!x || !x.dataset) return;
  if (x.dataset.saqAdd && S.add) S.add[x.dataset.saqAdd] = x.value; else if (x.dataset.saqMoe && S.moe) S.moe.v[x.dataset.saqMoe] = x.value; });
document.addEventListener('change', e => { const x = e.target; if (!x || !x.dataset) return;
  if (x.dataset.saqPara) S.para[x.dataset.saqPara] = x.value;
  else if (x.dataset.saqIncl && M.mestre()){ const s = S.incl[x.dataset.saqIncl] ||= new Set(); if (x.checked) s.add(x.value); else s.delete(x.value); M.render(); } });
document.addEventListener('toggle', e => { const d = e.target; if (!d || !d.dataset || !d.dataset.saqDet) return;
  if (d.open) S.fechado.delete(d.dataset.saqDet); else S.fechado.add(d.dataset.saqDet); try { localStorage.setItem(ABERTO, JSON.stringify([...S.fechado])); } catch {} }, true);
function start(db){
  S.db = db || null; if (S.unsub){ try { S.unsub(); } catch {} S.unsub = null; } S.docs = {}; S.lido = false; S.ultN = null;
  if (!S.db){ lerDemo(); return; }
  S.unsub = S.db.collection('saque').onSnapshot(sn => { const m = {}; sn.docs.forEach(x => { if (x.exists) m[x.id] = x.data(); }); S.docs = m; S.lido = true; chegou(); }, e => M.falhou('baú do grupo', e));
}
return {painel, start, daSala, daSalas, salaHtml,
  teste:{baus:() => baus().map(b => ({id:b.id, nome:b.nome, moedas:{...obj(b.doc.moedas)}, vivos:vivos(b).map(x => ({id:x.id, nome:x.nome, qtd:x.qtd})), itens:itensDe(b), membros:b.membros.map(c => c.id),
      doMestre:b.doMestre.map(c => c.id), recebem:recebem(b).map(c => c.id)})),
    slug, lerMoedas, estado:() => S, recarregar:() => { lerDemo(); chegou(); }}};
};
