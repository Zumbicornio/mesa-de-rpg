/* ================= BACKUP DA CAMPANHA (quadro na aba Mestres, só o dono) =================
   Baixar: lê as coleções da Mesa e salva tudo num arquivo JSON (mesa-backup-AAAA-MM-DD.json).
   Restaurar: lê um arquivo desses, mostra o que tem, o dono escolhe as coleções e confirma digitando RESTAURAR.
   Antes de gravar, baixa sozinho um backup do estado atual (para desfazer). Restaurar NÃO apaga nada que esteja
   fora do arquivo: só regrava os documentos que estão nele. Imagens enviadas (assets) não entram: só a referência.
   config/backup {at, por} guarda a data do último backup; depois de 7 dias aparece um lembrete para o dono.
   Formato: {app:'mesa-de-rpg', versao:1, criado:ISO, at:ms, colecoes:{nome:{docId:{...}}}} */
window.MESA_BACKUP = function(M){
'use strict';
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = s => document.querySelector(s);
const DIA = 864e5, LEMBRAR = 7 * DIA, ADIAR = 'mesa-backup-adiado', CONFIRMA = 'RESTAURAR';
/* todas as coleções que a Mesa usa (mesmos nomes das regras do banco), na ordem em que aparecem no quadro */
const COLECOES = [
  ['characters', 'Fichas'], ['estado', 'Estado das fichas (PV, recursos, extras)'], ['requests', 'Pedidos dos jogadores'], ['regras', 'Textos de regras editados'],
  ['config', 'Configuração (mestres, voz, aprovação)'], ['pessoas', 'Pessoas que abriram a Mesa'],
  ['masmorras', 'Masmorras'], ['publicas', 'Masmorras visíveis aos jogadores'], ['monstros', 'Textos dos monstros'], ['imagens', 'Imagens (referências)'],
  ['tokens', 'Tokens do mestre'], ['tokensPub', 'Tokens visíveis'], ['tokensJog', 'Tokens dos jogadores'], ['combate', 'Combate e iniciativa'],
  ['rolagens', 'Rolagens'], ['rolagensOcultas', 'Rolagens ocultas'],
  ['aventuras', 'Aventuras'], ['capitulos', 'Capítulos das aventuras'], ['homebrew', 'Homebrew e eventos editados'], ['referencias', 'Referências'],
  ['mundos', 'Mapas do mundo'], ['mundosPub', 'Mapas visíveis'], ['lojas', 'Lojas'], ['lojasPub', 'Lojas visíveis'],
  ['sessoes', 'Sessões'], ['eventos', 'Eventos da sessão (jogadores)'], ['eventosArq', 'Eventos arquivados'], ['eventosMestre', 'Eventos só do mestre'],
  ['diarios', 'Diários'], ['diariosMestre', 'Diários só do mestre'], ['efeitos', 'Condições e efeitos visíveis'], ['efeitosMestre', 'Condições e efeitos (mestre)']
];
const NOMES = Object.fromEntries(COLECOES);
const S = {db:null, ultimo:null, leuUltimo:false, trab:null, msg:'', erro:'', arq:null, sel:{}, confirma:''};

let forcaDono = false; /* testes: o modo demonstração não tem dono de banco */
const dono = () => !!(S.db && (forcaDono || M.dono()));
const lerSalvo = () => { try { return +localStorage.getItem(ADIAR) || 0; } catch { return 0; } };
const data = t => new Date(t).toLocaleString('pt-BR', {day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'});
const dias = t => Math.floor((Date.now() - t) / DIA);
const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
const ehObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
let saida = null; /* testes trocam a gravação do arquivo */

/* ---------- ler e gravar ---------- */
async function lerTudo(prog){
  const colecoes = {}, falhas = [];
  for (let i = 0; i < COLECOES.length; i++){
    const [c] = COLECOES[i];
    if (prog) prog('lendo ' + NOMES[c].toLowerCase() + ' (' + (i + 1) + ' de ' + COLECOES.length + ')');
    try {
      const sn = await S.db.collection(c).get(), m = {};
      sn.docs.forEach(d => { if (d.exists !== false) m[d.id] = d.data(); });
      colecoes[c] = m;
    } catch (e){ falhas.push(c + ' (' + ((e && (e.code || e.message)) || 'erro') + ')'); }
  }
  return {colecoes, falhas};
}
async function salvarArquivo(nome, texto){
  if (saida) return saida(nome, texto);
  let dl = null;
  if (window.claude && typeof window.claude.use === 'function'){ try { dl = await window.claude.use('downloads'); } catch { dl = null; } }
  if (dl) return dl.save({filename:nome, data:texto});
  const url = URL.createObjectURL(new Blob([texto], {type:'application/json'}));
  const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
/* devolve {ok, docs, falhas} e grava a data em config/backup */
async function baixar(prog, sufixo){
  const {colecoes, falhas} = await lerTudo(prog);
  const at = Date.now(), d = new Date(at), p = n => String(n).padStart(2, '0');
  const nome = `mesa-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${sufixo ? '-' + sufixo : ''}.json`;
  const docs = Object.values(colecoes).reduce((n, m) => n + Object.keys(m).length, 0);
  if (prog) prog('salvando o arquivo');
  await salvarArquivo(nome, JSON.stringify({app:'mesa-de-rpg', versao:1, criado:d.toISOString(), at, colecoes}));
  S.ultimo = {at, por:M.myId() || ''};
  try { await S.db.doc('config/backup').set(S.ultimo); } catch (e){ falhou('backup (data do último)', e); }
  return {nome, docs, falhas};
}

/* ---------- conferir o arquivo ---------- */
function conferir(o){
  if (!ehObj(o) || o.app !== 'mesa-de-rpg' || !ehObj(o.colecoes)) throw new Error('Este arquivo não é um backup da Mesa de RPG.');
  if (o.versao !== 1) throw new Error('Este backup é de uma versão da Mesa que esta página não conhece (versão ' + h(o.versao) + ').');
  const cols = {}, ignoradas = [];
  for (const [c, m] of Object.entries(o.colecoes)){
    if (!NOMES[c] || !ehObj(m)){ ignoradas.push(c); continue; }
    const docs = {};
    for (const [id, v] of Object.entries(m)){ if (id && !id.includes('/') && id.length <= 200 && ehObj(v)) docs[id] = v; }
    cols[c] = docs;
  }
  return {criado:typeof o.criado === 'string' ? o.criado : '', at:+o.at || 0, cols, ignoradas};
}
async function lerArquivo(file){
  S.erro = ''; S.msg = ''; S.arq = null; S.confirma = '';
  if (!file) return;
  if (file.size > 80 * 1024 * 1024){ S.erro = 'Arquivo grande demais para um backup da Mesa.'; M.render(); return; }
  try {
    const a = conferir(JSON.parse(await file.text()));
    a.nome = file.name || 'backup';
    S.arq = a; S.sel = Object.fromEntries(Object.entries(a.cols).map(([c, m]) => [c, Object.keys(m).length > 0]));
  } catch (e){ S.erro = e instanceof SyntaxError ? 'Não consegui ler o arquivo: não é um JSON válido.' : e.message; }
  M.render();
}

/* ---------- restaurar ---------- */
async function restaurar(prog){
  const a = S.arq; if (!a) return null;
  const cols = Object.keys(a.cols).filter(c => S.sel[c]);
  const lista = []; cols.forEach(c => Object.entries(a.cols[c]).forEach(([id, v]) => { if (!(c === 'config' && id === 'backup')) lista.push([c, id, v]); }));
  const falhas = [];
  for (let i = 0; i < lista.length; i++){
    const [c, id, v] = lista[i];
    if (prog && (i % 5 === 0 || i === lista.length - 1)) prog('gravando ' + (i + 1) + ' de ' + lista.length);
    try { await S.db.doc(c + '/' + id).set(v); } catch (e){ falhas.push(c + '/' + id + ' (' + ((e && (e.code || e.message)) || 'erro') + ')'); }
  }
  return {total:lista.length, falhas};
}

/* ---------- telas ---------- */
function progresso(t){ if (!S.trab) return; S.trab.txt = t; const el = $('#bk-prog'); if (el) el.textContent = t; }
function ultimoTxt(){
  if (!S.leuUltimo) return 'conferindo…';
  if (!S.ultimo || !S.ultimo.at) return '<b>nunca</b>';
  const d = dias(S.ultimo.at);
  return data(S.ultimo.at) + (d >= 1 ? ' (há ' + plural(d, 'dia', 'dias') + ')' : ' (hoje)');
}
function view(){
  if (!dono()) return '';
  const T = S.trab, a = S.arq;
  const ocupado = !!T;
  let rest = '';
  if (a){
    const marcadas = Object.keys(a.cols).filter(c => S.sel[c]);
    const nDocs = marcadas.reduce((n, c) => n + Object.keys(a.cols[c]).length, 0);
    rest = `<div class="bk-arq stack">
      <p class="small" style="margin:0"><b>${h(a.nome)}</b>${a.at ? ' · feito em ' + h(data(a.at)) : ''}</p>
      ${a.ignoradas.length ? `<p class="small muted" style="margin:0">Partes que esta Mesa não usa e ficam de fora: ${h(a.ignoradas.join(', '))}.</p>` : ''}
      <fieldset class="bk-cols"><legend class="small muted">O que restaurar</legend>
        <div class="row" style="gap:6px;margin-bottom:6px"><button class="btn sm" data-bk="todas" ${ocupado ? 'disabled' : ''}>Marcar todas</button><button class="btn sm" data-bk="nenhuma" ${ocupado ? 'disabled' : ''}>Desmarcar todas</button></div>
        ${COLECOES.filter(([c]) => a.cols[c]).map(([c, nome]) => { const n = Object.keys(a.cols[c]).length;
          return `<label class="row small"><input type="checkbox" data-bk-col="${c}" ${S.sel[c] ? 'checked' : ''} ${n && !ocupado ? '' : 'disabled'}> ${h(nome)} <span class="muted">(${n})</span></label>`; }).join('')}
      </fieldset>
      <p class="small" style="margin:0;color:var(--orange)">Os documentos do arquivo substituem os atuais com o mesmo nome. O que não está no arquivo continua como está.
        Antes de gravar, a Mesa baixa um backup do estado atual, para você poder desfazer.</p>
      <label class="f"><span class="small">Para confirmar, digite <b>${CONFIRMA}</b></span><input id="bk-conf" data-bk-conf value="${h(S.confirma)}" autocomplete="off" ${ocupado ? 'disabled' : ''}></label>
      <div class="row"><button class="btn danger" id="bk-rest" data-bk="restaurar" ${!ocupado && nDocs && S.confirma.trim().toUpperCase() === CONFIRMA ? '' : 'disabled'}>Restaurar ${plural(nDocs, 'documento', 'documentos')}</button>
        <button class="btn" data-bk="cancelar" ${ocupado ? 'disabled' : ''}>Cancelar</button></div></div>`;
  }
  return `<div class="panel stack" style="max-width:680px" id="bk-painel"><h3 style="margin:0">Backup da campanha</h3>
    <p class="muted small" style="margin:0">Baixa num arquivo tudo o que a Mesa guarda: fichas, masmorras, Homebrew, diário, mapas, lojas e o resto. Guarde o arquivo fora daqui (no computador ou num drive).
      As imagens enviadas não vão no arquivo, só a referência a elas.</p>
    <p class="small" style="margin:0">Último backup: ${ultimoTxt()}</p>
    <div class="row"><button class="btn pri" data-bk="baixar" ${ocupado ? 'disabled' : ''}>Baixar backup</button>
      <label class="btn${ocupado ? ' disabled' : ''}"${ocupado ? ' style="opacity:.5;pointer-events:none"' : ''}><input type="file" accept=".json,application/json" data-bk-file hidden>Restaurar de um arquivo…</label></div>
    ${T ? `<div class="row" aria-live="polite"><span class="st run">${h(T.tipo)}</span><span class="small muted" id="bk-prog">${h(T.txt || '')}</span></div>` : ''}
    ${S.msg ? `<p class="small" role="status" style="margin:0;color:var(--green)">${S.msg}</p>` : ''}
    ${S.erro ? `<p class="small" role="alert" style="margin:0;color:var(--red)">${S.erro}</p>` : ''}
    ${rest}</div>`;
}
/* lembrete no topo da Mesa (só o dono): nunca fez backup, ou o último tem mais de 7 dias */
function alerta(){
  if (!dono() || !S.leuUltimo || S.trab) return '';
  const at = S.ultimo && S.ultimo.at || 0;
  if (at && Date.now() - at < LEMBRAR) return '';
  if (Date.now() - lerSalvo() < 3 * DIA) return '';
  return `<div class="notice bk-alerta" role="status">${at ? 'O último backup da campanha foi há ' + plural(dias(at), 'dia', 'dias') + '.' : 'A campanha ainda não tem nenhum backup.'}
    <button class="btn sm pri" data-bk="baixar">Baixar backup agora</button> <button class="btn sm" data-bk="adiar">Lembrar daqui a 3 dias</button></div>`;
}

/* ---------- ações ---------- */
async function acaoBaixar(){
  if (S.trab || !dono()) return;
  S.trab = {tipo:'Backup', txt:'começando'}; S.msg = ''; S.erro = ''; M.render();
  try {
    const r = await baixar(progresso);
    S.msg = 'Backup salvo: ' + h(r.nome) + ' (' + plural(r.docs, 'documento', 'documentos') + ').';
    if (r.falhas.length){ S.erro = 'Não consegui ler: ' + h(r.falhas.join(', ')) + '. O resto está no arquivo.'; falhou('backup (leitura)', r.falhas.join(', ')); }
  } catch (e){
    if (e && e.code === 'declined') S.erro = 'O download foi cancelado. Nada foi salvo.';
    else { S.erro = 'Não consegui baixar o backup (' + h((e && (e.code || e.message)) || 'erro') + ').'; falhou('backup (baixar)', e); }
  }
  S.trab = null; M.render();
}
async function acaoRestaurar(){
  if (S.trab || !S.arq || !dono() || S.confirma.trim().toUpperCase() !== CONFIRMA) return;
  S.msg = ''; S.erro = ''; S.trab = {tipo:'Restaurando', txt:'baixando o backup do estado atual'}; M.render();
  try { await baixar(t => progresso('backup do estado atual: ' + t), 'antes-de-restaurar'); }
  catch (e){
    S.erro = 'Não restaurei nada: antes eu precisava baixar o backup do estado atual e não consegui (' + h((e && (e.code || e.message)) || 'erro') + ').';
    if (!(e && e.code === 'declined')) falhou('backup (antes de restaurar)', e);
    S.trab = null; M.render(); return;
  }
  const r = await restaurar(progresso);
  S.trab = null; S.confirma = '';
  if (r.falhas.length){
    S.erro = 'Gravei ' + (r.total - r.falhas.length) + ' de ' + r.total + '. Falharam: ' + h(r.falhas.slice(0, 8).join(', ')) + (r.falhas.length > 8 ? ' e mais ' + (r.falhas.length - 8) : '') + '.';
    falhou('backup (restaurar)', r.falhas.length + ' documentos: ' + r.falhas.slice(0, 5).join(', '));
  } else { S.msg = 'Restaurado: ' + plural(r.total, 'documento gravado', 'documentos gravados') + '. O backup de antes ficou salvo como arquivo "…-antes-de-restaurar".'; S.arq = null; }
  M.toast(r.falhas.length ? 'Restauração com falhas: veja a aba Mestres.' : 'Campanha restaurada.');
  M.render();
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-bk]'); if (!b || !dono()) return;
  const a = b.dataset.bk;
  if (a === 'baixar') acaoBaixar();
  else if (a === 'adiar'){ try { localStorage.setItem(ADIAR, String(Date.now())); } catch {} M.render(); }
  else if (a === 'restaurar') acaoRestaurar();
  else if (a === 'cancelar'){ S.arq = null; S.confirma = ''; S.erro = ''; M.render(); }
  else if ((a === 'todas' || a === 'nenhuma') && S.arq){ Object.keys(S.arq.cols).forEach(c => { S.sel[c] = a === 'todas' && Object.keys(S.arq.cols[c]).length > 0; }); M.render(); }
});
document.addEventListener('change', e => {
  const el = e.target; if (!dono()) return;
  if (el.hasAttribute && el.hasAttribute('data-bk-file')){ const f = el.files && el.files[0]; el.value = ''; lerArquivo(f); }
  else if (el.dataset && el.dataset.bkCol){ S.sel[el.dataset.bkCol] = el.checked; M.render(); }
});
/* o botão Restaurar liga quando o texto bate, sem redesenhar a tela (o campo está com o foco) */
document.addEventListener('input', e => {
  const el = e.target; if (!el.hasAttribute || !el.hasAttribute('data-bk-conf')) return;
  S.confirma = el.value;
  const b = $('#bk-rest'); if (b && S.arq){ const n = Object.keys(S.arq.cols).filter(c => S.sel[c]).reduce((k, c) => k + Object.keys(S.arq.cols[c]).length, 0);
    b.disabled = !!S.trab || !n || S.confirma.trim().toUpperCase() !== CONFIRMA; }
});

/* ---------- início ---------- */
function start(db){
  S.db = db || null;
  if (!db) return;
  papel();
}
let leu = false;
function papel(){
  if (!S.db || leu || !dono()) return;
  leu = true;
  S.db.doc('config/backup').get().then(d => { const v = d && d.exists ? d.data() : null; S.ultimo = v && +v.at ? {at:+v.at, por:String(v.por || '')} : null; S.leuUltimo = true; M.render(); },
    e => { leu = false; falhou('backup (data do último)', e); });
}
/* testes (TESTES/casos): banco falso e arquivo capturado */
const teste = {usar(db, fnSaida){ S.db = db; forcaDono = !!db; saida = fnSaida || null; leu = false; S.leuUltimo = false; S.arq = null; S.msg = ''; S.erro = ''; S.trab = null; papel(); },
  lerArquivo, estado:() => S, COLECOES};
return {view, alerta, start, papel, teste};
};
