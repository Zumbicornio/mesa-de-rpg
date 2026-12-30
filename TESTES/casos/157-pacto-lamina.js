/* Pacto da Lâmina do Bruxo (mesa-pacto.js), pedido de 30/12: criar ou vincular a arma do pacto com a ação bônus; proficiência, Carisma e tipo de dano;
   Lâmina Sedenta e Devoradora na conta do turno; Punição Mística e Sorvedouro de Vida depois do acerto, uma vez por turno. */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste;
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const limpo = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); };
const mestre = async () => { await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(350); };
const clica = async (s, ms = 250) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const P = o => JSON.parse(JSON.stringify(o));
const comDado = async (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return await fn(); } finally { crypto.getRandomValues = g0; } };
try {
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 30, H = 10; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += y >= 1 && y <= 8 && (x >= 1 && x <= 7 || x >= 9 && x <= 28) || x === 8 && y === 8 ? '1' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:7, h:8}, {x:9, y:1, w:20, h:8}], doors:[{x:8, y:8, o:'v', t:'normal'}], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]}); delete m.planta; delete m.chanfros; delete m.escombros;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; }); d.salas[1].encontro = {grupos:[{pt:'Esqueleto', en:'Skeleton', qtd:3}]}; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; delete d.andares; if (d.luz) d.luz.on = false; }
render(true); await w(300);
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
await clica('[data-act="sessao"]', 800);
{ const b = (abreGen(), $('[data-act="luz-off"]')); if (b){ b.click(); await w(400); } }
const mid = MAS.ctx().mid, js = S.chars.filter(c => !isMasterId(c.ownerId)), idA = js[0].id, idB = js.find(c => c.id !== idA).id, A = () => S.chars.find(c => c.id === idA), B = () => S.chars.find(c => c.id === idB);
if (!TK.monstrosPv(mid).length){ await clica('[data-act="sel"][data-i="1"]'); await clica('[data-act="tok-enc"]', 500); }
const E = TK.monstrosPv(mid).sort((a, b) => a.nome.localeCompare(b.nome));
ok('0. três esqueletos e os dois personagens no mapa', E.length === 3 && TK.lista().filter(t => t.pj).length === 2);
if (E.length < 3) return R;
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid]; if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()}; else if (D.mon[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y, vis:true}); else if (d === 'pub') D.mon[k.slice(4)] = {...P(s.mest[mid].mon[k.slice(4)]), x, y, vis:true}; });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
const muda = async (id, o) => { await store.saveCharacter({...P(S.chars.find(c => c.id === id)), ...o}); await w(120); };
const AT = {FOR:8, DES:12, CON:14, INT:10, SAB:10, CAR:18}, esp = {id:'mg1', nome:'Espada Longa +1', base:'espada_longa', dado:'1d8', vers:'1d10', dano:'cortante', dist:false, cat:'m', bonus:1, props:['versátil'], alc:''}, adg = {id:'ad', nome:'Adaga', base:'adaga', dado:'1d4', dano:'perfurante', dist:false, cat:'s', bonus:0, props:['acuidade', 'leve', 'arremesso'], alc:'20/60'};
const inv = (...n) => ({invocacoes:n}), zero = {talentos:[], magias:[], maestrias:[], inventario:[], armadura:'nenhuma', escudo:false, companheiros:[], subclasse:''};
await muda(idA, {...zero, classe:'bruxo', nivel:3, atributos:AT, armas:[esp, adg], ...inv('Visão Diabólica')}); await muda(idB, {...zero, classe:'guerreiro', nivel:3, armas:[]});
await changeEstado(A(), e => { e.dano = 0; e.pacto = 0; e.dvGasto = 0; }); await w(100);
await poe('pj:' + idA, 10, 2); await poe('pj:' + idB, 10, 7); await poe('mon:' + E[0].id, 11, 2);
const e1 = 'mon:' + E[0].id, atk = id => derive(efetiva(A())).ataques.find(a => a.id === id), PC = derive(A()).P, AC = JOGADA.acoes;
ok('1a. sem a invocação: nada no quadro', PACTO.painel(A()) === '' && !(await PACTO.vincular(A(), 'b:rapieira')));
await muda(idA, inv('Pacto da Lâmina', 'Visão Diabólica', 'Mente Mística')); { const h_ = PACTO.painel(A()); ok('1b. com ela: o quadro oferece criar ou vincular, só corpo a corpo e a arma mágica', /Criar ou vincular/.test(h_) && /Espada Longa \+1/.test(h_) && !/>Adaga</.test(h_.split('Vincular uma arma')[1]) && !/Arco longo/.test(h_)); }
ok('1c. antes: a espada sem proficiência e com Força', atk('mg1').prof === false && atk('mg1').ab === 'FOR');
await PACTO.vincular(A(), 'b:malho'); await w(80);
{ const a = atk('_pacto'); ok('2a. criou um malho: Carisma, proficiência, 2d6', a && a.ab === 'CAR' && a.prof && a.atk === 4 + PC && a.mod === 4 && a.dado === '2d6' && a.dano === 'concussão' && /Carisma/.test(a.notas.join()), a && JSON.stringify([a.ab, a.atk, a.mod, a.dado])); }
ok('2b. não entra nas armas gravadas na ficha, nem na ficha impressa', A().armas.length === 2 && !derive({...A(), _semFuria:true}).ataques.some(a => a.pacto));
await PACTO.mudarTipo(A(), 'radiante'); await w(80); ok('2c. tipo de dano escolhido', atk('_pacto').dano === 'radiante' && atk('ad').dano === 'perfurante'); await PACTO.mudarTipo(A(), 'gelo'); await w(80); ok('2d. tipo fora da lista volta ao da arma', atk('_pacto').dano === 'concussão');
await PACTO.vincular(A(), 'r:mg1'); await w(80); { const a = atk('mg1'); ok('2e. vinculou a espada mágica: a criada some e a espada usa Carisma +1', !atk('_pacto') && a.pacto && a.ab === 'CAR' && a.prof && a.atk === 5 + PC && a.mod === 5 && a.modos.find(m => m.k === 'vers').mod === 5, JSON.stringify([a.atk, a.mod])); }
await muda(idA, {atributos:{...AT, FOR:20}}); ok('2f. Força maior que Carisma: fica a Força', atk('mg1').ab === 'FOR'); await muda(idA, {atributos:AT});
ok('2g. arma sem magia não dá para vincular, nem criar arco', !(await PACTO.vincular(A(), 'r:ad')) && !(await PACTO.vincular(A(), 'b:arco_longo')) && atk('mg1').pacto);
await PACTO.dispensar(A()); await w(80); ok('2h. dispensou: volta tudo', !atk('_pacto') && !atk('mg1').pacto && atk('mg1').ab === 'FOR');
/* ---- combate ---- */
cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(300);
[[idA, 20], [idB, 15]].forEach(([c, t]) => registrarRolagem({charId:c, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true)); await w(200);
const vez = async (v, novo) => { const d = P(CMB.docs[mid]); d.vez = v; d.rodada = (d.rodada || 1) + (novo ? 1 : 0); cmbSalvar(mid, d); await w(200); };
await vez('pj:' + idA); ok('3a. na vez, o quadro do momento oferece criar', /criar a arma do pacto/.test((PACTO.agora(A()) || {}).txt || ''));
await PACTO.vincular(A(), 'b:espada_curta'); await w(100); ok('3b. criar gasta a ação bônus', AC.bonusLivre(A()).ok === false && !!atk('_pacto')); ok('3c. trocar no mesmo turno não dá', !(await PACTO.vincular(A(), 'b:malho')) && atk('_pacto').nome === 'Espada curta');
const cu = (ref, S_) => AC.custo({tipo:'arma', ref}, A(), S_), T = o => ({n:1, tn:0, soLam:false, acao:0, acoes:1, bonus:1, atq:0, leve:0, mao:0, surto:0, magC:0, recs:[], ...o});
ok('3d. nível 3: um ataque por ação', !cu('_pacto', T({})).n && cu('_pacto', T({})).nova === 1);
await muda(idA, {nivel:5, ...inv('Pacto da Lâmina', 'Lâmina Sedenta', 'Punição Mística', 'Visão Diabólica', 'Mente Mística')});
{ const g = cu('_pacto', T({})); ok('3e. Lâmina Sedenta: dois ataques com ela', g.n === 2 && g.soLam && /2 ataques com a arma do pacto/.test(g.rot), g.rot); const g2 = cu('ad', T({})); ok('3f. com outra arma continua um', !g2.n && g2.rot === 'a ação de Ataque', g2.rot);
  const dep = T({acao:1, atq:1, tn:2, soLam:true}); ok('3g. o segundo ataque é só com a arma do pacto', /ataque 2 de 2/.test(cu('_pacto', dep).rot) && !cu('_pacto', dep).nao && /só com a arma do pacto/.test(cu('ad', dep).nao), cu('ad', dep).nao);
  ok('3h. o gasto do pedido guarda o necessário', AC.gastoDe(g).n === 2 && AC.gastoDe(g).soLam === 1, JSON.stringify(AC.gastoDe(g))); }
/* pedido, aprovação, dois ataques e Punição Mística */
await vez('pj:' + idA, true); const ataca = async v => { await jogador(); S.charId = idA; render(true); await w(200); JOGADA.iniciar(A(), {tipo:'arma', ref:'_pacto', forma:'', sel:{[e1]:1}}); await w(200); await JT.enviar(); await w(300); await mestre();
  const p = JT.pendentes().find(x => x.charId === idA && x.tipo === 'arma'); if (!p) return null; await comDado(v, async () => { await JOGADA.aprovar(p.id); }); await w(300); return S.rolls.find(x => x.charId === idA && x.pacto && !x.semAtaque); };
const r1 = await ataca(14); ok('4a. ataque aprovado com a arma criada, marcado como do pacto', r1 && r1.pacto && r1.acertou === true && r1.bonus === 4 + derive(A()).P, r1 && JSON.stringify([r1.rot, r1.bonus, r1.acertou]));
{ const t = AC.turno(A()); ok('4b. ainda falta um ataque da ação', t.atq === 1 && t.soLam && /com a arma do pacto/.test(AC.resumo(t)), AC.resumo(t)); }
await jogador(); S.charId = idA; render(true); await w(300);
{ const b = $('[data-pacto="pun"]'); ok('4c. o jogador recebe o aviso da Punição Mística: 4d8 no 3º círculo', b && /4d8/.test(b.textContent), b && b.textContent); if (b) await comDado(3, async () => { b.click(); await w(400); }); }
const s1 = S.rolls.find(x => r1 && x.lamina === r1.id + '|pun'); ok('4d. rolou 4d8 de energia e gastou 1 espaço de pacto', s1 && s1.danoN === 16 && s1.danoTipo === 'energia' && est(A()).pacto === 1 && s1.alvo.tid === e1 && /Caído/.test(s1.texto), s1 && s1.danoN + ' ' + s1.danoTipo);
ok('4e. o aviso some', !$('[data-pacto="pun"]')); await mestre(); ok('4f. o mestre aplica no alvo com um toque', s1 && /Aplicar −16 em/.test(limpo(DANO.botao(s1))), s1 && limpo(DANO.botao(s1)));
const r2 = await ataca(14); ok('4g. segundo ataque da mesma ação', r2 && r2.id !== r1.id && AC.turno(A()).atq === 0 && AC.turno(A()).acao === 1); ok('4h. Punição Mística: só uma por turno', !PACTO.opcoes(A(), r2).length && (await PACTO.usar(r2.id, 'pun')) === null && est(A()).pacto === 1);
await vez('pj:' + idA, true); const r3 = await ataca(19); { const o = PACTO.opcoes(A(), r3); ok('4i. no turno seguinte volta', o.length === 1 && o[0].k === 'pun'); }
const s3 = await comDado(3, () => PACTO.usar(r3.id, 'pun')); await w(100); ok('4j. no crítico dobra os dados', s3 && s3.dados.length === 8 && /crítico/.test(s3.rot), s3 && s3.dados.length); ok('4k. sem espaço de pacto, não oferece', est(A()).pacto === 2 && !PACTO.opcoes(A(), {...r3, id:'zz'}).length);
/* Sorvedouro de Vida */
await muda(idA, {nivel:9, ...inv('Pacto da Lâmina', 'Lâmina Sedenta', 'Sorvedouro de Vida', 'Visão Diabólica', 'Mente Mística', 'Máscara das Muitas Faces', 'Salto Sobrenatural')}); await changeEstado(A(), e => { e.dano = 20; e.dvGasto = 0; }); await vez('pj:' + idA, true);
const r4 = await ataca(14); { const h_ = PACTO.painel(A()); ok('5a. o quadro Ataques do mestre traz o botão no último ataque', /Sorvedouro de Vida · 1d6/.test(limpo(h_)) && /gastar 1 dado de vida/.test(h_)); }
const s4 = r4 && await comDado(3, () => PACTO.usar(r4.id, 'sor', {tipo:'psíquico', curar:true})); await w(100); ok('5b. 1d6 do tipo escolhido e cura com 1 dado de vida (4 + CON 2)', s4 && s4.danoN === 4 && s4.danoTipo === 'psíquico' && est(A()).dvGasto === 1 && est(A()).dano === 14 && /recuperou 6 PV/.test(s4.texto), s4 && JSON.stringify([s4.danoN, est(A()).dvGasto, est(A()).dano, s4.texto]));
ok('5c. uma vez por turno', r4 && !PACTO.opcoes(A(), r4).length);
await muda(idA, {nivel:12, ...inv('Pacto da Lâmina', 'Lâmina Sedenta', 'Lâmina Devoradora')}); ok('5d. Lâmina Devoradora: três ataques', cu('_pacto', T({})).n === 3);
await changeEstado(A(), e => { e.dano = 999; }); await w(80); ok('5e. com 0 PV não cria nem troca', !PACTO.podeVincular(A()).ok); await changeEstado(A(), e => { e.dano = 0; }); await w(80); EF.doAlvoTodos('pj', idA).forEach(e => EF.remover(e.id, 'teste')); await w(100);
await muda(idA, inv('Lâmina Sedenta')); ok('5f. trocou a invocação: a arma do pacto deixa de valer', !atk('_pacto') && !PACTO.painel(A()));
await muda(idA, inv('Pacto da Lâmina', 'Lâmina Sedenta')); await vez('pj:' + idA, true); await jogador(); entrarAba('minha'); S.charId = idA; S.tab = 'ficha'; render(true); await w(300); { const x = $$('button').find(z => z.textContent.trim() === 'Ataques' || z.textContent.trim() === 'Combate'); if (!$('[data-pacto-sel]') && x){ x.click(); await w(300); } }
{ const s = $('[data-pacto-sel]'); if (s){ s.value = 'b:rapieira'; s.dispatchEvent(new Event('change', {bubbles:true})); } const b = $('[data-pacto="vincular"]'); if (b) b.click(); await w(300); ok('6a. pela tela: escolher rapieira e trocar', !!s && !!b && atk('_pacto') && atk('_pacto').nome === 'Rapieira', JSON.stringify([!!s, !!b, atk('_pacto') && atk('_pacto').nome])); }
{ const s = $('[data-pacto-dt]'); if (s){ s.value = 'necrótico'; s.dispatchEvent(new Event('change', {bubbles:true})); await w(200); } ok('6b. pela tela: dano necrótico', atk('_pacto') && atk('_pacto').dano === 'necrótico'); const p = $('[data-pacto-sel]'); if (p) p.scrollIntoView({block:'center'}); await w(3200); }
} catch(e){ R.ERRO = 'FALHA · ' + (e && e.stack || e); }
return R;
