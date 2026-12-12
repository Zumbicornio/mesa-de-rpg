/* Aba Loja: sortear uma cidade, estoque, serviços, trabalhos, itens escondidos e visão do jogador. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const pega = (sel, v, ev) => { const e = document.querySelector(sel); e.value = v; e.dispatchEvent(new Event(ev, {bubbles:true})); };

MESA_API.irAba('loja'); await w(300);
ok('aba Loja abre para o mestre', !!document.querySelector('.lj'));
pega('[data-ljf="n-cidade"]', 'Cidade de Teste', 'input'); pega('[data-ljf="n-riqueza"]', 'opulenta', 'change'); await w(200);
document.querySelector('[data-lj="cidade"]').click(); await w(800);
const L = Object.values(JSON.parse(localStorage.getItem('mesa-loja-demo') || '{}'));
ok('cidade opulenta tem as 11 lojas', L.length === 11, L.length + ' lojas');
const raros = L.map(l => l.destaques.filter(d => d.r !== 'comum').length);
ok('cada loja tem de 1 a 5 itens especiais', raros.every(n => n >= 1 && n <= 5), raros.join(','));
ok('preços dos itens especiais são positivos', L.every(l => l.destaques.every(d => d.p > 0)));
R['itens do Homebrew sorteados'] = 'INFO · ' + L.flatMap(l => l.destaques.filter(d => d.hb).map(d => d.n)).join(', ');

const abrir = async nome => { [...document.querySelectorAll('.lj-card')].find(b => b.textContent.includes(nome)).click(); await w(300); };
await abrir('Templo');
ok('templo oferece Remover Maldição', [...document.querySelectorAll('.lj-serv .lj-linha')].some(x => x.textContent.includes('Remover Maldição')));
ok('templo tem trabalho oferecido', document.querySelectorAll('.lj-trab .panel').length === 1);
document.querySelector('[data-lj="voltar"]').click(); await w(300);
await abrir('Taverna');
const nt = document.querySelectorAll('.lj-trab .panel').length;
ok('taverna tem 2 ou 3 trabalhos', nt >= 2 && nt <= 3, nt + ' trabalhos');
ok('taverna oferece descanso completo', [...document.querySelectorAll('.lj-serv .lj-linha')].some(x => x.textContent.includes('Descanso completo')));
ok('estoque básico aparece', document.querySelectorAll('.lj-basicos .lj-linha').length > 5);

/* esconde o primeiro item, mostra a loja e confere como jogador */
document.querySelector('details.dq').open = true; await w(100);
const escondido = document.querySelector('details.dq summary b').textContent;
document.querySelector('[data-lj="oc"]').click(); await w(200);
document.querySelector('[data-lj="pub"]').click(); await w(400);
[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Jogador').click(); await w(500);
const tab = [...document.querySelectorAll('nav.tabs button')].find(b => b.textContent.trim() === 'Loja');
ok('jogador vê a aba Loja depois de mostrar uma loja', !!tab);
if (tab){ tab.click(); await w(300); }
const card = document.querySelector('.lj-card'); if (card){ card.click(); await w(300); }
const vistos = [...document.querySelectorAll('details.dq summary b')].map(b => b.textContent);
ok('jogador não vê o item escondido', vistos.length > 0 && !vistos.includes(escondido), 'escondido: ' + escondido);
ok('jogador não vê botões do mestre', !document.querySelector('[data-lj="trocar"],[data-ljf]'));
return R;
