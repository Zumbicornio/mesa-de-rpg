/* "🗑️ Apagar diários antigos" na aba Diário do mestre (pedido de 25/12): marca sessões encerradas e apaga cada uma inteira
   (sessão, diário escrito, eventos e segredos), com confirmação; a lápide sessoes/_apagadas impede que os eventos guardados pelos jogadores voltem. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const verComo = async q => { document.body.click(); $$('#badges button').find(b => b.textContent.trim() === q).click(); await w(500); };
const clica = async (s, ms = 300) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const toast_ = () => ($('#toast') || {}).textContent || '';
const demo = () => JSON.parse(localStorage.getItem('mesa-diario-demo') || '{}');
const aba = async () => { entrarAba('diario'); render(true); await w(300); };
const lista = () => $$('[data-drap]').map(x => x.dataset.drap);
const temDocs = sid => ['sessoes/', 'diarios/', 'diariosMestre/', 'eventosArq/', 'eventosMestre/'].filter(p => (p + sid) in demo()).map(p => p.slice(0, -1));
try {
await verComo('Mestre');
const cid = S.chars.find(c => c.ownerId === 'demo-jogador').id;
/* sessão A: só uma anotação */
const sA = await DIARIO.iniciar('Sessão velha 1'); await w(200); DIARIO.anotar({texto:'MARCA-A o vilão fugiu.'}); await w(400); await DIARIO.encerrar(); await w(200);
/* sessão B: evento do jogador, segredo do mestre e diário salvo */
const sB = await DIARIO.iniciar('Sessão velha 2'); await w(200);
await verComo('Jogador'); await enviarMudanca(S.chars.find(c => c.id === cid), 'item', {acao:'add', nome:'Lâmina B', qtd:'1'}); await w(500);
await verComo('Mestre'); await w(700);
DIARIO.anotar({texto:'MARCA-B segredo do mestre.'}); await w(400);
await DIARIO.encerrar(); await w(200);
await DIARIO.gerarRascunho(sB.id); await w(300); DIARIO.rascunho().resumo = 'Diário da sessão B: a lâmina apareceu.'; const sv = await DIARIO.salvarDiario(); await w(300);
/* sessão C: aberta */
const sC = await DIARIO.iniciar('Sessão de hoje'); await w(300);
ok('0. três sessões; a B com diário salvo, o evento do jogador e o segredo', sv && sv.ok && ('diarios/' + sB.id) in demo() && DIARIO.eventosDe(sB.id).some(e => /Lâmina B/.test(e.texto || '')) && DIARIO.eventosDe(sB.id).some(e => /MARCA-B/.test(e.texto || '')), JSON.stringify(sv));
await verComo('Jogador'); await aba();
ok('0b. o jogador lê o diário da B e não vê o quadro de apagar', /Diário da sessão B/.test(document.body.textContent) && !$('.dr-ap-p'));
await verComo('Mestre'); await aba();

/* 1. o quadro */
ok('1a. "🗑️ Apagar diários antigos" lista só as encerradas (A e B), a B "com diário"', !!$('.dr-ap-p') && lista().sort().join() === [sA.id, sB.id].sort().join() && /Sessão velha 2 .*com diário/.test($('.dr-ap-p').textContent) && /2 sessões encerradas/.test($('.dr-ap-p summary').textContent), lista().join());
{ const d = $('.dr-ap-p'); d.open = true; d.dispatchEvent(new Event('toggle')); await w(100); }
ok('1b. nada marcado: "Apagar as marcadas" desligado', $('[data-act="dr-ap"]') && $('[data-act="dr-ap"]').disabled);
await clica(`[data-drap="${sB.id}"]`);
ok('1c. marcar a B: o botão diz quantas e o quadro continua aberto depois de redesenhar', /Apagar as marcadas \(1\)/.test($('[data-act="dr-ap"]').textContent) && !$('[data-act="dr-ap"]').disabled && $('.dr-ap-p').open);
await clica('[data-act="dr-ap"]');
ok('1d. pede confirmação, avisa do backup', /Apagar 1 sessão\?/.test($('.dr-ap-conf').textContent) && /Mestre › Backup/.test($('.dr-ap-conf').textContent) && !!$('[data-act="dr-ap-sim"]'));
await clica('[data-act="dr-ap-nao"]');
ok('1e. Cancelar: nada apagado e a B continua marcada', !$('.dr-ap-conf') && temDocs(sB.id).length === 5 && $(`[data-drap="${sB.id}"]`).checked, temDocs(sB.id).join());

/* 2. apagar a B */
await clica('[data-act="dr-ap"]'); await clica('[data-act="dr-ap-sim"]', 900);
ok('2a. a B some inteira do banco (sessão, diário, só mestre, eventos, segredos)', temDocs(sB.id).length === 0 && !DIARIO.sessoes().some(s => s.id === sB.id) && /Sessão apagada do diário/.test(toast_()), temDocs(sB.id).join() + ' · ' + toast_());
ok('2b. a lápide guarda a B; A e C continuam; a lista mostra só a A', ((demo()['sessoes/_apagadas'] || {}).lista || []).some(x => x.id === sB.id) && DIARIO.sessoes().some(s => s.id === sA.id) && DIARIO.sessoes().some(s => s.id === sC.id) && lista().join() === sA.id, lista().join());
ok('2c. a B não aparece mais na escolha de sessão nem no diário', !$$('[data-drf="ver"] option').some(o => o.value === sB.id) && !DIARIO.diarios().some(d => d.sid === sB.id));
/* o evento da B continua guardado no aparelho do jogador: não pode voltar nem criar sessão nova */
const buf = (demo()['eventos/demo-jogador'] || {}).lista || [];
await verComo('Jogador'); await enviarMudanca(S.chars.find(c => c.id === cid), 'item', {acao:'add', nome:'Lâmina C', qtd:'1'}); await w(500);
await verComo('Mestre'); await w(800);
ok('2d. eventos guardados da B não voltam e não criam sessão; o novo vai para a C', buf.some(e => e.sessao === sB.id) && !(('eventosArq/' + sB.id) in demo()) && DIARIO.sessoes().length === 2 && DIARIO.eventosDe(sC.id).some(e => /Lâmina C/.test(e.texto || '')), DIARIO.sessoes().map(s => s.nome).join());
await verComo('Jogador'); await aba();
ok('2e. o jogador não vê mais o diário da B', !/Diário da sessão B/.test(document.body.textContent));
await verComo('Mestre'); await aba();

/* 3. Marcar todas e apagar a A: o quadro some (só sobra a sessão aberta) */
await clica('[data-act="dr-ap-todas"]');
ok('3a. "Marcar todas" marca as encerradas', lista().every(id => $(`[data-drap="${id}"]`).checked) && /Desmarcar todas/.test($('[data-act="dr-ap-todas"]').textContent));
await clica('[data-act="dr-ap"]'); await clica('[data-act="dr-ap-sim"]', 900);
ok('3b. a A some; sem sessões encerradas, o quadro sai da tela; a C (aberta) fica', temDocs(sA.id).length === 0 && !$('.dr-ap-p') && DIARIO.sessoes().length === 1 && DIARIO.sessoes()[0].id === sC.id && ((demo()['sessoes/_apagadas'] || {}).lista || []).length === 2, DIARIO.sessoes().map(s => s.nome).join());
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
