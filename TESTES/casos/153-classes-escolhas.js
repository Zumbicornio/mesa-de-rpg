/* Revisão das classes (30/12), etapa 3: magias do Cavaleiro e do Trapaceiro Arcano, Invocações, Metamagia, manobras e magias sempre preparadas (dados-escolhas.js). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms)), P = o => JSON.parse(JSON.stringify(o));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const W1 = (base, id) => ({...P(WEAPONS[base]), id:id || base, base, bonus:0});
const F = (classe, nivel, subclasse, o) => ({...P(S.chars[0]), id:'zz', classe, nivel, subclasse:subclasse || '', especie:'orc', linhagem:'', ordem:'', armadura:'nenhuma', escudo:false, caBonus:0, inventario:[], armas:[], talentos:[], pericias:['furtividade','percepcao','arcanismo','historia'], especializacoes:[], maestrias:[], magias:[], pvBase:50, atributos:{FOR:14, DES:14, CON:14, INT:14, SAB:14, CAR:16}, ...(o || {})});
const mg = (...a) => derive(F(...a)).magia, tenta = fn => { try { fn(); return ''; } catch (e){ return e.message; } };
const M0 = (nome, circ, o) => ({id:nome, nome, circ, prep:true, extra:false, obs:'', ...o}), autos = c => magiasDe(c).filter(s => s.auto && !s.livre).map(s => s.nome), livres = c => magiasDe(c).filter(s => s.livre).map(s => s.nome);
try {
S.isMaster = true;
/* 1. conjuração da subclasse */
{ const CA = 'Cavaleiro Arcano', TA = 'Trapaceiro Arcano', a = mg('guerreiro', 3, CA);
  ok('1a. só a partir do 3, com Inteligência', !mg('guerreiro', 2, '') && !mg('guerreiro', 3, 'Campeão') && a && a.ab === 'INT' && a.tipo === 'terco' && !!mg('ladino', 3, TA) && !mg('ladino', 3, 'Ladrão'));
  ok('1b. espaços por nível', [3, 4, 7, 10, 13, 16, 19, 20].map(n => mg('guerreiro', n, CA).slots.join('')).join() === '2,3,42,43,432,433,4331,4331');
  ok('1c. preparadas por nível', Array.from({length:18}, (_, i) => mg('ladino', i + 3, TA).preparadas).join() === '3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13');
  ok('1d. truques: 2, e 3 no 10', mg('guerreiro', 9, CA).truques === 2 && mg('guerreiro', 10, CA).truques === 3 && mg('ladino', 3, TA).truques === 2);
  ok('1e. Trapaceiro já tem Mão Mágica', autos(F('ladino', 3, TA)).join() === 'Mão Mágica' && !autos(F('guerreiro', 3, CA)).length);
  const c = applyChange(F('guerreiro', 3, CA, {magias:[]}), 'magia_nova', {nome:'Escudo Arcano', circ:'1', prep:'on'}); ok('1f. aprende magia; o Campeão não', c.magias.length === 1 && /não conjura/.test(tenta(() => applyChange(F('guerreiro', 3, 'Campeão', {magias:[]}), 'magia_nova', {nome:'Escudo Arcano', circ:'1'}))));
  S.magFiltro = {id:'zz', modo:'prep'}; const f = F('guerreiro', 7, CA, {magias:[]}), l = magFiltroLista(f, derive(f)); S.magFiltro = null;
  ok('1g. a lista mostra só as de Mago até o 2º círculo', l.length > 20 && l.every(s => MAGIA_CLS[s.en].split(',').includes('mago') && +s.circ <= 2), l.length);
  const t = FEAT_LIST.find(x => x.req.mag); ok('1h. talento que exige conjuração', !/conjuração/.test(featCheck(t, F('guerreiro', 4, CA), 4)) && /conjuração/.test(featCheck({...t, req:{mag:true}}, F('guerreiro', 4, 'Campeão'), 4)), t.nome); }
/* 2. dados */
{ const nomes = Object.values(ESC).flatMap(E => (E.ops || []).flatMap(o => o.magia || [])), todas = [...nomes, ...Object.values(SEMPRE.classe).flat().flatMap(x => x[2]), ...Object.values(SEMPRE.sub).flat().flatMap(x => x[2]), ...Object.values(TERRENOS).flatMap(t => Object.values(t.magias).flat())], falt = todas.filter(n => !SPELLS[ruleKey(n)]);
  ok('2a. toda magia citada existe no QG', !falt.length, todas.length + (falt.length ? ' · ' + falt.join() : ''));
  const subs = Object.keys(SEMPRE.sub).filter(s => !SUB_FEATS[s]), fe = Object.entries(SEMPRE.sub).flatMap(([s, l]) => l.filter(x => !(SUB_FEATS[s] || []).some(f => f[1] === x[1] && f[0] === x[0])).map(x => s + ': ' + x[1])); ok('2b. subclasses e características com o nome do QG', !subs.length && !fe.length, [...subs, ...fe].join(' / '));
  ok('2c. 28 invocações, 10 metamagias, 20 manobras, sem repetir', [28, 10, 20].every((n, i) => { const o = Object.values(ESC)[i].ops; return o.length === n && new Set(o.map(x => ruleKey(x.n))).size === n; }) && Object.values(ESC).slice(0, 3).every(E => E.ops.every(o => o.txt && (!o.req || E.ops.some(x => x.n === o.req)))));
  const circ = Object.values(TERRENOS).every(t => Object.entries(t.magias).every(([l, ms]) => ms.every(m => +SPELLS[ruleKey(m)].circ <= Math.ceil(l / 2)))); ok('2d. magias dos terrenos no círculo certo', circ); }
/* 3. invocações */
{ const q = (cl, n, s, k) => escQtd(F(cl, n, s), k); ok('3a. quantas por nível', [1, 2, 5, 7, 9, 12, 15, 18].map(n => q('bruxo', n, '', 'invocacao')).join() === '1,3,5,6,7,8,9,10' && [1, 2, 10, 17].map(n => q('feiticeiro', n, '', 'metamagia')).join() === '0,2,4,6' && [3, 7, 10, 15].map(n => q('guerreiro', n, 'Mestre de Batalha', 'manobra')).join() === '3,5,7,9' && q('guerreiro', 7, 'Campeão', 'manobra') === 0 && q('mago', 9, '', 'invocacao') === 0);
  const B = (n, o) => F('bruxo', n, '', {magias:[M0('Rajada Mística', 0), M0('Bruxaria', 1)], ...o}), inv = (c, ...L) => applyChange(c, 'invocacao', {itens:L.join('|')});
  const c = inv(B(3), 'Pacto da Lâmina', 'Explosão Agonizante (Rajada Mística)', 'Visão Diabólica'); ok('3b. grava as três', c.invocacoes.length === 3 && escFalta(c, 'invocacao') === 0 && escFalta(B(3), 'invocacao') === 3);
  ok('3c. recusa nível, exigência, excesso, alvo errado e fora da lista', /exige nível 5/.test(tenta(() => inv(B(3), 'Lâmina Sedenta', 'Pacto da Lâmina'))) && /exige Pacto da Lâmina/.test(tenta(() => inv(B(5), 'Lâmina Sedenta'))) && /no máximo 1/.test(tenta(() => inv(B(1), 'Pacto da Lâmina', 'Pacto do Tomo'))) && /truque de Bruxo/.test(tenta(() => inv(B(3), 'Explosão Agonizante (Luz)'))) && /truque de Bruxo/.test(tenta(() => inv(B(3), 'Explosão Agonizante'))) && /não está na lista/.test(tenta(() => inv(B(3), 'Bola de Neve'))));
  ok('3d. tirar o pacto que outra exige não passa', /exige Pacto da Lâmina/.test(tenta(() => inv({...B(5), invocacoes:['Pacto da Lâmina', 'Lâmina Sedenta']}, 'Lâmina Sedenta', 'Visão Diabólica'))));
  const r2 = inv(B(5), 'Explosão Agonizante (Rajada Mística)', 'Explosão Agonizante (Rajada de Veneno)'); ok('3e. repetível com outro truque', r2.invocacoes.length === 2);
  const t1 = inv(B(3, {talentos:['Sortudo']}), 'Lições dos Grandes Antigos (Alerta)'), t2 = inv(t1, 'Visão Diabólica'); ok('3f. Lições dá o talento e a troca tira', temTalento(t1, 'Alerta') && !temTalento(t2, 'Alerta') && temTalento(t2, 'Sortudo') && /já tem/.test(tenta(() => inv(B(3, {talentos:['Alerta']}), 'Lições dos Grandes Antigos (Alerta)'))));
  const v = inv(B(5), 'Máscara das Muitas Faces', 'Uno com as Sombras', 'Pacto da Corrente'); ok('3g. magias sem espaço aparecem na ficha, sem gravar', livres(v).sort().join() === 'Convocar Familiar,Disfarçar-se,Invisibilidade' && v.magias.length === 2);
  const own = inv(B(5, {magias:[M0('Invisibilidade', 2)]}), 'Uno com as Sombras'); ok('3h. a mesma magia preparada por ele continua contando', magiasDe(own).filter(s => s.nome === 'Invisibilidade').length === 1 && !magiasDe(own)[0].extra);
  /* Explosão Agonizante na rolagem */
  const Q = x => MESA_CJ.teste.formula ? MESA_CJ.teste.formula(x, derive(x), SPELLS[ruleKey('Rajada Mística')], MESA_SPELL_ROLL['Eldritch Blast'], 0).dano : ''; const cc = {...c, atributos:{...c.atributos, CAR:18}}; ok('3i. Carisma no dano do truque escolhido', Q(cc) === '1d10+4' && Q({...cc, invocacoes:[]}) === '1d10', Q(cc));
  ok('3j. texto do pedido mostra o que sai', describe('invocacao', {itens:'Pacto do Tomo'}, c).includes('sai: Pacto da Lâmina'), describe('invocacao', {itens:'Pacto do Tomo'}, c)); }
/* 4. subir de nível */
{ const b = F('bruxo', 1, '', {magias:[M0('Rajada Mística', 0)], invocacoes:['Mente Mística']}), n = applyChange(b, 'nivel', {hp:'media', invocacao:'Mente Mística|Pacto do Tomo|Explosão Repulsiva (Rajada Mística)'}); ok('4a. escolhe na subida', n.nivel === 2 && n.invocacoes.length === 3 && /Pacto do Tomo/.test(describe('nivel', {hp:'media', invocacao:'Mente Mística|Pacto do Tomo'}, b)));
  const s = applyChange(b, 'nivel', {hp:'media'}); ok('4b. sem escolher também sobe, e fica faltando', s.nivel === 2 && escFalta(s, 'invocacao') === 2);
  const c0 = P(S.chars[0]); await store.saveCharacter({...c0, ...F('bruxo', 1, '', {magias:[M0('Rajada Mística', 0)], invocacoes:['Mente Mística']}), id:c0.id, ownerId:c0.ownerId, nome:c0.nome}); await w(200);
  const X = () => S.chars.find(c => c.id === c0.id); abrirFicha(c0.id); S.actionType = 'nivel'; render(true); await w(150);
  const bl = $('[data-esc-nivel="invocacao"]'); ok('4c. formulário mostra o que ganha', bl && bl.open && /ganha 2 \(total 3\)/.test(bl.textContent) && bl.querySelector('[value="Mente Mística"]').checked, bl && bl.querySelector('summary').textContent);
  ['Pacto da Lâmina', 'Explosão Agonizante (Rajada Mística)'].forEach(v => { bl.querySelector(`[value="${v}"]`).checked = true; }); await submitAction($('form[data-form="acao"]')); await w(200); ok('4d. gravou nível e invocações', X().nivel === 2 && X().invocacoes.length === 3 && !Object.keys(X()).some(k => /^esc_/.test(k)), JSON.stringify(X().invocacoes));
  ok('4e. painel de traços mostra as escolhas', /Invocações Místicas · 3\/3/.test($('[data-esc-painel="invocacao"]').textContent));
  await store.saveCharacter({...P(X()), invocacoes:[]}); await w(200); ok('4f. aviso em "Completar a ficha"', /Faltam 3 invocações/.test(document.body.textContent), ($('.agora-comp') || {}).textContent?.slice(0, 160));
  S.actionType = 'invocacao'; render(true); await w(150); $('form[data-form="acao"] [value="Visão Diabólica"]').checked = true; await submitAction($('form[data-form="acao"]')); await w(200); ok('4g. pedido próprio grava', X().invocacoes.join() === 'Visão Diabólica');
  document.querySelector('form[data-form="acao"]').scrollIntoView();
  await store.saveCharacter(c0); await w(150); }
/* 5. metamagia e manobras */
{ const f = applyChange(F('feiticeiro', 2), 'metamagia', {itens:'Magia Sutil|Magia Acelerada'}), g = applyChange(F('guerreiro', 3, 'Mestre de Batalha'), 'manobra', {itens:'Aparar|Prostrar|Finta'}); ok('5. gravam no campo certo', f.metamagias.length === 2 && g.manobras.length === 3 && /não tem Manobras/.test(tenta(() => applyChange(F('guerreiro', 3, 'Campeão'), 'manobra', {itens:'Aparar'})))); }
/* 6. sempre preparadas */
{ const v3 = F('clerigo', 3, 'Domínio da Vida', {magias:[M0('Bênção', 1), M0('Comando', 1)]}), v5 = {...v3, nivel:5}; ok('6a. domínio por nível', autos(v3).length === 4 && autos(v5).length === 6 && v5.magias.length === 2, autos(v5).join());
  const b = magiasDe(v3).find(s => s.nome === 'Bênção'); ok('6b. a que ele já tinha deixa de contar', b.extra && b.auto && b.id === 'Bênção' && magiasDe(v3).filter(s => s.nome === 'Bênção').length === 1);
  ok('6c. não deixa aprender de novo', /sempre preparada/.test(tenta(() => applyChange(v3, 'magia_nova', {nome:'Auxílio', circ:'2'}))));
  ok('6d. de classe', autos(F('paladino', 5)).sort().join() === 'Convocar Corcel,Golpe Divino' && autos(F('patrulheiro', 1)).join() === 'Marca do Caçador' && autos(F('druida', 1)).join() === 'Falar com Animais' && !autos(F('mago', 5)).length);
  const a9 = autos(F('patrulheiro', 9, 'Andarilho Feérico')); ok('6e. lista com vírgulas (Andarilho Feérico)', ['Enfeitiçar Pessoa', 'Passo Nebuloso', 'Convocar Feérico'].every(n => a9.includes(n)) && !a9.includes('Porta Dimensional'), a9.join());
  const qtd = Object.keys(SUB_FEATS).filter(s => /Sempre preparadas:/.test(JSON.stringify(SUB_FEATS[s]))).map(s => { const k = Object.keys(SUB_RES).find(c => SUB_RES[c].some(x => x.n === s)), t = SUB_FEATS[s].find(f => /Sempre preparadas:/.test(f[2]))[2]; const n = (/Sempre preparadas: (.+?\))\./.exec(t)[1].replace(/\(\d+\)/g, '').split(/[;,]/).filter(x => x.trim())).length; return [s, n, semprePrep(F(k, 20, s)).filter(x => /^(Magias|Domínio)/.test(x.src)).length]; }), mau = qtd.filter(x => x[1] !== x[2]); ok('6f. as 19 listas entram inteiras no nível 20', qtd.length === 19 && !mau.length, JSON.stringify(mau)); }
/* 7. terreno */
{ const t = F('druida', 5, 'Círculo da Terra'), u = applyChange(t, 'terreno', {terreno:'arido'}); ok('7a. terreno define as magias', autos(u).includes('Bola de Fogo') && !autos(u).includes('Praga') && !autos(t).includes('Bola de Fogo'), autos(u).join());
  ok('7b. não precisa do mestre; outro círculo não escolhe', SEM_APROVACAO('terreno', {}) && /Círculo da Terra/.test(tenta(() => applyChange(F('druida', 5, 'Círculo da Lua'), 'terreno', {terreno:'arido'})))); }
/* 8. criação */
{ const d = Object.assign(newDraft(), {classe:'bruxo', modo:'sozinho'}); S.draft = d; let r = draftCompute(d); ok('8a. criação cobra a invocação', r.errors.some(e => /^Invocações Místicas: escolha 1 \(0\/1\)/.test(e)));
  S.tab = 'criar'; S.aba = 'fichas'; render(true); await w(200); const cx = () => $('[data-esc="invocacao"][data-v="Pacto do Tomo"]'); ok('8b. aparece na tela, só as do nível 1', cx() && $$('[data-esc="invocacao"]').length === 5, $$('[data-esc="invocacao"]').length);
  if (cx()){ cx().click(); await w(200); } ok('8c. marcar tira a pendência', !draftCompute(S.draft).errors.some(e => /^Invoca/.test(e)) && cx().checked);
  { const o = () => $('[data-esc="invocacao"][data-v="Mente Mística"]'); o().click(); await w(200); ok('8c2. escolha única: marcar outra troca', o().checked && !cx().checked && S.draft.escolhas.invocacao.join() === 'Mente Mística'); cx().click(); await w(200); }
  draftSet('nivel', '5'); ok('8d. nível 5 pede cinco', draftCompute(S.draft).errors.some(e => /escolha 5 \(1\/5\)/.test(e)), draftCompute(S.draft).errors.join(' / '));
  draftSet('classe', 'mago'); ok('8e. trocar a classe limpa', !Object.keys(S.draft.escolhas).length && !draftCompute(S.draft).errors.some(e => /^Invoca/.test(e)));
  ok('8f. pedido antigo (sem o campo) não é cobrado', !draftCompute({...S.draft, classe:'bruxo', escolhas:undefined}).errors.some(e => /^Invoca/.test(e)));
  draftSet('classe', 'guerreiro'); draftSet('nivel', '3'); draftSet('subclasse', 'Cavaleiro Arcano'); ok('8g. Cavaleiro Arcano usa a lista de Mago', draftLista(S.draft) === 'mago'); draftSet('subclasse', 'Mestre de Batalha'); render(true); await w(150); ok('8h. Mestre de Batalha pede as manobras', $$('[data-esc="manobra"]').length === 20 && draftLista(S.draft) === 'guerreiro');
  const b = Object.assign(newDraft(), {nome:'Teste', classe:'bruxo', modo:'sozinho', metodo:'manual', especie:'orc', antecedente:'soldado', b2:'FOR', b1:'CON', manual:{FOR:10, DES:14, CON:14, INT:10, SAB:10, CAR:15}, classSkills:['arcanismo', 'enganacao'], nivel:2, escolhas:{invocacao:['Pacto do Tomo', 'Visão Diabólica', 'Lições dos Grandes Antigos (Sortudo)']}}); let c; const e = tenta(() => { c = buildCharacter(b, 'x'); }); ok('8i. a ficha nasce com elas', !e && c.invocacoes.length === 3 && c.talentos.includes('Sortudo'), e);
  S.draft = null; }
/* 9. arquivo exportado e impressão */
{ const base = {...F('bruxo', 2, '', {magias:[]}), nome:'Imp'}, imp = o => IMP.montar({c:{...base, ...o}}, 'x');
  ok('9a. importação: lista válida entra, inválida fica de fora', imp({invocacoes:['Pacto do Tomo']}).invocacoes?.length === 1 && !imp({invocacoes:['Inventada']}).invocacoes && !imp({invocacoes:'x'}).invocacoes); }
} catch (e){ R.erro = 'FALHA · ' + e.message + ' ' + String(e.stack).slice(0, 400); }
return R;
