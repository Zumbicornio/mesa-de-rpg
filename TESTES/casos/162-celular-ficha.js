/* Ficha completa no celular (tela: 390x844; mesa-celular.js, pedido de 30/12): barra do personagem embaixo e uma parte da ficha de cada vez,
   nas abas Minha ficha, Grupo (só leitura) e Fichas (mestre); mini abas do mestre numa linha só; aviso do alto não fecha a ficha. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], P = o => JSON.parse(JSON.stringify(o));
const papel = async q => { $$('header button').find(b => b.textContent.trim() === q).click(); await w(350); };
const clica = async (s, ms = 200) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const parte = k => clica(`.cel-pe [data-fcel="${k}"]`), txt = s => ($(s) || {textContent:''}).textContent.replace(/\s+/g, ' ').trim();
const k = () => ($('.fcel-corpo') || {dataset:{}}).dataset.k, tit = () => $$('.fcel-corpo h3').map(x => x.textContent.trim()).join(' | ');
const cabe = () => document.documentElement.scrollWidth <= innerWidth, aba = a => clica(`#nav button[data-aba="${a}"]`, 300);
try {
await papel('Jogador');
const meus = S.chars.filter(c => c.ownerId === S.myId), A = meus.find(c => c.classe !== 'druida'), B = meus.find(c => c !== A), C = id => S.chars.find(c => c.id === id);
await store.saveCharacter({...P(A), magias:[], armas:[{id:'w1', ...P(WEAPONS.espada_longa || WEAPONS.adaga), base:WEAPONS.espada_longa ? 'espada_longa' : 'adaga', nome:'Arma do teste', bonus:0}]}); await w(200);
await aba('minha'); if (S.tab !== 'ficha'){ await clica(`[data-act="open"][data-id="${A.id}"]`, 300); }

/* 1. a tela */
ok('1. a ficha abre no resumo, com a barra embaixo', k() === 'resumo' && /Pontos de vida/.test(tit()) && !!$('.cel-pe .cel-info.on') && !$('.sheet'), tit());
ok('2. sem as abas de cima e sem passar da largura', !$('#app .subnav') && cabe());
const cx = s => $(s).getBoundingClientRect();
ok('3. a barra encosta nas abas de baixo', Math.abs(cx('.cel-pe').bottom - cx('#nav').top) <= 1, Math.round(cx('.cel-pe').bottom) + ' e ' + Math.round(cx('#nav').top));
ok('4. PV e CA na barra são os da ficha', txt('.cel-pe .cel-info').includes(pvAtual(C(A.id), derive(C(A.id))) + '/' + derive(C(A.id)).max) && txt('.cel-pe .cel-info').includes(String(derive(C(A.id)).ac)), txt('.cel-pe .cel-info'));
ok('5. sem magia, sem botão Magias; os botões têm o tamanho do dedo', !$('[data-fcel="magias"]') && $$('.cel-pe button,.cel-topo button').every(b => b.offsetHeight >= 40), $$('.cel-pe button,.cel-topo button').map(b => b.offsetHeight).join());
ok('6. os PV aparecem na 1ª tela', cx('#hp-n').bottom < cx('.cel-pe').top, Math.round(cx('#hp-n').bottom));

/* 2. as partes */
const alt = {}; for (const [q, re] of [['atacar', /Ataques/], ['testes', /Perícias/], ['itens', /Inventário/]]){ window.scrollTo(0, 600); await parte(q); alt[q] = document.documentElement.scrollHeight / innerHeight;
  ok('7. ' + q + ': só a parte dela, no começo e na largura', k() === q && re.test(tit()) && !/Pontos de vida/.test(tit()) && cabe() && cx('.fcel-corpo').top < innerHeight / 3 && cx('.fcel-corpo').top > -60, tit() + ' · ' + alt[q].toFixed(1) + ' telas'); }
ok('8. nenhuma parte passa de 2,6 telas (eram 5,5)', Object.values(alt).every(x => x < 2.6), JSON.stringify(alt));
await parte('testes'); { const n = rolFeed().length, b = $('.fcel-corpo [data-act="rol"][data-k="per:atletismo"]'); b.scrollIntoView({block:'center'}); const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.right + 8, r.top + r.height / 2); await clica(e, 400); const m = $$('.rol-esc button').find(x => /normal/i.test(x.textContent)); if (m) await clica(m, 400);
  ok('9. tocar ao lado do número também rola, e o resultado aparece na parte', e === b && rolFeed().length === n + 1 && /Rolagens/.test(tit()) && k() === 'testes', tit()); }
await parte('testes'); ok('10. tocar de novo no botão ligado volta ao resumo', k() === 'resumo');
{ const i = $('#hp-n'); i.value = '2'; const antes = pvAtual(C(A.id), derive(C(A.id))); await clica('.fcel-corpo [data-act="hp"][data-mode="dano"]', 400); ok('11. o dano muda a barra na hora', txt('.cel-pe .cel-pv').includes((antes - 2) + '/'), txt('.cel-pe .cel-pv')); }

/* 3. Mais e ⚙ */
await parte('mais'); const itensM = $$('.cel-menu .cel-m').map(b => b.dataset.fcel || b.dataset.tab); ok('12. Mais: mudanças, traços, anotações, histórico, imagem, solicitações e criar', ['mudar', 'talentos', 'notas', 'hist', 'opcoes', 'solicitacoes', 'criar'].every(x => itensM.includes(x)), itensM.join());
for (const [q, re] of [['talentos', /Traços e talentos/], ['notas', /Anotações/], ['hist', /Histórico/], ['mudar', /Propor mudança/]]){ await clica(`.cel-menu [data-fcel="${q}"]`); ok('13. Mais → ' + q + ', com volta', k() === q && re.test(tit()) && $('.cel-pe [data-fcel="mais"]').classList.contains('on') && cabe(), tit()); await clica('.fcel-cab [data-fcel="mais"]'); }
await clica('.cel-eng'); ok('14. ⚙: imagem, clonar e exportar; sem excluir para o jogador', k() === 'opcoes' && !!$('[data-img="sheet"]') && !!$('.fcel-corpo [data-act="clone"]') && !!$('.fcel-corpo [data-act="export"]') && !$('.fcel-corpo [data-act="del"]'));
await clica('.fcel-corpo [data-act="clone"]'); ok('15. clonar pede o nome ali mesmo', !!$('.fcel-corpo #clone-nome') && cabe()); await clica('.fcel-corpo [data-act="clone-cancel"]');

/* 4. atalhos que abrem o formulário certo */
await parte('itens'); await clica('.fcel-ad [data-t="item"]'); ok('16. Itens → ＋ Item abre o formulário, à vista', k() === 'mudar' && $('form[data-form="acao"]').dataset.type === 'item' && cx('form[data-form="acao"]').top < innerHeight / 2, k());
await parte('atacar'); if ($('[data-act="maestria-open"]')){ await clica('[data-act="maestria-open"]'); ok('17. "Escolher armas" na Maestria também', k() === 'mudar' && $('form[data-form="acao"]').dataset.type === 'maestria'); } else R['17. maestria'] = 'INFO · classe sem maestria';
await parte(''); { const b = $('[data-agora="ir"][data-t="retrato"]'); if (b){ await clica(b); ok('18. "Pôr imagem" abre a parte da imagem', k() === 'opcoes'); } else R['18. imagem'] = 'INFO · sem o botão'; }

/* 5. dois personagens, volta de outra aba */
await parte('testes'); await clica('.cel-nome'); ok('19. o nome troca de personagem na mesma parte', S.charId === B.id && k() === 'testes' && txt('.fcel-id h2') === B.nome, txt('.fcel-id h2'));
ok('20. quem tem magia ganha o botão Magias', !!$('[data-fcel="magias"]')); await parte('magias'); ok('21. Magias traz a lista e os atalhos', k() === 'magias' && /Magias/.test(tit()) && !!$('.fcel-ad [data-t="magia_nova"]'), tit());
await aba('diario'); await aba('minha'); ok('22. voltar de outra aba mostra a mesma parte do mesmo personagem', k() === 'magias' && S.charId === B.id, k());
await aba('minha'); ok('23. tocar na aba já aberta volta ao começo', k() !== 'magias', k() || 'lista');
MESA_API.abrirFicha(A.id); await w(250); await clica('.fcel-v'); ok('24. ‹ volta para a lista, com as abas de cima', !$('.fcel') && !!$('#app .subnav') && $$('[data-act="open"]').length === 2);

/* 6. avisos do alto: em outra parte da ficha aparecem no topo, e tocar neles não fecha a ficha */
await papel('Mestre'); cmbIniciar('m-ficha', [A, B].map(x => ({charId:x.id, nome:x.nome, bonus:0})), [{nome:'Ogro', bonus:0}], {}); await w(200);
await papel('Jogador'); MESA_API.abrirFicha(A.id); await w(250); const av = () => $$('.cmb-alerta [data-act="cmb-ini"]').map(x => x.dataset.id);
ok('25. no resumo, o aviso dele está em "O que fazer agora"', !!$(`.agora [data-act="cmb-ini"][data-id="${A.id}"]`) && av().join() === B.id, av().join());
await parte('atacar'); ok('26. nas outras partes ele vai para o alto', av().includes(A.id) && !$('.agora'), av().length);
{ const q = $('.cmb-alerta'); q.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true})); q.click(); render(true); await w(100); ok('27. tocar no aviso não fecha a ficha', S.charId === A.id && k() === 'atacar', k()); }

/* 7. ficha de outro jogador: só leitura */
await store.saveCharacter({...P(C(B.id)), ownerId:'demo-outro'}); await w(250); MESA_API.abrirFicha(B.id); await w(300);
ok('28. de outro jogador: aba Grupo, só leitura', S.aba === 'grupo' && k() === 'resumo' && /só leitura/.test(txt('.fcel-id')) && !$('.fcel-corpo #hp-n') && !$('.cel-nome'), txt('.fcel-id'));
await parte('mais'); ok('29. sem mudanças nem anotações', !$('.cel-menu [data-fcel="mudar"]') && !$('.cel-menu [data-fcel="notas"]') && !!$('.cel-menu [data-fcel="hist"]')); S.fparte = 'mudar'; render(true); ok('30. nem por outro caminho', k() === 'resumo' && !$('form[data-form="acao"]'));
await parte('itens'); ok('31. sem atalhos de mudança', k() === 'itens' && !$('.fcel-ad')); await store.saveCharacter({...P(C(B.id)), ownerId:'demo-jogador'}); await w(200);

/* 8. mestre */
await papel('Mestre'); await aba('fichas'); await clica(`[data-act="open"][data-id="${A.id}"]`, 300);
ok('32. o mestre tem a mesma tela, com o nome do jogador', k() === 'resumo' && /Jogador:/.test(txt('.fcel-id')) && !$('.cel-nome') && cabe(), txt('.fcel-id'));
await clica('.cel-eng'); ok('33. ⚙ do mestre: dono e excluir', !!$('.fcel-corpo #dono-sel') && !!$('.fcel-corpo [data-act="del"]') && cabe()); await parte('mais'); await clica('.cel-menu [data-fcel="mudar"]'); ok('34. "Alterar ficha"', /Alterar ficha/.test(tit()), tit());
window.scrollTo(0, 1e5); await w(100); { const b = $('.rodape button'), r = b.getBoundingClientRect(); ok('35. o rodapé não fica escondido atrás da barra', r.bottom <= cx('.cel-pe').top, Math.round(r.bottom) + ' e ' + Math.round(cx('.cel-pe').top)); }

/* 9. mini abas do mestre numa linha */
await aba(`${S.ultMestre || 'aventuras'}`); const s = () => $('.sub-mestre'), vis = () => { const o = s().querySelector('.on').getBoundingClientRect(); return o.left >= 0 && o.right <= innerWidth; };
ok('36. uma linha só, que desliza, sem alargar a página', s().offsetHeight < 60 && s().scrollWidth > s().clientWidth && cabe(), s().offsetHeight + ' px');
await clica('.sub-mestre [data-cfg="arquivos"]'); ok('37. a última aberta fica à vista', txt('.sub-mestre .on') === 'Arquivos' && vis()); { const x = s().scrollLeft; render(true); ok('38. redesenhar não volta a linha ao começo', Math.abs(s().scrollLeft - x) < 2 && x > 100, Math.round(x)); }
{ const c = $('.sub-cx').classList, luz = l => +getComputedStyle($('.sub-cx'), l).opacity; ok('39. no fim da linha, o brilho só fica à esquerda', c.contains('esq') && !c.contains('dir') && luz('::before') === 1 && luz('::after') === 0, c.value);
  s().scrollLeft = 150; await w(120); ok('40. no meio, dos dois lados', luz('::before') === 1 && luz('::after') === 1, $('.sub-cx').className); }
await clica('.sub-mestre [data-aba="aventuras"]'); s().scrollLeft = 0; await w(120); ok('41. no começo, só à direita, e a primeira à vista', vis() && S.aba === 'aventuras' && $('.sub-cx').className === 'sub-cx dir', $('.sub-cx').className);
{ const b = $$('.sub-mestre button').find(x => x.getBoundingClientRect().right > innerWidth - 12), r = b.getBoundingClientRect(), y = r.top + r.height / 2; ok('42. o brilho não atrapalha o toque', !!document.elementFromPoint(innerWidth - 4, y).closest('.sub-mestre')); }
} catch (e){ R['ERRO'] = 'FALHA · ' + (e.stack || e.message).slice(0, 300); }
return R;
