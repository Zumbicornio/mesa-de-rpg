/* Criaturas dos jogadores no combate (pedido de 30/12): familiar, montaria ou convocação posta no mapa pelo botão "✦ Criatura" (mesa-tokens.js).
   Moram em estado/<dono>.chars[<ficha>].conv (MESA_API.convDe e companhia). Aqui: CA, ataques e dano delas.
   - São alvo como qualquer um: ataque de monstro, efeito em área (resistência e dano) e cura (mesa-dano.js, mesa-conjurar.js).
   - O dono ataca com elas na vez do personagem: pelo pedido com alvo (mesa-jogada.js, tipo 'cria'), que o mestre aprova; o mestre, ou a mesa
     sem aprovação, rola na hora. Não gasta a ação do personagem (cada magia ou característica tem a sua regra; o mestre decide).
   - CA e ataques vêm da ficha do monstro (en). Criatura de nome livre: ca e atq {b: bônus, d: dano "1d8+3", t: tipo, m: alcance em metros} do formulário.
   tid = 'cv:<ficha>~<criatura>' (o mesmo do token). A rolagem não leva charId (não é ataque do personagem: marcas e bônus dele não entram) e leva r.cria = tid. */
window.MESA_CRIA = function(M){
'use strict';
const h = M.h, Q15 = 1.5, sg = n => (n < 0 ? '−' : '+') + Math.abs(n), num = s => parseFloat(String(s == null ? '' : s).replace(',', '.'));
const DANO_RE = /^\s*(\d{1,2}d\d{1,3})\s*(?:([+\-−])\s*(\d{1,3}))?\s*$|^\s*(\d{1,3})\s*$/i;

/* uma criatura pronta para o combate */
function pronta(c, v){
  const f = v.en ? M.fichaMon(v.en) : null, ca = f && f.ca != null ? f.ca : v.ca > 0 ? v.ca : null;
  return {tid:'cv:' + c.id + '~' + v.id, cid:c.id, cvid:v.id, nome:v.nome, en:v.en || '', ca, pv:v.pv, max:v.max, caido:v.max > 0 && v.pv <= 0, atq:v.atq || null, livre:!v.en, dono:c.ownerId, donoNome:c.nome, cria:true};
}
function acha(tid){
  const m = /^cv:([^~]+)~(.+)$/.exec(String(tid || '')); if (!m) return null;
  const c = M.chars().find(x => x.id === m[1]), v = c && M.convDe(c.id).find(x => x.id === m[2]); return v ? pronta(c, v) : null;
}
/* as criaturas dos personagens dados (ids) */
const de = ids => ids.map(id => M.chars().find(c => c.id === id)).filter(Boolean).flatMap(c => M.convDe(c.id).map(v => pronta(c, v)));
/* PV: n > 0 cura, n < 0 dano */
function mudarPv(tid, n){ const v = acha(tid); if (!v) return null; M.convPv(v.cid, v.cvid, n); return {nome:v.nome, pv:Math.max(0, Math.min(v.max, v.pv + n)), max:v.max}; }

/* ---------- ataques ---------- */
/* corpo a corpo "alcance 1,5 m", à distância "distância 24/96 m"; os dois juntos (azagaia): vale o maior, sem a desvantagem de inimigo perto */
function alcDe(linha){
  const cab = String(linha).split(/Acerto:/i)[0], a = /alcance\s+([\d.,]+)\s*m/i.exec(cab), d = /dist[âa]ncia\s+([\d.,]+)(?:\s*\/\s*([\d.,]+))?\s*m/i.exec(cab) || /alcance\s+([\d.,]+)\s*\/\s*([\d.,]+)\s*m/i.exec(cab);
  const q = x => Math.max(1, Math.round(num(x) / Q15)); if (d) return {n:q(d[1]), l:q(d[2] || d[1]), dist:!(a && /corpo a corpo/i.test(cab))};
  const n = a ? q(a[1]) : 1; return {n, l:n, dist:false};
}
function ataques(v){
  if (!v) return [];
  if (v.atq && v.atq.d){ const a = atqLivre(v.atq); return a ? [a] : []; }
  const f = v.en ? M.fichaMon(v.en).f : null; if (!f) return [];
  const tx = String(f.texto || '').trim(), L = tx ? tx.split('\n') : f.oficial && Array.isArray(f.oficial.secoes) ? f.oficial.secoes.flatMap(([, ls]) => ls || []) : [];
  const out = []; L.forEach(l => { const a = M.lerAtaque(l); if (a && !out.some(x => x.nome === a.nome)) out.push({...a, alc:alcDe(l)}); });
  return out;
}
function atqLivre(x){
  const m = DANO_RE.exec(x.d || ''); if (!m) return null; const n = Math.max(1, Math.round((num(x.m) || Q15) / Q15));
  return {nome:'Ataque', bonus:Math.floor(+x.b) || 0, partes:[m[4] ? {fixo:+m[4], dado:'', mod:0, tipo:x.t || 'cortante'} : {fixo:0, dado:m[1].toLowerCase(), mod:m[2] ? (m[2] === '+' ? 1 : -1) * +m[3] : 0, tipo:x.t || 'cortante'}], alc:{n, l:n, dist:n > 2}};
}
const ataque = (v, nome) => ataques(v).find(a => a.nome === nome) || null;
/* rola o ataque. op (pedido aprovado): {modo, mid, para, lem, sug, resolver(r)} */
function rolar(tid, nome, op = {}){
  const v = acha(tid), a = ataque(v, nome); if (!a) return null;
  const r = M.d20({nome:`${v.nome} (${v.donoNome})`, rot:a.nome, tipo:'ataque', bonus:a.bonus, modo:op.modo || ''});
  M.comDano(r, a); r.cria = tid;
  if (op.lem && op.lem.length){ r.lem = [...new Set(op.lem)]; r.sug = op.sug || ''; r.escolha = op.modo || ''; }
  if (op.mid) r.mid = op.mid; if (op.para) r.para = op.para;
  if (op.resolver) op.resolver(r);
  M.registrar(r); return r;
}
/* botão do ataque: com aprovação ligada, o jogador escolhe o alvo e pede; senão rola na hora e o mestre aplica com 🎯 */
function atacar(tid, nome){
  const v = acha(tid), c = v && M.chars().find(x => x.id === v.cid); if (!c || !M.isMine(c)) return;
  if (M.pedir(c, {tipo:'cria', cria:tid, ref:nome})) return;
  rolar(tid, nome, {modo:M.modo(), mid:M.mid()}); M.limparModo(); M.render();
}

/* ---------- formulário (CA e ataque de criatura fora da lista) ---------- */
const CAMPOS = ['ca', 'b', 'd', 't', 'm'];
const campos = (x, p) => `<span class="cria-campos" data-cria-form="${p}"><label class="small">CA<input data-cria-c="ca" type="number" min="1" max="40" inputmode="numeric" value="${h(x.ca || '')}" placeholder="—" style="width:62px"></label>
  <label class="small">Ataque<input data-cria-c="b" type="number" min="-5" max="20" inputmode="numeric" value="${h(x.b == null ? '' : x.b)}" placeholder="+5" style="width:62px"></label>
  <label class="small">Dano<input data-cria-c="d" maxlength="12" value="${h(x.d || '')}" placeholder="1d8+3" style="width:80px" autocomplete="off"></label>
  <label class="small">Tipo<select data-cria-c="t">${M.tipos().map(t => `<option${t === (x.t || 'cortante') ? ' selected' : ''}>${h(t)}</option>`).join('')}</select></label>
  <label class="small">Alcance (m)<input data-cria-c="m" type="number" min="1.5" max="180" step="1.5" inputmode="decimal" value="${h(x.m || '')}" placeholder="1,5" style="width:70px"></label></span>`;
/* {ca, atq} prontos para gravar, ou {erro} */
function ler(x){
  const ca = Math.max(0, Math.min(40, Math.floor(+x.ca) || 0)), d = String(x.d || '').trim();
  if (d && !DANO_RE.test(d)) return {erro:'Dano da criatura: use algo como 1d8+3, 2d6 ou 4.'};
  return {ca, atq:d ? {b:Math.max(-5, Math.min(20, Math.floor(+x.b) || 0)), d:d.replace('−', '-').replace(/\s/g, ''), t:x.t || 'cortante', m:num(x.m) > 0 ? num(x.m) : Q15} : null};
}
let ed = null; /* {tid, ca, b, d, t, m} */
document.addEventListener('input', guardaCampo); document.addEventListener('change', guardaCampo);
function guardaCampo(e){ const x = e.target, k = x && x.dataset && x.dataset.criaC, f = k && x.closest('[data-cria-form]'); if (!f || !CAMPOS.includes(k)) return;
  const alvo = f.dataset.criaForm === 'novo' ? M.rascunho() : ed; if (alvo) alvo[k] = x.value; }

/* ---------- no painel do token da criatura ---------- */
function painel(t, pode, nao){
  const v = acha(t.tid); if (!v) return '';
  const L = ataques(v), ca = v.ca != null ? `<span class="small num">CA <b>${v.ca}</b></span>` : '';
  if (ed && ed.tid === v.tid && pode) return `${ca}<span class="cria-ed">${campos(ed, 'ed')}<button type="button" class="btn sm pri" data-cria="salvar">Salvar</button><button type="button" class="btn sm" data-cria="fechar">Cancelar</button></span>`;
  const bts = pode && !v.caido ? L.map(a => `<button type="button" class="btn sm pri" data-cria="atacar" data-tid="${h(v.tid)}" data-n="${h(a.nome)}"${nao ? ' disabled' : ''} title="${h(danoTxt(a))}">⚔️ ${h(a.nome)} ${sg(a.bonus)}</button>`).join('') : '';
  return `${ca}${bts}${pode && v.livre ? `<button type="button" class="btn sm" data-cria="editar" data-tid="${h(v.tid)}">${v.ca == null && !L.length ? 'Pôr CA e ataque' : 'CA e ataque'}</button>` : ''}${bts && nao ? `<span class="small muted" style="flex-basis:100%">${h(nao)}</span>` : ''}`;
}
const danoTxt = a => 'Dano ' + a.partes.map(p => (p.dado ? p.dado + (p.mod ? sg(p.mod) : '') : p.fixo) + ' ' + p.tipo).join(' + ') + ' · alcance ' + String(a.alc.n * Q15).replace('.', ',') + (a.alc.l > a.alc.n ? '/' + String(a.alc.l * Q15).replace('.', ',') : '') + ' m';
document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('[data-cria]'); if (!b || b.disabled) return; const a = b.dataset.cria;
  if (a === 'atacar') atacar(b.dataset.tid, b.dataset.n);
  else if (a === 'editar'){ const v = acha(b.dataset.tid); if (v) ed = {tid:v.tid, ca:v.ca || '', ...(v.atq || {})}; M.render(); }
  else if (a === 'fechar'){ ed = null; M.render(); }
  else if (a === 'salvar'){ const v = ed && acha(ed.tid); if (!v){ ed = null; M.render(); return; } const x = ler(ed); if (x.erro){ M.toast(x.erro); return; }
    Promise.resolve(M.convSet(v.cid, v.cvid, x)).then(() => { ed = null; M.toast(v.nome + ': CA e ataque guardados.'); M.render(); }, e => M.toast('Não foi possível (' + (e && (e.code || e.message) || 'erro') + ').')); }
});
(function(){ const c = document.createElement('style');
  c.textContent = '.cria-campos{display:inline-flex;flex-wrap:wrap;gap:6px;align-items:end}.cria-campos label{display:flex;flex-direction:column;gap:2px}.cria-campos select{width:auto}.cria-ed{display:flex;flex-wrap:wrap;gap:6px;align-items:end;flex-basis:100%}';
  document.head.appendChild(c); })();
return {de, acha, mudarPv, ataques, ataque, rolar, atacar, painel, campos, ler, teste:{alcDe, atqLivre, danoTxt}};
};
