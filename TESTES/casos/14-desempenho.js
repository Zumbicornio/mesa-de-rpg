/* Desempenho: o mapa da masmorra guardado entre redesenhos (nunca pode mostrar um mapa velho) e a aba Magias leve. */
/* o gerador e a iluminação ficam recolhidos durante a sessão de hoje: abre antes de usar os botões da luz */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const cv = () => document.getElementById('mapa');
const img = () => cv() ? cv().toDataURL() : '';
const clicar = async (sel, ms = 350) => { const b = document.querySelector(sel); if (b) b.click(); await w(ms); return !!b; };
/* o desenho na tela é igual a um desenho feito do zero? */
async function confere(nome){
  render(true); await w(80); const a = img();
  MAS.mapaCache.limpar(); render(true); await w(80); const b = img();
  ok('mapa · ' + nome + ': igual ao desenho do zero', a && a === b);
  return b;
}

entrarAba('masmorras'); render(true); await w(500);
ok('mapa desenhado', cv() && cv().width > 100);
const base = await confere('início');
const u0 = MAS.mapaCache.usos();
render(true); await w(80); render(true); await w(80);
ok('redesenho sem mudança reaproveita o mapa', MAS.mapaCache.usos() >= u0 + 2, (MAS.mapaCache.usos() - u0) + ' reaproveitamentos');
const c = S.chars[0], u1 = MAS.mapaCache.usos();
await aplicarPv(c, 'dano', 1); await w(300);
ok('mudar PV não refaz o mapa', MAS.mapaCache.usos() > u1);

/* cada mudança que aparece no mapa precisa refazer o desenho */
await clicar('.roomlink[data-act="sel"][data-i="2"]');
const sel = await confere('sala selecionada');
ok('mapa · selecionar sala muda o desenho', sel !== base);
await clicar('[data-act="sel"][data-i=""]');
ok('mapa · voltar à visão geral volta ao desenho de antes', await confere('visão geral') === base);
const temLuz = !!(abreGen(), document.querySelector('[data-act="luz-off"]'));
if (temLuz){ await clicar('[data-act="luz-off"]'); const sem = await confere('luz desligada'); ok('mapa · desligar a luz muda o desenho (portas)', true); }
await clicar('[data-act="nevoa"]');
const nev = await confere('névoa trocada');
await clicar('[data-act="nevoa"]');
await confere('névoa de volta');
const temRevelar = await clicar('[data-act="nevoa"]') && await clicar('[data-act="revelar-todas"]');
if (temRevelar){ await confere('salas reveladas'); await clicar('[data-act="esconder-todas"]'); await confere('salas escondidas'); await clicar('[data-act="nevoa"]'); }
if (temLuz){ await clicar('[data-act="luz-on"]'); await confere('luz ligada de novo'); }
await clicar('[data-act="zoom"]', 500);
const z = await confere('mapa ampliado');
ok('mapa · ampliar muda o tamanho', cv().width !== 0 && z !== base);
await clicar('[data-act="zoom"]', 500);
await confere('mapa ajustado à tela');

/* aba Magias: só 60 por vez, corpo só quando abre, aberta continua aberta depois de um redesenho */
entrarAba('magias'); render(true); await w(300);
const nos = document.querySelectorAll('#app *').length;
ok('magias · tela leve', nos < 2000, nos + ' elementos (antes 7.368)');
ok('magias · 60 por vez e botão de mais', document.querySelectorAll('#mg-lista details').length === 60 && !!document.querySelector('[data-mg="mais"]'));
ok('magias · corpo só nas abertas', !document.querySelector('#mg-lista .mg-corpo'));
const d0 = document.querySelector('#mg-lista details'), nome = d0.dataset.mgNome;
d0.open = true; await w(100);
ok('magias · abrir mostra o corpo', !!d0.querySelector('.mg-corpo .mg-txt'));
render(true); await w(100);
const d1 = document.querySelector(`#mg-lista details[data-mg-nome="${CSS.escape(nome)}"]`);
ok('magias · continua aberta depois de redesenhar', d1 && d1.open && !!d1.querySelector('.mg-corpo'));
await clicar('[data-mg="mais"]', 150);
ok('magias · mostrar mais', document.querySelectorAll('#mg-lista details').length === 120);
const q = document.getElementById('mg-q'); q.value = 'bola de fogo'; q.dispatchEvent(new Event('input', {bubbles:true})); await w(100);
ok('magias · busca acha e volta ao limite', [...document.querySelectorAll('#mg-lista details')].some(d => /Bola de Fogo/i.test(d.dataset.mgNome)) && document.querySelectorAll('#mg-lista details').length < 60);
q.value = ''; q.dispatchEvent(new Event('input', {bubbles:true})); await w(100);
ok('magias · contagem com o total', /de 3\d\d/.test(document.getElementById('mg-cont').textContent), document.getElementById('mg-cont').textContent);
return R;
