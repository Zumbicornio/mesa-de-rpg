/* Perigo em forma livre (pedido de 30/12): "🖌 Pintar a área" no painel do perigo; arrastar ou tocar no mapa põe e tira quadrados. O primeiro quadrado
   do traço decide se ele põe ou tira. A forma vale para o aviso de quem entra, vai junto ao mover e chega aos jogadores quando encontrada. (tela: 390x844)
   Mapa: sala A (x 1–9, y 1–6), corredor (x 10–12, y 3) e sala B (x 13–18). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, A_ = MAS.arm;
const clica = async (s, ms = 300) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const papel = async q => { document.body.click(); $$('button').find(b => b.textContent.trim() === q).click(); await w(500); };
const abre = async k => { const b = document.querySelector(`.mesa.cel [data-cel="${k}"][aria-expanded="false"]`); if (b){ b.click(); await w(250); } };
const toast_ = () => ($('#toast') || {}).textContent || '';
try {
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 20, H = 8; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += y >= 1 && y <= 6 && (x >= 1 && x <= 9 || x >= 13 && x <= 18) ? '1' : y === 3 && x >= 10 && x <= 12 ? '2' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:9, h:6}, {x:13, y:1, w:6, h:6}], doors:[], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]});
  ['planta', 'chanfros', 'escombros', 'fundo', 'paredes', 'portasL', 'janelas', 'vaos', 'pontes'].forEach(k => delete m[k]);
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; delete s.perigo; delete s.armadilha; });
  d.salas[0].perigo = {nome:'Gás de teste', desc:'Névoa amarelada.', efeito:'Quem entra no gás ou começa o turno nele: Constituição CD 12: falha, 1d10 de dano Venenoso; sucesso, metade.', det:12, lidar:'Vento'};
  d.salas[0].armadilha = {nome:'Placa', gatilho:'Pisar', efeito:'Destreza CD 12: 1d6 de dano.', det:12, cel:[[9, 6]]};
  d.armCorr = []; d.perCorr = []; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; d.luz = {on:false, pj:{}}; delete d.andares; }
render(true); await w(300);
{ const g = document.querySelector('.cel-eng[aria-expanded="false"]'); if (g){ g.click(); await w(250); } } /* no celular o exemplo se salva pelo ⚙ */
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800); await abre('opcoes'); await clica('[data-act="sessao"]', 800);
const d = TK.mapaTeste(), cel = () => A_.lista(d).find(a => a.k === 'p0').cel, tem = (x, y) => cel().some(c => c[0] === x && c[1] === y);
const pto = (x, y) => { const r = $('#mapa').getBoundingClientRect(), c = r.width / d.mapa.w; return {clientX:r.left + (x + .5) * c, clientY:r.top + (y + .5) * c}; };
const pt = (tipo, x, y) => { const e = tipo === 'pointerdown' ? $('#mapa') : document.elementFromPoint(pto(x, y).clientX, pto(x, y).clientY) || document.body; e.dispatchEvent(new PointerEvent(tipo, {...pto(x, y), bubbles:true, cancelable:true, pointerType:'mouse', pointerId:7, button:0})); };
const traco = async (...ps) => { pt('pointerdown', ...ps[0]); for (const p of ps.slice(1)){ pt('pointermove', ...p); await w(20); } pt('pointerup', ...ps[ps.length - 1]); $('#mapa').dispatchEvent(new MouseEvent('click', {...pto(...ps[ps.length - 1]), bubbles:true, cancelable:true})); await w(300); };
const dedo = async (...ps) => { const cv = $('#mapa'), T = p => new Touch({identifier:1, target:cv, ...pto(...p)}), ev = (n, L, p) => cv.dispatchEvent(new TouchEvent(n, {bubbles:true, cancelable:true, touches:L, changedTouches:[T(p)]}));
  ev('touchstart', [T(ps[0])], ps[0]); for (const p of ps.slice(1)){ ev('touchmove', [T(p)], p); await w(20); } ev('touchend', [], ps[ps.length - 1]); await w(300); };
const painel = async () => { if (!$('[data-act="pin-liga"]')){ await abre('sala'); if (!$('[data-act="pin-liga"]')) await clica('[data-act="sel"][data-i="0"]'); if (!$('[data-act="pin-liga"]')) await clica('[data-act="mini-aba"][data-k="eventos"]'); } };

/* 1. ligar */
await painel();
ok('1a. o painel do perigo tem "🖌 Pintar a área"; o da armadilha não', $$('[data-act="pin-liga"]').length === 1 && $('[data-act="pin-liga"]').dataset.k === 'p0', $$('[data-act="pin-liga"]').map(b => b.dataset.k).join());
const n0 = cel().length; await clica('[data-act="pin-liga"]', 400);
ok('1b. ligado: barra com o nome, a conta e Terminar; o mapa fica marcado', A_.pin() === 'p0' && /Pintando: Gás de teste/.test(($('[data-pin]') || {}).textContent || '') && !!$('.mapwrap.pinta') && $('#pin-n').textContent === n0 + ' quadrados', ($('#pin-n') || {}).textContent);
{ const b = $$('[data-pin] button').map(x => x.getBoundingClientRect()); ok('1c. no celular a barra cabe na tela', b.length === 2 && b.every(r => r.left >= 0 && r.right <= innerWidth + 1 && r.width > 0)); }

/* 2. pintar e apagar */
const sel0 = S.sel; await traco([1, 1], [4, 1]);
ok('2a. arrastar pinta os quadrados do caminho, mesmo com o dedo rápido', [1, 2, 3, 4].every(x => tem(x, 1)) && cel().length === n0 + 4, JSON.stringify(cel().length));
ok('2b. pintar não seleciona token nem abre outra sala', !$('.tok-sel:not([data-pin])') && S.sel === sel0);
await traco([2, 1], [3, 1]); ok('2c. começar num quadrado pintado tira', !tem(2, 1) && !tem(3, 1) && tem(1, 1) && tem(4, 1));
await clica('[data-act="pin-desfaz"]'); ok('2d. Desfazer volta o último traço', tem(2, 1) && tem(3, 1));
await dedo([6, 6], [8, 6]); ok('2e. com o dedo (eventos de toque)', [6, 7, 8].every(x => tem(x, 6)));
{ const n = cel().length; await traco([0, 0]); ok('2f. fora do chão não pinta e avisa', cel().length === n && /não é chão/.test(toast_()), toast_()); }
await traco([9, 3], [13, 3]); ok('2g. pode sair da sala, pelo corredor até a outra', tem(9, 3) && tem(11, 3) && tem(13, 3));
await clica('[data-act="pin-fim"]', 400);
ok('2h. Terminar: o mapa volta a ser dos tokens e das salas', !A_.pin() && !$('.mapwrap.pinta') && !$('[data-pin]'));
await painel(); { const s = $('[data-act-change="arm-tam"][data-k="p0"]'); ok('2i. o tamanho diz "forma livre"', !!s && s.options[s.selectedIndex].textContent === 'forma livre', s && s.options[s.selectedIndex].textContent); }

/* 3. a forma vale no jogo */
const P1 = TK.lista().find(t => t.pj); d.salas[0].perigo.desarmada = true; TK.moverTeste(P1.tid, 1, 3); await w(150); delete d.salas[0].perigo.desarmada; while (A_.avisos().length){ render(true); await w(60); await clica('[data-act="arm-av-ign"]', 100); }
d.salas[0].perigo.cel = [[1, 1], [4, 1], [8, 6]]; TK.moverTeste(P1.tid, 3, 3); await w(200); ok('3a. fora dos quadrados pintados não avisa', !A_.avisos().length);
TK.moverTeste(P1.tid, 4, 1); await w(200); ok('3b. entrar num quadrado pintado avisa', A_.avisos().length === 1 && A_.avisos()[0].k === 'p0'); render(true); await w(100); await clica('[data-act="arm-av-ign"]', 200);
/* mover leva a forma */
await painel(); await clica('[data-act="arm-mover"][data-k="p0"]', 200); $('#mapa').dispatchEvent(new MouseEvent('click', {bubbles:true, ...pto(2, 1)})); await w(300);
ok('3c. mover leva a forma junto', tem(2, 1) && tem(5, 1) && tem(9, 6) && cel().length === 3, JSON.stringify(cel()));
/* nunca fica sem quadrado */
d.salas[0].perigo.cel = [[5, 5]]; render(true); await w(200); await painel(); await clica('[data-act="pin-liga"]'); await traco([5, 5]); ok('3d. o último quadrado não sai', cel().length === 1 && /pelo menos 1 quadrado/.test(toast_()), toast_());
await traco([2, 2], [6, 2]); await traco([2, 3], [2, 5]); await clica('[data-act="pin-fim"]');
ok('3e. um L pintado: 9 quadrados', cel().length === 9, String(cel().length));

/* 4. jogadores */
d.salas[0].perigo.achada = true; const cp = A_.copia(); ok('4a. encontrado: a cópia dos jogadores leva a forma pintada', JSON.stringify(cp.salas[0].perAchado.cel) === JSON.stringify(cel()));
render(true); await w(200); await abre('opcoes'); { const b = $$('button').find(x => /^Salvar/.test(x.textContent.trim())); if (b) b.click(); await w(800); }
await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(500);
ok('4b. o jogador não tem o pincel', !$('[data-act="pin-liga"]') && !A_.pin() && !!$('#mapa'));
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
