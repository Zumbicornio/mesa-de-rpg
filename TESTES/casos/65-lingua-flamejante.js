/* Espada Língua Flamejante (mesa-chama.js), como a Fúria: só com o item sintonizado; Acender (Ação Bônus) soma +2d6 de Fogo no dano
   como segunda parte (dobra no crítico), dá 12 m + 12 m de luz no mapa, vira chip "virtual" e convite no "O que fazer agora" em combate;
   Apagar volta ao normal; 0 PV apaga sozinha. E o aviso "O QG foi atualizado" para o erro [revoked] do banco (página antiga). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const toast_ = () => ($('#toast') || {}).textContent || '', limpo = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const P = o => JSON.parse(JSON.stringify(o));
const comDado = async (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return await fn(); } finally { crypto.getRandomValues = g0; } };
try {
await papel('Jogador');
const js = S.chars.filter(c => !isMasterId(c.ownerId) && isMine(c)), idA = js[0].id, A = () => S.chars.find(c => c.id === idA);
const NOME = 'Espada Língua Flamejante', WID = 'lf1';
const arma = {...newWeapon('espada_longa', {nome:'Língua Flamejante (Espada Longa)', bonus:0, obs:'Acesa: +2d6 de Fogo'}), id:WID, item:NOME};
const item = sint => ({nome:NOME, qtd:1, obs:'', magico:{desc:'x', bonus:[], sint:true, sintonizado:sint}});
await store.saveCharacter({...P(A()), armas:[arma], inventario:[item(false)]}); await w(200);
await changeEstado(A(), e => { e.dano = 0; e.chama = {on:false}; }); await w(100);
S.charId = idA; abrirFicha(idA); render(true); await w(300);
const atk = () => derive(efetiva(A())).ataques.find(a => a.id === WID);
const bt = () => $(`[data-act^="chama-"][data-id="${idA}"]`);

ok('1. sem sintonia: aviso para sintonizar e Acender desligado', /sintonize com ela/.test(document.body.textContent) && bt() && bt().disabled, bt() && bt().title);
await store.saveCharacter({...P(A()), inventario:[item(true)]}); await w(200); render(true); await w(200);
ok('2. sintonizada: botão Acender ao lado do ataque, e o dano ainda sem fogo', bt() && !bt().disabled && /Acender/.test(bt().textContent) && !atk().chama, bt() && bt().textContent);
bt().click(); await w(400);
ok('3. Acender grava a chama no estado e soma 2d6 de fogo no ataque', est(A()).chama && est(A()).chama.on && est(A()).chama.arma === WID && atk().chama === '2d6' && atk().notas.some(n => /2d6 de Fogo/.test(n)), JSON.stringify(est(A()).chama));
ok('4. a linha do ataque mostra "+ 2d6 fogo" e o botão vira Apagar', /\+ 2d6 fogo/.test(limpo($('#app').innerHTML)) && /Apagar/.test(bt().textContent));

const r = await comDado(3, () => rolExec(A(), {atk:WID}, {modo:''}));
ok('5. o dano rola em duas partes: a da arma e a de fogo', r && r.danoPartes && r.danoPartes.length === 2 && r.danoPartes[1].tipo === 'fogo' && r.danoN === r.danoPartes[0].n + r.danoPartes[1].n && /🔥 2d6/.test(r.extra), r && r.extra);
const rc = await comDado(19, () => rolExec(A(), {atk:WID}, {modo:''}));
ok('6. no crítico os dados de fogo dobram (4d6)', rc && rc.nat === 20 && /🔥 2d6 ×2 \[2, 2, 2, 2\] = 8 fogo/.test(rc.extra), rc && rc.extra);

ok('7. luz no mapa: 12 m de luz plena e 12 m de penumbra', JSON.stringify(MESA_API.luzExtra(idA)) === '{"b":8,"f":8}');
{ const v = MESA_API.efVirtuais().find(x => x.id === 'chama:' + idA); ok('8. vira chip "virtual" com o botão Apagar', v && v.ico === '🔥' && /Apagar/.test(MESA_API.efVirtualBt(v)), v && v.nome); }

bt().click(); await w(400);
ok('9. Apagar: sem fogo no dano, sem luz e sem chip', !est(A()).chama.on && !atk().chama && MESA_API.luzExtra(idA) === null && !MESA_API.efVirtuais().some(x => x.id === 'chama:' + idA));
{ const r2 = rolExec(A(), {atk:WID}, {modo:''}); ok('10. apagada: o dano volta a ser uma parte só', r2 && !r2.danoPartes && !/🔥/.test(r2.extra || ''), r2 && r2.extra); }

/* em combate: convite no "O que fazer agora" */
const mid = 'teste-chama'; cmbIniciar(mid, [{charId:idA, nome:A().nome, bonus:0}], [], {}); await w(300);
abrirFicha(idA); render(true); await w(300);
{ const a = CHAMA.agora(A()), li = $('.agora li[data-k="chama"] [data-act="chama-acender"]'); ok('11. em combate, "O que fazer agora" convida a acender', a && a.k === 'chama' && /ação bônus/.test(a.txt) && !!li, a && limpo(a.txt)); }
/* contagem do turno (mesa-acoes.js): na vez dele, acender gasta a ação bônus; a segunda no mesmo turno não dá */
cmbMexer(mid, d => { d.vez = 'pj:' + idA; d.rodada = 1; }); await w(200);
const AC = JOGADA.acoes, T = () => AC.turno(A());
ok('11b. na vez dele, a ação bônus começa livre', T() && T().bonus === 0 && AC.bonusLivre(A()).ok, JSON.stringify(T()));
bt().click(); await w(400);
ok('11c. acender gasta a ação bônus do turno', est(A()).chama.on && T().bonus === 1 && /Ação bônus usada/.test(AC.resumo(T())) && /Língua Flamejante/.test(est(A()).turnoBonus.o), AC.resumo(T()));
ok('11d. o aviso do turno mostra a ação bônus usada', JOGADA.alertas().some(x => x.k === 'jogada-turno' && /Ação bônus usada/.test(x.txt)));
bt().click(); await w(400);
ok('11e. apagar no mesmo turno: bloqueado, a chama continua', est(A()).chama.on && /Ação bônus já usada/.test(toast_()), toast_());
{ const g = AC.custo({tipo:'magia', ref:'Palavra Curativa'}, A()); ok('11f. outra ação bônus (magia) também fica sem', !g || !!g.nao || g.k !== 'bonus', g && JSON.stringify(g)); }
cmbMexer(mid, d => { d.rodada = 2; }); await w(200);
ok('11g. turno novo: livre de novo, e apagar gasta a ação bônus', T().bonus === 0 && (bt().click(), true)); await w(400);
ok('11h. apagou e gastou', !est(A()).chama.on && T().bonus === 1, JSON.stringify(est(A()).turnoBonus));
cmbMexer(mid, d => { d.vez = 'm:outro'; }); await w(200);
await CHAMA.acender(A(), WID); await w(200);
ok('11i. fora da vez dele: acende sem contar', est(A()).chama.on && AC.turno(A()) === null); await CHAMA.apagar(A(), '', true); await w(150);
cmbMexer(mid, d => { d.ativo = false; }); await w(100);

/* 0 PV: soltou a arma, a chama apaga sozinha */
await CHAMA.acender(A(), WID); await w(200);
await changeEstado(A(), (e, d) => { e.dano = d.max; }); await w(100); render(true); await w(500);
ok('12. caiu a 0 PV: a chama apaga sozinha', !est(A()).chama.on && /0 PV/.test(est(A()).chama.fim || ''), JSON.stringify(est(A()).chama));
await changeEstado(A(), e => { e.dano = 0; }); await w(100);

/* sem sintonia de novo: não acende */
await store.saveCharacter({...P(A()), inventario:[item(false)]}); await w(200);
ok('13. sem sintonia, acender pelo código também não vale', !(await CHAMA.acender(A(), WID)) && /Sintonize/.test(toast_()), toast_());

/* aviso de página antiga ([revoked]) */
localStorage.removeItem('mesa-problemas'); const n0 = MESA_PROB.total();
window.falhou('leitura', {code:'revoked', message:'The document store is no longer available to this artifact'}); await w(100);
ok('14. [revoked]: aparece "O QG foi atualizado" com Recarregar, fora da lista de problemas', $('#recarregar') && /O QG foi atualizado/.test($('#recarregar').textContent) && !!$('#recarregar [data-prob="recarregar"]') && MESA_PROB.total() === n0, $('#recarregar') && $('#recarregar').textContent);
$('#recarregar').remove(); toast('Error: The document store is no longer available to this artifact'); await w(100);
ok('15. o mesmo erro num aviso rápido também vira o quadro de recarregar', !!$('#recarregar') && !/no longer/.test(toast_()));
$('#recarregar').remove();
window.falhou('teste', new TypeError('outro erro')); ok('16. outros erros continuam na lista de problemas', MESA_PROB.total() === n0 + 1 && !$('#recarregar'));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
localStorage.removeItem('mesa-problemas');
return R;
