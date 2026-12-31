/* Mapa do mundo no celular (tela: 390x844; mapa-mundo.js + mesa-celular.js, pedido de 30/12): o mapa ocupa a tela, as ferramentas ficam numa fila
   que desliza embaixo e as opções sobem numa folha; o jogador vê o mapa na tela toda. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], T = MUNDO.teste, m = () => T.S.m;
const papel = async q => { $$('header button').find(b => b.textContent.trim() === q).click(); await w(350); };
const clica = async (s, ms = 200) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const ferr = k => clica(`.cel-pe [data-mm="ferr"][data-v="${k}"]`), txt = s => ($(s) || {textContent:''}).textContent.replace(/\s+/g, ' ').trim();
const cx = s => $(s).getBoundingClientRect(), cabe = () => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1;
const mundo = async () => { entrarAba('mundo'); render(true); await w(300); };
/* toque (ou arrasto) no tabuleiro, em pixels da tela */
const dedo = async (alvo, x, y, dx = 0, dy = 0) => { const o = (t, a, b) => new PointerEvent(t, {bubbles:true, cancelable:true, pointerId:7, pointerType:'touch', isPrimary:true, button:0, clientX:a, clientY:b});
  alvo.dispatchEvent(o('pointerdown', x, y)); for (let i = 1; i <= 4 && (dx || dy); i++){ $('.mm-svg').dispatchEvent(o('pointermove', x + dx * i / 4, y + dy * i / 4)); } $('.mm-svg').dispatchEvent(o('pointerup', x + dx, y + dy)); await w(250); };
const meio = () => { const v = T.S.vb, r = cx('.mm-svg'); return {x:v.x + v.w / 2, y:v.y + v.h / 2, k:Math.min(r.width / v.w, r.height / v.h)}; };
try {
await papel('Mestre'); await mundo();
ok('1. sem mapa nenhum, o formulário aparece aberto', !!$('[data-mm="novo"]') && !$('.mm-dob'));
{ const n = $('[data-mmf="novo-nome"]'); n.value = 'Reino do Teste'; n.dispatchEvent(new Event('input', {bubbles:true})); } await clica('[data-mm="novo"]', 500);

/* 1. a tela */
ok('2. o mapa começa no alto e a página cabe numa tela', cx('.ccel-mapa').top < 110 && cx('.ccel-mapa').height > 500 && cabe(), Math.round(cx('.ccel-mapa').top) + ' px, altura ' + Math.round(cx('.ccel-mapa').height));
ok('3. a barra encosta nas abas de baixo e não tapa o mapa', Math.abs(cx('.cel-pe').bottom - cx('#nav').top) <= 1 && cx('.ccel-mapa').bottom <= cx('.cel-pe').top);
ok('4. o mapa enche a altura da tela', T.S.vb.h <= $('.mm-svg').viewBox.baseVal.height + 1 && Math.abs(meio().k * T.S.vb.h - cx('.mm-svg').height) < 2 && Math.abs(T.S.vb.w * meio().k - cx('.mm-svg').width) < 2);
ok('5. as 8 ferramentas numa fila que desliza, com o brilho à direita', $$('.cel-desl [data-mm="ferr"]').length === 8 && $('.cel-desl .cel-bts').scrollWidth > $('.cel-desl .cel-bts').clientWidth && /dir/.test($('.cel-desl').className), $('.cel-desl').className);
ok('6. botões do tamanho do dedo', $$('.cel-pe button,.cel-topo button,.mm-zoom button').every(b => b.offsetHeight >= 40), $$('.cel-pe button,.cel-topo button,.mm-zoom button').map(b => b.offsetHeight).join());
ok('7. sem a tela do computador (painel de lado e dica por cima do mapa)', !$('.mm-ed') && !$('.mm-side') && getComputedStyle($('.mm-dica')).display === 'none');

/* 2. folha: abre, encolhe o mapa sem perder o lugar, fecha ao escolher */
await ferr('sel'); const a = meio(); await ferr('carimbo'); const b = meio();
ok('8. Peças: a folha sobe, o mapa encolhe e continua à vista', !!$('.cel-folha') && cx('.ccel-mapa').height >= 150 && cx('.ccel-mapa').bottom <= cx('.cel-folha').top + 1 && cabe(), Math.round(cx('.ccel-mapa').height) + ' px');
ok('9. o meio do mapa e a escala não mudam', Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1 && Math.abs(a.k - b.k) < .01, a.k.toFixed(3) + ' e ' + b.k.toFixed(3));
await clica('.cel-folha [data-mm="cat"][data-v="fortes"]'); ok('10. trocar de grupo de peças não fecha a folha', !!$('.cel-folha [data-v="castelo"]'));
await clica('.cel-folha [data-mm="peca"][data-v="castelo"]'); ok('11. escolher a peça fecha a folha e mostra o que está na mão', !$('.cel-folha') && T.S.peca === 'castelo' && /Castelo/.test(txt('.cel-l1')), txt('.cel-l1'));
{ const r = cx('.mm-svg'); await dedo($('.mm-svg'), r.left + 150, r.top + 420); ok('12. tocar no mapa põe a peça', m().pecas.length === 1 && m().pecas[0].t === 'castelo'); }
await ferr('carimbo'); ok('13. tocar de novo na ferramenta ligada abre a folha', !!$('.cel-folha')); await ferr('carimbo'); ok('14. e outra vez fecha', !$('.cel-folha'));

/* 3. mover e mudar uma peça */
await ferr('sel'); ok('15. Mover não abre folha sozinho', !$('.cel-folha') && /Toque numa peça/.test(txt('.cel-l1')));
{ const g = $('.mm-obj'), r = g.getBoundingClientRect(), x0 = m().pecas[0].x; await dedo(g, r.left + r.width / 2, r.top + r.height / 2, 60, 0); ok('16. arrastar move a peça, sem abrir a folha', m().pecas[0].x > x0 + 20 && !$('.cel-folha'), Math.round(x0) + ' → ' + Math.round(m().pecas[0].x)); }
{ const g = $('.mm-obj'), r = g.getBoundingClientRect(); await dedo(g, r.left + r.width / 2, r.top + r.height / 2); const q = $('.mm-obj').getBoundingClientRect(), mp = cx('.ccel-mapa');
  ok('17. tocar na peça abre as opções dela, com a peça à vista', txt('.cel-cab b') === 'Castelo' && !!$('.cel-folha #mm-n') && q.top >= mp.top - 2 && q.bottom <= mp.bottom + 30, Math.round(q.top) + '–' + Math.round(q.bottom) + ' em ' + Math.round(mp.top) + '–' + Math.round(mp.bottom)); }
{ const n = $('#mm-n'); n.focus(); n.value = 'Forte Alto'; n.dispatchEvent(new Event('input', {bubbles:true})); await w(100); ok('18. o nome vai para o mapa', m().pecas[0].n === 'Forte Alto' && /Forte Alto/.test($('#mm-pec').textContent)); n.blur(); }
await clica('.cel-cab [data-mm="folha"]'); ok('19. ✕ fecha a folha; a peça continua escolhida', !$('.cel-folha') && /Forte Alto/.test(txt('.cel-l1')), txt('.cel-l1'));

/* 4. as outras ferramentas */
await ferr('pincel'); await clica('.cel-folha [data-mm="pincel"][data-v="2"]'); ok('20. o tamanho do pincel não fecha a folha', !!$('.cel-folha') && T.S.pincel === 2);
await clica('.cel-folha [data-mm="terr"][data-v="f"]'); { const t0 = m().ter, r = cx('.mm-svg'); await dedo($('.mm-svg'), r.left + 60, r.top + 200, 120, 60); ok('21. pintar com o dedo', m().ter !== t0 && /Floresta · pincel médio/.test(txt('.cel-l1')), txt('.cel-l1')); }
await ferr('linha'); await clica('.cel-folha [data-mm="linT"]'); T.tocar({x:300, y:300}); await w(100); T.tocar({x:420, y:360}); await w(200);
ok('22. linha em andamento: Terminar e Cancelar na barra', /Terminar linha \(2 pontos\)/.test(txt('.cel-l1')) && !!$('.cel-l1 [data-mm="cancel-lin"]'), txt('.cel-l1')); await clica('.cel-l1 [data-mm="fim-lin"]'); ok('23. Terminar guarda a linha', m().linhas.length === 1);
await ferr('texto'); await clica('.cel-folha [data-mm="txtE"]'); T.tocar({x:500, y:300}); await w(300); ok('24. Nomes: tocar no mapa abre a folha para escrever', !!$('.cel-folha #mm-tx') && document.activeElement === $('#mm-tx')); document.activeElement.blur();
await ferr('viagem'); ok('25. Viagem começa pelo mapa, com a dica na barra', !$('.cel-folha') && /origem/.test(txt('.cel-l1')), txt('.cel-l1'));
T.tocar({x:200, y:300}); await w(150); T.tocar({x:600, y:300}); await w(300); ok('26. a rota aparece resumida na barra', /km · \d+ dia/.test(txt('.cel-l1')), txt('.cel-l1'));
ok('27. a ferramenta ligada fica à vista na fila, com o brilho à esquerda', cx('.cel-desl .on').left >= 0 && cx('.cel-desl .on').right <= innerWidth && /esq/.test($('.cel-desl').className), $('.cel-desl').className);
await clica('.cel-l1 [data-mm="folha"]'); await clica('.cel-folha [data-mm="vg-comecar"]', 300); ok('28. começar a viagem pela folha', !!(m().viag && m().viag.at) && /faltam/.test(txt('.cel-l1')), txt('.cel-l1'));

/* 5. topo e opções */
{ const n = m().pecas.length; await clica('.cel-topo [data-mm="undo"]'); ok('29. desfazer no alto', T.S.redo.length === 1, n + ' → ' + m().pecas.length); }
await clica('.cel-topo [data-v="opcoes"]'); ok('30. ⚙: mostrar aos jogadores, refazer e hexágonos', $$('.cel-folha .cel-m').length === 3); await clica('.cel-folha [data-mm="redo"]'); ok('31. refazer', !T.S.redo.length && $('.cel-folha [data-mm="redo"]').disabled);
await clica('.cel-folha [data-mm="pub"]', 400); ok('32. mostrado aos jogadores', m().pub && /Jogadores veem/.test(txt('.cel-folha')));
document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); await w(200); ok('33. Esc fecha a folha', !$('.cel-folha'));
{ await clica('.mm-zoom [data-v="fit"]'); const v = {...T.S.vb}; await clica('.mm-zoom [data-v="fit"]'); ok('34. ⤢ mostra o mapa inteiro e, de novo, volta a encher a tela', v.w > T.S.vb.w * 1.3 && T.S.vb.h < v.h, Math.round(v.w) + ' → ' + Math.round(T.S.vb.w)); }
await clica('.cel-topo [data-mm="voltar"]', 300); ok('35. na lista, os mapas vêm primeiro e o formulário fica recolhido', cx('.mm-card').top < cx('.mm-dob').top && !$('.mm-dob').open && !!$('.mm-mini'));

/* 6. jogador */
await papel('Jogador'); await mundo(); ok('36. o jogador vê o mapa na tela toda, sem ferramentas', !!$('.ccel-mapa .mm-svg.ro') && !$('.cel-pe') && cx('.ccel-mapa').height > 500 && cabe() && Math.abs(cx('.ccel-mapa').bottom - cx('#nav').top) < 10, Math.round(cx('.ccel-mapa').top) + ' a ' + Math.round(cx('.ccel-mapa').bottom));
{ const g = $('#mm-pec .mm-obj'), r = g.getBoundingClientRect(); await dedo(g, r.left + r.width / 2, r.top + r.height / 2); ok('37. tocar numa peça mostra o nome', txt('.mm-dica') === 'Forte Alto', txt('.mm-dica')); }
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
