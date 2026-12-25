/* Aprovação sozinha e desfazer (Parte B2 da spec DOCUMENTOS/aprovacao-e-tela-do-jogador-qg.md, pedido de 25/12). Mapa e combate como no caso 62.
   Modo personalizado + este aparelho marcado: ataque com arma em alcance normal na vez, truque de ataque, Esquivar e Desengajar passam sozinhos;
   alcance longo, magia com espaço, fora da vez, outro aparelho marcado e regra desmarcada esperam o mestre. Desfazer devolve o gasto, os PV e o efeito. */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste;
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const toast_ = () => ($('#toast') || {}).textContent || '';
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); };
const mestre = async (ms = 900) => { await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(ms); };
const clica = async (s, ms = 250) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const P = o => JSON.parse(JSON.stringify(o));
const comDado = async (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return await fn(); } finally { crypto.getRandomValues = g0; } };
const todosP = () => Object.values(JT.J.docs || {}).flatMap(d => Object.values((d && d.itens) || {}));
const ped = id => todosP().find(p => p.id === id);
const ultimo = cid => todosP().filter(p => p.charId === cid).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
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
await poe('pj:' + idA, 10, 2); await poe('pj:' + idB, 10, 7); await poe(e1, 11, 2); await poe(e2, 20, 2); await poe(e3, 28, 2);
const W_ = (id, nome, base, o) => ({id, nome, base, dado:'1d6', dano:'perfurante', dist:false, cat:'s', bonus:0, props:[], alc:'', ...o});
await store.saveCharacter({...P(A()), armas:[W_('aa', 'Adaga', 'adaga', {dado:'1d4', props:['acuidade', 'leve', 'arremesso'], alc:'20/60'})], talentos:[], maestrias:[], magias:[]});
await store.saveCharacter({...P(B()), talentos:[], magias:[{nome:'Raio de Fogo', circ:0, extra:true}, {nome:'Raio Ardente', circ:2, prep:true}], nivel:5}); await w(200);
await changeEstado(B(), e => { e.espacos = []; }); await w(100);
cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(300);
[[idA, 20], [idB, 15]].forEach(([c, t]) => registrarRolagem({charId:c, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true)); await w(200);
const vez = async (v, novo) => { const d = P(CMB.docs[mid]); d.vez = v; d.rodada = (d.rodada || 1) + (novo ? 1 : 0); cmbSalvar(mid, d); await w(200); };
/* pedido do jogador: alvos [[tid, n]] (tocar) ou fn que monta (ações) */
const pede = async (c, o, alvos) => { await jogador(); JT.J.q = null; JT.J.menu = null; S.charId = c.id; JOGADA.iniciar(c, o); await w(200);
  for (const [t, n] of alvos || []) for (let i = 0; i < (n || 1); i++) JT.tocar(t, n ? 1 : 0); await w(80); if (JT.J.q) await JT.enviar(); await w(200); return ultimo(c.id); };
const pedeAcao = async (ref) => { await jogador(); JT.J.q = null; JT.J.menu = {charId:idA, tid:e1, aba:'acao'}; JT.escolher({tipo:'acao', ref}); await w(300); return ultimo(idA); };
const turnoA = () => JOGADA.acoes.turno(A());

/* modo personalizado, este aparelho marcado (como dono) */
await mestre(300);
await JT.salvarCfg({modo:'personalizado', aparelho:{id:JT.meuAparelho(), nome:'Computador', at:Date.now()}}); await w(200);
ok('0b. personalizado e este aparelho aprova sozinho', JOGADA.modo() === 'personalizado' && JOGADA.autoLigado());

/* 1. ataque com arma em alcance normal, na vez: espera com o mestre "fechado" e passa sozinho quando ele abre */
await vez('pj:' + idA, true);
let p = await pede(A(), {tipo:'arma', ref:'aa'}, [[e1]]);
await w(500);
ok('1a. com o QG do mestre fechado (tela de jogador), o pedido fica pendente', p && ped(p.id).status === 'pendente' && /Esperando o mestre/.test(document.body.textContent), p && ped(p.id).status);
await comDado(19, () => mestre(1200));
const p1 = ped(p.id), r1 = rolFeed().find(r => (p1.rids || []).includes(r.id));
ok('1b. ao abrir: aprovado e rolado sem ação do mestre (auto, rolagem marcada)', p1.status === 'feito' && p1.sozinho === true && (p1.rids || []).length === 1 && !!r1 && r1.sozinho === true && r1.acertou === true && !$('.jog-c'), JSON.stringify({st:p1.status, sozinho:p1.sozinho, rids:p1.rids}));
ok('1c. aviso "⚡ Aprovado sozinho" e "⚡ automático" na caixa Jogadas aprovadas (sem confundir com "falha automática"), com o 🎯 e o ↩ Desfazer', /Aprovado sozinho/.test(toast_()) && /⚡ automático/.test(($('.jog-r') || {}).textContent || '') && !/falha automática/.test(($('.jog-r') || {}).textContent || '') && !!$('.jog-r [data-dn="abrir"]') && !!$(`[data-jog="desfazer"][data-id="${p.id}"]`) && !$(`[data-jog="desfazer"][data-id="${p.id}"]`).disabled, toast_());
ok('1d. a CA do alvo não aparece no pedido nem na rolagem gravados', !/"ca"\s*:/.test(JSON.stringify(p1)) && !/"ca"\s*:/.test(JSON.stringify(r1)));
{ const s = DIARIO.sessaoAtiva(), ev = s ? DIARIO.eventosDe(s.id).map(e => e.texto || '') : [];
  ok('1e. o diário marca a jogada como "(automático)"', ev.some(t => /Adaga/.test(t) && /\(automático\)/.test(t)), ev.slice(-2).join(' | ')); }
ok('1f. o turno contou o ataque', turnoA() && turnoA().acao === 1, JSON.stringify(turnoA()));

/* 2. desfazer: devolve o gasto, os PV e risca a rolagem */
const pv0 = TK.monstrosPv(mid).find(x => 'mon:' + x.id === e1).pv;
DANO.aplicar(r1.id, e1.slice(4), mid); await w(300);
const pv1 = TK.monstrosPv(mid).find(x => 'mon:' + x.id === e1).pv;
await clica(`[data-jog="desfazer"][data-id="${p.id}"]`, 700);
const pv2 = TK.monstrosPv(mid).find(x => 'mon:' + x.id === e1).pv, r1b = rolFeed().find(r => r.id === r1.id);
ok('2a. dano aplicado e desfeito: os PV voltam', pv1 < pv0 && pv2 === pv0, [pv0, pv1, pv2].join(' → '));
ok('2b. pedido desfeito e o turno devolve a ação', ped(p.id).status === 'desfeito' && turnoA().acao === 0, JSON.stringify(turnoA()));
ok('2c. rolagem riscada como desfeita, sem o 🎯', r1b && r1b.desfeita === true && /desfeita pelo mestre/.test(rolLinha(r1b)) && !/data-dn="abrir"/.test(rolLinha(r1b)) && /PV devolvidos/.test(toast_()), toast_());
{ const s = DIARIO.sessaoAtiva(), ev = s ? DIARIO.eventosDe(s.id).map(e => e.texto || '') : [];
  ok('2d. o diário anota que o mestre desfez', ev.some(t => /O mestre desfez a jogada aprovada sozinha/.test(t)), ev.slice(-1).join()); }
await jogador();
ok('2e. o jogador vê "O mestre desfez" e o que gastou voltou', /O mestre desfez/.test(document.body.textContent) && !!$(`[data-jog="visto-desf"][data-id="${p.id}"]`));
await clica(`[data-jog="visto-desf"][data-id="${p.id}"]`, 300);
ok('2f. Entendi: some o aviso, o pedido continua desfeito e o turno continua livre', ped(p.id).desVisto === true && ped(p.id).status === 'desfeito' && turnoA().acao === 0 && !$(`[data-jog="visto-desf"]`));

/* 3. alcance longo espera o mestre */
await vez('pj:' + idA, true);
p = await pede(A(), {tipo:'arma', ref:'aa', forma:'arremesso'}, [[e2]]);
await mestre();
ok('3. adaga arremessada a 15 m (alcance longo): fica esperando o mestre', p && p.alvos[0].longo === true && ped(p.id).status === 'pendente' && !!$('.jog-c'), p && JSON.stringify(p.alvos[0]));
await JOGADA.recusar(p.id); await w(150);

/* 4. pedido fora da vez espera o mestre */
await vez('pj:' + idB, true);
p = await pede(A(), {tipo:'arma', ref:'aa'}, [[e1]]);
await mestre();
ok('4. fora da vez: fica esperando o mestre', p && p.fora === true && ped(p.id).status === 'pendente', p && String(p.fora));
await JOGADA.recusar(p.id); await w(150);

/* 5. truque de ataque passa sozinho; magia com espaço espera */
p = await pede(B(), {tipo:'magia', ref:'Raio de Fogo'}, [[e1]]);
await mestre(1200);
ok('5a. truque de ataque contra um alvo, na vez: aprovado sozinho', p && ped(p.id).status === 'feito' && ped(p.id).sozinho === true, p && ped(p.id).status);
await vez('pj:' + idB, true);
p = await pede(B(), {tipo:'magia', ref:'Raio Ardente', slot:'2', gastar:true}, [[e1, 3]]);
await mestre();
ok('5b. magia com espaço de magia: fica esperando o mestre', p && ped(p.id).status === 'pendente' && !ped(p.id).sozinho, p && ped(p.id).status);
await JOGADA.recusar(p.id); await w(150);

/* 6. Esquivar passa sozinho e o desfazer tira o efeito */
await vez('pj:' + idA, true);
p = await pedeAcao('esquivar');
await mestre(1200);
const esq = () => EF.doAlvo('pj', idA).some(e => e.acao === 'esquivar');
ok('6a. Esquivar: aprovado sozinho, Esquivando no personagem e "↩ Desfazer" na caixa (sem rolagem)', p && ped(p.id).status === 'feito' && ped(p.id).sozinho && esq() && !!$(`[data-jog="desfazer"][data-id="${p.id}"]`), p && ped(p.id).status);
await clica(`[data-jog="desfazer"][data-id="${p.id}"]`, 600);
ok('6b. desfeito: Esquivando sai e a ação volta', !esq() && ped(p.id).status === 'desfeito' && turnoA().acao === 0, JSON.stringify(turnoA()));

/* 7. desfazer só enquanto a vez não passa */
p = await pede(A(), {tipo:'arma', ref:'aa'}, [[e1]]);
await mestre(1200);
ok('7a. outro ataque aprovado sozinho: dá para desfazer', ped(p.id).sozinho && JT.desfazeis().some(x => x.id === p.id));
await vez('pj:' + idB);
render(true); await w(200);
ok('7b. a vez passou: não dá mais para desfazer', !JT.desfazeis().some(x => x.id === p.id) && !$(`[data-jog="desfazer"][data-id="${p.id}"]`));

/* 8. outro aparelho marcado: este não aprova */
await JT.salvarCfg({aparelho:{id:'outro-aparelho', nome:'Celular', at:Date.now()}}); await w(150);
await vez('pj:' + idA, true);
p = await pede(A(), {tipo:'arma', ref:'aa'}, [[e1]]);
await mestre();
ok('8. outro aparelho marcado: o pedido espera aqui', ped(p.id).status === 'pendente' && !!$('.jog-c'), ped(p.id).status);
await JOGADA.recusar(p.id); await w(150);

/* 9. regra desmarcada: espera */
await JT.salvarCfg({aparelho:{id:JT.meuAparelho(), nome:'Computador', at:Date.now()}, regras:{arma:false, truque:true, esquivar:true, desengajar:true}}); await w(150);
p = await pede(A(), {tipo:'arma', ref:'aa'}, [[e1]]);
await mestre();
ok('9. "Ataque com arma" desmarcado: espera o mestre', ped(p.id).status === 'pendente', ped(p.id).status);
await JOGADA.recusar(p.id); await w(150);

/* 10. Aprovar tudo: nada passa sozinho */
await JT.salvarCfg({modo:'tudo', regras:{arma:true, truque:true, esquivar:true, desengajar:true}}); await w(150);
p = await pede(A(), {tipo:'arma', ref:'aa'}, [[e1]]);
await mestre();
ok('10. Aprovar tudo: espera o mestre, como antes', ped(p.id).status === 'pendente' && !JOGADA.autoLigado(), ped(p.id).status);
await JOGADA.recusar(p.id); await w(150);
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
