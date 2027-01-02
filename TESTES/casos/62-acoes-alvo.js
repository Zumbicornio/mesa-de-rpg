/* Painel do alvo e ações de combate (tela: 390x844): na vez dele o jogador toca num inimigo e vê Ataques, Magias, Itens e Ações já
   conferidos para aquele alvo; as ações de combate (Agarrar, Empurrar, Ajudar, Esquivar, Desengajar, Disparada, Preparar, Esconder,
   Buscar, Escapar) vão ao mestre e, ao aprovar, a Mesa aplica a regra. Mapa como o do caso 59. */
/* o gerador e a iluminação ficam recolhidos durante a sessão de hoje: abre antes de usar os botões da luz */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };

const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste;
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const toast_ = () => ($('#toast') || {}).textContent || '', limpo = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); };
const mestre = async () => { await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(350); };
const clica = async (s, ms = 250) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const P = o => JSON.parse(JSON.stringify(o));
/* dado fixo (crypto.getRandomValues): 0 = 1 natural, 19 = 20 natural */
const comDado = async (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return await fn(); } finally { crypto.getRandomValues = g0; } };
try {
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 30, H = 10; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += y >= 1 && y <= 8 && (x >= 1 && x <= 7 || x >= 9 && x <= 28) || x === 8 && y === 8 ? '1' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:7, h:8}, {x:9, y:1, w:20, h:8}], doors:[{x:8, y:8, o:'v', t:'normal'}], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]}); delete m.planta; delete m.chanfros; delete m.escombros;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; }); d.salas[1].encontro = {grupos:[{pt:'Esqueleto', en:'Skeleton', qtd:3}]}; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; delete d.andares; if (d.luz) d.luz.on = false; }
render(true); await w(300);
{ const g = document.querySelector('.cel-eng[aria-expanded="false"]'); if (g){ g.click(); await w(250); } } /* no celular o exemplo se salva pelo ⚙ */
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
{ const b = document.querySelector('.mesa.cel [data-cel="opcoes"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } await clica('[data-act="sessao"]', 800);
{ const b = document.querySelector('.mesa.cel [data-cel="mapa"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } { const b = (abreGen(), $('[data-act="luz-off"]')); if (b){ b.click(); await w(400); } }
const mid = MAS.ctx().mid, js = S.chars.filter(c => !isMasterId(c.ownerId)), idA = js.find(c => c.classe !== 'druida').id, idB = js.find(c => c.id !== idA).id, A = () => S.chars.find(c => c.id === idA), B = () => S.chars.find(c => c.id === idB);
if (!TK.monstrosPv(mid).length){ { const b = document.querySelector('.mesa.cel [data-cel="sala"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } await clica('[data-act="sel"][data-i="1"]'); await clica('[data-act="tok-enc"]', 500); }
const E = TK.monstrosPv(mid).sort((a, b) => a.nome.localeCompare(b.nome));
ok('0. três esqueletos e os dois personagens no mapa', E.length === 3 && TK.lista().filter(t => t.pj).length === 2);
if (E.length < 3) return R;
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid]; if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()}; else if (D.mon[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y, vis:true}); else if (d === 'pub') D.mon[k.slice(4)] = {...P(s.mest[mid].mon[k.slice(4)]), x, y, vis:true, pv:undefined, max:undefined}; D.at = Date.now(); });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
const [e1, e2, e3] = E.map(x => 'mon:' + x.id);
await poe('pj:' + idA, 10, 2); await poe('pj:' + idB, 10, 7); await poe(e1, 11, 2); await poe(e2, 20, 2); await poe(e3, 28, 2);
const W_ = (id, nome, base, o) => ({id, nome, base, dado:'1d6', dano:'perfurante', dist:false, cat:'s', bonus:0, props:[], alc:'', ...o});
await store.saveCharacter({...P(A()), inventario:[...(A().inventario || []).filter(i => String(i.nome).toLowerCase() !== 'flechas'), {nome:'Flechas', qtd:40, obs:'', municao:true}] /* o arco gasta flechas (caso 126) */, armas:[W_('aa', 'Adaga', 'adaga', {dado:'1d4', props:['acuidade', 'leve', 'arremesso'], alc:'20/60'}), W_('ac', 'Arco curto', 'arco_curto', {dist:true, props:['munição', 'duas mãos'], alc:'80/320'})], talentos:[], maestrias:[], magias:[]});
await store.saveCharacter({...P(B()), talentos:[], magias:[{nome:'Raio de Fogo', circ:0, extra:true}, {nome:'Raio Ardente', circ:2, prep:true}, {nome:'Curar Ferimentos', circ:1, prep:true}], nivel:5}); await w(200);
await changeEstado(B(), e => { e.espacos = []; }); await w(100);
cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(300);
[[idA, 20], [idB, 15]].forEach(([c, t]) => registrarRolagem({charId:c, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true)); await w(200);
/* novo = começa outro turno (rodada + 1): cada ação de teste num turno livre (a ação e a ação bônus contam por turno) */
const vez = async (v, novo) => { const d = P(CMB.docs[mid]); d.vez = v; d.rodada = (d.rodada || 1) + (novo ? 1 : 0); cmbSalvar(mid, d); await w(200); };
await vez('pj:' + idA);

/* 1. o painel do alvo */
const noMapa = async tid => { const t = TK.lista().find(x => x.tid === tid), cv = $('#mapa'), r = cv.getBoundingClientRect(), c = r.width / TK.tamMapa().w; cv.dispatchEvent(new PointerEvent('click', {clientX:r.left + (t.x + .5) * c, clientY:r.top + (t.y + .5) * c, bubbles:true, pointerType:'mouse'})); await w(250); };
const pn = () => $('.aco-p'), pt = () => pn() ? limpo(pn().innerHTML) : '', aba = async k => { await clica(`[data-aco="aba"][data-k="${k}"]`, 200); };
const op = nome => $$('.aco-b').find(b => b.querySelector('b').textContent.trim() === nome), opTx = nome => op(nome) ? limpo(op(nome).innerHTML) : '';
await jogador(); S.charId = idA; { const v = $('[data-act="foco-sair"]'); if (v){ v.click(); await w(400); } }
await noMapa(e1);
ok('1. na vez dele, tocar no inimigo abre o painel do alvo', !!pn() && /Esqueleto/.test(pt()) && /a 1,5 m/.test(pt()) && !JT.J.q, pt().slice(0, 120));
ok('2. grupos: Ataques e Ações (sem magias nem itens na ficha)', $$('[data-aco="aba"]').map(b => b.dataset.k).join() === 'atk,acao', $$('[data-aco="aba"]').map(b => b.dataset.k).join());
await Promise.all(pn().getAnimations().map(x => x.finished)); /* mede depois da animação de subida (antes media no meio dela às vezes) */
{ const r = pn().getBoundingClientRect(); ok('3. no celular o painel sobe de baixo e o mapa continua à vista', Math.abs(r.bottom - innerHeight) < 2 && r.left <= 1 && r.top > innerHeight * .3 && !getComputedStyle($('.aco-fundo')).display.includes('block'), Math.round(r.top) + '–' + Math.round(r.bottom)); }
ok('4. ataques conferidos para o alvo: arco com o inimigo ao lado tem lembrete', !!op('Adaga') && !/⛔/.test(opTx('Adaga')) && /Inimigo a 1,5 m/.test(opTx('Arco curto')), opTx('Arco curto'));
await noMapa(e2);
ok('5. tocar em outro inimigo troca o alvo; a adaga vira arremesso', /a 15 m/.test(pt()) && !!op('Adaga (arremessar)') && !/⛔/.test(opTx('Adaga (arremessar)')), pt().slice(0, 100));
await aba('acao'); ok('6. ações: Agarrar a 15 m está fora de alcance; as ações em você aparecem', /fora de alcance/.test(opTx('✊ Agarrar')) && !!op('🛡️ Esquivar') && !op('🔓 Escapar do agarrão'), opTx('✊ Agarrar'));
op('✊ Agarrar').click(); await w(200); ok('7. tocar numa opção que não dá explica o motivo', /fora de alcance/.test(toast_()) && !!pn(), toast_());
await noMapa(e1); await aba('atk'); op('Adaga').click(); await w(300);
ok('8. escolher a adaga abre o pedido com o alvo marcado', !pn() && !!$('.jog-p') && JT.J.q && JT.J.q.ref === 'aa' && JT.J.q.sel[e1] === 1, JSON.stringify(JT.J.q && JT.J.q.sel));
await clica('[data-jog="fechar"]');
await vez('pj:' + idB); await jogador(); { const v = $('[data-act="foco-sair"]'); if (v){ v.click(); await w(400); } } await noMapa(e1);
ok('9a. na vez do outro personagem, o painel é dele', !!pn() && JT.J.menu && JT.J.menu.charId === idB); await clica('[data-aco="fechar"]');
await vez(Object.keys(CMB.docs[mid].mons || {})[0] || 'm:ninguem'); await noMapa(e1);
ok('9b. na vez de outro (monstro), tocar no inimigo não abre o painel', !pn() && !JT.J.menu);
await vez('pj:' + idA);

/* 2. Agarrar e Empurrar */
const pede = async (ref, tid, extra) => { await vez('pj:' + idA, true); await jogador(); JT.J.q = null; JT.J.menu = {charId:idA, tid:tid || e1, aba:'acao'}; JT.escolher({tipo:'acao', ref, ...(extra || {})}); await w(200);
  if (JT.J.q){ Object.assign(JT.J.q, extra || {}); await JT.enviar(!tid); } await w(150); return JT.pendentes()[JT.pendentes().length - 1]; };
const card = () => $('.jog-c'), ct = () => card() ? limpo(card().innerHTML) : '', efsMon = tid => EF.doAlvo('mon', tid.slice(4)), efsA = () => EF.doAlvo('pj', idA);
const cdA = 8 + derive(efetiva(A())).m.FOR + derive(efetiva(A())).P;
let p = await pede('agarrar', e1);
ok('10. pedido de Agarrar com a CD e o alvo', p && p.tipo === 'acao' && p.ref === 'agarrar' && p.alvos[0].tid === e1 && p.det === 'CD ' + cdA && /Ocupa um dos ataques/.test(p.alvos[0].lem.join()), p && p.det + ' · ' + (p.alvos[0] || {}).lem);
await mestre(); ok('11. o mestre vê o pedido com o botão de rolar', /Agarrar/.test(ct()) && /Aprovar e rolar/.test(ct()), ct().slice(0, 100));
const n0 = rolFeed().length;
await comDado(0, () => JOGADA.aprovar(p.id)); await w(200);
ok('12. aprovado: o esqueleto rola a resistência, falha e fica Agarrado', rolFeed().length === n0 + 1 && efsMon(e1).some(e => e.k === 'agarrado' && e.origem && e.origem.id === idA), JSON.stringify(efsMon(e1).map(e => e.k)));
await jogador(); ok('13. o jogador vê o resultado', /Agarrar: Esqueleto.*falhou na resistência: está Agarrado/.test($('#app').textContent)); await clica('[data-jog="visto"]');
p = await pede('agarrar', e1); await mestre(); await comDado(19, () => JOGADA.aprovar(p.id)); await w(150);
{ const q = JT.J.docs && Object.values(JT.J.docs).flatMap(d => Object.values(d.itens || {})).find(x => x.id === p.id);
  ok('14. com 20 natural ele passa e nada muda', efsMon(e1).filter(e => e.k === 'agarrado').length === 1 && q && /passou na resistência/.test(q.res || ''), q && q.res); }
p = await pede('empurrar', e1, {opc:'caido'}); ok('15. Empurrar com a opção Derrubar', p && /derrubar/.test(p.rot) && p.opc === 'caido', p && p.rot);
await mestre(); await comDado(0, () => JOGADA.aprovar(p.id)); await w(150); ok('16. falhou: Caído', efsMon(e1).some(e => e.k === 'caido'));
p = await pede('empurrar', e1, {opc:'longe'}); await mestre(); await comDado(0, () => JOGADA.aprovar(p.id)); await w(250);
{ const t = TK.lista().find(x => x.tid === e1); ok('17. falhou: o token vai 1,5 m para longe', t && t.x === 12 && t.y === 2, t && t.x + ',' + t.y); }
{ const P_ = JT.plano({charId:idA, tipo:'acao', ref:'agarrar'}), v = JOGADA.acoes.avalia(P_, {tid:'mon:x', en:'Adult Red Dragon', ks:[]}), v2 = JOGADA.acoes.avalia(P_, {tid:'mon:y', en:'Ogre', ks:[]});
  ok('18. tamanho: dragão Enorme não dá; ogro Grande dá', /grande demais \(Enorme\)/.test(v.nao) && !v2.nao, v.nao + ' / ' + v2.nao); }

/* 3. Ajudar no ataque: o próximo ataque de um aliado tem vantagem e gasta a ajuda */
await poe(e1, 11, 2); await mestre(); efsMon(e1).forEach(e => EF.remover(e.id, 'teste', {quieto:true})); await w(100);
p = await pede('ajudar', e1); await mestre(); await JOGADA.aprovar(p.id); await w(150);
ok('19. Ajudar: o inimigo fica "Ajudado" até o início do próximo turno de quem ajudou', efsMon(e1).some(e => e.acao === 'ajuda' && e.dur.tipo === 'ate_inicio_turno' && e.dur.ref.id === 'pj:' + idA));
await vez('pj:' + idB); await jogador(); JT.J.q = null; S.charId = idB; JOGADA.iniciar(B(), {tipo:'magia', ref:'Raio de Fogo', slot:'', gastar:true}); await w(200);
{ const v = JT.avalia(JT.plano(JT.J.q), JT.cena(B()).L.find(t => t.tid === e1), false); ok('20. o ataque do aliado sugere vantagem pela ajuda', v.ms.includes('vant') && /ajudou: vantagem/.test(v.lem.join()), v.lem.join(' | ')); }
JT.tocar(e1, 0); await JT.enviar(false); p = JT.pendentes()[JT.pendentes().length - 1]; ok('21. e o pedido leva a vantagem sugerida', p && p.alvos[0].sug === 'vant');
await mestre(); await JOGADA.aprovar(p.id); await w(200); ok('22. aprovado o ataque, a ajuda é gasta', !efsMon(e1).some(e => e.acao === 'ajuda'));
await vez('pj:' + idA);

/* 4. ações em você */
p = await pede('esquivar'); ok('23. Esquivar vai direto ao mestre, sem quadro', p && p.ref === 'esquivar' && !p.alvos.length && !$('.jog-p'));
await mestre(); ok('24. o mestre aprova sem rolar', /Esquivar/.test(ct()) && /Aprovar</.test(card().innerHTML)); await JOGADA.aprovar(p.id); await w(150);
ok('25. Esquivando até o início do próximo turno, com o lembrete', efsA().some(e => e.acao === 'esquivar' && e.dur.tipo === 'ate_inicio_turno' && /desvantagem/.test(e.lembrete)));
p = await pede('desengajar'); await mestre(); await JOGADA.aprovar(p.id); await w(150);
{ const e = efsA().find(x => x.acao === 'desengajar'); ok('26. Desengajado só até o fim DESTE turno', e && e.dur.tipo === 'ate_fim_turno' && !e.dur.pulaFim, e && JSON.stringify(e.dur)); }
await mestre(); cmbProximo(mid); await w(300); ok('27. passou a vez: o Desengajado sai, o Esquivando fica', !efsA().some(e => e.acao === 'desengajar') && efsA().some(e => e.acao === 'esquivar'), efsA().map(e => e.nome).join());
await vez('pj:' + idA);
p = await pede('disparada'); await mestre(); await JOGADA.aprovar(p.id); await w(200);
{ const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')), mv = ((s.mest[mid] || {}).mov || {}).disp || {}; ok('28. Disparada marca o 💨 do token (andar o dobro)', !!mv[idA], JSON.stringify(mv)); }
await vez('pj:' + idA, true); await jogador(); JT.J.q = null; JT.J.menu = {charId:idA, tid:e1, aba:'acao'}; JT.escolher({tipo:'acao', ref:'preparar'}); await w(200);
ok('29. Preparar abre o quadro com o campo do gatilho', !!$('.jog-p') && !!$('[data-acotxt]'));
await clica('[data-jog="sem"]'); ok('30. sem o gatilho não envia', /gatilho/.test(toast_()) && !JT.pendentes().some(x => x.ref === 'preparar'), toast_());
{ const i = $('[data-acotxt]'); i.value = 'se o esqueleto se mexer, atiro'; i.dispatchEvent(new Event('input', {bubbles:true})); } await clica('[data-jog="sem"]');
p = JT.pendentes().find(x => x.ref === 'preparar'); ok('31. com o gatilho, vai', p && p.texto === 'se o esqueleto se mexer, atiro');
await mestre(); await JOGADA.aprovar(p.id); await w(150); ok('32. Preparado com o texto', efsA().some(e => e.acao === 'preparar' && /atiro/.test(e.lembrete)));
p = await pede('esconder'); await mestre(); await comDado(19, () => JOGADA.aprovar(p.id)); await w(150);
{ const e = efsA().find(x => x.k === 'invisivel'), r = rolFeed()[0]; ok('33. Esconder: Furtividade CD 15; passou, fica Invisível com a CD para achar', e && /Percepção CD \d+/.test(e.origem.nome) && r && r.rot === 'Furtividade' && r.cd === 15, e && e.origem.nome); }
p = await pede('buscar', '', {per:'intuicao'}); await mestre(); await JOGADA.aprovar(p.id); await w(150); ok('34. Buscar com a perícia escolhida', rolFeed()[0].rot === 'Intuição' && rolFeed()[0].charId === idA, rolFeed()[0].rot);

/* 5. Escapar do agarrão: só aparece Agarrado; o mestre digita a CD */
await mestre(); EF.aplicar({tipo:'condicao', k:'agarrado', visivel:true, dur:{tipo:'indefinida'}}, [{tipo:'pj', id:idA, nome:A().nome}], {quieto:true}); await w(150);
await jogador(); { const v = $('[data-act="foco-sair"]'); if (v){ v.click(); await w(400); } } await noMapa(e1); await aba('acao');
ok('35. Agarrado: aparece "Escapar do agarrão"', !!op('🔓 Escapar do agarrão')); await clica('[data-aco="fechar"]');
p = await pede('escapar', '', {per:'acrobacia'}); await mestre();
ok('36. o mestre vê o campo da CD de fuga', !!$(`[data-acocd="${p.id}"]`));
{ const i = $(`[data-acocd="${p.id}"]`); i.value = '5'; i.dispatchEvent(new Event('input', {bubbles:true})); }
await comDado(19, () => JOGADA.aprovar(p.id)); await w(150); ok('37. passou da CD: o Agarrado sai', !efsA().some(e => e.k === 'agarrado') && rolFeed()[0].rot === 'Acrobacia' && rolFeed()[0].cd === 5);

/* 6. magia no painel: círculo para escolher */
await vez('pj:' + idB); await jogador(); S.charId = idB; { const v = $('[data-act="foco-sair"]'); if (v){ v.click(); await w(400); } } await noMapa(e2);
const abasB = $$('[data-aco="aba"]').map(b => b.dataset.k).join(); await aba('mag');
ok('38. magias de ataque e resistência no painel; cura fica de fora', /mag/.test(abasB) && !!op('Raio de Fogo') && !!op('Raio Ardente') && !op('Curar Ferimentos'), abasB + ' · ' + $$('.aco-b b').map(b => b.textContent).join());
op('Raio Ardente').click(); await w(250); const sl = $('[data-jogslot]');
ok('39. escolher a magia abre o pedido com o alvo e o círculo para escolher', JT.J.q && JT.J.q.tipo === 'magia' && JT.J.q.sel[e2] === 1 && (!sl || sl.options.length > 1), sl ? sl.options.length + ' círculos' : 'um círculo só');
await clica('[data-jog="fechar"]');
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
