/* ================= INÍCIO DO MESTRE (primeira aba do mestre; a Mesa sempre abre aqui) =================
   Só lê o que as outras partes já têm (nada novo no banco):
   1. Sessão: aberta ou não (Diário), masmorra marcada para hoje, revisão em lote.
   2. Precisa de você: pedidos dos jogadores (fichas novas à parte), sessão encerrada sem diário, problemas recentes, backup.
   3. O grupo: fichas ativas dos jogadores, por campanha (classe, nível, CA, PV, condições).
   4. Última sessão: começo do resumo do último diário.
   5. Ferramentas por momento: Preparar / Na mesa / Depois (atalhos para as abas, que continuam todas no topo).
   M = {h, icon, pend, emLote, grupo, diario, sessaoMas, backup, prob, ir(aba, tab), abrirFicha(id), toast} */
window.MESA_INICIO = function(M){
'use strict';
const h = M.h;
const DIA = 864e5;
const dataBr = t => new Date(t).toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit', year:'numeric'});
const horaBr = t => new Date(t).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});
const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
const corte = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s; };
const seguro = (fn, padrao) => { try { const v = fn(); return v === undefined ? padrao : v; } catch (e){ return padrao; } };

const FERRAMENTAS = [
  ['Preparar', 'antes da sessão', [['aventuras', 'Aventuras', 'livro'], ['masmorras', 'Masmorras', 'masmorra'], ['mundo', 'Mundo', 'mapa'], ['homebrew', 'Homebrew', 'frasco']]],
  ['Na mesa', 'durante o jogo', [['fichas', 'Fichas', 'ficha'], ['eventos', 'Eventos', 'dado'], ['tabelas', 'Tabelas', 'dado'], ['loja', 'Loja', 'loja'], ['magias', 'Magias', 'magia']]],
  ['Depois', 'fim da sessão', [['diario', 'Diário', 'pena']]]
];

/* ---------- 1. sessão ---------- */
function sessaoHtml(){
  const D = M.diario(), ativa = seguro(() => D.sessaoAtiva(), null), mas = seguro(() => M.sessaoMas(), null), lote = M.emLote();
  const btnMas = mas ? `<button class="btn${ativa ? ' pri' : ''}" data-act="sessao-entrar">Abrir a masmorra de hoje: ${h(mas.nome)}</button>` : '';
  if (ativa){
    const n = lote ? M.pend().filter(i => i.type !== 'criar').length : 0;
    return `<div class="panel ini-sessao on"><div class="row between" style="gap:8px;flex-wrap:wrap">
      <div><h3 style="margin:0">🎲 Sessão em andamento</h3><span class="muted small">${h(ativa.nome)} · começou ${dataBr(ativa.inicio)} às ${horaBr(ativa.inicio)}</span></div>
      <div class="row" style="gap:6px;flex-wrap:wrap">${btnMas}<button class="btn" data-act="aba" data-aba="diario">Diário da sessão</button>
        ${lote ? `<button class="btn${n ? ' ok' : ''}" data-ini="ir" data-aba="fichas" data-tab="aprovacoes">Encerrar e revisar${n ? ' (' + n + ')' : ''}</button>` : ''}</div></div></div>`;
  }
  return `<div class="panel ini-sessao"><div class="row between" style="gap:8px;flex-wrap:wrap">
    <div><h3 style="margin:0">Nenhuma sessão aberta</h3><span class="muted small">${mas ? 'A masmorra de hoje já está marcada. ' : ''}Quando algo acontecer na mesa (uma rolagem, um item), a sessão se abre sozinha.</span></div>
    <div class="row" style="gap:6px;flex-wrap:wrap">${btnMas}<button class="btn${mas ? '' : ' pri'}" data-ini="iniciar">Iniciar sessão</button></div></div></div>`;
}

/* ---------- 2. precisa de você ---------- */
function pendencias(){
  const out = [], P = M.pend(), novas = P.filter(i => i.type === 'criar').length, outros = P.length - novas, lote = M.emLote();
  if (novas) out.push(['📝', plural(novas, 'ficha nova esperando aprovação', 'fichas novas esperando aprovação'), `<button class="btn sm pri" data-ini="ir" data-aba="fichas" data-tab="aprovacoes">Ver ${novas === 1 ? 'a ficha' : 'as fichas'}</button>`]);
  if (outros) out.push(['📬', plural(outros, 'pedido dos jogadores', 'pedidos dos jogadores') + (lote ? ' para a revisão do fim da sessão' : ' esperando aprovação'),
    `<button class="btn sm${lote ? '' : ' pri'}" data-ini="ir" data-aba="fichas" data-tab="aprovacoes">${lote ? 'Revisão da sessão' : 'Aprovar'}</button>`]);
  const semDiario = seguro(() => M.diario().semDiario(), []);
  if (semDiario.length){ const s = semDiario[0];
    out.push(['🖋️', (semDiario.length > 1 ? plural(semDiario.length, 'sessão encerrada', 'sessões encerradas') + ' sem diário. A mais recente: ' : 'Sessão encerrada sem diário: ') + h(s.nome),
      `<span class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm" data-act="aba" data-aba="diario">Escrever o diário</button><button class="btn sm" data-ini="dispensar" data-sid="${h(s.id)}">Não precisa de diário</button>${semDiario.length > 1 ? `<button class="btn sm" data-ini="dispensar-todas">Nenhuma precisa (${semDiario.length})</button>` : ''}</span>`]); }
  const b = M.backup();
  if (b && b.leu){
    const d = b.ultimo ? Math.floor((Date.now() - b.ultimo) / DIA) : -1;
    if (d < 0 || d >= 7) out.push(['💾', d < 0 ? 'A campanha ainda não tem backup em arquivo.' : 'O último backup em arquivo foi há ' + plural(d, 'dia', 'dias') + '.', '<button class="btn sm" data-ini="ir" data-aba="mestres">Ir ao backup</button>']);
    if (b.erro) out.push(['⚠', 'A cópia automática do banco falhou.', '<button class="btn sm" data-ini="ir" data-aba="mestres">Ver</button>']);
  }
  const np = M.prob();
  if (np) out.push(['⚠', plural(np, 'problema registrado', 'problemas registrados') + ' neste navegador.', '<button class="btn sm" data-prob="abrir">Ver problemas</button>']);
  return out;
}
function pendHtml(){
  const L = pendencias();
  return `<div class="panel"><h3>Precisa de você</h3>${L.length
    ? `<ul class="ini-pend">${L.map(([ic, txt, btn]) => `<li><span class="ini-ic" aria-hidden="true">${ic}</span><span class="ini-txt">${txt}</span>${btn}</li>`).join('')}</ul>`
    : '<p class="muted small" style="margin:0">✓ Nada pendente. Nenhum pedido, diário ou backup esperando.</p>'}</div>`;
}

/* ---------- 3. o grupo ---------- */
function cartao(g){
  const r = g.max ? Math.max(0, Math.min(1, g.pv / g.max)) : 0;
  const cond = (g.cond || []).map(c => `<span title="${h(c.nome)}">${h(c.ico)}</span>`).join('') + (g.ex ? `<span title="Exaustão ${g.ex}">😩${g.ex}</span>` : '');
  return `<button class="ini-pj" data-act="mini-abrir" data-id="${h(g.id)}" title="Abrir a ficha de ${h(g.nome)}">
    <span class="ini-pj-nome">${h(g.nome)}</span><span class="muted small">${h(g.classe)} ${g.nivel} · CA ${g.ca}</span>
    <span class="hpbar" style="height:6px"><i style="width:${r * 100}%;background:${g.cor}"></i></span>
    <span class="small">${g.pv} / ${g.max} PV${g.temp ? ` <span style="color:var(--blue)">+${g.temp}</span>` : ''}${g.pv === 0 ? ' · <b style="color:var(--red)">caído</b>' : ''}</span>
    ${g.falta ? `<span class="small ini-falta">📝 ${h(corte(g.falta, 70))}</span>` : ''}
    ${cond || g.conc ? `<span class="small ini-cond">${cond}${g.conc ? ` <span title="${h(g.conc)}">🔮</span>` : ''}</span>` : ''}</button>`;
}
function grupoHtml(){
  const G = seguro(() => M.grupo(), []);
  if (!G.length) return `<div class="panel"><h3>O grupo</h3><p class="muted small" style="margin:0">Nenhuma ficha ativa de jogador ainda.</p></div>`;
  const camps = {}; G.forEach(g => (camps[g.campanha] ||= []).push(g));
  const nomes = Object.keys(camps).sort((a, b) => (!a) - (!b) || a.localeCompare(b));
  return `<div class="panel"><h3>O grupo</h3>${nomes.map(c => `${nomes.length > 1 ? `<h4 class="ini-camp">${c ? h(c) : 'Sem campanha'}</h4>` : ''}
    <div class="ini-grupo">${camps[c].map(cartao).join('')}</div>`).join('')}</div>`;
}

/* ---------- 4. última sessão ---------- */
function ultimaHtml(){
  const d = seguro(() => M.diario().diarios()[0], null);
  if (!d) return '';
  return `<div class="panel"><div class="row between" style="gap:8px"><h3 style="margin:0">Última sessão</h3><button class="btn sm" data-act="aba" data-aba="diario">Ler no Diário</button></div>
    <p class="small" style="margin:6px 0 0"><b>${h(d.nome || 'Sessão')}</b>${d.inicio ? ` <span class="muted">· ${dataBr(d.inicio)}</span>` : ''}</p>
    ${d.resumo ? `<p class="small muted" style="margin:4px 0 0">${h(corte(d.resumo, 320))}</p>` : ''}</div>`;
}

/* ---------- 5. ferramentas ---------- */
function ferramentasHtml(){
  return `<div class="panel"><h3>Ferramentas</h3><div class="ini-ferr">${FERRAMENTAS.map(([t, sub, L]) => `<div><h4 style="margin:0">${t} <span class="muted small">· ${sub}</span></h4>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">${L.map(([k, nome, ic]) => k === 'magias' ? `<button class="btn sm" data-act="comp-magias">${M.icon(ic)} ${nome}</button>` : `<button class="btn sm" data-act="aba" data-aba="${k}">${M.icon(ic)} ${nome}</button>`).join('')}</div></div>`).join('')}</div></div>`;
}

function view(){
  const G = M.guia && M.guia(); /* guia do mestre (mesa-guia-mestre.js) */
  return `<div class="ini stack">${G ? G.view() : ''}${sessaoHtml()}${pendHtml()}${grupoHtml()}${ultimaHtml()}${ferramentasHtml()}${G ? G.botao() : ''}</div>`;
}

document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-ini]'); if (!t) return;
  const a = t.dataset.ini;
  if (a === 'ir') M.ir(t.dataset.aba, t.dataset.tab || '');
  else if (a === 'dispensar' || a === 'dispensar-todas'){
    const D = M.diario(), L = a === 'dispensar' ? [t.dataset.sid] : seguro(() => D.semDiario().map(s => s.id), []);
    t.disabled = true;
    L.reduce((p, sid) => p.then(() => D.dispensar(sid, true)), Promise.resolve())
      .then(() => M.toast((L.length > 1 ? plural(L.length, 'sessão marcada', 'sessões marcadas') : 'Sessão marcada') + ' como “não precisa de diário”. Para desfazer, abra a sessão no Diário.'),
        err => M.toast('Não foi possível marcar a sessão (' + ((err && err.code) || 'erro') + ').')).finally(() => M.render()); }
  else if (a === 'iniciar'){ t.disabled = true;
    Promise.resolve(seguro(() => M.diario().iniciar(''), null)).then(s => { if (s) M.toast('Sessão iniciada: ' + s.nome + '.'); }, err => M.toast('Não foi possível iniciar a sessão (' + ((err && err.code) || 'erro') + ').')).finally(() => M.render()); }
});
return {view, pendencias};
};
