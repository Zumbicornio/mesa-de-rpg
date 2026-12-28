/* Combate de treino (mesa-treino.js, pedido de 28/12): treino: sim
   Segue o cartão do começo ao fim tocando só onde a borda brilhante manda, e confere que nada sai do treino: o localStorage de verdade não muda,
   o banco (window.claude.use) nunca é chamado e, ao recarregar, a página volta para a mesa.
   antes: window.__usos = []; window.claude = {outra:7, use(n){ window.__usos.push(n); return Promise.resolve(null); }}; */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), CFG = window.MESA_TREINO_CFG;
const foto = () => { const o = {}; for (let i = 0; i < CFG.real.length; i++){ const k = CFG.real.key(i); if (k !== 'mesa-treino') o[k] = CFG.real.getItem(k); } return JSON.stringify(o); };
try {
const X = TREINO.teste.X, antes = foto();
for (let i = 0; i < 40 && !X.pronto; i++) await w(100);
await w(500);
ok('1a. a página abriu no treino, com as duas fichas de mentira', CFG.on && X.pronto && S.mode === 'local' && S.chars.map(c => c.id).sort().join() === 'treino-lia,treino-toren', S.chars.map(c => c.nome).join(', '));
ok('1b. o banco, os arquivos e a IA ficam escondidos; o resto do objeto continua', typeof window.claude.use !== 'function' && window.claude.outra === 7);
ok('1c. aviso e etiqueta de treino na tela', /tudo aqui é de mentira/.test($('.notice').textContent) && /Treino/.test($('#badges').textContent));
ok('1d. masmorra aberta, com dois goblins e os dois personagens no mapa', MAS.tok.monstrosPv(X.mid).length === 2 && MAS.tok.lista().filter(t => t.pj).length === 2, MAS.tok.monstrosPv(X.mid).map(t => t.nome + ' ' + t.pv).join(', '));
ok('1e. o cartão começa pela cena', X.k === 'mapa' && /Conheça a cena/.test($('#treino').textContent));
$('#treino [data-tr="ok"]').click(); await w(200);

/* segue o cartão até o fim: só clica no alvo que brilha */
const vistos = [], pulos = {}; let cond = false, parado = 0, ultimo = '', semAlvo = [];
for (let i = 0; i < 500 && X.k !== 'fim'; i++){
  TREINO.teste.tique(); const k = X.k; if (vistos[vistos.length - 1] !== k) vistos.push(k);
  const a = $('.tr-alvo'), sinal = k + '|' + X.turno + '|' + (a ? a.outerHTML.slice(0, 160) : '') + '|' + rolFeed().length; parado = sinal === ultimo ? parado + 1 : 0; ultimo = sinal; if (parado > 30) break;
  if (k.startsWith('espera') || k === 'abrindo'){ await w(300); continue; }
  if (k === 'caidos'){ S.chars.forEach(c => changeEstado(c, e => { e.dano = 0; })); await w(300); continue; }
  if (k === 'turno' && !cond && /\+🩹/.test($('#treino').textContent)){ cond = true; EF.aplicar({tipo:'condicao', k:'caido', visivel:true}, [{tipo:'mon', id:'g1', nome:'Goblin Lacaio 1', mid:X.mid}], {quieto:true}); await w(300); continue; }
  if (!a){ if (!semAlvo.includes(k)) semAlvo.push(k); await w(200); continue; }
  a.click(); await w(k === 'monstro' || k === 'aprovar' ? 350 : 250);
}
const passou = vistos.filter((k, i) => vistos.indexOf(k) === i);
ok('2a. seguir só a borda brilhante leva até o fim', X.k === 'fim', passou.join(' → ') + (X.k === 'fim' ? '' : ' · parou em ' + X.k + ' · ' + ($('#treino') || {}).innerText));
ok('2b. toda etapa com toque teve a borda no lugar', !semAlvo.length, semAlvo.join());
ok('2c. passou por aprovar, dano, goblin e defesa', ['iniciativa', 'rolarpor', 'comecar', 'aprovar', 'dano', 'monstro', 'defesa', 'turno', 'encerrar', 'tesouro'].every(k => passou.includes(k)), passou.join());
const falta = TREINO.tarefas.filter(([k]) => !X.feitos.has(k) && k !== 'condicao').map(x => x[0]);
ok('2d. a lista do cartão ficou completa', !falta.length, falta.join() || [...X.feitos].join());
ok('2e. o cartão avisa que terminou e oferece voltar', /Treino completo/.test($('#treino').textContent) && !!$('#treino [data-tr="sair"]') && !!$('#treino [data-tr="denovo"]'));

/* outras telas durante o treino */
X.fim = false; X.comecou = 0;
entrarAba('diario'); render(true); TREINO.teste.tique(); ok('3a. noutra aba, o cartão chama de volta', X.k === 'voltar'); $('#treino [data-tr="voltar"]').click(); await w(300);
ok('3b. e volta para a masmorra', S.aba === 'masmorras' && X.k !== 'voltar');
[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Jogador').click(); await w(500); TREINO.teste.tique();
ok('3c. vendo como jogador, o cartão explica como voltar', X.k === 'jogador' && $('.tr-alvo') && $('.tr-alvo').dataset.v === 'mestre'); $('.tr-alvo').click(); await w(400);
entrarAba('mestres'); S.mcfg = 'arquivos'; render(true); await w(300);
ok('3d. limpeza de arquivos não alcança os arquivos de verdade', !window.__usos.length);

ok('4a. nada foi pedido à plataforma (banco, arquivos, IA)', !window.__usos.length, window.__usos.join());
ok('4b. o localStorage de verdade não mudou', foto() === antes);
ok('4c. só o ✓ do treino ficou guardado', CFG.real.getItem('mesa-treino') === 'feito');
const probs = JSON.parse(localStorage.getItem('mesa-problemas') || '[]'); ok('4d. nenhum problema registrado durante o treino', !probs.length, probs.map(p => p.onde + ': ' + p.msg).join(' | '));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 400) : String(e)); }
return R;
/* == recarrega == */
const Q = {}; const ok = (k, v, obs) => { Q[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
{ const m = document.getElementById('msg'); ok('6. a camada das mensagens fechada não cobre a página (toques reais)', m.hidden && getComputedStyle(m).display === 'none'); }
ok('5a. recarregar volta para a mesa de verdade', !window.MESA_TREINO_CFG.on && !document.getElementById('treino') && !S.chars.some(c => /^treino-/.test(c.id)));
ok('5b. sem masmorra nem token do treino', !/Combate de treino/.test(localStorage.getItem('gerador-masmorras-demo') || '') && !/Goblin Lacaio/.test(localStorage.getItem('mesa-tokens-demo') || ''));
ok('5c. o banco volta a ser procurado', window.__usos.includes('db'), window.__usos.join());
return Q;
