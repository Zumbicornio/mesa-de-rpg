/* Imagem de fundo no mapa do mundo (mapa-mundo.js, pedido de 29/12): enviar, posição, arrastar, tamanho, desfazer, terreno por baixo,
   névoa e cópia dos jogadores, gravação, e o arquivo apagado do servidor ao trocar, tirar ou apagar o mapa. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clica = async (s, t) => { const e = $(s); if (!e) throw new Error('sem ' + s); e.click(); await w(t || 150); };
const T = MUNDO.teste, MS = T.S;
const imagem = async (W, H, cor) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = cor; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.fillRect(W / 4, H / 4, W / 2, H / 2);
  return new File([await new Promise(r => c.toBlob(r, 'image/png'))], 'mapa.png', {type:'image/png'}); };
const escolher = async f => { const i = $('[data-mm-fundo]'), dt = new DataTransfer(); dt.items.add(f); i.files = dt.files; i.dispatchEvent(new Event('change', {bubbles:true})); for (let k = 0; k < 60; k++){ await w(50); if (!MS.fundoBusy && k > 1) break; } await w(150); };
const toque = (tipo, x, y, id) => $('.mm-svg').dispatchEvent(new PointerEvent(tipo, {bubbles:true, clientX:x, clientY:y, pointerId:id || 1, button:0}));
const perto = (a, b) => Math.abs(a - b) < 1;
try {
entrarAba('mundo'); render(true); await w(200);
{ const s = $('[data-mmf="novo-base"]'); s.value = 'i'; s.dispatchEvent(new Event('change', {bubbles:true})); }
await clica('[data-mm="novo"]', 300);
const m = MS.m, W = 24 * (1.5 * m.C + .5), H = Math.sqrt(3) * 24 * (m.L + .5);
ok('1a. "Uma imagem minha" abre já na ferramenta Fundo, com pergaminho por baixo', MS.ferr === 'fundo' && /^x+$/.test(m.ter) && !!$('[data-mm-fundo]') && !m.fundo);
await escolher(new File(['x'], 'a.txt', {type:'text/plain'})); ok('1b. arquivo que não é imagem é recusado', !m.fundo);
await escolher(await imagem(800, 400, '#c00'));
ok('2a. imagem entra inteira, centralizada e sem deformar', m.fundo && perto(m.fundo.w / m.fundo.h * 100, 200) && perto(m.fundo.w, W) && perto(m.fundo.y * 2 + m.fundo.h, H), m.fundo && [m.fundo.x, m.fundo.y, m.fundo.w, m.fundo.h].join(' '));
ok('2b. aparece no tabuleiro, por cima do terreno e por baixo das peças', !!$('#mm-fun image') && !!($('#mm-ter').compareDocumentPosition($('#mm-fun')) & 4) && !!($('#mm-fun').compareDocumentPosition($('#mm-pec')) & 4));
await clica('[data-mm="fundo-pos"][data-v="cobrir"]', 300); ok('2c. Cobrir o mapa', perto(m.fundo.h, H) && m.fundo.w >= W - 1 && m.fundo.x <= 0);
await clica('[data-mm="fundo-pos"][data-v="esticar"]', 300); ok('2d. Esticar vai até as bordas', perto(m.fundo.w, W) && perto(m.fundo.h, H));
await clica('[data-mm="fundo-pos"][data-v="inteira"]', 300); ok('2e. Caber inteira desfaz a deformação', perto(m.fundo.w / m.fundo.h * 100, 200));
/* 3. arrastar, tamanho e desfazer */
{ const b = $('.mm-svg').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, f0 = {...m.fundo}, k = $('.mm-svg').getScreenCTM().a, vb = $('.mm-svg').getAttribute('viewBox');
  toque('pointerdown', x, y); toque('pointermove', x + 30, y + 20); toque('pointermove', x + 60, y + 40); toque('pointerup', x + 60, y + 40); await w(150);
  ok('3a. arrastar move a imagem, não o mapa', perto(m.fundo.x, f0.x + 60 / k) && perto(m.fundo.y, f0.y + 40 / k) && $('.mm-svg').getAttribute('viewBox') === vb && perto(+$('#mm-fun image').getAttribute('x'), m.fundo.x));
  await clica('[data-mm="undo"]'); ok('3b. Desfazer volta a posição', perto(m.fundo.x, f0.x) && perto(m.fundo.y, f0.y));
  const n = MS.undo.length; toque('pointerdown', x, y); toque('pointerup', x, y); await w(100); ok('3c. só tocar não muda nada nem suja o desfazer', perto(m.fundo.x, f0.x) && MS.undo.length === n);
  const cx = m.fundo.x + m.fundo.w / 2, r = $('[data-mmf="fundo-w"]'); r.value = 50; r.dispatchEvent(new Event('input', {bubbles:true})); await w(100);
  ok('3d. Tamanho muda a partir do centro, sem deformar', perto(m.fundo.w, W / 2) && perto(m.fundo.x + m.fundo.w / 2, cx) && perto(m.fundo.w / m.fundo.h * 100, 200)); }
await clica('[data-mm="fundo-pos"][data-v="esticar"]', 300);
/* 4. terreno por baixo */
await clica('[data-mm="ferr"][data-v="pincel"]'); ok('4a. em Terreno a imagem fica meio transparente', $('#mm-fun').getAttribute('opacity') === '.4');
MS.terr = 'm'; { const t = m.ter; const b = $('.mm-svg').getBoundingClientRect(); toque('pointerdown', b.left + b.width / 2, b.top + b.height / 2); toque('pointerup', b.left + b.width / 2, b.top + b.height / 2); await w(150); ok('4b. e dá para pintar o terreno (vale para a viagem)', m.ter !== t && m.ter.includes('m')); }
await clica('[data-mm="ferr"][data-v="sel"]'); ok('4c. nas outras ferramentas ela volta a ficar cheia', $('#mm-fun').getAttribute('opacity') === '1');
/* 5. gravação e jogadores */
await T.salvar(); { const v = JSON.parse(localStorage.getItem('mesa-mundo-demo')).mapas[m.id], d = T.deDoc(m.id, v); ok('5a. gravada e lida de volta igual', v.fundo && JSON.stringify(d.fundo) === JSON.stringify(m.fundo)); }
ok('5b. mapa sem imagem não ganha campo novo', !('fundo' in T.paraDoc({...m, fundo:null})) && T.deDoc('z', {fundo:{src:'x'}}).fundo === null);
ok('5c. a miniatura da lista mostra a imagem', (MS.pub, true) && (await (async () => { await clica('[data-mm="voltar"]', 200); const v = !!$('.mm-mini image'); await clica(`[data-mm="abrir"][data-v="${m.id}"]`, 250); return v; })()));
m.nevoa = true; m.rev = '1'.repeat(3) + '0'.repeat(m.rev.length - 3); m.pub = true; await T.salvar();
{ const b = document.querySelector('[data-act="ver-como"][data-v="jogador"]'); b.click(); await w(300); entrarAba('mundo'); render(true); await w(400);
  const n = $('#mm-nev path'); ok('5d. jogador vê a imagem com a névoa fechada por cima do mapa todo, menos o revelado', MS.ro && !!$('#mm-fun image') && n && n.getAttribute('fill-rule') === 'evenodd' && n.getAttribute('fill') === '#17130f' && n.getAttribute('d').startsWith('M-8 -8') && (n.getAttribute('d').match(/Z/g) || []).length === 4);
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); const s = $('.mm-svg').createSVGPoint(); const dentro = (x, y) => { s.x = x; s.y = y; return n.isPointInFill(s); };
  ok('5e. beirada e hexágono escondido cobertos; revelado aberto', dentro(1, 1) && dentro(W - 1, 1) && dentro(W / 2, H / 2) && !dentro(24, 21));
  document.querySelector('[data-act="ver-como"][data-v="mestre"]').click(); await w(300); entrarAba('mundo'); render(true); await w(200); }
if (!MS.m || MS.ro) throw new Error('não voltou ao editor');
/* 6. servidor de mentira: arquivos */
const docs = {}, ordem = []; let falha = false, n = 0;
MS.db = {collection:c => ({doc:id => ({set:async v => { if (falha) throw {code:'x'}; docs[c + '/' + id] = JSON.parse(JSON.stringify(v)); ordem.push('grava'); }, delete:async () => { delete docs[c + '/' + id]; ordem.push('some'); }})})};
MS.assets = {upload:async b => ({id:'arq' + (++n)}), delete:async id => { ordem.push('apaga ' + id); }}; let outros = '', pronto = true; MESA_API.usosMas = () => ({pronto, txt:outros});
const M1 = MS.m; await clica('[data-mm="ferr"][data-v="fundo"]'); await escolher(await imagem(400, 400, '#0a0'));
ok('6a. no servidor, o mapa guarda só o endereço do arquivo, também na cópia dos jogadores', M1.fundo.src === '/_blob/arq1' && docs['mundos/' + M1.id].fundo.src === '/_blob/arq1' && docs['mundosPub/' + M1.id].fundo.src === '/_blob/arq1');
ordem.length = 0; await escolher(await imagem(400, 300, '#00a')); ok('6b. trocar apaga o arquivo antigo, depois de gravar', M1.fundo.src === '/_blob/arq2' && ordem.at(-1) === 'apaga arq1' && ordem[0] === 'grava', ordem.join(','));
ordem.length = 0; falha = true; await escolher(await imagem(300, 300, '#aa0')); ok('6c. se não conseguiu gravar, o arquivo antigo fica', !ordem.some(x => /apaga/.test(x))); falha = false; await T.salvar();
ordem.length = 0; await clica('[data-mm="fundo-tirar"]'); ok('6d. Tirar pede confirmação', !!M1.fundo && !!$('[data-mm="fundo-tirar-ok"]'));
await clica('[data-mm="fundo-tirar-ok"]', 300); ok('6e. tirar grava sem a imagem e apaga o arquivo', !M1.fundo && !docs['mundos/' + M1.id].fundo && !docs['mundosPub/' + M1.id].fundo && ordem.at(-1) === 'apaga arq3' && !$('#mm-fun image'), ordem.join(','));
while (MS.undo.length) await clica('[data-mm="undo"]', 30); ok('6f. Desfazer não traz de volta uma imagem apagada', !M1.fundo);
await escolher(await imagem(300, 200, '#0aa')); outros = 'arq4'; ordem.length = 0; await clica('[data-mm="fundo-tirar"]'); await clica('[data-mm="fundo-tirar-ok"]', 300); ok('6g. arquivo usado em outra parte do QG não é apagado', !M1.fundo && !ordem.some(x => /apaga/.test(x))); outros = '';
await escolher(await imagem(300, 200, '#a0a')); ordem.length = 0; await clica('[data-mm="voltar"]'); await clica(`[data-mm="apagar"][data-v="${M1.id}"]`); await clica(`[data-mm="apagar"][data-v="${M1.id}"]`, 300);
ok('6h. apagar o mapa apaga o arquivo do fundo', ordem.at(-1) === 'apaga arq5' && !docs['mundos/' + M1.id], ordem.join(','));
MS.db = null; MS.assets = null;
/* mapa final, para a foto */
MS.novo = {nome:'Foto', tam:'p', base:'i'}; await clica('[data-mm="novo"]', 300); await escolher(await imagem(1000, 500, '#7a5a30'));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
