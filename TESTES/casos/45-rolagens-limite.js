/* Histórico de rolagens guardado no banco (rolCortar): as das últimas 12 horas ficam todas (até ROL_MAX),
   das mais antigas sobram só as que cabem em ROL_GUARDA. A iniciativa do combate é lida do histórico. */
const R = {};
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const agora = Date.now(), H = 3600e3;
const lista = (n, desde, passo) => Array.from({length:n}, (_, i) => ({id:'r' + desde + '-' + i, at:agora - desde - i * passo}));

const antigas = lista(150, 2 * 24 * H, 60e3);
ok('sessão antiga: sobram ' + ROL_GUARDA, rolCortar(antigas, agora).length === ROL_GUARDA, rolCortar(antigas, agora).length + ' de 150');

const hoje = lista(120, 0, 60e3);
ok('sessão de hoje: nada sai', rolCortar(hoje, agora).length === 120);

const mistura = [...lista(20, 0, 60e3), ...lista(100, 2 * 24 * H, 60e3)];
const m = rolCortar(mistura, agora);
ok('hoje + antigas: as de hoje ficam e as antigas completam até ' + ROL_GUARDA, m.length === ROL_GUARDA && m.slice(0, 20).every(r => r.at >= agora - 12 * H), m.length + ' guardadas');

const muitas = lista(200, 0, 10e3);
ok('nunca passa de ' + ROL_MAX, rolCortar(muitas, agora).length === ROL_MAX);

const ini = {id:'ini', tipo:'iniciativa', at:agora - 3 * H};
const combate = [...lista(80, 0, 60e3), ini];
ok('iniciativa de 3 horas atrás continua com 80 rolagens depois dela', rolCortar(combate, agora).some(r => r.id === 'ini'));

/* combate pausado de uma semana para outra: a iniciativa do combate aberto fica, mesmo antiga e depois de muitas rolagens */
CMB.docs['t45'] = {ativo:true, inicio:agora - 8 * 24 * H, pjs:[], mons:[]};
const iniVelha = {id:'ini-velha', tipo:'iniciativa', mid:'t45', charId:'x', at:agora - 7 * 24 * H};
const outraFechada = {id:'ini-fechada', tipo:'iniciativa', mid:'outra', charId:'x', at:agora - 7 * 24 * H};
const pausado = [...lista(3, 0, 60e3), ...lista(60, 7 * 24 * H - 3600e3, 60e3), iniVelha, outraFechada, ...lista(30, 8 * 24 * H, 60e3)];
const p = rolCortar(pausado, agora);
ok('combate pausado: a iniciativa do combate aberto continua', p.some(r => r.id === 'ini-velha') && p.length === ROL_GUARDA + 1, p.length + ' guardadas');
ok('a iniciativa de um combate encerrado pode sair', !p.some(r => r.id === 'ini-fechada'));
delete CMB.docs['t45'];

ok('lista vazia e rolagem sem hora', rolCortar([], agora).length === 0 && rolCortar([{id:'x'}], agora).length === 1);
return R;
