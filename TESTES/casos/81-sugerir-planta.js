/* Sugerir a planta pela imagem (spec DOCUMENTOS/mapa-de-imagem.md, Fase 3): duas salas brancas e um corredor sobre fundo preto,
   desenhados no próprio teste. Prévia em verde, "Usar" monta as salas e o corredor pelo editor, Desfazer volta, os controles mudam o chão. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clicar = async (sel, ms = 300) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const cv = () => document.getElementById('mapa'), M_ = () => MAS.mt.cur();
const cor = (i, j) => { const c = cv(), q = c.width / M_().mapa.w, p = c.getContext('2d').getImageData(Math.floor((i + .5) * q), Math.floor((j + .5) * q), 1, 1).data; return [p[0], p[1], p[2]]; };
const ESP = {fetch:0, url:0}; const f0 = window.fetch, u0 = URL.createObjectURL;
window.fetch = function(...a){ ESP.fetch++; return f0.apply(this, a); }; URL.createObjectURL = function(...a){ ESP.url++; return u0.apply(this, a); };
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!MAS.mt.estado()) await clicar('[data-act="mt-nova"]');
const m = M_().mapa, Q = 10;
/* sala A: x 4–10, y 4–9 (7×6); sala B: x 20–27, y 4–10 (8×7); corredor: y 6, x 11–19 (9 quadrados) */
const c = document.createElement('canvas'); c.width = m.w * Q; c.height = m.h * Q; const x = c.getContext('2d');
x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#eee';
x.fillRect(4 * Q, 4 * Q, 7 * Q, 6 * Q); x.fillRect(20 * Q, 4 * Q, 8 * Q, 7 * Q); x.fillRect(11 * Q, 6 * Q, 9 * Q, Q);
const blob = await new Promise(r => c.toBlob(r, 'image/png'));
await MAS.mtImg.carregar(new File([blob], 'planta.png', {type:'image/png'})); await w(300);
ok('0. imagem aberta com a largura do mapa', MAS.mtImg.atual() && MAS.mtImg.atual().larg === m.w, JSON.stringify(MAS.mtImg.atual()));
ok('1a. botão ✨ Sugerir planta', await clicar('[data-act="mt-img-sug"]'));
const p = MAS.mtImg.piso();
ok('1b. prévia: os 107 quadrados de chão, limite entre o escuro e o claro', p && p.n === 42 + 56 + 9 && p.t > 17 && p.t < 238, JSON.stringify(p));
ok('1c. a prévia aparece em verde no mapa e o texto diz quantos', cor(6, 6)[1] > cor(6, 6)[0] + 30 && /107 quadrados de chão/.test($('.mt-barra').textContent), cor(6, 6) + '');
ok('1d. controles "mais chão / mais parede" e "o chão é claro / escuro"', !!$('[data-mtimg="limiar"]') && !!$('[data-mtimg-sel="claro"]') && !!$('[data-act="mt-img-usar"]'));

/* 2. o chão escuro inverte */
{ const s = $('[data-mtimg-sel="claro"]'); s.value = '0'; s.dispatchEvent(new Event('change', {bubbles:true})); await w(300); }
const inv = MAS.mtImg.piso();
ok('2. "o chão é escuro": o fundo vira chão', inv && inv.n === (m.w - 2) * (m.h - 2) - 107, JSON.stringify(inv));
{ const s = $('[data-mtimg-sel="claro"]'); s.value = '1'; s.dispatchEvent(new Event('change', {bubbles:true})); await w(300); }

/* 3. "mais parede" no máximo: nenhum chão, e Usar avisa */
{ const r = $('[data-mtimg="limiar"]'); r.value = '255'; r.dispatchEvent(new Event('input', {bubbles:true})); await w(200); }
ok('3a. no extremo "mais parede" não sobra chão', MAS.mtImg.piso().n === 0 && /0 quadrados de chão/.test($('.mt-sug').textContent));
await clicar('[data-act="mt-img-usar"]');
ok('3b. Usar sem chão avisa e não muda nada', M_().mapa.rooms.length === 0 && /Nenhum chão na sugestão/.test($('.mt-barra').textContent));
{ const r = $('[data-mtimg="limiar"]'); r.value = '128'; r.dispatchEvent(new Event('input', {bubbles:true})); await w(200); }

/* 4. usar */
await clicar('[data-act="mt-img-usar"]', 500);
const rs = M_().mapa.rooms.map(r => [r.x, r.y, r.w, r.h].join(',')).sort();
ok('4a. as duas salas viram salas do editor, no lugar certo', JSON.stringify(rs) === JSON.stringify(['20,4,8,7', '4,4,7,6']), JSON.stringify(rs));
const G = M_().mapa.grid, corr = [...Array(9)].map((_, k) => G[6 * m.w + 11 + k]).join('');
ok('4b. o corredor vira corredor', corr === '222222222' && G.split('').filter(v => v === '2').length === 9, corr);
ok('4c. o editor marca entrada e chefe e mostra o resumo', !!MAS.mt.estado().ent && !!MAS.mt.estado().chefe && /Planta sugerida: 2 salas e 9 quadrados de corredor/.test($('.mt-barra').textContent), ($('.mt-barra').textContent.match(/Planta sugerida[^.]*/) || [''])[0]);
ok('4d. a prévia sai', !MAS.mtImg.atual().prev && !$('.mt-sug'));

/* 5. desfazer volta à planta de antes (vazia) */
await clicar('[data-act="mt-desfazer"]', 400);
ok('5. Desfazer volta ao que era', M_().mapa.rooms.length === 0 && !/[12]/.test(M_().mapa.grid));
await clicar('[data-act="mt-img-sug"]'); await clicar('[data-act="mt-img-usar"]', 500);

/* 6. imagem deslocada: a sugestão acompanha */
await clicar('[data-act="mt-desfazer"]', 300);
{ const el = $('[data-mtimg="dx"]'); el.value = '2'; el.dispatchEvent(new Event('input', {bubbles:true})); await w(200); }
await clicar('[data-act="mt-img-sug"]'); await clicar('[data-act="mt-img-usar"]', 500);
ok('6. com a imagem 2 quadrados para a direita, as salas também andam', JSON.stringify(M_().mapa.rooms.map(r => r.x).sort((a, b) => a - b)) === JSON.stringify([6, 22]), JSON.stringify(M_().mapa.rooms.map(r => [r.x, r.y, r.w, r.h])));

/* 7. Pronto funciona com a planta sugerida; nada saiu do aparelho */
await clicar('[data-act="mt-pronto"]', 700); await clicar('[data-act="mt-pronto-ok"]', 700);
ok('7a. Pronto preenche as salas e fecha o editor (a imagem some)', !MAS.mt.estado() && !MAS.mtImg.atual() && M_().salas.length === 2, M_().salas.map(s => s.tipo).join(','));
ok('7b. nenhum envio e nenhuma URL de arquivo', ESP.fetch === 0 && ESP.url === 0, JSON.stringify(ESP));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
window.fetch = f0; URL.createObjectURL = u0;
return R;
