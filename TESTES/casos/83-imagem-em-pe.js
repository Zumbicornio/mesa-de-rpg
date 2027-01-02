/* Foto em pé (como as do celular) abre INTEIRA no mapa, sem cortar embaixo, e "⤢ Caber inteira" volta a encaixar depois de mexer
   (tela: 390x844). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clicar = async (sel, ms = 300) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const cabeInteira = (I, m) => { const alt = I.larg * I.h / I.w; return I.dx >= 0 && I.dy >= 0 && I.dx + I.larg <= m.w + .01 && I.dy + alt <= m.h + .01; };
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!MAS.mt.estado()) await clicar('[data-act="mt-nova"]');
const m = MAS.mt.cur().mapa, c = document.createElement('canvas'); c.width = 900; c.height = 1600;
{ const x = c.getContext('2d'); x.fillStyle = '#f00'; x.fillRect(0, 0, 900, 1600); }
const blob = await new Promise(r => c.toBlob(r, 'image/png'));
await MAS.mtImg.carregar(new File([blob], 'foto.png', {type:'image/png'})); await w(300);
let I = MAS.mtImg.atual(), alt = I.larg * I.h / I.w;
ok('1. foto em pé abre inteira dentro do mapa (altura usa o mapa todo)', cabeInteira(I, m) && alt >= m.h - 1, JSON.stringify(I) + ' mapa ' + m.w + 'x' + m.h + ' altura ' + alt.toFixed(1));
ok('2. fica centralizada na largura', Math.abs(I.dx - (m.w - I.larg) / 2) <= .5, 'dx ' + I.dx);
ok('3. tem o botão "Caber inteira"', !!$('[data-act="mt-img-caber"]'));
{ const el = $('[data-mtimg="larg"]'); el.value = String(m.w); el.dispatchEvent(new Event('input', {bubbles:true})); await w(150); }
ok('4. com a largura do mapa a foto passaria da borda de baixo', !cabeInteira(MAS.mtImg.atual(), m));
await clicar('[data-act="mt-img-caber"]');
I = MAS.mtImg.atual();
ok('5. "Caber inteira" encaixa de novo', cabeInteira(I, m) && +$('[data-mtimg="larg"]').value === I.larg, JSON.stringify(I));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
