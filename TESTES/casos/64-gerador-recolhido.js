/* Masmorras (pedido de 23/12): com uma masmorra aberta, o gerador fica recolhido em "＋ Nova masmorra" e a iluminação do mestre vira uma
   barra compacta logo acima do mapa (luz de cada um e explicações em "⚙ mais"). "Cada jogador vê só pelo próprio personagem" vem
   marcado (d.luz.indiv só desliga com false). Painel da direita com "Esconder painel". */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const clica = async (s, ms = 300) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
try {
await papel('Mestre'); entrarAba('masmorras'); render(true); await w(500);
const gen = () => $('details.gen-det');
ok('0. com uma masmorra aberta, o gerador fica recolhido em "＋ Nova masmorra" (o formulário continua na página)', gen() && !gen().open && /Nova masmorra/.test(gen().querySelector('summary').textContent) && !!gen().querySelector('[data-act="gerar"]') && !!gen().querySelector('[data-act="mt-nova"]'));
ok('1. a iluminação fica numa barra logo acima do mapa (fora do quadro do mapa)', !!$('.luz-painel .luzbar') && !$('.mapbox .luzbar') && $('.luz-painel').nextElementSibling && $('.luz-painel').nextElementSibling.classList.contains('mesa'));
ok('2. barra compacta: o dia a dia à vista; a luz de cada um e as explicações em "⚙ mais"', !!$('.luzbar [data-luz="amb"]') && !$('details.luz-mais').open && !!$('details.luz-mais [data-luz="indiv"]') && /Braseiros/.test($('details.luz-mais').textContent));
gen().open = true; await w(150); render(true); await w(300);
ok('3. abrir "Nova masmorra" fica aberto entre um desenho e outro', gen() && gen().open);
$('details.luz-mais').open = true; await w(150); render(true); await w(300);
ok('4. o "⚙ mais" também fica aberto', $('details.luz-mais') && $('details.luz-mais').open);
$('details.luz-mais').open = false; await w(150);
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
await clica('[data-act="sessao"]', 800);
ok('5. na sessão de hoje: o mesmo arranjo, com o mapa e a barra de iluminação', !!$('#mapa') && !!$('.luz-painel .luzbar') && !!gen() && !$('.gen-rec'));
const cx = $('[data-luz="indiv"]');
ok('6. "Cada jogador vê só pelo próprio personagem" vem marcado', cx && cx.checked);

/* jogador: com o padrão, vê pelo próprio personagem */
await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(500);
const barJ = () => ($('.luzbar') || {}).textContent || '';
ok('7. o jogador vê pelo próprio personagem (padrão)', /pelo seu personagem/.test(barJ()), barJ().slice(0, 140));

/* o mestre desmarca: todos veem o que o grupo vê */
await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(400);
{ const c = $('[data-luz="indiv"]'); c.checked = false; c.dispatchEvent(new Event('change', {bubbles:true})); await w(500); }
ok('8. desmarcado fica desmarcado', $('[data-luz="indiv"]') && !$('[data-luz="indiv"]').checked);
await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(500);
ok('9. e o jogador passa a ver o que o grupo vê', !!$('.luzbar') && !/pelo seu personagem/.test(barJ()), barJ().slice(0, 140));

/* painel da direita no computador, com "Esconder painel" (na visão do mestre: o jogador abre o mapa ampliado no token) */
await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(400);
const larg = () => ({m:Math.round($('#mapa').getBoundingClientRect().width), s:Math.round($('.mas .side').getBoundingClientRect().width), sx:Math.round($('.mas .side').getBoundingClientRect().left)});
{ const a = larg(); ok('11. no computador o painel fica à direita do mapa', a.s > 200 && a.sx > a.m, JSON.stringify(a)); }
await clica('[data-act="lado"]', 500);
{ const b = larg(); ok('12. "Esconder painel": o mapa ocupa a largura toda e o canvas acompanha', b.s === 0 && b.m > 1000 && $('#mapa').width >= b.m - 2 && /Mostrar painel/.test($('[data-act="lado"]').textContent), JSON.stringify(b) + ' canvas ' + $('#mapa').width); }
ok('13. a escolha fica guardada neste aparelho', localStorage.getItem('mesa-sem-lado') === '1');
await clica('[data-act="lado"]', 500);
{ const c = larg(); ok('14. "Mostrar painel" volta o painel à direita', c.s > 200 && localStorage.getItem('mesa-sem-lado') === '', JSON.stringify(c)); }
/* gerar outra recolhe o gerador de novo */
await clica('[data-act="gerar"]', 600); if ($('.dirty')) await clica('[data-act="gerar"]', 600);
ok('15. gerar outra recolhe o gerador de novo', $('details.gen-det') && !$('details.gen-det').open && !!$('#mapa'));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
