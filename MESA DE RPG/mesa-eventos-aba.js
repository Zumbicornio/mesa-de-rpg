/* ================= EVENTOS (aba só de mestres): window.MESA_EV(M, X) devolve o EV
   Arquivo separado do mesa.html (carregado por <script src> antes do script principal). O código foi movido sem
   mudanças: a função é chamada no mesmo ponto onde antes rodava o bloco, então os nomes do script principal
   (S, derive, MESA_API...) já existem quando ela roda. ================= */
window.MESA_EV = function(M, X){
const $ = s => document.querySelector(s);
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr = x => Array.isArray(x) ? x : [];
const str = x => (x === null || x === undefined) ? '' : String(x).trim();
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const render = () => M.render();
const DEMO = 'mesa-eventos-demo', LOCAL = 'mesa-eventos-sorteio';
const MAX_HIST = 12;

const S = {tela:'sortear', db:null, docs:{}, carregou:false, aviso:'', erro:'',
  cat:'cidade', camp:'', atual:null, usados:{}, hist:[], aviso2:'',
  quem:'', edEv:null, rasc:null, rascCat:null, apagarEv:null, apagarCat:false, restaurar:false, salvando:false,
  /* importar de prints: imp = null (fechado) ou {imgs, dica, lendo, erro, rev}; sample/lim = Claude da página */
  imp:null, sample:null, lim:null, negado:false};

/* ---------- guardado neste navegador: categoria, grupo, eventos já sorteados e histórico ---------- */
function lerLocal(){ try { const o = JSON.parse(localStorage.getItem(LOCAL) || '{}') || {};
  if (o.cat) S.cat = o.cat; if (typeof o.camp === 'string') S.camp = o.camp;
  if (o.usados && typeof o.usados === 'object') S.usados = o.usados; if (Array.isArray(o.hist)) S.hist = o.hist.slice(0, MAX_HIST);
  if (o.atual && typeof o.atual === 'object') S.atual = o.atual; } catch {} }
function gravarLocal(){ try { localStorage.setItem(LOCAL, JSON.stringify({cat:S.cat, camp:S.camp, usados:S.usados, hist:S.hist, atual:S.atual})); } catch {} }

/* ---------- categorias = base embutida + o que o mestre salvou ---------- */
function categorias(){
  const out = [], vistos = new Set();
  EV_BASE.forEach((b, i) => { vistos.add(b.id); const d = S.docs[b.id];
    if (d && d.apagada) return;
    out.push(d ? {...d, id:b.id, base:true, ordem:d.ordem ?? i, editada:true} : {...b, base:true, ordem:i, editada:false}); });
  Object.values(S.docs).forEach(d => { if (!vistos.has(d.id) && !d.apagada) out.push({...d, base:false, ordem:d.ordem ?? 100}); });
  return out.sort((a, b) => a.ordem - b.ordem || String(a.nome).localeCompare(String(b.nome), 'pt'));
}
const catDe = id => categorias().find(c => c.id === id) || null;
function catAtual(){ const cs = categorias(); let c = cs.find(x => x.id === S.cat); if (!c && cs.length){ c = cs[0]; S.cat = c.id; } return c || null; }

function lerDemo(){ try { return JSON.parse(localStorage.getItem(DEMO) || '{}') || {}; } catch { return {}; } }
function gravarDemo(){ try { localStorage.setItem(DEMO, JSON.stringify(S.docs)); } catch {} }
async function salvarCat(c){
  const doc = {tipo:'eventos', nome:str(c.nome).slice(0, 60) || 'Sem nome', fonte:str(c.fonte).slice(0, 200), ordem:c.ordem ?? 100,
    eventos:arr(c.eventos).map(e => ({id:e.id, t:str(e.t).slice(0, 80), x:str(e.x).slice(0, 2000), m:arr(e.m).slice(0, 8), p:!!e.p})),
    at:Date.now(), autor:M.myId() || ''};
  S.docs = {...S.docs, [c.id]:{id:c.id, ...doc}};
  if (S.db) await S.db.collection('homebrew').doc('ev-' + c.id).set(doc); else gravarDemo();
}
async function apagarDoc(id, marcar){
  const novo = {...S.docs};
  if (marcar){ novo[id] = {id, tipo:'eventos', apagada:true, at:Date.now()}; S.docs = novo;
    if (S.db) await S.db.collection('homebrew').doc('ev-' + id).set({tipo:'eventos', apagada:true, at:Date.now()}); else gravarDemo(); return; }
  delete novo[id]; S.docs = novo;
  if (S.db) await S.db.collection('homebrew').doc('ev-' + id).delete(); else gravarDemo();
}

/* ---------- monstros, dados e grupo ---------- */
const monEn = en => X.dados.MON.find(m => m.en === en) || null;
function monDeNome(nome){ const n = norm(nome); return X.dados.MON.find(m => norm(m.pt) === n || norm(m.en) === n) || null; }
function rolar(expr){
  const m = /^(\d+)d(\d+)$/.exec(expr); if (!m) return null;
  const n = Math.min(+m[1], 100), f = Math.max(+m[2], 1), buf = new Uint32Array(n); crypto.getRandomValues(buf);
  const dados = [...buf].map(x => 1 + (x % f)); return {dados, total:dados.reduce((a, b) => a + b, 0)};
}
const sorteio = n => { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] % n; };
const grupo = () => arr(M.grupo(S.camp, []));
function alvoNovo(evitar){
  const g = grupo(); if (!g.length) return null;
  const op = g.length > 1 && evitar ? g.filter(x => x.id !== evitar) : g;
  const x = op[sorteio(op.length)]; return {id:x.id, nome:x.nome};
}
/* texto do evento: dados viram botões de rolar, CDs em destaque */
function textoHtml(x, rol){
  let k = 0;
  return h(x).replace(/\b(\d+)d(\d+)\b/g, (s) => { const i = k++, r = rol && rol[i];
      return `<button class="ev-dado" data-act="ev-rolar" data-i="${i}" data-e="${s}" title="Rolar ${s}">${s}</button>${r ? `<span class="ev-res" aria-live="polite"> = <b>${r.total}</b> <span class="muted small">[${r.dados.join(', ')}]</span></span>` : ''}`; })
    .replace(/\bCD \d+/g, s => `<b class="ev-cd">${s}</b>`);
}

/* ---------- testes escritos no texto do evento ----------
   "teste de Destreza (Acrobacia) CD 13", "teste de Atletismo CD 14", "teste de Força CD 12" e
   "salvaguarda de Destreza CD 13" (ou "teste de resistência de ...") viram botões: o mestre escolhe o personagem
   e a Mesa rola pela ficha (MESA_API.teste: bônus, condições, histórico) e compara com a CD. Lido do texto, sem IA. */
const ATR_RE = 'for[cç]a|destreza|constitui[cç][aã]o|intelig[eê]ncia|sabedoria|carisma';
const atrDe = n => { const x = norm(n); return Object.keys(AB_NOME).find(k => norm(AB_NOME[k]) === x) || null; };
const perDe = n => { const x = norm(n).replace(/^de /, ''); const s = SKILLS.find(([, nome]) => norm(nome) === x); return s || null; };
function testesDe(texto){
  const out = [], vistos = new Set(), add = (k, rot, cd) => { const id = k + '|' + cd; if (!vistos.has(id)){ vistos.add(id); out.push({k, rot, cd:+cd}); } };
  const t = String(texto || '');
  for (const m of t.matchAll(new RegExp('(?:salvaguarda|teste de resist[eê]ncia|resist[eê]ncia) de (' + ATR_RE + ')\\s*(?:\\([^)]*\\)\\s*)?CD\\s*(\\d+)', 'gi'))){
    const a = atrDe(m[1]); if (a) add('res:' + a, 'Salvaguarda de ' + AB_NOME[a], m[2]); }
  for (const m of t.matchAll(new RegExp('teste de (' + ATR_RE + ')\\s*\\(([^)]+)\\)\\s*CD\\s*(\\d+)', 'gi'))){
    const a = atrDe(m[1]), s = perDe(m[2]); if (!a) continue;
    if (s) add('per:' + s[0], AB_NOME[a] + ' (' + s[1] + ')', m[3]); else add('atr:' + a, AB_NOME[a] + ' (' + m[2].trim() + ')', m[3]); }
  for (const m of t.matchAll(new RegExp('teste de (' + ATR_RE + ')\\s+CD\\s*(\\d+)', 'gi'))){
    const a = atrDe(m[1]); if (a) add('atr:' + a, AB_NOME[a], m[2]); }
  for (const m of t.matchAll(/teste de ([A-Za-zÀ-ú ]{4,24}?)\s+CD\s*(\d+)/gi)){
    const s = perDe(m[1]); if (s) add('per:' + s[0], s[1], m[2]); }
  return out;
}
function testar(i){
  const a = S.atual; if (!a) return;
  const c = catDe(a.cat), e = c && c.eventos.find(x => x.id === a.id); if (!e) return;
  const T = testesDe(e.x)[i]; if (!T) return;
  const g = grupo(), quem = g.find(x => x.id === S.quem) || (a.alvo && g.find(x => x.id === a.alvo.id)) || g[0];
  if (!quem){ M.toast('Nenhum personagem ativo no grupo escolhido.'); return; }
  const r = M.teste(quem.id, T.k, {cd:T.cd, local:'Evento: ' + e.t});
  if (!r){ M.toast('Não consegui rolar esse teste para ' + quem.nome + '.'); return; }
  const tst = {...(a.tst || {})}; tst[i] = [{nome:quem.nome, nat:r.nat, bonus:r.bonus, total:r.total, ok:r.ok, modo:r.modo || '', dados:r.dados, piso:r.piso || 0}, ...(tst[i] || [])].slice(0, 8);
  a.tst = tst; gravarLocal(); render();
}
function testesHtml(e){
  const T = testesDe(e.x); if (!T.length) return '';
  const a = S.atual, g = grupo();
  if (!g.length) return `<div class="ev-testes"><span class="muted small">Testes deste evento</span><p class="small muted" style="margin:4px 0 0">${T.map(t => h(t.rot) + ' CD ' + t.cd).join(' · ')} — não há personagens ativos no grupo escolhido para rolar.</p></div>`;
  const sel = g.find(x => x.id === S.quem) || (a.alvo && g.find(x => x.id === a.alvo.id)) || g[0];
  const sinal = n => (n >= 0 ? '+' : '') + n;
  return `<div class="ev-testes"><div class="row" style="align-items:flex-end;gap:8px"><span class="muted small">Testes deste evento</span>
      <label class="small muted">Rolar para <select data-ev-quem aria-label="Personagem que rola">${g.map(x => `<option value="${h(x.id)}" ${x.id === sel.id ? 'selected' : ''}>${h(x.nome)}</option>`).join('')}</select></label></div>
    ${T.map((t, i) => { const rs = (a.tst || {})[i] || [];
      return `<div class="ev-teste"><button class="btn sm" data-act="ev-testar" data-i="${i}">🎲 ${h(t.rot)} <b class="ev-cd">CD ${t.cd}</b></button>
        ${rs.length ? `<ul class="ev-tres">${rs.map(r => `<li><b>${h(r.nome)}</b>: ${r.dados.length > 1 ? `[${r.dados.join(', ')}] ${r.modo === 'vant' ? 'vantagem' : r.modo === 'desv' ? 'desvantagem' : ''} → ` : ''}${r.nat}${r.piso ? ' → ' + r.piso : ''} ${sinal(r.bonus).replace(/^([+-])/, '$1 ')} = <b>${r.total}</b> ${r.ok ? '<span class="chip ok">passou</span>' : '<span class="chip falha">falhou</span>'}</li>`).join('')}</ul>` : ''}</div>`; }).join('')}
  </div>`;
}

/* ---------- sorteio ---------- */
function sortear(){
  const c = catAtual(); if (!c || !c.eventos.length) return;
  const usados = new Set(arr(S.usados[c.id]).filter(id => c.eventos.some(e => e.id === id)));
  let livres = c.eventos.filter(e => !usados.has(e.id));
  S.aviso2 = '';
  if (!livres.length){ usados.clear(); livres = c.eventos.slice(); S.aviso2 = 'Todos os eventos desta categoria já tinham saído. A lista recomeçou.'; }
  const e = livres[sorteio(livres.length)]; usados.add(e.id); S.usados[c.id] = [...usados];
  mostrar(c.id, e.id);
}
function mostrar(catId, evId, alvo){
  const c = catDe(catId), e = c && c.eventos.find(x => x.id === evId); if (!e) return;
  S.quem = ''; /* evento novo: quem rola volta a ser o personagem envolvido (ou o primeiro do grupo) */
  S.atual = {cat:catId, id:evId, alvo:alvo !== undefined ? alvo : (e.p ? alvoNovo() : null), rol:{}};
  S.hist = [{cat:catId, id:evId, t:e.t, alvo:S.atual.alvo, at:Date.now()}, ...S.hist.filter(x => !(x.cat === catId && x.id === evId))].slice(0, MAX_HIST);
  gravarLocal();
}

/* ---------- importar eventos de prints ----------
   O mestre manda prints (de livro, site, rede social...), o Claude lê e devolve os eventos já em português,
   no formato da aba. O mestre confere, corrige e escolhe quais entram na categoria aberta. Nada é salvo antes disso. */
const ERROS_IA = {
  not_granted:'O Claude não foi liberado para esta página. Permita o uso do Claude no menu de permissões do QG.',
  sampling_disabled:'O Claude não está disponível nesta conta.',
  rate_limited:'Limite de uso do Claude atingido por agora. Espere um pouco e tente de novo.',
  refused:'O Claude recusou o pedido. Confira os prints e tente de novo.',
  invalid_json:'A resposta veio num formato que a página não entendeu. Tente de novo.',
  prompt_too_large:'Material grande demais. Mande menos prints por vez.',
  images_unavailable:'Esta visualização não consegue enviar imagens ao Claude.',
  image_rejected:'O Claude não aceitou uma das imagens (formato, tamanho ou quantidade). Use PNG, JPG ou WebP.',
  session_expired:'Sua sessão expirou. Entre de novo no claude.ai e recarregue a página.',
  empty_completion:'O Claude não respondeu nada. Tente de novo.'
};
const msgIa = e => ERROS_IA[e && e.code] || (e && (e.code === 'cancelled' || e.name === 'AbortError') ? 'Leitura parada.' : 'Falha ao falar com o Claude (' + ((e && (e.code || e.message)) || 'erro') + '). Tente de novo.');
const podeIa = () => !!S.sample && !S.negado;
const podeImg = () => podeIa() && !!(S.lim && S.lim.images);
const maxImgs = () => (S.lim && S.lim.images && S.lim.images.maxCount) || 5;
const tiposImg = () => (S.lim && S.lim.images && arr(S.lim.images.mediaTypes).length) ? S.lim.images.mediaTypes : ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
async function miniatura(blob){
  const bmp = await createImageBitmap(blob);
  const k = Math.min(1, 220 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); if (bmp.close) bmp.close();
  return c.toDataURL('image/jpeg', .8);
}
async function addImgs(files){
  const I = S.imp; if (!I || I.rev || I.lendo) return;
  const tipos = tiposImg(), max = maxImgs(), ruins = [];
  I.erro = '';
  for (const file of Array.from(files || [])){
    if (!file || !String(file.type).startsWith('image/')) continue;
    if (!tipos.includes(file.type)){ ruins.push(file.name || file.type); continue; }
    if (I.imgs.length >= max){ I.erro = 'Cabem até ' + max + ' prints por leitura. Os outros ficaram de fora: leia estes e depois mande o resto.'; break; }
    let mini = ''; try { mini = await miniatura(file); } catch { ruins.push(file.name || 'imagem'); continue; }
    I.imgs.push({id:Math.random().toString(36).slice(2), blob:file, mini, nome:file.name || 'print colado'});
  }
  if (ruins.length) I.erro = 'Não consegui usar: ' + ruins.join(', ') + '. Use PNG, JPG ou WebP (fotos HEIC do iPhone: tire um print da tela).';
  render();
}
function promptImport(c, n, dica){
  const ja = c.eventos.map(e => e.t).slice(0, 120);
  return `Você vai ler ${n === 1 ? '1 imagem anexada' : n + ' imagens anexadas (na ordem em que o mestre enviou; um evento pode continuar de uma imagem para a outra)'} com eventos aleatórios para uma mesa de RPG da 5ª edição (regras de 2024).
O mestre vai pôr esses eventos na categoria "${c.nome}" da aba Eventos do QG do Aventureiro dele.

Para cada evento que aparece nas imagens, devolva:
- "t": título curto em português do Brasil (até 80 caracteres). Se a imagem não tiver título, crie um que resuma o evento.
- "x": o que acontece, em português do Brasil, fiel ao original (até 2000 caracteres). Mantenha números, dados e CDs.
  Escreva dados como 2d6 ou 1d4 (sem espaço), CD como "CD 13", testes como "teste de Destreza (Acrobacia) CD 13"
  e testes de resistência como "salvaguarda de Destreza CD 13" (a Mesa transforma esses trechos em botões de rolar).
  Use os termos oficiais da 5ª edição em português: Força, Destreza, Constituição, Inteligência, Sabedoria, Carisma; Acrobacia, Atletismo,
  Enganação, Furtividade, Intimidação, Intuição, Investigação, Percepção, Persuasão, Prestidigitação, Sobrevivência etc.
  Distâncias em metros (5 pés = 1,5 m; 10 pés = 3 m; 30 pés = 9 m).
- "m": lista com os nomes em inglês das criaturas do evento que precisam de ficha de monstro (ex.: "Guard", "Bandit", "Wolf"), como no SRD. Lista vazia se não houver.
- "p": true se o evento envolve diretamente um dos personagens do grupo (alguém pede ajuda a ele, ele é acusado, é o alvo...). Senão false.

Ignore o que não for evento: legendas, hashtags, nome do perfil, propaganda, numeração solta.
Não invente eventos que não estão nas imagens.${ja.length ? `
A categoria já tem estes eventos; se algum dos prints for o mesmo, devolva assim mesmo (o mestre decide): ${ja.join(' · ')}` : ''}${str(dica) ? `
Observação do mestre: ${str(dica).slice(0, 600)}` : ''}

Responda só com JSON, sem texto antes ou depois: {"eventos":[{"t":"","x":"","m":[],"p":false}]}`;
}
function revDe(r, c){
  const ja = new Set(c.eventos.map(e => norm(e.t)));
  return arr(r && r.eventos).slice(0, 40).map(e => {
    e = e || {};
    const t = str(e.t || e.titulo).slice(0, 80), x = str(e.x || e.texto).slice(0, 2000), achados = [], faltam = [];
    arr(e.m || e.monstros).map(str).filter(Boolean).forEach(n => { const mo = monDeNome(n); if (mo){ if (!achados.includes(mo.pt)) achados.push(mo.pt); } else if (!faltam.includes(n)) faltam.push(n); });
    const dup = ja.has(norm(t));
    return {sel:!!(t && x) && !dup, t, x, m:achados.join(', '), faltam, p:e.p === true, dup};
  }).filter(e => e.t || e.x);
}
async function lerImport(){
  const I = S.imp, c = catAtual(); if (!I || !c || I.lendo || !podeImg()) return;
  if (!I.imgs.length){ I.erro = 'Escolha pelo menos um print.'; render(); return; }
  const ctl = new AbortController();
  I.erro = ''; I.lendo = {chars:0, ctl}; render();
  try {
    const r = await S.sample.json(promptImport(c, I.imgs.length, I.dica), {modelTier:'default', cache:false, signal:ctl.signal, images:I.imgs.map(i => i.blob),
      onText:({text}) => { if (I.lendo){ I.lendo.chars = text.length; const el = $('#ev-imp-chars'); if (el) el.textContent = text.length + ' caracteres recebidos'; } }});
    const rev = revDe(r, c);
    if (rev.length) I.rev = rev; else I.erro = 'Não achei nenhum evento nos prints. Confira se as imagens mostram o texto dos eventos.';
  } catch (e){
    I.erro = msgIa(e);
    if (e && e.code === 'not_granted') S.negado = true;
    if (!(e && (ERROS_IA[e.code] || e.code === 'cancelled' || e.name === 'AbortError'))) falhou('eventos (ler prints)', e);
  }
  I.lendo = null; render();
}
async function adicionarImport(){
  const I = S.imp, c = catAtual(); if (!I || !I.rev || !c || S.salvando) return;
  const sel = I.rev.filter(e => e.sel);
  if (!sel.length){ I.erro = 'Marque pelo menos um evento.'; render(); return; }
  const novos = [], erros = [], base = Date.now().toString(36);
  sel.forEach((e, k) => {
    const t = str(e.t), x = str(e.x), m = [], faltam = [];
    if (!t || !x){ erros.push('um evento marcado está sem título ou sem texto'); return; }
    str(e.m).split(/[,;]/).map(str).filter(Boolean).forEach(n => { const mo = monDeNome(n); if (mo){ if (!m.includes(mo.en)) m.push(mo.en); } else faltam.push(n); });
    if (faltam.length) erros.push('em "' + t + '", não achei ' + faltam.join(', ') + ' (use o nome da lista, em português ou inglês, ou apague)');
    novos.push({id:'e' + base + k, t:t.slice(0, 80), x:x.slice(0, 2000), m, p:!!e.p, ia:true});
  });
  if (erros.length){ I.erro = 'Antes de adicionar: ' + erros.join('; ') + '.'; render(); return; }
  const nc = copiaCat(c); nc.eventos.push(...novos);
  S.salvando = true; render();
  try { await salvarCat(nc); S.imp = null; M.toast(novos.length === 1 ? '1 evento adicionado.' : novos.length + ' eventos adicionados.'); }
  catch (err){ I.erro = erroSalvar(err); }
  S.salvando = false; render();
}
const contaImport = () => { const n = S.imp && S.imp.rev ? S.imp.rev.filter(e => e.sel).length : 0; return n === 1 ? 'Adicionar 1 evento' : 'Adicionar ' + n + ' eventos'; };
function painelImport(c){
  const I = S.imp; if (!I) return '';
  const aviso = typeof AVISO_APP === 'string' ? AVISO_APP : '';
  const topo = `<div class="row between"><h3 style="margin:0">Importar eventos de prints</h3><button class="btn sm" data-act="ev-imp-fechar" ${I.lendo || S.salvando ? 'disabled' : ''}>Fechar</button></div>`;
  const erro = I.erro ? `<p class="small" role="alert" style="margin:0;color:var(--red)">${h(I.erro)}</p>` : '';
  if (!podeIa()) return `<div class="panel stack ev-imp">${topo}<p class="notice">${S.negado ? ERROS_IA.not_granted : 'A leitura de prints usa o Claude, que não está disponível aqui (no modo demonstração não funciona). No QG de verdade, com o Claude liberado, este quadro lê as imagens.'}</p></div>`;
  if (!podeImg()) return `<div class="panel stack ev-imp">${topo}<p class="notice">${S.lim ? ERROS_IA.images_unavailable : 'Conferindo se o Claude pode receber imagens…'}</p></div>`;
  if (I.rev){
    const n = I.rev.length;
    return `<div class="panel stack ev-imp">${topo}
      <p class="small muted" style="margin:0">${n === 1 ? 'Achei 1 evento' : 'Achei ' + n + ' eventos'} nos prints. Confira o texto, corrija o que precisar e desmarque o que não quiser. Eles entram em <b>${h(c.nome)}</b>.</p>
      <ol class="ev-lista">${I.rev.map((e, i) => `<li class="ev-item aberto"><span class="ev-n num">${i + 1}</span><div class="ev-form">
        <label class="row small"><input type="checkbox" data-ev-imp="sel" data-i="${i}" ${e.sel ? 'checked' : ''}> <b>Adicionar este evento</b></label>
        ${e.dup ? `<p class="small" style="margin:0;color:var(--orange)">Já existe um evento com este título na categoria. Ele veio desmarcado.</p>` : ''}
        <label class="f"><span class="small muted">Título</span><input data-ev-imp="t" data-i="${i}" value="${h(e.t)}" maxlength="80"></label>
        <label class="f"><span class="small muted">O que acontece</span><textarea data-ev-imp="x" data-i="${i}" rows="5" maxlength="2000">${h(e.x)}</textarea></label>
        <label class="f"><span class="small muted">Monstros ligados, separados por vírgula</span><input data-ev-imp="m" data-i="${i}" value="${h(e.m)}" list="ev-mon-lista" placeholder="ex.: Guarda, Mastim"></label>
        ${e.faltam.length ? `<p class="small muted" style="margin:0">O Claude citou ${h(e.faltam.join(', '))}, que não tem ficha no QG. Ficou de fora.</p>` : ''}
        <label class="row small"><input type="checkbox" data-ev-imp="p" data-i="${i}" ${e.p ? 'checked' : ''}> Envolve um personagem do grupo (sorteia quem)</label>
      </div></li>`).join('')}</ol>
      ${erro}
      <div class="row"><button class="btn pri" id="ev-imp-add" data-act="ev-imp-add" ${S.salvando ? 'disabled' : ''}>${S.salvando ? 'Salvando…' : contaImport()}</button>
        <button class="btn" data-act="ev-imp-voltar" ${S.salvando ? 'disabled' : ''}>Voltar aos prints</button></div></div>`;
  }
  const max = maxImgs();
  const lendo = I.lendo ? `<div class="row" aria-live="polite"><span class="st run">Lendo</span><span class="small muted" id="ev-imp-chars">${I.lendo.chars ? I.lendo.chars + ' caracteres recebidos' : 'o Claude está lendo os prints…'}</span><button class="btn sm" data-act="ev-imp-parar">Parar</button></div>` : '';
  return `<div class="panel stack ev-imp">${topo}
    <p class="small muted" style="margin:0">Mande prints com eventos (de um livro, site ou rede social). O Claude lê, traduz para o português e sugere os eventos para <b>${h(c.nome)}</b>. Você confere antes de qualquer coisa ser salva.</p>
    <label class="hb-drop" id="ev-drop"><input type="file" data-ev-file multiple accept="${h(tiposImg().join(','))}" ${I.lendo ? 'disabled' : ''}>
      <b>Escolher prints</b><span class="muted small">ou arraste para cá, ou cole com Ctrl+V · até ${max} imagens por leitura</span></label>${aviso}
    ${I.imgs.length ? `<div class="hb-thumbs">${I.imgs.map((im, i) => `<figure><img src="${im.mini}" alt="Print ${i + 1}: ${h(im.nome)}"><button class="btn sm" data-act="ev-imp-del" data-i="${i}" aria-label="Tirar o print ${i + 1}" ${I.lendo ? 'disabled' : ''}>✕</button><figcaption class="small muted">${i + 1}</figcaption></figure>`).join('')}</div>` : ''}
    <label class="f"><span class="small muted">Observação para a leitura (opcional)</span><textarea data-ev-dica rows="2" maxlength="600" placeholder="ex.: são eventos de estrada; ignore o último print, é propaganda">${h(I.dica)}</textarea></label>
    ${erro}${lendo}
    <div class="row"><button class="btn pri" data-act="ev-imp-ler" ${I.imgs.length && !I.lendo ? '' : 'disabled'}>Ler os eventos</button></div>
  </div>`;
}

/* ---------- telas ---------- */
const sub = () => `<div class="subnav" role="group" aria-label="Eventos">${[['sortear', 'Sortear'], ['editar', 'Editar eventos']].map(([k, l]) => { const on = S.tela === k; return `<button class="${on ? 'on' : ''}" data-act="ev-tela" data-t="${k}" ${on ? 'aria-current="page"' : ''}>${l}</button>`; }).join('')}</div>`;
function catBotoes(acao){
  return `<div class="row ev-cats" role="group" aria-label="Categoria">${categorias().map(c => `<button class="btn sm${c.id === S.cat ? ' pri' : ''}" data-act="${acao}" data-c="${h(c.id)}" aria-pressed="${c.id === S.cat}">${h(c.nome)} <span class="num">(${c.eventos.length})</span></button>`).join('')}</div>`;
}
function grupoSel(){
  const cs = arr(M.campanhas()), g = grupo();
  return `<label class="f ev-grupo"><span class="small muted">Grupo (para os eventos que envolvem um personagem)</span>
    <select data-ev-camp aria-label="Grupo"><option value="">Todos os personagens ativos</option>${cs.map(c => `<option value="${h(c)}" ${c === S.camp ? 'selected' : ''}>${h(c)}</option>`).join('')}</select>
    <span class="small muted">${g.length ? g.length + (g.length === 1 ? ' personagem: ' : ' personagens: ') + g.map(x => h(x.nome)).join(', ') : 'Nenhum personagem ativo neste grupo.'}</span></label>`;
}
function cartao(){
  const a = S.atual; if (!a) return '';
  const c = catDe(a.cat), e = c && c.eventos.find(x => x.id === a.id);
  if (!e) return `<div class="panel muted">O último evento sorteado não existe mais (foi apagado ou editado).</div>`;
  const pos = c.eventos.indexOf(e) + 1;
  const alvo = e.p ? (a.alvo ? `<div class="ev-alvo"><span class="muted small">Personagem envolvido</span>
        <div class="row"><button class="btn sm" data-act="ev-ficha" data-id="${h(a.alvo.id)}" title="Abrir a ficha">${h(a.alvo.nome)}</button>${grupo().length > 1 ? `<button class="btn sm" data-act="ev-alvo">Sortear outro personagem</button>` : ''}</div></div>`
      : `<p class="small muted" style="margin:0">Este evento envolve um personagem, mas não há personagens ativos no grupo escolhido.</p>`) : '';
  const mons = arr(e.m).map(en => monEn(en)).filter(Boolean);
  return `<div class="panel ev-cartao" aria-live="polite">
    <div class="eyebrow">${h(c.nome)} · evento ${pos} de ${c.eventos.length}</div>
    <h2>${h(e.t)}${e.ia ? ' ' + (window.IA_TAG||'') : ''}</h2>
    <p class="ev-texto">${textoHtml(e.x, a.rol)}</p>
    ${alvo}
    ${testesHtml(e)}
    ${mons.length ? `<div class="ev-mons"><span class="muted small">Fichas ligadas a este evento</span><div class="row">${mons.map(m => `<button class="btn sm" data-act="mon" data-en="${h(m.en)}">${h(m.pt)} <span class="muted">ND ${h(m.cr)}</span></button>`).join('')}</div></div>` : ''}
  </div>`;
}
function telaSortear(){
  const c = catAtual();
  if (!c) return `<div class="panel empty"><h2>Nenhuma categoria de eventos</h2><p>Crie uma categoria em Editar eventos.</p><button class="btn pri" data-act="ev-tela" data-t="editar">Editar eventos</button></div>`;
  const usados = arr(S.usados[c.id]).filter(id => c.eventos.some(e => e.id === id)).length, faltam = c.eventos.length - usados;
  const hist = S.hist.filter(x => catDe(x.cat));
  return `${catBotoes('ev-cat')}
    <div class="panel ev-sorteio">
      <div class="row between" style="align-items:flex-end">
        <div class="row"><button class="btn pri ev-sortear" data-act="ev-sortear" ${c.eventos.length ? '' : 'disabled'}>${icon('dado')} Sortear evento</button>
          <span class="small muted">${c.eventos.length ? `${faltam} de ${c.eventos.length} ainda não saíram` : 'Esta categoria não tem eventos.'}${usados ? ` · <button class="lnk" data-act="ev-recomecar">recomeçar</button>` : ''}</span></div>
        ${grupoSel()}
      </div>
      ${S.aviso2 ? `<p class="small" style="margin:0;color:var(--orange)">${h(S.aviso2)}</p>` : ''}
    </div>
    ${cartao()}
    ${hist.length ? `<div class="panel"><div class="row between"><h3 style="margin:0">Sorteados nesta mesa</h3><button class="btn sm" data-act="ev-limpar">Limpar</button></div>
      <ol class="ev-hist">${hist.map(x => { const ca = catDe(x.cat); const ev = ca && ca.eventos.find(e => e.id === x.id);
        return `<li><button class="lnk" data-act="ev-abrir" data-c="${h(x.cat)}" data-id="${h(x.id)}">${h(ev ? ev.t : x.t)}</button> <span class="muted small">${h(ca.nome)}${x.alvo ? ' · ' + h(x.alvo.nome) : ''}</span></li>`; }).join('')}</ol>
      <p class="small muted" style="margin:6px 0 0">O histórico e os eventos já sorteados ficam guardados só neste navegador.</p></div>` : ''}`;
}
function formEvento(c, e){
  const r = S.rasc; /* o que o mestre digitou continua no formulário quando a tela é redesenhada ou aparece um erro */
  const mons = r ? r.m : arr(e.m).map(en => { const m = monEn(en); return m ? m.pt : en; }).join(', ');
  if (r) e = {t:r.t, x:r.x, p:r.p};
  return `<div class="ev-form" data-ev-form>
    <label class="f"><span class="small muted">Título</span><input id="ev-t" value="${h(e.t)}" maxlength="80"></label>
    <label class="f"><span class="small muted">O que acontece</span><textarea id="ev-x" rows="5" maxlength="2000">${h(e.x)}</textarea>
      <span class="hint">Dados escritos no texto (2d6, 1d4…) viram botões de rolar. Testes escritos como "teste de Destreza (Acrobacia) CD 13", "teste de Atletismo CD 14" ou "salvaguarda de Destreza CD 13" viram botões que rolam pela ficha do personagem.</span></label>
    <label class="f"><span class="small muted">Monstros ligados (fichas que fazem sentido no evento), separados por vírgula</span><input id="ev-m" value="${h(mons)}" list="ev-mon-lista" placeholder="ex.: Guarda, Mastim"></label>
    <label class="row small"><input type="checkbox" id="ev-p" ${e.p ? 'checked' : ''}> Envolve um personagem do grupo (sorteia quem)</label>
    ${S.erro ? `<p class="small" role="alert" style="margin:0;color:var(--red)">${h(S.erro)}</p>` : ''}
    <div class="row"><button class="btn pri" data-act="ev-salvar-ev" ${S.salvando ? 'disabled' : ''}>${S.salvando ? 'Salvando…' : 'Salvar evento'}</button><button class="btn" data-act="ev-cancelar">Cancelar</button></div>
  </div>`;
}
function telaEditar(){
  const c = catAtual();
  const lista = `<datalist id="ev-mon-lista">${X.dados.MON.map(m => `<option value="${h(m.pt)}">`).join('')}</datalist>`;
  const topo = `${catBotoes('ev-cat')}<div class="row"><button class="btn sm" data-act="ev-nova-cat">+ Nova categoria</button></div>`;
  if (!c) return topo + lista;
  const novo = S.edEv === '__novo', rc = S.rascCat && S.rascCat.id === c.id ? S.rascCat : c;
  return `${topo}${lista}
    <div class="panel stack">
      <div class="ev-catform">
        <label class="f"><span class="small muted">Nome da categoria</span><input id="ev-cat-nome" value="${h(rc.nome)}" maxlength="60"></label>
        <label class="f"><span class="small muted">Fonte (de onde vieram os eventos)</span><input id="ev-cat-fonte" value="${h(rc.fonte || '')}" maxlength="200"></label>
        <div class="row"><button class="btn sm" data-act="ev-salvar-cat" ${S.salvando ? 'disabled' : ''}>Salvar nome e fonte</button>
          ${c.base && c.editada ? `<button class="btn sm" data-act="ev-restaurar">${S.restaurar ? 'Confirmar: voltar ao original' : 'Voltar à lista original'}</button>` : ''}
          <button class="btn sm danger" data-act="ev-apagar-cat">${S.apagarCat ? 'Confirmar: apagar a categoria' : 'Apagar categoria'}</button>
          ${S.apagarCat || S.restaurar ? `<button class="btn sm" data-act="ev-nao">Cancelar</button>` : ''}</div>
        ${S.restaurar ? `<p class="small" style="margin:0;color:var(--orange)">Os eventos que você mudou, criou ou apagou nesta categoria voltam a ser os da base.</p>` : ''}
      </div>
      <div class="row between"><h3 style="margin:0">${c.eventos.length} ${c.eventos.length === 1 ? 'evento' : 'eventos'}</h3>
        <div class="row"><button class="btn sm" data-act="ev-imp-abrir" ${S.imp ? 'disabled' : ''}>Importar de prints</button><button class="btn sm pri" data-act="ev-novo">+ Novo evento</button></div></div>
      ${painelImport(c)}
      ${novo ? `<div class="ev-item aberto">${formEvento(c, {t:'', x:'', m:[], p:false})}</div>` : ''}
      <ol class="ev-lista">${c.eventos.map((e, i) => {
        if (S.edEv === e.id) return `<li class="ev-item aberto"><span class="ev-n num">${i + 1}</span>${formEvento(c, e)}</li>`;
        const mons = arr(e.m).map(en => { const m = monEn(en); return m ? m.pt : en; });
        const arm = S.apagarEv === e.id;
        return `<li class="ev-item"><span class="ev-n num">${i + 1}</span><div class="ev-corpo"><b>${h(e.t)}</b>
          <p class="small" style="margin:2px 0 0">${h(e.x)}</p>
          ${e.p || mons.length ? `<div class="row" style="gap:6px;margin-top:4px">${e.p ? '<span class="chip gold">Personagem do grupo</span>' : ''}${mons.map(m => `<span class="chip">${h(m)}</span>`).join('')}</div>` : ''}
          <div class="row" style="margin-top:6px"><button class="btn sm" data-act="ev-usar" data-id="${h(e.id)}">Usar agora</button><button class="btn sm" data-act="ev-editar" data-id="${h(e.id)}">Editar</button>
            <button class="btn sm danger" data-act="ev-apagar" data-id="${h(e.id)}">${arm ? 'Confirmar exclusão' : 'Apagar'}</button>${arm ? '<button class="btn sm" data-act="ev-nao">Cancelar</button>' : ''}</div></div></li>`;
      }).join('')}</ol>
    </div>`;
}
function view(){
  let corpo;
  if (!S.carregou) corpo = `<div class="panel muted">Carregando os eventos…</div>`;
  else corpo = S.tela === 'editar' ? telaEditar() : telaSortear();
  return `<div class="av ev">${sub()}${S.aviso ? `<p class="notice bad">${h(S.aviso)}</p>` : ''}<div class="stack">${corpo}</div></div>${X.pop()}`;
}

/* ---------- ações ---------- */
const copiaCat = c => ({...c, eventos:c.eventos.map(e => ({...e, m:arr(e.m).slice()}))});
const erroSalvar = err => 'Não foi possível salvar (' + ((err && err.code) || 'erro') + ').';
async function salvarEvento(){
  const c = catAtual(); if (!c) return;
  const t = str($('#ev-t') && $('#ev-t').value), x = str($('#ev-x') && $('#ev-x').value);
  const mTxt = str($('#ev-m') && $('#ev-m').value), nomes = mTxt.split(/[,;]/).map(str).filter(Boolean), p = !!($('#ev-p') && $('#ev-p').checked);
  S.rasc = {t, x, m:mTxt, p};
  if (!t || !x){ S.erro = 'Escreva o título e o que acontece.'; render(); return; }
  const m = [], faltam = [];
  nomes.forEach(n => { const mo = monDeNome(n); if (mo){ if (!m.includes(mo.en)) m.push(mo.en); } else faltam.push(n); });
  if (faltam.length){ S.erro = 'Não achei estes monstros no QG: ' + faltam.join(', ') + '. Use o nome da lista (em português ou inglês).'; render(); return; }
  const nc = copiaCat(c);
  if (S.edEv === '__novo') nc.eventos.push({id:'e' + Date.now().toString(36), t, x, m, p});
  else { const e = nc.eventos.find(y => y.id === S.edEv); if (!e) return; Object.assign(e, {t, x, m, p}); }
  S.salvando = true; render();
  try { await salvarCat(nc); S.edEv = null; S.erro = ''; S.rasc = null; M.toast('Evento salvo.'); } catch (err){ S.erro = erroSalvar(err); }
  S.salvando = false; render();
}
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-act]'); if (!t || !M.abaEv()) return;
  const a = t.dataset.act; if (!a.startsWith('ev-')) return;
  if (a !== 'ev-apagar') S.apagarEv = null;
  if (a !== 'ev-apagar-cat') S.apagarCat = false;
  if (a !== 'ev-restaurar') S.restaurar = false;
  if (a === 'ev-tela'){ if (S.imp && S.imp.lendo) S.imp.lendo.ctl.abort(); S.imp = null; S.tela = t.dataset.t; S.edEv = null; S.erro = ''; S.rasc = null; render(); window.scrollTo(0, 0); return; }
  if (a === 'ev-cat'){ if (S.imp && S.imp.lendo) S.imp.lendo.ctl.abort(); S.imp = null; S.cat = t.dataset.c; S.edEv = null; S.erro = ''; S.rasc = null; S.aviso2 = ''; gravarLocal(); render(); return; }
  if (a === 'ev-sortear'){ sortear(); render(); const c = document.querySelector('.ev-cartao'); if (c && c.scrollIntoView) c.scrollIntoView({block:'nearest', behavior:'smooth'}); return; }
  if (a === 'ev-recomecar'){ S.usados[S.cat] = []; S.aviso2 = ''; gravarLocal(); render(); return; }
  if (a === 'ev-limpar'){ S.hist = []; S.atual = null; S.aviso2 = ''; gravarLocal(); render(); return; }
  if (a === 'ev-abrir'){ const x = S.hist.find(y => y.cat === t.dataset.c && y.id === t.dataset.id); mostrar(t.dataset.c, t.dataset.id, x ? x.alvo : undefined); render(); window.scrollTo(0, 0); return; }
  if (a === 'ev-rolar' && S.atual){ const r = rolar(t.dataset.e); if (r){ S.atual.rol = {...S.atual.rol, [t.dataset.i]:r}; gravarLocal(); render(); } return; }
  if (a === 'ev-alvo' && S.atual){ S.atual.alvo = alvoNovo(S.atual.alvo && S.atual.alvo.id); if (S.hist[0] && S.hist[0].id === S.atual.id) S.hist[0].alvo = S.atual.alvo; gravarLocal(); render(); return; }
  if (a === 'ev-testar'){ testar(+t.dataset.i); return; }
  if (a === 'ev-ficha'){ M.abrirFicha(t.dataset.id); return; }
  if (a === 'ev-usar'){ mostrar(S.cat, t.dataset.id); S.tela = 'sortear'; render(); window.scrollTo(0, 0); return; }
  if (a === 'ev-novo'){ S.edEv = '__novo'; S.erro = ''; S.rasc = null; render(); const i = $('#ev-t'); if (i) i.focus(); return; }
  if (a === 'ev-editar'){ S.edEv = t.dataset.id; S.erro = ''; S.rasc = null; render(); const i = $('#ev-t'); if (i) i.focus(); return; }
  if (a === 'ev-cancelar'){ S.edEv = null; S.erro = ''; S.rasc = null; render(); return; }
  if (a === 'ev-nao'){ render(); return; }
  if (a === 'ev-salvar-ev'){ await salvarEvento(); return; }
  if (a === 'ev-imp-abrir'){ S.imp = {imgs:[], dica:'', lendo:null, erro:'', rev:null}; render(); return; }
  if (a === 'ev-imp-fechar'){ if (S.imp && S.imp.lendo) return; S.imp = null; render(); return; }
  if (a === 'ev-imp-del' && S.imp && !S.imp.lendo){ S.imp.imgs.splice(+t.dataset.i, 1); S.imp.erro = ''; render(); return; }
  if (a === 'ev-imp-ler'){ await lerImport(); return; }
  if (a === 'ev-imp-parar' && S.imp && S.imp.lendo){ S.imp.lendo.ctl.abort(); return; }
  if (a === 'ev-imp-voltar' && S.imp){ S.imp.rev = null; S.imp.erro = ''; render(); return; }
  if (a === 'ev-imp-add'){ await adicionarImport(); return; }
  if (a === 'ev-apagar'){
    if (S.apagarEv !== t.dataset.id){ S.apagarEv = t.dataset.id; render(); return; }
    const c = catAtual(); S.apagarEv = null; if (!c) return;
    const nc = copiaCat(c); nc.eventos = nc.eventos.filter(y => y.id !== t.dataset.id);
    try { await salvarCat(nc); M.toast('Evento apagado.'); } catch (err){ M.toast(erroSalvar(err)); }
    render(); return;
  }
  if (a === 'ev-salvar-cat'){
    const c = catAtual(); if (!c) return; const nc = copiaCat(c);
    nc.nome = str($('#ev-cat-nome') && $('#ev-cat-nome').value) || c.nome; nc.fonte = str($('#ev-cat-fonte') && $('#ev-cat-fonte').value);
    S.salvando = true; render();
    try { await salvarCat(nc); S.rascCat = null; M.toast('Categoria salva.'); } catch (err){ M.toast(erroSalvar(err)); }
    S.salvando = false; render(); return;
  }
  if (a === 'ev-nova-cat'){
    const id = 'k' + Date.now().toString(36), ordem = Math.max(0, ...categorias().map(c => c.ordem)) + 1;
    try { await salvarCat({id, nome:'Nova categoria', fonte:'', ordem, eventos:[]}); S.cat = id; S.edEv = '__novo'; S.rasc = null; S.erro = ''; gravarLocal(); M.toast('Categoria criada. Dê um nome e adicione eventos.'); }
    catch (err){ M.toast(erroSalvar(err)); }
    render(); const i = $('#ev-cat-nome'); if (i){ i.focus(); i.select(); } return;
  }
  if (a === 'ev-apagar-cat'){
    if (!S.apagarCat){ S.apagarCat = true; render(); return; }
    const c = catAtual(); S.apagarCat = false; if (!c) return;
    try { await apagarDoc(c.id, c.base); S.edEv = null; S.rasc = null; S.rascCat = null; S.erro = ''; delete S.usados[c.id]; S.cat = (categorias()[0] || {}).id || ''; gravarLocal(); M.toast('Categoria apagada.'); } catch (err){ M.toast(erroSalvar(err)); }
    render(); return;
  }
  if (a === 'ev-restaurar'){
    if (!S.restaurar){ S.restaurar = true; render(); return; }
    const c = catAtual(); S.restaurar = false; if (!c) return;
    try { await apagarDoc(c.id, false); S.rascCat = null; M.toast('A categoria voltou à lista original.'); } catch (err){ M.toast(erroSalvar(err)); }
    render(); return;
  }
});
document.addEventListener('change', e => {
  if (!M.abaEv()) return;
  if (e.target.hasAttribute('data-ev-camp')){ S.camp = e.target.value; if (S.atual && S.atual.alvo){ /* o personagem sorteado continua; o próximo sai do grupo novo */ } gravarLocal(); render(); }
  if (e.target.hasAttribute('data-ev-quem')){ S.quem = e.target.value; render(); }
  if (e.target.hasAttribute('data-ev-file')){ const fs = Array.from(e.target.files || []); e.target.value = ''; addImgs(fs); }
});
/* evento e nome/fonte da categoria: guarda cada letra, porque uma rolagem ou o combate redesenham a tela no meio da digitação */
document.addEventListener('input', e => {
  if (!M.abaEv() || S.tela !== 'editar') return;
  const v = id => { const el = $(id); return el ? el.value : ''; };
  if (e.target.closest('[data-ev-form]')) S.rasc = {t:v('#ev-t'), x:v('#ev-x'), m:v('#ev-m'), p:!!($('#ev-p') && $('#ev-p').checked)};
  else if (e.target.id === 'ev-cat-nome' || e.target.id === 'ev-cat-fonte'){ const c = catAtual(); if (c) S.rascCat = {id:c.id, nome:v('#ev-cat-nome'), fonte:v('#ev-cat-fonte')}; }
});
/* o que o mestre digita na revisão fica guardado (a tela é redesenhada a cada mudança do banco) */
document.addEventListener('input', e => {
  if (!M.abaEv() || !S.imp) return;
  const el = e.target;
  if (el.hasAttribute('data-ev-dica')){ S.imp.dica = el.value; return; }
  const k = el.dataset && el.dataset.evImp, r = S.imp.rev && S.imp.rev[+(el.dataset && el.dataset.i)];
  if (!k || !r) return;
  r[k] = el.type === 'checkbox' ? el.checked : el.value;
  if (k === 'sel'){ const b = $('#ev-imp-add'); if (b && !S.salvando) b.textContent = contaImport(); }
});
document.addEventListener('paste', e => {
  if (!M.abaEv() || S.tela !== 'editar' || !S.imp || S.imp.rev || !podeImg()) return;
  const fs = Array.from((e.clipboardData && e.clipboardData.files) || []).filter(f => String(f.type).startsWith('image/'));
  if (fs.length){ e.preventDefault(); addImgs(fs); }
});
document.addEventListener('dragover', e => { if (M.abaEv() && e.target.closest && e.target.closest('#ev-drop')){ e.preventDefault(); e.target.closest('#ev-drop').classList.add('sobre'); } });
document.addEventListener('dragleave', e => { const d = e.target.closest && e.target.closest('#ev-drop'); if (d) d.classList.remove('sobre'); });
document.addEventListener('drop', e => { if (!M.abaEv()) return; const d = e.target.closest && e.target.closest('#ev-drop'); if (!d) return; e.preventDefault(); d.classList.remove('sobre'); addImgs(e.dataTransfer && e.dataTransfer.files); });

/* ---------- início ---------- */
function start(db){
  S.db = db || null; lerLocal();
  if (window.claude && typeof window.claude.use === 'function'){
    Promise.resolve(window.claude.use('sample')).then(async x => {
      S.sample = x || null;
      if (x && typeof x.limits === 'function'){ try { S.lim = await x.limits(); } catch { S.lim = {}; } } else S.lim = {};
      if (M.abaEv()) render();
    }, () => {});
  }
  if (!db){ const o = lerDemo(); S.docs = Object.fromEntries(Object.entries(o).map(([id, x]) => [id, {...x, id}])); S.carregou = true; return; }
  const tm = setTimeout(() => { if (!S.carregou){ S.carregou = true; S.aviso = 'Ainda não consegui ler os eventos salvos. Por enquanto aparece a lista original.'; render(); } }, 10000);
  db.collection('homebrew').onSnapshot(snap => {
    const novo = {};
    snap.docs.forEach(d => { const v = d.data(); if (v && v.tipo === 'eventos' && d.id.startsWith('ev-')){ const id = d.id.slice(3); novo[id] = {...v, id, eventos:arr(v.eventos)}; } });
    S.docs = novo; if (!snap.metadata || !snap.metadata.fromCache){ clearTimeout(tm); S.carregou = true; S.aviso = ''; }
    if (M.abaEv() && !S.edEv) render();
  }, err => { clearTimeout(tm); S.carregou = true; S.aviso = 'Não consegui ler os eventos salvos (' + ((err && err.code) || 'erro') + '). Aparece a lista original.'; render(); });
}
/* testes (TESTES/casos): IA simulada, sem o Claude de verdade */
const teste = {ia(fn, lim){ S.sample = fn ? {json:fn} : null; S.lim = lim || {images:{maxCount:5, mediaTypes:['image/png', 'image/jpeg', 'image/webp', 'image/gif']}}; S.negado = false; }, addImgs, estado:() => S, testesDe};
return {view, start, teste};
};
