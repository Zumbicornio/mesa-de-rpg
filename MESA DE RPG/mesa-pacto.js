/* ================= PACTO DA LÂMINA (Bruxo) =================
   Como a Fúria (mesa-furia.js) e a Língua Flamejante (mesa-chama.js), é exceção à regra de só lembrar: com a arma do pacto, o QG aplica
     Pacto da Lâmina   ação bônus: cria uma arma corpo a corpo simples ou marcial, ou vincula uma arma mágica da ficha. Proficiência, Carisma no
                       ataque e no dano (se for maior) e dano normal, necrótico, psíquico ou radiante (attacks no mesa.html);
     Lâmina Sedenta    2 ataques por ação, só com a arma do pacto (3 com a Lâmina Devoradora): mesa-acoes.js, M.lamina;
     Punição Mística   depois de acertar com ela, 1 vez por turno: gasta um espaço de pacto, 1d8 de energia + 1d8 por círculo;
     Sorvedouro de Vida  depois de acertar com ela, 1 vez por turno: +1d6 necrótico, psíquico ou radiante e, se quiser, 1 dado de vida para se curar.
   A arma criada não entra em c.armas: é um ataque a mais na ficha (id _pacto) enquanto o vínculo dura. Quem cria, troca e dispensa é o dono, sem
   aprovação; o dano extra vira um registro com o seu próprio 🎯 para o mestre, como o Ataque Furtivo.
   Banco: nada novo. Fica em estado/<dono>.chars[ficha].lamina = {on, base (chave de WEAPONS) ou ref (id em c.armas), dt (tipo de dano; '' = o da arma),
   at, pun, sor (turno em que cada dano extra saiu)}. O update do banco mescla os campos: dispensar grava on:false, nunca apaga.
   M = {h, sg, toast, render, mestre, chars, isMine, myId, bruto(c), efetiva(c), derive(c), esc(c), bases (WEAPONS), magica(c, w), turno(c), feed, registrar,
        rollFormula(f, crit), bonus(c), marcaBonus(e, ch, o), mudar(c, fn), incapaz(id), caido(c), dv(c)} */
window.MESA_PACTO = function(M){
'use strict';
const h = M.h, TIPOS = ['necrótico', 'psíquico', 'radiante'], ID = '_pacto', VALE = 3 * 60e3, SS = 'mesa-pacto-fora', PADRAO = 'espada_longa';
const P = {fora:(() => { try { return JSON.parse(sessionStorage.getItem(SS) || '{}') || {}; } catch { return {}; } })(), ocup:new Set(), sel:{}};
const ficha = id => M.chars().find(c => c.id === id);
const tem = (c, n) => { try { return M.esc(c).includes(n); } catch { return false; } };
const bruta = c => { const l = c && M.bruto(c).lamina; return l && l.on ? l : null; };
const bases = () => Object.entries(M.bases).filter(([, b]) => !b.dist).sort((a, b) => a[1].nome.localeCompare(b[1].nome, 'pt'));
const magicas = c => (c.armas || []).filter(w => M.magica(c, w));

/* a arma do pacto valendo agora: {ref (id do ataque), nome, dt, criada (a arma a mais, ou null)} ou null */
function ativa(c){
  const l = bruta(c); if (!l || !tem(c, 'Pacto da Lâmina')) return null;
  const dt = TIPOS.includes(l.dt) ? l.dt : '';
  if (l.ref){ const w = (c.armas || []).find(x => x.id === l.ref); return w && M.magica(c, w) ? {ref:w.id, nome:w.nome, dt, criada:null} : null; }
  const b = M.bases[l.base]; if (!b || b.dist) return null;
  return {ref:ID, nome:b.nome, dt, criada:{...b, props:[...b.props], id:ID, nome:b.nome, base:l.base, bonus:0, alc:b.alc || '', obs:''}};
}
/* ataques por ação de Ataque com a arma do pacto: {ref, n} ou null */
function ataques(c){ const a = ativa(c); return a ? {ref:a.ref, n:tem(c, 'Lâmina Sedenta') ? tem(c, 'Lâmina Devoradora') ? 3 : 2 : 1} : null; }

function podeVincular(c){
  if (M.caido(c)) return {ok:false, motivo:'Está com 0 PV.'};
  const x = M.incapaz(c.id); if (x) return {ok:false, motivo:'Não dá para agir: está ' + x + '.'};
  const b = M.bonus(c); return !b || b.ok ? {ok:true, motivo:''} : {ok:false, motivo:'Ação bônus já usada neste turno.'};
}
/* v = 'b:<chave de WEAPONS>' (criar) ou 'r:<id da arma>' (vincular uma arma mágica) */
async function vincular(c, v){
  if (!c || !M.isMine(c)) return false;
  const e = M.efetiva(c); if (!tem(e, 'Pacto da Lâmina')) return false;
  const [k, id] = String(v || 'b:' + PADRAO).split(/:(.*)/), w = k === 'r' ? magicas(e).find(x => x.id === id) : null, b = k === 'b' ? M.bases[id] : null;
  if (!w && (!b || b.dist)){ M.toast('Escolha uma arma corpo a corpo ou uma arma mágica da ficha.'); return false; }
  const p = podeVincular(c); if (!p.ok){ M.toast(p.motivo); return false; }
  const bt = M.bonus(c), nome = w ? w.nome : b.nome;
  await M.mudar(c, s => { const l = s.lamina || {}; if (bt && bt.ch) M.marcaBonus(s, bt.ch, w ? 'vinculou a arma do pacto' : 'criou a arma do pacto');
    s.lamina = {on:true, base:w ? '' : id, ref:w ? w.id : '', dt:l.dt || '', at:Date.now(), pun:l.pun || '', sor:l.sor || ''}; });
  delete P.sel[c.id];
  M.toast(`⚔️ ${nome}: ${w ? 'vinculada como' : 'criada como'} arma do pacto de ${c.nome}.`); M.render(); return true;
}
async function dispensar(c){
  if (!c || !M.isMine(c) || !bruta(c)) return false;
  await M.mudar(c, s => { s.lamina = {...(s.lamina || {}), on:false}; }); M.toast('A arma do pacto foi dispensada.'); M.render(); return true;
}
async function mudarTipo(c, dt){
  if (!c || !M.isMine(c) || !bruta(c)) return false;
  await M.mudar(c, s => { s.lamina = {...(s.lamina || {}), dt:TIPOS.includes(dt) ? dt : ''}; }); M.render(); return true;
}

/* ---------- dano extra depois do acerto ---------- */
const chaveTurno = c => { const t = M.turno(c); return t ? t.chave + '|' + t.rod + '|' + t.vez : ''; };
const jaSaiu = (rid, k) => (M.feed() || []).some(x => x && x.lamina === rid + '|' + k);
const serve = (r, c) => !!r && r.tipo === 'ataque' && !!r.pacto && !r.semAtaque && !r.desfeita && r.nat !== 1 && r.acertou !== false && !!c && c.id === r.charId;
/* espaço de pacto livre: {circ, livres} ou null */
function espaco(c, d){ const p = d.magia && d.magia.pacto; if (!p) return null; const n = p.qtd - Math.min(p.qtd, +M.bruto(c).pacto || 0); return n > 0 ? {circ:p.circ, livres:n} : null; }
/* o que dá para usar depois deste ataque: [{k:'pun'|'sor', f, ...}] */
function opcoes(c, r){
  if (!serve(r, c)) return [];
  const e = M.efetiva(c), l = M.bruto(c).lamina || {}, ch = chaveTurno(c), out = [];
  if (tem(e, 'Punição Mística') && !(ch && l.pun === ch) && !jaSaiu(r.id, 'pun')){ const s = espaco(c, M.derive(e)); if (s) out.push({k:'pun', f:(1 + s.circ) + 'd8', circ:s.circ, livres:s.livres}); }
  if (tem(e, 'Sorvedouro de Vida') && !(ch && l.sor === ch) && !jaSaiu(r.id, 'sor')) out.push({k:'sor', f:'1d6', dv:M.dv(c)});
  return out;
}
async function usar(rid, k, op){
  op = op || {}; const r = (M.feed() || []).find(x => x && x.id === rid), c = r && ficha(r.charId), chv = rid + '|' + k;
  if (!c || !M.isMine(c) || P.ocup.has(chv)) return null;
  const o = opcoes(c, r).find(x => x.k === k); if (!o){ M.toast(k === 'pun' ? 'Punição Mística: já usada neste turno ou sem espaço de pacto.' : 'Sorvedouro de Vida: já usado neste turno.'); return null; }
  const x = M.incapaz(c.id); if (x){ M.toast('Não dá para agir: está ' + x + '.'); return null; }
  P.ocup.add(chv);
  try {
    const crit = r.nat >= (r.critMin || 20), F = M.rollFormula(o.f, crit) || {total:0, dados:[]}, ch = chaveTurno(c);
    const cura = k === 'sor' && op.curar && o.dv && !o.dv.erro ? o.dv : null, Q = cura ? M.rollFormula('1d' + cura.dado) : null, pv = Q ? Math.max(1, Q.total + cura.cm) : 0;
    await M.mudar(c, (s, d) => { s.lamina = {...(s.lamina || {}), [k]:ch};
      if (k === 'pun') s.pacto = Math.min(d.magia.pacto.qtd, (+s.pacto || 0) + 1);
      if (cura){ s.dvGasto = Math.min(cura.tot, (+s.dvGasto || 0) + 1); s.dano = Math.max(0, (+s.dano || 0) - pv); } });
    const s = {charId:c.id, nome:c.nome, rot:(k === 'pun' ? '⚔️ Punição Mística' : '🩸 Sorvedouro de Vida') + (crit ? ' (crítico: dados em dobro)' : ''), tipo:'ataque', semAtaque:true, furiaExtra:true, lamina:chv,
      formula:o.f, dados:F.dados, mod:0, total:F.total, danoN:F.total, danoTipo:k === 'pun' ? 'energia' : TIPOS.includes(op.tipo) ? op.tipo : TIPOS[0], at:Date.now(),
      texto:k === 'pun' ? `gastou 1 espaço de pacto (${o.circ}º círculo). Pode deixar o alvo Caído, se ele for Enorme ou menor` : cura ? `gastou 1 dado de vida e recuperou ${pv} PV (d${cura.dado} [${Q.dados.join(', ')}]${cura.cm ? ' ' + M.sg(cura.cm) : ''})` : ''};
    if (r.alvo) s.alvo = {...r.alvo}; if (r.mid) s.mid = r.mid; if (r.para) s.para = r.para;
    M.registrar(s); M.render(); return s;
  } finally { P.ocup.delete(chv); }
}
/* botões de um ataque que acertou (aviso do jogador e quadro Ataques) */
function botoes(r, L){
  return L.map(o => o.k === 'pun' ? `<button type="button" class="btn sm pri" data-pacto="pun" data-rid="${h(r.id)}" title="Gasta 1 espaço de pacto do ${o.circ}º círculo (${o.livres} livre${o.livres > 1 ? 's' : ''})">⚔️ Punição Mística · ${o.f} energia</button>`
    : `<span class="row" style="gap:6px;align-items:center"><select class="btn sm" style="width:auto" id="pacto-t-${h(r.id)}" aria-label="Tipo de dano do Sorvedouro de Vida">${TIPOS.map(t => `<option>${t}</option>`).join('')}</select>${o.dv && !o.dv.erro ? `<label class="small"><input type="checkbox" id="pacto-c-${h(r.id)}"> gastar 1 dado de vida para se curar</label>` : ''}<button type="button" class="btn sm pri" data-pacto="sor" data-rid="${h(r.id)}">🩸 Sorvedouro de Vida · 1d6</button></span>`).join(' ');
}
function alertasJog(){
  if (M.mestre()) return [];
  const out = [], agora = Date.now();
  (M.feed() || []).forEach(r => {
    if (!r || !r.pacto || agora - (r.at || 0) > VALE || P.fora[r.id]) return;
    const c = ficha(r.charId); if (!c || !M.isMine(c) || c.ownerId !== M.myId()) return;
    const L = opcoes(c, r); if (!L.length) return;
    out.push({id:c.id, k:'pacto', ic:'⚔️', txt:`${h(c.nome)} ${r.acertou ? 'acertou' : 'atacou'} ${h(r.alvo && r.alvo.nome || 'o alvo')} com a arma do pacto${r.acertou ? '' : ' (se acertou)'}. Usar dano extra?`,
      btn:`${botoes(r, L)} <button type="button" class="btn sm" data-pacto="nao" data-rid="${h(r.id)}">Agora não</button>`});
  });
  return out;
}

/* ---------- quadro Ataques ---------- */
function painel(c){
  const e = M.efetiva(c); if (!tem(e, 'Pacto da Lâmina')) return '';
  const a = ativa(e), l = M.bruto(c).lamina || {}, meu = M.isMine(c), p = podeVincular(c), n = ataques(e), mg = magicas(e);
  const at = P.sel[c.id] || (l.ref ? 'r:' + l.ref : 'b:' + (l.base || PADRAO)), op = (v, t) => `<option value="${h(v)}"${v === at ? ' selected' : ''}>${h(t)}</option>`;
  const esc = !meu ? '' : `<span class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><select class="btn sm" style="width:auto" data-pacto-sel="${h(c.id)}" aria-label="Arma do pacto"><optgroup label="Criar uma arma">${bases().map(([k, b]) => op('b:' + k, `${b.nome} (${b.dado})`)).join('')}</optgroup>${mg.length ? `<optgroup label="Vincular uma arma mágica">${mg.map(w => op('r:' + w.id, w.nome)).join('')}</optgroup>` : ''}</select><button type="button" class="btn sm${a ? '' : ' pri'}" data-pacto="vincular" data-id="${h(c.id)}" title="${h(p.ok ? 'Ação bônus' : p.motivo)}"${p.ok ? '' : ' disabled'}>${a ? 'Trocar' : '⚔️ Criar ou vincular'}</button></span>`;
  const tipo = !a || !meu ? (a && a.dt ? ` · dano ${h(a.dt)}` : '') : ` <label class="small" style="display:inline-flex;gap:6px;align-items:center;margin:0 0 0 8px">Dano <select class="btn sm" style="width:auto" data-pacto-dt="${h(c.id)}" aria-label="Tipo de dano da arma do pacto"><option value="">normal da arma</option>${TIPOS.map(t => `<option${a.dt === t ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  /* o mestre não recebe o aviso do acerto: usa daqui, no último ataque */
  let ex = ''; if (a && meu && M.mestre()){ const r = (M.feed() || []).find(x => x && x.pacto && x.charId === c.id && Date.now() - (x.at || 0) < VALE), L = r ? opcoes(c, r) : []; if (L.length) ex = `<div style="margin-top:6px">${botoes(r, L)}</div>`; }
  return `<div class="li" style="align-items:center;flex-wrap:wrap"><span style="flex:1 1 260px"><b>⚔️ Pacto da Lâmina</b>${a ? ` · ${h(a.nome)}` : ''}${tipo}<br><span class="small muted">${a ? `Arma do pacto: proficiência e Carisma no ataque e no dano, se for maior.${n && n.n > 1 ? ` ${n.n} ataques por ação, só com ela.` : ''}` : 'Ação bônus: cria uma arma corpo a corpo ou vincula uma arma mágica sua. Ela entra nos ataques da ficha.'}${a && !p.ok || !a && !p.ok ? ` <b>${h(p.motivo)}</b>` : ''}</span></span>
    <span class="row" style="gap:6px;flex-wrap:wrap;align-items:center">${esc}${a && meu ? `<button type="button" class="btn sm" data-pacto="dispensar" data-id="${h(c.id)}">Dispensar</button>` : ''}</span>${ex}</div>`;
}
/* no quadro "O que fazer agora", durante o combate */
function agora(c){
  const e = M.efetiva(c); if (!M.turno(c) || !tem(e, 'Pacto da Lâmina') || ativa(e) || !podeVincular(c).ok) return null;
  const l = M.bruto(c).lamina || {}, v = l.ref && magicas(e).some(w => w.id === l.ref) ? 'r:' + l.ref : 'b:' + (l.base || PADRAO), nome = v[0] === 'r' ? (e.armas || []).find(w => w.id === l.ref).nome : M.bases[v.slice(2)].nome;
  return {k:'pacto', ic:'⚔️', txt:`<b>Você pode criar a arma do pacto</b> (ação bônus). <span class="muted small">Para outra arma, use o quadro Ataques da ficha.</span>`, btn:`<button type="button" class="btn sm pri" data-pacto="vincular" data-id="${h(c.id)}" data-v="${h(v)}">⚔️ ${h(nome)}</button>`};
}

document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('[data-pacto]'); if (!b || b.disabled) return;
  const a = b.dataset.pacto, rid = b.dataset.rid, c = b.dataset.id && ficha(b.dataset.id);
  if (a === 'nao'){ P.fora[rid] = 1; try { sessionStorage.setItem(SS, JSON.stringify(P.fora)); } catch {} M.render(); }
  else if (a === 'pun') usar(rid, 'pun');
  else if (a === 'sor'){ const t = document.getElementById('pacto-t-' + rid), k = document.getElementById('pacto-c-' + rid); usar(rid, 'sor', {tipo:t ? t.value : '', curar:!!(k && k.checked)}); }
  else if (a === 'vincular' && c){ const s = b.dataset.v ? null : b.parentElement.querySelector('[data-pacto-sel]'); vincular(c, b.dataset.v || (s ? s.value : '')); }
  else if (a === 'dispensar' && c) dispensar(c);
});
document.addEventListener('change', ev => {
  const t = ev.target; if (!t || !t.dataset) return;
  if (t.dataset.pactoSel) P.sel[t.dataset.pactoSel] = t.value;
  else if (t.dataset.pactoDt) mudarTipo(ficha(t.dataset.pactoDt), t.value);
});
return {ID, TIPOS, ativa, ataques, vincular, dispensar, mudarTipo, podeVincular, opcoes, usar, alertasJog, painel, agora};
};
