/* Áreas de magia no mapa, Fase 6 (spec DOCUMENTOS/areas-magia-mapa.md): áreas de concentração ficam no mapa.
   Raio Lunar fica até a concentração acabar; quem entra ou começa o turno nela avisa o mestre; Nuvem de Névoa encobre a visão; o mestre tira à mão. */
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
await store.saveCharacter({...P(B()), talentos:[], magias:[{nome:'Raio Lunar', circ:2, prep:true}, {nome:'Nuvem de Névoa', circ:1, prep:true}], nivel:5}); await w(200);
await changeEstado(B(), e => { e.espacos = []; e.dano = 0; }); await w(100);
cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(400);
const viaBotao = async (html, sel) => { const b = document.createElement('div'); b.innerHTML = html; $('#app').appendChild(b); const el = b.querySelector(sel); if (el) el.click(); await w(400); b.remove(); return !!el; };
const conjurarEm = async (nome, px, py) => { await jogador(); await magias(idB); MESA_CJ.abrir(B(), nome); await w(300); await clica('[data-act="conj-onde"]', 400); TK.area.por(px, py); await w(200); await clica('[data-act="tok-area-ok"]', 600); return S.rolls[0]; };
await mestre(); MESA_CJ.vigiar(); /* a primeira leitura só marca o que já existia */

/* 1. Raio Lunar: a área fica no mapa enquanto dura a concentração */
const r1 = await conjurarEm('Raio Lunar', 21, 4);
ok('1a. a rolagem leva a forma e a concentração', r1 && r1.forma && r1.conc && r1.forma.f === 'cilindro', JSON.stringify(r1 && {forma:r1.forma, conc:r1.conc}));
await mestre(); MESA_CJ.vigiar(); await w(400);
const f1 = () => TK.area.fixas(mid)[r1.id], f1Em = Date.now();
ok('1b. o mestre vê a rolagem: concentração em Lyra e a área gravada', !!f1() && f1().conc === idB && f1().aviso && f1().res && f1().res.expr === '2d10' && EF.doAlvoTodos('pj', idB).some(x => x.id === 'conc-' + r1.id), JSON.stringify(f1()));
ok('1c. o mestre vê "No mapa: Raio Lunar" com Tirar', /No mapa:/.test(($('.tokbar') ? $$('.tokbar').map(x => x.textContent).join(' ') : '')) && !!$(`[data-act="tok-fixa-x"][data-id="${r1.id}"]`));
await jogador();
ok('1d. o jogador também vê a área (cópia pública), sem botão de tirar', !!TK.area.fixas(mid)[r1.id] && !$('[data-act="tok-fixa-x"]'));
await mestre(); TK.area.varrer(); await w(100); /* primeira passada: guarda quem já estava dentro */
ok('1e. quem já estava dentro na hora de conjurar não gera aviso', TK.area.avisos().length === 0, JSON.stringify(TK.area.avisos()));

/* 2. alguém entra: aviso com o Efeito em área */
await poe(e3, 20, 4, true); await w(200); TK.area.varrer(); await w(200);
const av = TK.area.avisos()[0];
ok('2a. o esqueleto que entrou gera aviso para o mestre', av && av.tid === e3 && av.como === 'entrou' && /entrou em Raio Lunar/.test($('#app').textContent), JSON.stringify(TK.area.avisos()));
await viaBotao(TK.area.avisosHtml(), '[data-dn="area-fixa"]');
const Ar = DANO.teste.D.area[mid], marc = Object.keys(Ar.sel || {}).filter(k => Ar.sel[k]);
ok('2b. 💥 Efeito em área: regra do Raio Lunar, dano por rolar, só ele marcado', Ar.ab === 'CON' && Ar.expr === '2d10' && Ar.tipo === 'radiante' && !Ar.fixo && JSON.stringify(marc) === JSON.stringify([e3]) && Ar.forma && Ar.forma.f === 'cilindro', JSON.stringify({ab:Ar.ab, expr:Ar.expr, marc}));
await viaBotao(TK.area.avisosHtml(), '[data-dn="area-aviso-x"]');
ok('2c. Ok tira o aviso', TK.area.avisos().length === 0);

/* 3. começa o turno dentro */
TK.area.avisos().forEach(() => TK.area.avisoTirar(0)); /* o esqueleto 3 continua dentro; ele entra na fila com iniciativa */
cmbMexer(mid, x => { x.mons = [...(x.mons || []), {id:'fx1', nome:'Esqueleto 3', qtd:1, total:12, nat:10, bonus:2, tok:e3.slice(4)}]; }); await w(300); TK.area.varrer(); await w(100);
cmbMexer(mid, x => { x.vez = 'fx1'; }); await w(300); TK.area.varrer(); await w(200);
const av2 = TK.area.avisos()[0];
ok('3. a vez de quem está dentro: aviso de começar o turno', av2 && av2.tid === e3 && av2.como === 'turno' && /começa o turno em Raio Lunar/.test($('#app').textContent), JSON.stringify(TK.area.avisos().map(v => [v.nome, v.como])));
TK.area.avisos().forEach(() => TK.area.avisoTirar(0));

/* 4. Nuvem de Névoa: encobre a visão (iluminação ligada, ambiente claro) */
{ const d = TK.mapaTeste(); d.luz = Object.assign({pj:{}}, d.luz || {}, {on:true, amb:'claro'}); render(true); await w(200); $$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800); }
await jogador();
ok('4a. com a luz ligada e sem névoa, o jogador vê os esqueletos', TK.lista().some(t => t.tid === e1) && TK.lista().some(t => t.tid === e2), TK.lista().map(t => t.tid).join(' '));
const r2 = await conjurarEm('Nuvem de Névoa', 16, 4);
await mestre(); MESA_CJ.vigiar(); await w(400);
const f2 = TK.area.fixas(mid)[r2.id];
ok('4b. a névoa fica gravada e encobre', !!f2 && f2.bloq === true && !f2.aviso, JSON.stringify(f2));
await jogador(); await w(300);
ok('4c. o jogador não vê mais os esqueletos atrás da névoa', TK.area.opacas(TK.mapaTeste()).length > 20 && !TK.lista().some(t => t.tid === e1) && !TK.lista().some(t => t.tid === e2), TK.lista().map(t => t.tid).join(' ') + ' · ' + TK.area.opacas(TK.mapaTeste()).length);

/* 5. a Névoa trocou a concentração: o Raio Lunar some do mapa */
{ const falta = 21000 - (Date.now() - f1Em); if (falta > 0) await w(falta); }
await mestre(); TK.area.varrer(); await w(300);
ok('5. a concentração no Raio Lunar acabou: a área saiu do mapa', !TK.area.fixas(mid)[r1.id] && !!TK.area.fixas(mid)[r2.id] && !EF.doAlvoTodos('pj', idB).some(x => x.id === 'conc-' + r1.id), Object.keys(TK.area.fixas(mid)).join(' '));

/* 6. o mestre tira a névoa à mão */
await clica(`[data-act="tok-fixa-x"][data-id="${r2.id}"]`, 400);
await jogador(); await w(300);
ok('6. Tirar: a névoa sai e o jogador volta a ver', !TK.area.fixas(mid)[r2.id] && TK.lista().some(t => t.tid === e1));
cmbMexer(mid, x => { x.ativo = false; });
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
localStorage.removeItem('mesa-problemas');
return R;
