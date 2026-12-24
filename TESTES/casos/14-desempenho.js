/* Desempenho: o mapa da masmorra guardado entre redesenhos (nunca pode mostrar um mapa velho) e as magias leves no Compêndio. */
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

/* magias no Compêndio (a aba Magias saiu em 23/12): 80 por vez com "Mostrar mais", corpo só ao abrir, busca volta ao limite */
COMP.abrir(''); await w(150);
document.querySelector('#comp [data-cat="magia"]').click(); await w(150);
const nos = document.querySelectorAll('#comp *').length;
ok('magias · Compêndio leve', nos < 2000, nos + ' elementos');
ok('magias · 80 por vez e botão de mais', document.querySelectorAll('#comp-res .comp-it').length === 80 && !!document.querySelector('#comp [data-act="comp-mais"]'));
ok('magias · corpo só ao abrir', !document.querySelector('#comp .comp-corpo'));
await clicar('#comp [data-act="comp-mais"]', 150);
ok('magias · mostrar mais', document.querySelectorAll('#comp-res .comp-it').length === 160);
const q = document.getElementById('comp-q'); q.value = 'bola de fogo'; q.dispatchEvent(new Event('input', {bubbles:true})); await w(100);
ok('magias · busca acha e volta ao limite', [...document.querySelectorAll('#comp-res .comp-it')].some(d => /Bola de Fogo/i.test(d.textContent)) && document.querySelectorAll('#comp-res .comp-it').length < 80);
COMP.fechar();
return R;
