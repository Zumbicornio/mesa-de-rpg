/* Desenhar no mapa: o mestre deixa ou não os jogadores desenharem nesta masmorra (pedido de 23/12). dzJog:false no documento de tokens e na
   cópia dos jogadores. Desligado: o jogador fica sem a caneta (e perde a que estava usando), e traço de jogador que chega é ignorado.
   Mapa: sala A (x 2–8, y 1–5) e sala B (x 13–18), corredor na linha y = 3. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, DZ = TK.desenho;
const verComo = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(500); };
const clica = async (s, ms = 300) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const tdemo = () => JSON.parse(localStorage.getItem('mesa-tokens-demo') || '{}');
const jogBtn = () => $('[data-act="tok-dz-jog"]');
const toast_ = () => ($('#toast') || {}).textContent || '';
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
const mid = MAS.ctx().mid, base = {nome:'Fulano', cor:'#3b7dd8', mid, andar:0, i:0, p:[[14, 2], [16, 4]], fim:1};

/* 1. botão do mestre */
ok('1a. o mestre vê "Jogadores desenham: sim" ao lado do ✏️ Desenhar', jogBtn() && /Jogadores desenham: sim/.test(jogBtn().textContent) && jogBtn().getAttribute('aria-pressed') === 'true' && !!$('[data-act="tok-dz"]'));
await clica('[data-act="tok-dz-jog"]', 400);
{ const t = tdemo(); ok('1b. desligar: "não", aviso, e fica gravado no documento e na cópia dos jogadores', /Jogadores desenham: não/.test(jogBtn().textContent) && /só você desenha/.test(toast_()) && t.mest[mid].dzJog === false && t.pub[mid].dzJog === false, toast_() + ' / ' + JSON.stringify({m:t.mest[mid].dzJog, p:t.pub[mid].dzJog})); }
await clica('[data-act="tok-dz"]');
ok('1c. com a caneta ligada, o botão continua na barra', /Jogadores desenham: não/.test((jogBtn() || {}).textContent || ''));
await clica('[data-act="tok-dz"]');

/* 2. traços que chegam com o desenho dos jogadores desligado */
DZ.receber({...base, id:'dperm001', por:'um-jogador'}); DZ.receber({...base, id:'dperm002', por:MESA_API.myId(), nome:'Mestre'}); await w(100);
ok('2a. traço de jogador é ignorado; o do mestre aparece', !DZ.tracos().some(t => t.id === 'dperm001') && DZ.tracos().some(t => t.id === 'dperm002'), DZ.tracos().map(t => t.id).join());
DZ.bancoDoZero(); DZ.doBanco({}); DZ.doBanco({'um-jogador':{at:2, t:[{...base, id:'dperm003'}]}}); await w(100);
ok('2b. pelo banco também', !DZ.tracos().some(t => t.id === 'dperm003'));
DZ.limpar();

/* 3. jogador sem permissão: sem a caneta */
await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(400);
ok('3. jogador não vê o ✏️ Desenhar nem o botão do mestre', !$('[data-act="tok-dz"]') && !jogBtn());

/* 4. o mestre liga de novo: a caneta volta para o jogador; desliga enquanto ele desenha: a caneta some com aviso */
const pubMuda = async v => { const t = tdemo(); if (v) delete t.pub[mid].dzJog; else t.pub[mid].dzJog = false; t.pub[mid].at = Date.now(); localStorage.setItem('mesa-tokens-demo', JSON.stringify(t)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(400); };
await pubMuda(true);
ok('4a. o mestre deixou: o ✏️ volta para o jogador (sem precisar recarregar)', !!$('[data-act="tok-dz"]') && !jogBtn());
await clica('[data-act="tok-dz"]');
ok('4b. jogador desenhando', !!$('.dz-cor'));
await pubMuda(false);
ok('4c. o mestre desligou: a caneta do jogador some, com aviso', !$('.dz-cor') && !$('[data-act="tok-dz"]') && /O mestre desligou o desenho dos jogadores/.test(toast_()), toast_());
await pubMuda(true);
await verComo('Mestre');
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
