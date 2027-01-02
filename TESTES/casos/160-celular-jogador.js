/* Tela do jogador no celular, na masmorra (tela: 390x844; mesa-celular.js, pedido de 30/12): mapa sempre à vista, barra do personagem,
   folhas que sobem por cima, faixa da vez e a volta de outra aba no mesmo ponto. Mapa como o do caso 62. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, P = o => JSON.parse(JSON.stringify(o));
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const clica = async (s, ms = 250) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const txt = s => ($(s) || {textContent:''}).textContent.replace(/\s+/g, ' ').trim();
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); };
try {
await papel('Mestre'); entrarAba('masmorras'); render(true); await w(400);
{ const d = TK.mapaTeste(), m = d.mapa, W = 30, H = 20; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += y >= 1 && y <= 18 && (x >= 1 && x <= 7 || x >= 9 && x <= 28) || x === 8 && y === 8 ? '1' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:7, h:18}, {x:9, y:1, w:20, h:18}], doors:[{x:8, y:8, o:'v', t:'normal'}], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]}); delete m.planta; delete m.chanfros; delete m.escombros;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; }); d.salas[1].encontro = {grupos:[{pt:'Esqueleto', en:'Skeleton', qtd:1}]}; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; delete d.andares; if (d.luz) d.luz.on = false; }
render(true); await w(300);
{ const g = document.querySelector('.cel-eng[aria-expanded="false"]'); if (g){ g.click(); await w(250); } } /* no celular o exemplo se salva pelo ⚙ */
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(700);
{ const b = document.querySelector('.mesa.cel [data-cel="opcoes"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } await clica('[data-act="sessao"]', 700); { const b = document.querySelector('.mesa.cel [data-cel="mapa"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } await clica('[data-act="luz-off"]', 300);
const mid = MAS.ctx().mid, js = S.chars.filter(c => !isMasterId(c.ownerId)), idA = js.find(c => c.classe !== 'druida').id, idB = js.find(c => c.id !== idA).id, A = () => S.chars.find(c => c.id === idA), B = () => S.chars.find(c => c.id === idB);
if (!TK.monstrosPv(mid).length){ { const b = document.querySelector('.mesa.cel [data-cel="sala"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } await clica('[data-act="sel"][data-i="1"]'); await clica('[data-act="tok-enc"]', 500); }
const e1 = 'mon:' + TK.monstrosPv(mid)[0].id;
ok('0. o mestre tem a tela própria dele (caso 161), sem a barra do personagem', innerWidth === 390 && !!$('.cel-mestre') && !$('.cel-nome'));
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid]; if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()}; else if (D.mon[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y, vis:true}); else if (d === 'pub') D.mon[k.slice(4)] = {...P(s.mest[mid].mon[k.slice(4)]), x, y, vis:true, pv:undefined, max:undefined}; D.at = Date.now(); });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
await poe('pj:' + idA, 14, 9); await poe('pj:' + idB, 12, 12); await poe(e1, 15, 9);
await store.saveCharacter({...P(A()), inventario:[{nome:'Corda de cânhamo', qtd:1, obs:''}], talentos:[], maestrias:[], magias:[]}); await store.saveCharacter({...P(B()), magias:[{nome:'Raio de Fogo', circ:0, extra:true}]}); await w(200);
await jogador(); if (!txt('.cel-nome').startsWith(A().nome.split(' ')[0])) await clica('.cel-nome');

/* 1. a tela */
const nada = () => document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1;
const alt = () => $('.cel-mapa').getBoundingClientRect().height, topoPe = () => $('.cel-pe').offsetTop;
ok('1. cabe numa tela só, sem rolar', !!$('.mesa.cel') && nada(), document.documentElement.scrollWidth + 'x' + document.documentElement.scrollHeight);
ok('2. o mapa ocupa mais da metade da tela', alt() > innerHeight * .55, Math.round(alt()) + ' px');
const dA = derive(A());
ok('3. barra com PV, CA e movimento', txt('.cel-pv').includes(pvAtual(A()) + '/' + dA.max) && txt('.cel-info').includes('🛡️ ' + dA.ac) && /🏃 9 m/.test(txt('#cel-mov')), txt('.cel-info'));
ok('4. sem magia na ficha não há botão Magias; com magia há', !$('.cel-b[data-cel="magias"]') && (await clica('.cel-nome'), !!$('.cel-b[data-cel="magias"]')) && (await clica('.cel-nome'), true));
ok('5. botões com tamanho de dedo', $$('.cel-b,.cel-i').every(b => b.getBoundingClientRect().height >= 44 && b.getBoundingClientRect().width >= 44), $$('.cel-b,.cel-i').length);

/* 2. folhas */
const meio = () => { const t = TK.lista().find(x => x.tid === 'pj:' + idA), cv = $('#mapa').getBoundingClientRect(), q = $('.mapwrap').getBoundingClientRect(), c = cv.width / TK.tamMapa().w; return [cv.left + (t.x + .5) * c - q.left - q.width / 2, cv.top + (t.y + .5) * c - q.top - q.height / 2]; };
await clica('[data-act="foco-centrar"]'); const m0 = meio(), h0 = alt();
const conf = {ficha:/Pontos de vida[\s\S]*Dados de vida/, atacar:/Ataques/, testes:/Próxima rolagem[\s\S]*Atributos e resistências[\s\S]*Perícias/, itens:/Inventário[\s\S]*Corda de cânhamo[\s\S]*Moedas/, mais:/Rolagens da mesa[\s\S]*Anotações[\s\S]*Ficha completa/};
for (const [k, re] of Object.entries(conf)){
  await clica(`.cel-barra [data-cel="${k}"]`); const f = $('.cel-folha'), m = meio();
  ok(`6. folha ${k}: conteúdo certo, mapa à vista por cima e o personagem no meio`, !!f && re.test(f.textContent) && nada() && alt() >= 150 && $('.cel-mapa').getBoundingClientRect().bottom <= topoPe() && Math.abs(m[0] - m0[0]) < 3 && Math.abs(m[1] - m0[1]) < 3, f ? `folha ${f.offsetHeight}, mapa ${Math.round(alt())}, desvio ${Math.round(m[1] - m0[1])}` : 'não abriu');
}
await clica('.cel-barra [data-cel="mais"]'); ok('7. tocar de novo no botão fecha e o mapa volta ao tamanho', !$('.cel-folha') && alt() === h0 && Math.abs(meio()[1] - m0[1]) < 3);
await clica('.cel-barra [data-cel="testes"]'); $('.cel-corpo').scrollTop = 220; await w(100); render(true); await w(100);
ok('8. um redesenho da página não perde a rolagem da folha', Math.abs($('.cel-corpo').scrollTop - 220) < 2, $('.cel-corpo').scrollTop);
{ const a = $('.cel-folha').offsetHeight; await clica('[data-cel="altura"]'); const b = $('.cel-folha').offsetHeight; ok('9. ▴ Maior aumenta a folha', b > a + 100, a + ' → ' + b); await clica('[data-cel="fechar"]'); }
await clica('.cel-barra [data-cel="mais"]'); await clica('.cel-folha [data-cel="talentos"]'); const tl = /Traços e talentos/.test(txt('.cel-folha')); await clica('[data-cel="mais"][data-fica]');
ok('10. Mais → Traços e talentos → ‹ volta para Mais', tl && !!$('.cel-menu')); await clica('[data-cel="fechar"]');

/* 3. volta de outra aba no mesmo ponto */
const aba = async k => { $(`#nav [data-aba="${k}"]`).click(); await w(300); };
await clica('.cel-barra [data-cel="testes"]'); $('.cel-corpo').scrollTop = 180; $('.mapwrap').scrollLeft += 60; await w(900); const l0 = $('.mapwrap').scrollLeft, t0 = $('.mapwrap').scrollTop;
await aba('minha'); await clica(`[data-act="open"][data-id="${idA}"]`, 400); window.scrollTo(0, 700); await w(150); const y1 = scrollY;
await aba('masmorra');
ok('11. volta para a masmorra: mesma folha, mesma rolagem, mesmo ponto do mapa', /Perícias/.test(txt('.cel-folha')) && Math.abs($('.cel-corpo').scrollTop - 180) < 2 && Math.abs($('.mapwrap').scrollLeft - l0) < 2 && Math.abs($('.mapwrap').scrollTop - t0) < 2, `${$('.cel-corpo').scrollTop} · ${l0} → ${$('.mapwrap').scrollLeft}`);
await aba('minha'); ok('12. volta para a ficha no ponto em que ela estava', y1 > 300 && S.tab === 'ficha' && S.charId === idA && Math.abs(scrollY - y1) < 3, y1 + ' → ' + scrollY);
await aba('minha'); ok('13. tocar na aba já aberta volta ao começo dela', S.tab === 'personagens' && scrollY === 0);
await aba('masmorra'); await clica('[data-cel="fechar"]');

/* 4. desenhar e token próprio */
await clica('.cel-ic [data-act="tok-dz"]'); ok('14. ✏️ troca os ícones pelas cores, sem mexer no mapa', !!$('.cel-des .dz-cor') && !$('.cel-ic') && alt() === h0); await clica('.cel-des [data-act="tok-dz"]'); ok('15. e volta', !!$('.cel-ic') && !$('.cel-des'));
const noMapa = async tid => { const t = TK.lista().find(x => x.tid === tid), cv = $('#mapa'), r = cv.getBoundingClientRect(), c = r.width / TK.tamMapa().w; await w(500); cv.dispatchEvent(new PointerEvent('click', {clientX:r.left + (t.x + .5) * c, clientY:r.top + (t.y + .5) * c, bubbles:true, pointerType:'mouse'})); await w(300); };
await noMapa('pj:' + idA); ok('16. tocar no próprio token mostra o quadro dele por cima do mapa, que não se mexe', !!$('.cel-sel .tok-sel') && alt() === h0);
await clica('.cel-sel [data-act="abrir-ficha"]'); ok('17. "Abrir ficha" abre a folha, sem sair da masmorra', S.aba === 'masmorra' && /Pontos de vida/.test(txt('.cel-folha'))); await clica('[data-cel="fechar"]'); await clica('[data-act="tok-sel-x"]');

/* 5. um turno: a faixa da vez, andar e atacar sem sair da tela */
await papel('Mestre'); cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(200);
[[idA, 20], [idB, 15]].forEach(([c, t]) => registrarRolagem({charId:c, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true)); await w(150);
const vez = async (v, r) => { const d = P(CMB.docs[mid]); d.vez = v; if (r) d.rodada = r; cmbSalvar(mid, d); await w(250); };
await vez('pj:' + idB, 1); await jogador();
ok('18. a barra passa para o personagem da vez', /Lyra/.test(txt('.cel-nome')) && $('.cel-vez').classList.contains('minha'), txt('.cel-vez'));
await clica('.cel-nome'); ok('19. trocando para o outro, a faixa diz que ele é o próximo', /Você é o próximo/.test(txt('.cel-vez')) && !$('.cel-vez.minha'), txt('.cel-vez'));
await vez('pj:' + idA, 2); render(true); await w(200);
ok('20. na vez dele: faixa dourada com a ação e a ação bônus', $('.cel-vez').classList.contains('minha') && /É a sua vez/.test(txt('.cel-vez')) && /Ação livre/.test(txt('.cel-vez')), txt('.cel-vez'));
await clica('.cel-vez'); ok('21. tocar na faixa abre a fila do combate', /Combate/.test(txt('.cel-cab')) && $$('.cel-folha .cmb-chip').length === 2); await clica('[data-cel="fechar"]');
let trocas = 0; const vigia = e => { if (e.target.closest && e.target.closest('#nav')) trocas++; }; document.addEventListener('click', vigia, true);
{ const G = $('#mapa'); await noMapa('pj:' + idA); document.dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowUp', bubbles:true})); await w(300); ok('22. andou um quadrado: o movimento da barra muda', /🏃 7,5 m/.test(txt('#cel-mov')), txt('#cel-mov')); await clica('[data-act="tok-sel-x"]'); }
await noMapa(e1); { const p = $('.aco-p'); await Promise.all(p ? p.getAnimations().map(x => x.finished) : []); ok('23. tocar no inimigo: painel do alvo embaixo e o mapa inteiro acima dele', !!p && $('.cel-mapa').getBoundingClientRect().bottom <= p.getBoundingClientRect().top + 1 && nada(), p && Math.round(p.getBoundingClientRect().top)); }
await clica('[data-aco="fechar"]'); await clica('.cel-barra [data-cel="atacar"]'); await clica('.cel-folha [data-act="atk"]', 350);
ok('24. Atacar na folha: a folha sai, o pedido abre e o mapa fica à vista para escolher', !!$('.jog-p') && !$('.cel-folha') && $('.cel-mapa').getBoundingClientRect().bottom <= $('.jog-p').getBoundingClientRect().top + 1 && alt() > 250, $('.jog-p') && Math.round(alt()) + ' px de mapa');
await clica(`.jog-p [data-tid="${e1}"]`); await clica('[data-jog="enviar"]', 400);
ok('25. pedido enviado ao mestre', JOGADA.teste.pendentes().some(p => p.charId === idA && p.alvos[0] && p.alvos[0].tid === e1), txt('.jog-al'));
document.removeEventListener('click', vigia, true); ok('26. mover e atacar sem trocar de aba nem rolar a página', trocas === 0 && scrollY === 0 && S.aba === 'masmorra', trocas + ' trocas');
ok('27. a ação usada aparece na faixa, e não num aviso a mais em cima do mapa', !$$('.cmb-alerta').some(x => /Turno de/.test(x.textContent)) && /Ação usada/.test(txt('.cel-vez')), txt('.cel-vez'));

/* o quadro Conjurar aparece por cima de tudo, também sem a folha Magias aberta; a faixa da área fica por cima da barra */
await vez('pj:' + idB, 3); await store.saveCharacter({...P(B()), magias:[{nome:'Bola de Fogo', circ:3, prep:true}], nivel:5}); render(true); await w(250);
{ const topo = (x, y, s) => { const e = document.elementFromPoint(x, y); return !!(e && e.closest(s)); };
  await clica('[data-cel="fechar"]'); MESA_CJ.abrir(B(), 'Bola de Fogo'); await w(300);
  ok('30. o quadro Conjurar abre sem a folha Magias, por cima do topo e das abas', $$('.conj-q').length === 1 && topo(195, 5, '.conj-fundo') && topo(195, innerHeight - 5, '.conj-fundo')); S.conj = null; render(true); await w(100);
  await clica('.cel-barra [data-cel="magias"]'); await clica('.cel-folha [data-act="conj-abrir"]', 300); ok('31. pela folha Magias também, um só', $$('.conj-q').length === 1 && topo(195, innerHeight - 5, '.conj-fundo'));
  S.conj = null; render(true); await w(100); JOGADA.teste.ligar(false); MESA_CJ.abrir(B(), 'Bola de Fogo'); await w(200); await clica('[data-act="conj-onde"]', 400);
  const b = $('.tok-area'), r = b && b.getBoundingClientRect(), e0 = r && document.elementFromPoint(r.left + 20, r.top + 10), quem = e0 ? (e0.id || e0.className) + ': ' + e0.textContent.trim().slice(0, 60) : '-'; $('#toast').style.display = 'none'; /* aviso de um passo anterior */
  ok('32. escolher a área: a faixa fica por cima da barra, a folha sai e o mapa fica acima dela', !!b && !$('.cel-folha') && topo(r.left + 20, r.top + 10, '.tok-area') && topo(r.right - 20, r.bottom - 6, '.tok-area') && $('.cel-mapa').getBoundingClientRect().bottom <= r.top + 1 && nada(), r && [Math.round(r.top), Math.round($('.cel-mapa').getBoundingClientRect().bottom), quem].join(' · '));
  await clica('[data-act="tok-area-x"]', 300); ok('33. cancelar a área volta para o quadro', $$('.conj-q').length === 1); S.conj = null; JOGADA.teste.ligar(true); render(true); await w(200); }

/* 6. mapa inteiro */
await clica('[data-act="foco-sair"]', 400); ok('28. 🗺️ mostra o mapa inteiro na largura da tela', $('#mapa').getBoundingClientRect().width <= innerWidth && nada()); await clica('.cel-ic [data-act="foco"]', 400); ok('29. 🎯 volta para o personagem', $('#mapa').getBoundingClientRect().width > innerWidth && Math.abs(meio()[0]) < 80);
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
