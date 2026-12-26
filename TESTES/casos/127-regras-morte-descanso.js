/* Conferência das regras (26/12, regras de 2024 / SRD 5.2.1): teste contra a morte rolado pela ficha (10+ sucesso, 1 = duas falhas, 20 = 1 PV),
   dano a 0 PV (o estável recomeça a contar; dano ≥ PV máximo mata), dano maciço ao cair, descanso só com pelo menos 1 PV,
   texto do Petrificado (imune à condição Envenenado) e os itens do livro do jogador que faltavam na Loja (ferramentas de ladrão, instrumentos, pacotes). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const toast_ = () => ($('#toast') || {}).textContent || '';
const clica = async (s, ms = 300) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const comDado = async (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return await fn(); } finally { crypto.getRandomValues = g0; } };
try {
const c0 = S.chars.find(c => !isMasterId(c.ownerId)), id = c0.id, C = () => S.chars.find(c => c.id === id);
const max = () => derive(C()).max, e = () => est(C());
abrirFicha(id); await w(300);
const zera = async (morte = {s:0, f:0}) => { await changeEstado(C(), x => { x.dano = 999; x.temp = 0; }); await w(150); await store.setEstado(C().ownerId, id, {...e(), morte}); await w(200); render(true); await w(150); };

/* 1. descanso só com pelo menos 1 PV */
await zera();
await clica('[data-act="rest"][data-tipo="longo"]', 400);
ok('1a. a 0 PV o descanso longo não acontece e avisa', e().dano === max() && /precisa ter pelo menos 1 PV/.test(toast_()), toast_());
await clica('[data-act="rest"][data-tipo="curto"]', 400);
ok('1b. nem o curto', e().dano === max() && /pelo menos 1 PV/.test(toast_()));

/* 2. teste contra a morte pela ficha */
ok('2a. a 0 PV aparece "Rolar teste"', !!$('[data-act="ds-rolar"]'));
await comDado(9, () => clica('[data-act="ds-rolar"]', 400));
ok('2b. 10 no d20: um sucesso, com a rolagem no histórico', e().morte.s === 1 && e().morte.f === 0 && rolFeed()[0] && rolFeed()[0].rot === 'Teste contra a morte' && rolFeed()[0].ok === true, JSON.stringify(e().morte));
await comDado(0, () => clica('[data-act="ds-rolar"]', 400));
ok('2c. 1 no d20: duas falhas', e().morte.f === 2 && /duas falhas/.test(rolFeed()[0].extra || ''), JSON.stringify(e().morte));
await comDado(19, () => clica('[data-act="ds-rolar"]', 1000));
ok('2d. 20 no d20: volta com 1 PV e as marcas zeram', e().dano === max() - 1 && e().morte.s === 0 && e().morte.f === 0 && /volta com 1 PV/.test(toast_()), JSON.stringify({dano:e().dano, max:max(), m:e().morte}));
await zera({s:2, f:0});
await comDado(14, () => clica('[data-act="ds-rolar"]', 1000));
ok('2e. terceiro sucesso: estável, e o botão some', e().morte.s === 3 && !$('[data-act="ds-rolar"]') && /estável/.test(toast_()) && /Estável/.test(($('.chip.aprovado') || {}).textContent || ''), toast_());

/* 3. dano a 0 PV */
await aplicarPv(C(), 'dano', 2); await w(300);
ok('3a. estável que sofre dano deixa de estar e recomeça: 0 sucessos, 1 falha', e().morte.s === 0 && e().morte.f === 1, JSON.stringify(e().morte));
await aplicarPv(C(), 'dano', max()); await w(500);
ok('3b. a 0 PV, dano igual aos PV máximos mata', e().morte.f === 3 && /morreu/.test(toast_()), toast_());

/* 4. dano maciço ao cair */
await changeEstado(C(), x => { x.dano = 0; }); await w(250);
await aplicarPv(C(), 'dano', 2 * max() - 1); await w(500);
ok('4a. sobra menos que o máximo: só cai (sem morte)', e().dano === max() && e().morte.f === 0, JSON.stringify(e().morte));
await changeEstado(C(), x => { x.dano = 0; }); await w(250);
await aplicarPv(C(), 'dano', 2 * max()); await w(500);
ok('4b. sobra igual ao máximo: morre na hora (dano maciço)', e().morte.f === 3 && /dano maciço/.test(toast_()), toast_());
await changeEstado(C(), x => { x.dano = 0; }); await w(250);
ok('4c. curar zera as marcas', e().morte.f === 0 && e().morte.s === 0);
await clica('[data-act="rest"][data-tipo="curto"]', 400);
ok('4d. com PV, o descanso curto acontece', /Descanso curto feito/.test(toast_()), toast_());

/* 5. Petrificado */
ok('5. Petrificado: imune à condição Envenenado (não a todo veneno)', /imune à condição Envenenado/.test(EFX.COND.petrificado.txt) && !/imune a veneno/.test(EFX.COND.petrificado.txt));

/* 6. Loja: itens do livro do jogador que faltavam */
MESA_API.irAba('loja'); await w(300);
const pega = (sel, v, ev) => { const x = $(sel); x.value = v; x.dispatchEvent(new Event(ev, {bubbles:true})); };
pega('[data-ljf="n-cidade"]', 'Cidade de Teste', 'input'); pega('[data-ljf="n-riqueza"]', 'opulenta', 'change'); await w(200);
await clica('[data-lj="cidade"]', 800);
{ const card = $$('.lj-card').find(b => /Armaz/.test(b.textContent)); if (card){ card.click(); await w(350); } }
const tx = document.body.innerText;
ok('6. o armazém tem ferramentas de ladrão, instrumentos, xadrez dos dragões, barbante e os pacotes de diplomata e de artista', ['Ferramentas de ladrão', 'Alaúde', 'Gaita de foles', 'Xadrez dos dragões', 'Barbante (3 m)', 'Pacote de diplomata', 'Pacote de artista', 'Suprimentos de cervejeiro'].every(n => tx.includes(n)),
  ['Ferramentas de ladrão', 'Alaúde', 'Gaita de foles', 'Xadrez dos dragões', 'Barbante (3 m)', 'Pacote de diplomata', 'Pacote de artista', 'Suprimentos de cervejeiro'].filter(n => !tx.includes(n)).join(', ') || 'todos');
} catch (err){ R['ERRO'] = 'FALHA · ' + (err && err.stack || err); }
return R;
