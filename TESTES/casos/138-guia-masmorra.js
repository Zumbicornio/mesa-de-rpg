/* Criar masmorra com ajuda (mesa-guia-mestre.js, pedido de 27/12): a pergunta da primeira vez, as 8 etapas, as escolhas valem no gerador, a mesma
   masmorra do formulário para a mesma semente, conferência das salas, salvar e marcar para hoje. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clica = async (s, ms = 250) => { const b = $(s); if (!b) throw new Error('sem ' + s); b.click(); await w(ms); };
const muda = async (s, v) => { const e = $(s); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true})); await w(150); };
const et = () => ($('[data-gz-passo]') || {dataset:{}}).dataset.gzPasso, G = () => MAS.guiaZ(), prox = () => clica('[data-gz="prox"]');
try {
entrarAba('masmorras'); render(true); await w(500); await clica('[data-act="gen-ir"]', 400);
ok('1a. primeira vez: a pergunta aparece no gerador, com o formulário', S.aba === 'homebrew' && !!$('.gz-per') && !!$('[data-act="gerar"]') && !$('#mapa'));
await clica('[data-gz="sozinho"]');
ok('1b. "Faço sozinho": fica só o botão', !$('.gz-per') && /com ajuda/.test($('[data-gz="abrir"]').textContent) && !!$('[data-act="gerar"]'));
await clica('[data-gz="abrir"]');
ok('1c. com ajuda: começa pelo lugar, sem o formulário nem o mapa', et() === 'lugar' && !$('[data-act="gerar"]') && !$('#mapa'));
{ const n = $$('[data-campo="tema"]').length, sem = $$('[data-campo="tema"]').filter(b => !b.querySelector('span').textContent.trim()).map(b => b.dataset.v); ok('2a. todos os temas, cada um com a sua frase', n >= 13 && !sem.length, n + ' ' + sem.join()); }
await clica('[data-campo="tema"][data-v="floresta"]'); await prox();
ok('2b. campo aberto não pergunta os andares', et() === 'tamanho' && !$('#gz-andares') && /um andar só/.test($('.gz').textContent));
await clica('[data-gz="volta"]'); await clica('[data-campo="tema"][data-v="covil"]'); await prox();
await clica('[data-campo="tamanho"][data-v="pequena"]'); await muda('#gz-andares', '2'); await prox();
ok('3a. grupo: usa as fichas', et() === 'grupo' && !$('[data-act="usar-grupo"]').disabled);
await clica('[data-act="usar-grupo"]'); const nPj = elegiveis().filter(c => !isMasterId(c.ownerId)).length;
ok('3b. quantidade vem das fichas', +$('#gz-jog').value === Math.min(8, nPj), $('#gz-jog').value + ' de ' + nPj);
await muda('#gz-nivel', '3'); await muda('#gz-jog', '4'); await prox();
await clica('[data-campo="ritmo"][data-v="leve"]'); ok('4. combates: a escolha fica marcada', $('[data-campo="ritmo"][data-v="leve"]').getAttribute('aria-pressed') === 'true' && $$('.gz [aria-pressed="true"]').length === 1); await prox();
await clica('[data-campo="itens"][data-v="muitos"]'); await prox();
{ const t = $('.gm-rev').innerText; ok('5a. a revisão mostra tudo o que foi escolhido', /Covil goblinoide/.test(t) && /Pequena.*2 andares/.test(t) && /nível 3, 4 personagens/.test(t) && /Leve/.test(t) && /Muitos/.test(t), t.replace(/\n+/g, ' | ')); }
await clica('.gm-rev [data-k="combates"]'); ok('5b. "Mudar" volta à etapa', et() === 'combates'); await prox(); await prox();
await muda('#gz-sem', 'guia-teste'); await muda('#gz-nome', 'Toca do Guia');
await clica('[data-act="gerar"]', 500);
if (et() === 'gerar'){ ok('5c. masmorra aberta sem salvar: avisa antes de trocar', /alterações não salvas/.test($('.gz').textContent)); await clica('[data-act="gerar"]', 700); }
const d = MAS.mt.cur();
ok('6a. gerou com as escolhas', d.nome === 'Toca do Guia' && d.params.tema === 'covil' && d.params.tamanho === 'pequena' && d.params.nivel === 3 && d.params.jogadores === 4 && d.params.ritmo === 'leve' && d.params.itens === 'muitos' && d.andares.length === 2, JSON.stringify(d.params));
ok('6b. etapa de conferir, com o mapa embaixo', S.aba === 'masmorras' && et() === 'conferir' && !!$('#mapa'));
{ const n = d.andares.reduce((t, A) => t + A.salas.length, 0), e = d.andares.reduce((t, A) => t + A.salas.filter(s => s.encontro).length, 0); ok('6c. conta as salas e os encontros de todos os andares', new RegExp(n + ' salas e ' + e + ' encontros').test($('.gz').textContent), n + ' / ' + e); }
await clica('.gz [data-act="sel"][data-i="0"]'); ok('6d. "Abrir a sala 1" abre a sala e o guia continua', /^1\. /.test($('.mas .side h2').textContent) && et() === 'conferir');
await prox(); await clica('.gz [data-act="salvar"]', 900);
ok('7a. salvar pelo guia', /Masmorra salva/.test($('.gz').textContent) && MAS.lista().length === 1 && !$('.gz [data-act="salvar"]'));
await clica('.gz [data-act="sessao"]', 900);
ok('7b. marcar para hoje pelo guia', /sessão de hoje/.test($('.gz').textContent) && MAS.sessao() && MAS.sessao().nome === 'Toca do Guia' && !$('.gz [data-act="sessao"]'));
await clica('[data-gz="fim"]'); ok('7c. concluir volta à tela normal', !$('.gz') && !!$('#mapa') && !!$('[data-act="gen-ir"]'));

localStorage.removeItem('mesa-guia-masmorra'); render(true); await w(200);
ok('7d. nada do guia nem do gerador na aba Masmorras', !$('.gz-per') && !$('[data-gz]') && !$('[data-act="gerar"]'));
localStorage.setItem('mesa-guia-masmorra', '1');

/* mesma semente no formulário = mesma masmorra */
const limpa = x => JSON.stringify(x.andares.map(A => [A.mapa.grid, A.salas.map(s => [s.nome, s.tipo, s.encontro, s.tesouro && s.tesouro.itens])])), A = limpa(d);
await clica('[data-act="gen-ir"]', 400); await clica('[data-act="gerar"]', 500); if (MAS.mt.cur() === d) await clica('[data-act="gerar"]', 500);
ok('8. o formulário, com a mesma semente, dá a mesma masmorra', MAS.mt.cur() !== d && limpa(MAS.mt.cur()) === A);
/* gerar com ajuda e abrir outra coisa no lugar: o guia sai de cena */
await clica('[data-act="gen-ir"]', 400); await clica('[data-gz="abrir"]'); for (let i = 0; i < 5; i++) await prox();
await clica('[data-act="gerar"]', 500); if (et() === 'gerar') await clica('[data-act="gerar"]', 500);
ok('9a. de novo na etapa de conferir', et() === 'conferir');
await clica('[data-gz="volta"]', 400); ok('9a2. "Mudar as escolhas" volta ao gerador, na revisão', S.aba === 'homebrew' && et() === 'gerar'); await clica('[data-act="gerar"]', 500); if (et() === 'gerar') await clica('[data-act="gerar"]', 500);
await clica('[data-act="tab"][data-tab="salvas"]'); ok('9b. a lista das salvas não mostra o guia', !$('.gz'));
await clica('[data-act="tab"][data-tab="gerar"]'); ok('9c. voltando, o guia continua', et() === 'conferir');
G().estado().feita = 'outra'; render(true); await w(200); ok('9d. outra masmorra aberta: o guia sai', !$('.gz') && !!$('#mapa'));
await clica('[data-act="gen-ir"]', 400); await clica('[data-gz="abrir"]'); await clica('[data-gz="sair"]'); ok('10. "Ir para o formulário completo" abre o formulário', !$('.gz') && !!$('#p-tema') && !!$('[data-act="gerar"]'));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
