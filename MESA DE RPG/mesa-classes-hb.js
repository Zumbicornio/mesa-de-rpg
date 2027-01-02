/* Mesa de RPG — classes e subclasses do Homebrew: características em cartões (com contador de usos) e listas de magia.
   Pedido de 02/01/2027, etapas 1 e 2. Carregado antes de mesa-homebrew.js. Quem usa:
   - mesa.html (aplicarHbRegras): recursos(), nomesDaLista() e sempreDe(), para a ficha;
   - mesa-homebrew.js: o editor (cartões, lista de magias e sempre preparadas), a validação e a ficha de leitura.
   No banco (doc da coleção "homebrew"):
     caracteristicas[[nível, nome, texto, usos?]], usos {k, tipo, n|ab|tab, dado?, soma?, cura?, curto}:
       k = chave fixa do contador (o gasto fica na ficha em estado.recursos['hbc_'+k] na classe e ['hbs_'+k] na subclasse; não muda se o nome mudar)
       tipo 'fixo' (n usos) · 'prof' (n × bônus de proficiência) · 'nivel' (n × nível) · 'atr' (modificador de ab, mínimo 1) · 'tab' ("3: 2, 7: 3")
       dado "1d8" ou "3: 1d6, 11: 1d8" · soma 'nivel' ou sigla de atributo · cura 'si' ou 'outro' · curto 'nada' | 'um' | 'todos' (o que volta no descanso curto)
     classe: magia {tipo, ab, listas[classes do livro], mais[nomes], menos[nomes]}
     subclasse: sempre[[nível, nome da magia]]
   O quarto item das características é ignorado por quem só lê [nível, nome, texto]. */
window.MESA_HBC = (function(){
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr = x => Array.isArray(x) ? x : [];
const str = x => (x === null || x === undefined) ? '' : String(x).trim();
const pl = (n, um, mais) => n + ' ' + (+n === 1 ? um : mais);
const AB6 = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'];
const TIPOS = {fixo:'Um número fixo', prof:'Pelo bônus de proficiência', nivel:'Pelo nível do personagem', atr:'Pelo modificador de atributo', tab:'Muda com o nível (tabela)'};
const CURTO = {nada:'Só no descanso longo', um:'1 uso no descanso curto, todos no longo', todos:'Todos, no descanso curto ou longo'};
const CURA = {'':'Só rola e mostra o total', si:'Recupera os PV do próprio personagem', outro:'Cura uma criatura à escolha'};
/* classes do livro que têm lista de magias */
const LISTAS = ['bardo', 'bruxo', 'clerigo', 'druida', 'feiticeiro', 'mago', 'paladino', 'patrulheiro'];
const nomeCls = k => CLASSES[k] ? CLASSES[k].nome : k;

/* ---------- contador de usos: dados → função ---------- */
/* "3: 2, 7: 3" → [[3, 2], [7, 3]]; val lê cada valor e devolve null se não servir; null = texto que não dá para entender */
function tabela(t, val){
  const L = str(t).split(/[,;\n]+/).map(s => s.trim()).filter(Boolean).map(s => { const m = /^(?:n[ií]vel\s*)?(\d{1,2})\s*[:=]\s*(.+)$/i.exec(s), v = m ? val(m[2].trim()) : null; return m && +m[1] >= 1 && +m[1] <= 20 && v !== null ? [+m[1], v] : null; });
  return L.length && L.every(Boolean) && new Set(L.map(x => x[0])).size === L.length ? L.sort((a, b) => a[0] - b[0]) : null;
}
const inteiro = s => /^\d{1,3}$/.test(s) ? +s : null;
const dado1 = s => { const m = /^(\d{0,2})d(\d{1,3})$/i.exec(s.replace(/\s+/g, '')); return m && +(m[1] || 1) >= 1 && +m[2] >= 2 ? (+(m[1] || 1)) + 'd' + +m[2] : null; };
/* "1d8" ou "3: 1d6, 11: 1d8" → [[nível, dado]] */
const dados = t => { const d = dado1(str(t)); return d ? [[1, d]] : tabela(t, dado1); };
const noNivel = (T, n) => { let v = null; T.forEach(([l, x]) => { if (n >= l) v = x; }); return v; };
const tabTxt = T => T.map(([l, v]) => l + ': ' + v).join(', ');

/* usos como estão no banco → válidos, ou null */
function usosOk(u){
  if (!u || typeof u !== 'object' || !TIPOS[u.tipo] || !str(u.k)) return null;
  const o = {k:str(u.k), tipo:u.tipo, curto:CURTO[u.curto] ? u.curto : 'nada'}, n = Math.floor(+u.n);
  if (u.tipo === 'atr'){ if (!AB6.includes(u.ab)) return null; o.ab = u.ab; }
  else if (u.tipo === 'tab'){ o.T = tabela(u.tab, inteiro); if (!o.T) return null; }
  else { if (!(n >= 1 && n <= 99)) return null; o.n = n; }
  const D = str(u.dado) ? dados(u.dado) : null;
  if (D){ o.D = D; if (u.soma === 'nivel' || AB6.includes(u.soma)) o.soma = u.soma; if (u.cura === 'si' || u.cura === 'outro') o.cura = u.cura; }
  return o;
}
function qtdDe(o, nv, n, c){
  if (n < nv) return 0;
  const q = o.tipo === 'fixo' ? o.n : o.tipo === 'prof' ? o.n * profBonus(n) : o.tipo === 'nivel' ? o.n * n : o.tipo === 'atr' ? Math.max(1, modDe(c, o.ab)) : noNivel(o.T, n) || 0;
  return Math.max(0, Math.min(200, q));
}
const dadoDe = (o, n, c) => { const s = o.soma === 'nivel' ? n : o.soma ? modDe(c, o.soma) : 0; return (noNivel(o.D, n) || o.D[0][1]) + (s > 0 ? '+' + s : s < 0 ? String(s) : ''); };
/* "Usos = bônus de proficiência. Recupera todos no descanso longo." */
function usosTxt(o){
  const v = o.n > 1 ? o.n + ' × ' : '';
  const q = o.tipo === 'prof' ? `Usos = ${v}bônus de proficiência. ` : o.tipo === 'nivel' ? `Usos = ${v}nível do personagem. ` : o.tipo === 'atr' ? `Usos = mod. de ${AB_NOME[o.ab]} (mínimo 1). ` : '';
  return q + (o.curto === 'todos' ? 'Recupera todos no descanso curto ou longo.' : o.curto === 'um' ? 'Recupera 1 uso no descanso curto e todos no longo.' : 'Recupera todos no descanso longo.');
}
/* começo do texto da característica, para caber embaixo do contador (o texto inteiro está no nome dela, em Características) */
function resumo(t){
  t = str(t).replace(/\s+/g, ' '); if (t.length <= 200) return t;
  const i = t.lastIndexOf('. ', 200); return i > 60 ? t.slice(0, i + 1) : t.slice(0, t.lastIndexOf(' ', 200)) + '…';
}
/* recursos da ficha (mesmo formato de CLASS_RES, no mesa.html) das características que têm contador. pre: 'hbc_' na classe, 'hbs_' na subclasse */
function recursos(pre, caracteristicas){
  const vistos = new Set();
  return arr(caracteristicas).map(f => {
    const nv = Array.isArray(f) ? parseInt(f[0], 10) : 0, o = nv >= 1 && nv <= 20 && str(f[1]) ? usosOk(f[3]) : null;
    if (!o || vistos.has(o.k)) return null; vistos.add(o.k);
    return {k:pre + o.k, nome:str(f[1]), qtd:(n, c) => qtdDe(o, nv, n, c), curto:o.curto, txt:[resumo(f[2]), usosTxt(o)].filter(Boolean).join(' '), hb:true,
      ...(o.D ? {dado:(n, c) => dadoDe(o, n, c)} : {}), ...(o.cura ? {cura:o.cura} : {})};
  }).filter(Boolean);
}
/* uma linha para o mestre conferir: quantos usos em cada nível, o dado e quando voltam */
function previa(o, nv){
  const pula = f => { const out = []; let a = null; for (let n = nv; n <= 20; n++){ const v = f(n); if (v !== a){ out.push([n, v]); a = v; } } return out; };
  const q = o.tipo === 'atr' ? `a partir do nível ${nv}, usos iguais ao mod. de ${AB_NOME[o.ab]} (mínimo 1)`
    : o.tipo === 'nivel' ? `${qtdDe(o, nv, nv)} no nível ${nv}, ${qtdDe(o, nv, 20)} no nível 20`
    : o.tipo === 'fixo' ? `${pl(o.n, 'uso', 'usos')} a partir do nível ${nv}`
    : 'usos: ' + pula(n => qtdDe(o, nv, n)).filter(([, v], i) => v || i).map(([l, v]) => `${v} no nível ${l}`).join(', ');
  const s = o.soma === 'nivel' ? ' + nível' : o.soma ? ` + mod. de ${AB_NOME[o.soma]}` : '';
  const d = o.D ? '; dado ' + (pula(n => noNivel(o.D, n) || o.D[0][1]).map(([l, v], i, L) => L.length > 1 ? `${v} no nível ${l}` : v).join(', ')) + s : '';
  return q + d + '. ' + usosTxt({...o, tipo:'fixo'});
}

/* ---------- características: banco ↔ cartões do editor ---------- */
const usosRev = u => { const o = u && typeof u === 'object' ? u : {}; return {on:!!usosOk(u), k:str(o.k), tipo:TIPOS[o.tipo] ? o.tipo : 'fixo', n:str(o.n) || '1', ab:AB6.includes(o.ab) ? o.ab : 'INT', tab:str(o.tab), dado:str(o.dado), soma:str(o.soma), cura:str(o.cura), curto:CURTO[o.curto] ? o.curto : 'nada'}; };
const cartao = (nv, nome, txt, u, ab) => ({nv:String(nv), nome:nome || '', txt:txt || '', u:usosRev(u), ab:!!ab});
const ordena = L => L.sort((a, b) => a.nv - b.nv); /* estável: no mesmo nível fica a ordem em que foram escritas */
/* [[nível, nome, texto, usos?]] → cartões. Sem nenhuma, começa com um cartão em branco aberto */
function cartoes(L, nvNovo){
  const C = arr(L).filter(f => Array.isArray(f) && parseInt(f[0], 10) >= 1 && parseInt(f[0], 10) <= 20 && str(f[1])).map(f => cartao(parseInt(f[0], 10), str(f[1]), str(f[2]), f[3]));
  return C.length ? ordena(C) : [cartao(nvNovo || 1, '', '', null, true)];
}
const vazio = f => !str(f.nome) && !str(f.txt) && !f.u.on;
const chave = s => str(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) || 'uso';
/* usos do cartão → {erro} ou {u} (sem a chave, se ainda não tem) */
function usosDoCartao(f){
  const U = f.u, u = {tipo:U.tipo, curto:U.curto};
  if (U.tipo === 'atr') u.ab = U.ab;
  else if (U.tipo === 'tab'){ const T = tabela(U.tab, inteiro); if (!T) return {erro:'escreva a tabela de usos assim: 3: 2, 7: 3, 15: 4 (nível: usos).'}; u.tab = tabTxt(T); }
  else { const n = inteiro(str(U.n)); if (!(n >= 1 && n <= 99)) return {erro:U.tipo === 'fixo' ? 'diga quantos usos (1 a 99).' : 'diga por quanto multiplicar (1 = igual).'}; u.n = n; }
  if (str(U.dado)){ const D = dados(U.dado); if (!D) return {erro:'escreva o dado assim: 1d8, ou por nível: 3: 1d6, 11: 1d8.'};
    u.dado = D.length === 1 && D[0][0] === 1 ? D[0][1] : tabTxt(D); if (U.soma) u.soma = U.soma; if (U.cura) u.cura = U.cura; }
  return {u};
}
/* cartões → características para o banco. deQue: 'a classe' ou 'a subclasse' */
function montarCartoes(r, deQue){
  const fs = [], ks = new Set(), L = r.feats.filter(f => !vazio(f)), erro = (f, t) => { f.ab = true; return {erro:`Característica "${h(str(f.nome) || 'sem nome')}" (nível ${h(f.nv)}): ${t}`}; };
  if (str(r.featsCola)) return {erro:'Há um texto em "Colar várias de uma vez" que ainda não virou cartão. Toque em Virar cartões ou apague o texto.'};
  if (!L.length) return {erro:'Escreva pelo menos uma característica d' + deQue + '.'};
  L.forEach(f => { if (f.u.on && f.u.k) ks.add(f.u.k); });
  for (const f of ordena([...L])){
    const nv = parseInt(f.nv, 10), nome = str(f.nome);
    if (!nome) return erro(f, 'escreva o nome.');
    if (!f.u.on){ fs.push([nv, nome, str(f.txt)]); continue; }
    const m = usosDoCartao(f); if (m.erro) return erro(f, m.erro);
    let k = f.u.k; if (!k){ const b = chave(nome); k = b; for (let i = 2; ks.has(k); i++) k = b + '_' + i; ks.add(k); }
    fs.push([nv, nome, str(f.txt), {k, ...m.u}]);
  }
  return {fs};
}
/* texto colado, uma característica por linha: "3 · Nome. O que faz." → {fs:[[nível, nome, texto]], ruins:[linhas que não deu para ler]} */
function linhas(t){
  const ruins = [], fs = [];
  String(t || '').split('\n').map(s => s.trim()).filter(Boolean).forEach(l => {
    const m = l.match(/^(?:n[ií]vel\s*)?(\d{1,2})\s*(?:º|°)?\s*[·:\-–—|.)]\s*(.+)$/i);
    if (!m || +m[1] < 1 || +m[1] > 20){ ruins.push(l); return; }
    const r = m[2].trim(), i = r.indexOf('. ');
    fs.push(i > 0 ? [+m[1], r.slice(0, i).trim(), r.slice(i + 2).trim()] : [+m[1], r.replace(/\.$/, '').trim(), '']);
  });
  return {fs, ruins};
}
const textoDe = r => arr(r.feats).filter(f => !vazio(f)).map(f => `${f.nv} · ${str(f.nome)}${str(f.txt) ? '. ' + str(f.txt) : ''}`).join('\n');
/* linha da prévia de um cartão aberto */
function previaCartao(f){
  const m = usosDoCartao(f); if (m.erro) return 'Falta: ' + m.erro;
  return 'Na ficha: ' + previa(usosOk({k:'x', ...m.u}), parseInt(f.nv, 10));
}

/* ---------- magias ---------- */
/* nome em português, em inglês ou o do livro de 2024 ("Golpe Marcante (branding smite)": tenta também o que está entre parênteses) */
const semAc = s => str(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
let LIVRO = null;
function magia(nome){
  nome = str(nome); if (!nome) return null;
  LIVRO ||= Object.fromEntries(Object.entries(window.MESA_MAGIAS_LIVRO || {}).map(([en, n]) => [semAc(n), en]));
  const p = /\(([^)]+)\)/.exec(nome), um = n => (n.includes(':') ? null : SPELLS[ruleKey(n)]) || SPELLS[ruleKey(LIVRO[semAc(n)] || '')] || SPELLS[ruleKey(n)] || null;
  return (p && um(p[1])) || um(nome.replace(/\([^)]*\)/g, ' ').trim()) || null;
}
const porCirc = L => L.sort((a, b) => a.circ - b.circ || a.nome.localeCompare(b.nome, 'pt'));
const unicos = L => [...new Set(L.filter(Boolean))];
const daLista = k => unicos(Object.values(SPELLS)).filter(s => (MAGIA_CLS[s.en] || '').split(',').includes(k));
/* das listas do livro, só até o círculo que a conjuração alcança (m = magia do banco, com tipo, ou a revisão, com magia): 9º no conjurador completo, 5º nos outros */
const teto = m => (m.tipo === 'classe' ? m.magia : m.tipo) === 'total' ? 9 : 5;
const baseDe = m => unicos(arr(m && m.listas).filter(k => LISTAS.includes(k)).flatMap(daLista)).filter(s => +s.circ <= teto(m));
/* magias da classe da mesa: as listas escolhidas + as acrescentadas − as tiradas */
function daClasse(m){ const fora = new Set(arr(m && m.menos).map(magia)); return porCirc(unicos([...baseDe(m).filter(s => !fora.has(s)), ...arr(m && m.mais).map(magia)])); }
/* sempre preparadas da subclasse, no formato de MESA_SEMPRE.sub: [[nível, origem, [magias]]] */
function sempreDe(x){
  const G = {}; arr(x.sempre).forEach(s => { const n = Array.isArray(s) ? parseInt(s[0], 10) : 0, m = n >= 1 && n <= 20 ? magia(s[1]) : null; if (m) (G[n] ||= []).push(m.nome); });
  return Object.keys(G).map(Number).sort((a, b) => a - b).map(n => [n, str(x.nome), [...new Set(G[n])]]);
}
/* as que o texto de uma característica já traz ("Sempre preparadas: Bênção, Escudo (3); Voo (5)."), que a ficha lê sozinha */
function doTexto(L){
  const out = []; arr(L).forEach(t => { const m = /Sempre preparadas: (.+?\))\./.exec(t || ''); if (m) for (const g of m[1].matchAll(/([^;()]+)\((\d+)\)/g)) g[1].split(',').map(magia).filter(Boolean).forEach(s => out.push([+g[2], s.nome])); });
  return out;
}
/* "Bênção, Escudo" ou a tabela inteira ("3: Bênção, Escudo; 5: Voo"): {achou:[[nível, nome]], faltou:[texto]} */
function lerNomes(t, nv){
  const achou = [], faltou = [], partes = str(t).split(/(?:n[ií]vel\s*)?(\d{1,2})\s*:/i);
  for (let i = 0; i < partes.length; i += 2){ const n = i ? +partes[i - 1] : +nv;
    partes[i].split(/[,;\n]+|\.(?=\s|$)/).map(s => s.trim()).filter(Boolean).forEach(s => { const m = n >= 1 && n <= 20 ? magia(s) : null; if (m) achou.push([n, m.nome]); else faltou.push((i ? n + ': ' : '') + s); }); }
  return {achou, faltou};
}
const magiaRev = m => ({listas:arr(m && m.listas).filter(k => LISTAS.includes(k)), mais:unicos(arr(m && m.mais).map(magia)).map(s => s.nome), menos:unicos(arr(m && m.menos).map(magia)).map(s => s.nome)});
/* o que vai para o banco: sem as que ficaram sem efeito depois de trocar as listas */
function montarMagia(r){ const base = baseDe(r), tem = n => base.includes(magia(n)); return {listas:[...r.listas], mais:r.mais.filter(n => !tem(n)), menos:r.menos.filter(tem)}; }
const circNome = n => +n ? n + 'º círculo' : 'Truques';
const listaFrase = L => { const t = L.filter(s => +s.circ === 0).length, g = L.length - t; return `${pl(t, 'truque', 'truques')} e ${pl(g, 'magia', 'magias')}`; };

/* ---------- editor ----------
   U = {inp, ta, sel, togs} da revisão do Homebrew. Os campos usam data-hbf (guarda enquanto digita); data-hbr redesenha ao mudar. */
const DICA = 'O nome vira um link na ficha, com o texto. "Ataque Extra", "Evasão" e "Estilo de Luta", com esses nomes, já entram nas contas da ficha.';
function cartaoHtml(f, i, U){
  const b = (a, l, extra = '') => `<button type="button" class="btn sm${extra}" data-act="hb-feat-${a}" data-i="${i}">${l}</button>`, p = 'feats.' + i + '.', U0 = f.u;
  if (!f.ab) return `<div class="hb-feat"><button type="button" class="hb-feat-t" data-act="hb-feat-ab" data-i="${i}" aria-expanded="false"><span class="hb-feat-c"><span class="chip">Nível ${h(f.nv)}</span> <b>${h(f.nome || 'Sem nome')}</b>${U0.on ? ' <span class="chip gold">Com contador</span>' : ''}</span><span class="hb-feat-s" aria-hidden="true">Editar</span></button>${str(f.txt) ? `<p class="small muted hb-feat-p">${h(f.txt)}</p>` : ''}</div>`;
  const nivel = `<div class="f"><label for="hb-r-${p}nv">Nível</label><select id="hb-r-${p}nv" data-hbf="${p}nv">${Array.from({length:20}, (_, n) => `<option${String(n + 1) === String(f.nv) ? ' selected' : ''}>${n + 1}</option>`).join('')}</select></div>`;
  const rotN = U0.tipo === 'fixo' ? 'Quantos usos *' : 'Vezes (1 = igual) *';
  const usos = !U0.on ? '' : `<div class="form hb-usos">${U.sel(p + 'u.tipo', 'Quantos usos tem', U0.tipo, Object.entries(TIPOS), 1, 'half')}
      ${U0.tipo === 'atr' ? U.sel(p + 'u.ab', 'Atributo', U0.ab, AB6.map(a => [a, AB_NOME[a]]), 0, 'half') : U0.tipo === 'tab' ? U.inp(p + 'u.tab', 'Nível: usos *', U0.tab, 'half', '3: 2, 7: 3, 15: 4') : U.inp(p + 'u.n', rotN, U0.n, 'half', '', 'numeric')}
      ${U.sel(p + 'u.curto', 'Quando voltam', U0.curto, Object.entries(CURTO), 0, 'half')}
      ${U.inp(p + 'u.dado', 'Dado (vazio = não rola)', U0.dado, 'half', '1d8 ou 3: 1d6, 11: 1d8')}
      ${U.sel(p + 'u.soma', 'Somar ao dado', U0.soma, [['', 'Nada'], ['nivel', 'Nível do personagem'], ...AB6.map(a => [a, 'Mod. de ' + AB_NOME[a]])], 0, 'half')}
      ${U.sel(p + 'u.cura', 'O que o dado faz', U0.cura, Object.entries(CURA), 0, 'half')}
      <p class="small hb-previa" id="hb-previa-${i}" aria-live="polite">${h(previaCartao(f))}</p></div>`;
  return `<div class="hb-feat hb-aberto"><div class="form">${nivel}${U.inp(p + 'nome', 'Nome da característica *', f.nome, 'hb-feat-n')}${U.ta(p + 'txt', 'O que ela faz', f.txt, '')}</div>
    <label class="hb-check"><input type="checkbox" data-hbc="rev.${p}u.on" data-hbr ${U0.on ? 'checked' : ''}> <span><b>Tem usos</b><br><span class="muted small">A ficha mostra um contador para gastar e recuperar, e o descanso devolve os usos.</span></span></label>
    ${usos}<div class="row" style="margin-top:10px">${b('ab', 'Fechar')}${b('tira', 'Tirar', ' danger')}</div></div>`;
}
function cartoesHtml(r, U){
  const t = r.featTirada;
  return `<div class="panel hb-feats"><h3>Características *</h3><p class="small muted" style="margin:0 0 10px">Um cartão para cada uma. ${DICA}${r.tipo === 'classe' ? ' A escolha de subclasse (nível 3) e as Melhorias de Atributo (4, 8, 12, 16 e 19) o QG já faz.' : ''}</p>
    ${r.feats.map((f, i) => cartaoHtml(f, i, U)).join('')}
    ${t ? `<p class="notice" role="status">"${h(str(t.f.nome) || 'Sem nome')}" saiu da lista. <button type="button" class="btn sm" data-act="hb-feat-volta">Desfazer</button></p>` : ''}
    <div class="row" style="margin-top:10px"><button type="button" class="btn sm pri" data-act="hb-feat-nova">＋ Nova característica</button>${r.colar ? '' : '<button type="button" class="btn sm" data-act="hb-feat-colar">Colar várias de uma vez</button>'}</div>
    ${r.colar ? `<div class="form" style="margin-top:10px">${U.ta('featsCola', 'Colar várias de uma vez', r.featsCola || '', 'Uma por linha, começando pelo nível: "3 · Nome. O que faz."')}</div>${r.colaErro ? `<p class="notice bad" role="alert">${h(r.colaErro)}</p>` : ''}<div class="row" style="margin-top:8px"><button type="button" class="btn sm pri" data-act="hb-feat-virar">Virar cartões</button><button type="button" class="btn sm" data-act="hb-feat-colar">Cancelar</button></div>` : ''}</div>`;
}
const datalist = () => `<datalist id="hb-magias-nomes">${SPELL_NAMES.map(n => `<option value="${h(n)}">`).join('')}</datalist>`;
const campoMagia = (r, act, dica) => `<div class="f half"><label for="hb-r-magNova">Magia para acrescentar</label><input id="hb-r-magNova" data-hbf="magNova" data-enter="${act}" list="hb-magias-nomes" autocomplete="off" value="${h(r.magNova || '')}" placeholder="Ex.: Bênção, Escudo"></div>
    <div class="f hb-bt"><button type="button" class="btn" data-act="${act}">Acrescentar</button></div><span class="hint small muted" style="grid-column:1/-1">${dica}</span>${r.magErro ? `<p class="notice bad" role="alert" style="grid-column:1/-1">${h(r.magErro)}</p>` : ''}${datalist()}`;
const DICA_NOME = 'Nome em português, em inglês ou o do livro de 2024. Pode pôr várias, separadas por vírgula.';
/* classe: de qual lista vem, com o que entra e o que sai */
function listaHtml(r, U){
  if (!r.magia) return '';
  const base = new Set(baseDe(r)), L = daClasse(r), menos = new Set(r.menos.map(magia).filter(s => base.has(s)));
  const todas = porCirc(unicos([...base, ...r.mais.map(magia)])), cs = [...new Set(todas.map(s => +s.circ))], c = cs.includes(+r.magCirc) && r.magCirc !== '' && r.magCirc != null ? +r.magCirc : null;
  return `<div class="panel hb-lista"><h3>Lista de magias</h3><div class="form">
      <div class="f wide"><span class="small muted">Usa a lista de (dá para juntar mais de uma; nenhuma = só as que você acrescentar)</span>${U.togs('listas', LISTAS.map(k => [k, nomeCls(k)]))}</div>
      ${campoMagia(r, 'hb-mag-mais', DICA_NOME)}</div>
    ${todas.length ? `<p class="small" style="margin:12px 0 6px"><b>${listaFrase(L)}</b> na lista${menos.size ? ` (${pl(menos.size, 'tirada', 'tiradas')})` : ''}. Abra um círculo para ver, tirar ou devolver.${r.listas.length ? ` Vai até o ${teto(r)}º círculo, o máximo desta conjuração.` : ''}</p>
      <div class="row" style="gap:6px">${cs.map(n => `<button type="button" class="btn sm${n === c ? ' pri' : ''}" data-act="hb-mag-circ" data-c="${n}" aria-expanded="${n === c}">${circNome(n)} (${L.filter(s => +s.circ === n).length})</button>`).join('')}</div>
      ${c === null ? '' : `<div class="row hb-mags" style="gap:6px;margin-top:10px" role="group" aria-label="${circNome(c)}">${todas.filter(s => +s.circ === c).map(s => { const on = !menos.has(s) || !base.has(s); return `<button type="button" class="btn sm hb-mag${on ? '' : ' fora'}" data-act="hb-mag-tog" data-n="${h(s.nome)}" aria-pressed="${on}" title="${on ? 'Tirar da lista' : 'Devolver à lista'}">${h(s.nome)}${base.has(s) ? '' : ' <span class="hb-mais">acrescentada</span>'}</button>`; }).join('')}</div>`}`
      : `<p class="small muted" style="margin:12px 0 0">Sem lista, a criação de ficha não oferece magias desta classe: o jogador anota cada uma depois, digitando o nome.</p>`}</div>`;
}
/* subclasse: magias sempre preparadas por nível */
function sempreHtml(r, U){
  const G = {}; r.sempre.forEach(([n, m], i) => (G[n] ||= []).push([m, i]));
  const ns = Object.keys(G).map(Number).sort((a, b) => a - b), tx = doTexto(r.feats.map(f => f.txt)), cl = CLASSES[r.classe];
  return `<div class="panel hb-sempre"><h3>Magias sempre preparadas</h3><p class="small muted" style="margin:0 0 10px">Opcional. Entram sozinhas na ficha a partir do nível e não contam no limite de magias preparadas.${r.classe && cl && !cl.magia ? ` ${h(cl.nome)} não conjura: elas aparecem na ficha, mas sem espaços de magia.` : ''}</p>
    <div class="form"><div class="f"><label for="hb-r-semNv">A partir do nível</label><select id="hb-r-semNv" data-hbf="semNv">${Array.from({length:18}, (_, i) => i + 3).map(n => `<option${String(n) === String(r.semNv || 3) ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
      ${campoMagia(r, 'hb-sem-mais', DICA_NOME + ' Também vale colar a tabela inteira: "3: Bênção, Escudo; 5: Voo".')}</div>
    ${ns.map(n => `<div class="row" style="gap:6px;margin-top:10px"><span class="chip">Nível ${n}</span>${G[n].map(([m, i]) => `<button type="button" class="btn sm" data-act="hb-sem-x" data-i="${i}" aria-label="Tirar ${h(m)}">${h(m)} ✕</button>`).join('')}</div>`).join('')}
    ${tx.length ? `<p class="small muted" style="margin:10px 0 0">O texto das características já traz: ${tx.map(([n, m]) => h(m) + ' (' + n + ')').join(', ')}. Não precisa repetir aqui.</p>` : ''}</div>`;
}
const sempreRev = L => arr(L).map(s => { const n = Array.isArray(s) ? parseInt(s[0], 10) : 0, m = n >= 1 && n <= 20 ? magia(s[1]) : null; return m ? [n, m.nome] : null; }).filter(Boolean).sort((a, b) => a[0] - b[0]);

/* cliques do editor: devolve true se era daqui (quem chama redesenha) */
function clique(a, t, r){
  const i = +t.dataset.i;
  if (a === 'feat-ab'){ const f = r.feats[i]; if (f){ f.ab = !f.ab; if (!f.ab) ordena(r.feats); } return true; }
  if (a === 'feat-nova'){ const u = r.feats[r.feats.length - 1]; r.feats.push(cartao(u ? u.nv : r.tipo === 'classe' ? 1 : 3, '', '', null, true)); r.featTirada = null; r.foco = 'hb-r-feats.' + (r.feats.length - 1) + '.nome'; return true; }
  if (a === 'feat-tira'){ const f = r.feats.splice(i, 1)[0]; r.featTirada = f && !vazio(f) ? {i, f} : null; return true; }
  if (a === 'feat-volta'){ const x = r.featTirada; if (x) r.feats.splice(Math.min(x.i, r.feats.length), 0, x.f); r.featTirada = null; return true; }
  if (a === 'feat-colar'){ r.colar = !r.colar; r.colaErro = ''; if (!r.colar) r.featsCola = ''; else r.foco = 'hb-r-featsCola'; return true; }
  if (a === 'feat-virar'){ const {fs, ruins} = linhas(r.featsCola);
    if (fs.length){ r.feats = ordena([...r.feats.filter(f => !vazio(f)), ...fs.map(f => cartao(f[0], f[1], f[2]))]); r.featTirada = null; }
    /* as linhas que não começam pelo nível ficam no campo, para arrumar */
    r.featsCola = ruins.join('\n'); r.colaErro = ruins.length ? 'Cada linha começa com o nível, assim: 3 · Nome. O que faz. Confira o que ficou no campo.' : fs.length ? '' : 'Cole o texto antes.'; r.colar = !!r.colaErro;
    return true; }
  if (a === 'mag-circ'){ r.magCirc = String(r.magCirc ?? '') === t.dataset.c ? '' : t.dataset.c; return true; }
  if (a === 'mag-tog'){ const m = magia(t.dataset.n); if (!m) return true;
    if (!baseDe(r).includes(m)) r.mais = r.mais.filter(n => magia(n) !== m);
    else if (r.menos.some(n => magia(n) === m)) r.menos = r.menos.filter(n => magia(n) !== m); else r.menos.push(m.nome);
    return true; }
  if (a === 'mag-mais' || a === 'sem-mais'){
    const X = lerNomes(r.magNova, a === 'sem-mais' ? r.semNv || 3 : 1), base = a === 'mag-mais' ? baseDe(r) : [];
    X.achou.forEach(([n, nome]) => { const m = magia(nome);
      if (a === 'sem-mais'){ if (!r.sempre.some(s => s[1] === nome)) r.sempre.push([n, nome]); return; }
      r.menos = r.menos.filter(x => magia(x) !== m); if (!base.includes(m) && !r.mais.includes(nome)) r.mais.push(nome); });
    if (a === 'sem-mais') r.sempre.sort((x, y) => x[0] - y[0]); else if (X.achou.length) r.magCirc = String(magia(X.achou[X.achou.length - 1][1]).circ);
    r.magNova = X.faltou.join(', '); r.foco = 'hb-r-magNova';
    r.magErro = X.faltou.length ? `Não achei no QG: ${X.faltou.join(', ')}. Confira o nome.` : X.achou.length ? '' : 'Escreva o nome da magia.';
    return true; }
  if (a === 'sem-x'){ r.sempre.splice(i, 1); return true; }
  return false;
}
/* enquanto digita: a prévia do cartão acompanha sem redesenhar a tela */
function vivo(r, campo){ const m = /^feats\.(\d+)\./.exec(campo || ''), f = m && r.feats[+m[1]], el = f && f.u.on && document.getElementById('hb-previa-' + m[1]); if (el) el.textContent = previaCartao(f); }

/* ---------- ficha de leitura do catálogo ---------- */
const featsHtml = L => arr(L).map(f => { const o = usosOk(f[3]); return `<p><b>Nível ${h(f[0])} · ${h(f[1])}.</b> ${h(f[2])}${o ? `<br><span class="small muted">Contador: ${h(previa(o, parseInt(f[0], 10)))}</span>` : ''}</p>`; }).join('');
function listaTxt(m){
  if (!m) return ''; const L = daClasse(m); if (!L.length) return 'Sem lista: o jogador anota as magias à mão.';
  const de = arr(m.listas).filter(k => LISTAS.includes(k)).map(nomeCls), mais = arr(m.mais), menos = arr(m.menos);
  return [de.length ? 'De ' + de.join(' + ') : 'Só as escolhidas', mais.length ? 'mais ' + mais.join(', ') : '', menos.length ? 'menos ' + menos.join(', ') : ''].filter(Boolean).join('; ') + ` (${listaFrase(L)}).`;
}
const sempreTxt = x => sempreDe(x).map(([n, , ms]) => `nível ${n}: ${ms.join(', ')}`).join('; ');
const nContadores = x => recursos('', x.caracteristicas).length;

/* no computador, Enter no campo da magia acrescenta */
document.addEventListener('keydown', e => { const act = e.key === 'Enter' && e.target && e.target.dataset && e.target.dataset.enter; if (!act) return; e.preventDefault(); const b = document.querySelector(`button[data-act="${act}"]`); if (b) b.click(); });

(function(){ const c = document.createElement('style'); c.textContent = `
.hb .hb-feat{border:1px solid var(--line2);border-radius:10px;background:var(--bg);margin-bottom:8px;padding:10px 12px}
.hb .hb-feat.hb-aberto{border-color:var(--gold);background:var(--panel2)}
.hb .hb-feat-c{display:flex;gap:6px 8px;align-items:center;flex-wrap:wrap;min-width:0}
.hb .hb-feat-t{display:flex;gap:8px;align-items:center;width:100%;min-height:32px;background:none;border:0;padding:0;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.hb .hb-feat-s{margin-left:auto;font-size:12.5px;color:var(--gold2)}
.hb .hb-feat-p{margin:4px 0 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.hb .hb-feat-n{grid-column:span 3}
.hb .hb-usos{margin-top:10px;padding-top:12px;border-top:1px solid var(--line2)}
.hb .hb-previa{grid-column:1/-1;margin:0;color:var(--gold2)}
.hb .f.hb-bt{justify-content:flex-end;align-items:flex-start}
.hb .hb-mag.fora{opacity:.55;text-decoration:line-through}
.hb .hb-mag .hb-mais{color:var(--gold2)}
@media (max-width:720px){.hb .form .hb-feat-n{grid-column:1/-1}.hb .f.hb-bt{grid-column:1/-1}.hb .hb-feat-t,.hb .hb-feat .btn,.hb .hb-lista .btn,.hb .hb-sempre .btn{min-height:40px}}`; document.head.appendChild(c); })();

return {recursos, daClasse, sempreDe, cartoes, cartao, montarCartoes, textoDe, magia, magiaRev, montarMagia, sempreRev, cartoesHtml, listaHtml, sempreHtml, clique, vivo, featsHtml, listaTxt, sempreTxt, nContadores, ordena,
  LISTAS, teste:{tabela, dados, usosOk, previa, lerNomes, doTexto, resumo, usosTxt, inteiro}};
})();
