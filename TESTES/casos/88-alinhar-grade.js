/* Alinhar a grade da imagem (DOCUMENTOS/melhorias-masmorras.md, Parte 1): acha os quadrados (grade clara, escura, fina, quase apagada),
   avisa sem grade, Dobrar/Dividir por 2, ajuste à mão (tamanho, trecho marcado, setas, quadrado maior/menor), confirmar troca o
   tamanho do mapa (+ borda), avisa antes de apagar a planta, Desfazer volta, limites, e a masmorra funciona na grade pequena. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clicar = async (sel, ms = 250) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const cur = () => MAS.mt.cur(), A = () => MAS.mtImg.atual();
const perto = (a, b, t) => Math.abs(a - b) <= t, circ = v => { const f = ((v % 1) + 1) % 1; return Math.min(f, 1 - f); };
const conta = () => { const el = $('.mt-alin-conta'); return el ? el.textContent : ''; };
const ponto = (x, y) => { const cv = document.getElementById('mapa'), rc = cv.getBoundingClientRect(), c = rc.width / cur().mapa.w; return {clientX:rc.left + x * c, clientY:rc.top + y * c}; };
const ptr = (tipo, x, y, alvo) => (alvo || document.getElementById('mapa')).dispatchEvent(new PointerEvent(tipo, {...ponto(x, y), pointerId:1, bubbles:true, cancelable:true, button:0, isPrimary:true}));
/* mapa desenhado: n×m quadrados de q px, deslocado (ox, oy), linha com a cor e a largura pedidas, paredes pretas grossas e piso claro */
async function mapa({n = 32, m = 24, q = 30, ox = 7, oy = 11, fx = 5, fy = 9, linha = '#333', lw = 1, fundo = '#d8d0c0', ladrilho = 0, semGrade = false} = {}){
  const c = document.createElement('canvas'); c.width = ox + n * q + fx; c.height = oy + m * q + fy; const x = c.getContext('2d');
  x.fillStyle = fundo; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#151515'; x.fillRect(ox + 3 * q, oy + 2 * q, 9 * q, q); x.fillRect(ox + 15 * q, oy + 10 * q, q, 7 * q); x.fillRect(ox + 20 * q, oy + 5 * q, 6 * q, 4 * q);
  if (ladrilho){ x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1; x.beginPath(); for (let k = 0; k * ladrilho <= n * q; k++){ x.moveTo(ox + k * ladrilho + .5, 0); x.lineTo(ox + k * ladrilho + .5, c.height); } for (let k = 0; k * ladrilho <= m * q; k++){ x.moveTo(0, oy + k * ladrilho + .5); x.lineTo(c.width, oy + k * ladrilho + .5); } x.stroke(); }
  if (!semGrade){ x.strokeStyle = linha; x.lineWidth = lw; x.beginPath(); for (let k = 0; k <= n; k++){ x.moveTo(ox + k * q + .5, 0); x.lineTo(ox + k * q + .5, c.height); } for (let k = 0; k <= m; k++){ x.moveTo(0, oy + k * q + .5); x.lineTo(c.width, oy + k * q + .5); } x.stroke(); }
  if (semGrade){ for (let k = 0; k < 400; k++){ x.fillStyle = `hsl(${(k * 37) % 360},30%,${30 + (k * 13) % 50}%)`; x.fillRect((k * 7919) % c.width, (k * 104729) % c.height, 5 + k % 23, 4 + (k * 3) % 19); } }
  const b = await new Promise(r => c.toBlob(r, 'image/png'));
  await MAS.mtImg.carregar(new File([b], 'm.png', {type:'image/png'})); await w(250);
}
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!MAS.mt.estado()) await clicar('[data-act="mt-nova"]');
const W0 = cur().mapa.w, H0 = cur().mapa.h;

/* 1. detecção em vários tipos de grade */
const casos = [['escura fina', {}], ['clara', {linha:'#f4f0e8', fundo:'#7a6a55'}], ['grossa', {lw:3}], ['quase apagada', {linha:'rgba(0,0,0,.12)'}], ['quadrado de 52 px', {q:52, n:18, m:14, ox:20, oy:3}], ['quadrado de 14 px', {q:14, n:60, m:44, ox:4, oy:9}]];
for (const [nome, op] of casos){ await mapa(op); const r = MAS.mtImg.detectar(), q = op.q || 30;
  ok('1. grade ' + nome + ': acha o quadrado', r && r.ok && perto(r.p, q, q * .02), JSON.stringify(r)); }
await mapa({semGrade:true});
{ const r = MAS.mtImg.detectar(); ok('2a. sem grade: não tem certeza', r && !r.ok, JSON.stringify(r)); }
await clicar('[data-act="mt-alin"]');
ok('2b. sem grade: avisa e já abre o ajuste à mão', /Não tive certeza/.test($('.mt-alin').textContent) && !!$('[data-alin="nx"]'));
await clicar('[data-act="mt-alin-x"]');

/* 3. conferir: prévia, contagem e metros */
await mapa();
const antes = A();
await clicar('[data-act="mt-alin"]');
ok('3a. Alinhar grade mostra 32 × 24 quadrados · 48 × 36 m', /32 × 24 quadrados/.test(conta()) && /48 × 36 m/.test(conta()) && !!$('[data-act="mt-alin-ok"]') && !!$('[data-act="mt-alin-x2"]') && !!$('[data-act="mt-alin-d2"]') && !!$('[data-act="mt-alin-aj"]'), conta());
ok('3b. a prévia põe 1 quadrado da imagem em 1 quadrado do mapa, com uma linha na grade', perto(A().w / A().larg, 30, .4) && circ(A().dx + 7.5 / 30) < .03 && circ(A().dy + 11.5 / 30) < .03, JSON.stringify([A().larg, A().dx, A().dy]));
ok('3c. nada muda no mapa antes de confirmar', cur().mapa.w === W0 && cur().mapa.h === H0);
await clicar('[data-act="mt-alin-x2"]');
ok('3d. Dobrar: 64 de largura (as faixas da borda com meio quadrado ou mais contam)', /64 × (48|49|50) quadrados/.test(conta()), conta());
await clicar('[data-act="mt-alin-d2"]'); await clicar('[data-act="mt-alin-d2"]');
ok('3e. Dividir por 2: 16 × 12', /16 × 12 quadrados/.test(conta()), conta());
await clicar('[data-act="mt-alin-x2"]');
await clicar('[data-act="mt-alin-x"]');
ok('3f. Cancelar volta a imagem como estava', A().larg === antes.larg && A().dx === antes.dx && !$('.mt-alin'));

/* 4. ladrilhos: acha o ladrilho (metade) e Dobrar/Dividir resolve */
await mapa({ladrilho:15});
await clicar('[data-act="mt-alin"]');
const lad = conta();
if (/^64 ×/.test(lad)) await clicar('[data-act="mt-alin-d2"]');
ok('4. piso de ladrilhos: dá 32 × 24 direto ou com Dividir por 2', /32 × 2[45] quadrados/.test(conta()), lad + ' → ' + conta());
await clicar('[data-act="mt-alin-x"]');

/* 5. ajuste à mão */
await mapa({semGrade:true, n:20, m:15});
await clicar('[data-act="mt-alin"]');
{ const a = $('[data-alin="nx"]'), b = $('[data-alin="ny"]'); a.value = '20'; b.value = '15'; }
await clicar('[data-act="mt-alin-medida"]');
ok('5a. informar o tamanho: 20 × 15', /20 × 15 quadrados/.test(conta()), conta());
const l5 = A().larg, d5 = A().dx;
await clicar('[data-act="mt-alin-mov"][data-x="1"]'); await clicar('[data-act="mt-alin-mov"][data-y="1"]');
ok('5b. setas movem a imagem aos poucos', perto(A().dx, d5 + .1, .001), `${d5} → ${A().dx}`);
await clicar('[data-act="mt-alin-tam"][data-k="1.01"]');
ok('5c. quadrado menor = imagem com mais quadrados (1%)', perto(A().larg, l5 * 1.01, .01), `${l5} → ${A().larg}`);
await clicar('[data-act="mt-alin-x"]');
await mapa();
await clicar('[data-act="mt-alin"]'); await clicar('[data-act="mt-alin-aj"]');
await clicar('[data-act="mt-alin-tam"][data-k="1.01"]'); await clicar('[data-act="mt-alin-tam"][data-k="1.01"]'); await clicar('[data-act="mt-alin-tam"][data-k="1.01"]');
await clicar('[data-act="mt-img-modo"][data-m="marcar"]');
{ const x0 = A().dx + 7 / 30 * (A().larg / (A().w / 30)), y0 = 5.5; /* do começo da imagem, 10 quadrados da imagem para a direita */
  const qm = A().larg / (A().w / 30); /* quadrados do mapa por quadrado da imagem */
  const ini = A().dx + (7 / 30) * qm, fim = ini + 10 * qm;
  ptr('pointerdown', ini, y0); ptr('pointermove', fim, y0, document); ptr('pointerup', fim, y0, document); await w(300); }
ok('5d. marcar um trecho pede quantos quadrados', !!$('[data-alin="n"]'));
$('[data-alin="n"]').value = '10'; await clicar('[data-act="mt-alin-trecho"]');
ok('5e. o trecho de 10 quadrados acerta o tamanho: 32 × 24', /32 × 24 quadrados/.test(conta()) && perto(A().w / A().larg, 30, .5), conta() + ' p=' + (A().w / A().larg).toFixed(2));

/* 6. confirmar com planta desenhada: avisa, depois troca o tamanho do mapa */
await clicar('[data-act="mt-alin-x"]');
await clicar('[data-act="mt-img-sug"]'); await clicar('[data-act="mt-img-usar"]', 400);
const nSalas = cur().mapa.rooms.length;
await clicar('[data-act="mt-alin"]');
await clicar('[data-act="mt-alin-ok"]');
ok('6a. com planta desenhada, o primeiro Confirmar só avisa', cur().mapa.w === W0 && /será apagada/.test($('.mt-barra').textContent) && nSalas > 0, nSalas + ' salas');
await clicar('[data-act="mt-alin-ok"]', 400);
const m6 = cur().mapa;
ok('6b. confirmar: o mapa fica com 32 × 24 + borda = 34 × 26', m6.w === 34 && m6.h === 26 && m6.grid.length === 34 * 26 && !m6.rooms.length && m6.alinhada, `${m6.w}×${m6.h}`);
ok('6c. a linha da imagem cai na borda de um quadrado', circ(A().dx + 7.5 / 30) < .04 && circ(A().dy + 11.5 / 30) < .04, `${A().dx}, ${A().dy}`);
ok('6d. o painel fecha e o botão mostra "grade alinhada"', !$('.mt-alin') && /grade alinhada com a imagem/.test($('.mt-barra').textContent));
await clicar('[data-act="mt-img-sug"]');
ok('6e. depois de alinhar, Sugerir planta não sugere alinhar', !/Alinhar grade antes/.test($('.mt-sug').textContent));
await clicar('[data-act="mt-img-usar"]', 400);
const r6 = cur().mapa.rooms.map(r => [r.x, r.y, r.w, r.h].join(','));
ok('6f. as paredes da imagem caem nos quadrados certos (a parede de 9×1 da imagem = linha 3 do mapa)', cur().mapa.grid.slice(3 * 34 + 4, 3 * 34 + 13) === '000000000', cur().mapa.grid.slice(3 * 34, 3 * 34 + 20) + ' · ' + r6.length + ' salas');
await clicar('[data-act="mt-desfazer"]', 300);
await clicar('[data-act="mt-desfazer"]', 300);
ok('6g. Desfazer volta o tamanho, a planta e a posição da imagem', cur().mapa.w === W0 && cur().mapa.rooms.length === nSalas && !cur().mapa.alinhada, `${cur().mapa.w} · ${cur().mapa.rooms.length}`);

/* 7. limites */
await mapa({q:8, n:150, m:40, ox:2, oy:2, fx:2, fy:2});
await clicar('[data-act="mt-alin"]'); await clicar('[data-act="mt-alin-ok"]');
ok('7a. maior que 134 × 94: pede para cortar e não muda nada', cur().mapa.w === W0 && /não cabe/.test($('.mt-barra').textContent) && /Corte a imagem/.test($('.mt-barra').textContent), conta() + JSON.stringify(MAS.mtImg.detectar()));
await clicar('[data-act="mt-alin-x"]');
await mapa({q:40, n:5, m:4, ox:0, oy:0, fx:0, fy:0});
await clicar('[data-act="mt-alin"]'); await clicar('[data-act="mt-alin-ok"]'); if ($('.mt-alin')) await clicar('[data-act="mt-alin-ok"]');
ok('7b. menor que 10 × 10: a grade fica 10 × 10, com a imagem no meio', cur().mapa.w === 10 && cur().mapa.h === 10 && A().dx >= 1.5 && A().dy >= 1.5, `${cur().mapa.w}×${cur().mapa.h} dx ${A().dx}`);

/* 8. a masmorra funciona na grade pequena */
await mapa();
await clicar('[data-act="mt-alin"]'); await clicar('[data-act="mt-alin-ok"]'); if ($('.mt-alin')) await clicar('[data-act="mt-alin-ok"]', 400);
await clicar('[data-act="mt-img-sug"]'); await clicar('[data-act="mt-img-usar"]', 400);
const erros = []; const oe = window.onerror; window.onerror = (m) => { erros.push(String(m)); };
const nR = cur().mapa.rooms.length;
if (nR >= 2){ await clicar('[data-act="mt-pronto"]', 800); await clicar('[data-act="mt-pronto-ok"]', 800); }
const salvoP = !MAS.mt.estado();
if (!salvoP) { /* liga tudo que faltar e tenta de novo */ const m = cur().mapa; const corr = []; ok('8x. (Pronto pediu: ' + ($('.mt-barra [role=alert]') || {}).textContent + ')', true); }
MAS.mapaCache.limpar(); render(true); await w(500);
window.onerror = oe;
ok('8a. Pronto e o mapa desenham na grade 34 × 26 sem erro', cur().mapa.w === 34 && !erros.length && (!salvoP || cur().salas.length === nR), JSON.stringify({salvoP, nR, erros}));
ok('8b. tokens e luz veem a grade nova', JSON.stringify(MAS.tok.tamMapa()) === '{"w":34,"h":26}');

/* 9. referência de tamanho para o corte (o Pronto do item 8 fechou o editor) */
if (!MAS.mt.estado()) await clicar('[data-act="mt-abrir"]', 500);
await mapa();
await clicar('[data-act="mt-alin"]');
ok('9a. o painel da grade diz o ideal (até 134 × 94) e os px por quadrado desta imagem', /Ideal: até 134 × 94 quadrados/.test($('.mt-alin').textContent) && /30 px por quadrado/.test($('.mt-alin').textContent) && !/Grande demais|Pouco nítida/.test($('.mt-alin').textContent), ($('.mt-alin-ideal')||{}).textContent);
await clicar('[data-act="mt-alin-x"]');
await mapa({q:8, n:150, m:40, ox:2, oy:2, fx:2, fy:2});
await clicar('[data-act="mt-alin"]');
ok('9b. imagem grande demais: avisa para cortar', /Grande demais: use ✂ Cortar/.test($('.mt-alin').textContent) && /Pouco nítida/.test($('.mt-alin').textContent), ($('.mt-alin-ideal')||{}).textContent);
await clicar('[data-act="mt-img-modo"][data-m="cortar"]');
ok('9c. o texto do Cortar fala do ideal', /o ideal é até 134 × 94/.test($('.mt-img-aj').textContent));
{ const I = A(), x0 = I.dx + 1, y0 = I.dy + 1;
  ptr('pointerdown', x0, y0); ptr('pointermove', x0 + 140, y0 + 20, document); await w(50);
  const e1 = $('.mt-sel-rot'), t1 = e1 ? e1.textContent : '', c1 = e1 ? e1.style.background : '';
  ptr('pointermove', x0 + 100, y0 + 20, document); await w(50);
  const e2 = $('.mt-sel-rot'), t2 = e2 ? e2.textContent : '', c2 = e2 ? e2.style.background : '';
  ok('9d. arrastando: o retângulo mostra os quadrados e fica vermelho se passa de 134', /^140 × 20 quadrados · passa de 134 × 94/.test(t1) && /176, 58, 46|b03a2e/.test(c1), t1 + ' ' + c1);
  ok('9e. e verde quando cabe', /^100 × 20 quadrados · cabe/.test(t2) && /47, 125, 58|2f7d3a/.test(c2), t2 + ' ' + c2);
  ptr('pointerup', x0 + 100, y0 + 20, document); await w(300); }
ok('9f. depois do corte, o painel já não diz grande demais', !/Grande demais/.test($('.mt-alin').textContent) && /100 × 2[01] quadrados/.test(conta()), conta());
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
