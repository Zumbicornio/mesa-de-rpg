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

/* 2. painel 🎵 do mestre (sem masmorra na sessão): escolher para a mesa toda, pausar, volume, desligar neste aparelho */
const abrir = async () => { $('[data-mus="abrir"]').click(); await w(200); };
const situ = () => ($('#mus-agora') || {}).textContent || '';
ok('2a. botão 🎵 no topo', !!$('[data-mus="abrir"]'));
await abrir();
ok('2b. painel do mestre: ligar, volume e Automática/Escolher/Pausar (Automática marcada)', !!$('.mus-menu [data-mus="ligar"]') && !!$('#mus-vol') && $$('[data-mus="modo"]').length === 3 && $('[data-mus="modo"][data-modo="auto"]').getAttribute('aria-pressed') === 'true' && /nenhuma masmorra na sessão/.test(situ()), situ());
$('[data-mus="modo"][data-modo="escolha"]').click(); await w(250);
ok('2c. Escolher mostra os 15 ambientes e os 3 climas', $$('#mus-amb option').length === 15 && $$('[data-mus="clima"]').length === 3);
{ const sl = $('#mus-amb'); sl.value = 'floresta'; sl.dispatchEvent(new Event('change', {bubbles:true})); await w(250); }
ok('2d. escolher Floresta: toca Floresta · Explorar, escolhida pelo mestre', JSON.stringify(MU.teste.estado().alvo) === JSON.stringify({tema:'floresta', clima:'explorar'}) && /Floresta selvagem · Explorar \(escolhida pelo mestre\)/.test(situ()), situ());
$$('[data-mus="clima"]').find(b => b.dataset.clima === 'combate').click(); await w(250);
ok('2e. Combate troca o clima e fica marcado', MU.teste.estado().alvo.clima === 'combate' && $('[data-mus="clima"][data-clima="combate"]').getAttribute('aria-pressed') === 'true');
{ const v = $('#mus-vol'); v.value = 30; v.dispatchEvent(new Event('input', {bubbles:true})); await w(50); }
ok('2f. volume guardado neste aparelho', MU.teste.estado().vol === .3 && localStorage.getItem('mesa-musica-vol') === '0.3');
$('[data-mus="ligar"]').click(); await w(200);
ok('2g. desligar neste aparelho: guarda e o botão mostra 🔇', MU.ligado() === false && localStorage.getItem('mesa-musica') === '0' && /🔇/.test($('[data-mus="abrir"]').textContent));
$('[data-mus="ligar"]').click(); await w(200);
$('[data-mus="modo"][data-modo="pausa"]').click(); await w(250);
ok('2h. Pausar: nada tocando, pausada pelo mestre', MU.teste.estado().alvo === null && /pausada pelo mestre/.test(situ()), situ());
$('[data-mus="modo"][data-modo="auto"]').click(); await w(250);
ok('2i. Automática sem masmorra na sessão: silêncio', MU.teste.estado().alvo === null && /nenhuma masmorra/.test(situ()), situ());
document.body.click(); await w(200);
ok('2j. clicar fora fecha o painel', !$('.mus-menu') && MU.aberto() === false);
MU.volume(.6);
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
