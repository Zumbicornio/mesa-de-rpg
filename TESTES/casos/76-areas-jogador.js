/* Áreas de magia no mapa, Fase 4 (spec DOCUMENTOS/areas-magia-mapa.md): o jogador escolhe no mapa onde a magia cai.
   Mapa feito à mão (como o caso 59): sala A (x 1–7) e sala B (x 9–28), y 1–8. Bola de Fogo sobre dois esqueletos à vista e um escondido:
   a rolagem leva os 2 que o jogador vê; o mestre abre o Efeito em área e vê os 3. Despedaçar fora do alcance trava; Mãos Flamejantes sai do token. */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste;
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const toast_ = () => ($('#toast') || {}).textContent || '';
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); };
const mestre = async () => { await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(350); };
/* mini aba Ataques (onde ficam as magias) com a ficha do conjurador */
const magias = async id => { const a = $$('button').find(x => /^\W*Ataques/.test(x.textContent.trim())); if (a){ a.click(); await w(300); } const b = $(`[data-act="mini-ficha"][data-id="${id}"]`); if (b && !b.classList.contains('pri')){ b.click(); await w(300); } S.charId = id; };
const clica = async (s, ms = 300) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const barra = () => ($('.tok-area') || {}).textContent ? $('.tok-area').textContent.replace(/\s+/g, ' ').trim() : '';
const P = o => JSON.parse(JSON.stringify(o));
try {
JT.ligar(false); /* primeiro sem a aprovação: a magia rola na hora */
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 30, H = 10; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += y >= 1 && y <= 8 && (x >= 1 && x <= 7 || x >= 9 && x <= 28) || x === 8 && y === 8 ? '1' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:7, h:8}, {x:9, y:1, w:20, h:8}], doors:[{x:8, y:8, o:'v', t:'normal'}], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]}); delete m.planta; delete m.chanfros; delete m.escombros;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; }); d.salas[1].encontro = {grupos:[{pt:'Esqueleto', en:'Skeleton', qtd:3}]}; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; delete d.andares; if (d.luz) d.luz.on = false; }
render(true); await w(300);
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
await clica('[data-act="sessao"]', 800);
{ const b = (abreGen(), $('[data-act="luz-off"]')); if (b){ b.click(); await w(400); } }
const mid = MAS.ctx().mid, js = S.chars.filter(c => !isMasterId(c.ownerId)), idA = js.find(c => c.classe !== 'druida').id, idB = js.find(c => c.id !== idA).id, A = () => S.chars.find(c => c.id === idA), B = () => S.chars.find(c => c.id === idB);
if (!TK.monstrosPv(mid).length){ await clica('[data-act="sel"][data-i="1"]'); await clica('[data-act="tok-enc"]', 500); }
const E = TK.monstrosPv(mid).sort((a, b) => a.nome.localeCompare(b.nome));
ok('0. três esqueletos e os dois personagens no mapa', E.length === 3 && TK.lista().filter(t => t.pj).length === 2, E.map(x => x.nome).join());
if (E.length < 3) return R;
const poe = async (k, x, y, vis = true) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid];
    if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()};
    else if (d === 'pub' && !vis) delete D.mon[k.slice(4)];
    else if (D.mon[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y, vis});
    else if (d === 'pub') D.mon[k.slice(4)] = {...P(s.mest[mid].mon[k.slice(4)]), x, y, vis:true, pv:undefined, max:undefined}; D.at = Date.now(); });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
const [e1, e2, e3] = E.map(x => 'mon:' + x.id);
await poe('pj:' + idA, 10, 7); await poe('pj:' + idB, 10, 4); await poe(e1, 20, 3); await poe(e2, 21, 3); await poe(e3, 20, 5, false);
await store.saveCharacter({...P(B()), talentos:[], magias:[{nome:'Bola de Fogo', circ:3, prep:true}, {nome:'Despedaçar', circ:2, prep:true}, {nome:'Mãos Flamejantes', circ:1, prep:true}], nivel:5}); await w(200);
await changeEstado(B(), e => { e.espacos = []; e.dano = 0; }); await w(100);
cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(400);

/* 1. jogador: Bola de Fogo */
await jogador(); await magias(idB);
ok('1a. o jogador não vê o esqueleto escondido', TK.lista().some(t => t.tid === e1) && !TK.lista().some(t => t.tid === e3), TK.lista().map(t => t.tid).join(' '));
MESA_CJ.abrir(B(), 'Bola de Fogo'); await w(300);
ok('1b. o quadro de conjurar mostra 📐 Escolher onde, com a área e o alcance', !!$('[data-act="conj-onde"]') && /esfera de 6 m de raio · alcance 45 m/.test(($('.conj-q') || {}).textContent || ''), (($('.conj-q') || {}).textContent || '').replace(/\s+/g, ' ').slice(0, 200));
await clica('[data-act="conj-onde"]', 400);
ok('1c. o quadro some e a área abre no mapa, com Conjurar aqui e Voltar', !$('.conj-q') && !!TK.area.atual() && /Toque onde Bola de Fogo vai explodir/.test(barra()) && /Conjurar aqui/.test(barra()) && /Voltar/.test(barra()), barra());
ok('1d. a área sai do token do personagem (para o alcance)', TK.area.atual() && TK.area.atual().forma.de === 'pj:' + idB && TK.area.atual().fixo === true);
TK.area.por(21, 4); await w(200);
const dentro = TK.area.conta().tids.slice().sort();
ok('1e. no mapa do jogador: os dois esqueletos à vista dentro', JSON.stringify(dentro) === JSON.stringify([e1, e2].sort()), dentro.join(' '));
const n0 = rolFeed().length, esp0 = (est(B()).espacos || [])[2] || 0;
await clica('[data-act="tok-area-ok"]', 600);
const r = S.rolls[0];
ok('1f. ✔ Conjurar aqui rola a magia e gasta o espaço', rolFeed().length > n0 && r && r.magia === 'Bola de Fogo' && r.area && ((est(B()).espacos || [])[2] || 0) === esp0 + 1, r && r.texto);
ok('1g. a rolagem leva a forma posta (r.forma)', r && r.forma && r.forma.f === 'esfera' && r.forma.t === 6 && r.forma.x === 21 && r.forma.y === 4 && r.forma.mid === mid && r.forma.andar === 0 && r.forma.de === 'pj:' + idB, JSON.stringify(r && r.forma));
ok('1h. e os alvos que o jogador vê (sem o escondido)', r && JSON.stringify((r.alvos || []).slice().sort()) === JSON.stringify([e1, e2].sort()), JSON.stringify(r && r.alvos));
ok('1i. a área sai do mapa e fica só o desenho de 4 s', !TK.area.atual() && TK.area.flash().length === 1 && !$('.tok-area'), TK.area.flash().length);
await w(2000); ok('1j. aos 2 s o desenho ainda está lá', TK.area.flash().length === 1);
await w(2400); ok('1k. depois de 4 s some', TK.area.flash().length === 0);

/* 2. a rolagem chega aos outros: o desenho aparece por 4 s */
dzNovas({}); dzNovas({outro:{lista:[{...P(r), id:'zz-area-' + Date.now(), by:'outro', at:Date.now()}]}}); await w(150);
ok('2. rolagem de outra pessoa com forma: todos veem a área', TK.area.flash().length === 1 && TK.area.flash()[0].forma.x === 21);

/* 3. mestre abre o Efeito em área: a conta é refeita com os tokens dele */
await mestre();
DANO.abrirArea(r.id); await w(300);
const Ar = DANO.teste.D.area[mid], marc = Object.keys(Ar.sel || {}).filter(k => Ar.sel[k]).sort();
ok('3a. o mestre vê os três marcados (o escondido também)', JSON.stringify(marc) === JSON.stringify([e1, e2, e3].sort()), marc.join(' '));
ok('3b. a forma vem no lugar em que o jogador pôs', Ar.forma && Ar.forma.f === 'esfera' && Ar.forma.x === 21 && Ar.forma.y === 4, JSON.stringify(Ar.forma));
ok('3c. o aviso diz quantas foram marcadas', /3 criaturas marcadas/.test(toast_()), toast_());
DANO.area(mid); { const b = document.createElement('div'); b.innerHTML = DANO.area(mid); $('#app').appendChild(b); const el = b.querySelector('[data-dn="area-mapa"]'); if (el) el.click(); await w(300); b.remove(); }
ok('3d. 📐 Mover no mapa abre a forma no mesmo lugar', TK.area.atual() && TK.area.atual().forma.x === 21 && TK.area.atual().forma.y === 4 && TK.area.conta().tids.length === 3, TK.area.atual() && JSON.stringify(TK.area.atual().forma));
TK.area.fechar(mid);

/* 4. Despedaçar: fora do alcance trava; Voltar reabre o quadro */
await jogador(); await magias(idB);
MESA_CJ.abrir(B(), 'Despedaçar'); await w(300); await clica('[data-act="conj-onde"]', 400);
TK.area.por(28, 2); await w(200);
const bOk = () => $('[data-act="tok-area-ok"]');
ok('4a. a 25,5 m (alcance 18 m): vermelho, aviso e botão travado', TK.area.fora() > 18 && /Fora do alcance \(25,5 m; alcance 18 m\)/.test(barra()) && bOk() && bOk().disabled, barra());
TK.area.por(15, 4); await w(200);
ok('4b. dentro do alcance o botão destrava', TK.area.fora() === 0 && bOk() && !bOk().disabled && !/Fora do alcance/.test(($('#tok-area-n') || {}).textContent || ''), barra());
TK.area.por(28, 2); await w(200); const n1 = rolFeed().length; await clica('[data-act="tok-area-ok"]', 300);
ok('4c. fora do alcance, confirmar não conjura', rolFeed().length === n1 && !!TK.area.atual());
await clica('[data-act="tok-area-x"]', 400);
ok('4d. ✖ Voltar tira a área e reabre o quadro de conjurar', !TK.area.atual() && !!$('.conj-q') && /Despedaçar/.test($('.conj-q').textContent) && rolFeed().length === n1);
await clica('[data-act="conj-nao"]');

/* 5. Mãos Flamejantes: o cone nasce colado no token e não troca de dono */
MESA_CJ.abrir(B(), 'Mãos Flamejantes'); await w(300); await clica('[data-act="conj-onde"]', 400);
const fa = TK.area.atual();
ok('5a. o cone já sai do personagem, sem pedir token', fa && fa.forma.f === 'cone' && fa.forma.de === 'pj:' + idB && bOk() && !bOk().disabled && !/Toque no token/.test(barra()), barra());
TK.area.por(10.5, 7.5); await w(200);
ok('5b. tocar em outro personagem não muda de onde o cone sai', TK.area.atual().forma.de === 'pj:' + idB, TK.area.atual().forma.de);
TK.area.por(14, 4.5); await w(200);
ok('5c. arrastar para leste gira o cone', TK.area.atual().forma.ang === 0, TK.area.atual().forma.ang);
await clica('[data-act="tok-area-x"]', 300); await clica('[data-act="conj-nao"]');

/* 6. com a aprovação de jogadas ligada: o pedido leva a área, e o mestre aprova */
JT.ligar(true);
MESA_CJ.abrir(B(), 'Bola de Fogo'); await w(300); await clica('[data-act="conj-onde"]', 400);
TK.area.por(21, 4); await w(200); const n2 = rolFeed().length;
await clica('[data-act="tok-area-ok"]', 600);
const pd = JT.pendentes()[0];
ok('6a. o pedido sai direto, com a área e os alvos que ele vê, sem rolar', pd && pd.areaF && pd.areaF.x === 21 && pd.areaF.y === 4 && JSON.stringify(pd.alvos.map(a => a.tid).sort()) === JSON.stringify([e1, e2].sort()) && rolFeed().length === n2 && !$('.jog-p'), JSON.stringify(pd && {areaF:pd.areaF, alvos:pd.alvos.map(a => a.tid)}));
await mestre();
ok('6b. o cartão do mestre mostra a área posta', /📐 esfera de 6 m de raio posta no mapa/.test(($('.jog-c') || {}).textContent || ''), (($('.jog-c') || {}).textContent || '').replace(/\s+/g, ' ').slice(0, 160));
await clica('[data-jog="aprovar"]', 900);
const r2 = rolFeed().find(x => x.magia === 'Bola de Fogo' && x.id !== r.id), A2 = DANO.teste.D.area[mid], m2 = Object.keys(A2.sel || {}).filter(k => A2.sel[k]).sort();
ok('6c. aprovado: a rolagem leva a forma e o Efeito em área marca os três', r2 && r2.forma && r2.forma.x === 21 && JSON.stringify(m2) === JSON.stringify([e1, e2, e3].sort()), JSON.stringify(r2 && r2.forma) + ' · ' + m2.join(' '));
ok('6d. o mestre também vê o desenho de 4 s', TK.area.flash().length >= 1);
JT.ligar(false);

/* 7. sem combate: conjura como antes, sem passo de mapa */
cmbMexer(mid, x => { x.ativo = false; }); await w(300);
await jogador(); await magias(idB); MESA_CJ.abrir(B(), 'Bola de Fogo'); await w(300);
ok('7. fora do combate não há 📐 Escolher onde', !$('[data-act="conj-onde"]') && !!$('[data-act="conj-ok"]') && /^Conjurar$/.test($('[data-act="conj-ok"]').textContent.trim()));
await clica('[data-act="conj-nao"]');
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
localStorage.removeItem('mesa-problemas');
return R;
