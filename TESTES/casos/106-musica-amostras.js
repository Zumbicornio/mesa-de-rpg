/* Música por ambiente, Fase 1 (spec DOCUMENTOS/musica-ambiente.md): motor de som e amostras. Cada um dos 15 ambientes, nos 3 climas,
   é desenhado sem tocar (OfflineAudioContext): não fica mudo, não estoura, sem NaN. Painel 🎵: volume, ligar/desligar, ouvir amostras. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], MU = window.MESA_MUSICA;
try {
if (!MU){ ok('0. módulo da música carregado', false); return R; }
const temas = MU.temas();
ok('0. os 15 temas do gerador têm ambiente', temas.length === 15 && ['cripta', 'caverna', 'fortaleza', 'templo', 'esgoto', 'covil', 'arcana', 'floresta', 'pantano', 'montanha', 'ermos', 'cidade', 'mansao', 'estalagem', 'docas'].every(k => temas.includes(k)), temas.join());

/* 1. cada ambiente em cada clima: som de verdade, sem estourar */
const tab = {}, ruins = [];
for (const tm of temas) for (const cl of MU.teste.CLIMAS){
  const r = await MU.teste.desenhar(tm, cl, 5); tab[tm + '/' + cl] = r;
  if (r.nan || r.pico >= .99 || r.rms < .004) ruins.push(tm + '/' + cl + ' pico ' + r.pico.toFixed(2) + ' rms ' + r.rms.toFixed(3) + (r.nan ? ' NaN' : '')); }
ok('1a. nenhum ambiente mudo, estourado ou com NaN (45 cenas)', !ruins.length, ruins.join('; ') || '45 cenas');
const rms = Object.values(tab).map(r => r.rms), mx = Math.max(...rms), mn = Math.min(...rms);
ok('1b. volumes parecidos entre as cenas (a mais alta até 6× a mais baixa)', mx / mn <= 6, 'mín ' + mn.toFixed(3) + ' máx ' + mx.toFixed(3));
R['1c. volume de cada cena (rms explorar/combate/chefe)'] = 'INFO · ' + temas.map(tm => tm + ' ' + MU.teste.CLIMAS.map(cl => tab[tm + '/' + cl].rms.toFixed(3)).join('/')).join(' · ');

/* 2. painel 🎵 */
const abrir = async () => { $('[data-mus="abrir"]').click(); await w(200); };
ok('2a. botão 🎵 no topo', !!$('header [data-mus="abrir"]') || !!$('[data-mus="abrir"]'));
await abrir();
ok('2b. painel: ligar, volume, ambientes e os 3 climas', !!$('.mus-menu [data-mus="ligar"]') && !!$('#mus-vol') && $$('#mus-amb option').filter(o => o.value).length === 15 && $$('[data-mus="clima"]').length === 3);
{ const s = $('#mus-amb'); s.value = 'floresta'; s.dispatchEvent(new Event('change', {bubbles:true})); await w(150); }
ok('2c. escolher Floresta toca Floresta · Explorar', JSON.stringify(MU.teste.estado().alvo) === JSON.stringify({tema:'floresta', clima:'explorar'}) && /Floresta selvagem · Explorar/.test($('#mus-agora').textContent), JSON.stringify(MU.teste.estado().alvo));
$$('[data-mus="clima"]').find(b => b.dataset.clima === 'combate').click(); await w(200);
ok('2d. Combate troca o clima e fica marcado', MU.teste.estado().alvo.clima === 'combate' && $('[data-mus="clima"][data-clima="combate"]').getAttribute('aria-pressed') === 'true');
{ const v = $('#mus-vol'); v.value = 30; v.dispatchEvent(new Event('input', {bubbles:true})); await w(50); }
ok('2e. volume guardado neste aparelho', MU.teste.estado().vol === .3 && localStorage.getItem('mesa-musica-vol') === '0.3');
$('[data-mus="ligar"]').click(); await w(200);
ok('2f. desligar neste aparelho: guarda e o botão mostra 🔇', MU.ligado() === false && localStorage.getItem('mesa-musica') === '0' && /🔇/.test($('[data-mus="abrir"]').textContent));
$('[data-mus="ligar"]').click(); await w(200);
$('[data-mus="parar"]').click(); await w(200);
ok('2g. Parar: nada tocando', MU.teste.estado().alvo === null && /nada/.test($('#mus-agora').textContent));
document.body.click(); await w(200);
ok('2h. clicar fora fecha o painel', !$('.mus-menu') && MU.aberto() === false);
MU.volume(.6);
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
