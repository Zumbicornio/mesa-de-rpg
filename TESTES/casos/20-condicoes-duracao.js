/* Condições e efeitos — Fase 3: durações que andam com a fila de iniciativa (rodadas, até o turno, resistência, fim do combate). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const toastTxt = () => (document.getElementById('toast') || {}).textContent || '';
const evs = () => { const s = DIARIO.sessaoAtiva(); return s ? DIARIO.eventosDe(s.id) : []; };

/* motor puro (sem tela) */
const E = window.MESA_EFEITOS;
{
  const ef = E.novoEfeito({tipo:'efeito', nome:'X', alvo:{tipo:'pj', id:'p'}, dur:{tipo:'rodadas', n:2}}).ef;
  const a = E.passo(ef, {tipo:'inicio', quem:'q1'}, 'q1'), b = E.passo(a.ef, {tipo:'inicio', quem:'q2'}, 'q1'), c = E.passo(b.ef, {tipo:'inicio', quem:'q1'}, 'q1');
  ok('0a. motor: rodadas contam só no início do turno da referência', !a.acabou && a.ef.dur.resta === 1 && !b.mudou && c.acabou);
  const f = E.passo(ef, {tipo:'rodada', rodada:2}, null);
  ok('0b. motor: sem referência na fila, conta pela rodada', f.ef.dur.resta === 1);
  const conv = E.foraDeCombate({...ef, dur:{tipo:'rodadas', n:10, resta:7}});
  ok('0c. motor: 7 rodadas viram 1 min fora de combate', conv.ef.dur.tipo === 'minutos_horas' && conv.ef.dur.n === 1);
}

await verComo('Mestre');
const pcs = S.chars.slice(0, 2);
if (pcs.length < 2){ R['fichas de exemplo'] = 'FALHA · precisa de 2 fichas'; return R; }
const [a, b] = pcs, mid = 'm-teste-dur';
const barra = () => cmbBarra({id:mid}, []);
const ativoEf = id => !!EF._U.mest[id];

/* ordem fixa: Clérigo 20, Goblin 15, a 12, b 8, Ogro 5 */
cmbIniciar(mid, pcs.map(x => ({charId:x.id, nome:x.nome, bonus:0})), [{nome:'Clérigo', bonus:0}, {nome:'Goblin', bonus:0}, {nome:'Ogro', bonus:0}], {});
await w(200);
const tot = {Clérigo:20, Goblin:15, Ogro:5};
cmbMexer(mid, d => { d.mons = d.mons.map(m => ({...m, total:tot[m.nome], nat:10})); });
[[a, 12], [b, 8]].forEach(([c, t]) => registrarRolagem({charId:c.id, nome:c.nome, rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true));
await w(200);
const id = n => cmbDoc(mid).mons.find(m => m.nome === n).id;
const cler = id('Clérigo'), gob = id('Goblin'), ogro = id('Ogro');
const ordem = cmbOrdem(cmbDoc(mid), mid).com.map(x => x.nome).join(' > ');
ok('1. fila na ordem esperada', ordem === `Clérigo > Goblin > ${a.nome} > ${b.nome} > Ogro`, ordem);
const prox = async () => { cmbProximo(mid); await w(60); };
const vez = () => cmbDoc(mid).vez, rod = () => cmbDoc(mid).rodada;

/* 2. 3 rodadas contadas no turno do Clérigo: termina no início do 4º turno dele */
await prox(); /* rodada 1, vez do Clérigo */
const rB = EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', origem:{id:cler, nome:'Clérigo'}, dur:{tipo:'rodadas', n:3, ref:{id:cler, nome:'Clérigo'}}}, [{tipo:'pj', id:a.id, nome:a.nome}]);
const ben = rB.efs[0];
ok('2a. efeito em combate fica ligado à fila', ben && ben.cmb && ben.cmb.mid === mid && ben.cmb.rodada === 1);
let antes = true;
while (!(rod() === 3 && vez() === ogro)) { await prox(); if (!ativoEf(ben.id)) { antes = false; break; } if (rod() > 3) break; }
ok('2b. ainda ativo durante a 3ª rodada inteira (até o turno do Ogro na 3ª)', antes && rod() === 3 && vez() === ogro, 'parou em r' + rod() + ' ' + vez());
await prox();
ok('2c. termina exatamente no início do 4º turno do Clérigo', rod() === 4 && vez() === cler && !ativoEf(ben.id));
ok('2d. o mestre é avisado ("termina agora")', /Termina agora: Bênção/.test(toastTxt()), toastTxt());
ok('2e. o fim gera evento condicao_removida', evs().some(e => e.tipo === 'condicao_removida' && e.dados.efeito === ben.id && /duração/.test(e.texto)));

/* 3. até o fim do próximo turno do alvo, aplicado durante o turno dele */
await prox(); /* r4, vez do Goblin */
const rF = EF.aplicar({tipo:'condicao', k:'atordoado', dur:{tipo:'ate_fim_turno'}}, [{tipo:'mon', id:gob, nome:'Goblin', mid}]);
const atd = rF.efs[0];
ok('3a. aplicado no turno do próprio alvo: o fim deste turno não conta', atd && atd.dur.pulaFim === true);
await prox(); /* fim do turno do Goblin (r4) */
ok('3b. não termina no fim do turno em que foi aplicado', ativoEf(atd.id));
while (vez() !== gob) await prox(); /* r5, vez do Goblin */
ok('3c. ainda ativo durante o próximo turno do alvo', ativoEf(atd.id) && rod() === 5);
await prox();
ok('3d. termina no fim do próximo turno do alvo', !ativoEf(atd.id));

/* 4. resistência no fim do turno do alvo: lembrete só para o jogador dono e o mestre */
const rR = EF.aplicar({tipo:'condicao', k:'amedrontado', dur:{tipo:'ate_resistencia', atr:'SAB', cd:13}}, [{tipo:'pj', id:a.id, nome:a.nome}]);
const med = rR.efs[0];
while (vez() !== `pj:${a.id}`) await prox();
ok('4a. sem lembrete antes do fim do turno', !EF._U.mest[med.id].resPend);
await prox();
ok('4b. no fim do turno do alvo o lembrete fica pendente', !!EF._U.mest[med.id].resPend && /resistência de SAB CD 13/.test(toastTxt()), toastTxt());
ok('4c. o mestre vê o lembrete com os botões na barra', /cmb-res[^]*Amedrontado[^]*data-efa="res-ok"/.test(barra()));
ok('4d. o app não remove sozinho', ativoEf(med.id));
await verComo('Jogador');
const alerta = cmbAlerta(), dono = a.ownerId === S.myId;
ok('4e. o jogador dono recebe o lembrete para rolar', !dono || (/role resistência de Sabedoria \(CD 13\)/.test(alerta) && alerta.includes(a.nome)), dono ? '' : 'ficha não é do jogador de demonstração');
ok('4f. só sobre o personagem alvo (não sobre o outro)', !alerta.includes('Fim do turno de ' + b.nome));
ok('4g. o jogador não vê os botões do mestre', !/data-efa="res-ok"/.test(alerta + barra()));
if (dono){ document.getElementById('app').insertAdjacentHTML('beforeend', alerta.replace('<div class="mas-ficha"', '<div id="t-alerta" class="mas-ficha"'));
  document.querySelector('#t-alerta [data-act="ef-res-rolar"]').click(); await w(300); document.getElementById('t-alerta')?.remove(); }
ok('4h. depois de rolar, o lembrete some para o jogador', !/role resistência/.test(cmbAlerta()));
await verComo('Mestre');
ok('4i. o mestre vê o resultado da rolagem', !dono || /rolou <b>\d+<\/b>/.test(barra()));
EF.resDecidir(med.id, false); await w(100);
ok('4j. "Falhou" mantém a condição e limpa o lembrete', ativoEf(med.id) && !EF._U.mest[med.id].resPend);
while (vez() !== `pj:${a.id}`) await prox(); await prox();
EF.resDecidir(med.id, true); await w(100);
ok('4k. "Passou" tira a condição', !ativoEf(med.id) && evs().some(e => e.tipo === 'condicao_removida' && e.dados.efeito === med.id && /resistência/.test(e.texto)));
const monRes = EF.aplicar({tipo:'condicao', k:'cego', visivel:false, dur:{tipo:'ate_resistencia', atr:'CON', cd:12}}, [{tipo:'mon', id:ogro, nome:'Ogro', mid}]).efs[0];
while (vez() !== ogro) await prox(); await prox();
await verComo('Jogador');
ok('4l. resistência escondida de monstro não aparece para o jogador', !EF.resistPend().some(e => e.id === monRes.id) && !/CON CD 12/.test(cmbAlerta() + barra()));
await verComo('Mestre');
EF.remover(monRes.id);

/* 5. a criatura de referência sai da fila: continua contando pelas rodadas e o mestre é avisado */
const rO = EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', dur:{tipo:'rodadas', n:5, ref:{id:ogro, nome:'Ogro'}}}, [{tipo:'pj', id:b.id, nome:b.nome}]);
const benO = rO.efs[0];
await prox(); await prox();
const resta0 = EF._U.mest[benO.id].dur.resta ?? 5;
document.getElementById('app').insertAdjacentHTML('beforeend', `<button id="t-tirar" data-act="cmb-tirar" data-mid="${mid}" data-id="${ogro}">x</button>`);
document.getElementById('t-tirar').click(); await w(200); document.getElementById('t-tirar')?.remove();
ok('5a. o mestre é avisado que a referência saiu', /Ogro não está na fila/.test(toastTxt()), toastTxt());
ok('5b. o efeito continua ativo', ativoEf(benO.id) && EF._U.mest[benO.id].dur.porRodada === true);
const r0 = rod(); while (rod() === r0) await prox();
ok('5c. a contagem continua a cada nova rodada', EF._U.mest[benO.id].dur.resta === resta0 - 1, `${resta0} → ${EF._U.mest[benO.id].dur.resta}`);
ok('5d. a duração mostra que conta pelas rodadas', /contando pelas rodadas/.test(EF.durTxt(EF._U.mest[benO.id].dur)));

/* 6. encerrar o combate com Bênção ativa: vira tempo fora de combate */
const rB2 = EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', dur:{tipo:'rodadas', n:10}}, [{tipo:'pj', id:a.id, nome:a.nome}]);
const ben2 = rB2.efs[0];
const fimT = EF.aplicar({tipo:'condicao', k:'caido', dur:{tipo:'ate_inicio_turno'}}, [{tipo:'mon', id:gob, nome:'Goblin', mid}]).efs[0];
await prox();
document.getElementById('app').insertAdjacentHTML('beforeend', `<button id="t-fim" data-act="cmb-fim" data-mid="${mid}">x</button>`);
document.getElementById('t-fim').click(); await w(300); document.getElementById('t-fim')?.remove();
const b2 = EF._U.mest[ben2.id];
ok('6a. encerrar o combate converte a Bênção em minutos', b2 && b2.dur.tipo === 'minutos_horas' && b2.dur.n === 1 && !b2.cmb, b2 && JSON.stringify(b2.dur));
ok('6b. o mestre é avisado da conversão', /Combate encerrado[^]*Bênção/.test(toastTxt()), toastTxt());
ok('6c. "até o início do turno" termina com o combate', !ativoEf(fimT.id));
ok('6d. o combate está encerrado', !cmbDoc(mid));

/* 7. o jogador é avisado quando um efeito do próprio personagem termina */
if (a.ownerId === 'demo-jogador'){
  await verComo('Jogador');
  const st = EF._U.store, k = 'mesa-efeitos-demo', mem = JSON.parse(localStorage.getItem(k));
  delete mem.mest[ben2.id]; delete mem.pub[ben2.id];
  /* simula a remoção feita pelo mestre em outra aba */
  localStorage.setItem(k, JSON.stringify(mem)); window.dispatchEvent(new StorageEvent('storage', {key:k})); await w(200);
  ok('7. o jogador recebe o aviso "termina agora"', /Bênção termina agora/.test(EF._U.ultimoAviso || ''), EF._U.ultimoAviso || '(sem aviso)');
  await verComo('Mestre');
}
EF.remover(benO.id, '', {quieto:true});
return R;
