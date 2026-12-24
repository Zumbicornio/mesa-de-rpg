/* Tabelas roláveis do mestre (spec DOCUMENTOS/concorrentes-lote2.md, item 5): mini aba Tabelas da aba Mestre; prontas do QG + as do mestre;
   rolar às claras (histórico de todos) ou em segredo (rolagem oculta); "NdM" no texto é rolado junto. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clica = async (s, ms = 250) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const TB = TAB.teste, digita = async (sel, v) => { const e = $(sel); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); await w(120); };
const verComo = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(500); };
try {
if (!TB){ ok('0. módulo das tabelas carregado', false); return R; }

/* 1. aba e prontas */
entrarAba('inicio'); render(true); await w(300);
ok('1a. Início › Na mesa tem o atalho Tabelas', !!$('.ini-ferr [data-act="aba"][data-aba="tabelas"]'));
await clica('.ini-ferr [data-act="aba"][data-aba="tabelas"]', 400);
ok('1b. abre a mini aba Tabelas dentro da aba Mestre', S.aba === 'tabelas' && !!$('.sub-mestre button.on[data-aba="tabelas"]') && /Tabelas/.test(($('.tb h2') || {}).textContent || ''));
const L0 = TB.lista();
ok('1c. o QG traz tabelas prontas (rumores, nomes, clima…)', L0.length >= 8 && L0.every(t => t.pronta) && L0.some(t => t.id === 'p-rumores' && t.dado === 12 && t.n === 12), L0.map(t => t.nome + ' d' + t.dado).join(', '));
ok('1d. tabela com faixas: Tesouro miúdo é d100', (L0.find(t => t.id === 'p-tesouro-miudo') || {}).dado === 100);

/* 2. rolar às claras */
await clica('[data-act="tb-sel"][data-id="p-clima"]');
const n0 = S.rolls.length;
await clica('[data-act="tb-rolar"][data-id="p-clima"]', 400);
const r1 = S.rolls[0];
ok('2a. rolar: entra no histórico de rolagens com o resultado', S.rolls.length === n0 + 1 && r1.tipo === 'tabela' && r1.rot === 'Clima do dia' && r1.formula === 'd8' && r1.total >= 1 && r1.total <= 8 && r1.texto.length > 5 && !r1.oculta, JSON.stringify({t:r1.total, x:r1.texto}));
ok('2b. o resultado aparece em destaque e a linha sorteada fica marcada', !!$('#tb-res') && $('#tb-res').textContent.includes(r1.texto) && $$('.tb-linhas li.on').length === 1);
ok('2c. linha do histórico: nome da tabela, dado e texto', rolLinha(r1, true).includes('Clima do dia') && rolLinha(r1, true).includes('d8') && rolLinha(r1, true).includes(h(r1.texto).slice(0, 10)));

/* 3. em segredo */
await clica('[data-act="tb-oculta"]', 250);
ok('3a. "Rolar em segredo" marcado: o botão avisa', /em segredo/.test(($('[data-act="tb-rolar"]') || {}).textContent || ''));
await clica('[data-act="tb-rolar"]', 400);
const r2 = S.rolls[0];
ok('3b. rolagem em segredo: oculta, e a cópia dos jogadores não leva o texto', r2.tipo === 'tabela' && r2.oculta === true && !('texto' in rolPub(r2)) && !('total' in rolPub(r2)));
await clica('[data-act="tb-oculta"]', 250);

/* 4. dados no texto */
const dt = TB.dadosNoTexto('1d4 + 1 lobos e 2d6 moedas; d8 corvos');
ok('4. "NdM" no texto é rolado junto', /^1d4 \+ 1 \((\d+)\) lobos e 2d6 \((\d+)\) moedas; d8 \((\d+)\) corvos$/.test(dt) && (() => { const m = /1 \((\d+)\).*2d6 \((\d+)\).*d8 \((\d+)\)/.exec(dt); return +m[1] >= 2 && +m[1] <= 5 && +m[2] >= 2 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 8; })(), dt);

/* 5. ler o texto colado */
ok('5a. sem números: cada linha é um resultado (d3)', TB.ler('a\nb\nc').dado === 3);
const f = TB.ler('1-3: Mercador\n4–5 Lobos\n6. Nada');
ok('5b. com faixas: d6, faixas certas', f.dado === 6 && f.linhas[0].de === 1 && f.linhas[0].ate === 3 && f.linhas[1].txt === 'Lobos' && f.linhas[2].de === 6, JSON.stringify(f));
ok('5c. faixa faltando ou repetida dá aviso', /Faltam os números 4/.test(TB.ler('1-3: a\n5-6: b').erro || '') && /mais de uma linha: 3/.test(TB.ler('1-3: a\n3-6: b').erro || ''));
ok('5d. misturar linhas com e sem número dá aviso', /todas as linhas ou em nenhuma/.test(TB.ler('1: a\nb').erro || ''));
ok('5e. d100 com "00"', TB.ler('01-50: a\n51-00: b').dado === 100);

/* 6. nova tabela do mestre */
await clica('[data-act="tb-nova"]', 300);
await digita('#tb-nome', 'Rumores do porto');
await digita('#tb-txt', '1-2: O capitão bebe demais\n3: Um navio sem tripulação no cais\n4: 1d6 marinheiros procuram briga');
ok('6a. editor: prévia mostra o dado (d4) sem redesenhar', /d4/.test($('#tb-prev').textContent) && !$('[data-act="tb-salvar"]').disabled);
await clica('[data-act="tb-salvar"]', 400);
const meu = TB.lista().find(t => t.nome === 'Rumores do porto');
const demo = JSON.parse(localStorage.getItem('mesa-tabelas-demo') || '{}');
ok('6b. salva (demonstração: localStorage) e abre a tabela nova, no topo da lista', !!meu && !meu.pronta && meu.dado === 4 && !!demo[meu.id] && TB.lista()[0].id === meu.id && $('.tb-item.on b').textContent === 'Rumores do porto');
await clica(`[data-act="tb-rolar"][data-id="${meu.id}"]`, 400);
ok('6c. rolar a tabela nova', S.rolls[0].rot === 'Rumores do porto' && S.rolls[0].formula === 'd4');
await clica(`[data-act="tb-editar"][data-id="${meu.id}"]`, 300);
ok('6d. editar mostra o texto com as faixas', /1–2: O capitão/.test($('#tb-txt').value) && /^3: Um navio/m.test($('#tb-txt').value));
await clica('[data-act="tb-cancelar"]', 250);
await clica(`[data-act="tb-apagar"][data-id="${meu.id}"]`, 250);
ok('6e. apagar pede confirmação', !!$(`[data-act="tb-apagar"][data-ok="1"]`));
await clica(`[data-act="tb-apagar"][data-ok="1"]`, 400);
ok('6f. apagada', !TB.lista().some(t => t.nome === 'Rumores do porto'));

/* 7. prontas: copiar e esconder */
await clica('[data-act="tb-sel"][data-id="p-nomes"]');
await clica('[data-act="tb-copiar"][data-id="p-nomes"]', 300);
ok('7a. "Copiar para editar" abre o editor com as linhas da pronta', $('#tb-nome').value === 'Nomes de pessoas' && $('#tb-txt').value.split('\n').length === 20);
await clica('[data-act="tb-cancelar"]', 250);
await clica('[data-act="tb-esconder"][data-id="p-nomes"]', 300);
ok('7b. esconder uma pronta tira da lista e mostra "escondidas (1)"', !TB.lista().some(t => t.id === 'p-nomes') && /escondidas \(1\)/.test(($('[data-act="tb-mostrar-ocultas"]') || {}).textContent || ''));
await clica('[data-act="tb-mostrar-ocultas"]', 250);
await clica('[data-act="tb-voltar"][data-id="p-nomes"]', 300);
ok('7c. "Voltar à lista" traz de volta', TB.lista().some(t => t.id === 'p-nomes'));

/* 8. jogador não tem a aba */
await verComo('Jogador');
ok('8. jogador: sem a aba Tabelas', !abas().some(x => x[0] === 'tabelas'));
await verComo('Mestre');
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
