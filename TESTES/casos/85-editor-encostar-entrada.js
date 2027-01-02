/* Editor "Montar à mão" (pedido de 21/12): salas podem encostar umas nas outras (só não sobrepor), e trocar a 🏁 Entrada de uma
   masmorra já preenchida funciona: a etiqueta muda na hora e, no Pronto, a sala escolhida vira a sala 1 (Entrada). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const clicar = async sel => { const b = document.querySelector(sel); if (b) b.click(); await w(250); return !!b; };
const ferr = f => clicar(`[data-act="mt-ferr"][data-f="${f}"]`);
const cv = () => document.getElementById('mapa'), M_ = () => MAS.mt.cur();
const pt = (tipo, i, j) => { const c = cv(), rc = c.getBoundingClientRect(), q = rc.width / M_().mapa.w;
  c.dispatchEvent(new PointerEvent(tipo, {clientX:rc.left + (i + .5) * q, clientY:rc.top + (j + .5) * q, bubbles:true, pointerId:1, button:0, pointerType:'mouse'})); };
const arrastar = async pts => { pt('pointerdown', ...pts[0]); for (const p of pts.slice(1)) pt('pointermove', ...p); pt('pointerup', ...pts[pts.length - 1]); await w(250); };
const toque = async (i, j) => { pt('pointerdown', i, j); pt('pointerup', i, j); cv().dispatchEvent(new MouseEvent('click', {bubbles:true})); await w(250); };
const cor = (i, j) => { const c = cv(), q = c.width / M_().mapa.w, p = c.getContext('2d').getImageData(Math.floor((i + .5) * q), Math.floor((j + .5) * q), 1, 1).data; return [p[0], p[1], p[2]]; };
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!MAS.mt.estado()) await clicar('[data-act="mt-nova"]');
await ferr('sala');
await arrastar([[4, 4], [9, 9]]);
await arrastar([[10, 4], [15, 9]]); /* encosta na primeira (coluna 10 logo depois da 9) */
ok('1. sala encostada em outra é aceita no editor', M_().mapa.rooms.length === 2, MAS.mt.estado().msg);
await arrastar([[14, 6], [18, 9]]);
ok('2. sala por cima de outra continua recusada', M_().mapa.rooms.length === 2 && /por cima/.test(MAS.mt.estado().msg), MAS.mt.estado().msg);
await arrastar([[30, 4], [35, 9]]);
await ferr('corredor'); await arrastar([[16, 6], [22, 6], [29, 6]]);
ok('3. salas encostadas contam como ligadas', MAS.mt.ligacoes(M_().mapa, true)[0].has(1));
await clicar('[data-act="mt-pronto"]'); await clicar('[data-act="mt-pronto-ok"]'); await w(300);
const rid0 = M_().mapa.rooms[0], ent0 = [rid0.x, rid0.y].join();
ok('4. Pronto aceita as salas encostadas', !MAS.mt.estado() && M_().mapa.rooms.length === 3 && M_().salas[0].tipo === 'entrada', MAS.mt.estado() && MAS.mt.estado().msg);
/* trocar a entrada depois de preenchida */
await clicar('[data-act="mt-abrir"]');
const alvo = M_().mapa.rooms.findIndex(r => r.x === 30);
const antes = cor(31, 9);
await ferr('entrada'); await toque(32, 6);
ok('5. 🏁 Entrada marca a sala tocada', MAS.mt.estado().ent === M_().mapa.rooms[alvo].rid && /entrada: sala/.test(document.querySelector('.mt-barra').textContent));
ok('6. a etiqueta Entrada aparece na sala nova na hora', JSON.stringify(cor(31, 9)) !== JSON.stringify(antes), antes + ' → ' + cor(31, 9));
await ferr('chefe'); await toque(5, 5);
await clicar('[data-act="mt-pronto"]'); await clicar('[data-act="mt-pronto-ok"]'); await w(300);
const r0 = M_().mapa.rooms[0];
ok('7. no Pronto a sala escolhida vira a sala 1 (Entrada)', !MAS.mt.estado() && r0.x === 30 && M_().salas[0].tipo === 'entrada', JSON.stringify(r0) + ' ' + (MAS.mt.estado() && MAS.mt.estado().msg));
ok('8. a entrada antiga deixa de ser Entrada', M_().salas.filter(s => s.tipo === 'entrada').length === 1);
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
