/* Revisão das classes (30/12), etapa 2: o que a ficha calcula sozinha, Especialização, contadores novos e as magias do livro (dados-magias-livro.js). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms)), P = o => JSON.parse(JSON.stringify(o));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const W1 = (base, id) => ({...P(WEAPONS[base]), id:id || base, base, bonus:0});
const F = (classe, nivel, subclasse, o) => ({...P(S.chars[0]), id:'zz', classe, nivel, subclasse:subclasse || '', especie:'orc', linhagem:'', ordem:'', armadura:'nenhuma', escudo:false, caBonus:0, inventario:[], armas:[], talentos:[], pericias:['furtividade','percepcao','arcanismo','historia'], especializacoes:[], maestrias:[], magias:[], pvBase:50, atributos:{FOR:14, DES:14, CON:14, INT:14, SAB:14, CAR:16}, ...(o || {})});
const D = (...a) => derive(F(...a)), sv = (d, a) => d.saves.find(s => s.a === a).v, sk = (d, k) => d.skills.find(s => s.k === k), arma = (d, id) => d.ataques.find(a => a.id === id);
const comDado = (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return fn(); } finally { crypto.getRandomValues = g0; } };
try {
/* CA e PV */
ok('1a. Dracônica: CA 10+DES+CAR, com escudo +2', D('feiticeiro', 3, 'Feitiçaria Dracônica').ac === 15 && D('feiticeiro', 3, 'Feitiçaria Dracônica', {escudo:true}).ac === 17 && D('feiticeiro', 3, 'Feitiçaria Mecânica').ac === 12);
ok('1b. Dracônica: +1 PV por nível; no 2 ainda não', D('feiticeiro', 5, 'Feitiçaria Dracônica').max === D('feiticeiro', 5, 'Feitiçaria Mecânica').max + 5 && D('feiticeiro', 2, '').max === 50 + 4);
ok('1c. Dança: CA e desarmado com Destreza, só sem armadura e escudo', D('bardo', 3, 'Colégio da Dança').ac === 15 && D('bardo', 3, 'Colégio da Dança', {escudo:true}).ac === 14 && D('bardo', 3, 'Colégio da Dança', {armadura:'couro'}).ac === 13);
{ const u = D('bardo', 5, 'Colégio da Dança').ataques[0], v = D('bardo', 5, 'Colégio do Conhecimento').ataques[0]; ok('1d. dado da Dança: d8 no 5', u.dado === '1d8' && u.ab === 'DES' && v.dado === '1' && v.ab === 'FOR', u.dado); }
/* salvaguardas */
ok('2a. Aura do Paladino no 6, não no 5', sv(D('paladino', 6), 'FOR') === 2 + 3 && sv(D('paladino', 5), 'FOR') === 2);
ok('2b. Carisma baixo ainda dá +1', sv(D('paladino', 6, '', {atributos:{FOR:14, DES:14, CON:14, INT:14, SAB:14, CAR:8}}), 'FOR') === 3);
ok('2c. Ladino 15, Monge 14 e Espreitador 7', sv(D('ladino', 15), 'SAB') === 7 && sv(D('ladino', 14), 'SAB') === 2 && D('monge', 14).saves.every(s => s.prof) && !D('monge', 13).saves.every(s => s.prof) && sv(D('patrulheiro', 7, 'Espreitador Sombrio'), 'SAB') === 5);
/* iniciativa e deslocamento */
ok('3a. vantagem na Iniciativa', D('barbaro', 7).initVant === 'Instinto Selvagem' && !D('barbaro', 6).initVant && !!D('guerreiro', 3, 'Campeão').initVant && !!D('ladino', 3, 'Assassino').initVant && !D('ladino', 3, 'Ladrão').initVant);
ok('3b. Campeão: vantagem em Atletismo; Espreitador soma SAB na Iniciativa', !!sk(D('guerreiro', 3, 'Campeão'), 'atletismo').vant && D('patrulheiro', 3, 'Espreitador Sombrio').init === 4);
ok('3c. +3 m: Patrulheiro 6 sem armadura pesada e Glória 7', D('patrulheiro', 6).desl === D('patrulheiro', 5).desl + 10 && D('patrulheiro', 6, '', {armadura:'cota', atributos:{FOR:18, DES:14, CON:14, INT:14, SAB:14, CAR:14}}).desl <= D('patrulheiro', 6).desl && D('paladino', 7, 'Juramento de Glória').desl === D('paladino', 6, 'Juramento de Glória').desl + 10);
/* perícias */
{ const c = {especializacoes:['furtividade']}, a = D('ladino', 5, '', c), b = D('ladino', 5); ok('4a. Especialização dobra a proficiência', sk(a, 'furtividade').v === 2 + 6 && sk(b, 'furtividade').v === 2 + 3 && sk(a, 'furtividade').esp === true);
  ok('4b. sem proficiência não vale', sk(D('ladino', 5, '', {especializacoes:['atletismo']}), 'atletismo').v === 2); }
ok('4c. passiva acompanha', D('ladino', 5, '', {especializacoes:['percepcao']}).passiva === 10 + 2 + 6);
ok('4d. Pau para Toda Obra', sk(D('bardo', 2), 'atletismo').v === 3 && sk(D('bardo', 1), 'atletismo').v === 2 && sk(D('bardo', 2), 'furtividade').v === 4);
ok('4e. Andarilho Feérico soma SAB nos testes de Carisma', sk(D('patrulheiro', 3, 'Andarilho Feérico'), 'persuasao').v === 5 && rolAlvo(F('patrulheiro', 3, 'Andarilho Feérico'), {k:'atr:CAR'}).o.bonus === 5);
{ const q = (cl, n) => espQtd(F(cl, n)); ok('4f. quantas por nível', [q('ladino', 1), q('ladino', 6), q('bardo', 1), q('bardo', 2), q('bardo', 9), q('patrulheiro', 2), q('patrulheiro', 9), q('mago', 1), q('mago', 2), q('guerreiro', 20)].join() === '2,4,0,2,4,1,3,0,1,0'); }
{ const c = applyChange(F('ladino', 1), 'especializacao', {pericias:'furtividade,percepcao'}); let e1 = '', e2 = '', e3 = '';
  try { applyChange(F('ladino', 1), 'especializacao', {pericias:'furtividade,percepcao,historia'}); } catch (e){ e1 = e.message; }
  try { applyChange(F('mago', 2), 'especializacao', {pericias:'furtividade'}); } catch (e){ e2 = e.message; }
  try { applyChange(F('guerreiro', 5), 'especializacao', {pericias:'furtividade'}); } catch (e){ e3 = e.message; }
  ok('4g. pedido grava e recusa o que não pode', c.especializacoes.length === 2 && /no máximo 2/.test(e1) && /Estudioso/.test(e2) && /não tem/.test(e3)); }
/* proficiência */
ok('5a. Bravura: marciais, médias e escudos', weaponProf('bardo', WEAPONS.espada_longa, F('bardo', 3, 'Colégio da Bravura')) && !weaponProf('bardo', WEAPONS.espada_longa, F('bardo', 3, 'Colégio da Dança')) && /médias e escudos/.test(treinoArmadura(F('bardo', 3, 'Colégio da Bravura'))));
/* ataques */
{ const c = F('guerreiro', 3, 'Campeão', {armas:[W1('espada_longa')]}); S.chars.push(c);
  const r19 = comDado(18, () => rolExec(c, {atk:'espada_longa'}, {modo:'', quieto:true})), r18 = comDado(17, () => rolExec(c, {atk:'espada_longa'}, {modo:'', quieto:true}));
  ok('6a. Campeão: 19 dobra os dados, 18 não', r19.nat === 19 && /×2/.test(r19.extra) && r19.critMin === 19 && r18.nat === 18 && !/×2/.test(r18.extra), r19.extra);
  ok('6b. no histórico: "se acertar"; errou não é crítico', /CRÍTICO se acertar/.test(rolLinha0(r19, true)) && !/CRÍTICO/.test(rolLinha0({...r19, acertou:false}, true)) && /CRÍTICO</.test(rolLinha0({...r19, acertou:true}, true)));
  const g = F('guerreiro', 3, 'Mestre de Batalha', {armas:[W1('espada_longa')]}), n = comDado(18, () => rolExec(g, {atk:'espada_longa'}, {modo:'', quieto:true})); ok('6c. outro Guerreiro com 19: normal', !/×2/.test(n.extra) && !n.critMin);
  ok('6d. nível 15: 18–20', arma(D('guerreiro', 15, 'Campeão', {armas:[W1('espada_longa')]}), 'espada_longa').crit === 18); }
{ const d = D('paladino', 11, '', {armas:[W1('espada_longa'), W1('arco_longo')]}), d10 = D('paladino', 10, '', {armas:[W1('espada_longa')]}); ok('6e. Golpes Radiantes: corpo a corpo e desarmado no 11', arma(d, 'espada_longa').mais[0].dado === '1d8' && !!arma(d, '_desarmado').mais && !arma(d, 'arco_longo').mais && !arma(d10, 'espada_longa').mais); }
{ const d = D('ladino', 5, '', {armas:[W1('adaga'), W1('arco_curto'), W1('clava')]}); ok('6f. Ataque Furtivo só com arma que serve', arma(d, 'adaga').furtivo && arma(d, 'arco_curto').furtivo && !arma(d, 'clava').furtivo && !arma(d, '_desarmado').furtivo); }
/* nível 20 */
{ const b = applyChange(F('barbaro', 19, 'Caminho do Berserker', {atributos:{FOR:22, DES:14, CON:14, INT:8, SAB:10, CAR:10}}), 'nivel', {hp:'media'}); ok('7. Campeão Primal: +4, até 25', b.nivel === 20 && b.atributos.FOR === 25 && b.atributos.CON === 18, b.atributos.FOR + '/' + b.atributos.CON); }
/* contadores */
{ const t = (cl, n, s) => classRes(F(cl, n, s)).map(r => r.k), L = [['barbaro', 15, '', 'persistente'], ['bruxo', 9, '', 'patrono'], ['bruxo', 17, '', 'arcano9'], ['clerigo', 10, '', 'intervencao'], ['druida', 5, '', 'ressurgimento'], ['feiticeiro', 5, '', 'restauracao'], ['mago', 20, '', 'assin1'], ['mago', 20, '', 'assin2'], ['paladino', 5, '', 'corcel'], ['patrulheiro', 10, '', 'incansavel'], ['patrulheiro', 14, '', 'veu'],
    ['barbaro', 14, 'Caminho do Fanático', 'sub_furiadeuses'], ['bardo', 6, 'Colégio do Glamour', 'sub_manto'], ['clerigo', 17, 'Domínio da Luz', 'sub_coroa'], ['guerreiro', 7, 'Mestre de Batalha', 'sub_conhecer'], ['guerreiro', 7, 'Guerreiro Psíquico', 'sub_salto'], ['guerreiro', 15, 'Guerreiro Psíquico', 'sub_baluarte'], ['guerreiro', 18, 'Guerreiro Psíquico', 'sub_telecinese'], ['ladino', 13, 'Faca da Alma', 'sub_veupsi'], ['ladino', 17, 'Faca da Alma', 'sub_rasgar'], ['ladino', 17, 'Trapaceiro Arcano', 'sub_ladraomagia'],
    ['patrulheiro', 11, 'Andarilho Feérico', 'sub_reforcos'], ['feiticeiro', 14, 'Feitiçaria Dracônica', 'sub_asas'], ['feiticeiro', 18, 'Feitiçaria Mecânica', 'sub_cavalgada'], ['feiticeiro', 18, 'Feitiçaria da Magia Selvagem', 'sub_surto'], ['feiticeiro', 18, 'Feitiçaria Aberrante', 'sub_implosao'], ['bruxo', 10, 'Patrono Arquifada', 'sub_defesas'], ['mago', 10, 'Adivinho', 'sub_olho'], ['mago', 6, 'Ilusionista', 'sub_criaturas']];
  const mau = L.filter(([c, n, s, k]) => !t(c, n, s).includes(k) || t(c, n - 1, s).includes(k)); ok('8a. cada contador novo aparece no nível certo', !mau.length, L.length + (mau.length ? ' · ' + JSON.stringify(mau) : ''));
  const ks = []; Object.entries(SUB_RES).forEach(([cl, l]) => l.forEach(x => [...CLASS_RES[cl], ...x.res].forEach((r, i, a) => { if (a.findIndex(y => y.k === r.k) !== i) ks.push(r.k); }))); ok('8b. nenhum contador repetido', !ks.length, ks.join());
  ok('8c. psiônica continua nas duas subclasses', t('guerreiro', 3, 'Guerreiro Psíquico').includes('sub_psi') && t('ladino', 3, 'Faca da Alma').includes('sub_psi')); }
ok('8d. Ladrão 13 sintoniza 4 itens', sintMax(F('ladino', 13, 'Ladrão')) === 4 && sintMax(F('ladino', 12, 'Ladrão')) === 3 && sintMax(F('mago', 20)) === 3);
/* magias do livro */
{ const L = window.MESA_MAGIAS_FORA, nm = SPELL_DB.map(s => s[0]); ok('9a. 12 magias do livro, com classe e rolagem', L.length === 12 && L.every(en => SPELL_DB.filter(s => s[1] === en).length === 1 && MAGIA_CLS[en] && MESA_SPELL_ROLL[en]) && new Set(nm).size === nm.length, nm.length + ' magias');
  const nomes = new Set(nm.map(ruleKey)), falt = []; Object.entries(SUB_FEATS).forEach(([s, fs]) => fs.forEach(f => { const m = /Sempre preparadas: (.+?\))\./.exec(f[2]); if (m) m[1].replace(/\(\d+\)/g, '').split(/[;,]/).map(x => x.trim()).filter(Boolean).forEach(x => { if (!nomes.has(ruleKey(x))) falt.push(s + ': ' + x); }); }));
  ok('9b. agora toda magia de subclasse existe no QG', !falt.length, falt.join(' / '));
  ok('9c. o Bruxo acha Fome de Hadar na lista dele', magiasDaClasse('bruxo', 3).some(x => x.nome === 'Fome de Hadar') && !magiasDaClasse('mago', 3).some(x => x.nome === 'Fome de Hadar')); }
S.chars = S.chars.filter(c => c.id !== 'zz');
/* na tela: jogador com um Ladino */
$$('button').find(b => b.textContent.trim() === 'Jogador').click(); await w(400);
{ const id = S.chars.find(c => c.ownerId === S.myId).id, a = () => S.chars.find(c => c.id === id); S.aprov = 'imediata';
  await store.saveCharacter({...P(a()), classe:'ladino', nivel:5, subclasse:'Ladrão', especializacoes:[], pericias:['furtividade','percepcao'], armas:[W1('adaga', 'w1')], armadura:'couro', escudo:false, inventario:[], talentos:[]}); await w(250);
  abrirFicha(id); await w(300); const t = () => $('#app').textContent.replace(/\s+/g, ' ');
  ok('10a. a ficha avisa que falta a Especialização', /2 perícias na Especialização/.test(t()));
  const b = $('[data-agora="ir"][data-t="especializacao"]'); if (b) b.click(); await w(300);
  ok('10b. o botão abre a escolha, só com as perícias da ficha', $$('input[name="pericia"]').length === 2 && !!$('form[data-form="acao"]'));
  ok('10c. quadro do Ataque Furtivo na ficha', /Ataque Furtivo/.test(t()) && /3d6/.test(t()));
  comDado(9, () => rolExec(a(), {atk:'w1'}, {modo:''})); await w(200); await FURIA.rolarExtra(a(), 'perfurante'); await w(200);
  const r = rolFeed()[0]; ok('10d. rolar o Furtivo: 3d6 do tipo da arma', r.rot === 'Ataque Furtivo' && r.dados.length === 3 && r.danoTipo === 'perfurante', r.rot + ' ' + r.danoN);
  await store.saveCharacter({...P(a()), especializacoes:['furtividade','percepcao']}); await w(250); render(true); await w(200);
  ok('10e. escolhidas: some o aviso e aparece a etiqueta', !/na Especialização/.test(t()) && /especialização/.test(t())); }
} catch (e){ R.ERRO = 'FALHA · ' + e.message + ' ' + String(e.stack).split('\n')[1]; }
return R;
