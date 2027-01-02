/* Imagem do mapa como FUNDO da masmorra salva (pedido de 21/12): "📌 Guardar como fundo" no editor; fora do editor o mapa mostra só a
   imagem e a grade; o jogador vê só o que o grupo enxerga (o resto escuro); tirar o fundo ou excluir a masmorra apaga o arquivo do servidor. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clicar = async (sel, ms = 300) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const ver = async v => { const b = $(`[data-act="ver-como"][data-v="${v}"]`); if (b) b.click(); await w(500); };
const cor = (i, j) => { const c = document.getElementById('mapa'), m = MAS.mt.cur() ? MAS.mt.cur().mapa : null, W = m ? m.w : 108, q = c.width / W,
  p = c.getContext('2d').getImageData(Math.floor((i + .5) * q), Math.floor((j + .5) * q), 1, 1).data; return [p[0], p[1], p[2]]; };
const salvo = () => { const raw = Object.values(localStorage).find(v => v.startsWith('{"masmorras"')); return raw ? JSON.parse(raw) : {masmorras:{}, publicas:{}}; };
const verm = p => p[0] > 150 && p[1] < 90 && p[2] < 90, claro = p => p[0] > 200 && p[1] > 200 && p[2] > 200, escuro = p => p[0] < 40 && p[1] < 40 && p[2] < 40;
const guardarFundo = async () => { const b = document.querySelector('[data-act="mt-img-fundo"]'); if (b) b.click(); for (let k = 0; k < 100; k++){ await new Promise(r => setTimeout(r, 100)); const x = document.querySelector('[data-act="mt-img-fundo"]'); if (!x || !x.disabled) break; } await new Promise(r => setTimeout(r, 200)); return !!b; };
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!MAS.mt.estado()) await clicar('[data-act="mt-nova"]');
const m = MAS.mt.cur().mapa, Q = 10, c = document.createElement('canvas'); c.width = m.w * Q; c.height = m.h * Q;
{ const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#eee'; x.fillRect(4 * Q, 4 * Q, 7 * Q, 6 * Q); x.fillRect(20 * Q, 4 * Q, 8 * Q, 7 * Q); x.fillRect(11 * Q, 6 * Q, 9 * Q, Q);
  x.fillStyle = '#e00'; x.fillRect(38 * Q, 28 * Q, 8 * Q, 8 * Q); /* marca vermelha na rocha, longe do chão */ }
const blob = await new Promise(r => c.toBlob(r, 'image/png'));
await MAS.mtImg.carregar(new File([blob], 'p.png', {type:'image/png'})); await w(300);
await clicar('[data-act="mt-img-sug"]'); await clicar('[data-act="mt-img-usar"]', 500);
ok('1. sem guardar, a masmorra não tem fundo', !MAS.mt.cur().mapa.fundo && !!$('[data-act="mt-img-fundo"]'));
await guardarFundo();
const F = MAS.mt.cur().mapa.fundo;
ok('2. "📌 Guardar como fundo" guarda a imagem na masmorra, na posição da referência', F && /^data:image/.test(F.url || '') && F.w === MAS.mtImg.atual().larg && F.x === MAS.mtImg.atual().dx && !!$('[data-act="mt-fundo-tirar"]'), F && JSON.stringify({...F, url:(F.url||'').slice(0, 20)}));
{ const el = $('[data-mtimg="dx"]'); el.value = '1'; el.dispatchEvent(new Event('input', {bubbles:true})); await w(150); }
ok('3. mexer na imagem de referência move o fundo junto', MAS.mt.cur().mapa.fundo.x === 1);
{ const el = $('[data-mtimg="dx"]'); el.value = '0'; el.dispatchEvent(new Event('input', {bubbles:true})); await w(150); }
await clicar('[data-act="mt-pronto"]', 600); await clicar('[data-act="mt-pronto-ok"]', 600);
await w(400); MAS.mapaCache.limpar(); render(true); await w(400);
ok('4a. fora do editor, a rocha mostra a imagem (marca vermelha), não o desenho', MAS.fundo.pronto(MAS.mt.cur()) && verm(cor(41, 31)), cor(41, 31) + '');
ok('4b. o chão da entrada mostra a imagem (claro)', claro(cor(22, 7)), cor(22, 7) + '');
ok('4c. botão "Tirar imagem de fundo" na barra', !!$('[data-act="mt-fundo-tirar"]'));
await clicar('[data-act="salvar"]', 800);
{ const d = Object.values(salvo().masmorras)[0]; ok('5. salva com o fundo', d && d.mapa && d.mapa.fundo && /^data:image/.test(d.mapa.fundo.url || '')); }
/* jogador */
await clicar('[data-act="publicar"]', 600); await clicar('[data-act="sessao"]', 800);
await ver('jogador'); { const e = $('[data-act="sessao-entrar"]'); if (e){ e.click(); await w(800); } }
MAS.mapaCache.limpar(); render(true); await w(600);
ok('6a. jogador: a rocha longe do grupo fica escura (sem a marca vermelha)', escuro(cor(41, 31)), cor(41, 31) + '');
ok('6b. jogador: o chão da entrada mostra a imagem', claro(cor(22, 7)), cor(22, 7) + '');
await ver('mestre'); entrarAba('masmorras'); render(true); await w(500);
/* servidor de arquivos de mentira: tirar o fundo e salvar apaga; excluir a masmorra apaga */
const apagados = [], fake = {delete:async id => { apagados.push(id); }, upload:async () => ({id:'x'})};
const velho = MAS.fundo.trocarAssets(fake);
const d = MAS.mt.cur(); d.mapa.fundo = {asset:'arq-1', x:0, y:0, w:10, h:10}; await clicar('[data-act="salvar"]', 800);
ok('7a. trocar o fundo (e salvar) apaga o arquivo antigo do servidor? (o url antigo não é arquivo: nada apagado)', apagados.length === 0, apagados.join(','));
await clicar('[data-act="mt-fundo-tirar"]', 300); await clicar('[data-act="salvar"]', 800);
ok('7b. tirar o fundo e salvar apaga o arquivo do servidor', apagados.join(',') === 'arq-1' && !MAS.mt.cur().mapa.fundo, apagados.join(','));
MAS.mt.cur().mapa.fundo = {asset:'arq-2', x:0, y:0, w:10, h:10}; await clicar('[data-act="salvar"]', 800);
const id = MAS.mt.cur().id; await clicar('[data-act="tab"][data-tab="salvas"]', 400);
{ const b = $(`[data-act="excluir"][data-id="${id}"]`); if (b){ b.click(); await w(200); } const b2 = $(`[data-act="excluir"][data-id="${id}"]`); if (b2){ b2.click(); await w(800); } }
ok('8. excluir a masmorra apaga o arquivo do fundo', apagados.includes('arq-2') && !salvo().masmorras[id], apagados.join(','));
MAS.fundo.trocarAssets(velho);
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
