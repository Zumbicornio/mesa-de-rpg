/* Combate da sala e os tokens do mapa (25/12, caso real da sala 4 de "Os Porões do Viajante Cansado"):
   a sala foi gerada de novo depois que os monstros foram postos no mapa; a iniciativa usou o encontro novo (Enxame de Ratos e Guarda),
   o Mastim e os Bandidos do mapa ficaram de fora, o Guarda não tinha o nome como botão da ficha e o Enxame mostrava os pontos de vida
   do Enxame do Ninho (sala 7, fechada), ligado pelo nome.
   Agora: com tokens na sala, a iniciativa usa os do mapa, ligados a eles; sem tokens, o encontro, com a sala de onde veio;
   a fila guarda o nome em inglês; gerar a sala de novo ou trocar o encontro troca os tokens dela e salva (durante o combate, espera). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const toastTxt = () => ($q('#toast') || {}).textContent || '';
const btn = async (act, i, ms = 400) => { document.body.insertAdjacentHTML('beforeend', `<button id="t124" data-act="${act}" data-i="${i}"></button>`);
  const b = $q('#t124'); b.click(); b.remove(); await w(ms); };
const parar = async mid => { if (cmbDoc(mid)) cmbMexer(mid, x => { x.ativo = false; }); render(true); await w(250); };

entrarAba('masmorras'); render(true); await w(500);
await btn('salvar', '', 900);
const d = MAS.mt.cur(), mid = d && d.id;
ok('0. masmorra salva', !!mid);
if (!mid) return R;
await w(700); /* os monstros entram sozinhos no mapa na primeira abertura */
const toksDe = i => MAS.tok.monstrosPv(mid).filter(t => t.sala === i && (t.andar || 0) === (d.andar || 0));
const livres = d.salas.map((s, i) => i).filter(i => i !== ((d.grupoEm || {}).sala ?? 0) && d.salas[i].tipo !== 'chefe');
const [A, B, C] = livres;
ok('0b. três salas para o teste', C != null, 'salas ' + [A, B, C].map(x => x + 1).join(', '));
const enc = grupos => ({dif:0, xp:0, orcamento:0, comport:'', grupos});
const GUARDA = {cr:'1/8', en:'Guard', pt:'Guarda', qtd:2, xp:25}, MASTIM = {cr:'1/8', en:'Mastiff', pt:'Mastim', qtd:1, xp:25}, ENXAME = {cr:'1/4', en:'Swarm of Rats', pt:'Enxame de Ratos', qtd:3, xp:50};
for (const i of [A, B, C]) await btn('tok-enc-tirar', i, 250);
d.salas[A].encontro = enc([{...GUARDA}]); d.salas[B].encontro = enc([{...GUARDA}]);
await btn('tok-enc', B, 500);
ok('1. a outra sala tem 2 guardas no mapa, e a sala do combate nenhum', toksDe(B).length === 2 && toksDe(A).length === 0, toksDe(B).map(t => t.nome).join(', '));
const idsB = toksDe(B).map(t => t.id);

/* 2. sala sem tokens: o encontro, com a sala */
await parar(mid);
await btn('cmb-come', A, 700);
let doc = cmbDoc(mid);
const g = doc && doc.mons.find(m => m.en === 'Guard');
ok('2a. sem tokens na sala, a iniciativa usa o encontro e guarda a sala', !!g && g.qtd === 2 && g.sala === A && !g.toks, JSON.stringify(g || {}));
render(true); await w(300);
const chip = nome => $$('.cmb .cmb-chip').find(c => ((c.querySelector('.cmb-nm') || {}).textContent || '').trim().startsWith(nome));
ok('2b. o nome do Guarda na fila abre a ficha (antes só com um token de mesmo nome)', !!(chip('Guarda') && chip('Guarda').querySelector('[data-act="cmb-mon"][data-en="Guard"]')));
ok('2c. a fila não mostra os pontos de vida dos guardas da outra sala', !!chip('Guarda') && !chip('Guarda').querySelector('.cmb-pv'), chip('Guarda') ? chip('Guarda').textContent.replace(/\s+/g, ' ').slice(0, 90) : 'sem chip');
cmbMexer(mid, x => { x.vez = g.id; }); render(true); await w(300);
const vez1 = MAS.tok.vez();
ok('2d. na vez dos guardas, o anel da vez não vai para os da outra sala', !vez1.some(v => idsB.includes(v.replace(/^mon:/, ''))), vez1.join(', ') || 'nenhum');

/* 3. sala com tokens: os do mapa, mesmo com o encontro diferente (o caso real) */
await parar(mid);
d.salas[A].encontro = enc([{...GUARDA}, {...MASTIM}]);
await btn('tok-enc', A, 500);
const tA = toksDe(A), idsA = tA.map(t => t.id);
d.salas[A].encontro = enc([{...ENXAME}]); /* o encontro mudou depois que os tokens foram postos */
await btn('cmb-come', A, 700);
doc = cmbDoc(mid);
const g2 = doc && doc.mons.find(m => m.en === 'Guard'), m2 = doc && doc.mons.find(m => m.en === 'Mastiff');
ok('3a. com tokens na sala, a iniciativa usa os monstros do mapa (sem o Enxame do encontro)', !!g2 && !!m2 && !doc.mons.some(m => m.en === 'Swarm of Rats'), doc ? doc.mons.map(m => m.nome + ' ×' + (m.qtd || 1)).join(', ') : 'sem combate');
ok('3b. os 2 guardas viram um grupo ligado aos tokens da sala', !!g2 && Array.isArray(g2.toks) && g2.toks.length === 2 && g2.toks.every(k => idsA.includes(k)) && g2.qtd === 2, JSON.stringify(g2 && g2.toks));
ok('3c. o mastim sozinho fica ligado ao token dele, com o nome do mapa', !!m2 && idsA.includes(m2.tok) && m2.nome === (tA.find(t => t.id === m2.tok) || {}).nome, m2 && m2.nome);
render(true); await w(300);
const subs = chip('Guarda') ? [...chip('Guarda').querySelectorAll('.cmb-sub')] : [];
ok('3d. na fila, o grupo mostra os pontos de vida só dos 2 guardas da sala', subs.length === 2, subs.map(s => s.textContent.replace(/\s+/g, ' ').trim().slice(0, 24)).join(' | '));
cmbMexer(mid, x => { x.vez = g2.id; }); render(true); await w(300);
const vez2 = MAS.tok.vez().map(v => v.replace(/^mon:/, ''));
ok('3e. na vez do grupo, o anel vai para os 2 guardas da sala e não para os da outra', vez2.length === 2 && vez2.every(k => g2.toks.includes(k)), vez2.join(', '));
const area = DANO.teste.alvosArea(mid), outros = area.filter(x => x.outro).map(x => x.id);
ok('3f. no dano em área, os guardas da outra sala ficam fora da fila', idsB.every(k => outros.includes(k)) && !g2.toks.some(k => outros.includes(k)), outros.length + ' fora');
await btn('cmb-come', A, 500); doc = cmbDoc(mid);
ok('3g. tocar de novo em "Pôr estes monstros no combate" não repete os mesmos tokens', doc.mons.filter(m => m.en === 'Guard').length === 1 && doc.mons.filter(m => m.en === 'Mastiff').length === 1, doc.mons.map(m => m.nome).join(', '));

/* 4. durante o combate, trocar o encontro de uma sala com monstros no mapa espera */
const encAntes = JSON.stringify(MAS.mt.cur().salas[A].encontro);
await btn('reroll-enc', A, 400);
ok('4. durante o combate, trocar o encontro espera o fim do combate', JSON.stringify(MAS.mt.cur().salas[A].encontro) === encAntes && /Encerre o combate/.test(toastTxt()) && toksDe(A).length === idsA.length, toastTxt());

/* 5. sem combate: trocar o encontro troca os tokens da sala e salva */
await parar(mid);
await btn('reroll-enc', A, 1000);
const cur = MAS.mt.cur(), encN = cur.salas[A].encontro, depois = toksDe(A);
const conta = {}; (encN.grupos || []).forEach(gr => { conta[gr.en] = (conta[gr.en] || 0) + (+gr.qtd || 1); });
const contaT = {}; depois.forEach(t => { contaT[t.en] = (contaT[t.en] || 0) + 1; });
ok('5a. trocar o encontro tira os tokens antigos da sala', depois.length > 0 && !depois.some(t => idsA.includes(t.id)), depois.map(t => t.nome).join(', '));
ok('5b. e põe os do encontro novo', Object.keys(contaT).every(en => conta[en] >= contaT[en]), JSON.stringify(conta) + ' / ' + JSON.stringify(contaT));
ok('5c. o aviso diz que os monstros do mapa trocaram', /também foram trocados/.test(toastTxt()), toastTxt());
await w(500);
const salva = MAS.mt.salva(mid);
ok('5d. a masmorra foi salva com o encontro novo', !!salva && JSON.stringify(((salva.salas || [])[A] || {}).encontro) === JSON.stringify(encN));
ok('5e. os tokens das outras salas ficaram', toksDe(B).length === 2 && toksDe(B).every(t => idsB.includes(t.id)));

/* 6. sala sem monstros no mapa: gerar de novo não põe tokens (como antes) */
const n0 = MAS.tok.monstrosPv(mid).length;
await btn('reroll-sala', C, 500);
ok('6. sala sem monstros no mapa: gerar de novo não mexe no mapa', MAS.tok.monstrosPv(mid).length === n0 && toksDe(C).length === 0);

await parar(mid);
return R;
