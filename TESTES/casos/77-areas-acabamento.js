/* Áreas de magia no mapa, Fase 5 (spec DOCUMENTOS/areas-magia-mapa.md): acabamento (tela: 390x844): faixa fixa embaixo, Como funciona?, toque no desenho, aviso de mexer depois de rolar.
   Mesmo mapa do caso 76: sala B (x 9–28), dois esqueletos à vista e um escondido em volta de (21,4). */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste;
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const toast_ = () => ($('#toast') || {}).textContent || '';
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); };
const mestre = async () => { await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(350); };
/* folha Magias do celular (mesa-celular.js) com a ficha do conjurador */
const magias = async id => { const b = $(`.cel-nome[data-id="${id}"]`); if (b){ b.click(); await w(300); } const a = $('.cel-barra [data-cel="magias"]'); if (a){ a.click(); await w(300); } S.charId = id; };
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
{ const g = document.querySelector('.cel-eng[aria-expanded="false"]'); if (g){ g.click(); await w(250); } } /* no celular o exemplo se salva pelo ⚙ */
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
{ const b = document.querySelector('.mesa.cel [data-cel="opcoes"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } await clica('[data-act="sessao"]', 800);
{ const b = document.querySelector('.mesa.cel [data-cel="mapa"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } { const b = (abreGen(), $('[data-act="luz-off"]')); if (b){ b.click(); await w(400); } }
const mid = MAS.ctx().mid, js = S.chars.filter(c => !isMasterId(c.ownerId)), idA = js.find(c => c.classe !== 'druida').id, idB = js.find(c => c.id !== idA).id, A = () => S.chars.find(c => c.id === idA), B = () => S.chars.find(c => c.id === idB);
if (!TK.monstrosPv(mid).length){ { const b = document.querySelector('.mesa.cel [data-cel="sala"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } await clica('[data-act="sel"][data-i="1"]'); await clica('[data-act="tok-enc"]', 500); }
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
const viaBotao = async (html, sel) => { const b = document.createElement('div'); b.innerHTML = html; $('#app').appendChild(b); const el = b.querySelector(sel); if (el) el.click(); await w(400); b.remove(); return !!el; };

/* 1. celular: a faixa fica fixa embaixo, acima das abas, com a contagem à vista */
await jogador(); await magias(idB);
MESA_CJ.abrir(B(), 'Bola de Fogo'); await w(300); await clica('[data-act="conj-onde"]', 400);
TK.area.por(21, 4); await w(200);
{ const b = $('.tok-area'), r = b && b.getBoundingClientRect(), nav = $('nav.tabs'), rn = nav && nav.getBoundingClientRect(), n = $('#tok-area-n'), rc = n && n.getBoundingClientRect();
  ok('1a. a faixa da área fica fixa embaixo, acima das abas', b && getComputedStyle(b).position === 'fixed' && r.bottom <= innerHeight && (!rn || r.bottom <= rn.top + 1) && r.top > innerHeight / 2, r && Math.round(r.top) + '–' + Math.round(r.bottom) + ' abas ' + (rn ? Math.round(rn.top) : '-'));
  ok('1b. a contagem e os botões ficam na tela', rc && rc.top >= 0 && rc.bottom <= innerHeight && /2 criaturas na área/.test(n.textContent) && $$('.tok-area .btn').every(x => { const q = x.getBoundingClientRect(); return q.right <= innerWidth + 1 && q.bottom <= innerHeight; }), n && n.textContent); }
window.scrollTo(0, 0); await w(100);
{ const b = $('.tok-area'); ok('1c. continua lá com a página rolada', b && b.getBoundingClientRect().bottom <= innerHeight); }

/* 2. Como funciona? */
{ const dt = $('.tok-area-aj'); ok('2. "Como funciona?" explica a metade do quadrado e o aliado marcado', dt && /metade de um quadrado/.test(dt.textContent) && /aliado/.test(dt.textContent) && /só quem está à vista/.test(dt.textContent), dt ? dt.textContent.replace(/\s+/g, ' ').slice(0, 90) : 'sem'); }

/* 3. tocar no desenho dos 4 s: nome da magia e quem conjurou */
await clica('[data-act="tok-area-ok"]', 600);
const r = S.rolls[0];
const tocou = TK.area.tocarFlash(21.5, 4.5); await w(150);
ok('3a. tocar na área desenhada mostra a magia e quem conjurou', tocou && /Bola de Fogo/.test(toast_()) && new RegExp('conjurada por ' + B().nome.replace(/[()]/g, '.')).test(toast_()), toast_());
ok('3b. tocar fora dela não mostra nada', TK.area.tocarFlash(2.5, 2.5) === false);

/* 4. mestre: mexer depois de rolar avisa */
await mestre();
DANO.abrirArea(r.id); await w(300);
await viaBotao(DANO.area(mid), '[data-dn="area-mapa"]'); await clica('[data-act="tok-area-ok"]', 400); /* a área fica marcada no mapa */
await viaBotao(DANO.area(mid), '[data-dn="area-rolar"]');
const Ar = DANO.teste.D.area[mid];
ok('4a. resistências roladas', !!Ar.res, Ar.res ? Ar.res.partes ? 'ok' : JSON.stringify(Object.keys(Ar.res)) : toast_());
ok('4b. antes de mexer, sem aviso', !/alvos antigos/.test(DANO.area(mid)));
await clica('[data-act="tok-area-mover"]', 300); TK.area.por(12, 7); await w(200); await clica('[data-act="tok-area-ok"]', 400);
ok('4c. mexer na área depois de rolar: aviso no toque e no efeito', /alvos antigos/.test(toast_()) && /As resistências já foram roladas para os alvos antigos/.test(DANO.area(mid)), toast_());
await viaBotao(DANO.area(mid), '[data-dn="area-novo"]');
ok('4d. Novo efeito tira o aviso', !/alvos antigos/.test(DANO.area(mid)));
TK.area.fechar(mid);
cmbMexer(mid, x => { x.ativo = false; });
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
localStorage.removeItem('mesa-problemas');
return R;
