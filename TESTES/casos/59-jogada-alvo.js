/* Jogada com alvo (tela: 390x844): alcance, escolha do alvo pelo mapa e pela lista, pedido ao mestre, aprovar/recusar, acerto pela CA, dano no alvo certo.
   Mapa feito à mão: sala A (x 1–7) e sala B (x 9–28), parede em x=8 com uma porta em (8,8). Esqueletos: CA 14. */
/* o gerador e a iluminação ficam recolhidos durante a sessão de hoje: abre antes de usar os botões da luz */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste;
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const toast_ = () => ($('#toast') || {}).textContent || '', limpo = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); };
const mestre = async () => { await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(350); };
const clica = async (s, ms = 250) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const P = o => JSON.parse(JSON.stringify(o));
try {
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 30, H = 10; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += y >= 1 && y <= 8 && (x >= 1 && x <= 7 || x >= 9 && x <= 28) || x === 8 && y === 8 ? '1' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:7, h:8}, {x:9, y:1, w:20, h:8}], doors:[{x:8, y:8, o:'v', t:'normal'}], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]}); delete m.planta; delete m.chanfros; delete m.escombros;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; }); d.salas[1].encontro = {grupos:[{pt:'Esqueleto', en:'Skeleton', qtd:3}]}; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; delete d.andares; if (d.luz) d.luz.on = false; }
render(true); await w(300);
{ const g = document.querySelector('.cel-eng[aria-expanded="false"]'); if (g){ g.click(); await w(250); } } /* no celular o exemplo se salva pelo ⚙ */
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
{ const b = document.querySelector('.mesa.cel [data-cel="opcoes"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } await clica('[data-act="sessao"]', 800);
{ const b = document.querySelector('.mesa.cel [data-cel="mapa"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } { const b = (abreGen(), $('[data-act="luz-off"]')); if (b){ b.click(); await w(400); } }
const mid = MAS.ctx().mid, js = S.chars.filter(c => !isMasterId(c.ownerId)), idA = js.find(c => c.classe !== 'druida').id, idB = js.find(c => c.id !== idA).id, A = () => S.chars.find(c => c.id === idA), B = () => S.chars.find(c => c.id === idB);
if (!TK.monstrosPv(mid).length){ { const b = document.querySelector('.mesa.cel [data-cel="sala"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } await clica('[data-act="sel"][data-i="1"]'); await clica('[data-act="tok-enc"]', 500); }
const E = TK.monstrosPv(mid).sort((a, b) => a.nome.localeCompare(b.nome));
ok('0. três esqueletos e os dois personagens no mapa', E.length === 3 && TK.lista().filter(t => t.pj).length === 2, E.map(x => x.nome).join());
if (E.length < 3) return R;
/* posições gravadas direto pelo canal do mestre (arrastar já é testado no caso 57) */
const est0 = P(JSON.parse(localStorage.getItem('mesa-tokens-demo')));
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid]; if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()}; else if (D.mon[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y, vis:true}); else if (d === 'pub') D.mon[k.slice(4)] = {...P(s.mest[mid].mon[k.slice(4)]), x, y, vis:true, pv:undefined, max:undefined}; D.at = Date.now(); });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
const [e1, e2, e3] = E.map(x => 'mon:' + x.id);
await poe('pj:' + idA, 10, 2); await poe('pj:' + idB, 10, 7); await poe(e1, 11, 2); await poe(e2, 20, 2); await poe(e3, 28, 2);
const W_ = (id, nome, base, o) => ({id, nome, base, dado:'1d6', dano:'perfurante', dist:false, cat:'s', bonus:0, props:[], alc:'', ...o});
const armas = [W_('aa', 'Adaga', 'adaga', {dado:'1d4', props:['acuidade', 'leve', 'arremesso'], alc:'20/60'}), W_('ac', 'Arco curto', 'arco_curto', {dist:true, props:['munição', 'duas mãos'], alc:'80/320'}), W_('al', 'Alabarda', 'custom', {prof:true, dado:'1d10', dano:'cortante', props:['alcance'], alc:''})];
await store.saveCharacter({...P(A()), inventario:[...(A().inventario || []).filter(i => String(i.nome).toLowerCase() !== 'flechas'), {nome:'Flechas', qtd:40, obs:'', municao:true}] /* o arco gasta flechas (caso 126) */, armas, talentos:[], maestrias:[]}); await store.saveCharacter({...P(B()), talentos:[], magias:[{nome:'Raio de Fogo', circ:0, extra:true}, {nome:'Raio Ardente', circ:2, prep:true}, {nome:'Curar Ferimentos', circ:1, prep:true}, {nome:'Bola de Fogo', circ:3, prep:true}, {nome:'Mísseis Mágicos', circ:1, prep:true}], nivel:5}); await w(200);
await changeEstado(B(), e => { e.espacos = []; e.dano = 10; }); await w(100);

/* item 7: o texto do alcance */
const at = id => derive(A()).ataques.find(x => x.id === id);
ok('1. alcance na linha das armas', JOGADA.alcTxt(at('aa')) === 'corpo a corpo 1,5 m · arremesso 6/18 m' && JOGADA.alcTxt(at('ac')) === 'alcance 24/96 m' && JOGADA.alcTxt(at('al')) === 'corpo a corpo 3 m', ['aa', 'ac', 'al'].map(x => JOGADA.alcTxt(at(x))).join(' | '));

/* jogador escolhe */
await jogador(); S.charId = idA;
const inicia = async (c, o) => { JT.J.q = null; S.charId = c.id; JOGADA.iniciar(c, o); await w(250); };
const li = tid => { const b = $(`.jog-t[data-tid="${tid}"]`); return b ? b.closest('li') : null; }, tx = tid => li(tid) ? li(tid).textContent.replace(/\s+/g, ' ') : '';
const n0 = rolFeed().length;
ok('2. a ficha do jogador diz "Atacar"', /Atacar/.test(attackPanel(A(), derive(A()))));
S.charId = idA; { const b = document.createElement('div'); b.className = 'mas-ficha'; b.dataset.ficha = idA; b.innerHTML = '<button data-act="atk" data-id="aa">x</button>'; $('#app').appendChild(b); b.firstChild.click(); await w(300); }
ok('3. tocar em Atacar abre a escolha e não rola nada', !!$('.jog-p') && rolFeed().length === n0, limpo($('.jog-p') ? $('.jog-p').innerHTML : '').slice(0, 90));
ok('4. adaga: o do lado dá, o de 15 m está fora de alcance', /1,5 m/.test(tx(e1)) && !/fora de alcance/.test(tx(e1)) && /15 m/.test(tx(e2)) && /fora de alcance/.test(tx(e2)), tx(e2));
li(e2).querySelector('button').click(); await w(200); ok('5. fora de alcance não é escolhido, e oferece arremessar', !JT.J.q.sel[e2] && /arremessar/i.test(toast_()), toast_());
li(e2).querySelector('[data-k="arremesso"]').click(); await w(250);
ok('6. arremessando: 15 m é alcance longo; com inimigo ao lado, dois lembretes', !/fora de/.test(tx(e2)) && /Alcance longo/.test(tx(e2)) && /Inimigo a 1,5 m/.test(tx(e2)) && /fora de alcance \(até 18 m\)/.test(tx(e3)), tx(e2));
{ const pn = $('.jog-p').getBoundingClientRect(), mp = $('#mapa').parentElement.getBoundingClientRect(); ok('7. no celular o mapa continua visível acima da lista', pn.right <= innerWidth && mp.top >= -2 && pn.top - mp.top > 200 && pn.bottom <= innerHeight, Math.round(mp.top) + '–' + Math.round(pn.top)); }
/* toque no mapa */
{ const v = $('[data-act="foco-sair"]'); if (v){ v.click(); await w(400); } }
const noMapa = async tid => { const t = TK.lista().find(x => x.tid === tid), cv = $('#mapa'), r = cv.getBoundingClientRect(), c = r.width / TK.tamMapa().w; cv.dispatchEvent(new PointerEvent('click', {clientX:r.left + (t.x + .5) * c, clientY:r.top + (t.y + .5) * c, bubbles:true, pointerType:'mouse'})); await w(250); };
await inicia(A(), {tipo:'arma', ref:'aa'}); await noMapa(e1);
ok('8. tocar no token do mapa escolhe o alvo, sem selecionar o token', JT.J.q && JT.J.q.sel[e1] === 1 && !$('.tok-sel'), JSON.stringify(JT.J.q && JT.J.q.sel));
await clica('[data-jog="enviar"]');
ok('9. o pedido sai, nada rola, e o jogador vê "Esperando o mestre"', !$('.jog-p') && JT.pendentes().length === 1 && rolFeed().length === n0 && /Esperando o mestre: Adaga em Esqueleto/.test($('#app').textContent), JSON.stringify(JT.pendentes().map(p => p.rot)));
abrirFicha(idA); await w(250); ok('10. e também no "O que fazer agora"', !!$('.agora li[data-k="jogada"]')); await clica('.agora [data-jog="cancelar"]');
ok('11. cancelar tira o pedido', JT.pendentes().length === 0);

/* arco: longo e normal */
await jogador(); await poe(e1, 15, 7);
await inicia(A(), {tipo:'arma', ref:'ac'}); ok('12. arco a 15 m: normal, sem lembrete', !/Alcance longo|Inimigo/.test(tx(e2)), tx(e2));
ok('13. arco a 27 m: desvantagem por alcance longo', /27 m/.test(tx(e3)) && /Alcance longo/.test(tx(e3)), tx(e3));
await poe('pj:' + idA, 6, 2); await inicia(A(), {tipo:'arma', ref:'ac'});
ok('14. com a parede no meio: o alvo sai da lista e fica com véu no mapa', !li(e2) && !li('pj:' + idB) && JOGADA.marcas().fora.has(e2), $$('.jog-t').map(b => b.dataset.tid).join());
JT.tocar(e2, 0); await w(150); ok('14b. tocar nele no mapa explica o motivo e não escolhe', !JT.J.q.sel[e2] && /linha de visão/.test(toast_()), toast_());
await poe('pj:' + idA, 10, 2); await inicia(A(), {tipo:'arma', ref:'ac'}); ok('14c. quem está à vista continua na lista', !!li(e2) && !!li(e1));
await inicia(A(), {tipo:'arma', ref:'ac'}); li(e3).querySelector('button').click(); await w(150); await clica('[data-jog="enviar"]');

/* mestre recebe */
await mestre();
const card = () => $('.jog-c'), ct = () => card() ? limpo(card().innerHTML) : '';
ok('15. o mestre vê o pedido com alvo, distância e desvantagem sugerida', /Arco curto/.test(ct()) && /a 27 m/.test(ct()) && /Alcance longo/.test(ct()) && /Sugerida: desvantagem/.test(ct()), ct().slice(0, 160));
entrarAba('inicio'); render(true); await w(250); ok('16. em qualquer aba, inclusive no Início', !!card());
await clica('[data-jog="rec"]'); { const i = $('[data-jogmt]'); i.value = 'Ele está atrás de um pilar'; i.dispatchEvent(new Event('input', {bubbles:true})); } render(true); await w(100);
ok('17. o motivo digitado não se perde quando a tela atualiza', $('[data-jogmt]') && $('[data-jogmt]').value === 'Ele está atrás de um pilar');
await clica('[data-jog="recusar"]'); ok('18. recusado: nada rolou', JT.pendentes().length === 0 && rolFeed().length === n0);
await jogador(); ok('19. o jogador vê o motivo', /O mestre recusou: Arco curto.*Motivo: Ele está atrás de um pilar/.test($('#app').textContent)); await clica('[data-jog="visto"]'); ok('20. "Entendi" some com o aviso', !/O mestre recusou/.test($('#app').textContent));

/* aceite: ataque aprovado, acerto pela CA e dano no alvo certo */
let acertou = null, errou = null;
for (let i = 0; i < 30 && !(acertou && errou); i++){
  await papel('Jogador'); await inicia(A(), {tipo:'arma', ref:'ac'}); if (!JT.cena(A()).L.length){ await jogador(); await inicia(A(), {tipo:'arma', ref:'ac'}); } JT.tocar(e2, 0); await JT.enviar(false);
  await papel('Mestre'); const p = JT.pendentes()[0]; const rs = await JOGADA.aprovar(p.id); const r = rs && rs[0]; if (!r) break; if (r.acertou) acertou = r; else if (r.nat !== 1) errou = r; }
/* cobertura no mapa (regra de 26/12): se houver algo no caminho, a CA sobe (r.alvo.cob) */
const caE = r => 14 + ((r && r.alvo && r.alvo.cob) || 0);
ok('21. acerto e erro contra a CA 14 (mais a cobertura, se houver)', acertou && errou && (acertou.nat === 20 || acertou.total >= caE(acertou)) && errou.total < caE(errou) && acertou.alvo.tid === e2, acertou && errou && acertou.total + ' / ' + errou.total + ' contra CA ' + caE(errou));
ok('22. quem errou não tem dano', errou && !errou.danoN && !errou.extra && /errou Esqueleto/.test(limpo(rolLinha(errou))), errou && limpo(rolLinha(errou)));
ok('23. a rolagem é do personagem e vai com o dado e o som do jogador', acertou && acertou.charId === idA && acertou.para === A().ownerId);
await jogador(); ok('24. a CA não aparece para o jogador', !/CA 14/.test(limpo(rolLinha(acertou))) && !JSON.stringify(acertou).includes('"ca"')); await mestre();
JT.J.res = [acertou.id]; render(true); await w(200);
const pv = k => TK.monstrosPv(mid).find(x => 'mon:' + x.id === k).pv, p0 = pv(e2), bt = $('.jog-r [data-dn="aplicar"]');
ok('25. "Aplicar" já vem com o alvo', !!bt && /em Esqueleto/.test(bt.textContent) && bt.dataset.t === e2.slice(4), bt && bt.textContent);
const dn = bt ? +bt.textContent.match(/−(\d+)/)[1] : 0; if (bt) bt.click(); await w(250); ok('26. e o PV dele cai', pv(e2) === Math.max(0, p0 - dn), p0 + ' → ' + pv(e2));

/* o mestre troca o alvo e o modo */
const pede = async (c, o, alvos, sem) => { await jogador(); await inicia(c, o); for (const [t, n] of alvos) for (let i = 0; i < (n || 1); i++) JT.tocar(t, n ? 1 : 0); await w(80); await JT.enviar(sem); await mestre(); return JT.pendentes()[JT.pendentes().length - 1]; };
let p = await pede(A(), {tipo:'arma', ref:'ac'}, [[e2]]);
{ const s = $('[data-jogal]'); s.value = e1; s.dispatchEvent(new Event('change', {bubbles:true})); await w(150); const m = $('[data-jogmo]'); m.value = 'vant'; m.dispatchEvent(new Event('change', {bubbles:true})); }
let rs = await JOGADA.aprovar(p.id); ok('27. o mestre troca o alvo e dá vantagem', rs && rs[0].alvo.tid === e1 && rs[0].modo === 'vant' && rs[0].dados.length === 2);
p = await pede(A(), {tipo:'arma', ref:'ac'}, [], true); ok('28. pedido sem alvo: o mestre vê "sem alvo"', p && !p.alvos.length && /sem alvo/.test(ct())); rs = await JOGADA.aprovar(p.id); ok('29. e rola como antes, sem dizer se acertou', rs && rs[0].acertou == null && rs[0].danoN > 0);

/* magias */
const esp = () => (est(B()).espacos || []).map(x => x || 0);
p = await pede(B(), {tipo:'magia', ref:'Raio Ardente', slot:'2', gastar:true}, [[e1, 2], [e2, 1]]);
ok('30. Raio Ardente: três raios divididos; o espaço ainda não foi gasto', p && p.alvos.map(a => a.n).join() === '2,1' && !(esp()[1]), JSON.stringify(p && p.alvos.map(a => a.nome + a.n)));
rs = await JOGADA.aprovar(p.id); ok('31. aprovado: três ataques nos alvos certos e 1 espaço de 2º gasto', rs && rs.map(r => r.alvo.tid).join() === [e1, e1, e2].join() && esp()[1] === 1, esp().join());
p = await pede(B(), {tipo:'magia', ref:'Mísseis Mágicos', slot:'1', gastar:true}, [[e1, 1], [e2, 2]]); rs = await JOGADA.aprovar(p.id);
ok('32. Mísseis Mágicos: um dano por alvo, sempre acerta', rs && rs.length === 2 && rs[0].dados.length === 1 && rs[1].dados.length === 2 && rs[1].alvo.tid === e2 && rs.every(r => r.danoN > 0));
p = await pede(B(), {tipo:'magia', ref:'Curar Ferimentos', slot:'1', gastar:true}, [['pj:' + idB]]); rs = await JOGADA.aprovar(p.id); render(true); await w(150);
{ const d0 = est(B()).dano, b = $('.jog-r [data-act="conj-curar"]'); ok('33. cura: o botão já vem com quem recebe', !!b && b.textContent.includes(B().nome), b && b.textContent); await MESA_CJ.curar(rs[0].id); await w(150); ok('34. e recupera os PV', est(B()).dano === Math.max(0, d0 - rs[0].total), d0 + ' → ' + est(B()).dano); }
cmbIniciar(mid, [{charId:idA, nome:A().nome, bonus:0}, {charId:idB, nome:B().nome, bonus:0}], [], {}); await w(200);
p = await pede(B(), {tipo:'magia', ref:'Bola de Fogo', slot:'3', gastar:true}, [[e1], [e3]]); rs = await JOGADA.aprovar(p.id); await w(200);
{ const s = DANO.teste.D.area[mid] || {sel:{}}; ok('35. Bola de Fogo abre o Efeito em área com os alvos marcados', rs && Object.keys(s.sel).filter(x => s.sel[x]).sort().join() === [e1, e3].sort().join() && s.fixo && s.ab === 'DES', JSON.stringify(s.sel)); }
p = await pede(B(), {tipo:'magia', ref:'Bola de Fogo', slot:'3', gastar:true}, [[e1]]); await changeEstado(B(), e => { e.espacos = [4, 3, 2]; }); rs = await JOGADA.aprovar(p.id);
ok('36. sem o espaço na hora de aprovar: não rola e o pedido fica', !rs && JT.pendentes().length === 1, toast_()); await JOGADA.recusar(p.id);

/* condições do alvo, turno e preferência */
EF.aplicar({tipo:'condicao', k:'atordoado'}, [{tipo:'mon', id:e1.slice(4), nome:'Esqueleto', mid}]); await w(100);
[[idA, 20], [idB, 10]].forEach(([c, t]) => registrarRolagem({charId:c, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true));
const vez = async v => { const d = P(CMB.docs[mid]); d.vez = v; cmbSalvar(mid, d); await w(100); };
await vez('pj:' + idB); p = await pede(A(), {tipo:'arma', ref:'ac'}, [[e1]]);
ok('37. alvo Atordoado: vantagem sugerida; e avisa que é fora da vez', p.alvos[0].sug === 'vant' && /Atordoado/.test(ct()) && /fora da vez/.test(ct()), ct().slice(0, 200));
await vez('pj:' + idA); render(true); await w(100); ok('38. o turno mudou: o pedido fica marcado', /turno que já passou/.test(ct())); await JOGADA.recusar(p.id);
ok('39. opção na aba de aprovações, ligada por padrão', /Aprovação das jogadas/.test(aprovModoHtml()) && JOGADA.ligada());
JT.ligar(false); await jogador(); S.charId = idA; const n1 = rolFeed().length; S.rolEsc = null; const abriu = JOGADA.iniciar(A(), {tipo:'arma', ref:'ac'}); ok('40. desligada: rola na hora, como antes', !abriu && !JOGADA.usa(A()) && /Rolar/.test(attackPanel(A(), derive(A())))); JT.ligar(true);
render(true); await w(200); ok('41. nada passa da largura no celular', document.documentElement.scrollWidth <= innerWidth + 1, document.documentElement.scrollWidth);
await inicia(B(), {tipo:'magia', ref:'Raio Ardente', slot:'2', gastar:false, circLivre:2}); JT.tocar(e2, 1); JT.tocar(e2, 1); await w(300);
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
