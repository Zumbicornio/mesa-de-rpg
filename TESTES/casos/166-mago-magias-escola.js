/* Magias grátis da escola do Mago (pedido de 30/12): 2 no nível 3 e mais 1 a cada círculo novo, só da escola da subclasse, direto no grimório (sem preparar). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms)), P = o => JSON.parse(JSON.stringify(o));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const M0 = (nome, o) => ({id:nome, nome, circ:+SPELLS[ruleKey(nome)].circ, prep:true, extra:false, obs:'', ...o});
const F = (nivel, subclasse, o) => ({...P(S.chars[0]), id:'zz', classe:'mago', nivel, subclasse:subclasse || '', especie:'orc', linhagem:'', ordem:'', armadura:'nenhuma', escudo:false, inventario:[], armas:[], talentos:[], pericias:['arcanismo'], especializacoes:[], maestrias:[], magias:[M0('Mísseis Mágicos'), M0('Armadura Arcana')], ferramentas:[],
  pvBase:30, atributos:{FOR:8, DES:14, CON:14, INT:16, SAB:12, CAR:10}, ...Object.fromEntries(Object.values(ESC).map(E => [E.campo, []])), ...(o || {})});
const tenta = fn => { try { fn(); return ''; } catch (e){ return e.message; } }, poe = (c, ...L) => applyChange(c, 'sabio', {itens:L.join('|')}), nm = c => c.magias.map(m => m.nome), g = c => c.magias.filter(m => m.obs === 'grátis da escola');
try {
S.isMaster = true; S.aprov = 'imediata';
ok('1a. quantas por nível', igual([2, 3, 4, 5, 6, 7, 9, 11, 13, 15, 17, 20].map(n => ESC.sabio.qtd(n)), [0, 2, 2, 3, 3, 4, 5, 6, 7, 8, 9, 9]));
ok('1b. só Mago com uma das quatro escolas', ['Abjurador', 'Adivinho', 'Evocador', 'Ilusionista'].every(s => escQtd(F(3, s), 'sabio') === 2) && !escQtd(F(3, ''), 'sabio') && !escQtd(F(2, 'Evocador'), 'sabio') && !escQtd({...F(3, 'Evocador'), classe:'clerigo'}, 'sabio'));
{ const op = n => escOpsDe(F(5, n), 'sabio').map(o => SPELLS[ruleKey(o.n)]), ESCO = {Abjurador:'Abjuração', Adivinho:'Adivinhação', Evocador:'Evocação', Ilusionista:'Ilusão'};
  ok('1c. as opções são da escola, de Mago, do 1º ao 3º círculo (com as de ritual)', Object.entries(ESCO).every(([s, e]) => { const L = op(s); return L.length > 4 && L.every(m => m.escola.startsWith(e) && +m.circ >= 1 && +m.circ <= 3 && magiaDaClasse(m.nome, 'mago')); }) && op('Adivinho').some(m => /ritual/.test(m.escola)), Object.keys(ESCO).map(s => op(s).length).join('/')); }

/* 2. entram no grimório */
{ const c = poe(F(3, 'Evocador'), 'Mãos Flamejantes', 'Despedaçar');
  ok('2a. entram sem preparar, em ordem de círculo', igual(nm(c), ['Armadura Arcana', 'Mãos Flamejantes', 'Mísseis Mágicos', 'Despedaçar']) && g(c).length === 2 && g(c).every(m => !m.prep && !m.extra), nm(c).join(', '));
  ok('2b. não ficam "sempre preparadas" e contam no limite quando preparadas', !semprePrep(c).length && !magiasDe(c).some(m => m.auto) && escFalta(c, 'sabio') === 0);
  ok('2c. dá para preparar depois, com o mesmo id a cada conta', igual(poe(F(3, 'Evocador'), 'Mãos Flamejantes', 'Despedaçar').magias.map(m => m.id), c.magias.map(m => m.id)) && applyChange(c, 'magia_prep', {ref:g(c)[0].id, prep:'1'}).magias.find(m => m.id === g(c)[0].id).prep);
  const t = poe(c, 'Mãos Flamejantes', 'Raio Ardente'); ok('2d. corrigir troca só a que saiu', nm(t).includes('Raio Ardente') && !nm(t).includes('Despedaçar') && nm(t).includes('Mísseis Mágicos') && nm(t).length === 4, nm(t).join(', '));
  const j = poe(F(3, 'Evocador'), 'Mísseis Mágicos', 'Despedaçar'); ok('2e. a que já estava no grimório não entra duas vezes nem perde o preparo', nm(j).filter(n => n === 'Mísseis Mágicos').length === 1 && j.magias.find(m => m.nome === 'Mísseis Mágicos').prep);
  ok('2f. desmarcar a que já estava não a apaga', nm(poe(j, 'Mãos Flamejantes', 'Despedaçar')).includes('Mísseis Mágicos'));
  const e = applyChange(c, 'magia_rem', {ref:g(c)[0].id}); ok('2g. esquecer a magia devolve a escolha', e.magiasEscola.length === 1 && escFalta(e, 'sabio') === 1, e.magiasEscola.join()); }
/* 3. limites */
ok('3a. mais do que o nível dá', /no máximo 2/.test(tenta(() => poe(F(3, 'Evocador'), 'Mãos Flamejantes', 'Despedaçar', 'Raio Ardente'))));
ok('3b. de outra escola', /não está entre as opções/.test(tenta(() => poe(F(3, 'Evocador'), 'Escudo Arcano'))));
ok('3c. nível 5: só uma pode ser do 3º círculo', /só 1 pode passar do 2º círculo/.test(tenta(() => poe(F(5, 'Evocador'), 'Bola de Fogo', 'Relâmpago', 'Despedaçar'))) && !tenta(() => poe(F(5, 'Evocador'), 'Bola de Fogo', 'Raio Ardente', 'Despedaçar')), tenta(() => poe(F(5, 'Evocador'), 'Bola de Fogo', 'Relâmpago', 'Despedaçar')));
/* 4. telas: pendência, formulário, ficha e subir de nível */
const c0 = P(S.chars[0]), X = () => S.chars.find(c => c.id === c0.id); await store.saveCharacter({...F(4, 'Evocador'), id:c0.id, ownerId:c0.ownerId, nome:c0.nome}); await w(200);
ok('4a. aparece no que falta', /magias grátis da escola/.test(AGORA.resumo(X())), AGORA.resumo(X()));
entrarAba('fichas'); render(true); await w(200); MESA_API.abrirFicha(c0.id); await w(300); S.actionType = 'sabio'; render(true); await w(200);
ok('4b. formulário: por círculo, e avisa a que já está no grimório', $$('[name="esc_sabio"]').length > 5 && /já no grimório/.test($('.esc-ops').textContent) && $$('.esc-ops details').length === 2);
['Mãos Flamejantes', 'Raio Ardente'].forEach(n => { $(`[name="esc_sabio"][value="${n}"]`).checked = true; }); $('form[data-form="acao"]').requestSubmit(); await w(400);
ok('4c. gravou na ficha e no grimório', igual(X().magiasEscola, ['Mãos Flamejantes', 'Raio Ardente']) && g(X()).length === 2 && !/escola/.test(AGORA.resumo(X())), nm(X()).join(', '));
S.actionType = 'nivel'; render(true); await w(200);
{ const b = $('[data-esc-nivel="sabio"]'); ok('4d. subir para o 5: ganha 1', !!b && /ganha 1 \(total 3\)/.test(b.textContent), b && b.querySelector('summary').textContent); }
ok('4e. subir com a escolha no mesmo pedido', (() => { const n = applyChange(X(), 'nivel', {hp:'media', sabio:'Mãos Flamejantes|Raio Ardente|Bola de Fogo'}); return n.nivel === 5 && nm(n).includes('Bola de Fogo') && g(n).length === 3; })());
/* 5. criação direto no nível 3 */
{ const d = Object.assign(newDraft(), {modo:'sozinho', classe:'mago', nivel:3, subclasse:'Evocador', magias:[{nome:'Mísseis Mágicos', circ:1}], escolhas:{}}); const c = escRasc(d), html = escOps(c, 'sabio', [], v => 'data-v="' + v + '"', true);
  ok('5a. na criação, a que já foi escolhida como magia não é oferecida de graça', escQtd(c, 'sabio') === 2 && !html.includes('data-v="Mísseis Mágicos"') && html.includes('data-v="Mãos Flamejantes"')); }
/* 6. importar ficha do QG guarda a escolha */
{ const D = {}, x = X(); const c = {classe:'mago', nivel:4, subclasse:'Evocador', magias:P(x.magias)}; ok('6. ao importar, a lista só fica se valer', !escErro(c, 'sabio', x.magiasEscola) && /no máximo/.test(escErro(c, 'sabio', ['Mãos Flamejantes', 'Raio Ardente', 'Despedaçar']))); }
} catch (e){ ok('erro', false, e.message + ' ' + (e.stack || '').split('\n')[1]); }
return R;
