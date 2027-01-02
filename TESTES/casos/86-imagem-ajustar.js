/* Ajustar a imagem do mapa (pedido de 21/12): girar 90°, endireitar, cortar, mover, zoom (botão, rodinha e pinça),
   e o fundo: ajustar depois de guardar pede para guardar de novo; fundo nunca salvo é apagado do servidor ao trocar ou tirar. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clicar = async (sel, ms = 300) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const cv = () => document.getElementById('mapa'), M_ = () => MAS.mt.cur(), A = () => MAS.mtImg.atual();
const perto = (a, b, t = .6) => Math.abs(a - b) <= t;
const ponto = (x, y) => { const rc = cv().getBoundingClientRect(), c = rc.width / M_().mapa.w; return {clientX:rc.left + x * c, clientY:rc.top + y * c}; };
const ptr = (tipo, x, y, id = 1, alvo) => (alvo || cv()).dispatchEvent(new PointerEvent(tipo, {...ponto(x, y), pointerId:id, bubbles:true, cancelable:true, button:0, isPrimary:id === 1}));
const arrastar = async (a, b) => { ptr('pointerdown', a[0], a[1]); for (let k = 1; k <= 4; k++) ptr('pointermove', a[0] + (b[0] - a[0]) * k / 4, a[1] + (b[1] - a[1]) * k / 4, 1, document); ptr('pointerup', b[0], b[1], 1, document); await w(300); };
const vermelho = p => p && p[0] > 180 && p[1] < 80 && p[2] < 80;
const guardarFundo = async () => { const b = document.querySelector('[data-act="mt-img-fundo"]'); if (b) b.click(); for (let k = 0; k < 100; k++){ await new Promise(r => setTimeout(r, 100)); const x = document.querySelector('[data-act="mt-img-fundo"]'); if (!x || !x.disabled) break; } await new Promise(r => setTimeout(r, 200)); return !!b; };
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!MAS.mt.estado()) await clicar('[data-act="mt-nova"]');
const m = M_().mapa, Q = 10;
/* mesma planta do teste 81 (sala A 4–10 × 4–9, sala B 20–27 × 4–10, corredor y 6) + marca vermelha no canto de cima à esquerda */
const c = document.createElement('canvas'); c.width = m.w * Q; c.height = m.h * Q; const x = c.getContext('2d');
x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#eee';
x.fillRect(4 * Q, 4 * Q, 7 * Q, 6 * Q); x.fillRect(20 * Q, 4 * Q, 8 * Q, 7 * Q); x.fillRect(11 * Q, 6 * Q, 9 * Q, Q);
x.fillStyle = '#e00'; x.fillRect(0, 0, 2 * Q, 2 * Q);
const blob = await new Promise(r => c.toBlob(r, 'image/png'));
await MAS.mtImg.carregar(new File([blob], 'planta.png', {type:'image/png'})); await w(300);
const a0 = A();
ok('0. imagem aberta, sem giro nem corte', a0 && a0.larg === m.w && a0.rot === 0 && !a0.fino && !a0.corte, JSON.stringify(a0));
ok('1. botões: mover e zoom, cortar, 🔍＋/－, girar ↺/↻, endireitar', ['[data-act="mt-img-modo"][data-m="mover"]', '[data-act="mt-img-modo"][data-m="cortar"]', '[data-act="mt-img-zoom"][data-z="1.1"]', '[data-act="mt-img-zoom"][data-z="0.9090909"]', '[data-act="mt-img-girar"][data-g="1"]', '[data-act="mt-img-girar"][data-g="-1"]', '[data-mtimg-fino]'].every(s => !!$(s)) && !$('[data-act="mt-img-original"]'));

/* 2. girar */
const cx0 = a0.dx + a0.larg / 2, cy0 = a0.dy + a0.larg * a0.h / a0.w / 2;
await clicar('[data-act="mt-img-girar"][data-g="1"]');
const a1 = A(), cx1 = a1.dx + a1.larg / 2, cy1 = a1.dy + a1.larg * a1.h / a1.w / 2;
ok('2a. ↻ 90°: a imagem fica em pé (largura e altura trocam)', a1.rot === 1 && a1.w === a0.h && a1.h === a0.w, `${a1.w}×${a1.h}`);
ok('2b. a marca do canto de cima à esquerda vai para o canto de cima à direita', vermelho(MAS.mtImg.pixel(a1.w - 3, 3)) && !vermelho(MAS.mtImg.pixel(3, 3)), MAS.mtImg.pixel(a1.w - 3, 3) + '');
ok('2c. o centro e o tamanho dos quadrados não mudam', perto(cx1, cx0) && perto(cy1, cy0) && perto(a1.larg / a1.w, a0.larg / a0.w, .001), `${cx0},${cy0} → ${cx1},${cy1}`);
ok('2d. aparece "Desfazer ajustes"', !!$('[data-act="mt-img-original"]'));
await clicar('[data-act="mt-img-girar"][data-g="-1"]');
ok('2e. ↺ 90° volta como era', A().rot === 0 && A().w === a0.w && vermelho(MAS.mtImg.pixel(3, 3)));
await clicar('[data-act="mt-img-girar"][data-g="-1"]');
ok('2f. ↺ 90° a partir do normal: a marca vai para baixo à esquerda', A().rot === 3 && vermelho(MAS.mtImg.pixel(3, A().h - 3)));
await clicar('[data-act="mt-img-girar"][data-g="1"]');

/* 3. endireitar */
{ const r = $('[data-mtimg-fino]'); r.value = '10'; r.dispatchEvent(new Event('input', {bubbles:true})); await w(100); r.dispatchEvent(new Event('change', {bubbles:true})); await w(300); }
const a3 = A();
ok('3a. endireitar 10°: a imagem gira e cresce para caber a volta', a3.fino === 10 && a3.w > a0.w && a3.h > a0.h && /10°/.test($('.mt-img-aj').textContent), `${a3.w}×${a3.h}`);
ok('3b. os cantos que sobram ficam transparentes', MAS.mtImg.pixel(1, a3.h - 2)[3] < 30, MAS.mtImg.pixel(1, a3.h - 2) + '');
await clicar('[data-act="mt-img-original"]');
const a3b = A();
ok('3c. Desfazer ajustes: sem giro, sem corte, inteira no mapa', a3b.rot === 0 && !a3b.fino && !a3b.corte && a3b.w === a0.w && a3b.larg === a0.larg && a3b.dx === a0.dx && !$('[data-act="mt-img-original"]'));

/* 4. cortar mantém o lugar: a sala A continua em 4,4 e o resto some */
ok('4a. cortar muito pequeno avisa', /retângulo maior/.test(MAS.mtImg.cortar([5, 5], [5.1, 5.1])));
ok('4b. cortar a sala A', MAS.mtImg.cortar([3.5, 3.5], [11, 10.5]) === '');
const a4 = A();
ok('4c. o pedaço que sobra fica no mesmo lugar do mapa', perto(a4.dx, 3.5, .05) && perto(a4.dy, 3.5, .05) && perto(a4.larg, 7.5, .05) && a4.corte, JSON.stringify([a4.dx, a4.dy, a4.larg, a4.corte]));
render(); await w(200);
await clicar('[data-act="mt-img-sug"]'); await clicar('[data-act="mt-img-usar"]', 500);
ok('4d. a planta pelo claro e escuro acha só a sala A, no mesmo lugar', JSON.stringify(M_().mapa.rooms.map(r => [r.x, r.y, r.w, r.h])) === '[[4,4,7,6]]', JSON.stringify(M_().mapa.rooms.map(r => [r.x, r.y, r.w, r.h])));
await clicar('[data-act="mt-desfazer"]', 300);
await clicar('[data-act="mt-img-original"]');

/* 5. cortar arrastando no mapa */
await clicar('[data-act="mt-img-modo"][data-m="cortar"]');
ok('5a. modo cortar ligado e explicado', MAS.mt.estado().imgModo === 'cortar' && /o que fica dentro dele sobra/.test($('.mt-img-aj').textContent));
const n0 = M_().mapa.rooms.length;
await arrastar([19.5, 3.5], [28.5, 11.5]);
const a5 = A();
ok('5b. arrastar corta a imagem pelo retângulo e não desenha sala', a5.corte && perto(a5.dx, 19.5, .05) && perto(a5.larg, 9, .05) && M_().mapa.rooms.length === n0, JSON.stringify([a5.dx, a5.dy, a5.larg]));
ok('5c. depois do corte volta para a ferramenta', !MAS.mt.estado().imgModo && !$('[data-act="mt-img-modo"][aria-pressed="true"]'));
await clicar('[data-act="mt-img-original"]');

/* 6. mover arrastando, zoom pelo botão, rodinha e pinça */
await clicar('[data-act="mt-img-modo"][data-m="mover"]');
const b6 = A();
await arrastar([10, 10], [13, 12]);
ok('6a. arrastar move a imagem (3 para a direita, 2 para baixo)', perto(A().dx, b6.dx + 3, .1) && perto(A().dy, b6.dy + 2, .1) && M_().mapa.rooms.length === n0, `${b6.dx},${b6.dy} → ${A().dx},${A().dy}`);
ok('6b. os campos de número acompanham', perto(+$('[data-mtimg="dx"]').value, A().dx, .01));
const b7 = A(), c7 = [b7.dx + b7.larg / 2, b7.dy + b7.larg * b7.h / b7.w / 2];
await clicar('[data-act="mt-img-zoom"][data-z="1.1"]');
const a7 = A();
ok('6c. 🔍＋ aumenta 10% sem sair do centro', perto(a7.larg, b7.larg * 1.1, .02) && perto(a7.dx + a7.larg / 2, c7[0], .02), `${b7.larg} → ${a7.larg}`);
await clicar('[data-act="mt-img-zoom"][data-z="0.9090909"]');
ok('6d. 🔍－ volta', perto(A().larg, b7.larg, .02));
{ const b = A(); cv().dispatchEvent(new WheelEvent('wheel', {...ponto(5, 5), deltaY:-100, bubbles:true, cancelable:true})); await w(500);
  const a = A(), u0 = (5 - b.dx) / b.larg, u1 = (5 - a.dx) / a.larg;
  ok('6e. rodinha do mouse: zoom em volta do ponteiro', a.larg > b.larg * 1.05 && perto(u0, u1, .01), `${b.larg} → ${a.larg}`); }
{ const b = A(); ptr('pointerdown', 10, 8, 1); ptr('pointerdown', 14, 8, 2);
  ptr('pointermove', 9, 8, 1, document); ptr('pointermove', 15, 8, 2, document); ptr('pointerup', 9, 8, 1, document); ptr('pointerup', 15, 8, 2, document); await w(300);
  ok('6f. pinça com dois dedos: afastar aumenta (×1,5)', perto(A().larg, b.larg * 1.5, .1) && M_().mapa.rooms.length === n0, `${b.larg} → ${A().larg}`); }
await clicar('[data-act="mt-ferr"][data-f="sala"]');
ok('6g. escolher uma ferramenta desliga o modo da imagem', !MAS.mt.estado().imgModo);
await clicar('[data-act="mt-img-caber"]');

/* 10. fundo: ajustar depois de guardar pede para guardar de novo; trocar um fundo nunca salvo apaga o arquivo velho */
await guardarFundo();
ok('10a. guardado como fundo', A().fundo && !!M_().mapa.fundo);
await clicar('[data-act="mt-img-girar"][data-g="1"]');
ok('10b. girar depois de guardar: avisa e oferece "Trocar o fundo por esta"', !A().fundo && /A imagem mudou/.test($('.mt-barra').textContent) && /Trocar o fundo por esta/.test($('[data-act="mt-img-fundo"]').textContent));
const apagados = [], velho = MAS.fundo.trocarAssets({delete:async id => { apagados.push(id); }, upload:async () => ({id:'novo'})});
M_().mapa.fundo.asset = 'nunca-salvo';
await guardarFundo();
ok('10c. trocar um fundo que nunca foi salvo apaga o arquivo velho do servidor na hora', JSON.stringify(apagados) === '["nunca-salvo"]' && A().fundo && !!M_().mapa.fundo, JSON.stringify(apagados));
M_().mapa.fundo.asset = 'nunca-2';
await clicar('[data-act="mt-fundo-tirar"]', 300);
ok('10d. tirar um fundo que nunca foi salvo também apaga na hora', JSON.stringify(apagados) === '["nunca-salvo","nunca-2"]' && !M_().mapa.fundo, JSON.stringify(apagados));
MAS.fundo.trocarAssets(velho);
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
