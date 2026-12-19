/* Itens da lista com botões (mesa-itens.js): Espada Tocada pela Lua nos ataques e com luz; Matadora de Dragões com "contra Dragão" (+3d6);
   contador de cargas (varinhas, cajados, colar, pérola) com recarga no descanso longo; "⚡ Usar" das varinhas e do colar
   (cargas a mais sobem o círculo; Mísseis acertam sempre; última carga rola 1d20); "🧪 Beber" nas poções (cura e sai do inventário). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const P = o => JSON.parse(JSON.stringify(o));
const comDado = async (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return await fn(); } finally { crypto.getRandomValues = g0; } };
try {
await papel('Jogador');
const js = S.chars.filter(c => !isMasterId(c.ownerId) && isMine(c)), idA = js[0].id, A = () => S.chars.find(c => c.id === idA);
const add = (c, p) => applyChange(c, 'item', {acao:'add', qtd:1, ...p});
let c0 = {...P(A()), armas:[], inventario:[]};
c0 = add(c0, {cat:'m:Espada Tocada pela Lua', base:'rapieira'});
c0 = add(c0, {cat:'m:Espada Matadora de Dragões', base:'espada_longa'});
c0 = add(c0, {cat:'m:Varinha de Bolas de Fogo', catSint:'on'});
c0 = add(c0, {cat:'m:Varinha de Mísseis Mágicos'});
c0 = add(c0, {cat:'m:Colar de Bolas de Fogo'});
c0 = add(c0, {cat:'m:Pérola do Poder', catSint:'on'});
c0 = add(c0, {cat:'m:Cajado dos Magos', catSint:'on'});
c0 = add(c0, {cat:'m:Poção de Cura', qtd:2});
await store.saveCharacter(c0); await w(250);
await changeEstado(A(), e => { e.dano = 0; e.itemUsos = {}; e.luarGuardada = false; }); await w(100);
S.charId = idA; abrirFicha(idA); render(true); await w(300);
const inv = n => (A().inventario || []).find(i => i.nome === n);
const atq = re => derive(efetiva(A())).ataques.find(a => re.test(a.nome));
const gast = n => +(est(A()).itemUsos || {})[n.toLowerCase()] || 0;
const ultimo = () => S.rolls[0];

/* 1. Espada Tocada pela Lua */
{ const a = atq(/Tocada pela Lua/); ok('1. Espada Tocada pela Lua entra nos ataques com a espada escolhida', a && a.base === 'rapieira' && a.dado === '1d8', a && a.nome); }
ok('2. desembainhada: luz de 4,5 m + 4,5 m no mapa', JSON.stringify(MESA_API.luzExtra(idA)) === '{"b":3,"f":3}', JSON.stringify(MESA_API.luzExtra(idA)));
{ const b = $(`[data-act="it-luar"][data-id="${idA}"]`); ok('3. botão Guardar na linha do ataque', b && /Guardar/.test(b.textContent)); b && b.click(); await w(400); }
ok('4. guardada: sem luz e o botão vira Desembainhar', MESA_API.luzExtra(idA) === null && /Desembainhar/.test(($(`[data-act="it-luar"]`) || {}).textContent || ''));
$(`[data-act="it-luar"]`).click(); await w(400);
ok('5. desembainhar acende de novo', !!MESA_API.luzExtra(idA));

/* 2. Matadora de Dragões */
{ const a = atq(/Matadora/), ks = a ? a.modos.map(m => m.k) : [];
  ok('6. Matadora de Dragões: formas "contra Dragão" (uma mão e duas mãos)', ks.includes('contra') && ks.includes('vers-contra') && a.modos.find(m => m.k === 'contra').extra === '3d6', ks.join(','));
  ok('7. o botão "contra Dragão" aparece na linha do ataque', !!$(`[data-act="atk"][data-id="${a.id}"][data-modo="contra"]`));
  const r = await comDado(3, () => rolExec(A(), {atk:a.id, forma:'contra'}, {modo:''})), r0 = await comDado(3, () => rolExec(A(), {atk:a.id}, {modo:''}));
  ok('8. contra Dragão soma 3d6 do mesmo tipo da arma', r && r0 && r.danoN === r0.danoN + 12 && /\+ 3d6 \[4, 4, 4\] = \d+ cortante/.test(r.extra), r && r.extra);
  const rc = await comDado(19, () => rolExec(A(), {atk:a.id, forma:'contra'}, {modo:''}));
  ok('9. no crítico os 3d6 dobram', rc && rc.nat === 20 && /3d6 ×2 \[(\d, ){5}\d\]/.test(rc.extra), rc && rc.extra); }

/* 3. contador de cargas */
ok('10. varinhas com 7 cargas, cajado dos magos com 50, pérola com 1', inv('Varinha de Bolas de Fogo').magico.usos === 7 && inv('Varinha de Mísseis Mágicos').magico.usos === 7 && inv('Cajado dos Magos').magico.usos === 50 && inv('Pérola do Poder').magico.usos === 1);
{ const n = inv('Colar de Bolas de Fogo').magico.usos; ok('11. Colar de Bolas de Fogo rola as contas (1d6 + 3)', n >= 4 && n <= 9, n); }
{ const t = document.body.textContent; ok('12. painel mostra "7 de 7 cargas" e "contas" no colar', /7 de 7 cargas/.test(t) && /de \d contas/.test(t)); }
ok('13. cajado com 50 cargas usa botões −1/+1 em vez de 50 bolinhas', $$('[data-act="item-uso"][data-k="cajado dos magos"]').length === 2);

/* 4. Usar varinha de Bolas de Fogo */
{ const b = () => $(`[data-act="item-acao"][data-k="varinha de bolas de fogo"]`);
  ok('14. "⚡ Usar: Bola de Fogo" na varinha sintonizada', b() && /Bola de Fogo/.test(b().textContent) && !b().disabled);
  b().click(); await w(400);
  const r = ultimo(); ok('15. Usar gasta 1 carga e rola 8d6 de fogo, CD 15 de Destreza', gast('Varinha de Bolas de Fogo') === 1 && r.area && r.area.cd === 15 && r.area.ab === 'DES' && r.area.dano.expr === '8d6' && r.area.tipo === 'fogo', r && r.texto);
  const sel = $(`[data-itcargas="varinha de bolas de fogo"]`); ok('16. dá para escolher quantas cargas gastar', sel && sel.options.length === 6, sel && sel.options.length);
  sel.value = '3'; sel.dispatchEvent(new Event('change', {bubbles:true})); await w(100); b().click(); await w(400);
  const r2 = ultimo(); ok('17. 3 cargas: Bola de Fogo de 5º círculo, 10d6', gast('Varinha de Bolas de Fogo') === 4 && r2.area && r2.area.dano.expr === '10d6' && /5º círculo/.test(r2.rot || r2.texto), r2 && r2.texto);
  const sel2 = $(`[data-itcargas="varinha de bolas de fogo"]`); ok('18. a escolha não passa das cargas que sobraram', sel2 && sel2.options.length === 3 && sel2.value === '3', sel2 && sel2.options.length); }

/* 5. Mísseis Mágicos: acerta sempre, e a última carga */
{ $(`[data-act="item-acao"][data-k="varinha de mísseis mágicos"]`).click(); await w(400);
  const r = ultimo(); ok('19. Mísseis Mágicos: 3 dardos de 1d4+1 de energia, acerta sempre', r.semAtaque && r.formula === '3× 1d4+1' && r.danoTipo === 'energia' && gast('Varinha de Mísseis Mágicos') === 1, r && r.formula);
  await changeEstado(A(), e => { e.itemUsos['varinha de mísseis mágicos'] = 6; }); await w(200); render(true); await w(200);
  await comDado(0, async () => { $(`[data-act="item-acao"][data-k="varinha de mísseis mágicos"]`).click(); await w(400); });
  ok('20. última carga: rola 1d20 e, com 1, avisa que virou cinzas', S.rolls.some(x => /virou cinzas/.test(x.texto || '')) && gast('Varinha de Mísseis Mágicos') === 7);
  const b = $(`[data-act="item-acao"][data-k="varinha de mísseis mágicos"]`); ok('21. sem cargas: Usar desligado', b && b.disabled, b && b.title); }

/* 6. descanso longo */
await changeEstado(A(), e => { e.itemUsos['colar de bolas de fogo'] = 1; e.itemUsos['pérola do poder'] = 1; e.itemUsos['cajado dos magos'] = 20; }); await w(200); render(true); await w(200);
await comDado(0, async () => { $('[data-act="rest"][data-tipo="longo"]').click(); await w(500); });
ok('22. descanso longo: varinha recupera 1d6+1 (com 1 no dado, 2)', gast('Varinha de Bolas de Fogo') === 2 && gast('Varinha de Mísseis Mágicos') === 5, gast('Varinha de Bolas de Fogo') + ' / ' + gast('Varinha de Mísseis Mágicos'));
ok('23. cajado dos magos recupera 4d6+2 (com 1 nos dados, 6)', gast('Cajado dos Magos') === 14, gast('Cajado dos Magos'));
ok('24. pérola volta toda, colar não recupera contas', gast('Pérola do Poder') === 0 && gast('Colar de Bolas de Fogo') === 1);

/* 7. poções */
await changeEstado(A(), e => { e.dano = 10; }); await w(200); render(true); await w(200);
{ const b = () => $(`[data-act="it-beber"][data-id="${idA}"]`);
  ok('25. Poção de Cura com botão "🧪 Beber (2d4+2)"', b() && /Beber \(2d4\+2\)/.test(b().textContent));
  await comDado(1, async () => { b().click(); await w(500); });
  ok('26. beber cura 2d4+2 (com 2 nos dados, 6) e tira 1 do inventário sem aprovação', est(A()).dano === 4 && inv('Poção de Cura') && inv('Poção de Cura').qtd === 1, est(A()).dano + ' / ' + (inv('Poção de Cura') || {}).qtd);
  ok('27. a rolagem fica no histórico', /recuperou 6 PV/.test(S.rolls.find(x => x.rot === 'Poção de Cura')?.texto || ''));
  await comDado(1, async () => { b().click(); await w(500); });
  ok('28. a última poção some do inventário e o botão sai', !inv('Poção de Cura') && !b() && est(A()).dano === 0); }

/* 8. poção que entrou como item comum também ganha o botão */
{ let c1 = applyChange(P(A()), 'item', {acao:'add', qtd:1, nome:'Poção de Heroísmo'}); await store.saveCharacter(c1); await w(250); render(true); await w(200);
  const b = $(`[data-act="it-beber"][data-n="Poção de Heroísmo"]`); ok('29. Poção de Heroísmo (item comum) com botão Beber', !!b);
  b && b.click(); await w(500);
  ok('30. Heroísmo: 10 PV temporários e some do inventário', est(A()).temp === 10 && !inv('Poção de Heroísmo'), est(A()).temp); }

/* 9. em combate, na vez dele, beber gasta a ação bônus */
{ let c2 = add(P(A()), {cat:'m:Poção de Cura', qtd:2}); await store.saveCharacter(c2); await w(250);
  const mid = 'teste-pocao'; cmbIniciar(mid, [{charId:idA, nome:A().nome, bonus:0}], [], {}); await w(300);
  cmbMexer(mid, d => { d.vez = 'pj:' + idA; d.rodada = 1; }); await w(300); abrirFicha(idA); render(true); await w(300);
  const b = () => $(`[data-act="it-beber"][data-id="${idA}"]`);
  b().click(); await w(500);
  ok('31. na vez dele, beber gasta a ação bônus', !JOGADA.acoes.bonusLivre(A()).ok && inv('Poção de Cura').qtd === 1);
  ok('32. e a segunda poção no mesmo turno fica desligada', b() && b().disabled, b() && b().title);
  if (typeof cmbEncerrar === 'function') cmbEncerrar(mid); }

/* 10. pedido na sessão (mesa-jogada.js): a varinha com cargas escolhidas; Mísseis repartidos entre alvos */
await changeEstado(A(), e => { e.itemUsos = {}; }); await w(200);
{ const Pm = JOGADA.teste.plano({charId:idA, tipo:'item', ref:'varinha de mísseis mágicos', cargas:2, sel:{}});
  ok('33. pedido com 2 cargas: 4 dardos para repartir, acerta sempre', Pm && Pm.modo === 'auto' && Pm.max === 4 && Pm.reparte && !Pm.atk && /2º círculo/.test(Pm.rot) && /gasta 2/.test(Pm.det), Pm && Pm.rot + ' · ' + Pm.det);
  const Pb = JOGADA.teste.plano({charId:idA, tipo:'item', ref:'varinha de bolas de fogo', cargas:1, sel:{}});
  ok('34. Bola de Fogo da varinha: área, sem limite de alvos, alcance 45 m', Pb && Pb.modo === 'res' && Pb.max === 99 && Pb.alc.n === 30, Pb && JSON.stringify(Pb.alc));
  const vistos = [];
  const rs = await usarItem(A(), 'varinha de mísseis mágicos', {cargas:2, alvos:[{tid:'mon:a', nome:'Goblin A', n:3}, {tid:'mon:b', nome:'Goblin B', n:1}], resolver:(r, g) => vistos.push(g.nome + ':' + r.formula)});
  ok('35. aprovado: um registro por alvo com os dardos dele, e gasta 2 cargas', Array.isArray(rs) && rs.length === 2 && vistos.join('|') === 'Goblin A:3× 1d4+1|Goblin B:1d4+1' && gast('Varinha de Mísseis Mágicos') === 2, vistos.join('|')); }
} catch (e) { R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
