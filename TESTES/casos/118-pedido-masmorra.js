/* Pedido de trabalho da Loja vira masmorra (pedido de 24/12): trabalhos curtos não precisam de uma aventura inteira. Botão "🗺️ Gerar masmorra"
   em cada pedido (só o mestre), ao lado de "📜 Gerar aventura"; pergunta nível, jogadores, tema (sugerido pelo pedido) e tamanho. O QG desenha
   a planta; com o Claude, ele descreve as salas a partir do pedido. A masmorra guarda o pedido, e a loja mostra "Abrir masmorra pronta". */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clica = async (s, ms = 300) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const pega = (sel, v, ev) => { const e = $(sel); e.value = v; e.dispatchEvent(new Event(ev, {bubbles:true})); };
const toast_ = () => ($('#toast') || {}).textContent || '';
const T = AV._teste, salvas = () => (JSON.parse(localStorage.getItem('gerador-masmorras-demo') || '{}').masmorras) || {};
const espera = async (f, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms){ if (f()) return true; await w(100); } return false; };
const TEMA = {'Escolta de caravana':'ermos', 'Ratos no porão':'estalagem', 'Carga roubada':'fortaleza', 'Desaparecidos':'floresta', 'Carta selada':'ermos', 'Fera nos campos':'ermos',
  'Guarda-costas':'mansao', 'Dívida antiga':'montanha', 'Ruína explorada':'arcana', 'Lobos na estrada':'ermos', 'Resgate de refém':'fortaleza'};
const taverna = async () => { MESA_API.irAba('loja'); await w(300); if ($('[data-lj="voltar"]')) await clica('[data-lj="voltar"]', 300); await clica([...$$('.lj-card')].find(b => b.textContent.includes('Taverna')), 400); };
const cartao = t => [...$$('.lj-trab .panel')].find(c => (c.querySelector('b') || {}).textContent === t);
try {
MESA_API.irAba('loja'); await w(300);
pega('[data-ljf="n-cidade"]', 'Vila da Masmorra', 'input'); pega('[data-ljf="n-riqueza"]', 'modesta', 'change'); await w(200);
await clica('[data-lj="cidade"]', 800);
await clica([...$$('.lj-card')].find(b => b.textContent.includes('Taverna')), 400);
const cards = $$('.lj-trab .panel').filter(c => !c.classList.contains('lj-avpronta'));
ok('1a. cada pedido tem "🗺️ Gerar masmorra" ao lado de "📜 Gerar aventura" (mestre)', cards.length >= 2 && cards.every(c => c.querySelector('[data-lj="trab-mz"]') && c.querySelector('[data-lj="trab-av"]')), cards.length + ' pedidos');
const titulo = cards[0].querySelector('b').textContent, texto = cards[0].querySelector('p').textContent, paga = cards[0].querySelector('.paga').textContent.replace('Paga ', '');
await clica(cards[0].querySelector('[data-lj="trab-mz"]'), 300);
const g = MESA_API.grupo(''), nv = Math.round(g.reduce((t, c) => t + c.nivel, 0) / g.length);
ok('1b. pergunta nível (média das fichas), jogadores, tema e tamanho (pequena)', +$('#lj-mz-nivel').value === nv && +$('#lj-mz-jog').value === Math.min(8, g.length) && $('#lj-mz-tam').value === 'pequena' && $('#lj-mz-tema').options.length >= 10 && !!$('[data-lj="trab-mz-ok"]'),
  $('#lj-mz-nivel').value + ' / ' + $('#lj-mz-jog').value + ' / ' + $('#lj-mz-tema').value + ' / ' + $('#lj-mz-tam').value);
ok('1c. o tema vem do pedido', TEMA[titulo] ? $('#lj-mz-tema').value === TEMA[titulo] : !!$('#lj-mz-tema').value, titulo + ' → ' + $('#lj-mz-tema').value);
ok('1d. sem o Claude (demonstração): sem a opção do Claude, e o aviso diz que o pedido vira o nome e o gancho', !$('#lj-mz-ia') && /o pedido vira o nome e o gancho/.test($('.lj-mzped').textContent));
/* um formulário por vez */
await clica($$('.lj-trab .panel')[1].querySelector('[data-lj="trab-av"]'), 300);
const umAv = $$('.lj-avped').length === 1 && !!$('#lj-av-nivel') && !$('#lj-mz-nivel');
await clica($$('.lj-trab .panel')[0].querySelector('[data-lj="trab-mz"]'), 300);
ok('1e. só um formulário aberto por vez (aventura ou masmorra)', umAv && $$('.lj-avped').length === 1 && !!$('#lj-mz-nivel') && !$('#lj-av-nivel'));
/* o formulário guarda o que foi escolhido se a tela for refeita */
pega('#lj-mz-nivel', '2', 'input'); pega('#lj-mz-jog', '3', 'input'); pega('#lj-mz-tema', 'cripta', 'change'); pega('#lj-mz-tam', 'media', 'change');
render(true); await w(250);
ok('1f. a tela refeita mantém nível, jogadores, tema e tamanho', $('#lj-mz-nivel').value === '2' && $('#lj-mz-jog').value === '3' && $('#lj-mz-tema').value === 'cripta' && $('#lj-mz-tam').value === 'media');

/* 2. sem o Claude: o QG desenha sozinho */
const antes = Object.keys(salvas()).length;
await clica('[data-lj="trab-mz-ok"]', 300);
await espera(() => Object.keys(salvas()).length > antes);
const d1 = Object.values(salvas()).find(d => d.pedido && d.pedido.titulo === titulo);
ok('2a. criou a masmorra com o pedido (nome, gancho, recompensa, onde) e continua na loja', !!d1 && d1.nome === titulo && d1.gancho.includes(texto) && d1.gancho.includes(paga) && d1.pedido.paga === paga && /Vila da Masmorra/.test(d1.pedido.onde) && d1.pedido.ia === false && S.aba === 'loja' && /Masmorra pronta/.test(toast_()),
  d1 ? d1.nome + ' · ' + d1.gancho.slice(0, 80) : 'nenhuma');
ok('2b. nível 2, 3 jogadores, cripta, média, 1 andar, escondida dos jogadores', d1 && d1.params.nivel === 2 && d1.params.jogadores === 3 && d1.params.tema === 'cripta' && d1.params.tamanho === 'media' && !d1.andares && !d1.publicada && d1.salas.length >= 10,
  d1 && JSON.stringify(d1.params));
await w(200);
const c1 = cartao(titulo);
ok('2c. o pedido mostra "🗺️ Abrir masmorra pronta" e "Gerar outra masmorra"', c1 && c1.querySelector('[data-lj="mz-abrir"]') && c1.querySelector('[data-lj="mz-abrir"]').dataset.v === d1.id && /Gerar outra masmorra/.test(c1.textContent) && !!c1.querySelector('[data-lj="trab-av"]'));
const outros = $$('.lj-trab .panel').filter(c => c !== c1 && !c.classList.contains('lj-avpronta'));
ok('2d. os outros pedidos continuam com "🗺️ Gerar masmorra"', outros.length >= 1 && outros.every(c => c.querySelector('[data-lj="trab-mz"]') && !c.querySelector('[data-lj="mz-abrir"]')));

/* 3. abrir a masmorra pronta */
await clica(c1.querySelector('[data-lj="mz-abrir"]'), 600);
const txt = document.body.textContent;
ok('3a. abre a masmorra na aba Masmorras, com o pedido no resumo', S.aba === 'masmorras' && txt.includes(d1.nome) && /Pedido/.test(txt) && txt.includes('paga ' + paga) && /Chefe/.test(txt), S.aba);
ok('3b. sem o Claude, sem a etiqueta "descritas por IA"', !/Salas descritas por IA a partir do pedido/.test(txt));
/* a cópia dos jogadores não leva o pedido */
const pub = JSON.parse(localStorage.getItem('gerador-masmorras-demo') || '{}').publicas || {};
ok('3c. (masmorra escondida: nada na lista pública)', !pub[d1.id]);

/* 4. com o Claude (simulado) */
const prompts = [];
T.S.sample = {json: async (p, op) => {
  prompts.push(p); if (op && op.onText) op.onText({text:'x'.repeat(1234)});
  await w(400);
  const linhas = p.split('\n').filter(l => /^- \d+\. /.test(l));
  const salas = linhas.map(l => { const ref = l.match(/^- (\d+)\./)[1], q = {ref, nome:'Sala ' + ref + ' do pedido', desc:'Descrição ' + ref + ' [Inventado]', notas:'Nota ' + ref};
    const m = l.match(/monstros sorteados: ([^(]+) \(/);
    if (/\. Chefe/.test(l) && m) q.inimigos = m[1].split(', ').map(x => { const k = x.match(/^(\d+)× (.+)$/); return {nome:k[2].trim(), qtd:+k[1]}; }); /* os mesmos do sorteio: troca aceita */
    else if (m) q.inimigos = [{nome:'Tarrasque', qtd:3}]; /* XP fora da faixa: troca recusada */
    return q; });
  return {nome:'Covil do Pedido', gancho:'O gancho escrito pelo Claude.', chefe:'Rainha dos Ratos (teste)', salas};
}};
T.S.semIa = false; T.S.iaNegada = false;
await taverna();
const c2 = cartao(titulo), tit2 = c2 ? titulo : $$('.lj-trab .panel')[0].querySelector('b').textContent;
await clica((c2 || $$('.lj-trab .panel')[0]).querySelector('[data-lj="trab-mz"]'), 300);
ok('4a. com o Claude: a opção "O Claude descreve as salas" aparece marcada', !!$('#lj-mz-ia') && $('#lj-mz-ia').checked && /Com o Claude/.test($('.lj-mzped').textContent));
const n0 = Object.keys(salvas()).length;
await clica('[data-lj="trab-mz-ok"]', 150);
ok('4b. enquanto gera: mostra o andamento e o botão Parar, sem os botões de masmorra', /caracteres recebidos|descrevendo as salas/.test(($('#lj-mz-chars') || {}).textContent || '') && !!$('[data-lj="trab-mz-parar"]') && !cartao(tit2).querySelector('[data-lj="trab-mz"]'));
await espera(() => Object.keys(salvas()).length > n0);
await w(200);
const d2 = Object.values(salvas()).find(d => d.nome === 'Covil do Pedido');
const p = prompts[0] || '';
ok('4c. o pedido ao Claude leva o pedido, a recompensa, onde foi achado e a planta', p.includes('"' + tit2 + '"') && p.includes('Recompensa oferecida: ') && /Onde o grupo encontrou o pedido: .*Vila da Masmorra/.test(p) && /- 1\. Entrada/.test(p) && p.includes('Criaturas permitidas') && p.includes('"chefe"'), p.slice(0, 200));
ok('4d. a masmorra usa o nome, o gancho e as salas do Claude (sem a marca [Inventado])', d2 && d2.gancho === 'O gancho escrito pelo Claude.' && d2.salas[0].nome === 'Sala 1 do pedido' && d2.salas[0].desc === 'Descrição 1' && d2.salas[0].notas === 'Nota 1' && d2.pedido.ia === true && d2.pedido.titulo === tit2,
  d2 ? d2.salas[0].nome + ' · ' + d2.salas[0].desc : 'nenhuma');
const sc = d2 && d2.salas.find(s => s.tipo === 'chefe'), outra = d2 && d2.salas.find(s => s.tipo !== 'chefe' && s.encontro);
ok('4e. o chefe ganha o nome do Claude; troca de monstros fora da faixa de XP é recusada', d2 && d2.vilao === 'Rainha dos Ratos (teste)' && !!sc && (!outra || !outra.encontro.grupos.some(x => x.en === 'Tarrasque')), d2 && d2.vilao);
ok('4f. avisa que ficou pronta e mostra "Abrir masmorra pronta" (a mais nova)', /Masmorra pronta: Covil do Pedido/.test(toast_()) && cartao(tit2) && cartao(tit2).querySelector('[data-lj="mz-abrir"]').dataset.v === d2.id, toast_());
await clica(cartao(tit2).querySelector('[data-lj="mz-abrir"]'), 600);
ok('4g. na masmorra aberta: etiqueta de IA "Salas descritas por IA a partir do pedido"', S.aba === 'masmorras' && /Salas descritas por IA a partir do pedido/.test(document.body.textContent));

/* 5. citados no pedido entram na lista das trocas */
const cit = T.citadosNoPedido('Ratos no porão: o taverneiro quer o porão limpo de ratos gigantes. Lobos e bandidos também.').map(m => m.en);
ok('5. monstros citados no pedido (plural) entram na lista das trocas', cit.includes('Giant Rat') && cit.includes('Wolf') && cit.includes('Bandit'), cit.join(', '));

/* 6. erro do Claude: mostra a mensagem e deixa gerar de novo */
T.S.sample = {json: async () => { throw {code:'rate_limited'}; }};
await taverna();
await clica(cartao(tit2).querySelector('[data-lj="trab-mz"]'), 300);
await clica('[data-lj="trab-mz-ok"]', 600);
const c6 = cartao(tit2);
ok('6a. erro do Claude: mensagem no pedido, nada salvo a mais', c6 && /Limite de uso do Claude/.test(c6.textContent) && /oque em Gerar masmorra/.test(c6.textContent) && Object.values(salvas()).filter(d => d.pedido && d.pedido.titulo === tit2).length === (tit2 === titulo ? 2 : 1), c6 && c6.textContent.slice(0, 200));
ok('6b. depois do erro, os botões voltam', c6 && !!c6.querySelector('[data-lj="trab-mz"]') && !!c6.querySelector('[data-lj="mz-abrir"]'));

/* 7. Parar */
T.S.sample = {json: (p, op) => new Promise((res, rej) => { op.signal.addEventListener('abort', () => rej({code:'cancelled'})); })};
await clica(cartao(tit2).querySelector('[data-lj="trab-mz"]'), 300);
await clica('[data-lj="trab-mz-ok"]', 200);
await clica('[data-lj="trab-mz-parar"]', 400);
ok('7. Parar: interrompe e avisa que nada foi salvo', /Geração parada\. Nada foi salvo/.test(cartao(tit2).textContent));

T.S.sample = null; T.S.semIa = true;
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
