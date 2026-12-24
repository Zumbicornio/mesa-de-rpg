/* Aventuras prontas viram pedidos nas lojas (pedido de 24/12): a taverna recebe qualquer aventura com plano; os outros tipos com trabalhos, as que
   nasceram de um pedido daquele tipo. O pedido fica na loja (l.av), então o jogador vê o mesmo; o mestre vê "📜 Aventura pronta" e abre a aventura.
   Pedido normal que já virou aventura: "Abrir aventura pronta" em vez de gerar outra. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clica = async (s, ms = 300) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const pega = (sel, v, ev) => { const e = $(sel); e.value = v; e.dispatchEvent(new Event(ev, {bubbles:true})); };
const T = AV._teste, lojas = () => Object.entries(JSON.parse(localStorage.getItem('mesa-loja-demo') || '{}')).map(([id, v]) => ({...v, id}));
const abrir = async nome => { await clica([...$$('.lj-card')].find(b => b.textContent.includes(nome)), 400); };
const voltar = async () => { await clica('[data-lj="voltar"]', 300); };
const plano = (g, c) => { const p = JSON.parse(JSON.stringify(AV._teste.EXEMPLO.plano)); p.gancho = g; p.contratante = {...p.contratante, nome:c}; return p; };
const salvo = () => w(1000); /* a loja grava 0,7 s depois da mudança */
try {
/* três aventuras prontas: uma de pedido de taverna, uma de pedido de templo, uma de história (gancho com valor) */
T.S.lista = {
  avT:{id:'avT', titulo:'A Fera dos Campos', params:{historia:'Algo está matando o gado à noite. Os fazendeiros pagam pela cabeça da criatura.', nivel:3, sessoes:2, jogadores:4, pedido:{titulo:'Fera nos campos', paga:'70 PO', onde:'x', tipo:'taverna'}}, plano:plano('', '')},
  avM:{id:'avM', titulo:'Os Mortos do Outeiro', params:{historia:'O cemitério tem mortos-vivos andando à noite. O templo paga para acabar com isso.', nivel:3, sessoes:2, jogadores:4, pedido:{titulo:'Mortos inquietos', paga:'75 PO', onde:'x', tipo:'templo'}}, plano:plano('', '')},
  avH:{id:'avH', titulo:'O Sino Afogado', params:{historia:'Um sino afundado volta a tocar.', nivel:3, sessoes:2, jogadores:4}, plano:plano('O alcaide oferece 200 po para quem descobrir por que o sino toca [Inventado].', 'Alcaide Oswin')},
  avSem:{id:'avSem', titulo:'Sem plano', params:{historia:'x', nivel:1, sessoes:1, jogadores:4}, plano:null}};
T.S.carregou = true;
ok('0. o gerador informa as 3 aventuras com plano', (MESA_API.aventurasProntas() || []).map(a => a.id).sort().join() === 'avH,avM,avT');

/* 1. cidade nova: templo com a aventura do templo; taverna com uma das outras */
MESA_API.irAba('loja'); await w(300);
pega('[data-ljf="n-cidade"]', 'Vau Cinzento', 'input'); pega('[data-ljf="n-riqueza"]', 'prospera', 'change'); await w(200);
await clica('[data-lj="cidade"]', 900);
const L = lojas(), tav = L.find(l => l.tipo === 'taverna'), tem = L.find(l => l.tipo === 'templo'), ferr = L.find(l => l.tipo === 'ferreiro'), arm = L.find(l => l.tipo === 'armazem');
ok('1a. templo recebe a aventura que nasceu de um pedido de templo', tem && tem.av && tem.av.id === 'avM' && tem.av.t === 'Mortos inquietos' && tem.av.v === 75, JSON.stringify(tem && tem.av));
ok('1b. taverna recebe outra aventura pronta (não repete na cidade)', tav && tav.av && ['avT', 'avH'].includes(tav.av.id), JSON.stringify(tav && tav.av));
ok('1c. ferreiro (sem aventura do tipo) e armazém (sem pedidos) ficam sem', ferr && !ferr.av && arm && !arm.av);

/* 2. o pedido de uma aventura de história: gancho sem a marca, valor tirado do texto */
await abrir('Taverna');
const avc = () => $('.lj-avpronta');
ok('2a. mestre: o pedido da aventura vem primeiro, com "📜 Aventura pronta" e "Abrir aventura"', !!avc() && /Aventura pronta/.test(avc().textContent) && !!avc().querySelector('[data-lj="av-abrir"]') && $('.lj-trab').firstElementChild === avc());
const sorteada = (lojas().find(l => l.tipo === 'taverna').av || {});
if (sorteada.id === 'avH') ok('2b. aventura de história: "Pedido de <contratante>", gancho sem [Inventado], 200 PO', sorteada.t === 'Pedido de Alcaide Oswin' && !/Inventado/.test(sorteada.d) && sorteada.v === 200, JSON.stringify(sorteada));
else ok('2b. aventura de pedido: o próprio pedido (título, texto e paga)', sorteada.t === 'Fera nos campos' && sorteada.v === 70 && /gado/.test(sorteada.d), JSON.stringify(sorteada));

/* 3. outros trabalhos: troca a aventura se houver outra livre */
const a0 = sorteada.id;
await clica('[data-lj="trab"]', 300); await salvo();
const a1 = (lojas().find(l => l.tipo === 'taverna').av || {}).id;
ok('3. "🎲 Outros trabalhos" sorteia outra aventura livre (a do templo continua no templo)', a1 && a1 !== a0 && a1 !== 'avM', a0 + ' → ' + a1);

/* 4. abrir a aventura */
await clica('.lj-avpronta [data-lj="av-abrir"]', 500);
ok('4. "Abrir aventura" leva à aba Aventuras, na aventura', S.aba === 'aventuras' && T.S.tela === 'ver' && T.S.atual === a1, S.aba + ' ' + T.S.atual);

/* 5. pedido comum que já virou aventura */
MESA_API.irAba('loja'); await w(300); await abrir('Taverna');
/* um pedido que nenhuma aventura de exemplo usa (avT nasceu de "Fera nos campos") */
const primeiro = $$('.lj-trab .panel:not(.lj-avpronta)').find(c => c.querySelector('b').textContent !== 'Fera nos campos'), tit = primeiro.querySelector('b').textContent;
T.S.lista.avX = {id:'avX', titulo:'Aventura do pedido', params:{historia:'h', nivel:2, sessoes:1, jogadores:4, pedido:{titulo:tit, paga:'10 PO', onde:'x', tipo:'ferreiro'}}, plano:plano('', '')};
render(true); await w(300);
const p2 = $$('.lj-trab .panel:not(.lj-avpronta)').find(c => c.querySelector('b').textContent === tit);
ok('5. pedido comum que já virou aventura: "📜 Abrir aventura pronta" e "Gerar outra"', /Abrir aventura pronta/.test(p2.textContent) && p2.querySelector('[data-lj="av-abrir"]').dataset.v === 'avX' && /Gerar outra/.test(p2.textContent),
  tit + ' | ' + p2.textContent.slice(0, 160) + ' | ' + Object.keys(T.S.lista).join(',') + ' | carregou ' + T.S.carregou);
delete T.S.lista.avX;

/* 6. aventura apagada: a loja sorteia outra (ou fica sem) */
const tvId = lojas().find(l => l.tipo === 'taverna').av.id; delete T.S.lista[tvId]; render(true); await w(300); await salvo();
const depois = lojas().find(l => l.tipo === 'taverna').av;
ok('6. aventura apagada: a taverna troca por outra livre ou fica sem', !depois || (depois.id !== tvId && depois.id !== 'avM'), JSON.stringify(depois));

/* 7. loja antiga (sem sorteio ainda) recebe ao ser aberta pelo mestre */
await voltar();
pega('[data-ljf="n-cidade"]', 'Outra Vila', 'input'); await w(100);
T.S.carregou = false; await clica('[data-lj="cidade"]', 900); T.S.carregou = true; /* lista ainda não tinha chegado: nada sorteado */
const tav2 = lojas().find(l => l.tipo === 'taverna' && l.cidade === 'Outra Vila');
ok('7a. lista das aventuras ainda não chegou: a loja fica sem sorteio', tav2 && tav2.av === undefined);
ok('7·. o cartão da taverna nova existe', !!$('[data-lj="abrir"][data-v="' + tav2.id + '"]'), $$('[data-lj="abrir"]').length + ' cartões · aba ' + S.aba + ' · ' + ($('.lj h2') || {}).textContent + ' · ' + tav2.id);
await clica('[data-lj="abrir"][data-v="' + tav2.id + '"]', 600); await salvo();
ok('7b. ao abrir, o QG do mestre sorteia a aventura e grava na loja', !!(lojas().find(l => l.id === tav2.id) || {}).av);

/* 8. jogador vê o mesmo pedido, sem as marcas do mestre */
await clica('[data-lj="pub"]', 400); await salvo();
const avT = (lojas().find(l => l.id === tav2.id) || {}).av;
document.body.click(); $$('#badges button').find(b => b.textContent.trim() === 'Jogador').click(); await w(500);
MESA_API.irAba('loja'); await w(300);
await clica([...$$('.lj-card')].find(b => b.textContent.includes('Taverna')), 400);
const jc = $('.lj-avpronta');
ok('8. jogador: vê o pedido da aventura, sem "Aventura pronta" nem botões', !!jc && jc.querySelector('b').textContent === avT.t && !/Aventura pronta/.test(jc.textContent) && !$('[data-lj="av-abrir"]') && !$('[data-lj="trab-av"]'));
document.body.click(); $$('#badges button').find(b => b.textContent.trim() === 'Mestre').click(); await w(400);
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
