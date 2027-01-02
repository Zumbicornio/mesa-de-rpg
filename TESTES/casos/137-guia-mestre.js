/* Guia do mestre no Início (mesa-guia-mestre.js, pedido de 27/12): a pergunta da primeira vez, 10 passos, ✓ sozinho, feito à mão, pular, fechar e
   reabrir, progresso guardado no aparelho, botões que levam ao lugar certo e o jogador sem guia. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clica = async (s, ms = 250) => { const b = $(s); if (!b) throw new Error('sem ' + s); b.click(); await w(ms); };
const ini = async () => { entrarAba('inicio'); render(true); await w(200); };
const f = () => GUIAM.estado().feitos;
try {
await ini();
ok('1a. primeira vez: pergunta "Quero ajuda" ou "Já sei mestrar", sem tapar o Início', $$('[data-gm="modo"]').length === 2 && /Precisa de você/.test($('#app').innerText) && !$('.gm-passo'));
await clica('[data-gm="modo"][data-m="sozinho"]');
ok('1b. "Já sei mestrar" fecha e deixa o botão no fim do Início', !$('.gm') && /Abrir o guia/.test($('.ini [data-gm="modo"]').textContent) && $('.ini').lastElementChild.contains($('[data-gm="modo"]')));
await clica('[data-gm="modo"][data-m="guiado"]');
ok('1c. o guia abre com 10 passos em 3 fases', $$('.gm-passo').length === 10 && $$('.gm-fase').length === 3 && GUIAM.PASSOS.length === 10);
ok('1d. um passo aberto por vez, e é um que falta', $$('.gm-passo.on').length === 1 && !$('.gm-passo.on.ok'), GUIAM.estado().passo);
ok('2a. fichas de jogador na mesa: convidar e fichas ganham ✓ sozinhos', f().convidar === 'auto' && f().fichas === 'auto', JSON.stringify(f()));
ok('2b. sem masmorra salva nem combate: sem ✓', !f().masmorra && !f().marcar && !f().combate && !f().tesouro && !f().encerrar);

/* à mão, pular e desmarcar */
const abre = async k => { if (GUIAM.estado().passo !== k) await clica(`[data-gm="passo"][data-k="${k}"]`); };
await abre('aventura'); await clica('[data-gm="feito"]');
ok('3a. "Marcar como feito" e vai para o próximo que falta', f().aventura === 'mao' && GUIAM.estado().passo === 'masmorra', GUIAM.estado().passo);
await abre('aventura'); await clica('[data-gm="desfazer"]');
ok('3b. dá para desmarcar', !f().aventura);
await abre('tesouro'); await clica('[data-gm="pular"]');
ok('3c. pular não conta como feito', f().tesouro === 'pulou' && /2 de 10/.test($('.gm').innerText), ($('.gm').innerText.match(/\d+ de 10[^\n]*/) || [])[0]);

/* explicação continua aberta quando a tela é redesenhada */
await abre('testes'); $('.gm-expl').open = true; await w(100); render(true); await w(100);
ok('4a. "O que isso significa?" continua aberto', $('.gm-expl').open);
ok('4b. as CDs do livro de regras livre', /Fácil 10, média 15, difícil 20/.test($('.gm-expl').textContent));

/* botões de todos os passos levam a abas que existem */
const ruins = [];
for (const p of GUIAM.PASSOS) for (const [rot, aba, tab] of p.ir){ if (aba[0] === '@') continue; await ini(); await abre(p.k); const b = $$('.gm-passo.on [data-gm="ir"]').find(x => x.textContent === rot); if (!b){ ruins.push(p.k + ': ' + rot); continue; } b.click(); await w(120); if (S.aba !== aba || (tab && S.tab !== tab)) ruins.push(p.k + ' → ' + S.aba); }
ok('5a. cada botão abre a aba certa', !ruins.length, ruins.join());
await ini(); await abre('masmorra'); await clica('[data-gm="ir"][data-aba="@masmorra"]', 400);
ok('5b. "Criar masmorra com ajuda" abre a criação guiada', S.aba === 'homebrew' && $('[data-gz-passo="lugar"]'));

/* o que acontece na mesa dá o ✓, em qualquer aba */
await clica('[data-gz="sair"]'); await ini(); await abre('masmorra'); await clica('[data-gm="ir"][data-aba="@gerador"]', 400); ok('5c. "Ir ao Gerador" abre o formulário', S.aba === 'homebrew' && !!$('[data-act="gerar"]'));
entrarAba('masmorras'); render(true); await w(400); $$('button').find(x => x.textContent.trim() === 'Salvar').click(); await w(800);
ok('6a. masmorra salva: ✓', f().masmorra === 'auto' && !f().marcar);
await clica('[data-act="sessao"]', 900);
ok('6b. marcada para hoje: ✓', f().marcar === 'auto');
if (!DIARIO.sessaoAtiva()) await DIARIO.iniciar('Guia'); await w(100); render(true);
ok('6c. sessão aberta: ✓', f().sessao === 'auto');
{ const d = MAS.mt.cur(), i = d.salas.findIndex(s => s.encontro); await clica(`[data-act="sel"][data-i="${i}"]`).catch(() => {}); if (!$('[data-act="cmb-come"]')){ const b = $('[data-act="mini-aba"][data-k="eventos"]'); if (b){ b.click(); await w(250); } }
  await clica('[data-act="cmb-come"]', 700); ok('6d. "Rolar iniciativa": ✓ no combate', f().combate === 'auto'); }
{ const t = MAS.mt.cur(), i = t.salas.findIndex(s => s.tesouro); t.salas[i].tesouro.bau = Date.now(); $('[data-act="salvar"]').click(); await w(800); render(true); await w(100);
  ok('6e. tesouro no baú: o passo pulado vira ✓', f().tesouro === 'auto', f().tesouro); }
await DIARIO.encerrar(); render(true); await w(100);
ok('6f. sessão encerrada sem diário ainda não conta', !f().encerrar);
await DIARIO.dispensar(DIARIO.sessoes()[0].id, true); render(true); await w(100);
ok('6g. diário resolvido: ✓', f().encerrar === 'auto');
ok('7. o progresso fica guardado neste aparelho', JSON.parse(localStorage.getItem('mesa-guia-mestre')).feitos.marcar === 'auto');
await ini(); for (const p of GUIAM.PASSOS) if (!f()[p.k]){ await abre(p.k); await clica('[data-gm="feito"]'); }
ok('8. tudo feito: aviso de fim', /10 de 10/.test($('.gm').innerText) && /passou por todo o roteiro/.test($('.gm').innerText));
$$('button').find(b => b.textContent.trim() === 'Jogador').click(); await w(500);
ok('9. o jogador não vê o guia', !$('.gm') && !$('[data-gm]') && !$('[data-gz]'));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
