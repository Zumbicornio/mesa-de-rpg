/* Desenhar no mapa, Fase 2 (spec DOCUMENTOS/desenhar-mapa.md): o traço chega aos outros. Ao vivo em pedaços (via rápida ou outra aba na
   demonstração), cópia pelo banco (desenhos/<pessoa>) para quem não está na room, e o apagar. Dados ruins de fora não entram.
   Mapa: sala A (x 2–8, y 1–5) e sala B (x 13–18), corredor na linha y = 3. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, DZ = TK.desenho;
const clica = async (s, ms = 300) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const tela = (px, py) => { const cv = $('#mapa'), rc = cv.getBoundingClientRect(), m = TK.mapaTeste().mapa; return {clientX:rc.left + px / m.w * rc.width, clientY:rc.top + py / m.h * rc.height}; };
const ev = (tipo, alvo, p, id = 7) => alvo.dispatchEvent(new PointerEvent(tipo, {bubbles:true, cancelable:true, pointerId:id, pointerType:'mouse', button:0, buttons:tipo === 'pointerup' ? 0 : 1, ...p}));
const pintado = (px, py) => { const cv = $('#desenho'); if (!cv || !cv.width) return false; const m = TK.mapaTeste().mapa, k = cv.width / m.w, x = cv.getContext('2d');
  const d = x.getImageData(Math.max(0, Math.round(px * k) - 4), Math.max(0, Math.round(py * k) - 4), 9, 9).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return true; return false; };
const vivo = () => { try { return JSON.parse(localStorage.getItem('mesa-desenho-vivo')).m; } catch { return null; } };
const tr = id => DZ.tracos().find(t => t.id === id);
try {
if (!DZ){ ok('0. módulo da caneta carregado', false); return R; }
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
DZ.limpar();
const mid = MAS.ctx().mid, base = {por:'outra-pessoa', nome:'Thorin Escudo', cor:'#3b7dd8', mid, andar:0};

/* 1. ao vivo, em pedaços */
DZ.receber({...base, id:'dvivo001', i:0, p:[[14, 2], [15, 2]], fim:0}); await w(120);
{ const t = tr('dvivo001'); ok('1a. o primeiro pedaço já aparece (traço ainda sendo feito)', t && !t.fim && t.n === 2 && pintado(14.5, 2) && t.resta > 8500, t && JSON.stringify(t)); }
DZ.receber({...base, id:'dvivo001', i:2, p:[[16, 3], [17, 4]], fim:0});
DZ.receber({...base, id:'dvivo001', i:0, p:[[14, 2], [15, 2]], fim:0}); /* repetido, atrasado */
ok('1b. os pedaços se juntam; o repetido não encurta o traço', tr('dvivo001').n === 4, tr('dvivo001').n);
DZ.receber({...base, id:'dvivo001', i:4, p:[[17, 5]], fim:1}); await w(120);
{ const t = tr('dvivo001'); ok('1c. o último pedaço termina o traço: fica 2 s a partir daí', t.fim && t.n === 5 && t.resta > DZ.DURA - 600 && t.resta <= DZ.DURA && pintado(17, 5), JSON.stringify(t)); }

/* 2. outro andar ou outra masmorra: guardado, mas não aparece aqui */
DZ.receber({...base, id:'dandar01', andar:1, i:0, p:[[4, 6], [6, 6]], fim:1});
DZ.receber({...base, id:'doutra01', mid:'outra-masmorra', i:0, p:[[4, 7], [6, 7]], fim:1}); await w(120);
ok('2. traço de outro andar ou de outra masmorra não aparece neste mapa', !!tr('dandar01') && !!tr('doutra01') && !pintado(5, 6) && !pintado(5, 7));

/* 3. dados ruins não entram */
const n0 = DZ.tracos().length;
DZ.receber({...base, id:'com espaço', i:0, p:[[1, 1], [2, 2]]});
DZ.receber({...base, id:'druim001', i:0, p:[['a', 1], [2, 2]]});
DZ.receber({...base, id:'druim002', i:0, p:Array.from({length:700}, (_, k) => [k % 20, 3])});
DZ.receber({...base, id:'druim003', mid:'', i:0, p:[[1, 1]]});
DZ.receber({...base, id:'dcor0001', cor:'red;background:url(x)', i:0, p:[[3, 2], [4, 2]], fim:1});
DZ.receber('texto'); DZ.receber(null);
ok('3. id estranho, ponto que não é número, traço gigante e sem masmorra ficam de fora; cor estranha vira dourado',
  DZ.tracos().length === n0 + 1 && tr('dcor0001') && tr('dcor0001').cor === '#e0b555', DZ.tracos().length - n0);

/* 4. pela via rápida (room): o sinal 'dz' chega ao módulo */
ok('4a. desenhos vai pela via rápida (coleção que todos leem)', !!(window.VIA && VIA.PUB.has('desenhos')));
ok('4b. sem room ligada, o sinal não sai (na demonstração não há room)', window.VIA && VIA.sinal('dz', {}) === false);
VIA.teste.receber({peer:'p1', data:{g:JSON.stringify({g:'dz', d:{...base, id:'droom001', i:0, p:[[3, 4], [6, 4]], fim:1}, t:Date.now()})}}); await w(120);
ok('4c. traço que chega pela room aparece', !!tr('droom001') && pintado(4.5, 4));
VIA.teste.receber({peer:'p1', data:{g:JSON.stringify({g:'outro', d:{...base, id:'droom002', i:0, p:[[3, 4]]}})}});
VIA.teste.receber({peer:'p1', data:{g:'{quebrado'}});
ok('4d. sinal de outro tipo ou quebrado não vira traço', !tr('droom002'));

/* 5. demonstração: outra aba manda pelo localStorage */
window.dispatchEvent(new StorageEvent('storage', {key:'mesa-desenho-vivo', newValue:JSON.stringify({n:1, m:{...base, id:'daba0001', i:0, p:[[15, 1], [17, 1]], fim:1}})})); await w(120);
ok('5. traço de outra aba (demonstração) aparece', !!tr('daba0001'));

/* 6. apagar vindo de fora */
DZ.receber({apagar:1, por:'outra-pessoa', todos:false, mid});
ok('6a. a pessoa apagou os dela: somem só os traços dela', !DZ.tracos().some(t => t.por === 'outra-pessoa'), DZ.tracos().map(t => t.id).join());
DZ.receber({...base, id:'dvivo002', i:0, p:[[14, 2], [15, 2]], fim:1});
DZ.receber({...base, por:'mais-uma', id:'dvivo003', i:0, p:[[14, 4], [15, 4]], fim:1});
DZ.receber({apagar:1, por:'o-mestre', todos:true, mid});
ok('6b. o mestre apagou tudo nesta masmorra: some de todo mundo', !DZ.tracos().some(t => t.mid === mid), DZ.tracos().map(t => t.id).join());
DZ.limpar();

/* 7. pelo banco: o que já existia ao abrir não aparece; o que chega depois aparece por 2 s; o limpo apaga */
DZ.bancoDoZero();
DZ.doBanco({u1:{at:1, t:[{id:'dbanco01', nome:'Lia', cor:'#3f9b5a', mid, andar:0, p:[[3, 2], [6, 2]]}]}}); await w(100);
ok('7a. traço que já estava no banco quando a página abriu não aparece', !tr('dbanco01'));
DZ.doBanco({u1:{at:2, t:[{id:'dbanco01', nome:'Lia', cor:'#3f9b5a', mid, andar:0, p:[[3, 2], [6, 2]]}, {id:'dbanco02', nome:'Lia', cor:'#3f9b5a', mid, andar:0, p:[[3, 4], [6, 4]]}]}}); await w(120);
{ const t = tr('dbanco02'); ok('7b. traço novo pelo banco aparece, terminado, com 2 s, e o dono é o documento', t && t.fim && t.por === 'u1' && t.resta > DZ.DURA - 600 && pintado(4.5, 4) && !tr('dbanco01'), t && JSON.stringify(t)); }
DZ.doBanco({u1:{at:3, t:[], limpo:{at:3, todos:false, mid}}}); await w(100);
ok('7c. o limpo no documento apaga os traços daquela pessoa', !tr('dbanco02'));

/* 8. mandar: pedaços ao vivo enquanto risca e a cópia no banco ao terminar */
const log = [], dbFalso = {doc:p => ({set:d => { log.push([p, JSON.parse(JSON.stringify(d))]); return Promise.resolve(); }})}, dbAntes = DZ.usarDb(dbFalso);
await clica('[data-act="tok-dz"]');
const e0 = DZ.enviados();
ev('pointerdown', $('#mapa'), tela(3, 2)); ev('pointermove', window, tela(4, 2)); ev('pointermove', window, tela(5, 3)); await w(250);
{ const m = vivo(); ok('8a. enquanto risca, um pedaço sai a cada ~100 ms (ainda sem fim)', m && m.fim === 0 && m.mid === mid && m.p.length >= 1 && DZ.enviados() > e0, JSON.stringify(m)); }
ev('pointermove', window, tela(6, 3)); await w(30); ev('pointerup', window, tela(6, 3)); await w(50);
{ const m = vivo(); ok('8b. ao soltar, o último pedaço vai com fim', m && m.fim === 1 && m.i >= 1, JSON.stringify(m)); }
await w(800);
{ const g = log.filter(([p]) => p === 'desenhos/' + MESA_API.myId()).pop(), t = g && g[1].t;
  ok('8c. a cópia vai para desenhos/<eu> com o traço inteiro', g && t.length === 1 && t[0].p.length >= 3 && t[0].mid === mid && t[0].cor === '#e0b555' && !('por' in t[0]), JSON.stringify(g)); }
await clica('[data-act="tok-dz-apagar"]', 900);
{ const g = log.pop(); ok('8d. Apagar grava o limpo (todos, no mestre) e tira os traços da cópia', g && g[1].limpo && g[1].limpo.todos === true && g[1].limpo.mid === mid && g[1].t.length === 0, JSON.stringify(g)); }
await clica('[data-act="tok-dz"]');
DZ.usarDb(dbAntes); DZ.limpar();
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
