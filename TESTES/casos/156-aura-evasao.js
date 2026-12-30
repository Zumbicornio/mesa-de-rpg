/* Aura de Proteção do Paladino para os aliados e Evasão (pedido de 30/12).
   Aura: quem está a até 3 m de um Paladino de nível 6 (9 m no 18) soma o Carisma dele nas resistências, medido pelos tokens.
   Evasão (Monge e Ladino 7, Assassino): em resistência de Destreza que corta o dano pela metade, passar = zero e falhar = metade. */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste;
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const limpo = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); };
const mestre = async () => { await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(350); };
const clica = async (s, ms = 250) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const P = o => JSON.parse(JSON.stringify(o));
const comDado = async (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return await fn(); } finally { crypto.getRandomValues = g0; } };
try {
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 30, H = 10; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += y >= 1 && y <= 8 && (x >= 1 && x <= 7 || x >= 9 && x <= 28) || x === 8 && y === 8 ? '1' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:7, h:8}, {x:9, y:1, w:20, h:8}], doors:[{x:8, y:8, o:'v', t:'normal'}], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]}); delete m.planta; delete m.chanfros; delete m.escombros;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; }); d.salas[1].encontro = {grupos:[{pt:'Esqueleto', en:'Skeleton', qtd:3}]}; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; delete d.andares; if (d.luz) d.luz.on = false; }
render(true); await w(300);
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
await clica('[data-act="sessao"]', 800);
{ const b = (abreGen(), $('[data-act="luz-off"]')); if (b){ b.click(); await w(400); } }
const mid = MAS.ctx().mid, js = S.chars.filter(c => !isMasterId(c.ownerId)), idA = js[0].id, idB = js.find(c => c.id !== idA).id, A = () => S.chars.find(c => c.id === idA), B = () => S.chars.find(c => c.id === idB);
if (!TK.monstrosPv(mid).length){ await clica('[data-act="sel"][data-i="1"]'); await clica('[data-act="tok-enc"]', 500); }
const E = TK.monstrosPv(mid).sort((a, b) => a.nome.localeCompare(b.nome));
ok('0. três esqueletos e os dois personagens no mapa', E.length === 3 && TK.lista().filter(t => t.pj).length === 2);
if (E.length < 3) return R;
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid]; if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()}; else if (D.mon[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y, vis:true}); else if (d === 'pub') D.mon[k.slice(4)] = {...P(s.mest[mid].mon[k.slice(4)]), x, y, vis:true}; });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
const muda = async (id, o) => { await store.saveCharacter({...P(S.chars.find(c => c.id === id)), ...o}); await w(120); };
const AT = {FOR:10, DES:14, CON:12, INT:10, SAB:10, CAR:16}, zero = {talentos:[], magias:[], armas:[], maestrias:[], inventario:[], armadura:'nenhuma', escudo:false, companheiros:[], subclasse:'', invocacoes:[]};
await muda(idA, {...zero, classe:'paladino', nivel:6, atributos:AT}); await muda(idB, {...zero, classe:'guerreiro', nivel:6, atributos:{...AT, CAR:10}});
await changeEstado(A(), e => { e.dano = 0; }); await changeEstado(B(), e => { e.dano = 0; }); await w(100);
const e1 = 'mon:' + E[0].id, res = (id, ab) => rolAlvo(S.chars.find(c => c.id === id), {k:'res:' + ab}), bon = (id, ab) => res(id, ab).o.bonus;
const des = derive(B()).m.DES, sv = (c, a) => derive(c).saves.find(s => s.a === a).v;
/* ---- aura ---- */
await poe('pj:' + idA, 10, 2); await poe('pj:' + idB, 12, 2);
ok('1a. a 3 m do Paladino: +3 em toda resistência', TK.distPj(mid, idA, idB) === 2 && bon(idB, 'DES') === des + 3 && bon(idB, 'SAB') === sv(B(), 'SAB') + 3, bon(idB, 'DES'));
ok('1b. a rolagem diz de quem é a aura', /Aura de Proteção de .+ \+3/.test(res(idB, 'DES').aura) && res(idB, 'DES').aura.includes(A().nome), res(idB, 'DES').aura);
{ const r = MESA_API.teste(idB, 'res:DES', {cd:12, quieto:true, mid}); ok('1c. vale na rolagem de verdade e aparece no histórico', r.bonus === des + 3 && /Aura de Proteção/.test(limpo(rolLinha(r, true))), limpo(rolLinha(r, true))); }
ok('1d. o próprio Paladino soma uma vez só, sem aviso', bon(idA, 'SAB') === sv(A(), 'SAB') && !res(idA, 'SAB').aura);
ok('1e. aviso na ficha dos dois', /Aura de Proteção de/.test(limpo(auraLinha(B(), derive(B())))) && /aliados a até 3 m/.test(limpo(auraLinha(A(), derive(A())))), limpo(auraLinha(B(), derive(B()))));
ok('1f. perícia e teste de atributo não mudam', !rolAlvo(B(), {k:'per:percepcao'}).aura && rolAlvo(B(), {k:'atr:DES'}).o.bonus === des);
await poe('pj:' + idB, 13, 2); ok('1g. a 4,5 m não soma', bon(idB, 'DES') === des && !res(idB, 'DES').aura);
await muda(idA, {nivel:18}); await poe('pj:' + idB, 16, 2); ok('1h. nível 18: alcança 9 m', bon(idB, 'DES') === des + 3); await poe('pj:' + idB, 17, 2); ok('1i. e não 10,5 m', bon(idB, 'DES') === des);
await muda(idA, {nivel:5}); await poe('pj:' + idB, 11, 2); ok('1j. Paladino de nível 5 ainda não tem', bon(idB, 'DES') === des); await muda(idA, {nivel:6});
await muda(idA, {atributos:{...AT, CAR:8}}); ok('1k. Carisma baixo: mínimo +1', bon(idB, 'DES') === des + 1); await muda(idA, {atributos:AT});
const atordoa = async (id, c) => { EF.aplicar({tipo:'condicao', k:'atordoado', nome:'Atordoado', dur:{tipo:'indefinida'}}, [{tipo:'pj', id, nome:c.nome}], {}); await w(150); }, solta = async id => { EF.doAlvoTodos('pj', id).forEach(e => EF.remover(e.id, 'teste')); await w(150); };
await atordoa(idA, A());
ok('1l. Paladino Incapacitado: a aura some para os dois', bon(idB, 'DES') === des && bon(idA, 'SAB') === sv(A(), 'SAB') - 3 && /sem a Aura/.test(res(idA, 'SAB').aura), JSON.stringify({i:EF.incapaz(idA, false), b:bon(idB, 'DES'), a:res(idA, 'SAB').aura}));
await solta(idA); ok('1m. e volta quando passa', bon(idB, 'DES') === des + 3);
await changeEstado(A(), e => { e.dano = 999; }); await w(100); ok('1n. com 0 PV também não vale', bon(idB, 'DES') === des); await changeEstado(A(), e => { e.dano = 0; }); await w(100); await solta(idA);
await muda(idB, {classe:'paladino', atributos:{...AT, CAR:12}}); ok('1o. dois Paladinos: só a maior', bon(idB, 'CON') === sv(B(), 'CON') - 1 + 3); await muda(idB, {classe:'guerreiro', atributos:{...AT, CAR:10}});
await jogador(); ok('2a. no aparelho do jogador a conta é a mesma', bon(idB, 'DES') === des + 3, bon(idB, 'DES')); entrarAba('fichas'); await w(200); ok('2b. e também com a ficha aberta, fora do mapa', bon(idB, 'DES') === des + 3);
await mestre();
await changeEstado(B(), e => { e.dano = 999; e.morte = {s:0, f:0}; }); await w(100);
{ const au = auraPara(efetiva(B()), derive(efetiva(B()))); ok('2c. o teste contra a morte também soma', au && au.n === 3); } await changeEstado(B(), e => { e.dano = 0; }); await w(100); await solta(idB);
/* ---- Evasão no efeito em área ---- */
await muda(idB, {classe:'monge', nivel:7}); await poe('pj:' + idB, 20, 5);
cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [{nome:E[0].nome, bonus:0, en:'Skeleton', tok:E[0].id}], {}); await w(300);
ok('3a. quem tem Evasão', evasaoDe(B(), mid) === 'Evasão' && evasaoDe(A(), mid) === '');
await muda(idB, {nivel:6}); ok('3b. Monge 6 ainda não', evasaoDe(B(), mid) === ''); await muda(idB, {classe:'ladino', nivel:7}); ok('3c. Ladino 7 tem', evasaoDe(B(), mid) === 'Evasão');
const D = DANO.teste.D, dl = DANO.teste.danoLinha, area = async (o, dado) => { const h0 = document.createElement('div'); DANO.area(mid); Object.assign(D.area[mid], {ab:'DES', cd:15, expr:'20', tipo:'fogo', metade:true, partes:null, fixo:null, pjModo:'rolar', res:null, sel:{['pj:' + idA]:1, ['pj:' + idB]:1, [e1]:1}, ...o});
  h0.innerHTML = DANO.area(mid); document.getElementById('app').appendChild(h0); await comDado(dado, async () => { h0.querySelector('[data-dn="area-rolar"]').click(); await w(300); }); h0.remove(); return D.area[mid].res; };
{ const R1 = await area({}, 0), b = R1.lin['pj:' + idB], a = R1.lin['pj:' + idA]; ok('3d. falhou: metade para quem tem Evasão, inteiro para o outro', !b.ok && dl(R1, b).n === 10 && /Evasão: metade/.test(dl(R1, b).notas.join()) && !a.ok && dl(R1, a).n === 20, JSON.stringify([dl(R1, b), dl(R1, a)])); ok('3e. a tela mostra', /Evasão: metade/.test(limpo(DANO.area(mid)))); }
{ const R1 = await area({}, 19), b = R1.lin['pj:' + idB], a = R1.lin['pj:' + idA]; ok('3f. passou: zero para quem tem Evasão, metade para o outro', b.ok && dl(R1, b).n === 0 && /sem dano/.test(dl(R1, b).notas.join()) && a.ok && dl(R1, a).n === 10, JSON.stringify([dl(R1, b), dl(R1, a)])); }
{ const R1 = await area({ab:'CON'}, 0); ok('3g. em Constituição a Evasão não vale', dl(R1, R1.lin['pj:' + idB]).n === 20); }
{ const R1 = await area({metade:false}, 0); ok('3h. nem quando passar não dá metade', dl(R1, R1.lin['pj:' + idB]).n === 20); }
await atordoa(idB, B()); ok('3i. Incapacitado não usa', evasaoDe(B(), mid) === ''); await solta(idB);
{ const R1 = await area({pjModo:'pedir'}, 0); ok('3j. com o jogador rolando, a linha já guarda a Evasão', R1.lin['pj:' + idB].espera && R1.lin['pj:' + idB].ev === 'Evasão'); }
{ const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { if (s[d][mid].mon[E[0].id]) s[d][mid].mon[E[0].id].en = 'Assassin'; }); localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(200);
  const R1 = await area({}, 0), m = R1.lin[e1]; ok('3k. monstro com o traço (Assassino) usa também', m && !m.ok && m.ev === 'Evasão' && dl(R1, m).n === 10, m && JSON.stringify({ok:m.ok, ev:m.ev})); }
/* armadilha do mapa: a mesma conta no painel da sala */
{ const d = TK.mapaTeste(); d.salas[0].armadilha = {nome:'Fosso coberto', gatilho:'Pisar no meio da sala', efeito:'Destreza CD 13: falha, 2d10 de dano Concussão e cai no fosso; sucesso, metade.', det:13}; render(true); await w(300); await clica('[data-act="sel"][data-i="0"]', 300); { const b = $$('button').find(z => z.textContent.trim() === 'Eventos' && z.closest('[role=tablist], .row, nav, div') && z.dataset.act !== 'aba'); if (b) b.click(); await w(300); }
  const rola = async v => { await comDado(v, () => clica('[data-act="tst"][data-k="a0"][data-t="sv"]', 400)); const q = $$('.rol-lista[aria-live]').find(z => /^Resistência CD 13/.test(z.textContent.trim())); return q ? [...q.children].map(x => limpo(x.innerHTML)) : []; }, de = (L, c) => L.find(x => x.startsWith(c.nome)) || '';
  const f = await rola(0); ok('3l. armadilha, falhou: metade com Evasão, inteiro sem', /1 de dano/.test(de(f, B())) && /Evasão/.test(de(f, B())) && /2 de dano/.test(de(f, A())) && !/Evasão/.test(de(f, A())), f.join(' | '));
  const p = await rola(19); ok('3m. armadilha, passou: sem dano com Evasão, metade sem', /sem dano/.test(de(p, B())) && /10 de dano/.test(de(p, A())), p.join(' | '));
  await muda(idB, {pericias:['percepcao']}); await comDado(0, () => clica('[data-act="tst"][data-k="a0"][data-t="per"]', 400)); const pq = $$('.rol-lista[aria-live]').find(z => /^Percepção CD 13/.test(z.textContent.trim())), pt = pq ? limpo(pq.innerHTML) : '';
  ok('3n. Procurar com o Ladino 7: o painel mostra o 1 valendo 10 (Talento Confiável)', /d20 \[1\] → 10/.test(pt) && /Talento Confiável/.test(pt), pt); delete d.salas[0].armadilha; }
/* Colégio da Dança 14: divide com quem está encostado */
await muda(idA, {classe:'bardo', nivel:14, subclasse:'Colégio da Dança'}); await muda(idB, {classe:'guerreiro', nivel:5}); await poe('pj:' + idA, 10, 2); await poe('pj:' + idB, 11, 2);
ok('4a. Evasão Liderada: no bardo e em quem está a 1,5 m', evasaoDe(A(), mid) === 'Evasão Liderada' && /^Evasão Liderada de /.test(evasaoDe(B(), mid)), evasaoDe(B(), mid)); await poe('pj:' + idB, 12, 2); ok('4b. a 3 m, não', evasaoDe(B(), mid) === '');
} catch(e){ R.ERRO = 'FALHA · ' + (e && e.stack || e); }
return R;
