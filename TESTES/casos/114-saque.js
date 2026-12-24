/* Saque e baú do grupo (spec DOCUMENTOS/concorrentes-lote2.md, item 3): o mestre manda o tesouro da sala para o baú do grupo; o jogador pega sozinho
   (o item vai para a ficha pelo caminho sem aprovação, estado.extras com payload.saque) e todos veem quem pegou; o mestre divide as moedas.
   Baú: saque/<b-slug da campanha> (demonstração: localStorage 'mesa-saque-demo'). As fichas de exemplo não têm campanha: baú b-geral. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clica = async (s, ms = 300) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const verComo = async q => { document.body.click(); $$('#badges button').find(b => b.textContent.trim() === q).click(); await w(600); };
const demo = () => JSON.parse(localStorage.getItem('mesa-saque-demo') || '{}'), bau = () => demo()['b-geral'] || {};
const ST = SAQ && SAQ.teste, B = () => ST.baus().find(b => b.id === 'b-geral') || {vivos:[], itens:[], moedas:{}};
const toast_ = () => ($('#toast') || {}).textContent || '';
const itemLi = nome => $$('.saq-itens li').find(l => l.querySelector('b') && l.querySelector('b').textContent === nome);
const inv = (c, nome) => ((S.chars.find(x => x.id === c.id) || {}).inventario || []).find(i => i.nome === nome);
const moe = c => ({...((S.chars.find(x => x.id === c.id) || {}).moedas || {})});
try {
if (!ST){ ok('0. módulo do saque carregado', false); return R; }
const PJ = elegiveis().filter(c => !isMasterId(c.ownerId));
ok('0. duas fichas de jogador ativas, sem campanha (baú b-geral)', PJ.length >= 2 && PJ.every(c => !statusOf(c).campanha) && ST.slug('') === 'b-geral' && ST.slug('Greyhawk Áurea') === 'b-greyhawk-aurea', PJ.map(c => c.nome).join());
ok('0b. lê as moedas do tesouro', JSON.stringify(ST.lerMoedas('1.200 PO e 150 PL + 3 PO')) === JSON.stringify({po:1203, pl:150}), JSON.stringify(ST.lerMoedas('1.200 PO e 150 PL + 3 PO')));

/* 1. tesouro da sala para o baú */
entrarAba('masmorras'); render(true); await w(500);
{ const d = MAS.tok.mapaTeste(); d.params.campanha = ''; d.salas[1].tesouro = {moedas:'120 PO e 30 PP', itens:['Poção de Cura · Comum', 'Ágata (10 PO)']}; d.salas[1].nome = 'Sala do baú'; }
render(true); await w(300);
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
await clica('[data-act="sel"][data-i="1"]', 400);
ok('1a. Tesouro da sala: botão "📦 Para o baú do grupo"', !!$('[data-act="tes-bau"][data-i="1"]'));
await clica('[data-act="tes-bau"][data-i="1"]', 900);
const it0 = Object.values(bau().itens || {});
ok('1b. foi para o baú: moedas somadas e um item por linha (nome sem a raridade)', bau().moedas.po === 120 && bau().moedas.pp === 30 && it0.length === 2 && it0.some(x => x.nome === 'Poção de Cura' && x.nota === 'Comum') && it0.every(x => /Sala do baú/.test(x.de)), JSON.stringify(bau()));
ok('1c. aviso e a sala mostra "Foi para o baú" (sem mandar duas vezes)', /No baú do grupo: 120 PO · 30 PP e 2 itens/.test(toast_()) && !$('[data-act="tes-bau"]') && /Foi para o baú do grupo/.test(document.body.textContent) && MAS.tok.mapaTeste().salas[1].tesouro.bau > 0, toast_());

/* 2. mestre vê o baú nas Fichas */
entrarAba('fichas'); render(true); await w(300);
ok('2a. Fichas do mestre: painel "📦 Baú do grupo" com 2 itens e as moedas', !!$('.saq') && /2 itens/.test($('.saq summary').textContent) && /120 PO · 30 PP/.test($('.saq summary').textContent));
ok('2b. mestre: "Dividir entre 2" e "Entregar"', /Dividir entre 2/.test(($('[data-saq="dividir"]') || {}).textContent || '') && $$('[data-saq="pegar"]').length === 2 && /Entregar/.test($('[data-saq="pegar"]').textContent));

/* 3. jogador pega */
await verComo('Jogador'); entrarAba('grupo'); render(true); await w(300);
ok('3a. Grupo do jogador: o baú com "Pegar" e "Pegar para" (ele tem duas fichas)', !!$('.saq') && $$('[data-saq="pegar"]').length === 2 && !!$('[data-saq-para="b-geral"]') && !$('[data-saq="dividir"]') && /O mestre divide as moedas/.test($('.saq').textContent));
const c1 = PJ.find(c => c.id === $('[data-saq-para="b-geral"]').value) || PJ[0];
await clica(itemLi('Poção de Cura').querySelector('[data-saq="pegar"]'), 800);
const ex = Object.values(((S.estado['demo-jogador'] || {}).chars || {})[c1.id]?.extras || {}).find(x => x.payload && x.payload.saque);
ok('3b. pegou: vai para a ficha na hora, sem aprovação', !!inv(c1, 'Poção de Cura') && !!ex && ex.payload.saque.bau === 'b-geral' && /foi para a ficha de/.test(toast_()), toast_());
ok('3c. some do baú para todos e aparece em "Já pegos" com o nome do personagem', B().vivos.length === 1 && !itemLi('Poção de Cura') && /Já pegos \(1\)/.test(($('.saq-pegos summary') || {}).textContent || '') && $('.saq-pegos').textContent.includes(c1.nome));

/* 4. pegar para a outra ficha */
const c2 = PJ.find(c => c.id !== c1.id);
{ const s = $('[data-saq-para="b-geral"]'); s.value = c2.id; s.dispatchEvent(new Event('change', {bubbles:true})); }
await clica(itemLi('Ágata (10 PO)').querySelector('[data-saq="pegar"]'), 800);
ok('4. "Pegar para" outra ficha: o item vai para ela', !!inv(c2, 'Ágata (10 PO)') && !inv(c1, 'Ágata (10 PO)') && B().vivos.length === 0 && /Nenhum item no baú/.test($('.saq').textContent));

/* 5. dois pegaram o mesmo item: vale o primeiro, o mestre é avisado */
const ag = B().itens.find(x => x.nome === 'Ágata (10 PO)');
await changeEstado(c1, e => { e.extras ||= {}; e.extras['xdup1'] = {type:'item', payload:{acao:'add', nome:'Ágata (10 PO)', qtd:'1', cat:'outro', saque:{bau:'b-geral', item:ag.id}}, motivo:'', by:'demo-jogador', at:new Date(Date.now() + 5000).toISOString()}; });
await w(300);
await verComo('Mestre'); entrarAba('fichas'); render(true); await w(600);
ok('5a. mestre: aviso de que dois pegaram a Ágata; ficou com o primeiro', /pegaram <b>Ágata|pegaram Ágata/.test($('.saq').innerHTML) && $('.saq').textContent.includes('Ficou com ' + c2.nome), (($('.saq-av') || {}).textContent || ''));
ok('5b. o QG do mestre anota no baú quem pegou', (bau().itens[ag.id].pego || {}).charId === c2.id && Object.values(bau().itens).find(x => x.nome === 'Poção de Cura').pego.charId === c1.id, JSON.stringify(bau().itens));

/* 6. dividir as moedas */
const m1 = moe(c1), m2 = moe(c2);
await clica('[data-saq="dividir"]', 1200);
ok('6a. "Dividir entre 2": 60 PO e 15 PP para cada ficha', moe(c1).po === (m1.po || 0) + 60 && moe(c2).po === (m2.po || 0) + 60 && moe(c1).pp === (m1.pp || 0) + 15 && moe(c2).pp === (m2.pp || 0) + 15, JSON.stringify([m1, moe(c1)]));
ok('6b. o baú fica sem moedas', (bau().moedas.po || 0) === 0 && (bau().moedas.pp || 0) === 0 && /Cada um recebeu 60 PO · 15 PP/.test(toast_()), toast_());

/* 7. mestre põe e tira à mão */
await clica('[data-saq="moe"][data-b="b-geral"]');
{ const i = $('[data-saq-moe="po"]'); i.value = '7'; i.dispatchEvent(new Event('input', {bubbles:true})); }
await clica('[data-saq="moe-por"]', 500);
ok('7a. "Mudar moedas" › Pôr 7 PO', bau().moedas.po === 7);
await clica('[data-saq="add"][data-b="b-geral"]');
{ const n = $('[data-saq-add="nome"]'); n.value = 'Corda de seda'; n.dispatchEvent(new Event('input', {bubbles:true})); const q = $('[data-saq-add="qtd"]'); q.value = '2'; q.dispatchEvent(new Event('input', {bubbles:true})); }
await clica('[data-saq="add-ok"]', 500);
ok('7b. "+ Pôr um item": Corda de seda ×2', B().vivos.some(x => x.nome === 'Corda de seda' && x.qtd === 2) && !!itemLi('Corda de seda'));
await clica(itemLi('Corda de seda').querySelector('[data-saq="tirar"]'));
await clica(itemLi('Corda de seda').querySelector('[data-saq="tirar"][data-ok="1"]'), 500);
ok('7c. "Tirar" (com confirmação) tira do baú', !B().vivos.some(x => x.nome === 'Corda de seda'));

/* 8. item novo chegando: aviso para o jogador */
await verComo('Jogador'); entrarAba('grupo'); render(true); await w(300);
{ const d = demo(); d['b-geral'].itens.znovo = {nome:'Mapa rasgado', nota:'', qtd:1, de:'Posto pelo mestre', at:Date.now()}; localStorage.setItem('mesa-saque-demo', JSON.stringify(d));
  window.dispatchEvent(new StorageEvent('storage', {key:'mesa-saque-demo'})); await w(300); }
ok('8. jogador: "Itens novos no baú do grupo" e o item aparece', /Itens novos no baú do grupo/.test(toast_()) && !!itemLi('Mapa rasgado'), toast_());
await verComo('Mestre');
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
