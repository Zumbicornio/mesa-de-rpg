/* Mesa de RPG — limpeza de arquivos sem uso (spec DOCUMENTOS/mapa-de-imagem.md, Fase 1). Só para o dono da mesa, na aba Mestres.
   Carregado antes do script principal; o mesa.html chama window.MESA_ARQUIVOS(M) depois de montar as masmorras e o mapa do mundo.
   Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html).

   Arquivos do servidor (capability assets): list() dá todos; um arquivo está EM USO quando o id dele aparece em qualquer lugar
   das imagens dos monstros, das masmorras ou dos mapas do mundo (M.usos() junta tudo como texto). Só os outros aparecem.
   Antes de listar, as leituras precisam ter chegado (usos().pronto); senão a limpeza não abre, para não apagar algo que só não carregou.
   Apagar = assets.delete(id), que remove de vez; depois a lista é lida de novo do servidor e o arquivo precisa ter sumido dela.
   M = {h, toast, render, dono(), usos() -> {pronto, txt, falta}} */
window.MESA_ARQUIVOS = function(M){
'use strict';
const h = M.h;
const A = {assets:null, pedido:false, aberto:false, lendo:false, lista:null, usage:null, erro:'', arm:'', apagando:'', feito:[]};
const tam = n => n >= 1073741824 ? (n/1073741824).toFixed(1).replace('.', ',').replace(/,0$/, '') + ' GB' : n >= 1048576 ? (n/1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n/1024)) + ' KB';
const quando = s => { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR'); };
const ERRO = {not_uploader:'O servidor só deixa apagar este arquivo quem o enviou.', quota_or_state:'O QG não aceita mudanças de arquivos agora (publicação em andamento ou retirada).',
  rate_limited:'Muitas tentativas seguidas. Espere um pouco e tente de novo.', upstream_auth:'O servidor não reconheceu o acesso. Recarregue a página e entre de novo.',
  capability_disabled:'Os arquivos não estão disponíveis nesta visualização.', not_granted:'Os arquivos não estão disponíveis nesta visualização.', store_unavailable:'O armazenamento do servidor não respondeu. Tente de novo.'};
const erroTxt = e => (e && ERRO[e.code]) || ('O servidor respondeu: ' + ((e && (e.message || e.code)) || 'erro desconhecido') + '.');

function pedir(){
  if (A.pedido || !window.claude || typeof window.claude.use !== 'function') return;
  A.pedido = true; Promise.resolve(window.claude.use('assets')).then(a => { A.assets = a || null; M.render(); }, () => {});
}
/* lê a lista do servidor e separa o que está em uso */
async function ler(){
  const U = M.usos(); if (!U.pronto){ A.erro = 'Ainda não chegaram ' + U.falta + '. Espere carregar e tente de novo, para não apagar algo que está em uso.'; A.lista = null; M.render(); return; }
  A.lendo = true; A.erro = ''; M.render();
  try {
    const r = await A.assets.list(), todos = (r && r.assets) || [];
    A.usage = r && r.usage || null;
    A.lista = todos.map(x => ({...x, uso:U.txt.includes(x.id)}));
  } catch (e){ A.erro = erroTxt(e); A.lista = null; }
  A.lendo = false; M.render();
}
async function apagar(id){
  if (!A.assets || A.apagando) return;
  const x = (A.lista || []).find(a => a.id === id); if (!x || x.uso) return;
  const U = M.usos(); if (!U.pronto || U.txt.includes(id)){ A.arm = ''; M.toast('Esse arquivo passou a ser usado por algo do QG: não foi apagado.'); await ler(); return; }
  A.apagando = id; A.arm = ''; M.render();
  let r = null;
  try { r = await A.assets.delete(id); }
  catch (e){ A.apagando = ''; A.erro = erroTxt(e); M.toast('Não foi apagado. ' + erroTxt(e)); M.render(); return; }
  A.apagando = '';
  await ler(); /* confere no servidor */
  const ainda = (A.lista || []).some(a => a.id === id);
  const res = ainda ? 'continua no servidor' : r && r.deleted ? 'apagado' : 'ja-sumira';
  A.feito.unshift({id, tam:x.sizeBytes, res, at:Date.now()}); A.feito = A.feito.slice(0, 6);
  M.toast(res === 'apagado' ? '🧹 Arquivo apagado do servidor (' + tam(x.sizeBytes) + ').' : res === 'ja-sumira' ? 'O servidor diz que esse arquivo já não existia.' : 'Atenção: o servidor ainda lista esse arquivo.');
  M.render();
}

function view(){
  if (!M.dono()) return '';
  pedir();
  const cab = '<h3>🧹 Arquivos sem uso</h3><p class="small muted" style="margin:0 0 8px">Imagens guardadas no servidor do QG que nada usa mais (nenhum monstro, masmorra ou mapa do mundo aponta para elas). Apagar tira o arquivo do servidor de vez.</p>';
  if (!A.assets) return `<div class="panel arq" style="max-width:680px">${cab}<p class="small muted" style="margin:0">Os arquivos do servidor só aparecem para quem pode editar o QG, com a Mesa aberta no claude.ai.</p></div>`;
  if (!A.aberto) return `<div class="panel arq" style="max-width:680px">${cab}<button class="btn sm" data-arq="abrir">Procurar arquivos sem uso</button></div>`;
  const L = A.lista, sem = L ? L.filter(a => !a.uso) : [], uso = L ? L.filter(a => a.uso) : [];
  const u = A.usage ? `<div class="small muted">No servidor: ${A.usage.files} ${A.usage.files === 1 ? 'arquivo' : 'arquivos'}, ${tam(A.usage.bytes)} de ${tam(A.usage.maxBytes)}.</div>` : '';
  const linha = a => {
    const img = /^image\//.test(a.contentType || '') ? `<img src="${h('/_blob/' + a.id)}" alt="" loading="lazy" style="width:56px;height:56px;object-fit:cover;border-radius:6px;border:1px solid var(--line);background:var(--bg)">` : '<span style="width:56px;text-align:center">📄</span>';
    const bt = A.apagando === a.id ? '<span class="small muted">Apagando…</span>'
      : A.arm === a.id ? `<span class="row" style="gap:6px"><span class="small" style="color:var(--orange)">Não dá para desfazer.</span><button class="btn sm danger" data-arq="ok" data-id="${h(a.id)}">Apagar de vez</button><button class="btn sm" data-arq="nao">Cancelar</button></span>`
      : `<button class="btn sm" data-arq="apagar" data-id="${h(a.id)}"${A.apagando ? ' disabled' : ''}>Apagar</button>`;
    return `<div class="row arq-l" style="gap:10px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:8px">${img}<span class="small" style="flex:1;min-width:140px"><b class="num">${tam(a.sizeBytes)}</b> · ${h(a.contentType || '')}<br><span class="muted">enviado em ${h(quando(a.createdAt))} · <code>${h(a.id.slice(0, 8))}…</code></span></span>${bt}</div>`;
  };
  const feitos = A.feito.length ? `<div class="small" style="margin-top:8px">${A.feito.map(f => `<div>${f.res === 'apagado' ? '✅ Apagado e conferido: o servidor não lista mais' : f.res === 'ja-sumira' ? 'ℹ️ Já não existia no servidor:' : '⚠️ O servidor ainda lista'} <code>${h(f.id.slice(0, 8))}…</code> (${tam(f.tam)})</div>`).join('')}</div>` : '';
  return `<div class="panel arq" style="max-width:680px">${cab}${u}
    ${A.erro ? `<p class="dirty" role="alert">${h(A.erro)}</p>` : ''}
    ${A.lendo ? '<p class="small muted">Lendo os arquivos do servidor…</p>' : !L ? '' : sem.length ? `<div class="stack" style="gap:8px;margin-top:8px">${sem.map(linha).join('')}</div>` : '<p class="small" style="margin:8px 0 0">Nenhum arquivo sem uso. 🎉</p>'}
    ${L ? `<div class="small muted" style="margin-top:8px">${uso.length} em uso (imagens de monstros e mapas do mundo) não aparecem aqui.</div>` : ''}
    ${feitos}
    <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm" data-arq="ler"${A.lendo ? ' disabled' : ''}>Ler de novo</button><button class="btn sm" data-arq="fechar">Fechar</button></div></div>`;
}

document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-arq]'); if (!t || !M.dono()) return;
  const a = t.dataset.arq;
  if (a === 'abrir'){ A.aberto = true; ler(); }
  else if (a === 'fechar'){ A.aberto = false; A.arm = ''; M.render(); }
  else if (a === 'ler') ler();
  else if (a === 'apagar'){ A.arm = t.dataset.id; M.render(); }
  else if (a === 'nao'){ A.arm = ''; M.render(); }
  else if (a === 'ok') apagar(t.dataset.id);
});

return {view, teste:{A, ler, apagar, usarAssets:x => { A.assets = x; A.pedido = true; }}};
};
