/* Tela do mestre no celular, na masmorra (tela: 390x844; mesa-celular.js, pedido de 30/12): mapa sempre à vista, faixa do grupo e folhas
   Sala, Combate, Mapa, Rolagens e Mais; ⚙ com salvar, mostrar aos jogadores e sessão. Mapa como o do caso 160. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, P = o => JSON.parse(JSON.stringify(o));
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const clica = async (s, ms = 250) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const txt = s => ($(s) || {textContent:''}).textContent.replace(/\s+/g, ' ').trim(), cab = () => txt('.cel-cab b');
const folha = async k => clica(`.cel-bts [data-cel="${k}"]`);
try {
await papel('Mestre'); entrarAba('masmorras'); render(true); await w(400);
{ const d = TK.mapaTeste(), m = d.mapa, W = 30, H = 20; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += y >= 1 && y <= 18 && (x >= 1 && x <= 7 || x >= 9 && x <= 28) || x === 8 && y === 8 ? '1' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:7, h:18}, {x:9, y:1, w:20, h:18}], doors:[{x:8, y:8, o:'v', t:'normal'}], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]}); delete m.planta; delete m.chanfros; delete m.escombros;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; }); d.salas[1].encontro = {grupos:[{pt:'Esqueleto', en:'Skeleton', qtd:1}]}; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; delete d.andares; }
render(true); await w(300);
ok('0. a masmorra ainda não salva já abre na tela grande, com "＋ Nova" no exemplo', innerWidth === 390 && !!$('.cel-mestre') && !!$('.cel-topo [data-act="gen-ir"]'));
await clica('.cel-eng'); $$('.cel-folha button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(700);
const mid = () => MAS.ctx().mid, js = S.chars.filter(c => !isMasterId(c.ownerId)), idA = js.find(c => c.classe !== 'druida').id, idB = js.find(c => c.id !== idA).id, A = () => S.chars.find(c => c.id === idA);

/* 1. a tela */
const nada = () => document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1;
const cx = s => $(s).getBoundingClientRect(), mapaLivre = () => Math.min(cx('.cel-mapa').bottom, cx('.cel-pe').top) - cx('.cel-mapa').top;
ok('1. salva: a tela nova, que cabe numa tela só', !!$('.cel-mestre') && nada(), document.documentElement.scrollWidth + 'x' + document.documentElement.scrollHeight);
ok('2. o mapa fica com mais da metade da tela', mapaLivre() > innerHeight * .5, Math.round(mapaLivre()) + ' px');
ok('3. o gerador e "Masmorras salvas" saem da página', !$('[data-act="gerar"]') && !($('.mas .subnav') || {}).offsetHeight);
ok('4. o nome no alto e os cinco botões embaixo, no tamanho do dedo', !!txt('.cel-topo h2') && $$('.cel-bts .cel-b').length === 5 && $$('.cel-bts .cel-b,.cel-topo .btn,.cel-i,.cel-gr').every(b => b.offsetHeight >= 40), $$('.cel-bts .cel-b,.cel-topo .btn,.cel-i,.cel-gr').map(b => b.offsetHeight).join());
ok('5. a faixa mostra o PV do grupo', txt('.cel-gr').includes(A().nome.split(' ')[0]), txt('.cel-gr'));

/* 2. ⚙: salvar, mostrar aos jogadores, sessão, nome */
await clica('.cel-eng'); ok('6. ⚙ abre a folha com salvar, mostrar aos jogadores, sessão, planta, salvas e nova masmorra', ['salvar', 'publicar', 'sessao', 'mt-abrir'].every(a => $(`.cel-folha [data-act="${a}"]`)) && !!$('.cel-folha [data-act="gen-ir"]') && !!$('.cel-folha [data-tab="salvas"]') && nada());
await clica('.cel-folha [data-act="sessao"]', 800); ok('7. "Usar na sessão de hoje" funciona, e a folha continua aberta', cab() === 'Masmorra' && !!MAS.sessao && /🎲/.test(txt('.cel-topo h2')), txt('.cel-topo h2'));
{ const n = $('.cel-folha [data-nome]'); n.value = 'Cripta do teste'; n.dispatchEvent(new Event('input', {bubbles:true})); n.dispatchEvent(new Event('change', {bubbles:true})); await w(250); render(true); await w(100); }
ok('8. mudou o nome: "Salvar" aparece no alto', !!$('.cel-topo [data-act="salvar"]') && /Cripta do teste/.test(txt('.cel-topo h2'))); await clica('.cel-topo [data-act="salvar"]', 700); ok('8b. e some depois de salvar', !$('.cel-topo [data-act="salvar"]'));
await clica('[data-cel="fechar"]'); ok('9. ✕ fecha', !$('.cel-folha'));

/* 3. mapa: luz, clima, tokens */
await folha('mapa'); ok('10. folha Mapa: luz, clima, tokens e o que os jogadores veem', !!$('.cel-folha [data-act^="luz-"]') && !!$('.cel-folha [data-act="tok-cl"]') && /jogadores veem/i.test(txt('.cel-folha')) && nada());
await clica('.cel-folha [data-act="luz-off"]', 350); ok('11. mexer na luz não fecha a folha', cab() === 'Mapa' && !!$('.cel-folha [data-act="luz-on"]'));
await clica('.cel-folha [data-act="tok-cl"]'); ok('12. o clima abre ali mesmo', !!$('.cel-folha .cl-painel')); await clica('.cel-folha .cl-painel [data-act="tok-cl"]');

/* 4. salas */
const noMapa = async (x, y) => { const c = $('#mapa'), r = c.getBoundingClientRect(), p = {clientX:r.left + (x + .5) * r.width / 30, clientY:r.top + (y + .5) * r.height / 20, bubbles:true, cancelable:true, pointerId:7, pointerType:'touch', isPrimary:true, button:0};
  const at = document.elementFromPoint(p.clientX, p.clientY), alvo = at && c.parentNode.contains(at) ? at : c; alvo.dispatchEvent(new PointerEvent('pointerdown', p)); alvo.dispatchEvent(new PointerEvent('pointerup', p)); c.dispatchEvent(new PointerEvent('click', p)); await w(350); };
const naTela = (x, y) => { const c = cx('#mapa'), py = c.top + (y + .5) * c.height / 20, px = c.left + (x + .5) * c.width / 30, m = cx('.cel-mapa'); return py > m.top && py < Math.min(m.bottom, cx('.cel-pe').top) && px > m.left && px < m.right; };
await clica('[data-cel="fechar"]'); await noMapa(24, 15); ok('13. tocar numa sala do mapa abre a folha dela, com a sala à vista', cab() === 'Sala 2' && naTela(18, 9) && nada(), cab());
ok('14. o botão de baixo diz a sala aberta', /Sala 2/.test(txt('.cel-bts [data-cel="sala"]')));
await clica('.cel-folha [data-act="mini-aba"][data-k="eventos"]'); ok('15. mini abas: Eventos traz o encontro', !!$('.cel-folha [data-act="tok-enc"]') || !!$('.cel-folha [data-act="cmb-come"]'));
if (!TK.monstrosPv(mid()).length) await clica('.cel-folha [data-act="tok-enc"]', 500);
await clica('.cel-nums [data-i="0"]'); ok('16. a fila de números troca de sala, com o grupo marcado', cab() === 'Sala 1' && /👥/.test(txt('.cel-nums [data-i="0"]')), cab());
await clica('.cel-nums [data-i=""]'); ok('17. "Geral" mostra a visão geral', cab() === 'Visão geral');
await noMapa(24, 15); await noMapa(24, 15); ok('18. tocar de novo na mesma sala fecha a folha', !$('.cel-folha'));

/* 5. token */
const e1 = 'mon:' + TK.monstrosPv(mid())[0].id;
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid()]; if (!D) return; if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()}; else if ((D.mon || {})[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y}); });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
await poe('pj:' + idA, 14, 9); await poe('pj:' + idB, 12, 12); await poe(e1, 20, 4); render(true); await w(200);
await noMapa(20, 4); ok('19. tocar num monstro mostra os controles dele embaixo, sem tapar o mapa', !!$('.cel-tok .tok-sel') && !$('.cel-sel') && /Esqueleto/.test(txt('.cel-tok')) && naTela(20, 4) && nada(), txt('.cel-tok').slice(0, 60));
await folha('grupo'); await folha('sala'); ok('20. abrir uma folha solta o token', !$('.cel-tok') && !!$('.cel-folha')); await clica('[data-cel="fechar"]');

/* 6. grupo */
await clica('.cel-gr'); { const pv = pvAtual(A(), derive(A())), i = $('.cel-folha input[type="number"]'); ok('21. tocar na faixa abre o PV do grupo', cab() === 'Grupo' && !!i, cab());
  if (i){ i.value = '3'; i.dispatchEvent(new Event('input', {bubbles:true})); i.dispatchEvent(new Event('change', {bubbles:true})); } await w(100); const b = $$('.cel-folha button').find(x => /Dano/.test(x.textContent)); if (b) b.click(); await w(500); const somaD = js.map(c => S.chars.find(x => x.id === c.id)).some(c => txt('.cel-gr').includes(' ' + pvAtual(c, derive(c)) + '/')); ok('22. o dano dali muda a faixa na hora', somaD && $$('.cel-gr .cel-pvb i').some(x => parseFloat(x.style.width) < 100), txt('.cel-gr') + ' antes ' + pv); }

/* 7. combate */
await folha('combate'); ok('23. sem combate: a folha diz onde estão os monstros', cab() === 'Combate' && $$('.cel-sl').length === 1, txt('.cel-folha').slice(0, 90));
await clica('.cel-sl'); ok('24. escolhida a sala, "Rolar iniciativa" aparece ali', !!$('.cel-ini [data-act="cmb-come"]')); await clica('.cel-ini [data-act="cmb-come"]', 600);
ok('25. a fila abre no lugar, e o alto diz quem falta rolar', cab() === 'Combate' && $$('.cel-folha .cmb-chip').length >= 1 && /Falta/.test(txt('.cel-vez')), txt('.cel-vez'));
js.forEach((c, i) => registrarRolagem({charId:c.id, nome:c.nome, rot:'Iniciativa', tipo:'iniciativa', mid:mid(), total:40 - i, nat:10, bonus:0, dados:[10]}, true)); await w(300); render(true); await w(200);
await clica('.cel-prox', 400); const vez = () => CMB.docs[mid()].vez, r1 = vez(); ok('26. "Começar" no alto põe o primeiro na vez', !!r1 && r1.startsWith('pj:') && /Rodada 1/.test(txt('.cel-vez')) && /Próximo/.test(txt('.cel-prox')), txt('.cel-topo'));
await clica('.cel-prox', 300); await clica('.cel-prox', 500); ok('27. "Próximo" passa a vez até o monstro, que fica à vista no mapa', /Vez de Esqueleto/.test(txt('.cel-vez')) && naTela(20, 4), txt('.cel-vez'));
await noMapa(26, 17); ok('28. com a fila aberta, tocar no chão não troca a folha', cab() === 'Combate');
await clica('[data-cel="fechar"]'); ok('29. folha fechada: a faixa da vez e o Próximo continuam no alto', !$('.cel-folha') && !!$('.cel-vez') && !!$('.cel-prox') && nada()); await clica('.cel-vez'); ok('30. e tocar na faixa abre a fila', cab() === 'Combate');
await clica('[data-cel="altura"]'); { const a = cx('.cel-folha').height; await clica('[data-cel="altura"]'); ok('31. "Maior" aumenta a folha', a > cx('.cel-folha').height, Math.round(a) + ' e ' + Math.round(cx('.cel-folha').height)); }
{ const b = $$('.cel-folha [data-m="dano"], .cel-folha [data-act="cmb-pv"]').length; ok('32. a fila tem os botões de PV', b > 0, b); }

/* 8. aviso dos jogadores: quadro limitado, mapa ainda à vista */
{ const q = $('.cel-avisos'); ok('33. os avisos ficam num quadro que rola', !!q && getComputedStyle(q).overflowY === 'auto' && q.offsetHeight <= innerHeight * .39, q && q.offsetHeight); }

/* mapa ampliado, folha fechada: Próximo leva o mapa até quem está na vez */
await clica('[data-cel="fechar"]'); await clica('.cel-ic [data-act="zoom"]', 400); { const m = $('.mapwrap'), fora = []; for (let k = 0; k < 3; k++){ m.scrollLeft = 0; await clica('.cel-prox', 400); const v = vez(), p = v === 'pj:' + idA ? [14, 9] : v === 'pj:' + idB ? [12, 12] : [20, 4]; if (!naTela(...p)) fora.push(v); } ok('33b. mapa ampliado: "Próximo" leva o mapa até quem está na vez', $('.mapwrap').scrollWidth > $('.mapwrap').clientWidth + 40 && !fora.length, fora.join()); } await clica('.cel-ic [data-act="zoom"]', 300); await folha('combate');

/* 9. o que espera o mestre no combate, e a volta para um combate em andamento */
await clica('[data-cel="fechar"]'); const n0 = +txt('.cel-cont') || 0;
registrarRolagem({charId:idA, nome:A().nome, rot:'Espada', tipo:'ataque', mid:mid(), total:19, nat:14, bonus:5, dados:[14], danoN:7, extra:'dano 1d8 [7] = 7 cortante'}, true); await w(300); render(true); await w(200);
ok('34. dano para aplicar: contador no botão Combate', (+txt('.cel-cont') || 0) === n0 + 1, n0 + ' e ' + txt('.cel-cont')); await folha('combate'); ok('34b. e o dano está na fila', !!$('.cel-folha .cmb-atq'));
await papel('Jogador'); await papel('Mestre'); entrarAba('masmorras'); render(true); await w(300); ok('35. voltou com o combate em andamento: já abre na fila', cab() === 'Combate' && $$('.cel-folha .cmb-chip').length >= 3, cab());
await clica('.cel-folha [data-act="cmb-fim"]', 400); if (CMB.docs[mid()] && CMB.docs[mid()].ativo) await clica('.cel-folha [data-act="cmb-fim"]', 400); ok('36. encerrar o combate fecha a fila, e o nome volta ao alto', !$('.cel-folha') && !!$('.cel-topo h2') && !$('.cel-vez'), cab());

/* 10. ida e volta */
await clica('.cel-bts [data-cel="mais"]'); ok('37. Mais: grupo, masmorra e masmorras salvas', $$('.cel-menu .cel-m').length >= 3); await clica('.cel-menu [data-cel="opcoes"]'); await clica('.cel-cab [data-cel="mais"]'); ok('38. ‹ volta para Mais', cab() === 'Mais');
await clica('.cel-menu [data-tab="salvas"]', 300); ok('39. Masmorras salvas abre a lista de sempre', !$('.mesa.cel') && !!$('.mas [data-act="abrir"]')); await clica('.mas [data-act="abrir"]', 500); ok('40. e abrir uma volta para a tela nova', !!$('.cel-mestre'));
await clica('.cel-eng'); await clica('.cel-folha [data-act="mt-abrir"]', 500); ok('41. editar a planta usa o editor de sempre', !$('.mesa.cel'));
await clica('[data-act="mt-pronto"]', 500); await clica('[data-act="mt-pronto-ok"]', 500); ok('42. "Pronto" volta para a tela nova, com "Salvar" no alto', !!$('.cel-mestre') && !!$('.cel-topo [data-act="salvar"]') && nada());
if (!$('.cel-folha')) await folha('rolagens'); document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); await w(200); ok('43. Esc fecha a folha', !$('.cel-folha'));
await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); ok('44. como jogador, a tela do jogador', !!$('.cel-nome') && !$('.cel-mestre')); await papel('Mestre'); entrarAba('masmorras'); render(true); await w(300); ok('45. de volta ao mestre, a tela dele', !!$('.cel-mestre') && nada());
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
