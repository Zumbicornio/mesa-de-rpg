/* Fúria do Bárbaro (tela: 390x844): o jogador entra sem aprovação e a Mesa aplica dano, vantagem em Força e resistência; bloqueia magia; pergunta no fim do turno; encerra sozinha. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const verComo = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const P = o => JSON.parse(JSON.stringify(o));
S.aprov = 'imediata'; S.rolModo = '';
await verComo('Jogador');
const id = S.chars.find(c => c.ownerId === S.myId).id, outro = S.chars.find(c => c.ownerId !== S.myId) || S.chars.find(c => c.id !== id);
const a = () => S.chars.find(c => c.id === id), fu = () => est(a()).furia || {}, mid = 'm-furia';
const muda = async o => { await store.saveCharacter({...P(a()), ...o}); await w(150); };
const k = 'machado_grande', W = WEAPONS[k];
const machado = {id:'w1', nome:'Machado grande', base:k, dado:'1d12', dano:'cortante', props:(W && W.props) || ['pesada', 'duas mãos'], dist:false, cat:'m', bonus:0, alc:0};
const adaga = {id:'w2', nome:'Adaga', base:'adaga', dado:'1d4', dano:'perfurante', props:['acuidade', 'leve', 'arremesso'], dist:false, cat:'s', bonus:0};
await muda({classe:'barbaro', nivel:5, subclasse:'', especie:'humano', linhagem:'', armadura:'nenhuma', inventario:[], talentos:[], magias:[{nome:'Luz', circ:0, extra:true}], armas:[machado], atributos:{FOR:16, DES:12, CON:14, INT:10, SAB:10, CAR:8}});
const zera = async () => { await changeEstado(a(), e => { e.dano = 0; e.temp = 0; e.recursos = {furia:0}; e.furia = {on:false}; e.furiaImp = 0; e.turnoBonus = {ch:'', n:0, o:''}; }); await w(150); };
const abre = async () => { abrirFicha(id); await w(250); };
const parte = async k => { const b = $(`.cel-pe [data-fcel="${k}"]`); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); await w(150); }; /* celular: cada parte da ficha tem o seu botão (caso 162) */
const app = () => $('#app').textContent.replace(/\s+/g, ' ');
await zera(); await abre();
await parte('atacar'); const t1 = app(); await parte('magias');
ok('1. fora da Fúria: 1d12+3, sem vantagem, magia liberada', /1d12\+3 cortante/.test(t1) && rolAlvo(a(), {k:'atr:FOR'}).fm.length === 0 && !$('.conj-b').disabled);
await parte(''); const bt = $('[data-act="furia-entrar"]');
ok('2. botão "Entrar em Fúria" na linha do recurso, ligado', !!bt && !bt.disabled);
bt.click(); await w(400);
ok('3. entra na hora, gasta 1 uso, sem pedido ao mestre', fu().on === true && est(a()).recursos.furia === 1 && !Object.values((S.reqDocs[S.myId] || {}).items || {}).some(i => i.status === 'pendente' && i.charId === id));
await parte('atacar'); ok('4. o ataque mostra 1d12+3+2 cortante', /1d12\+3\+2 cortante/.test(app()), (app().match(/1d12[^ ]* cortante/) || [])[0]);
await parte(''); ok('5. chip 😡 na ficha e no grupo (token, Início)', $$('.ef-chip').some(x => /Fúria/.test(x.textContent)) && infoGrupo(a(), false).cond.some(x => x.ico === '😡'));
const atk = rolExec(a(), {atk:'w1'}), soma = atk.extra.match(/\[(.*?)\]/)[1].split(', ').reduce((s, x) => s + +x, 0);
ok('6. dano soma 5 de verdade (o crítico não dobra o bônus)', atk.danoN === soma + 5 && atk.furia === '+2 dano', atk.extra);
let crit = null; for (let i = 0; i < 400 && !crit; i++){ const r = rolExec(a(), {atk:'w1'}, {quieto:true}); if (r.nat === 20) crit = r; }
ok('7. crítico: dados em dobro, +5 uma vez', !!crit && crit.danoN === crit.extra.match(/\[(.*?)\]/)[1].split(', ').reduce((s, x) => s + +x, 0) + 5 && crit.extra.match(/\[(.*?)\]/)[1].split(', ').length === 2, crit && crit.extra);
S.rolEsc = null; rolPedir(a(), {k:'per:atletismo'}); await w(200);
const r8 = S.rolls[0];
ok('8. Atletismo rola com vantagem sozinho, sem janela, e o histórico diz por quê', !$('.rol-esc') && r8.modo === 'vant' && r8.dados.length === 2 && /😡 Fúria: vantagem \(FOR\)/.test(rolLinha(r8).replace(/<[^>]+>/g, '')));
ok('9. vantagem no teste e na resistência de Força; nas outras, não', rolExec(a(), {k:'atr:FOR'}).modo === 'vant' && rolExec(a(), {k:'res:FOR'}).modo === 'vant' && !rolExec(a(), {k:'res:DES'}).modo && !rolExec(a(), {k:'per:percepcao'}).modo);
S.rolModo = 'desv'; const r10 = rolExec(a(), {k:'atr:FOR'}); S.rolModo = '';
ok('10. com desvantagem, as duas se anulam', r10.modo === '' && /anulada/.test(r10.furia), r10.furia);
await abre(); await parte('magias');
ok('11. Conjurar desligado, com o motivo', $('.conj-b').disabled && /Em Fúria você não pode conjurar/.test(app()));
MESA_CJ.abrir(a(), 'Luz'); await w(150); ok('12. nem por outro caminho', !S.conj);
ok('13. sem usos ou já em Fúria não entra de novo', !(await FURIA.entrar(a())) && est(a()).recursos.furia === 1);

/* dano de monstro */
await verComo('Mestre');
ok('14. resistências da Fúria só enquanto ativa', ['concussão', 'perfurante', 'cortante'].every(t => pjResist(id).includes(t)));
cmbIniciar(mid, [{charId:id, nome:a().nome, bonus:0}, {charId:outro.id, nome:outro.nome, bonus:0}], [{nome:'Ogro', bonus:0}], {}); await w(200);
registrarRolagem({nome:'Ogro', rot:'Machado', tipo:'ataque', mid, total:30, nat:15, bonus:15, dados:[15], mon:'Ogre', danoN:10, danoTipo:'cortante', danoPartes:[{n:10, tipo:'cortante'}]}); await w(100);
const rm = S.rolls[0], caixa = document.createElement('div'); document.body.appendChild(caixa); caixa.innerHTML = DANO.botao(rm); caixa.querySelector('[data-dn="abrir"]').click(); await w(200);
caixa.innerHTML = DANO.painel(rm); const bd = caixa.querySelector(`[data-dn="aplicar"][data-t="${id}"]`);
ok('15. 10 de dano cortante: o sugerido é 5', !!bd && /−5$/.test(bd.textContent.trim()), bd && bd.textContent);
if (bd) bd.click(); await w(300); caixa.remove();
ok('16. e tira 5 de PV', est(a()).dano === 5, est(a()).dano);

/* fila: a pergunta no fim do turno */
[[id, 20], [outro.id, 15]].forEach(([c, t]) => registrarRolagem({charId:c, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true));
const vez = async (v, rod) => { const d = P(CMB.docs[mid]); d.mons.forEach(m => { m.total = 1; }); d.vez = v; d.rodada = rod; cmbSalvar(mid, d); await w(200); };
await FURIA.encerrar(a(), ''); await vez('pj:' + id, 1);
ok('17. o mestre encerra: os bônus somem na hora', !fu().on && !pjResist(id).includes('cortante') && derive(a()).ataques.find(x => x.id === 'w1').mod === 3);
await verComo('Jogador'); await abre();
const ag = $('.agora li[data-k="furia"] [data-act="furia-entrar"]');
ok('18. em combate, "O que fazer agora" oferece a Fúria', !!ag, $$('.agora li').map(x => x.dataset.k).join());
ag.click(); await w(300);
ok('19. entrou no próprio turno: não pergunta', fu().on && !FURIA.pergunta(a()));
{ const T = JOGADA.acoes.turno(a()); ok('19b. entrar em Fúria na própria vez gasta a ação bônus do turno', T && T.bonus === 1 && /Fúria/.test((est(a()).turnoBonus || {}).o || ''), JSON.stringify(T)); }
await vez('pj:' + outro.id, 1); ok('20. fim do turno em que entrou: não pergunta', !FURIA.pergunta(a()));
await vez('pj:' + id, 2); ok('21. durante o turno seguinte: não pergunta', !FURIA.pergunta(a()));
await vez('pj:' + outro.id, 2); await abre();
const pg = $('.agora li[data-k="furia-fim"]');
ok('22. fim do turno seguinte: pergunta ao jogador', !!pg && /continua\?/.test(pg.textContent));
ok('23. a fila do mestre também', (S.isMaster = true, FURIA.fila(CMB.docs[mid]).includes('furia-sim')) && (S.isMaster = false, true));
pg.querySelector('[data-act="furia-sim"]').click(); await w(300);
ok('24. "Sim, continua" tira a pergunta e mantém', fu().on && !FURIA.pergunta(a()));
await vez('pj:' + id, 3); await vez('pj:' + outro.id, 3); ok('25. pergunta de novo na rodada seguinte', FURIA.pergunta(a()));
await abre(); $('.agora li[data-k="furia-fim"] [data-act="furia-fim"]').click(); await w(300);
ok('26. "Encerrar" termina', !fu().on);

/* dano extra das subclasses */
await zera(); await muda({subclasse:'Caminho do Berserker'}); await FURIA.entrar(a()); await w(200); await abre(); await parte('atacar');
const fz = $('[data-act="furia-extra"]'); ok('27. Berserker: Frenesi com 2d6 do tipo da arma', !!fz && /2d6/.test(fz.closest('.li').textContent) && fz.dataset.t === 'cortante');
fz.click(); await w(300); const rf = S.rolls[0];
ok('28. rola e o mestre pode aplicar', rf.danoTipo === 'cortante' && rf.danoN >= 2 && (S.isMaster = true, /Aplicar dano/.test(DANO.botao(rf))) && (S.isMaster = false, true), rf.rot);
await abre(); await parte('atacar'); ok('29. uma vez por turno', $('[data-act="furia-extra"]').disabled);
await vez('pj:' + id, 4); await abre(); await parte('atacar'); ok('30. volta no turno seguinte', !$('[data-act="furia-extra"]').disabled);
await muda({subclasse:'Caminho do Fanático'}); await abre(); await parte('atacar');
ok('31. Fanático: 1d6+2, necrótico ou radiante', $$('[data-act="furia-extra"]').map(x => x.dataset.t).join() === 'necrótico,radiante' && /1d6\+2/.test($('[data-act="furia-extra"]').closest('.li').textContent));

/* fins automáticos */
await muda({armadura:'cota_malha' in ARMOR_INFO && ARMOR_INFO.cota_malha.cat === 'pesada' ? 'cota_malha' : Object.keys(ARMOR_INFO).find(x => ARMOR_INFO[x].cat === 'pesada')}); await w(300);
ok('32. vestir armadura pesada encerra e bloqueia o botão', !fu().on && /pesada/.test(FURIA.podeEntrar(a()).motivo), fu().fim);
await muda({armadura:'nenhuma'}); await zera(); await FURIA.entrar(a()); await w(200);
await aplicarPv(a(), 'dano', pvAtual(a())); await w(400); ok('33. cair a 0 PV encerra (nível 5)', !fu().on, fu().fim);
await zera(); await muda({nivel:11, pvBase:a().pvBase}); await FURIA.entrar(a()); await w(200);
await aplicarPv(a(), 'dano', pvAtual(a())); await w(500); await abre(); /* o dano exato até 0 PV: 999 seria dano maciço, que mata (caso 127) */
const im = $('.agora li[data-k="implacavel"] [data-act="furia-imp"]');
ok('34. nível 11: pede a Fúria Implacável, sem bônus enquanto caído', fu().on && !!im && !FURIA.ativa(a()));
if (im) im.click(); await w(500); const ri = S.rolls.find(x => x.cd === 10 && /Constitui/.test(x.rot));
ok('35. passou: 22 PV e segue em Fúria; falhou: encerra', !!ri && (ri.ok ? pvAtual(a()) === 22 && !!FURIA.ativa(a()) && est(a()).furiaImp === 1 : !fu().on && pvAtual(a()) === 0), ri && ri.total);
await zera(); await FURIA.entrar(a()); await w(200); S.charId = id; await abre(); $('[data-act="rest"][data-tipo="curto"]').click(); await w(400);
ok('36. descanso encerra e devolve 1 uso', !fu().on && est(a()).recursos.furia === 0);

/* mestre: concentração, incapacitado, fim do combate (cada entrada num turno novo: entrar gasta a ação bônus) */
await vez('pj:' + id, 20); await FURIA.entrar(a()); await w(200); await verComo('Mestre');
EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', conc:{charId:id, nome:a().nome}, dur:{tipo:'rodadas', n:10}}, [{tipo:'pj', id, nome:a().nome}]); await w(100); render(true); await w(300);
ok('37. em Fúria não mantém concentração', EF.concDe(id, true).length === 0);
const b = document.createElement('div'); b.innerHTML = EF.chips(EF.doAlvo('pj', id)); document.body.appendChild(b); b.querySelector('[data-efa="det"]').click(); b.remove(); await w(250);
ok('38. detalhe do selo tem "Encerrar Fúria" e não tem "Remover"', !!$('.ef-modal [data-act="furia-fim"]') && !$('.ef-modal [data-efa="remover"]'));
$('.ef-modal [data-act="furia-fim"]').click(); await w(300); ok('39. o mestre encerra pelo selo', !fu().on && !$('.ef-modal'));
await vez('pj:' + id, 21); await FURIA.entrar(a()); await w(200);
EF.aplicar({tipo:'condicao', k:'atordoado'}, [{tipo:'pj', id, nome:a().nome}]); await w(400);
ok('40. Atordoado (Incapacitado) encerra', !fu().on, fu().fim);
EF.doAlvo('pj', id).forEach(e => EF.remover(e.id, '', {quieto:true})); await zera(); await FURIA.entrar(a()); await w(200);
const fim = document.createElement('button'); fim.dataset.act = 'cmb-fim'; fim.dataset.mid = mid; $('#app').appendChild(fim); fim.click(); await w(400);
ok('41. fim do combate encerra', !fu().on && !CMB.docs[mid].ativo, fu().fim);
await muda({armas:[adaga], atributos:{FOR:10, DES:18, CON:14, INT:10, SAB:10, CAR:8}}); await zera(); await FURIA.entrar(a()); await w(150);
ok('42. arma de acuidade com Destreza não soma', derive(a()).ataques.find(x => x.id === 'w2').mod === 4);
await verComo('Jogador'); await abre(); ok('43. nada passa da largura no celular', document.documentElement.scrollWidth <= innerWidth + 1, document.documentElement.scrollWidth);
$('[data-act="furia-fim"]').scrollIntoView({block:'center'});
return R;
