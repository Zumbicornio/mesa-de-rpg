/* ================= REAÇÕES NO COMBATE (pedido do mestre em 19/12) =================
   Decisões do usuário: o mestre recebe aviso com botão no ataque de oportunidade dos monstros; a reação a mais só avisa
   (como a ação e a ação bônus: o mestre aprova mesmo assim); feito direto na Mesa.
   1. Contagem: uma reação por rodada, que volta no começo do turno do personagem (mesa-jogada.js chaveReac, mesa-acoes.js reacao).
      O pedido que gasta reação leva p.reac = a "janela" (combate|inicio|rodada do último turno dele).
   2. Gatilhos para os jogadores, gravados pelo QG do mestre em combate/<masmorra>.gat (lista curta, os jogadores leem):
        dano  o mestre aplicou o dano de um monstro (mesa-dano.js) num personagem com Repreensão Infernal preparada,
              espaço de magia e reação livre: "O Goblin te causou 7 de dano: usar Repreensão Infernal?"
        ado   um monstro, movido pelo mestre, saiu do alcance do personagem: "ataque de oportunidade?"
      O botão abre o pedido de jogada (mesa-jogada.js) com o alvo marcado, valendo como reação (q.reacao).
   3. Ataque de oportunidade dos monstros (só na tela do mestre): um personagem saiu do alcance de um monstro pelo próprio movimento,
      sem Desengajar. O mestre vê o aviso com os ataques corpo a corpo da ficha (🎲 rola como na ficha) ou Ignorar.
      O movimento do jogador chega pelo token (tokensJog: pos.sai = {at, mons}); o do mestre, direto do mover (mesa-tokens.js).
      Reação do monstro: lembrada nesta aba por rodada do combate (sessionStorage).
   Vale o que o personagem vê: o jogador só calcula com os monstros que aparecem para ele.
   Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html): tudo fica dentro da função. */
window.MESA_REAC = function(M){
'use strict';
const h = M.h, VALE = 120e3, SS = 'mesa-reac', DANO_REAC = ['Hellish Rebuke'];
const ler = k => { try { return JSON.parse(sessionStorage.getItem(SS + k) || '{}') || {}; } catch { return {}; } };
const guardar = (k, v) => { try { sessionStorage.setItem(SS + k, JSON.stringify(v)); } catch {} };
const R = {fora:ler('-fora'), monUsou:ler('-mon'), avisos:[], esp:{}}; /* fora = gatilhos que o jogador dispensou; avisos = do mestre (monstros) */
const novoId = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- alcance (em quadrados de 1,5 m) ---------- */
/* personagem: 2 com arma corpo a corpo de Alcance, senão 1 (o ataque desarmado sempre dá) */
function alcPj(cid){
  const c = M.chars().find(x => x.id === cid); if (!c) return 1;
  const A = (M.derive(c).ataques || []).filter(a => !a.dist);
  return A.some(a => (a.props || []).includes('alcance')) ? 2 : 1;
}
/* linhas da ficha do monstro e as de ataque corpo a corpo */
function linhasMon(en){
  const f = M.monstro(en); if (!f) return [];
  if (f.texto) return String(f.texto).split('\n');
  return f.oficial && Array.isArray(f.oficial.secoes) ? f.oficial.secoes.flatMap(([, ls]) => ls || []) : [];
}
const corpo = l => /corpo a corpo/i.test(String(l).split(/Acerto:/i)[0]); /* inclui 'Corpo a Corpo ou à Distância' */
const ataquesMon = en => linhasMon(en).filter(l => M.temAtaque(l) && corpo(l));
function alcMon(en){
  let q = 1; ataquesMon(en).forEach(l => { const m = /alcance\s*(\d+(?:,\d+)?)\s*m|\((\d+(?:,\d+)?)\s*m\)/i.exec(l); const v = m ? parseFloat((m[1] || m[2]).replace(',', '.')) : 1.5; q = Math.max(q, Math.round(v / 1.5)); });
  return q;
}
/* quem o token t deixou para trás no caminho: [{tid, ...}]. cam = [[x, y], ...] do início ao fim (sem caminho: só início e fim).
   Sai do alcance = num passo estava ao alcance e no seguinte já não está (cada inimigo conta uma vez). */
/* livre(x, y, e) (opcional): do quadrado (x, y) dá para alcançar e (sem parede fina nem porta fechada no meio, mesa-tokens.js).
   Separados só por uma parede fina, não estão ao alcance um do outro (pedido de 23/12). */
function saiu(t, cam, inimigos, alcDe, livre){
  const passos = cam && cam.length > 1 ? cam : [[t.x, t.y], [t.nx, t.ny]];
  const eixo = (a, ta, b, tb) => Math.max(0, b - (a + ta - 1), a - (b + tb - 1));
  const dist = (x, y, e) => Math.max(eixo(x, t.tam || 1, e.x, e.tam || 1), eixo(y, t.tam || 1, e.y, e.tam || 1));
  const perto = (x, y, e, r) => dist(x, y, e) <= r && (!livre || livre(x, y, e));
  return inimigos.filter(e => { const r = alcDe(e); for (let i = 1; i < passos.length; i++){ const [ax, ay] = passos[i - 1], [bx, by] = passos[i]; if (perto(ax, ay, e, r) && !perto(bx, by, e, r)) return true; } return false; });
}
const desengajado = cid => (M.efsPj(cid) || []).some(e => e.acao === 'desengajar' || /^Desengajado$/i.test(e.nome || ''));

/* ---------- gatilhos dos jogadores (gravados no combate pelo mestre) ---------- */
function gravarGat(mid, g){
  if (!M.mestre() || !M.cmbAtivo(mid)) return;
  M.cmbMexer(mid, doc => { const agora = Date.now(); doc.gat = [...(doc.gat || []).filter(x => agora - (x.at || 0) < VALE), {...g, id:novoId(), at:agora, rod:doc.rodada || 1, vez:doc.vez || ''}].slice(-12); });
}
const magiaReacDano = c => M.magiasDe(c).find(s => { const m = M.magia(s.nome); return m && DANO_REAC.includes(m.en) && (+s.circ === 0 || s.prep || s.extra); });
/* características da ficha (classe, subclasse, espécie, talentos) */
const temFeat = (c, nome) => [...M.clsFeats(c), ...M.subFeats(c)].some(x => x[1] === nome);
const livres = (c, k) => { const r = M.recurso(c, k); return r ? r.livres : 0; };
const reacLivre = c => { const r = M.reacao(c); return !(r && r.usada) && !M.incapaz(c.id); };
const sgn = v => v ? (v > 0 ? '+' + v : String(v)) : '';
/* depois do dano (o mestre aplicou o dano de um monstro num personagem, mesa-dano.js): Repreensão Infernal, Trovão da Tempestade
   (Golias da Tempestade, 1d8 trovejante, gasta 1 uso da Ancestralidade) e Retaliação (Berserker, ataque corpo a corpo) */
function dano(o){
  const c = M.chars().find(x => x.id === o.charId); if (!c || !(o.n > 0) || !M.cmbAtivo(o.mid)) return;
  if (!reacLivre(c) || (o.pvDepois != null ? o.pvDepois : M.pvAtual(c)) <= 0) return;
  const tids = (M.monsDe(o.mid) || []).filter(t => !t.caido && (!o.en || t.en === o.en)).map(t => ({tid:'mon:' + t.id, nome:t.nome})).slice(0, 8);
  const base = {pj:c.id, de:o.de || 'Um monstro', n:o.n, alvos:tids};
  const s = magiaReacDano(c); if (s && M.temEspaco(c, s.nome)) gravarGat(o.mid, {...base, tipo:'dano', magia:s.nome});
  if (c.especie === 'golias' && c.linhagem === 'gigante_tempestade' && livres(c, 'esp_gigante') > 0) gravarGat(o.mid, {...base, tipo:'trovao'});
  if (temFeat(c, 'Retaliação') && c.classe === 'barbaro') gravarGat(o.mid, {...base, tipo:'retal'});
}
/* movimento (mesa-tokens.js). t = token que andou; sai = inimigos de quem ele saiu do alcance */
function movido(d, t, sai){
  if (!d || !d.id || !sai.length || !M.cmbAtivo(d.id)) return;
  if (t.mon){ /* monstro saiu do alcance de personagens: cada um decide no seu QG */
    if (!M.mestre()) return;
    sai.filter(e => e.pj).forEach(e => gravarGat(d.id, {tipo:'ado', pj:e.cid, alvo:{tid:t.tid, nome:t.nome}})); return; }
  if (t.pj && M.mestre()) avisoMon(d.id, t, sai.filter(e => e.mon));
}
/* na tela do mestre: o movimento de um jogador chegou com pos.sai */
function chegouSai(d, t, sai){ if (M.mestre() && d && M.cmbAtivo(d.id)) avisoMon(d.id, t, sai); }
function avisoMon(mid, t, mons){
  const doc = M.combates()[mid] || {}, rod = doc.rodada || 1;
  mons.forEach(e => {
    if (e.caido || (R.monUsou[mid + '|' + e.mid] === rod)) return;
    if (R.avisos.some(a => a.mid === mid && a.mon.tid === e.tid && a.pj.cid === t.cid && Date.now() - a.at < 5000)) return;
    R.avisos.push({id:novoId(), mid, at:Date.now(), rod, mon:{tid:e.tid, mid:e.mid, nome:e.nome, en:e.en}, pj:{cid:t.cid, nome:t.nome}}); });
  R.avisos = R.avisos.filter(a => Date.now() - a.at < VALE).slice(-6); M.render();
}

/* ---------- reações que mudam o dano de um ataque (o dano espera a resposta) ----------
   Escudo Arcano (+5 na CA: o ataque erra), Esquiva Sobrenatural (Ladino 5: metade), Desviar Ataques (Monge 3: −1d10 + DES + nível;
   só Contundente, Cortante e Perfurante, ou qualquer com Desviar Energia), Resistência da Pedra (Golias da Pedra: −1d12 + CON, 1 uso da
   Ancestralidade) e Interceptação (estilo de luta de um ALIADO a até 1,5 m do alvo: −1d10 + bônus de proficiência).
   O mestre aplica o dano de um monstro (mesa-dano.js aplicarAtaque) e alguém pode reagir: o dano espera (R.esp[rolagem]) e cada um que pode
   recebe o aviso (gatilho 'escudo' ou 'defesa'). A resposta fica no estado de quem reage (escudoR / defR = {rid, k, sim, red}); o QG do
   mestre vê (vigiar): o primeiro "sim" resolve (erra, metade ou menos o rolado); todos "não" = dano inteiro. O mestre também decide pelo
   botão da linha (o jogador falou na mesa) ou aplica sem reação. Com o Escudo ativo, o painel usa a CA + 5 (pjsAlvo no mesa.html). */
const ESCUDO = 'Shield', RED_TIPOS = ['contundente', 'concussão', 'concussao', 'cortante', 'perfurante'];
const magiaEscudo = c => M.magiasDe(c).find(s => { const m = M.magia(s.nome); return m && m.en === ESCUDO && (s.prep || s.extra); });
function escudoOk(c){
  const s = c && magiaEscudo(c); if (!s || !M.temEspaco(c, s.nome) || M.incapaz(c.id) || M.efAtivo(c.id, 'escudo')) return null;
  const r = M.reacao(c); return r && r.usada ? null : s;
}
/* c.caEsc = a CA com o Escudo Arcano (a Pele de Árvore é CA mínima, não soma com ele) */
const comEscudo = c => c.caEsc == null ? c.ca + 5 : c.caEsc;
const escudoVira = (c, total, nat) => nat !== 20 && nat !== 1 && total >= c.ca && total < comEscudo(c);
/* quem pode reagir a este ataque contra o alvo (linha do painel: {id, nome, ca}) */
function defesas(alvo, r, mid){
  const ch = M.chars().find(x => x.id === alvo.id); if (!ch || !r || r.semAtaque || r.nat === 1 || !(r.nat === 20 || r.total >= alvo.ca)) return [];
  const L = [], d = M.derive(ch) || {}, m = d.m || {};
  if (escudoOk(ch) && escudoVira(alvo, r.total, r.nat)) L.push({k:'escudo', quem:ch.id, nomeQ:ch.nome, rot:'Escudo Arcano', ico:'🛡️'});
  if (reacLivre(ch)){
    if (temFeat(ch, 'Esquiva Sobrenatural')) L.push({k:'esquiva', quem:ch.id, nomeQ:ch.nome, rot:'Esquiva Sobrenatural', ico:'🌀', metade:true});
    const tipos = (r.danoPartes && r.danoPartes.length ? r.danoPartes : [{tipo:r.danoTipo}]).map(p => String(p.tipo || '').toLowerCase());
    if (temFeat(ch, 'Desviar Ataques') && (temFeat(ch, 'Desviar Energia') || tipos.every(t => RED_TIPOS.includes(t))))
      L.push({k:'desviar', quem:ch.id, nomeQ:ch.nome, rot:'Desviar Ataques', ico:'🥋', formula:'1d10' + sgn((m.DES || 0) + (+ch.nivel || 1))});
    if (ch.especie === 'golias' && ch.linhagem === 'gigante_pedra' && livres(ch, 'esp_gigante') > 0)
      L.push({k:'pedra', quem:ch.id, nomeQ:ch.nome, rot:'Resistência da Pedra', ico:'🪨', formula:'1d12' + sgn(m.CON || 0), recurso:'esp_gigante'});
  }
  const doc = M.combates()[mid] || {};
  (doc.pjs || []).map(p => M.chars().find(x => x.id === p.charId)).filter(a => a && a.id !== ch.id && M.temTalento(a, 'Interceptação') && reacLivre(a)).forEach(a => {
    const dist = M.dist('pj:' + a.id, 'pj:' + ch.id); if (dist != null && dist > 1) return;
    L.push({k:'intercept', quem:a.id, nomeQ:a.nome, rot:'Interceptação', ico:'🛡️', formula:'1d10' + sgn((M.derive(a) || {}).P || 2), aliado:true, longe:dist == null}); });
  return L;
}
const descDef = o => o.k === 'escudo' ? '+5 na CA faz errar' : o.metade ? 'o dano cai à metade' : 'reduz ' + o.formula;
function escudoSegura(o){
  if (!M.mestre() || !M.cmbAtivo(o.mid) || R.esp[o.rid]) return false;
  const ops = defesas(o.c, o.r || {total:o.total, nat:o.nat}, o.mid); if (!ops.length) return false;
  R.esp[o.rid] = {rid:o.rid, cid:o.c.id, nome:o.c.nome, mid:o.mid, n:o.n, de:o.de, at:Date.now(), ca:o.c.ca, ops, nao:{}};
  ops.forEach(x => {
    if (x.k === 'escudo') gravarGat(o.mid, {tipo:'escudo', pj:x.quem, rid:o.rid, magia:(magiaEscudo(M.chars().find(c => c.id === x.quem)) || {}).nome || 'Escudo Arcano', de:o.de || 'Um monstro', total:o.total, ca:o.c.ca});
    else gravarGat(o.mid, {tipo:'defesa', pj:x.quem, rid:o.rid, k:x.k, rot:x.rot, ico:x.ico, formula:x.formula || '', metade:!!x.metade, recurso:x.recurso || '', alvoNome:o.c.nome, aliado:!!x.aliado, de:o.de || 'Um monstro', n:o.n, total:o.total, ca:o.c.ca}); });
  M.toast(`⏳ ${[...new Set(ops.map(x => x.nomeQ))].join(' e ')} pode${ops.length > 1 ? 'm' : ''} reagir (${ops.map(x => x.rot).join(', ')}): o dano espera a resposta. Dá para decidir por eles ou aplicar sem reação.`);
  return true;
}
/* linha do personagem no painel de dano do monstro (só o mestre) */
function escudoLinha(r, c, mid, n){
  if (!M.mestre() || r.semAtaque) return '';
  const E = R.esp[r.id], espera = E && E.cid === c.id && !E.fim, ops = espera ? E.ops.filter(x => !E.nao[x.k]) : defesas(c, r, mid);
  if (!ops.length) return '';
  const bt = x => x.k === 'escudo'
    ? `<button class="btn sm" data-reac="escudo-m" data-rid="${h(r.id)}" data-t="${h(c.id)}" data-mid="${h(mid)}">🛡️ ${h(x.nomeQ)} usa Escudo Arcano</button>`
    : `<button class="btn sm" data-reac="def-m" data-k="${h(x.k)}" data-q="${h(x.quem)}" data-n="${h(n)}" data-ca="${h(c.ca)}" data-rid="${h(r.id)}" data-t="${h(c.id)}" data-mid="${h(mid)}" title="${h(descDef(x))}">${x.ico} ${h(x.nomeQ)} usa ${h(x.rot)}</button>`;
  const txt = ops.map(x => x.k === 'escudo' ? `🛡️ Com Escudo Arcano (CA ${comEscudo(c)}) erra.` : `${x.ico} ${h(x.rot)} de ${h(x.nomeQ)}: ${h(descDef(x))}${x.longe ? ' (confira se está a 1,5 m)' : ''}.`).join(' ');
  return `<div class="small" style="flex-basis:100%;display:flex;gap:6px;flex-wrap:wrap;align-items:center">${espera ? `⏳ Perguntando a ${h([...new Set(ops.map(x => x.nomeQ))].join(' e '))} (${h(ops.map(x => x.rot).join(', '))})… ` : ''}${txt} ${ops.map(bt).join('')}${espera ? ` <button class="btn sm" data-dn="aplicar" data-forca="1" data-id="${h(r.id)}" data-t="${h(c.id)}" data-mid="${h(mid)}">Aplicar −${n} sem reação</button>` : ''}</div>`;
}
function efeitoEscudo(c){
  if (!M.mestre() || M.efAtivo(c.id, 'escudo')) return;
  M.efAplicar({tipo:'efeito', nome:'Escudo Arcano', acao:'escudo', ico:'🛡️', visivel:true, origem:{id:c.id, nome:c.nome},
    desc:'+5 na CA até o início do seu próximo turno, inclusive contra o ataque que disparou a magia (o QG já soma no dano dos monstros). Não sofre dano de Mísseis Mágicos.',
    lembrete:'+5 na CA (Escudo Arcano)', dur:{tipo:'ate_inicio_turno', ref:{id:'pj:' + c.id, nome:c.nome}}}, [{tipo:'pj', id:c.id, nome:c.nome}]);
}
/* gastar o espaço e a reação e registrar (quem usa: o dono pelo aviso, ou o mestre pelo botão) */
async function gastarEscudo(c, rid, sim){
  const ch = M.chaveReac(c), s = magiaEscudo(c);
  if (!sim){ await M.mudar(c, e => { e.escudoR = {rid, sim:false, at:Date.now()}; }); return true; }
  const rot = await M.gastarEspaco(c, s ? s.nome : 'Escudo Arcano', e => { if (ch) e.reacUsada = {ch, o:'Escudo Arcano'}; e.escudoR = {rid, sim:true, at:Date.now()}; });
  if (!rot){ M.toast('Sem espaço de magia para o Escudo Arcano.'); return false; }
  M.registrar({charId:c.id, nome:c.nome, rot:'Escudo Arcano', magia:'Escudo Arcano', circ:1, tipo:'magia', at:Date.now(), texto:`conjurou Escudo Arcano (reação, ${rot}): +5 na CA até o início do próximo turno`});
  return true;
}
/* as outras: rola a redução (ou metade), gasta a reação e o uso do recurso, e responde no estado de quem reage */
async function usarDefesa(c, o, rid, sim){
  const ch = M.chaveReac(c);
  if (!sim){ await M.mudar(c, e => { e.defR = {rid, k:o.k, sim:false, at:Date.now()}; }); return true; }
  if (o.recurso && livres(c, o.recurso) <= 0){ M.toast('Sem usos de ' + o.rot + '.'); return false; }
  let red = 0, F = null;
  if (!o.metade){ F = M.rollFormula(o.formula); red = F ? Math.max(0, F.total) : 0; }
  await M.mudar(c, e => { if (ch) e.reacUsada = {ch, o:o.rot}; e.defR = {rid, k:o.k, sim:true, red, at:Date.now()};
    if (o.recurso){ e.recursos ||= {}; e.recursos[o.recurso] = (+e.recursos[o.recurso] || 0) + 1; } });
  M.registrar({charId:c.id, nome:c.nome, rot:o.rot + ' (reação)', tipo:'recurso', at:Date.now(), ...(F ? {formula:o.formula, dados:F.dados, mod:F.mod, total:F.total} : {}),
    texto:o.metade ? 'o dano do ataque cai à metade' : `reduz o dano em ${red}`});
  return true;
}
function resolver(E, o, red){
  E.fim = true;
  if (o.k === 'escudo'){ const c = M.chars().find(x => x.id === E.cid); M.dano.errou(E.rid); if (c) efeitoEscudo(c); M.toast(`🛡️ ${E.nome} usou Escudo Arcano: o ataque de ${E.de || 'monstro'} errou.`); return; }
  const n2 = o.metade ? Math.floor(E.n / 2) : Math.max(0, E.n - (+red || 0));
  M.dano.aplicar(E.rid, E.cid, E.mid, n2);
  M.toast(`${o.ico} ${o.nomeQ} usou ${o.rot}: ${E.nome} sofre ${n2} em vez de ${E.n}.${o.k === 'desviar' && n2 === 0 ? ' Zerou: dá para gastar 1 Foco e redirecionar o ataque.' : ''}`);
}
/* QG do mestre: respostas dos jogadores, Escudo/Contramágica/Queda Suave conjurados pela ficha (pedido aprovado) */
function vigiar(){
  if (!M.mestre()) return;
  if (M.caArmadura) M.caArmadura(); /* vestiu armadura: acaba a Armadura Arcana (mesa-conjurar.js) */
  Object.values(R.esp).forEach(E => { if (E.fim) return;
    for (const o of E.ops){ if (E.nao[o.k]) continue;
      const q = M.chars().find(x => x.id === o.quem), b = q && (M.estBruto(q) || {}), r0 = b && (o.k === 'escudo' ? b.escudoR : b.defR);
      if (!r0 || r0.rid !== E.rid || (o.k !== 'escudo' && r0.k !== o.k)) continue;
      if (r0.sim){ resolver(E, o, r0.red); return; }
      E.nao[o.k] = 1; }
    if (E.ops.every(o => E.nao[o.k])){ E.fim = true; M.dano.aplicar(E.rid, E.cid, E.mid); M.toast(`${E.nome}: ninguém reagiu, dano aplicado.`); } });
  const feed = M.feed() || [];
  if (!R.vistoFeed){ R.vistoFeed = new Set(feed.map(r => r && r.id)); return; }
  feed.forEach(r => { if (!r || !r.id || R.vistoFeed.has(r.id)) return; R.vistoFeed.add(r.id);
    if (!r.magia || !r.charId || Date.now() - (r.at || 0) > VALE) return;
    const en = (M.magia(r.magia) || {}).en, c = M.chars().find(x => x.id === r.charId); if (!c) return;
    if (en === ESCUDO) efeitoEscudo(c); else if (en === CONTRA) novaContra(r); else if (en === QUEDA) efeitoQueda(r);
    else if (MARCAS[en] && (r.alvos || []).length) R.marcasPend.push({r, en, at:Date.now()}); });
  marcar();
}

/* ---------- todas as reações da ficha (classe, subclasse, espécie, talentos): lista com "Usar" ----------
   Lê o texto de cada característica; as que o QG já trata sozinho aparecem com a nota. Usar = gasta a reação (em combate),
   1 uso do recurso de mesmo nome quando há (Recursos da classe) e registra no histórico. */
const REAC_RE = /(^|[\s(])Reação[:.)]|usa(r)? (a |sua )?reação|use (a |sua )?reação|como reação|com (uma|a) reação|pode usar (a |sua )?reação/i;
const AUTO = {'Esquiva Sobrenatural':1, 'Desviar Ataques':1, 'Retaliação':1, 'Interceptação':1, 'Gigante da Pedra':1, 'Gigante da Tempestade':1};
function reacoesDe(c){
  const vistos = new Set();
  return (M.caracteristicas(c) || []).filter(f => { if (!f || !f.nome || vistos.has(f.nome) || !REAC_RE.test(f.txt || '')) return false; vistos.add(f.nome); return true; });
}
function listaFicha(c, pular){
  if (!c) return [];
  const pode = M.isMine(c), r = M.reacao(c), usada = r && r.usada;
  return reacoesDe(c).filter(f => !(pular || []).includes(f.nome)).map(f => {
    const res = M.recursoNome(c, f.nome), sem = res && res.livres <= 0;
    const curto = String(f.txt).replace(/\s+/g, ' ').slice(0, 170) + (String(f.txt).length > 170 ? '…' : '');
    return `<div class="li" style="align-items:center"><span><b>↩️ ${h(f.nome)}</b>${res ? ` <span class="small muted">${res.livres} de ${res.total}</span>` : ''}<br><span class="small muted">${h(curto)}${AUTO[f.nome] ? ' <b>O QG avisa na hora.</b>' : ''}</span></span>
      ${pode ? `<button class="btn sm" data-reac="usar" data-id="${h(c.id)}" data-n="${h(f.nome)}"${usada || sem ? ' disabled' : ''} title="${usada ? 'Reação já usada nesta rodada' : sem ? 'Sem usos' : 'Gasta a reação' + (res ? ' e 1 uso' : '')}">Usar reação</button>` : ''}</div>`; });
}
async function usarGenerico(c, nome){
  if (!c || !M.isMine(c)) return;
  const ch = M.chaveReac(c), res = M.recursoNome(c, nome);
  if (res && res.livres <= 0){ M.toast('Sem usos de ' + nome + '.'); return; }
  await M.mudar(c, e => { if (ch) e.reacUsada = {ch, o:nome}; if (res){ e.recursos ||= {}; e.recursos[res.k] = (+e.recursos[res.k] || 0) + 1; } });
  M.registrar({charId:c.id, nome:c.nome, rot:nome + ' (reação)', tipo:'recurso', at:Date.now(), texto:'usou a reação: ' + nome});
  M.toast(`↩️ ${c.nome} usou ${nome}${res ? ' (1 uso)' : ''}.${ch ? ' Reação gasta nesta rodada.' : ''}`); M.render();
}
/* Trovão da Tempestade: 1d8 trovejante no atacante (o mestre aplica com 🎯, como qualquer dano) */
async function usarTrovao(c, g, tid){
  if (livres(c, 'esp_gigante') <= 0){ M.toast('Sem usos da Ancestralidade gigante.'); return; }
  const ch = M.chaveReac(c), F = M.rollFormula('1d8'), n = F ? F.total : 0, alvo = (g.alvos || []).find(a => a.tid === tid);
  await M.mudar(c, e => { if (ch) e.reacUsada = {ch, o:'Trovão da Tempestade'}; e.recursos ||= {}; e.recursos.esp_gigante = (+e.recursos.esp_gigante || 0) + 1; });
  M.registrar({charId:c.id, nome:c.nome, rot:'Trovão da Tempestade (reação)', tipo:'ataque', semAtaque:true, formula:'1d8', dados:F ? F.dados : [], mod:0, total:n, danoN:n, danoTipo:'trovejante', at:Date.now(),
    texto:`${n} de dano trovejante${alvo ? ' em ' + alvo.nome : ''}`, ...(M.combates()[g.mid] ? {mid:g.mid} : {})});
}

/* ---------- Contramágica (Counterspell) e Queda Suave (Feather Fall), pedido de 19/12 ----------
   Contramágica (regra de 2024): quem conjura a magia alvo faz teste de resistência de Constituição contra a CD de quem usou a Contramágica;
   falhou, a magia não acontece (e o espaço não é gasto). O QG não sabe quando um monstro conjura: quando a Contramágica aparece no histórico,
   o QG do mestre mostra o quadro "quem estava conjurando?" com os monstros do combate e o 🎲 da resistência (rolagem oculta, como na área).
   Queda Suave: efeito "Queda Suave" (1 minuto) nos alvos escolhidos no pedido, ou em quem conjurou se não escolheu ninguém. */
const CONTRA = 'Counterspell', QUEDA = 'Feather Fall';
R.contra = [];
function novaContra(r){
  const c = M.chars().find(x => x.id === r.charId); if (!c) return;
  const d = M.derive(c), cd = d && d.magia ? d.magia.cd : 0, mid = r.mid || M.midAtivo();
  R.contra.push({id:r.id, cid:c.id, nome:c.nome, cd, mid, at:Date.now(), res:null});
  R.contra = R.contra.slice(-4);
}
function efeitoQueda(r){
  const c = M.chars().find(x => x.id === r.charId); if (!c) return;
  const alvos = (r.alvos || []).length ? r.alvos.map(tid => M.efAlvo(tid, nomeDe(tid, r), r.mid || M.midAtivo())).filter(Boolean) : [{tipo:'pj', id:c.id, nome:c.nome}];
  if (!alvos.length) return;
  M.efAplicar({tipo:'efeito', nome:'Queda Suave', acao:'queda', ico:'🪶', visivel:true, origem:{id:c.id, nome:c.nome},
    desc:'Cai devagar: 18 m por rodada, e não sofre dano de queda ao pousar. Acaba ao pousar ou depois de 1 minuto.',
    lembrete:'Queda Suave: cai 18 m por rodada, sem dano de queda', dur:{tipo:'rodadas', n:10}}, alvos);
}
/* nome do alvo para o efeito: personagem pela ficha, monstro pelo token do combate */
function nomeDe(tid, r){
  const [t, id] = String(tid).split(/:(.*)/);
  if (t === 'pj'){ const c = M.chars().find(x => x.id === id); return c ? c.nome : ''; }
  const m = (M.monsDe(r.mid || M.midAtivo()) || []).find(x => x.id === id); return m ? m.nome : '';
}
function contraHtml(){
  R.contra = R.contra.filter(x => Date.now() - x.at < 10 * 60e3);
  return R.contra.map(x => {
    const mons = (M.monsDe(x.mid) || []).filter(t => !t.caido);
    if (x.res) return `<div class="cmb-alerta" role="status"><b>✨ Contramágica de ${h(x.nome)}: ${h(x.res.nome)} tirou ${h(x.res.total)} na resistência de Constituição (CD ${h(x.cd)}).
      ${x.res.ok ? 'Passou: a magia acontece.' : 'Falhou: a magia não acontece (e o espaço não é gasto).'}${x.res.lend ? ' 👑 Resistência Lendária.' : ''}</b>${!x.res.ok && M.lendBotao ? M.lendBotao(x.mid, x.res.id, 'contra', x.id) : ''}<button class="btn sm" data-reac="contra-x" data-id="${h(x.id)}">Fechar</button></div>`;
    return `<div class="cmb-alerta" role="alert"><b>✨ ${h(x.nome)} usou Contramágica (CD ${h(x.cd)}). Quem estava conjurando?</b>
      <span class="row" style="gap:6px;flex-wrap:wrap">${mons.length ? `<select class="btn sm" data-contra-mon="${h(x.id)}" aria-label="Quem estava conjurando">${mons.map(t => `<option value="${h(t.id)}">${h(t.nome)}</option>`).join('')}</select>
      <button class="btn sm pri" data-reac="contra-rolar" data-id="${h(x.id)}">🎲 Resistência de Constituição</button>` : '<span class="small muted">Sem monstros no combate: role a resistência pela ficha de quem conjurava.</span>'}
      <button class="btn sm" data-reac="contra-x" data-id="${h(x.id)}">Fechar</button></span>
      <div class="small muted" style="flex-basis:100%">Se o conjurador falhar, a magia dele não acontece e o espaço não é gasto. Conjurador personagem: peça a resistência dele.</div></div>`;
  }).join('');
}
const contraFalha = id => { const x = R.contra.find(y => y.id === id); return x && x.res && !x.res.ok ? x : null; };
const contraPassou = id => { const x = contraFalha(id); if (x){ x.res.ok = true; x.res.lend = true; M.render(); } };
function contraRolar(id){
  const x = R.contra.find(y => y.id === id); if (!x) return;
  const sel = document.querySelector(`[data-contra-mon="${id}"]`), t = (M.monsDe(x.mid) || []).find(m => m.id === (sel ? sel.value : ''));
  if (!t){ M.toast('Escolha quem estava conjurando.'); return; }
  const r = M.rolarRes(x.mid, t.nome, 'CON', M.salvaMon(t.en, 'CON'), x.cd);
  x.res = {id:t.id, nome:t.nome, total:r ? r.total : '?', ok:!!(r && r.total >= x.cd)}; M.render();
}

/* ---------- Bruxaria (Hex) e Marca do Caçador (Hunter's Mark): a marca fica no alvo ----------
   Conjurada com alvo (pedido de jogada), o QG do mestre põe o efeito no alvo, ligado à concentração de quem conjurou
   (op.juntarConc do mesa-efeitos.js): acaba junto com ela. Espera a concentração entrar (até 20 s); sem ela, dura 1 hora. */
const MARCAS = {
  'Hex':{ico:'🕯️', dano:'1d6 necrótico', desc:n => `${n} causa +1d6 de dano necrótico sempre que acerta esta criatura com uma jogada de ataque. Ela tem desvantagem nos testes do atributo que ${n} escolheu. Se ela cair a 0 PV, ${n} pode mudar a marca de alvo (ação bônus).`},
  "Hunter's Mark":{ico:'🎯', dano:'1d6 de energia', desc:n => `${n} causa +1d6 de dano de Energia sempre que acerta esta criatura com uma jogada de ataque, e tem vantagem em Sabedoria (Percepção ou Sobrevivência) para encontrá-la. Se ela cair a 0 PV, ${n} pode mudar a marca de alvo (ação bônus).`}
};
R.marcasPend = [];
/* a lista sai antes de aplicar: aplicar redesenha a tela, que chama marcar() de novo (antes reaplicava sem parar) */
function marcar(){
  if (R.marcando || !R.marcasPend.length) return;
  const L = R.marcasPend; R.marcasPend = []; R.marcando = true;
  try { R.marcasPend.push(...L.filter(p => {
    const c = M.chars().find(x => x.id === p.r.charId); if (!c) return false;
    const nomeM = p.r.magia || (p.en === 'Hex' ? 'Bruxaria' : 'Marca do Caçador');
    /* espera a concentração DESTA magia ("Concentrando: Bruxaria"): juntar numa antiga faria a marca sumir quando a nova entrasse */
    const conc = (M.concDe(c.id) || []).some(e => e.nome === 'Concentrando: ' + nomeM); if (!conc && Date.now() - p.at < 20e3) return true;
    const mid = p.r.mid || M.midAtivo(), X = MARCAS[p.en];
    const alvos = (p.r.alvos || []).map(tid => M.efAlvo(tid, nomeDe(tid, p.r), mid)).filter(Boolean); if (!alvos.length) return false;
    M.efAplicar({tipo:'efeito', nome:`${nomeM} de ${c.nome}`, acao:'marca', ico:X.ico, visivel:true, origem:{id:c.id, nome:c.nome},
      desc:X.desc(c.nome), lembrete:`${c.nome}: +${X.dano} nos acertos contra esta criatura`,
      ...(conc ? {conc:{charId:c.id, nome:c.nome}, dur:{tipo:'indefinida'}} : {dur:{tipo:'minutos_horas', n:60}})}, alvos, {juntarConc:true});
    return false; })); } finally { R.marcando = false; }
}

/* +1d6 nos acertos de quem marcou (2d6 no crítico): necrótico na Bruxaria, energia na Marca do Caçador.
   marcaDe(quem atacou, 'mon:<token>') = a marca dele nesse alvo ou null; somarMarca(r, tid) põe a parte a mais na rolagem (pedido com alvo, mesa-jogada.js) */
function marcaDe(charId, tid){
  const id = String(tid || '').replace(/^mon:/, ''); if (!charId || !id) return null;
  const e = (M.efsMon(id) || []).find(x => x.acao === 'marca' && x.origem && x.origem.id === charId); if (!e) return null;
  const hex = /^Bruxaria/i.test(e.nome || ''); return {rot:hex ? 'Bruxaria' : 'Marca do Caçador', ico:e.ico || (hex ? '🕯️' : '🎯'), tipo:hex ? 'necrótico' : 'energia'};
}
function somarMarca(r, tid){
  if (!r || r.marca || r.semAtaque || !r.charId || !(r.danoN > 0)) return false;
  const mk = marcaDe(r.charId, tid); if (!mk) return false;
  const f = r.nat >= (r.critMin || 20) ? '2d6' : '1d6', F = M.rollFormula(f), n = F ? F.total : 0;
  const ps = r.danoPartes && r.danoPartes.length ? r.danoPartes.slice() : [{n:r.danoN, tipo:r.danoTipo || ''}];
  r.danoPartes = [...ps, {n, tipo:mk.tipo}]; r.danoN = (+r.danoN || 0) + n; r.marca = {tid, n, rot:mk.rot};
  r.extra = (r.extra || '') + ` + ${mk.ico} ${mk.rot} ${f} [${(F ? F.dados : []).join(', ')}] = ${n} ${mk.tipo} (total ${r.danoN})`;
  return true;
}

/* ---------- telas ---------- */
/* jogador: avisos dos personagens dele (alertasJog do mesa.html) */
function alertasJog(){
  if (M.mestre()) return [];
  const out = [], agora = Date.now();
  Object.entries(M.combates()).forEach(([mid, doc]) => {
    if (!doc || !doc.ativo) return;
    (doc.gat || []).forEach(g => {
      if (R.fora[g.id] || agora - (g.at || 0) > VALE || (g.vez || '') !== (doc.vez || '')) return;
      const c = M.chars().find(x => x.id === g.pj); if (!c || !M.isMine(c) || c.ownerId !== M.myId()) return;
      const r = M.reacao(c); if (r && r.usada) return;
      const nao = `<button class="btn sm" data-reac="nao" data-g="${h(g.id)}">Agora não</button>`;
      if (g.tipo === 'escudo') out.push({id:c.id, k:'reacao', ic:'🛡️', txt:`${h(g.de)} acertou ${h(c.nome)} (${h(g.total)} contra CA ${h(g.ca)}). Escudo Arcano (+5 na CA) faz errar: usar a reação?`,
        btn:`<button class="btn pri" data-reac="escudo" data-g="${h(g.id)}" data-mid="${h(mid)}" data-sim="1">🛡️ Usar Escudo Arcano</button> <button class="btn sm" data-reac="escudo" data-g="${h(g.id)}" data-mid="${h(mid)}" data-sim="0">Não usar</button>`});
      else if (g.tipo === 'defesa') out.push({id:c.id, k:'reacao', ic:g.ico || '↩️', txt:`${h(g.de)} acertou ${g.aliado ? h(g.alvoNome) + ', a 1,5 m de ' + h(c.nome) : h(c.nome)} (${h(g.n)} de dano). ${h(g.rot)} ${g.metade ? 'corta o dano à metade' : 'reduz ' + h(g.formula)}: usar a reação?`,
        btn:`<button class="btn pri" data-reac="def" data-g="${h(g.id)}" data-mid="${h(mid)}" data-sim="1">${g.ico || '↩️'} Usar ${h(g.rot)}</button> <button class="btn sm" data-reac="def" data-g="${h(g.id)}" data-mid="${h(mid)}" data-sim="0">Não usar</button>`});
      else if (g.tipo === 'trovao') out.push({id:c.id, k:'reacao', ic:'⚡', txt:`${h(g.de)} causou ${h(g.n)} de dano em ${h(c.nome)}. Reação: Trovão da Tempestade (1d8 trovejante)?`,
        btn:(g.alvos || []).slice(0, 4).map(a => `<button class="btn pri" data-reac="trovao" data-g="${h(g.id)}" data-mid="${h(mid)}" data-tid="${h(a.tid)}">⚡ em ${h(a.nome)}</button>`).join(' ') + ' ' + nao});
      else if (g.tipo === 'retal'){ const A = (M.derive(c).ataques || []).filter(a => !a.dist).sort((a, b) => (a.fixo ? 1 : 0) - (b.fixo ? 1 : 0) || b.atk - a.atk).slice(0, 3);
        out.push({id:c.id, k:'reacao', ic:'😤', txt:`${h(g.de)} causou ${h(g.n)} de dano em ${h(c.nome)}. Reação: Retaliação (ataque corpo a corpo contra quem está a 1,5 m)?`,
          btn:A.map(a => `<button class="btn pri" data-reac="retal" data-g="${h(g.id)}" data-mid="${h(mid)}" data-w="${h(a.id)}">😤 ${h(a.nome)}</button>`).join(' ') + ' ' + nao}); }
      else if (g.tipo === 'dano') out.push({id:c.id, k:'reacao', ic:'🔥', txt:`${h(g.de)} causou ${h(g.n)} de dano em ${h(c.nome)}. Reação: ${h(g.magia)}?`,
        btn:`<button class="btn pri" data-reac="dano" data-g="${h(g.id)}" data-mid="${h(mid)}">🔥 Usar ${h(g.magia)}</button> ${nao}`});
      else if (g.tipo === 'ado'){
        const A = (M.derive(c).ataques || []).filter(a => !a.dist).sort((a, b) => (a.fixo ? 1 : 0) - (b.fixo ? 1 : 0) || b.atk - a.atk).slice(0, 3); /* armas primeiro, desarmado por último */
        out.push({id:c.id, k:'reacao', ic:'🗡️', txt:`${h(g.alvo.nome)} saiu do alcance de ${h(c.nome)}: ataque de oportunidade (reação)?`,
          btn:A.map(a => `<button class="btn pri" data-reac="ado" data-g="${h(g.id)}" data-mid="${h(mid)}" data-w="${h(a.id)}">🗡️ ${h(a.nome)}</button>`).join(' ') + ' ' + nao}); }
    });
  });
  return out;
}
/* mestre: ataques de oportunidade dos monstros (no topo, junto dos pedidos de jogada) */
function doMestre(){
  if (!M.mestre()) return '';
  try { vigiar(); } catch (e){ console.warn('reações: vigiar', e); }
  R.avisos = R.avisos.filter(a => Date.now() - a.at < VALE && M.cmbAtivo(a.mid));
  return contraHtml() + R.avisos.map(a => { const L = ataquesMon(a.mon.en);
    return `<div class="cmb-alerta" role="alert"><b>🗡️ ${h(a.pj.nome)} saiu do alcance de ${h(a.mon.nome)}: ataque de oportunidade (reação do monstro)?${M.escolheu && M.escolheu(a.pj.id, 'taticas', 'Escapar da Horda') ? ' Com desvantagem: Escapar da Horda.' : ''}</b>
      <span class="row" style="gap:6px;flex-wrap:wrap">${L.map((l, i) => { const n = l.indexOf('. '); return `<button class="btn sm pri" data-reac="mon" data-a="${h(a.id)}" data-i="${i}">🎲 ${h(n > 0 && n < 70 ? l.slice(0, n) : 'Ataque')}</button>`; }).join('')}
      ${L.length ? '' : '<span class="small muted">A ficha não tem ataque corpo a corpo que o QG consiga rolar: role pela ficha.</span>'}<button class="btn sm" data-reac="ignorar" data-a="${h(a.id)}">Ignorar</button></span></div>`; }).join('');
}

document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('[data-reac]'); if (!b) return;
  const a = b.dataset.reac;
  if (a === 'nao'){ R.fora[b.dataset.g] = 1; guardar('-fora', R.fora); M.render(); return; }
  if (a === 'contra-rolar'){ contraRolar(b.dataset.id); return; }
  if (a === 'contra-x'){ R.contra = R.contra.filter(x => x.id !== b.dataset.id); M.render(); return; }
  if (a === 'escudo'){ const doc = M.combates()[b.dataset.mid] || {}, g = (doc.gat || []).find(x => x.id === b.dataset.g); if (!g) return;
    const c = M.chars().find(x => x.id === g.pj); if (!c) return; R.fora[g.id] = 1; guardar('-fora', R.fora);
    gastarEscudo(c, g.rid, b.dataset.sim === '1').then(okk => { if (okk) M.toast(b.dataset.sim === '1' ? '🛡️ Escudo Arcano: +5 na CA. O mestre vê na hora.' : 'Sem Escudo Arcano: o mestre aplica o dano.'); M.render(); }); return; }
  if (a === 'usar'){ const c = M.chars().find(x => x.id === b.dataset.id); if (c) usarGenerico(c, b.dataset.n); return; }
  if (a === 'def' || a === 'trovao' || a === 'retal'){ const doc = M.combates()[b.dataset.mid] || {}, g = (doc.gat || []).find(x => x.id === b.dataset.g); if (!g) return;
    const c = M.chars().find(x => x.id === g.pj); if (!c) return; R.fora[g.id] = 1; guardar('-fora', R.fora);
    if (a === 'def') usarDefesa(c, g, g.rid, b.dataset.sim === '1').then(okk => { if (okk) M.toast(b.dataset.sim === '1' ? g.rot + ': o mestre vê na hora.' : 'Sem reação: o mestre aplica o dano.'); M.render(); });
    else if (a === 'trovao') usarTrovao(c, {...g, mid:b.dataset.mid}, b.dataset.tid).then(() => M.render());
    else M.iniciar(c, {tipo:'arma', ref:b.dataset.w, forma:'', reacao:true, sel:(g.alvos || []).length === 1 ? {[g.alvos[0].tid]:1} : {}});
    return; }
  if (a === 'def-m'){ const q = M.chars().find(x => x.id === b.dataset.q), t = M.chars().find(x => x.id === b.dataset.t); if (!q || !t) return;
    let E = R.esp[b.dataset.rid];
    const o = (E && E.ops.find(x => x.k === b.dataset.k && x.quem === q.id)) || defesas({id:t.id, nome:t.nome, ca:+b.dataset.ca || 0}, M.rolagem(b.dataset.rid), b.dataset.mid).find(x => x.k === b.dataset.k && x.quem === q.id);
    if (!o) return;
    if (!E) E = R.esp[b.dataset.rid] = {rid:b.dataset.rid, cid:t.id, nome:t.nome, mid:b.dataset.mid, n:+b.dataset.n || 0, de:'', at:Date.now(), ops:[o], nao:{}};
    usarDefesa(q, o, b.dataset.rid, true).then(() => M.render()); return; }
  if (a === 'escudo-m'){ const c = M.chars().find(x => x.id === b.dataset.t); if (!c) return;
    if (!R.esp[b.dataset.rid]) R.esp[b.dataset.rid] = {rid:b.dataset.rid, cid:c.id, mid:b.dataset.mid, at:Date.now()};
    R.esp[b.dataset.rid].fim = true;
    gastarEscudo(c, b.dataset.rid, true).then(okk => { if (!okk) return; M.dano.errou(b.dataset.rid); efeitoEscudo(c); M.toast(`🛡️ ${c.nome} usou Escudo Arcano: o ataque errou.`); M.render(); }); return; }
  if (a === 'dano' || a === 'ado'){
    const doc = M.combates()[b.dataset.mid] || {}, g = (doc.gat || []).find(x => x.id === b.dataset.g); if (!g) return;
    const c = M.chars().find(x => x.id === g.pj); if (!c) return;
    R.fora[g.id] = 1; guardar('-fora', R.fora);
    if (a === 'dano'){ const sel = g.alvos && g.alvos.length === 1 ? {[g.alvos[0].tid]:1} : {};
      M.iniciar(c, {tipo:'magia', ref:g.magia, slot:'', gastar:true, circLivre:0, reacao:true, sel}); }
    else M.iniciar(c, {tipo:'arma', ref:b.dataset.w, forma:'', reacao:true, sel:{[g.alvo.tid]:1}});
    return;
  }
  const x = R.avisos.find(y => y.id === b.dataset.a); if (!x) return;
  R.avisos = R.avisos.filter(y => y !== x);
  if (a === 'mon'){ const l = ataquesMon(x.mon.en)[+b.dataset.i]; R.monUsou[x.mid + '|' + x.mon.mid] = x.rod; guardar('-mon', R.monUsou); if (l) M.rolarMon(x.mon.en, x.mon.nome, l); }
  M.render();
});

return {contraFalhou:id => !!contraFalha(id), contraPassou, marcaDe, somarMarca, listaFicha, usarGenerico, reacoesDe, escudoSegura, escudoLinha, vigiar, alcPj, alcMon, saiu, desengajado, dano, movido, chegouSai, alertasJog, doMestre, ataquesMon, teste:{R, gravarGat, magiaReacDano, contraRolar}};
};
