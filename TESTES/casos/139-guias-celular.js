/* Guias do mestre no celular (tela: 390x844): nada passa da largura e os botões dos passos têm tamanho para o dedo. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms)), ruins = [];
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const mede = nome => { const L = innerWidth; if (document.documentElement.scrollWidth > L + 1) ruins.push(nome + ' página ' + document.documentElement.scrollWidth); $$('.gm *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.right > L + 1) ruins.push(nome + ' ' + e.className); }); };
try {
entrarAba('inicio'); render(true); await w(300); mede('pergunta'); $('[data-gm="modo"][data-m="guiado"]').click(); await w(300);
for (const p of GUIAM.PASSOS){ GUIAM.estado().passo = p.k; render(true); await w(60); $('.gm-expl').open = true; await w(40); mede(p.k); }
ok('1. guia do mestre: os 10 passos cabem na tela', !ruins.length, ruins.slice(0, 4).join(' | '));
ok('2. cabeçalhos com 44 px ou mais', $$('.gm-cab').every(b => b.getBoundingClientRect().height >= 44));
ruins.length = 0; entrarAba('masmorras'); render(true); await w(400); $('[data-act="gen-ir"]').click(); await w(300); mede('gerador'); $('[data-gz="abrir"]').click(); await w(300);
for (let i = 0; i < 8; i++){ const e = $('.gm-expl'); if (e) e.open = true; await w(60); mede($('[data-gz-passo]').dataset.gzPasso); if (i === 5){ $('[data-act="gerar"]').click(); await w(500); if ($('[data-gz-passo="gerar"]')){ $('[data-act="gerar"]').click(); await w(600); } } else if (i < 7){ $('[data-gz="prox"]').click(); await w(250); } }
ok('3. masmorra com ajuda: as 8 etapas cabem na tela', !ruins.length && !!$('[data-gz-passo="usar"]'), ruins.slice(0, 4).join(' | '));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 400) : String(e)); }
return R;
