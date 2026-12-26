/* ================= AÇÕES E RESISTÊNCIAS LENDÁRIAS (pedido de 26/12) =================
   Só na tela do mestre, na barra do combate.
   1. Contador por criatura (não por grupo da fila): bolinhas de ações e de resistências lendárias; tocar numa bolinha gasta ou devolve.
   2. "Fim do turno de X": quando a vez passa, cada criatura lendária (viva, não incapacitada e que não é a dona do turno que acabou)
      pode usar UMA ação lendária. Usar gasta o custo e mostra os 🎲 / 💥 dos ataques e resistências de que a ação fala.
   3. No começo do turno dela, as ações voltam. Se o turno que acabou é o de antes do dela, o que tinha sobrado ainda vale até
      a vez passar de novo (st.pre), sem gastar os usos novos: pela regra, a ação vem antes do turno dela começar.
   4. Resistência Lendária: botão 👑 onde o monstro falhou (efeito em área, efeito com resistência, Contramágica), ou a bolinha.
      É por dia: passa para o próximo combate da mesma masmorra (herda), pelos tokens; o mestre devolve quando o dia virar.
   5. "No covil" (um uso a mais, quando a ficha diz): já vem marcado na sala do chefe; o mestre muda.
   Guardado em combate/<masmorra> (sem regra nova): lend = {<chave>: {a, r, covil, us:[índices], pre, preUs, jan, uso, ult}},
   lendJan = {id, de, quem} (o turno que acabou). Chave: 't:'+token, ou 'f:'+entrada da fila sem token.
   Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html): tudo fica dentro da função. */
window.MESA_LEND = function(M){
'use strict';
const h = M.h, L = {fora:{}, det:{}};
const sem = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const INCAP = ['incapacitado', 'atordoado', 'paralisado', 'petrificado', 'inconsciente'];

/* ---------- a ficha: {res:{n, covil}, ac:{n, covil, ops:[{nome, txt, custo, uma}]}, outras:[linhas]} ou null ---------- */
const nomeDe = l => { const i = String(l).indexOf('. '); return (i > 0 && i < 70 ? l.slice(0, i) : String(l).slice(0, 60)).replace(/\s*\(.*$/, '').replace(/\.$/, '').trim(); };
const custoDe = l => { const m = /\((?:custa\s+)?(\d)\s+a[çc][õo]es\)/i.exec(String(l).slice(0, 90)); return m ? Math.max(1, +m[1]) : 1; };
function lerLinhas(ls){
  let sec = '', res = null, ac = null; const outras = [];
  ls.map(l => String(l || '').trim()).filter(Boolean).forEach(l => {
    const t = /^—\s*(.*?)\s*—$/.exec(l);
    if (t){ sec = sem(t[1]); if (/^acoes lend/.test(sec)) ac ||= {n:3, covil:3, ops:[]}; return; }
    const r = /^Resist[êe]ncias? Lend[áa]rias?\s*\((\d+)\s*\/\s*dia(?:[^)]*?(\d+)\s*\/\s*dia no covil)?/i.exec(l);
    if (r){ res = {n:+r[1], covil:+(r[2] || r[1])}; return; }
    const u = /^Usos de A[çc][ãa]o Lend[áa]ria:\s*(\d+)(?:\s*\((\d+) no covil\))?/i.exec(l);
    if (u){ ac = {n:+u[1], covil:+(u[2] || u[1]), ops:ac ? ac.ops : []}; return; }
    /* resumo numa linha: "Ações Lendárias (3). Detectar, Golpe de Cauda, Drenar Psíquico (2 ações)." */
    const c = /^A[çc][õo]es Lend[áa]rias\s*\((\d+)\)\.\s*(.*)$/i.exec(l);
    if (c){ ac = {n:+c[1], covil:+c[1], ops:c[2].replace(/\.$/, '').split(/,\s*/).filter(Boolean).map(x => ({nome:nomeDe(x), txt:x, custo:custoDe(x), uma:false}))}; return; }
    if (/^acoes lend/.test(sec)){
      if (/^[^.]{0,40}\bpode (realizar|usar|fazer)\b.*a[çc][õo]es lend/i.test(l)){ const q = /(\d+) a[çc][õo]es lend/i.exec(l); if (q) ac.n = ac.covil = +q[1]; return; }
      ac.ops.push({nome:nomeDe(l), txt:l, custo:custoDe(l), uma:/não pode realizar esta ação de novo/i.test(l)}); return; }
    outras.push(l);
  });
  if (ac && !ac.ops.length) ac = null;
  return res || ac ? {res, ac, outras} : null;
}
function ficha(en){
  let f = null; try { f = en ? M.monstro(en) : null; } catch { f = null; } if (!f) return null;
  const tx = String(f.texto || '').trim(), o = f.oficial;
  return lerLinhas(tx ? tx.split('\n') : o && Array.isArray(o.secoes) ? o.secoes.flatMap(([t, ls]) => ['— ' + t + ' —', ...(ls || [])]) : []);
}
/* linhas que a ação manda rolar: ela mesma, ou o ataque / a ação que ela cita pelo nome */
function rolaveis(F, op){
  const t = sem(op.txt), cita = n => { n = sem(n); if (n.length < 3) return false; let i = -1; while ((i = t.indexOf(n, i + 1)) >= 0) if (!/[a-z0-9]/.test(t[i - 1] || ' ') && !/[a-z0-9]/.test(t[i + n.length] || ' ')) return true; return false; };
  return [op.txt, ...F.outras.filter(l => cita(nomeDe(l)))].filter(l => M.temAtaque(l) || M.temResistencia(l));
}

/* ---------- criaturas lendárias da fila ---------- */
function unidades(mid, doc, com){
  const toks = M.monsDe(mid), out = [];
  com.filter(x => x.mon).forEach(x => {
    const ts = M.toksDe(x, toks, doc), l = ts.length ? ts : [null];
    l.forEach(t => { const en = (t && t.en) || x.en || '', F = ficha(en); if (!F) return;
      const kf = 'f:' + x.id; out.push({x, t, en, F, k:t ? 't:' + t.id : kf, kf:l.length === 1 ? kf : '', nome:t ? t.nome : x.nome, caido:!!(t && t.caido), vis:!t || !!t.vis}); }); });
  return out;
}
/* o que está gravado: pelo token, ou o que foi gasto antes de o monstro ganhar um token */
const estado = (doc, u) => { const s = doc.lend || {}; return s[u.k] || (u.kf && s[u.kf]) || {}; };
function conta(mid, doc, u){
  const st = estado(doc, u), onde = u.t && u.t.sala != null ? u.t : u.x;
  const temCovil = !!((u.F.res && u.F.res.covil > u.F.res.n) || (u.F.ac && u.F.ac.covil > u.F.ac.n));
  const covil = temCovil && (st.covil != null ? !!st.covil : M.salaTipo(mid, onde.sala, onde.andar || 0) === 'chefe');
  const max = o => o ? (covil ? o.covil : o.n) : 0, ma = max(u.F.ac), mr = max(u.F.res);
  return {st, covil, temCovil, ma, mr, a:Math.max(0, ma - (+st.a || 0)), r:Math.max(0, mr - (+st.r || 0))};
}
const achar = (mid, k) => { const doc = M.doc(mid); return doc ? unidades(mid, doc, M.fila(doc, mid)).find(u => u.k === k) : null; };
function mudar(mid, k, fn){
  const u = M.mestre() && achar(mid, k); if (!u) return false; let ok = false;
  M.mexer(mid, doc => { const st = {...estado(doc, u)}; if (fn(st, conta(mid, doc, u), doc, u) === false) return false;
    doc.lend = {...(doc.lend || {}), [u.k]:st}; ok = true; });
  return ok;
}
const incapaz = u => M.efsMon(u.t ? u.t.id : u.x.id).find(e => INCAP.includes(e.k));

/* ---------- a vez passa (chamado dentro da gravação do mesa.html: uma gravação só) ---------- */
function passar(mid, doc, com, antes){
  if (!antes || !doc.vez || (antes.id === doc.vez && com.length === 1)) delete doc.lendJan;
  else doc.lendJan = {id:M.id(), de:antes.nome, quem:antes.id};
  const us = unidades(mid, doc, com); if (!us.length){ delete doc.lendJan; return; }
  doc.lend = {...(doc.lend || {})};
  us.forEach(u => { const st0 = estado(doc, u), c = conta(mid, doc, u), st = {...st0}; if (!u.F.ac) return;
    delete st.pre; delete st.preUs; delete st.ult; delete st.uso;
    if (u.x.id === doc.vez){ if (doc.lendJan && antes.id !== u.x.id && c.a > 0){ st.pre = c.a; st.preUs = st.us || []; } st.a = 0; st.us = []; }
    doc.lend[u.k] = st; });
}
/* combate novo na mesma masmorra: só as resistências gastas e o covil, dos tokens */
function herda(velho){
  const out = {}; Object.entries((velho && velho.lend) || {}).forEach(([k, s]) => { if (k.startsWith('t:') && s && (s.r || s.covil != null)) out[k] = {...(s.r ? {r:s.r} : {}), ...(s.covil != null ? {covil:s.covil} : {})}; });
  return Object.keys(out).length ? {lend:out} : {};
}

/* ---------- usar ---------- */
/* {ok, why}: dá para usar a opção i na janela de agora? */
function pode(doc, u, c, i){
  const op = u.F.ac.ops[i], J = doc.lendJan, st = c.st, antes = !!(J && u.x.id === doc.vez), livres = antes ? +st.pre || 0 : c.a, us = (antes ? st.preUs : st.us) || [];
  if (!op || !J || J.quem === u.x.id) return {ok:false, why:'só depois do turno de outra criatura'};
  if (st.jan === J.id) return {ok:false, why:'já usou uma ação lendária depois deste turno'};
  if (op.uma && us.includes(i)) return {ok:false, why:'já usada: volta no início do turno desta criatura'};
  if (livres < op.custo) return {ok:false, why:livres ? 'custa ' + op.custo + ' usos' : 'sem usos: voltam no início do turno desta criatura'};
  return {ok:true, antes};
}
function usar(mid, k, i){
  let op = null;
  const ok = mudar(mid, k, (st, c, doc, u) => { const p = pode(doc, u, c, i); if (!p.ok){ M.toast(p.why + '.'); return false; } op = u.F.ac.ops[i];
    st.ult = {a:+st.a || 0, us:st.us || [], pre:st.pre || 0, preUs:st.preUs || []};
    if (p.antes) st.pre = 0; else { st.a = (+st.a || 0) + op.custo; st.us = [...(st.us || []), i]; }
    st.jan = doc.lendJan.id; st.uso = i; });
  if (!ok) return; const u = achar(mid, k);
  M.evento({texto:`${u.nome} usou a ação lendária ${op.nome}`, segredo:!u.vis, dados:{mid, de:u.nome, lendaria:op.nome}});
  M.toast(`👑 ${u.nome}: ${op.nome}.`);
}
const voltar = (mid, k) => mudar(mid, k, st => { if (!st.ult) return false; Object.assign(st, st.ult); delete st.ult; delete st.jan; delete st.uso; });
/* bolinhas: gastar ou devolver uma */
const ponto = (mid, k, q, d) => mudar(mid, k, (st, c) => { const max = q === 'r' ? c.mr : c.ma; st[q] = Math.max(0, Math.min(max, Math.min(max, +st[q] || 0) + d)); });
/* gasta uma Resistência Lendária; false = não tem */
function gastarRes(mid, k){
  let resta = 0; const ok = mudar(mid, k, (st, c) => { if (c.r < 1) return false; st.r = (+st.r || 0) + 1; resta = c.r - 1; });
  if (!ok){ M.toast('Sem Resistência Lendária.'); return false; }
  const u = achar(mid, k); M.evento({texto:`${u.nome} usou Resistência Lendária`, segredo:!u.vis, dados:{mid, de:u.nome, lendaria:'Resistência Lendária'}});
  M.toast(`👑 ${u.nome} passou com Resistência Lendária (${resta === 1 ? 'resta 1' : 'restam ' + resta}).`); return true;
}
/* botão 👑 de quem falhou. id = token (ou entrada da fila); onde = 'area' | 'ef' | 'contra'; ref = o que resolver */
function botaoRes(mid, id, onde, ref){
  const doc = M.mestre() && M.doc(mid); if (!doc) return '';
  const u = unidades(mid, doc, M.fila(doc, mid)).find(y => (y.t && y.t.id === id) || y.x.id === id); if (!u || !u.F.res) return '';
  const c = conta(mid, doc, u); if (c.r < 1) return ' <span class="muted small">(sem Resistência Lendária)</span>';
  return ` <button type="button" class="btn sm" data-lend="res" data-mid="${h(mid)}" data-k="${h(u.k)}" data-onde="${h(onde)}" data-ref="${h(ref)}" title="Gasta 1 Resistência Lendária e passa na resistência">👑 Passar com Resistência Lendária (${c.r})</button>`;
}

/* ---------- tela ---------- */
const pontos = (mid, u, q, livres, max, rot) => `<span class="lend-pts" role="group" aria-label="${h(rot)} de ${h(u.nome)}: ${livres} de ${max}">${Array.from({length:max}, (_, i) => { const cheio = i < livres;
  return `<button type="button" class="lend-p${cheio ? ' on' : ''}" data-lend="p" data-mid="${h(mid)}" data-k="${h(u.k)}" data-q="${q}" data-d="${cheio ? 1 : -1}" title="${cheio ? 'Gastar' : 'Devolver'} 1 (${h(rot)})" aria-label="${cheio ? 'Gastar' : 'Devolver'} 1: ${h(rot)}"></button>`; }).join('')}</span>`;
/* dentro da criatura na fila */
function linha(mid, x){
  const doc = M.mestre() && x.mon && M.doc(mid); if (!doc) return '';
  const us = unidades(mid, doc, [x]).filter(u => !u.caido);
  return us.map(u => { const c = conta(mid, doc, u);
    return `<div class="lend-l small">${us.length > 1 ? `<b>${h(u.nome)}</b>` : ''}${c.ma ? `<span>👑 Ações ${pontos(mid, u, 'a', c.a, c.ma, 'Ações lendárias')}</span>` : ''}${c.mr ? `<span>🛡️ Resistências ${pontos(mid, u, 'r', c.r, c.mr, 'Resistências lendárias')}</span>` : ''}${c.temCovil ? `<label title="No covil, um uso a mais"><input type="checkbox" data-lend-covil="${h(u.k)}" data-mid="${h(mid)}"${c.covil ? ' checked' : ''}> no covil</label>` : ''}</div>`; }).join('');
}
/* "Fim do turno de X": quem pode agir */
function janela(mid){
  const doc = M.mestre() && M.doc(mid), J = doc && doc.lendJan; if (!J) return '';
  return unidades(mid, doc, M.fila(doc, mid)).filter(u => u.F.ac && !u.caido && u.x.id !== J.quem && !L.fora[J.id + u.k]).map(u => {
    const c = conta(mid, doc, u), usou = c.st.jan === J.id, d = `data-mid="${h(mid)}" data-k="${h(u.k)}"`, topo = `👑 Fim do turno de <b>${h(J.de)}</b>`;
    if (usou){ const op = u.F.ac.ops[c.st.uso]; if (!op) return '';
      const rs = rolaveis(u.F, op);
      return `<div class="cmb-emp lend-j"><div>${topo}: <b>${h(u.nome)}</b> usou <b>${h(op.nome)}</b>.</div><div class="small">${h(op.txt)}</div>
        <div class="row" style="gap:6px;margin-top:4px">${rs.map(l => { const at = M.temAtaque(l), i = [op.txt, ...u.F.outras].indexOf(l); return `<button type="button" class="btn sm pri" data-lend="rolar" ${d} data-i="${i}">${at ? '🎲' : '💥'} ${h(nomeDe(l))}</button>`; }).join('')}
        ${c.st.ult ? `<button type="button" class="btn sm" data-lend="voltar" ${d}>↩ Desfazer</button>` : ''}<button type="button" class="btn sm" data-lend="fora" ${d} data-j="${h(J.id)}">Fechar</button></div></div>`; }
    const inc = incapaz(u); if (inc) return '';
    const ps = u.F.ac.ops.map((op, i) => ({op, i, p:pode(doc, u, c, i)})); if (!ps.some(x => x.p.ok)) return '';
    const antes = u.x.id === doc.vez, n = antes ? +c.st.pre || 0 : c.a;
    return `<div class="cmb-emp lend-j"><div>${topo}: <b>${h(u.nome)}</b> pode usar uma ação lendária (${n === 1 ? 'resta 1 uso' : 'restam ' + n + ' usos'}).${antes ? ' <span class="muted small">Acontece antes do turno desta criatura e não gasta os usos novos.</span>' : ''}</div>
      <div class="row" style="gap:6px;margin-top:4px">${ps.map(({op, i, p}) => `<button type="button" class="btn sm" data-lend="usar" ${d} data-i="${i}"${p.ok ? '' : ' disabled'} title="${h(p.ok ? op.txt : p.why)}">${h(op.nome)}${op.custo > 1 ? ` (${op.custo} usos)` : ''}</button>`).join('')}
      <button type="button" class="btn sm" data-lend="fora" ${d} data-j="${h(J.id)}">Não usar</button></div></div>`; }).join('');
}

document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-lend]'); if (!t || !M.mestre()) return;
  const {lend:a, mid, k} = t.dataset;
  if (a === 'p') ponto(mid, k, t.dataset.q === 'r' ? 'r' : 'a', +t.dataset.d);
  else if (a === 'usar') usar(mid, k, +t.dataset.i);
  else if (a === 'voltar') voltar(mid, k);
  else if (a === 'fora'){ L.fora[t.dataset.j + k] = true; M.render(); }
  else if (a === 'rolar'){ const u = achar(mid, k), st = u && estado(M.doc(mid), u), op = u && u.F.ac.ops[st.uso], l = op && [op.txt, ...u.F.outras][+t.dataset.i]; if (!l) return;
    if (M.temAtaque(l)) M.rolarAtaque(u.en, u.nome, l); else M.area(u.en, u.nome, l); }
  else if (a === 'res'){ const {onde, ref} = t.dataset; if (M.aindaFalha(onde, mid, ref) && gastarRes(mid, k)) M.resolver(onde, mid, ref); }
});
document.addEventListener('change', e => { const el = e.target; if (!el.dataset || !el.dataset.lendCovil || !M.mestre()) return; const v = el.checked; mudar(el.dataset.mid, el.dataset.lendCovil, st => { st.covil = v; }); });

return {passar, herda, linha, janela, botaoRes, teste:{lerLinhas, ficha, rolaveis, unidades, conta}};
};
