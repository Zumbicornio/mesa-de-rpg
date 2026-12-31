/* Rios, abismos e lava postos pelo gerador, sempre com ponte (pedido de 30/12, mesa-pontes.js gerar): só nos lugares abertos e nas cavernas,
   nunca na entrada, na escada nem numa porta; dá para andar até todas as salas; "Nunca" deixa a masmorra igual; objetos e armadilhas fora do vão. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), X = MAS.av, P = window.MESA_PONTES;
const gera = (tema, sem, o) => X.gerar({tema, tamanho:'media', andares:1, nivel:5, jogadores:4, ritmo:'padrao', itens:'normal', semente:sem, ...o});
const dentro = (r, n, W) => { const x = n % W, y = Math.floor(n / W); return x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h; };
try {
const temas = Object.keys(X.rios()), F = {vao:[], preso:[], entrada:[], porta:[], ponte:[], obj:[], arm:[], cam:[], frase:[], raspa:[]}, tipos = {}; let n = 0;
for (const tema of temas) for (const tamanho of ['pequena', 'media', 'grande']) for (let k = 0; k < 3; k++){
  const id = tema + ' ' + tamanho + ' ' + k, d = gera(tema, 'teste-' + k, {rios:'sim', tamanho}), m = d.mapa, W = m.w; n++;
  if (!P.tem(m) || !(m.pontes || []).length){ F.vao.push(id); continue; }
  const B = P.bloq(m), V = Object.keys(m.vaos).map(Number), sec = new Set(m.doors.filter(x => x.t === 'secreta').map(x => x.y*W + x.x)), r0 = m.rooms[0], ini = (r0.y + (r0.h >> 1))*W + r0.x + (r0.w >> 1);
  tipos[tema] = (tipos[tema] || new Set()).add(P.tipo(m, V[0]));
  /* anda da entrada: o que se alcançava sem o vão continua alcançável, com e sem as portas secretas */
  for (const S of [sec, new Set()]){ const antes = P.alcance(m, ini, q => S.has(q)), depois = P.alcance(m, ini, q => S.has(q) || B.has(q)); if ([...antes].some(q => !B.has(q) && !depois.has(q))) F.preso.push(id); }
  const chefe = m.rooms[m.rooms.length - 1 - (m.secretas || []).length], cc = (chefe.y + (chefe.h >> 1))*W + chefe.x + (chefe.w >> 1), al = P.alcance(m, ini, q => sec.has(q) || B.has(q)); if (![...al].some(q => dentro(chefe, q, W))) F.cam.push(id);
  if (V.some(q => dentro(r0, q, W))) F.entrada.push(id);
  if (m.doors.some(x => m.vaos[x.y*W + x.x])) F.porta.push(id);
  if (m.pontes.some(p => p.e || !p.c.every(q => m.vaos[q]))) F.ponte.push(id);
  d.salas.forEach(s => (s.obj || []).forEach(o => { for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) if (m.vaos[y*W + x]) F.obj.push(id); }));
  if ([...(d.armCorr || []), ...(d.perCorr || [])].some(a => m.vaos[a.y*W + a.x])) F.arm.push(id);
  const cort = m.rooms.map((r, i) => i).filter(i => V.filter(q => dentro(m.rooms[i], q, W)).length >= 4); if (!cort.length || cort.some(i => !/liga as margens|ligam as margens/.test(d.salas[i].desc))) F.frase.push(id);
  if (n % 6 === 0) await w(0);
}
ok('1. "Sempre": toda masmorra dos seis temas ganha vão e ponte', !F.vao.length, n + ' mapas ' + F.vao.join());
ok('2. dá para andar até tudo a que se chegava antes, com e sem as portas secretas', !F.preso.length, F.preso.join());
ok('3. da entrada até o chefe há sempre caminho', !F.cam.length, F.cam.join());
ok('4. a entrada fica sem vão', !F.entrada.length, F.entrada.join());
ok('5. nenhuma porta em cima do vão', !F.porta.length, F.porta.join());
ok('6. as pontes nascem abaixadas e em cima do vão', !F.ponte.length, F.ponte.join());
ok('7. nenhum objeto dentro do vão nem na ponte', !F.obj.length, F.obj.join());
ok('8. nenhuma armadilha ou perigo de corredor no vão', !F.arm.length, F.arm.join());
ok('9. a descrição da sala cortada fala do vão e da ponte', !F.frase.length, F.frase.join());
ok('10. floresta tem rio; montanha tem abismo; esgoto tem canal', [...tipos.floresta].join() === 'r' && tipos.montanha.has('a') && [...tipos.esgoto].join() === 'r', Object.entries(tipos).map(([k, v]) => k + ':' + [...v].join('')).join(' '));
/* desligado, tema de prédio e "às vezes" */
{ const nao = gera('caverna', 'teste-1', {rios:'nao'}), sim = gera('caverna', 'teste-1', {rios:'sim'}); ok('11. "Nunca" não põe nada, e a planta é a mesma', !nao.mapa.vaos && !nao.mapa.pontes && nao.mapa.grid === sim.mapa.grid && nao.params.rios === 'nao'); }
{ const c = gera('cripta', 'teste-1', {rios:'sim'}); ok('12. prédio (cripta) não tem rio', !c.mapa.vaos); }
{ let q = 0; for (let k = 0; k < 24; k++) if (gera('floresta', 'vez-' + k, {tamanho:'pequena'}).mapa.vaos) q++; ok('13. "Às vezes": umas têm, outras não', q > 5 && q < 22, q + ' de 24'); }
{ const a = gera('caverna', 'x-1', {rios:'sim'}), b = gera('caverna', 'x-1', {rios:'sim'}); ok('14. a mesma semente dá o mesmo rio', JSON.stringify([a.mapa.vaos, a.mapa.pontes]) === JSON.stringify([b.mapa.vaos, b.mapa.pontes])); }
{ const d = gera('caverna', 'andar-1', {rios:'sim', andares:3}); let esc = 0; d.andares.forEach(A => A.salas.forEach((s, i) => { if (['descida', 'subida', 'entrada'].includes(s.tipo) && A.mapa.vaos && Object.keys(A.mapa.vaos).some(q => dentro(A.mapa.rooms[i], +q, A.mapa.w))) esc++; }));
  ok('15. vários andares: cada um com o seu vão, longe das escadas', d.andares.every(A => P.tem(A.mapa)) && !esc, d.andares.map(A => (A.mapa.pontes || []).length).join()); }
/* níveis baixos: abismo menor */
{ const alt = nivel => { const a = []; for (let k = 0; k < 14; k++){ const m = gera('montanha', 'alt-' + k, {rios:'sim', nivel, tamanho:'pequena'}).mapa; if (m.vaos){ const q = +Object.keys(m.vaos)[0]; if (P.tipo(m, q) === 'a') a.push(P.altura(m, q)); } } return a; }; const b = alt(2), c = alt(15); ok('16. abismo mais fundo em nível alto', Math.max(...b) <= 9 && Math.max(...c) > 9 && Math.max(...c) <= 24, b.join() + ' / ' + c.join()); }
/* formulário */
entrarAba('masmorras'); render(true); await w(400); { const g = $('.gen-det:not([open]) > summary'); if (g){ g.click(); await w(300); } }
const poe = async (id, v) => { const e = $(id); e.value = v; e.dispatchEvent(new Event('change', {bubbles:true})); await w(300); };
await poe('#p-tema', 'cripta'); ok('17. o campo "Rios e pontes" só aparece nos temas que podem ter', !$('#p-rios')); await poe('#p-tema', 'floresta');
ok('18. três opções, começando em "Às vezes"', !!$('#p-rios') && [...$('#p-rios').options].map(o => o.textContent).join() === 'Às vezes,Sempre,Nunca' && $('#p-rios').value === 'tema');
await poe('#p-rios', 'sim'); await poe('#p-tamanho', 'pequena');
for (let k = 0; k < 2 && !((MAS.tok.mapaTeste() || {}).params || {}).rios; k++){ $('[data-act="gerar"]').click(); await w(900); }
const d = MAS.tok.mapaTeste(); ok('19. gerar pela tela: o mapa sai com o rio e guarda a escolha', !!d.mapa.vaos && d.params.rios === 'sim', d.nome);
{ const i = d.salas.findIndex(s => /as margens/.test(s.desc)); ok('20. gerar a sala de novo mantém a frase do rio', i > 0); if (i > 0){ const b = document.querySelector(`[data-act="sel"][data-i="${i}"]`); if (b){ b.click(); await w(300); } const rr = $('[data-act="reroll-sala"]'); if (rr){ rr.click(); await w(400); if (/confirm|mesmo/i.test((($('[data-act="reroll-sala"]') || {}).textContent) || '')){ $('[data-act="reroll-sala"]').click(); await w(300); } } R['20. gerar a sala de novo mantém a frase do rio'] = (/as margens/.test(MAS.tok.mapaTeste().salas[i].desc) ? 'OK' : 'FALHA') + ' · ' + MAS.tok.mapaTeste().salas[i].desc.slice(-90); } }
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
