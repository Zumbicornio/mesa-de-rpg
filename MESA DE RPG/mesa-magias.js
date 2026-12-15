/* Mesa de RPG — aba Magias (mestres e jogadores): consulta das magias com busca e filtros, e atalho para pôr na ficha.
   Carregado antes do script principal; o mesa.html chama window.MESA_MAGIAS_ABA(MESA_API) depois de montar a API.
   Lê a lista SPELL_DB (dados-magias.js) por M.magias() e as classes de window.MESA_MAGIAS_CLASSES.
   A lista é redesenhada direto no #mg-lista ao digitar, porque a Mesa adia a renderização enquanto um campo tem o foco.
   Desempenho (medido em 2026-12-12: 7.368 elementos, ~290 ms por redesenho num celular médio): mostra LIMITE magias por vez
   ('Mostrar mais') e o corpo de cada magia só é montado quando ela é aberta. As abertas ficam em S.abertas e continuam
   abertas quando a Mesa redesenha a tela. */
window.MESA_MAGIAS_ABA = function(M){
'use strict';
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const CLASSES = [['bardo','Bardo'],['bruxo','Bruxo'],['clerigo','Clérigo'],['druida','Druida'],['feiticeiro','Feiticeiro'],['mago','Mago'],['paladino','Paladino'],['patrulheiro','Patrulheiro']];
const NOME_CLS = Object.fromEntries(CLASSES);
const circNome = n => n === 0 ? 'Truque' : n + 'º círculo';
const LIMITE = 60;
const S = {q:'', cls:'', circ:'', escola:'', conc:false, ritual:false, ficha:'', lista:null, limite:LIMITE, abertas:new Set()};

(function css(){
  const c = document.createElement('style');
  c.textContent = `
.mg{display:flex;flex-direction:column;gap:12px}
.mg .mg-filtros{display:grid;grid-template-columns:minmax(0,2fr) repeat(3,minmax(0,1fr));gap:8px;align-items:end}
.mg label.f{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted);min-width:0}
.mg .mg-linha2{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;font-size:13px}
.mg .mg-linha2 label{display:flex;gap:6px;align-items:center;cursor:pointer}
.mg .mg-linha2 input{width:auto}
.mg .mg-cont{color:var(--muted);font-size:12.5px;margin-left:auto}
.mg .mg-circ{font-family:var(--display);color:var(--gold);font-size:15px;margin:14px 0 6px;padding-bottom:4px;border-bottom:1px solid var(--line)}
.mg details{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);margin-bottom:6px}
.mg details[open]{border-color:var(--line2)}
.mg summary{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;padding:10px 14px;cursor:pointer;list-style:none}
.mg summary::-webkit-details-marker{display:none}
.mg summary b{color:var(--text);font-size:15px}
.mg summary .en{color:var(--muted);font-size:12px;font-style:italic}
.mg summary .meta{color:var(--muted);font-size:12.5px;margin-left:auto}
.mg .tag{display:inline-block;padding:0 7px;border-radius:99px;border:1px solid var(--line2);font-size:11px;color:var(--gold2);margin-left:4px}
.mg .mg-corpo{padding:0 14px 14px;display:flex;flex-direction:column;gap:10px}
.mg .mg-kv{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;font-size:13px}
.mg .mg-kv dt{color:var(--muted)} .mg .mg-kv dd{margin:0}
.mg .mg-txt{white-space:pre-line;font-size:14px;line-height:1.55}
.mg .mg-add{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.mg .btn{display:inline-flex;align-items:center;gap:6px;background:var(--panel2);border:1px solid var(--line2);border-radius:8px;padding:6px 12px;cursor:pointer;color:var(--text);font:inherit;font-size:13px}
.mg .btn.pri{background:var(--gold);border-color:var(--gold);color:#1b140b;font-weight:600}
.mg .vazio{padding:24px;text-align:center;color:var(--muted)}
.mg .mg-mais{display:flex;justify-content:center;margin-top:8px}
@media (max-width:720px){ .mg .mg-filtros{grid-template-columns:1fr 1fr} .mg .mg-filtros .q{grid-column:1/-1} .mg summary .meta{margin-left:0;width:100%} }`;
  document.head.appendChild(c);
})();

/* lista preparada uma vez: nome, inglês, círculo, escola (sem "· ritual"), classes e texto de busca */
function lista(){
  if (S.lista) return S.lista;
  const CL = window.MESA_MAGIAS_CLASSES || {};
  S.lista = (M.magias() || []).map(([nome, en, circ, escola, tempo, alc, comp, dur, txt, alias]) => {
    const ritual = /ritual/i.test(escola), esc = String(escola).replace(/\s*·\s*ritual/i, '').trim();
    return {nome, en, circ, escola:esc, ritual, conc:/concentra/i.test(dur), tempo, alc, comp, dur, txt,
      cls:String(CL[en] || '').split(',').filter(Boolean), busca:norm([nome, en, ...(alias || [])].join(' | '))};
  }).sort((a, b) => a.circ - b.circ || a.nome.localeCompare(b.nome));
  return S.lista;
}
function filtradas(){
  const q = norm(S.q).trim();
  return lista().filter(m => (!q || m.busca.includes(q)) && (!S.cls || m.cls.includes(S.cls)) && (S.circ === '' || m.circ === +S.circ)
    && (!S.escola || m.escola === S.escola) && (!S.conc || m.conc) && (!S.ritual || m.ritual));
}
function fichas(){ return (M.fichasMagia() || []).slice().sort((a, b) => a.nome.localeCompare(b.nome)); }
function fichaAtual(){ const F = fichas(); return F.find(c => c.id === S.ficha) || F[0] || null; }
function item(m){
  const ab = S.abertas.has(m.nome);
  return `<details data-mg-nome="${h(m.nome)}"${ab ? ' open' : ''}><summary><b>${h(m.nome)}</b><span class="en">${h(m.en)}</span>${m.conc ? '<span class="tag" title="Concentração">C</span>' : ''}${m.ritual ? '<span class="tag" title="Ritual">R</span>' : ''}
    <span class="meta">${h(circNome(m.circ))} · ${h(m.escola)} · ${h(m.tempo.split(',')[0])}</span></summary>${ab ? corpo(m) : ''}</details>`;
}
/* corpo da magia: só existe quando ela está aberta */
function corpo(m){
  const fc = fichaAtual();
  return `<div class="mg-corpo">
      <dl class="mg-kv"><dt>Conjuração</dt><dd>${h(m.tempo)}${m.ritual ? ' (ou ritual)' : ''}</dd><dt>Alcance</dt><dd>${h(m.alc)}</dd><dt>Componentes</dt><dd>${h(m.comp)}</dd><dt>Duração</dt><dd>${h(m.dur)}</dd>
      <dt>Classes</dt><dd>${m.cls.length ? h(m.cls.map(k => NOME_CLS[k] || k).join(', ')) : '—'}</dd></dl>
      <div class="mg-txt">${M.dadosHtml ? M.dadosHtml(m.txt, m.nome, fc ? fc.id : '') : h(m.txt)}</div>
      ${fc ? `<div class="mg-add"><button class="btn pri" data-mg="add" data-v="${h(m.nome)}" data-c="${m.circ}">Adicionar à ficha de ${h(fc.nome)}</button>${fc.classeNome && !m.cls.includes(fc.classe) && m.cls.length ? `<span class="small muted">Esta magia não é da lista de ${h(fc.classeNome)}.</span>` : ''}</div>` : ''}
    </div>`;
}
function listaHtml(){
  const L = filtradas();
  if (!L.length) return '<div class="vazio">Nenhuma magia com esses filtros.</div>';
  let out = '', circ = -1;
  for (const m of L.slice(0, S.limite)){ if (m.circ !== circ){ circ = m.circ; out += `<h3 class="mg-circ">${h(circ === 0 ? 'Truques' : circNome(circ))}</h3>`; } out += item(m); }
  const resto = L.length - S.limite;
  if (resto > 0) out += `<div class="mg-mais"><button class="btn" data-mg="mais">Mostrar mais ${Math.min(resto, LIMITE)} de ${resto} magias</button></div>`;
  return out;
}
const contagem = () => { const n = filtradas().length; return n + (n === 1 ? ' magia' : ' magias') + ' de ' + lista().length; };
function atualizar(){
  const l = document.getElementById('mg-lista'), c = document.getElementById('mg-cont');
  if (l) l.innerHTML = listaHtml();
  if (c) c.textContent = contagem();
}
const opt = (v, t, sel) => `<option value="${h(v)}" ${String(v) === String(sel) ? 'selected' : ''}>${h(t)}</option>`;
function view(){
  const escolas = [...new Set(lista().map(m => m.escola))].sort((a, b) => a.localeCompare(b));
  const F = fichas(), fc = fichaAtual();
  return `<div class="mg">
    <div class="mg-filtros">
      <label class="f q">Buscar (português ou inglês)<input id="mg-q" data-mgf="q" value="${h(S.q)}" placeholder="Ex.: Bola de Fogo, Fireball" autocomplete="off"></label>
      <label class="f">Classe<select data-mgf="cls">${opt('', 'Todas', S.cls)}${CLASSES.map(([k, n]) => opt(k, n, S.cls)).join('')}</select></label>
      <label class="f">Círculo<select data-mgf="circ">${opt('', 'Todos', S.circ)}${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => opt(n, circNome(n), S.circ)).join('')}</select></label>
      <label class="f">Escola<select data-mgf="escola">${opt('', 'Todas', S.escola)}${escolas.map(e => opt(e, e, S.escola)).join('')}</select></label>
    </div>
    <div class="mg-linha2">
      <label><input type="checkbox" data-mgf="conc" ${S.conc ? 'checked' : ''}> Só concentração</label>
      <label><input type="checkbox" data-mgf="ritual" ${S.ritual ? 'checked' : ''}> Só ritual</label>
      ${F.length > 1 ? `<label>Ficha para adicionar <select data-mgf="ficha" style="width:auto">${F.map(c => opt(c.id, c.nome + (c.classeNome ? ' (' + c.classeNome + ')' : ''), fc && fc.id)).join('')}</select></label>` : ''}
      ${fc && fc.classe && NOME_CLS[fc.classe] && S.cls !== fc.classe ? `<button class="btn" data-mg="cls-ficha">Só magias de ${h(fc.classeNome)}</button>` : ''}
      <span class="mg-cont" id="mg-cont" aria-live="polite">${h(contagem())}</span>
    </div>
    <div id="mg-lista">${listaHtml()}</div>
    <p class="small muted" style="margin-top:12px">Magias do SRD 5.2.1 (CC BY 4.0), em resumos próprios escritos com ajuda de IA. <button type="button" class="rl" data-act="regra" data-ctx="creditos" data-n="Créditos e licenças">Créditos e licenças</button></p>
  </div>`;
}
function campo(e){
  if (!M.abaMagias()) return;
  const f = e.target.closest && e.target.closest('[data-mgf]'); if (!f) return;
  const k = f.dataset.mgf;
  if (k === 'conc' || k === 'ritual') S[k] = f.checked; else S[k] = f.value;
  S.limite = LIMITE;
  if (k === 'ficha'){ M.render(); return; }
  atualizar();
}
document.addEventListener('input', campo);
document.addEventListener('click', e => {
  if (!M.abaMagias()) return;
  const b = e.target.closest('[data-mg]'); if (!b) return;
  if (b.dataset.mg === 'add'){ const fc = fichaAtual(); if (fc) M.addMagia(fc.id, b.dataset.v, +b.dataset.c); return; }
  if (b.dataset.mg === 'mais'){ S.limite += LIMITE; atualizar(); return; }
  if (b.dataset.mg === 'cls-ficha'){ S.limite = LIMITE; const fc = fichaAtual(); if (fc){ S.cls = fc.classe; M.render(); } }
});
/* abrir monta o corpo; fechar tira da lista de abertas ('toggle' não sobe pelo DOM, por isso a captura) */
document.addEventListener('toggle', e => {
  const d = e.target; if (!d || !d.matches || !d.matches('.mg details[data-mg-nome]')) return;
  const nome = d.dataset.mgNome;
  if (d.open){ S.abertas.add(nome); if (!d.querySelector('.mg-corpo')){ const m = lista().find(x => x.nome === nome); if (m) d.insertAdjacentHTML('beforeend', corpo(m)); } }
  else S.abertas.delete(nome);
}, true);
return {view};
};
