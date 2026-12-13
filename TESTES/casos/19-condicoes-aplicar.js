/* Condições e efeitos — Fase 2: o mestre aplica e remove (ficha, fila de iniciativa), jogador só vê; eventos no diário. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const evs = () => { const s = DIARIO.sessaoAtiva(); return s ? DIARIO.eventosDe(s.id) : []; };

await verComo('Mestre');
const PJ = S.chars.filter(c => c.ownerId === 'demo-jogador');
const todosPj = S.chars.slice(0, 2);
if (todosPj.length < 2){ R['fichas de exemplo'] = 'FALHA · precisa de 2 fichas, há ' + todosPj.length; return R; }
const [a, b] = todosPj, mid = 'm-teste-cond';
const barra = () => cmbBarra({id:mid}, []);

/* combate: 3 personagens + 3 goblins em grupo + 1 ogro */
cmbIniciar(mid, todosPj.map(x => ({charId:x.id, nome:x.nome, bonus:0})), [{nome:'Goblin', bonus:2, qtd:3}, {nome:'Ogro', bonus:-1}], {});
await w(300);
const gob = cmbDoc(mid).mons.find(m => m.nome === 'Goblin'), ogro = cmbDoc(mid).mons.find(m => m.nome === 'Ogro');

/* 1. mestre aplica Envenenado num jogador pela janela (botão da fila) e o ícone aparece no chip */
document.getElementById('app').insertAdjacentHTML('beforeend', `<button id="t-abrir" data-efa="abrir" data-mid="${mid}" data-foco="${a.id}">x</button>`);
document.getElementById('t-abrir').click(); await w(300);
const modal = document.querySelector('.ef-modal');
ok('1a. a janela de aplicar abre com o alvo marcado', !!modal && [...modal.querySelectorAll('[data-ef-alvo]')].filter(x => x.checked).length === 1);
document.querySelector('[data-efa="aplicar"]').click(); await w(400);
ok('1b. Envenenado aplicado no personagem', EF.doAlvo('pj', a.id).some(e => e.k === 'envenenado'));
ok('1c. o ícone aparece no chip da fila', /cmb-efs[^]*🤢/.test(barra()));
ok('1d. e no quadro de condições da ficha', condBox(a).includes('Envenenado'));
const evA = evs().find(e => e.tipo === 'condicao_aplicada' && e.dados.k === 'envenenado' && e.charId === a.id);
ok('1e. aplicação gera evento condicao_aplicada', !!evA, evA && evA.texto);

/* 2. Bênção em 3 alvos (2 personagens + o Ogro), com origem e concentração */
const alvosPj = [a, b].map(x => ({tipo:'pj', id:x.id, nome:x.nome}));
const alvoOgro = MESA_API.efResolver({tipo:'mon', id:ogro.id, nome:'Ogro', mid, cmb:ogro.id, qtd:1});
const alvos3 = [...alvosPj, alvoOgro];
const rb = EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', lembrete:'+1d4 em ataques e resistências', origem:{id:'pj:' + b.id, nome:b.nome}, conc:{charId:b.id, nome:b.nome}, dur:{tipo:'rodadas', n:10}}, alvos3);
await w(200);
const ben = Object.values(EF._U.mest).filter(e => e.nome === 'Bênção');
ok('2. Bênção em 3 alvos cria 3 efeitos ligados à mesma origem', ben.length === 3 && new Set(ben.map(e => e.grupo)).size === 1 && ben[0].grupo && ben.every(e => e.origem.id === 'pj:' + b.id && e.conc.charId === b.id), rb.erro || '');

/* 3. condição escondida num monstro do grupo: separa ele dos demais na fila */
const alvoG = MESA_API.efResolver({tipo:'mon', id:gob.id, nome:'Goblin', mid, cmb:gob.id, qtd:3}, 'n:2');
EF.aplicar({tipo:'condicao', k:'amedrontado', visivel:false}, [alvoG]); await w(300);
const monsDepois = cmbDoc(mid).mons;
const g2 = monsDepois.find(m => m.nome === 'Goblin 2'), g = monsDepois.find(m => m.id === gob.id);
ok('3a. o goblin afetado sai do grupo (Goblin ×2 + Goblin 2)', g2 && g2.qtd === 1 && g.qtd === 2 && g2.total === g.total, JSON.stringify(monsDepois.map(m => m.nome + '×' + m.qtd)));
ok('3b. o par separado não vira aviso de empate', !cmbOrdem(cmbDoc(mid), mid).emp.some(([x, y]) => [x.id, y.id].includes(g2.id) && [x.id, y.id].includes(g.id)));
ok('3c. o mestre vê a condição escondida no monstro', EF.doAlvo('mon', g2.id).some(e => e.k === 'amedrontado') && /😱/.test(barra()));
EF.aplicar({tipo:'condicao', k:'caido', visivel:true}, [alvoOgro]); await w(200);

/* 4. Exaustão duas vezes = nível 2 */
EF.aplicar({tipo:'condicao', k:'exaustao'}, [alvosPj[0]]); EF.aplicar({tipo:'condicao', k:'exaustao'}, [alvosPj[0]]); await w(200);
const exs = EF.doAlvo('pj', a.id).filter(e => e.k === 'exaustao');
ok('4. Exaustão aplicada duas vezes vira nível 2 (um efeito só)', exs.length === 1 && exs[0].nivel === 2, JSON.stringify(exs.map(e => e.nivel)));

/* 5. Inconsciente mostra Incapacitado e Caído */
EF.aplicar({tipo:'condicao', k:'inconsciente'}, [alvosPj[0]]); await w(300); /* em a: b mantém a Bênção e Incapacitado encerraria a concentração (Fase 4) */
const box = condBox(a);
ok('5. Inconsciente mostra também Incapacitado e Caído', /Inconsciente/.test(box) && /Incapacitado/.test(box) && /Caído/.test(box) && condDe(a).l.includes('caido'));

/* 6. jogador: só vê; tentativa de aplicar é recusada; não vê o escondido do monstro */
await verComo('Jogador');
const recusa = EF.aplicar({tipo:'condicao', k:'cego'}, [alvosPj[0]]);
ok('6a. jogador que tenta aplicar é recusado', !!recusa.erro && !EF.doAlvo('pj', a.id).some(e => e.k === 'cego'), recusa.erro);
ok('6b. jogador não tem botões de aplicar', !/data-efa="abrir"/.test(barra()) && !/data-efa="abrir"/.test(condBox(PJ[0] || a)));
ok('6c. condição escondida do monstro não aparece ao jogador', !EF.lista().some(e => e.k === 'amedrontado') && !/😱/.test(barra()));
ok('6d. condição visível do monstro aparece ao jogador', EF.lista().some(e => e.k === 'caido' && e.alvo.tipo === 'mon'));
const meu = PJ.find(x => [a.id, b.id].includes(x.id));
ok('6e. jogador vê os efeitos do próprio personagem', !meu || EF.doAlvo('pj', meu.id).length > 0);
await verComo('Mestre');

/* 7. remover um, e remover tudo de uma origem; eventos de remoção */
const env = EF.doAlvo('pj', a.id).find(e => e.k === 'envenenado');
EF.remover(env.id); await w(300);
ok('7a. remover tira o efeito', !EF.doAlvo('pj', a.id).some(e => e.k === 'envenenado'));
ok('7b. remoção gera evento condicao_removida', evs().some(e => e.tipo === 'condicao_removida' && e.dados.efeito === env.id));
const ro = EF.removerOrigem('pj:' + b.id); await w(300);
ok('7c. remover tudo da origem tira a Bênção dos 3 alvos', ro.n === 3 && !Object.values(EF._U.mest).some(e => e.nome === 'Bênção'));

/* 8. condições antigas (e.cond) viram efeitos quando o mestre abre a Mesa */
await changeEstado(a, e => { e.cond = {...(e.cond || {}), surdo:true}; }); await w(200);
efMigrou = false; efMigrar(); await w(400);
ok('8. condição antiga vira efeito e sai do jeito antigo', EF.doAlvo('pj', a.id).some(e => e.k === 'surdo') && !(est(a).cond || {}).surdo);

cmbMexer(mid, d => { d.ativo = false; });
return R;
