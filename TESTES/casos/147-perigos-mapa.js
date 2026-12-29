/* Perigos no mapa (pedido de 28/12): como as armadilhas, ocupam quadrados. Escondido: para o token e avisa o mestre. Encontrado: continua valendo,
   avisa quem entra (sem parar) e quem começa o turno nele, até "Perigo resolvido". Os jogadores só veem os encontrados, sem o efeito.
   Mapa do caso 102: sala A (x 2–8, y 1–5) e sala B (x 13–18), corredor na linha y = 3 (x 0–1 e 9–12). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), TK = MAS.tok, A_ = MAS.arm, igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const papel = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };
try {
entrarAba('masmorras'); render(true); await w(500);
const GAS = {nome:'Gás de teste', desc:'Névoa amarelada.', efeito:'Quem entra no gás ou começa o turno nele: Constituição CD 12: falha, 1d10 de dano Venenoso; sucesso, metade.', det:12, lidar:'Vento'};
{ const d = TK.mapaTeste(), m = d.mapa, W = 22, H = 8; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += (y >= 1 && y <= 5 && (x >= 2 && x <= 8 || x >= 13 && x <= 18)) ? '1' : (y === 3 && (x <= 1 || x >= 9 && x <= 12)) ? '2' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:2, y:1, w:7, h:5}, {x:13, y:1, w:6, h:5}], doors:[], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]});
  ['planta', 'chanfros', 'escombros', 'fundo', 'paredes', 'portasL', 'janelas', 'vaos', 'pontes'].forEach(k => delete m[k]);
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; delete s.perigo; delete s.armadilha; });
  d.salas[0].perigo = {...GAS}; d.armCorr = []; d.perCorr = [{x:10, y:3, salas:[1, 2], ...GAS, nome:'Teias de teste', efeito:'Fogo causa 4d10 de dano.'}];
  d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; d.luz = {on:false, pj:{}}; delete d.andares; }
render(true); await w(300);
[...document.querySelectorAll('button')].find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
$('[data-act="sessao"]') && $('[data-act="sessao"]').click(); await w(800);
const d = TK.mapaTeste(), de = k => A_.lista(d).find(a => a.k === k);

ok('1a. sala grande: área 3 × 3 no meio', igual(de('p0').cel, [[4, 2], [5, 2], [6, 2], [4, 3], [5, 3], [6, 3], [4, 4], [5, 4], [6, 4]]), JSON.stringify(de('p0').cel));
ok('1b. corredor: o quadrado sorteado e o vizinho', igual(de('q0').cel, [[10, 3], [11, 3]]), JSON.stringify(de('q0').cel));
d.salas[0].armadilha = {nome:'Placa', gatilho:'Pisar', efeito:'Destreza CD 12: 1d6 de dano Perfurante.', det:12};
{ const a = de('a0').cel.map(String); ok('1c. não fica em cima da armadilha da mesma sala', de('p0').cel.length > 1 && !de('p0').cel.some(c => a.includes(String(c))), JSON.stringify([a, de('p0').cel])); }
delete d.salas[0].armadilha;

render(true); await w(300);
const px = (x, y) => { const cv = $('#mapa'), k = cv.width / d.mapa.w, p = cv.getContext('2d').getImageData(Math.floor((x + .5) * k), Math.floor((y + .8) * k), 1, 1).data; return [p[0], p[1], p[2]]; };
const chao = px(3, 4), esc = px(6, 4), v = p => p[1] - p[0];
ok('2. o mestre vê a área em verde', v(esc) > v(chao) + 10, JSON.stringify([chao, esc]));
let cp = A_.copia();
ok('3. escondido: nada vai para os jogadores', !cp.salas[0].perigo && !cp.salas[0].perAchado && !(cp.perAchCorr || []).length && !cp.perCorr);

const [P1, P2] = TK.lista().filter(t => t.pj), onde = P => TK.lista().find(t => t.tid === P.tid);
d.salas[0].perigo.desarmada = true; TK.moverTeste(P1.tid, 2, 3); TK.moverTeste(P2.tid, 2, 5); await w(200); delete d.salas[0].perigo.desarmada; /* andar até o lugar não conta */
TK.moverTeste(P1.tid, 8, 3); await w(300);
ok('4a. escondido: o token para no primeiro quadrado', onde(P1).x === 4 && onde(P1).y === 3, onde(P1).x + ',' + onde(P1).y);
render(true); await w(200); let av = $('.arm-aviso');
ok('4b. aviso com nome, efeito e a resistência', av && /entrou num perigo escondido/.test(av.textContent) && /começa o turno/.test(av.textContent) && /Constituição CD 12/.test(av.querySelector('[data-act="arm-av-rolar"]').textContent), av && av.textContent.slice(0, 160));
av.querySelector('[data-act="arm-av-rolar"]').click(); await w(500);
ok('4c. rolar: fica encontrado, com o dano calculado', d.salas[0].perigo.achada === true && !A_.avisos().length && /Resistência CD 12/.test(document.body.textContent));
cp = A_.copia();
ok('4d. encontrado: os jogadores recebem nome, aparência e quadrados, sem o efeito', cp.salas[0].perAchado && cp.salas[0].perAchado.nome === GAS.nome && cp.salas[0].perAchado.cel.length === 9 && !/Constitui/.test(JSON.stringify(cp.salas[0])));

TK.moverTeste(P1.tid, 5, 3); await w(200);
ok('5a. andar dentro da área não avisa de novo', !A_.avisos().length);
TK.moverTeste(P1.tid, 8, 3); await w(200); TK.moverTeste(P2.tid, 5, 4); await w(200);
ok('5b. encontrado: entrar avisa, sem parar o token', onde(P2).x === 5 && onde(P2).y === 4 && A_.avisos().length === 1 && A_.avisos()[0].visto === true, JSON.stringify(A_.avisos().map(a => a.pj)));
render(true); await w(150); $('[data-act="arm-av-ign"]').click(); await w(200);
MAS.perTurno(d.id, onde(P2).cid); await w(150);
ok('5c. começar o turno na área avisa', A_.avisos().length === 1 && A_.avisos()[0].turno === true);
render(true); await w(150); $('[data-act="arm-av-ign"]').click(); await w(200);

/* jogador anda pelo corredor */
TK.moverTeste(P2.tid, 8, 3); await w(150); while (A_.avisos().length){ render(true); await w(60); $('[data-act="arm-av-ign"]').click(); await w(100); }
await papel('Jogador'); TK.moverTeste(P2.tid, 12, 3); await w(300); await papel('Mestre'); TK.armChegouTeste(); await w(300);
ok('6. jogador entrou no do corredor: o QG do mestre para o token e avisa', onde(P2).x === 10 && A_.avisos().some(a => a.k === 'q0'), onde(P2).x + ' ' + JSON.stringify(A_.avisos().map(a => a.k)));
render(true); await w(150); $('[data-act="arm-av-ver"]').click(); await w(400);

/* mover, tamanho e resolver pelo painel */
S.sel = 0; MAS.arm.lista(d); { const c = $('[data-act="sel"][data-i="0"]'); if (c) c.click(); await w(300); const e = $('[data-act="minim"][data-k="eventos"], [data-mini="eventos"]'); if (e){ e.click(); await w(300); } }
const sel = $('[data-act-change="arm-tam"][data-k="p0"]');
ok('7a. o painel do perigo tem mover, tamanho e resolver', !!sel && !!$('[data-act="arm-mover"][data-k="p0"]') && !!$('[data-act="per-resolver"][data-k="p0"]'));
if (sel){
  sel.value = [...sel.options].find(o => o.textContent === '4 × 4').value; sel.dispatchEvent(new Event('change', {bubbles:true})); await w(200);
  ok('7b. tamanho 4 × 4', de('p0').cel.length === 16);
  $('[data-act="arm-mover"][data-k="p0"]').click(); await w(150);
  { const cv = $('#mapa'), r = cv.getBoundingClientRect(), c = r.width / d.mapa.w; cv.dispatchEvent(new MouseEvent('click', {bubbles:true, clientX:r.left + 2.5 * c, clientY:r.top + 1.5 * c})); await w(300); }
  ok('7c. mover pelo mapa', igual(de('p0').cel[0], [2, 1]) && !A_.mov(), JSON.stringify(de('p0').cel[0]));
  $('[data-act="per-resolver"][data-k="p0"]').click(); await w(200);
  TK.moverTeste(P1.tid, 8, 5); await w(150); const n0 = A_.avisos().length; TK.moverTeste(P1.tid, 3, 3); await w(200);
  ok('7d. resolvido: não avisa mais e o jogador vê como resolvido', de('p0').desarmada && A_.avisos().length === n0 && A_.copia().salas[0].perAchado.resolvido === true);
  $('[data-act="per-resolver"][data-k="p0"]').click(); await w(200); ok('7e. "Voltar a valer"', !de('p0').desarmada && de('p0').achada);
}
await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(500);
ok('8. a tela do jogador desenha sem erro e não mostra o efeito', !!$('#mapa') && !/Constituição CD 12/.test(document.body.textContent));
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
