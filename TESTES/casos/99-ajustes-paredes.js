/* Ajustes pequenos de 23/12: (1) separados só por uma parede fina (ou porta fechada), monstro e personagem não estão ao alcance para o
   ataque de oportunidade; (2) token grande não fica com parede fina passando por dentro, nem token em cima de diagonal ou janela;
   (3) barra de iluminação mais curta no celular. Mapa 14 × 8 todo chão com uma parede fina em pé na linha x = 7. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
try {
entrarAba('masmorras'); render(true); await w(500);
const TK = MAS.tok, RE = MESA_API.reac, d = TK.mapaTeste(), m = d.mapa, W = 14, H = 8; let g = '';
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += x >= 1 && x <= 12 && y >= 1 && y <= 6 ? '1' : '0';
Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:12, h:6}], doors:[{x:3, y:3, o:'h', t:'janela'}], conex:[], secretas:[], abertas:[], luzes:[],
  paredes:[{i:'w1', a:[7, 0], b:[7, 8]}, {i:'w2', a:[2, 5], b:[4, 7]}], portasL:[{i:'p1', a:[7, 1], b:[7, 2], t:'normal'}]});
delete m.planta; delete m.chanfros; delete m.escombros; delete m.fundo; delete m.janelas;
d.salas = d.salas.slice(0, 1); d.luz = {on:true, amb:'claro', pj:{}}; render(true); await w(300);

/* 1. alcance do ataque de oportunidade */
const t = {x:6, y:3, tam:1}, e = {x:7, y:3, tam:1}, cam = [[6, 3], [5, 3]];
ok('1a. sem paredes finas, sair do lado do monstro provoca (como antes)', RE.saiu({...t, nx:5, ny:3}, cam, [e], () => 1).length === 1);
ok('1b. se o caminho diz que não alcança (parede no meio), não provoca', RE.saiu({...t, nx:5, ny:3}, cam, [e], () => 1, () => false).length === 0);
ok('1c. parede fina entre os dois: não estão ao alcance (de lado e na diagonal)', TK.livreTeste(1, 6, 3, {x:7, y:3}) === false && TK.livreTeste(1, 6, 3, {x:7, y:4}) === false);
ok('1d. do mesmo lado da parede: ao alcance', TK.livreTeste(1, 6, 3, {x:6, y:4}) === true && TK.livreTeste(1, 5, 3, {x:6, y:3}) === true);
ok('1e. porta fechada na parede barra; aberta, alcança', TK.livreTeste(1, 6, 1, {x:7, y:1}) === false && (m.abertas = ['Pp1'], TK.livreTeste(1, 6, 1, {x:7, y:1}) === true));
m.abertas = [];
ok('1f. monstro grande (2×2) do outro lado da parede também não alcança', TK.livreTeste(1, 6, 3, {x:7, y:3, tam:2}) === false && TK.livreTeste(2, 5, 3, {x:7, y:3}) === false);

/* 2. onde o token cabe */
ok('2a. token grande (2×2) não fica com a parede fina passando por dentro', TK.cabeTeste(5, 2, 2) === true && TK.cabeTeste(6, 2, 2) === false && TK.cabeTeste(6, 2, 1) === true);
ok('2b. token não fica em cima de uma janela nem de uma parede em diagonal', TK.cabeTeste(3, 3, 1) === false && TK.cabeTeste(2, 5, 1) === false && TK.cabeTeste(3, 6, 1) === false && TK.cabeTeste(2, 4, 1) === true);

/* 3. barra de iluminação: no celular, versão curta (no computador continua o texto inteiro) */
const bar = $('.luzbar');
ok('3a. a barra tem as duas versões: a curta (🚪 abertas/total) só no celular', bar && /Portas abertas: 0 de 1/.test(bar.textContent) && [...bar.querySelectorAll('.so-cel')].some(s => /🚪 0\/1/.test(s.textContent)) && getComputedStyle(bar.querySelector('.so-cel')).display === 'none', bar && bar.textContent.replace(/\s+/g, ' ').slice(0, 160));
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
