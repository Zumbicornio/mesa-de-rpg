/* Gerador recolhido na sessão de hoje e visão individual por padrão:
   com a masmorra da sessão aberta, o gerador e a iluminação do mestre ficam num quadro recolhido ("Mostrar" / "Recolher");
   fora da sessão aparecem como antes. "Cada jogador vê só pelo próprio personagem" vem marcado (d.luz.indiv só desliga com false). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const clica = async (s, ms = 300) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
try {
await papel('Mestre'); entrarAba('masmorras'); render(true); await w(500);
ok('0. fora da sessão: gerador e iluminação à vista, sem botão de recolher', !!$('[data-act="gerar"]') && !$('[data-act="gen-fechar"]') && !$('.gen-rec') && !!$('.luz-painel'));
ok('1. a iluminação do mestre saiu de baixo do mapa e foi para junto do gerador', !$('.mapbox .luzbar') && !!$('.luz-painel .luzbar'));
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
await clica('[data-act="sessao"]', 800);
ok('2. na sessão de hoje o gerador e a iluminação ficam recolhidos', !!$('.gen-rec') && !$('[data-act="gerar"]') && !$('.luzbar') && /Gerador e iluminação/.test($('.gen-rec').textContent), ($('.gen-rec') || {}).textContent);
ok('3. o mapa continua lá', !!$('#mapa'));
await clica('[data-act="gen-abrir"]');
ok('4. "Mostrar" abre o gerador e a iluminação', !!$('[data-act="gerar"]') && !!$('.luz-painel') && !!$('[data-act="gen-fechar"]') && !$('.gen-rec'));
const cx = $('[data-luz="indiv"]');
ok('5. "Cada jogador vê só pelo próprio personagem" vem marcado', cx && cx.checked);
await clica('[data-act="gen-fechar"]');
ok('6. "Recolher" fecha de novo', !!$('.gen-rec') && !$('[data-act="gerar"]'));

/* jogador: com o padrão, vê pelo próprio personagem */
await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(500);
const barJ = () => ($('.luzbar') || {}).textContent || '';
ok('7. o jogador vê pelo próprio personagem (padrão)', /pelo seu personagem/.test(barJ()), barJ().slice(0, 140));

/* o mestre desmarca: todos veem o que o grupo vê */
await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(400);
await clica('[data-act="gen-abrir"]');
{ const c = $('[data-luz="indiv"]'); c.checked = false; c.dispatchEvent(new Event('change', {bubbles:true})); await w(500); }
ok('8. desmarcado fica desmarcado', $('[data-luz="indiv"]') && !$('[data-luz="indiv"]').checked);
await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(500);
ok('9. e o jogador passa a ver o que o grupo vê', !!$('.luzbar') && !/pelo seu personagem/.test(barJ()), barJ().slice(0, 140));

/* encerrada a sessão, o gerador volta a aparecer sem recolher */
await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(400);
await clica('[data-act="sessao"]', 800);
ok('10. fora da sessão o gerador aparece de novo, sem o quadro recolhido', !!$('[data-act="gerar"]') && !$('.gen-rec') && !$('[data-act="gen-fechar"]'));

/* painel da direita no computador, com "Esconder painel" */
const larg = () => ({m:Math.round($('#mapa').getBoundingClientRect().width), s:Math.round($('.mas .side').getBoundingClientRect().width), sx:Math.round($('.mas .side').getBoundingClientRect().left)});
{ const a = larg(); ok('11. no computador o painel fica à direita do mapa', a.s > 200 && a.sx > a.m, JSON.stringify(a)); }
await clica('[data-act="lado"]', 500);
{ const b = larg(); ok('12. "Esconder painel": o mapa ocupa a largura toda e o canvas acompanha', b.s === 0 && b.m > 1000 && $('#mapa').width >= b.m - 2 && /Mostrar painel/.test($('[data-act="lado"]').textContent), JSON.stringify(b) + ' canvas ' + $('#mapa').width); }
ok('13. a escolha fica guardada neste aparelho', localStorage.getItem('mesa-sem-lado') === '1');
await clica('[data-act="lado"]', 500);
{ const c = larg(); ok('14. "Mostrar painel" volta o painel à direita', c.s > 200 && localStorage.getItem('mesa-sem-lado') === '', JSON.stringify(c)); }
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
