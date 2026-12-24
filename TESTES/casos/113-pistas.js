/* Mostrar imagem ou pista (spec DOCUMENTOS/concorrentes-lote2.md, item 4): o mestre mostra uma carta, um mapa ou um retrato (título, texto e imagem)
   para todos (pistas/<id>) ou só para alguns (dentro de mensagens/<pessoa>, m.<id>.pista). Abre sozinha na tela de quem recebe (até 15 min)
   e fica guardada em ✉️ › Pistas. Na demonstração: localStorage 'mesa-msg-demo' {pistas, mensagens}. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clica = async (s, ms = 250) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const verComo = async q => { document.body.click(); $$('#badges button').find(b => b.textContent.trim() === q).click(); await w(600); };
const demo = () => JSON.parse(localStorage.getItem('mesa-msg-demo') || '{}');
const digita = async (sel, v) => { const e = $(sel); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); await w(80); };
const toast_ = () => ($('#toast') || {}).textContent || '';
const verT = () => ($('#msg-ver-t') || {}).textContent || '';
const J = 'demo-jogador', MT = window.MESA_MSG && MSG && MSG.teste;
const png = await new Promise(res => { const c = document.createElement('canvas'); c.width = 40; c.height = 30; const x = c.getContext('2d'); x.fillStyle = '#a33'; x.fillRect(0, 0, 40, 30); c.toBlob(res, 'image/png'); });
const pista = async (titulo, txt, para, comImg) => {
  await clica('[data-msg="pf-nova"]', 250);
  await digita('#pf-titulo', titulo); await digita('#pf-txt', txt);
  if (comImg){ const dt = new DataTransfer(); dt.items.add(new File([png], 'carta.png', {type:'image/png'})); const i = $('#pf-img'); i.files = dt.files; i.dispatchEvent(new Event('change', {bubbles:true})); await w(400); }
  if (para){ const r = $('input[name="pf-para"][value="alguns"]'); r.checked = true; r.dispatchEvent(new Event('change', {bubbles:true})); await w(250);
    para.forEach(p => { const c = $(`[data-pf-quem="${p}"]`); c.checked = true; c.dispatchEvent(new Event('change', {bubbles:true})); }); await w(100); }
};
try {
if (!MT){ ok('0. módulo carregado', false); return R; }
entrarAba('inicio'); render(true); await w(300);

/* 1. mestre mostra uma pista a todos, com imagem */
await clica('[data-msg="abrir"]', 300);
await clica('[data-msg="aba"][data-a="pistas"]', 250);
ok('1a. aba Pistas do mestre: "+ Mostrar uma pista"', !!$('[data-msg="pf-nova"]'));
await clica('[data-msg="pf-nova"]', 250);
await clica('[data-msg="pf-mostrar"]', 300);
ok('1b. sem título, texto nem imagem: aviso', /Escreva um título ou um texto/.test(($('.msg-erro') || {}).textContent || ''));
await clica('[data-msg="pf-cancelar"]', 200);
await pista('Carta do capitão', 'Encontrem-me no farol à meia-noite.', null, true);
ok('1c. imagem escolhida aparece na prévia', !!$('.msg-prev') && /^blob:/.test($('.msg-prev').src));
await clica('[data-msg="pf-mostrar"]', 600);
const P1 = Object.entries(demo().pistas || {});
ok('1d. "Mostrar agora": grava em pistas/<id> com a imagem; aviso', P1.length === 1 && P1[0][1].titulo === 'Carta do capitão' && /^data:image\/png/.test((P1[0][1].img || {}).url || '') && P1[0][1].mostrada > 0 && /Pista mostrada a todos/.test(toast_()), toast_());
ok('1e. aparece em "Pistas mostradas", para todos; o mestre não recebe a janela', $$('.msg-pc').length === 1 && /para todos/.test($('.msg-pc').textContent) && !$('.msg-ver'));
await clica('[data-msg="fechar"]');

/* 2. jogador: abre sozinha */
await verComo('Jogador'); await w(300);
ok('2a. jogador: a pista abre sozinha na tela, com título, imagem e texto', !!$('.msg-ver') && /Carta do capitão/.test(verT()) && !!$('.msg-ver-c img') && /farol à meia-noite/.test($('.msg-ver').textContent));
ok('2b. ✉️ conta a pista ainda não vista', +(($('[data-msg="abrir"] .count') || {}).textContent || 0) === 1);
await clica('[data-msg="ver-fechar"]', 300);
ok('2c. fechar: some e não conta mais', !$('.msg-ver') && !$('[data-msg="abrir"] .count'));
await clica('[data-msg="abrir"]', 300); await clica('[data-msg="aba"][data-a="pistas"]', 250);
ok('2d. fica guardada em ✉️ › Pistas, sem os botões do mestre', $$('.msg-pc').length === 1 && !!$('.msg-pc img') && !$('[data-msg="de-novo"]') && !$('[data-msg="pf-nova"]'));
await clica('.msg-pc-ab', 250);
ok('2e. tocar no cartão abre de novo', /Carta do capitão/.test(verT()));
await clica('[data-msg="ver-fechar"]', 250); await clica('[data-msg="fechar"]');

/* 3. "Mostrar de novo" abre outra vez */
await verComo('Mestre');
await clica('[data-msg="abrir"]', 300); await clica('[data-msg="aba"][data-a="pistas"]', 250);
await clica('[data-msg="de-novo"]', 400); await clica('[data-msg="fechar"]');
await verComo('Jogador'); await w(300);
ok('3. "Mostrar de novo": abre outra vez na tela do jogador', /Carta do capitão/.test(verT()));
await clica('[data-msg="ver-fechar"]', 250);

/* 4. só para alguns */
await verComo('Mestre');
await clica('[data-msg="abrir"]', 300); await clica('[data-msg="aba"][data-a="pistas"]', 250);
await pista('Bilhete no bolso', 'O ladrão tem um cúmplice na guarda.', [J], false);
ok('4a. "Só alguns jogadores" mostra a lista para marcar', !!$(`[data-pf-quem="${J}"]`) && $(`[data-pf-quem="${J}"]`).checked);
await clica('[data-msg="pf-mostrar"]', 500);
const priv = Object.entries(((demo().mensagens || {})[J] || {}).m || {}).find(([, x]) => x.pista);
ok('4b. vai dentro da conversa dele (mensagens/<pessoa>), não em pistas', !!priv && priv[1].pista.titulo === 'Bilhete no bolso' && Object.keys(demo().pistas || {}).length === 1 && /Pista mostrada a Aldric/.test(toast_()), toast_());
ok('4c. na lista do mestre: para quem foi', $$('.msg-pc').some(p => /Bilhete no bolso/.test(p.textContent) && /para Aldric/.test(p.textContent)));
await clica('[data-msg="fechar"]');
await verComo('Jogador'); await w(300);
ok('4d. o jogador escolhido recebe a janela ("só para você")', /Bilhete no bolso/.test(verT()) && /só para você/.test($('.msg-ver').textContent));
await clica('[data-msg="ver-fechar"]', 250);
await clica('[data-msg="abrir"]', 300);
ok('4e. na conversa aparece "📜 Pista: Bilhete no bolso"', /Pista: Bilhete no bolso/.test((($('#msg-fio') || {}).textContent) || ''));
await clica('[data-msg="fechar"]');

/* 5. pista antiga não abre sozinha */
{ const d = demo(); d.pistas.gvelha = {titulo:'Mapa antigo', txt:'x', por:'demo-mestre', at:Date.now() - 3600e3, mostrada:Date.now() - 3600e3}; localStorage.setItem('mesa-msg-demo', JSON.stringify(d));
  window.dispatchEvent(new StorageEvent('storage', {key:'mesa-msg-demo'})); await w(300); }
ok('5. pista de mais de 15 min: não abre sozinha, mas está na lista', !$('.msg-ver') && MT.pistas().some(p => p.id === 'gvelha'));

/* 6. mestre apaga */
await verComo('Mestre');
await clica('[data-msg="abrir"]', 300); await clica('[data-msg="aba"][data-a="pistas"]', 250);
const n0 = $$('.msg-pc').length;
await clica($$('.msg-pc').find(p => /Carta do capitão/.test(p.textContent)).querySelector('[data-msg="apagar-p"]'), 250);
await clica('[data-msg="apagar-p"][data-ok="1"]', 400);
ok('6a. apagar a pública: some do banco e da lista', !(demo().pistas || {})[P1[0][0]] && $$('.msg-pc').length === n0 - 1);
await clica($$('.msg-pc').find(p => /Bilhete no bolso/.test(p.textContent)).querySelector('[data-msg="apagar-p"]'), 250);
await clica('[data-msg="apagar-p"][data-ok="1"]', 400);
ok('6b. apagar a de alguns: marcada como apagada na conversa', ((demo().mensagens[J] || {}).m || {})[priv[0]].apagada === true && !$$('.msg-pc').some(p => /Bilhete/.test(p.textContent)));
await clica('[data-msg="fechar"]');
await verComo('Jogador'); await w(200);
ok('6c. jogador: as duas saíram da lista dele', !MT.pistas().some(p => p.id === P1[0][0] || p.id === priv[0]));
await verComo('Mestre');
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
