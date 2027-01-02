/* Fundo da masmorra só vai ao servidor ao salvar (DOCUMENTOS/melhorias-masmorras.md, Parte 5). Banco e arquivos falsos:
   "Guardar como fundo" não envia nada; salvar envia uma vez; salvar de novo não reenvia; falha no envio não salva nem perde a imagem;
   tirar antes de salvar não deixa nada no servidor; fechar a página com fundo pendente pede confirmação. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clicar = async (sel, ms = 300) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const cur = () => MAS.mt.cur();
const cor = (i, j) => { const c = document.getElementById('mapa'), q = c.width / cur().mapa.w, p = c.getContext('2d').getImageData(Math.floor((i + .5) * q), Math.floor((j + .5) * q), 1, 1).data; return [p[0], p[1], p[2]]; };
const verm = p => p[0] > 150 && p[1] < 90 && p[2] < 90;
const salvo = () => { const raw = Object.values(localStorage).find(v => v.startsWith('{"masmorras"')); return raw ? JSON.parse(raw) : {masmorras:{}}; };
const sair = () => { const e = new Event('beforeunload', {cancelable:true}); window.dispatchEvent(e); return e.defaultPrevented; };
const env = [], apag = []; let falhar = false;
const falso = {upload:async b => { if (falhar) throw {code:'rede'}; env.push(b.type); return {id:'arq' + env.length}; }, delete:async id => { apag.push(id); }};
const velhoBanco = MAS.fundo.banco(true), velhoArq = MAS.fundo.trocarAssets(falso);
const guardarFundo = async () => { const b = document.querySelector('[data-act="mt-img-fundo"]'); if (b) b.click(); for (let k = 0; k < 100; k++){ await new Promise(r => setTimeout(r, 100)); const x = document.querySelector('[data-act="mt-img-fundo"]'); if (!x || !x.disabled) break; } await new Promise(r => setTimeout(r, 200)); return !!b; };
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!MAS.mt.estado()) await clicar('[data-act="mt-nova"]');
const m = cur().mapa, Q = 10, c = document.createElement('canvas'); c.width = m.w * Q; c.height = m.h * Q;
{ const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#eee'; x.fillRect(4 * Q, 4 * Q, 7 * Q, 6 * Q); x.fillRect(20 * Q, 4 * Q, 8 * Q, 7 * Q); x.fillRect(11 * Q, 6 * Q, 9 * Q, Q);
  x.fillStyle = '#e00'; x.fillRect(38 * Q, 28 * Q, 8 * Q, 8 * Q); }
const blob = await new Promise(r => c.toBlob(r, 'image/png'));
await MAS.mtImg.carregar(new File([blob], 'p.png', {type:'image/png'})); await w(300);
await clicar('[data-act="mt-img-sug"]'); await clicar('[data-act="mt-img-usar"]', 500);
await guardarFundo();
const F = cur().mapa.fundo;
ok('1a. "Guardar como fundo" não envia nada ao servidor', env.length === 0 && F && F.pend && !F.asset && MAS.fundo.pendentes() === 1, JSON.stringify(F));
ok('1b. o editor avisa que vai ao servidor ao salvar', /vai ao servidor ao salvar/.test($('.mt-barra').textContent));
ok('1c. o aviso de que a imagem se perde se fechar a página', /se fechar a página antes, ela se perde/.test(document.getElementById('toast').textContent), document.getElementById('toast').textContent);
ok('1d. fechar a página com o fundo pendente pede confirmação', sair());
await clicar('[data-act="mt-pronto"]', 600); await clicar('[data-act="mt-pronto-ok"]', 600); await w(300); MAS.mapaCache.limpar(); render(true); await w(400);
ok('2. o mapa já mostra o fundo antes de salvar', MAS.fundo.pronto(cur()) && verm(cor(41, 31)), cor(41, 31) + '');
await clicar('[data-act="salvar"]', 900);
const S1 = Object.values(salvo().masmorras)[0];
ok('3a. salvar envia a imagem uma vez', env.length === 1 && /image\/(webp|jpeg)/.test(env[0]), JSON.stringify(env));
ok('3b. a masmorra salva aponta para o arquivo, sem pendência', S1 && S1.mapa.fundo && S1.mapa.fundo.asset === 'arq1' && !S1.mapa.fundo.pend && cur().mapa.fundo.asset === 'arq1' && MAS.fundo.pendentes() === 0, S1 && JSON.stringify(S1.mapa.fundo));
ok('3c. depois de salvar, fechar a página não pede confirmação', !sair());
await clicar('[data-act="salvar"]', 900);
ok('4. salvar de novo sem mudar a imagem não envia outra cópia', env.length === 1 && apag.length === 0);

/* 5. trocar o fundo, falha no envio */
await clicar('[data-act="mt-abrir"]', 500);
await MAS.mtImg.carregar(new File([blob], 'p.png', {type:'image/png'})); await w(300);
await guardarFundo();
ok('5a. trocar o fundo salvo: o arquivo antigo não sai antes de salvar', apag.length === 0 && cur().mapa.fundo.pend && env.length === 1);
falhar = true; await clicar('[data-act="salvar"]', 900);
const S2 = Object.values(salvo().masmorras)[0];
ok('5b. falha no envio: avisa e não salva', /Não foi possível enviar a imagem de fundo/.test(document.body.textContent) && S2.mapa.fundo.asset === 'arq1', S2 && JSON.stringify(S2.mapa.fundo));
ok('5c. a imagem não se perde: continua marcada', cur().mapa.fundo.pend && MAS.fundo.pendentes() === 1 && apag.length === 0);
falhar = false; await clicar('[data-act="salvar"]', 900);
const S3 = Object.values(salvo().masmorras)[0];
ok('5d. tentar de novo envia e salva; o arquivo antigo é apagado', env.length === 2 && S3.mapa.fundo.asset === 'arq2' && JSON.stringify(apag) === '["arq1"]', JSON.stringify({env, apag, f:S3.mapa.fundo}));

/* 6. marcar e tirar antes de salvar: nada no servidor */
await clicar('[data-act="mt-fundo-tirar"]', 300);
await guardarFundo();
ok('6a. marcar de novo não envia', env.length === 2 && cur().mapa.fundo.pend);
await clicar('[data-act="mt-fundo-tirar"]', 300);
ok('6b. tirar o fundo pendente: nada enviado, nada apagado, nada pendente', env.length === 2 && apag.length === 1 && !cur().mapa.fundo && MAS.fundo.pendentes() === 0);
} catch (e) { R.erro = String(e && e.stack || e); }
MAS.fundo.banco(velhoBanco); MAS.fundo.trocarAssets(velhoArq);
return R;
