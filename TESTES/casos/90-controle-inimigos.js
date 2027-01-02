/* Controle de inimigos (DOCUMENTOS/melhorias-masmorras.md, Parte 2, Etapas 1 a 4): pedaços de sala juntados e recantos na planta
   da imagem, Juntar/Separar/Virar sala, e no Pronto: cota de combates pelo ritmo, limite de monstros pelo tamanho da sala, teto
   no mapa e o resumo (Menos/Mais inimigos, Sortear de novo, Confirmar). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clicar = async (sel, ms = 250) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const cur = () => MAS.mt.cur(), E = () => MAS.mt.estado();
const ponto = (x, y) => { const cv = document.getElementById('mapa'), rc = cv.getBoundingClientRect(), c = rc.width / cur().mapa.w; return {clientX:rc.left + (x + .5) * c, clientY:rc.top + (y + .5) * c}; };
const tocar = async (x, y) => { const cv = document.getElementById('mapa'); cv.dispatchEvent(new PointerEvent('pointerdown', {...ponto(x, y), pointerId:1, bubbles:true, cancelable:true, button:0})); document.dispatchEvent(new PointerEvent('pointerup', {...ponto(x, y), pointerId:1, bubbles:true})); await w(250); };
const tam = en => MAS.mt.tam(en);
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!E()) await clicar('[data-act="mt-nova"]');
const m0 = cur().mapa, Q = 10;
/* planta: sala em L (A: 4–13 × 4–9 e B: 4–8 × 11–17, abertura larga), sala grande C (20–29 × 4–12) ligada por corredor fino,
   salinha D (20–22 × 16–18, 9 quadrados) ligada por corredor: vira recanto */
const c = document.createElement('canvas'); c.width = m0.w * Q; c.height = m0.h * Q; const x = c.getContext('2d');
x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#eee';
const ret = (a, b, w2, h2) => x.fillRect(a * Q, b * Q, w2 * Q, h2 * Q);
ret(4, 4, 10, 6); ret(4, 10, 5, 8); ret(20, 4, 10, 9); ret(14, 6, 6, 1); ret(20, 16, 3, 3); ret(21, 13, 1, 3);
const blob = await new Promise(r => c.toBlob(r, 'image/png'));
await MAS.mtImg.carregar(new File([blob], 'p.png', {type:'image/png'})); await w(300);
await clicar('[data-act="mt-img-sug"]'); await clicar('[data-act="mt-img-usar"]', 500);
const m1 = cur().mapa, rs = m1.rooms.map(r => [r.x, r.y, r.w, r.h, (r.partes || []).length].join(','));
ok('1a. a sala em L vira uma sala só (retângulo maior + 1 parte); a grande fica separada', m1.rooms.length === 2 && m1.rooms.filter(r => (r.partes || []).length === 1 && MAS.mt.cur() && [[6, 6], [11, 6], [5, 15]].every(([i, j]) => [r, ...r.partes].some(q => i >= q.x && i < q.x + q.w && j >= q.y && j < q.y + q.h))).length === 1 && rs.includes('20,4,10,9,0') && m1.daImagem, JSON.stringify(rs));
ok('1b. a salinha de 9 quadrados vira recanto: chão sem número', (m1.recantos || []).length === 1 && m1.grid[17 * m1.w + 21] === '2', JSON.stringify(m1.recantos));
ok('1c. o resumo da sugestão conta pedaços, salas e recantos', /2 salas \(de 4 pedaços/.test($('.mt-barra').textContent) && /1 recanto/.test($('.mt-barra').textContent), ($('.mt-barra').textContent.match(/Planta sugerida[^.]*/) || [''])[0]);
ok('1d. ferramentas Juntar, Separar e Virar sala aparecem (masmorra da imagem)', ['juntar', 'separar', 'virar'].every(f => !!$(`[data-act="mt-ferr"][data-f="${f}"]`)));
/* tocar na parte da sala em L conta como a sala */
await clicar('[data-act="mt-ferr"][data-f="entrada"]'); { const L = cur().mapa.rooms.find(r => (r.partes || []).length), q = L.partes[0]; await tocar(q.x + 1, q.y + 1); }
ok('1e. tocar na outra parte do L marca a sala do L', E().ent === cur().mapa.rooms.find(r => (r.partes || []).length).rid);

await clicar('[data-act="mt-ferr"][data-f="chefe"]'); await tocar(25, 8);
/* 2. separar, juntar, virar sala */
await clicar('[data-act="mt-ferr"][data-f="separar"]'); await tocar(5, 15);
ok('2a. Separar: o L volta a ser 2 salas', cur().mapa.rooms.length === 3 && cur().mapa.rooms.every(r => !(r.partes || []).length), cur().mapa.rooms.length);
await clicar('[data-act="mt-ferr"][data-f="juntar"]'); await tocar(11, 6); await tocar(5, 15);
ok('2b. Juntar: tocar em duas salas vizinhas junta de novo', cur().mapa.rooms.length === 2 && cur().mapa.rooms.some(r => (r.partes || []).length === 1));
await tocar(6, 6); await tocar(25, 8);
ok('2c. Juntar salas longe: aviso', /Só dá para juntar salas vizinhas/.test($('.mt-barra').textContent) && cur().mapa.rooms.length === 2);
await clicar('[data-act="mt-ferr"][data-f="virar"]'); await tocar(21, 17);
ok('2d. Virar sala: o recanto vira sala', cur().mapa.rooms.length === 3 && !cur().mapa.recantos && cur().mapa.grid[17 * cur().mapa.w + 21] === '1');
await clicar('[data-act="mt-desfazer"]');
ok('2e. Desfazer volta o recanto', cur().mapa.rooms.length === 2 && (cur().mapa.recantos || []).length === 1);

/* 3. Pronto: resumo antes de preencher */
await clicar('[data-act="mt-pronto"]', 400);
const t3 = ($('.mt-previa') || {}).textContent || '';
ok('3a. Pronto mostra o resumo e nada muda ainda', /2 salas/.test(t3) && /combate/.test(t3) && /monstro/.test(t3) && /XP/.test(t3) && /1 recanto/.test(t3) && !!E() && cur().salas.every(s => s.mt), t3.slice(0, 120) + ' · msg: ' + (E() && E().msg));
await clicar('[data-act="mt-previa-x"]');
ok('3b. Voltar a editar fecha o resumo', !$('.mt-previa') && !!E());

/* 4. masmorra à mão com 12 salas de 5×5: cota, limite e teto (antes, termina a primeira para sair do editor) */
await clicar('[data-act="mt-pronto"]', 400); await clicar('[data-act="mt-pronto-ok"]', 400);
ok('3c. a masmorra da imagem fica com a sala juntada e o recanto', !E() && cur().mapa.rooms.some(r => (r.partes || []).length) && (cur().mapa.recantos || []).length === 1);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!E()) await clicar('[data-act="mt-nova"]');
const d4 = cur(); d4.params.jogadores = 4; d4.params.nivel = 3; d4.params.ritmo = 'padrao';
for (let k = 0; k < 12; k++){ const cx = 3 + (k % 4) * 8, cy = 3 + Math.floor(k / 4) * 8; MAS.mt.sala([cx, cy], [cx + 4, cy + 4]);
  if (k % 4) for (let i = cx - 3; i < cx; i++) MAS.mt.pintar(i, cy + 2);
  if (k >= 4) for (let j = cy - 3; j < cy; j++) MAS.mt.pintar(cx + 2, j); }
render(); await w(300);
ok('4a. 12 salas de 25 quadrados: no máximo 4 monstros Médios por sala', cur().mapa.rooms.length === 12 && MAS.mt.maxSala(3) === 4, cur().mapa.rooms.length + ' / ' + MAS.mt.maxSala(3));
const confere = (nome, pctEsperado, teto) => {
  const P = E().previa, c4 = P && P.c, ss = c4 ? c4.salas : [], nb = c4 ? c4.mapa.rooms.length - (c4.mapa.secretas || []).length : 0;
  const comuns = ss.filter((s, k) => k > 0 && k < nb - 1), comb = comuns.filter(s => s.tipo === 'combate').length;
  const excesso = ss.map((s, k) => s && s.encontro && s.tipo !== 'chefe' ? s.encontro.grupos.reduce((t, g) => t + (+g.qtd || 1) * Math.pow(tam(g.en), 2), 0) - 4 : 0).filter(v => v > 0);
  const tot = ss.reduce((t, s) => t + (s && s.encontro ? s.encontro.grupos.reduce((a, g) => a + (+g.qtd || 1), 0) : 0), 0);
  return {ok:!!P && comb === Math.round(pctEsperado * comuns.length) && !excesso.length && tot <= teto, txt:`${comb} combates de ${comuns.length}, ${tot} monstros (teto ${teto}), excesso ${excesso.length}`};
};
await clicar('[data-act="mt-pronto"]', 500);
let falhas = [];
for (let k = 0; k < 6; k++){ const r = confere('', .35, 24); if (!r.ok) falhas.push(r.txt); await clicar('[data-act="mt-previa-sortear"]', 300); }
ok('4b. equilibrado: 35% das salas comuns com combate, nenhuma sala acima do limite, no máximo 6 monstros por personagem (6 sorteios)', !falhas.length, falhas.join(' | ') || confere('', .35, 24).txt);
await clicar('[data-act="mt-previa-k"][data-k="-1"]', 400);
ok('4c. Menos inimigos: 25% e teto de 4 por personagem', confere('', .25, 16).ok && /menos que o normal/.test($('.mt-previa').textContent), confere('', .25, 16).txt);
await clicar('[data-act="mt-previa-k"][data-k="1"]', 300); await clicar('[data-act="mt-previa-k"][data-k="1"]', 400);
ok('4d. Mais inimigos: 45% e teto de 8 por personagem', confere('', .45, 32).ok && /mais que o normal/.test($('.mt-previa').textContent), confere('', .45, 32).txt);
await clicar('[data-act="mt-previa-k"][data-k="-1"]', 400);
const R4 = MAS.mt.resumo(E().previa.c);
ok('4e. o resumo bate com o que vai entrar', new RegExp(R4.salas + ' salas · ' + R4.combates + ' combates').test($('.mt-previa').textContent), JSON.stringify(R4));
await clicar('[data-act="mt-pronto-ok"]', 500);
ok('4f. Confirmar preenche as salas e fecha o editor', !E() && cur().salas.length === 12 && !cur().salas.some(s => s.mt) && cur().salas[0].tipo === 'entrada', cur().salas.map(s => s.tipo).join(','));
ok('4g. o que entrou é o que o resumo mostrou', JSON.stringify(MAS.mt.resumo(cur())) === JSON.stringify(R4), JSON.stringify(MAS.mt.resumo(cur())));
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
