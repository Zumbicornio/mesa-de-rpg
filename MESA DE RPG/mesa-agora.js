/* ================= O QUE FAZER AGORA (topo da ficha do jogador) =================
   Só para o dono da ficha, e só lê o que a Mesa já tem (nada novo no banco). Ordem: o que trava o jogo primeiro.
   1. Vez no combate, iniciativa, teste pedido, resistência de fim de turno, concentração, Sem cura, "você é o próximo".
   2. Pedidos recusados (com o motivo; "Entendi" guarda no aparelho) e pedidos esperando o mestre.
   3. Condições e efeitos ativos; espaços de magia e recursos zerados.
   Os alertas do topo da página (M.alertas) deste personagem entram aqui e saem de lá enquanto a ficha está aberta.
   4. "Completar a ficha" (quadro próprio): truques, preparadas, subclasse, estilo, Ordem, linhagem, maestrias, arma e munição; armadura e retrato como opcionais.
      Aberto na ficha do dono; recolhido para o mestre e na mini ficha da masmorra. O que já foi pedido aparece como "esperando o mestre".
   M = {comPedidos(c) (ficha com os pedidos pendentes somados), derive(c), mae(c), falta(c), municoes(c), ir(id, tipo, filtro), h, alertas(c), combates(), ordem(doc, mid), semCura(c), pedidos(c), descrever(i, c), emLote(), falhaLote(c), cond(c), chips(efs), conc(c), magia(c), est(c), recursos(c), render, furia(c) (convite para entrar em Fúria, em combate)} */
window.MESA_AGORA = function(M){
'use strict';
const h = M.h, CH = 'mesa-recusa-vista', DIAS = 7, MAX_CEL = 3;
let aberto = '';
const vistas = () => { try { const v = JSON.parse(localStorage.getItem(CH) || '[]'); return Array.isArray(v) ? v : []; } catch (e){ return []; } };
const juntar = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1];

/* sem = sem os alertas (na masmorra do celular eles já estão no topo da tela) */
function itens(c, sem){
  const vez = [], prox = [], fim = [];
  Object.entries(M.combates()).forEach(([mid, doc])=>{
    if (!doc || !doc.ativo || !doc.vez) return;
    const com = M.ordem(doc, mid).com, eu = com.findIndex(x=>x.id === 'pj:' + c.id), k = com.findIndex(x=>x.id === doc.vez);
    if (eu < 0 || k < 0) return;
    if (eu === k) vez.push({k:'vez', urg:true, ic:'⚔️', txt:`<b>É a sua vez!</b> <span class="muted small">Rodada ${h(doc.rodada || 1)}</span>`});
    else if ((k + 1) % com.length === eu) prox.push({k:'proximo', ic:'⏭️', txt:`<b>Você é o próximo.</b> <span class="muted small">Agora é a vez de ${h(com[k].nome)}.</span>`});
  });
  const alertas = (sem ? [] : M.alertas(c)).map(a=>({k:a.k, urg:true, ic:a.ic, txt:`<b>${a.txt}</b>`, btn:a.btn}));
  const fu = M.furia && M.furia(c); if (fu) prox.push(fu);
  const fs = M.forma && M.forma(c); if (fs) prox.push(fs); /* Forma Selvagem (mesa-forma.js) */
  const lf = M.chama && M.chama(c); if (lf) prox.push(lf); /* acender a Língua Flamejante (mesa-chama.js) */
  const pl = M.lamina && M.lamina(c); if (pl) prox.push(pl); /* criar a arma do pacto (mesa-pacto.js) */
  const semCura = M.semCura(c);
  if (semCura && !sem) alertas.push({k:'semcura', urg:true, ic:'🩸', txt:'<b>O mestre marcou Sem cura.</b> Você não recupera pontos de vida até o mestre tirar a condição.', btn:`<button class="btn sm" data-act="semcura-ok" data-id="${h(c.id)}">Entendi</button>`});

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
/* ---------- completar a ficha ---------- */
const pl = (n, um, varios) => n + ' ' + (n === 1 ? um : varios), falta = n => n === 1 ? 'Falta' : 'Faltam';
const bt = (c, rot, tipo, filtro) => `<button type="button" class="btn sm" data-agora="ir" data-id="${h(c.id)}" data-t="${tipo}" data-f="${filtro || ''}">${rot}</button>`;
/* o que falta numa ficha, sem olhar pedidos: [{k, n, tem, max, ...}] */
function buracos(c){
  const out = [], d = M.derive(c), mg = d.magia, ms = M.magiasDe(c).filter(s=>!s.extra), f = M.falta(c);
  if (f.subclasse) out.push({k:'subclasse', n:1});
  if (f.linhagem) out.push({k:'linhagem', n:1, nome:f.linhagem});
  if (f.ordem) out.push({k:'ordem', n:1, nome:f.ordem});
  if (f.estilo) out.push({k:'estilo', n:1});
  if (f.terreno) out.push({k:'terreno', n:1});
  M.esc(c).forEach(e=>{ if (e.falta) out.push({k:e.k, n:e.falta, tem:e.total - e.falta, max:e.total, nome:e.nome, curto:e.curto}); });
  if (mg){
    const tr = ms.filter(s=>+s.circ === 0).length, pr = ms.filter(s=>+s.circ > 0 && s.prep);
    if (tr < mg.truques) out.push({k:'truques', n:mg.truques - tr, tem:tr, max:mg.truques});
    if (pr.length < mg.preparadas && mg.maxCirc > 0) out.push({k:'preparadas', n:mg.preparadas - pr.length, tem:pr.length, max:mg.preparadas, circ:mg.maxCirc,
      conta:Array.from({length:mg.maxCirc}, (_, i)=>`${i + 1}º: ${pr.filter(s=>+s.circ === i + 1).length}`).join(' · '), soltas:ms.filter(s=>+s.circ > 0 && !s.prep).length});
  }
  const mae = M.mae(c); if (mae.falta) out.push({k:'maestria', n:mae.falta, tem:mae.total - mae.falta, max:mae.total});
  const es = M.esp ? M.esp(c) : {}; if (es.falta) out.push({k:'especializacao', n:es.falta, tem:es.total - es.falta, max:es.total});
  if (!(c.armas || []).length && c.classe !== 'monge' && (!mg || mg.tipo === 'meia' || mg.tipo === 'terco')) out.push({k:'arma', n:1});
  M.municoes(c).forEach(m=>out.push({k:'municao:' + m.arma, n:1, nome:m.nome, arma:m.arma}));
  if (f.armadura) out.push({k:'armadura', n:1, opc:true});
  const fe = M.ferr ? M.ferr(c) : {}; if (fe.falta) out.push({k:'ferramentas', n:fe.falta, opc:true}); /* mesa-ferramentas.js */
  if (!c.retrato) out.push({k:'retrato', n:1, opc:true});
  return out;
}
function pendencias(c){
  const antes = buracos(c), com = M.comPedidos(c), depois = com === c ? antes : buracos(com);
  return antes.map(a=>{ const b = depois.find(x=>x.k === a.k), n = b ? b.n : 0, esp = a.n - n, k = a.k.split(':')[0], tem = a.max ? ` (${a.tem}/${a.max}${esp > 0 && n ? `, ${esp} esperando o mestre` : ''})` : '';
    const o = {k:a.k, n, opc:a.opc, esp:!n};
    if (k === 'truques') Object.assign(o, {nome:'Truques', curto:pl(n, 'truque', 'truques'), txt:`<b>${falta(n)} ${pl(n, 'truque', 'truques')}</b>${tem}`, btn:bt(c, 'Escolher truque', 'magia_nova', 'truque')});
    else if (k === 'preparadas') Object.assign(o, {nome:'Magias preparadas', curto:pl(n, 'magia', 'magias'), txt:`<b>${falta(n)} ${pl(n, 'magia preparada', 'magias preparadas')}</b>${tem}. Você pode escolher ${a.circ > 1 ? `do 1º ao ${a.circ}º círculo` : 'do 1º círculo'}.<br><span class="small muted">Preparadas em cada círculo: ${a.conta}. O limite é o total.${a.soltas ? ` Na ficha, sem preparar: ${a.soltas}.` : ''}</span>`,
      btn:(a.soltas ? bt(c, 'Preparar', 'magia_prep') : '') + bt(c, 'Aprender magia', 'magia_nova', 'prep')});
    else if (k === 'subclasse') Object.assign(o, {nome:'Subclasse', curto:'subclasse', txt:'<b>Falta escolher a subclasse</b>', btn:bt(c, 'Escolher', 'subclasse')});
    else if (k === 'linhagem' || k === 'ordem') Object.assign(o, {nome:a.nome, curto:a.nome, txt:`<b>Falta escolher: ${h(a.nome)}</b>`, btn:bt(c, 'Escolher', k)});
    else if (k === 'estilo') Object.assign(o, {nome:'Estilo de Luta', curto:'Estilo de Luta', txt:'<b>Falta escolher o Estilo de Luta</b>', btn:bt(c, 'Escolher', 'estilo')});
    else if (a.curto) Object.assign(o, {nome:a.nome, curto:pl(n, ...a.curto), txt:`<b>${falta(n)} ${pl(n, ...a.curto)}</b>${tem}`, btn:bt(c, 'Escolher', k)});
    else if (k === 'terreno') Object.assign(o, {nome:'Terreno', curto:'terreno do Círculo da Terra', txt:'<b>Falta escolher o terreno</b> do Círculo da Terra. Ele define magias sempre preparadas.', btn:bt(c, 'Escolher', 'terreno')});
    else if (k === 'maestria') Object.assign(o, {nome:'Maestria em Armas', curto:pl(n, 'maestria', 'maestrias'), txt:`<b>${falta(n)} ${pl(n, 'tipo de arma', 'tipos de arma')} na Maestria em Armas</b>${tem}`, btn:bt(c, 'Escolher armas', 'maestria')});
    else if (k === 'especializacao') Object.assign(o, {nome:'Especialização', curto:pl(n, 'especialização', 'especializações'), txt:`<b>${falta(n)} ${pl(n, 'perícia', 'perícias')} na Especialização</b>${tem}`, btn:bt(c, 'Escolher perícias', 'especializacao')});
    else if (k === 'arma') Object.assign(o, {nome:'Arma', curto:'arma', txt:'<b>Nenhuma arma na ficha</b>', btn:bt(c, 'Adicionar arma', 'arma_add')});
    else if (k === 'municao') Object.assign(o, {nome:'Munição', curto:a.nome.toLowerCase(), txt:`<b>Sem ${h(a.nome.toLowerCase())}</b> para ${h(a.arma)}`, btn:bt(c, 'Adicionar item', 'item')});
    else if (k === 'armadura') Object.assign(o, {nome:'Armadura', curto:'armadura', btn:bt(c, 'Vestir armadura', 'equip')});
    else if (k === 'ferramentas') Object.assign(o, {nome:'Ferramentas', curto:'ferramentas', btn:bt(c, 'Escolher ferramentas', 'ferramentas')});
    else Object.assign(o, {nome:'Imagem', curto:'imagem', btn:bt(c, 'Pôr imagem', 'retrato')});
    return o; });
}
/* uma linha para o Início do mestre: "faltam 2 truques e Estilo de Luta" */
function resumo(c){ const L = pendencias(c).filter(x=>!x.opc && !x.esp); return L.length ? (L.length === 1 && L[0].n === 1 ? 'falta ' : 'faltam ') + juntar(L.map(x=>x.curto)) : ''; }
const compAberto = {};
function completar(c, onde){
  const L = pendencias(c), P = L.filter(x=>!x.opc && !x.esp), E = L.filter(x=>!x.opc && x.esp), O = L.filter(x=>x.opc && !x.esp);
  if (!P.length && !E.length && !(O.length && onde === 'dono')) return '';
  const ch = onde + '|' + c.id, ab = ch in compAberto ? compAberto[ch] : onde === 'dono' && !!(P.length || E.length);
  return `<details class="panel agora-comp"${ab ? ' open' : ''}><summary data-agora="comp" data-ch="${h(ch)}"><b>Completar a ficha</b> <span class="muted small">${P.length ? pl(P.length, 'pendência', 'pendências') : E.length ? 'esperando o mestre' : 'opcional'}</span></summary>
    <ul class="ini-pend">${P.map(x=>`<li data-k="${h(x.k)}"><span class="ini-ic" aria-hidden="true">📝</span><span class="ini-txt">${x.txt}</span><span class="row" style="gap:6px">${x.btn}</span></li>`).join('')}
    ${E.length ? `<li data-k="espera"><span class="ini-ic" aria-hidden="true">⏳</span><span class="ini-txt"><b>Esperando o mestre:</b> ${juntar(E.map(x=>h(x.nome)))}</span></li>` : ''}
    ${O.length && onde !== 'mestre' ? `<li data-k="opcional" class="small muted"><span class="ini-ic" aria-hidden="true">·</span><span class="ini-txt">Opcional</span><span class="row" style="gap:6px">${O.map(x=>x.btn).join('')}</span></li>` : ''}</ul></details>`;
}
/* o = {semAlertas, onde, semComp} (telas do celular, mesa-celular.js); semComp = "Completar a ficha" fica em outro ponto da tela */
function view(c, o = {}){
  const L = itens(c, o.semAlertas), mais = aberto === c.id, resto = L.length - MAX_CEL, comp = completar(c, o.onde || 'dono');
  if (!L.length) return comp ? (o.semComp ? '' : comp) : '<div class="agora vazio small muted">✓ Nada pendente para você agora.</div>';
  return `<section class="panel agora${L[0].urg ? ' urg' : ''}${mais ? ' mais' : ''}" aria-label="O que fazer agora"><h3>O que fazer agora</h3>
    <ul class="ini-pend">${L.map(x=>`<li data-k="${x.k}"${x.urg ? ' class="urg"' : ''}><span class="ini-ic" aria-hidden="true">${x.ic}</span><span class="ini-txt">${x.txt}</span>${x.btn || ''}</li>`).join('')}</ul>
    ${resto > 0 ? `<button type="button" class="btn sm agora-mais" data-agora="mais" data-id="${h(c.id)}" aria-expanded="${mais}">${mais ? 'Ver menos' : `Ver mais (${resto})`}</button>` : ''}</section>${o.semComp ? '' : comp}`;
}
document.addEventListener('click', ev=>{
  const t = ev.target.closest && ev.target.closest('[data-agora]'); if (!t) return;
  if (t.dataset.agora === 'comp'){ compAberto[t.dataset.ch] = !t.parentElement.open; return; }
  if (t.dataset.agora === 'ir'){ M.ir(t.dataset.id, t.dataset.t, t.dataset.f); return; }
  if (t.dataset.agora === 'mais') aberto = aberto === t.dataset.id ? '' : t.dataset.id;
  else { try { localStorage.setItem(CH, JSON.stringify([...vistas(), t.dataset.id].slice(-100))); } catch (e){} }
  M.render();
});
return {view, itens, completar, pendencias, resumo};
};
