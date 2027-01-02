/* ===== Ficha guiada (spec ficha-guiada-mesa-de-rpg.md) =====
   Fase 1: janela "Como você quer criar seu personagem?" (Quero ajuda / Faço sozinho) e troca de modo sem perder nada.
   Fase 2: passo a passo da 5ª edição (estilo → classe → antecedente → espécie → atributos → perícias → equipamento e magias →
   detalhes e revisão), com sugestões e textos simples de dados-guia.js. O rascunho é o mesmo S.draft da ficha completa e os
   campos são as mesmas partes (criarPartes no mesa.html), então as regras e a validação não mudam.
   Rascunho: d.modo ('guiado' | 'sozinho'), d.guia = {passo, estilo, simples, avisos[]}, d.tocou = {campo:true},
             d.magias = [{nome, circ}], d.itens = [[nome, qtd]], d.equipDe (classe do pacote recomendado), d.aparencia, d.personalidade.
   Uso: const GUIA = window.MESA_GUIA(M); M = {draft(), render(), salvar(), set(campo, valor), levelPanel(d, r), isMestre(), dados()}. */
window.MESA_GUIA = function(M){
'use strict';
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G = () => window.MESA_GUIA_DADOS || {CLASSES:{}, ESPECIES:{}, ANTECEDENTES:{}, ATRIBUTOS:{}, ESTILO:{ops:[], ops2:[]}, DIFS:{}, fraseMagia:() => ''};
const STD = [15, 14, 13, 12, 10, 8];

/* etapas; campos = o que conta como "já feito" ao vir da ficha completa */
const PASSOS = [
  {k:'estilo', nome:'Estilo de jogo', campos:['estilo', 'classe']},
  {k:'classe', nome:'Classe', campos:['classe', 'ordem']},
  {k:'origem', nome:'Antecedente', campos:['antecedente', 'bonusModo', 'b2', 'b1', 'customAbs', 'customSkills', 'customTalento']},
  {k:'especie', nome:'Espécie', campos:['especie', 'linhagem', 'talentoHumano']},
  {k:'atributos', nome:'Atributos', campos:['padrao', 'compra', 'manual', 'metodo', 'rolados', 'rolagem']},
  {k:'pericias', nome:'Perícias', campos:['classSkills', 'extraSkill']},
  {k:'equip', nome:'Equipamento e magias', campos:['armadura', 'escudo', 'ouro', 'arma1', 'arma2', 'magias', 'itens']},
  {k:'detalhes', nome:'Detalhes e revisão', campos:['nome', 'alinhamento', 'campanha', 'historia', 'retrato', 'aparencia', 'personalidade']}
];
const idx = k => PASSOS.findIndex(p => p.k === k);
function etapaDe(d){
  const t = d.tocou || {};
  let i = PASSOS.findIndex(p => !p.campos.some(c => t[c]));
  if (i < 0) i = PASSOS.length - 1;
  /* atributos de outro método: o guiado só usa o conjunto padrão, então para ali para a pessoa decidir */
  const ia = idx('atributos');
  return d.metodo && d.metodo !== 'padrao' && ia < i ? ia : i;
}
const guia = d => (d.guia ||= {passo:0});
function mudarModo(m){
  const d = M.draft(); if (!d) return;
  if (m === 'guiado'){ const vinha = d.modo; d.modo = 'guiado'; guia(d).passo = vinha === 'sozinho' ? etapaDe(d) : 0; d.guia.avisos = []; }
  else d.modo = 'sozinho';
  M.salvar(); M.render();
}
function irPara(i){
  const d = M.draft(); if (!d) return;
  const g = guia(d); g.passo = Math.max(0, Math.min(PASSOS.length - 1, i)); g.avisos = [];
  M.salvar(); M.render();
  const topo = document.querySelector('.guia'); if (topo && topo.scrollIntoView) topo.scrollIntoView({block:'start'});
}

/* ---------- regras de sugestão (sem escolher pelo jogador) ---------- */
/* 2 ou 3 classes para o estilo escolhido; simples = 1 (simples) a 3 (muitas opções) */
function sugerir(estilo, simples){
  const C = G().CLASSES, D = M.dados().CLASSES;
  const l = Object.keys(C).filter(k => D[k] && (C[k].est || {})[estilo])
    .map(k => ({k, p:C[k].est[estilo] * 10 - (simples ? Math.abs(C[k].dif - simples) * 4 : 0)}))
    .sort((a, b) => b.p - a.p || a.k.localeCompare(b.k));
  return l.slice(0, 3).filter((x, i) => i < 2 || x.p >= l[0].p - 10).map(x => x.k);
}
const ordemAtr = classe => (G().CLASSES[classe] || {}).atr || ['FOR','DES','CON','INT','SAB','CAR'];
function sugAtributos(d){ const o = ordemAtr(d.classe); d.metodo = 'padrao'; o.forEach((a, i) => { d.padrao[a] = STD[i]; }); (d.tocou ||= {}).padrao = true; }
function absDoAnt(d){ const D = M.dados(), bg = D.BACKGROUNDS[d.antecedente] || {}; return bg.custom ? (d.customAbs || []).filter(Boolean) : (bg.abs || []); }
function sugAumentos(d){ const o = ordemAtr(d.classe), abs = [...absDoAnt(d)].sort((a, b) => o.indexOf(a) - o.indexOf(b));
  if (abs.length < 2) return false; d.bonusModo = '2-1'; d.b2 = abs[0]; d.b1 = abs[1]; (d.tocou ||= {}).b2 = true; return true; }
/* magias da classe por círculo: [{nome, en, circ, frase}] */
function magiasDe(classe, circ){ return M.dados().magiasDaClasse(classe, circ).map(s => ({...s, frase:G().fraseMagia(s.en, s.txt)})); }
function recomendado(d, lim){
  const D = M.dados(), C = G().CLASSES[d.classe]; if (!C) return false;
  const e = C.equip;
  if (C.estilo && !d.estilo) d.estilo = C.estilo;
  d.armadura = e.armadura; d.escudo = !!e.escudo; d.arma1 = e.arma1 || ''; d.arma2 = e.arma2 || ''; d.ouro = e.ouro; d.itens = e.itens.map(x => [...x]); d.equipDe = d.classe;
  d.magias = [];
  if (lim){
    const lst = D.listaDe(d), sem = D.sempre(d);
    const ach = (lista, circ, n) => (lista || []).map(en => D.magiasDaClasse(lst, circ).find(s => s.en === en)).filter(s => s && !sem.includes(s.nome)).slice(0, n).map(s => ({nome:s.nome, circ}));
    d.magias = [...ach(C.truques, 0, lim.truques), ...ach(C.magias, 1, lim.preparadas)];
  }
  ['armadura','escudo','arma1','arma2','ouro','itens','magias'].forEach(k => { (d.tocou ||= {})[k] = true; });
  return true;
}
/* depois de mudar algo numa etapa: tira o que deixou de valer nas etapas seguintes e avisa (o mesa.html já filtrou perícias e magias) */
function aoMudar(f, antes, d){
  const D = M.dados(), av = [], cl = D.CLASSES[d.classe] || {};
  if (f === 'classe' && antes.classe !== d.classe){
    const sk = (antes.classSkills || []).filter(s => !(d.classSkills || []).includes(s));
    if (sk.length) av.push('Perícias que não são de ' + cl.nome + ' saíram: ' + sk.map(s => D.SKILL_NOME[s]).join(', ') + '.');
    /* magias que continuam na lista, mas passam do limite da classe nova: ficam as primeiras */
    const lim = (M.partes(d).pd.magia) || {truques:0, preparadas:0}, conta = {0:0, 1:0};
    d.magias = (d.magias || []).filter(m => { const c = +m.circ > 0 ? 1 : 0; conta[c]++; return conta[c] <= (c ? lim.preparadas : lim.truques); });
    const mg = (antes.magias || []).filter(m => !(d.magias || []).some(x => x.nome === m.nome));
    if (mg.length) av.push('Magias que não valem para ' + cl.nome + ' (fora da lista ou acima do limite) saíram: ' + mg.map(m => m.nome).join(', ') + '.');
    if (antes.ordem && !d.ordem) av.push('A escolha de ordem da classe anterior saiu.');
    if (d.equipDe && d.equipDe !== d.classe) av.push('O equipamento foi escolhido para ' + ((D.CLASSES[d.equipDe] || {}).nome || 'outra classe') + '. Na etapa de equipamento, use a escolha recomendada de novo ou confira item por item.');
    if (d.metodo === 'padrao' && Object.values(antes.padrao || {}).some(Boolean)) av.push('Os atributos foram posicionados para a classe anterior; vale conferir na etapa de atributos.');
  }
  if (f === 'antecedente' && antes.antecedente !== d.antecedente){
    if ((antes.b2 && !d.b2) || (antes.b1 && !d.b1)) av.push('Os aumentos de atributo do antecedente anterior não valem para ' + ((D.BACKGROUNDS[d.antecedente] || {}).nome || 'o novo') + ' e foram tirados; escolha de novo.');
    if (antes.talentoHumano && !d.talentoHumano) av.push('O talento extra do Humano (' + antes.talentoHumano + ') agora vem do antecedente e saiu; escolha outro na etapa Espécie.');
    if (antes.talentoHumanoLista && !d.talentoHumanoLista) av.push('A lista do Iniciado em Magia do Humano (' + antes.talentoHumanoLista + ') agora vem do antecedente; escolha outra na etapa Espécie.');
    if (antes.extraSkill && !d.extraSkill) av.push('A perícia extra (' + D.SKILL_NOME[antes.extraSkill] + ') agora vem do antecedente e saiu; escolha outra na etapa Perícias.');
    const sk = (antes.classSkills || []).filter(s => !(d.classSkills || []).includes(s));
    if (sk.length) av.push('Perícias repetidas com o antecedente saíram: ' + sk.map(s => D.SKILL_NOME[s]).join(', ') + '.');
  }
  if (f === 'especie' && antes.especie !== d.especie && antes.linhagem) av.push('A linhagem da espécie anterior saiu; escolha a da nova espécie.');
  if (av.length) guia(d).avisos = [...(guia(d).avisos || []), ...av];
}

/* ---------- Fase 3: "O que isso significa?" ----------
   Explicações prontas (dados-guia.js, EXPLICA) não chamam a IA. Conteúdo da mesa sem texto pronto: a IA explica a partir da
   descrição cadastrada (resultado guardado no aparelho); se a IA falhar ou não existir, aparece a descrição cadastrada.
   A IA nunca escolhe nem diz qual opção é a melhor. */
const X = {aberto:null, cache:{}, ia:null, chamadas:0};
try { X.cache = JSON.parse(localStorage.getItem('mesa-explica') || '{}') || {}; } catch { X.cache = {}; }
const qb = (chave, rot) => `<button type="button" class="guia-qb" data-guia="expl" data-k="${h(chave)}" aria-label="O que isso significa: ${h(rot)}?" title="O que isso significa?">?</button>`;
const CAMPO_NOME = {nome:'Nome', imagem:'Imagem', alinhamento:'Alinhamento', campanha:'Campanha', metodo:'Método dos atributos', bonus:'Aumentos do antecedente', pericias:'Perícias', nivel:'Nível inicial', armadura:'Armadura', escudo:'Escudo', ouro:'Ouro', arma:'Armas', historia:'História', linhagem:'Linhagem', ordem:'Ordem da classe', estilo:'Estilo de Luta', magias:'Magias', itens:'Itens'};
function infoDe(chave){
  const i = chave.indexOf(':'), tipo = chave.slice(0, i), k = chave.slice(i + 1), D = M.dados(), E = G().EXPLICA || {};
  const titulo = tipo === 'etapa' ? ((PASSOS.find(p => p.k === k) || {}).nome || k) : tipo === 'classe' ? (D.CLASSES[k] || {}).nome : tipo === 'especie' ? (D.SPECIES[k] || {}).nome
    : tipo === 'antecedente' ? (D.BACKGROUNDS[k] || {}).nome : tipo === 'atributo' ? D.AB_NOME[k] : tipo === 'campo' ? (CAMPO_NOME[k] || k) : k;
  const p = E[chave];
  if (p) return {chave, tipo, k, titulo:titulo || k, txt:p[0], ex:p[1] || '', ag:p[2] || '', fonte:'pronta'};
  const ds = D.descSimples ? D.descSimples(tipo, k) : '';
  if (ds) return {chave, tipo, k, titulo:titulo || k, txt:ds, ex:'', ag:'', fonte:'mesa', desc:D.descCadastrada(tipo, k) || ''};
  if (tipo === 'magia'){ const s = D.magia(k); if (s) return {chave, tipo, k, titulo:s.nome, txt:G().fraseMagia(s.en, s.txt), desc:s.txt, fonte:'pronta'}; }
  const desc = M.dados().descCadastrada(tipo, k) || '';
  return {chave, tipo, k, titulo:titulo || k, desc, fonte:'ia'};
}
async function iaPadrao(prompt){
  if (!window.claude || typeof window.claude.use !== 'function') throw new Error('sem IA');
  const s = await window.claude.use('sample'); if (typeof s !== 'function') throw new Error('sem IA');
  const r = await s(prompt, {modelTier:'default', cache:false});
  return String((r && r.text) || '');
}
const TIPO_NOME = {classe:'a classe', especie:'a espécie', antecedente:'o antecedente', talento:'o talento', subclasse:'a subclasse'};
function promptIa(x){
  return `Você ajuda quem nunca jogou RPG da 5ª edição a montar a ficha. Explique em português simples o que é ${TIPO_NOME[x.tipo] || 'a opção'} "${x.titulo}", usando só a descrição cadastrada abaixo (conteúdo desta mesa).
Regras: no máximo 3 frases; dê um exemplo curto de situação de jogo; não diga que é a melhor opção e não recomende escolher; pode dizer que tipo de jogador costuma gostar.
Responda exatamente em três linhas:
Explicação: ...
Exemplo: ...
Para quem: ...

Descrição cadastrada:
"""
${String(x.desc || '').slice(0, 4000)}
"""`;
}
function lerIa(t){
  const pega = rot => { const m = new RegExp('^\\s*' + rot + '\\s*:\\s*(.+)$', 'im').exec(t); return m ? m[1].trim() : ''; };
  const txt = pega('Explica(?:ç|c)(?:ã|a)o'), ex = pega('Exemplo'), ag = pega('Para quem');
  return txt ? {txt, ex, ag} : {txt:String(t || '').trim().slice(0, 600), ex:'', ag:''};
}
function abrirExpl(chave){
  const x = infoDe(chave); X.aberto = x;
  if (x.fonte === 'ia'){
    const ck = chave + '|' + String(x.desc || '').length;
    if (X.cache[ck]){ Object.assign(x, X.cache[ck]); x.fonte = 'ia'; }
    else if (!x.desc){ x.falhou = true; }
    else {
      x.carregando = true; X.chamadas++;
      Promise.resolve().then(() => (X.ia || iaPadrao)(promptIa(x))).then(t => {
        const r = lerIa(t); if (!r.txt) throw new Error('vazio');
        X.cache[ck] = r; try { localStorage.setItem('mesa-explica', JSON.stringify(X.cache)); } catch {}
        if (X.aberto === x){ Object.assign(x, r); x.carregando = false; M.render(); }
      }).catch(() => { if (X.aberto === x){ x.carregando = false; x.falhou = true; M.render(); } });
    }
  }
  M.render();
}
/* escolha atual de um campo (Espécie, Classe, Antecedente): mostra junto */
function escolhaDe(chave){
  const d = M.draft(); if (!d) return null;
  const m = {'etapa:classe':'classe:' + d.classe, 'etapa:especie':'especie:' + d.especie, 'etapa:origem':'antecedente:' + d.antecedente}[chave];
  return m ? infoDe(m) : null;
}
function modalExpl(){
  const x = X.aberto; if (!x) return '';
  const esc = escolhaDe(x.chave), linha = y => `${y.txt ? `<p>${h(y.txt)}</p>` : ''}${y.ex ? `<p class="small"><b>Exemplo:</b> ${h(y.ex)}</p>` : ''}${y.ag ? `<p class="small"><b>Para quem:</b> ${h(y.ag)}</p>` : ''}`;
  const corpo = x.carregando ? `<p class="small muted" role="status">Preparando a explicação…</p>${x.desc ? `<p class="small">${h(x.desc)}</p>` : ''}`
    : x.falhou ? `<p class="small muted" role="status">Não deu para gerar a explicação agora. Esta é a descrição cadastrada:</p><p>${h(x.desc || 'Sem descrição cadastrada. Pergunte ao mestre.')}</p>`
    : linha(x) + (x.desc && x.tipo === 'magia' ? `<details class="small"><summary>Resumo completo</summary>${h(x.desc)}</details>` : '');
  return `<div class="ef-modal guia-expl" role="dialog" aria-modal="true" aria-labelledby="guia-expl-t"><div class="panel ef-form">
    <div class="row between"><h3 id="guia-expl-t" style="margin:0">${h(x.titulo)}</h3><button type="button" class="btn sm" data-guia="expl-x" aria-label="Fechar">✕</button></div>
    ${corpo}
    ${esc && esc.chave !== x.chave ? `<div class="guia-det"><b>Sua escolha: ${h(esc.titulo)}</b>${esc.fonte === 'pronta' ? linha(esc) : ''}</div>` : ''}
    ${x.fonte === 'ia' && !x.falhou && !x.carregando ? '<p class="small muted">Explicação gerada pela IA a partir do conteúdo cadastrado pelo mestre.</p>' : ''}
    ${x.fonte === 'mesa' ? '<p class="small muted">Conteúdo da mesa: descrição escrita pelo mestre.</p>' : ''}
  </div></div>`;
}

/* ---------- janela de escolha do modo ---------- */
function popup(){
  return `<div class="ef-modal guia-modal" role="dialog" aria-modal="true" aria-labelledby="guia-pergunta"><div class="panel ef-form">
    <h3 id="guia-pergunta" style="margin:0">Como você quer criar seu personagem?</h3>
    <button type="button" class="guia-op" data-guia="modo" data-m="guiado"><b>🧭 Quero ajuda</b><span>O app te guia passo a passo e explica cada escolha.</span></button>
    <button type="button" class="guia-op" data-guia="modo" data-m="sozinho"><b>📝 Faço sozinho</b><span>Você vai direto para a ficha completa.</span></button>
    <button type="button" class="guia-op" data-act="imp-abrir"><b>📥 Importar uma ficha pronta</b><span>PDF do D&amp;D Beyond ou ficha exportada pelo QG.</span></button>
    <div class="small muted">Dá para trocar de modo a qualquer momento sem perder o que já foi preenchido.</div>
    <div><button type="button" class="btn sm" data-act="tab" data-tab="personagens">Agora não</button></div>
  </div></div>`;
}

/* ---------- partes das etapas ---------- */
const cartao = (on, attrs, titulo, txt, extra, chave, rot) => `<div class="guia-cw"><button type="button" class="guia-op guia-card${on ? ' on' : ''}" aria-pressed="${on}" ${attrs}><b>${titulo}</b>${txt ? `<span>${txt}</span>` : ''}${extra || ''}</button>${chave ? qb(chave, rot || '') : ''}</div>`;
function passoEstilo(d){
  const E = G().ESTILO, g = guia(d), D = M.dados();
  const sug = g.estilo ? sugerir(g.estilo, g.simples) : [];
  return `<p class="small">Responda do seu jeito; não existe resposta errada. No fim, quem escolhe é você.</p>
    <div class="guia-q"><b>${h(E.pergunta)}</b><div class="guia-grade">${E.ops.map(o => cartao(g.estilo === o.k, `data-guia="estilo" data-k="${o.k}"`, h(o.t), h(o.d))).join('')}</div></div>
    <div class="guia-q"><b>${h(E.pergunta2)}</b><div class="guia-grade">${E.ops2.map(o => cartao(g.simples === o.k, `data-guia="simples" data-k="${o.k}"`, h(o.t), h(o.d))).join('')}</div></div>
    ${sug.length ? `<div class="guia-sug" role="status"><b>Classes que combinam com isso:</b>
      <div class="guia-grade">${sug.map(k => cartao(d.classe === k && (d.tocou || {}).classe, `data-guia="classe" data-k="${k}" data-ir="1"`, '⭐ ' + h(D.CLASSES[k].nome), h(G().CLASSES[k].frase), '', 'classe:' + k, D.CLASSES[k].nome)).join('')}</div></div>` : ''}
    <div style="margin-top:8px"><button type="button" class="btn sm" data-guia="ir" data-k="classe">Ver todas as classes</button></div>`;
}
function passoClasse(d, P){
  const D = M.dados(), C = G().CLASSES, g = guia(d), sug = g.estilo ? sugerir(g.estilo, g.simples) : [];
  const ks = Object.keys(D.CLASSES), cl = D.CLASSES[d.classe] || {}, x = C[d.classe];
  const lista = ks.map(k => { const c = D.CLASSES[k], gx = C[k], mesa = k.startsWith('hb_');
    return cartao(d.classe === k, `data-guia="classe" data-k="${k}"`, (sug.includes(k) ? '⭐ ' : '') + h(c.nome) + (mesa ? ' <span class="guia-tag">conteúdo da mesa</span>' : ''), h(gx ? gx.frase : (c.desc || (mesa ? 'Classe cadastrada pelo mestre.' : ''))), '', 'classe:' + k, c.nome); }).join('');
  const det = x ? `<div class="guia-det"><h4>${h(cl.nome)}</h4><p>${h(x.frase)}</p>
      <div class="small"><b>Pontos fortes:</b> ${x.fortes.map(h).join(' · ')}</div>
      <div class="small"><b>Para iniciantes:</b> ${h(G().DIFS[x.dif] || '')} · <b>Dado de vida:</b> d${cl.dado} · <b>Atributo principal:</b> ${h(D.AB_NOME[x.atr[0]])}</div></div>` : '';
  return `<p class="small">A classe é o que o seu personagem sabe fazer de melhor.${sug.length ? ' As marcadas com ⭐ combinam com o que você respondeu, mas você pode escolher qualquer uma.' : ''}</p>
    <div class="guia-grade">${lista}</div>${det}${P.ordem}${P.estilo}
    <details class="small" style="margin-top:10px"><summary>Começar acima do nível 1? (só se o mestre pedir; a subclasse aparece no nível 3)</summary>${M.levelPanel(d, P.r, {semEstilo:!!P.estilo})}</details>${P.escolhas}`;
}
function passoOrigem(d, P){
  const D = M.dados(), A = G().ANTECEDENTES, bg = D.BACKGROUNDS[d.antecedente] || {};
  /* ⭐ = antecedente que aumenta o atributo principal da classe (só classes do guia; homebrew não tem a ordem dos atributos) */
  const gc = G().CLASSES[d.classe], principal = gc && gc.atr ? gc.atr[0] : '', nomeCl = (D.CLASSES[d.classe] || {}).nome || '';
  const combina = k => { const b = D.BACKGROUNDS[k]; return !!(principal && b && !b.custom && (b.abs || []).includes(principal)); };
  const card = k => { const b = D.BACKGROUNDS[k], a = A[k] || {}; return cartao(d.antecedente === k, `data-guia="antecedente" data-k="${k}"`, (combina(k) ? '⭐ ' : '') + h(b.nome) + (a.srd || b.custom ? '' : ' <span class="guia-tag">conteúdo da mesa</span>'), h(a.frase || b.desc || (b.hb ? 'Antecedente cadastrado pelo mestre.' : b.custom ? 'Um antecedente de outro livro, combinado com o mestre.' : '')), '', 'antecedente:' + k, b.nome); };
  const srd = Object.keys(D.BACKGROUNDS).filter(k => (A[k] || {}).srd), outros = Object.keys(D.BACKGROUNDS).filter(k => !(A[k] || {}).srd);
  const det = !bg.custom && bg.abs ? `<div class="guia-det"><h4>${h(bg.nome)}</h4>
      <div class="small"><b>Aumentos possíveis:</b> ${bg.abs.map(a => D.AB_NOME[a]).join(', ')} · <b>Perícias:</b> ${bg.skills.map(s => D.SKILL_NOME[s]).join(', ')}</div>
      <div class="small"><b>Talento de origem:</b> ${h(bg.talento)}</div>
      ${principal && !combina(d.antecedente) ? `<div class="small" style="color:var(--orange);margin-top:4px">Este antecedente não aumenta ${h(D.AB_NOME[principal])}, o atributo principal de ${h(nomeCl)}. Dá para jogar assim, mas os marcados com ⭐ ajudam mais.</div>` : ''}</div>` : '';
  const nMais = outros.filter(combina).length;
  return `<p class="small">O antecedente é a vida do personagem antes da aventura. <b>Nas regras de 2024 (5E) os aumentos de atributo vêm do antecedente, não da espécie:</b> +2 num atributo e +1 em outro, ou +1 em três, sempre entre os atributos que o antecedente lista.${principal ? ` Os marcados com ⭐ aumentam <b>${h(D.AB_NOME[principal])}</b>, o atributo principal de ${h(nomeCl)}.` : ''}</p>
    <div class="guia-grade">${srd.map(card).join('')}</div>
    <details class="guia-mais"${outros.includes(d.antecedente) ? ' open' : ''}><summary>Mais opções da mesa (${outros.length})${nMais ? ` · ⭐ ${nMais} ${nMais === 1 ? 'combina' : 'combinam'} com ${h(nomeCl)}` : ''}</summary><div class="guia-grade">${outros.map(card).join('')}</div></details>
    ${det}
    <div class="row" style="gap:8px;align-items:center;margin-top:10px"><b class="small">Aumentos</b><button type="button" class="btn sm" data-guia="sug-aumentos">Usar a sugestão para ${h((D.CLASSES[d.classe] || {}).nome || 'a minha classe')}</button></div>
    <div style="margin-top:6px">${P.antPainel}</div>`;
}
function passoEspecie(d, P){
  const D = M.dados(), Es = G().ESPECIES;
  return `<p class="small">A espécie é o povo do personagem e dá algumas características especiais.</p>
    <div class="guia-grade">${Object.keys(D.SPECIES).map(k => cartao(d.especie === k, `data-guia="especie" data-k="${k}"`, h(D.SPECIES[k].nome) + (D.SPECIES[k].hb ? ' <span class="guia-tag">conteúdo da mesa</span>' : ''), h(Es[k] || D.SPECIES[k].desc || (D.SPECIES[k].hb ? 'Espécie cadastrada pelo mestre.' : '')), '', 'especie:' + k, D.SPECIES[k].nome)).join('')}</div>
    <div class="guia-det">${P.tracos}${P.linhagem}${P.versatil}</div>`;
}
function passoAtributos(d, P){
  const D = M.dados();
  if (d.metodo !== 'padrao') return `<div class="notice" role="status">No modo guiado os atributos usam só o conjunto padrão (15, 14, 13, 12, 10 e 8). Seus valores atuais vieram de outro método e continuam guardados.
    <div class="row" style="gap:6px;margin-top:8px"><button type="button" class="btn sm" data-guia="padrao">Usar o conjunto padrão</button><button type="button" class="btn sm" data-guia="modo" data-m="sozinho">Manter e ir para a ficha completa</button></div></div>`;
  const o = ordemAtr(d.classe), rot = i => i === 0 ? 'o mais importante' : i < 3 ? 'importante' : 'menos importante';
  return `<p class="small">Posicione os valores 15, 14, 13, 12, 10 e 8, um em cada atributo. O número de baixo já soma os aumentos do antecedente; o sinal é o modificador que vai nas rolagens.</p>
    <button type="button" class="btn sm" data-guia="sug-atributos">Usar a sugestão para ${h((D.CLASSES[d.classe] || {}).nome || 'a minha classe')}</button>
    <div style="margin-top:10px">${P.atribVal}</div>
    <div class="guia-det small">${o.map((a, i) => `<div><b>${h(D.AB_NOME[a])}</b> · ${rot(i)} para ${h((D.CLASSES[d.classe] || {}).nome || 'a sua classe')}. ${h((G().ATRIBUTOS[a] || '').replace(/^[^:]+: /, ''))}</div>`).join('')}</div>`;
}
function passoEquip(d, P){
  const D = M.dados(), C = G().CLASSES[d.classe], lim = P.pd.magia && (P.pd.magia.truques || P.pd.magia.preparadas) ? P.pd.magia : null;
  const itens = (d.itens || []).map((x, i) => `<li>${h(x[1] > 1 ? x[1] + ' × ' + x[0] : x[0])} <button type="button" class="btn sm" data-guia="item-x" data-i="${i}" aria-label="Tirar ${h(x[0])}">✕</button></li>`).join('');
  let mag = '';
  if (lim){
    const sem = D.sempre(d), sel = new Set((d.magias || []).map(m => m.nome)), cont = c => (d.magias || []).filter(m => m.circ === c).length;
    const bloco = (circ, n, tit) => { if (!n) return ''; const l = magiasDe(D.listaDe(d), circ).filter(s => !sem.includes(s.nome)), cheio = cont(circ) >= n;
      return `<div class="guia-q"><b>${tit} (${cont(circ)}/${n})</b><div class="guia-mag">${l.map(s => { const on = sel.has(s.nome);
        return `<label class="${!on && cheio ? 'dis' : ''}"><input type="checkbox" data-guia-magia="${h(s.nome)}" data-circ="${circ}" ${on ? 'checked' : ''} ${!on && cheio ? 'disabled' : ''}> <b>${h(s.nome)}</b> <span class="small muted">${h(s.frase)}</span> ${qb('magia:' + s.nome, s.nome)}</label>`; }).join('')}</div></div>`; };
    /* classe da mesa sem lista de magias cadastrada: não há o que marcar aqui */
    if (!D.magiasDaClasse(D.listaDe(d), 0).length && !D.magiasDaClasse(D.listaDe(d), 1).length) mag = `<h4 style="margin-top:14px">Magias</h4><p class="small muted">O mestre ainda não escolheu a lista de magias desta classe. Você anota as magias depois, na ficha.</p>`;
    else mag = `<h4 style="margin-top:14px">Magias</h4><p class="small">${h((D.CLASSES[d.classe] || {}).nome)} começa com ${lim.truques ? lim.truques + ' truques (magias simples que dá para usar sempre) e ' : ''}${lim.preparadas} magias de 1º círculo preparadas.</p>
      ${sem.length ? `<p class="small muted">Sempre preparadas, sem contar aqui: ${sem.map(h).join(', ')}.</p>` : ''}
      ${bloco(0, lim.truques, 'Truques')}${bloco(1, lim.preparadas, 'Magias de 1º círculo')}`;
  }
  return `<p class="small">Comece pela escolha recomendada da sua classe e troque o que quiser depois.</p>
    ${C ? `<button type="button" class="btn sm pri" data-guia="recomendado">Usar a escolha recomendada${lim ? ' (equipamento e magias)' : ''}</button>` : ''}
    <div style="margin-top:10px">${P.equip}</div>
    ${itens ? `<div class="small"><b>Outros itens:</b><ul class="guia-itens">${itens}</ul></div>` : ''}
    ${mag}`;
}
function resumo(d, P){
  const D = M.dados(), r = P.r, cl = D.CLASSES[d.classe] || {}, x = G().CLASSES[d.classe], sp = D.SPECIES[d.especie] || {}, bg = D.BACKGROUNDS[d.antecedente] || {};
  const top = Object.entries(r.final || {}).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([a]) => D.AB_NOME[a]);
  const nome = String(d.nome || '').trim() || 'seu personagem';
  return `<div class="guia-det guia-resumo"><p><b>${h(nome)}</b>: ${h(cl.nome)}, ${h(sp.nome)}, antecedente ${h(bg.nome)}.</p>
    ${x ? `<p>${h(x.frase)}</p>` : ''}
    <p>Seus atributos mais fortes são ${top.map(h).join(' e ')}. É bom em ${[...r.skills].map(s => D.SKILL_NOME[s]).join(', ') || '—'}.</p>
    ${(d.magias || []).length ? `<p>Magias: ${(d.magias || []).map(m => h(m.nome)).join(', ')}.</p>` : ''}</div>`;
}
/* erros da ficha → etapa onde se resolve */
const ETAPA_DO_ERRO = [[{test:e => Object.values(window.MESA_ESCOLHAS || {}).some(x => String(e).startsWith(x.nome + ':'))}, 'classe'], [/talento de origem extra|talento extra do humano|iniciado em magia do humano|para o humano/i, 'especie'], [/per[íi]cia/i, 'pericias'], [/antecedente/i, 'origem'], [/estilo de luta|ordem|subclasse|^(invoca|metamagia|manobras)/i, 'classe'], [/linhagem|esp[ée]cie/i, 'especie'],
  [/atribut|conjunto padr|compra de pontos|resultado|rolad|passar de 20/i, 'atributos'], [/magia|truque/i, 'equip'], [/nome/i, 'detalhes']];
function pendencias(errs){
  if (!errs || !errs.length) return '';
  return `<div class="notice guia-pend" role="alert"><b>Antes de enviar, falta resolver:</b><ul>${errs.map(e => { const m = ETAPA_DO_ERRO.find(([re]) => re.test(e)), k = m ? m[1] : '';
    return `<li>${h(e)}${k && k !== 'detalhes' ? ` <button type="button" class="btn sm" data-guia="ir" data-k="${k}">Ir para ${h(PASSOS[idx(k)].nome)}</button>` : ''}</li>`; }).join('')}</ul></div>`;
}
function passoDetalhes(d, P){
  return `<p class="small">Quase lá! Os campos abaixo são opcionais, menos o nome.</p>
    ${P.imagem}${P.nome}
    <div class="f"><label for="guia-aparencia">Aparência (opcional)</label><input id="guia-aparencia" data-f="aparencia" data-live maxlength="200" value="${h(d.aparencia || '')}" placeholder="Ex.: alta, cicatriz no rosto, capa verde"></div>
    <div class="f"><label for="guia-personalidade">Personalidade (opcional)</label><input id="guia-personalidade" data-f="personalidade" data-live maxlength="200" value="${h(d.personalidade || '')}" placeholder="Ex.: curiosa, fala pouco, não foge de uma aposta"></div>
    ${P.campanha}${P.dono}
    <h4 style="margin-top:14px">Revisão</h4>${resumo(d, P)}${pendencias(P.r.errors)}
    <div class="guia-rev">${P.previa}${P.enviar}</div>`;
}
function corpo(k, d, P){
  switch (k){
    case 'estilo': return passoEstilo(d);
    case 'classe': return passoClasse(d, P);
    case 'origem': return passoOrigem(d, P);
    case 'especie': return passoEspecie(d, P);
    case 'atributos': return passoAtributos(d, P);
    case 'pericias': return `<p class="small">Perícias são as coisas em que o personagem é treinado. As do antecedente já vêm marcadas.</p>${P.pericias}`;
    case 'equip': return passoEquip(d, P);
    case 'detalhes': return passoDetalhes(d, P);
  }
  return '';
}
function view(d, P){
  const g = guia(d), i = Math.max(0, Math.min(PASSOS.length - 1, g.passo || 0)), p = PASSOS[i];
  const pct = Math.round((i + 1) / PASSOS.length * 100), av = g.avisos || [];
  return `<form data-form="criar" class="create guia" data-guia-passo="${p.k}" onsubmit="return true">
    <div class="stack">${P.rejeitado || ''}
      <div class="guia-barra row between"><span class="small muted">Modo guiado</span><button type="button" class="btn sm" data-guia="modo" data-m="sozinho">Ir para a ficha completa</button></div>
      <div class="panel">
        <div class="guia-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${PASSOS.length}" aria-valuenow="${i + 1}" aria-label="Etapa ${i + 1} de ${PASSOS.length}: ${h(p.nome)}"><span style="width:${pct}%"></span></div>
        <div class="small muted" style="margin:6px 0">Etapa ${i + 1} de ${PASSOS.length}</div>
        <h3>${h(p.nome)} ${qb('etapa:' + p.k, p.nome)}</h3>
        ${av.length ? `<div class="notice guia-avisos" role="alert">${av.map(x => `<div>⚠ ${h(x)}</div>`).join('')}</div>` : ''}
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
  const a = t.dataset.guia, d = M.draft(); if (!d && a !== 'modo') return;
  const passo = () => (d.guia && d.guia.passo) || 0;
  if (a === 'modo') return mudarModo(t.dataset.m);
  if (a === 'prox') return irPara(passo() + 1);
  if (a === 'volta') return irPara(passo() - 1);
  if (a === 'ir') return irPara(idx(t.dataset.k));
  if (a === 'expl') return abrirExpl(t.dataset.k);
  if (a === 'expl-x'){ X.aberto = null; return M.render(); }
  if (a === 'padrao'){ d.metodo = 'padrao'; Object.keys(d.padrao || {}).forEach(k => { d.padrao[k] = ''; }); }
  else if (a === 'estilo'){ guia(d).estilo = t.dataset.k; (d.tocou ||= {}).estilo = true; }
  else if (a === 'simples'){ guia(d).simples = +t.dataset.k; }
  else if (a === 'classe' || a === 'antecedente' || a === 'especie'){ M.set(a, t.dataset.k); if (t.dataset.ir) return irPara(idx('classe')); }
  else if (a === 'sug-atributos') sugAtributos(d);
  else if (a === 'sug-aumentos'){ if (!sugAumentos(d)) M.toast('Escolha os atributos do antecedente primeiro.'); }
  else if (a === 'recomendado'){ const P = M.partes(d); recomendado(d, P.pd.magia && (P.pd.magia.truques || P.pd.magia.preparadas) ? P.pd.magia : null); guia(d).avisos = []; }
  else if (a === 'item-x'){ (d.itens || []).splice(+t.dataset.i, 1); (d.tocou ||= {}).itens = true; }
  M.salvar(); M.render();
}, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && X.aberto){ X.aberto = null; M.render(); } });
document.addEventListener('change', e => {
  const el = e.target; if (!el.matches || !el.matches('[data-guia-magia]')) return;
  const d = M.draft(); if (!d) return;
  const nome = el.dataset.guiaMagia, circ = +el.dataset.circ;
  d.magias = (d.magias || []).filter(m => m.nome !== nome);
  if (el.checked) d.magias.push({nome, circ});
  (d.tocou ||= {}).magias = true; M.salvar(); M.render();
}, true);

(function css(){
  const c = document.createElement('style');
  c.textContent = `
.guia-modal .ef-form{width:min(460px,100%)}
.guia-op{display:flex;flex-direction:column;gap:4px;text-align:left;padding:14px 16px;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.03);color:inherit;font:inherit;cursor:pointer}
.guia-op:hover,.guia-op:focus-visible{border-color:var(--gold,#d4a94a)}
.guia-op b{font-size:16px}.guia-op span{font-size:13px;color:var(--muted)}
.guia-op.on{border-color:var(--gold,#d4a94a);background:rgba(212,169,74,.12)}
.guia-card{padding:10px 12px}.guia-card b{font-size:14px}
.guia-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;margin-top:8px}
.guia-q{margin-top:12px}.guia-sug{margin-top:14px;padding:10px;border-radius:10px;border:1px dashed var(--gold,#d4a94a)}
.guia-det{margin-top:12px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.03);display:flex;flex-direction:column;gap:4px}
.guia-det h4{margin:0}.guia-det p{margin:0}
.guia-tag{font-size:11px;font-weight:normal;padding:1px 6px;border-radius:99px;border:1px solid var(--line);color:var(--muted)}
.guia-mais{margin-top:10px}.guia-mais summary{cursor:pointer}
.guia-mag{display:flex;flex-direction:column;gap:6px;margin-top:6px}.guia-mag label.dis{opacity:.5}
.guia-itens{margin:4px 0;padding-left:18px}.guia-itens li{margin:2px 0}
.guia-barra{padding:6px 2px;gap:8px}
.guia-cw{position:relative;display:flex}.guia-cw>.guia-card{flex:1;padding-right:36px}.guia-cw>.guia-qb{position:absolute;top:8px;right:8px}
.guia-qb{width:22px;height:22px;border-radius:50%;border:1px solid var(--line2,#777);background:none;color:var(--gold,#d4a94a);font:inherit;font-size:12px;font-weight:bold;line-height:20px;padding:0;cursor:pointer;vertical-align:middle;margin-left:4px}
.guia-qb:hover,.guia-qb:focus-visible{border-color:var(--gold,#d4a94a)}
.guia-expl .ef-form{width:min(480px,100%)}.guia-expl p{margin:0}
.create.guia{grid-template-columns:1fr}
.guia-prog{height:6px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden}
.guia-prog span{display:block;height:100%;background:var(--gold,#d4a94a)}
.guia-pend ul{margin:6px 0 0;padding-left:18px}.guia-pend li{margin:6px 0}
.guia-rev{margin-top:12px;border-top:1px solid var(--line);padding-top:10px}`;
  document.head.appendChild(c);
})();

return {qb, modalExpl, abrirExpl, infoDe, iaTeste:fn => { X.ia = fn; }, explStats:() => ({chamadas:X.chamadas}), explLimpar:() => { X.cache = {}; X.aberto = null; X.chamadas = 0; try { localStorage.removeItem('mesa-explica'); } catch {} },
  PASSOS, etapaDe, popup, view, mudarModo, irPara, sugerir, sugAtributos, sugAumentos, recomendado, aoMudar, magiasDe};
};
