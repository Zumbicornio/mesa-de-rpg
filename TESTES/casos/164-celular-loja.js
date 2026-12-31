/* Loja no celular (tela: 390x844; mesa-loja.js + mesa-celular.js, pedido de 30/12): uma parte de cada vez, barra embaixo com as lojas da cidade,
   ⚙ para mudar a loja; na lista, as lojas vêm antes do sorteio. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], S2 = LOJA.teste.S;
const papel = async q => { $$('header button').find(b => b.textContent.trim() === q).click(); await w(350); };
const clica = async (s, ms = 200) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const parte = k => clica(`.cel-bts [data-lj="parte"][data-v="${k}"]`), txt = s => ($(s) || {textContent:''}).textContent.replace(/\s+/g, ' ').trim(), k = () => ($('.lj-parte') || {dataset:{}}).dataset.k;
const cx = s => $(s).getBoundingClientRect(), larg = () => document.documentElement.scrollWidth <= innerWidth, telas = () => document.documentElement.scrollHeight / innerHeight, loja = () => S2.lista[S2.id];
try {
await papel('Mestre'); entrarAba('loja'); render(true); await w(300);
ok('1. sem loja nenhuma, o sorteio aparece aberto', !!$('[data-lj="cidade"]') && !$('.lj-dob'));
{ const c = $('#lj-n-cidade'); c.value = 'Hardby'; c.dispatchEvent(new Event('change', {bubbles:true})); } await clica('[data-lj="cidade"]', 500);
ok('2. com lojas, elas vêm primeiro na tela e o sorteio fica recolhido', !!$('.lj-dob') && !$('.lj-dob').open && cx('.lj-card').top < 420 && larg(), Math.round(cx('.lj-card').top) + ' px');
ok('3. duas lojas por linha', Math.abs($$('.lj-card')[0].offsetTop - $$('.lj-card')[1].offsetTop) < 2);
await clica($$('.lj-card')[3], 300);

/* 1. a tela da loja */
ok('4. abre nos itens especiais, com a barra encostada nas abas', k() === 'itens' && !!$('.cel-bts .on[data-v="itens"]') && Math.abs(cx('.cel-pe').bottom - cx('#nav').top) <= 1);
ok('5. sem as mini abas do mestre e sem os campos na frente', !$('.sub-mestre') && !$('#lj-nome') && larg());
ok('6. nome, tipo, riqueza e se os jogadores veem', txt('.lj-tit h2') === loja().nome && !!$('.lj-tit .riq') && /Escondida/.test(txt('.lj-tit')), txt('.lj-tit'));
ok('7. botões do tamanho do dedo', $$('.cel-pe button,.cel-topo button').every(b => b.offsetHeight >= 40), $$('.cel-pe button,.cel-topo button').map(b => b.offsetHeight).join());
const T = {}; for (const b of $$('.cel-bts [data-lj="parte"]').map(b => b.dataset.v)){ await parte(b); T[b] = telas(); ok('8. ' + b + ': só esta parte, na largura', k() === b && larg() && !!$('.lj-parte .lj-sec'), T[b].toFixed(1) + ' telas'); }
ok('9. nenhuma parte passa de 2,2 telas (a loja tinha 5,2)', Object.values(T).every(x => x < 2.2), Object.values(T).map(x => x.toFixed(1)).join());
await parte('estoque'); window.scrollTo(0, 500); await parte('itens'); ok('10. trocar de parte volta ao começo', scrollY < 60, scrollY);

/* 2. as lojas da cidade */
{ const id = S2.id; ok('11. a barra diz qual loja da cidade é', /Hardby · loja 4 de \d+/.test(txt('.cel-l1 .cel-info')), txt('.cel-l1')); await parte('estoque'); await clica('.cel-l1 [aria-label^="Próxima"]'); ok('12. › abre a próxima loja, na mesma parte', S2.id !== id && k() === 'estoque' && /loja 5 de/.test(txt('.cel-l1'))); await clica('.cel-l1 [aria-label^="Loja anterior"]'); ok('13. ‹ volta', S2.id === id); }

/* 3. mestre: pôr item, ⚙ e trabalhos */
{ const n = loja().destaques.length; await parte('por'); await clica('[data-lj="add-sorteio"]'); ok('14. pôr um item leva para os itens', loja().destaques.length === n + 1 && k() === 'itens'); }
{ await clica('.lj details.dq summary', 150); ok('15. o item abre com a descrição e os botões do mestre', $('.lj details.dq').open && !!$('.dq-corpo [data-lj="trocar"]') && larg()); }
await clica('.cel-topo [data-v="opcoes"]'); ok('16. ⚙: campos, mostrar, sortear e apagar', k() === 'opcoes' && !!$('#lj-nome') && !!$('[data-lj="pub"]') && !!$('[data-lj="resortear"]') && !!$('[data-lj="apagar"]') && larg());
{ const n = $('#lj-nome'); n.focus(); n.value = 'Casa Nova'; n.dispatchEvent(new Event('change', {bubbles:true})); n.blur(); await w(250); ok('17. mudar o nome', loja().nome === 'Casa Nova' && txt('.lj-tit h2') === 'Casa Nova', txt('.lj-tit h2')); }
await clica('[data-lj="pub"]', 300); ok('18. mostrar aos jogadores', loja().pub === true && /Jogadores veem/.test(txt('.lj-tit')));
await clica('[data-lj="apagar"]'); ok('19. apagar pede um segundo toque', /Toque de novo/.test(txt('[data-lj="apagar"]')) && !!loja()); await clica('.cel-topo [data-v="opcoes"]'); ok('20. ⚙ de novo volta aos itens', k() === 'itens');
if ($('.cel-bts [data-v="trab"]')){ await parte('trab'); await clica('[data-lj="trab-mz"]'); ok('21. gerar masmorra de um pedido: o formulário cabe na largura', !!$('#lj-mz-nivel') && larg()); await clica('[data-lj="trab-mz-x"]'); } else ok('21. gerar masmorra de um pedido: o formulário cabe na largura', false, 'a loja de teste não tem trabalhos');
await clica('.cel-topo [data-lj="voltar"]'); ok('22. ‹ volta à lista, com as mini abas', !!$('.lj.lista') && !!$('.sub-mestre'));

/* 4. jogador: mesma tela, sem os botões do mestre */
await clica('[data-lj="cid-pub"]', 500); await papel('Jogador'); entrarAba('loja'); render(true); await w(300); await clica($$('.lj-card')[1], 300);
ok('23. o jogador vê as partes da loja, sem ⚙ nem Pôr item', k() === 'itens' && !$('[data-v="opcoes"]') && !$('[data-v="por"]') && !!$('.cel-bts [data-v="estoque"]') && larg(), $$('.cel-bts button').map(b => b.dataset.v).join());
await clica('.cel-l1 [aria-label^="Próxima"]'); ok('24. e anda pelas lojas da cidade', /loja 3 de/.test(txt('.cel-l1')), txt('.cel-l1')); await clica('.cel-l1 .cel-info'); ok('25. "Todas" volta à lista', !!$('.lj.lista') && !$('.cel-pe'));
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
