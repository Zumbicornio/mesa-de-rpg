/* Clima no mapa das masmorras (mesa-clima.js, pedido de 27/12): botão do mestre, tipos e força, mapa todo ou só salas marcadas, por andar, sem
   desenhar em rocha nem em sala escondida, lembrete das regras, desligar no aparelho, aparelho lento e a sugestão da viagem.
   Mapa: sala A (x 2–8, y 1–5) e sala B (x 13–18), corredor na linha y = 3. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, CL = TK.clima;
const verComo = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(500); };
const clica = async (s, ms = 200) => { const b = $(s); if (!b) throw new Error('sem ' + s); b.click(); await w(ms); };
const tdemo = () => JSON.parse(localStorage.getItem('mesa-tokens-demo') || '{}');
/* pixels pintados num retângulo do mapa (em quadrados) */
const tinta = (x0, y0, x1, y1) => { const cv = $('#clima'); if (!cv || cv.width < 2) return 0; const k = cv.width / TK.mapaTeste().mapa.w, d = cv.getContext('2d').getImageData(Math.ceil(x0 * k) + 2, Math.ceil(y0 * k) + 2, Math.max(1, Math.floor((x1 - x0) * k) - 4), Math.max(1, Math.floor((y1 - y0) * k) - 4)).data;
  let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n / (d.length / 4); };
const A = () => tinta(2, 1, 9, 6), B = () => tinta(13, 1, 19, 6), ROCHA = () => tinta(9, 4, 13, 8), COR = () => tinta(9, 3, 13, 4);
const pubMuda = async fn => { const t = tdemo(); fn(t.pub[mid]); t.pub[mid].at = Date.now(); localStorage.setItem('mesa-tokens-demo', JSON.stringify(t)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(400); };
let mid = '';
try {
if (!CL){ ok('0. módulo do clima carregado', false); return R; }
CL.C.n = -1e9; /* a máquina dos testes pode estar cheia: não deixa cair sozinho no modo de aparelho lento */
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 22, H = 8; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += (y >= 1 && y <= 5 && (x >= 2 && x <= 8 || x >= 13 && x <= 18)) ? '1' : (y === 3 && (x <= 1 || x >= 9 && x <= 12)) ? '2' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:2, y:1, w:7, h:5}, {x:13, y:1, w:6, h:5}], doors:[], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]});
  delete m.planta; delete m.chanfros; delete m.escombros; delete m.fundo; delete m.paredes; delete m.portasL; delete m.janelas;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; delete s.perigo; delete s.armadilha; });
  d.armCorr = []; d.perCorr = []; d.grupoEm = {andar:0, sala:0}; d.nevoa = true; d.salas[1].revelada = false; d.errantes = []; d.luz = {on:false, pj:{}}; delete d.andares; }
render(true); await w(300);
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
await clica('[data-act="sessao"]', 900); mid = MAS.ctx().mid;
{ const t = tdemo(); t.mest[mid].mon = {tx1:{nome:'Goblin', en:'Goblin', n:0, x:4, y:2, andar:0, tam:1, vis:true, pv:7, max:7}}; localStorage.setItem('mesa-tokens-demo', JSON.stringify(t)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(300); }
const nTok = Object.keys((tdemo().mest[mid] || {}).pj || {}).length + '/' + Object.keys((tdemo().mest[mid] || {}).mon || {}).length;

/* 1. botão, tipos e força */
ok('1a. sem clima: botão 🌦️ Clima, nada pintado, canvas entre o mapa e os tokens', /🌦️ Clima/.test($('[data-act="tok-cl"]').textContent) && A() === 0 && !!$('#mapa + #clima + #tokens') && getComputedStyle($('#clima')).pointerEvents === 'none');
await clica('[data-act="tok-cl"]');
ok('1b. painel com Nenhum e os seis climas', $$('[data-act="tok-cl-t"]').length === 7, $$('[data-act="tok-cl-t"]').map(b => b.textContent.trim()).join(' | '));
await clica('[data-act="tok-cl-t"][data-v="chuva"]');
{ const t = tdemo(); ok('1c. chuva média gravada no documento e na cópia dos jogadores', ['mest', 'pub'].every(k => { const c = t[k][mid].clima; return Object.keys(c).join() === '0' && c[0].t === 'chuva' && c[0].f === 2 && !c[0].em; }), JSON.stringify(t.pub[mid].clima));
  ok('1d. os tokens do documento continuam', Object.keys(t.mest[mid].pj || {}).length + '/' + Object.keys(t.mest[mid].mon || {}).length === nTok && nTok.endsWith('/1'), nTok); }
ok('1e. mapa todo: pinta as duas salas e o corredor, não a rocha', A() > .5 && B() > .5 && COR() > .5 && ROCHA() === 0, [A(), B(), COR(), ROCHA()].map(v => v.toFixed(2)).join());
const semTinta = [];
for (const k of Object.keys(CL.TIPOS)){ await clica(`[data-act="tok-cl-t"][data-v="${k}"]`); for (const f of [1, 2, 3]){ await clica(`[data-act="tok-cl-f"][data-v="${f}"]`, 90); if (!(A() > .5)) semTinta.push(k + f); } }
ok('1f. os seis climas pintam nas três forças', !semTinta.length, semTinta.join());
await clica('[data-act="tok-cl-t"][data-v="neblina"]');
ok('1g. lembrete: neblina forte = Cego, e o QG não aplica sozinho', /densamente obscurecida/.test($('.cl-painel').textContent) && /Cego/.test($('.cl-painel').textContent) && /não aplica sozinho/.test($('.cl-painel').textContent));
ok('1h. o botão mostra o clima ligado', /🌫️ Neblina forte/.test($('[data-act="tok-cl"]').textContent), $('[data-act="tok-cl"]').textContent);
{ const a = CL.C.quadros; await w(700); const n = CL.C.quadros - a; ok('1i. a animação anda, com poucos quadros por segundo', n >= 2 && n <= 16, n + ' em 0,7 s'); }

/* 2. só nas salas marcadas */
await clica('[data-act="tok-cl-em"][data-v="salas"]');
ok('2a. sem sala marcada: nada pintado e a dica aparece', A() === 0 && B() === 0 && /Toque no número/.test($('.cl-painel').textContent));
await clica('[data-act="tok-cl-sala"][data-v="1"]');
ok('2b. só a sala 2', A() === 0 && B() > .5 && COR() === 0 && $('[data-act="tok-cl-sala"][data-v="1"]').getAttribute('aria-pressed') === 'true');
ok('2c. guarda o quadrado do meio da sala, não o número', JSON.stringify(tdemo().mest[mid].clima[0].em) === '["16,3"]', JSON.stringify(tdemo().mest[mid].clima[0].em));

/* 3. jogador: sala 2 está na névoa */
await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(500);
ok('3a. clima só em sala escondida: o jogador não vê nada nem o nome', B() === 0 && !$('.cl-aviso') && !$('[data-act="tok-cl"]'));
await pubMuda(p => { p.clima = {0:{t:'neve', f:3}}; });
ok('3b. o mestre trocou para neve no mapa todo: aparece sem recarregar', /Neve forte/.test(($('.cl-aviso') || {}).textContent || '') && A() > .5, ($('.cl-aviso') || {}).textContent);
ok('3c. a sala escondida continua sem clima', B() === 0, B());
await clica('[data-act="tok-cl-dev"]');
ok('3d. desligar neste aparelho: some a animação, fica o nome', A() === 0 && /Neve forte/.test($('.cl-aviso').textContent) && localStorage.getItem('mesa-clima-fora') === '1');
await clica('[data-act="tok-cl-dev"]'); ok('3e. ligar de novo', A() > .5 && !localStorage.getItem('mesa-clima-fora'));
CL.C.lento = true; render(true); await w(200); { const a = CL.C.quadros; await w(400); ok('3f. aparelho lento: o desenho fica, parado', A() > .5 && CL.C.quadros - a <= 1, CL.C.quadros - a); } CL.C.lento = false;
await pubMuda(p => { p.clima = {1:{t:'neve', f:3}}; });
ok('3g. clima de outro andar não aparece neste', A() === 0 && !$('.cl-aviso'));
await pubMuda(p => { p.clima = {0:{t:'constructor', f:9}}; });
ok('3h. dado estranho é ignorado', A() === 0 && !$('.cl-aviso') && CL.limpo({t:'chuva', f:9}).f === 3 && !CL.limpo({t:'toString'}));
await verComo('Mestre'); entrarAba('masmorras'); render(true); await w(500);

/* 4. lugar aberto: cai em tudo */
await clica('[data-act="tok-cl-em"][data-v="todo"]');
{ const d = TK.mapaTeste(), v = d.params.tema; d.params.tema = 'floresta'; render(true); await w(300); ok('4. floresta: a chuva cai também na mata', ROCHA() > .5, ROCHA().toFixed(2)); d.params.tema = v; render(true); await w(200); }

/* 5. viagem: sugestão do clima do dia */
await clica('[data-act="tok-cl-t"][data-v=""]');
ok('5a. Nenhum: tira o clima dos dois documentos', !tdemo().mest[mid].clima && !tdemo().pub[mid].clima && A() === 0);
const c0 = MESA_API.climaViagem; ok('5b. sem viagem, sem sugestão', c0() === null && !$('.cl-sug'));
{ const T = MUNDO.viagem.teste, r = T.V.rng, dado = (...l) => { let i = 0; T.V.rng = () => (l[i++ % l.length] - 1) / 20 + .001; };
  dado(10, 10, 19); const a = T.clima(1, 'p').mp; dado(10, 19, 19); const b = T.clima(1, 'p').mp; dado(10, 10, 19); const c = T.clima(3, 'p').mp; dado(10, 10, 5); const e = T.clima(1, 'p').mp; T.V.rng = r;
  ok('5c. o clima da viagem vira o do mapa', JSON.stringify([a, b, c, e]) === '[["chuva",3],["tempestade",2],["neve",3],null]', JSON.stringify([a, b, c, e]));
  const V = T.V; V.cal = {dia:5, meses:[{n:'Brotos', d:30}], ver:true, at:1}; const mapa = d => ({at:1, viag:{at:{log:[{dia:d, clima:'Frio, chuva forte', mp:['chuva', 3]}]}}});
  ok('5d. só vale o clima do dia de hoje', MUNDO.viagem.climaHoje([mapa(4)]) === null && MUNDO.viagem.climaHoje([mapa(5)]).mp[0] === 'chuva'); 
  MUNDO.teste.S.lista.tx = {id:'tx', nome:'x', ...mapa(5)}; render(true); await w(200);
  ok('5e. a sugestão aparece e nada muda sozinho', /Hoje na viagem: frio, chuva forte/.test(($('.cl-sug') || {}).textContent || '') && !tdemo().mest[mid].clima, ($('.cl-sug') || {}).textContent);
  await clica('[data-act="tok-cl-viagem"]'); ok('5f. aceitar com um toque', JSON.stringify(tdemo().mest[mid].clima) === '{"0":{"t":"chuva","f":3}}' && !$('.cl-sug') && A() > .5);
  await clica('[data-act="tok-cl-t"][data-v=""]'); await clica('[data-act="tok-cl"]');
  await clica('[data-act="tok-cl-nao"]'); ok('5g. dispensar: não volta no mesmo dia', !$('.cl-sug'));
  delete MUNDO.teste.S.lista.tx; V.cal = null; }

/* 6. editor da planta: sem clima por cima */
await clica('[data-act="tok-cl"]'); await clica('[data-act="tok-cl-t"][data-v="tempestade"]');
if ($('[data-act="mt-abrir"]')){ await clica('[data-act="mt-abrir"]', 500); ok('6. no editor da planta o clima não aparece', A() === 0 && !$('.cl-painel')); $$('button').filter(b => /^(Cancelar|Pronto|✓ Pronto)/.test(b.textContent.trim())).slice(0, 1).forEach(b => b.click()); await w(400); }
render(true); await w(300); if ($('.mapbox')) $('.mapbox').scrollIntoView();  await w(400);
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
