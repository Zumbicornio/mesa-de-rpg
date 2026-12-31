/* ================= AÇÕES NO ALVO (DOCUMENTOS/acoes-no-alvo.md) =================
   1. Painel do alvo: na vez dele em combate, o jogador toca num inimigo e vê o que pode fazer contra ele, em quatro grupos
      (Ataques, Magias, Itens, Ações), cada opção já conferida para aquele alvo. No celular o painel sobe de baixo; no computador fica no meio.
      Escolher uma opção abre o pedido de jogada (mesa-jogada.js) com o alvo marcado.
   2. Ações de combate com regra (SRD 5.2.1): pedido tipo 'acao' {ref:<ação>, opc, per, texto}; o mestre aprova e a Mesa aplica:
      Agarrar e Empurrar (resistência de FOR ou DES do alvo, a melhor, contra CD 8 + FOR + proficiência), Ajudar no ataque, Esquivar,
      Disparada, Desengajar, Esconder (Furtividade CD 15), Buscar, Preparar e Escapar do agarrão.
      Desde 26/12 (conferência das regras): Ajudar num teste (num aliado: vantagem no próximo teste de uma perícia em que você tem proficiência,
      efeito acao:'ajudaTeste' com per, que sai quando ele rola essa perícia), Influenciar (Carisma ou Adestrar Animais numa criatura), Estudar
      (Inteligência), Magia (outra: magia fora da lista, item ou traço mágico, com texto) e Usar um objeto (com texto).
   Criado por window.MESA_JOGADA, que passa as próprias funções em J. Nada é gravado aqui: o pedido vai pelo banco das jogadas. */
window.MESA_ACOES = function(M, J){
'use strict';
const h = M.h, TAM = ['Miúdo', 'Pequeno', 'Médio', 'Grande', 'Enorme', 'Imenso'];
const sg = n => (n >= 0 ? '+' : '−') + Math.abs(n);
const AJUDA_TXT = 'O próximo ataque de um aliado contra ele tem vantagem.';

/* ---------- catálogo ---------- */
const AC = {
  agarrar:{rot:'Agarrar', ico:'✊', alvo:true, rola:true, desc:'Ataque desarmado: o alvo faz resistência de Força ou Destreza (a melhor dele) contra a sua CD. Falhou: fica Agarrado.'},
  empurrar:{rot:'Empurrar', ico:'🫸', alvo:true, rola:true, opc:[['longe', 'Empurrar 1,5 m'], ['caido', 'Derrubar']], desc:'Ataque desarmado: o alvo faz resistência de Força ou Destreza contra a sua CD. Falhou: vai 1,5 m para trás ou fica Caído, como você escolher.'},
  ajudar:{rot:'Ajudar no ataque', ico:'🤝', alvo:true, desc:'Você distrai um inimigo a até 1,5 m: o próximo ataque de um aliado contra ele tem vantagem. Vale até o início do seu próximo turno.'},
  esquivar:{rot:'Esquivar', ico:'🛡️', desc:'Até o início do seu próximo turno: ataques contra você têm desvantagem (se você vê o atacante) e você tem vantagem em resistências de Destreza.'},
  disparada:{rot:'Disparada', ico:'💨', desc:'Neste turno você ganha deslocamento extra igual ao seu deslocamento.'},
  desengajar:{rot:'Desengajar', ico:'🏃', desc:'Neste turno o seu movimento não provoca ataques de oportunidade.'},
  esconder:{rot:'Esconder', ico:'🫥', rola:true, desc:'Furtividade contra CD 15, com escuridão densa ou cobertura de três quartos e fora da vista dos inimigos. Passou: fica Invisível enquanto escondido.'},
  buscar:{rot:'Buscar', ico:'🔎', rola:true, per:['percepcao', 'intuicao', 'medicina', 'sobrevivencia'], desc:'Teste de Sabedoria para notar algo que não é óbvio: Percepção (criatura ou objeto escondido), Intuição (o que alguém pensa), Medicina (ferimento ou doença) ou Sobrevivência (rastros).'},
  preparar:{rot:'Preparar', ico:'⏱️', txt:{rot:'Gatilho e ação', ph:'Ex.: se o orc abrir a porta, ataco com a espada', falta:'Escreva o gatilho e a ação que você vai preparar.'}, desc:'Diga o gatilho e o que vai fazer. Quando o gatilho acontecer, você usa a reação. Vale até o início do seu próximo turno.'},
  escapar:{rot:'Escapar do agarrão', ico:'🔓', rola:true, per:['atletismo', 'acrobacia'], so:'agarrado', desc:'Atletismo ou Acrobacia contra a CD de fuga de quem agarra (o mestre diz a CD).'},
  surto:{rot:'Surto de Ação', ico:'⚡', so:'surto', desc:'Uma ação a mais neste turno, que não pode ser a ação Magia. Só um por turno; volta no descanso curto ou longo.'},
  /* conferência das regras de 26/12 (SRD 5.2.1: Help, Influence, Study, Magic, Utilize) */
  ajudaTeste:{rot:'Ajudar num teste', ico:'🙌', alvo:'pj', perDe:c => (M.derive(M.efetiva(c)).skills || []).filter(s => s.prof).map(s => s.k), desc:'Num aliado: escolha uma perícia em que você tem proficiência. O próximo teste dele com essa perícia tem vantagem. Vale até o início do seu próximo turno.'},
  influenciar:{rot:'Influenciar', ico:'🗣️', alvo:true, rola:true, per:['persuasao', 'enganacao', 'intimidacao', 'atuacao', 'adestrar'], desc:'Teste de Carisma (Persuasão, Enganação, Intimidação ou Atuação) ou de Adestrar Animais para mudar a atitude de uma criatura. O mestre diz a CD e como ela reage.'},
  estudar:{rot:'Estudar', ico:'📚', rola:true, per:['arcanismo', 'historia', 'investigacao', 'natureza', 'religiao'], desc:'Teste de Inteligência para lembrar ou descobrir algo: Arcanismo, História, Investigação, Natureza ou Religião. O mestre diz o que você descobre.'},
  acaoMagia:{rot:'Magia (outra)', ico:'🪄', txt:{rot:'O que vai fazer', ph:'Ex.: ativo o amuleto que achei na cripta', falta:'Escreva a magia, o item ou o traço mágico que vai usar.'}, desc:'Conjurar uma magia que não está na lista, ativar um item mágico ou usar um traço mágico. Gasta a ação (não pode ser a do Surto de Ação).'},
  usar:{rot:'Usar um objeto', ico:'🧰', txt:{rot:'Qual objeto e para quê', ph:'Ex.: puxo a alavanca que abre a grade', falta:'Escreva qual objeto vai usar e para quê.'}, desc:'Usar um objeto comum que pede uma ação: puxar uma alavanca, acender uma lanterna, passar um item para alguém.'}
};
const ALVO = ['agarrar', 'empurrar', 'ajudar', 'ajudaTeste', 'influenciar'], PROPRIAS = ['esquivar', 'disparada', 'desengajar', 'esconder', 'buscar', 'estudar', 'preparar', 'acaoMagia', 'usar', 'escapar', 'surto'];
/* perícias que a ação deixa escolher (lista fixa ou as da ficha) */
const perDe = (A, c) => A.perDe ? (c ? A.perDe(c) : []) : (A.per || null);
const agarrado = c => (M.efs('pj:' + c.id) || []).some(e => e.k === 'agarrado');
const temSurto = c => M.feats(c).includes('Surto de Ação');
const proprias = c => PROPRIAS.filter(k => AC[k].so === 'agarrado' ? agarrado(c) : AC[k].so === 'surto' ? temSurto(c) : true);

/* ---------- ação e ação bônus do turno (SRD 5.2.1) ----------
   Só na vez do personagem em combate. Conta os pedidos deste turno (p.turno = a vez dele): os pendentes pelo custo de agora,
   os aprovados pelo p.gasto gravado ao aprovar. Recusado e cancelado não gastam. O mestre pode aprovar mesmo passando do limite (só avisa).
   Custo: arma, Agarrar e Empurrar = um ataque da ação de Ataque (Ataque Extra: 2, 3 ou 4 por ação); arma Leve depois de atacar com outra Leve
   = ação bônus; magia pelo tempo de conjuração (reação não conta); item (ação Magia) e as outras ações = ação; Disparada, Desengajar e Esconder
   gastam a ação bônus com Ação Ardilosa enquanto ela estiver livre (depois, a ação); Surto de Ação dá mais uma ação (não a ação Magia), um por turno.
   Espaço de magia: um por turno.
   Ação bônus gasta fora dos pedidos, sem aprovação (Entrar em Fúria, acender ou apagar a Língua Flamejante): fica no estado do personagem,
   estado/<dono>.chars[ficha].turnoBonus = {ch (a vez dele, como p.turno), n, o (o que gastou)}, e entra na conta do turno. */
const ARDIL = ['disparada', 'desengajar', 'esconder'];
/* na Forma Selvagem vale o Ataque Múltiplo da fera (mesa-forma.js) */
const nAtaques = c => { const f = M.feats(c), F = M.derive(M.efetiva(c)).forma; if (F) return Math.max(F.multi || 1, f.includes('Ataque Extra') ? 2 : 1); return f.includes('Três Ataques Extras') ? 4 : f.includes('Dois Ataques Extras') ? 3 : f.includes('Ataque Extra') ? 2 : 1; };
const atqDe = (c, ref) => (M.derive(M.efetiva(c)).ataques || []).find(x => x.id === ref) || null;
/* arma do pacto do Bruxo (mesa-pacto.js): com a Lâmina Sedenta, 2 ou 3 ataques por ação, só com ela; 0 = não é a arma do pacto */
const lamN = (c, ref) => { const a = M.lamina ? M.lamina(c) : null; return a && a.ref === ref ? a.n : 0; };
const leve = (c, ref) => { const a = atqDe(c, ref); return !!a && !a.dist && (a.props || []).includes('leve'); };
/* a arma do ataque extra (ação bônus): outra Leve ou, com o talento Combatente com Duas Armas, uma corpo a corpo sem Duas Mãos */
const segunda = (c, ref) => { if (leve(c, ref)) return true; const a = atqDe(c, ref); return !!a && ref !== '_desarmado' && !a.dist && !(a.props || []).includes('duas mãos') && !!M.talento && M.talento(c, 'Combatente com Duas Armas'); };
/* propriedade Recarga (regras de 2024): a arma só dispara uma munição por ação, ação bônus ou reação, mesmo com Ataque Extra.
   Especialista em Besta ignora a Recarga das bestas. Devolve o id do ataque (a arma) ou '' */
const recarga = (c, ref) => { const a = atqDe(c, ref); if (!a || !(a.props || []).includes('recarga')) return '';
  return /^besta/.test(a.base || '') && M.talento && M.talento(c, 'Especialista em Besta') ? '' : ref; };
/* custo sem olhar o turno: {k:'atq'|'acao'|'bonus'|'reacao'|'', mag, circ, leve, rec, ardil, surto} */
function custoBase(q, c){
  if (q.reacao) return {k:'reacao'}; /* ataque de oportunidade e magia por gatilho (mesa-reacoes.js) */
  if (q.tipo === 'arma') return {k:'atq', leve:leve(c, q.ref), segunda:segunda(c, q.ref), rec:recarga(c, q.ref), lam:lamN(c, q.ref)};
  if (q.tipo === 'item') return {k:'acao', mag:1};
  if (q.tipo === 'acao') return q.ref === 'surto' ? {k:'', surto:1} : q.ref === 'agarrar' || q.ref === 'empurrar' ? {k:'atq'}
    : {k:'acao', ardil:ARDIL.includes(q.ref), ...(q.ref === 'acaoMagia' ? {mag:1} : {})};
  if (q.tipo === 'magia'){ const m = M.magia(q.ref), t = String(m && m.tempo || '');
    return {k:/^rea/i.test(t) ? 'reacao' : /^ação b[ôo]nus/i.test(t) ? 'bonus' : 'acao', mag:1, circ:!!m && +m.circ > 0 && q.gastar !== false}; }
  return {k:''};
}
/* o custo no estado S do turno: {...base, rot (o que gasta), nao (passou do limite), lem} */
function decide(S, b, c){
  const g = {...b}, livreA = S.acao < S.acoes, livreB = S.bonus < 1;
  if (b.circ && S.magC) return {...g, rot:'espaço de magia', nao:'já gastou um espaço de magia neste turno (só truque)'};
  if (b.surto) return S.surto ? {...g, rot:'', nao:'Surto de Ação: só um por turno'} : {...g, rot:'nada (dá uma ação a mais)'};
  if (b.k === 'atq'){
    const tn = S.tn || S.n, na = b.lam > S.n ? b.lam : S.n; /* tn = ataques da ação em curso; na = da ação nova com esta arma */
    if (S.atq > 0 && (!S.soLam || b.lam)){ if (b.rec && S.recs.includes(b.rec)) return {...g, rot:`ataque ${tn - S.atq + 1} de ${tn} da ação de Ataque`, nao:'Recarga: esta arma só dispara uma vez por ação (os outros ataques precisam ser com outra arma)'};
      return {...g, rot:`ataque ${tn - S.atq + 1} de ${tn} da ação de Ataque`}; }
    if (livreA) return {...g, nova:1, ...(na > S.n ? {n:na, soLam:1} : {}), rot:na > 1 ? `a ação de Ataque (${na} ataques${na > S.n ? ' com a arma do pacto' : ''})` : 'a ação de Ataque', ...(b.rec && na > 1 ? {lem:'Recarga: só um disparo desta arma nesta ação; os outros ataques, com outra arma'} : {})};
    if (b.segunda && S.leve && livreB && !S.mao) return {...g, k:'bonus', mao:1, rot:'a ação bônus (outra arma Leve)', lem:'Ataque extra com outra arma Leve: sem o modificador de atributo no dano (a não ser que seja negativo)'};
    if (S.atq > 0) return {...g, rot:'a ação', nao:'os outros ataques desta ação são só com a arma do pacto (Lâmina Sedenta)'};
    /* tentou a segunda arma, mas uma das duas não é Leve: diz por quê (caso real de 28/12: espada longa e espada curta) */
    return {...g, rot:'a ação', nao:'ação já usada neste turno' + (S.mao || !(b.leve || S.leve) ? '' : S.leve && b.segunda ? '. O ataque extra com a outra arma usa a ação bônus, que também já foi gasta' : '. O ataque extra com a ação bônus só vale quando as duas armas são Leves, e ' + (b.leve ? 'a do primeiro ataque não é' : 'esta não é'))};
  }
  if (b.k === 'acao'){
    if (livreA && b.mag && S.acao >= 1) return {...g, rot:'a ação', nao:'a ação do Surto de Ação não pode ser a ação Magia'};
    /* Ação Ardilosa: a ação bônus vai primeiro, para a ação ficar livre para atacar (pedido de 23/12) */
    if (b.ardil && livreB && M.feats(c).includes('Ação Ardilosa')) return {...g, k:'bonus', rot:'a ação bônus (Ação Ardilosa)'};
    if (livreA) return {...g, rot:'a ação'};
    return {...g, rot:'a ação', nao:'ação já usada neste turno'};
  }
  if (b.k === 'bonus') return livreB ? {...g, rot:'a ação bônus'} : {...g, rot:'a ação bônus', nao:'ação bônus já usada neste turno'};
  if (b.k === 'reacao') return {...g, rot:'a reação'};
  return {...g, rot:''};
}
function gasta(S, g){
  if (!g) return;
  if (g.k === 'atq'){ if (g.nova || S.atq <= 0){ S.acao++; S.tn = g.n || S.n; S.atq = S.tn - 1; S.soLam = !!g.soLam; S.recs = []; } else S.atq--; if (g.leve) S.leve = 1; if (g.rec) S.recs.push(g.rec); }
  else if (g.k === 'acao') S.acao++;
  else if (g.k === 'bonus'){ S.bonus++; if (g.mao) S.mao = 1; }
  if (g.surto){ S.acoes++; S.surto = 1; }
  if (g.circ) S.magC = 1;
}
/* estado do turno do personagem (null fora da vez dele). antes = conta só o que foi pedido antes deste pedido */
function turno(c, antes){
  const ch = J.chave(c); if (!ch) return null;
  const S = {n:nAtaques(c), tn:0, soLam:false, acao:0, acoes:1, bonus:0, atq:0, leve:0, mao:0, surto:0, magC:0, recs:[]};
  { const t = (M.estBruto(c) || {}).turnoBonus; if (t && t.ch === ch) S.bonus += +t.n || 0; }
  J.todos().filter(p => p.charId === c.id && p.turno === ch && !p.fora && (!antes || (p.id !== antes.id && (p.at || 0) <= (antes.at || 0)))
      && (J.vivo(p) || (p.gasto && (p.status === 'feito' || p.status === 'visto'))))
    .sort((a, b) => (a.at || 0) - (b.at || 0)).forEach(p => gasta(S, J.vivo(p) ? decide(S, custoBase(p, c), c) : p.gasto));
  return S;
}
/* reação: uma por janela (mesa-jogada.js chaveReac; volta no começo do turno do personagem). Conta os pedidos com p.reac da janela,
   pendentes ou aprovados. antes = conta só os pedidos feitos antes deste. {ch, n, usada, por:[o que gastou]} ou null fora de combate */
function reacao(c, antes){
  const ch = c && J.chaveReac ? J.chaveReac(c) : ''; if (!ch) return null;
  const L = J.todos().filter(p => p.charId === c.id && p.reac === ch && (J.vivo(p) || p.status === 'feito' || p.status === 'visto')
    && (!antes || (p.id !== antes.id && (p.at || 0) <= (antes.at || 0))));
  /* reação gasta sem pedido (Escudo Arcano pelo aviso, mesa-reacoes.js): estado/<dono>.chars[ficha].reacUsada = {ch, o} */
  const t = (M.estBruto(c) || {}).reacUsada, extra = t && t.ch === ch ? [t.o || 'reação'] : [];
  const por = [...L.map(p => p.rot || ''), ...extra];
  return {ch, n:por.length, usada:por.length >= 1, por};
}
/* já pediu ou fez um ataque com arma nesta vez? (o Ataque Imprudente se escolhe antes do primeiro) */
function jaAtacou(c){ const ch = J.chave(c); return !!ch && J.todos().some(p => p.charId === c.id && p.tipo === 'arma' && p.turno === ch && !p.fora && (J.vivo(p) || p.status === 'feito' || p.status === 'visto')); }
/* ação bônus fora dos pedidos: {ok, ch} (ch = '' fora da vez dele: não conta) e marca(e, ch, o), que grava no estado dentro do mudar */
function bonusLivre(c){ const ch = J.chave(c); if (!ch) return {ok:true, ch:''}; const S = turno(c); return {ok:!S || S.bonus < 1, ch}; }
function marca(e, ch, o){ if (!ch) return; const t = e.turnoBonus && e.turnoBonus.ch === ch ? e.turnoBonus : {ch, n:0, o:''}; e.turnoBonus = {ch, n:(+t.n || 0) + 1, o:[t.o, o].filter(Boolean).join(', ')}; }
const custo = (q, c, S) => { S = S === undefined ? turno(c) : S; return S ? decide(S, custoBase(q, c), c) : null; };
/* o custo que fica gravado no pedido aprovado (só o que conta para o turno) */
const gastoDe = g => g ? Object.fromEntries(Object.entries(g).filter(([k, v]) => v && ['k', 'nova', 'leve', 'rec', 'mao', 'surto', 'circ', 'n', 'soLam'].includes(k))) : null;
function resumo(S){
  const a = S.acoes - S.acao, L = [S.acoes > 1 ? `Ações: ${Math.max(0, a)} de ${S.acoes} livres` : a > 0 ? '🟢 Ação livre' : '⚫ Ação usada', S.bonus < 1 ? '🟢 Ação bônus livre' : '⚫ Ação bônus usada'];
  if (S.atq > 0) L.push(`⚔️ Falta${S.atq > 1 ? 'm' : ''} ${S.atq} ataque${S.atq > 1 ? 's' : ''} da ação de Ataque${S.soLam ? ' (com a arma do pacto)' : ''}`);
  if (S.magC) L.push('Espaço de magia já gasto');
  return L.join(' · ');
}

/* ---------- o que vai ser feito (como o plano das outras jogadas) ---------- */
function plano(q, c){
  const A = AC[q.ref]; if (!A) return null;
  const pl = perDe(A, c), opc = A.opc ? A.opc.find(o => o[0] === q.opc) || A.opc[0] : null, per = pl ? (pl.includes(q.per) ? q.per : pl[0] || '') : '';
  const det = A.rola && (q.ref === 'agarrar' || q.ref === 'empurrar') ? 'CD ' + M.cdAgarrar(c) : per ? M.pericia(per) : '';
  /* Ajudar num teste e Influenciar: sem distância fixa (quem ajuda ou fala precisa ser ouvido; o mestre decide) */
  const longe = q.ref === 'ajudaTeste' || q.ref === 'influenciar';
  return {c, acao:q.ref, A, opc:opc && opc[0], per, rot:A.ico + ' ' + A.rot + (opc ? ': ' + opc[1].toLowerCase() : ''), det, atk:false, modo:'acao',
    alc:A.alvo ? (longe ? {n:0, l:0, dist:false} : {n:1, l:1, dist:false}) : {n:0, l:0, pessoal:true}, max:1, trava:!!A.alvo, semAlvo:!A.alvo};
}
/* um alvo da ação: {nao (motivo para não dar), lem} */
function avalia(P, t){
  const lem = []; let nao = '';
  if (!P.A.alvo) return {nao, lem};
  if (P.A.alvo === 'pj'){ if (!t.pj) return {nao:'só em aliados', lem};
    if (ajudaTesteDe(t.tid)) lem.push('Já tem uma ajuda esperando'); return {nao, lem}; }
  if (t.pj || t.cria) return {nao:'só em inimigos', lem};
  if (P.acao === 'agarrar' || P.acao === 'empurrar'){
    if (t.en){ const ct = M.tamMon(t.en), cp = M.tamPj(P.c);
      if (ct > cp + 1) nao = `grande demais (${TAM[ct]}): só até um tamanho acima do seu`;
      const cond = P.acao === 'agarrar' ? 'Agarrado' : P.opc === 'caido' ? 'Caído' : '';
      if (cond && M.imuneMon(t.en, cond)) lem.push(`Imune a ${cond}: não adianta`); }
    if (P.acao === 'agarrar'){ if ((t.ks || []).includes('agarrado')) lem.push('Já está Agarrado'); lem.push('Precisa de uma mão livre'); }
    if (P.acao === 'empurrar' && P.opc === 'caido' && (t.caido || (t.ks || []).includes('caido'))) lem.push('Já está Caído');
    lem.push('Ocupa um dos ataques da ação de Ataque');
  }
  if (P.acao === 'ajudar' && ajuda(t.tid, '')) lem.push('Já tem uma ajuda esperando');
  return {nao, lem};
}
/* ajuda de outro personagem esperando no alvo (efeito "Ajudado") */
const ajuda = (tid, charId) => (M.efs(tid) || []).find(e => e.acao === 'ajuda' && !(e.origem && charId && e.origem.id === charId)) || null;
function gastarAjuda(tid, charId){ const e = ajuda(tid, charId); if (e) M.efRemover(e.id, 'ajuda usada no ataque de ' + ((M.chars().find(c => c.id === charId) || {}).nome || 'um aliado')); }
/* ajuda num teste esperando no aliado (efeito acao:'ajudaTeste', per); per = só a dessa perícia */
const ajudaTesteDe = (tid, per) => (M.efs(tid) || []).find(e => e.acao === 'ajudaTeste' && (!per || e.per === per)) || null;

/* campos do pedido no quadro de escolha (opção, perícia, texto); '' = não tem */
function campos(q, P){
  const A = P.A, pl = perDe(A, P.c); let s = '';
  if (A.opc) s += `<div class="row" style="gap:6px">${A.opc.map(([k, t]) => `<button type="button" class="btn sm${P.opc === k ? ' pri' : ''}" data-aco="opc" data-k="${k}" aria-pressed="${P.opc === k}">${h(t)}</button>`).join('')}</div>`;
  if (pl) s += pl.length ? `<label class="small">Perícia <select class="btn sm" style="width:auto" data-acoper>${pl.map(k => `<option value="${k}"${P.per === k ? ' selected' : ''}>${h(M.pericia(k))}</option>`).join('')}</select></label>`
    : '<span class="small" style="color:var(--orange)">Você não tem proficiência em nenhuma perícia para ajudar.</span>';
  if (A.txt){ const T = typeof A.txt === 'object' ? A.txt : {rot:'Gatilho e ação', ph:''};
    s += `<label class="small aco-txt">${h(T.rot)}<input id="aco-texto" maxlength="160" data-acotxt placeholder="${h(T.ph || '')}" value="${h(q.texto || '')}"></label>`; }
  return s;
}
const extras = (q, P) => ({opc:P.opc || '', per:P.per || '', texto:String(q.texto || '').trim().slice(0, 160)});
const valida = (q, P) => P.A.txt && !String(q.texto || '').trim() ? (P.A.txt.falta || 'Escreva o que vai fazer.')
  : P.A.perDe && !P.per ? 'Você não tem proficiência em nenhuma perícia para ajudar.' : '';
const rola = p => !!(AC[p.ref] && AC[p.ref].rola);

/* ---------- mestre: aprovar aplica a regra. Devolve {rs:[rolagens], res:'texto para o jogador'} ou {erro} ---------- */
async function aprovar(p, c, alvos, E){
  const A = AC[p.ref]; if (!A) return {erro:'Ação desconhecida.'};
  const eu = {tipo:'pj', id:c.id, nome:c.nome}, ori = {id:c.id, nome:c.nome}, ref = {id:'pj:' + c.id, nome:c.nome}, avisos = [];
  const efeito = (alvo, o, op) => { const r = M.efAplicar({tipo:'efeito', visivel:true, origem:ori, ...o}, [alvo], op || {}); if (r && r.erro) avisos.push(r.erro); else if (r && r.avisos) avisos.push(...r.avisos); return r; };
  const cond = (alvo, k, o) => { const r = M.efAplicar({tipo:'condicao', k, visivel:true, origem:ori, dur:{tipo:'indefinida'}, ...(o || {})}, [alvo]); if (r && r.erro) avisos.push(r.erro); else if (r && r.avisos) avisos.push(...r.avisos); return r; };
  const fim = (rs, res) => ({rs, res:res + (avisos.length ? ' (' + avisos.join(' ') + ')' : '')});
  const op = {para:c.ownerId, mid:p.mid};
  /* Ajudar num teste: o aliado ganha vantagem no próximo teste da perícia (lembrete e sugestão na rolagem; sai quando ele rola essa perícia) */
  if (A.alvo === 'pj'){
    const a = alvos[0]; if (!a || !a.tid || !a.tid.startsWith('pj:')) return {erro:'Escolha o aliado no pedido.'};
    const per = (perDe(A, c) || []).includes(p.per) ? p.per : ''; if (!per) return {erro:`${c.nome} não tem proficiência em ${p.per ? M.pericia(p.per) : 'nenhuma perícia'}: não dá para ajudar nesse teste.`};
    const al = (M.chars().find(x => 'pj:' + x.id === a.tid) || {}).nome || a.nome, pn = M.pericia(per);
    efeito(M.efAlvo(a.tid, al, p.mid), {acao:'ajudaTeste', per, nome:'Ajudado', ico:'🙌', desc:`${c.nome} ajudou (ação Ajudar): vantagem no próximo teste de ${pn}.`, lembrete:`vantagem no próximo teste de ${pn}`, dur:{tipo:'ate_inicio_turno', ref}});
    return fim([], `${al} tem vantagem no próximo teste de ${pn} (até o início do seu próximo turno).`);
  }
  if (A.alvo){
    const a = alvos[0]; if (!a || !a.tid || a.tid.startsWith('pj:')) return {erro:'Escolha o inimigo no pedido.'};
    const info = M.monEn(p.mid, a.tid) || {}, nome = info.nome || a.nome, alvo = M.efAlvo(a.tid, nome, p.mid);
    if (p.ref === 'influenciar'){ const per = A.per.includes(p.per) ? p.per : A.per[0], cd = Math.floor(+E.cd || 0);
      const r = M.teste(c, 'per:' + per, {...op, ...(cd > 0 ? {cd} : {})}); if (!r) return {erro:'A ficha não tem ' + M.pericia(per) + '.'};
      return fim([r], cd > 0 ? `${M.pericia(per)} ${r.total} contra CD ${cd}: ${r.ok ? 'conseguiu' : 'não conseguiu'}. O mestre diz como ${nome} reage.` : `${M.pericia(per)}: ${r.total}. O mestre diz como ${nome} reage.`); }
    if (p.ref === 'ajudar'){ efeito(alvo, {acao:'ajuda', nome:'Ajudado', ico:'🤝', desc:`${c.nome} distraiu este inimigo (ação Ajudar). ${AJUDA_TXT}`, lembrete:AJUDA_TXT, dur:{tipo:'ate_inicio_turno', ref}});
      return fim([], `${nome} está distraído: o próximo ataque de um aliado contra ele tem vantagem.`); }
    const cd = M.cdAgarrar(c), k = p.ref === 'agarrar' ? 'agarrado' : p.opc === 'caido' ? 'caido' : '', cnome = k === 'agarrado' ? 'Agarrado' : 'Caído';
    if (k && info.en && M.imuneMon(info.en, cnome)) return fim([], `${nome} é imune a ${cnome}: nada acontece.`);
    const F = M.resMon(info.en || '', 'FOR'), D = M.resMon(info.en || '', 'DES'), ab = D > F ? 'DES' : 'FOR';
    const r = M.rolarMon(p.mid, nome, ab, ab === 'DES' ? D : F, cd);
    if (r.ok) return fim([r], `${nome} passou na resistência: ${p.ref === 'agarrar' ? 'não foi agarrado' : 'não saiu do lugar'}.`);
    if (k){ cond(alvo, k); return fim([r], `${nome} falhou na resistência: está ${cnome}.`); }
    const e = M.tok() && M.tok().empurrar ? M.tok().empurrar(a.tid, 'pj:' + c.id) : {nao:'sem o mapa'};
    return fim([r], e.ok ? `${nome} falhou na resistência e foi empurrado 1,5 m${e.vao ? ', para dentro do vão' : ''}.` : `${nome} falhou na resistência e vai 1,5 m para trás (${e.nao}: o mestre move o token).`);
  }
  if (p.ref === 'surto'){ const r = M.recurso(c, 'surto'); if (!r || r.livres < 1) return {erro:`${c.nome} não tem mais usos de Surto de Ação (volta no descanso curto ou longo).`};
    await M.gastarRecurso(c, 'surto'); return fim([], `Surto de Ação: uma ação a mais neste turno (não pode ser a ação Magia). Restam ${r.livres - 1} de ${r.total} usos.`); }
  if (p.ref === 'esquivar'){ efeito(eu, {acao:'esquivar', nome:'Esquivando', ico:'🛡️', desc:'Ação Esquivar: até o início do seu próximo turno, ataques contra você têm desvantagem se você vê o atacante, e você tem vantagem em resistências de Destreza. Acaba se ficar Incapacitado ou com deslocamento 0.',
      lembrete:'Ataques contra você: desvantagem (se vê o atacante). Resistência de Destreza: vantagem.', dur:{tipo:'ate_inicio_turno', ref}});
    return fim([], 'Você está se esquivando até o início do seu próximo turno.'); }
  if (p.ref === 'desengajar'){ efeito(eu, {acao:'desengajar', nome:'Desengajado', ico:'🏃', desc:'Ação Desengajar: neste turno o movimento não provoca ataques de oportunidade.', lembrete:'Seu movimento não provoca ataques de oportunidade neste turno.', dur:{tipo:'ate_fim_turno', ref}}, {esteTurno:true});
    return fim([], 'Neste turno o seu movimento não provoca ataques de oportunidade.'); }
  if (p.ref === 'disparada'){
    if (M.tok() && M.tok().disparada && M.tok().disparada(c.id)) return fim([], 'Disparada: neste turno você pode andar o dobro no mapa.');
    efeito(eu, {acao:'disparada', nome:'Disparada', ico:'💨', desc:'Ação Disparada: deslocamento extra igual ao deslocamento neste turno.', lembrete:'Deslocamento em dobro neste turno.', dur:{tipo:'ate_fim_turno', ref}}, {esteTurno:true});
    return fim([], 'Disparada: neste turno você pode andar o dobro.'); }
  if (p.ref === 'preparar'){ const tx = String(p.texto || '').slice(0, 160);
    efeito(eu, {acao:'preparar', nome:'Preparado', ico:'⏱️', desc:`Ação Preparar: ${tx}. Quando o gatilho acontecer, usa a reação.`, lembrete:`Preparado: ${tx}`.slice(0, 200), dur:{tipo:'ate_inicio_turno', ref}});
    return fim([], `Preparado até o início do seu próximo turno: ${tx}.`); }
  if (p.ref === 'esconder'){
    const r = M.teste(c, 'per:furtividade', {...op, cd:15, lem:['Esconder só vale com escuridão densa ou cobertura de três quartos e fora da vista dos inimigos.'], sug:''}); if (!r) return {erro:'A ficha não tem Furtividade.'};
    if (!r.ok) return fim([r], `Furtividade ${r.total}: não conseguiu se esconder (CD 15).`);
    cond(eu, 'invisivel', {origem:{id:c.id, nome:`Escondido (achar: Percepção CD ${r.total})`}});
    return fim([r], `Furtividade ${r.total}: escondido e Invisível. Para achar você: Sabedoria (Percepção) CD ${r.total}.`);
  }
  if (p.ref === 'estudar'){ const per = A.per.includes(p.per) ? p.per : A.per[0];
    const r = M.teste(c, 'per:' + per, op); if (!r) return {erro:'A ficha não tem ' + M.pericia(per) + '.'};
    return fim([r], `${M.pericia(per)}: ${r.total}. O mestre diz o que você lembra ou descobre.`); }
  if (p.ref === 'acaoMagia' || p.ref === 'usar'){ const tx = String(p.texto || '').slice(0, 160);
    return fim([], `${p.ref === 'usar' ? 'Usou' : 'Ação Magia'}: ${tx}. O mestre narra o que acontece.`); }
  if (p.ref === 'buscar' || p.ref === 'escapar'){
    const per = A.per.includes(p.per) ? p.per : A.per[0], cd = p.ref === 'escapar' ? Math.floor(+E.cd || 0) : 0;
    const r = M.teste(c, 'per:' + per, {...op, ...(cd > 0 ? {cd} : {})}); if (!r) return {erro:'A ficha não tem ' + M.pericia(per) + '.'};
    if (p.ref === 'buscar') return fim([r], `${M.pericia(per)}: ${r.total}. O mestre diz o que você nota.`);
    if (!cd) return fim([r], `${M.pericia(per)}: ${r.total}. O mestre compara com a CD de fuga.`);
    if (!r.ok) return fim([r], `${M.pericia(per)} ${r.total} contra CD ${cd}: continua Agarrado.`);
    (M.efs('pj:' + c.id) || []).filter(e => e.k === 'agarrado').forEach(e => M.efRemover(e.id, 'escapou do agarrão'));
    return fim([r], `${M.pericia(per)} ${r.total} contra CD ${cd}: escapou do agarrão.`);
  }
  return {erro:'Ação desconhecida.'};
}
/* jogada aprovada sozinha desfeita pelo mestre (mesa-jogada.js): tira o efeito que a ação pôs no personagem (Esquivando, Desengajado). Devolve quantos tirou */
function desfazer(p, c){
  if (!p || !c || !['esquivar', 'desengajar'].includes(p.ref)) return 0;
  const L = (M.efs('pj:' + c.id) || []).filter(e => e.acao === p.ref && (!e.origem || e.origem.id === c.id)).slice(-1);
  L.forEach(e => M.efRemover(e.id, 'jogada desfeita pelo mestre')); return L.length;
}
/* campo do cartão do mestre (CD de fuga) */
const cartaoCampo = (p, E) => p.ref === 'escapar' || p.ref === 'influenciar' ? `<label class="small">${p.ref === 'escapar' ? 'CD de fuga' : 'CD (se quiser)'} <input class="btn sm" style="width:64px" type="number" min="1" max="40" id="aco-cd-${h(p.id)}" data-acocd="${h(p.id)}" value="${h(E.cd || '')}" placeholder="?"></label>` : '';

/* ---------- painel do alvo ---------- */
const GRUPOS = [['atk', '⚔️ Ataques'], ['mag', '✨ Magias'], ['item', '🧪 Itens'], ['acao', '🤼 Ações']];
/* opções de cada grupo para o alvo t: [{tipo, ref, forma, nome, info, nao, lem}] */
function opcoes(c, t, perto){
  const d = M.derive(M.efetiva(c)), G = {atk:[], mag:[], item:[], acao:[]}, S = turno(c);
  const eco = o => { const g = custo(o, c, S); if (!g) return o; if (g.rot) o.info = (o.info ? o.info + ' · ' : '') + 'gasta ' + g.rot;
    if (g.nao && !o.nao) o.nao = g.nao; if (g.lem) o.lem = [...(o.lem || []), g.lem]; return o; };
  const ver = (q, nome, info) => { const P = J.plano({charId:c.id, ...q}); if (!P) return null; const v = J.avalia(P, t, perto);
    return eco({...q, nome, info, nao:v.nao, lem:v.lem}); };
  (d.ataques || []).forEach(a => {
    const x = ver({tipo:'arma', ref:a.id, forma:''}, a.nome, `${sg(a.atk)} · ${a.dado}${a.mod ? sg(a.mod) : ''} ${a.dano || ''}${J.alcTxt(a) ? ' · ' + J.alcTxt(a) : ''}`); if (!x) return;
    if (x.nao && (a.modos || []).some(m => m.k === 'arremesso')){ const y = ver({tipo:'arma', ref:a.id, forma:'arremesso'}, a.nome + ' (arremessar)', x.info); if (y && !y.nao){ G.atk.push(y); return; } }
    /* arma de munição: qual vai ser usada (dá para trocar no pedido) ou o aviso de que acabou */
    const mu = M.munInfo ? M.munInfo(c, a) : null; if (mu){ if (mu.txt) x.info = (x.info ? x.info + ' · ' : '') + mu.txt; if (mu.nao && !x.nao) x.nao = mu.nao.charAt(0).toLowerCase() + mu.nao.slice(1); }
    G.atk.push(x); });
  (M.magias(c) || []).forEach(s => {
    const m = M.magia(s.nome); if (!m || (+s.circ > 0 && !s.prep && !s.extra)) return;
    /* Golpe Divino vem depois do acerto corpo a corpo, no aviso do próprio ataque (mesa-golpe.js), e não antes como opção contra o alvo */
    if (m.en === 'Divine Smite') return;
    /* contra inimigo: ataque, resistência, acerta sempre e dano extra nos acertos (Bruxaria, Marca do Caçador); num aliado, também as de cura */
    const R = M.regraMagia(m); if (!R || !['atk', 'res', 'auto', 'extra', ...(t.pj ? ['cura', 'temp'] : [])].includes(R.modo)) return;
    /* livre: sai sem gastar espaço (Invocação, Arcano Místico, Domínio de Magias, Magia Assinatura) */
    const ops = M.cjOpcoes(c, s.nome), truque = +m.circ === 0, LV = !truque && M.semEspaco ? M.semEspaco(c, s.nome) : null, livre = !!LV && LV.livres > 0;
    const x = ver({tipo:'magia', ref:s.nome, slot:ops[0] ? ops[0].v : '', gastar:!livre, circLivre:+m.circ}, m.nome, `${truque ? 'Truque' : m.circ + 'º círculo'}${livre ? ' · sem gastar espaço' : ''} · ${R.modo === 'atk' ? 'ataque' : R.modo === 'res' ? 'resistência' : R.modo === 'auto' ? 'acerta sozinha' : R.modo === 'extra' ? '+' + (R.dano || '') + ' nos acertos' : 'cura'}${m.alc ? ' · ' + m.alc : ''}`); if (!x) return;
    const nao = M.naoConjura(c, m.nome); if (nao) x.nao = /Fúria/.test(nao) ? 'em Fúria não dá para conjurar' : 'na Forma Selvagem não dá para conjurar'; else if (!truque && !livre && !ops.length) x.nao = 'sem espaço de magia';
    G.mag.push(x); });
  (M.itens(c) || []).forEach(U => {
    const x = ver({tipo:'item', ref:U.k}, U.hbn, `${U.ac.rot || (U.ac.tipo === 'res' ? 'resistência' : 'ataque')}${U.tot ? ` · ${U.left} de ${U.tot} ${U.cargas ? 'cargas' : 'hoje'}` : ''}`); if (!x) return;
    if (U.erro) x.nao = U.erro.replace(/\.$/, '').toLowerCase(); G.item.push(x); });
  /* poções (mesa-itens.js): em você, sem pedido ao mestre; gasta a ação bônus */
  (M.pocoes ? M.pocoes(c) : []).forEach(p => G.item.push({tipo:'beber', ref:p.nome, charId:c.id, beber:true, propria:true, nome:'🧪 ' + p.nome + (p.qtd > 1 ? ' ×' + p.qtd : ''),
    info:(p.P.cura ? 'cura ' + p.P.cura : p.P.txt) + ' · gasta a ação bônus', nao:S && S.bonus >= 1 ? 'ação bônus já usada neste turno' : '', lem:[]}));
  /* Ajudar num teste só aparece num aliado (e vem primeiro); as outras ações no alvo, como antes */
  (t.pj ? ['ajudaTeste', ...ALVO.filter(k => k !== 'ajudaTeste')] : ALVO.filter(k => AC[k].alvo !== 'pj'))
    .forEach(k => { const x = ver({tipo:'acao', ref:k}, AC[k].ico + ' ' + AC[k].rot, AC[k].desc); if (x) G.acao.push(x); });
  /* Fúria e Ataque Imprudente (mesa-furia.js): em você, sem pedido ao mestre; o painel continua aberto para atacar em seguida */
  (M.doBarbaro ? M.doBarbaro(c) : []).forEach(o => G.acao.push({...o, direto:true, propria:true, charId:c.id, lem:[]}));
  proprias(c).forEach(k => { const r = k === 'surto' ? M.recurso(c, 'surto') : null;
    G.acao.push(eco({tipo:'acao', ref:k, nome:AC[k].ico + ' ' + AC[k].rot, info:AC[k].desc, nao:r && r.livres < 1 ? 'sem usos (volta no descanso curto ou longo)' : '', lem:[], propria:true})); });
  return {G, S};
}
function menu(m){
  const c = M.chars().find(x => x.id === m.charId); if (!c) return '';
  const C = J.cena(c), t = C.L.find(x => x.tid === m.tid); if (!t) return '';
  const {G, S} = opcoes(c, t, C.perto), abas = GRUPOS.filter(([k]) => G[k].length), aba = abas.some(([k]) => k === m.aba) ? m.aba : (abas[0] || [''])[0];
  const linha = (o, i) => `<li class="aco-o${o.nao ? ' fora' : ''}"><button type="button" class="aco-b" data-aco="op" data-i="${i}"${o.nao ? ' aria-disabled="true"' : ''}><b>${h(o.nome)}</b><span class="small muted">${h(o.info || '')}</span>
      ${o.nao ? `<span class="small aco-l">⛔ ${h(o.nao)}</span>` : o.lem && o.lem.length ? `<span class="small aco-l">⚠ ${o.lem.map(h).join(' · ')}</span>` : ''}</button></li>`;
  const L = G[aba] || [], alvoTxt = L.filter(o => !o.propria), meu = L.filter(o => o.propria);
  J.ops = L;
  return `<div class="aco-fundo" data-aco="fechar"></div><section class="aco-p" role="dialog" aria-label="O que fazer contra ${h(t.nome)}">
    <div class="aco-alca" aria-hidden="true"></div>
    <div class="row between" style="gap:8px;flex-wrap:nowrap"><b>🎯 ${h(t.nome)}${t.dist != null ? ` <span class="small muted">a ${J.metros(Math.max(1, t.dist))}</span>` : ''}</b><button type="button" class="btn sm" data-aco="fechar" aria-label="Fechar">✕</button></div>
    ${t.ks && t.ks.length ? `<div class="small muted">${t.ks.map(k => { const x = M.cond(k); return x ? x.ico + ' ' + x.nome : ''; }).filter(Boolean).map(h).join(' · ')}</div>` : ''}
    ${S ? `<div class="small aco-eco" aria-label="O que resta neste turno">${h(resumo(S) + (r => r ? (r.usada ? ' · ⚫ Reação usada' : ' · 🟢 Reação livre') : '')(reacao(c)))}</div>` : ''}
    <div class="aco-abas" role="tablist">${abas.map(([k, n]) => `<button type="button" role="tab" class="btn sm${k === aba ? ' pri' : ''}" data-aco="aba" data-k="${k}" aria-selected="${k === aba}">${n}</button>`).join('')}</div>
    <ul class="aco-lista">${alvoTxt.map(o => linha(o, L.indexOf(o))).join('')}${meu.length ? `<li class="small muted aco-sub">Em você</li>${meu.map(o => linha(o, L.indexOf(o))).join('')}` : ''}</ul>
    <div class="small muted">${h(c.nome)}, na sua vez. Nada rola antes de o mestre aprovar.</div></section>`;
}

/* ---------- eventos do painel e dos campos ---------- */
document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('[data-aco]'); if (!b) return;
  const a = b.dataset.aco;
  if (a === 'fechar'){ J.fecharMenu(); return; }
  if (a === 'aba'){ J.abaMenu(b.dataset.k); return; }
  if (a === 'op'){ const o = (J.ops || [])[+b.dataset.i]; if (!o) return; if (o.nao){ M.toast(o.nome + ': ' + o.nao + '.'); return; }
    if (o.beber){ const c = M.chars().find(x => x.id === o.charId); J.fecharMenu(); if (c && M.beber) M.beber(c, o.ref); return; }
    if (o.direto){ const c = M.chars().find(x => x.id === o.charId); if (c) o.fazer(c); return; }
    const {nome, info, nao, lem, propria, ...q} = o; J.escolher(q); return; }
  if (a === 'opc' && J.q()){ J.q().opc = b.dataset.k; M.render(); }
});
document.addEventListener('change', ev => { const d = ev.target.dataset || {}; if ('acoper' in d && J.q()){ J.q().per = ev.target.value; M.render(); } });
document.addEventListener('input', ev => { const d = ev.target.dataset || {};
  if ('acotxt' in d && J.q()) J.q().texto = ev.target.value;
  else if (d.acocd) J.ed(d.acocd).cd = ev.target.value; });
(function(){
  const c = document.createElement('style');
  c.textContent = `.aco-fundo{position:fixed;inset:0;z-index:8;background:rgba(0,0,0,.45)}
.aco-p{position:fixed;z-index:9;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100vw - 24px));max-height:80vh;display:flex;flex-direction:column;gap:8px;padding:14px;background:var(--panel);border:1px solid var(--gold);border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.6)}
.aco-alca{display:none}.aco-abas{display:flex;gap:6px;flex-wrap:wrap}.aco-lista{list-style:none;margin:0;padding:0;overflow:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:5px;min-height:60px}
.aco-b{width:100%;display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:44px;padding:7px 10px;font:inherit;text-align:left;color:inherit;background:none;border:1px solid var(--line);border-radius:8px;cursor:pointer}
.aco-eco{padding:4px 8px;border:1px dashed var(--line);border-radius:8px}.aco-b:hover{border-color:var(--gold)}.aco-o.fora .aco-b{opacity:.55}.aco-l{color:var(--orange)}.aco-sub{margin-top:4px}.aco-txt{display:flex;flex-direction:column;gap:4px}.aco-txt input{width:100%}
@media (max-width:720px){.aco-fundo{display:none}.aco-p{left:0;right:0;top:auto;bottom:0;transform:none;width:auto;max-height:62vh;border-radius:16px 16px 0 0;border-bottom:0;padding:8px 12px calc(12px + env(safe-area-inset-bottom,0px));animation:aco-sobe .18s ease-out}
.aco-alca{display:block;width:44px;height:4px;border-radius:4px;background:var(--line);margin:0 auto 2px}}
@keyframes aco-sobe{from{transform:translateY(100%)}to{transform:none}}`;
  document.head.appendChild(c);
})();

return {jaAtacou, reacao, AC, plano, avalia, ajuda, gastarAjuda, campos, extras, valida, rola, aprovar, desfazer, cartaoCampo, menu, opcoes, turno, custo, gastoDe, resumo, custoBase, nAtaques, bonusLivre, marca};
};
