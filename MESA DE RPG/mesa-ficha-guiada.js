/* ===== Ficha guiada (spec ficha-guiada-mesa-de-rpg.md) =====
   Fase 1: janela "Como você quer criar seu personagem?" (Quero ajuda / Faço sozinho) e o passo a passo, com troca de modo a
   qualquer momento sem perder nada. O rascunho é o mesmo S.draft da ficha completa; os campos são as mesmas partes
   (criarPartes no mesa.html), então as regras e a validação não mudam.
   Rascunho: d.modo ('guiado' | 'sozinho'), d.guia = {passo}, d.tocou = {campo:true} (campos que a pessoa já mexeu).
   Uso: const GUIA = window.MESA_GUIA(M) com M = {draft(), render(), salvar(), levelPanel(d, r), isMestre()}. */
window.MESA_GUIA = function(M){
'use strict';
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* etapas do passo a passo, na ordem do D&D 5.5; campos = o que conta como "já feito" ao vir da ficha completa */
const PASSOS = [
  {k:'classe', nome:'Classe', campos:['classe', 'ordem']},
  {k:'origem', nome:'Antecedente', campos:['antecedente', 'bonusModo', 'b2', 'b1', 'customAbs', 'customSkills', 'customTalento']},
  {k:'especie', nome:'Espécie', campos:['especie', 'linhagem']},
  {k:'atributos', nome:'Atributos', campos:['padrao', 'compra', 'manual', 'metodo']},
  {k:'pericias', nome:'Perícias', campos:['classSkills', 'extraSkill', 'nivel', 'subclasse']},
  {k:'equip', nome:'Equipamento', campos:['armadura', 'escudo', 'ouro', 'arma1', 'arma2']},
  {k:'detalhes', nome:'Detalhes e revisão', campos:['nome', 'alinhamento', 'campanha', 'historia', 'retrato']}
];
/* etapa em que o guiado abre ao vir da ficha completa: a primeira em que a pessoa ainda não mexeu */
function etapaDe(d){
  const t = d.tocou || {};
  let i = PASSOS.findIndex(p => !p.campos.some(c => t[c]));
  if (i < 0) i = PASSOS.length - 1;
  /* atributos de outro método (compra, rolagem): o guiado só usa o conjunto padrão, então para ali para a pessoa decidir */
  const ia = PASSOS.findIndex(p => p.k === 'atributos');
  return d.metodo && d.metodo !== 'padrao' && ia < i ? ia : i;
}
function mudarModo(m){
  const d = M.draft(); if (!d) return;
  if (m === 'guiado'){ const vinha = d.modo; d.modo = 'guiado'; d.guia = {passo: vinha === 'sozinho' ? etapaDe(d) : 0}; }
  else d.modo = 'sozinho';
  M.salvar(); M.render();
}
function irPara(i){
  const d = M.draft(); if (!d) return;
  d.guia = {...(d.guia || {}), passo: Math.max(0, Math.min(PASSOS.length - 1, i))};
  M.salvar(); M.render();
  const topo = document.querySelector('.guia'); if (topo && topo.scrollIntoView) topo.scrollIntoView({block:'start'});
}

/* ---------- janela de escolha do modo ---------- */
function popup(){
  return `<div class="ef-modal guia-modal" role="dialog" aria-modal="true" aria-labelledby="guia-pergunta"><div class="panel ef-form">
    <h3 id="guia-pergunta" style="margin:0">Como você quer criar seu personagem?</h3>
    <button type="button" class="guia-op" data-guia="modo" data-m="guiado"><b>🧭 Quero ajuda</b><span>O app te guia passo a passo e explica cada escolha.</span></button>
    <button type="button" class="guia-op" data-guia="modo" data-m="sozinho"><b>📝 Faço sozinho</b><span>Você vai direto para a ficha completa.</span></button>
    <div class="small muted">Dá para trocar de modo a qualquer momento sem perder o que já foi preenchido.</div>
    <div><button type="button" class="btn sm" data-act="tab" data-tab="personagens">Agora não</button></div>
  </div></div>`;
}

/* ---------- passo a passo ---------- */
function corpo(k, d, P){
  const r = P.r;
  switch (k){
    case 'classe': return `<p class="small">A classe é o que o seu personagem sabe fazer de melhor: lutar, usar magia, se esconder, curar…</p>${P.classe}${P.ordem}`;
    case 'origem': return `<p class="small">O antecedente é a vida do personagem antes da aventura. <b>No D&D 5.5 os aumentos de atributo vêm do antecedente, não da espécie.</b></p>${P.antecedente}<div style="margin-top:10px">${P.antPainel}</div>`;
    case 'especie': return `<p class="small">A espécie é o povo do personagem e dá algumas características especiais.</p>${P.especie}${P.linhagem}${P.tracos}`;
    case 'atributos':
      if (d.metodo !== 'padrao') return `<div class="notice" role="status">No modo guiado os atributos usam só o conjunto padrão (15, 14, 13, 12, 10 e 8). Seus valores atuais vieram de outro método e continuam guardados.
        <div class="row" style="gap:6px;margin-top:8px"><button type="button" class="btn sm" data-guia="padrao">Usar o conjunto padrão</button><button type="button" class="btn sm" data-guia="modo" data-m="sozinho">Manter e ir para a ficha completa</button></div></div>`;
      return `<p class="small">Posicione os valores 15, 14, 13, 12, 10 e 8, um em cada atributo.</p>${P.atribVal}`;
    case 'pericias': return `${P.pericias}${M.levelPanel(d, r)}`;
    case 'equip': return `${P.equip}`;
    case 'detalhes': return `${P.imagem}${P.nome}${P.dono}${P.campanha}${P.historia}<div class="guia-rev">${P.previa}${P.enviar}</div>`;
  }
  return '';
}
function view(d, P){
  const i = Math.max(0, Math.min(PASSOS.length - 1, (d.guia && d.guia.passo) || 0)), p = PASSOS[i];
  const pct = Math.round((i + 1) / PASSOS.length * 100);
  return `<form data-form="criar" class="create guia" data-guia-passo="${p.k}">
    <div class="stack">
      <div class="guia-barra row between"><span class="small muted">Modo guiado</span><button type="button" class="btn sm" data-guia="modo" data-m="sozinho">Ir para a ficha completa</button></div>
      <div class="panel">
        <div class="guia-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${PASSOS.length}" aria-valuenow="${i + 1}" aria-label="Etapa ${i + 1} de ${PASSOS.length}: ${h(p.nome)}"><span style="width:${pct}%"></span></div>
        <div class="small muted" style="margin:6px 0">Etapa ${i + 1} de ${PASSOS.length}</div>
        <h3>${h(p.nome)}</h3>
        ${corpo(p.k, d, P)}
        <div class="row guia-nav" style="gap:8px;margin-top:14px">
          ${i > 0 ? `<button type="button" class="btn" data-guia="volta">← Voltar</button>` : ''}
          ${i < PASSOS.length - 1 ? `<button type="button" class="btn pri" data-guia="prox">Próximo →</button>` : ''}
        </div>
      </div>
    </div>
  </form>`;
}

/* ---------- cliques (atributo data-guia; o mesa.html não trata esses) ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-guia]'); if (!t) return;
  e.preventDefault(); e.stopPropagation();
  const a = t.dataset.guia, d = M.draft();
  if (a === 'modo') mudarModo(t.dataset.m);
  else if (a === 'prox') irPara(((d && d.guia && d.guia.passo) || 0) + 1);
  else if (a === 'volta') irPara(((d && d.guia && d.guia.passo) || 0) - 1);
  else if (a === 'padrao' && d){ d.metodo = 'padrao'; Object.keys(d.padrao || {}).forEach(k => { d.padrao[k] = ''; }); M.salvar(); M.render(); }
}, true);

(function css(){
  const c = document.createElement('style');
  c.textContent = `
.guia-modal .ef-form{width:min(460px,100%)}
.guia-op{display:flex;flex-direction:column;gap:4px;text-align:left;padding:14px 16px;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.03);color:inherit;font:inherit;cursor:pointer}
.guia-op:hover,.guia-op:focus-visible{border-color:var(--gold,#d4a94a)}
.guia-op b{font-size:16px}.guia-op span{font-size:13px;color:var(--muted)}
.guia-barra{padding:6px 2px;gap:8px}
.create.guia{grid-template-columns:1fr}
.guia-prog{height:6px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden}
.guia-prog span{display:block;height:100%;background:var(--gold,#d4a94a)}
.guia-rev{margin-top:12px;border-top:1px solid var(--line);padding-top:10px}`;
  document.head.appendChild(c);
})();

return {PASSOS, etapaDe, popup, view, mudarModo, irPara};
};
