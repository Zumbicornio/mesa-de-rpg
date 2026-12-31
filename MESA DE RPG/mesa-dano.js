/* ================= DANO EM COMBATE (só o mestre) =================
   1. Ataque dos jogadores: no histórico de rolagens, "🎯 Aplicar dano" abre a lista dos monstros com token na masmorra:
      CA e acerto (o total do ataque contra a CA da ficha), PV, e resistência / imunidade / vulnerabilidade lidas da ficha
      do monstro, com o dano já ajustado (o mestre pode mudar o número antes). Aplicar desconta o PV do token.
   2. Efeito em área (na barra do combate): resistência, CD, dano e tipo, metade ou nada no sucesso. Alvos: personagens
      do combate e monstros com token. Os jogadores rolam pelo pedido (ou o mestre rola por eles); os monstros o mestre
      rola aqui (rolagem oculta). Cada linha mostra o dano sugerido; "Aplicar em todos" aplica de uma vez.
   3. Ataque dos monstros: na ficha do monstro (só o mestre), cada ação com "Acerto:" ganha 🎲. A Mesa rola o d20 com o bônus
      e o dano de cada parte (crítico dobra os dados), põe no histórico e abre a lista dos personagens com CA, acerto e
      resistência (do texto dos traços); aplicar desconta o PV do personagem.
   Nada novo no banco: o PV dos monstros já mora nos tokens (tokens/<masmorra>) e o dos personagens no estado.
   O que já foi aplicado fica lembrado nesta aba (sessionStorage), para não aplicar duas vezes.
   M = {h, sg, mestre, ctxMid(), pjsAlvo(mid), d20(o), registrar(r), rolLinha(r), render, toast, monstro(en), tok(), combateMid(), sessaoMid(), pjsCombate(mid), rolagem(id),
        mudarPv(id, n), teste(id, chave, op), pedir(mid, p), respostas(mid, id), rolarMon(mid, nome, ab, bonus, cd),
        rollExpr(expr), pjResist(id), som(mid, acertou, visto), evento(o), AB_NOME, DANO_TIPOS} */
window.MESA_DANO = function(M){
'use strict';
const h = M.h;
const SS = 'mesa-dano-feito';
const lerFeito = () => { try { return JSON.parse(sessionStorage.getItem(SS) || '{}') || {}; } catch { return {}; } };
const D = {aberto:'', val:{}, feito:lerFeito(), area:{}, ultMon:{}, mk:{}, partes:{}}; /* partes = dados de dano de cada ataque de monstro rolado aqui */
const guardarFeito = () => { try { sessionStorage.setItem(SS, JSON.stringify(D.feito)); } catch {} };
const AB = ['FOR','DES','CON','INT','SAB','CAR'];

/* ---------- tipos de dano e defesas ---------- */
const sem = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const SIN = {contundente:'concussao', venenoso:'veneno', energetico:'energia', igneo:'fogo', gelido:'frio'};
const TIPOS_N = M.DANO_TIPOS.map(sem);
const tipoN = t => { const s = sem(t); return SIN[s] || (TIPOS_N.includes(s) ? s : ''); };
const nomeTipo = n => M.DANO_TIPOS[TIPOS_N.indexOf(n)] || n;
const SEM_DEF = {res:[], imu:[], vul:[]};
function fichaMon(en){
  let f = null; try { f = en ? M.monstro(en) : null; } catch { f = null; }
  const def = {res:[], imu:[], vul:[]};
  ((f && f.info) || []).forEach(([rot, val]) => {
    const k = /^Resist/i.test(rot) ? 'res' : /^Imun/i.test(rot) ? 'imu' : /^Vulner/i.test(rot) ? 'vul' : ''; if (!k) return;
    String(val || '').split(';')[0].split(/,|\se\s|\sou\s/).forEach(w => { const t = tipoN(w.trim().split(/\s+/)[0]); if (t && !def[k].includes(t)) def[k].push(t); });
  });
  const ca = f && f.ca != null ? parseInt(f.ca, 10) : NaN;
  return {f, def, ca:Number.isFinite(ca) ? ca : null};
}
/* bônus de resistência do monstro: o da linha "Salvaguardas" (Des +3) ou o modificador do atributo */
function salvaMon(f, ab){
  if (!f) return 0;
  const sv = (f.info || []).find(x => x[0] === 'Salvaguardas');
  if (sv) for (const m of String(sv[1]).matchAll(/(For|Des|Con|Int|Sab|Car)\s*([+\-−]\s*\d+)/gi))
    if (m[1].toUpperCase() === ab) return parseInt(m[2].replace('−', '-').replace(/\s/g, ''), 10);
  const a = f.atr; return a ? Math.floor((a[AB.indexOf(ab)] - 10) / 2) : 0;
}
/* k = '', 'res', 'imu' ou 'vul' (o que vale para este tipo de dano) */
function defDe(tipo, def){
  const t = tipoN(tipo); if (!t) return '';
  if (def.imu.includes(t)) return 'imu';
  const r = def.res.includes(t), v = def.vul.includes(t);
  return r && !v ? 'res' : v && !r ? 'vul' : '';
}
const ajusta = (n, k) => k === 'imu' ? 0 : k === 'res' ? Math.floor(n / 2) : k === 'vul' ? n * 2 : n;
const notaDef = (k, tipo) => k === 'imu' ? 'imune a ' + nomeTipo(tipoN(tipo)) : k === 'res' ? 'resistente a ' + nomeTipo(tipoN(tipo)) + ': metade' : k === 'vul' ? 'vulnerável a ' + nomeTipo(tipoN(tipo)) + ': dobro' : '';
const defPj = id => { let l = []; try { l = M.pjResist(id) || []; } catch {} return {res:l.map(tipoN).filter(Boolean), imu:[], vul:[]}; };

/* ---------- alvos ---------- */
const midDe = r => (r && r.mid) || M.ctxMid() || M.combateMid() || M.sessaoMid() || '';
function monsDe(mid){
  let L = []; try { L = mid ? M.tok().monstrosPv(mid) : []; } catch { L = []; }
  return L.sort((a, b) => (+a.caido) - (+b.caido) || (a.andar - b.andar) || a.nome.localeCompare(b.nome, 'pt', {numeric:true}));
}

/* monstros da fila do combate primeiro (pelo token ou pelo nome, como a fila faz); os outros do mapa ficam à parte.
   Sem monstros na fila (ou nenhum token casa), todos valem, como antes. */
function separaFila(mid, L){
  let F = []; try { F = M.monsCombate ? M.monsCombate(mid) || [] : []; } catch { F = []; }
  if (!F.length) return {fila:L, outros:[]};
  /* ligado ao token (tok) ou aos tokens do grupo (toks); pelo nome só quem não tem ligação, e só os tokens da sala onde ele começou (m.sala) */
  const toks = new Set(F.flatMap(m => m.tok ? [m.tok] : Array.isArray(m.toks) ? m.toks : [])), nomes = F.filter(m => !m.tok && !Array.isArray(m.toks)).map(m => ({n:sem(m.nome), sala:m.sala, andar:m.andar || 0}));
  const naFila = t => toks.has(t.id) || nomes.some(o => { const x = sem(t.nome); return (x === o.n || x.startsWith(o.n + ' ')) && (o.sala == null || (t.sala === o.sala && (t.andar || 0) === o.andar)); });
  const fila = L.filter(naFila);
  return fila.length ? {fila, outros:L.filter(t => !naFila(t))} : {fila:L, outros:[]};
}

/* ---------- 1. ataque dos jogadores (e, na parte 3, dos monstros) ---------- */
/* dano contra um alvo: cada parte com o seu tipo; se o mestre mudou o número, vale um só valor com o tipo principal */
function partesDe(r){ const v = D.val[r.id]; return v != null && v !== r.danoN ? [{n:v, tipo:r.danoTipo || ''}] : (r.danoPartes && r.danoPartes.length ? r.danoPartes : [{n:r.danoN, tipo:r.danoTipo || ''}]); }
/* Bruxaria e Marca do Caçador (mesa-reacoes.js): no 🎯 sem pedido, o monstro marcado por quem atacou leva +1d6 (2d6 no crítico).
   O dado é rolado uma vez por ataque e monstro (D.mk) e entra como parte a mais, com as resistências. Com pedido, já veio na rolagem (r.marca). */
function comMarca(r, t){
  if (!M.marcaDe || !t || r.marca || r.semAtaque || r.mon || !r.charId) return r;
  const mk = M.marcaDe(r.charId, 'mon:' + t.id); if (!mk) return r;
  const k = r.id + '|' + t.id; if (!D.mk[k]){ const F = M.rollExpr(r.nat >= (r.critMin || 20) ? '2d6' : '1d6'); D.mk[k] = {n:F.total, dados:F.dados}; }
  const x = D.mk[k], ps = partesDe(r);
  return {...r, id:r.id + '|mk', danoPartes:[...ps, {n:x.n, tipo:mk.tipo}], danoN:ps.reduce((s, p) => s + (+p.n || 0), 0) + x.n, mkTxt:`${mk.ico} ${mk.rot} +${x.n} ${mk.tipo} [${x.dados.join(', ')}]`};
}
/* Golpe Divino (mesa-golpe.js): o 🎯 do ataque soma o Golpe Divino do paladino (+1d8 se a ficha do monstro for Corruptor ou Morto-vivo),
   enquanto ele não foi aplicado à parte; no próprio registro do Golpe Divino (aplicado depois do ataque), só o +1d8 conforme o alvo */
const tipoMon = en => { const f = fichaMon(en).f; return (f && f.tipo) || ''; };
function comGolpe(r, t){
  const G = M.golpe ? M.golpe() : null; if (!G || !t || r.mon) return r;
  const ps = partesDe(r), soma = L => L.reduce((s, p) => s + (+p.n || 0), 0);
  if (r.golpe){ const m = G.mais(r, tipoMon(t.en)); return m ? {...r, danoPartes:[...ps, {n:m, tipo:'radiante'}], danoN:soma(ps) + m, gTxt:'+' + m + ' radiante (+1d8 contra Corruptor ou Morto-vivo)'} : r; }
  const x = G.parte(r.id, tipoMon(t.en)); if (!x || D.feito[x.s.id]) return r;
  return {...r, danoPartes:[...ps, {n:x.n, tipo:'radiante'}], danoN:soma(ps) + x.n, gTxt:x.txt, gId:x.s.id};
}
function danoContra(r, def){ const ps = partesDe(r); return {n:ps.reduce((s, p) => s + ajusta(Math.max(0, +p.n || 0), defDe(p.tipo, def)), 0),
  notas:ps.map(p => notaDef(defDe(p.tipo, def), p.tipo)).filter(Boolean)}; }
/* jogada com alvo escolhido (mesa-jogada.js): o botão já aplica nele, com resistência e imunidade contadas */
function alvoDe(r){
  const mid = midDe(r), tid = String(r.alvo.tid || ''), id = tid.slice(tid.indexOf(':') + 1);
  if (tid.startsWith('cv:')){ const v = crias(mid, tid)[0]; if (!v) return null; const dc = danoContra(r, fichaMon(v.en).def); return {id:tid, mid, nome:v.nome, n:dc.n, notas:dc.notas}; } /* criatura de um jogador (mesa-criaturas.js) */
  const x = tid.startsWith('pj:') ? (M.pjsAlvo(mid) || []).find(c => c.id === id) : tid.startsWith('mon:') ? monsDe(mid).find(t => t.id === id) : null; if (!x) return null;
  const rx = tid.startsWith('mon:') ? comGolpe(r, x) : r, dc = danoContra(rx, tid.startsWith('pj:') ? defPj(id) : fichaMon(x.en).def); return {id, mid, nome:x.nome, n:dc.n, notas:[...(rx.gTxt ? [rx.gTxt] : []), ...dc.notas]};
}
/* criaturas dos jogadores (familiar, montaria, convocação) dos personagens do combate; com tid, só ela */
function crias(mid, tid){ try { const L = M.crias ? M.crias(mid) || [] : []; if (!tid) return L; const v = L.find(x => x.tid === tid) || M.criaDe(tid); return v ? [v] : []; } catch (e){ console.warn('criaturas', e); return []; } }
const defAttr = def => h(JSON.stringify(def));
/* jogada aprovada sozinha desfeita pelo mestre (mesa-jogada.js): devolve os PV do dano aplicado NESTE aparelho (o feito fica na aba).
   {devolvidos:[{nome, n}], tinha} — tinha = este aparelho aplicou algo (ou marcou "errou") nesta rolagem */
function desfazer(rid){
  const f = D.feito[rid] || [], out = [];
  f.forEach(x => { if (x.tid && x.mid && x.n > 0){ const res = M.tok() && M.tok().devolverPv ? M.tok().devolverPv(x.mid, x.tid, x.n) : null; if (res) out.push({nome:res.nome, n:x.n}); } });
  const tinha = !!D.feito[rid]; delete D.feito[rid]; guardarFeito(); if (D.aberto === rid) D.aberto = '';
  return {devolvidos:out, tinha};
}
function botao(r){
  if (r.desfeita) return ''; /* jogada desfeita pelo mestre: não se aplica mais */
  if (M.mestre() && r.area) return D.feito[r.id] ? ' <span class="dn-feito small">✓ aberto no efeito em área</span>'
    : ` <button class="btn sm" data-dn="area-de" data-id="${h(r.id)}">💥 Abrir como efeito em área</button>`;
  if (!M.mestre() || r.tipo !== 'ataque' || !(r.danoN > 0)) return '';
  /* Golpe Divino de um ataque cujo dano ainda não foi aplicado: entra no 🎯 do ataque */
  if (r.golpe && !D.feito[r.id] && M.rolagem(r.golpe) && !D.feito[r.golpe]) return ' <span class="small muted">↳ entra no 🎯 do ataque</span>';
  const f = D.feito[r.id], a = !f && r.alvo && alvoDe(r);
  if (a) return ` <button class="btn sm pri" data-dn="aplicar" data-id="${h(r.id)}" data-t="${h(a.id)}" data-mid="${h(a.mid)}">🎯 Aplicar −${a.n} em ${h(a.nome)}</button>${a.notas.length ? ` <span class="small" style="color:var(--orange)">${h(a.notas.join('; '))}</span>` : ''} <button class="btn sm" data-dn="abrir" data-id="${h(r.id)}">Outro alvo ou valor</button>${r.semAtaque || r.acertou === false ? '' : ` <button class="btn sm" data-dn="errou" data-id="${h(r.id)}" title="O ataque acabou errando (ex.: magia Escudo)">❌ Errou</button>`}`;
  return f ? ` <span class="dn-feito small">✓ ${f.map(x => x.errou ? 'errou' : x.somado ? 'somado ao ataque em ' + h(x.nome) : '−' + x.n + ' em ' + h(x.nome)).join(', ')}</span>${f.some(x => x.somado) ? '' : ` <button class="btn sm" data-dn="abrir" data-id="${h(r.id)}" title="Aplicar em outro alvo">+ alvo</button>`}`
    : ` <button class="btn sm" data-dn="abrir" data-id="${h(r.id)}">🎯 Aplicar dano</button>${r.semAtaque || r.nat === 20 ? '' : ` <button class="btn sm" data-dn="errou" data-id="${h(r.id)}" title="O ataque errou: sai da lista e a mesa ouve o som de erro">❌ Errou</button>`}`;
}
function painel(r){
  if (!M.mestre() || D.aberto !== r.id) return '';
  const mid = midDe(r), base = D.val[r.id] != null ? D.val[r.id] : r.danoN, tipo = r.danoTipo || '';
  if (r.mon) return painelMon(r, mid, base, tipo);
  const L = monsDe(mid);
  const topo = `<div class="row" style="gap:6px;align-items:center;flex-wrap:wrap"><b class="small">Dano de ${h(r.nome)}</b>
    <input type="number" min="0" data-dn-val="${h(r.id)}" value="${+base || 0}" style="width:72px" aria-label="Dano a aplicar">
    <span class="small muted">${h((r.danoPartes || []).length > 1 ? r.danoPartes.map(p => p.n + ' ' + p.tipo).join(' + ') : tipo)}${r.nat >= (r.critMin || 20) ? ' · crítico' : ''}${r.semAtaque ? ' · acerta sempre' : ' · ataque ' + r.total}</span><button class="btn sm" data-dn="fechar">Fechar</button></div>`;
  if (!L.length) return `<div class="dn-painel">${topo}<p class="small muted" style="margin:6px 0 0">${mid ? 'Nenhum monstro com token nesta masmorra. Ponha os monstros no mapa (botão dos tokens no encontro) para descontar o PV por aqui.' : 'Abra a masmorra do combate para aplicar o dano.'}</p></div>`;
  const {fila, outros} = separaFila(mid, L);
  /* cobertura do monstro contra quem rolou (mapa aberto, mesa-tokens.js): +2 ou +5 na CA */
  const cobDe = t => { if (r.semAtaque || !r.charId) return null; try { const T = M.tok(), x = T && T.cobertura ? T.cobertura(mid, r.charId, 'mon:' + t.id) : null; return x && x.n ? x : null; } catch { return null; } };
  const linha = t => {
    const cb = cobDe(t), {def, ca:ca0} = fichaMon(t.en), ca = ca0 != null && cb ? ca0 + cb.n : ca0;
    const acerta = r.semAtaque ? true : r.nat === 20 ? true : r.nat === 1 ? false : ca != null ? r.total >= ca : null, rm = comMarca(comGolpe(r, t), t), dc = danoContra(rm, def);
    return `<div class="dn-alvo${t.caido ? ' caido' : ''}${acerta === false ? ' erra' : ''}">
      <span class="dn-nome"><b>${h(t.nome)}</b>${t.vis ? '' : ' <span class="muted small">(escondido)</span>'} <span class="muted small">· CA ${ca != null ? ca : '?'}${cb ? ` <span class="dn-cob" title="${h((cb.n === 5 ? 'Cobertura de três quartos' : 'Meia cobertura') + (cb.por && cb.por !== 'parede' ? ': ' + cb.por + ' no caminho' : ': parede no caminho'))}">(${ca0} +${cb.n} ${cb.n === 5 ? 'três quartos' : 'meia cobertura'})</span>` : ''} · PV ${t.pv}/${t.max}${t.caido ? ' · caído' : ''}</span></span>
      <span class="small">${acerta == null ? '' : acerta ? '<span class="n20">acerta</span>' : '<span class="n1">erra</span>'}${rm.gTxt ? ` · ${h(rm.gTxt)}` : ''}${rm.mkTxt ? ` · ${h(rm.mkTxt)}` : ''}${dc.notas.length ? ` · <span style="color:var(--orange)">${h(dc.notas.join('; '))}</span>` : ''}</span>
      <button class="btn sm${acerta === false || t.caido ? '' : ' pri'}" data-dn="aplicar" data-id="${h(r.id)}" data-t="${h(t.id)}" data-mid="${h(mid)}" data-tipo="${h(tipo)}" data-def="${defAttr(def)}">Aplicar −${dc.n}</button></div>`;
  };
  const resto = outros.length ? `<details class="dn-outros"><summary class="small muted">Outros monstros do mapa, fora do combate (${outros.length})</summary>${outros.map(linha).join('')}</details>` : '';
  return `<div class="dn-painel">${topo}${fila.map(linha).join('')}${resto}</div>`;
}
/* ataque de monstro: os alvos são os personagens (do combate; sem combate, os ativos) */
function painelMon(r, mid, base, tipo){
  const L = M.pjsAlvo(mid) || [];
  const topo = `<div class="row" style="gap:6px;align-items:center;flex-wrap:wrap"><b class="small">Dano de ${h(r.nome)}</b>
    <input type="number" min="0" data-dn-val="${h(r.id)}" value="${+base || 0}" style="width:72px" aria-label="Dano a aplicar">
    <span class="small muted">${h((r.danoPartes || []).map(p => p.n + ' ' + p.tipo).join(' + ') || tipo)}${r.nat >= (r.critMin || 20) ? ' · crítico' : ''}${r.semAtaque ? ' · acerta sempre' : ' · ataque ' + r.total}</span><button class="btn sm" data-dn="fechar">Fechar</button></div>`;
  if (!L.length && !crias(mid).length) return `<div class="dn-painel">${topo}<p class="small muted" style="margin:6px 0 0">Nenhum personagem ativo para receber o dano.</p></div>`;
  const linhas = L.map(c => {
    const def = defPj(c.id), acerta = r.nat === 20 ? true : r.nat === 1 ? false : r.total >= c.ca, dc = danoContra(r, def), cr = c.pv <= 0 && acerta && critEm(r, c);
    return `<div class="dn-alvo${c.pv <= 0 ? ' caido' : ''}${acerta ? '' : ' erra'}">
      <span class="dn-nome"><b>${h(c.nome)}</b> <span class="muted small">· CA ${c.ca} · PV ${c.pv}/${c.max}${c.pv <= 0 ? ' · caído' : ''}</span></span>
      <span class="small">${acerta ? '<span class="n20">acerta</span>' : '<span class="n1">erra</span>'}${cr ? ` · <span class="n1" title="${h(r.nat === 20 ? 'Acerto crítico a 0 PV: duas falhas nos testes contra a morte' : 'Inconsciente: ataque corpo a corpo a 1,5 m que acerta é crítico (duas falhas)')}">💀 crítico: 2 falhas</span>` : ''}${dc.notas.length ? ` · <span style="color:var(--orange)">${h(dc.notas.join('; '))}</span>` : ''}</span>
      <button class="btn sm${acerta ? ' pri' : ''}" data-dn="aplicar" data-id="${h(r.id)}" data-t="${h(c.id)}" data-mid="${h(mid)}" data-tipo="${h(tipo)}" data-def="${defAttr(def)}">Aplicar −${dc.n}</button>${c.imprud && podeVant(r) ? `<div class="small dn-imp">💢 ${h(c.nome)} usou Ataque Imprudente: este ataque tem vantagem${r.modo === 'desv' ? ', que anula a desvantagem' : ''}. <button type="button" class="btn sm" data-dn="vant" data-id="${h(r.id)}">${r.modo === 'desv' ? 'Usar o primeiro d20' : 'Rolar o segundo d20'}</button></div>` : ''}${M.escudoLinha ? M.escudoLinha(r, c, mid, dc.n) : ''}</div>`;
  }).join('');
  const linCria = crias(mid).map(v => { const def = fichaMon(v.en).def, acerta = r.semAtaque || r.nat === 20 ? true : r.nat === 1 ? false : v.ca != null ? r.total >= v.ca : null, dc = danoContra(r, def);
    return `<div class="dn-alvo${v.caido ? ' caido' : ''}${acerta === false ? ' erra' : ''}"><span class="dn-nome"><b>✦ ${h(v.nome)}</b> <span class="muted small">de ${h(v.donoNome)} · CA ${v.ca != null ? v.ca : '?'} · PV ${v.pv}/${v.max}${v.caido ? ' · caída' : ''}</span></span>
      <span class="small">${acerta == null ? '' : acerta ? '<span class="n20">acerta</span>' : '<span class="n1">erra</span>'}${dc.notas.length ? ` · <span style="color:var(--orange)">${h(dc.notas.join('; '))}</span>` : ''}</span>
      <button class="btn sm${acerta === false || v.caido ? '' : ' pri'}" data-dn="aplicar" data-id="${h(r.id)}" data-t="${h(v.tid)}" data-mid="${h(mid)}" data-tipo="${h(tipo)}" data-def="${defAttr(def)}">Aplicar −${dc.n}</button></div>`; }).join('');
  return `<div class="dn-painel">${topo}${linhas}${linCria ? `<div class="small muted" style="margin-top:4px">Criaturas dos jogadores</div>${linCria}` : ''}</div>`;
}
/* ataque contra quem usou Ataque Imprudente (mesa-furia.js): rola o segundo d20 e fica com o maior (com desvantagem, as duas se anulam: vale o primeiro).
   Virou 20 natural: rola de novo os dados de dano e soma (o crítico dobra os dados). Uma vez por ataque, antes de aplicar */
const podeVant = r => !!r.mon && !r.semAtaque && r.nat != null && r.modo !== 'vant' && !r.vantImp && !D.feito[r.id];
function comVantagem(rid){
  const r = M.rolagem(rid); if (!r || !podeVant(r)) return;
  const anula = r.modo === 'desv', d2 = anula ? null : M.d20({nome:r.nome}).nat, dados = anula ? [r.dados[0]] : [r.dados[0], d2], nat = Math.max(...dados), minCrit = r.critMin || 20, eraCrit = r.nat >= minCrit;
  const p = {dados, nat, total:nat + (r.bonus || 0), modo:anula ? '' : 'vant', vantImp:true};
  if (nat >= minCrit && !eraCrit && D.partes[rid]){
    const mais = D.partes[rid].map(x => x.dado ? M.rollExpr(x.dado) : {total:0, dados:[]});
    p.danoPartes = r.danoPartes.map((x, i) => ({...x, n:x.n + mais[i].total})); p.danoN = p.danoPartes.reduce((s, x) => s + x.n, 0);
    p.extra = r.extra + ' + crítico ' + mais.map((x, i) => D.partes[rid][i].dado ? `${D.partes[rid][i].dado} [${x.dados.join(', ')}] = ${x.total} ${D.partes[rid][i].tipo}` : '').filter(Boolean).join(' + ') + ` (total ${p.danoN})`; D.val[rid] = undefined;
  }
  M.marcar(rid, p); const novo = M.rolagem(rid); if (novo) M.animar(novo); M.render();
}
/* acerto crítico no personagem (regras de 2024): 20 natural, ou alvo Inconsciente (a 0 PV) e ataque corpo a corpo de 1,5 m (r.cac15, lido do ataque).
   A 0 PV, crítico conta duas falhas nos testes contra a morte */
const critEm = (r, c) => r.nat >= (r.critMin || 20) || (!!r.cac15 && (+c.pv || 0) <= 0);
/* acerto e erro têm som para a mesa toda. 20 e 1 natural já tocaram quando o dado apareceu: não repete */
const jaTocou = r => !!r.somJa || (!r.semAtaque && (r.nat === 20 || r.nat === 1));
function errou(rid){
  const r = M.rolagem(rid); if (!r || D.feito[rid]) return;
  D.feito[rid] = [{nome:'', n:0, errou:true}]; guardarFeito(); if (D.aberto === rid) D.aberto = '';
  if (!jaTocou(r)) M.som(midDe(r), false, !r.oculta);
  M.render();
}
/* efeito em área: um som só, quando todos os testes à vista dos jogadores saíram (acerto = alguém falhou na resistência) */
function somArea(mid){
  const R = areaDe(mid).res; if (!R || R.som) return;
  const L = Object.values(R.lin); if (L.some(x => x.espera)) return;
  R.som = true; const vis = L.filter(x => !x.mon || x.vis), U = vis.length ? vis : L;
  setTimeout(() => M.som(mid, U.some(x => !x.ok), vis.length > 0), 750); /* depois do som dos dados */
}
/* forca = aplicar sem perguntar das reações (o mestre já decidiu, ou ninguém reagiu); nForca = dano já reduzido por uma reação */
function aplicarAtaque(rid, tid, mid, forca, nForca){
  const r = M.rolagem(rid); if (!r) return;
  if (D.feito[rid]) D.feito[rid] = D.feito[rid].filter(x => !x.errou);
  if (String(tid).startsWith('cv:')){ const v = crias(mid, tid)[0]; if (!v) return; const n = danoContra(r, fichaMon(v.en).def).n, res = M.criaPv(tid, -n); if (!res) return;
    (D.feito[rid] ||= []).push({nome:v.nome, n}); guardarFeito(); D.aberto = '';
    M.evento({texto:`${r.nome || 'Um monstro'} acertou ${v.nome} (${v.donoNome}): ${n} de dano${r.danoTipo ? ' ' + r.danoTipo : ''}${res.pv <= 0 ? ' (caiu)' : ''}`, charId:v.cid, charNome:v.donoNome, dados:{mid, de:r.nome || '', alvo:v.nome, n, tipo:r.danoTipo || ''}});
    if (!jaTocou(r)) M.som(mid, true, !r.oculta);
    M.toast(`${v.nome}: −${n} PV (${res.pv}/${res.max})${res.pv <= 0 ? ' · caiu' : ''}.`); M.render(); return; }
  if (r.mon){ const c = (M.pjsAlvo(mid) || []).find(x => x.id === tid); if (!c) return;
    const n = nForca != null ? Math.max(0, Math.floor(+nForca) || 0) : danoContra(r, defPj(c.id)).n;
    /* reações que mudam o dano (mesa-reacoes.js: Escudo Arcano, Esquiva Sobrenatural, Desviar Ataques, Resistência da Pedra, Interceptação): o dano espera */
    if (!forca && M.escudoSegura && M.escudoSegura({rid, mid, c, total:r.total, nat:r.nat, n, de:r.nome || '', r})){ M.render(); return; }
    M.mudarPv(c.id, n, {crit:critEm(r, c)}); (D.feito[rid] ||= []).push({nome:c.nome, n}); guardarFeito(); D.aberto = '';
    M.evento({texto:`${r.nome || 'Um monstro'} acertou ${c.nome}: ${n} de dano${r.danoTipo ? ' ' + r.danoTipo : ''}`, charId:c.id, charNome:c.nome, dados:{mid, de:r.nome || '', n, tipo:r.danoTipo || ''}});
    if (!jaTocou(r)) M.som(mid, true, !r.oculta);
    if (r.nat !== 20 && M.animarDano) M.animarDano(r, c.nome, mid, !r.oculta); /* dados do dano em 3D: só agora se sabe que acertou */
    /* reação do personagem a dano (Repreensão Infernal, mesa-reacoes.js) */
    if (M.reacDano) try { M.reacDano({mid, charId:c.id, n, de:r.nome || '', en:r.mon, pvDepois:(+c.pv || 0) - n}); } catch (e){ console.warn('reação a dano', e); }
    M.toast(`${c.nome}: −${n} PV.`); M.render(); return; }
  const t = monsDe(mid).find(x => x.id === tid); if (!t) return;
  const rx = comMarca(comGolpe(r, t), t), n = danoContra(rx, fichaMon(t.en).def).n;
  const res = M.tok().danoMon(mid, tid, n); if (!res){ M.toast('Não foi possível aplicar o dano.'); return; }
  (D.feito[rid] ||= []).push({nome:t.nome, n, tid, mid}); if (rx.gId) D.feito[rx.gId] = [{nome:t.nome, n:0, somado:true}]; guardarFeito(); D.aberto = ''; /* tid e mid: para devolver os PV se a jogada for desfeita */
  M.evento({texto:`${r.nome || 'Alguém'} causou ${n} de dano${r.danoTipo ? ' ' + r.danoTipo : ''} em ${t.nome}${res.pv <= 0 ? ' (caiu)' : ''}`, segredo:!t.vis,
    charId:r.charId || '', charNome:r.nome || '', dados:{mid, alvo:t.nome, n, tipo:r.danoTipo || ''}});
  if (!jaTocou(r)) M.som(mid, true, !!t.vis && !r.oculta);
  M.toast(`${t.nome}: −${n} PV (${res.pv}/${res.max})${res.pv <= 0 ? ' · caiu' : ''}.`); M.render();
}

/* ---------- 3. ataque dos monstros (ficha do monstro) ---------- */
/* "Espada Curta. Jogada de Ataque Corpo a Corpo: +5, alcance 1,5 m. Acerto: 6 (1d6 + 3) de dano Perfurante [mais 7 (2d6) de dano Venenoso]."
   e o formato curto do mestre "Mordida. Corpo a corpo +5 (1,5 m). Acerto: 8 (1d10+3) Perfurante." → {nome, bonus, partes:[{fixo, dado, mod, tipo}]} */
const TIPO_RE = /^(cortante|perfurante|contundente|concuss|ácido|acido|elétrico|eletrico|fogo|ígneo|igneo|frio|gélido|gelido|necrótico|necrotico|psíquico|psiquico|radiante|trovejante|venenoso|veneno|energ|força)/i;
function lerAtaque(linha){
  const l = String(linha || '').replace(/−/g, '-');
  const i = l.indexOf('. '), nome = i > 0 && i < 70 ? l.slice(0, i) : 'Ataque';
  /* "Jogada de Ataque Corpo a Corpo: +5", "Corpo a corpo +5" e os do Homebrew: "Ataque Corpo a Corpo com Arma: +4 para atingir", "Ataque Mágico à Distância: +9" (28/12) */
  const b = /(?:Jogada de Ataque[^:]*:|\bAtaque (?:de |com )?(?:Arma |Magia |M[áa]gico |Corpo[ -]a[ -]Corpo|à Dist[âa]ncia)[^:.+]{0,50}:|corpo a corpo|à distância)\s*([+-]\s*\d+)/i.exec(l); if (!b) return null;
  const ac = l.search(/Acerto:/i); if (ac < 0) return null;
  const resto = l.slice(ac + 7), partes = [];
  const re = /(\d+)\s*(?:\(\s*(\d+d\d+)\s*(?:([+-])\s*(\d+))?\s*\))?\s*(?:de dano\s+)?(?:de\s+)?([A-Za-zÀ-ú]+)/g;
  let m; while ((m = re.exec(resto))){ if (!TIPO_RE.test(m[5])) continue;
    partes.push({fixo:+m[1], dado:m[2] || '', mod:m[3] ? (m[3] === '-' ? -1 : 1) * +m[4] : 0, tipo:m[5].toLowerCase()}); }
  /* corpo a corpo com alcance de 1,5 m (sem "à distância"): contra alvo Inconsciente, o acerto é crítico */
  const cab = l.slice(0, ac), cac15 = /corpo a corpo/i.test(cab) && /\b1,5\s*m\b/.test(cab) && !/à distância/i.test(cab);
  return partes.length ? {nome, bonus:parseInt(b[1].replace(/\s/g, ''), 10), partes, cac15} : null;
}
function comDano(r, a){
  const crit = r.nat === 20;
  const ps = a.partes.map(p => { if (!p.dado) return {n:p.fixo, tipo:p.tipo, txt:p.fixo + ''};
    const x = M.rollExpr(p.dado, crit), n = Math.max(0, x.total + p.mod);
    return {n, tipo:p.tipo, txt:`${p.dado}${crit ? ' ×2' : ''} [${x.dados.join(', ')}]${p.mod ? (p.mod > 0 ? '+' : '−') + Math.abs(p.mod) : ''} = ${n}`}; });
  r.danoPartes = ps.map(p => ({n:p.n, tipo:p.tipo})); r.danoN = ps.reduce((s, p) => s + p.n, 0); r.danoTipo = ps[0].tipo;
  r.extra = 'dano ' + ps.map(p => p.txt + ' ' + p.tipo).join(' + ') + (ps.length > 1 ? ' (total ' + r.danoN + ')' : '');
  return r;
}
function rolarAtaqueMon(en, nomeMon, linha){
  if (!M.mestre()) return null;
  const a = lerAtaque(linha); if (!a){ M.toast('Não consegui ler este ataque.'); return null; }
  const mid = midDe(null), r = M.d20({nome:nomeMon, rot:a.nome, tipo:'ataque', bonus:a.bonus});
  comDano(r, a); r.mon = en; if (a.cac15) r.cac15 = 1;
  if (mid) r.mid = mid;
  M.registrar(r); D.partes[r.id] = a.partes; D.ultMon[en] = r.id; D.aberto = r.id; D.val[r.id] = undefined; M.render();
  return r;
}
/* na ficha do monstro: o último ataque rolado dele, com a lista de alvos */
function monHtml(en){
  if (!M.mestre() || !D.ultMon[en]) return '';
  const r = M.rolagem(D.ultMon[en]); if (!r) return '';
  return `<div class="rol-lista dn-mon-res" aria-live="polite">${M.rolLinha(r)}</div>`;
}
const temAtaque = linha => !!lerAtaque(linha);
/* ação com teste de resistência ("Salvaguarda de Destreza: CD 12 ... Falha: 14 (4d6) de dano Ácido. Sucesso: Metade do dano." ou o formato curto
   "Destreza CD 13, 7d6 de dano de fogo, metade") → {nome, ab, cd, partes:[{expr, tipo}], metade}; sem dano (só condição) não vira botão */
const AB_PT = {forca:'FOR', destreza:'DES', constituicao:'CON', inteligencia:'INT', sabedoria:'SAB', carisma:'CAR'};
const ATR_RE = '(For[çc]a|Destreza|Constitui[çc][ãa]o|Intelig[êe]ncia|Sabedoria|Carisma)';
function lerResistencia(linha){
  const l = String(linha || '').replace(/−/g, '-'); if (lerAtaque(l)) return null;
  const m = new RegExp('Salvaguarda de ' + ATR_RE + ':?\\s*CD\\s*(\\d+)', 'i').exec(l) || new RegExp(ATR_RE + '[^.]{0,30}?CD\\s*(\\d+)', 'i').exec(l);
  if (!m) return null;
  const i = l.indexOf('. '), nome = i > 0 && i < 70 ? l.slice(0, i) : 'Efeito';
  const fa = l.search(/Falha:/i), su = l.search(/Sucesso:/i);
  const trecho = fa >= 0 ? l.slice(fa + 6, su > fa ? su : undefined) : l.slice(m.index + m[0].length);
  const partes = []; let x;
  const re = /(?<![\dd])(\d+)(?![\dd])\s*(?:\(\s*(\d+d\d+)\s*(?:([+-])\s*(\d+))?\s*\))?\s*(?:de dano\s+)?(?:de\s+)?([A-Za-zÀ-ú]+)/g;
  while ((x = re.exec(trecho))){ if (!TIPO_RE.test(x[5])) continue; partes.push({expr:x[2] ? x[2] + (x[3] ? (x[3] === '-' ? '-' : '+') + x[4] : '') : x[1], tipo:x[5].toLowerCase()}); }
  if (!partes.length){ const re2 = /(\d+d\d+(?:\s*[+-]\s*\d+)?)\s*(?:de\s+)?(?:dano\s+)?(?:de\s+)?([A-Za-zÀ-ú]+)/g;
    while ((x = re2.exec(trecho))){ if (TIPO_RE.test(x[2])) partes.push({expr:x[1].replace(/\s/g, ''), tipo:x[2].toLowerCase()}); } }
  if (!partes.length) return null;
  const metade = su >= 0 ? /^\s*(apenas\s+)?metade/i.test(l.slice(su + 8)) : /metade/i.test(l);
  const forma = window.MESA_AREAS ? MESA_AREAS.deTexto(l) : null; /* cone, linha, emanação... (mesa-areas.js) */
  return {nome, ab:AB_PT[sem(m[1])], cd:+m[2], partes:partes.map(p => ({expr:p.expr, tipo:nomeTipo(tipoN(p.tipo)) || p.tipo})), metade, forma};
}
const temResistencia = linha => !!lerResistencia(linha);
/* 💥 na ficha do monstro: preenche o efeito em área do combate; os personagens já vêm marcados (o mestre confere) */
function areaDeMon(en, nomeMon, linha){
  if (!M.mestre()) return false;
  const a = lerResistencia(linha); if (!a){ M.toast('Não consegui ler esta ação.'); return false; }
  const mid = midDe(null);
  if (!mid || !M.cmbAtivo(mid)){ M.toast('Comece o combate (rolar iniciativa) na masmorra para usar o efeito em área.'); return false; }
  const A = areaDe(mid);
  Object.assign(A, {ab:a.ab, cd:a.cd, tipo:a.partes[0].tipo, metade:a.metade, expr:a.partes.map(p => p.expr).join(' + '),
    partes:a.partes.length > 1 ? a.partes : null, fixo:null, de:nomeMon + ' · ' + a.nome, forma:a.forma || null, res:null, abrir:true});
  { const m = monsDe(mid).find(t => t.en === en && !t.caido); A.origem = m ? 'mon:' + m.id : ''; } fecharMapa(mid); /* a área sai deste monstro */
  alvosArea(mid).forEach(x => { A.sel[x.key] = !!(x.pj || x.cria); });
  M.toast(a.nome + ': preenchido no efeito em área do combate. Confira quem está na área e role.'); M.render(); return true;
}

/* ---------- 2. efeito em área ---------- */
const areaDe = mid => D.area[mid] ||= {ab:'DES', cd:13, expr:'8d6', tipo:'fogo', metade:true, sel:{}, pjModo:'pedir', res:null};
const EXPR = /^\s*(\d+d\d+)\s*(?:([+\-])\s*(\d+))?\s*$|^\s*(\d+)\s*$/i;
function rolarDano(expr){
  const m = EXPR.exec(expr || ''); if (!m) return null;
  if (m[4]) return {expr:m[4], total:+m[4], dados:[]};
  const x = M.rollExpr(m[1].toLowerCase()), mod = m[2] ? (m[2] === '-' ? -1 : 1) * +m[3] : 0;
  return {expr:m[1].toLowerCase() + (mod ? (mod > 0 ? '+' : '−') + Math.abs(mod) : ''), total:Math.max(0, x.total + mod), dados:x.dados};
}
function alvosArea(mid){
  const pjs = (M.pjsCombate(mid) || []).map(p => ({key:'pj:' + p.charId, id:p.charId, nome:p.nome, pj:true}));
  const {fila, outros} = separaFila(mid, monsDe(mid).filter(t => !t.caido));
  const mons = [...fila.map(t => ({key:'mon:' + t.id, id:t.id, nome:t.nome, en:t.en, vis:t.vis, mon:true})),
    ...outros.map(t => ({key:'mon:' + t.id, id:t.id, nome:t.nome, en:t.en, vis:t.vis, mon:true, outro:true}))];
  const cvs = crias(mid).filter(v => !v.caido).map(v => ({key:v.tid, id:v.tid, nome:v.nome, en:v.en, vis:true, cria:true, dono:v.donoNome}));
  return [...pjs, ...cvs, ...mons];
}
/* Evasão: resistência de Destreza com metade no sucesso. Personagem: M.evasao (mesa.html); monstro: o traço na ficha (Assassino), se não estiver
   Incapacitado. Vale o do momento da rolagem (fica na linha como ev) */
const evasMon = f => { if (!f) return false; const tx = String(f.texto || '').trim(), o = f.oficial, L = tx ? tx.split('\n') : o && Array.isArray(o.secoes) ? o.secoes.flatMap(([, ls]) => ls || []) : [];
  return L.some(l => /^\W*Evas(ão|ao|ion)\s*[.:]/i.test(l)); };
const evasDe = (A, x, mid) => A.ab !== 'DES' || !A.metade ? '' : x.pj ? (M.evasao ? M.evasao(x.id, mid) : '') : evasMon(fichaMon(x.en).f) && !(M.monIncapaz && M.monIncapaz(x.id)) ? 'Evasão' : '';
function rolarArea(mid){
  const A = areaDe(mid), L = alvosArea(mid).filter(x => A.sel[x.key]);
  if (!L.length){ M.toast('Marque quem está na área.'); return; }
  const cd = Math.floor(+A.cd || 0); if (cd < 1){ M.toast('Digite a CD.'); return; }
  let dn = null, partes = null;
  if (A.fixo) dn = A.fixo;
  else if (A.partes && A.partes.length){ const rs = A.partes.map(p => { const r = rolarDano(p.expr); return r && {...r, tipo:p.tipo}; });
    if (rs.every(Boolean)){ dn = {expr:rs.map(r => r.expr + ' ' + r.tipo).join(' + '), total:rs.reduce((s, r) => s + r.total, 0), dados:rs.flatMap(r => r.dados)}; partes = rs.map(r => ({n:r.total, tipo:r.tipo})); } }
  else dn = rolarDano(A.expr);
  if (!dn){ M.toast('Dano inválido: use algo como 8d6, 2d10+4 ou 12.'); return; }
  A.fixo = null;
  const rot = 'Resistência de ' + M.AB_NOME[A.ab], lin = {};
  L.filter(x => x.mon).forEach(x => { const {f, def} = fichaMon(x.en), r = M.rolarMon(mid, x.nome, A.ab, salvaMon(f, A.ab), cd);
    lin[x.key] = {nome:x.nome, mon:true, id:x.id, vis:x.vis, total:r.total, nat:r.nat, dados:r.dados, ok:r.ok, def, ev:evasDe(A, x, mid)}; });
  /* criatura de jogador: o mestre rola aqui, à vista de todos */
  L.filter(x => x.cria).forEach(x => { const {f, def} = fichaMon(x.en), r = M.rolarMon(mid, x.nome, A.ab, salvaMon(f, A.ab), cd, true);
    lin[x.key] = {nome:x.nome, cria:true, id:x.id, vis:true, total:r.total, nat:r.nat, dados:r.dados, ok:r.ok, def, ev:evasDe(A, x, mid)}; });
  const pjs = L.filter(x => x.pj); let pedido = '';
  if (pjs.length && A.pjModo === 'pedir') pedido = M.pedir(mid, {chave:'res:' + A.ab, rot, cd, alvos:pjs.map(x => x.id), local:'Efeito em área'});
  pjs.forEach(x => {
    const def = defPj(x.id), ev = evasDe(A, x, mid);
    if (A.pjModo === 'pedir'){ lin[x.key] = {nome:x.nome, pj:true, id:x.id, espera:true, def, ev}; return; }
    const r = M.teste(x.id, 'res:' + A.ab, {cd, local:'Efeito em área', quieto:true, mid});
    lin[x.key] = r ? {nome:x.nome, pj:true, id:x.id, total:r.total, nat:r.nat, dados:r.dados, ok:r.ok, def, ev} : {nome:x.nome, pj:true, id:x.id, espera:true, def, ev};
  });
  A.res = {dano:dn, partes, tipo:A.tipo, metade:A.metade, cd, ab:A.ab, pedido, lin, at:Date.now()}; A.depois = false;
  M.render();
}
/* respostas do pedido que chegaram depois */
function atualizar(mid){
  const A = areaDe(mid), R = A.res; if (!R || !R.pedido) return;
  const rs = M.respostas(mid, R.pedido) || [];
  Object.values(R.lin).forEach(x => { if (!x.espera) return; const r = rs.find(y => y.charId === x.id && y.dados);
    if (r){ x.espera = false; x.total = r.total; x.nat = r.nat; x.dados = r.dados; x.ok = r.ok; } });
}
function danoLinha(R, x){
  if (x.espera) return null;
  const def = x.def || SEM_DEF, base = n => x.ev ? (x.ok ? 0 : Math.floor(n / 2)) : x.ok ? (R.metade ? Math.floor(n / 2) : 0) : n;
  const evN = x.ev ? [x.ev + (x.ok ? ': sem dano' : ': metade')] : [];
  if (R.partes && R.partes.length){ let n = 0; const notas = [...evN];
    R.partes.forEach(p => { const k = defDe(p.tipo, def); if (k) notas.push(notaDef(k, p.tipo)); n += ajusta(base(p.n), k); });
    return {n, notas}; }
  const k = defDe(R.tipo, def);
  return {n:ajusta(base(R.dano.total), k), notas:k && !(x.ev && x.ok) ? [...evN, notaDef(k, R.tipo)] : evN};
}
function aplicarArea(mid, key){
  const A = areaDe(mid), R = A.res; if (!R) return;
  atualizar(mid);
  const lista = Object.entries(R.lin).filter(([k, x]) => (!key || k === key) && !x.aplicado && !x.espera);
  let feitos = 0;
  lista.forEach(([, x]) => {
    const d = danoLinha(R, x); if (!d) return;
    if (d.n > 0){
      if (x.pj) M.mudarPv(x.id, d.n);
      else if (x.cria){ const res = M.criaPv(x.id, -d.n); if (!res) return; x.pvDepois = res.pv; }
      else { const res = M.tok().danoMon(mid, x.id, d.n); if (!res) return; x.pvDepois = res.pv; }
      M.evento({texto:`Efeito em área: ${x.nome} sofreu ${d.n} de dano ${R.tipo}${x.ok ? ' (passou na resistência)' : x.ev ? ' (' + x.ev + ')' : ''}`, segredo:!!(x.mon && !x.vis),
        charId:x.pj ? x.id : '', charNome:x.pj ? x.nome : '', dados:{mid, alvo:x.nome, n:d.n, tipo:R.tipo, area:true}});
    }
    x.aplicado = true; x.n = d.n; feitos++;
  });
  if (feitos) M.toast(feitos === 1 ? 'Dano aplicado.' : 'Dano aplicado em ' + feitos + ' alvos.');
  M.render();
}
/* efeito de item de jogador (r.area): preenche o quadro do combate com o dano já rolado */
function abrirAreaDe(rid){
  const r = M.rolagem(rid); if (!r || !r.area) return;
  const mid = midDe(r);
  if (!mid || !M.cmbAtivo(mid)){ M.toast('Comece o combate (rolar iniciativa) na masmorra para usar o efeito em área.'); return; }
  const A = areaDe(mid), x = r.area;
  Object.assign(A, {ab:x.ab, cd:x.cd, tipo:x.tipo, metade:x.metade !== false, expr:x.dano.expr, fixo:{expr:x.dano.expr, total:x.dano.total, dados:x.dano.dados || []}, de:(r.nome || '') + ' · ' + (r.rot || ''),
    forma:window.MESA_AREAS ? MESA_AREAS.valida(x.forma) : null, origem:r.charId ? 'pj:' + r.charId : '', res:null, abrir:true});
  fecharMapa(mid);
  if (r.alvos && r.alvos.length){ A.sel = {}; r.alvos.forEach(k => { A.sel[k] = true; }); } /* alvos que o jogador marcou */
  /* o jogador pôs a área no mapa (Fase 4): a conta é refeita com os tokens do mestre, e os monstros escondidos dentro entram marcados */
  let conta = null;
  if (r.forma && AR() && A.forma){ const p = r.forma; ['x','y','ang'].forEach(k => { if (isFinite(+p[k])) A.forma[k] = +p[k]; }); if (p.de) A.forma.de = p.de;
    const tids = M.tok && M.tok() && M.tok().area && M.tok().area.quemEm({...A.forma, mid:p.mid || mid, andar:+p.andar || 0});
    if (tids){ const keys = new Set(alvosArea(mid).map(k => k.key)); A.sel = {}; tids.filter(k => keys.has(k)).forEach(k => { A.sel[k] = true; }); conta = Object.keys(A.sel).length; } }
  D.feito[rid] = [{nome:'efeito em área', n:x.dano.total}]; guardarFeito();
  M.toast(conta != null ? 'Efeito em área preenchido com a área que ' + (r.nome || 'o jogador') + ' pôs no mapa: ' + (conta === 1 ? '1 criatura marcada' : conta + ' criaturas marcadas') + '. Confira e role as resistências.'
    : 'Efeito em área preenchido na barra do combate: ' + (r.alvos && r.alvos.length ? 'confira' : 'marque') + ' quem está na área e role as resistências.'); M.render();
}
/* área de concentração (Fase 6): uma criatura entrou ou começou o turno nela. Abre o Efeito em área com a regra da magia,
   o dano ainda por rolar e só essa criatura marcada */
function areaFixa(mid, id, tid){
  const T = M.tok && M.tok(), a = T && T.area ? T.area.fixas(mid)[id] : null;
  if (!a || !a.res){ M.toast('Essa área não está mais no mapa.'); return; }
  if (!M.cmbAtivo(mid)){ M.toast('Comece o combate (rolar iniciativa) na masmorra para usar o efeito em área.'); return; }
  const A = areaDe(mid), fo = AR() ? AR().valida(a.forma) : null, p = a.forma;
  if (fo){ ['x','y','ang'].forEach(k => { if (isFinite(+p[k])) fo[k] = +p[k]; }); if (p.de) fo.de = p.de; }
  Object.assign(A, {ab:a.res.ab, cd:a.res.cd, tipo:a.res.tipo, metade:a.res.metade, expr:a.res.expr, fixo:null, partes:null, de:(a.quem ? a.quem + ' · ' : '') + a.nome,
    forma:fo, origem:p.de || '', res:null, depois:false, abrir:true, sel:{[tid]:true}});
  fecharMapa(mid); M.toast('Efeito em área de ' + a.nome + ' pronto na barra do combate: o dano rola junto com as resistências.'); M.render();
}
/* 📐 área no mapa (spec areas-magia-mapa.md, Fase 3): forma e tamanho, e "Pôr no mapa" marca quem está dentro */
const AR = () => window.MESA_AREAS;
const TAM_ROT = {esfera:'Raio', cilindro:'Raio', cubo:'Lado', cone:'Comprimento', linha:'Comprimento', emanacao:'Distância'};
const TAM_PAD = {esfera:6, cilindro:3, cubo:4.5, cone:4.5, linha:18, emanacao:3};
function formaHtml(mid, A, opt){
  if (!AR()) return '';
  const fo = A.forma, sel = `<select class="btn sm" data-dn-f="formaF" data-mid="${h(mid)}" aria-label="Forma da área"><option value="">${fo ? 'sem área no mapa' : 'escolher a forma'}</option>${Object.entries(AR().FORMAS).map(([k, v]) => opt(k, v, fo ? fo.f : '')).join('')}</select>`;
  if (!fo) return `<div class="row small dn-forma" style="gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px"><span class="muted">📐 Área no mapa (opcional):</span>${sel}</div>`;
  const no = M.tok && M.tok() && M.tok().area && M.tok().area.atual(), noMapa = no && no.mid === mid;
  return `<div class="row small dn-forma" style="gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px">
    <span>📐 Área: <b>${h(AR().rot(fo))}</b>${fo.pessoal ? ' (sai de quem usa)' : fo.alc ? ' · alcance ' + h(String(fo.alc).replace('.', ',')) + ' m' : ''}</span>
    ${sel}<label class="small">${TAM_ROT[fo.f] || 'Tamanho'} <input type="number" min="1.5" step="1.5" data-dn-f="formaT" data-mid="${h(mid)}" value="${h(fo.t)}" style="width:64px" aria-label="Tamanho da área em metros"> m</label>
    <button class="btn sm${noMapa ? '' : ' pri'}" data-dn="area-mapa" data-mid="${h(mid)}">${noMapa ? (no.conf ? '📐 Mover no mapa' : '📐 No mapa: ponha e confirme lá') : '📐 Pôr no mapa'}</button></div>`;
}
function fecharMapa(mid){ try { const t = M.tok && M.tok(); if (t && t.area) t.area.fechar(mid); } catch {} }
function porNoMapa(mid){
  const A = areaDe(mid), t = M.tok && M.tok(); if (!A.forma || !t || !t.area) return;
  const ok = t.area.abrir({mid, forma:A.forma, de:A.origem || '', tipo:A.partes ? A.partes[0].tipo : A.tipo, nome:A.de || 'Efeito em área',
    ao:(fo, tids) => {
      const keys = new Set(alvosArea(mid).map(x => x.key)), dentro = tids.filter(k => keys.has(k));
      A.forma = fo; A.sel = {}; dentro.forEach(k => { A.sel[k] = true; }); A.abrir = true;
      /* desfazer (Fase 5): mexer na área depois de rolar não muda o que já foi rolado */
      if (A.res){ A.depois = true; M.toast('⚠ As resistências já foram roladas para os alvos antigos. As marcas novas valem para um novo efeito.'); M.render(); return; }
      M.toast(dentro.length ? (dentro.length === 1 ? '1 criatura marcada' : dentro.length + ' criaturas marcadas') + ' no efeito em área. Confira e role.' : 'Ninguém dentro da área.');
      M.render();
    }});
  if (!ok) M.toast('Abra o mapa desta masmorra, no andar do combate, para pôr a área.');
}
function areaHtml(mid){
  if (!M.mestre() || !mid) return '';
  const A = areaDe(mid), L = alvosArea(mid);
  atualizar(mid); somArea(mid);
  const opt = (v, t, cur) => `<option value="${h(v)}"${v === cur ? ' selected' : ''}>${h(t)}</option>`;
  const caixa = x => `<label class="small row" style="gap:4px"><input type="checkbox" data-dn-sel="${h(x.key)}" data-mid="${h(mid)}"${A.sel[x.key] ? ' checked' : ''}> ${x.cria ? '✦ ' : ''}${h(x.nome)}${x.cria ? ` <span class="muted">(de ${h(x.dono)})</span>` : ''}${x.mon && !x.vis ? ' <span class="muted">(escondido)</span>' : ''}</label>`;
  const form = `<div class="dn-area-f">
    <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
      <select class="btn sm" data-dn-f="ab" data-mid="${h(mid)}" aria-label="Resistência">${AB.map(a => opt(a, 'Resistência de ' + M.AB_NOME[a], A.ab)).join('')}</select>
      <label class="small">CD <input type="number" min="1" data-dn-f="cd" data-mid="${h(mid)}" value="${h(A.cd)}" style="width:58px"></label>
      <label class="small">Dano <input data-dn-f="expr" data-mid="${h(mid)}" value="${h(A.expr)}" style="width:80px" placeholder="8d6"></label>
      <select class="btn sm" data-dn-f="tipo" data-mid="${h(mid)}" aria-label="Tipo de dano">${M.DANO_TIPOS.map(t => opt(t, t, A.tipo)).join('')}</select>
      <select class="btn sm" data-dn-f="metade" data-mid="${h(mid)}" aria-label="No sucesso">${opt('1', 'sucesso: metade', A.metade ? '1' : '0')}${opt('0', 'sucesso: nenhum dano', A.metade ? '1' : '0')}</select>
    </div>
    <div class="small muted" style="margin-top:6px">Quem está na área: <button class="btn sm" data-dn="sel-pj" data-mid="${h(mid)}">todos os personagens</button> <button class="btn sm" data-dn="sel-mon" data-mid="${h(mid)}">todos os monstros</button> <button class="btn sm" data-dn="sel-nada" data-mid="${h(mid)}">ninguém</button></div>
    ${A.partes ? `<div class="small" style="margin-top:6px">Da ficha${A.de ? ' (' + h(A.de) + ')' : ''}: ${A.partes.map(p => h(p.expr + ' ' + p.tipo)).join(' + ')}. Mudar o dano ou o tipo acima troca por um só.</div>` : A.de && !A.fixo ? `<div class="small muted" style="margin-top:6px">Da ficha: ${h(A.de)}</div>` : ''}
    ${A.fixo ? `<div class="small" style="margin-top:6px">🎲 Dano já rolado${A.de ? ' por ' + h(A.de) : ''}: <b>${A.fixo.total}</b> ${h(A.tipo)}${A.fixo.dados.length ? ' [' + A.fixo.dados.join(', ') + ']' : ''}. <button class="btn sm" data-dn="area-sem-fixo" data-mid="${h(mid)}">Rolar de novo aqui</button></div>` : ''}
    ${formaHtml(mid, A, opt)}
    <div class="dn-alvos">${L.length ? L.filter(x => !x.outro).map(caixa).join('') : '<span class="small muted">Ninguém no combate. Ponha personagens na fila e monstros no mapa.</span>'}</div>
    ${L.some(x => x.outro) ? `<details class="dn-outros"${L.some(x => x.outro && A.sel[x.key]) ? ' open' : ''}><summary class="small muted">Outros monstros do mapa, fora do combate (${L.filter(x => x.outro).length})</summary><div class="dn-alvos">${L.filter(x => x.outro).map(caixa).join('')}</div></details>` : ''}
    <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px">
      <select class="btn sm" data-dn-f="pjModo" data-mid="${h(mid)}" aria-label="Quem rola pelos personagens">${opt('pedir', 'Personagens: os jogadores rolam', A.pjModo)}${opt('rolar', 'Personagens: rolar por eles aqui', A.pjModo)}</select>
      <button class="btn sm pri" data-dn="area-rolar" data-mid="${h(mid)}">Rolar dano e resistências</button>
      <span class="small muted">Os monstros rolam aqui, escondido dos jogadores.</span></div></div>`;
  const R = A.res;
  let res = '';
  if (R){
    const lin = Object.entries(R.lin).map(([k, x]) => {
      const d = danoLinha(R, x);
      const rol = x.espera ? '<span class="muted">⏳ esperando o jogador</span>' : `<span class="muted">d20 [${(x.dados || []).join(', ')}] =</span> <span class="t">${x.total}</span> ${x.ok ? '<span class="n20">✅</span>' : '<span class="n1">❌</span>'}`;
      const nota = d && d.notas.length ? ` · <span style="color:var(--orange)">${h(d.notas.join('; '))}</span>` : '';
      const fim = !d ? '' : x.aplicado ? ` · −${x.n} <span class="muted">(aplicado${(x.mon || x.cria) && x.pvDepois != null ? ', PV ' + x.pvDepois : ''})</span>` : d.n > 0 ? ` · <button class="btn sm" data-dn="area-aplicar" data-mid="${h(mid)}" data-k="${h(k)}">Aplicar −${d.n}</button>` : ' · sem dano';
      const lend = x.lend ? ' <span class="small">👑 Resistência Lendária</span>' : x.mon && !x.ok && !x.aplicado && M.lendBotao ? M.lendBotao(mid, x.id, 'area', k) : '';
      return `<div><b>${h(x.nome)}</b>${x.mon ? ' <span class="muted small">(monstro)</span>' : x.cria ? ' <span class="muted small">(criatura)</span>' : ''} ${rol}${lend}${nota}${fim}</div>`; }).join('');
    const falta = Object.values(R.lin).some(x => !x.aplicado && !x.espera && (danoLinha(R, x) || {}).n > 0);
    res = `${A.depois ? '<div class="small n1" role="alert">⚠ As resistências já foram roladas para os alvos antigos: a área mudou de lugar depois da rolagem. Use "Novo efeito" para rolar nos novos.</div>' : ''}<div class="rol-lista dn-area-r" aria-live="polite"><div class="small muted">${h('Resistência de ' + M.AB_NOME[R.ab])} CD ${R.cd} · dano ${h(R.dano.expr)}${R.dano.dados.length ? ' [' + R.dano.dados.join(', ') + ']' : ''} = <b>${R.dano.total}</b> ${R.partes ? '' : h(R.tipo)} (${R.metade ? 'sucesso: metade' : 'sucesso: nenhum'})</div>${lin}
      <div class="row" style="gap:6px;margin-top:6px">${falta ? `<button class="btn sm pri" data-dn="area-aplicar" data-mid="${h(mid)}" data-k="">Aplicar em todos que já rolaram</button>` : ''}<button class="btn sm" data-dn="area-novo" data-mid="${h(mid)}">Novo efeito</button></div></div>`;
  }
  return `<details class="cmb-mais dn-area"${R || A.abrir ? ' open' : ''}><summary class="small">💥 Efeito em área (resistência com dano)</summary>${R ? res : form}</details>`;
}

/* ---------- eventos ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-dn]'); if (!t || !M.mestre()) return;
  const a = t.dataset.dn, mid = t.dataset.mid;
  if (a === 'abrir'){ D.aberto = D.aberto === t.dataset.id ? '' : t.dataset.id; M.render(); }
  else if (a === 'errou') errou(t.dataset.id);
  else if (a === 'vant') comVantagem(t.dataset.id);
  else if (a === 'fechar'){ D.aberto = ''; M.render(); }
  else if (a === 'aplicar') aplicarAtaque(t.dataset.id, t.dataset.t, mid, t.dataset.forca === '1');
  else if (a === 'area-rolar') rolarArea(mid);
  else if (a === 'area-aplicar') aplicarArea(mid, t.dataset.k || '');
  else if (a === 'area-de') abrirAreaDe(t.dataset.id);
  else if (a === 'area-mapa') porNoMapa(mid);
  else if (a === 'area-fixa') areaFixa(mid, t.dataset.id, t.dataset.tid);
  else if (a === 'area-aviso-x'){ const T = M.tok && M.tok(); if (T && T.area) T.area.avisoTirar(t.dataset.i); }
  else if (a === 'area-sem-fixo'){ const A = areaDe(mid); A.fixo = null; A.de = ''; A.forma = null; A.origem = ''; fecharMapa(mid); M.render(); }
  else if (a === 'area-novo'){ const A = areaDe(mid); A.res = null; A.depois = false; A.partes = null; A.de = ''; A.forma = null; A.origem = ''; fecharMapa(mid); A.abrir = true; M.render(); }
  else if (a === 'sel-pj' || a === 'sel-mon' || a === 'sel-nada'){ const A = areaDe(mid); A.abrir = true;
    alvosArea(mid).forEach(x => { if (a === 'sel-nada') A.sel[x.key] = false; else if ((a === 'sel-pj' && (x.pj || x.cria)) || (a === 'sel-mon' && x.mon && !x.outro)) A.sel[x.key] = true; }); M.render(); }
});
document.addEventListener('change', e => {
  const el = e.target; if (!el.dataset || !M.mestre()) return;
  if (el.dataset.dnSel){ const A = areaDe(el.dataset.mid); A.sel[el.dataset.dnSel] = el.checked; A.abrir = true; return; }
  if (el.dataset.dnF === 'formaF' || el.dataset.dnF === 'formaT'){ const mid = el.dataset.mid, A = areaDe(mid); A.abrir = true; fecharMapa(mid);
    if (el.dataset.dnF === 'formaF') A.forma = el.value && AR() ? AR().valida({f:el.value, t:A.forma && A.forma.f === el.value ? A.forma.t : TAM_PAD[el.value]}) : null;
    else if (A.forma && AR()){ const t = +String(el.value).replace(',', '.'); const fo = AR().valida({...A.forma, t}); if (fo) A.forma = {...A.forma, t:fo.t}; }
    M.render(); return; }
  if (el.dataset.dnF){ const A = areaDe(el.dataset.mid), k = el.dataset.dnF; A.abrir = true;
    A[k] = k === 'metade' ? el.value === '1' : k === 'cd' ? +el.value : el.value; if (k === 'expr' || k === 'tipo') A.partes = null; }
});
/* o número do dano muda sem redesenhar a tela (o campo está com o foco): só os botões "Aplicar −N" */
document.addEventListener('input', e => {
  const el = e.target; if (!el.dataset || !el.dataset.dnVal || !M.mestre()) return;
  const v = Math.max(0, Math.floor(+el.value || 0)); D.val[el.dataset.dnVal] = v;
  const p = el.closest('.dn-painel'); if (p) p.querySelectorAll('[data-dn="aplicar"]').forEach(b => { let def = SEM_DEF; try { def = JSON.parse(b.dataset.def || 'null') || SEM_DEF; } catch {}
    b.textContent = 'Aplicar −' + ajusta(v, defDe(b.dataset.tipo || '', def)); });
});

/* Resistência Lendária (mesa-lendarias.js): o monstro que falhou passa, antes de aplicar o dano */
const areaFalha = (mid, k) => { const R = areaDe(mid).res, x = R && R.lin[k]; return x && !x.ok && !x.espera && !x.aplicado ? x : null; };
const areaPassou = (mid, k) => { const x = areaFalha(mid, k); if (x){ x.ok = true; x.lend = true; M.render(); } };
return {areaFalhou:(mid, k) => !!areaFalha(mid, k), areaPassou, aplicar:(rid, tid, mid, n) => aplicarAtaque(rid, tid, mid, true, n), errou:rid => errou(rid), feito:id => !!D.feito[id], desfazer, botao, painel, area:areaHtml, abrirArea:abrirAreaDe, lerAtaque, comDano, temAtaque, rolarAtaqueMon, monHtml, ca:en => fichaMon(en).ca, lerResistencia, temResistencia, areaDeMon, teste:{D, fichaMon, salvaMon, defDe, ajusta, rolarDano, alvosArea, lerAtaque, danoContra, lerResistencia, danoLinha}};
};
