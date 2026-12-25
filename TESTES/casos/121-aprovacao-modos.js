/* Aprovação das jogadas em 3 opções (Parte B1 da spec DOCUMENTOS/aprovacao-e-tela-do-jogador-qg.md, pedido de 25/12):
   Aprovar tudo / Personalizado / Não aprovar nada; configuração antiga (aprovar true/false) vira tudo/nada; no personalizado, as regras do que passa sozinho
   e o aparelho que aprova sozinho (só um); só o dono muda. Banco: config/jogadas (demonstração: localStorage 'mesa-jogadas-demo'.cfg). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], JT = JOGADA.teste;
const clica = async (s, ms = 300) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const mem = () => JSON.parse(localStorage.getItem('mesa-jogadas-demo') || '{}'), cfg = () => mem().cfg || {};
const painel = () => $('.jog-modo'), ptx = () => (painel() || {}).textContent || '';
const abre = async () => { entrarAba('fichas'); S.tab = 'aprovacoes'; render(true); await w(300); };
const modoBt = k => $(`[data-jog="modo"][data-v="${k}"]`);
const poeMem = async m => { localStorage.setItem('mesa-jogadas-demo', JSON.stringify(m)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-jogadas-demo'})); await w(200); };
try {
/* 0. configuração antiga */
ok('0a. sem configuração: Aprovar tudo', JT.cfgDe({}).modo === 'tudo' && JOGADA.modo() === 'tudo' && JOGADA.ligada());
ok('0b. antiga aprovar:false → Não aprovar nada; aprovar:true → Aprovar tudo; regras começam todas marcadas', JT.cfgDe({aprovar:false}).modo === 'nada' && JT.cfgDe({aprovar:true}).modo === 'tudo' && Object.values(JT.cfgDe({modo:'personalizado'}).regras).every(Boolean) && Object.keys(JT.cfgDe({}).regras).join() === 'arma,truque,esquivar,desengajar');
await poeMem({docs:{}, ligada:false});
ok('0c. demonstração antiga desligada (sem cfg): Não aprovar nada', JOGADA.modo() === 'nada' && !JOGADA.ligada());
await poeMem({docs:{}, ligada:true});

/* 1. a tela */
await abre();
ok('1a. aba Aprovações: "Aprovação das jogadas" com as 3 opções, Aprovar tudo marcada', !!painel() && ['tudo', 'personalizado', 'nada'].every(k => !!modoBt(k)) && modoBt('tudo').getAttribute('aria-pressed') === 'true' && /Aprovar tudo/.test(modoBt('tudo').textContent) && /Não aprovar nada/.test(modoBt('nada').textContent), ptx().slice(0, 120));
await clica(modoBt('personalizado'));
ok('1b. Personalizado: grava modo e aprovar:true (versões antigas aprovam tudo à mão)', cfg().modo === 'personalizado' && cfg().aprovar === true && JOGADA.modo() === 'personalizado' && JOGADA.ligada(), JSON.stringify(cfg()));
const regra = k => $(`[data-jogregra="${k}"]`);
ok('1c. quatro regras marcadas e a lista do que sempre espera', ['arma', 'truque', 'esquivar', 'desengajar'].every(k => regra(k) && regra(k).checked) && /Sempre esperam você: magia com espaço de magia/.test(ptx()) && /Sem o mapa/.test(ptx()), ptx().slice(0, 200));
ok('1d. nenhum aparelho ainda: os pedidos esperam você', /Nenhum aparelho aprova sozinho ainda/.test(ptx()) && !!$('[data-jog="aparelho"][data-v="1"]') && !JOGADA.autoLigado());
await clica(regra('truque'));
ok('1e. desmarcar "Truque de ataque" grava e continua desmarcado', cfg().regras.truque === false && cfg().regras.arma === true && regra('truque') && !regra('truque').checked, JSON.stringify(cfg().regras));
await clica(regra('truque'));

/* 2. o aparelho */
await clica('[data-jog="aparelho"][data-v="1"]');
ok('2a. "Este aparelho aprova sozinho": grava o id deste aparelho', cfg().aparelho && cfg().aparelho.id === JT.meuAparelho() && /Este aparelho aprova sozinho \(marcado em/.test(ptx()) && !!$('[data-jog="aparelho"][data-v=""]') && JOGADA.autoLigado(), JSON.stringify(cfg().aparelho));
await poeMem({...mem(), cfg:{...cfg(), aparelho:{id:'outro-aparelho', nome:'Celular', at:Date.now()}}}); render(true); await w(200);
ok('2b. outro aparelho marcado: este para de aprovar e mostra quem aprova', !JOGADA.autoLigado() && /Quem aprova sozinho é outro aparelho: Celular/.test(ptx()) && /passa a aprovar sozinho/.test(($('[data-jog="aparelho"][data-v="1"]') || {}).textContent || ''), ptx().slice(0, 160));
await clica('[data-jog="aparelho"][data-v="1"]');
ok('2c. "Este aparelho passa a aprovar sozinho": volta a ser só este', cfg().aparelho.id === JT.meuAparelho() && JOGADA.autoLigado());
await clica('[data-jog="aparelho"][data-v=""]');
ok('2d. "Parar de aprovar neste aparelho": sem aparelho', !cfg().aparelho && !JOGADA.autoLigado() && /Nenhum aparelho/.test(ptx()));

/* 3. as outras duas opções */
await clica(modoBt('nada'));
ok('3a. Não aprovar nada: aprovar:false, desligada, sem as regras na tela', cfg().modo === 'nada' && cfg().aprovar === false && !JOGADA.ligada() && !regra('arma') && /rolam na hora/.test(ptx()));
await clica(modoBt('tudo'));
ok('3b. Aprovar tudo: aprovar:true, ligada', cfg().modo === 'tudo' && cfg().aprovar === true && JOGADA.ligada() && /nada rola antes de o mestre aprovar/.test(ptx()));

/* 4. só o dono muda */
await clica(modoBt('personalizado'));
S.isOwner = false; render(true); await w(200);
ok('4a. co-mestre: sem os botões, regras travadas e o aviso', !modoBt('tudo') && /Só o dono da mesa muda esta opção/.test(ptx()) && regra('arma') && regra('arma').disabled && !$('[data-jog="aparelho"]'), ptx().slice(0, 120));
await JT.salvarCfg({modo:'nada'}); await w(150);
ok('4b. co-mestre não consegue gravar', cfg().modo === 'personalizado', cfg().modo);
S.isOwner = true; render(true); await w(150);
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
S.isOwner = true;
return R;
