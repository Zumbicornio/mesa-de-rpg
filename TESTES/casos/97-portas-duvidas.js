/* Portas parecidas, dúvidas e pincel (DOCUMENTOS/melhorias-masmorras.md, Parte 3, B4 e B5). Imagem com paredes pretas nas linhas e 4
   portas marrons (2 em pé, 2 deitadas), uma mesa no meio de um quadrado e uma janela azul na parede (não são portas) e uma mancha
   cinza de tom no meio do caminho (dúvida). Tocar numa porta acha as outras 3, em pé e deitadas; só as confirmadas entram na planta.
   Os quadrados em dúvida aparecem em amarelo; o pincel corrige e vira amostra. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clicar = async (sel, ms = 250) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const cur = () => MAS.mt.cur(), E = () => MAS.mt.estado(), A = () => MAS.mtImg.atual();
const cv = () => document.getElementById('mapa');
const ptf = (tipo, fx, fy) => { const c = cv(), rc = c.getBoundingClientRect(), q = rc.width / cur().mapa.w;
  c.dispatchEvent(new PointerEvent(tipo, {clientX:rc.left + fx * q, clientY:rc.top + fy * q, bubbles:true, pointerId:1, button:0, pointerType:'mouse'})); };
const tocar = async (fx, fy) => { ptf('pointerdown', fx, fy); document.dispatchEvent(new PointerEvent('pointerup', {...(() => { const c = cv(), rc = c.getBoundingClientRect(), q = rc.width / cur().mapa.w; return {clientX:rc.left + fx * q, clientY:rc.top + fy * q}; })(), pointerId:1, bubbles:true})); await w(200); };
const arrastar = async pts => { ptf('pointerdown', ...pts[0]); for (const p of pts.slice(1)) ptf('pointermove', ...p); const l = pts[pts.length - 1], c = cv(), rc = c.getBoundingClientRect(), q = rc.width / cur().mapa.w;
  document.dispatchEvent(new PointerEvent('pointerup', {clientX:rc.left + l[0] * q, clientY:rc.top + l[1] * q, pointerId:1, bubbles:true})); await w(250); };
const NX = 30, NY = 20, Q = 30;
const chao = (i, j) => i >= 2 && i <= 27 && j >= 2 && j <= 17, cinza = (i, j) => i >= 20 && i <= 22 && j >= 3 && j <= 5;
const PORTAS = [['v', 10, 5], ['v', 10, 13], ['h', 15, 10], ['h', 24, 10]]; /* em pé: linha x=10, fileira j; deitada: linha y=10, coluna i */
const imagem = async () => {
  const c = document.createElement('canvas'); c.width = NX * Q; c.height = NY * Q; const x = c.getContext('2d'), im = x.createImageData(c.width, c.height);
  let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let py = 0; py < c.height; py++) for (let px = 0; px < c.width; px++){ const o = (py * c.width + px) * 4, i = Math.floor(px / Q), j = Math.floor(py / Q), z = (rnd() - .5) * 30;
    const cor = !chao(i, j) ? [40, 38, 45] : cinza(i, j) ? [125, 125, 125] : [215 + z, 205 + z, 185 + z];
    im.data[o] = cor[0]; im.data[o + 1] = cor[1]; im.data[o + 2] = cor[2]; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0);
  x.fillStyle = 'rgb(150,150,150)'; for (let X = 0; X <= NX; X++) x.fillRect(X * Q, 0, 1, c.height); for (let Y = 0; Y <= NY; Y++) x.fillRect(0, Y * Q, c.width, 1);
  x.fillStyle = 'rgb(25,25,25)'; x.fillRect(10 * Q - 2, 2 * Q - 2, 4, 16 * Q + 4); x.fillRect(10 * Q - 2, 10 * Q - 2, 18 * Q + 4, 4);
  /* portas: retângulo marrom com contorno escuro e uma maçaneta, centrado na linha */
  PORTAS.forEach(([t, a, b]) => { const L = .8 * Q, G = .3 * Q, cx = t === 'v' ? a * Q : (a + .5) * Q, cy = t === 'v' ? (b + .5) * Q : b * Q, w2 = t === 'v' ? G : L, h2 = t === 'v' ? L : G;
    x.fillStyle = 'rgb(140,90,45)'; x.fillRect(cx - w2/2, cy - h2/2, w2, h2); x.strokeStyle = 'rgb(45,28,12)'; x.lineWidth = 1.5; x.strokeRect(cx - w2/2, cy - h2/2, w2, h2);
    x.fillStyle = 'rgb(230,200,90)'; x.beginPath(); x.arc(cx + (t === 'v' ? 0 : L*.3), cy + (t === 'v' ? L*.3 : 0), 2, 0, Math.PI*2); x.fill(); });
  x.fillStyle = 'rgb(140,90,45)'; x.fillRect(5.2 * Q, 6.2 * Q, .6 * Q, .6 * Q);              /* mesa no meio de um quadrado */
  x.fillStyle = 'rgb(150,200,235)'; x.fillRect(10 * Q - 3, 16.1 * Q, 6, .8 * Q);              /* janela azul na parede em pé, fileira 16 */
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  await MAS.mtImg.carregar(new File([blob], 'portas.png', {type:'image/png'})); await w(300);
};
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!E()) await clicar('[data-act="mt-nova"]');
await imagem();

/* 1. sem alinhar: sem busca de portas; as dúvidas já aparecem */
await clicar('[data-act="mt-img-sug"]');
ok('1a. sem a grade alinhada, não há busca de portas', !$('.mt-port'));
await clicar('[data-act="mt-img-sug-x"]');
await clicar('[data-act="mt-alin"]'); await clicar('[data-act="mt-alin-ok"]', 300); if (MAS.mtImg.alin()) await clicar('[data-act="mt-alin-ok"]', 300);
const o = Math.round(A().dx);
ok('1b. grade alinhada (30 × 20 + borda)', cur().mapa.alinhada && cur().mapa.w === 32 && o === 1, `${cur().mapa.w} dx=${A().dx}`);
await clicar('[data-act="mt-img-sug"]');
ok('1c. a prévia mostra a busca de portas', !!$('.mt-port') && /Tocar numa porta/.test($('.mt-port').textContent));

/* 2. exemplo: a porta em pé da fileira 5 */
const k = ([t, a, b]) => t === 'v' ? 'v' + (a + o) + ',' + (b + o) : 'h' + (a + o) + ',' + (b + o);
await clicar('[data-act="mt-img-modo"][data-m="porta"]');
await tocar(10 + o, 5 + o + .5);
const P1 = MAS.mtImg.portas(), achou = P1 ? P1.ach.map(e => e.k).sort() : [], esperado = PORTAS.slice(1).map(k).sort();
ok('2a. o toque vira o exemplo', P1 && P1.ex === k(PORTAS[0]), JSON.stringify(P1 && P1.ex));
ok('2b. acha as outras 3 portas, em pé e deitadas, e nada mais (mesa e janela ficam de fora)', JSON.stringify(achou) === JSON.stringify(esperado), JSON.stringify(P1 && P1.ach) + ' · ' + (E() && E().msg));
ok('2c. nenhuma confirmada ainda (só o exemplo); o texto diz isso', P1 && !P1.ok.length && JSON.stringify(P1.conf) === JSON.stringify([k(PORTAS[0])]) && /3 parecidas · 1 confirmada/.test($('.mt-port').textContent), ($('.mt-port-n') || {}).textContent);

/* 3. confirmar */
await tocar(15 + o + .5, 10 + o);
ok('3a. tocar numa achada confirma', MAS.mtImg.portas().ok.join() === k(PORTAS[2]), MAS.mtImg.portas().ok.join());
await tocar(15 + o + .5, 10 + o);
ok('3b. tocar de novo desconfirma', !MAS.mtImg.portas().ok.length);
await clicar('[data-act="mt-porta-todas"]');
ok('3c. ✔ Confirmar todas', MAS.mtImg.portas().ok.length === 3 && /4 confirmadas/.test($('.mt-port-n').textContent), ($('.mt-port-n') || {}).textContent);
await clicar('[data-act="mt-porta-nenhuma"]');
ok('3d. ✖ Nenhuma', !MAS.mtImg.portas().ok.length);
const sl = $('[data-mtimg="portaSens"]'); sl.value = '1'; sl.dispatchEvent(new Event('input', {bubbles:true})); await w(100);
const nMais = MAS.mtImg.portas().ach.length; sl.value = '-1'; sl.dispatchEvent(new Event('input', {bubbles:true})); await w(100);
const nMenos = MAS.mtImg.portas().ach.length; sl.value = '0'; sl.dispatchEvent(new Event('input', {bubbles:true})); await w(100);
ok('3e. o controle "menos / mais" muda quantas aparecem', nMais >= 3 && nMenos <= 3, nMenos + ' / ' + nMais);
await tocar(5.5 + o, 6.5 + o);
ok('3f. toque longe das linhas: pede para tocar na porta', /Toque bem em cima de uma porta/.test(E().msg) && MAS.mtImg.portas().ex === k(PORTAS[0]), E().msg);

/* 4. usar: só as confirmadas viram porta; a parede achada sai dali */
await clicar('[data-act="mt-porta-todas"]');
await clicar('[data-act="mt-img-usar"]', 500);
const m = cur().mapa, PW = window.MESA_PAREDES, chv = p => PW.chave(p.a[0], p.a[1], p.b[0], p.b[1]);
ok('4a. as 4 portas entram como portas na linha', JSON.stringify((m.portasL || []).map(chv).sort()) === JSON.stringify(PORTAS.map(k).sort()) && m.portasL.every(p => p.t === 'normal'), JSON.stringify((m.portasL || []).map(chv)));
const pc = PW.pecas(m), q = s => pc.find(x => x.k === s) || {};
ok('4b. a porta toma o lugar da parede achada na linha', q(k(PORTAS[0])).p && q('v' + (10 + o) + ',' + (4 + o)).w != null, JSON.stringify([q(k(PORTAS[0])).p ? 'porta' : '-', q('v' + (10 + o) + ',' + (4 + o)).w]));
const lig = MAS.mt.ligacoes(m, true).map(s => [...s].length);
ok('4c. as salas separadas pelas paredes ficam ligadas pelas portas', m.rooms.length >= 3 && lig.every(n => n >= 1), m.rooms.length + ' salas · ' + JSON.stringify(lig));
ok('4d. o resumo conta as portas', /4 portas da busca por portas parecidas/.test($('.mt-barra').textContent));
await clicar('[data-act="mt-desfazer"]', 300);
ok('4e. Desfazer tira as portas', !cur().mapa.portasL && !cur().mapa.rooms.length);

/* 5. exemplo de novo tira a busca; linha comum como exemplo não acha portas */
await clicar('[data-act="mt-img-sug"]'); await clicar('[data-act="mt-img-modo"][data-m="porta"]');
await tocar(10 + o, 5 + o + .5);
ok('5a. tocar no exemplo tira a busca', !MAS.mtImg.portas());
await tocar(6 + o, 8 + o + .5);
ok('5b. linha comum (sem porta) como exemplo: quase nada parecido (a textura do chão não engana)', MAS.mtImg.portas() && MAS.mtImg.portas().ex === 'v' + (6 + o) + ',' + (8 + o) && MAS.mtImg.portas().ach.length < 5, JSON.stringify(MAS.mtImg.portas() && MAS.mtImg.portas().ach));
await tocar(6 + o, 8 + o + .5);
await clicar('[data-act="mt-img-modo"][data-m="porta"]');

/* 6. dúvidas e pincel */
const cz = []; for (let j = 3; j <= 5; j++) for (let i = 20; i <= 22; i++) cz.push((j + o) * cur().mapa.w + i + o);
const P6 = MAS.mtImg.pisoAmos();
ok('6a. a mancha cinza fica em dúvida (amarelo); o chão claro não', cz.every(c => P6.D[c]) && !P6.D[(8 + o) * cur().mapa.w + 5 + o] && P6.nd >= 9 && P6.nd < 40, P6.nd + ' em dúvida');
ok('6b. a prévia conta as dúvidas e mostra o pincel', /9 em dúvida \(amarelo\)|em dúvida \(amarelo\)/.test($('.mt-sug').textContent) && !!$('[data-mtimg="vies"], [data-mtimg="limiar"]') && !!$('[data-act="mt-img-modo"][data-m="pparede"]') && /em amarelo/.test($('.mt-duv-n').textContent), $('.mt-duv-n').textContent);
await clicar('[data-act="mt-img-modo"][data-m="pparede"]');
await arrastar([[20 + o + .5, 3 + o + .5], [22 + o + .5, 3 + o + .5], [22 + o + .5, 4 + o + .5], [20 + o + .5, 4 + o + .5], [20 + o + .5, 5 + o + .5], [22 + o + .5, 5 + o + .5]]);
const P7 = MAS.mtImg.pisoAmos();
ok('6c. o pincel de parede pinta e tira a dúvida (ainda sem amostra de chão: tom claro/escuro)', cz.every(c => !P7.P[c] && !P7.D[c]) && MAS.mtImg.pinta().parede.length === 9 && !P7.amos, JSON.stringify(MAS.mtImg.pinta()).slice(0, 80));
await clicar('[data-act="mt-img-modo"][data-m="pchao"]');
await arrastar([[4 + o + .5, 12 + o + .5], [6 + o + .5, 12 + o + .5]]);
const P8 = MAS.mtImg.pisoAmos();
ok('6d. com pincel de chão e de parede, a sugestão usa os quadrados pintados como amostras', P8.amos && MAS.mtImg.pinta().chao.length === 3 && cz.every(c => !P8.P[c]) && P8.P[(8 + o) * cur().mapa.w + 5 + o] === 1 && P8.P[o * cur().mapa.w] === 0, P8.n + ' de chão · ' + P8.nd + ' dúvidas');
ok('6e. botão Limpar pincel com a conta', /Limpar pincel \(12\)/.test($('.mt-pincel').textContent));
await clicar('[data-act="mt-pinta-limpar"]');
ok('6f. Limpar pincel volta ao de antes', !MAS.mtImg.pinta() && !MAS.mtImg.pisoAmos().amos && cz.every(c => MAS.mtImg.pisoAmos().D[c]));
await clicar('[data-act="mt-img-girar"][data-g="1"]', 400);
ok('6g. girar a imagem tira o pincel e as portas', !MAS.mtImg.pinta() && !MAS.mtImg.portas());
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
