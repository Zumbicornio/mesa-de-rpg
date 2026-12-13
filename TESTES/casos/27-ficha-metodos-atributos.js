/* Ficha guiada — Fase 4: métodos de atributos do modo sozinho (compra de pontos, rolagem 4d6 no app travada até o mestre liberar, digitar só o mestre). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const abrirCriar = async () => { S.aba = S.isMaster ? 'fichas' : 'minha'; S.tab = 'criar'; render(true); await w(150); };
const clicar = async sel => { const b = $q(sel); if (!b) return false; b.click(); await w(150); return true; };
const mudar = async (f, v) => { const el = $q(`form[data-form="criar"] [data-f="${f}"]`); if (!el) return false; el.value = v; el.dispatchEvent(new Event('change', {bubbles:true})); await w(120); return true; };
const erros = () => draftCompute(S.draft).errors;
const completar = d => { const r = draftCompute(d), abs = r.bgAbs.filter(Boolean); if (d.especie === 'humano' && !d.talentoHumano) d.talentoHumano = 'Alerta'; d.bonusModo = '2-1'; d.b2 = abs[0]; d.b1 = abs[1];
  d.classSkills = r.cls.skills.filter(s => !r.bgSkills.includes(s)).slice(0, r.cls.n); d.extraSkill = d.extraSkill || 'percepcao'; d.estilo = d.estilo || 'Defesa'; d.nome = d.nome || 'Teste Rolagem'; };

await verComo('Jogador');
const eu = S.myId;
novoRascunho(); await abrirCriar(); await clicar('.guia-modal [data-m="sozinho"]');

/* 1. compra de pontos: custo oficial, trava em 27, valores de 8 a 15 */
await mudar('metodo', 'compra');
for (const a of ['FOR', 'DES', 'CON']) for (let i = 0; i < 7; i++) await clicar(`[data-act="pb"][data-ab="${a}"][data-d="1"]`);
ok('1a. custo oficial: três atributos em 15 gastam 27 pontos', draftCompute(S.draft).spent === 27 && S.draft.compra.FOR === 15 && /27\/27/.test($q('form[data-form="criar"]').textContent));
ok('1b. com 27 gastos, nenhum "+" fica disponível', $$('[data-act="pb"][data-d="1"]').every(b => b.disabled));
const antes = S.draft.compra.INT; $q('[data-act="pb"][data-ab="INT"][data-d="1"]').click(); await w(80);
ok('1c. não dá para passar de 27', S.draft.compra.INT === antes && draftCompute(S.draft).spent === 27);
await clicar('[data-act="pb"][data-ab="FOR"][data-d="-1"]'); await clicar('[data-act="pb"][data-ab="FOR"][data-d="-1"]');
ok('1d. tirar pontos libera o "+" de novo (15 → 13 devolve 4 pontos)', draftCompute(S.draft).spent === 23 && !$q('[data-act="pb"][data-ab="INT"][data-d="1"]').disabled);
const PB = {8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9};
ok('1e. tabela de custo igual à oficial', Object.entries(PB).every(([v, c]) => PB_COST[v] === c));
S.draft.compra.INT = 16; ok('1f. valor acima de 15 é recusado', erros().some(e => /de 8 a 15/.test(e)));
S.draft.compra.INT = 7; ok('1g. valor abaixo de 8 é recusado', erros().some(e => /de 8 a 15/.test(e)));
S.draft.compra.INT = 8; S.draft.compra = {FOR:15, DES:15, CON:15, INT:9, SAB:8, CAR:8};
ok('1h. 28 pontos é recusado e bloqueia o envio', erros().some(e => /28\/27/.test(e)));
S.draft.compra = {FOR:8, DES:8, CON:8, INT:8, SAB:8, CAR:8};

/* 2. digitar valores: só o mestre */
ok('2a. o jogador não tem a opção de digitar valores', !$$('form [data-f="metodo"] option').some(o => o.value === 'manual') && $$('form [data-f="metodo"] option').some(o => o.value === 'rolagem'));
S.draft.metodo = 'manual'; ok('2b. rascunho antigo com valores digitados é recusado para o jogador', erros().some(e => /só para o mestre/.test(e)));
S.draft.metodo = 'compra';

/* 3. rolagem 4d6 no app */
await mudar('metodo', 'rolagem');
const n0 = S.rolls.filter(r => r.tipo === 'atributos').length;
await clicar('[data-act="atr-rolar"]'); await w(200);
const conj = S.draft.rolagem, vals = conj ? conj.vals : [];
ok('3a. gera 6 resultados de 4d6 descartando o menor', vals.length === 6 && vals.every(v => v.d.length === 4 && v.d.every(x => x >= 1 && x <= 6) && v.t === v.d.reduce((a, x) => a + x, 0) - Math.min(...v.d)), JSON.stringify(vals.map(v => v.t)));
const hs = S.rolls.filter(r => r.tipo === 'atributos' && r.atrConj === (conj || {}).id);
ok('3b. cada resultado entra no histórico com os dados, data e hora', hs.length === 6 && S.rolls.filter(r => r.tipo === 'atributos').length === n0 + 6 && hs.every(r => r.at && /4d6 \[.*descartado.*\] = \d+/.test(r.texto) && r.atrDados.length === 4));
ok('3c. a linha do histórico mostra os dados e a hora', /4d6 \[/.test(rolLinha(hs[0], true)) && /\d{2}:\d{2}/.test(rolLinha(hs[0], true)));
ok('3d. a rolagem fica guardada no estado do jogador', rolAtrDe(eu).hist.length === 1 && rolAtrDe(eu).hist[0].status === 'livre' && rolAtrDe(eu).hist[0].id === conj.id);

/* 4. não dá para rolar de novo sem o mestre */
ok('4a. o botão de rolar some e aparece o aviso', !$q('[data-act="atr-rolar"]') && /peça ao mestre para liberar/.test($q('form[data-form="criar"]').textContent));
await rolAtrRolar(); await w(150);
ok('4b. tentar rolar de novo é recusado', S.draft.rolagem.id === conj.id && rolAtrDe(eu).hist.length === 1 && /já rolou/.test($q('#toast').textContent));
novoRascunho(); await abrirCriar(); await clicar('.guia-modal [data-m="sozinho"]'); await mudar('metodo', 'rolagem');
ok('4c. limpar o formulário não dá direito a outra rolagem: volta a mesma', S.draft.rolagem && S.draft.rolagem.id === conj.id && !$q('[data-act="atr-rolar"]'));

/* 5. distribuir os resultados, um por atributo */
for (const [i, a] of ['FOR','DES','CON','INT','SAB','CAR'].entries()) await mudar('rolados.' + a, String(i));
const r5 = draftCompute(S.draft);
ok('5a. cada atributo recebe um resultado', ['FOR','DES','CON','INT','SAB','CAR'].every((a, i) => r5.final[a] - (r5.bonus[a] || 0) === vals[i].t) && !r5.errors.some(e => /resultado/.test(e)));
ok('5b. um resultado já usado fica indisponível nos outros atributos', $$('form [data-f="rolados.DES"] option').find(o => o.value === '0').disabled);
S.draft.rolados.DES = '0'; ok('5c. usar o mesmo resultado duas vezes é recusado', erros().some(e => /uma única vez/.test(e))); S.draft.rolados.DES = '1';

/* 6. o mestre libera mais uma rolagem; as duas ficam no histórico */
await verComo('Mestre'); await rolAtrLiberar(eu); await w(150);
ok('6a. o mestre libera', rolAtrDe(eu).liberadas === 1);
await verComo('Jogador'); await abrirCriar();
ok('6b. o jogador vê que pode rolar de novo', !!$q('[data-act="atr-rolar"]:not([disabled])') && /liberou uma nova rolagem/.test($q('form[data-form="criar"]').textContent));
await clicar('[data-act="atr-rolar"]'); await w(200);
const conj2 = S.draft.rolagem;
ok('6c. a nova rolagem substitui a anterior e gasta a liberação', conj2.id !== conj.id && rolAtrDe(eu).liberadas === 0 && rolAtrDe(eu).hist.find(x => x.id === conj.id).status === 'trocada' && rolAtrDe(eu).hist.find(x => x.id === conj2.id).status === 'livre');
ok('6d. as duas rolagens ficam no histórico', S.rolls.filter(r => r.atrConj === conj.id).length === 6 && S.rolls.filter(r => r.atrConj === conj2.id).length === 6);
await rolAtrRolar(); ok('6e. depois disso, trava de novo', S.draft.rolagem.id === conj2.id);

/* 7. o método fica salvo na ficha e no pedido */
['FOR','DES','CON','INT','SAB','CAR'].forEach((a, i) => { S.draft.rolados[a] = String(i); }); completar(S.draft);
ok('7a. ficha com atributos rolados é válida', !erros().length, erros().join('; '));
ok('7b. a ficha guarda o método', buildCharacter(S.draft, eu).criacao.metodo === 'rolagem');
render(true); await w(100); $q('form[data-form="criar"]').requestSubmit(); await w(500);
const req = myRequests().find(r => r.type === 'criar' && r.charNome === 'Teste Rolagem');
ok('7c. o pedido de aprovação leva o método e os dados rolados', req && req.payload.metodo === 'rolagem' && req.payload.rolagem.id === conj2.id && req.payload.rolagem.vals.length === 6);
ok('7d. o conjunto enviado fica marcado como usado', rolAtrDe(eu).hist.find(x => x.id === conj2.id).status === 'usada');
await abrirCriar(); await clicar('.guia-modal [data-m="sozinho"]'); await mudar('metodo', 'rolagem');
ok('7e. um personagem novo pode rolar a sua própria vez', !S.draft.rolagem && !!$q('[data-act="atr-rolar"]:not([disabled])'));
novoRascunho();

/* 8. o mestre ainda pode digitar valores rolados fora do app */
await verComo('Mestre'); novoRascunho(); await abrirCriar(); await clicar('.guia-modal [data-m="sozinho"]');
ok('8. o mestre tem as quatro opções', ['padrao','compra','rolagem','manual'].every(v => $$('form [data-f="metodo"] option').some(o => o.value === v)));
novoRascunho();
return R;
