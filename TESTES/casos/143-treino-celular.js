/* Combate de treino no celular (tela: 390x844; treino: sim): o cartão cabe, não passa por cima da barra nem do que "Mostrar onde" revela. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
try {
const X = TREINO.teste.X; for (let i = 0; i < 40 && !X.pronto; i++) await w(100); await w(500);
const ruins = [], mede = k => { const c = $('#treino').getBoundingClientRect(), n = $('#nav').getBoundingClientRect(); if (document.documentElement.scrollWidth > 391) ruins.push(k + ' largura ' + document.documentElement.scrollWidth); if (c.right > 391 || c.bottom > n.top + 1 || c.height > innerHeight * .36) ruins.push(k + ' cartão ' + Math.round(c.top) + '–' + Math.round(c.bottom)); };
mede('mapa'); $('#treino [data-tr="ok"]').click(); await w(200);
const tampados = [], vistos = new Set();
for (let i = 0; i < 160 && vistos.size < 9 && X.k !== 'fim'; i++){
  TREINO.teste.tique(); const k = X.k; if (/^espera|abrindo/.test(k)){ await w(300); continue; } if (k === 'caidos') break;
  const a = $('.tr-alvo'); if (!a){ await w(200); continue; }
  if (!vistos.has(k)){ vistos.add(k); mede(k); $('#treino [data-tr="mostrar"]').click(); await w(150); TREINO.teste.tique(); const e = $('.tr-alvo'), r = e.getBoundingClientRect(), p = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!p || !(e.contains(p) || p.contains(e))) tampados.push(k + ' por ' + (p && (p.id || p.className)) + ' em ' + Math.round(r.top)); }
  $('.tr-alvo').click(); await w(300);
}
ok('1. o cartão cabe na tela, acima da barra de abas', !ruins.length, ruins.slice(0, 4).join(' | '));
ok('2. "Mostrar onde" deixa o lugar do toque à vista', !tampados.length && vistos.size >= 7, tampados.join(' | ') || [...vistos].join());
$('#treino [data-tr="recolher"]').click(); await w(100); ok('3. recolhido vira um botão pequeno', $('#treino').getBoundingClientRect().height < 60 && !!$('#treino .tr-abre')); $('#treino .tr-abre').click(); await w(100); ok('3b. e abre de novo', !$('#treino .tr-abre'));
$('#treino [data-tr="lista"]').click(); await w(100); ok('4. a lista de passos abre dentro do cartão', document.querySelectorAll('#treino .tr-lista li').length === TREINO.tarefas.length); mede('lista'); ok('4b. e continua cabendo', !ruins.length, ruins.join());
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 400) : String(e)); }
return R;
