/* ================= GOLPE DIVINO (Paladino) =================
   Regra de 2024: ação bônus logo depois de acertar com arma corpo a corpo ou ataque desarmado. 2d8 radiante, +1d8 por círculo acima do 1º,
   +1d8 contra Corruptor ou Morto-vivo; no acerto crítico, os dados dobram. Golpe do Paladino (nível 2): fica sempre preparado e sai
   1 vez por descanso longo sem gastar espaço (recurso 'golpe' do CLASS_RES).
   1. Jogador: o acerto corpo a corpo do paladino (r.cac, do rolExec; r.acertou do pedido aprovado) vira um aviso com o círculo. Usar gasta a
      ação bônus e o espaço (ou o uso grátis) e rola o dano na hora, sem pedido: registro {tipo:'ataque', semAtaque, golpe:<id do ataque>,
      alvo, danoN (radiante), mais:{n, dados} (o +1d8, que só vale contra Corruptor ou Morto-vivo)}.
   2. Mestre (mesa-dano.js): o 🎯 do ataque soma o Golpe Divino (com o +1d8 se a ficha do monstro for Corruptor ou Morto-vivo). Se o dano do
      ataque já foi aplicado, o Golpe Divino ganha o seu próprio 🎯.
   M = {h, toast, render, mestre, chars, isMine, myId, feed, registrar, rollFormula(f, crit), bonus(c), marcaBonus(e, ch, o), mudar(c, fn),
        espacos(c), gastar(c, v, fn), recurso(c, k), incapaz(id), pode(c)} */
window.MESA_GOLPE = function(M){
'use strict';
const h = M.h, VALE = 3 * 60e3, SS = 'mesa-golpe-fora';
const G = {fora:(() => { try { return JSON.parse(sessionStorage.getItem(SS) || '{}') || {}; } catch { return {}; } })(), ocup:new Set()};
const guardar = () => { try { sessionStorage.setItem(SS, JSON.stringify(G.fora)); } catch {} };
const ehCorrMv = tipo => /morto-vivo|morta-viva|corruptor|undead|fiend/i.test(String(tipo || ''));
const de = rid => (M.feed() || []).find(x => x && x.golpe === rid) || null;
const formula = circ => (1 + Math.max(1, +circ || 1)) + 'd8';

/* o ataque que pode virar Golpe Divino: corpo a corpo, de personagem, sem erro conhecido, contra um monstro (ou sem alvo) */
function serve(r, c){
  return !!r && r.tipo === 'ataque' && !!r.cac && !r.mon && !r.golpe && !r.semAtaque && !r.desfeita && r.nat !== 1 && r.acertou !== false && !!c && c.id === r.charId
    && !String((r.alvo && r.alvo.tid) || '').startsWith('pj:');
}
/* círculos que dá para usar: o uso grátis primeiro, depois os espaços livres (Pacto conta) */
function opcoes(c){
  const out = [], g = M.recurso(c, 'golpe');
  if (g && g.livres > 0) out.push({v:'gratis', circ:1, rot:'1º círculo, sem espaço'});
  (M.espacos(c) || []).forEach(o => out.push({v:o.v, circ:o.circ, rot:o.rot}));
  return out;
}

/* ---------- jogador ---------- */
function alertasJog(){
  if (M.mestre()) return [];
  const out = [], agora = Date.now(), F = M.feed() || [];
  F.forEach(r => {
    if (!r || r.tipo !== 'ataque' || !r.cac || agora - (r.at || 0) > VALE || G.fora[r.id]) return;
    const c = M.chars().find(x => x.id === r.charId);
    if (!c || !M.isMine(c) || c.ownerId !== M.myId() || !M.pode(c) || !serve(r, c) || F.some(x => x && x.golpe === r.id)) return;
    const b = M.bonus(c); if (b && !b.ok) return;
    const ops = opcoes(c); if (!ops.length) return;
    const crit = r.nat >= (r.critMin || 20), alvo = r.alvo && r.alvo.nome ? r.alvo.nome : 'o alvo';
    out.push({id:c.id, k:'golpe', ic:'⚡', txt:`${h(c.nome)} ${r.acertou ? 'acertou' : 'atacou'} ${h(alvo)}${crit ? ' com um crítico' : ''}${r.acertou ? '' : ' (se acertou)'}. Golpe Divino (ação bônus): radiante${crit ? ', dados dobrados' : ''}, +1d8 contra Corruptor ou Morto-vivo. Usar?`,
      btn:`<select class="btn sm" id="golpe-c-${h(r.id)}" aria-label="Círculo do Golpe Divino">${ops.map(o => `<option value="${h(o.v)}">${h(o.rot)} · ${formula(o.circ)}</option>`).join('')}</select> <button class="btn pri" data-golpe="usar" data-rid="${h(r.id)}">⚡ Golpe Divino</button> <button class="btn sm" data-golpe="nao" data-rid="${h(r.id)}">Agora não</button>`});
  });
  return out;
}
async function usar(rid, v){
  const r = (M.feed() || []).find(x => x && x.id === rid), c = r && M.chars().find(x => x.id === r.charId);
  if (!r || !c || !M.isMine(c) || !M.pode(c) || !serve(r, c) || de(rid) || G.ocup.has(rid)) return null;
  const x = M.incapaz(c.id); if (x){ M.toast('Não dá para agir: está ' + x + '.'); return null; }
  const b = M.bonus(c); if (b && !b.ok){ M.toast('Ação bônus já usada neste turno: sem Golpe Divino.'); return null; }
  const ops = opcoes(c), op = ops.find(o => o.v === v) || ops[0]; if (!op){ M.toast('Sem espaço de magia para o Golpe Divino.'); return null; }
  G.ocup.add(rid);
  try {
    const marca = e => { if (b && b.ch) M.marcaBonus(e, b.ch, 'Golpe Divino'); };
    let pago = '';
    if (op.v === 'gratis'){ await M.mudar(c, e => { e.recursos ||= {}; e.recursos.golpe = (+e.recursos.golpe || 0) + 1; marca(e); }); pago = 'sem gastar espaço (Golpe do Paladino)'; }
    else { pago = await M.gastar(c, op.v, marca); if (!pago){ M.toast('Sem espaço de magia para o Golpe Divino.'); return null; } }
    const crit = r.nat >= (r.critMin || 20), f = formula(op.circ), X = M.rollFormula(f, crit) || {total:0, dados:[]}, Y = M.rollFormula('1d8', crit) || {total:0, dados:[]};
    const s = {charId:c.id, nome:c.nome, rot:'⚡ Golpe Divino', tipo:'ataque', semAtaque:true, golpe:r.id, circ:op.circ, formula:f + (crit ? ' ×2' : ''), dados:X.dados, mod:0,
      total:X.total, danoN:X.total, danoTipo:'radiante', mais:{n:Y.total, dados:Y.dados}, crit, at:Date.now(),
      extra:`dano ${f}${crit ? ' ×2' : ''} [${X.dados.join(', ')}] = ${X.total} radiante · +1d8${crit ? ' ×2' : ''} [${Y.dados.join(', ')}] = ${Y.total} se for Corruptor ou Morto-vivo · ${op.circ}º círculo, ${pago}`};
    if (r.alvo) s.alvo = {...r.alvo}; if (r.mid) s.mid = r.mid; if (r.para) s.para = r.para;
    M.registrar(s);
    M.toast(`⚡ Golpe Divino: +${X.total} radiante${r.alvo && r.alvo.nome ? ' em ' + r.alvo.nome : ''} (o mestre soma no dano do ataque).`);
    M.render(); return s;
  } finally { G.ocup.delete(rid); }
}

/* ---------- mestre (mesa-dano.js) ---------- */
/* dano do Golpe Divino de um ataque contra um monstro do tipo dado: {s, n, txt} */
function parte(rid, tipoMon){
  const s = de(rid); if (!s) return null;
  const m = ehCorrMv(tipoMon) && s.mais ? +s.mais.n || 0 : 0, n = (+s.danoN || 0) + m;
  return {s, n, txt:`⚡ Golpe Divino +${n} radiante${m ? ' (com o +1d8 contra ' + (/corruptor|fiend/i.test(tipoMon) ? 'Corruptor' : 'Morto-vivo') + ')' : ''}`};
}
/* o próprio registro do Golpe Divino, aplicado à parte: o +1d8 se o alvo for Corruptor ou Morto-vivo */
const mais = (s, tipoMon) => s && s.golpe && s.mais && ehCorrMv(tipoMon) ? +s.mais.n || 0 : 0;

document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('[data-golpe]'); if (!b) return;
  const rid = b.dataset.rid;
  if (b.dataset.golpe === 'nao'){ G.fora[rid] = 1; guardar(); M.render(); return; }
  if (b.dataset.golpe === 'usar'){ const sel = document.getElementById('golpe-c-' + rid); usar(rid, sel ? sel.value : ''); }
});

return {alertasJog, usar, opcoes, serve, parte, mais, de, ehCorrMv, formula};
};
