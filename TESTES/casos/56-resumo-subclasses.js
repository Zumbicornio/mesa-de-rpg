/* Resumo das subclasses na escolha (tela: 390x844): textos das 48, subir de nível, ação "Escolher subclasse", criação nos dois modos e Homebrew. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), muda = async (e, v) => { e.value = v; e.dispatchEvent(new Event('change', {bubbles:true})); await w(200); };
const T = MESA_GUIA_DADOS.SUBCLASSES, todas = Object.values(SUB_RES).flat().filter(x => !x.hb).map(x => x.n);
ok('1. as 48 subclasses têm texto, sem sobras', todas.length === 48 && todas.every(n => T[n]) && Object.keys(T).every(n => todas.includes(n)), todas.filter(n => !T[n]).join(', '));
ok('2. textos curtos (até 160 letras) e todos diferentes', Object.values(T).every(t => t.length > 40 && t.length <= 160) && new Set(Object.values(T)).size === 48);
ok('3. todas mostram o que ganham no nível 3', todas.every(n => /No nível 3: /.test(subDet(n))), todas.filter(n => !/No nível 3: /.test(subDet(n))).join(', '));

/* aceite: Guerreiro chegando ao nível 3 */
[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Jogador').click(); await w(400);
const A = S.chars.find(c => c.classe === 'guerreiro'), salva = async o => { await store.saveCharacter({...JSON.parse(JSON.stringify(S.charsRaw.find(x => x.id === A.id))), ...o}); await w(200); };
await salva({nivel:2}); abrirFicha(A.id); S.actionType = 'nivel'; S.fparte = 'mudar'; render(true); await w(200);
const sel = () => $('form[data-form="acao"] [data-sub-sel]'), cx = () => $('form[data-form="acao"] [data-sub-det]'), ve = () => !!cx() && cx().offsetHeight > 0;
ok('4. sem escolha, sem caixa', !!sel() && !ve());
await muda(sel(), 'Mestre de Batalha'); ok('5. aceite: Mestre de Batalha', ve() && /dados de superioridade para manobras: derrubar, desarmar, empurrar/.test(cx().textContent) && /No nível 3: .*Superioridade em Combate/.test(cx().textContent), cx().textContent);
await muda(sel(), 'Campeão'); ok('6. trocar a opção troca o texto', /críticos/.test(cx().textContent) && !/superioridade/.test(cx().textContent));
cx().scrollIntoView({block:'center'}); ok('7. cabe na largura do celular', document.documentElement.scrollWidth <= innerWidth && cx().getBoundingClientRect().right <= innerWidth);
await muda(sel(), '__outra'); ok('8. "Outra" não tem resumo e pede o nome', !ve() && !$('[data-sub-outra]').hidden);
await salva({nivel:3, subclasse:''}); S.actionType = 'subclasse'; render(true); await w(200); await muda(sel(), 'Cavaleiro Arcano'); ok('9. ação "Escolher subclasse"', ve() && /Mago/.test(cx().textContent));

/* criação de ficha */
for (const modo of ['sozinho', 'guiado']){
  S.draft = Object.assign(newDraft(), {modo, classe:'mago', nivel:3, ...(modo === 'guiado' ? {guia:{passo:2, avisos:[]}} : {})}); S.tab = 'criar'; render(true); await w(300);
  document.querySelectorAll('details').forEach(d => { if (d.querySelector('[data-f="subclasse"]')) d.open = true; });
  if (modo === 'guiado') for (let i = 0; i < 8 && !$('[data-f="subclasse"]'); i++){ S.draft.guia.passo = i; render(true); await w(100); }
  const s = $('[data-f="subclasse"]'); if (!s){ ok('10. criação ' + modo, false, 'sem o campo'); continue; }
  await muda(s, 'Evocador'); const b = $('[data-sub-det]'); ok('10. criação ' + modo, !!b && !b.hidden && /explosões/.test(b.textContent)); }

/* Homebrew: descrição simples; sem ela, só o que ganha */
(SUB_RES.mago).push({n:'Escola Teste', re:/^x$/, res:[], hb:true}); SUB_FEATS['Escola Teste'] = [[3, 'Truque <b>Novo</b>', 'x']];
ok('11. Homebrew sem descrição: só as características', /No nível 3: Truque &lt;b&gt;Novo/.test(subDet('Escola Teste')) && !/<p>/.test(subDet('Escola Teste')));
HB_DESC['subclasse:Escola Teste'] = 'Descrição da mesa'; ok('12. Homebrew com descrição simples', /Descrição da mesa/.test(subDet('Escola Teste')));
SUB_RES.mago.pop(); S.draft = null; abrirFicha(A.id); S.actionType = 'subclasse'; S.fparte = 'mudar'; render(true); await w(200); await muda(sel(), 'Mestre de Batalha'); sel().scrollIntoView({block:'center'});
return R;
