/* Problemas recentes (erros que antes passavam em silêncio) e importar eventos de prints na aba Eventos (IA SIMULADA). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const btnProb = () => document.querySelector('#prob-b .prob-btn');
const clicar = async (sel, ms = 250) => { const b = typeof sel === 'string' ? document.querySelector(sel) : sel; if (b) b.click(); await w(ms); return !!b; };

/* ---------- 1. problemas ---------- */
ok('1a. começa sem problemas e sem botão', MESA_PROB.total() === 0 && !btnProb());
falhou('teste', new Error('algo quebrou'));
await w(50);
ok('1b. erro aparece no botão ⚠ do topo, marcado como novo', btnProb() && btnProb().classList.contains('novo') && /1/.test(btnProb().textContent), btnProb() ? btnProb().textContent : 'sem botão');
falhou('teste', new Error('algo quebrou'));
ok('1c. o mesmo erro repetido não vira outra linha', MESA_PROB.total() === 1);
await clicar('#prob-b .prob-btn');
const caixa = document.getElementById('prob');
ok('1d. a lista abre com o erro e quantas vezes aconteceu', !caixa.hidden && /algo quebrou/.test(caixa.innerText) && /2 vezes/.test(caixa.innerText));
ok('1e. depois de ver, o botão deixa de ser novo', btnProb() && !btnProb().classList.contains('novo'));
document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape'})); await w(100);
ok('1f. Esc fecha a lista', caixa.hidden);

window.dispatchEvent(new PromiseRejectionEvent('unhandledrejection', {promise:Promise.resolve(), reason:new Error('promessa solta')}));
window.dispatchEvent(new ErrorEvent('error', {error:new Error('exceção solta'), message:'exceção solta'}));
await w(50);
ok('1g. promessa rejeitada e exceção sem catch também entram', MESA_PROB.total() === 3);

/* leitura negada: para o jogador é esperado (coleção só de mestre), para o mestre é problema */
const negado = {code:'permission-denied', message:'sem permissão'};
document.querySelector('[data-act="ver-como"][data-v="jogador"]').click(); await w(300);
falhouLeitura('leitura teste')(negado);
ok('1h. permissão negada para o jogador não conta', MESA_PROB.total() === 3);
document.querySelector('[data-act="ver-como"][data-v="mestre"]').click(); await w(300);
falhouLeitura('leitura teste')(negado);
ok('1i. permissão negada para o mestre conta', MESA_PROB.total() === 4);
ok('1j. a lista fica guardada no navegador', JSON.parse(localStorage.getItem('mesa-problemas') || '[]').length === 4);
falhouBug('validação', new Error('Essa magia já está na ficha.'));
ok('1l. recusa de validação (Error comum) não conta como defeito', MESA_PROB.total() === 4);
falhouBug('validação', new TypeError('x is undefined'));
ok('1m. TypeError conta', MESA_PROB.total() === 5);
await clicar('#prob-b .prob-btn'); await clicar('[data-prob="limpar"]');
ok('1k. Limpar esvazia e tira o botão', MESA_PROB.total() === 0 && !btnProb() && document.getElementById('prob').hidden);

/* ---------- 2. importar eventos de prints ---------- */
entrarAba('eventos'); render(true); await w(300);
await clicar('[data-act="ev-tela"][data-t="editar"]');
await clicar('[data-act="ev-cat"][data-c="cidade"]');
const antes = document.querySelector('#app').innerText;
const nAntes = (/(\d+) eventos/.exec(antes) || [])[1];
EV.teste.ia(null);
await clicar('[data-act="ev-imp-abrir"]');
ok('2a. sem o Claude, o quadro explica que não dá para ler', /não está disponível aqui/.test(document.querySelector('.ev-imp').innerText));
await clicar('[data-act="ev-imp-fechar"]');

let pedido = null;
const titDup = 'Carroça desgovernada';
EV.teste.ia(async (prompt, op) => { pedido = {prompt, op};
  return {eventos:[
    {t:'Ponte quebrada', x:'A ponte de pedra cede. Teste de Destreza CD 12 ou 2d6 de dano de concussão. Bandidos esperam do outro lado.', m:['Bandit', 'Unicórnio Azul'], p:true},
    {t:titDup, x:'Uma carroça sem condutor dispara pela rua.', m:[], p:false}]}; });
await clicar('[data-act="ev-imp-abrir"]');
ok('2b. com o Claude, aparece o campo de prints', !!document.querySelector('#ev-drop input[data-ev-file]'));
const cv = document.createElement('canvas'); cv.width = 40; cv.height = 30; cv.getContext('2d').fillRect(0, 0, 20, 20);
const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
await EV.teste.addImgs([new File([blob], 'evento.png', {type:'image/png'}), new File(['x'], 'foto.heic', {type:'image/heic'})]);
await w(200);
ok('2c. o print vira miniatura e formato ruim é avisado', document.querySelectorAll('.ev-imp .hb-thumbs figure').length === 1 && /foto\.heic/.test(document.querySelector('.ev-imp').innerText));
await clicar('[data-act="ev-imp-ler"]', 500);
ok('2d. o Claude recebe as imagens e o nome da categoria', pedido && pedido.op.images.length === 1 && /"Cidade"/.test(pedido.prompt) && /JSON/.test(pedido.prompt));
const st = EV.teste.estado().imp;
ok('2e. a revisão mostra os 2 eventos', st && st.rev && st.rev.length === 2);
ok('2f. monstro achado na lista e monstro sem ficha avisado', st.rev[0].m === 'Bandido' && st.rev[0].faltam.includes('Unicórnio Azul') && /Unicórnio Azul/.test(document.querySelector('.ev-imp').innerText));
ok('2g. evento repetido vem desmarcado', st.rev[0].sel === true && st.rev[1].sel === false && st.rev[1].dup);
ok('2h. o botão conta só os marcados', /Adicionar 1 evento/.test(document.querySelector('#ev-imp-add').textContent));

/* o mestre corrige o título e escreve um monstro que não existe: a página barra */
const tit = document.querySelector('[data-ev-imp="t"][data-i="0"]'); tit.value = 'Ponte quebrada na estrada'; tit.dispatchEvent(new Event('input', {bubbles:true}));
const mon = document.querySelector('[data-ev-imp="m"][data-i="0"]'); mon.value = 'Bandido, Dragão de Pelúcia'; mon.dispatchEvent(new Event('input', {bubbles:true}));
await clicar('#ev-imp-add', 400);
ok('2i. monstro desconhecido barra com explicação', /Dragão de Pelúcia/.test(EV.teste.estado().imp && EV.teste.estado().imp.erro || ''));
const mon2 = document.querySelector('[data-ev-imp="m"][data-i="0"]'); mon2.value = 'Bandido'; mon2.dispatchEvent(new Event('input', {bubbles:true}));
await clicar('#ev-imp-add', 500);
const cat = JSON.parse(localStorage.getItem('mesa-eventos-demo') || '{}').cidade;
const novo = cat && cat.eventos.find(e => e.t === 'Ponte quebrada na estrada');
ok('2j. o evento entra na categoria com a correção do mestre', !!novo && novo.p === true && novo.m.join() === 'Bandit' && /CD 12/.test(novo.x), cat ? cat.eventos.length + ' eventos (antes ' + nAntes + ')' : 'sem categoria salva');
ok('2k. o repetido desmarcado não entrou', cat && cat.eventos.filter(e => e.t === titDup).length === 1);
ok('2l. o quadro fecha depois de adicionar', !EV.teste.estado().imp && !document.querySelector('.ev-imp'));

/* erro conhecido do Claude: mensagem clara e não vai para os problemas */
EV.teste.ia(async () => { throw {code:'rate_limited'}; });
await clicar('[data-act="ev-imp-abrir"]');
await EV.teste.addImgs([new File([blob], 'b.png', {type:'image/png'})]); await w(150);
await clicar('[data-act="ev-imp-ler"]', 400);
ok('2m. limite do Claude vira aviso claro, sem entrar nos problemas', /Limite de uso/.test(document.querySelector('.ev-imp').innerText) && MESA_PROB.total() === 0);
/* erro inesperado vai para os problemas */
EV.teste.ia(async () => { throw new Error('resposta estranha'); });
await clicar('[data-act="ev-imp-ler"]', 400);
ok('2n. erro inesperado aparece também nos problemas', MESA_PROB.total() === 1 && /Falha ao falar/.test(document.querySelector('.ev-imp').innerText));
await clicar('[data-act="ev-imp-fechar"]');
EV.teste.ia(null);
return R;
