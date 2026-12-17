/* ================= O QUE FAZER AGORA (topo da ficha do jogador) =================
   Só para o dono da ficha, e só lê o que a Mesa já tem (nada novo no banco). Ordem: o que trava o jogo primeiro.
   1. Vez no combate, iniciativa, teste pedido, resistência de fim de turno, concentração, Sem cura, "você é o próximo".
   2. Pedidos recusados (com o motivo; "Entendi" guarda no aparelho) e pedidos esperando o mestre.
   3. Condições e efeitos ativos; espaços de magia e recursos zerados.
   Os alertas do topo da página (M.alertas) deste personagem entram aqui e saem de lá enquanto a ficha está aberta.
   M = {h, alertas(c), combates(), ordem(doc, mid), semCura(c), pedidos(c), descrever(i, c), emLote(), falhaLote(c), cond(c), chips(efs), conc(c), magia(c), est(c), recursos(c), render} */
window.MESA_AGORA = function(M){
'use strict';
const h = M.h, CH = 'mesa-recusa-vista', DIAS = 7, MAX_CEL = 3;
let aberto = '';
const vistas = () => { try { const v = JSON.parse(localStorage.getItem(CH) || '[]'); return Array.isArray(v) ? v : []; } catch (e){ return []; } };
const juntar = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1];

function itens(c){
  const vez = [], prox = [], fim = [];
  Object.entries(M.combates()).forEach(([mid, doc])=>{
    if (!doc || !doc.ativo || !doc.vez) return;
    const com = M.ordem(doc, mid).com, eu = com.findIndex(x=>x.id === 'pj:' + c.id), k = com.findIndex(x=>x.id === doc.vez);
    if (eu < 0 || k < 0) return;
    if (eu === k) vez.push({k:'vez', urg:true, ic:'⚔️', txt:`<b>É a sua vez!</b> <span class="muted small">Rodada ${h(doc.rodada || 1)}</span>`});
    else if ((k + 1) % com.length === eu) prox.push({k:'proximo', ic:'⏭️', txt:`<b>Você é o próximo.</b> <span class="muted small">Agora é a vez de ${h(com[k].nome)}.</span>`});
  });
  const alertas = M.alertas(c).map(a=>({k:a.k, urg:true, ic:a.ic, txt:`<b>${a.txt}</b>`, btn:a.btn}));
  const semCura = M.semCura(c);
  if (semCura) alertas.push({k:'semcura', urg:true, ic:'🩸', txt:'<b>O mestre marcou Sem cura.</b> Você não recupera pontos de vida até o mestre tirar a condição.', btn:`<button class="btn sm" data-act="semcura-ok" data-id="${h(c.id)}">Entendi</button>`});

  const P = M.pedidos(c), v = vistas(), lim = Date.now() - DIAS * 864e5;
  P.filter(i=>i.status === 'rejeitado' && !v.includes(i.id) && (Date.parse(i.resolvedAt || i.at) || 0) > lim).forEach(i=>
    fim.push({k:'recusado', ic:'❌', txt:`<b>O mestre recusou:</b> ${h(M.descrever(i, c))}${i.motivoRejeicao ? `<br><span class="small">Motivo: ${h(i.motivoRejeicao)}</span>` : ''}`, btn:`<button class="btn sm" data-agora="recusa" data-id="${h(i.id)}">Entendi</button>`}));
  const pen = P.filter(i=>i.status === 'pendente');
  if (pen.length){ const n = pen.length, lista = pen.slice(0, 3).map(i=>h(M.descrever(i, c))).join('; ') + (n > 3 ? ` e mais ${n - 3}` : '');
    fim.push({k:'pendente', ic:'⏳', txt:`<b>${n === 1 ? '1 mudança esperando' : n + ' mudanças esperando'} o mestre${M.emLote() ? ' (fim da sessão)' : ''}:</b> ${lista}${M.falhaLote(c) ? '<br><span class="small">Alguma delas não pôde ser aplicada.</span>' : ''}`,
      btn:'<button class="btn sm" data-act="tab" data-tab="solicitacoes">Ver</button>'}); }

  const cd = M.cond(c), efs = cd.efs.filter(e=>!(semCura && e.k === 'semcura')), velhas = cd.velhas.filter(x=>!(semCura && x.k === 'semcura')), conc = M.conc(c);
  const lem = efs.filter(e=>!e.k && e.lembrete).map(e=>`${h(e.nome)}: ${h(e.lembrete)}`);
  const ch = M.chips(efs) + velhas.map(x=>`<span class="ef-chip">${h(x.ico)} ${h(x.nome)}</span>`).join('') + (conc ? `<span class="ef-chip">🧠 Concentrando em ${h(conc)}</span>` : '');
  if (ch) fim.push({k:'efeitos', ic:'✨', txt:`<span class="agora-chips"><b>Ativo em você:</b> ${ch}</span>${lem.length ? `<span class="small muted">${lem.join(' · ')}</span>` : ''}`});

  const mg = M.magia(c), e = M.est(c), zero = [];
  if (mg && mg.pacto){ if (mg.pacto.qtd > 0 && (e.pacto || 0) >= mg.pacto.qtd) zero.push('sem espaços de pacto'); }
  else if (mg){ const t = (mg.slots || []).map((n, i)=>n > 0 ? [i + 1, n - ((e.espacos || [])[i] || 0)] : null).filter(Boolean), z = t.filter(x=>x[1] <= 0).map(x=>x[0] + 'º');
    if (z.length) zero.push(z.length === t.length && t.length > 1 ? 'sem nenhum espaço de magia' : `sem espaços de ${juntar(z)} círculo`); }
  const rs = M.recursos(c).filter(r=>((e.recursos || {})[r.k] || 0) >= r.total).map(r=>h(r.nome));
  if (rs.length) zero.push('sem usos de ' + juntar(rs));
  if (zero.length) fim.push({k:'zerado', ic:'🪫', txt:(s=>s.charAt(0).toUpperCase() + s.slice(1))(zero.join(' · ')) + '. <span class="muted small">Volta com descanso.</span>'});
  return [...vez, ...alertas, ...prox, ...fim];
}
function view(c){
  const L = itens(c), mais = aberto === c.id, resto = L.length - MAX_CEL;
  if (!L.length) return '<div class="agora vazio small muted">✓ Nada pendente para você agora.</div>';
  return `<section class="panel agora${L[0].urg ? ' urg' : ''}${mais ? ' mais' : ''}" aria-label="O que fazer agora"><h3>O que fazer agora</h3>
    <ul class="ini-pend">${L.map(x=>`<li data-k="${x.k}"${x.urg ? ' class="urg"' : ''}><span class="ini-ic" aria-hidden="true">${x.ic}</span><span class="ini-txt">${x.txt}</span>${x.btn || ''}</li>`).join('')}</ul>
    ${resto > 0 ? `<button type="button" class="btn sm agora-mais" data-agora="mais" data-id="${h(c.id)}" aria-expanded="${mais}">${mais ? 'Ver menos' : `Ver mais (${resto})`}</button>` : ''}</section>`;
}
document.addEventListener('click', ev=>{
  const t = ev.target.closest && ev.target.closest('[data-agora]'); if (!t) return;
  if (t.dataset.agora === 'mais') aberto = aberto === t.dataset.id ? '' : t.dataset.id;
  else { try { localStorage.setItem(CH, JSON.stringify([...vistas(), t.dataset.id].slice(-100))); } catch (e){} }
  M.render();
});
return {view, itens};
};
