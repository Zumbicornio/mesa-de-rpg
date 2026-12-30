/* Mesa de RPG — Compêndio (pedido de 23/12): uma busca só para regras, condições, magias, itens, personagem (classes, subclasses,
   espécies, antecedentes, talentos, perícias, maestrias, propriedades) e monstros (só o mestre; decisão do usuário em 23/12).
   Abre pelo 🔍 do topo (ou Ctrl+K / "/") em qualquer aba, numa janela por cima (#comp). Os textos vêm do que o QG já tem:
   dados-compendio.js (glossário), condições (mesa-efeitos.js), magias, itens, RULES do mesa.html e o Homebrew.
   Monstro abre a ficha do módulo das masmorras (a mesma janela de sempre, com editar, imagem e mostrar aos jogadores).
   Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html).
   M = {h, render, mestre(), dados(), magiaHtml(nome), verMon(en), monPop() (html da ficha aberta ou ''), popAqui() (a aba já mostra a
        ficha do monstro: masmorras ou eventos), regraMesa(nome) (texto do mestre ou null), creditos} */
window.MESA_COMP = function(M){
'use strict';
const h = M.h, REC = 'mesa-comp-rec';
const C = {aberto:false, q:'', cat:'tudo', ver:null, pilha:[], mon:false, idx:null, porId:null, html:'', de:null, lim:80, ficha:'',
  f:{cls:'', circ:'', esc:'', conc:false, rit:false}}; /* f = filtros das magias (vieram da antiga aba Magias, tirada em 23/12) */
const CLS_MAG = [['bardo','Bardo'],['bruxo','Bruxo'],['clerigo','Clérigo'],['druida','Druida'],['feiticeiro','Feiticeiro'],['mago','Mago'],['paladino','Paladino'],['patrulheiro','Patrulheiro']];
const norm = s => String(s==null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const CATS = [['tudo','Tudo'], ['cond','Condições'], ['regra','Regras'], ['magia','Magias'], ['item','Itens'], ['pers','Personagem'], ['mon','Monstros']];
const ORD = {cond:0, regra:1, magia:2, item:3, pers:4, mon:5};
const para = t => String(t || '').split('\n').filter(x => x.trim()).map(l => `<p>${h(l)}</p>`).join('');
/* "Nome. texto" vira "<b>Nome.</b> texto" (itens mágicos e traços) */
const lead = t => { const m = /^([^.:]{2,60}[.:])\s+([\s\S]*)$/.exec(String(t)); return m ? `<b>${h(m[1])}</b> ${h(m[2])}` : h(t); };
const link = (id, txt) => `<button type="button" class="rl" data-act="comp-ver" data-id="${h(id)}">${h(txt)}</button>`;
const lista = (rot, itens) => itens.length ? `<p><b>${h(rot)}:</b> ${itens.join(', ')}</p>` : '';
const recentes = () => { try { const v = JSON.parse(localStorage.getItem(REC) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 8) : []; } catch { return []; } };
const lembrar = id => { try { localStorage.setItem(REC, JSON.stringify([id, ...recentes().filter(x => x !== id)].slice(0, 8))); } catch {} };
const PROP_NOME = {acuidade:'Acuidade', leve:'Leve', arremesso:'Arremesso', versatil:'Versátil', 'duas maos':'Duas mãos', municao:'Munição', recarga:'Recarga', pesada:'Pesada', alcance:'Alcance', 'artes marciais':'Artes marciais'};

/* ===== índice: [{id, cat, nome, tipo, n (nome normalizado), a (outros nomes), t (texto), x (começo do texto), html()}] ===== */
function indice(){
  const D = M.dados(), L = [], vistos = new Set();
  const add = (id, cat, nome, tipo, alias, texto, html, extra) => { if (!nome || vistos.has(id)) return; vistos.add(id);
    const tx = String(texto || '').replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
    L.push(Object.assign({id, cat, nome:String(nome), tipo, n:norm(nome), a:norm(alias || ''), t:norm(tx), x:tx.slice(0, 120), html}, extra || {})); };
  const R = D.RULES, rk = D.ruleKey;
  /* glossário */
  ((D.glos || {}).regras || []).forEach((r, i) => add('r:' + i, 'regra', r[0], 'Regra · ' + r[1], r[3], r[2], () => para(r[2])));
  /* condições (e a regra da casa Sem cura) */
  (D.cond || []).forEach(c => add('c:' + c.k, 'cond', c.nome, c.casa ? 'Regra da mesa · só o mestre marca' : 'Condição', c.k, c.txt, () =>
    `<p class="comp-ico" aria-hidden="true">${h(c.ico || '')}</p>${para(c.txt)}${c.contra ? `<p><b>Ataques contra quem está assim:</b> ${h(c.contra)}</p>` : ''}`
    + lista('Traz junto', (c.inclui || []).map(k => { const o = (D.cond || []).find(x => x.k === k); return o ? link('c:' + k, o.nome) : ''; }).filter(Boolean))));
  /* magias */
  const LV = window.MESA_MAGIAS_LIVRO || {}, nomeQG = new Map((D.spells || []).map(s => [norm(s[0]), s[1]])), donoLv = new Map(Object.entries(LV).map(([en, n]) => [norm(n), en])), ptDe = new Map((D.spells || []).map(s => [s[1], s[0]]));
  /* o mesmo nome em duas magias (Metamorfose): avisa nas duas qual é a outra */
  const avisoLv = (nome, en) => { const lv = LV[en]; if (!lv) return '';
    const o1 = nomeQG.get(norm(lv)), o2 = donoLv.get(norm(nome));
    return `<p class="small comp-livro">No livro de 2024: <b>${h(lv)}</b>.${o1 && o1 !== en ? ` Cuidado: aqui no QG, ${link('m:' + ptDe.get(o1), ptDe.get(o1))} é outra magia.` : ''}${o2 && o2 !== en && ptDe.get(o2) ? ` Cuidado: a magia que o livro chama de ${h(nome)} é outra; no QG ela se chama ${link('m:' + ptDe.get(o2), ptDe.get(o2))}.` : ''}</p>`; };
  (D.spells || []).forEach(([nome, en, circ, escola, , , , dur, txt, alias]) => {
    const ks = String((D.magiaCls || {})[en] || '').split(',').filter(Boolean), cls = ks.map(k => D.CLASSES[k] ? D.CLASSES[k].nome : k);
    add('m:' + nome, 'magia', nome, (+circ === 0 ? 'Truque' : circ + 'º círculo') + ' · ' + escola, [en, ...(alias || []), LV[en] || ''].join(' '), txt,
      () => avisoLv(nome, en) + M.magiaHtml(nome) + (cls.length ? `<p class="small muted">Lista de: ${h(cls.join(', '))}.</p>` : ''),
      {livro:LV[en] || '', nl:norm(LV[en] || ''), circ:+circ, ks, esc:String(escola).replace(/\s*·\s*ritual/i, '').trim(), rit:/ritual/i.test(escola), conc:/concentra/i.test(dur || '')});
  });
  /* itens mágicos, armas, armaduras, escudo e itens do Homebrew */
  (D.itens || []).forEach(([nome, sint, txt]) => { const s = String(sint || '').trim(), comS = !!s && !/n[aã]o exige/i.test(s);
    add('i:' + nome, 'item', nome, 'Item mágico' + (comS ? ' · exige sintonização' : ''), '', txt, () =>
      (comS ? `<p class="small muted">Sintonização: ${h(s)}</p>` : '') + String(txt || '').split('|').filter(x => x.trim()).map(l => `<p>${lead(l)}</p>`).join('')); });
  Object.entries(D.WEAPONS || {}).forEach(([k, w]) => {
    const tipo = `Arma ${w.cat === 'm' ? 'marcial' : 'simples'}${w.dist ? ' à distância' : ' corpo a corpo'}`, mk = (D.MAESTRIA_ARMA || {})[k];
    const props = (w.props || []).map(p => { const pk = rk(p); return R[pk + '|prop'] ? link('p:' + pk, p) : h(p); });
    add('w:' + k, 'item', w.nome, tipo, k.replace(/_/g, ' '), [w.dado, w.dano, ...(w.props || [])].join(' '), () =>
      `<div class="pop-grid"><span>Dano</span><b>${h(w.dado)} ${h(w.dano)}${w.vers ? ` (${h(w.vers)} com as duas mãos)` : ''}</b>${w.alc ? `<span>Alcance</span><b>${h(D.pesM(w.alc))} m</b>` : ''}</div>`
      + lista('Propriedades', props) + (mk ? `<p><b>Maestria:</b> ${link('ms:' + mk, D.MAESTRIAS[mk] || mk)}</p>` : ''));
  });
  Object.entries(D.ARMORS || {}).forEach(([k, A]) => { if (k === 'nenhuma') return; const I = (D.ARMOR_INFO || {})[k] || {}, nome = String(A.nome).replace(/ \(.*\)$/, '');
    add('a:' + k, 'item', nome, 'Armadura ' + (I.cat || ''), '', (D.ARMOR_CAT_TXT || {})[I.cat] || '', () =>
      `<div class="pop-grid"><span>CA</span><b>${A.base}${A.dex === 'full' ? ' + mod. de Destreza' : A.dex ? ' + mod. de Destreza (máx. 2)' : ''}</b>${I.for ? `<span>Força mínima</span><b>${I.for}</b>` : ''}${I.furt ? '<span>Furtividade</span><b>desvantagem</b>' : ''}</div>`
      + para((D.ARMOR_CAT_TXT || {})[I.cat] || '') + `<p>Sem treinamento nessa categoria: desvantagem em todo teste de Força ou Destreza e não pode conjurar magias.${I.for ? ` Sem a Força mínima, o deslocamento cai 3 m.` : ''}</p>`); });
  add('a:escudo', 'item', 'Escudo', 'Armadura · escudo', 'shield', 'Escudo: +2 na CA.', () => para('+2 na Classe de Armadura enquanto estiver no braço. Pôr ou tirar o escudo gasta a ação Usar um objeto.\nSem treinamento com escudo, ele não dá o bônus de CA.'));
  Object.entries(D.HB_ITEMF || {}).forEach(([nome, x]) => add('h:' + nome, 'item', nome, 'Item do Homebrew' + (x && x.sint ? ' · exige sintonização' : ''), '', x && x.desc, () => para(x && x.desc)));
  /* personagem: classes, características, subclasses, espécies, traços, antecedentes, talentos, maestrias, propriedades e perícias */
  const G = D.guia || {};
  Object.entries(D.CLASSES || {}).forEach(([k, c]) => {
    const feats = (D.CLASS_FEATS || {})[k] || [], subs = ((D.SUB_RES || {})[k] || []).map(s => s.n);
    feats.forEach(([l, n, t], i) => add('cf:' + k + ':' + i, 'pers', n, `Característica de classe · ${c.nome} · nível ${l}`, '', t, () => para(t) + `<p class="small">Classe: ${link('k:' + k, c.nome)}</p>`));
    subs.forEach(sub => { const fs = (D.SUB_FEATS || {})[sub] || [];
      fs.forEach(([l, n, t], i) => add('sf:' + sub + ':' + i, 'pers', n, `Subclasse ${sub} · nível ${l}`, '', t, () => para(t) + `<p class="small">Subclasse: ${link('sb:' + sub, sub)} (${h(c.nome)})</p>`));
      add('sb:' + sub, 'pers', sub, 'Subclasse · ' + c.nome, '', (G.SUBCLASSES || {})[sub] || '', () => para((G.SUBCLASSES || {})[sub] || '')
        + (fs.length ? `<ul class="comp-lis">${fs.map(([l, n], i) => `<li>Nível ${l}: ${link('sf:' + sub + ':' + i, n)}</li>`).join('')}</ul>` : '') + `<p class="small">Classe: ${link('k:' + k, c.nome)}</p>`); });
    const g = (G.CLASSES || {})[k] || {};
    add('k:' + k, 'pers', c.nome, 'Classe', k, [g.frase, ...(g.fortes || [])].join(' '), () => para(g.frase || '')
      + `<div class="pop-grid"><span>Dado de vida</span><b>d${c.dado}</b><span>Salvaguardas</span><b>${(c.saves || []).map(a => h(D.AB_NOME[a] || a)).join(' e ')}</b><span>Perícias</span><b>${c.n} entre ${(c.skills || []).map(s => h(D.SKILL_NOME[s] || s)).join(', ')}</b></div>`
      + (feats.length ? `<h4>Características</h4><ul class="comp-lis">${feats.map(([l, n], i) => `<li>Nível ${l}: ${link('cf:' + k + ':' + i, n)}</li>`).join('')}</ul>` : '')
      + (subs.length ? `<h4>Subclasses</h4><p>${subs.map(s => link('sb:' + s, s)).join(', ')}</p>` : ''));
  });
  const tracoId = t => { const k = rk(t); return R[k + '|traco'] || R[k] ? 'tr:' + k : ''; };
  Object.entries(D.SPECIES || {}).forEach(([k, sp]) => { if (!sp || !sp.nome) return;
    (sp.tracos || []).forEach(t => { const k2 = rk(t), r = R[k2 + '|traco'] || R[k2]; if (r) add('tr:' + k2, 'pers', String(t).replace(/\s*\([^)]*\)\s*$/, '').replace(/:.*$/, ''), r[0], '', r[1], () => para(r[1]) + `<p class="small">Espécie: ${link('e:' + k, sp.nome)}</p>`); });
    const L = (D.LINHAGENS || {})[k];
    if (L) Object.values(L.ops || {}).forEach(o => { const k2 = rk(o.nome), r = R[k2 + '|traco']; if (r) add('tr:' + k2, 'pers', o.nome, r[0], '', r[1], () => para(r[1]) + `<p class="small">Espécie: ${link('e:' + k, sp.nome)}</p>`); });
    add('e:' + k, 'pers', sp.nome, 'Espécie', k, (G.ESPECIES || {})[k] || '', () => para((G.ESPECIES || {})[k] || '')
      + `<div class="pop-grid"><span>Deslocamento</span><b>${D.pesM(sp.desl || 30)} m</b></div>`
      + lista('Traços', (sp.tracos || []).map(t => { const id = tracoId(t); return id ? link(id, t) : h(t); }))
      + (L ? lista(L.rot, Object.values(L.ops || {}).map(o => R[rk(o.nome) + '|traco'] ? link('tr:' + rk(o.nome), o.nome) : h(o.nome))) : ''));
  });
  Object.entries(D.BACKGROUNDS || {}).forEach(([k, b]) => { if (!b || b.custom || !b.nome) return; const g = (G.ANTECEDENTES || {})[k] || {}, tk = b.talento ? rk(b.talento) : '';
    add('b:' + k, 'pers', b.nome, 'Antecedente', k, g.frase || '', () => para(g.frase || '')
      + `<div class="pop-grid"><span>Atributos</span><b>${(b.abs || []).map(a => h(D.AB_NOME[a] || a)).join(', ')}</b><span>Perícias</span><b>${(b.skills || []).map(s => h(D.SKILL_NOME[s] || s)).join(' e ')}</b></div>`
      + (b.talento ? `<p><b>Talento de origem:</b> ${R[tk + '|talento'] || R[tk] ? link('t:' + tk, b.talento) : h(b.talento)}</p>` : '')
      + '<p class="small muted">Na criação: +2 num atributo da lista e +1 noutro, ou +1 nos três.</p>'); });
  (D.FEAT_LIST || []).forEach(f => { const k = rk(f.nome), r = R[k + '|talento'] || (f.cat === 'origem' ? R[k] : null); if (r) add('t:' + k, 'pers', f.nome, r[0], f.en, r[1], () => para(r[1])); });
  Object.entries(D.MAESTRIAS || {}).forEach(([k, n]) => { const r = R[k + '|maestria']; if (r) add('ms:' + k, 'pers', n, 'Maestria de arma', k, r[1], () => para(r[1])
    + lista('Armas', Object.entries(D.MAESTRIA_ARMA || {}).filter(([, m]) => m === k).map(([w]) => D.WEAPONS[w] ? link('w:' + w, D.WEAPONS[w].nome) : '').filter(Boolean))); });
  Object.keys(R).filter(k => k.endsWith('|prop')).forEach(k => { const b = k.slice(0, -5), r = R[k]; add('p:' + b, 'pers', PROP_NOME[b] || b, r[0], b, r[1], () => para(r[1])); });
  (D.SKILLS || []).forEach(([k, n, a]) => add('pe:' + k, 'pers', n, 'Perícia · ' + (D.AB_NOME[a] || a), k, (D.SKILL_TXT || {})[k] || '', () => para((D.SKILL_TXT || {})[k] || '')));
  /* monstros: só o mestre (decisão de 23/12) */
  if (M.mestre()) (D.mons ? D.mons() : []).forEach(m => add('mo:' + m.en, 'mon', m.pt, `Monstro · ND ${m.cr}${m.tipo ? ' · ' + m.tipo : ''}${m.hb ? ' · Homebrew' : ''}`, m.en, m.tipo, null, {en:m.en}));
  C.idx = L; C.porId = new Map(L.map(e => [e.id, e])); C.de = M.mestre();
  return L;
}
const idx = () => (C.idx && C.de === M.mestre()) ? C.idx : indice();
const porId = id => { idx(); return C.porId.get(id) || null; };

/* ===== busca: todas as palavras precisam aparecer (no nome, nos outros nomes ou no texto); o nome pesa muito mais ===== */
const passaF = e => { const F = C.f; return e.cat !== 'magia' || ((!F.cls || e.ks.includes(F.cls)) && (F.circ === '' || e.circ === +F.circ) && (!F.esc || e.esc === F.esc) && (!F.conc || e.conc) && (!F.rit || e.rit)); };
const filtrando = () => { const F = C.f; return !!(F.cls || F.circ !== '' || F.esc || F.conc || F.rit); };
function buscar(q, cat){
  const w = norm(q).split(' ').filter(Boolean), pool = idx().filter(e => (cat === 'tudo' || e.cat === cat) && (cat !== 'magia' || passaF(e)));
  if (!w.length) return cat === 'tudo' ? [] : pool.slice().sort((a, b) => cat === 'magia' ? a.circ - b.circ || a.nome.localeCompare(b.nome) : a.nome.localeCompare(b.nome));
  const tudo = w.join(' '), out = [];
  for (const e of pool){
    let s = 0, ok = true;
    for (const p of w){
      const v = e.n === p ? 100 : e.n.startsWith(p) ? 70 : (' ' + e.n).includes(' ' + p) ? 50 : e.n.includes(p) ? 35
        : (' ' + e.a).includes(' ' + p) ? 30 : e.a.includes(p) ? 18 : (' ' + e.t).includes(' ' + p) ? 6 : p.length >= 4 && e.t.includes(p) ? 3 : 0;
      if (!v){ ok = false; break; } s += v;
    }
    if (!ok) continue;
    if (e.n === tudo || e.nl === tudo) s += 300; else if (e.n.startsWith(tudo)) s += 120; else if (e.a.split(' ').join(' ').includes(tudo)) s += 40;
    out.push([s, e]);
  }
  out.sort((a, b) => b[0] - a[0] || ORD[a[1].cat] - ORD[b[1].cat] || a[1].nome.localeCompare(b[1].nome));
  return out.map(x => x[1]);
}

/* ===== tela ===== */
const opt = (v, l, a) => `<option value="${h(v)}"${String(v) === String(a) ? ' selected' : ''}>${h(l)}</option>`;
/* filtros das magias (os da antiga aba Magias) e o atalho para a classe da minha ficha */
function filtrosHtml(){
  const F = C.f, escolas = [...new Set(idx().filter(e => e.cat === 'magia').map(e => e.esc))].sort((a, b) => a.localeCompare(b));
  const meu = (M.fichas() || []).find(c => CLS_MAG.some(x => x[0] === c.classe));
  return `<div class="comp-filtros">
    <select data-compf="cls" aria-label="Classe">${opt('', 'Todas as classes', F.cls)}${CLS_MAG.map(([k, l]) => opt(k, l, F.cls)).join('')}</select>
    <select data-compf="circ" aria-label="Círculo">${opt('', 'Todos os círculos', F.circ)}${[0,1,2,3,4,5,6,7,8,9].map(n => opt(n, n ? n + 'º círculo' : 'Truques', F.circ)).join('')}</select>
    <select data-compf="esc" aria-label="Escola">${opt('', 'Todas as escolas', F.esc)}${escolas.map(x => opt(x, x, F.esc)).join('')}</select>
    <label class="small"><input type="checkbox" data-compf="conc"${F.conc ? ' checked' : ''}> Concentração</label>
    <label class="small"><input type="checkbox" data-compf="rit"${F.rit ? ' checked' : ''}> Ritual</label>
    ${meu && F.cls !== meu.classe ? `<button type="button" class="btn sm" data-act="comp-mcls" data-cls="${h(meu.classe)}">Só magias de ${h(meu.classeNome || meu.classe)}</button>` : ''}
    ${filtrando() ? '<button type="button" class="btn sm" data-act="comp-limpar">Limpar filtros</button>' : ''}</div>`;
}
/* magia aberta: pôr na ficha (abre o pedido "Aprender magia" já preenchido, como fazia a aba Magias) */
function addHtml(e){
  const F = M.fichas() || []; if (!F.length) return '';
  const fc = F.find(c => c.id === C.ficha) || F[0], fora = fc.classe && e.ks.length && !e.ks.includes(fc.classe);
  return `<div class="comp-add row" style="gap:8px;align-items:center;margin-top:8px">${F.length > 1 ? `<select data-compf="ficha" aria-label="Ficha">${F.map(c => opt(c.id, c.nome + (c.classeNome ? ' (' + c.classeNome + ')' : ''), fc.id)).join('')}</select>` : ''}
    <button type="button" class="btn sm pri" data-act="comp-add" data-id="${h(e.id)}">Adicionar à ficha de ${h(fc.nome)}</button>
    ${fora ? `<span class="small muted">Esta magia não é da lista de ${h(fc.classeNome || fc.classe)}: no pedido, marque que não conta no limite (vem de talento ou item).</span>` : ''}</div>`;
}
const itemHtml = e => `<button type="button" class="comp-it" data-act="comp-ver" data-id="${h(e.id)}"><span class="comp-n">${h(e.nome)}</span><span class="comp-t">${h(e.tipo)}</span>${e.livro && norm(C.q) ? `<span class="comp-x">No livro de 2024: ${h(e.livro)}</span>` : ''}${e.x ? `<span class="comp-x">${h(e.x)}${e.x.length >= 120 ? '…' : ''}</span>` : ''}</button>`;
function resultadosHtml(){
  const cats = CATS.filter(([k]) => k !== 'mon' || M.mestre());
  const r = buscar(C.q, C.cat), q = norm(C.q);
  const cont = q ? Object.fromEntries(cats.map(([k]) => [k, k === 'tudo' ? null : buscar(C.q, k).length])) : {};
  const chips = `<div class="comp-cats" role="group" aria-label="Filtrar">${cats.map(([k, l]) => `<button type="button" class="btn sm${C.cat === k ? ' pri' : ''}" data-act="comp-cat" data-cat="${k}" aria-pressed="${C.cat === k}">${l}${cont[k] != null ? ` <span class="muted">${cont[k]}</span>` : ''}</button>`).join('')}</div>`;
  let corpo;
  if (!q && C.cat === 'tudo'){
    const rec = recentes().map(porId).filter(Boolean), cond = idx().filter(e => e.cat === 'cond');
    corpo = (rec.length ? `<h4>Abertos por último</h4>${rec.map(itemHtml).join('')}` : '')
      + `<h4>Condições</h4><div class="comp-conds">${cond.map(e => `<button type="button" class="btn sm" data-act="comp-ver" data-id="${h(e.id)}">${h(e.nome)}</button>`).join('')}</div>`
      + `<p class="small muted">Digite um nome ou uma palavra: "agarrado", "bola de fogo", "descanso", "espada longa", "fúria"${M.mestre() ? ', "goblin"' : ''}. Também acha pelo nome em inglês.</p>`;
  } else if (!r.length) corpo = `<p class="muted">Nada encontrado${q ? ` para "${h(C.q)}"` : ''}.${M.mestre() || C.cat === 'mon' ? '' : ' As fichas dos monstros ficam só com o mestre.'}</p>`;
  else corpo = r.slice(0, C.lim).map(itemHtml).join('') + (r.length > C.lim ? `<p class="small muted">Mostrando ${C.lim} de ${r.length}. <button type="button" class="btn sm" data-act="comp-mais">Mostrar mais</button></p>` : '');
  return chips + (C.cat === 'magia' ? filtrosHtml() : '') + `<div class="comp-res" id="comp-res">${corpo}</div>`;
}
function detalheHtml(e){
  const g = M.regraMesa(e.nome);
  return `<div class="comp-topo"><button type="button" class="btn sm" data-act="comp-voltar">← ${C.pilha.length ? 'Voltar' : 'Resultados'}</button><button type="button" class="btn sm" data-act="comp-fechar" aria-label="Fechar o Compêndio">✕</button></div>
    <div><div class="small muted">${h(e.tipo)}</div><h3 id="comp-t">${h(e.nome)}</h3></div>
    <div class="comp-corpo">${e.html ? e.html() : ''}${e.cat === 'magia' ? addHtml(e) : ''}${g ? `<div class="pop-sec"><div class="small muted">Texto do mestre</div>${para(g)}</div>` : ''}</div>
    <p class="small muted comp-cred">${e.cat === 'item' && e.id.startsWith('h:') ? 'Item do Homebrew desta mesa.' : e.cat === 'magia' && (window.MESA_MAGIAS_FORA || []).some(en => (window.MESA_MAGIAS || []).some(s => s[1] === en && s[0] === e.nome)) ? 'Resumo próprio, escrito com ajuda de IA. Magia do Livro do Jogador de 2024, que não está no livro de regras livre.' : 'Resumo próprio, escrito com ajuda de IA, baseado nas regras da 5E (SRD 5.2.1, CC BY 4.0).'} ${M.creditos}</p>`;
}
function html(){
  if (!C.aberto) return '';
  const e = C.ver && porId(C.ver);
  const box = e ? detalheHtml(e) : `<div class="comp-topo"><h3 style="margin:0">🔍 Compêndio</h3><button type="button" class="btn sm" data-act="comp-fechar" aria-label="Fechar o Compêndio">✕</button></div>
    <input id="comp-q" type="search" placeholder="Buscar regra, condição, magia, item${M.mestre() ? ', monstro' : ''}…" value="${h(C.q)}" autocomplete="off" aria-label="Buscar no Compêndio">
    <div id="comp-lista">${resultadosHtml()}</div>`;
  const mp = C.mon && !M.popAqui() ? M.monPop() : '';
  if (C.mon && !mp && !M.popAqui()) C.mon = false;
  return `<div class="comp-bg" data-act="comp-fechar"></div><div class="comp-box" role="dialog" aria-modal="true" aria-label="Compêndio"${e ? ' aria-labelledby="comp-t"' : ''}>${box}</div>${mp}`;
}
/* redesenha a janela; não mexe se nada mudou (o campo de busca continua com o foco e o cursor no lugar) */
function desenhar(){
  const el = document.getElementById('comp'); if (!el) return;
  const novo = html();
  if (!C.aberto){ if (el.innerHTML) el.innerHTML = ''; el.hidden = true; C.html = ''; return; }
  if (novo === C.html) return;
  const a = document.activeElement, foco = a && el.contains(a) ? a.id : null, cur = foco && 'selectionStart' in a ? a.selectionStart : null;
  const box = el.querySelector('.comp-corpo, .comp-res'), sc = box ? box.scrollTop : 0, mesmo = C.html && C.ver === C.verDesenhado;
  el.hidden = false; el.innerHTML = novo; C.html = novo; C.verDesenhado = C.ver;
  if (mesmo && sc){ const b2 = el.querySelector('.comp-corpo, .comp-res'); if (b2) b2.scrollTop = sc; }
  if (foco){ const f = document.getElementById(foco); if (f){ f.focus(); if (cur != null && f.setSelectionRange) try { f.setSelectionRange(cur, cur); } catch {} } }
}
/* só a lista de resultados (ao digitar): o campo não é trocado */
function atualizarLista(){ const l = document.getElementById('comp-lista'); if (!l) return desenhar(); l.innerHTML = resultadosHtml(); C.html = html(); }

function abrir(q, cat){
  C.aberto = true; C.ver = null; C.pilha = []; C.idx = null; if (q != null) C.q = String(q); if (cat){ C.cat = cat; C.lim = 80; }
  desenhar(); const i = document.getElementById('comp-q'); if (i){ i.focus(); i.select(); }
}
function fechar(){ C.aberto = false; C.ver = null; C.pilha = []; C.mon = false; desenhar(); }
function ver(id, deLink){
  const e = porId(id); if (!e) return;
  lembrar(id);
  if (e.cat === 'mon'){ C.mon = !M.popAqui(); M.verMon(e.en); desenhar(); return; }
  if (deLink && C.ver) C.pilha.push(C.ver); else if (!deLink) C.pilha = [];
  C.ver = id; desenhar();
  const b = document.querySelector('#comp .comp-corpo'); if (b) b.scrollTop = 0;
  const v = document.querySelector('#comp [data-act="comp-voltar"]'); if (v) v.focus();
}
function voltar(){ C.ver = C.pilha.pop() || null; desenhar(); if (!C.ver){ const i = document.getElementById('comp-q'); if (i) i.focus(); } }
function acao(a, t){
  if (a === 'comp-abrir'){ C.aberto ? fechar() : abrir(); return; }
  if (a === 'comp-magias'){ abrir('', 'magia'); return; } /* atalho Magias do Início (a aba Magias saiu em 23/12) */
  if (a === 'comp-fechar'){ fechar(); return; }
  if (a === 'comp-cat'){ C.cat = t.dataset.cat || 'tudo'; C.lim = 80; atualizarLista(); return; }
  if (a === 'comp-mais'){ C.lim += 80; atualizarLista(); return; }
  if (a === 'comp-mcls'){ C.f.cls = t.dataset.cls || ''; C.lim = 80; atualizarLista(); return; }
  if (a === 'comp-limpar'){ C.f = {cls:'', circ:'', esc:'', conc:false, rit:false}; C.lim = 80; atualizarLista(); return; }
  if (a === 'comp-add'){ const e = porId(t.dataset.id), F = M.fichas() || [], fc = F.find(c => c.id === C.ficha) || F[0]; if (!e || !fc) return; fechar(); M.addMagia(fc.id, e.nome, e.circ); return; }
  if (a === 'comp-ver'){ ver(t.dataset.id, !!t.closest('.comp-corpo')); return; }
  if (a === 'comp-voltar'){ voltar(); return; }
}
document.addEventListener('input', e => { if (e.target && e.target.id === 'comp-q'){ C.q = e.target.value; C.lim = 80; atualizarLista(); } });
document.addEventListener('change', e => { const t = e.target, k = t && t.dataset && t.dataset.compf; if (!k) return;
  if (k === 'ficha'){ C.ficha = t.value; desenhar(); return; }
  C.f[k] = t.type === 'checkbox' ? t.checked : t.value; C.lim = 80; atualizarLista(); });
document.addEventListener('keydown', e => {
  const t = e.target, digitando = t && /INPUT|TEXTAREA|SELECT/.test(t.tagName) || (t && t.isContentEditable);
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')){ e.preventDefault(); C.aberto && !C.ver ? fechar() : abrir(); return; }
  if (!C.aberto){ if (e.key === '/' && !digitando){ e.preventDefault(); abrir(); } return; }
  if (e.key === 'Escape'){
    if (C.mon || (M.popAqui() && M.monPop())) return; /* a ficha do monstro fecha primeiro (módulo das masmorras) */
    e.preventDefault(); C.ver ? voltar() : fechar(); return; }
  if (t && t.id === 'comp-q' && e.key === 'Enter'){ const p = document.querySelector('#comp-res .comp-it'); if (p){ e.preventDefault(); ver(p.dataset.id); } return; }
  if (t && t.id === 'comp-q' && e.key === 'ArrowDown'){ const p = document.querySelector('#comp-res .comp-it'); if (p){ e.preventDefault(); p.focus(); } return; }
});
const botao = () => `<button class="btn sm comp-b" data-act="comp-abrir" aria-expanded="${C.aberto}" title="Compêndio: regras, condições, magias, itens${M.mestre() ? ' e monstros' : ''} (Ctrl+K)">🔍<span class="hide-cel"> Compêndio</span></button>`;
return {botao, acao, desenhar, abrir, fechar, aberto:() => C.aberto, monAberto:() => C.aberto && C.mon,
  /* testes */ filtros:f => { Object.assign(C.f, f || {}); }, buscar:(q, cat) => buscar(q, cat || 'tudo').map(e => ({id:e.id, cat:e.cat, nome:e.nome, tipo:e.tipo})), ver, estado:() => C, indice:() => idx().length};
};
