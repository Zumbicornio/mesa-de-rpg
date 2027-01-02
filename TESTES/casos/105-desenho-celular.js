/* Desenhar no mapa, Fase 3 (spec DOCUMENTOS/desenhar-mapa.md), celular (tela: 390x844): riscar com o dedo (touch events), o mapa no foco não
   rola enquanto a caneta risca, dois dedos terminam o traço, os botões cabem na tela e a cor fica grande o bastante para o dedo.
   Mapa: sala A (x 2–8, y 1–5) e sala B (x 13–18), corredor na linha y = 3. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, DZ = TK.desenho;
const verComo = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(500); };
const clica = async (s, ms = 300) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const tela = (px, py) => { const cv = $('#mapa'), rc = cv.getBoundingClientRect(), m = TK.mapaTeste().mapa; return {clientX:rc.left + px / m.w * rc.width, clientY:rc.top + py / m.h * rc.height}; };
const toque = (tipo, pts, alvo) => { alvo = alvo || $('#mapa'); const ts = pts.map((p, k) => new Touch({identifier:k + 1, target:alvo, ...p}));
  const e = new TouchEvent(tipo, {bubbles:true, cancelable:true, touches:tipo === 'touchend' ? [] : ts, targetTouches:tipo === 'touchend' ? [] : ts, changedTouches:ts}); alvo.dispatchEvent(e); return e; };
const dedo = async pts => { const alvo = $('#mapa'); const e0 = toque('touchstart', [tela(...pts[0])], alvo); const evs = [e0];
  for (const q of pts.slice(1)){ evs.push(toque('touchmove', [tela(...q)], alvo)); await w(20); } evs.push(toque('touchend', [tela(...pts[pts.length - 1])], alvo)); await w(150); return evs; };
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
{ const g = document.querySelector('.cel-eng[aria-expanded="false"]'); if (g){ g.click(); await w(250); } } /* no celular o exemplo se salva pelo ⚙ */
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
{ const b = document.querySelector('.mesa.cel [data-cel="opcoes"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } await clica('[data-act="sessao"]', 800);
DZ.limpar();

/* jogador no celular: o mapa abre no foco, perto do token */
await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(500);
const wrap = () => $('.mapwrap');
ok('0. jogador com o mapa no foco', wrap() && wrap().classList.contains('foco'), wrap() && wrap().className);
await clica('[data-act="tok-dz"]');

/* 1. os botões cabem na tela; as cores têm tamanho de dedo */
{ const bs = [$('[data-act="tok-dz"]'), ...$$('.dz-cor'), $('[data-act="tok-dz-apagar"]')].filter(Boolean), r = bs.map(b => b.getBoundingClientRect()), c = $('.dz-cor').getBoundingClientRect();
  ok('1a. Parar, as cores e Apagar cabem na largura da tela', bs.length >= 8 && r.every(q => q.left >= 0 && q.right <= innerWidth + 1), r.map(q => Math.round(q.right)).join());
  ok('1b. cor com pelo menos 28 px (dedo)', c.width >= 28 && c.height >= 28, Math.round(c.width)); }

/* 2. riscar com o dedo; o quadro do foco não rola e o token não sai do lugar */
const meu = TK.lista().find(t => t.pj && t.dono === MESA_API.myId()), antes = meu && {x:meu.x, y:meu.y};
const sx = meu ? meu.x + .5 : 4, sy = meu ? meu.y + .5 : 3;
const rol0 = wrap() ? [wrap().scrollLeft, wrap().scrollTop] : [0, 0];
const evs = await dedo([[sx, sy], [sx + 1, sy + .5], [sx + 2, sy + 1], [sx + 3, sy + 1]]);
{ const t = DZ.tracos().find(x => x.meu), rol1 = wrap() ? [wrap().scrollLeft, wrap().scrollTop] : [0, 0], dep = meu && TK.lista().find(x => x.tid === meu.tid);
  ok('2a. o dedo risca: traço meu, terminado, com os pontos', t && t.fim && t.n >= 3, t && JSON.stringify(t));
  ok('2b. o navegador não rola a página com o dedo (preventDefault no toque)', evs.every(e => e.defaultPrevented), evs.map(e => e.defaultPrevented).join());
  ok('2c. o quadro do foco não andou', rol0[0] === rol1[0] && rol0[1] === rol1[1], rol0.join() + ' → ' + rol1.join());
  ok('2d. o token embaixo do dedo não se mexeu', !meu || (dep.x === antes.x && dep.y === antes.y)); }

/* 3. dois dedos: o traço termina (o navegador pode dar zoom) */
DZ.limpar();
toque('touchstart', [tela(3, 2)]); toque('touchmove', [tela(4, 2)]); await w(30);
const e2 = toque('touchstart', [tela(4, 2), tela(6, 4)]); await w(100);
{ const t = DZ.tracos()[0]; ok('3. segundo dedo: o traço em curso termina e o toque fica com o navegador', t && t.fim && !e2.defaultPrevented, t && JSON.stringify(t)); }
toque('touchend', [tela(6, 4)]); await w(100);

/* 4. caneta desligada: o dedo volta a rolar o quadro do foco (o comportamento de antes) */
await clica('[data-act="tok-dz"]');
ok('4. desligada, o mapa volta ao normal', !$('.dz-cor') && $('#mapa').style.touchAction !== 'none' && TK.engoliu() === false, $('#mapa').style.touchAction);
DZ.limpar();
await verComo('Mestre');
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
