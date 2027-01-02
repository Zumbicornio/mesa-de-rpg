/* Paredes nas linhas (DOCUMENTOS/melhorias-masmorras.md, Parte 3, B2): com a grade alinhada, o Sugerir planta procura um traço
   contínuo entre dois quadrados de chão e põe parede fina ali; as linhas da grade, a troca de cor do piso, uma mancha no meio do
   quadrado e um risco solto de 1 quadrado não contam. Vão de 1 na parede separa as salas; vão de 3 junta. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clicar = async (sel, ms = 250) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const cur = () => MAS.mt.cur(), E = () => MAS.mt.estado(), A = () => MAS.mtImg.atual();
const ponto = (x, y) => { const cv = document.getElementById('mapa'), rc = cv.getBoundingClientRect(), c = rc.width / cur().mapa.w; return {clientX:rc.left + (x + .5) * c, clientY:rc.top + (y + .5) * c}; };
const tocar = async (x, y) => { const cv = document.getElementById('mapa'); cv.dispatchEvent(new PointerEvent('pointerdown', {...ponto(x, y), pointerId:1, bubbles:true, cancelable:true, button:0})); document.dispatchEvent(new PointerEvent('pointerup', {...ponto(x, y), pointerId:1, bubbles:true})); await w(200); };
/* imagem: NX × NY quadrados de Q px; chão nos quadrados 2..27 × 2..17 */
const imagem = async (NX, NY, Q, desenha) => {
  const c = document.createElement('canvas'); c.width = NX * Q; c.height = NY * Q; const x = c.getContext('2d'), im = x.createImageData(c.width, c.height);
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let py = 0; py < c.height; py++) for (let px = 0; px < c.width; px++){ const o = (py * c.width + px) * 4, i = Math.floor(px / Q), j = Math.floor(py / Q), z = (rnd() - .5) * 30;
    const chao = desenha.chao(i, j), tap = chao && desenha.tapete && desenha.tapete(i, j);
    const cor = !chao ? [40, 38, 45] : tap ? [170, 150, 120] : [215, 205, 185];
    im.data[o] = cor[0] + (chao ? z : 0); im.data[o + 1] = cor[1] + (chao ? z : 0); im.data[o + 2] = cor[2] + (chao ? z : 0); im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0);
  /* linhas da grade: 1 px cinza em todas as linhas */
  x.fillStyle = 'rgb(150,150,150)'; for (let X = 0; X <= NX; X++) x.fillRect(X * Q, 0, 1, c.height); for (let Y = 0; Y <= NY; Y++) x.fillRect(0, Y * Q, c.width, 1);
  x.fillStyle = 'rgb(25,25,25)'; (desenha.paredes || []).forEach(([x0, y0, x1, y1]) => { if (x0 === x1) x.fillRect(x0 * Q - 2, y0 * Q - 2, 4, (y1 - y0) * Q + 4); else x.fillRect(x0 * Q - 2, y0 * Q - 2, (x1 - x0) * Q + 4, 4); });
  if (desenha.extra) desenha.extra(x, Q);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  await MAS.mtImg.carregar(new File([blob], 'paredes.png', {type:'image/png'})); await w(300);
};
const alinhar = async () => { await clicar('[data-act="mt-alin"]'); await clicar('[data-act="mt-alin-ok"]', 300); if (MAS.mtImg.alin()) await clicar('[data-act="mt-alin-ok"]', 300); };
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!E()) await clicar('[data-act="mt-nova"]');
const desenho = {
  chao:(i, j) => i >= 2 && i <= 27 && j >= 2 && j <= 17,
  tapete:(i, j) => i <= 7, /* a sala da esquerda tem um tapete de outra cor: a troca de cor não é parede */
  /* parede em pé na linha 14 com vão de 1 na fileira 9; parede deitada na linha 10 com vão de 3 (colunas 18 a 20); risco solto de 1 quadrado */
  paredes:[[14, 2, 14, 9], [14, 10, 14, 18], [14, 10, 18, 10], [21, 10, 28, 10], [4, 14, 5, 14]],
  extra:(x, Q) => { x.fillStyle = 'rgb(30,30,30)'; x.beginPath(); x.arc(10.5 * Q, 5.5 * Q, 5, 0, Math.PI * 2); x.fill(); }};
await imagem(30, 20, 30, desenho);

/* 1. sem alinhar: não procura */
await clicar('[data-act="mt-img-sug"]');
ok('1a. sem a grade alinhada, só a dica de alinhar (nada de paredes)', /Com 📐 Alinhar grade antes, o app também procura paredes finas/.test(($('.mt-lin') || {}).textContent || '') && !$('[data-mtimg-lin]') && MAS.mtImg.linhas() === null);
await clicar('[data-act="mt-img-sug-x"]');

/* 2. alinhada: acha as paredes */
await alinhar();
const m0 = cur().mapa, o = Math.round(A().dx);
ok('2a. grade alinhada (30 × 20 + borda)', m0.alinhada && m0.w === 32 && m0.h === 22 && o === 1, `${m0.w}×${m0.h} dx=${A().dx}`);
const t0 = performance.now(); $('[data-act="mt-img-sug"]').click(); const dt = performance.now() - t0; await w(250);
const L = MAS.mtImg.linhas(), tr = L ? L.trechos.map(t => t.join(',')).sort() : [];
const esperado = [[14, 2, 14, 9], [14, 10, 14, 18], [14, 10, 18, 10], [21, 10, 28, 10]].map(([a, b, c, d]) => [a + o, b + o, c + o, d + o].join(',')).sort();
ok('2b. a prévia mostra o bloco das paredes nas linhas, ligado', !!$('[data-mtimg-lin]') && $('[data-mtimg-lin]').checked && /4 trechos \(em vermelho\)/.test($('.mt-lin-n').textContent), ($('.mt-lin') || {}).textContent);
ok('2c. acha as 4 paredes, cada uma no lugar certo (os vãos ficam abertos)', JSON.stringify(tr) === JSON.stringify(esperado), JSON.stringify(tr) + ' lim=' + (L && Math.round(L.lim)) + ' med=' + (L && Math.round(L.med)));
ok('2d. linhas da grade, troca de cor do piso, mancha e risco solto de 1 quadrado não viram parede', L && L.trechos.length === 4 && L.pecas === 7 + 8 + 4 + 7, L && L.pecas + ' pedaços');
ok('2e. rápido', dt < 1500, Math.round(dt) + ' ms (abrir a prévia, com a análise)');
const sl = $('[data-mtimg="lsens"]'); sl.value = '-1'; sl.dispatchEvent(new Event('input', {bubbles:true})); await w(100);
const Lmenos = MAS.mtImg.linhas();
ok('2f. controle "menos / mais": no menos, as paredes fortes continuam', Lmenos && Lmenos.n === 4 && Lmenos.lim > L.lim && /4 trechos/.test($('.mt-lin-n').textContent), Lmenos && Math.round(Lmenos.lim));
sl.value = '0'; sl.dispatchEvent(new Event('input', {bubbles:true})); await w(100);

/* 3. usar (claro/escuro, sem amostras): a parede com vão de 1 separa; o vão de 3 junta */
await clicar('[data-act="mt-img-usar"]', 500);
const m = cur().mapa, sala = (i, j) => m.rooms.findIndex(r => [r, ...(r.partes || [])].some(q => i >= q.x && i < q.x + q.w && j >= q.y && j < q.y + q.h));
ok('3a. a planta traz as 4 paredes finas', (m.paredes || []).length === 4 && m.paredes.every(p => p.i && p.a && p.b), JSON.stringify((m.paredes || []).map(p => [...p.a, ...p.b])));
ok('3b. 2 salas: a da esquerda (com tapete) e a da direita (as duas metades ligadas pelo vão de 3)', m.rooms.length === 2 && sala(5, 5) >= 0 && sala(5, 5) === sala(10, 15) && sala(20, 5) >= 0 && sala(20, 5) === sala(20, 16) && sala(5, 5) !== sala(20, 5), m.rooms.length + ' salas: ' + [sala(5, 5), sala(10, 15), sala(20, 5), sala(20, 16)]);
ok('3c. o resumo conta as paredes finas e explica como corrigir', /4 paredes finas nas linhas/.test($('.mt-barra').textContent) && /Porta na linha/.test($('.mt-barra').textContent), ($('.mt-barra').textContent.match(/Planta sugerida[^]*?corredor/) || [''])[0]);
const PW = window.MESA_PAREDES, B = PW.bloq(m, () => true);
ok('3d. a parede barra o caminho, o vão não', !PW.passo(B, 14, 5, 1, 0) && PW.passo(B, 14, 10, 1, 0) && !PW.passo(B, 17, 10, 0, 1) && PW.passo(B, 20, 10, 0, 1));
await clicar('[data-act="mt-desfazer"]', 300);
ok('3e. Desfazer tira a planta e as paredes', !cur().mapa.rooms.length && !cur().mapa.paredes);

/* 4. desligar "procurar": como antes (uma sala só, sem paredes) */
await clicar('[data-act="mt-img-sug"]');
const cb = $('[data-mtimg-lin]'); cb.checked = false; cb.dispatchEvent(new Event('change', {bubbles:true})); await w(200);
ok('4a. desligado: sem contagem e com o aviso', !$('.mt-lin-n') && /Desligado/.test($('.mt-lin').textContent) && MAS.mtImg.linhas() === null);
await clicar('[data-act="mt-img-usar"]', 500);
ok('4b. sem procurar, a planta sai como antes: 1 sala, sem paredes finas', cur().mapa.rooms.length === 1 && !cur().mapa.paredes, cur().mapa.rooms.length + ' salas');
await clicar('[data-act="mt-desfazer"]', 300);

/* 5. com amostras (salas por área contínua): o vão de 1 separa, o vão de 3 junta */
await clicar('[data-act="mt-img-sug"]');
const cb2 = $('[data-mtimg-lin]'); cb2.checked = true; cb2.dispatchEvent(new Event('change', {bubbles:true})); await w(200);
await clicar('[data-act="mt-img-modo"][data-m="chao"]'); await tocar(5, 6); await tocar(12, 6); await tocar(22, 6);
await clicar('[data-act="mt-img-modo"][data-m="parede"]'); await tocar(1, 1); await tocar(30, 20);
ok('5a. com amostras, as paredes continuam sendo procuradas', MAS.mtImg.pisoAmos().amos && MAS.mtImg.linhas() && MAS.mtImg.linhas().n === 4, MAS.mtImg.linhas() && MAS.mtImg.linhas().n);
await clicar('[data-act="mt-img-usar"]', 500);
const m5 = cur().mapa, sala5 = (i, j) => m5.rooms.findIndex(r => [r, ...(r.partes || [])].some(q => i >= q.x && i < q.x + q.w && j >= q.y && j < q.y + q.h));
ok('5b. por área: 2 salas, separadas pela parede com vão de 1', m5.rooms.length === 2 && (m5.paredes || []).length === 4 && sala5(5, 5) !== sala5(20, 5) && sala5(20, 5) === sala5(20, 16) && sala5(5, 5) === sala5(12, 17), m5.rooms.length + ' salas: ' + [sala5(5, 5), sala5(12, 17), sala5(20, 5), sala5(20, 16)]);
/* ✅ Pronto: as duas salas se ligam pelo vão */
const lig = MAS.mt.ligacoes(m5, true).map(s => [...s]);
ok("5c. as duas salas se ligam pelo vão de 1 (o Pronto não reclama)", lig.length === 2 && lig[0].length === 1 && lig[1].length === 1, JSON.stringify(lig));
await clicar('[data-act="mt-desfazer"]', 300);

/* 6. imagem com poucos pixels por quadrado: não procura */
await imagem(30, 20, 8, {chao:desenho.chao, paredes:[[14, 2, 14, 18]]}); await alinhar(); await clicar('[data-act="mt-img-sug"]');
ok('6a. com menos de 10 px por quadrado, avisa e não procura', /poucos pixels por quadrado/.test(($('.mt-lin') || {}).textContent || '') && MAS.mtImg.linhas() === null, ($('.mt-lin') || {}).textContent);
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
