/* Vãos e pontes no celular (tela: 390x844): as ferramentas cabem na tela, a ponte abre o painel com o toque e a página não passa da largura. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms)), ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), P = window.MESA_PONTES;
const cabe = sel => [...document.querySelectorAll(sel)].every(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= 391; });
try {
entrarAba('masmorras'); render(true); await w(500);
$('[data-act="gen-ir"]').click(); await w(250); $('[data-act="mt-nova"]').click(); await w(250); if (!MAS.mt.estado()){ $('[data-act="mt-nova"]').click(); await w(250); }
$('[data-act="mt-ferr"][data-f="vao"]').click(); await w(200); $('[data-act="mt-vao-op"][data-v="a"]').click(); await w(200);
ok('1. Vão, Ponte e as opções cabem na tela', cabe('[data-act="mt-ferr"][data-f="vao"], [data-act="mt-ferr"][data-f="ponte"], [data-act="mt-vao-op"], #mt-vao-alt'));
MAS.mt.sala([3, 3], [8, 8]); MAS.mt.sala([12, 3], [17, 8]); const m = MAS.mt.cur().mapa;
for (let y = 4; y <= 7; y++) for (const x of [9, 10, 11]) P.pintar(m, x, y, 'a12', () => false); P.por(m, [8, 5], [12, 5], 'corda'); render(true); await w(200);
$('[data-act="mt-pronto"]').click(); await w(300); $('[data-act="mt-pronto-ok"]').click(); await w(500);
const d = MAS.tok.mapaTeste(), c = $('#mapa'); c.scrollIntoView({block:'center'}); await w(200);
{ const rc = c.getBoundingClientRect(), q = rc.width / d.mapa.w; c.dispatchEvent(new MouseEvent('click', {clientX:rc.left + 10.5*q, clientY:rc.top + 5.5*q, bubbles:true})); await w(400); }
ok('2. tocar na ponte abre o painel, com os botões na tela', !!$('[data-act="pte-estado"]') && cabe('[data-act="pte-estado"], [data-act="pte-x"]'));
ok('3. a página não passa da largura', document.documentElement.scrollWidth <= 391, document.documentElement.scrollWidth);
$('[data-act="pte-estado"][data-e="levantada"]').click(); await w(400); ok('4. levantar funciona', d.mapa.pontes[0].e === 'levantada');
$('#mapa').scrollIntoView({block:'center'}); await w(200);
} catch (e){ ok('erro no caso', false, (e && e.stack || e).toString().slice(0, 300)); }
return R;
