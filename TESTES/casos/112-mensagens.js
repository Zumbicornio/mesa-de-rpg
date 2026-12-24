/* Mensagens secretas (spec DOCUMENTOS/concorrentes-lote2.md, item 9): botão ✉️ no topo; o jogador escreve ao mestre e o mestre responde ou escreve primeiro.
   Banco: mensagens/<pessoa> {j:{…} do jogador, m:{…} dos mestres, lidoJ, lidoM, limpo}; cada ponta grava só as chaves dela (update, mescla).
   Na demonstração: localStorage 'mesa-msg-demo'; "Ver como Jogador" vira a pessoa demo-jogador. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clica = async (s, ms = 250) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const verComo = async q => { document.body.click(); $$('#badges button').find(b => b.textContent.trim() === q).click(); await w(500); };
const demo = () => JSON.parse(localStorage.getItem('mesa-msg-demo') || '{}'), conv = p => ((demo().mensagens || {})[p]) || {};
const conta = () => { const b = $('[data-msg="abrir"] .count'); return b ? +b.textContent : 0; };
const escreve = async txt => { const t = $('#msg-txt'); t.value = txt; t.dispatchEvent(new Event('input', {bubbles:true})); t.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true})); await w(400); };
const fio = () => $$('#msg-fio .msg-b').map(b => (b.classList.contains('eu') ? '>' : '<') + b.querySelector('.msg-t, .msg-b-p').textContent.trim());
const toast_ = () => ($('#toast') || {}).textContent || '';
const MT = window.MESA_MSG && MSG && MSG.teste, J = 'demo-jogador';
try {
if (!MT){ ok('0. módulo das mensagens carregado', false); return R; }
entrarAba('inicio'); render(true); await w(300);

/* 1. mestre: botão e lista dos jogadores */
ok('1a. botão ✉️ no topo, sem número', !!$('[data-msg="abrir"]') && conta() === 0);
await clica('[data-msg="abrir"]', 300);
ok('1b. abre a janela: abas Mensagens e Pistas, com o aviso de segredo', !!$('#msg .msg-box') && $$('.msg-abas button').length === 2 && /Cada jogador só vê a conversa dele/.test($('#msg').textContent));
ok('1c. lista o jogador do grupo (pelos personagens dele)', $$('.msg-pess').length === 1 && $('.msg-pess').dataset.p === J && /sem mensagens/.test($('.msg-pess').textContent), $$('.msg-pess').map(b => b.textContent).join(' | '));
await clica('[data-msg="fechar"]');
ok('1d. fecha', $('#msg').hidden);

/* 2. jogador escreve */
await verComo('Jogador');
await clica('[data-msg="abrir"]', 300);
ok('2a. jogador: a conversa dele com o mestre, com o aviso', /Só você e o mestre veem esta conversa/.test($('#msg').textContent) && !$('.msg-pess') && !!$('#msg-txt'));
await escreve('Vou roubar a bolsa do mercador.');
const d1 = conv(J), j1 = Object.values(d1.j || {});
ok('2b. Enter envia: vai para j.<id> do documento dele', j1.length === 1 && j1[0].txt === 'Vou roubar a bolsa do mercador.' && !d1.m && fio().join() === '>Vou roubar a bolsa do mercador.', JSON.stringify(d1));
ok('2c. o campo fica vazio para a próxima', $('#msg-txt').value === '');
await clica('[data-msg="fechar"]');

/* 3. mestre vê, abre e responde */
await verComo('Mestre');
ok('3a. mestre: ✉️ com 1 não lida', conta() === 1, String(conta()));
await clica('[data-msg="abrir"]', 300);
ok('3b. na lista: o jogador com 1 e o começo da mensagem', /1/.test(($('.msg-pess .count') || {}).textContent || '') && /Vou roubar a bolsa/.test($('.msg-pess').textContent));
await clica(`[data-msg="conv"][data-p="${J}"]`, 400);
ok('3c. abre a conversa: a mensagem do jogador; marcada como lida', fio().join() === '<Vou roubar a bolsa do mercador.' && conv(J).lidoM >= j1[0].at && conta() === 0, String(conta()));
await escreve('Teste de Prestidigitação, CD 14. Ninguém mais sabe.');
const d2 = conv(J);
ok('3d. a resposta vai para m.<id>, e a do jogador continua lá', Object.keys(d2.j || {}).length === 1 && Object.values(d2.m || {}).length === 1 && Object.values(d2.m)[0].txt.startsWith('Teste de Prestidigitação') && fio().length === 2, JSON.stringify(d2));
await clica('[data-msg="conv"][data-p=""]', 250);
ok('3e. "← Todos" volta à lista', $$('.msg-pess').length === 1);
await clica('[data-msg="fechar"]');

/* 4. jogador recebe */
await verComo('Jogador');
ok('4a. jogador: ✉️ com 1 não lida', conta() === 1, String(conta()));
await clica('[data-msg="abrir"]', 400);
ok('4b. vê a resposta do mestre; marcada como lida', fio().join(' / ') === '>Vou roubar a bolsa do mercador. / <Teste de Prestidigitação, CD 14. Ninguém mais sabe.' && conta() === 0 && conv(J).lidoJ > 0, fio().join(' / '));
await clica('[data-msg="fechar"]');

/* 5. chega de outra aba com a janela fechada: aviso e número */
{ const d = demo(); d.mensagens[J].m.gx1 = {txt:'Outra coisa: o mercador percebeu.', at:Date.now(), por:'demo-mestre'}; localStorage.setItem('mesa-msg-demo', JSON.stringify(d));
  window.dispatchEvent(new StorageEvent('storage', {key:'mesa-msg-demo'})); await w(300); }
ok('5. mensagem nova chegando: aviso "Mensagem nova do mestre" e ✉️ com 1', /Mensagem nova do mestre/.test(toast_()) && conta() === 1, toast_() + ' · ' + conta());

/* 6. segredo: o jogador só lê o documento dele */
{ const d = demo(); d.mensagens['outro-jogador'] = {j:{gy1:{txt:'segredo de outro', at:Date.now()}}}; localStorage.setItem('mesa-msg-demo', JSON.stringify(d));
  window.dispatchEvent(new StorageEvent('storage', {key:'mesa-msg-demo'})); await w(300); }
ok('6. jogador: só a conversa dele chega (a de outro jogador não)', Object.keys(MT.estado().docs).join() === J, Object.keys(MT.estado().docs).join());

/* 7. mestre apaga a conversa */
await verComo('Mestre');
await clica('[data-msg="abrir"]', 300);
ok('7a. mestre vê as duas conversas (a de outro que escreveu também)', $$('.msg-pess').length === 2);
await clica(`[data-msg="conv"][data-p="${J}"]`, 300);
await clica('[data-msg="limpar"]', 250);
ok('7b. apagar pede confirmação', !!$('[data-msg="limpar"][data-ok="1"]'));
await clica('[data-msg="limpar"][data-ok="1"]', 400);
ok('7c. conversa apagada: documento regravado com limpo, sem mensagens', !conv(J).j && !conv(J).m && conv(J).limpo > 0 && !$('#msg-fio'), JSON.stringify(conv(J)));
await clica('[data-msg="fechar"]');

/* 8. Esc fecha */
await clica('[data-msg="abrir"]', 250);
document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); await w(200);
ok('8. Esc fecha a janela', $('#msg').hidden);
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
