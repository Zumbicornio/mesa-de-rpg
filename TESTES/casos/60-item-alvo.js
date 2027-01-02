/* "⚡ Usar" de item do Homebrew com alvo (tela: 390x844): campo de alcance no Homebrew, escolha do alvo, pedido ao mestre,
   uso gasto só ao aprovar, acerto pela CA, resistência abrindo o Efeito em área com os alvos, aprovação desligada.
   Mesmo mapa do caso 59: sala A (x 1–7) e sala B (x 9–28), porta em (8,8). Esqueletos: CA 14. */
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
const mudar = (sel, v, ev = 'input') => { const el = $(sel); if (!el) return false; if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new Event(ev, {bubbles:true})); return true; };
const P = o => JSON.parse(JSON.stringify(o));
try {
/* 1. Homebrew: o campo de alcance */
MESA_API.irAba('homebrew'); await w(300);
await clica('[data-act="hb-editar"][data-id="i-pocao-cd34"]', 400);
mudar('[data-hbc="rev.acao.on"]', true, 'change'); await w(200);
ok('1a. o quadro da ação tem o campo de alcance', !!$('[data-hbf="acao.alc"]'));
mudar('[data-hbf="linhasTxt"]', 'Raio verde. +5 para acertar, alcance de 60 pés, 2d6 de dano de fogo.'); await w(100); render(true); await w(200);
await clica('[data-act="hb-acao-texto"]', 300);
ok('1b. "Preencher pelo texto" converte 60 pés em 18 m', ($('[data-hbf="acao.alc"]') || {}).value === '18', ($('[data-hbf="acao.alc"]') || {}).value);
mudar('[data-hbf="acao.alc"]', 'longe'); await clica('[data-act="hb-salvar"]', 600);
ok('1c. alcance inválido não salva', /alcance em metros/i.test(document.body.innerText));
mudar('[data-hbf="acao.alc"]', '4,5 m'); await clica('[data-act="hb-salvar"]', 1200);
{ const doc = JSON.parse(localStorage.getItem('mesa-homebrew-demo') || '{}')['i-pocao-cd34'] || {}; ok('1d. salvo em metros', doc.acao && doc.acao.alc === 4.5, JSON.stringify(doc.acao)); }

/* itens de teste: varinha (ataque, 18 m, 2 usos), granada (resistência, 9 m, sem limite de usos), bastão (ataque, sem alcance) */
const L0 = JSON.parse(localStorage.getItem('mesa-homebrew-demo')); Object.keys(L0).forEach(k => { L0[k] = {...L0[k], id:k}; });
const it = (id, nome, acao, usos) => ({id, tipo:'item', nome, raridade:'rara', linhas:['x'], usos, tesouro:false, fonte:{nome:'x'}, acao});
MAS.hb.aplicar({...L0, 'i-var':it('i-var', 'Varinha Alvo', {tipo:'ataque', rot:'Raio', bonus:7, dano:'2d6', dt:'radiante', alc:18}, 2),
  'i-gra':it('i-gra', 'Granada Alvo', {tipo:'res', rot:'Estouro', ab:'DES', cd:14, dano:'3d6', dt:'fogo', metade:true, alc:9}, 0),
  'i-bas':it('i-bas', 'Bastão Alvo', {tipo:'ataque', rot:'Golpe', bonus:4, dano:'1d8', dt:'trovejante'}, 0)}); await w(200);
ok('1e. o catálogo da ficha leva o alcance', HB_ITEMF['Varinha Alvo'] && HB_ITEMF['Varinha Alvo'].acao.alc === 18);

/* mapa (como o caso 59) */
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
const mid = MAS.ctx().mid, js = S.chars.filter(c => !isMasterId(c.ownerId)), idA = js[0].id, idB = js[1].id, A = () => S.chars.find(c => c.id === idA);
if (!TK.monstrosPv(mid).length){ { const b = document.querySelector('.mesa.cel [data-cel="sala"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } await clica('[data-act="sel"][data-i="1"]'); await clica('[data-act="tok-enc"]', 500); }
const E = TK.monstrosPv(mid).sort((a, b) => a.nome.localeCompare(b.nome));
ok('2. três esqueletos no mapa', E.length === 3, E.map(x => x.nome).join());
if (E.length < 3) return R;
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid]; if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()}; else if (D.mon[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y, vis:true}); else if (d === 'pub') D.mon[k.slice(4)] = {...P(s.mest[mid].mon[k.slice(4)]), x, y, vis:true, pv:undefined, max:undefined}; D.at = Date.now(); });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
const [e1, e2, e3] = E.map(x => 'mon:' + x.id);
await poe('pj:' + idA, 10, 2); await poe('pj:' + idB, 10, 7); await poe(e1, 11, 2); await poe(e2, 20, 2); await poe(e3, 28, 2);
const inv = (nome, hb, usos) => ({nome, qtd:1, obs:'', hb, magico:{desc:'x', bonus:[], usos}});
await store.saveCharacter({...P(A()), talentos:[], inventario:[inv('Varinha Alvo', 'i-var', 2), inv('Granada Alvo', 'i-gra', 0), inv('Bastão Alvo', 'i-bas', 0)]}); await w(200);
const kOf = n => ammoKey(A().inventario.find(i => i.nome === n)), kV = kOf('Varinha Alvo'), kG = kOf('Granada Alvo'), kB = kOf('Bastão Alvo');
const usos = () => +(est(A()).itemUsos || {})[kV] || 0;

/* jogador */
await jogador(); S.charId = idA;
ok('3. a ficha mostra o alcance ao lado do Usar', /alcance 18 m/.test(limpo(magicPanel(A()))) && /alcance 9 m/.test(limpo(magicPanel(A()))));
const usar = async k => { JT.J.q = null; S.charId = idA; const b = document.createElement('div'); b.className = 'mas-ficha'; b.dataset.ficha = idA; b.innerHTML = `<button data-act="item-acao" data-k="${k}">x</button>`; $('#app').appendChild(b); b.firstChild.click(); await w(300); b.remove(); };
const li = tid => { const b = $(`.jog-t[data-tid="${tid}"]`); return b ? b.closest('li') : null; }, tx = tid => li(tid) ? li(tid).textContent.replace(/\s+/g, ' ') : '';
const n0 = rolFeed().length;
await usar(kV);
ok('4. tocar em Usar abre a escolha do alvo; nada rola e nenhum uso é gasto', !!$('.jog-p') && rolFeed().length === n0 && usos() === 0, limpo($('.jog-p') ? $('.jog-p').innerHTML : '').slice(0, 100));
ok('5. o quadro diz o alcance e os usos', $('.jog-p') && /Alcance 18 m/.test($('.jog-p').textContent) && /2 de 2 usos hoje/.test($('.jog-p').textContent));
ok('6. 15 m dá (com o inimigo ao lado: desvantagem); 27 m fica fora de alcance', /15 m/.test(tx(e2)) && !/fora de alcance/.test(tx(e2)) && /Inimigo a 1,5 m/.test(tx(e2)) && /fora de alcance \(até 18 m\)/.test(tx(e3)), tx(e2) + ' | ' + tx(e3));
li(e3).querySelector('button').click(); await w(200); ok('7. fora de alcance não é escolhido', !JT.J.q.sel[e3]);
JT.tocar(e2, 0); await clica('[data-jog="enviar"]');
let p = JT.pendentes()[0];
ok('8. o pedido sai como item, sem gastar uso', p && p.tipo === 'item' && p.ref === kV && p.alvos[0].tid === e2 && p.alvos[0].sug === 'desv' && usos() === 0 && rolFeed().length === n0, JSON.stringify(p && {rot:p.rot, sug:p.alvos[0].sug}));
ok('9. o jogador vê "Esperando o mestre"', /Esperando o mestre: Varinha Alvo: Raio em Esqueleto/.test($('#app').textContent));

/* mestre: recusa (nada gasto) e depois aprova */
await mestre();
const card = () => $('.jog-c'), ct = () => card() ? limpo(card().innerHTML) : '';
ok('10. o mestre vê o pedido do item, com o alvo e a distância', /Varinha Alvo: Raio/.test(ct()) && /a 15 m/.test(ct()) && /Sugerida: desvantagem/.test(ct()) && !!$('[data-jogal]'), ct().slice(0, 160));
await JOGADA.recusar(p.id); ok('11. recusado: nenhum uso gasto', usos() === 0 && rolFeed().length === n0);
const pede = async (k, alvos, sem) => { await jogador(); await usar(k); for (const t of alvos) JT.tocar(t, 0); await w(80); await JT.enviar(sem); await mestre(); return JT.pendentes()[JT.pendentes().length - 1]; };
let acertou = null, errou = null;
for (let i = 0; i < 30 && !(acertou && errou); i++){
  await changeEstado(A(), e => { e.itemUsos = {...(e.itemUsos || {}), [kV]:0}; }); await w(60);
  p = await pede(kV, [e2]); const rs = await JOGADA.aprovar(p.id), r = rs && rs[0]; if (!r) break;
  if (i === 0) ok('12. aprovado: rola o ataque do item no alvo e gasta 1 uso', r.tipo === 'ataque' && r.bonus === 7 && r.alvo.tid === e2 && r.para === A().ownerId && usos() === 1 && r.modo === 'desv', usos() + ' · ' + r.modo);
  if (r.acertou) acertou = r; else if (r.nat !== 1) errou = r; }
/* o alvo está atrás do outro esqueleto: meia cobertura (+2 na CA, regra de 26/12) */
const caE = r => 14 + ((r && r.alvo && r.alvo.cob) || 0);
ok('13. acerto e erro pela CA 14 (+2 de meia cobertura: outro esqueleto no caminho); quem errou não tem dano', acertou && errou && (acertou.nat === 20 || acertou.total >= caE(acertou)) && acertou.danoN > 0 && errou.total < caE(errou) && !errou.danoN && caE(errou) === 16, acertou && errou && acertou.total + ' / ' + errou.total + ' contra CA ' + caE(errou));
JT.J.res = [acertou.id]; render(true); await w(200);
{ const bt = $('.jog-r [data-dn="aplicar"]'); ok('14. "Aplicar" já vem com o alvo', !!bt && /em Esqueleto/.test(bt.textContent) && bt.dataset.t === e2.slice(4), bt && bt.textContent); }

/* sem usos */
await changeEstado(A(), e => { e.itemUsos = {...(e.itemUsos || {}), [kV]:2}; }); await w(100);
await jogador(); await usar(kV); ok('15. sem usos hoje: avisa e não abre a escolha', !$('.jog-p') && !JT.J.q && /Sem usos hoje/.test(toast_()), toast_());
await changeEstado(A(), e => { e.itemUsos = {...(e.itemUsos || {}), [kV]:1}; }); await w(100);
p = await pede(kV, [e2]); await changeEstado(A(), e => { e.itemUsos = {...(e.itemUsos || {}), [kV]:2}; }); await w(100);
{ const rs = await JOGADA.aprovar(p.id); ok('16. o último uso foi gasto antes de aprovar: não rola e o pedido fica', !rs && JT.pendentes().some(x => x.id === p.id), toast_()); await JOGADA.recusar(p.id); }

/* resistência: vários alvos e o Efeito em área */
cmbIniciar(mid, [{charId:idA, nome:A().nome, bonus:0}], [], {}); await w(200);
await jogador(); await usar(kG);
ok('17. granada (9 m): 27 m só avisa, sem travar', /além do alcance de 9 m/.test(tx(e3)) && !/fora de alcance/.test(tx(e3)) && !/Inimigo a 1,5 m/.test(tx(e1)), tx(e3));
JT.tocar(e1, 0); JT.tocar(e2, 0); await w(80); await JT.enviar(false); await mestre();
p = JT.pendentes()[JT.pendentes().length - 1];
ok('18. o mestre vê os alvos da área (sem trocar um por um)', p && p.alvos.length === 2 && !p.atk && /em Esqueleto/.test(ct()) && !$('[data-jogal]') && !$('[data-jogmo]'), ct().slice(0, 160));
{ const rs = await JOGADA.aprovar(p.id), r = rs && rs[0]; await w(200); const s = DANO.teste.D.area[mid] || {sel:{}};
  ok('19. aprovado: rola o dano e abre o Efeito em área com os alvos marcados', r && r.area && r.area.cd === 14 && Object.keys(s.sel).filter(x => s.sel[x]).sort().join() === [e1, e2].sort().join() && s.fixo && s.fixo.total === r.area.dano.total, JSON.stringify(s.sel)); }
cmbMexer(mid, d => { d.ativo = false; }); await w(100);

/* sem alcance cadastrado: ninguém fica fora */
await jogador(); await usar(kB);
ok('20. item sem alcance: todos os alvos dão, e o quadro não fala de alcance', $('.jog-p') && [e1, e2, e3].every(t => li(t) && !/fora de alcance/.test(tx(t))) && !/Alcance/.test($('.jog-p').querySelector('.small').textContent), tx(e3));
JT.J.q = null; render(true);

/* aprovação desligada: rola na hora, como antes */
JT.ligar(false); await jogador(); { const n1 = rolFeed().length; await usar(kG); ok('21. desligada: Usar rola na hora', !$('.jog-p') && rolFeed().length === n1 + 1 && rolFeed()[0].area); } JT.ligar(true);
render(true); await w(200); ok('22. nada passa da largura no celular', document.documentElement.scrollWidth <= innerWidth + 1, document.documentElement.scrollWidth);
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
localStorage.removeItem('mesa-problemas');
return R;
