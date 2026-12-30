/* CA automática pelas magias (30/12): Armadura Arcana, Escudo da Fé e Pele de Árvore viram efeito em quem recebeu e a ficha soma sozinha. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms)), P = o => JSON.parse(JSON.stringify(o));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], CJ = window.MESA_CJ;
const verComo = async q => { document.body.click(); $$('#badges button').find(b => b.textContent.trim() === q).click(); await w(400); };
try {
S.aprov = 'imediata'; S.rolModo = '';
const [i1, i2] = S.chars.filter(c => !isMasterId(c.ownerId)).map(c => c.id), A = () => S.chars.find(c => c.id === i1), B = () => S.chars.find(c => c.id === i2);
const AT = {FOR:10, DES:16, CON:14, INT:16, SAB:16, CAR:14}, limpo = {atributos:AT, armadura:'nenhuma', escudo:false, caBonus:0, inventario:[], armas:[], talentos:[], companheiros:[], ordem:'', invocacoes:[], especie:'humano', linhagem:''};
const mg = n => ({id:'m' + n, nome:n, circ:+SPELLS[ruleKey(n)].circ, prep:true, obs:''});
const muda = async (id, o) => { await store.saveCharacter({...P(S.chars.find(c => c.id === id)), ...o}); await w(120); };
const ca = c => derive(efetiva(c)).ac, ef = (id, a) => EF.doAlvoTodos('pj', id).filter(e => e.acao === a), nota = c => derive(efetiva(c)).caNota;
const livre = async c => { await changeEstado(c, e => { e.espacos = []; e.pacto = 0; e.reacUsada = null; e.formaS = null; }); await w(80); };
const zera = async () => { [i1, i2].forEach(id => EF.doAlvoTodos('pj', id).forEach(e => EF.remover(e.id, 'teste'))); await livre(A()); await livre(B()); };
const conj = async (c, nome, mais) => { S.charId = c.id; CJ.abrir(c, nome); Object.assign(S.conj, mais || {}); const r = await CJ.conjurar(c); await w(120); return r; };
await muda(i1, {...limpo, classe:'mago', nivel:5, subclasse:'', magias:[mg('Armadura Arcana'), mg('Escudo Arcano')]});
await muda(i2, {...limpo, classe:'clerigo', nivel:5, subclasse:'', atributos:{...AT, DES:12}, magias:[mg('Escudo da Fé'), mg('Bênção')]});
await zera();
/* Armadura Arcana */
ok('1a. antes: 10 + DES', ca(A()) === 13);
await conj(A(), 'Armadura Arcana');
ok('1b. conjurou: 13 + DES, com a nota e o espaço gasto', ca(A()) === 16 && /Armadura Arcana/.test(nota(A())) && est(A()).espacos[0] === 1, ca(A()));
ok('1c. um efeito só, de 8 horas', ef(i1, 'armarcana').length === 1 && ef(i1, 'armarcana')[0].dur.n === 480);
await conj(A(), 'Armadura Arcana'); ok('1d. de novo não repete nem soma', ef(i1, 'armarcana').length === 1 && ca(A()) === 16);
await muda(i1, {escudo:true}); ok('1e. escudo soma por cima', ca(A()) === 18); await muda(i1, {escudo:false});
ok('1f. ficha impressa fica sem a magia', derive({...A(), _semFuria:true}).ac === 13);
await muda(i1, {armadura:'couro'}); ok('1g. de armadura a ficha não soma', ca(A()) === 14);
CJ.caArmadura(); await w(80); await muda(i1, {armadura:'nenhuma'}); ok('1h. vestiu armadura: a magia acabou de vez', !ef(i1, 'armarcana').length && ca(A()) === 13);
await muda(i1, {armadura:'couro'}); await livre(A()); await conj(A(), 'Armadura Arcana'); ok('1i. em quem está de armadura não cria efeito', !ef(i1, 'armarcana').length); await muda(i1, {armadura:'nenhuma'});
/* em outro personagem, pelo quadro */
await livre(A()); S.charId = i1; CJ.abrir(A(), 'Armadura Arcana'); await w(80);
{ const d = document.createElement('div'); d.innerHTML = CJ.painel(A(), derive(efetiva(A()))); const s = d.querySelector('[data-conj="quem"]'); ok('2a. o quadro pergunta em quem, começando em quem conjura', !!s && s.value === i1 && [...s.options].some(o => o.value === i2)); }
S.conj.quem = i2; await CJ.conjurar(A()); await w(120);
ok('2b. cai em quem foi escolhido', ef(i2, 'armarcana').length === 1 && !ef(i1, 'armarcana').length && ca(B()) === 14 && ca(A()) === 13);
/* descanso */
EF.descanso('curto', {tipo:'pj', id:i2, nome:B().nome}); await w(80); ok('3a. descanso curto: passa 1 hora', ef(i2, 'armarcana')[0].dur.resta === 420, JSON.stringify(ef(i2, 'armarcana')[0].dur));
EF.descanso('longo', {tipo:'pj', id:i2, nome:B().nome}); await w(80); ok('3b. descanso longo: acaba', !ef(i2, 'armarcana').length && ca(B()) === 11);
/* Escudo da Fé */
await conj(B(), 'Escudo da Fé', {quem:i1});
ok('4a. +2 em quem recebeu, ligado à concentração de quem conjurou', ca(A()) === 15 && /Escudo da Fé/.test(nota(A())) && ef(i1, 'escudofe').length === 1 && ef(i1, 'escudofe')[0].conc.charId === i2 && EF.concDe(i2).length === 2);
await conj(A(), 'Armadura Arcana'); ok('4b. soma com a Armadura Arcana', ca(A()) === 18, ca(A()));
EF.encerrarConc(i2, 'teste'); await w(80); ok('4c. acabou a concentração, acabou o +2', !ef(i1, 'escudofe').length && ca(A()) === 16);
await livre(B()); await conj(B(), 'Escudo da Fé'); await conj(B(), 'Bênção'); ok('4d. outra concentração tira o Escudo da Fé', !ef(i2, 'escudofe').length && ca(B()) === 11 && EF.concDe(i2).length >= 1);
/* Pele de Árvore */
await zera(); await muda(i2, {classe:'druida', magias:[mg('Pele de Árvore')]}); await conj(B(), 'Pele de Árvore');
ok('5a. CA mínima 17', ca(B()) === 17 && /17/.test(nota(B())));
await muda(i2, {armadura:'placas', escudo:true}); ok('5b. quem já passa de 17 fica com a sua', ca(B()) === 20 && !/Pele/.test(nota(B()))); await muda(i2, {armadura:'nenhuma', escudo:false});
{ const d = derive(efetiva(B())); ok('5c. não soma com o Escudo Arcano (11 + 5 = 16, fica 17)', d.acSem === 11 && Math.max(d.ac, d.acSem + 5) === 17); }
await zera(); await muda(i1, {magias:[mg('Armadura Arcana')]});
/* o jogador conjura, o QG do mestre aplica */
await verComo('Jogador'); const meu = S.chars.find(c => c.ownerId === S.myId).id; await verComo('Mestre'); const outroId = meu === i1 ? i2 : i1;
await muda(meu, {...limpo, classe:'mago', nivel:5, subclasse:'', magias:[mg('Armadura Arcana')]});
CJ.vigiar(); /* a primeira leitura só marca o que já existia */
await verComo('Jogador'); const eu = () => S.chars.find(c => c.id === meu); await conj(eu(), 'Armadura Arcana');
const r0 = S.rolls[0]; ok('6a. jogador conjura: rolagem com a magia, ainda sem efeito', r0.magia === 'Armadura Arcana' && ca(eu()) === 13);
await verComo('Mestre'); const by = S.rolls.find(r => r.magia === 'Armadura Arcana' && r.charId === meu); const by0 = by && by.by; if (by) by.by = 'outra-pessoa';
CJ.vigiar(); await w(120); CJ.vigiar(); await w(80);
ok('6b. o QG do mestre vê e aplica, uma vez só', ef(meu, 'armarcana').length === 1 && ca(eu()) === 16, 'by ' + by0 + ' · efeitos ' + ef(meu, 'armarcana').length);
await verComo('Jogador'); abrirFicha(meu); await w(300);
ok('6c. a ficha do jogador mostra a CA e o nome da magia', ca(eu()) === 16 && /16\s*CA Armadura Arcana/.test($('#app').textContent.replace(/\s+/g, ' ')), ca(eu()));
await verComo('Mestre');
/* Armadura de Sombras: só em si e sem espaço */
await zera(); await muda(i1, {classe:'bruxo', nivel:2, magias:[], invocacoes:['Armadura de Sombras']}); S.charId = i1; CJ.abrir(A(), 'Armadura Arcana'); await w(80);
{ const d = document.createElement('div'); d.innerHTML = CJ.painel(A(), derive(efetiva(A()))); ok('7a. pela invocação não pergunta em quem', !d.querySelector('[data-conj="quem"]') && S.conj.gastar === false); }
S.conj.quem = i2; await CJ.conjurar(A()); await w(120); ok('7b. cai em si mesmo, sem gastar espaço', ef(i1, 'armarcana').length === 1 && !ef(i2, 'armarcana').length && ca(A()) === 16 && !est(A()).pacto);
/* pedido aprovado pelo mestre: cai nos alvos escolhidos; em monstro vira só lembrete */
await zera(); await muda(i1, {classe:'mago', nivel:5, invocacoes:[], magias:[mg('Armadura Arcana'), mg('Escudo da Fé')]});
await CJ.conjurar(A(), {Q:{nome:'Armadura Arcana', slot:'1', gastar:true}, modo:() => '', alvos:[{tid:'pj:' + i2, nome:B().nome, n:1, pj:true}], mid:'', para:'', resolver:() => {}}); await w(120);
ok('7c. pedido com alvo: a CA muda no aliado', ef(i2, 'armarcana').length === 1 && !ef(i1, 'armarcana').length && ca(B()) === 13 + derive(B()).m.DES, ca(B()));
await CJ.conjurar(A(), {Q:{nome:'Escudo da Fé', slot:'1', gastar:true}, modo:() => '', alvos:[{tid:'mon:tk1', nome:'Lobo', n:1}], mid:'', para:'', resolver:() => {}}); await w(120);
ok('7d. em monstro: lembrete ligado à concentração', EF.doAlvoTodos('mon', 'tk1').some(e => e.acao === 'escudofe' && e.conc.charId === i1)); EF.encerrarConc(i1, 'teste'); await w(60); ok('7e. e sai com ela', !EF.doAlvoTodos('mon', 'tk1').length);
/* Forma Selvagem */
await zera(); await muda(i2, {...limpo, classe:'druida', nivel:5, subclasse:'', magias:[mg('Pele de Árvore')]});
await conj(B(), 'Pele de Árvore'); ok('8a. sem forma: 17', ca(B()) === 17);
await changeEstado(B(), e => { e.formasC = ['Wolf']; e.recursos = {}; e.forma = null; }); await w(80); await FORMA.virar(B(), 'Wolf'); await w(250);
{ const d = derive(efetiva(B())); ok('8b. na forma a CA mínima continua', !!d.forma && d.ac === 17 && d.acSem === d.forma.ca && /17/.test(d.caNota), (d.forma || {}).nome + ' · CA da fera ' + (d.forma || {}).ca + ' · ' + d.ac); }
EF.doAlvoTodos('pj', i2).forEach(e => EF.remover(e.id, 'teste')); EF.aplicar({tipo:'efeito', nome:'Armadura Arcana', acao:'armarcana', visivel:true, dur:{tipo:'indefinida'}}, [{tipo:'pj', id:i2, nome:B().nome}]); await w(80);
{ const d = derive(efetiva(B())); ok('8c. Armadura Arcana na forma usa a Destreza da fera, se for melhor', d.ac === Math.max(d.forma.ca, 13 + d.m.DES), d.ac); }
/* foto: o quadro no celular ou no computador */
await zera(); await muda(i1, {...limpo, classe:'mago', nivel:5, magias:[mg('Armadura Arcana')]}); S.charId = i1; await conj(A(), 'Armadura Arcana'); abrirFicha(i1); await w(300); CJ.abrir(A(), 'Armadura Arcana'); await w(300);
{ const q = document.querySelector('.conj-q'); if (q) q.scrollIntoView({block:'center'}); await w(200); }
} catch (e){ R['ERRO'] = 'FALHA · ' + e.message + ' ' + String(e.stack).slice(0, 300); }
return R;
