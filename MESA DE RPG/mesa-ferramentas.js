/* Ferramentas da ficha (pedido de 30/12): as que o personagem sabe usar, o teste com cada uma e o Desarmar das armadilhas.
   Regra: quem tem proficiência com a ferramenta soma o bônus de proficiência em qualquer teste de atributo que a use; se também tem
   proficiência na perícia do teste, rola com vantagem (o bônus não soma duas vezes).
   As da classe, do antecedente, da subclasse e de talentos entram sozinhas (fixas); as de escolha o jogador marca e ficam em c.ferramentas.
   Os usos com CD são resumos escritos para o QG das regras livres (SRD 5.2.1). Os antecedentes e subclasses fora do SRD: rever quando virar app.
   Chave da rolagem: fer:<ferramenta>:<atributo>[:<perícia>]. */
window.MESA_FERR = function(M){
const {h, sg, AB, AB_NOME, SKILLS, SKILL_NOME} = M;
/* chave: [nome, atributo de costume, grupo, para que serve, nomes em inglês (importar PDF), perícia que costuma ir junto] */
const F = {
  alquimista:['Suprimentos de alquimista', 'INT', 'artesao', 'identificar uma substância (CD 15) ou começar um fogo (CD 15)', 'alchemist'],
  caligrafia:['Ferramentas de caligrafia', 'DES', 'artesao', 'escrever com uma letra difícil de falsificar (CD 15)', 'calligrapher'],
  carpinteiro:['Ferramentas de carpinteiro', 'FOR', 'artesao', 'selar ou arrombar uma porta ou caixa (CD 20)', 'carpenter'],
  cartografo:['Ferramentas de cartógrafo', 'SAB', 'artesao', 'desenhar o mapa de uma área pequena (CD 15)', 'cartographer'],
  cervejeiro:['Suprimentos de cervejeiro', 'INT', 'artesao', 'perceber bebida envenenada (CD 15) ou reconhecer um álcool (CD 10)', 'brewer'],
  coureiro:['Ferramentas de coureiro', 'DES', 'artesao', 'enfeitar um item de couro (CD 10)', 'leatherworker'],
  cozinheiro:['Utensílios de cozinheiro', 'SAB', 'artesao', 'melhorar o sabor da comida (CD 10) ou notar comida estragada ou envenenada (CD 15)', 'cook'],
  entalhador:['Ferramentas de entalhador', 'DES', 'artesao', 'entalhar um desenho na madeira (CD 10)', 'woodcarver'],
  ferreiro:['Ferramentas de ferreiro', 'FOR', 'artesao', 'forçar uma porta ou caixa (CD 20)', 'smith'],
  funileiro:['Ferramentas de funileiro', 'DES', 'artesao', 'montar com sucata um objeto minúsculo que dura 1 minuto (CD 20)', 'tinker'],
  joalheiro:['Ferramentas de joalheiro', 'INT', 'artesao', 'descobrir quanto vale uma gema (CD 15)', 'jeweler'],
  oleiro:['Ferramentas de oleiro', 'INT', 'artesao', 'descobrir o que passou por uma peça de cerâmica nas últimas 24 horas (CD 15)', 'potter'],
  pedreiro:['Ferramentas de pedreiro', 'FOR', 'artesao', 'abrir um buraco ou gravar um símbolo na pedra (CD 10)', 'mason'],
  pintor:['Suprimentos de pintor', 'SAB', 'artesao', 'pintar algo que você viu, de um jeito que dê para reconhecer (CD 10)', 'painter'],
  sapateiro:['Ferramentas de sapateiro', 'DES', 'artesao', 'ajustar um calçado para dar vantagem no próximo teste de Acrobacia de quem calça (CD 10)', 'cobbler'],
  tecelao:['Ferramentas de tecelão', 'DES', 'artesao', 'remendar uma roupa (CD 10) ou costurar um enfeite minúsculo (CD 10)', 'weaver'],
  vidreiro:['Ferramentas de vidreiro', 'INT', 'artesao', 'descobrir o que passou por um objeto de vidro nas últimas 24 horas (CD 15)', 'glassblower'],
  ladrao:['Ferramentas de ladrão', 'DES', 'outra', 'abrir uma fechadura (CD 15) ou desarmar uma armadilha (CD 15)', 'thieve', 'prestidigitacao'],
  navegador:['Ferramentas de navegador', 'SAB', 'outra', 'traçar uma rota (CD 10) ou se localizar pelas estrelas (CD 15)', 'navigator'],
  disfarce:['Kit de disfarce', 'CAR', 'outra', 'aplicar maquiagem (CD 10)', 'disguise'],
  falsificacao:['Kit de falsificação', 'DES', 'outra', 'imitar até 10 palavras da letra de alguém (CD 15) ou copiar um selo de cera (CD 20)', 'forgery'],
  herbalismo:['Kit de herbalismo', 'INT', 'outra', 'identificar uma planta (CD 10)', 'herbalism'],
  envenenador:['Kit de envenenador', 'INT', 'outra', 'perceber um objeto envenenado (CD 10)', 'poisoner'],
  ...Object.fromEntries([['alaude', 'Alaúde', '\\blute'], ['charamela', 'Charamela', 'shawm'], ['flauta', 'Flauta', 'flute'], ['flauta_pa', 'Flauta de Pã', 'pan ?flute|pipes of pan'], ['gaita', 'Gaita de foles', 'bagpipe'], ['lira', 'Lira', 'lyre'],
    ['salterio', 'Saltério', 'dulcimer'], ['tambor', 'Tambor', 'drum'], ['trompa', 'Trompa', '\\bhorn'], ['viola', 'Viola', '\\bviol'], ].map(([k, n, en]) => [k, [n, 'CAR', 'instrumento', 'tocar uma música conhecida (CD 10) ou improvisar uma (CD 15)', en]])),
  ...Object.fromEntries([['baralho', 'Baralho', 'playing card'], ['jogo_dados', 'Jogo de dados', 'dice'], ['tres_dragoes', 'Jogo dos três dragões', 'three.dragon'], ['xadrez', 'Xadrez dos dragões', 'dragonchess']].map(([k, n, en]) => [k, [n, 'SAB', 'jogo', 'notar trapaça (CD 10) ou ganhar o jogo (CD 20)', en]]))
};
const K = Object.keys(F), nome = k => F[k] ? F[k][0] : k;
const GRUPO = {artesao:['ferramenta de artesão', 'ferramentas de artesão', 'Ferramentas de artesão'], instrumento:['instrumento musical', 'instrumentos musicais', 'Instrumentos musicais'], jogo:['jogo', 'jogos', 'Jogos'], outra:['', '', 'Outras']};
const TODOS = Object.keys(GRUPO);
/* o que cada fonte dá: {f:[fixas], q:quantas à escolha, g:[grupos]} */
const CLASSE = {bardo:{q:3, g:['instrumento']}, druida:{f:['herbalismo']}, ladino:{f:['ladrao']}, monge:{q:1, g:['artesao', 'instrumento']}};
const FUNDO = {acolito:{f:['caligrafia']}, andarilho:{f:['ladrao']}, artesao:{q:1, g:['artesao']}, artista:{q:1, g:['instrumento']}, charlatao:{f:['falsificacao']}, criminoso:{f:['ladrao']}, eremita:{f:['herbalismo']},
  escriba:{f:['caligrafia']}, fazendeiro:{f:['carpinteiro']}, guarda:{q:1, g:['jogo']}, guia:{f:['cartografo']}, marinheiro:{f:['navegador']}, mercador:{f:['navegador']}, nobre:{q:1, g:['jogo']}, sabio:{f:['caligrafia']}, soldado:{q:1, g:['jogo']}};
const TALENTO = {'Fabricante':{q:3, g:['artesao']}, 'Músico':{q:3, g:['instrumento']}, 'Cozinheiro':{f:['cozinheiro']}, 'Envenenador':{f:['envenenador']}, 'Habilidoso':{q:3, g:TODOS, opc:true}};
const SUB = [['ladino', 'Assassino', 3, {f:['disfarce', 'envenenador']}], ['monge', 'Guerreiro da Misericórdia', 3, {f:['herbalismo']}], ['guerreiro', 'Mestre de Batalha', 3, {q:1, g:['artesao']}]];

/* todas as fontes da ficha: [{src, f, q, g, opc}] */
function fontes(c){
  const out = [], add = (src, o) => { if (o) out.push({src, f:o.f||[], q:o.q||0, g:o.g||[], opc:!!o.opc}); };
  add(M.classe(c.classe), CLASSE[c.classe]);
  add(M.antecedente(c), FUNDO[c.antecedente]);
  if (c.antecedente === 'custom') add(M.antecedente(c) || 'Antecedente', {q:1, g:TODOS, opc:true});
  SUB.forEach(([cl, n, nv, o]) => { if (c.classe === cl && M.ehSub(c, n, nv)) add(n, o); });
  Object.entries(TALENTO).forEach(([n, o]) => { if (M.temTalento(c, n)) add(n, o); });
  return out;
}
const limpa = L => [...new Set((Array.isArray(L) ? L : String(L||'').split(',')).filter(k => typeof k === 'string' && F[k]))];
/* fixas: {chave: de onde vem}; escolhidas: as marcadas que não são fixas */
function fixas(c){ const o = {}; fontes(c).forEach(x => x.f.forEach(k => { o[k] = o[k] ? o[k] + ' e ' + x.src : x.src; })); return o; }
function escolhidas(c){ const fx = fixas(c); return limpa(c.ferramentas).filter(k => !fx[k]); }
/* quem dá cada escolhida: enche primeiro as fontes de menos grupos. {vagas:[{src, g, q, opc, tem:[k]}], sobra:[k]} */
function vagas(c, L = escolhidas(c)){
  const V = fontes(c).filter(x => x.q).map(x => ({...x, tem:[]})).sort((a, b) => a.g.length - b.g.length || a.opc - b.opc), sobra = [];
  L.forEach(k => { const v = V.find(x => x.g.includes(F[k][2]) && x.tem.length < x.q); if (v) v.tem.push(k); else sobra.push(k); });
  return {vagas:V, sobra};
}
const falta = c => vagas(c).vagas.reduce((n, v) => n + (v.opc ? 0 : v.q - v.tem.length), 0);
const total = c => vagas(c).vagas.reduce((n, v) => n + (v.opc ? 0 : v.q), 0);
/* o que a ficha sabe usar: [{k, nome, src, fixa}] */
function tem(c){
  const fx = fixas(c), v = vagas(c), de = {}; v.vagas.forEach(x => x.tem.forEach(k => { de[k] = x.src; }));
  return [...Object.keys(fx).map(k => ({k, nome:nome(k), src:fx[k], fixa:true})), ...escolhidas(c).map(k => ({k, nome:nome(k), src:de[k] || 'aprendida', fixa:false}))].sort((a, b) => a.nome.localeCompare(b.nome));
}
const sabe = (c, k) => !!fixas(c)[k] || limpa(c.ferramentas).includes(k);
const gTxt = (g, n) => g.length === TODOS.length ? (n > 1 ? 'ferramentas de qualquer tipo' : 'ferramenta de qualquer tipo') : g.map(x => GRUPO[x][n > 1 ? 1 : 0]).join(' ou ');

/* o teste: {rot, bonus, piso, vant, desv, ab, sk, prof} ou null. p = [ferramenta, atributo, perícia] */
function alvo(c, d, p){
  const [k, a0, sk0] = p, f = F[k]; if (!f) return null;
  const ab = AB.includes(a0) ? a0 : f[1], s = sk0 ? d.skills.find(x => x.k === sk0) : null, prof = sabe(c, k);
  const puro = d.m[ab] + (d.ief.teste||0) + (ab === 'CAR' ? d.feerico||0 : 0);
  /* a perícia com outro atributo: troca o modificador dela pelo do atributo escolhido */
  const comSk = s ? s.v - d.m[s.a] + d.m[ab] : -99, bonus = Math.max(comSk, puro + (prof ? d.P : 0)), ps = !!(s && s.prof);
  return {k, ab, sk:s ? s.k : '', s, prof, bonus, vant:prof && ps, desv:!!(s && s.desv), vantSk:!!(s && s.vant), piso:(prof || ps) && M.confiavel(c) ? 10 : 0,
    rot:`${AB_NOME[ab]}${s ? ' (' + s.n + ')' : ''} com ${f[0][0].toLowerCase()}${f[0].slice(1)}`};
}
const chave = (k, ab, sk) => `fer:${k}:${ab || F[k][1]}${sk ? ':' + sk : ''}`;
/* Desarmar: só o teste de Prestidigitação usa as ferramentas de ladrão; Atletismo, Arcanismo e outros seguem como perícia */
const desarmar = sk => sk === 'prestidigitacao' ? chave('ladrao', 'DES', sk) : 'per:' + sk;

/* ===== quadro da ficha ===== */
const ab = {}; /* aberta por ficha: {k, sk} */
function painel(c, d, ro){
  const L = tem(c), v = vagas(c), A = ab[c.id], n = falta(c);
  const linha = x => { const sk = F[x.k][5] || '', T = alvo(c, d, [x.k, '', sk]), on = A && A.k === x.k;
    return `<div class="li small"><span><span class="dot on"></span><button type="button" class="rl" data-ferr="abre" data-id="${h(c.id)}" data-k="${x.k}" aria-expanded="${!!on}">${h(x.nome)}</button> <span class="muted">· ${h(x.src)}</span>${T.vant ? ` <span class="chip" style="font-size:10px;color:var(--green)" title="Proficiência na ferramenta e em ${h(T.s.n)}">vantagem</span>` : ''}</span><b><button class="rbtn" data-act="rol" data-k="${chave(x.k, '', sk)}" title="Rolar ${h(T.rot)}">${sg(T.bonus)}</button></b></div>${on ? detalhe(c, d, x.k, A.sk) : ''}`; };
  const pend = v.vagas.filter(x => !x.opc && x.tem.length < x.q).map(x => { const q = x.q - x.tem.length; return `${q} ${gTxt(x.g, q)} (${h(x.src)})`; });
  return `<div class="panel fer-pn"><h3>Ferramentas</h3>${L.length ? `<div class="list">${L.map(linha).join('')}</div>` : '<div class="muted small">Nenhuma ferramenta com proficiência.</div>'}
    ${pend.length ? `<div class="small muted" style="margin-top:6px">Falta marcar: ${pend.join(' · ')}.</div>` : ''}
    ${ro ? '' : `<div class="row" style="margin-top:8px"><button type="button" class="btn sm" data-act="esc-open" data-t="ferramentas">${n ? 'Escolher ferramentas' : 'Mudar ferramentas'}</button></div>`}
    ${L.length ? '<div class="small muted" style="margin-top:6px">Toque no nome para usar outro atributo ou juntar uma perícia.</div>' : ''}</div>`;
}
function detalhe(c, d, k, sk){
  const f = F[k], bt = a => { const T = alvo(c, d, [k, a, sk]); return `<button type="button" class="btn sm${a === f[1] ? ' pri' : ''}" data-act="rol" data-k="${chave(k, a, sk)}" title="Rolar ${h(T.rot)}">${AB_NOME[a]} <b>${sg(T.bonus)}</b></button>`; };
  const T = alvo(c, d, [k, '', sk]);
  return `<div class="fer-det"><div class="small">Serve para ${h(f[3])}. O de costume é ${AB_NOME[f[1]]}.</div>
    <label class="small muted">Perícia que ajuda no teste <select data-ferr-sk="${h(c.id)}"><option value="">Nenhuma</option>${SKILLS.map(([q, n]) => `<option value="${q}"${q === sk ? ' selected' : ''}>${h(n)}</option>`).join('')}</select></label>
    <div class="fer-abs">${AB.map(bt).join('')}</div>
    <div class="small muted">${T.vant ? `Você sabe usar a ferramenta e tem ${h(T.s.n)}: rola com vantagem.` : sk ? `Sem proficiência em ${h(SKILL_NOME[sk])}: rola normal.` : 'Com proficiência também na perícia, você rola com vantagem.'}</div></div>`;
}
document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-ferr]'); if (!t) return;
  const id = t.dataset.id, k = t.dataset.k; ab[id] = ab[id] && ab[id].k === k ? null : {k, sk:F[k] && F[k][5] || ''}; M.render();
});
document.addEventListener('change', ev => { const t = ev.target.closest && ev.target.closest('[data-ferr-sk]'); if (!t) return; const A = ab[t.dataset.ferrSk]; if (A){ A.sk = t.value; M.render(); } });

/* ===== marcar as de escolha (ação "ferramentas" da ficha) ===== */
function form(c){
  const fx = fixas(c), L = escolhidas(c), V = fontes(c).filter(x => x.q);
  const cx = k => `<label style="display:flex;gap:6px;align-items:center;color:var(--text)"><input type="checkbox" name="ferr" value="${k}" ${fx[k] || L.includes(k) ? 'checked' : ''} ${fx[k] ? 'disabled' : ''}> ${h(nome(k))}${fx[k] ? ` <span class="small muted">${h(fx[k])}</span>` : ''}</label>`;
  return `<div class="small muted" style="margin-bottom:8px">${V.length ? 'À sua escolha: ' + V.map(x => `<b>${x.opc ? 'até ' : ''}${x.q}</b> ${gTxt(x.g, x.q)} (${h(x.src)}${x.opc && x.src === 'Habilidoso' ? ', no lugar de perícias' : ''})`).join(' · ') + '.' : 'A classe e o antecedente desta ficha não dão ferramentas à escolha.'} As que já vêm da ficha estão marcadas. Se o personagem aprendeu outra na aventura, marque também.</div>
    <div class="fer-form">${TODOS.map(g => { const l = K.filter(k => F[k][2] === g), at = l.filter(k => fx[k] || L.includes(k)).length, ab = at || V.some(x => x.g.includes(g) && !x.opc); return `<details${ab ? ' open' : ''}><summary><b>${GRUPO[g][2]}</b>${at ? ` <span class="small muted">· ${at} marcada${at > 1 ? 's' : ''}</span>` : ''}</summary><div class="fer-cx">${l.map(cx).join('')}</div></details>`; }).join('')}</div><div style="height:8px"></div>`;
}
function aplicar(c, v){
  const fx = fixas(c), L = limpa(v).filter(k => !fx[k]);
  if (L.length > 20) throw new Error('São ferramentas demais: escolha até 20.');
  c.ferramentas = L;
}
function txt(c, v){
  const L = limpa(v), sai = c ? escolhidas(c).filter(k => !L.includes(k)) : [], ex = c ? vagas(c, L.filter(k => !fixas(c)[k])).sobra.length : 0;
  return `Ferramentas: ${L.map(nome).join(', ') || 'nenhuma à escolha'}${sai.length ? ` (sai: ${sai.map(nome).join(', ')})` : ''}${ex ? ` · ${ex} além do que a ficha dá` : ''}`;
}
/* PDF importado: "Thieves' Tools, Herbalism Kit, Lute" */
function deTexto(t){ t = String(t||'').toLowerCase(); return K.filter(k => new RegExp(F[k][4]).test(k === 'flauta' ? t.replace(/pan ?flute/g, '') : t)); }

return {F, K, nome, tem, sabe, falta, total, vagas, escolhidas, alvo, chave, desarmar, painel, form, aplicar, txt, limpa, deTexto, ab};
};
