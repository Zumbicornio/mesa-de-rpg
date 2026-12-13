/* Condições e efeitos — Fase 6: o mestre passa o tempo fora de combate; descansos encerram "até descanso" e o longo tira 1 nível de Exaustão. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const toastTxt = () => (document.getElementById('toast') || {}).textContent || '';
const E = window.MESA_EFEITOS;

{ const ef = E.novoEfeito({tipo:'efeito', nome:'X', alvo:{tipo:'pj', id:'p'}, dur:{tipo:'minutos_horas', n:60}}).ef;
  const a = E.tempoPasso(ef, 10), b = E.tempoPasso(a.ef, 50);
  ok('0a. motor: 60 min − 10 = faltam 50; − 50 termina', a.ef.dur.resta === 50 && b.acabou);
  ok('0b. motor: rodadas fora de combate andam 10 por minuto', E.tempoPasso({...ef, dur:{tipo:'rodadas', n:25}}, 2).ef.dur.resta === 5);
  ok('0c. descanso curto não encerra "até descanso longo"; o longo encerra os dois', !E.terminaNoDescanso({dur:{tipo:'ate_descanso', descanso:'longo'}}, 'curto') && E.terminaNoDescanso({dur:{tipo:'ate_descanso', descanso:'curto'}}, 'curto') && E.terminaNoDescanso({dur:{tipo:'ate_descanso', descanso:'longo'}}, 'longo')); }

await verComo('Mestre');
const [a, b] = S.chars.slice(0, 2);
if (!a || !b){ R['fichas'] = 'FALHA · precisa de 2 fichas'; return R; }
const pj = c => [{tipo:'pj', id:c.id, nome:c.nome}];
const limpar = () => [a, b].forEach(c => EF.doAlvo('pj', c.id).forEach(e => EF.remover(e.id, '', {quieto:true})));
limpar(); await w(100);
const ativo = id => !!EF._U.mest[id];

/* 1. passar 10 minutos encerra um efeito de 10 minutos */
const e10 = EF.aplicar({tipo:'efeito', nome:'Armadura Arcana', ico:'🛡️', dur:{tipo:'minutos_horas', n:10}}, pj(a)).efs[0];
const e60 = EF.aplicar({tipo:'efeito', nome:'Ver o Invisível', ico:'👁️', dur:{tipo:'minutos_horas', n:60}}, pj(a)).efs[0];
const eRod = EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', dur:{tipo:'rodadas', n:10}}, pj(b)).efs[0];
await w(200);
ok('1a. a barra de tempo aparece para o mestre com os efeitos', /tempo-barra/.test(tempoBarra()) && /Armadura Arcana/.test(tempoBarra()) && /Bênção/.test(tempoBarra()));
await verComo('Jogador');
ok('1b. o jogador não vê o controle de tempo', tempoBarra() === '');
await verComo('Mestre');
document.getElementById('app').insertAdjacentHTML('beforeend', tempoBarra().replace('class="mas-ficha"', 'id="t-tb" class="mas-ficha"'));
document.querySelector('#t-tb [data-act="tempo"][data-min="10"]').click(); await w(300); document.getElementById('t-tb')?.remove();
ok('1c. passar 10 minutos encerra o efeito de 10 minutos', !ativo(e10.id), toastTxt());
ok('1d. o de 1 hora continua, com 50 min restantes', ativo(e60.id) && EF._U.mest[e60.id].dur.resta === 50 && /faltam 50 min/.test(EF.durTxt(EF._U.mest[e60.id].dur)));
ok('1e. Bênção (10 rodadas) fora de combate também termina', !ativo(eRod.id));
ok('1f. o mestre é avisado', /Passaram 10 min[^]*Armadura Arcana/.test(toastTxt()), toastTxt());
EF.passarTempo(50); await w(200);
ok('1g. passar mais 50 minutos encerra o de 1 hora', !ativo(e60.id));
limpar(); await w(100);

/* 2. descanso longo reduz Exaustão de 3 para 2 e encerra os "até descanso" */
EF.aplicar({tipo:'condicao', k:'exaustao', nivel:3}, pj(a));
const dl = EF.aplicar({tipo:'efeito', nome:'Maldição', ico:'💀', dur:{tipo:'ate_descanso', descanso:'longo'}}, pj(a)).efs[0];
const dc = EF.aplicar({tipo:'efeito', nome:'Fôlego curto', ico:'💨', dur:{tipo:'ate_descanso', descanso:'curto'}}, pj(a)).efs[0];
await w(200);
abrirFicha(a.id); await w(400);
/* 3. descanso curto não remove "até descanso longo" */
document.querySelector('[data-act="rest"][data-tipo="curto"]').click(); await w(400);
ok('3a. descanso curto não remove o efeito "até descanso longo"', ativo(dl.id));
ok('3b. descanso curto remove o "até descanso curto"', !ativo(dc.id));
ok('3c. descanso curto não mexe na Exaustão', (EF.doAlvo('pj', a.id).find(e => e.k === 'exaustao') || {}).nivel === 3);
document.querySelector('[data-act="rest"][data-tipo="longo"]').click(); await w(400);
ok('2a. descanso longo reduz Exaustão de 3 para 2', (EF.doAlvo('pj', a.id).find(e => e.k === 'exaustao') || {}).nivel === 2);
ok('2b. descanso longo encerra o "até descanso longo"', !ativo(dl.id));
limpar(); await w(100);

/* 4. descanso longo feito pelo jogador: a Mesa do mestre tira a Exaustão e os "até descanso" */
const dono = S.chars.find(c => c.ownerId === 'demo-jogador' && [a.id, b.id].includes(c.id));
if (dono){
  EF.aplicar({tipo:'condicao', k:'exaustao', nivel:3}, pj(dono));
  const dj = EF.aplicar({tipo:'efeito', nome:'Maldição', ico:'💀', dur:{tipo:'ate_descanso', descanso:'longo'}}, pj(dono)).efs[0]; await w(200);
  await verComo('Jogador');
  abrirFicha(dono.id); await w(400);
  document.querySelector('[data-act="rest"][data-tipo="longo"]').click(); await w(400);
  ok('4a. o jogador não mexe nos efeitos: o descanso fica anotado', !!est(dono).descPend && EF._U.mest[dj.id]);
  await verComo('Mestre'); await w(400);
  ok('4b. ao abrir a Mesa do mestre, a Exaustão cai para 2 e a Maldição sai', (EF.doAlvo('pj', dono.id).find(e => e.k === 'exaustao') || {}).nivel === 2 && !ativo(dj.id));
  ok('4c. o anotado é limpo (não tira de novo)', !est(dono).descPend);
  efDescVigia(); await w(200);
  ok('4d. rodar de novo não tira outro nível', (EF.doAlvo('pj', dono.id).find(e => e.k === 'exaustao') || {}).nivel === 2);
}
limpar();
return R;
