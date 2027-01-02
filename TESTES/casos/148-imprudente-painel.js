/* Pedidos de 28/12 no combate (tela: 390x844): Fúria e Ataque Imprudente no painel do alvo, segundo ataque explicado, tirar um só do combate, dados do
   dano em 3D depois do acerto e ataques do Homebrew no formato "Ataque Corpo a Corpo com Arma: +4 para atingir". */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste, P = o => JSON.parse(JSON.stringify(o));
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const limpo = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); S.charId = idA; render(true); await w(350); const v = $('[data-act="foco-sair"]'); if (v){ v.click(); await w(300); } };
const mestre = async () => { await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(350); };
const comDado = (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return fn(); } finally { crypto.getRandomValues = g0; } };
const ate = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms){ if (f()) return true; await w(40); } return !!f(); };
const limpaDz = () => { $$('.dz').forEach(x => x.remove()); DZ.el = null; DZ.fila.length = 0; };
let idA;
try {
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 30, H = 10; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += y >= 1 && y <= 8 && (x >= 1 && x <= 7 || x >= 9 && x <= 28) || x === 8 && y === 8 ? '1' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:7, h:8}, {x:9, y:1, w:20, h:8}], doors:[{x:8, y:8, o:'v', t:'normal'}], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]}); delete m.planta; delete m.chanfros; delete m.escombros;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; }); d.salas[1].encontro = {grupos:[{pt:'Esqueleto', en:'Skeleton', qtd:3}]}; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; delete d.andares; if (d.luz) d.luz.on = false; }
render(true); await w(300);
{ const g = document.querySelector('.cel-eng[aria-expanded="false"]'); if (g){ g.click(); await w(250); } } /* no celular o exemplo se salva pelo ⚙ */
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
{ const b = document.querySelector('.mesa.cel [data-cel="opcoes"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } $('[data-act="sessao"]').click(); await w(800);
{ const b = document.querySelector('.mesa.cel [data-cel="mapa"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } { abreGen(); const b = $('[data-act="luz-off"]'); if (b){ b.click(); await w(400); } }
const mid = MAS.ctx().mid; idA = S.chars.find(c => !isMasterId(c.ownerId) && c.classe !== 'druida').id; const A = () => S.chars.find(c => c.id === idA);
if (!TK.monstrosPv(mid).length){ { const b = document.querySelector('.mesa.cel [data-cel="sala"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } $('[data-act="sel"][data-i="1"]').click(); await w(250); $('[data-act="tok-enc"]').click(); await w(500); }
const E = TK.monstrosPv(mid).sort((a, b) => a.nome.localeCompare(b.nome)), e1 = 'mon:' + E[0].id;
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid]; if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()}; else if (D.mon[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y, vis:true}); else if (d === 'pub') D.mon[k.slice(4)] = {...P(s.mest[mid].mon[k.slice(4)]), x, y, vis:true, pv:undefined, max:undefined}; D.at = Date.now(); });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
await poe('pj:' + idA, 10, 2); await poe(e1, 11, 2); await poe('mon:' + E[1].id, 20, 2); await poe('mon:' + E[2].id, 28, 2);
const W_ = (id, nome, base, o) => ({id, nome, base, dado:'1d6', dano:'perfurante', dist:false, cat:'m', bonus:0, props:[], alc:'', ...o});
const LONGA = W_('el', 'Espada longa', 'espada_longa', {dado:'1d8', dano:'cortante', props:['versátil']}), CURTA = W_('ec', 'Espada curta', 'espada_curta', {props:['acuidade', 'leve']}), CURTA2 = {...CURTA, id:'e2', nome:'Espada curta 2'}, ARCO = W_('ac', 'Arco curto', 'arco_curto', {dist:true, props:['munição', 'duas mãos'], alc:'80/320'});
await store.saveCharacter({...P(A()), classe:'barbaro', nivel:3, subclasse:'', especie:'humano', armadura:'nenhuma', atributos:{FOR:16, DES:12, CON:14, INT:10, SAB:10, CAR:8}, armas:[LONGA, CURTA, CURTA2, ARCO], inventario:[{nome:'Flechas', qtd:40, obs:'', municao:true}], talentos:[], maestrias:[], magias:[]}); await w(200);
await changeEstado(A(), e => { e.dano = 0; e.recursos = {furia:0}; e.furia = {on:false}; }); await w(100);
ok('0a. fora de combate não dá para usar', !FURIA.podeImprud(A()).ok);
cmbIniciar(mid, [{charId:idA, nome:A().nome, bonus:0}], [{nome:'Esqueleto', en:'Skeleton', bonus:0, qtd:3, toks:E.map(x => x.id)}, {nome:'Goblin', bonus:0, qtd:2}], {}); await w(300);
registrarRolagem({charId:idA, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:20, nat:10, bonus:0, dados:[10]}, true); await w(200);
const vez = async (v, mesma) => { const d = P(CMB.docs[mid]); d.vez = v; d.rodada = (d.rodada || 1) + (mesma ? 0 : 1); cmbSalvar(mid, d); await w(200); };
await vez('pj:' + idA); await jogador();
const noMapa = async tid => { const t = TK.lista().find(x => x.tid === tid), cv = $('#mapa'), r = cv.getBoundingClientRect(), c = r.width / TK.tamMapa().w; cv.dispatchEvent(new PointerEvent('click', {clientX:r.left + (t.x + .5) * c, clientY:r.top + (t.y + .5) * c, bubbles:true, pointerType:'mouse'})); await w(250); };
const aba = async k => { const b = $(`[data-aco="aba"][data-k="${k}"]`); if (b) b.click(); await w(200); };
const op = re => $$('.aco-b').find(b => re.test(b.querySelector('b').textContent)), tx = re => op(re) ? limpo(op(re).innerHTML) : '';

/* Fúria e Ataque Imprudente no painel */
await noMapa(e1); await aba('acao');
ok('1a. as duas opções aparecem em Ações, liberadas', !!op(/Entrar em Fúria/) && !!op(/Ataque Imprudente/) && !/⛔/.test(tx(/Entrar em Fúria/) + tx(/Ataque Imprudente/)), tx(/Ataque Imprudente/));
op(/Entrar em Fúria/).click(); await w(400);
ok('1b. entra em Fúria sem sair do painel e sem pedido', FURIA.emFuria(A()) && !!$('.aco-p') && !JT.pendentes().length && !!op(/Fúria \(valendo\)/));
ok('2a. antes: ataque com Força sem vantagem', !rolAlvo(A(), {atk:'el'}).fm.length);
op(/Ataque Imprudente/).click(); await w(400);
ok('2b. Ataque Imprudente ligado, painel aberto, sem gastar ação', FURIA.imprudente(A()) && !!$('.aco-p') && !!op(/Imprudente \(valendo\)/));
ok('2c. vantagem com Força; o arco (Destreza) não', rolAlvo(A(), {atk:'el'}).fm[0] === 'vant' && !rolAlvo(A(), {atk:'ac'}).fm.length);
ok('2d. chip 💢 no personagem', EF.doAlvo('pj', idA).some(x => x.nome === 'Ataque Imprudente'));
{ const r = rolExec(A(), {atk:'el'}, {quieto:true}); ok('2e. rolagem direta: dois d20', r.modo === 'vant' && r.dados.length === 2 && r.imprud === true); }
op(/Ataque Imprudente/).click(); await w(300); ok('2f. antes de atacar dá para desistir', !FURIA.imprudente(A()));
await FURIA.usarImprud(A()); await w(200);

/* pedido, aprovação e o segundo ataque */
const ataca = async (ref) => { await jogador(); JT.J.q = null; JT.J.menu = {charId:idA, tid:e1, aba:'atk'}; JT.escolher({tipo:'arma', ref}); await w(200); if (JT.J.q) await JT.enviar(); await w(200); return JT.pendentes()[JT.pendentes().length - 1]; };
const p1 = await ataca('el'); limpaDz(); await mestre();
ok('3a. o cartão do mestre lembra o Ataque Imprudente', /Ataque Imprudente: vantagem/.test(limpo(($('.jog-c') || {innerHTML:''}).innerHTML)), limpo(($('.jog-c') || {innerHTML:''}).innerHTML).slice(0, 200));
limpaDz(); { const b = $('.jog-c [data-jog="aprovar"]') || $$('.jog-c button').find(x => /Aprovar/.test(x.textContent)); await comDado(18, () => b.click()); }
await w(500); const r1 = rolFeed().find(r => r.tipo === 'ataque' && r.charId === idA && r.alvo);
ok('3b. aprovado: rola com vantagem', !!p1 && r1 && r1.modo === 'vant' && r1.acertou === true, r1 && JSON.stringify([r1.modo, r1.dados, r1.acertou]));
await jogador(); await noMapa(e1);
ok('4a. segundo ataque com a espada curta: explica que as duas precisam ser Leves', /duas armas são Leves/.test(tx(/^Espada curta$/)), tx(/^Espada curta$/));
await aba('acao'); ok('4b. depois do ataque não dá mais para desistir, e a vantagem continua', FURIA.imprudente(A()) && !FURIA.podeImprud(A()).ok);
await vez(CMB.docs[mid].mons[0].id, true); ok('5a. no turno do monstro continua valendo', FURIA.imprudente(A()));
await vez('pj:' + idA); ok('5b. no próximo turno dele acaba', !FURIA.imprudente(A()));
await FURIA.usarImprud(A()); await w(150);
{ const S0 = JT.J; await ataca('ec'); await mestre(); const b = $$('.jog-c button').find(x => /Aprovar/.test(x.textContent)); if (b) comDado(18, () => b.click()); await w(500); await jogador(); await noMapa(e1);
  ok('6. duas armas Leves: o segundo ataque sai como ação bônus (sem Fúria no turno)', !/⛔/.test(tx(/^Espada curta 2$/)), tx(/^Espada curta 2$/)); void S0; }

/* monstro contra quem foi imprudente */
await mestre(); limpaDz(); $$('.jog-c').length;
const LN = 'Garras. Ataque Corpo a Corpo com Arma: +4 para atingir, alcance 1,5 m, um alvo. Acerto: 3 (1d4+1) de dano Cortante.';
comDado(10, () => DANO.rolarAtaqueMon('Skeleton', 'Tigre', LN)); await w(200); let rm = rolFeed().find(r => r.mon && r.tipo === 'ataque');
ok('7a. lê o ataque do Homebrew: +4, 1d4+1 cortante', DANO.temAtaque(LN) && rm && rm.bonus === 4 && rm.danoTipo === 'cortante' && rm.danoN > 0, rm && rm.extra);
const L = [['Raio. Ataque Mágico à Distância: +9, distância 36 m. Acerto: 23 (4d8+5) de dano de Energia.', 9], ['Cajado (1 ponto de ação). Ataque corpo a corpo: +6 para atingir, alcance 3 m. Acerto: 13 (2d8+4) de dano contundente mais 3 (1d6) de dano Gélido.', 6], ['Toque. Ataque Corpo a Corpo com Magia: +7 para atingir, alcance 3 m. Acerto: 14 (3d6+4) de dano Necrótico.', 7], ['Lança. Ataque de Magia à Distância: +7, alcance 36 m. Acerto: 15 (2d10+4) de dano Necrótico.', 7], ['Tridente. Ataque Corpo a Corpo ou à Distância: +10, alcance 1,5 m. Acerto: 19 (2d12+6) de dano Perfurante.', 10], ['Mordida. Jogada de Ataque Corpo a Corpo: +5, alcance 1,5 m. Acerto: 7 (1d8+3) de dano Perfurante.', 5]];
{ const ruim = L.filter(([l, b]) => { const a = DANO.lerAtaque(l); return !a || a.bonus !== b; }).map(x => x[0].slice(0, 40)); ok('7b. os outros formatos também', !ruim.length, ruim.join(' | ')); }
{ const nao = ['Multiataque. O tigre faz dois ataques de Garras.', 'Fortitude. Salvaguarda de Constituição CD 5 + o dano sofrido.', 'Sopro (Recarga 5–6). Salvaguarda de Destreza CD 12: 7 (2d6) de dano de Fogo.'].filter(l => DANO.temAtaque(l)); ok('7c. texto que não é ataque continua fora', !nao.length, nao.join('|')); }
await ate(() => $('.dz'), 1500);
ok('8a. ataque de monstro sem alvo: ainda sem os dados do dano', !!$('.dz') && !$('.dz-dano')); await w(1900); ok('8b. nem depois', !$('.dz-dano')); limpaDz();
{ const box = document.createElement('div'); box.id = 'cx'; box.innerHTML = `<button data-dn="abrir" data-id="${rm.id}">a</button>`; document.body.appendChild(box); if (!$(`.dn-painel [data-dn="vant"][data-id="${rm.id}"]`)) box.firstChild.click(); await w(300); box.remove(); }
const bv = $(`[data-dn="vant"][data-id="${rm.id}"]`);
ok('8c. o painel do dano avisa que o ataque tem vantagem', !!bv, limpo((($('.dn-painel') || {}).innerHTML || '')).slice(0, 200));
if (bv){ comDado(19, () => bv.click()); await w(300); rm = rolFeed().find(r => r.id === rm.id);
  ok('8d. segundo d20: fica o maior; 20 natural soma os dados do crítico', rm.dados.length === 2 && rm.nat === 20 && rm.modo === 'vant' && /crítico 1d4/.test(rm.extra) && !$(`[data-dn="vant"][data-id="${rm.id}"]`), rm.extra + ' total ' + rm.danoN); }

/* dados do dano em 3D */
const dd = (o) => dzDanoDe({tipo:'ataque', nat:12, danoN:9, extra:'dano 2d6 ×2 [3, 4, 1→3, 6]+3 = 17 cortante + 🔥 1d8 [5] = 5 fogo', ...o});
ok('9a. lê todos os dados do dano', JSON.stringify(dd({acertou:true}).d3) === '[{"f":6,"v":3},{"f":6,"v":4},{"f":6,"v":1},{"f":6,"v":6},{"f":8,"v":5}]', JSON.stringify(dd({acertou:true})));
ok('9b. errou, 1 natural ou monstro sem alvo: não mostra', !dd({acertou:false}) && !dd({nat:1}) && !dd({mon:'x'}) && !!dd({mon:'x', nat:20}));
MESA_DADO3D.mudar(true); limpaDz();
await comDado(15, () => rolExec(A(), {atk:'el'})); await ate(() => $('.dz'), 1500); ok('9c. primeiro só o d20, sem o dano no texto', !$('.dz-dano') && !!$('.dz canvas'));
await ate(() => $('.dz-dano canvas'), 3000); { const u = S.rolls[0]; ok('9d. depois os dados do dano, com o total', !!$('.dz-dano canvas') && $('.dz-dano .dz-num').textContent === String(u.danoN), $('.dz-dano') && $('.dz-dano').textContent.trim()); }
{ const r = $('.dz-cx') && $('.dz-cx').getBoundingClientRect(); ok('9e. cabe na tela do celular', r && r.top >= 0 && r.bottom <= innerHeight, r && Math.round(r.top) + '–' + Math.round(r.bottom) + ' de ' + innerHeight); }
ok('9f. some sozinho', await ate(() => !$('.dz'), 6000)); limpaDz();

/* tirar um só do combate */
await mestre(); const G = () => rolArr(CMB.docs[mid].mons).filter(m => !m.fora), esq = () => G().find(m => /^Esqueleto/.test(m.nome) && m.toks), gob = () => G().find(m => m.nome === 'Goblin');
const n0 = esq().qtd, alvo = $$(`[data-act="cmb-tirar-um"][data-id="${esq().id}"]`);
ok('10a. cada monstro do grupo tem o seu "Tirar"', alvo.length === n0 && n0 >= 2, alvo.length + ' de ' + n0);
{ const k = alvo[0].dataset.tok; alvo[0].click(); await w(300); ok('10b. sai só ele; o token fica no mapa', esq().qtd === n0 - 1 && !esq().toks.includes(k) && TK.monstrosPv(mid).some(t => t.id === k)); }
{ const b = $(`[data-act="cmb-tirar-um"][data-id="${gob().id}"]`); b.click(); await w(300); ok('10c. grupo sem token: −1', gob().qtd === 1); }
$(`[data-act="cmb-tirar"][data-id="${gob().id}"]`).click(); await w(300); ok('10d. tirar a linha inteira', !gob());
$(`[data-act="cmb-tirar"][data-id="pj:${idA}"]`).click(); await w(300); ok('10e. tirar o personagem, na vez dele: a vez passa', !CMB.docs[mid].pjs.length && CMB.docs[mid].vez !== 'pj:' + idA && !!CMB.docs[mid].ativo);
{ const s = document.createElement('select'); s.dataset.cmbAddPj = mid; s.innerHTML = `<option value="${idA}" selected>x</option>`; document.body.appendChild(s); s.dispatchEvent(new Event('change', {bubbles:true})); await w(300); s.remove(); ok('10f. dá para pôr de volta', CMB.docs[mid].pjs.length === 1); }
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
