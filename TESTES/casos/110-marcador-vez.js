/* Marcador de vez no mapa (spec DOCUMENTOS/concorrentes-lote2.md, item 1): anel dourado no token de quem joga agora, para todos.
   Grupo de monstros sem token ligado ("2× Goblin"): todos os tokens com esse nome (menos os caídos). Monstro escondido: só o mestre vê o anel.
   Mapa: sala A (x 2–8, y 1–5) e sala B (x 13–18), corredor na linha y = 3. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok;
const verComo = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(500); };
const clica = async (s, ms = 300) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const vez = () => TK.vez().sort().join(',');
/* pixels do anel (#ffd66e) no canvas dos tokens; a borda dourada dos personagens é outra cor (#e0b555) */
const ouro = () => { const cv = $('#tokens'); if (!cv || !cv.width) return -1; const p = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0;
  for (let i = 0; i < p.length; i += 4) if (p[i+3] > 200 && p[i] > 240 && p[i+1] > 198 && p[i+1] < 228 && p[i+2] > 85 && p[i+2] < 135) n++; return n; };
try {
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 22, H = 8; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += (y >= 1 && y <= 5 && (x >= 2 && x <= 8 || x >= 13 && x <= 18)) ? '1' : (y === 3 && (x <= 1 || x >= 9 && x <= 12)) ? '2' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:2, y:1, w:7, h:5}, {x:13, y:1, w:6, h:5}], doors:[], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]});
  delete m.planta; delete m.chanfros; delete m.escombros; delete m.fundo; delete m.paredes; delete m.portasL; delete m.janelas;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; delete s.perigo; delete s.armadilha; });
  d.armCorr = []; d.perCorr = []; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; d.luz = {on:false, pj:{}}; delete d.andares; }
render(true); await w(300);
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
await clica('[data-act="sessao"]', 800);
const mid = MAS.ctx().mid;
TK.monVolta(mid, {g1:{nome:'Goblin 1', en:'Goblin', n:1, x:14, y:2, andar:0, tam:1, vis:true, pv:7, max:7},
  g2:{nome:'Goblin 2', en:'Goblin', n:2, x:16, y:2, andar:0, tam:1, vis:true, pv:7, max:7},
  o1:{nome:'Ogro', en:'Ogre', n:0, x:15, y:4, andar:0, tam:2, vis:false, pv:59, max:59}});
await w(200);
const pjs = TK.lista().filter(t => t.pj), A = pjs[0], B = pjs[1];
ok('0. dois personagens e três monstros no mapa', pjs.length >= 2 && TK.lista().filter(t => t.mon).length === 3, TK.lista().map(t => t.tid).join());

/* combate: A 20, B 15, Goblins 12, Ogro 5 */
cmbIniciar(mid, [A, B].map(t => ({charId:t.cid, nome:t.nome, bonus:0})), [{nome:'Goblin', bonus:2, qtd:2}, {nome:'Ogro', bonus:-1, qtd:1}], {}); await w(300);
[[A, 20], [B, 15]].forEach(([t, n]) => registrarRolagem({charId:t.cid, nome:t.nome, rot:'Iniciativa', tipo:'iniciativa', mid, total:n, nat:10, bonus:0, dados:[10]}, true));
cmbMexer(mid, doc => { doc.mons = doc.mons.map(m => ({...m, total:m.nome === 'Goblin' ? 12 : 5})); }); await w(300);
render(true); await w(300);
const ouro0 = ouro();
ok('1a. combate antes da 1ª rodada: ninguém com o anel', vez() === '' && ouro0 === 0, vez() + ' · ' + ouro0 + ' px');

cmbProximo(mid); render(true); await w(300);
const ouroA = ouro();
ok('1b. vez do 1º personagem: o anel é dele', vez() === A.tid, vez());
ok('1c. o anel aparece no mapa (dourado claro em volta do token)', ouroA > 30, ouroA + ' px');
cmbProximo(mid); render(true); await w(300);
ok('1d. próximo turno: o anel passa para o 2º personagem', vez() === B.tid, vez());

cmbProximo(mid); render(true); await w(300);
ok('2a. vez do grupo "2× Goblin" sem token ligado: os dois Goblins', vez() === 'mon:g1,mon:g2', vez());
{ const d0 = TK.monFoto(mid); d0.g2.caido = true; d0.g2.pv = 0; TK.monVolta(mid, d0); await w(200); render(true); await w(200); }
ok('2b. Goblin caído não ganha o anel', vez() === 'mon:g1', vez());

cmbMexer(mid, doc => { doc.mons = doc.mons.map(m => m.nome === 'Ogro' ? {...m, tok:'o1'} : m); }); await w(200);
cmbProximo(mid); render(true); await w(300);
ok('3a. vez do Ogro (ligado ao token): o mestre vê o anel nele', vez() === 'mon:o1', vez());
await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(500);
ok('3b. jogador: o Ogro está escondido, então nenhum anel aparece', vez() === '' && ouro() === 0, vez() + ' · ' + ouro() + ' px');

cmbProximo(mid); render(true); await w(300);
ok('4a. volta ao 1º personagem (rodada 2): o jogador vê o anel nele', vez() === A.tid && (cmbDoc(mid).rodada || 1) === 2 && ouro() > 30, vez() + ' · rodada ' + cmbDoc(mid).rodada);
await verComo('Mestre'); entrarAba('masmorras'); render(true); await w(300);
cmbEncerrar(mid); render(true); await w(300);
ok('4b. combate encerrado: o anel some', vez() === '' && ouro() === 0, vez());
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
