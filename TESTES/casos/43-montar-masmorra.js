/* Montar a masmorra à mão: desenhar salas e corredores na grade, portas, entrada e chefe, e "Pronto" preenche as salas. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const clicar = async (sel) => { const b = document.querySelector(sel); if (b) b.click(); await w(250); return !!b; };
const ferr = f => clicar(`[data-act="mt-ferr"][data-f="${f}"]`);
const cv = () => document.getElementById('mapa');
const M_ = () => MAS.mt.cur();
/* evento de ponteiro no centro do quadrado (i, j) */
const pt = (tipo, i, j) => { const c = cv(), rc = c.getBoundingClientRect(), q = rc.width / M_().mapa.w;
  const alvo = tipo === 'pointerdown' ? c : c;
  alvo.dispatchEvent(new PointerEvent(tipo, {clientX:rc.left + (i + .5) * q, clientY:rc.top + (j + .5) * q, bubbles:true, pointerId:1, button:0, pointerType:'mouse'})); };
const arrastar = async (pts) => { pt('pointerdown', ...pts[0]); for (const p of pts.slice(1)) pt('pointermove', ...p); pt('pointerup', ...pts[pts.length - 1]); await w(250); };
const toque = async (i, j) => { pt('pointerdown', i, j); pt('pointerup', i, j); cv().dispatchEvent(new MouseEvent('click', {bubbles:true})); await w(250); };

entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); ok('botão Montar à mão no gerador', await clicar('[data-act="mt-nova"]'));
if (!MAS.mt.estado()) await clicar('[data-act="mt-nova"]'); /* masmorra aberta com alterações: segundo toque descarta */
ok('abre o editor com mapa vazio', !!MAS.mt.estado() && M_().montada && M_().mapa.rooms.length === 0 && !!document.querySelector('.mt-barra'));

/* três salas em fila e uma quarta ao lado, ligadas por corredores */
await ferr('sala');
await arrastar([[4, 4], [8, 8], [10, 9]]);
await arrastar([[20, 4], [27, 9]]);
await arrastar([[40, 4], [47, 10]]);
ok('três salas desenhadas', M_().mapa.rooms.length === 3, M_().mapa.rooms.length + ' salas');
await arrastar([[22, 6], [24, 8]]);
ok('sala por cima de outra é recusada', M_().mapa.rooms.length === 3 && /por cima/.test(MAS.mt.estado().msg));
await arrastar([[30, 20], [30, 20]]);
ok('sala 1×1 é recusada', M_().mapa.rooms.length === 3 && /2×2/.test(MAS.mt.estado().msg));
await arrastar([[20, 20], [26, 25]]);
ok('quarta sala', M_().mapa.rooms.length === 4);

await ferr('corredor');
await arrastar([[11, 6], [15, 6], [19, 6]]);
await arrastar([[28, 6], [33, 6], [39, 6]]);
const lig = MAS.mt.ligacoes(M_().mapa, true);
ok('corredores ligam as salas', lig[0].has(1) && lig[1].has(2), JSON.stringify(lig.map(s => [...s])));

/* porta: toca no quadrado do corredor logo fora da sala 2; cada toque troca o tipo */
await ferr('porta');
await toque(28, 6);
let dr = M_().mapa.doors.find(x => x.x === 28 && x.y === 6);
ok('porta comum', !!dr && dr.t === 'normal' && dr.o === 'h');
await toque(28, 6); await toque(28, 6);
dr = M_().mapa.doors.find(x => x.x === 28 && x.y === 6);
ok('cada toque troca: trancada, emperrada', !!dr && dr.t === 'emperrada');
await toque(15, 3);
ok('porta fora da passagem é recusada', /porta vai num quadrado de passagem|não cabe porta/i.test(MAS.mt.estado().msg));

/* desfazer */
const nPortas = M_().mapa.doors.length;
await ferr('corredor'); await arrastar([[44, 11], [44, 15]]);
await clicar('[data-act="mt-desfazer"]');
ok('desfazer volta o último traço', M_().mapa.grid[13 * M_().mapa.w + 44] === '0' && M_().mapa.doors.length === nPortas);

/* Pronto sem ligar a quarta sala: avisa */
await ferr('chefe'); await toque(43, 7);
await clicar('[data-act="mt-pronto"]'); await clicar('[data-act="mt-pronto-ok"]');
ok('sala solta é avisada', !!MAS.mt.estado() && /não se liga/.test(MAS.mt.estado().msg), MAS.mt.estado() && MAS.mt.estado().msg);

/* liga a quarta sala por uma porta secreta: vira sala secreta */
await ferr('corredor'); await arrastar([[23, 10], [23, 15], [23, 19]]);
await ferr('porta'); await toque(23, 10); await toque(23, 10); await toque(23, 10); await toque(23, 10);
ok('porta secreta', (M_().mapa.doors.find(x => x.x === 23 && x.y === 10) || {}).t === 'secreta');

await ferr('entrada'); await toque(6, 6);
const antes = M_().mapa.rooms.map(r => r.rid);
await clicar('[data-act="mt-pronto"]'); await clicar('[data-act="mt-pronto-ok"]');
const d = M_();
ok('Pronto fecha o editor', !MAS.mt.estado() && !document.querySelector('.mt-barra'), MAS.mt.estado() && MAS.mt.estado().msg);
ok('entrada é a sala 1 e o chefe vem antes das secretas', d.salas[0].tipo === 'entrada' && d.salas[2].tipo === 'chefe' && d.salas[3].tipo === 'secreta', d.salas.map(s => s.tipo).join(', '));
ok('sala secreta registrada', d.mapa.secretas.length === 1 && d.mapa.secretas[0].sala === 3);
ok('chefe sorteado e salas preenchidas', !!d.chefe && !!d.vilao && !!d.salas[2].encontro && d.salas.every(s => !s.mt && s.desc), d.vilao);
ok('ligações e névoa como nas geradas', d.mapa.conex.length >= 3 && d.nevoa === true && d.salas[0].revelada === true);
ok('o chefe fica com o maior caminho (MAS.av.caminho)', MAS.av.caminho(d.mapa) === 3, MAS.av.caminho(d.mapa) + ' salas');

/* editar planta depois: a sala do meio mantém o conteúdo, a nova sala ganha conteúdo */
const desc1 = d.salas[1].desc;
await clicar('[data-act="mt-abrir"]');
ok('Editar planta abre o editor de novo', !!MAS.mt.estado());
await ferr('sala'); await arrastar([[4, 20], [10, 26]]);
await ferr('corredor'); await arrastar([[7, 9], [7, 14], [7, 19]]);
await clicar('[data-act="mt-pronto"]'); await clicar('[data-act="mt-pronto-ok"]');
const d2 = M_();
ok('sala nova entra e as antigas continuam', d2.salas.length === 5 && d2.salas.some(s => s.desc === desc1) && d2.salas.every(s => !s.mt), d2.salas.map(s => s.tipo).join(', '));
ok('salvar funciona', await clicar('[data-act="salvar"]'));
await w(300);
ok('masmorra salva aparece nas salvas', !!d2.id);
return R;
