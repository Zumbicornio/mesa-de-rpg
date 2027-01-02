/* Recalcular encontros (DOCUMENTOS/melhorias-masmorras.md, Parte 2, Etapa 5): numa masmorra montada e já salva, o botão junta os
   pedaços (só se veio da imagem), renumera, aplica cota/limite/teto e troca os encontros e os monstros do mapa; notas, tesouros,
   salas reveladas e o grupo ficam; bloqueado em combate; Desfazer até sair da masmorra. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clicar = async (sel, ms = 300) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const cur = () => MAS.mt.cur(), E = () => MAS.mt.estado();
const idx = (x, y) => cur().mapa.rooms.findIndex(r => [r, ...(r.partes || [])].some(q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h));
const mons = () => MAS.tok.lista().filter(t => !t.pj);
const qtd = s => s && s.encontro ? s.encontro.grupos.reduce((a, g) => a + (+g.qtd || 1), 0) : 0;
const salvar = async () => { const b = [...document.querySelectorAll('button')].find(x => /^Salvar/.test(x.textContent.trim())); if (b) b.click(); await w(900); };
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!E()) await clicar('[data-act="mt-nova"]');
const d = cur(); d.params.jogadores = 4; d.params.nivel = 3; d.params.ritmo = 'padrao';
/* A (entrada) e B encostadas (abertura de 5): na imagem viram uma sala; C grande; D salinha de 9 quadrados (vira recanto);
   E..J em fila, a última é o chefe */
MAS.mt.sala([4, 4], [13, 9]); MAS.mt.sala([4, 10], [8, 17]); MAS.mt.sala([20, 4], [29, 12]); MAS.mt.sala([20, 16], [22, 18]);
for (let i = 14; i < 20; i++) MAS.mt.pintar(i, 6);
for (let j = 13; j < 16; j++) MAS.mt.pintar(21, j);
for (let j = 18; j < 24; j++) MAS.mt.pintar(6, j);
for (let k = 0; k < 6; k++){ const cx = 4 + k * 8; MAS.mt.sala([cx, 24], [cx + 4, 28]); if (k) for (let i = cx - 3; i < cx; i++) MAS.mt.pintar(i, 26); }
E().chefe = cur().mapa.rooms[cur().mapa.rooms.length - 1].rid; render(); await w(300);
await clicar('[data-act="mt-pronto"]', 500); await clicar('[data-act="mt-pronto-ok"]', 500);
ok('1a. masmorra montada com 10 salas (como uma antiga, sem juntar)', !E() && cur().mapa.rooms.length === 10 && cur().salas[0].tipo === 'entrada', cur().mapa.rooms.length + ' · ' + (E() && E().msg));
/* como se tivesse vindo da imagem; notas, tesouro, sala revelada e o grupo na sala C */
cur().mapa.daImagem = true;
const iB = idx(5, 15), iC = idx(25, 8), iD = idx(21, 17);
cur().salas[iB].notas = 'nota B'; cur().salas[iB].revelada = true; cur().salas[iD].notas = 'nota D'; cur().salas[iD].tesouro = {moedas:'7 PO', itens:['anel do teste']};
const notaC = cur().salas[iC].notas || '', tesC = cur().salas[iC].tesouro;
cur().grupoEm = {andar:0, sala:iC};
ok('1b. o botão só aparece com a masmorra salva', !$('[data-act="mt-recalc"]'));
await salvar(); render(); await w(900);
const mid = cur().id, monsAntes = mons().map(t => t.tid + '@' + t.x + ',' + t.y).sort().join('|');
ok('1c. salva: botão Recalcular encontros e monstros no mapa', !!mid && !!$('[data-act="mt-recalc"]') && mons().length > 0, mid + ' · ' + mons().length + ' monstros');

/* 2. combate em andamento bloqueia */
cmbIniciar(mid, [], [{nome:'Goblin', bonus:0}], {}); await w(300); render(); await w(200);
ok('2a. em combate o botão fica bloqueado', !!$('[data-act="mt-recalc"]') && $('[data-act="mt-recalc"]').disabled);
cmbEncerrar(mid); await w(300); render(); await w(200);
ok('2b. sem combate volta a funcionar', !!$('[data-act="mt-recalc"]') && !$('[data-act="mt-recalc"]').disabled);

/* 3. o resumo com o antes e o depois; nada muda antes de confirmar */
await clicar('[data-act="mt-recalc"]', 500);
const P = MAS.mt.recalc(), t3 = ($('.mt-recalc') || {}).textContent || '';
ok('3a. resumo: antes 10 salas, depois 8 salas e 1 recanto', !!P && P.antes.salas === 10 && P.depois.salas === 8 && P.depois.recantos === 1 && /Antes: 10 salas/.test(t3) && /Depois: 8 salas/.test(t3) && /1 recanto/.test(t3), t3.slice(0, 200) + (P && P.erro ? ' · ' + P.erro : ''));
ok('3b. nada mudou ainda', cur().mapa.rooms.length === 10 && mons().map(t => t.tid + '@' + t.x + ',' + t.y).sort().join('|') === monsAntes);
const nb = c => c.mapa.rooms.length - (c.mapa.secretas || []).length;
const comb = c => c.salas.filter((s, k) => k > 0 && k < nb(c) - 1 && s.tipo === 'combate').length;
ok('3c. cota: 35% das 6 salas comuns com combate (2)', comb(P.c) === Math.round(.35 * 6), comb(P.c));
await clicar('[data-act="mt-recalc-k"][data-k="-1"]', 400);
ok('3d. Menos inimigos: 25% (2) e teto de 16 monstros', comb(MAS.mt.recalc().c) === Math.round(.25 * 6) && MAS.mt.recalc().depois.monstros <= 16 && /menos que o normal/.test($('.mt-recalc').textContent), comb(MAS.mt.recalc().c) + ' · ' + MAS.mt.recalc().depois.monstros);
await clicar('[data-act="mt-recalc-k"][data-k="1"]', 300); await clicar('[data-act="mt-recalc-k"][data-k="1"]', 400);
ok('3e. Mais inimigos: 45% (3)', comb(MAS.mt.recalc().c) === Math.round(.45 * 6), comb(MAS.mt.recalc().c));
await clicar('[data-act="mt-recalc-k"][data-k="-1"]', 400);
const excede = c => c.salas.map((s, k) => s && s.encontro && s.tipo !== 'chefe' ? s.encontro.grupos.reduce((t, g) => t + (+g.qtd || 1) * Math.pow(MAS.mt.tam(g.en), 2), 0) - Math.max(1, Math.min(Math.floor(([c.mapa.rooms[k], ...(c.mapa.rooms[k].partes || [])]).reduce((t, q) => t + q.w * q.h, 0) / 6), 8, 10)) : 0).filter(v => v > 0).length;
let fx = 0; for (let k = 0; k < 5; k++){ fx += excede(MAS.mt.recalc().c); await clicar('[data-act="mt-recalc-sortear"]', 300); }
ok('3f. nenhuma sala acima do limite (5 sorteios)', !fx, fx);
await clicar('[data-act="mt-recalc-x"]', 300);
ok('3g. Cancelar fecha sem mudar', !$('.mt-recalc') && cur().mapa.rooms.length === 10);

/* 4. confirmar */
const chefeAntes = JSON.stringify(cur().chefe), bossSala = JSON.stringify(cur().salas.find(s => s.tipo === 'chefe')), pjAntes = JSON.stringify(cur().luz && cur().luz.pj);
await clicar('[data-act="mt-recalc"]', 500); const Rp = MAS.mt.recalc().depois;
await clicar('[data-act="mt-recalc-ok"]', 1200);
const c4 = cur(), jC = idx(25, 8), jA = idx(5, 15);
ok('4a. confirmou: 8 salas, A e B juntas, D virou recanto', c4.mapa.rooms.length === 8 && jA === idx(6, 6) && jA === 0 && (c4.mapa.recantos || []).length === 1 && idx(21, 17) < 0, c4.mapa.rooms.length + ' · ' + jA);
ok('4b. as notas de B foram para a sala juntada e B continua revelada', /nota B/.test(c4.salas[jA].notas || '') && c4.salas[jA].revelada === true && c4.salas[jA].tipo === 'entrada');
ok('4c. nota e tesouro do recanto foram para a sala mais próxima (C)', /nota D/.test(c4.salas[jC].notas || '') && (c4.salas[jC].tesouro || {itens:[]}).itens.includes('anel do teste') && (!notaC || c4.salas[jC].notas.includes(notaC)), JSON.stringify(c4.salas[jC].tesouro));
ok('4d. o grupo continua na sala C (número novo)', c4.grupoEm && c4.grupoEm.sala === jC, JSON.stringify(c4.grupoEm) + ' C=' + jC);
ok('4e. o chefe e a sala dele não mudaram', JSON.stringify(c4.chefe) === chefeAntes && JSON.stringify(c4.salas.find(s => s.tipo === 'chefe')) === bossSala && c4.salas[c4.mapa.rooms.length - 1].tipo === 'chefe');
ok('4f. o que entrou é o que o resumo mostrou', JSON.stringify(MAS.mt.resumo(c4)) === JSON.stringify(Rp), JSON.stringify(MAS.mt.resumo(c4)) + ' vs ' + JSON.stringify(Rp));
const L4 = mons(), porSala = {}; L4.forEach(t => porSala[t.sala] = (porSala[t.sala] || 0) + 1);
const esperado = c4.salas.reduce((t, s, k) => t + (k === jC ? 0 : qtd(s)), 0);
ok('4g. os monstros antigos saíram e os novos entraram (menos na sala do grupo)', L4.length === esperado && L4.every(t => qtd(c4.salas[t.sala]) > 0 && t.sala !== jC) && !L4.some(t => monsAntes.includes(t.tid + '@')), L4.length + ' de ' + esperado + ' · ' + JSON.stringify(porSala));
ok('4h. a masmorra foi salva e a posição dos personagens ficou', (MAS.mt.salva(mid) || {mapa:{rooms:[]}}).mapa.rooms.length === 8 && JSON.stringify(c4.luz && c4.luz.pj) === pjAntes, (MAS.mt.salva(mid) || {mapa:{rooms:[]}}).mapa.rooms.length);
ok('4i. aparece o Desfazer', !!$('[data-act="mt-recalc-desf"]'));

/* 5. desfazer */
await clicar('[data-act="mt-recalc-desf"]', 1200);
ok('5a. Desfazer: volta às 10 salas, sem recanto, notas no lugar', cur().mapa.rooms.length === 10 && !cur().mapa.recantos && cur().salas[iD].notas === 'nota D' && cur().grupoEm.sala === iC);
ok('5b. Desfazer: os monstros de antes voltam', mons().map(t => t.tid + '@' + t.x + ',' + t.y).sort().join('|') === monsAntes && (MAS.mt.salva(mid) || {mapa:{rooms:[]}}).mapa.rooms.length === 10, mons().length);

/* 6. masmorra só à mão: não junta nem cria recanto */
await clicar('[data-act="mt-recalc"]', 500);
await clicar('[data-act="mt-recalc-ok"]', 1200);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!E()) await clicar('[data-act="mt-nova"]');
ok('6a. ao sair da masmorra o Desfazer some', !$('[data-act="mt-recalc-desf"]'));
const d6 = cur(); d6.params.jogadores = 4; d6.params.nivel = 3;
MAS.mt.sala([4, 4], [13, 9]); MAS.mt.sala([4, 10], [8, 17]); MAS.mt.sala([20, 4], [29, 12]); for (let i = 14; i < 20; i++) MAS.mt.pintar(i, 6);
render(); await w(300); await clicar('[data-act="mt-pronto"]', 500); await clicar('[data-act="mt-pronto-ok"]', 500); await salvar(); render(); await w(500);
await clicar('[data-act="mt-recalc"]', 500);
const P6 = MAS.mt.recalc();
ok('6b. montada só à mão: mesmas 3 salas, sem recanto', !!P6 && !P6.erro && P6.depois.salas === 3 && !P6.depois.recantos, JSON.stringify(P6 && (P6.depois || P6.erro)));
await clicar('[data-act="mt-recalc-x"]', 200);
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
