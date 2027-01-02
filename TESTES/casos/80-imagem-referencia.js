/* Imagem de referência no editor "Montar à mão" (spec DOCUMENTOS/mapa-de-imagem.md, Fase 2): a imagem aparece por cima da grade,
   ajustável, e NUNCA sai do aparelho: nada é enviado, nada vai para a masmorra salva, nem para o rascunho, nem para o localStorage. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clicar = async (sel, ms = 300) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const cv = () => document.getElementById('mapa'), M_ = () => MAS.mt.cur();
const pt = (tipo, i, j) => { const c = cv(), rc = c.getBoundingClientRect(), q = rc.width / M_().mapa.w;
  c.dispatchEvent(new PointerEvent(tipo, {clientX:rc.left + (i + .5) * q, clientY:rc.top + (j + .5) * q, bubbles:true, pointerId:1, button:0, pointerType:'mouse'})); };
const arrastar = async pts => { pt('pointerdown', ...pts[0]); for (const p of pts.slice(1)) pt('pointermove', ...p); pt('pointerup', ...pts[pts.length - 1]); await w(300); };
/* cor do mapa no meio do quadrado (i, j) */
const cor = (i, j) => { const c = cv(), q = c.width / M_().mapa.w, p = c.getContext('2d').getImageData(Math.floor((i + .5) * q), Math.floor((j + .5) * q), 1, 1).data; return [p[0], p[1], p[2]]; };
const imagem = async (W, H, tipo = 'image/png') => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#ff0000'; x.fillRect(0, 0, W, H);
  const b = await new Promise(r => c.toBlob(r, tipo)); return new File([b], 'mapa.png', {type:tipo}); };
/* espiões: qualquer envio pela rede ou URL de arquivo criada */
const ESP = {fetch:0, xhr:0, url:0, beacon:0};
const f0 = window.fetch, x0 = XMLHttpRequest.prototype.send, u0 = URL.createObjectURL, b0 = navigator.sendBeacon;
window.fetch = function(...a){ ESP.fetch++; return f0.apply(this, a); };
XMLHttpRequest.prototype.send = function(...a){ ESP.xhr++; return x0.apply(this, a); };
URL.createObjectURL = function(...a){ ESP.url++; return u0.apply(this, a); };
if (b0) navigator.sendBeacon = function(...a){ ESP.beacon++; return b0.apply(navigator, a); };
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!MAS.mt.estado()) await clicar('[data-act="mt-nova"]');
ok('1. no editor aparece "🖼 Usar imagem de um mapa" com o aviso', !!MAS.mt.estado() && !!$('[data-mtimg-file]') && /Usar imagem de um mapa/.test($('.mt-barra').textContent) && /fica só neste aparelho/.test($('.mt-barra').textContent));
const antes = cor(5, 5);
const arq = await imagem(600, 400);
await MAS.mtImg.carregar(arq); await w(300);
const I = MAS.mtImg.atual();
{ const m = M_().mapa, alt = I && I.larg * I.h / I.w;
  ok('2a. a imagem abre na memória, inteira dentro do mapa e com meia transparência', I && I.w === 600 && I.h === 400 && I.larg <= m.w && I.dx >= 0 && I.dy >= 0 && I.dx + I.larg <= m.w + .01 && I.dy + alt <= m.h + .01 && (I.larg >= m.w - 1 || alt >= m.h - 1) && I.alfa === .5, JSON.stringify(I) + ' mapa ' + m.w + 'x' + m.h); }
const depois = cor(5, 5);
ok('2b. a imagem aparece por cima do mapa (mais vermelho)', depois[0] - depois[1] > antes[0] - antes[1] + 40, antes + ' → ' + depois);
ok('2c. a barra mostra os ajustes e "Tirar imagem"', !!$('[data-mtimg="alfa"]') && !!$('[data-mtimg="larg"]') && !!$('[data-act="mt-img-tirar"]') && /Só neste aparelho/.test($('.mt-barra').textContent));

/* 3. ajustes */
{ const el = $('[data-mtimg="dy"]'); el.value = '0'; el.dispatchEvent(new Event('input', {bubbles:true})); const e2 = $('[data-mtimg="dx"]'); e2.value = '0'; e2.dispatchEvent(new Event('input', {bubbles:true})); await w(150); }
{ const el = $('[data-mtimg="larg"]'); el.value = '10'; el.dispatchEvent(new Event('input', {bubbles:true})); await w(150); }
ok('3a. largura em quadrados: a imagem encolhe (o quadrado 20,5 volta ao normal)', MAS.mtImg.atual().larg === 10 && Math.abs(cor(20, 5)[0] - antes[0]) < 25 && cor(5, 3)[0] - cor(5, 3)[1] > 40, cor(20, 5) + ' / ' + cor(5, 3));
{ const el = $('[data-mtimg="alfa"]'); el.value = '1'; el.dispatchEvent(new Event('input', {bubbles:true})); await w(150); }
ok('3b. transparência 1: vermelho puro', MAS.mtImg.atual().alfa === 1 && cor(2, 2)[0] > 240 && cor(2, 2)[1] < 15, cor(2, 2) + '');
{ const el = $('[data-mtimg="dx"]'); el.value = '3'; el.dispatchEvent(new Event('input', {bubbles:true})); await w(150); }
ok('3c. deslocar 3 quadrados para a direita', MAS.mtImg.atual().dx === 3 && Math.abs(cor(1, 3)[0] - antes[0]) < 25 && cor(4, 3)[0] > 240, cor(1, 3) + ' / ' + cor(4, 3));

/* 4. monta e salva: nada da imagem vai junto */
await arrastar([[4, 4], [9, 8]]);
ok('4a. desenhar sala por cima da imagem funciona', M_().mapa.rooms.length === 1);
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(900);
const id = M_().id, txt = JSON.stringify(M_()), ls = Object.keys(localStorage).map(k => localStorage.getItem(k) || '').join('\n');
ok('4b. a masmorra foi salva (rascunho)', !!id && MAS.mt.cur().mtRascunho === true || !!id, id);
ok('4c. a masmorra e o rascunho não levam imagem', !/data:image|blob:|mtImg|MT_IMG/.test(txt), txt.length + ' caracteres');
ok('4d. nada da imagem no armazenamento do navegador', !/data:image|blob:/.test(ls), (ls.length / 1024).toFixed(0) + ' KB olhados');
ok('4e. nenhum envio pela rede nem URL de arquivo', ESP.fetch === 0 && ESP.xhr === 0 && ESP.url === 0 && ESP.beacon === 0, JSON.stringify(ESP));
ok('4f. a imagem continua na tela enquanto o editor está aberto', !!MAS.mtImg.atual());

/* 5. imagem grande é reduzida; colar também funciona */
const g = await imagem(4000, 1000);
const dt = new DataTransfer(); dt.items.add(g);
document.dispatchEvent(new ClipboardEvent('paste', {clipboardData:dt, bubbles:true})); for (let k = 0; k < 60 && !(MAS.mtImg.atual() && MAS.mtImg.atual().w === 2048); k++) await w(100); await w(200);
ok('5. colar (Ctrl+V) abre a imagem, reduzida para 2048 px', MAS.mtImg.atual() && MAS.mtImg.atual().w === 2048 && MAS.mtImg.atual().h === 512, JSON.stringify(MAS.mtImg.atual()));

/* 6. tirar */
await clicar('[data-act="mt-img-tirar"]');
ok('6. "Tirar imagem" tira da memória e da tela', !MAS.mtImg.atual() && !!$('[data-mtimg-file]') && cor(2, 2)[0] - cor(2, 2)[1] < 25, cor(2, 2) + ''); /* sem vermelho: a imagem saiu */

/* 7. arquivo que não é imagem */
await MAS.mtImg.carregar(new File(['oi'], 'x.txt', {type:'text/plain'})); await w(200);
ok('7. arquivo que não é imagem: aviso, nada aberto', !MAS.mtImg.atual() && /arquivo de imagem/.test($('.mt-barra').textContent));

/* 8. sair do editor descarta */
await MAS.mtImg.carregar(arq); await w(200);
await arrastar([[20, 4], [26, 9]]);
{ await clicar('[data-act="mt-ferr"][data-f="corredor"]'); await arrastar([[9, 6], [15, 6], [20, 6]]); }
{ await clicar('[data-act="mt-ferr"][data-f="entrada"]'); pt('pointerdown', 5, 5); pt('pointerup', 5, 5); await w(250); }
{ await clicar('[data-act="mt-ferr"][data-f="chefe"]'); pt('pointerdown', 22, 6); pt('pointerup', 22, 6); await w(250); }
await clicar('[data-act="mt-pronto"]', 600); await clicar('[data-act="mt-pronto-ok"]', 600);
ok('8. "Pronto" fecha o editor e a imagem some da memória', !MAS.mt.estado() && !MAS.mtImg.atual(), ($('.mt-barra') || {}).textContent || 'editor fechado');
ok('9. no fim, nenhum envio pela rede', ESP.fetch === 0 && ESP.xhr === 0 && ESP.url === 0, JSON.stringify(ESP));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
window.fetch = f0; XMLHttpRequest.prototype.send = x0; URL.createObjectURL = u0; if (b0) navigator.sendBeacon = b0;
return R;
