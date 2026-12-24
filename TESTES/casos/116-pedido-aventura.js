/* Pedido de trabalho da Loja vira aventura (pedido de 24/12): botão "📜 Gerar aventura" em cada pedido (só o mestre); pergunta o nível do grupo,
   as sessões (e os jogadores); o gerador de aventuras cria uma aventura original com o pedido como base (sem "história de origem"). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clica = async (s, ms = 300) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const pega = (sel, v, ev) => { const e = $(sel); e.value = v; e.dispatchEvent(new Event(ev, {bubbles:true})); };
const toast_ = () => ($('#toast') || {}).textContent || '';
const T = AV._teste;
try {
MESA_API.irAba('loja'); await w(300);
pega('[data-ljf="n-cidade"]', 'Vila do Teste', 'input'); pega('[data-ljf="n-riqueza"]', 'modesta', 'change'); await w(200);
await clica('[data-lj="cidade"]', 800);
await clica([...$$('.lj-card')].find(b => b.textContent.includes('Taverna')), 400);
const cards = $$('.lj-trab .panel');
ok('1a. cada pedido tem "📜 Gerar aventura" (mestre)', cards.length >= 2 && cards.every(c => c.querySelector('[data-lj="trab-av"]')), cards.length + ' pedidos');
const titulo = cards[0].querySelector('b').textContent, texto = cards[0].querySelector('p').textContent, paga = cards[0].querySelector('.paga').textContent.replace('Paga ', '');
await clica(cards[0].querySelector('[data-lj="trab-av"]'), 300);
const g = MESA_API.grupo(''), nv = Math.round(g.reduce((t, c) => t + c.nivel, 0) / g.length);
ok('1b. pergunta nível do grupo (média das fichas), sessões e jogadores', +$('#lj-av-nivel').value === nv && +$('#lj-av-sessoes').value === 2 && +$('#lj-av-jog').value === Math.min(8, g.length) && !!$('[data-lj="trab-av-ok"]'),
  $('#lj-av-nivel').value + ' / ' + $('#lj-av-sessoes').value + ' / ' + $('#lj-av-jog').value);
ok('1c. só um pedido abre o formulário por vez', $$('.lj-avped').length === 1);

/* 2. sem o Claude (demonstração): aviso, sem sair da loja */
T.S.sample = null; T.S.semIa = true;
await clica('[data-lj="trab-av-ok"]', 300);
ok('2. sem o Claude: avisa e continua na loja', /precisa do Claude/.test(toast_()) && S.aba === 'loja', toast_());

/* 3. com o Claude (simulado): cria a aventura e vai para a aba Aventuras */
const prompts = []; T.S.sample = {json: async p => { prompts.push(p); throw {code:'teste'}; }}; T.S.semIa = false; T.S.iaNegada = false;
pega('#lj-av-nivel', '5', 'input'); pega('#lj-av-sessoes', '3', 'input'); pega('#lj-av-jog', '4', 'input');
const antes = Object.keys(T.S.lista).length;
await clica('[data-lj="trab-av-ok"]', 800);
const A = Object.values(T.S.lista).find(x => x.params && x.params.pedido);
ok('3a. foi para a aba Aventuras, na aventura nova', S.aba === 'aventuras' && T.S.tela === 'ver' && !!A && T.S.atual === A.id && Object.keys(T.S.lista).length === antes + 1 && /Gerando a aventura/.test(toast_()), S.aba + ' · ' + toast_());
ok('3b. a aventura guarda o pedido, o nível 5, 3 sessões e 4 jogadores', A.params.pedido.titulo === titulo && A.params.historia === texto && A.params.pedido.paga === paga && A.params.nivel === 5 && A.params.sessoes === 3 && A.params.jogadores === 4 && A.titulo === titulo, JSON.stringify(A.params));
const p = prompts[0] || '';
ok('3c. o pedido ao Claude usa o pedido como base (com recompensa e onde foi achado)', p.includes('a partir de um pedido de trabalho') && p.includes('Pedido de trabalho (base da aventura): "' + titulo + '"') && p.includes(paga) && /Onde o grupo encontrou o pedido: .*Vila do Teste \(vila modesta\)/.test(p), p.slice(0, 300));
ok('3d. nível e sessões chegam ao Claude; sem "história" nem marca [Inventado]', p.includes('Nível inicial do grupo: 5') && p.includes('Número de sessões (um capítulo por sessão): 3') && p.includes('Use exatamente 3 capítulo(s)') && !p.includes('Fidelidade') && p.includes('não use a marca [Inventado]') && !p.includes('Marque com [Inventado]'));
ok('3e. a geração começou (o erro do Claude simulado aparece na tela da aventura)', !!T.S.ger && T.S.ger.id === A.id && T.S.ger.fim && /Geração interrompida/.test(document.body.textContent));

/* 4. aventura comum continua igual */
T.S.ger = null; T.S.tela = 'nova'; T.S.form.historia = 'Uma história qualquer de teste.'; render(true); await w(300);
prompts.length = 0; document.getElementById('av-form-nova').dispatchEvent(new Event('submit', {bubbles:true, cancelable:true})); await w(600);
const p2 = prompts[0] || '';
ok('4. aventura de uma história continua com "História ou conto", fidelidade e [Inventado]', p2.includes('História ou conto: Uma história qualquer de teste.') && p2.includes('Fidelidade à história') && p2.includes('Marque com [Inventado]') && !p2.includes('Pedido de trabalho'));

/* 5. outra geração em andamento: não começa outra */
T.S.ger = {id:'x', passos:[], fim:false}; MESA_API.irAba('loja'); await w(300);
await clica([...$$('.lj-card')].find(b => b.textContent.includes('Taverna')), 300);
await clica('.lj-trab [data-lj="trab-av"]', 250); await clica('[data-lj="trab-av-ok"]', 300);
ok('5. com outra aventura sendo gerada: avisa e não cria outra', /Já há uma aventura sendo gerada/.test(toast_()) && S.aba === 'loja', toast_());
T.S.ger = null;
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
