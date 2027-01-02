/* Sugestão de planta com amostras (DOCUMENTOS/melhorias-masmorras.md, Parte 3, B1 e B3): mapa de piso texturizado e parede lisa
   com o mesmo tom médio (o limite claro/escuro erra); com 3 amostras de chão e 2 de parede o app acerta, e cada área contínua
   de chão vira uma sala (passagem de 1 ou 2 quadrados vira corredor). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clicar = async (sel, ms = 250) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const cur = () => MAS.mt.cur(), E = () => MAS.mt.estado();
const ponto = (x, y) => { const cv = document.getElementById('mapa'), rc = cv.getBoundingClientRect(), c = rc.width / cur().mapa.w; return {clientX:rc.left + (x + .5) * c, clientY:rc.top + (y + .5) * c}; };
const tocar = async (x, y) => { const cv = document.getElementById('mapa'); cv.dispatchEvent(new PointerEvent('pointerdown', {...ponto(x, y), pointerId:1, bubbles:true, cancelable:true, button:0})); document.dispatchEvent(new PointerEvent('pointerup', {...ponto(x, y), pointerId:1, bubbles:true})); await w(200); };
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!E()) await clicar('[data-act="mt-nova"]');
const m0 = cur().mapa, W = m0.w, H = m0.h, Q = 10, V = new Uint8Array(W * H);
const ret = (a, b, w2, h2) => { for (let j = b; j < b + h2; j++) for (let i = a; i < a + w2; i++) V[j * W + i] = 1; };
/* L (2 retângulos), corredor de 2 até a sala C, duas salas ligadas por um gargalo de 1, salinha de 9 quadrados (recanto) por corredor de 1 */
ret(4, 4, 10, 6); ret(4, 10, 5, 8); ret(14, 6, 6, 2); ret(20, 4, 10, 9);
ret(4, 22, 7, 7); ret(11, 25, 1, 1); ret(12, 22, 7, 7); ret(25, 13, 1, 5); ret(24, 18, 3, 3); ret(6, 18, 1, 4);
const c = document.createElement('canvas'); c.width = W * Q; c.height = H * Q; const x = c.getContext('2d'), im = x.createImageData(c.width, c.height);
let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
for (let py = 0; py < c.height; py++) for (let px = 0; px < c.width; px++){ const o = (py * c.width + px) * 4, chao = V[Math.floor(py / Q) * W + Math.floor(px / Q)];
  if (chao){ const z = (rnd() - .5) * 150; im.data[o] = 150 + z; im.data[o + 1] = 110 + z; im.data[o + 2] = 70 + z; }
  else { im.data[o] = 95; im.data[o + 1] = 120; im.data[o + 2] = 140; }
  im.data[o + 3] = 255; }
x.putImageData(im, 0, 0);
const blob = await new Promise(r => c.toBlob(r, 'image/png'));
await MAS.mtImg.carregar(new File([blob], 'textura.png', {type:'image/png'})); await w(300);
await clicar('[data-act="mt-img-sug"]');
const erro = () => { const P = MAS.mtImg.pisoAmos(); let e = 0; for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) if (!!P.P[j * W + i] !== !!V[j * W + i]) e++; return e; };
const area = V.reduce((t, v) => t + v, 0), e0 = erro();
ok('1a. sem amostras (só claro/escuro) erra muito neste mapa', e0 > area * .2 && !MAS.mtImg.pisoAmos().amos, e0 + ' erros, ' + area + ' de chão');
ok('1b. a prévia mostra os botões de amostra e a dica', !!$('[data-act="mt-img-modo"][data-m="chao"]') && !!$('[data-act="mt-img-modo"][data-m="parede"]') && /2 ou 3 pontos de chão/.test($('.mt-amos').textContent));

/* 2. amostras */
await clicar('[data-act="mt-img-modo"][data-m="chao"]'); await tocar(6, 6); await tocar(24, 8); await tocar(15, 25);
ok('2a. só chão: ainda falta parede, continua o claro/escuro', MAS.mtImg.amos().chao.length === 3 && !MAS.mtImg.pisoAmos().amos && /Falta pelo menos 1 amostra de parede/.test($('.mt-amos').textContent), JSON.stringify(MAS.mtImg.amos()).slice(0, 80));
await clicar('[data-act="mt-img-modo"][data-m="parede"]'); await tocar(2, 2); await tocar(40, 40);
const e1 = erro();
ok('2b. com 3 de chão e 2 de parede: compara cor e textura e quase não erra', MAS.mtImg.pisoAmos().amos && e1 <= area * .02 && MAS.mtImg.amos().parede.length === 2 && /Comparando a cor e a textura/.test($('.mt-amos').textContent), e1 + ' erros');
ok('2c. a imagem não saiu do lugar ao tocar', MAS.mtImg.atual().dx === 0 && MAS.mtImg.atual().dy === 0, MAS.mtImg.atual().dx + ',' + MAS.mtImg.atual().dy);
await tocar(40, 40);
ok('2d. tocar de novo no mesmo quadrado tira a amostra', MAS.mtImg.amos().parede.length === 1);
await tocar(40, 40);
ok('2e. o controle "mais chão / mais parede" passa a pesar as amostras', !!$('[data-mtimg="vies"]') && !$('[data-mtimg="limiar"]'));

/* 3. usar: salas por área contínua */
await clicar('[data-act="mt-img-usar"]', 500);
const m = cur().mapa, idx = (i, j) => m.rooms.findIndex(r => [r, ...(r.partes || [])].some(q => i >= q.x && i < q.x + q.w && j >= q.y && j < q.y + q.h));
ok('3a. 4 salas e 1 recanto (L inteiro, C, as duas do gargalo)', m.rooms.length === 4 && (m.recantos || []).length === 1, m.rooms.length + ' salas · ' + (m.recantos || []).length + ' recantos · ' + (E() && E().msg));
ok('3b. o L é uma sala só (com partes)', idx(6, 6) >= 0 && idx(6, 6) === idx(5, 16) && (m.rooms[idx(6, 6)].partes || []).length >= 1);
ok('3c. o gargalo de 1 separa as duas salas e vira corredor', idx(6, 25) >= 0 && idx(15, 25) >= 0 && idx(6, 25) !== idx(15, 25) && m.grid[25 * W + 11] === '2');
ok('3d. o corredor de 2 vira corredor, não sala', idx(16, 6) < 0 && m.grid[6 * W + 16] === '2' && m.grid[7 * W + 16] === '2');
ok('3e. o resumo da sugestão aparece', /Planta sugerida: 4 salas/.test($('.mt-barra').textContent) && /1 recanto/.test($('.mt-barra').textContent), ($('.mt-barra').textContent.match(/Planta sugerida[^.]*/) || [''])[0]);
ok('3f. o modo de amostra saiu ao usar a planta', !['chao', 'parede'].includes(E().imgModo));
await clicar('[data-act="mt-desfazer"]', 300);
ok('3g. Desfazer volta à planta vazia', cur().mapa.rooms.length === 0);

/* 4. girar a imagem tira as amostras; Limpar amostras */
await clicar('[data-act="mt-img-sug"]');
await clicar('[data-act="mt-amos-limpar"]');
ok('4a. Limpar amostras', !MAS.mtImg.amos() && !MAS.mtImg.pisoAmos().amos);
await clicar('[data-act="mt-img-modo"][data-m="chao"]'); await tocar(6, 6); await clicar('[data-act="mt-img-modo"][data-m="chao"]');
await clicar('[data-act="mt-img-girar"][data-g="1"]', 400);
ok('4b. girar a imagem tira as amostras (o desenho mudou)', !MAS.mtImg.amos());
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
