/* Diário, Loja e ficha do monstro: o que está sendo digitado não some quando a tela é redesenhada (rolagem, combate). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clica = async s => { $(s).click(); await w(200); };
const digita = (s, t) => { const el = $(s); el.focus(); el.value = t; el.dispatchEvent(new Event('input', {bubbles:true})); return el; };
/* a janela dos testes não tem foco: o Chrome não dispara focusout sozinho */
const sair = async s => { const el = $(s); el.blur(); el.dispatchEvent(new Event('focusout', {bubbles:true})); await w(150); };
const rola = async () => { rolLivre(6); await w(300); };
[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Mestre').click(); await w(300);

/* 1. Diário */
MESA_API.irAba('diario'); await w(200);
digita('#dr-nome', 'A cripta'); render(true); await w(50);
ok('1a. nome da sessão continua', $('#dr-nome').value === 'A cripta');
await clica('[data-act="dr-iniciar"]'); await w(200);
const s1 = DIARIO.sessaoAtiva();
ok('1b. sessão iniciada com o nome', s1 && s1.nome === 'A cripta', s1 && s1.nome);
await DIARIO.encerrar(); await w(200);
ok('1c. o nome não sobra para a próxima sessão', $('#dr-nome').value === '');
await DIARIO.gerarRascunho(s1.id); await w(100);
if ($('#dr-resumo')) digita('#dr-resumo', 'O grupo entrou na cripta.');
await DIARIO.salvarDiario(s1.id); await w(200);
await DIARIO.iniciar('Segunda'); await w(200);
await DIARIO.prepararRetomada(DIARIO.sessaoAtiva(), true); await w(300);
ok('1d. há texto de retomada para editar', !!$('#dr-ret'));
if ($('#dr-ret')){
  digita('#dr-ret', 'Na última sessão, mudei isto'); await rola();
  ok('1e. texto de retomada continua depois da rolagem', $('#dr-ret').value === 'Na última sessão, mudei isto');
  await clica('[data-act="dr-ret-salvar"]'); await w(200);
  ok('1f. retomada salva', DIARIO.retomada(DIARIO.sessaoAtiva().id).texto === 'Na última sessão, mudei isto' && $('#dr-ret').value === 'Na última sessão, mudei isto');
}

/* 2. Loja */
MESA_API.irAba('loja'); await w(300);
digita('#lj-n-cidade', 'Vila Teste'); await rola();
ok('2a. cidade nova: texto e foco continuam', $('#lj-n-cidade').value === 'Vila Teste' && document.activeElement === $('#lj-n-cidade'));
await clica('[data-lj="nova"]'); await w(500);
const loja = () => Object.values(JSON.parse(localStorage.getItem('mesa-loja-demo') || '{}')).find(l => l.cidade === 'Vila Teste' || l.cidade === 'Vila Nova');
const nome0 = $('#lj-nome').value;
let el = digita('#lj-nome', 'Armazém do Zé'); await rola();
ok('2b. nome continua, com o foco', $('#lj-nome') !== el && $('#lj-nome').value === 'Armazém do Zé' && document.activeElement === $('#lj-nome'));
ok('2c. no meio da digitação a loja ainda não mudou', loja().nome === nome0);
await sair('#lj-nome'); await w(900);
ok('2d. ao sair do campo o nome é salvo', loja().nome === 'Armazém do Zé' && $('.lj h2').textContent === 'Armazém do Zé', loja().nome);
digita('#lj-cidade', 'Vila Nova'); await rola();
ok('2e. cidade continua', $('#lj-cidade').value === 'Vila Nova'); await sair('#lj-cidade'); await w(900);
ok('2f. cidade salva', loja().cidade === 'Vila Nova');
$('details.dq').open = true; await w(100);
digita('#lj-preco-0', '1234'); await rola();
ok('2g. preço continua', $('#lj-preco-0').value === '1234');
$('#lj-preco-0').dispatchEvent(new Event('change', {bubbles:true})); await w(900);
ok('2h. preço salvo pelo caminho normal (change)', loja().destaques[0].p === 1234, String(loja().destaques[0].p));
digita('#lj-nome', '   '); await sair('#lj-nome'); await w(100);
ok('2i. nome vazio mantém o anterior', $('#lj-nome').value === 'Armazém do Zé');

/* 3. ficha do monstro */
MESA_API.irAba('masmorras'); await w(300);
MAS.verMon('Goblin Warrior'); await w(200); await clica('[data-act="mon-edit"]');
const longo = Array.from({length:120}, (_, i) => 'Linha ' + i + '. Texto da ação.').join('\n');
digita('#mf-ca', '17'); digita('#mf-a0', '13'); el = digita('#mon-txt', longo); el.scrollTop = 400; const y = el.scrollTop; await rola();
ok('3a. a rolagem redesenhou a ficha', $('#mon-txt') !== el);
ok('3b. campos e texto continuam', $('#mf-ca').value === '17' && $('#mf-a0').value === '13' && $('#mon-txt').value === longo);
ok('3c. o texto fica na mesma altura', y > 0 && $('#mon-txt').scrollTop === y, y + ' → ' + $('#mon-txt').scrollTop);
await clica('[data-act="mon-save"]');
ok('3d. ficha salva', MAS.monstro('Goblin Warrior').ca === '17' && MAS.monstro('Goblin Warrior').texto === longo);
await clica('[data-act="mon-edit"]'); digita('#mf-ca', '99'); await clica('[data-act="mon-cancel"]'); await clica('[data-act="mon-edit"]');
ok('3e. cancelar descarta o que foi digitado', $('#mf-ca').value === '17');
digita('#mf-ca', '98'); await clica('[data-act="pop-close"]'); MAS.verMon('Goblin Boss'); await w(200); await clica('[data-act="mon-edit"]');
ok('3f. a ficha de outro monstro não herda nada', $('#mf-ca').value !== '98' && $('#mon-txt').value !== longo, 'CA ' + $('#mf-ca').value);
return R;
