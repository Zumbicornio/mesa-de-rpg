/* Desenhar no mapa, Fase 1 (spec DOCUMENTOS/desenhar-mapa.md): caneta neste aparelho. Botão ✏️ Desenhar, cores, riscar com o mouse
   sem mexer nos tokens nem abrir a sala, traço que some sozinho em 2 s, apagar, Esc, jogador com a cor do token.
   Mapa: sala A (x 2–8, y 1–5) e sala B (x 13–18), corredor na linha y = 3. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, DZ = TK.desenho;
const verComo = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(500); };
const clica = async (s, ms = 300) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
/* ponto do mapa (em quadrados) na tela */
const tela = (px, py) => { const cv = $('#mapa'), rc = cv.getBoundingClientRect(), m = TK.mapaTeste().mapa; return {clientX:rc.left + px / m.w * rc.width, clientY:rc.top + py / m.h * rc.height}; };
const ev = (tipo, alvo, p, id = 7) => alvo.dispatchEvent(new PointerEvent(tipo, {bubbles:true, cancelable:true, pointerId:id, pointerType:'mouse', button:0, buttons:tipo === 'pointerup' ? 0 : 1, ...p}));
const riscar = async pts => { ev('pointerdown', $('#mapa'), tela(...pts[0])); for (const q of pts.slice(1)){ ev('pointermove', window, tela(...q)); await w(20); } ev('pointerup', window, tela(...pts[pts.length - 1])); await w(150); };
/* algum pixel pintado no canvas da caneta perto de um ponto do mapa */
const pintado = (px, py) => { const cv = $('#desenho'); if (!cv || !cv.width) return false; const m = TK.mapaTeste().mapa, k = cv.width / m.w, x = cv.getContext('2d');
  const d = x.getImageData(Math.max(0, Math.round(px * k) - 4), Math.max(0, Math.round(py * k) - 4), 9, 9).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return true; return false; };
try {
if (!DZ){ ok('0. módulo da caneta carregado', false); return R; }
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 22, H = 8; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += (y >= 1 && y <= 5 && (x >= 2 && x <= 8 || x >= 13 && x <= 18)) ? '1' : (y === 3 && (x <= 1 || x >= 9 && x <= 12)) ? '2' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:2, y:1, w:7, h:5}, {x:13, y:1, w:6, h:5}], doors:[], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]});
  delete m.planta; delete m.chanfros; delete m.escombros; delete m.fundo; delete m.paredes; delete m.portasL; delete m.janelas;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; delete s.perigo; delete s.armadilha; });
  d.armCorr = []; d.perCorr = []; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; d.luz = {on:false, pj:{}}; delete d.andares; }
render(true); await w(300);
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
await clica('[data-act="sessao"]', 800);
DZ.limpar(); try { localStorage.removeItem('mesa-dz-cor'); } catch {}
const mid = MAS.ctx().mid;

/* 1. botão e barra */
ok('1a. botão ✏️ Desenhar junto dos botões do mapa', !!$('.legend [data-act="tok-dz"]') && /Desenhar/.test($('[data-act="tok-dz"]').textContent));
ok('1b. canvas da caneta por cima dos tokens', !!$('.mapwrap #tokens + #desenho') && getComputedStyle($('#desenho')).pointerEvents === 'none');
await clica('[data-act="tok-dz"]');
ok('1c. ligada: Parar de desenhar, 6 cores, Apagar tudo (mestre) e a dica', /Parar de desenhar/.test($('[data-act="tok-dz"]').textContent) && $$('.dz-cor').length >= 6 && /Apagar tudo/.test(($('[data-act="tok-dz-apagar"]') || {}).textContent || '') && new RegExp('some em ' + DZ.DURA / 1000 + ' s').test(($('.dz-dica') || {}).textContent || ''),
  $$('.dz-cor').length + ' cores');
ok('1d. com a caneta ligada o dedo não rola a página nem dá zoom', $('#mapa').style.touchAction === 'none', $('#mapa').style.touchAction);

/* 2. riscar por cima do token do grupo: o token não sai do lugar e o clique não abre a sala */
const pj = TK.lista().find(t => t.pj), antes = pj && {x:pj.x, y:pj.y};
const sx = pj ? pj.x + .5 : 4, sy = pj ? pj.y + .5 : 3;
await riscar([[sx, sy], [sx + 1, sy], [sx + 2, sy + .5], [sx + 3, sy + 1]]);
{ const L = DZ.tracos(), t = L[0];
  ok('2a. um traço meu, terminado, nesta masmorra, em dourado (mestre)', L.length === 1 && t.meu && t.fim && t.mid === mid && t.andar === 0 && t.cor === '#e0b555' && t.n >= 3, JSON.stringify(t));
  ok('2b. pintado no canvas da caneta', pintado(sx + 2, sy + .5));
  const depois = TK.lista().find(x => x.tid === (pj && pj.tid));
  ok('2c. o token embaixo do traço não se mexeu', !pj || (depois && depois.x === antes.x && depois.y === antes.y), pj ? JSON.stringify([antes, depois && {x:depois.x, y:depois.y}]) : 'sem token');
  ok('2d. o clique no mapa fica com a caneta (não abre sala nem escolhe token)', TK.engoliu() === true); }
ok('2e. tocar sem arrastar faz um ponto', (await riscar([[15, 3]]), DZ.tracos().some(t => t.n === 1)) && pintado(15, 3));

/* 3. trocar a cor */
{ const b = $$('.dz-cor').find(x => x.getAttribute('aria-label') === 'Vermelho'); if (b) b.click(); await w(300); }
await riscar([[3, 5], [5, 5], [7, 5]]);
ok('3. Vermelho: o próximo traço sai vermelho e a escolha fica guardada', DZ.tracos().slice(-1)[0].cor === '#e0503c' && localStorage.getItem('mesa-dz-cor') === '#e0503c' && $('.dz-cor.on').getAttribute('aria-label') === 'Vermelho');

/* 4. some sozinho: 2 s depois de terminado, o fim aos poucos */
DZ.limpar(); await riscar([[3, 2], [5, 2], [7, 3]]);
{ const r = DZ.tracos()[0].resta; ok('4a. o traço terminado fica uns 2 s', DZ.tracos().length === 1 && r > DZ.DURA - 600 && r <= DZ.DURA, r);
  DZ.envelhecer(r - 450); } await w(150); /* ~0,3 s pela frente */
ok('4b. no fim já está sumindo, mas ainda aparece', DZ.tracos().length === 1 && pintado(5, 2));
DZ.envelhecer(1000); await w(250);
ok('4c. depois some de vez', DZ.tracos().length === 0 && !pintado(5, 2), DZ.tracos().length);
{ await riscar([[3, 4], [6, 4]]); await w(DZ.DURA + 300); ok('4d. sem mexer em nada, some sozinho em 2 s', DZ.tracos().length === 0 && !pintado(4.5, 4), DZ.tracos().length); }

/* 5. apagar: o mestre apaga também o traço dos outros */
await riscar([[3, 2], [6, 2]]);
DZ.receber({id:'dteste01', por:'outra-pessoa', nome:'Thorin Escudo', cor:'#3b7dd8', mid, andar:0, i:0, p:[[14, 2], [16, 4]], fim:0}); await w(150);
ok('5a. traço de outra pessoa aparece, com o nome na ponta', DZ.tracos().length === 2 && DZ.tracos().some(t => !t.meu && t.nome === 'Thorin Escudo') && pintado(16, 4));
await clica('[data-act="tok-dz-apagar"]', 300);
ok('5b. Apagar tudo: some o meu e o do outro', DZ.tracos().length === 0 && /apagados para todos/.test(($('#toast') || {}).textContent || ''), ($('#toast') || {}).textContent);
{ let m = null; try { m = JSON.parse(localStorage.getItem('mesa-desenho-vivo')).m; } catch {}
  ok('5c. o apagar vai para os outros também (todos, nesta masmorra)', m && m.apagar === 1 && m.todos === true && m.mid === mid, JSON.stringify(m)); }

/* 6. Esc desliga; o clique no mapa volta a abrir a sala */
document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); await w(300);
ok('6. Esc desliga a caneta', /^✏️ Desenhar$/.test($('[data-act="tok-dz"]').textContent.trim()) && !$('.dz-cor') && TK.engoliu() === false && $('#mapa').style.touchAction !== 'none');

/* 7. jogador: começa com a cor do token do personagem e apaga só os próprios traços */
try { localStorage.removeItem('mesa-dz-cor'); } catch {}
await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(400);
ok('7a. o jogador também tem a caneta', !!$('[data-act="tok-dz"]'));
await clica('[data-act="tok-dz"]');
ok('7b. Apagar os meus (não apaga o dos outros)', /Apagar os meus/.test(($('[data-act="tok-dz-apagar"]') || {}).textContent || ''));
const meu = TK.lista().find(t => t.pj && t.dono === MESA_API.myId());
await riscar([[3, 2], [5, 3]]);
{ const t = DZ.tracos().find(x => x.meu); ok('7c. cor do token do personagem (ou a cor da pessoa)', t && (meu ? t.cor === meu.cor : /^#[0-9a-f]{6}$/i.test(t.cor)) && $('.dz-cor.on'), t && t.cor + ' / ' + (meu ? meu.cor : 'sem token'));
  ok('7d. o nome guardado no traço é o primeiro nome do personagem', t && (meu ? t.nome === meu.nome.trim().split(/\s+/)[0] : !!t.nome), t && t.nome); }
DZ.receber({id:'dteste02', por:'outra-pessoa', nome:'Mestre', cor:'#e0b555', mid, andar:0, i:0, p:[[14, 2], [16, 4]], fim:1}); await w(100);
await clica('[data-act="tok-dz-apagar"]', 300);
ok('7e. Apagar os meus: o do outro fica', DZ.tracos().length === 1 && DZ.tracos()[0].id === 'dteste02', JSON.stringify(DZ.tracos().map(t => t.id)));
{ let m = null; try { m = JSON.parse(localStorage.getItem('mesa-desenho-vivo')).m; } catch {}
  ok('7f. o apagar do jogador vai sem "todos"', m && m.apagar === 1 && m.todos === false, JSON.stringify(m)); }
await clica('[data-act="tok-dz"]');
DZ.limpar();
await verComo('Mestre');
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
