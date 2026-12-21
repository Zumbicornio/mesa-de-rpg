/* Áreas de magia no mapa, Fase 2 (spec DOCUMENTOS/areas-magia-mapa.md): quem está dentro de cada forma, só cálculo.
   Quadrado entra com metade coberta; parede e porta fechada protegem; criatura grande entra com um quadrado; quem usa fica fora do próprio cone. */
const R = {}, ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
try {
const A = window.MESA_AREAS, Q = (fo, g, t) => A.quadrados(fo, g, t), tem = (S, x, y) => S.has(x + ',' + y);
const c = {tid:'c', x:5, y:10, tam:1};

/* 1. campo aberto */
let S = Q({f:'esfera', t:6, x:10, y:10});
ok('1a. esfera de 6 m: 52 quadrados, simétrica', S.size === 52 && tem(S, 9, 9) && tem(S, 10, 10) && tem(S, 6, 9) && !tem(S, 5, 9) && tem(S, 8, 6) && !tem(S, 7, 6), S.size);
ok('1b. esfera de 1,5 m: os 4 quadrados em volta da interseção', Q({f:'esfera', t:1.5, x:3, y:3}).size === 4);
S = Q({f:'cubo', t:4.5, x:6, y:9});
ok('1c. cubo de 4,5 m: 9 quadrados', S.size === 9 && tem(S, 6, 9) && tem(S, 8, 11) && !tem(S, 9, 11));
S = Q({f:'linha', t:30, l:1.5, de:'c', ang:0}, null, [c]);
ok('1d. linha de 30 m para leste: 20 quadrados na fileira', S.size === 20 && [...S].every(k => k.endsWith(',10')) && tem(S, 6, 10) && tem(S, 25, 10) && !tem(S, 5, 10), S.size);
S = Q({f:'linha', t:12, l:1.5, de:'c', ang:45}, null, [c]);
ok('1e. linha na diagonal não some', S.size === 6 && tem(S, 6, 11) && tem(S, 11, 16), [...S].join(' '));
S = Q({f:'cone', t:4.5, de:'c', ang:0}, null, [c]);
ok('1f. cone de 4,5 m: 1, 1 e 3 quadrados (regra da metade)', S.size === 5 && tem(S, 6, 10) && tem(S, 7, 10) && tem(S, 8, 9) && tem(S, 8, 11) && !tem(S, 7, 9), [...S].join(' '));
const dirs = [0, 45, 90, 135, 180, 225, 270, 315].map(g => Q({f:'cone', t:9, de:'c', ang:g}, null, [c]).size);
ok('1g. cone de 9 m nas 8 direções: retas iguais entre si, diagonais iguais entre si', dirs.filter((_, i) => i % 2 === 0).every(n => n === dirs[0]) && dirs.filter((_, i) => i % 2).every(n => n === dirs[1]), dirs.join(' '));
ok('1h. quem usa fica fora do próprio cone e da própria linha', !tem(Q({f:'cone', t:9, de:'c', ang:30}, null, [c]), 5, 10) && !tem(Q({f:'linha', t:9, de:'c', ang:200}, null, [c]), 5, 10));
S = Q({f:'emanacao', t:4.5, de:'c'}, null, [c]);
ok('1i. emanação de 4,5 m: 7×7 sem as quinas e sem a criatura', S.size === 44 && !tem(S, 5, 10) && tem(S, 2, 10) && !tem(S, 2, 7) && tem(S, 3, 8), S.size);
const g2 = {tid:'g', x:5, y:10, tam:2};
ok('1j. emanação de criatura Grande sai da borda dela', Q({f:'emanacao', t:1.5, de:'g'}, null, [g2]).size === 12);

/* 2. paredes e portas */
const W = 20, H = 20, grade = {w:W, h:H, bloq:new Uint8Array(W*H)};
for (let j = 4; j < 17; j++) grade.bloq[j*W + 12] = 1;
S = Q({f:'esfera', t:6, x:11, y:10}, grade);
ok('2a. parede no meio da esfera: o lado de trás fica fora', S.size === 34 && ![...S].some(k => +k.split(',')[0] >= 12) && tem(S, 11, 10), S.size);
const d = {mapa:{w:6, h:3, grid:'111111' + '111011' + '111111', doors:[{x:3, y:0}], abertas:[]}};
const gd = A.gradeDe(d);
ok('2b. gradeDe: parede e porta fechada bloqueiam', gd.bloq[1*6 + 3] === 1 && gd.bloq[0*6 + 3] === 1 && gd.bloq[2*6 + 3] === 0);
d.mapa.abertas = [3];
ok('2c. porta aberta deixa passar', A.gradeDe(d).bloq[3] === 0);
const corr = {w:10, h:3, bloq:new Uint8Array(30)}; for (let i = 0; i < 10; i++){ corr.bloq[i] = 1; corr.bloq[20 + i] = 1; }
S = Q({f:'linha', t:30, l:1.5, x:0, y:1.5, ang:0}, corr);
ok('2d. a área não entra na parede nem passa do mapa', S.size === 10 && [...S].every(k => k.endsWith(',1')), S.size);

/* 3. quem está na área */
const toks = [c, {tid:'mon:a', x:8, y:9, tam:1}, {tid:'mon:b', x:8, y:6, tam:1}, {tid:'mon:big', x:8, y:11, tam:2}, {tid:'pj:x', x:20, y:20, tam:1}];
const qn = A.quem({f:'cone', t:4.5, de:'c', ang:0}, null, toks);
ok('3a. cone: o monstro dentro e o Grande com um quadrado dentro entram', qn.includes('mon:a') && qn.includes('mon:big') && !qn.includes('mon:b') && !qn.includes('c') && !qn.includes('pj:x'), qn.join(' '));
const qe = A.quem({f:'esfera', t:3, x:6, y:11}, null, toks);
ok('3b. esfera: quem conjura também entra se estiver dentro', qe.includes('c'), qe.join(' '));
ok('3c. forma inválida: ninguém', A.quem({f:'esfera', t:6}, null, toks).length === 0 && A.quem({f:'x', t:6, x:1, y:1}, null, toks).length === 0);

/* 4. apoio */
const o = A.origemBorda(c, 0), o2 = A.origemBorda(c, 45);
ok('4a. origem na borda do token', o.x === 6 && o.y === 10.5 && Math.abs(o2.x - 6) < 1e-9 && Math.abs(o2.y - 11) < 1e-9, JSON.stringify([o, o2]));
ok('4b. distância como a régua', A.distancia(c, {x:16, y:10}) === 15 && A.distancia(c, {x:6, y:11}) === 0 && A.distancia({x:0, y:0, tam:1}, {x:31, y:5}) === 45, A.distancia(c, {x:16, y:10}));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 400) : String(e)); }
return R;
