/* Condições e efeitos — Fase 1: catálogo das 15 condições da 5ª edição e modelo EfeitoAtivo (mesa-efeitos.js). */
const R = {};
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const E = window.MESA_EFEITOS;
if (!E){ R['módulo carregado'] = 'FALHA · window.MESA_EFEITOS não existe'; return R; }

/* catálogo */
const nomes = ['Agarrado','Amedrontado','Atordoado','Caído','Cego','Enfeitiçado','Envenenado','Exaustão','Impedido','Incapacitado','Inconsciente','Invisível','Paralisado','Petrificado','Surdo'];
const of = E.CATALOGO.filter(x => !x.casa);
ok('15 condições oficiais no catálogo', of.length === 15 && nomes.every(n => of.some(x => x.nome === n)), of.map(x => x.nome).join(', '));
const falta = of.filter(x => !x.nome || !x.ico || !(x.txt || '').trim() || !(x.lembrete || '').trim()).map(x => x.k);
ok('cada condição tem nome, ícone, descrição e lembrete', !falta.length, falta.join(', '));
ok('ataques contra a condição guardados (futuro)', E.COND.paralisado.contra.includes('crítico') && E.COND.invisivel.contra === 'Desvantagem' && 'contra' in E.COND.surdo);
ok('Sem cura continua como extra só do mestre', E.COND.semcura && E.COND.semcura.mestre && E.COND.semcura.casa);
ok('nome "Impedido" (não "Contido")', !!E.COND.impedido && !E.CATALOGO.some(x => /contido/i.test(x.nome)));
ok('atribuição do SRD 5.2.1 com a licença CC BY 4.0', /SRD 5\.2\.1/.test(E.ATRIBUICAO) && /Creative Commons Attribution 4\.0/.test(E.ATRIBUICAO));

/* condições incluídas */
const inc = k => E.incluidas(k).sort().join(',');
ok('Inconsciente inclui Incapacitado e Caído', inc('inconsciente') === 'caido,incapacitado', inc('inconsciente'));
ok('Atordoado, Paralisado e Petrificado incluem Incapacitado', ['atordoado','paralisado','petrificado'].every(k => inc(k) === 'incapacitado'));
ok('Envenenado não inclui nada', inc('envenenado') === '');

/* modelo EfeitoAtivo */
const alvo = {tipo:'pj', id:'c1', nome:'Lia'};
const c = E.novoEfeito({alvo, tipo:'condicao', k:'envenenado', visivel:true});
ok('condição do catálogo vira EfeitoAtivo', c.ef && c.ef.nome === 'Envenenado' && c.ef.ico === '🤢' && c.ef.tipo === 'condicao' && c.ef.dur.tipo === 'indefinida' && E.ativo(c.ef), c.erro || '');
const l = E.novoEfeito({alvo, tipo:'efeito', nome:'Bênção', lembrete:'+1d4 em ataques e resistências', origem:{id:'c2', nome:'Clérigo'}, conc:{charId:'c2', nome:'Clérigo'}, grupo:'g1', dur:{tipo:'rodadas', n:10, ref:{id:'pj:c2', nome:'Clérigo'}}});
ok('efeito livre com nome e lembrete próprios', l.ef && l.ef.nome === 'Bênção' && l.ef.lembrete === '+1d4 em ataques e resistências' && l.ef.conc.charId === 'c2' && l.ef.dur.n === 10, l.erro || '');
ok('efeito livre sem nome é recusado', !!E.novoEfeito({alvo, tipo:'efeito', nome:'  '}).erro);
ok('condição fora do catálogo é recusada', !!E.novoEfeito({alvo, tipo:'condicao', k:'contido'}).erro);
ok('sem alvo é recusado', !!E.novoEfeito({tipo:'condicao', k:'cego'}).erro);

/* Exaustão 1 a 6 */
const ex = n => E.novoEfeito({alvo, tipo:'condicao', k:'exaustao', nivel:n});
ok('Exaustão aceita níveis 1 a 6', [1,2,3,4,5,6].every(n => ex(n).ef && ex(n).ef.nivel === n));
ok('Exaustão recusa 0, 7, 2.5 e texto', [0, 7, 2.5, 'x', -1].every(n => !!ex(n).erro));
ok('Exaustão sem nível começa no 1', ex(undefined).ef && ex(undefined).ef.nivel === 1);
const e1 = ex(1).ef, e2 = E.nivelExaustao(e1, 2);
ok('subir a Exaustão muda o nível do mesmo efeito', e2.ef && e2.ef.nivel === 2 && e2.ef.id === e1.id);
ok('nível 7 recusado ao subir', !!E.nivelExaustao(e2.ef, 7).erro);

/* durações */
ok('duração em rodadas exige número', !!E.normDur({tipo:'rodadas'}).erro && E.normDur({tipo:'rodadas', n:'3'}).dur.n === 3);
ok('até resistência guarda atributo e CD', E.normDur({tipo:'ate_resistencia', atr:'SAB', cd:13}).dur.cd === 13 && !!E.normDur({tipo:'ate_resistencia', atr:'XYZ', cd:13}).erro);
ok('encerrar marca fim e motivo', (() => { const f = E.encerrar(c.ef, 'mestre removeu'); return !E.ativo(f) && f.fimMotivo === 'mestre removeu'; })());

/* a Mesa usa o catálogo do módulo (tela de condições igual à de antes) */
ok('mesa.html lê o catálogo do módulo', CONDICOES.length === 15 && !CONDICOES.some(x => x.k === 'exaustao') && COND.envenenado === E.COND.envenenado && EXAUST_TXT === E.COND.exaustao.txt);
return R;
