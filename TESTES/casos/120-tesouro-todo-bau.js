/* "📦 Mandar o tesouro de N salas para o baú do grupo" na visão geral da masmorra (pedido de 25/12): uma gravação só no baú,
   só as salas com tesouro que ainda não foi; com a névoa ligada, só as reveladas aos jogadores; sem névoa, todas (secreta só depois de achada). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clica = async (s, ms = 300) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const verComo = async q => { document.body.click(); $$('#badges button').find(b => b.textContent.trim() === q).click(); await w(600); };
const demo = () => JSON.parse(localStorage.getItem('mesa-saque-demo') || '{}'), bau = () => demo()['b-geral'] || {};
const toast_ = () => ($('#toast') || {}).textContent || '';
const bt = () => $('[data-act="tes-bau-todos"]'), btTxt = () => (bt() || {}).textContent || '';
try {
if (!SAQ || !SAQ.daSalas){ ok('0. baú com daSalas', false); return R; }
entrarAba('masmorras'); render(true); await w(500);
const d = MAS.tok.mapaTeste(); d.params.campanha = '';
const sec = new Set((d.mapa.secretas || []).map(x => x.sala)), L = d.salas.map((s, i) => i).filter(i => !sec.has(i)).slice(1, 4); /* três salas comuns */
d.salas.forEach(s => { delete s.tesouro; s.revelada = false; });
d.salas[L[0]].tesouro = {moedas:'120 PO e 30 PP', itens:['Poção de Cura · Comum']};
d.salas[L[1]].tesouro = {moedas:'50 PO', itens:['Ágata (10 PO)', 'Corda de seda']};
d.salas[L[2]].tesouro = {moedas:'7 PO', itens:[]};
d.salas[L[0]].revelada = true; d.salas[L[1]].revelada = true; d.nevoa = true;
render(true); await w(300);
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
ok('0. visão geral aberta (nenhuma sala) e masmorra salva', !!d.id && !!$('[data-act="sel"][data-i="' + L[0] + '"]'), d.id);

/* 1. com névoa: só as reveladas */
ok('1a. botão na visão geral: "📦 Mandar o tesouro de 2 salas para o baú do grupo" e o aviso das reveladas', /Mandar o tesouro de 2 salas para o baú do grupo/.test(btTxt()) && /Só salas já reveladas aos jogadores/.test(bt().parentNode.textContent), btTxt());
await clica(bt(), 1000);
const it = Object.values(bau().itens || {});
ok('1b. uma gravação: 170 PO e 30 PP somados, 3 itens com a sala de origem', bau().moedas.po === 170 && bau().moedas.pp === 30 && it.length === 3 && it.some(x => x.nome === 'Poção de Cura' && x.nota === 'Comum') && it.every(x => x.de && x.de.includes(d.nome)), JSON.stringify(bau().moedas));
ok('1c. aviso e as duas salas marcadas como enviadas; a não revelada fica', /No baú do grupo: 170 PO · 30 PP e 3 itens \(2 salas\)/.test(toast_()) && d.salas[L[0]].tesouro.bau > 0 && d.salas[L[1]].tesouro.bau > 0 && !d.salas[L[2]].tesouro.bau, toast_());
ok('1d. sem mais nada revelado para mandar: o botão some', !bt(), btTxt());

/* 2. revelar a terceira: o botão volta com 1 sala */
d.salas[L[2]].revelada = true; render(true); await w(300);
ok('2a. sala revelada: "Mandar o tesouro de 1 sala"', /Mandar o tesouro de 1 sala para/.test(btTxt()), btTxt());
await clica(bt(), 1000);
ok('2b. soma no que já estava: 177 PO', bau().moedas.po === 177 && d.salas[L[2]].tesouro.bau > 0 && !bt(), JSON.stringify(bau().moedas));

/* 3. sem névoa: todas as salas (menos as já enviadas) */
d.salas[L[0]].tesouro.bau = 0; d.salas[L[0]].revelada = false; d.nevoa = false; render(true); await w(300);
ok('3. névoa desligada: conta a sala não revelada, sem o aviso das reveladas', /Mandar o tesouro de 1 sala para/.test(btTxt()) && !/Só salas já reveladas/.test(bt().parentNode.textContent), btTxt());

/* 4. grupo da masmorra no texto do botão */
d.params.campanha = 'Costa Sul'; render(true); await w(300);
ok('4. o botão diz o grupo da masmorra: "baú do grupo Costa Sul"', /para o baú do grupo Costa Sul/.test(btTxt()), btTxt());
d.params.campanha = '';

/* 5. sala aberta: o botão da sala continua, e o de todas fica no quadro do grupo (que aparece também com a sala aberta) */
await clica('[data-act="sel"][data-i="' + L[0] + '"]', 400);
ok('5. sala aberta: "📦 Para o baú do grupo" da sala e o de todas no quadro do grupo', !!$('[data-act="tes-bau"][data-i="' + L[0] + '"]') && !!bt() && !!bt().closest('.panel').querySelector('.pvlist'),
  'tb=' + $$('[data-act="tes-bau"]').map(x => x.dataset.i).join() + ' bt=' + !!bt());

/* 6. jogador não vê */
await verComo('Jogador'); render(true); await w(300);
ok('6. jogador: sem o botão', !bt());
await verComo('Mestre');
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
