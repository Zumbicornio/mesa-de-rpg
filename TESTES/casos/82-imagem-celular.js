/* Imagem de referência e Sugerir planta no celular (tela: 390x844): os controles cabem na tela e funcionam com toque
   (spec DOCUMENTOS/mapa-de-imagem.md, Fase 4). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clicar = async (sel, ms = 300) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const cabe = sel => $$(sel).filter(el => el.offsetParent).every(el => { const r = el.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; });
const fora = sel => $$(sel).filter(el => el.offsetParent).filter(el => { const r = el.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).map(el => (el.dataset.act || el.dataset.mtimg || el.tagName) + ':' + Math.round(el.getBoundingClientRect().right));
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!MAS.mt.estado()) await clicar('[data-act="mt-nova"]');
const m = MAS.mt.cur().mapa, Q = 10, c = document.createElement('canvas'); c.width = m.w * Q; c.height = m.h * Q;
{ const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#eee'; x.fillRect(4 * Q, 4 * Q, 7 * Q, 6 * Q); x.fillRect(20 * Q, 4 * Q, 8 * Q, 7 * Q); x.fillRect(11 * Q, 6 * Q, 9 * Q, Q); }
ok('1. no celular, "Usar imagem de um mapa" cabe na tela', !!$('[data-mtimg-file]') && cabe('.mt-img label, .mt-img span'), fora('.mt-img label, .mt-img span').join(' '));
const blob = await new Promise(r => c.toBlob(r, 'image/png'));
await MAS.mtImg.carregar(new File([blob], 'p.png', {type:'image/png'})); await w(300);
ok('2. os ajustes da imagem cabem na tela', cabe('.mt-img input, .mt-img button, .mt-img label'), fora('.mt-img input, .mt-img button, .mt-img label').join(' '));
await clicar('[data-act="mt-img-sug"]');
ok('3. a prévia e os botões cabem na tela', !!$('.mt-sug') && cabe('.mt-sug input, .mt-sug select, .mt-sug button'), fora('.mt-sug input, .mt-sug select, .mt-sug button').join(' '));
{ const b = $('[data-act="mt-img-usar"]'), r = b.getBoundingClientRect(); ok('4. botões com altura boa para o dedo', r.height >= 26, Math.round(r.height) + ' px (o mesmo tamanho dos outros botões do editor)'); }
await clicar('[data-act="mt-img-usar"]', 500);
ok('5. Usar funciona no celular', MAS.mt.cur().mapa.rooms.length === 2);
$('.mt-barra').scrollIntoView(); await w(300);
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
