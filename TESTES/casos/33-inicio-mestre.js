/* Início do mestre (mesa-inicio.js): a Mesa abre nele, quadros, grupo, pendências levam ao lugar certo, jogador não vê. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('#badges button')].find(b => b.textContent.trim() === q).click(); await w(500); };
const app = () => document.querySelector('#app');
const clicar = async (sel, ms = 400) => { const b = app().querySelector(sel); if (b) b.click(); await w(ms); return !!b; };
const irInicio = async () => { entrarAba('inicio'); render(true); await w(200); };

ok('1a. o mestre abre no Início', S.aba === 'inicio', S.aba);
ok('1b. Início é a primeira aba e as outras continuam', abas()[0][0] === 'inicio' && abas().length >= 10, abas().map(a => a[0]).join(','));
const txt = app().innerText;
ok('1c. quadros: sessão, precisa de você, grupo e ferramentas', /Nenhuma sessão aberta|Sessão em andamento/.test(txt) && /Precisa de você/.test(txt) && /O grupo/.test(txt) && /Ferramentas/.test(txt));
ok('1d. sem pendências diz que não há nada', /Nada pendente/.test(txt));

/* grupo: fichas ativas dos jogadores, com PV */
const G = elegiveis().filter(c => !isMasterId(c.ownerId));
const cartoes = app().querySelectorAll('.ini-pj');
ok('2a. um cartão por personagem ativo de jogador', G.length > 0 && cartoes.length === G.length, cartoes.length + ' de ' + G.length);
ok('2b. o cartão mostra PV e CA', cartoes[0] && /PV/.test(cartoes[0].innerText) && /CA \d+/.test(cartoes[0].innerText));
const alvo = cartoes[0] && cartoes[0].dataset.id;
await clicar('.ini-pj');
ok('2c. clicar no cartão abre a ficha', S.aba === 'fichas' && S.tab === 'ficha' && S.charId === alvo);

/* ferramentas levam às abas */
await irInicio();
await clicar('.ini-ferr [data-aba="loja"]');
ok('3a. atalho de ferramenta abre a aba', S.aba === 'loja');

/* pendência: pedido do jogador leva às aprovações */
await verComo('Jogador');
const c = S.chars.find(x => x.ownerId === S.myId && CLASSES[x.classe].magia);
await enviarMudanca(c, 'magia_nova', {nome:'Luz', circ:'0'}); await w(300);
await verComo('Mestre');
ok('4a. trocar para mestre volta ao Início', S.aba === 'inicio', S.aba);
ok('4b. o pedido aparece em Precisa de você', /1 pedido dos jogadores esperando aprovação/.test(app().innerText));
await clicar('[data-ini="ir"][data-tab="aprovacoes"]');
ok('4c. o botão leva às aprovações', S.aba === 'fichas' && S.tab === 'aprovacoes');

/* sessão: iniciar pelo Início */
await irInicio();
const tinha = !!DIARIO.sessaoAtiva();
if (!tinha){ await clicar('[data-ini="iniciar"]', 800); }
ok('5a. "Iniciar sessão" abre a sessão no Diário', !!DIARIO.sessaoAtiva(), DIARIO.sessaoAtiva() && DIARIO.sessaoAtiva().nome);
render(true); await w(100);
ok('5b. o quadro mostra a sessão em andamento', /Sessão em andamento/.test(app().innerText));

/* avisos repetidos ficam fora do Início */
ok('6a. a faixa "Sessão de hoje" não se repete no Início', !app().querySelector('.cmb-alerta'));

/* "Não precisa de diário" */
await DIARIO.encerrar(); await irInicio();
ok('8a. sessão encerrada sem diário aparece em Precisa de você', /Sessão encerrada sem diário/.test(app().innerText));
const sid = DIARIO.sessoes()[0].id;
await clicar('[data-ini="dispensar"]', 600);
ok('8b. "Não precisa de diário" tira o aviso', !/sem diário/.test(app().innerText) && DIARIO.sessoes()[0].semDiario === true && !DIARIO.semDiario().length);
ok('8c. nada é apagado: a sessão e os eventos continuam', !!DIARIO.sessoes().find(s => s.id === sid));
entrarAba('diario'); render(true); await w(300);
ok('8d. no Diário a sessão aparece como dispensada', /não precisa de diário/.test(app().innerText));
await clicar('[data-act="dr-dispensar"][data-v="0"]', 600);
ok('8e. Desfazer volta o aviso', DIARIO.semDiario().length === 1 && DIARIO.sessoes()[0].semDiario === false);
await clicar('[data-act="dr-dispensar"][data-v="1"]', 600);
ok('8f. o botão também existe no Diário', !DIARIO.semDiario().length);
await DIARIO.dispensar(sid, false);
await DIARIO.iniciar('Segunda'); await w(100); await DIARIO.encerrar(); await irInicio();
ok('8g. com duas, aparece "Nenhuma precisa (2)"', DIARIO.semDiario().length === 2 && /Nenhuma precisa \(2\)/.test(app().innerText));
await clicar('[data-ini="dispensar-todas"]', 800);
ok('8h. "Nenhuma precisa" marca todas', !DIARIO.semDiario().length && !/sem diário/.test(app().innerText));

/* página recarregada: com sessão aberta volta à última aba; sem sessão fica no Início (simula a abertura com applyRole) */
const reabrir = async () => { eraMestre = null; applyRole(); await w(300); };
entrarAba('loja'); render(true);
await DIARIO.iniciar('Recarga'); await w(100);
await reabrir();
ok('9a. com sessão aberta, recarregar volta à última aba', S.aba === 'loja', S.aba);
await DIARIO.encerrar(); await w(100);
await reabrir();
ok('9b. sem sessão aberta, recarregar abre no Início', S.aba === 'inicio', S.aba);
await DIARIO.iniciar('Recarga 2'); await w(100); render(true); await w(200);
ok('9c. sessão que abre com o mestre já no Início não tira ele de lá', S.aba === 'inicio', S.aba);
await DIARIO.encerrar(); await DIARIO.dispensar(DIARIO.sessoes()[0].id, true);
entrarAba('masmorras'); render(true);
await DIARIO.iniciar('Recarga 3'); await w(100);
await reabrir();
ok('9d. voltando para Masmorras também funciona', S.aba === 'masmorras', S.aba);
await DIARIO.encerrar(); await DIARIO.dispensar(DIARIO.sessoes()[0].id, true);

/* desempenho: 20 fichas no grupo (medido em 2026-12-13: ~1 ms) */
const orig = S.chars.slice();
S.chars = [...orig, ...Array.from({length:18}, (_, i) => ({...JSON.parse(JSON.stringify(orig[i % orig.length])), id:'med' + i, nome:'Medida ' + i}))];
const t0 = performance.now(); for (let i = 0; i < 20; i++) INICIO.view(); const ms = (performance.now() - t0) / 20;
S.chars = orig; entrarAba('inicio'); render(true);
ok('10a. Início com 20 fichas monta rápido (< 25 ms)', ms < 25, ms.toFixed(2) + ' ms');

/* jogador não tem Início */
await verComo('Jogador');
ok('7a. o jogador não tem a aba Início', !abas().some(a => a[0] === 'inicio') && S.aba !== 'inicio', S.aba);
await verComo('Mestre');
return R;
