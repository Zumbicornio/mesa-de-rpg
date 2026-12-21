/* Limpeza de arquivos sem uso (spec DOCUMENTOS/mapa-de-imagem.md, Fase 1): o dono vê só os arquivos que nada usa, apaga com confirmação,
   e a lista é lida de novo do servidor para conferir que o arquivo sumiu. Armazenamento de arquivos de mentira (o modo demo não tem). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
try {
entrarAba('masmorras'); render(true); await w(500);
/* um arquivo em uso: o id aparece dentro da masmorra aberta */
const USO = 'a'.repeat(32), VELHO = '61dc869b8a590571fcdd0d6bf5226f9a', OUTRO = 'b'.repeat(32);
MAS.tok.mapaTeste().notaTeste = 'imagem: /_blob/' + USO;
const loja = {itens:[{id:USO, url:'/_blob/' + USO, contentType:'image/webp', sizeBytes:50000, createdAt:'2026-12-01T10:00:00Z'},
  {id:VELHO, url:'/_blob/' + VELHO, contentType:'image/png', sizeBytes:3276500, createdAt:'2026-12-12T13:38:04Z'},
  {id:OUTRO, url:'/_blob/' + OUTRO, contentType:'image/png', sizeBytes:20000, createdAt:'2026-12-13T10:00:00Z'}], apagados:[], modo:'ok'};
const fake = {
  async list(){ return {assets:loja.itens.map(x => ({...x})), usage:{files:loja.itens.length, bytes:loja.itens.reduce((a, x) => a + x.sizeBytes, 0), maxFiles:5000, maxBytes:1073741824}}; },
  async delete(id){ loja.apagados.push(id); if (loja.modo === 'erro') throw {code:'not_uploader', message:'not yours'}; if (loja.modo === 'finge') return {deleted:true};
    const n = loja.itens.length; loja.itens = loja.itens.filter(x => x.id !== id); return {deleted:loja.itens.length < n}; }};
ARQ.teste.usarAssets(fake);
const box = document.createElement('div'); box.id = 'arq-teste'; document.getElementById('app').appendChild(box);
const mostra = () => { const b = document.getElementById('arq-teste') || (() => { const x = document.createElement('div'); x.id = 'arq-teste'; document.getElementById('app').appendChild(x); return x; })(); b.innerHTML = ARQ.view(); return b; };
const clica = async (s, ms = 300) => { const el = mostra().querySelector(s); if (el) el.click(); await w(ms); return !!el; };
const txt = () => mostra().textContent.replace(/\s+/g, ' ');

ok('1. o dono vê "Arquivos sem uso" com o botão de procurar', /Arquivos sem uso/.test(txt()) && !!mostra().querySelector('[data-arq="abrir"]'));
await clica('[data-arq="abrir"]', 500);
const ids = () => [...mostra().querySelectorAll('[data-arq="apagar"]')].map(b => b.dataset.id);
ok('2. só os sem uso aparecem (o que a masmorra usa fica de fora)', JSON.stringify(ids().sort()) === JSON.stringify([VELHO, OUTRO].sort()) && /1 em uso/.test(txt()) && /3 arquivos, 3,2 MB/.test(txt()), ids().join(' ') + ' · ' + txt().slice(0, 160));
ok('2b. mostra tamanho, data e miniatura', /3,1 MB|3,2 MB/.test(txt()) && /12\/12\/2026/.test(txt()) && !!mostra().querySelector(`img[src="/_blob/${VELHO}"]`));

/* 3. confirmar antes */
await clica(`[data-arq="apagar"][data-id="${VELHO}"]`);
ok('3a. Apagar pede confirmação e ainda não apaga', /Não dá para desfazer/.test(txt()) && !!mostra().querySelector('[data-arq="ok"]') && loja.apagados.length === 0);
await clica('[data-arq="nao"]');
ok('3b. Cancelar volta sem apagar', !mostra().querySelector('[data-arq="ok"]') && loja.apagados.length === 0);

/* 4. apagar de vez: o servidor apaga e a lista é lida de novo */
await clica(`[data-arq="apagar"][data-id="${VELHO}"]`); await clica('[data-arq="ok"]', 600);
ok('4a. apagou no servidor e conferiu: não aparece mais', loja.apagados.includes(VELHO) && !ids().includes(VELHO) && /✅ Apagado e conferido/.test(txt()) && /2 arquivos/.test(txt()), txt().slice(0, 220));
ok('4b. aviso do apagado', /Arquivo apagado do servidor \(3,1 MB\)/.test(($('#toast') || {}).textContent || ''), ($('#toast') || {}).textContent);

/* 5. o servidor diz que apagou, mas ainda lista: o QG avisa, não dá como feito */
loja.modo = 'finge'; await clica(`[data-arq="apagar"][data-id="${OUTRO}"]`); await clica('[data-arq="ok"]', 600);
ok('5. servidor ainda lista: aparece ⚠️ e o arquivo continua na lista', /⚠️ O servidor ainda lista/.test(txt()) && ids().includes(OUTRO), txt().slice(0, 220));

/* 6. erro do servidor */
loja.modo = 'erro'; await clica(`[data-arq="apagar"][data-id="${OUTRO}"]`); await clica('[data-arq="ok"]', 600);
ok('6. erro: mensagem clara e o arquivo fica', /só deixa apagar este arquivo quem o enviou/.test(txt()) && ids().includes(OUTRO), txt().slice(0, 200));

/* 7. arquivo em uso nunca é apagado, nem chamando direto */
loja.modo = 'ok'; const n0 = loja.apagados.length; await ARQ.teste.apagar(USO); await w(300);
ok('7. o arquivo em uso não é apagado', loja.apagados.length === n0 && loja.itens.some(x => x.id === USO));

/* 8. jogador não vê */
await (async () => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Jogador').click(); await w(400); })();
ok('8. jogador não vê a limpeza', ARQ.view() === '');
[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Mestre').click(); await w(300);
delete MAS.tok.mapaTeste().notaTeste;
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
{ const b = document.getElementById('arq-teste'); if (b) b.remove(); }
return R;
