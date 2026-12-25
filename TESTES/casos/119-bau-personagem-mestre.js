/* Baú do grupo e personagens do mestre (Parte D da spec DOCUMENTOS/aprovacao-e-tela-do-jogador-qg.md, pedido de 25/12):
   a ficha do mestre que faz parte do grupo aparece em "Entregar a" (itens e tesouros); na divisão das moedas fica fora com o aviso na tela,
   e o mestre marca "Incluir nesta divisão" (vale só para aquela divisão). O jogador não vê nada disso. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clica = async (s, ms = 300) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const verComo = async q => { document.body.click(); $$('#badges button').find(b => b.textContent.trim() === q).click(); await w(600); };
const demo = () => JSON.parse(localStorage.getItem('mesa-saque-demo') || '{}'), bau = () => demo()['b-geral'] || {};
const ST = SAQ && SAQ.teste, B = (id = 'b-geral') => ST.baus().find(b => b.id === id) || {vivos:[], itens:[], moedas:{}, membros:[], doMestre:[], recebem:[]};
const toast_ = () => ($('#toast') || {}).textContent || '';
const poe = async o => { localStorage.setItem('mesa-saque-demo', JSON.stringify(o)); ST.recarregar(); await w(300); };
const itemLi = nome => $$('.saq-itens li').find(l => l.querySelector('b') && l.querySelector('b').textContent === nome);
const fic = c => S.chars.find(x => x.id === c.id) || {};
const inv = (c, nome) => (fic(c).inventario || []).find(i => i.nome === nome);
const moe = c => ({...(fic(c).moedas || {})});
const salva = async (c, o) => { await store.saveCharacter({...JSON.parse(JSON.stringify(S.charsRaw.find(x => x.id === c.id) || c)), ...o}); await w(300); };
const divBt = () => ($('[data-saq="dividir"][data-b="b-geral"]') || {}).textContent || '';
const foraTxt = () => ($('.saq-fora') || {}).textContent || '';
const marcar = async v => { const cb = $('[data-saq-incl="b-geral"]'); if (cb && cb.checked !== v) cb.click(); await w(300); };
try {
if (!ST){ ok('0. módulo do saque carregado', false); return R; }

/* 0. o mestre tem um personagem no grupo (sem campanha = baú b-geral) */
const d0 = Object.assign(newDraft(), {nome:'Garreth (teste)', especie:'humano', talentoHumano:'Alerta', classe:'guerreiro', antecedente:'soldado', b2:'FOR', b1:'CON', classSkills:['acrobacia', 'percepcao'],
  extraSkill:'sobrevivencia', manual:{FOR:15, DES:13, CON:14, INT:8, SAB:12, CAR:10}, estilo:'Defesa', armadura:'malha', escudo:true, arma1:'espada_longa', arma2:'', ouro:10}, {metodo:'manual'});
/* ficha do mestre "faz parte do grupo" quando está visível para os jogadores (oculta = personagem secreto, fica fora: item 6d) */
const g0 = buildCharacter(d0, 'demo-mestre'); g0.visivel = true; await store.saveCharacter(g0); await w(400);
const G = S.chars.find(c => c.nome === 'Garreth (teste)'), PJ = elegiveis().filter(c => !isMasterId(c.ownerId));
ok('0. Garreth é ficha ativa do mestre, visível para os jogadores; dois personagens de jogador', !!G && isMasterId(G.ownerId) && elegiveis().some(c => c.id === G.id) && PJ.length === 2, G && G.ownerId);
await poe({'b-geral':{nome:'', moedas:{po:100}, itens:{i1:{nome:'Elmo velho', nota:'', qtd:1, de:'Posto pelo mestre', at:Date.now()}}, at:Date.now()}});

/* 1. tela do mestre */
entrarAba('fichas'); render(true); await w(400);
ok('1a. aviso na tela: "Garreth (teste) (personagem do mestre) não participa da divisão", desmarcado', /Garreth \(teste\) \(personagem do mestre\) não participa da divisão/.test(foraTxt()) && /Incluir nesta divisão/.test(foraTxt()) && $('[data-saq-incl="b-geral"]').checked === false, foraTxt());
ok('1b. o botão mostra por escrito quem recebe: "Dividir entre 2: …" sem o Garreth', /^Dividir entre 2: /.test(divBt()) && PJ.every(c => divBt().includes(c.nome)) && !divBt().includes('Garreth'), divBt());
{ const op = $$('[data-saq-para="b-geral"] option').map(o => o.textContent);
  ok('1c. "Entregar a" tem os jogadores e, no fim, "Garreth (teste) (personagem do mestre)"', op.length === 3 && op[2] === 'Garreth (teste) (personagem do mestre)' && PJ.every(c => op.includes(c.nome)), op.join(' | ')); }
ok('1d. dados: Garreth fora dos membros, nos do mestre; recebem 2', B().doMestre.join() === G.id && !B().membros.includes(G.id) && B().recebem.length === 2, JSON.stringify(B().recebem));

/* 2. marcar e desmarcar refaz a conta */
await marcar(true);
ok('2a. marcado: "Dividir entre 3: … e Garreth (teste)" e "entra nesta divisão"', /^Dividir entre 3: .* e Garreth \(teste\)$/.test(divBt().trim()) && /Garreth \(teste\) \(personagem do mestre\) entra nesta divisão/.test(foraTxt()) && $('[data-saq-incl="b-geral"]').checked && B().recebem.includes(G.id), divBt());
await marcar(false);
ok('2b. desmarcado: volta a "Dividir entre 2"', /^Dividir entre 2: /.test(divBt()) && !B().recebem.includes(G.id), divBt());
await marcar(true);

/* 3. dividir com o Garreth: 100 PO entre 3 = 33 cada, e a sobra (1 PO) é sorteada entre os 3 (pedido de 25/12) */
const m0 = [...PJ, G].map(moe);
await clica('[data-saq="dividir"]', 1500);
const m1 = [...PJ, G].map(moe), dif = m1.map((m, i) => (m.po || 0) - (m0[i].po || 0)), ganhou = [...PJ, G][dif.indexOf(34)];
ok('3a. cada um (Garreth também) recebeu 33 PO e um sorteado levou a sobra (34)', dif.filter(x => x === 33).length === 2 && dif.filter(x => x === 34).length === 1, JSON.stringify(dif));
ok('3b. o baú fica sem moedas e o aviso diz quem ganhou a sobra', bau().moedas.po === 0 && !!ganhou && toast_().includes('Cada um recebeu 33 PO. Sobra sorteada: ' + ganhou.nome + ' +1 PO.'), toast_());
ok('3c. a última divisão fica no baú, com o sorteio, e aparece na tela', bau().divisao && bau().divisao.n === 3 && bau().divisao.sorteio.length === 1 && bau().divisao.sorteio[0].charId === ganhou.id && /Última divisão .*33 PO para cada um de 3; sobra sorteada: .*\+1 PO/.test(($('.saq-ult') || {}).textContent || ''), ($('.saq-ult') || {}).textContent);
ok('3d. a marca vale só para aquela divisão', !ST.estado().incl['b-geral'] && B().recebem.length === 2, JSON.stringify(B().recebem));

/* 4. dividir sem marcar: o Garreth não recebe nem entra no sorteio */
await poe({...demo(), 'b-geral':{...bau(), moedas:{po:11}}}); render(true); await w(300);
ok('4a. com moedas de novo: o Garreth aparece desmarcado', $('[data-saq-incl="b-geral"]') && !$('[data-saq-incl="b-geral"]').checked && /não participa da divisão/.test(foraTxt()) && /^Dividir entre 2: /.test(divBt()), foraTxt());
const n0 = [...PJ, G].map(moe);
await clica('[data-saq="dividir"]', 1200);
const n1 = [...PJ, G].map(moe), dif2 = n1.map((m, i) => (m.po || 0) - (n0[i].po || 0));
ok('4b. sem marcar: 11 PO entre os 2 jogadores (5 cada, a sobra para um deles) e o Garreth fica igual', dif2[0] + dif2[1] === 11 && [5, 6].includes(dif2[0]) && dif2[2] === 0 && bau().moedas.po === 0, JSON.stringify(dif2));

/* 5. entregar um item ao Garreth */
{ const s = $('[data-saq-para="b-geral"]'); s.value = G.id; s.dispatchEvent(new Event('change', {bubbles:true})); }
await clica(itemLi('Elmo velho').querySelector('[data-saq="pegar"]'), 1000);
ok('5. "Entregar a" Garreth: o item vai para a ficha dele e o baú anota', !!inv(G, 'Elmo velho') && (Object.values(bau().itens).find(x => x.nome === 'Elmo velho').pego || {}).charId === G.id && /Entregue a Garreth \(teste\)/.test(toast_()), toast_());

/* 6. só os personagens do mestre que fazem parte do grupo */
await salva(PJ[0], {status:{tipo:'ativo', campanha:'Costa Sul'}});
await salva(G, {status:{tipo:'ativo', campanha:'Costa Sul'}});
ok('6a. Garreth na mesma campanha de um jogador: entra no baú desse grupo', B('b-costa-sul').membros.join() === PJ[0].id && B('b-costa-sul').doMestre.join() === G.id, JSON.stringify(B('b-costa-sul')));
await salva(G, {status:{tipo:'ativo', campanha:'Outra campanha'}});
ok('6b. em outra campanha: fica fora da lista desse grupo', B('b-costa-sul').doMestre.length === 0, JSON.stringify(B('b-costa-sul').doMestre));
await salva(G, {status:{tipo:'aposentado', campanha:''}});
ok('6c. ficha inativa do mestre: não aparece', B().doMestre.length === 0 && !$('.saq-fora'), JSON.stringify(B().doMestre));
await salva(G, {status:{tipo:'ativo', campanha:''}, visivel:false});
ok('6d. ficha do mestre oculta dos jogadores (personagem secreto): não aparece', B().doMestre.length === 0 && !$('.saq-fora') && !$$('[data-saq-para="b-geral"] option').some(o => /Garreth/.test(o.textContent)), JSON.stringify(B().doMestre));
await salva(G, {status:{tipo:'ativo', campanha:''}, visivel:true});
await salva(PJ[0], {status:{tipo:'ativo', campanha:''}});

/* 8. sorteio sem repetir, com o dado fixo (crypto sempre 0: a ordem embaralhada fica [PJ1, Garreth, PJ0]) */
const comDado = async (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return await fn(); } finally { crypto.getRandomValues = g0; } };
await poe({...demo(), 'b-geral':{...bau(), moedas:{po:5, pp:2}}}); render(true); await w(300); await marcar(true);
const s0 = [...PJ, G].map(moe);
await comDado(0, () => clica('[data-saq="dividir"]', 1500));
const s1 = [...PJ, G].map(moe), dpo = s1.map((m, i) => (m.po || 0) - (s0[i].po || 0)), dpp = s1.map((m, i) => (m.pp || 0) - (s0[i].pp || 0));
ok('8a. 5 PO e 2 PP entre 3: 1 PO para cada; a sobra (2 PO e 2 PP) vai para dois sorteados, um de cada tipo por pessoa', JSON.stringify(dpo) === '[1,2,2]' && JSON.stringify(dpp) === '[0,1,1]' && bau().moedas.po === 0 && bau().moedas.pp === 0, JSON.stringify([dpo, dpp]));
ok('8b. o aviso e a tela dizem quem ganhou', toast_().includes('Sobra sorteada: ' + PJ[1].nome + ' +1 PO · 1 PP; ' + G.nome + ' +1 PO · 1 PP.') && (($('.saq-ult') || {}).textContent || '').includes(G.nome + ' +1 PO · 1 PP'), toast_());
await poe({...demo(), 'b-geral':{...bau(), moedas:{po:2}}}); render(true); await w(300); await marcar(true);
const t0 = [...PJ, G].map(moe);
await comDado(0, () => clica('[data-saq="dividir"]', 1500));
const dt = [...PJ, G].map((c, i) => (moe(c).po || 0) - (t0[i].po || 0));
ok('8c. menos moedas que pessoas (2 PO entre 3): as 2 são sorteadas, em vez de travar a divisão', JSON.stringify(dt) === '[0,1,1]' && bau().moedas.po === 0 && /^Não deu uma moeda para cada um\. Sobra sorteada:/.test(toast_()) && /menos de uma moeda para cada um de 3/.test(($('.saq-ult') || {}).textContent || ''), JSON.stringify(dt) + ' ' + toast_());

/* 7. jogador não vê nada disso */
await poe({...demo(), 'b-geral':{...bau(), moedas:{po:9}, itens:{...bau().itens, i2:{nome:'Corda', nota:'', qtd:1, de:'Posto pelo mestre', at:Date.now()}}}});
await verComo('Jogador'); entrarAba('grupo'); render(true); await w(400);
{ const op = $$('[data-saq-para="b-geral"] option').map(o => o.textContent), t = ($('.saq') || {}).textContent || '';
  ok('7. jogador: sem o aviso, sem "Incluir", sem o Garreth em "Pegar para"', !!$('.saq') && !$('.saq-fora') && !/personagem do mestre|Incluir nesta divisão/.test(t) && !op.some(x => /Garreth/.test(x)) && op.length === 2, op.join(' | '));
  ok('7b. jogador vê a última divisão com quem ganhou a sobra, e que a sobra é sorteada', /Última divisão .*sobra sorteada: /.test(($('.saq-ult') || {}).textContent || '') && /O mestre divide as moedas; a sobra é sorteada/.test(t), ($('.saq-ult') || {}).textContent); }
await verComo('Mestre');
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
