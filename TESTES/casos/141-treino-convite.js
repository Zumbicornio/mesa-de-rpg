/* Convite do combate de treino (mesa-treino.js) no guia do mestre, na mesa de verdade, e os botões que recarregam a página: começar, treinar de novo e sair. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
try {
entrarAba('inicio'); render(true); await w(200);
ok('1. fora do treino não há cartão nem borda', !$('#treino') && !$('.tr-alvo') && !TREINO.on);
$('[data-gm="modo"][data-m="guiado"]').click(); await w(200); if (GUIAM.estado().passo !== 'combate'){ $('[data-gm="passo"][data-k="combate"]').click(); await w(200); }
const b = $$('.gm-passo.on [data-gm="ir"]').find(x => /Combate de treino/.test(x.textContent));
ok('2a. o passo do combate oferece o treino', !!b); b.focus(); b.click(); await w(150);
ok('2b. abre a explicação antes de recarregar', !!$('.tr-caixa[role="dialog"]') && /Nada vai para a sua mesa/.test($('.tr-caixa').textContent) && /Salve antes/.test($('.tr-caixa').textContent));
ok('2c. sem sessão aberta, não fala dela', !/sessão aberta/.test($('.tr-caixa').textContent));
document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); await w(50); ok('2d. Esc fecha', !$('.tr-caixa'));
if (!DIARIO.sessaoAtiva()) await DIARIO.iniciar('Treino'); await w(150); TREINO.perguntar();
ok('3. com sessão aberta, avisa que os pedidos esperam', /sessão aberta/.test($('.tr-caixa').textContent)); $('[data-tr="nao"]').click(); await w(50); ok('3b. "Agora não" fecha', !$('.tr-caixa'));
$('[data-gm="modo"][data-m="sozinho"]').click(); await w(200);
ok('4a. com o guia fechado, o botão fica no fim do Início', $('.ini').lastElementChild.contains($('[data-tr="abrir"]')));
localStorage.setItem('mesa-treino', 'feito'); render(true); await w(100); ok('4b. depois de treinar, o botão ganha ✓', /✓/.test($('[data-tr="abrir"]').textContent));
$$('button').find(x => x.textContent.trim() === 'Jogador').click(); await w(400); ok('5. o jogador não vê o convite', !$('[data-tr]'));
$$('button').find(x => x.textContent.trim() === 'Mestre').click(); await w(400);
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 400) : String(e)); }
TREINO.perguntar(); setTimeout(() => $('[data-tr="ir"]').click(), 400);
return R;
/* == segue == */
const Q = {}, w = ms => new Promise(r => setTimeout(r, ms)), ok = (k, v, obs) => { Q[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
for (let i = 0; i < 40 && !TREINO.teste.X.pronto; i++) await w(100);
ok('6a. "Começar o treino" recarrega já no treino', TREINO.on && TREINO.teste.X.pronto && /Conheça a cena/.test(document.getElementById('treino').textContent));
document.querySelector('#treino [data-tr="ok"]').click(); await w(100); TREINO.teste.X.fim = true; TREINO.teste.tique();
setTimeout(() => document.querySelector('#treino [data-tr="denovo"]').click(), 400);
return Q;
/* == segue == */
const Q = {}, w = ms => new Promise(r => setTimeout(r, ms)), ok = (k, v, obs) => { Q[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
for (let i = 0; i < 40 && !TREINO.teste.X.pronto; i++) await w(100);
ok('6b. "Treinar de novo" começa outro treino do zero', TREINO.on && TREINO.teste.X.k === 'mapa');
setTimeout(() => document.querySelector('.notice [data-tr="sair"]').click(), 400);
return Q;
/* == segue == */
const Q = {}, ok = (k, v, obs) => { Q[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
ok('6c. "Voltar para a minha mesa" sai do treino', !TREINO.on && !document.getElementById('treino') && !S.chars.some(c => /^treino-/.test(c.id)));
ok('6d. e a mesa está como antes (item do Homebrew e guia)', !!localStorage.getItem('mesa-homebrew-demo') && JSON.parse(localStorage.getItem('mesa-guia-mestre')).modo === 'sozinho');
return Q;
