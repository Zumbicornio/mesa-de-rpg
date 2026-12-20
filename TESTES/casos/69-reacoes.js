/* Reações no combate (mesa-reacoes.js), pedido do mestre em 19/12: uma reação por rodada (volta no começo do turno do personagem);
   ataque de oportunidade quando um monstro sai do alcance do personagem (aviso para o jogador) e quando o personagem sai do alcance
   de um monstro (aviso com 🎲 para o mestre); Repreensão Infernal quando o mestre aplica o dano de um monstro.
   Mapa como o do caso 62: sala A (x 1–7) e sala B (x 9–28), três esqueletos. */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste;
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const limpo = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); };
const mestre = async () => { await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(350); };
const clica = async (s, ms = 250) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const P = o => JSON.parse(JSON.stringify(o));
const texto = () => limpo(document.body.innerHTML);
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
const mid = MAS.ctx().mid, js = S.chars.filter(c => !isMasterId(c.ownerId)), idA = js.find(c => c.classe !== 'druida').id, idB = js.find(c => c.id !== idA).id, A = () => S.chars.find(c => c.id === idA), B = () => S.chars.find(c => c.id === idB);
if (!TK.monstrosPv(mid).length){ await clica('[data-act="sel"][data-i="1"]'); await clica('[data-act="tok-enc"]', 500); }
const E = TK.monstrosPv(mid).sort((a, b) => a.nome.localeCompare(b.nome));
ok('0. três esqueletos e os dois personagens no mapa', E.length === 3 && TK.lista().filter(t => t.pj).length === 2);
if (E.length < 3) return R;
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid]; if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()}; else if (D.mon[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y, vis:true}); else if (d === 'pub') D.mon[k.slice(4)] = {...P(s.mest[mid].mon[k.slice(4)]), x, y, vis:true, pv:undefined, max:undefined}; D.at = Date.now(); });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
const [e1, e2, e3] = E.map(x => 'mon:' + x.id);
await poe('pj:' + idA, 10, 2); await poe('pj:' + idB, 10, 7); await poe(e1, 11, 2); await poe(e2, 11, 7); await poe(e3, 28, 2);
const W_ = (id, nome, base, o) => ({id, nome, base, dado:'1d6', dano:'perfurante', dist:false, cat:'s', bonus:0, props:[], alc:'', ...o});
await store.saveCharacter({...P(A()), armas:[W_('aa', 'Adaga', 'adaga', {dado:'1d4', props:['acuidade', 'leve', 'arremesso'], alc:'20/60'})], talentos:[], maestrias:[], magias:[]});
await store.saveCharacter({...P(B()), classe:'bruxo', nivel:3, talentos:[], magias:[{id:'hr', nome:'Repreensão Infernal', circ:1, prep:true, obs:''}]}); await w(200);
await changeEstado(B(), e => { e.espacos = []; e.pacto = 0; e.dano = 0; }); await changeEstado(A(), e => { e.dano = 0; }); await w(100);
cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(300);
[[idA, 20], [idB, 15]].forEach(([c, t]) => registrarRolagem({charId:c, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true)); await w(200);
const vez = async (v, novo) => { const d = P(CMB.docs[mid]); d.vez = v; d.rodada = (d.rodada || 1) + (novo ? 1 : 0); cmbSalvar(mid, d); await w(200); };
const RE = MESA_API.reac;
ok('1. alcance: esqueleto 1,5 m (pela ficha), personagem com adaga 1,5 m', RE.alcMon('Skeleton') === 1 && RE.alcPj(idA) === 1 && RE.ataquesMon('Skeleton').length >= 1, RE.ataquesMon('Skeleton').map(l => l.slice(0, 30)).join(' | '));

/* ---- 1. ataque de oportunidade do personagem: o mestre move o monstro para longe ---- */
await vez('m:x');
await mestre();
TK.moverTeste(e1, 13, 2); await w(400);
{ const g = (CMB.docs[mid].gat || []).find(x => x.tipo === 'ado' && x.pj === idA); ok('2. monstro sai do alcance de A: gatilho gravado no combate', !!g && g.alvo.tid === e1, JSON.stringify(CMB.docs[mid].gat || [])); }
ok('3. B, longe, não ganha gatilho', !(CMB.docs[mid].gat || []).some(x => x.pj === idB));
await jogador(); S.charId = idA; render(true); await w(300);
{ const b = $('[data-reac="ado"]'); ok('4. o jogador vê "saiu do alcance: ataque de oportunidade" com a Adaga', !!b && /saiu do alcance/.test(texto()) && /Adaga/.test(b.textContent), b && b.textContent);
  b && b.click(); await w(400); }
ok('5. o botão abre o pedido com o alvo marcado, valendo como reação', JT.J.q && JT.J.q.reacao && JT.J.q.sel[e1] === 1 && JT.J.q.tipo === 'arma', JSON.stringify(JT.J.q && {r:JT.J.q.reacao, sel:JT.J.q.sel}));
{ const P0 = JT.plano(JT.J.q), C = JT.cena(A()), t = C.L.find(x => x.tid === e1), v = JT.avalia(P0, t, C.perto);
  ok('6. o alvo já está a 4,5 m, mas o ataque de oportunidade não é barrado pelo alcance', t && t.dist > 1 && !v.nao, t && t.dist + ' ' + v.nao); }
await JT.enviar(); await w(400);
{ const p = JT.pendentes().find(x => x.charId === idA); ok('7. pedido enviado com a janela da reação', p && p.reac && p.reacao && p.fora, p && p.reac);
  ok('8. a reação de A conta como usada e o aviso some', JOGADA.acoes.reacao(A()).usada && !$('[data-reac="ado"]')); }
/* segunda reação na mesma rodada: o mestre vê o aviso, mas pode aprovar */
JOGADA.iniciar(A(), {tipo:'arma', ref:'aa', forma:'', reacao:true, sel:{[e1]:1}}); await w(200); await JT.enviar(); await w(400);
await mestre(); await w(200);
ok('9. no cartão do mestre: o primeiro "gasta a reação", o segundo "reação já usada"', /gasta a reação/.test(texto()) && /reação já usada nesta rodada/.test(texto()), (texto().match(/reação[^·]{0,40}/g) || []).join(' | '));
/* a reação volta no começo do turno de A */
await vez('pj:' + idA, true);
ok('10. começou o turno de A na rodada seguinte: reação livre de novo', !JOGADA.acoes.reacao(A()).usada, JOGADA.acoes.reacao(A()).ch);
JT.pendentes().forEach(p => JOGADA.recusar(p.id)); await w(300);

/* ---- 2. ataque de oportunidade do monstro ---- */
await vez('pj:' + idB);
TK.moverTeste('pj:' + idB, 10, 4); await w(400);
ok('11. o mestre move B para longe do esqueleto: aviso de ataque de oportunidade com 🎲', /saiu do alcance de Esqueleto[^:]*: ataque de oportunidade/.test(texto()) && !!$('[data-reac="mon"]'), (texto().match(/🗡️[^?]{0,90}\?/) || [''])[0]);
{ const n0 = S.rolls.length; $('[data-reac="mon"]').click(); await w(500);
  ok('12. o 🎲 rola o ataque do esqueleto (o dano o mestre aplica como sempre)', S.rolls.length > n0 && S.rolls[0].mon === 'Skeleton', S.rolls[0] && S.rolls[0].rot); }
await poe('pj:' + idB, 10, 6); TK.moverTeste('pj:' + idB, 10, 4); await w(400);
ok('13. o esqueleto já usou a reação nesta rodada: sem aviso de novo', !$('[data-reac="mon"]'));
/* o jogador move: o aviso chega ao mestre pela posição do token */
await poe(e3, 11, 3); await poe('pj:' + idA, 10, 2); await vez('pj:' + idA);
await jogador(); S.charId = idA; render(true); await w(300);
TK.moverTeste('pj:' + idA, 10, 5); await w(400);
await mestre(); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(400); render(true); await w(200);
ok('14. o jogador sai do alcance andando: o mestre recebe o aviso do ataque de oportunidade', /de Esqueleto[^:]*: ataque de oportunidade/.test(texto()) && $$('[data-reac="mon"]').length > 0, (texto().match(/🗡️[^?]{0,90}\?/) || [''])[0]);
await clica('[data-reac="ignorar"]', 300);
ok('15. Ignorar tira o aviso', !$('[data-reac="mon"]'));
/* Desengajado: não provoca */
EF.aplicar({id:'t69-des', tipo:'efeito', nome:'Desengajado', acao:'desengajar', ico:'🏃', desc:'x', dur:{tipo:'indefinida'}, visivel:true}, [{tipo:'pj', id:idA, nome:A().nome}]); await w(300);
await poe('pj:' + idA, 10, 2); TK.moverTeste('pj:' + idA, 10, 5); await w(400);
ok('16. Desengajado: sair do alcance não dá ataque de oportunidade', !$('[data-reac="mon"]'));

/* ---- 3. Repreensão Infernal ---- */
await poe('pj:' + idB, 10, 7); await poe(e2, 11, 7); await vez('m:x');
const linha = RE.ataquesMon('Skeleton')[0];
DANO.rolarAtaqueMon('Skeleton', 'Esqueleto', linha); await w(400); render(true); await w(200);
await clica(`[data-dn="aplicar"][data-t="${idB}"]`, 500);
{ const g = (CMB.docs[mid].gat || []).find(x => x.tipo === 'dano' && x.pj === idB);
  ok('17. o mestre aplica o dano do esqueleto em B: gatilho da Repreensão Infernal', !!g && g.magia === 'Repreensão Infernal' && g.alvos.length === 3, g && JSON.stringify(g).slice(0, 160)); }
ok('18. A não tem a magia: sem gatilho de dano', !(CMB.docs[mid].gat || []).some(x => x.tipo === 'dano' && x.pj === idA));
await jogador(); S.charId = idB; render(true); await w(300);
{ const b = $('[data-reac="dano"]'); ok('19. B vê "causou N de dano: Repreensão Infernal?"', !!b && /causou \d+ de dano/.test(texto()), b && b.textContent);
  b && b.click(); await w(400); }
ok('20. o botão abre a magia como reação, para escolher o alvo', JT.J.q && JT.J.q.tipo === 'magia' && JT.J.q.ref === 'Repreensão Infernal' && JT.J.q.reacao, JSON.stringify(JT.J.q && {t:JT.J.q.tipo, r:JT.J.q.ref}));
JT.J.q = null; render(true);

/* ---- 4. Escudo Arcano ---- */
await mestre();
await store.saveCharacter({...P(B()), magias:[{id:'hr', nome:'Repreensão Infernal', circ:1, prep:true, obs:''}, {id:'sh', nome:'Escudo Arcano', circ:1, prep:true, obs:''}]}); await w(200);
await changeEstado(B(), e => { e.espacos = []; e.pacto = 0; e.dano = 0; e.reacUsada = null; e.escudoR = null; }); await w(150);
await vez('pj:' + idB, true); await vez('m:x');
const caB = derive(efetiva(B())).ac, pvB = () => pvAtual(B());
const ataque = async total => { DANO.rolarAtaqueMon('Skeleton', 'Esqueleto', linha); await w(300); const r = S.rolls[0]; r.total = total; r.nat = 10; render(true); await w(250); return r; };
const linhaB = () => $$('.dn-alvo').find(x => x.textContent.includes(B().nome));
const tiraEscudo = async () => { EF.doAlvoTodos('pj', idB).filter(e => e.acao === 'escudo').forEach(e => EF.remover(e.id, 'teste')); await w(200);
  await changeEstado(B(), e => { e.pacto = 0; e.escudoR = null; }); await vez('pj:' + idB, true); await vez('m:x'); };
const r1 = await ataque(caB + 2), pv0 = pvB();
ok('21. ataque que o +5 faz errar: a linha de B mostra a opção do Escudo', linhaB() && /Com Escudo Arcano \(CA \d+\) erra/.test(linhaB().textContent) && !!linhaB().querySelector('[data-reac="escudo-m"]'), linhaB() && limpo(linhaB().innerHTML).slice(0, 160));
await clica(`[data-dn="aplicar"][data-t="${idB}"]`, 400);
ok('22. Aplicar não desconta: o dano espera B decidir, com o aviso gravado', pvB() === pv0 && (CMB.docs[mid].gat || []).some(g => g.tipo === 'escudo' && g.pj === idB && g.rid === r1.id) && /Perguntando a/.test(texto()), pvB() + ' / ' + pv0);
await jogador(); S.charId = idB; render(true); await w(300);
{ const b = $('[data-reac="escudo"][data-sim="1"]'); ok('23. B vê "acertou (N contra CA X): Escudo Arcano faz errar"', !!b && /contra CA \d+\)\. Escudo Arcano/.test(texto()), b && b.textContent);
  if (b) b.click(); await w(500); }
ok('24. usar: gasta o espaço e a reação no estado de B', est(B()).escudoR && est(B()).escudoR.sim && est(B()).pacto === 1 && JOGADA.acoes.reacao(B()) && JOGADA.acoes.reacao(B()).usada, JSON.stringify({p:est(B()).pacto, r:est(B()).reacUsada}));
await mestre(); render(true); await w(400);
{ const ef = EF.doAlvoTodos('pj', idB).find(e => e.acao === 'escudo');
  ok('25. no QG do mestre: o ataque errou, sem dano, e o efeito Escudo Arcano entrou em B', DANO.feito(r1.id) && pvB() === pv0 && !!ef && ef.dur.tipo === 'ate_inicio_turno', ef && ef.nome); }
await ataque(caB + 3);
ok('26. com o efeito ativo, o painel já usa CA + 5: o próximo ataque erra', linhaB() && linhaB().classList.contains('erra') && !linhaB().querySelector('[data-reac="escudo-m"]'), linhaB() && limpo(linhaB().innerHTML).slice(0, 100));
await clica('[data-dn="fechar"]', 150);
/* o mestre decide pelo botão */
await tiraEscudo();
const r3 = await ataque(caB + 1);
await clica(`[data-reac="escudo-m"][data-t="${idB}"]`, 600);
ok('27. botão do mestre: erra na hora, gasta o espaço de B e põe o efeito', DANO.feito(r3.id) && est(B()).pacto === 1 && EF.doAlvoTodos('pj', idB).some(e => e.acao === 'escudo') && pvB() === pv0, est(B()).pacto);
/* o jogador não usa: o dano entra */
await tiraEscudo();
await ataque(caB + 1);
await clica(`[data-dn="aplicar"][data-t="${idB}"]`, 400);
await jogador(); S.charId = idB; render(true); await w(300);
await clica('[data-reac="escudo"][data-sim="0"]', 500);
await mestre(); render(true); await w(500);
ok('28. B não usa: o QG do mestre aplica o dano sozinho e não gasta nada', pvB() < pv0 && est(B()).pacto === 0 && !EF.doAlvoTodos('pj', idB).some(e => e.acao === 'escudo'), pvB() + ' / ' + pv0);
/* ---- 5. Contramágica e Queda Suave ---- */
await mestre(); render(true); await w(200);
const cdB = derive(efetiva(B())).magia.cd;
registrarRolagem({charId:idB, nome:B().nome, rot:'Contramágica', magia:'Contramágica', circ:3, tipo:'magia', mid, at:Date.now(), texto:'conjurou Contramágica'}); await w(300); render(true); await w(300);
ok('29. Contramágica no histórico: o mestre vê "quem estava conjurando?" com a CD de B', new RegExp('usou Contramágica \\(CD ' + cdB + '\\)').test(texto()) && !!$('[data-reac="contra-rolar"]') && !!$('[data-contra-mon]'), (texto().match(/✨[^?]{0,80}\?/) || [''])[0]);
{ const n0 = S.rolls.length; await clica('[data-reac="contra-rolar"]', 400);
  const r = S.rolls[0];
  ok('30. o 🎲 rola a resistência de Constituição do monstro (oculta) e diz se a magia acontece', S.rolls.length > n0 && /Constituição/.test(r.rot) && r.oculta && /na resistência de Constituição \(CD \d+\)\. (Passou|Falhou)/.test(texto()), r && r.rot + ' ' + r.total); }
await clica('[data-reac="contra-x"]', 200);
ok('31. Fechar tira o quadro', !$('[data-reac="contra-rolar"]') && !/usou Contramágica/.test(texto()));
registrarRolagem({charId:idB, nome:B().nome, rot:'Queda Suave', magia:'Queda Suave', circ:1, tipo:'magia', mid, alvos:['pj:' + idA], at:Date.now(), texto:'conjurou Queda Suave'}); await w(300); render(true); await w(300);
ok('32. Queda Suave com alvo: o efeito entra no alvo escolhido (A), por 1 minuto', EF.doAlvoTodos('pj', idA).some(e => e.acao === 'queda' && e.dur.tipo === 'rodadas' && e.dur.n === 10) && !EF.doAlvoTodos('pj', idB).some(e => e.acao === 'queda'));
registrarRolagem({charId:idB, nome:B().nome, rot:'Queda Suave', magia:'Queda Suave', circ:1, tipo:'magia', mid, at:Date.now(), texto:'conjurou Queda Suave'}); await w(300); render(true); await w(300);
ok('33. Queda Suave sem alvo: o efeito entra em quem conjurou', EF.doAlvoTodos('pj', idB).some(e => e.acao === 'queda'));
/* ---- 6. Bruxaria: a marca fica no alvo e some com a concentração ---- */
await mestre(); render(true); await w(200);
EF.encerrarConc(idB, 'teste'); await w(200);
await store.saveCharacter({...P(B()), magias:[{id:'hx', nome:'Bruxaria', circ:1, prep:true, obs:''}]}); await w(200);
await changeEstado(B(), e => { e.pacto = 0; }); await w(100);
const monHx = TK.monstrosPv(mid).find(t => t.id === e1.slice(4));
await MESA_CJ.conjurar(B(), {Q:{nome:'Bruxaria', slot:'', gastar:false, circLivre:1}, modo:() => '', alvos:[{tid:e1, nome:monHx.nome}], mid, para:'', resolver:() => {}}); await w(300);
render(true); await w(400); render(true); await w(300);
{ const mk = EF.doAlvoTodos('mon', monHx.id).find(e => e.acao === 'marca');
  ok('34. Bruxaria com alvo: o esqueleto fica marcado (🕯️ "Bruxaria de B"), ligado à concentração', !!mk && mk.ico === '🕯️' && /Bruxaria de/.test(mk.nome) && mk.conc && mk.conc.charId === idB && EF.concDe(idB).some(e => e.nome === 'Concentrando: Bruxaria'), mk && mk.nome + ' · ' + JSON.stringify(mk.conc)); }
/* +1d6 da marca: pedido aprovado (crítico: 2d6) e 🎯 sem pedido */
const comDado = async (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return await fn(); } finally { crypto.getRandomValues = g0; } };
{ const t = TK.lista().find(x => x.tid === e1); await poe('pj:' + idB, t.x - 1, t.y); }
await jogador(); S.charId = idB; render(true); await w(300);
JOGADA.iniciar(B(), {tipo:'arma', ref:'_desarmado', forma:'', sel:{[e1]:1}}); await w(200); await JT.enviar(); await w(400);
await mestre(); render(true); await w(300);
{ const p = JT.pendentes().find(x => x.charId === idB && x.tipo === 'arma');
  if (p) await comDado(19, async () => { await JOGADA.aprovar(p.id); }); await w(400);
  const r = S.rolls.find(x => x.charId === idB && x.tipo === 'ataque' && x.alvo && x.alvo.tid === e1);
  ok('36. pedido aprovado contra o alvo marcado: +1d6 necrótico na rolagem, dobrado no crítico (2d6)', r && r.marca && r.danoPartes.some(q => q.tipo === 'necrótico' && q.n === 4) && /🕯️ Bruxaria 2d6/.test(r.extra), r && r.extra); }
{ const r0 = await comDado(3, () => rolExec(B(), {atk:'_desarmado'}, {modo:''})); render(true); await w(200);
  r0.nat = 15; r0.total = 30; await clica(`[data-dn="abrir"][data-id="${r0.id}"]`, 300);
  const L = $$('.dn-alvo').find(x => x.textContent.includes(monHx.nome)), outro = $$('.dn-alvo').find(x => !x.textContent.includes(monHx.nome));
  ok('37. 🎯 sem pedido: a linha do monstro marcado mostra "🕯️ Bruxaria +N necrótico" e soma no dano', L && /🕯️ Bruxaria \+\d+ necrótico/.test(L.textContent) && outro && !/Bruxaria/.test(outro.textContent), L && limpo(L.innerHTML).slice(0, 160));
  const pv0 = TK.monstrosPv(mid).find(t => t.id === monHx.id).pv;
  await clica(`[data-dn="aplicar"][data-id="${r0.id}"][data-t="${monHx.id}"]`, 400);
  const pv1 = TK.monstrosPv(mid).find(t => t.id === monHx.id).pv;
  ok('38. aplicar desconta o dano com o +1d6 da marca', pv0 - pv1 > r0.danoN || pv1 === 0, `PV ${pv0} → ${pv1}, dano sem marca ${r0.danoN}`); }
EF.encerrarConc(idB, 'perdeu a concentração'); await w(300);
ok('35. acabou a concentração: a marca sai do esqueleto', !EF.doAlvoTodos('mon', monHx.id).some(e => e.acao === 'marca'));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 600) : String(e)); }
return R;
