/* ================= JOGADA COM ALVO: o jogador escolhe o ataque, a magia ou o item e o alvo; o mestre aprova antes de qualquer dado =================
   Quando vale: jogador, aprovação ligada (config/jogadas, padrão ligada, só o dono muda) e masmorra da sessão aberta ou combate com o personagem.
   Fora disso (ou com a aprovação desligada) "Rolar" e "Conjurar" rolam na hora, como sempre.
   Banco: pedidosJogo/<pessoa> {itens:{<id>: pedido}} (cada um grava o seu; mestres gravam o resultado em qualquer um).
     pedido {id, by, charId, nome, mid, at, tipo:'arma'|'magia'|'item', ref (id do ataque, nome da magia ou chave do item), forma, slot, gastar, circLivre, tipoDano,
             rot, det, alvos:[{tid, nome, pj, n, dist (quadrados), sug, lem:[]}], sug, lem:[] (gerais), turno, fora (fora da vez), status, motivo,
             opc, per, texto, res (só ações de combate), gasto (o que gastou do turno, gravado ao aprovar: ver mesa-acoes.js),
             areaF (magia de área posta no mapa pelo jogador: {f, t, x, y, ang, de, mid, andar}; spec areas-magia-mapa.md, Fase 4),
             mun, munNome, munEsp (arma de munição, pedido de 25/12: a escolhida no inventário; gasta 1 ao aprovar, o desfazer devolve; munEsp = especial, não passa sozinha)}
     status: pendente -> feito | recusado (-> visto) | cancelado. Pendente com mais de 1 hora some (VALE).
   tid = 'mon:<token>', 'pj:<ficha>' ou 'fila:<entrada>' (monstro da fila sem token: sem distância nem CA).
   Quem rola é o aparelho do mestre, ao aprovar: a CA não sai de lá. A rolagem leva r.para (dono da ficha: dado e som de quem rolou),
   r.alvo {tid, nome} e r.acertou; "🎯 Aplicar" (mesa-dano.js) já vem com o alvo. Nada é gasto antes da aprovação.
   Alcance (item 7): corpo a corpo 1,5 m (3 m com a propriedade Alcance); à distância e arremesso normal/longo (longo = lembrete de desvantagem);
   magia lê o texto do alcance. Fora do alcance não dá para pedir, menos nas magias de área e de efeito, em que só avisa (a área pode alcançar).
   Ação de combate (tipo 'acao', mesa-acoes.js): ref = agarrar, empurrar, ajudar, esquivar, disparada, desengajar, esconder, buscar, preparar ou escapar;
     opc, per, texto; o mestre aprova e a Mesa aplica a regra; res = o que aconteceu (aviso para o jogador). Painel do alvo: também em mesa-acoes.js.
   Criatura do jogador (tipo 'cria', mesa-criaturas.js): cria = tid da criatura, ref = nome do ataque; o alcance é medido a partir dela.
   Item ("⚡ Usar" de um item do Homebrew com ação de dano): alcance em metros no Homebrew (acao.alc; vazio = sem limite conhecido).
   Ataque = um alvo, contra a CA; resistência = vários alvos e, ao aprovar, abre o Efeito em área. O uso do item só é gasto ao aprovar.
   APROVAÇÃO FLEXÍVEL (Parte B da spec DOCUMENTOS/aprovacao-e-tela-do-jogador-qg.md, pedido de 25/12):
   config/jogadas {aprovar (mantido para versões antigas: modo !== 'nada'), modo:'tudo'|'personalizado'|'nada', regras:{arma, truque, esquivar, desengajar},
     aparelho:{id, nome, at}}. Sem modo: aprovar:false → 'nada', o resto → 'tudo'. Só o dono muda (regra config: write owner).
   Personalizado: o pedido que se encaixa numa regra marcada é aprovado sozinho pelo aparelho marcado ("Este aparelho aprova sozinho": só um, o que está em
     config.aparelho, para nunca rolar duas vezes), pelo mesmo aprovar() (a CA continua no aparelho do mestre). Encaixa (autoOk): na vez do personagem, turno
     ainda atual, não reação, com a ação livre (ecoDe sem "nao"); arma/truque de ataque: um alvo, inimigo com token, distância medida e sem alcance longo
     (pedido.alvos[].longo); Esquivar e Desengajar. Aparelho fechado: o pedido espera; ao abrir, aprova os que ainda são da vez atual.
   Pedido aprovado sozinho: sozinho:true e rids (rolagens); a rolagem leva r.sozinho (r.auto já é a "falha automática" da resistência; ⚡ automático no histórico e "(automático)" no diário).
   Desfazer (mestre): o último aprovado sozinho de cada personagem, enquanto a vez dele não passar: status 'desfeito' (o turno deixa de contar o gasto),
     tira Esquivando/Desengajado (mesa-acoes.js), devolve os PV do dano aplicado neste aparelho (mesa-dano.js), risca a rolagem (r.desfeita) e anota no diário.
     O jogador vê "↩ O mestre desfez" até tocar em Entendi (desVisto, sem mudar o status). */
window.MESA_JOGADA = function(M){
'use strict';
const h = M.h, VALE = 3600e3, MAX = 4, Q15 = 1.5;
const MODOS = {tudo:'Aprovar tudo', personalizado:'Personalizado', nada:'Não aprovar nada'};
const REGRAS = [['arma', 'Ataque com arma', 'contra um inimigo, em alcance normal medido no mapa'], ['truque', 'Truque de ataque', 'contra um alvo, no alcance medido no mapa'], ['esquivar', 'Esquivar', ''], ['desengajar', 'Desengajar', '']];
const REGRAS0 = {arma:true, truque:true, esquivar:true, desengajar:true};
const J = {db:null, docs:{}, ligada:true, modo:'tudo', regras:{...REGRAS0}, aparelho:null, autoTent:new Set(), autoMarc:0, desOc:new Set(), q:null, ed:{}, res:[], ocup:new Set(), vistos:null};
const objt = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
function cfgDe(x){ x = objt(x); const a = objt(x.aparelho);
  return {modo:MODOS[x.modo] ? x.modo : x.aprovar === false ? 'nada' : 'tudo', regras:{...REGRAS0, ...objt(x.regras)}, aparelho:a.id ? {id:String(a.id), nome:String(a.nome || ''), at:+a.at || 0} : null}; }
function usarCfg(c){ J.modo = c.modo; J.regras = c.regras; J.aparelho = c.aparelho; J.ligada = c.modo !== 'nada'; }
/* este aparelho: id guardado no navegador */
const AP = 'mesa-aparelho-id';
function meuAparelho(){ try { let id = localStorage.getItem(AP); if (!id){ id = 'ap' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem(AP, id); } return id; } catch { return 'ap-sem-guardar'; } }
const tipoAparelho = () => /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || '') ? 'Celular' : 'Computador';
const souAparelho = () => !!J.aparelho && J.aparelho.id === meuAparelho();
const autoLigado = () => J.modo === 'personalizado' && M.mestre() && souAparelho();
const metros = n => String(Math.round(n * Q15 * 10) / 10).replace('.', ',') + ' m';
const junta = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1];
const modoNome = m => m === 'vant' ? 'vantagem' : m === 'desv' ? 'desvantagem' : 'normal';
const ficha = id => M.chars().find(c => c.id === id);
/* ações de combate e painel do alvo (mesa-acoes.js) */
const JA = {ops:[], plano:q => plano(q), avalia:(P, t, p) => avalia(P, t, p), cena:c => cena(c), metros, alcTxt:a => alcTxt(a), q:() => J.q,
  fecharMenu:() => { J.menu = null; M.render(); }, abaMenu:k => { if (J.menu){ J.menu.aba = k; M.render(); } }, escolher:q => escolher(q),
  ed:id => { const p = todos().find(x => x.id === id); return p ? edDe(p) : {}; }, todos:() => todos(), vivo:p => vivo(p), chave:c => chave(c), chaveReac:c => chaveReac(c)};
const AC = window.MESA_ACOES ? window.MESA_ACOES(M, JA) : null;

/* ---------- banco ---------- */
/* demonstração: mem.cfg = o mesmo documento de config/jogadas (mem.ligada antigo ainda vale sem cfg) */
let mem = {docs:{}, ligada:true}; const K = 'mesa-jogadas-demo';
const cfgDemo = () => cfgDe(mem.cfg || {aprovar:mem.ligada !== false});
const lerDemo = () => { try { mem = JSON.parse(localStorage.getItem(K) || 'null') || {docs:{}, ligada:true}; } catch { mem = {docs:{}, ligada:true}; } J.docs = mem.docs; usarCfg(cfgDemo()); };
const guardarDemo = () => { try { localStorage.setItem(K, JSON.stringify(mem)); } catch {} J.docs = mem.docs; usarCfg(cfgDemo()); };
function start(db){
  J.db = db || null;
  if (!db){ lerDemo(); window.addEventListener('storage', e => { if (e.key === K){ lerDemo(); chegou(); M.render(); } }); return; }
  db.collection('pedidosJogo').onSnapshot(s => { const m = {}; s.docs.forEach(x => { if (x.exists) m[x.id] = JSON.parse(JSON.stringify(x.data())); }); J.docs = m; chegou(); M.render(); }, M.falhouLeitura('pedidos de jogada'));
  db.doc('config/jogadas').onSnapshot(d => { usarCfg(cfgDe(d.exists ? d.data() : {})); agendarAuto(); M.render(); }, M.falhouLeitura('aprovação das jogadas'));
}
/* grava config/jogadas inteiro (só o dono): aprovar continua para as versões antigas do QG (personalizado = aprovar tudo à mão nelas) */
async function salvarCfg(patch){
  if (!M.dono()) return;
  const c = {modo:J.modo, regras:{...J.regras}, aparelho:J.aparelho, ...patch};
  const doc = {aprovar:c.modo !== 'nada', modo:c.modo, regras:c.regras, ...(c.aparelho ? {aparelho:c.aparelho} : {})};
  if (!J.db){ lerDemo(); mem.cfg = doc; mem.ligada = doc.aprovar; guardarDemo(); agendarAuto(); M.render(); return; }
  try { await J.db.doc('config/jogadas').set(doc); } catch (e){ M.toast('Não foi possível salvar (' + (e.code || 'erro') + ').'); }
}
const ligar = v => salvarCfg({modo:v ? 'tudo' : 'nada'});
const marcarAparelho = on => salvarCfg({aparelho:on ? {id:meuAparelho(), nome:tipoAparelho(), at:Date.now()} : null});
let fila = Promise.resolve();
async function gravar(uid, id, patch, novo){
  const limpo = JSON.parse(JSON.stringify(patch));
  if (!J.db){ lerDemo(); const d = mem.docs[uid] ||= {itens:{}}; d.itens[id] = {...(d.itens[id] || {}), ...limpo}; if (novo) d.itens = enxugar(d.itens); guardarDemo(); return; }
  fila = fila.catch(() => {}).then(async () => {
    const ref = J.db.doc('pedidosJogo/' + uid), sn = novo ? await ref.get() : null;
    if (novo && (!sn.exists || Object.keys(sn.data().itens || {}).length > 30)) return ref.set({itens:enxugar({...(sn.exists ? sn.data().itens || {} : {}), [id]:limpo})});
    return ref.update({itens:{[id]:limpo}}); });
  return fila;
}
/* ficam os pendentes e os 10 últimos resolvidos */
function enxugar(it){ const L = Object.values(it).sort((a, b) => (b.at || 0) - (a.at || 0)); let n = 0; return Object.fromEntries(L.filter(p => vivo(p) || n++ < 10).map(p => [p.id, p])); }
const vivo = p => !!p && p.status === 'pendente' && Date.now() - (p.at || 0) < VALE;
const todos = () => Object.values(J.docs).flatMap(d => Object.values(d && d.itens || {}));
const pendentes = () => todos().filter(vivo).filter(p => ficha(p.charId)).sort((a, b) => a.at - b.at);
function chegou(){
  if (J.vistos && M.mestre()) pendentes().filter(p => !J.vistos.has(p.id) && !(autoLigado() && autoOk(p))).forEach(p => M.toast(`⚔️ ${p.nome} pede: ${p.rot}${emTxt(p)}.`));
  J.vistos = new Set([...(J.vistos || []), ...todos().map(p => p.id)]);
  agendarAuto();
}

/* ---------- aprovação sozinha (modo personalizado, só no aparelho marcado) ---------- */
/* o pedido se encaixa numa regra marcada? (o resto espera o mestre) */
function autoOk(p){
  if (J.modo !== 'personalizado' || !p || !vivo(p)) return false;
  const c = ficha(p.charId); if (!c || p.fora || p.reacao || p.reac || !p.turno || p.turno !== chave(c) || velho(p)) return false;
  const g = ecoDe(p, c); if (!g || g.nao) return false; /* sem a ação livre no turno (ou sem saber): o mestre decide */
  const A = p.alvos || [], umInimigo = A.length === 1 && (+A[0].n || 1) === 1 && String(A[0].tid || '').startsWith('mon:') && A[0].dist != null && !A[0].longo;
  if (p.tipo === 'arma') return !!J.regras.arma && umInimigo && !p.munEsp; /* munição especial é recurso limitado: espera o mestre */
  if (p.tipo === 'magia'){ const m = M.magia(p.ref); return !!J.regras.truque && !!m && !(+m.circ > 0) && !!p.atk && p.modo === 'atk' && !p.areaF && umInimigo; }
  if (p.tipo === 'acao') return (p.ref === 'esquivar' || p.ref === 'desengajar') && !!J.regras[p.ref];
  return false;
}
function agendarAuto(){
  if (!autoLigado() || J.autoMarc) return;
  J.autoMarc = setTimeout(() => { J.autoMarc = 0; autoFila = autoFila.then(autoVer).catch(e => console.warn('aprovação automática', e)); }, 60);
}
let autoFila = Promise.resolve();
async function autoVer(){
  for (const p of pendentes()){
    if (!autoLigado()) return;
    if (J.ocup.has(p.id) || J.autoTent.has(p.id) || !autoOk(p)) continue;
    J.autoTent.add(p.id); /* uma tentativa só: se não der, fica para o mestre */
    const rs = await aprovar(p.id, {auto:true});
    if (rs) M.toast(`⚡ Aprovado sozinho: ${p.nome} · ${p.rot}${emTxt(p)}.`);
  }
}
/* desfazer: o último pedido aprovado sozinho de cada personagem, enquanto a vez dele não passar */
const ultimoAuto = charId => todos().filter(p => p.charId === charId && p.sozinho && p.status === 'feito').sort((a, b) => (b.resAt || b.at || 0) - (a.resAt || a.at || 0))[0] || null;
function podeDesfazer(p){ const c = p && ficha(p.charId); return !!c && M.mestre() && !!p.sozinho && p.status === 'feito' && !!p.turno && p.turno === chave(c) && (ultimoAuto(c.id) || {}).id === p.id; }
const desfazeis = () => M.chars().map(c => ultimoAuto(c.id)).filter(p => p && podeDesfazer(p));
async function desfazer(id){
  /* J.desOc, e não J.ocup: o pedido aprovado continua em J.ocup depois de aprovar */
  const p = todos().find(x => x.id === id); if (!podeDesfazer(p) || J.desOc.has(id)) return false;
  const c = ficha(p.charId), pv = [], mun = []; let semRegistro = false; J.desOc.add(id);
  try {
    for (const rid of p.rids || []){
      const r = (M.feed() || []).find(x => x.id === rid), x = M.danoDesfazer ? M.danoDesfazer(rid) : null;
      if (x) x.devolvidos.forEach(d => pv.push(`${d.nome} +${d.n} PV`));
      if (r && r.acertou && r.danoN > 0 && !(x && x.tinha)) semRegistro = true; /* o dano pode ter sido aplicado em outro aparelho */
      if (r && r.mun && r.mun.k && M.munDevolver && !r.desfeita){ await M.munDevolver(c, r.mun.k); mun.push(r.mun.nome); } /* a munição gasta volta */
      if (M.rolMarcar) M.rolMarcar(rid, {desfeita:true});
    }
    if (p.tipo === 'acao' && AC && AC.desfazer) AC.desfazer(p, c);
    await gravar(p.by, id, {...p, status:'desfeito', desAt:Date.now()});
    J.res = J.res.filter(x => !(p.rids || []).includes(x));
    if (M.diario) M.diario('jogada', {texto:`↩ O mestre desfez a jogada aprovada sozinha: ${p.nome} · ${p.rot}${emTxt(p)}${pv.length ? ' (PV devolvidos: ' + pv.join(', ') + ')' : ''}`, charId:c.id, charNome:c.nome});
    M.toast(`↩ Desfeito: ${p.nome} · ${p.rot}. O que foi gasto no turno voltou${pv.length ? '; PV devolvidos: ' + pv.join(', ') : ''}${mun.length ? '; munição devolvida: ' + mun.join(', ') : ''}.${semRegistro ? ' Se o dano deste ataque foi aplicado em outro aparelho, ajuste os PV à mão.' : ''}`);
  } catch (e){ M.toast('Não foi possível desfazer (' + (e && e.code || 'erro') + ').'); }
  J.desOc.delete(id); M.render(); return true;
}

/* ---------- quando vale ---------- */
function combateDe(id){ for (const [mid, doc] of Object.entries(M.combates())) if (doc && doc.ativo && (doc.pjs || []).some(p => p.charId === id)) return {mid, doc}; return null; }
const usa = c => !!c && J.ligada && !M.mestre() && M.isMine(c) && !!(M.sessao() || combateDe(c.id));
/* o turno do personagem agora ('' fora da vez dele): mesmo formato de p.turno */
/* janela da reação (mesa-reacoes.js): a reação volta no começo do turno do personagem. '' = fora de combate ou sem iniciativa.
   Rodada do último turno dele que já começou: a atual se a vez já chegou nele nesta rodada, senão a anterior. */
function chaveReac(c){
  const F = combateDe(c.id); if (!F) return '';
  const com = M.ordem(F.doc, F.mid).com, eu = com.findIndex(x => x.id === 'pj:' + c.id), k = com.findIndex(x => x.id === F.doc.vez), rod = F.doc.rodada || 1;
  if (eu < 0) return '';
  return F.mid + '|' + (F.doc.inicio || 0) + '|' + (k >= eu ? rod : rod - 1);
}
function chave(c){ const F = combateDe(c.id); return F && F.doc.vez === 'pj:' + c.id ? F.mid + '|' + (F.doc.inicio || 0) + '|' + (F.doc.rodada || 1) + '|pj:' + c.id : ''; }

/* ---------- alcance ---------- */
/* arma: {n, l (quadrados), dist (à distância ou arremesso)} */
function alcArma(a, forma){
  const p = (String(a.alc || '').match(/\d+(?:[.,]\d+)?/g) || []).map(x => parseFloat(x.replace(',', '.')) / 5);
  if (a.dist || forma === 'arremesso') return {n:p[0] || 0, l:p[1] || p[0] || 0, dist:true};
  const n = (a.props || []).includes('alcance') ? 2 : 1; return {n, l:n, dist:false};
}
/* linha da arma na ficha: "corpo a corpo 1,5 m · arremesso 6/18 m" */
function alcTxt(a){
  const par = x => x.n ? (x.l > x.n ? metros(x.n).replace(' m', '') + '/' : '') + metros(x.l) : '';
  if (a.dist) return par(alcArma(a)) ? 'alcance ' + par(alcArma(a)) : '';
  return 'corpo a corpo ' + metros(alcArma(a).n) + (a.alc && (a.props || []).includes('arremesso') ? ' · arremesso ' + par(alcArma(a, 'arremesso')) : '');
}
/* magia: n = 0 quando não há limite conhecido; corpo = ataque corpo a corpo (não sofre com inimigo perto) */
function alcMagia(c, m, R){
  const t = String(m.alc || ''), atk = !!R && R.modo === 'atk', corpo = /corpo a corpo/i.test(m.txt || '');
  let n = 0; const x = /^([\d.,]+)\s*(k?)m/i.exec(t);
  if (/^toque/i.test(t)) n = 1; else if (x) n = Math.round(parseFloat(x[1].replace(',', '.')) * (x[2] ? 1000 : 1) / Q15);
  else if (/^pessoal/i.test(t) && atk){ const y = /a até ([\d,]+) m/i.exec(m.txt || ''); n = corpo ? 1 : y ? Math.round(parseFloat(y[1].replace(',', '.')) / Q15) : 0; }
  if (atk && n >= 2 && M.talento(c, 'Atirador Mágico')) n += 12;
  if (atk && corpo && n > 1) n += 1; /* a arma ou mão conjurada surge no alcance e ataca quem está ao lado */
  return {n, l:n, pessoal:/^pessoal/i.test(t), corpo, dist:!corpo};
}

/* item: acao.alc em metros (0 ou vazio = sem limite conhecido); até 1,5 m conta como corpo a corpo */
function alcItem(ac){
  const m = parseFloat(String(ac && ac.alc || '').replace(',', '.')), n = m > 0 ? Math.max(1, Math.round(m / Q15)) : 0;
  return {n, l:n, dist:n !== 1};
}

/* ---------- o que vai ser feito ---------- */
/* q.reacao = vale como reação (ataque de oportunidade, Repreensão Infernal): o alvo pode já ter saído do alcance (o ataque é antes) */
function plano(q){ const P = plano0(q); if (P && q.reacao) P.reacao = true; return P; }
function plano0(q){
  const c = ficha(q.charId); if (!c) return null;
  if (q.tipo === 'arma'){
    const A = M.rolAlvo(c, {atk:q.ref, forma:q.forma}); if (!A) return null;
    if (!A.a) return {c, A, rot:'Ataque com magia', atk:true, max:1, alc:{n:0, l:0, dist:true}, trava:false};
    /* arma de munição: a escolhida (q.mun) ou a deste aparelho; mun = null sem nenhuma (o pedido não sai) */
    const mun = A.a.usaMun && M.munDe ? M.munDe(c, A.a, q.mun || '') : null;
    return {c, A, a:A.a, rot:A.o.rot, atk:true, max:1, alc:alcArma(A.a, q.forma), trava:true, formas:[{k:'', rot:A.a.dist ? 'Normal' : 'Corpo a corpo'}, ...(A.a.modos || [])],
      ...(A.a.usaMun ? {usaMun:true, mun, det:mun ? '🏹 ' + M.munRot(mun) : ''} : {})};
  }
  if (q.tipo === 'item'){
    /* item com cargas (varinhas): q.cargas = quantas gastar; auto = acerta sempre, os dardos se repartem entre os alvos */
    const U = M.item(c, q.ref, q.cargas); if (!U) return null; const res = U.ac.tipo === 'res', auto = U.ac.tipo === 'auto', n = auto ? U.ac.n || 1 : 1;
    return {c, U, rot:U.hbn + (U.ac.rot ? ': ' + U.ac.rot : ''), det:U.tot ? `${U.left} de ${U.tot} ${U.cargas ? 'cargas' : 'usos hoje'}${U.custo > 1 ? ' · gasta ' + U.custo : ''}` : '', atk:!res && !auto, modo:res ? 'res' : auto ? 'auto' : '', alc:alcItem(U.ac),
      max:res ? 99 : n, reparte:auto && n > 1, trava:!res, livre:res};
  }
  if (q.tipo === 'acao') return AC ? AC.plano(q, c) : null;
  if (q.tipo === 'cria'){ const v = M.cria && M.cria.acha(q.cria), a = v && !v.caido && M.cria.ataque(v, q.ref); return a ? {c, cria:v, rot:`${v.nome}: ${a.nome}`, atk:true, max:1, alc:a.alc, trava:true} : null; }
  const I = M.cj().info(c, q); if (!I) return null;
  const modo = I.R ? I.R.modo : 'nada', varios = (modo === 'atk' || modo === 'auto') && I.n > 1;
  return {c, I, rot:I.rot, atk:modo === 'atk', modo, alc:alcMagia(c, I.m, I.R), det:I.gasto, max:modo === 'atk' || modo === 'auto' ? I.n : modo === 'cura' ? (I.R.alvos || 1) : 99, reparte:varios,
    trava:modo === 'atk' || modo === 'auto' || modo === 'cura', livre:['nada', 'extra', 'res', 'temp'].includes(modo)};
}
/* quem dá para escolher: {L, perto (inimigo a 1,5 m que age), aviso, sem (tids sem linha de visão)}.
   No mapa, quem está atrás de parede ou porta fechada para o próprio personagem não entra na lista (só o mestre vê o alvo assim) */
const cenaP = P => cena(P.c, P.cria ? P.cria.tid : ''); /* criatura do jogador: tudo é medido a partir dela */
function cena(c, de){
  const T = M.tok(), x = T && T.alvosDe ? T.alvosDe(de || c.id) : null;
  if (x && x.L){ const sem = new Set(x.L.filter(t => t.livre === false).map(t => t.tid)); return {...x, L:x.L.filter(t => !sem.has(t.tid)), sem}; }
  const cb = combateDe(c.id), L = [];
  if (cb){ const {com, sem} = M.ordem(cb.doc, cb.mid);
    [...com, ...sem].forEach(y => { if (y.pj){ if (y.charId !== c.id) L.push({tid:'pj:' + y.charId, nome:y.nome, pj:true, dist:null, ks:[]}); }
      else L.push({tid:y.tok ? 'mon:' + y.tok : 'fila:' + y.id, nome:y.nome + (y.qtd > 1 ? ' ×' + y.qtd : ''), dist:null, ks:[]}); }); }
  return {L, perto:false, aviso:x && x.aviso || (L.length ? 'Sem o mapa, o QG não mede a distância.' : '')};
}
/* um alvo: se dá para pedir (nao = motivo) e o que lembrar */
function avalia(P, t, perto){
  const al = P.alc, lem = [], ms = []; let nao = '';
  if (t.dist != null && al.n){
    const d = Math.max(1, t.dist);
    if (d > al.l){ if (P.trava && !P.reacao) nao = `fora de alcance (até ${metros(al.l)})`; else if (!(P.reacao && P.a)) lem.push(`A ${metros(d)}: além do alcance de ${metros(al.l)}. Só vale se a área chegar lá`); }
    else if (d > al.n){ if (M.talento(P.c, 'Atirador de Elite') && P.a && P.a.dist) lem.push('Alcance longo, sem desvantagem (Atirador de Elite)'); else { lem.push(`Alcance longo (${metros(d)}): desvantagem`); ms.push('desv'); } }
  }
  if (P.atk){
    if (al.dist && perto){ const livre = P.a ? (P.a.dist && M.talento(P.c, 'Atirador de Elite')) || (/^besta/.test(P.a.base || '') && M.talento(P.c, 'Especialista em Besta')) : P.U || P.cria ? false : M.talento(P.c, 'Atirador Mágico');
      if (!livre){ lem.push('Inimigo a 1,5 m: desvantagem no ataque à distância'); ms.push('desv'); } }
    (t.ks || []).forEach(k => { const x = M.cond(k), s = x && x.contra; if (!s) return;
      const m = k === 'caido' ? (t.dist == null ? '' : t.dist <= 1 ? 'vant' : 'desv') : /^Vantagem/.test(s) ? 'vant' : /^Desvantagem/.test(s) ? 'desv' : '';
      lem.push(`Alvo ${x.nome}: ${s.charAt(0).toLowerCase() + s.slice(1)}`); if (m) ms.push(m); });
  }
  /* cobertura no mapa (mesa-tokens.js, regras de 2024): +2 (meia) ou +5 (três quartos) na CA do alvo e nas resistências de Destreza dele.
     Chama Sagrada ignora a cobertura. Ao aprovar, o QG soma na CA (resolver) */
  if (t.cob && !t.pj && !t.cria && !(P.I && P.I.m && P.I.m.en === 'Sacred Flame') && (P.atk || (P.modo === 'res' && P.I && P.I.R && P.I.R.ab === 'DES'))){
    const nm = t.cob === 5 ? 'Cobertura de três quartos' : 'Meia cobertura', por = t.cobPor && t.cobPor !== 'parede' ? ` (${t.cobPor} no caminho)` : '';
    lem.push(P.atk ? `${nm}${por}: +${t.cob} na CA do alvo` : `${nm}${por}: +${t.cob} na resistência de Destreza do alvo`); }
  if (P.acao && AC){ const x = AC.avalia(P, t); if (x.nao && !nao) nao = x.nao; lem.push(...x.lem); }
  if (P.atk && AC && !t.pj){ const aj = AC.ajuda(t.tid, P.c.id); if (aj){ lem.push(`🤝 ${aj.origem && aj.origem.nome || 'Um aliado'} ajudou: vantagem`); ms.push('vant'); } }
  return {nao, lem, ms};
}
function gerais(P){
  /* criatura do jogador: não gasta a ação dele; o QG só lembra quantas vezes ela já atacou neste turno */
  if (P.cria){ const ch = chave(P.c), n = ch ? todos().filter(p => p.tipo === 'cria' && p.cria === P.cria.tid && p.turno === ch && (vivo(p) || ['feito', 'visto'].includes(p.status))).length : 0;
    return {lem:n ? [`${P.cria.nome} já atacou ${n === 1 ? 'uma vez' : n + ' vezes'} neste turno`] : [], ms:[]}; }
  if (!P.atk) return {lem:[], ms:[]};
  const r = M.lembretes(P.c), imp = P.A && P.A.imp; /* Ataque Imprudente (mesa-furia.js): vantagem nos ataques com Força */
  return {lem:[...r.textos, ...(imp ? ['💢 Ataque Imprudente: vantagem'] : [])], ms:[...(r.sug ? [r.sug] : []), ...(imp ? ['vant'] : [])]};
}

/* ---------- escolha do alvo (jogador) ---------- */
function iniciar(c, o){
  if (!usa(c)) return false;
  if (o.tipo === 'magia'){ const nao = M.naoConjura(c, o.ref); if (nao){ M.toast(nao); return true; } }
  if (o.tipo === 'item'){ const U = M.item(c, o.ref, o.cargas); if (!U) return false; if (U.erro){ M.toast(U.erro); return true; } }
  if (o.tipo === 'arma' && M.munFalta){ const f = M.munFalta(c, o.ref, o.mun || ''); if (f){ M.toast(f + ' Ponha munição no inventário ou recupere as gastas no quadro Munição.'); return true; } }
  if (pendentes().filter(p => p.charId === c.id).length >= MAX){ M.toast('Já há ' + MAX + ' pedidos esperando o mestre. Cancele um antes.'); return true; }
  { const g = AC && AC.custo(o, c); if (g && g.nao){ M.toast(`${c.nome}: ${g.nao}.`); return true; } }
  J.q = {charId:c.id, forma:'', ...o, sel:o.sel ? {...o.sel} : {}, modo:M.rolModo()};
  const P = plano(J.q); if (!P){ J.q = null; return true; }
  /* magia no próprio conjurador que não mira ninguém: vai direto */
  if (P.alc.pessoal && (P.modo === 'nada' || P.modo === 'temp') && !o.posta){ enviar(true); return true; }
  /* área já posta no mapa (✔ Conjurar aqui): os alvos são quem o jogador vê dentro, e o pedido vai direto (o mestre confere ao aprovar) */
  if (o.posta){ const C = cenaP(P), ok = new Set(C.L.map(t => t.tid)); J.q.sel = {};
    (o.dentro || []).forEach(tid => { if (ok.has(tid) || tid === 'pj:' + c.id) J.q.sel[tid] = 1; });
    enviar(!Object.keys(J.q.sel).length); return true; }
  if (M.sessao() && !M.naSessao()) M.entrar();
  M.render(); setTimeout(mostrarMapa, 60);
  return true;
}
/* o mapa sobe para o topo da tela: a lista de alvos fica embaixo dele, sem cobrir */
function mostrarMapa(){ const m = document.querySelector('.mapwrap'); if (m && J.q) window.scrollTo(0, Math.max(0, m.getBoundingClientRect().top + window.scrollY - 8)); }
const somaSel = q => Object.values(q.sel).reduce((a, b) => a + b, 0);
function tocar(tid, d){
  const q = J.q, P = q && plano(q); if (!P) return false;
  const C = cenaP(P), t = C.L.find(x => x.tid === tid);
  if (!t){
    if (tid === 'pj:' + q.charId && (P.modo === 'cura' || P.livre)) return tocarN(q, P, tid, d);
    M.toast(tid === 'pj:' + q.charId ? 'Escolha outro alvo: esse é o seu personagem.' : C.sem && C.sem.has(tid) ? 'Seu personagem não tem linha de visão até esse alvo (parede ou porta fechada no caminho).' : 'Esse não dá para escolher.'); return true;
  }
  const v = avalia(P, t, C.perto); if (v.nao && !q.sel[tid]){ M.toast(`${t.nome}: ${v.nao}.${sugereArremesso(P, q, t)}`); return true; }
  return tocarN(q, P, tid, d);
}
function tocarN(q, P, tid, d){
  const n = q.sel[tid] || 0;
  if (P.max === 1) q.sel = n ? {} : {[tid]:1};
  else if (d){ const x = Math.max(0, n + d); if (d > 0 && somaSel(q) >= P.max){ M.toast(`São ${P.max} no total.`); return true; } if (x) q.sel[tid] = x; else delete q.sel[tid]; }
  else if (n) delete q.sel[tid];
  else if (somaSel(q) >= P.max){ M.toast(`No máximo ${P.max}.`); return true; }
  else q.sel[tid] = 1;
  M.render(); return true;
}
const sugereArremesso = (P, q, t) => P.a && q.forma !== 'arremesso' && (P.a.modos || []).some(m => m.k === 'arremesso') && Math.max(1, t.dist) <= alcArma(P.a, 'arremesso').l ? ' Dá para arremessar.' : '';
const passoToque = () => J.q && (plano(J.q) || {}).reparte ? 1 : 0;
/* toque num token do mapa enquanto escolhe (mesa-tokens.js): true = o toque é nosso */
const toque = tid => J.q ? !M.mestre() && tocar(tid, passoToque()) : abrirMenu(tid);
/* painel do alvo: na vez do personagem em combate, tocar num inimigo que ele vê abre as opções contra ele */
function vezDe(c){ const F = combateDe(c.id); return !!F && F.doc.vez === 'pj:' + c.id; }
const minhaVez = () => M.chars().find(c => usa(c) && vezDe(c)) || null;
function abrirMenu(tid){
  if (!AC || M.mestre()) return false;
  const c = minhaVez(); if (!c || tid === 'pj:' + c.id || String(tid).startsWith('cv:')) return false; /* criatura de jogador: o toque escolhe o token (ataques, PV) */
  /* aliado também abre (26/12): Ajudar num teste e as magias de cura nele */
  const t = cena(c).L.find(x => x.tid === tid); if (!t) return false;
  J.menu = {charId:c.id, tid, aba:J.menu && J.menu.charId === c.id ? J.menu.aba : ''}; M.render(); return true;
}
/* opção escolhida no painel do alvo: abre o pedido com o alvo marcado (ação em você sem campos vai direto) */
function escolher(o){
  const m = J.menu, c = m && ficha(m.charId); J.menu = null; if (!c){ M.render(); return; }
  if (!iniciar(c, o) || !J.q){ M.render(); return; }
  const P = plano(J.q); if (!P){ M.render(); return; }
  if (P.semAlvo){ if (!AC.campos(J.q, P)) enviar(true); else M.render(); return; }
  const C = cenaP(P), t = C.L.find(x => x.tid === m.tid); if (t && !avalia(P, t, C.perto).nao) J.q.sel = {[m.tid]:1};
  M.render();
}
/* para o desenho no mapa: {sel:{tid:quantos}, fora:Set dos que estão fora do alcance, quem} */
function marcas(){
  if (!J.q) return null; const P = plano(J.q); if (!P) return null; const C = cenaP(P);
  return {sel:J.q.sel, fora:new Set([...C.L.filter(t => avalia(P, t, false).nao).map(t => t.tid), ...(C.sem || [])]), quem:P.cria ? P.cria.tid : 'pj:' + J.q.charId};
}
async function enviar(sem){
  const q = J.q, P = q && plano(q); if (!P) return;
  const C = cenaP(P), G = gerais(P), alvos = [], eu = 'pj:' + q.charId;
  if (!sem){
    for (const [tid, n] of Object.entries(q.sel)){
      const t = tid === eu ? {tid, nome:P.c.nome, pj:true, dist:null, ks:[]} : C.L.find(x => x.tid === tid); if (!t){ M.toast('Um dos alvos saiu de vista. Escolha de novo.'); delete q.sel[tid]; M.render(); return; }
      const v = avalia(P, t, C.perto); if (v.nao){ M.toast(`${t.nome}: ${v.nao}.`); M.render(); return; }
      alvos.push({tid, nome:t.nome, pj:!!t.pj, n, dist:t.dist == null ? null : Math.max(1, t.dist), sug:M.modoJunto(...G.ms, ...v.ms, q.modo), lem:v.lem,
        ...(t.dist != null && P.alc.n && Math.max(1, t.dist) > P.alc.n ? {longo:true} : {}), /* longo: além do alcance normal (a aprovação sozinha não vale) */
        ...(P.atk && t.cob && !t.pj && !t.cria && !(P.I && P.I.m && P.I.m.en === 'Sacred Flame') ? {cob:t.cob} : {})}); } /* cob: cobertura no mapa (+2 ou +5 na CA ao aprovar) */
    if (!alvos.length){ M.toast('Escolha o alvo no mapa ou na lista.'); return; }
    if (P.reparte && somaSel(q) < P.max){ M.toast(`Faltam ${P.max - somaSel(q)} de ${P.max}: toque de novo num alvo para mandar mais de um nele.`); return; }
  }
  if (P.I && P.I.falta){ M.toast(P.I.falta); return; }
  if (P.usaMun && !P.mun){ M.toast(M.munFalta(P.c, q.ref, q.mun || '') || 'Sem munição.'); return; }
  if (P.acao && AC){ const e = AC.valida(q, P); if (e){ M.toast(e); return; } }
  const g = AC && AC.custo(q, P.c); if (g && g.nao){ M.toast(`${P.c.nome}: ${g.nao}.`); J.q = null; M.render(); return; }
  const F = combateDe(q.charId), vez = F ? F.doc.vez : '';
  const p = {id:'j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), by:M.myId(), charId:q.charId, nome:P.c.nome, mid:(F && F.mid) || (M.sessao() || {}).id || '', at:Date.now(), tipo:q.tipo, ref:q.ref, forma:q.forma || '',
    ...(q.tipo === 'item' ? {cargas:+q.cargas || 1} : {}), ...(q.tipo === 'cria' ? {cria:q.cria} : {}),
    ...(P.usaMun && P.mun ? {mun:P.mun.k, munNome:P.mun.it.nome, ...(P.mun.ef ? {munEsp:true} : {})} : {}), /* munEsp: a aprovação sozinha espera o mestre */
    ...((g0 => g0 && g0.k === 'reacao' && chaveReac(P.c) ? {reac:chaveReac(P.c), ...(q.reacao ? {reacao:true} : {})} : {})(AC && AC.custoBase(q, P.c))),
    ...(q.tipo === 'magia' ? {slot:P.I.slot || '', gastar:q.gastar !== false, circLivre:+q.circLivre || 0, tipoDano:q.tipoDano || '', ...(q.posta ? {areaF:q.posta} : {})} : {}),
    ...(P.acao && AC ? AC.extras(q, P) : {}),
    rot:P.rot, det:P.det || '', atk:!!P.atk, modo:P.modo || '', alvos, sug:M.modoJunto(...G.ms, q.modo), lem:[...G.lem, ...(P.atk && q.modo ? [`Marcado pelo jogador: ${modoNome(q.modo)}`] : [])],
    turno:F ? F.mid + '|' + (F.doc.inicio || 0) + '|' + (F.doc.rodada || 1) + '|' + (vez || '') : '', fora:!!(F && vez && vez !== eu), status:'pendente', motivo:''};
  J.q = null; M.limparModo();
  try { await gravar(p.by, p.id, p, true); M.toast(`Pedido enviado: ${p.rot}${emTxt(p)}. Esperando o mestre.`); }
  catch (e){ M.toast('Não foi possível enviar o pedido (' + (e && e.code || 'erro') + '). Tente de novo.'); }
  M.render();
}
/* combate de treino (mesa-treino.js): o personagem escolhe sozinho a arma e o goblin que alcança (de preferência sem lembrete de desvantagem
   nem cobertura) e faz o pedido, como o jogador faria */
async function pedirSozinho(id){
  const c = ficha(id); if (!c) return false; let bom = null;
  M.derive(M.efetiva(c)).ataques.filter(a => a.pacto || (c.armas || []).some(w => w.id === a.id)).forEach((a, i) => {
    const P = plano({charId:id, tipo:'arma', ref:a.id, forma:'', sel:{}}); if (!P || (P.usaMun && !P.mun)) return; const C = cena(c);
    C.L.filter(t => !t.pj && !t.caido).forEach(t => { const v = avalia(P, t, C.perto); if (v.nao) return; const pt = v.lem.length * 10 + i; if (!bom || pt < bom.pt) bom = {pt, ref:a.id, tid:t.tid}; }); });
  if (!bom) return false;
  const n = pendentes().length; J.q = {charId:id, tipo:'arma', ref:bom.ref, forma:'', sel:{[bom.tid]:1}, modo:''}; await enviar(false); J.q = null; return pendentes().length > n;
}
const emTxt = p => p.alvos && p.alvos.length ? (p.modo === 'cura' ? ' para ' : ' em ') + junta(p.alvos.map(a => a.nome + (a.n > 1 ? ' ×' + a.n : ''))) : '';

function painel(){
  if (J.menu && !J.q){ const c = ficha(J.menu.charId); const x = !M.mestre() && c && usa(c) && vezDe(c) && AC ? AC.menu(J.menu) : ''; if (!x) J.menu = null; return x; }
  const q = J.q; if (!q) return '';
  if (M.mestre()){ J.q = null; return ''; }
  const P = plano(q); if (!P){ J.q = null; return ''; }
  const C = cenaP(P), G = gerais(P), eu = 'pj:' + q.charId, cura = P.modo === 'cura';
  const L = C.L.map(t => ({t, v:avalia(P, t, C.perto)})); if (cura || P.livre) L.push({t:{tid:eu, nome:P.c.nome + ' (você)', pj:true, dist:null}, v:{nao:'', lem:[], ms:[]}});
  const ord = x => (x.v.nao ? 10 : 0) + (!!(x.t.pj || x.t.cria) !== cura ? 5 : 0) + (x.t.caido ? 20 : 0); L.sort((a, b) => ord(a) - ord(b) || (a.t.dist ?? 99) - (b.t.dist ?? 99) || a.t.nome.localeCompare(b.t.nome, 'pt', {numeric:true}));
  const linha = ({t, v}) => { const n = q.sel[t.tid] || 0, arr = v.nao && sugereArremesso(P, q, t);
    return `<li class="jog-a${n ? ' on' : ''}${v.nao ? ' fora' : ''}"><button type="button" class="jog-t" data-jog="alvo" data-tid="${h(t.tid)}" aria-pressed="${!!n}"${v.nao ? ' aria-disabled="true"' : ''}><span>${t.pj ? '🧝' : t.cria ? '✦' : '👹'} <b>${h(t.nome)}</b>${t.caido ? ' <span class="muted">(caído)</span>' : ''}${P.reparte && n ? ` <b>×${n}</b>` : ''}</span><span class="small num">${t.dist != null ? metros(Math.max(1, t.dist)) : ''}</span></button>${P.reparte && n ? `<button type="button" class="btn sm" data-jog="menos" data-tid="${h(t.tid)}" aria-label="Menos um em ${h(t.nome)}">−</button><button type="button" class="btn sm" data-jog="mais" data-tid="${h(t.tid)}" aria-label="Mais um em ${h(t.nome)}">+</button>` : ''}
      ${v.nao || v.lem.length ? `<div class="small jog-l">${v.nao ? '⛔ ' + h(v.nao) : '⚠ ' + v.lem.map(h).join(' · ')}${arr ? ' <button type="button" class="btn sm" data-jog="forma" data-k="arremesso">Arremessar</button>' : ''}</div>` : ''}</li>`; };
  const tot = somaSel(q), extra = (P.acao && AC ? AC.campos(q, P) : P.I ? magiaCampos(q, P) : '') + ecoLinha(q, P);
  if (P.semAlvo) return `<section class="jog-p" role="dialog" aria-label="${h(P.A.rot)}"><div class="row between" style="gap:8px;flex-wrap:nowrap"><b>${h(P.rot)}</b><button type="button" class="btn sm" data-jog="fechar" aria-label="Cancelar">✕</button></div>
    <div class="small muted">${h(P.A.desc)}</div>${extra}<div class="row" style="gap:6px"><button type="button" class="btn pri" data-jog="sem">Pedir ao mestre</button></div></section>`;
  return `<section class="jog-p" role="dialog" aria-label="Escolher o alvo"><div class="row between" style="gap:8px;flex-wrap:nowrap"><b>🎯 ${h(P.rot)}${P.det ? ` <span class="muted small">${h(P.det)}</span>` : ''}</b><button type="button" class="btn sm" data-jog="fechar" aria-label="Cancelar">✕</button></div>
    <div class="small muted">${P.reparte ? `Toque nos alvos: ${tot} de ${P.max}. Tocar de novo manda mais um.` : P.max > 1 ? `Toque nos alvos no mapa ou na lista${P.max < 99 ? ` (até ${P.max})` : ''}.` : 'Toque no alvo no mapa ou na lista.'}${P.alc.n ? ` Alcance ${P.alc.l > P.alc.n ? metros(P.alc.n) + ', longo ' + metros(P.alc.l) : metros(P.alc.n)}.` : ''}${C.aviso ? ' ' + h(C.aviso) : ''}</div>
    ${P.formas && P.formas.length > 1 ? `<div class="row" style="gap:6px">${P.formas.map(f => `<button type="button" class="btn sm${(q.forma || '') === f.k ? ' pri' : ''}" data-jog="forma" data-k="${h(f.k)}" aria-pressed="${(q.forma || '') === f.k}">${h(f.rot)}</button>`).join('')}</div>` : ''}
    ${P.atk ? `<label class="small">Você tem <select id="jog-modo" class="btn sm" style="width:auto" data-jogm><option value="">nada a mais</option><option value="vant"${q.modo === 'vant' ? ' selected' : ''}>vantagem</option><option value="desv"${q.modo === 'desv' ? ' selected' : ''}>desvantagem</option></select></label>` : ''}
    ${P.usaMun && M.munSelect ? `<div>${M.munSelect(P.c, P.a, 'data-jogmun', q.mun || '')}</div>` : ''}
    ${extra}${G.lem.length ? `<div class="small jog-l">${G.lem.map(h).join(' · ')}</div>` : ''}
    <ul class="jog-lista">${L.map(linha).join('') || '<li class="small muted">Ninguém à vista. Você pode pedir sem alvo e dizer ao mestre quem é.</li>'}</ul>
    <div class="row" style="gap:6px"><button type="button" class="btn pri" data-jog="enviar"${tot ? '' : ' disabled'}>Pedir ao mestre</button><button type="button" class="btn sm" data-jog="sem">Pedir sem alvo</button></div></section>`;
}

/* o que o pedido gasta do turno (só na vez do personagem) */
function ecoLinha(q, P){
  const S = AC && AC.turno(P.c), g = S && AC.custo(q, P.c, S); if (!g || (!g.rot && !g.nao)) return '';
  return `<div class="small ${g.nao ? 'jog-l' : 'muted'}">${g.nao ? '⛔ ' + h(g.nao) : 'Gasta ' + h(g.rot)}${g.lem ? ' · ' + h(g.lem) : ''} <span class="muted">(${h(AC.resumo(S))})</span></div>`;
}
/* magia no quadro de escolha: círculo (quando há mais de um) e tipo de dano (magia que deixa escolher) */
function magiaCampos(q, P){
  const ops = q.gastar === false ? [] : M.cjOpcoes(P.c, q.ref), cur = P.I.slot || (ops[0] || {}).v || '';
  const circ = ops.length > 1 ? `<label class="small">Círculo <select class="btn sm" style="width:auto" data-jogslot>${ops.map(o => `<option value="${h(o.v)}"${o.v === cur ? ' selected' : ''}>${h(o.rot)}</option>`).join('')}</select></label>` : '';
  const tipo = P.I.R && P.I.R.tipo === 'escolha' ? `<label class="small">Tipo de dano <select class="btn sm" style="width:auto" data-jogtipo>${M.danoTipos().map(t => `<option${t === (q.tipoDano || 'fogo') ? ' selected' : ''}>${h(t)}</option>`).join('')}</select></label>` : '';
  return circ || tipo ? `<div class="row" style="gap:8px;flex-wrap:wrap">${circ}${tipo}</div>` : '';
}

/* ---------- avisos do jogador (topo da tela e "O que fazer agora") ---------- */
function alertas(){
  if (M.mestre() || J.q) return []; /* escolhendo o alvo: a tela é do mapa */
  const out = [], meus = todos().filter(p => p.by === M.myId() && ficha(p.charId));
  { const c = AC && minhaVez(), S = c && AC.turno(c); if (S && (S.acao || S.bonus || S.atq)) out.push({id:c.id, k:'jogada-turno', cls:' jog-al', ic:'🎲', txt:`Turno de ${h(c.nome)}: ${h(AC.resumo(S))}`, btn:''}); }
  meus.filter(vivo).sort((a, b) => a.at - b.at).forEach(p => out.push({id:p.charId, k:'jogada', cls:' jog-al', ic:'⏳', txt:`Esperando o mestre: ${h(p.rot)}${h(emTxt(p))}`, btn:`<button type="button" class="btn sm" data-jog="cancelar" data-id="${h(p.id)}">Cancelar</button>`}));
  meus.filter(p => p.status === 'feito' && p.tipo === 'acao' && p.res && Date.now() - (p.resAt || 0) < VALE).forEach(p => out.push({id:p.charId, k:'jogada-ok', cls:' jog-al', ic:'✅', txt:`${h(p.rot)}: ${h(p.res)}`, btn:`<button type="button" class="btn sm" data-jog="visto" data-id="${h(p.id)}">Entendi</button>`}));
  meus.filter(p => p.status === 'desfeito' && !p.desVisto && Date.now() - (p.desAt || 0) < VALE).forEach(p => out.push({id:p.charId, k:'jogada-desf', cls:' jog-al', ic:'↩', txt:`O mestre desfez: ${h(p.rot)}${h(emTxt(p))}. <span class="small">O que foi gasto no turno voltou.</span>`, btn:`<button type="button" class="btn sm" data-jog="visto-desf" data-id="${h(p.id)}">Entendi</button>`}));
  meus.filter(p => p.status === 'recusado' && Date.now() - (p.resAt || 0) < VALE).forEach(p => out.push({id:p.charId, k:'jogada-nao', cls:' jog-al', ic:'❌', txt:`O mestre recusou: ${h(p.rot)}${h(emTxt(p))}.${p.motivo ? ` <span class="small">Motivo: ${h(p.motivo)}</span>` : ''} <span class="small">Nada foi gasto.</span>`, btn:`<button type="button" class="btn sm" data-jog="visto" data-id="${h(p.id)}">Entendi</button>`}));
  return out;
}

/* ---------- mestre ---------- */
const mons = mid => { try { return M.tok().monstrosPv(mid) || []; } catch { return []; } };
/* CA e nome de um alvo (só no aparelho do mestre) */
function dados(mid, a){
  if (!a || !a.tid) return null;
  if (a.tid.startsWith('pj:')){ const c = ficha(a.tid.slice(3)); return c ? {tid:a.tid, nome:c.nome, pj:true, ca:M.derive(M.efetiva(c)).ac, vis:true} : null; }
  if (a.tid.startsWith('cv:')){ const v = M.cria && M.cria.acha(a.tid); return v ? {tid:a.tid, nome:v.nome, pj:true, ca:v.ca, vis:true} : null; }
  const t = a.tid.startsWith('mon:') && mons(mid).find(x => 'mon:' + x.id === a.tid);
  return t ? {tid:a.tid, nome:t.nome, ca:M.ca(t.en), vis:t.vis} : {tid:'', nome:a.nome, ca:null, vis:true};
}
const edDe = p => J.ed[p.id] ||= {modo:'sug', alvos:{}, motivo:'', rec:false};
/* alvos do pedido com as trocas do mestre (alvo trocado perde a distância e os lembretes do antigo) */
function alvosFinais(p){
  const E = edDe(p), base = p.alvos && p.alvos.length ? p.alvos : [{tid:'', nome:'', n:1, sug:p.sug, lem:[]}];
  return base.map((a, i) => { const t = E.alvos[i]; if (t == null || t === a.tid) return a; const d = dados(p.mid, {tid:t, nome:''}); return {tid:t, nome:t && d ? d.nome : '', pj:!!(d && d.pj), n:a.n, dist:null, sug:p.sug, lem:[]}; }).filter(a => a.tid || a.nome);
}
/* o d20 contra o alvo: acerto pela CA; errou = sem dano (menos a maestria Raspão). Chamado antes de registrar a rolagem */
function resolver(r, a, mid, raspao){
  const d = dados(mid, a); if (!d) return;
  r.alvo = {tid:d.tid, nome:d.nome}; if (d.pj) r.mon = 'pj';
  if (r.semAtaque || r.nat == null || d.ca == null) return;
  /* cobertura medida no mapa quando o jogador pediu (a.cob: +2 ou +5); alvo trocado pelo mestre não leva */
  const cob = !d.pj && (a.cob === 2 || a.cob === 5) ? a.cob : 0; if (cob) r.alvo.cob = cob;
  r.acertou = r.nat === 20 || (r.nat !== 1 && r.total >= d.ca + cob);
  if (!r.acertou){ const tipo = r.danoTipo; delete r.danoN; delete r.danoTipo; delete r.danoPartes; delete r.chama; delete r.extra; delete r.furiaD; if (/dano/.test(r.furia || '')) delete r.furia;
    if (raspao > 0){ r.danoN = raspao; r.danoTipo = tipo; r.extra = `Raspão: ${raspao} de dano ${tipo} mesmo errando`; } }
  /* Bruxaria e Marca do Caçador de quem atacou nesse alvo: +1d6 (mesa-reacoes.js) */
  if (r.acertou && !d.pj && M.somarMarca) M.somarMarca(r, d.tid);
  /* 20 e 1 natural já têm som quando o dado aparece; os outros tocam aqui, e não de novo ao aplicar */
  r.somJa = true; if (r.nat !== 20 && r.nat !== 1) setTimeout(() => M.som(mid, r.acertou, d.vis), 750);
}
/* o.auto = aprovado sozinho (modo personalizado): as rolagens levam r.sozinho, marcado antes de registrar (histórico e diário) */
async function aprovar(id, o = {}){
  const p = pendentes().find(x => x.id === id); if (!p || !M.mestre() || J.ocup.has(id)) return null;
  const c = ficha(p.charId), E = edDe(p), alvos = alvosFinais(p), dono = c.ownerId, auto = !!o.auto, marca = r => { if (auto && r) r.sozinho = true; };
  /* arma de munição: a escolhida acabou ou saiu do inventário (ou nenhuma serve) */
  if (p.tipo === 'arma' && M.munFalta){ const f = M.munFalta(c, p.ref, p.mun || ''); if (f){ if (!auto) M.toast(`${p.nome}: ${f} Recuse o pedido ou peça para escolher outra munição.`); return null; } }
  J.ocup.add(id);
  const gasto = AC ? AC.gastoDe(ecoDe(p, c)) : null;
  const modo = a => E.modo === 'sug' ? (a ? a.sug : p.sug) || '' : E.modo === 'n' ? '' : E.modo;
  let rs = null, res = '';
  try {
    if (p.tipo === 'acao'){ const x = AC ? await AC.aprovar(p, c, alvos, E) : {erro:'Ação de combate indisponível.'};
      if (x.erro){ J.ocup.delete(id); M.toast(x.erro); M.render(); return null; } rs = x.rs; res = x.res; }
    else if (p.tipo === 'cria'){ const a = alvos[0], r = M.cria ? M.cria.rolar(p.cria, p.ref, {modo:modo(a), mid:p.mid, para:dono, lem:[...(p.lem || []), ...(a ? a.lem || [] : [])], sug:a ? a.sug || '' : p.sug || '', resolver:r => { marca(r); if (a) resolver(r, a, p.mid, 0); }}) : null; rs = r ? [r] : null; }
    else if (p.tipo === 'arma'){ const a = alvos[0], r = M.atacar(c, p, {modo:modo(a), mid:p.mid, para:dono, mun:p.mun || '', lem:[...(p.lem || []), ...(a ? a.lem || [] : [])], sug:a ? a.sug || '' : p.sug || '', resolver:(r, rasp) => { marca(r); if (a) resolver(r, a, p.mid, rasp); }}); rs = r ? [r] : null; }
    else if (p.tipo === 'item'){ const a = alvos[0], r = await M.usarItem(c, p, {modo:p.atk ? modo(a) : '', alvos, mid:p.mid, para:dono, lem:[...(p.lem || []), ...(p.atk && a ? a.lem || [] : [])], sug:a ? a.sug || '' : p.sug || '',
      cargas:p.cargas, resolver:(r, g) => { if (p.modo === 'auto' && g) resolver(r, g, p.mid, 0); else if (p.atk && a) resolver(r, a, p.mid, 0); }}); rs = Array.isArray(r) ? r : r ? [r] : null; }
    else rs = await M.cj().conjurar(c, {Q:{nome:p.ref, slot:p.slot, gastar:p.gastar, circLivre:p.circLivre, tipo:p.tipoDano, ...(p.areaF ? {posta:p.areaF} : {})}, modo, alvos, mid:p.mid, para:dono, resolver:(r, a) => { marca(r); resolver(r, a, p.mid, 0); }});
  } catch (e){ M.falhou('jogada aprovada', e); }
  if (p.tipo !== 'acao' && (!rs || !rs.length)){ J.ocup.delete(id); if (p.tipo === 'arma') M.toast('Não deu para rolar: o ataque não está mais na ficha. Recuse o pedido.'); else if (p.tipo === 'cria') M.toast('Não deu para rolar: a criatura saiu do mapa ou não tem mais esse ataque. Recuse o pedido.'); else if (p.tipo === 'item') M.toast('Não deu para usar: o item saiu da ficha, precisa de sintonização ou não tem mais usos hoje. Recuse o pedido.'); return null; }
  /* ajuda (ação Ajudar) no alvo: o primeiro ataque de um aliado a gasta */
  if (p.atk && AC) alvosFinais(p).forEach(a => { if (a.tid && !a.tid.startsWith('pj:')) AC.gastarAjuda(a.tid, p.charId); });
  J.res = [...rs.map(r => r.id), ...J.res].slice(0, 8); delete J.ed[id];
  if (auto){ rs.forEach(r => { if (r && !r.sozinho){ r.sozinho = true; if (M.rolMarcar) M.rolMarcar(r.id, {sozinho:true}); } }); /* rolagem que não passou pelo resolver */
    if (!rs.length && M.diario) M.diario('jogada', {texto:`⚡ ${p.nome}: ${p.rot.replace(/^\S+ /, '')} (aprovado sozinho)${res ? ' · ' + res : ''}`, charId:c.id, charNome:c.nome}); }
  if (p.tipo === 'acao' && res && !auto) M.toast('✅ ' + p.nome + ' · ' + p.rot.replace(/^\S+ /, '') + ': ' + res);
  try { await gravar(p.by, id, {...p, status:'feito', resAt:Date.now(), ...(res ? {res:res.slice(0, 300)} : {}), ...(gasto ? {gasto} : {}), ...(auto ? {sozinho:true, rids:rs.map(r => r.id).filter(Boolean)} : {})}); } catch (e){ M.toast('A jogada foi rolada, mas o pedido não saiu da lista (' + (e && e.code || 'erro') + '). Não aprove de novo.'); }
  M.render(); return rs;
}
async function recusar(id){
  const p = pendentes().find(x => x.id === id); if (!p || !M.mestre() || J.ocup.has(id)) return; J.ocup.add(id);
  const motivo = String(edDe(p).motivo || '').trim().slice(0, 200);
  try { await gravar(p.by, id, {...p, status:'recusado', motivo, resAt:Date.now()}); delete J.ed[id]; M.toast('Pedido recusado.'); } catch (e){ J.ocup.delete(id); M.toast('Não foi possível recusar (' + (e && e.code || 'erro') + ').'); }
  M.render();
}
/* o que o pedido gasta do turno do personagem (null fora da vez dele ou se a vez já passou) */
function ecoDe(p, c){ if (!AC || !c || p.fora || !p.turno || p.turno !== chave(c)) return null; return AC.custo(p, c, AC.turno(c, p)); }
/* a vez em que o pedido foi feito já passou? */
function velho(p){ if (!p.turno) return false; const [mid, ini, rod, ...v] = p.turno.split('|'), d = M.combates()[mid]; return !d || !d.ativo || String(d.inicio || 0) !== ini || String(d.rodada || 1) !== rod || (d.vez || '') !== v.join('|'); }
function cartao(p){
  const E = edDe(p), A = p.alvos && p.alvos.length ? p.alvos : [{tid:'', nome:''}], fixo = (p.tipo === 'magia' && !p.atk && p.modo !== 'auto') || (p.tipo === 'item' && !p.atk && p.modo !== 'auto') || (p.tipo === 'acao' && !(AC && AC.AC[p.ref] && AC.AC[p.ref].alvo)), ms = fixo ? [] : mons(p.mid).filter(t => !t.caido);
  /* ação num aliado (Ajudar num teste): o mestre troca só entre os personagens */
  const soPj = p.tipo === 'acao' && AC && AC.AC[p.ref] && AC.AC[p.ref].alvo === 'pj'; if (soPj) ms.length = 0;
  const pjs = fixo || (p.tipo === 'acao' && !soPj) ? [] : M.chars().filter(c => c.id !== p.charId && M.ativo(c));
  const cvs = pjs.length && !soPj && M.cria ? M.cria.de(M.chars().filter(M.ativo).map(c => c.id)).filter(v => v.tid !== p.cria) : []; /* criaturas dos jogadores */
  const sel = (a, i) => { const v = E.alvos[i] ?? a.tid, tem = !v || ms.some(t => 'mon:' + t.id === v) || pjs.some(c => 'pj:' + c.id === v) || cvs.some(x => x.tid === v);
    return `<select class="btn sm" id="jog-al-${h(p.id)}-${i}" data-jogal="${h(p.id)}" data-i="${i}" aria-label="Alvo${A.length > 1 ? ' ' + (i + 1) : ''}">${a.tid ? '' : `<option value=""${v ? '' : ' selected'}>sem alvo</option>`}${tem ? '' : `<option value="${h(v)}" selected>${h(a.nome)}</option>`}${ms.map(t => `<option value="mon:${h(t.id)}"${v === 'mon:' + t.id ? ' selected' : ''}>${h(t.nome)}${t.vis ? '' : ' (escondido)'}</option>`).join('')}${pjs.map(c => `<option value="pj:${h(c.id)}"${v === 'pj:' + c.id ? ' selected' : ''}>${h(c.nome)}</option>`).join('')}${cvs.map(x => `<option value="${h(x.tid)}"${v === x.tid ? ' selected' : ''}>✦ ${h(x.nome)}</option>`).join('')}</select>${a.n > 1 ? ' ×' + a.n : ''}${a.dist && v === a.tid ? ` <span class="small muted">a ${metros(a.dist)}</span>` : ''}`; };
  const fin = alvosFinais(p), sugs = [...new Set((fin.length ? fin : [{sug:p.sug}]).map(a => a.sug || ''))], lem = [...(p.lem || []), ...fin.flatMap(a => (a.lem || []).map(x => fin.length > 1 ? a.nome + ': ' + x : x))];
  const areaTxt = p.areaF && window.MESA_AREAS && MESA_AREAS.valida(p.areaF) ? ` <span class="small">📐 ${h(MESA_AREAS.rot(p.areaF))} posta no mapa</span>` : '';
  return `<div class="cmb-alerta jog-c" role="group" aria-label="Pedido de ${h(p.nome)}"><div class="jog-ct"><b>⚔️ ${h(p.nome)}: ${h(p.rot)}</b>${p.det ? ` <span class="small muted">${h(p.det)}</span>` : ''}${areaTxt}${fixo ? (A[0].nome ? ` <span>${h(emTxt(p).trim())}</span>` : '') : ` → ${A.map(sel).join(' · ')}`}
      ${p.reac && AC ? (r => r && r.usada ? `<div class="small jog-l">⛔ reação já usada nesta rodada (${h(r.por.join(', ') || 'outra')}): dá para aprovar mesmo assim (talento ou efeito que dá outra reação).</div>` : ' <span class="small muted">· gasta a reação</span>')(AC.reacao(ficha(p.charId), p)) : p.fora ? '<span class="small muted">· fora da vez (reação?)</span>' : ''}${(g => g ? g.nao ? `<div class="small jog-l">⛔ ${h(g.nao)}: dá para aprovar mesmo assim (algo da ficha que o QG não conta).</div>` : g.rot ? ` <span class="small muted">· gasta ${h(g.rot)}</span>` : '' : '')(ecoDe(p, ficha(p.charId)))}${velho(p) ? ' <span class="small n1">· de um turno que já passou</span>' : ''}${lem.length ? `<div class="small jog-l">⚠ ${lem.map(h).join(' · ')}</div>` : ''}</div>
    <span class="row" style="gap:6px">${p.atk ? `<select class="btn sm" id="jog-mo-${h(p.id)}" data-jogmo="${h(p.id)}" aria-label="Como rolar"><option value="sug">${sugs.length > 1 ? 'Cada alvo como sugerido' : 'Sugerida: ' + modoNome(sugs[0])}</option>${[['n', 'Normal'], ['vant', 'Vantagem'], ['desv', 'Desvantagem']].map(([k, t]) => `<option value="${k}"${E.modo === k ? ' selected' : ''}>${t}</option>`).join('')}</select>` : ''}
      ${E.rec ? `<input id="jog-mt-${h(p.id)}" data-jogmt="${h(p.id)}" maxlength="200" placeholder="Motivo (opcional)" value="${h(E.motivo)}" aria-label="Motivo da recusa"><button type="button" class="btn sm danger" data-jog="recusar" data-id="${h(p.id)}">Recusar</button><button type="button" class="btn sm" data-jog="rec-x" data-id="${h(p.id)}">Voltar</button>`
      : `${p.tipo === 'acao' && AC ? AC.cartaoCampo(p, E) : ''}<button type="button" class="btn pri" data-jog="aprovar" data-id="${h(p.id)}">${p.tipo === 'acao' && !(AC && AC.rola(p)) ? 'Aprovar' : 'Aprovar e rolar'}</button><button type="button" class="btn sm" data-jog="rec" data-id="${h(p.id)}">Recusar…</button>`}</span></div>`;
}
/* no topo de qualquer aba do mestre: pedidos e o resultado das últimas jogadas aprovadas, com o botão de aplicar o dano */
function doMestre(){
  if (!M.mestre()) return '';
  agendarAuto();
  const P = pendentes().filter(p => !J.ocup.has(p.id) && !(autoLigado() && autoOk(p) && !J.autoTent.has(p.id))), feed = J.res.length ? M.feed() : [], R = J.res.map(id => feed.find(r => r.id === id)).filter(Boolean);
  const D = desfazeis();
  if (!P.length && !R.length && !D.length) return '';
  /* aprovados sozinhos que ainda dá para desfazer (a ação sem rolagem, como Esquivar, só aparece aqui) */
  const desf = D.length ? `<div class="jog-desf">${D.map(p => `<div class="row" style="gap:6px;align-items:center;flex-wrap:wrap"><span class="small">⚡ <b>${h(p.nome)}</b>: ${h(p.rot)}${h(emTxt(p))} <span class="muted">· aprovado sozinho</span></span><button type="button" class="btn sm" data-jog="desfazer" data-id="${h(p.id)}"${J.desOc.has(p.id) ? ' disabled' : ''}>↩ Desfazer</button></div>`).join('')}</div>` : '';
  return `<div class="jog-m">${P.map(cartao).join('')}${R.length || D.length ? `<div class="panel jog-r"><div class="row between"><b class="small">Jogadas aprovadas</b>${R.length ? '<button type="button" class="btn sm" data-jog="limpar">Fechar</button>' : ''}</div>${R.length ? `<div class="rol-lista">${R.map(r => M.rolLinha(r)).join('')}</div>` : ''}${desf}</div>` : ''}</div>`;
}
const mostra = id => J.res.includes(id);

/* ---------- preferência da mesa (aba Aprovações) ---------- */
const quandoTxt = t => { if (!t) return ''; const d = new Date(t); return d.toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'}) + ' às ' + d.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}); };
function opcao(){
  const m = J.modo, dono = M.dono();
  const desc = {tudo:'Na sessão, o jogador escolhe o ataque, a magia ou o item e o alvo, e nada rola antes de o mestre aprovar.',
    personalizado:'Você escolhe o que passa sozinho; o resto espera a sua aprovação, como em "Aprovar tudo".',
    nada:'Os ataques, as magias e os itens dos jogadores rolam na hora, sem escolher o alvo.'}[m];
  const bts = dono ? `<div class="row" style="gap:6px;flex-wrap:wrap">${Object.entries(MODOS).map(([k, t]) => `<button type="button" class="btn sm${m === k ? ' ok' : ''}" data-jog="modo" data-v="${k}" aria-pressed="${m === k}">${t}</button>`).join('')}</div>`
    : `<span class="small muted">${h(MODOS[m])}. Só o dono da mesa muda esta opção.</span>`;
  let pers = '';
  if (m === 'personalizado'){
    const a = J.aparelho, eu = souAparelho();
    const apTxt = !a ? 'Nenhum aparelho aprova sozinho ainda: os pedidos esperam você.' : eu ? `⚡ Este aparelho aprova sozinho (marcado em ${quandoTxt(a.at)}).` : `⚡ Quem aprova sozinho é outro aparelho: ${h(a.nome || 'aparelho')}, marcado em ${quandoTxt(a.at)}.`;
    const apBt = !dono ? '' : eu ? '<button type="button" class="btn sm" data-jog="aparelho" data-v="">Parar de aprovar neste aparelho</button>'
      : `<button type="button" class="btn sm pri" data-jog="aparelho" data-v="1">${a ? 'Este aparelho passa a aprovar sozinho' : 'Este aparelho aprova sozinho'}</button>`;
    pers = `<div class="jog-pers"><div class="small"><b>Passam sozinhos</b> (na vez do personagem, com a ação livre no turno):</div>
      ${REGRAS.map(([k, t, d]) => `<label class="jog-regra"><input type="checkbox" data-jogregra="${k}"${J.regras[k] ? ' checked' : ''}${dono ? '' : ' disabled'}><span><b>${t}</b>${d ? ` <span class="muted">· ${d}</span>` : ''}</span></label>`).join('')}
      <div class="small muted">Sempre esperam você: magia com espaço de magia, magia de área, item, alcance longo, pedido fora da vez, reação, ataque de criatura do jogador, Agarrar, Empurrar, Esconder e o que gastar recurso limitado. Sem o mapa, o QG não mede a distância, e o ataque espera você.</div>
      <div class="jog-ap"><div class="small">${apTxt}</div>${apBt}
        <div class="small muted">Só um aparelho aprova sozinho, para nunca rolar duas vezes. Com ele fechado, com a tela apagada ou com o QG em segundo plano no celular, os pedidos esperam como hoje; quando ele volta, aprova os que ainda são da vez atual. Na caixa "Jogadas aprovadas" dá para desfazer o último aprovado sozinho de cada personagem enquanto a vez dele não passar.</div></div></div>`;
  }
  return `<div class="panel lote-modo jog-modo"><div><b>Aprovação das jogadas</b><div class="small muted">${desc}</div></div>${bts}${pers}</div>`;
}

/* ---------- eventos ---------- */
document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-jog]'); if (!t || t.disabled) return;
  const a = t.dataset.jog, id = t.dataset.id, meu = id && todos().find(p => p.id === id);
  if (a === 'alvo') tocar(t.dataset.tid, passoToque());
  else if (a === 'mais' || a === 'menos') tocar(t.dataset.tid, a === 'mais' ? 1 : -1);
  else if (a === 'forma'){ if (J.q){ J.q.forma = t.dataset.k; const P = plano(J.q), C = P && cenaP(P); if (C) C.L.forEach(x => { if (J.q.sel[x.tid] && avalia(P, x, false).nao) delete J.q.sel[x.tid]; }); M.render(); } }
  else if (a === 'fechar'){ J.q = null; M.render(); }
  else if (a === 'enviar' || a === 'sem') enviar(a === 'sem');
  else if (a === 'cancelar' || a === 'visto'){ if (meu && meu.by === M.myId() && (a === 'visto' || meu.status === 'pendente')) gravar(meu.by, id, {...meu, status:a === 'visto' ? 'visto' : 'cancelado'}).then(() => M.render()).catch(e => M.toast('Não foi possível salvar (' + (e && e.code || 'erro') + ').')); }
  else if (a === 'aprovar') aprovar(id);
  else if (a === 'recusar') recusar(id);
  else if (a === 'rec' || a === 'rec-x'){ if (meu){ edDe(meu).rec = a === 'rec'; M.render(); const i = document.getElementById('jog-mt-' + id); if (i) i.focus(); } }
  else if (a === 'limpar'){ J.res = []; M.render(); }
  else if (a === 'ligar') ligar(!!t.dataset.v);
  else if (a === 'modo'){ if (MODOS[t.dataset.v]) salvarCfg({modo:t.dataset.v}); }
  else if (a === 'aparelho') marcarAparelho(!!t.dataset.v);
  else if (a === 'desfazer') desfazer(id);
  else if (a === 'visto-desf'){ if (meu && meu.by === M.myId() && meu.status === 'desfeito') gravar(meu.by, id, {...meu, desVisto:true}).then(() => M.render()).catch(e => M.toast('Não foi possível salvar (' + (e && e.code || 'erro') + ').')); }
});
document.addEventListener('change', ev => {
  const d = ev.target.dataset || {}, de = id => todos().find(p => p.id === id);
  if ('jogm' in d && J.q){ J.q.modo = ev.target.value; M.render(); }
  else if ('jogslot' in d && J.q){ J.q.slot = ev.target.value; M.render(); }
  else if ('jogtipo' in d && J.q){ J.q.tipoDano = ev.target.value; M.render(); }
  else if ('jogmun' in d && J.q){ J.q.mun = ev.target.value; const P = plano(J.q); if (P && P.a) M.munGuardar(P.c, P.a, J.q.mun); M.render(); }
  else if (d.jogal && de(d.jogal)){ edDe(de(d.jogal)).alvos[+d.i] = ev.target.value; M.render(); }
  else if (d.jogmo && de(d.jogmo)) edDe(de(d.jogmo)).modo = ev.target.value;
  else if (d.jogregra && REGRAS0[d.jogregra] !== undefined && M.dono()) salvarCfg({regras:{...J.regras, [d.jogregra]:!!ev.target.checked}});
});
document.addEventListener('input', ev => { const id = ev.target.dataset && ev.target.dataset.jogmt, p = id && todos().find(x => x.id === id); if (p) edDe(p).motivo = ev.target.value; });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && (J.q || J.menu)){ J.q = null; J.menu = null; M.render(); } });
(function(){
  const c = document.createElement('style');
  c.textContent = `.jog-p{position:fixed;right:18px;bottom:18px;z-index:7;width:min(380px,calc(100vw - 24px));max-height:70vh;display:flex;flex-direction:column;gap:8px;padding:12px;background:var(--panel);border:1px solid var(--gold);border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,.6)}
.jog-lista{list-style:none;margin:0;padding:0;overflow:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:4px;min-height:60px}
.jog-a{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.jog-t{flex:1;display:flex;justify-content:space-between;gap:8px;align-items:center;min-height:40px;padding:6px 10px;font:inherit;text-align:left;color:inherit;background:none;border:1px solid var(--line);border-radius:8px;cursor:pointer}
.jog-a.on .jog-t{border-color:var(--gold);background:rgba(224,181,85,.16)}.jog-a.fora .jog-t{opacity:.55}.jog-l{flex-basis:100%;color:var(--orange)}
.jog-m{display:flex;flex-direction:column;gap:8px;margin-bottom:10px}.jog-m .cmb-alerta{margin:0}.jog-ct{flex:1;min-width:220px}.jog-r{margin:0}
.jog-modo{display:flex;flex-direction:column;gap:8px}.jog-pers{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border:1px dashed var(--line2);border-radius:8px}
.jog-regra{display:flex;gap:8px;align-items:flex-start;cursor:pointer}.jog-regra input{width:auto;margin:3px 0 0}.jog-ap{display:flex;flex-direction:column;gap:6px;align-items:flex-start;margin-top:4px}
.jog-desf{display:flex;flex-direction:column;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid var(--line)}
@media (max-width:720px){.jog-p{left:8px;right:8px;width:auto;bottom:calc(64px + env(safe-area-inset-bottom,0px));max-height:calc(58vh - 72px);padding:10px}}`;
  document.head.appendChild(c);
})();

return {chaveReac:c => chaveReac(c), pedirSozinho, start, usa, iniciar, painel, toque, menuAberto:() => !!J.menu, acoes:AC, marcas, alertas, doMestre, mostra, opcao, alcTxt, alcArma, alcMagia, alcItem, aprovar, recusar, ligada:() => J.ligada, escolhendo:() => !!J.q,
  modo:() => J.modo, autoLigado,
  teste:{J, plano, cena, avalia, pendentes, enviar, tocar, abrirMenu, escolher, minhaVez, vivo, autoOk, desfazer, desfazeis, podeDesfazer, meuAparelho, salvarCfg, cfgDe,
    ligar:v => { lerDemo(); mem.cfg = {...(mem.cfg || {}), aprovar:!!v, modo:v ? 'tudo' : 'nada'}; mem.ligada = !!v; guardarDemo(); }}};
};
