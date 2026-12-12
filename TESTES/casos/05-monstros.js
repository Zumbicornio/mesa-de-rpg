/* Modelo único de monstro (MAS.monstro): SRD, resumo, Homebrew e edições do mestre pelo mesmo caminho. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };

const g = MAS.monstro('Goblin Warrior');
ok('monstro do SRD vem completo', g.fonte === 'srd' && g.ca && g.pvN > 0 && Number.isFinite(g.ini) && g.tipo && g.atr && g.atr.length === 6 && g.info.length > 0,
  'CA ' + g.ca + ', PV ' + g.pvN + ', ini ' + g.ini + ', ' + g.tipo);

MAS.hb.aplicar({'m-x':{id:'m-x', tipo:'monstro', pt:'Lobo Sombrio', en:'Shadow Wolf', cr:'1', temas:[], ficha:{tipo:'Fera Média', ca:'13', pv:'22 (4d8+4)', desl:'12 m', ini:'+3', atr:[14,16,12,3,12,6], info:[['Sentidos','Visão no escuro 18 m']], linhas:['Mordida. Acerto: 7.']}, fonte:{nome:'x'}}});
await w(200);
const l = MAS.monstro('Shadow Wolf');
ok('monstro do Homebrew usa o mesmo modelo', l.fonte === 'homebrew' && l.ca === '13' && l.pvN === 22 && l.ini === 3 && l.tipo === 'Fera Média' && l.info.length === 1 && l.atr[1] === 16,
  'CA ' + l.ca + ', PV ' + l.pvN + ', ini ' + l.ini);

const todos = MAS.av.dados.MON;
let erros = 0, semIni = 0;
for (const m of todos){ try { const x = MAS.monstro(m.en); if (!Number.isFinite(x.ini)) semIni++; } catch (e){ erros++; } }
ok('todos os monstros da lista abrem no modelo', erros === 0 && semIni === 0, todos.length + ' monstros, ' + erros + ' erros');
const fontes = {}; todos.forEach(m => { const f = MAS.monstro(m.en).fonte || 'sem ficha'; fontes[f] = (fontes[f] || 0) + 1; });
R['fontes'] = 'INFO · ' + JSON.stringify(fontes);
return R;
