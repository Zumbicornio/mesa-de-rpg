/* Viagem e calendário (mesa-viagem.js, pedido de 26/12): datas, meses trocados, ritmo e terreno, caminho pela estrada e em volta da água, barco,
   dia a dia com clima e encontro, voltar 1 dia, névoa que abre, o que os jogadores recebem, efeitos com tempo, diário e gravação. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clica = async (s, t) => { const e = $(s); if (!e) throw new Error('sem ' + s); e.click(); await w(t || 120); };
const muda = async (k, v) => { const e = $(`[data-mmf="${k}"]`); if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event('change', {bubbles:true})); await w(100); };
const VG = MUNDO.viagem, T = VG.teste, V = T.V, MS = MUNDO.teste.S, evs = [], ev0 = MESA_API.evento;
MESA_API.evento = (t, o) => { evs.push({t, ...o}); return ev0(t, o); };
try {
entrarAba('mundo'); render(true); await w(200);
/* 1. calendário */
ok('1a. sem calendário, há o botão de criar', !!$('[data-mm="vg-cal-novo"]') && !VG.cal());
await clica('[data-mm="vg-cal-novo"]');
ok('1b. começa no dia 1 do ano 1', VG.dataHoje() === '1 de Brotos, ano 1', VG.dataHoje());
await muda('vg-ano', 312); await muda('vg-mes', 6); await muda('vg-dia', 15);
ok('1c. mudar a data pelos campos', VG.dataHoje() === '15 de Colheita, ano 312' && /Outono/.test($('.vg-cal').textContent), VG.dataHoje());
{ const c = VG.cal(); let ruim = 0; for (let d = 0; d < 800; d++){ const x = T.dataDe(c, d); if (T.diaDe(c, x.d, x.m, x.ano) !== d) ruim++; } ok('1d. data e dias corridos conferem nos dois sentidos (800 dias)', !ruim); }
await muda('vg-meses', 'Lua Nova 10\nLua Cheia, 12 dias\nEscuro'); 
ok('1e. trocar os meses (com e sem número)', JSON.stringify(VG.cal().meses) === JSON.stringify([{n:'Lua Nova', d:10}, {n:'Lua Cheia', d:12}, {n:'Escuro', d:30}]), JSON.stringify(VG.cal().meses));
await muda('vg-meses', ''); ok('1f. lista vazia é recusada com aviso', VG.cal().meses.length === 3 && /pelo menos um mês/.test($('.vg-cal').textContent));
await muda('vg-meses', 'Brotos 30\nChuvas 30\nFlores 30\nSol Novo 30\nSol Alto 30\nBrasas 30\nColheita 30\nFolhas 30\nNévoas 30\nGeada 30\nNeves 30\nDegelo 30');
await muda('vg-ano', 1); await muda('vg-mes', 0); await muda('vg-dia', 30); await clica('[data-mm="vg-cal-mais"]');
ok('1g. +1 dia vira o mês', VG.dataHoje() === '1 de Chuvas, ano 1', VG.dataHoje()); await clica('[data-mm="vg-cal-menos"]'); ok('1h. −1 dia corrige', VG.dataHoje() === '30 de Brotos, ano 1');

/* 2. mapa: planície com uma parede de água (coluna 20) e uma ponte de estrada na linha 10 */
MS.novo = {nome:'Teste', tam:'p', base:'p'}; $('[data-mm="novo"]').click(); await w(300);
const m = MS.m, C = m.C, id = (c, r) => r * C + c, cen = (c, r) => [24 + c * 36, Math.sqrt(3) * 24 * (r + .5 + (c & 1 ? .5 : 0))];
const pinta = (i, t) => { m.ter = m.ter.slice(0, i) + t + m.ter.slice(i + 1); };
const calc = (a, b, modo, ritmo) => { const p = q => ({x:cen(...q)[0], y:cen(...q)[1], n:''}); return T.calcular(m, {pts:[p(a), p(b)], modo:modo || 'pe', ritmo:ritmo || 'normal', kd:40}); };
{ const r = calc([4, 2], [4, 12]); ok('2a. 10 hexágonos de 10 km = 100 km', Math.abs(r.km - 100) < .5, r.km);
  ok('2b. planície: Normal 36, Rápido 45 e Lento 27 km por dia', [['normal', 36], ['rapido', 45], ['lento', 27]].every(([k, d]) => Math.abs(calc([4, 2], [4, 12], 'pe', k).dias - 100 / d) < .02));
  ok('2c. montado rende 1/8 a mais (uma hora no dobro)', Math.abs(calc([4, 2], [4, 12], 'montado').dias - 100 / 40.5) < .02); }
{ const k = (t, r, o) => { const L = T.camadas(m); if (o) L.est[0] = o; const a = m.ter; pinta(0, t); const x = T.kmDia(m, L, 0, {modo:'pe', ritmo:r}); m.ter = a; return x.kd; };
  ok('2d. terreno limita o ritmo: floresta Normal, pântano Lento, estepe Rápido', k('f', 'rapido') === 36 && k('l', 'rapido') === 27 && k('e', 'rapido') === 45);
  ok('2e. estrada sobe o limite um passo, trilha não', k('f', 'rapido', 2) === 45 && k('l', 'rapido', 2) === 36 && k('l', 'rapido', 1) === 27); }
m.pecas.push({id:'px', t:'montanha', x:cen(8, 8)[0], y:cen(8, 8)[1], s:1.4, n:''}); ok('2f. peça de montanha deixa o hexágono Lento', T.kmDia(m, T.camadas(m), id(8, 8), {modo:'pe', ritmo:'normal'}).kd === 27); m.pecas = [];
for (let r = 0; r < m.L; r++) pinta(id(20, r), 'm');
{ const r = calc([16, 4], [24, 4]); ok('2g. água sem ponte: avisa', r.fora === 1, r.fora); }
m.linhas.push({id:'l1', t:'estrada', w:1, oc:false, p:[cen(17, 10), cen(20, 10), cen(23, 10)]});
{ const r = calc([16, 4], [24, 4]); ok('2h. com a ponte, o caminho dá a volta por ela', r.fora === 0 && r.hex.includes(id(20, 10)), r.km.toFixed(0) + ' km'); }
{ const r = calc([20, 2], [20, 18], 'veleiro'); ok('2i. veleiro: 72 km por dia pela água', r.fora === 0 && Math.abs(r.dias - r.km / 72) < .01); ok('2j. barco em terra: avisa', calc([4, 2], [4, 12], 'veleiro').fora > 0); }
{ const t = performance.now(); const g = {...m, C:76, L:50, ter:'p'.repeat(3800), linhas:[], pecas:[], viag:null}; T.calcular(g, {pts:[{x:30, y:30}, {x:2600, y:2000}], modo:'pe', ritmo:'normal'}); const d = performance.now() - t; ok('2k. mapa grande: calcula rápido', d < 1500, d.toFixed(0) + ' ms'); }

/* 3. pela tela: origem, destino, começar */
m.pecas.push({id:'pa', t:'cidade', x:cen(4, 4)[0], y:cen(4, 4)[1], s:1.4, n:'Pedra Funda'}, {id:'pb', t:'vila', x:cen(4, 14)[0], y:cen(4, 14)[1], s:1.4, n:'Vau Seco', oc:false});
m.nevoa = true; m.pub = true; await clica('[data-mm="ferr"][data-v="viagem"]'); 
ok('3a. ferramenta Viagem aberta', /Nova viagem/.test($('.mm-side').textContent) && $('[data-mm="vg-comecar"]').disabled);
MUNDO.teste.tocar({x:cen(4, 4)[0] + 8, y:cen(4, 4)[1]}); MUNDO.teste.tocar({x:cen(4, 14)[0], y:cen(4, 14)[1] + 9}); await w(150);
ok('3b. o toque perto da peça pega o lugar e o nome', /Pedra Funda/.test($('.vg-pts').textContent) && /Vau Seco/.test($('.vg-pts').textContent));
ok('3c. distância, dias e chegada na tela', /100 km · 3 dias/.test($('.vg-res').textContent) && /Chegada: 3 de Chuvas/.test($('.vg-res').textContent), $('.vg-res').textContent.trim());
await muda('vg-ritmo', 'lento'); ok('3d. trocar o ritmo refaz a conta', /4 dias/.test($('.vg-res').textContent)); await muda('vg-ritmo', 'normal');
await clica('[data-mm="vg-comecar"]', 250);
const v = m.viag;
ok('3e. viagem começou: grupo na origem e registro no diário', v.at && v.at.para === 'Vau Seco' && Math.abs(v.g.y - cen(4, 4)[1]) < 1 && evs.some(e => e.t === 'viagem' && /Pedra Funda para Vau Seco: 100 km, 3 dias/.test(e.texto)), (evs[0] || {}).texto);

/* 4. dia a dia */
const cid = S.chars[0], ef0 = MESA_API.passarTempo; let min = 0; MESA_API.passarTempo = x => { min += x; return ef0(x); };
V.rng = () => .3; /* d20 = 7: sem encontro, céu limpo */
await clica('[data-mm="vg-dia"]', 250);
ok('4a. um dia: data + 1, 36 km andados, 24 horas para os efeitos', VG.dataHoje() === '1 de Chuvas, ano 1' && Math.abs((v.g.y - cen(4, 4)[1]) / (Math.sqrt(3) * 24) - 3.6) < .05 && min === 1440, VG.dataHoje());
ok('4b. clima do dia no registro', /céu limpo/i.test($('.vg-log').textContent) && v.at.log[0].enc === '');
{ const j = MUNDO.teste.copiaJog(m), s = JSON.stringify(j); ok('4c. jogadores: grupo e trecho andado, sem o resto da rota nem o destino na névoa', j.viag.at === null && j.viag.jog.para === '' && !/Vau Seco/.test(s) && j.viag.jog.f.length < v.at.pts.length, j.viag.jog.f.length + ' de ' + v.at.pts.length); }
ok('4d. a névoa abriu por onde passou e não no destino', m.rev[id(4, 5)] === '1' && m.rev[id(4, 14)] === '0');
await clica('[data-mm="vg-parado"]', 200); ok('4e. ficar parado: o dia passa, o grupo não anda', v.at.log.length === 2 && v.at.log[1].par && Math.abs(v.at.feito - 1) < 1e-6 && VG.dataHoje() === '2 de Chuvas, ano 1');
await clica('[data-mm="vg-volta"]', 200); ok('4f. voltar 1 dia', v.at.log.length === 1 && VG.dataHoje() === '1 de Chuvas, ano 1');
V.rng = () => .96; await clica('[data-mm="vg-ate"]', 300);
ok('4g. "Até chegar" para no encontro, que só o mestre vê', v.at.log.length === 2 && v.at.log[1].enc && !JSON.stringify(MUNDO.teste.copiaJog(m).viag).includes(v.at.log[1].enc) && evs.some(e => e.segredo && /Encontro na viagem/.test(e.texto)), v.at.log[1].enc);
ok('4h. chuva forte e vento forte com o efeito', /chuva forte, vento forte/i.test(v.at.log[1].clima) && /Desvantagem em Percepção/.test(v.at.log[1].ef));
V.rng = () => .3; await clica('[data-mm="vg-ate"]', 300);
ok('4i. chegou: grupo no destino e só resta encerrar', /O grupo chegou/.test($('.mm-side').textContent) && Math.abs(v.g.y - cen(4, 14)[1]) < 1 && !$('[data-mm="vg-dia"]') && v.at.log.length === 3);
ok('4j. com o destino revelado, o nome aparece para os jogadores', MUNDO.teste.copiaJog(m).viag.jog.para === 'Vau Seco');
/* 5. gravação e jogador */
await w(1500); { const o = JSON.parse(localStorage.getItem('mesa-mundo-demo')), d = MUNDO.teste.deDoc('x', o.mapas[m.id]); ok('5a. guardado e lido de volta', o.cal.dia === VG.cal().dia && d.viag.at.log.length === 3 && Math.abs(d.viag.at.feito - v.at.feito) < 1e-9); }
{ const plano = (x, p) => Array.isArray(x) ? x.every(y => !Array.isArray(y) && plano(y)) : x && typeof x === 'object' ? Object.values(x).every(y => plano(y)) : x !== undefined && !(typeof x === 'number' && !Number.isFinite(x)); ok('5b. o banco aceita (sem lista dentro de lista nem valor vazio)', plano(MUNDO.teste.paraDoc(m)) && plano(MUNDO.teste.copiaJog(m))); }
if (window.FOTO_MESTRE) return R;
$$('#badges button').find(b => b.textContent.trim() === 'Jogador').click(); await w(400);
ok('5c. o jogador tem a aba Mundo', abas().some(a => a[0] === 'mundo')); entrarAba('mundo'); render(true); await w(300);
ok('5d. jogador vê a data, a viagem e o clima, sem controles', /de Chuvas, ano 1/.test($('.vg-jog').textContent) && /Pedra Funda → Vau Seco/.test($('.vg-jog').textContent) && !$('[data-mm^="vg-"]') && !!$('.vg-grupo'), $('.vg-jog').textContent);
$$('#badges button').find(b => b.textContent.trim() === 'Mestre').click(); await w(300); entrarAba('mundo'); render(true); await w(200);
if (!MS.m) { $('[data-mm="abrir"]').click(); await w(200); }
await clica('[data-mm="ferr"][data-v="viagem"]'); await clica('[data-mm="vg-fim"]', 200);
ok('5e. encerrar: o grupo fica no mapa e a próxima viagem sai dali', !MS.m.viag.at && !!MS.m.viag.g && /A viagem sai de onde o grupo está/.test($('.mm-side').textContent));
/* 6. mapa antigo, sem viagem */
{ const d = MUNDO.teste.deDoc('velho', {nome:'Velho', C:40, L:28, ter:'p'.repeat(1120)}); ok('6. mapa antigo abre sem viagem e não ganha campo novo ao gravar', d.viag === null && !('viag' in MUNDO.teste.paraDoc(d))); }
} catch (e){ ok('sem erro no caso', false, e.stack); } finally { MESA_API.evento = ev0; }
return R;
