/* Importar mapa Universal VTT, fase 2 (DOCUMENTOS/melhorias-masmorras.md, Parte 4): paredes (line_of_sight), objetos que tapam a
   visão (objects_line_of_sight) e portais (fechado = porta, aberto = janela) entram como paredes finas, portas e janelas na linha,
   nos cantos da grade mais próximos. A janela deixa ver e a luz passar, mas não deixa andar nem atacar. Opções no resumo, ferramenta
   Porta na linha nas portas e janelas importadas, e o Sugerir planta mantém as paredes do arquivo. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clicar = async (sel, ms = 300) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const cur = () => MAS.mt.cur(), E = () => MAS.mt.estado(), barra = () => $('.mt-barra').textContent, PW = window.MESA_PAREDES;
const espera = async f => { for (let k = 0; k < 80 && !f(); k++) await w(100); };
/* imagem 20 × 12 quadrados de 40 px: chão claro de 1 a 18 × 1 a 10, o resto escuro */
const c = document.createElement('canvas'); c.width = 800; c.height = 480; { const x = c.getContext('2d'); x.fillStyle = '#222'; x.fillRect(0, 0, 800, 480); x.fillStyle = '#d8cfb8'; x.fillRect(40, 40, 720, 400); }
const png = c.toDataURL('image/png').split(',')[1];
const P = (x, y) => ({x, y});
const vtt = () => ({format:0.3, resolution:{map_origin:{x:0, y:0}, map_size:{x:20, y:12}, pixels_per_grid:40},
  line_of_sight:[
    [P(6.02, .98), P(5.97, 6.03)],                       /* fora do canto: vai para (7,2)–(7,7) */
    [P(6, 6), P(9, 6), P(12, 6), P(12, 10)],              /* dois trechos retos seguidos na mesma direção viram um */
    [P(14, 1), P(15.4, 1.3), P(16.5, 2.1), P(17, 3)]],    /* curva */
  objects_line_of_sight:[[P(3, 8), P(4, 8), P(4, 9), P(3, 9), P(3, 8)]], /* pilar */
  portals:[
    {position:P(6, 2.5), bounds:[P(6, 2), P(6, 3)], closed:true},          /* porta na parede em pé */
    {position:P(9, 6), bounds:[P(8, 6), P(10, 6)], closed:true},           /* porta dupla na parede deitada */
    {position:P(12, 7.5), bounds:[P(12.02, 7), P(11.98, 8)], closed:false}, /* janela */
    {position:P(6, 2.5), bounds:[P(6, 3), P(6, 2)], closed:true},          /* repetida */
    {position:P(1, 1), bounds:[], closed:true}],                            /* sem posição: fica de fora */
  lights:[], image:png});
const arquivo = obj => new File([JSON.stringify(obj)], 'torre.dd2vtt', {type:''});
const ler = async obj => { await MAS.mtImg.vtt(arquivo(obj)); await w(300); };
const importar = async () => { const W0 = cur().mapa.w; await clicar('[data-act="mt-vtt-ok"]'); if (E().vtt) await clicar('[data-act="mt-vtt-ok"]'); await espera(() => !$('.mt-vtt')); await w(500); };
const tr = L => JSON.stringify((L || []).map(t => [...t.a, ...t.b]));
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!E()) await clicar('[data-act="mt-nova"]');

/* 1. resumo */
await ler(vtt());
const t1 = $('.mt-vtt') ? $('.mt-vtt').textContent : '';
ok('1a. resumo conta paredes, portas, portais abertos e objetos (o portal sem posição fica de fora)', /3 paredes e 3 portas/.test(t1) && /1 portal aberto/.test(t1) && /1 objeto que tapa a visão/.test(t1), t1.replace(/\s+/g, ' ').slice(0, 220));
ok('1b. opções: paredes e objetos ligados; portais abertos como janelas', $('[data-vtt="paredes"]').checked && $('[data-vtt="objetos"]').checked && $('[data-vtt-sel="abertos"]').value === 'janela' && /deixam ver, não deixam passar/.test(t1));

/* 2. importar */
await importar();
const m = cur().mapa;
ok('2a. grade 22 × 14 e as paredes nos cantos mais próximos (+1 da borda)', m.w === 22 && m.h === 14 && m.finasVtt && tr(m.paredes).startsWith('[[7,2,7,7],[7,7,13,7],[13,7,13,11]'), tr(m.paredes));
ok('2b. a curva vira trechos de canto a canto e o pilar vira 4 paredes', (m.paredes || []).length === 3 + 3 + 4 && m.paredes.slice(3, 6).every(t => t.a.every(Number.isInteger) && t.b.every(Number.isInteger)), (m.paredes || []).length + ' ' + tr((m.paredes || []).slice(3)));
ok('2c. 2 portas (uma dupla), sem a repetida', JSON.stringify((m.portasL || []).map(p => [...p.a, ...p.b, p.t])) === JSON.stringify([[7, 3, 7, 4, 'normal'], [9, 7, 11, 7, 'normal']]), JSON.stringify(m.portasL));
ok('2d. o portal aberto vira janela', tr(m.janelas) === '[[13,8,13,9]]', tr(m.janelas));
const pc = PW.pecas(m), k = s => pc.find(q => q.k === s) || {};
ok('2e. porta e janela tomam o lugar dos pedaços de parede', k('v7,3').p && k('h9,7').p && k('h10,7').p && k('h9,7').p === k('h10,7').p && k('v13,8').j === 0 && k('v7,2').w === 0 && k('v13,9').w != null, ['v7,3', 'h9,7', 'v13,8'].map(s => JSON.stringify(k(s)).slice(0, 40)).join(' | '));
ok('2f. aviso rápido com o que entrou', /10 trechos de parede, 2 portas e 1 janela/.test(($('#toast') || {}).textContent || ''), ($('#toast') || {}).textContent);

/* 3. a janela: vê e a luz passa; não anda, não ataca */
{ const LZ = window.MESA_LUZ({toast(){}, myId:() => 'eu'}, {mestre:() => true, tema:() => ({}), dv:() => 0, luzExtra:() => null, mudou(){}, render(){}, mapa:() => null});
  const mm = JSON.parse(JSON.stringify(m)); mm.grid = '1'.repeat(mm.w * mm.h); delete mm.fundo;
  const d = {id:'teste-vtt2', mapa:mm, salas:[], luz:{on:true, amb:'claro', pj:{}}, params:{tema:'cripta'}, semente:'x'}, W = mm.w;
  const v = LZ.ver(d, [{pj:true, cid:'a', x:11, y:8, tam:1, andar:0, pv:10, max:10}]).vis, v2 = LZ.ver(d, [{pj:true, cid:'a', x:11, y:10, tam:1, andar:0, pv:10, max:10}]).vis;
  ok('3a. vê através da janela, não através da parede logo abaixo dela', v[8*W + 16] > 0 && v2[10*W + 16] === 0, [v[8*W + 16], v2[10*W + 16]].join());
  const Bf = () => PW.bloq(mm, p => !PW.aberta(mm, p));
  ok('3b. não passa pela janela (nem pela parede); a porta fechada também barra', !PW.passo(Bf(), 12, 8, 1, 0) && !PW.passo(Bf(), 12, 10, 1, 0) && PW.passo(Bf(), 12, 12, 1, 0) && !PW.passo(Bf(), 6, 3, 1, 0));
  const Bm = PW.bloq(mm, () => true), Bv = PW.bloq(mm, () => true, true);
  ok('3c. ataque e magia não atravessam a janela; a visão sim', PW.corta(Bm, 12.5, 8.5, 13.5, 8.5) && !PW.corta(Bv, 12.5, 8.5, 13.5, 8.5) && Bm.orto.has('v13,8') && !Bv.orto.has('v13,8'));
  const d2 = {...d, luz:{on:true, amb:'escuro', pj:{}}}; mm.luzes = [{x:15, y:8}];
  const r = LZ.ver(d2, [{pj:true, cid:'a', x:11, y:8, tam:1, andar:0, pv:10, max:10}]);
  ok('3d. a luz da tocha entra pela janela', r.lit[8*W + 12] > 0, r.lit[8*W + 12]); delete mm.luzes;
  mm.abertas = ['P' + mm.portasL[1].i];
  ok('3e. a porta dupla abre inteira', PW.passo(Bf(), 9, 6, 0, 1) && PW.passo(Bf(), 10, 6, 0, 1) && !PW.passo(Bf(), 11, 6, 0, 1) && !PW.passo(Bf(), 8, 6, 0, 1)); }

/* 4. editor: Porta na linha também nas importadas */
const cv = () => document.getElementById('mapa');
const ptf = (tipo, fx, fy) => { const cc = cv(), rc = cc.getBoundingClientRect(), q = rc.width / cur().mapa.w;
  cc.dispatchEvent(new PointerEvent(tipo, {clientX:rc.left + fx * q, clientY:rc.top + fy * q, bubbles:true, pointerId:1, button:0, pointerType:'mouse'})); };
const toque = async (fx, fy) => { ptf('pointerdown', fx, fy); ptf('pointerup', fx, fy); cv().dispatchEvent(new MouseEvent('click', {bubbles:true})); await w(250); };
await clicar('[data-act="mt-ferr"][data-f="portaL"]');
await toque(10.5, 7.05);
ok('4a. tocar na porta dupla troca o tipo dela (sem criar outra)', cur().mapa.portasL.length === 2 && cur().mapa.portasL[1].t === 'trancada', JSON.stringify(cur().mapa.portasL.map(p => p.t)));
await toque(10.5, 7.05); await toque(10.5, 7.05); await toque(10.5, 7.05);
ok('4b. depois da secreta, vira janela (do mesmo tamanho)', cur().mapa.portasL.length === 1 && tr(cur().mapa.janelas) === '[[13,8,13,9],[9,7,11,7]]', tr(cur().mapa.janelas));
await toque(13.05, 8.5);
ok('4c. tocar na janela tira a janela', tr(cur().mapa.janelas) === '[[9,7,11,7]]', tr(cur().mapa.janelas));
ok('4d. a ferramenta explica o ciclo', /secreta, janela, nada/.test(barra()));
await toque(10.5, 7.05);
ok('4e. o último toque tira a janela; o mapa desenha sem erro', !cur().mapa.janelas && !!cv());

/* 5. Sugerir planta mantém as paredes do arquivo */
const voltou = () => (cur().mapa.janelas || []).length === 1 && (cur().mapa.portasL || []).length === 2 && cur().mapa.portasL[1].t === 'normal';
for (let i = 0; i < 8 && !voltou(); i++) await clicar('[data-act="mt-desfazer"]');
ok('4f. Desfazer volta as portas e janelas importadas', voltou());
await clicar('[data-act="mt-ferr"][data-f="sala"]');
const nPar = (cur().mapa.paredes || []).length, nP = (cur().mapa.portasL || []).length, nJ = (cur().mapa.janelas || []).length;
await clicar('[data-act="mt-img-sug"]');
ok('5a. a prévia diz que as paredes do arquivo ficam (sem busca nas linhas)', /Paredes do arquivo VTT: 10 trechos de parede, 2 portas e 1 janela/.test(($('.mt-lin') || {}).textContent || '') && MAS.mtImg.linhas() === null && !$('[data-mtimg-lin]'), ($('.mt-lin') || {}).textContent + ' · ' + nPar + '/' + nP + '/' + nJ);
await clicar('[data-act="mt-img-usar"]', 500);
const m5 = cur().mapa;
ok('5b. usar a planta mantém paredes, portas e janelas do arquivo', (m5.paredes || []).length === 10 && (m5.portasL || []).length === 2 && (m5.janelas || []).length === 1 && m5.finasVtt && m5.rooms.length >= 1, m5.rooms.length + ' salas · ' + (E() && E().msg));
ok('5c. o resumo fala das paredes do arquivo', /com as paredes, portas e janelas do arquivo VTT/.test(barra()));

/* 6. opções desligadas */
await ler(vtt()); { const s = $('[data-vtt-sel="abertos"]'); s.value = 'porta'; s.dispatchEvent(new Event('change', {bubbles:true})); await w(200); }
{ const cb = $('[data-vtt="objetos"]'); cb.checked = false; cb.dispatchEvent(new Event('change', {bubbles:true})); await w(200); }
await importar();
const m6 = cur().mapa;
ok('6a. portais abertos como portas abertas; sem os objetos', !m6.janelas && (m6.portasL || []).length === 3 && (m6.abertas || []).includes('P' + m6.portasL[2].i) && (m6.paredes || []).length === 6, JSON.stringify([(m6.paredes || []).length, (m6.portasL || []).length, m6.abertas]));
await ler(vtt()); { const cb = $('[data-vtt="paredes"]'); cb.checked = false; cb.dispatchEvent(new Event('change', {bubbles:true})); await w(200); }
ok('6b. sem paredes, a escolha dos portais abertos some', !$('[data-vtt-sel="abertos"]'));
{ const cb = $('[data-vtt="objetos"]'); cb.checked = false; cb.dispatchEvent(new Event('change', {bubbles:true})); await w(200); }
await importar();
ok('6c. sem paredes nem objetos: só a grade, como na fase 1', !PW.tem(cur().mapa) && !cur().mapa.finasVtt);
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
