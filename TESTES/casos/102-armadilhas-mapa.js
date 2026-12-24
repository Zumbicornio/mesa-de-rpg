/* Armadilhas no mapa (pedido de 23/12): cada armadilha ocupa quadrados. O QG põe sozinho (no caminho entre as entradas da sala; fosso 2×2;
   "mexer no tesouro" no baú; corredor no quadrado sorteado); o mestre move e muda o tamanho. Personagem que passa por uma escondida para nela
   e o mestre recebe o aviso com o botão de rolar a resistência; os jogadores só veem as encontradas.
   Mapa: sala A (x 2–8, y 1–5) e sala B (x 13–18), corredor na linha y = 3 (x 0–1 e 9–12). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), TK = MAS.tok, A_ = MAS.arm;
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
try {
entrarAba('masmorras'); render(true); await w(500);
const ARM = {nome:'Fosso coberto', gatilho:'Pisar no meio da sala', efeito:'Destreza CD 13: falha, 2d10 de dano Concussão e cai no fosso; sucesso, metade.', det:13};
{ const d = TK.mapaTeste(), m = d.mapa, W = 22, H = 8; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += (y >= 1 && y <= 5 && (x >= 2 && x <= 8 || x >= 13 && x <= 18)) ? '1' : (y === 3 && (x <= 1 || x >= 9 && x <= 12)) ? '2' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:2, y:1, w:7, h:5}, {x:13, y:1, w:6, h:5}], doors:[], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]});
  delete m.planta; delete m.chanfros; delete m.escombros; delete m.fundo; delete m.paredes; delete m.portasL; delete m.janelas;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; delete s.perigo; delete s.armadilha; });
  d.salas[0].armadilha = {...ARM}; d.armCorr = [{x:10, y:3, salas:[1, 2], nome:'Dardos envenenados', gatilho:'Placa no chão', efeito:'Destreza CD 12: falha, 1d10 de dano Perfurante; sucesso, metade.', det:12}];
  d.perCorr = []; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; d.luz = {on:false, pj:{}}; delete d.andares; }
render(true); await w(300);
[...document.querySelectorAll('button')].find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
$('[data-act="sessao"]') && $('[data-act="sessao"]').click(); await w(800);
const d = TK.mapaTeste();

/* 1. quadrados padrão */
const L1 = A_.lista(d), sa = L1.find(a => a.k === 'a0'), co = L1.find(a => a.k === 'c0');
ok('1a. fosso na sala: 2×2 no meio do caminho entre as entradas', sa && igual(sa.cel, [[5, 3], [6, 3], [5, 4], [6, 4]]), sa && JSON.stringify(sa.cel));
ok('1b. armadilha de corredor: o quadrado sorteado', co && igual(co.cel, [[10, 3]]), co && JSON.stringify(co.cel));
d.salas[0].armadilha.nome = 'Placa de pressão'; d.salas[0].armadilha.gatilho = 'Pisar na placa';
ok('1c. outra armadilha: 2 quadrados de través no caminho', igual(A_.lista(d).find(a => a.k === 'a0').cel, [[5, 3], [5, 4]]), JSON.stringify(A_.lista(d).find(a => a.k === 'a0').cel));
d.salas[0].armadilha.gatilho = 'Mexer no tesouro'; d.salas[0].obj = [{t:'bau', x:4, y:1, w:1, h:1}];
ok('1d. "mexer no tesouro": o quadrado do baú', igual(A_.lista(d).find(a => a.k === 'a0').cel, [[4, 1]]));
Object.assign(d.salas[0].armadilha, ARM); d.salas[0].obj = [];

/* 2. desenho (mestre): quadrados avermelhados, tracejados; encontrada fica laranja */
render(true); await w(300);
const px = (x, y) => { const cv = $('#mapa'), k = cv.width / d.mapa.w, p = cv.getContext('2d').getImageData(Math.floor((x + .5) * k), Math.floor((y + .8) * k), 1, 1).data; return [p[0], p[1], p[2]]; };
const chao = px(3, 4), arm = px(6, 4);
ok('2a. o mestre vê os quadrados da armadilha escondida (mais vermelhos que o chão)', arm[0] - arm[2] > chao[0] - chao[2] + 12, JSON.stringify([chao, arm]));

/* 3. cópia dos jogadores: escondida não vai; encontrada vai com os quadrados */
let cp = A_.copia();
ok('3a. escondida: nada da armadilha na cópia dos jogadores', !cp.salas[0].armAchada && !cp.salas[0].armadilha && !(cp.armAchCorr || []).length && !cp.armCorr);
d.armCorr[0].achada = true; cp = A_.copia();
ok('3b. de corredor encontrada: vai com nome e quadrados, sem o efeito', cp.armAchCorr && cp.armAchCorr.length === 1 && igual(cp.armAchCorr[0].cel, [[10, 3]]) && !cp.armAchCorr[0].efeito);
d.armCorr[0].achada = false;

/* 4. personagem do mestre passa pela armadilha: para nela e o aviso aparece */
const pjs = TK.lista().filter(t => t.pj), [P1, P2] = pjs;
ok('4a. dois personagens no mapa', pjs.length >= 2, pjs.map(t => t.nome + '@' + t.x + ',' + t.y).join(' '));
TK.moverTeste(P1.tid, 3, 2); TK.moverTeste(P2.tid, 3, 4); await w(200);
TK.moverTeste(P1.tid, 3, 3); await w(100);
TK.moverTeste(P1.tid, 8, 3); await w(300);
const p1 = TK.lista().find(t => t.tid === P1.tid);
ok('4b. o token para no primeiro quadrado da armadilha', p1.x === 5 && p1.y === 3, p1.x + ',' + p1.y);
ok('4c. o mestre recebe o aviso (só um)', A_.avisos().length === 1 && A_.avisos()[0].pj === P1.nome && A_.avisos()[0].k === 'a0');
render(true); await w(200);
const av = $('.arm-aviso');
ok('4d. aviso com o botão de rolar a resistência pela ficha', av && /pisou numa armadilha escondida/.test(av.textContent) && /Destreza CD 13/.test(av.textContent) && av.querySelector('[data-act="arm-av-rolar"]'));
av.querySelector('[data-act="arm-av-rolar"]').click(); await w(500);
ok('4e. rolar: a armadilha fica encontrada e marcada como disparada', d.salas[0].armadilha.achada === true && d.salas[0].armadilha.disparou > 0);
ok('4f. aviso some e a armadilha agora aparece encontrada', !A_.avisos().length && A_.lista(d).find(a => a.k === 'a0').achada && !$('.arm-aviso'));
ok('4g. o resultado da resistência aparece no painel da sala', /Resistência CD 13/.test(document.body.textContent) && new RegExp(P1.nome.split(' ')[0]).test(($('.rol-lista') || {}).textContent || ''));
render(true); await w(200);
const arm2 = px(6, 4);
ok('4h. encontrada: o desenho muda de cor (laranja)', arm2[1] > arm[1] + 8, JSON.stringify([arm, arm2]));
TK.moverTeste(P2.tid, 8, 4); await w(200);
ok('4i. armadilha já encontrada não para ninguém', TK.lista().find(t => t.tid === P2.tid).x === 8 && !A_.avisos().length);

/* 5. jogador anda pelo corredor: o QG do mestre confere o caminho e para o token na armadilha */
TK.moverTeste(P2.tid, 8, 3); await w(200);
await verComo('Jogador');
const meu = TK.lista().find(t => t.tid === P2.tid);
TK.moverTeste(P2.tid, 12, 3); await w(300);
const jogVe = TK.lista().find(t => t.tid === P2.tid);
await verComo('Mestre');
TK.armChegouTeste(); await w(300);
const p2 = TK.lista().find(t => t.tid === P2.tid);
ok('5a. jogador andou (no aparelho dele) e o mestre parou o token na armadilha do corredor', !!meu && jogVe && jogVe.x === 12 && p2.x === 10 && p2.y === 3, [jogVe && jogVe.x, p2.x, p2.y].join(','));
ok('5b. aviso do corredor para o mestre', A_.avisos().some(a => a.k === 'c0' && a.pj === P2.nome));
render(true); await w(200);
document.querySelector('.arm-aviso [data-act="arm-av-ign"]').click(); await w(200);
ok('5c. "Não disparou": o aviso some e a armadilha continua escondida', !A_.avisos().length && !d.armCorr[0].achada);
TK.moverTeste(P2.tid, 8, 3); await w(100); TK.moverTeste(P2.tid, 12, 3); await w(200);
ok('5d. depois do "Não disparou", o mesmo personagem não é avisado de novo', !A_.avisos().length && TK.lista().find(t => t.tid === P2.tid).x === 12);

/* 6. mover e tamanho (mestre) */
entrarAba('masmorras'); render(true); await w(300);
if (!$('[data-act="arm-mover"][data-k="a0"]')){ const rl = $('[data-act="sel"][data-i="0"]'); if (rl){ rl.click(); await w(250); } }
[...document.querySelectorAll('[data-act="mini-aba"]')].find(b => b.dataset.k === 'eventos') && [...document.querySelectorAll('[data-act="mini-aba"]')].find(b => b.dataset.k === 'eventos').click(); await w(200);
const bm = $('[data-act="arm-mover"][data-k="a0"]');
ok('6a. no painel da armadilha: quadrados, Mover no mapa e tamanho', bm && /No mapa: 4 quadrados/.test(bm.parentElement.textContent) && $('[data-act-change="arm-tam"][data-k="a0"]'));
bm.click(); await w(150);
{ const cv = $('#mapa'), r = cv.getBoundingClientRect(), c = r.width / d.mapa.w; cv.dispatchEvent(new MouseEvent('click', {bubbles:true, clientX:r.left + 3.5 * c, clientY:r.top + 1.5 * c})); await w(300); }
ok('6b. tocar no mapa leva o canto da armadilha para lá, do mesmo tamanho', igual(A_.lista(d).find(a => a.k === 'a0').cel, [[3, 1], [4, 1], [3, 2], [4, 2]]) && !A_.mov(), JSON.stringify(A_.lista(d).find(a => a.k === 'a0').cel));
const sel = $('[data-act-change="arm-tam"][data-k="a0"]'); sel.value = '0'; sel.dispatchEvent(new Event('change', {bubbles:true})); await w(200);
ok('6c. tamanho 1 × 1', igual(A_.lista(d).find(a => a.k === 'a0').cel, [[3, 1]]));
$('[data-act="arm-mover"][data-k="a0"]').click(); await w(100);
{ const cv = $('#mapa'), r = cv.getBoundingClientRect(), c = r.width / d.mapa.w; cv.dispatchEvent(new MouseEvent('click', {bubbles:true, clientX:r.left + 10.5 * c, clientY:r.top + 6.5 * c})); await w(300); }
ok('6d. fora do chão não deixa mover', igual(A_.lista(d).find(a => a.k === 'a0').cel, [[3, 1]]));

/* 7. gerador (pedido de 23/12): o dobro de armadilhas; sala Armadilha também pode ter monstros e tesouro */
{ const X = MAS.av; let salas = 0, arm = 0, armEnc = 0, armTes = 0, corr = 0, ds = 0;
  for (const tema of ['cripta', 'caverna', 'fortaleza', 'floresta']) for (let k = 0; k < 8; k++){
    const g = X.gerar({tema, tamanho:'media', andares:1, nivel:4, jogadores:4, ritmo:'padrao', itens:'normal', semente:'arm2-' + tema + '-' + k}); ds++;
    g.salas.forEach((s, i) => { if (!s || i === 0 || s.tipo === 'chefe' || s.tipo === 'secreta') return; salas++; if (s.tipo === 'armadilha'){ arm++; if (s.encontro) armEnc++; if (s.tesouro) armTes++; } });
    corr += (g.armCorr || []).length; }
  const pct = arm / salas;
  ok('7a. salas do tipo Armadilha: perto do dobro (peso 26 de 110 ≈ 24% das salas comuns)', pct > .17 && pct < .33, Math.round(pct * 100) + '% de ' + salas + ' salas em ' + ds + ' masmorras');
  ok('7b. sala Armadilha às vezes com monstros e às vezes com tesouro', armEnc > 0 && armEnc < arm && armTes > 0 && armTes < arm, arm + ' armadilhas · ' + armEnc + ' com monstros · ' + armTes + ' com tesouro');
  ok('7c. armadilhas nos corredores aparecem', corr > 0, corr + ' em ' + ds + ' masmorras');
  const comEnc = (() => { for (let k = 0; k < 40; k++){ const g = X.gerar({tema:'cripta', tamanho:'media', andares:1, nivel:4, jogadores:4, ritmo:'padrao', itens:'normal', semente:'arm3-' + k}); const s = g.salas.find(x => x && x.tipo === 'armadilha' && x.encontro); if (s) return s; } return null; })();
  ok('7d. os monstros da sala Armadilha lutam em volta dela (comportamento próprio)', comEnc && /armadilha/i.test(comEnc.encontro.comport || ''), comEnc && comEnc.encontro.comport); }
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
