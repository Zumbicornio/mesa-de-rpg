/* Mesa de RPG — condições e efeitos com duração (spec condicoes-efeitos-mesa-de-rpg.md).
   Carregado antes do script principal. Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html).

   Fase 1: catálogo fixo das 15 condições da 5ª edição (+ a regra da casa "Sem cura") e o modelo EfeitoAtivo.
   Textos: resumos próprios em português, conferidos no SRD 5.2.1 (CC BY 4.0, Wizards of the Coast) — ver ATRIBUICAO.

   Campos de cada condição do catálogo:
     k, nome, ico, txt (descrição), lembrete (para quem está com ela e rola — v1), contra (ataques contra ela — guardado p/ o futuro),
     inclui [chaves de outras condições que ela traz junto], niveis (só Exaustão: 1 a 6), mestre/casa (Sem cura),
     atk/teste/ini ('vant'|'desv'), res {ATR:'vant'|'desv'}, falha [ATR] — o que cada tipo de rolagem sugere (lembrete, nunca aplicado sozinho).

   EfeitoAtivo (um por alvo):
     {id, sessao, alvo:{tipo:'pj'|'mon'|'npc', id, nome, mid}, tipo:'condicao'|'efeito', k (condição) , nome, ico, desc, lembrete,
      nivel (só Exaustão), origem:{id,nome}|null, conc:{charId,nome}|null, grupo (liga os efeitos de uma mesma aplicação em vários alvos),
      dur:{tipo, n, ref, ...}, visivel, criadoEm, fimEm, fimMotivo} */
window.MESA_EFEITOS = (function(){
'use strict';

const ATRIBUICAO = 'Condições: resumo próprio baseado no System Reference Document 5.2.1 (SRD 5.2.1), da Wizards of the Coast LLC, disponível em https://dnd.wizards.com/resources/systems-reference-document e licenciado sob a Creative Commons Attribution 4.0 International License (https://creativecommons.org/licenses/by/4.0/legalcode).';

const CATALOGO = [
  {k:'agarrado', nome:'Agarrado', ico:'✊',
    txt:'Deslocamento 0. Desvantagem nos ataques contra qualquer alvo que não seja quem o agarra. Quem agarra pode arrastá-lo (gasta deslocamento extra).',
    lembrete:'Deslocamento 0. Desvantagem em ataques contra qualquer alvo que não seja quem agarra.', contra:''},
  {k:'amedrontado', nome:'Amedrontado', ico:'😱', atk:'desv', teste:'desv', ini:'desv',
    txt:'Desvantagem em testes de atributo e jogadas de ataque enquanto a fonte do medo estiver à vista. Não pode se aproximar dela por vontade própria.',
    lembrete:'Desvantagem em testes de atributo e ataques enquanto a fonte do medo estiver à vista. Não pode se aproximar dela por vontade própria.', contra:''},
  {k:'atordoado', nome:'Atordoado', ico:'💫', inclui:['incapacitado'], falha:['FOR','DES'],
    txt:'Incapacitado. Falha automática nas resistências de Força e Destreza. Ataques contra a criatura têm vantagem.',
    lembrete:'Incapacitado. Falha automática em resistências de Força e Destreza.', contra:'Vantagem'},
  {k:'caido', nome:'Caído', ico:'🛌', atk:'desv',
    txt:'Só rasteja, ou gasta metade do deslocamento para se levantar. Desvantagem nos próprios ataques. Ataques contra a criatura têm vantagem a até 1,5 m e desvantagem de mais longe.',
    lembrete:'Desvantagem em ataques. Só se move rastejando ou gastando metade do deslocamento para levantar.', contra:'Vantagem a até 1,5 m; desvantagem mais longe'},
  {k:'cego', nome:'Cego', ico:'🙈', atk:'desv',
    txt:'Não enxerga e falha em testes que dependem da visão. Desvantagem nos próprios ataques; ataques contra a criatura têm vantagem.',
    lembrete:'Falha em testes que dependem de visão. Desvantagem em ataques.', contra:'Vantagem'},
  {k:'enfeiticado', nome:'Enfeitiçado', ico:'💞',
    txt:'Não pode atacar quem o enfeitiçou nem mirá-lo com efeitos nocivos. Quem enfeitiçou tem vantagem nos testes de interação social com a criatura.',
    lembrete:'Não pode atacar quem o enfeitiçou. Quem enfeitiçou tem vantagem em interações sociais com ele.', contra:''},
  {k:'envenenado', nome:'Envenenado', ico:'🤢', atk:'desv', teste:'desv', ini:'desv',
    txt:'Desvantagem em jogadas de ataque e testes de atributo.',
    lembrete:'Desvantagem em ataques e testes de atributo.', contra:''},
  {k:'exaustao', nome:'Exaustão', ico:'😩', niveis:true,
    txt:'Cada nível: −2 em todos os Testes de D20 (ataques, testes de atributo e resistências) e −1,5 m de deslocamento. No nível 6 a criatura morre. Um descanso longo tira 1 nível.',
    lembrete:'Penalidade de −2 × nível em todos os testes de d20. Deslocamento reduzido em 1,5 m × nível. No nível 6, morre.', contra:''},
  {k:'impedido', nome:'Impedido', ico:'🕸️', atk:'desv', res:{DES:'desv'},
    txt:'Deslocamento 0. Desvantagem nos próprios ataques e nas resistências de Destreza. Ataques contra a criatura têm vantagem.',
    lembrete:'Deslocamento 0. Desvantagem em ataques e em resistências de Destreza.', contra:'Vantagem'},
  {k:'incapacitado', nome:'Incapacitado', ico:'🚫', ini:'desv',
    txt:'Não faz ações, ações bônus nem reações, não fala e perde a Concentração. Se rolar Iniciativa assim, tem desvantagem.',
    lembrete:'Sem ações, ações bônus nem reações. Rompe a concentração. Desvantagem na iniciativa.', contra:''},
  {k:'inconsciente', nome:'Inconsciente', ico:'💤', inclui:['incapacitado','caido'], falha:['FOR','DES'],
    txt:'Incapacitado e Caído, larga o que segura e não percebe o que acontece em volta. Deslocamento 0. Falha automática nas resistências de Força e Destreza. Ataques contra a criatura têm vantagem, e um acerto a até 1,5 m é crítico.',
    lembrete:'Incapacitado e Caído. Solta o que segura. Falha automática em resistências de Força e Destreza.', contra:'Vantagem; acerto a até 1,5 m é crítico'},
  {k:'invisivel', nome:'Invisível', ico:'👻', atk:'vant', ini:'vant',
    txt:'Não pode ser vista sem magia ou sentido especial. Vantagem na Iniciativa e nos próprios ataques; ataques contra a criatura têm desvantagem (se quem ataca não a perceber).',
    lembrete:'Vantagem na iniciativa e nos ataques.', contra:'Desvantagem'},
  {k:'paralisado', nome:'Paralisado', ico:'⚡', inclui:['incapacitado'], falha:['FOR','DES'],
    txt:'Incapacitado e com deslocamento 0. Falha automática nas resistências de Força e Destreza. Ataques contra a criatura têm vantagem, e um acerto a até 1,5 m é crítico.',
    lembrete:'Incapacitado. Deslocamento 0. Falha automática em resistências de Força e Destreza.', contra:'Vantagem; acerto a até 1,5 m é crítico'},
  {k:'petrificado', nome:'Petrificado', ico:'🗿', inclui:['incapacitado'], falha:['FOR','DES'],
    txt:'Vira pedra (ou outra substância inanimada): Incapacitado, deslocamento 0, não envelhece. Falha automática nas resistências de Força e Destreza; ataques contra a criatura têm vantagem. Resistência a todo dano e imune à condição Envenenado.',
    lembrete:'Incapacitado. Deslocamento 0. Falha automática em resistências de Força e Destreza. Resistência a todo dano.', contra:'Vantagem'},
  {k:'surdo', nome:'Surdo', ico:'🔇',
    txt:'Não ouve e falha em testes que dependem da audição.',
    lembrete:'Falha em testes que dependem de audição.', contra:''},
  {k:'semcura', nome:'Sem cura', ico:'🩸', mestre:true, casa:true,
    txt:'Regra da mesa: não recupera pontos de vida (cura, magia, poção nem descanso). PV temporários continuam valendo. Só o mestre marca e tira.',
    lembrete:'Não recupera pontos de vida.', contra:''}
];
const COND = Object.fromEntries(CATALOGO.map(x=>[x.k, x]));
const OFICIAIS = CATALOGO.filter(x=>!x.casa).map(x=>x.k);

/* condições que vêm junto (Inconsciente → Incapacitado e Caído), sem repetir e sem a própria */
function incluidas(k){
  const out = [], ver = c => (COND[c] && COND[c].inclui || []).forEach(x=>{ if (x!==k && !out.includes(x)){ out.push(x); ver(x); } });
  ver(k); return out;
}

const ALVOS = ['pj','mon','npc'];
const DURACOES = {
  rodadas:'Rodadas', ate_inicio_turno:'Até o início do próximo turno', ate_fim_turno:'Até o fim do próximo turno',
  ate_resistencia:'Até passar numa resistência', ate_descanso:'Até um descanso', minutos_horas:'Minutos ou horas', indefinida:'Até o mestre tirar'
};
const ATRS = ['FOR','DES','CON','INT','SAB','CAR'];
const txtLim = (s, n) => String(s ?? '').trim().slice(0, n);
const novoId = () => 'ef' + Date.now().toString(36) + Math.random().toString(36).slice(2,7);
const inteiro = v => typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);

/* duração normalizada; devolve {dur} ou {erro} */
function normDur(d){
  d = d || {tipo:'indefinida'};
  const tipo = DURACOES[d.tipo] ? d.tipo : null;
  if (!tipo) return {erro:'Tipo de duração desconhecido.'};
  const out = {tipo};
  if (tipo==='rodadas' || tipo==='minutos_horas'){
    const n = inteiro(d.n);
    if (!Number.isInteger(n) || n < 1) return {erro: tipo==='rodadas' ? 'Informe quantas rodadas (1 ou mais).' : 'Informe quantos minutos (1 ou mais).'};
    out.n = n;
  }
  if (tipo==='rodadas' || tipo==='ate_inicio_turno' || tipo==='ate_fim_turno') out.ref = d.ref ? {id:txtLim(d.ref.id, 80), nome:txtLim(d.ref.nome, 60)} : null;
  if (tipo==='ate_resistencia'){
    const cd = inteiro(d.cd);
    if (!ATRS.includes(d.atr)) return {erro:'Escolha o atributo da resistência.'};
    if (!Number.isInteger(cd) || cd < 1 || cd > 40) return {erro:'A CD da resistência vai de 1 a 40.'};
    out.atr = d.atr; out.cd = cd;
  }
  if (tipo==='ate_descanso') out.descanso = d.descanso==='curto' ? 'curto' : 'longo';
  return {dur:out};
}

/* cria um EfeitoAtivo a partir de um pedido; devolve {ef} ou {erro} (nada é gravado aqui) */
function novoEfeito(o){
  o = o || {};
  const a = o.alvo || {};
  if (!ALVOS.includes(a.tipo) || !a.id) return {erro:'Escolha o alvo do efeito.'};
  const alvo = {tipo:a.tipo, id:txtLim(a.id, 80), nome:txtLim(a.nome, 60), mid:txtLim(a.mid, 80)};
  const ef = {id:o.id || novoId(), sessao:txtLim(o.sessao, 40), alvo, origem:null, conc:null, grupo:txtLim(o.grupo, 40),
    visivel:o.visivel!==false, criadoEm:+o.criadoEm || Date.now(), fimEm:null, fimMotivo:''};
  if (o.tipo==='condicao'){
    const c = COND[o.k];
    if (!c) return {erro:'Condição desconhecida.'};
    Object.assign(ef, {tipo:'condicao', k:c.k, nome:c.nome, ico:c.ico, desc:c.txt, lembrete:c.lembrete});
    if (c.niveis){
      const n = o.nivel==null ? 1 : inteiro(o.nivel);
      if (!Number.isInteger(n) || n < 1 || n > 6) return {erro:'Exaustão vai do nível 1 ao 6.'};
      ef.nivel = n;
    }
  } else if (o.tipo==='efeito'){
    const nome = txtLim(o.nome, 60);
    if (!nome) return {erro:'Dê um nome ao efeito.'};
    Object.assign(ef, {tipo:'efeito', k:'', nome, ico:txtLim(o.ico, 8) || '✨', desc:txtLim(o.desc, 400), lembrete:txtLim(o.lembrete, 200)});
  } else return {erro:'Escolha uma condição ou um efeito livre.'};
  if (o.origem && (o.origem.id || o.origem.nome)) ef.origem = {id:txtLim(o.origem.id, 80), nome:txtLim(o.origem.nome, 60)};
  if (o.conc && o.conc.charId) ef.conc = {charId:txtLim(o.conc.charId, 80), nome:txtLim(o.conc.nome, 60), id:txtLim(o.conc.id, 40)};
  /* efeito de uma ação de combate (mesa-acoes.js): esquivar, ajuda, desengajar, preparar, disparada */
  if (o.tipo==='efeito' && o.acao) ef.acao = txtLim(o.acao, 20);
  /* Ajudar num teste: a perícia que ganha vantagem (sai quando o ajudado rola essa perícia) */
  if (o.tipo==='efeito' && o.acao && o.per) ef.per = txtLim(o.per, 20);
  const d = normDur(o.dur); if (d.erro) return {erro:d.erro};
  ef.dur = d.dur;
  return {ef};
}

/* Exaustão: muda o nível de um efeito existente (1 a 6); devolve {ef} ou {erro} */
function nivelExaustao(ef, n){
  n = inteiro(n);
  if (!ef || ef.k!=='exaustao') return {erro:'Só a Exaustão tem níveis.'};
  if (!Number.isInteger(n) || n < 1 || n > 6) return {erro:'Exaustão vai do nível 1 ao 6.'};
  return {ef:{...ef, nivel:n}};
}

const ativo = ef => !!ef && !ef.fimEm;
function encerrar(ef, motivo){ return {...ef, fimEm:Date.now(), fimMotivo:txtLim(motivo, 80) || 'removido'}; }

/* ===== Fase 3: durações que andam com a fila de iniciativa =====
   Eventos da fila: {tipo:'inicio'|'fim', quem:<id da fila>} (turno de alguém começa/termina) e {tipo:'rodada', rodada} (nova rodada).
   rq = id na fila da criatura de referência (resistência: do próprio alvo); null = ela não está na fila e a contagem segue pelas rodadas.
   Campos guardados em ef.dur: resta (rodadas que faltam), pulaFim (aplicado no turno da referência: o fim deste turno não conta),
   porRodada (a referência saiu da fila). ef.resPend = {rodada, at}: lembrete de resistência pendente até o mestre decidir. */
const TURNO = ['rodadas', 'ate_inicio_turno', 'ate_fim_turno', 'ate_resistencia'];
function passo(ef, ev, rq){
  const d = ef.dur || {}, fora = !rq;
  const comeca = fora ? ev.tipo==='rodada' : ev.tipo==='inicio' && ev.quem===rq;
  const termina = fora ? ev.tipo==='rodada' : ev.tipo==='fim' && ev.quem===rq;
  const com = o => ({...ef, dur:{...d, ...o}});
  if (d.tipo==='rodadas' && comeca){
    const resta = (d.resta==null ? d.n : d.resta) - 1;
    return resta <= 0 ? {ef, acabou:true} : {ef:com({resta}), mudou:true};
  }
  if (d.tipo==='ate_inicio_turno' && comeca) return {ef, acabou:true};
  if (d.tipo==='ate_fim_turno' && termina) return d.pulaFim ? {ef:com({pulaFim:false}), mudou:true} : {ef, acabou:true};
  if (d.tipo==='ate_resistencia' && !fora && termina) return {ef:{...ef, resPend:{rodada:ev.rodada||0, at:Date.now()}}, mudou:true, resist:true};
  return {ef};
}
/* fim do combate: rodadas que faltam viram minutos (arredondando para cima); "até o turno" acaba junto com o combate */
function foraDeCombate(ef){
  const d = ef.dur || {}, limpo = {...ef}; delete limpo.cmb; delete limpo.resPend;
  if (d.tipo==='rodadas'){ const resta = d.resta==null ? d.n : d.resta, min = Math.max(1, Math.ceil(resta/10));
    return {ef:{...limpo, dur:{tipo:'minutos_horas', n:min}}, txt:`${ef.nome}: ${resta} ${resta===1?'rodada':'rodadas'} → ${min} min`}; }
  if (d.tipo==='ate_inicio_turno' || d.tipo==='ate_fim_turno') return {acabou:true};
  if (d.tipo==='ate_resistencia') return {ef:{...limpo, dur:{tipo:d.tipo, atr:d.atr, cd:d.cd}}};
  return {ef};
}

/* ===== Fase 6: tempo fora de combate e descansos =====
   minutos_horas: dur.resta = minutos que faltam (começa em n). Rodadas fora de combate: 1 minuto = 10 rodadas. */
function tempoPasso(ef, min){
  const d = ef.dur || {}, m = Math.max(0, Math.floor(+min||0)); if (!m) return {ef};
  if (d.tipo==='minutos_horas'){ const resta = (d.resta==null ? d.n : d.resta) - m; return resta<=0 ? {ef, acabou:true} : {ef:{...ef, dur:{...d, resta}}, mudou:true}; }
  if (d.tipo==='rodadas'){ const resta = (d.resta==null ? d.n : d.resta) - m*10; return resta<=0 ? {ef, acabou:true} : {ef:{...ef, dur:{...d, resta}}, mudou:true}; }
  return {ef};
}
/* o descanso encerra este efeito? curto: só os "até um descanso curto (ou longo)"; longo: todos os "até descanso" */
const terminaNoDescanso = (ef, tipo) => !!ef && ef.dur && ef.dur.tipo==='ate_descanso' && (tipo==='longo' || ef.dur.descanso==='curto');

/* ===== Fase 4: concentração — CD = 10 ou metade do dano sofrido (o maior), no máximo 30 ===== */
function cdConc(dano){ const d = Math.max(0, Math.floor(+dano||0)); return Math.min(30, Math.max(10, Math.floor(d/2))); }
/* a condição deixa a criatura Incapacitada (ela mesma ou por inclusão)? */
const incapacita = k => k==='incapacitado' || incluidas(k).includes('incapacitado');

return {ATRIBUICAO, CATALOGO, COND, OFICIAIS, DURACOES, ATRS, TURNO, cdConc, incapacita, tempoPasso, terminaNoDescanso, incluidas, normDur, novoEfeito, nivelExaustao, ativo, encerrar, passo, foraDeCombate};
})();

/* ===== Fase 2: aplicação e remoção pelo mestre (banco, janela de aplicar, detalhe) =====
   Uso: const EF = window.MESA_EFEITOS_UI(MESA_API); EF.start(db). O mesa.html fornece em MESA_API:
     efCandidatos({mid, foco}) -> {alvos:[{tipo,id,nome,mid,cmb,qtd,opcoes,on}], origens:[{id,nome,charId}]}
     efResolver(alvo, qual) -> alvo final {tipo,id,nome,mid} (separa o monstro do grupo na fila e liga com o token)
   Banco (um documento por efeito, id = ef.id):
     efeitosMestre/<id> (só mestres)  o efeito inteiro
     efeitos/<id>       (todos leem)  cópia dos efeitos visíveis e de todos os efeitos de personagens (o dono vê os do próprio
                                      personagem; os escondidos de outros personagens a tela não mostra aos outros jogadores)
   Efeito removido: os dois documentos são apagados; o histórico fica no diário (condicao_aplicada / condicao_removida). */
window.MESA_EFEITOS_UI = function(M){
'use strict';
const E = window.MESA_EFEITOS;
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const U = {store:null, mest:{}, pub:{}, prontoM:false, prontoP:false, form:null, det:null, msg:''};

function makeStore(db){
  if (db){
    const toMap = s => { const m = {}; s.docs.forEach(x=>{ if (x.exists) m[x.id] = clone(x.data()); }); return m; };
    return {
      onMest: (cb, err) => db.collection('efeitosMestre').onSnapshot(s=>cb(toMap(s)), err),
      onPub: (cb, err) => db.collection('efeitos').onSnapshot(s=>cb(toMap(s)), err),
      /* a cópia do mestre e a dos jogadores vão juntas */
      async save(ef, pub){ await Promise.all([db.doc('efeitosMestre/'+ef.id).set(ef), pub ? db.doc('efeitos/'+ef.id).set(pub) : db.doc('efeitos/'+ef.id).delete().catch(()=>{})]); },
      async del(id){ await db.doc('efeitosMestre/'+id).delete(); try { await db.doc('efeitos/'+id).delete(); } catch {} }
    };
  }
  /* demonstração: guarda no navegador e avisa as outras abas */
  const K = 'mesa-efeitos-demo'; let mem;
  const load = () => { try { mem = JSON.parse(localStorage.getItem(K) || 'null'); } catch { mem = null; } mem = mem || {mest:{}, pub:{}}; };
  const persist = () => { try { localStorage.setItem(K, JSON.stringify(mem)); } catch {} };
  const L = {m:[], p:[]}, fire = () => { L.m.forEach(f=>f(clone(mem.mest))); L.p.forEach(f=>f(clone(mem.pub))); };
  load(); window.addEventListener('storage', e=>{ if (e.key===K){ load(); fire(); } });
  return {
    onMest(cb){ L.m.push(cb); setTimeout(()=>cb(clone(mem.mest))); },
    onPub(cb){ L.p.push(cb); setTimeout(()=>cb(clone(mem.pub))); },
    async save(ef, pub){ mem.mest[ef.id] = clone(ef); if (pub) mem.pub[ef.id] = clone(pub); else delete mem.pub[ef.id]; persist(); fire(); },
    async del(id){ delete mem.mest[id]; delete mem.pub[id]; persist(); fire(); }
  };
}
const pubDe = ef => ef.visivel || ef.alvo.tipo==='pj' || ef.conc ? clone(ef) : null;
function falhou(e){ M.toast('Não foi possível salvar a condição ('+((e && (e.code||e.message))||'erro')+').'); }

function start(db){
  U.store = makeStore(db || null);
  const err = () => {};
  /* jogador não lê efeitosMestre: a leitura falha em silêncio e ele fica só com a cópia pública */
  U.store.onMest(m=>{ U.mest = m; U.prontoM = true; M.render(); }, err);
  U.store.onPub(m=>{ if (U.prontoP && !mestre()) avisarFim(U.pub, m); U.pub = m; U.prontoP = true; M.render(); }, err);
}
/* jogador: avisa quando some um efeito do próprio personagem ("Bênção termina agora") */
function avisarFim(velho, novo){
  const eu = M.myId(); if (!eu) return;
  const l = Object.values(velho).filter(ef=>!novo[ef.id] && E.ativo(ef) && ef.alvo.tipo==='pj' && donoDe(ef.alvo.id)===eu);
  if (!l.length) return;
  U.ultimoAviso = l.map(ef=>'⏳ '+nomeEf(ef)+' termina agora ('+ef.alvo.nome+').').join(' ');
  M.toast(U.ultimoAviso);
}

/* ---------- leitura ---------- */
const donoDe = id => ((M.fichas()||[]).find(c=>c.id===id)||{}).ownerId;
const mestre = () => M.isMestre();
function todos(){ return Object.values(mestre() && U.prontoM ? U.mest : U.pub).filter(E.ativo); }
/* o que quem está olhando pode ver */
/* M.efVirtuais(): efeitos que não moram no banco de efeitos (a Fúria, em mesa-furia.js) */
function lista(){
  const T = M.efVirtuais ? [...todos(), ...M.efVirtuais()] : todos();
  if (mestre()) return T;
  const eu = M.myId();
  return T.filter(ef=>ef.visivel || (eu && ((ef.alvo.tipo==='pj' && donoDe(ef.alvo.id)===eu) || (ef.conc && donoDe(ef.conc.charId)===eu))));
}
const mesmoAlvo = (ef, tipo, id) => (tipo==='pj' ? ef.alvo.tipo==='pj' : ef.alvo.tipo!=='pj') && ef.alvo.id===id;
/* nome da condição que deixa o personagem sem agir ('' = nenhuma); so = só conta Inconsciente. Não usa lista(): os virtuais dependem daqui */
function incapaz(charId, so){ const ef = todos().find(x=>x.k && mesmoAlvo(x, 'pj', charId) && (so ? x.k==='inconsciente' : E.incapacita(x.k))); return ef ? ef.nome : ''; }
const ordem = (a, b) => (a.criadoEm||0) - (b.criadoEm||0);
function doAlvo(tipo, id){ return lista().filter(ef=>mesmoAlvo(ef, tipo, id)).sort(ordem); }
/* para regras (aplicar, Exaustão): o mestre olha todos, inclusive os escondidos */
function doAlvoTodos(tipo, id){ return Object.values(U.mest).filter(E.ativo).filter(ef=>mesmoAlvo(ef, tipo, id)); }
/* resumo: condições aplicadas (l), incluídas por outras (inc), nível de Exaustão (ex) e efeitos livres */
function resumo(efs){
  const l = [], livres = []; let ex = 0, exEf = null;
  efs.forEach(ef=>{ if (ef.tipo==='efeito') livres.push(ef); else if (ef.k==='exaustao'){ ex = Math.max(ex, ef.nivel||1); exEf = ef; } else if (!l.includes(ef.k)) l.push(ef.k); });
  const inc = []; l.forEach(k=>E.incluidas(k).forEach(x=>{ if (!l.includes(x) && !inc.includes(x)) inc.push(x); }));
  return {l, inc, ex, exEf, livres};
}
const icones = efs => efs.map(ef=>ef.ico || '✨');

/* ---------- gravação (só mestre) ---------- */
function evento(tipo, ef, extra){
  const a = ef.alvo, nv = ef.k==='exaustao' ? ' '+(ef.nivel||1) : '';
  const texto = tipo==='condicao_aplicada'
    ? `${ef.nome}${nv} em ${a.nome||'?'}${ef.origem && ef.origem.nome ? ' (por '+ef.origem.nome+')' : ''}${ef.conc ? ' · concentração' : ''}`
    : `${ef.nome}${nv} saiu de ${a.nome||'?'}${extra && extra.motivo ? ' · '+extra.motivo : ''}`;
  try { M.evento(tipo, {charId:a.tipo==='pj' ? a.id : '', charNome:a.tipo==='pj' ? a.nome : '', segredo:!ef.visivel, texto,
    dados:{efeito:ef.id, tipo:ef.tipo, k:ef.k||'', nome:ef.nome, nivel:ef.nivel||null, alvo:a, grupo:ef.grupo||'', origem:ef.origem, conc:ef.conc, dur:ef.dur, visivel:ef.visivel, ...(extra||{})}}); } catch {}
}
function gravar(ef){ U.mest[ef.id] = ef; const p = pubDe(ef); if (p) U.pub[ef.id] = p; else delete U.pub[ef.id]; return U.store ? U.store.save(ef, p).catch(falhou) : Promise.resolve(); }

/* aplica o pedido em cada alvo (um efeito por alvo, todos com o mesmo grupo). Devolve {efs, avisos} ou {erro}. */
function aplicar(p, alvos, op){
  op = op || {};
  if (!mestre()) return {erro:'Só o mestre aplica condições e efeitos.'};
  alvos = (alvos||[]).filter(a=>a && a.id);
  if (!alvos.length) return {erro:'Escolha pelo menos um alvo.'};
  const teste = E.novoEfeito({...p, alvo:alvos[0]}); if (teste.erro) return {erro:teste.erro};
  const grupo = alvos.length>1 ? 'g'+Date.now().toString(36)+Math.random().toString(36).slice(2,5) : '';
  const efs = [], avisos = [];
  /* op.juntarConc: o efeito entra na concentração que já existe (marca da Bruxaria e da Marca do Caçador no alvo, mesa-reacoes.js) e some com ela */
  if (p.conc && p.conc.charId && op.juntarConc && concDe(p.conc.charId, true).length) p = {...p, conc:{...concDe(p.conc.charId, true)[0].conc}};
  else if (p.conc && p.conc.charId){
    const velhos = concDe(p.conc.charId, true);
    if (velhos.length && !op.trocarConc) return {confirmar:concAviso(p.conc, velhos, p), velhos};
    if (velhos.length) encerrarConc(p.conc.charId, 'começou outra concentração ('+(p.nome || (E.COND[p.k]||{}).nome || '?')+')');
    p = {...p, conc:{...p.conc, id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)}};
  }
  alvos.forEach(a=>{
    const ja = doAlvoTodos(a.tipo, a.id);
    if (p.tipo==='condicao' && E.COND[p.k] && E.COND[p.k].niveis){
      const velho = ja.find(x=>x.k===p.k);
      if (velho){ const soma = (velho.nivel||1) + (p.nivel==null ? 1 : Math.max(1, Math.floor(+p.nivel)||1));
        const r = E.nivelExaustao(velho, Math.min(6, soma)); if (r.erro) return;
        if (soma>6) avisos.push(a.nome+': Exaustão já chegou ao nível 6.');
        gravar(r.ef); efs.push(r.ef); if (!op.quieto) evento('condicao_aplicada', r.ef); return; }
    }
    if (p.tipo==='condicao' && ja.some(x=>x.k===p.k)){ avisos.push(a.nome+' já está '+E.COND[p.k].nome+'.'); return; }
    const r = E.novoEfeito({...p, alvo:a, grupo}); if (r.erro){ avisos.push(a.nome+': '+r.erro); return; }
    r.ef = ancorar(r.ef, op);
    gravar(r.ef); efs.push(r.ef); if (!op.quieto) evento('condicao_aplicada', r.ef);
  });
  /* quem mantém concentração e ficou Incapacitado (ou pior) perde a concentração */
  if (p.tipo==='condicao' && E.incapacita(p.k)) efs.forEach(ef=>{ if (ef.alvo.tipo==='pj' && concDe(ef.alvo.id, true).length){
    const r = encerrarConc(ef.alvo.id, ef.alvo.nome+' ficou '+ef.nome); avisos.push(`Concentração de ${ef.alvo.nome} terminou (${r.txt}).`); } });
  M.render();
  return {efs, avisos};
}
function remover(id, motivo, op){
  if (!mestre()) return {erro:'Só o mestre remove condições e efeitos.'};
  const ef = U.mest[id] || U.pub[id]; if (!ef) return {erro:'Efeito não encontrado.'};
  delete U.mest[id]; delete U.pub[id];
  if (U.store) U.store.del(id).catch(falhou);
  if (!(op && op.quieto)) evento('condicao_removida', ef, {motivo:motivo||'mestre removeu'});
  if (!(op && op.render===false)) M.render(); return {ok:true, ef};
}
/* todos os efeitos de uma mesma origem (ex.: tudo que o Clérigo causou) */
function removerOrigem(origemId, motivo){
  if (!mestre()) return {erro:'Só o mestre remove condições e efeitos.'};
  const l = Object.values(U.mest).filter(E.ativo).filter(ef=>ef.origem && ef.origem.id===origemId);
  l.forEach(ef=>remover(ef.id, motivo||'mestre removeu tudo de '+(ef.origem.nome||'?')));
  return {n:l.length};
}
/* Exaustão: muda o nível (0 tira) */
function mudarExaustao(tipo, id, nome, dlt){
  if (!mestre()) return;
  const velho = doAlvoTodos(tipo, id).find(x=>x.k==='exaustao'), n = (velho ? velho.nivel||1 : 0) + dlt;
  if (n<=0){ if (velho) remover(velho.id, 'nível de Exaustão chegou a 0'); return; }
  if (!velho){ aplicar({tipo:'condicao', k:'exaustao', nivel:Math.min(6,n), visivel:true}, [{tipo, id, nome}]); return; }
  const r = E.nivelExaustao(velho, Math.min(6, n)); if (r.ef){ gravar(r.ef); evento('condicao_aplicada', r.ef); M.render(); }
}

/* ---------- Fase 6: passar o tempo (mestre) e descansos ----------
   rodadas só andam com o tempo quando não estão presas a um combate ativo */
const foraDeCombateAtivo = ef => !(ef.cmb && M.efFila && M.efFila(ef.cmb.mid));
function comTempo(todosMest){ return (todosMest ? Object.values(U.mest).filter(E.ativo) : lista()).filter(ef=>ef.dur && (ef.dur.tipo==='minutos_horas' || (ef.dur.tipo==='rodadas' && foraDeCombateAtivo(ef)))).sort(ordem); }
const minTxt = m => m>=60 && m%60===0 ? (m/60)+(m===60?' hora':' horas') : m>=60 ? Math.floor(m/60)+' h '+(m%60)+' min' : m+' min';
function passarTempo(min){
  if (!mestre()) return {erro:'Só o mestre passa o tempo.'};
  const m = Math.floor(+min||0); if (m<1) return {erro:'Informe quantos minutos passar (1 ou mais).'};
  const acabou = [];
  comTempo(true).forEach(ef=>{ const r = E.tempoPasso(ef, m);
    if (r.acabou){ remover(ef.id, 'passaram '+minTxt(m)+': o tempo acabou', {render:false}); acabou.push(ef); } else if (r.mudou) gravar(r.ef); });
  M.toast('⏳ Passaram '+minTxt(m)+'.'+(acabou.length ? ' Termina agora: '+juntar(acabou)+'.' : ''));
  M.render(); return {acabou};
}
/* descanso de um personagem: encerra os "até descanso" dele; o longo tira 1 nível de Exaustão */
function descanso(tipo, alvo){
  if (!mestre()) return {erro:'Só o mestre tira os efeitos do descanso.'};
  const l = doAlvoTodos('pj', alvo.id).filter(ef=>E.terminaNoDescanso(ef, tipo));
  l.forEach(ef=>remover(ef.id, 'descanso '+tipo, {render:false}));
  /* magias de CA (mesa-conjurar.js) têm hora marcada: o descanso também passa o tempo delas, 1 hora no curto e 8 no longo */
  doAlvoTodos('pj', alvo.id).filter(ef=>['armarcana','escudofe','pelearvore'].includes(ef.acao)).forEach(ef=>{ const r = E.tempoPasso(ef, tipo==='longo' ? 480 : 60);
    if (r.acabou){ remover(ef.id, 'descanso '+tipo, {render:false}); l.push(ef); } else if (r.mudou) gravar(r.ef); });
  let ex = 0; const exEf = doAlvoTodos('pj', alvo.id).find(x=>x.k==='exaustao');
  if (tipo==='longo' && exEf){ ex = exEf.nivel||1; mudarExaustao('pj', alvo.id, alvo.nome, -1); }
  M.render(); return {acabou:l, ex, exDepois:ex ? ex-1 : 0};
}

/* ---------- Fase 4: concentração ----------
   Uma concentração = os efeitos com o mesmo conc.id (mesma aplicação, vários alvos). Cada personagem mantém só uma. */
function concDe(charId, todosMest){ return (todosMest ? Object.values(U.mest).filter(E.ativo) : lista()).filter(ef=>ef.conc && ef.conc.charId===charId).sort(ordem); }
/* "Bênção (Aldric, Lyra, Ogro)" */
function concTxt(efs){ return juntar(efs); }
function concAviso(conc, velhos, p){
  const novo = p.nome || (E.COND[p.k]||{}).nome || 'o efeito novo';
  return `${conc.nome||'Esse personagem'} já mantém concentração em ${concTxt(velhos)}. Aplicar ${novo} com concentração encerra a anterior em todos os alvos.`;
}
/* termina a concentração de um personagem: todos os efeitos ligados a ela saem, em todos os alvos */
function encerrarConc(charId, motivo){
  if (!mestre()) return {erro:'Só o mestre encerra a concentração.'};
  const l = concDe(charId, true); if (!l.length) return {n:0, txt:''};
  const txt = concTxt(l), quem = l[0].conc.nome || '?';
  l.forEach(ef=>remover(ef.id, 'concentração de '+quem+' terminou'+(motivo ? ': '+motivo : ''), {render:false}));
  U.ultimaConc = `Concentração de ${quem} terminou: ${txt}.`;
  M.render(); return {n:l.length, txt};
}

/* ---------- Fase 3: durações na fila de iniciativa ----------
   M.efFila(mid) -> {rodada, vez, idDe(alvo), idRef(ref)} (ids da fila de quem já tem iniciativa; null = fora da fila)
   M.efAncora(ef) -> {mid, rodada, vez} do combate ativo em que o alvo está, ou null */
function refQ(ef, F){ const d = ef.dur || {}; return d.tipo!=='ate_resistencia' && d.ref && d.ref.id ? F.idRef(d.ref) : F.idDe(ef.alvo); }
/* op.esteTurno: "até o fim do turno" aplicado na vez da referência acaba no fim DESTE turno (Desengajar, Disparada), não do próximo */
function ancorar(ef, op){
  if (!E.TURNO.includes(ef.dur.tipo) || !M.efAncora) return ef;
  const a = M.efAncora(ef); if (!a) return ef;
  const out = {...ef, cmb:{mid:a.mid, rodada:a.rodada||1, vez:a.vez||''}};
  const F = M.efFila(a.mid), rq = F && refQ(ef, F);
  if (ef.dur.tipo==='ate_fim_turno' && a.vez && rq && a.vez===rq && !(op && op.esteTurno)) out.dur = {...ef.dur, pulaFim:true};
  return out;
}
/* a fila andou (só o mestre chama): evs em ordem, ex.: [{tipo:'fim',quem}, {tipo:'rodada',rodada}, {tipo:'inicio',quem}] */
function turno(mid, evs){
  if (!mestre() || !M.efFila) return null;
  const F = M.efFila(mid); if (!F) return null;
  const acabou = [], resist = [], avisos = [];
  Object.values(U.mest).filter(E.ativo).filter(ef=>E.TURNO.includes(ef.dur && ef.dur.tipo)).forEach(ef0=>{
    if (ef0.cmb ? ef0.cmb.mid!==mid : !(F.idDe(ef0.alvo) || (ef0.dur.ref && F.idRef(ef0.dur.ref)))) return;
    let ef = ef0.cmb ? ef0 : {...ef0, cmb:{mid, rodada:F.rodada||1, vez:''}};
    const rq = refQ(ef, F);
    if (!rq && !ef.dur.porRodada && ef.dur.tipo!=='ate_resistencia'){
      ef = {...ef, dur:{...ef.dur, porRodada:true}};
      const quem = ef.dur.ref && ef.dur.ref.nome || ef.alvo.nome || '?';
      avisos.push(`${nomeEf(ef)} em ${ef.alvo.nome}: ${quem} não está na fila, a duração passa a contar pelas rodadas.`);
    }
    let fim = false;
    for (const ev of evs){ const r = E.passo(ef, ev, ef.dur.porRodada ? null : rq); ef = r.ef; if (r.acabou){ fim = true; break; } if (r.resist) resist.push(ef); }
    if (fim){ remover(ef.id, 'terminou a duração', {render:false}); acabou.push(ef); }
    else if (ef!==ef0) gravar(ef);
  });
  const msg = [];
  if (acabou.length) msg.push('⏳ Termina agora: '+juntar(acabou)+'.');
  resist.forEach(ef=>msg.push(`🎲 Fim do turno de ${ef.alvo.nome}: resistência de ${ef.dur.atr} CD ${ef.dur.cd} contra ${nomeEf(ef)}.`));
  msg.push(...avisos);
  if (msg.length) M.toast(msg.join(' '));
  M.render();
  return {acabou, resist, avisos};
}
/* "Bênção (Aldric, Lyra), Amedrontado (Goblin 2)" */
function juntar(efs){ const g = new Map(); efs.forEach(ef=>{ const k = nomeEf(ef); g.set(k, [...(g.get(k)||[]), ef.alvo.nome]); }); return [...g].map(([k, l])=>k+' ('+l.join(', ')+')').join(', '); }
/* fim do combate: converte o que estava ligado a esta fila */
function fimCombate(mid){
  if (!mestre()) return null;
  const F = M.efFila ? M.efFila(mid) : null, conv = [], acabou = [];
  Object.values(U.mest).filter(E.ativo).forEach(ef=>{
    if (!(ef.cmb ? ef.cmb.mid===mid : E.TURNO.includes(ef.dur && ef.dur.tipo) && F && F.idDe(ef.alvo))) return;
    const r = E.foraDeCombate(ef);
    if (r.acabou){ remover(ef.id, 'o combate terminou', {render:false}); acabou.push(ef); return; }
    gravar(r.ef); if (r.txt) conv.push(r.txt + ' (' + ef.alvo.nome + ')');
  });
  const msg = [];
  if (conv.length) msg.push('Combate encerrado. Fora de combate agora: '+conv.join('; ')+'.');
  if (acabou.length) msg.push('Terminaram com o combate: '+juntar(acabou)+'.');
  if (msg.length) M.toast(msg.join(' '));
  M.render();
  return {conv, acabou};
}
/* resistências pendentes que quem olha pode ver (jogador: só dos próprios personagens) */
function resistPend(mid){ return lista().filter(ef=>ef.resPend && ef.dur && ef.dur.tipo==='ate_resistencia' && (!mid || !ef.cmb || ef.cmb.mid===mid)); }
function resDecidir(id, passou){
  if (!mestre()) return;
  const ef = U.mest[id]; if (!ef) return;
  if (passou) remover(id, 'passou na resistência');
  else { const x = {...ef}; delete x.resPend; gravar(x); M.render(); }
}

const resBotoes = ef => `<div class="row" style="gap:6px"><button type="button" class="btn sm pri" data-efa="res-ok" data-id="${h(ef.id)}">Passou: tirar ${h(nomeEf(ef))}</button><button type="button" class="btn sm" data-efa="res-nao" data-id="${h(ef.id)}">Falhou: continua</button></div>`;

/* ---------- textos ---------- */
function durTxt(d){
  if (!d) return 'Até o mestre tirar';
  const ref = d.ref && d.ref.nome ? ' (turno de '+d.ref.nome+')' : '';
  switch (d.tipo){
    case 'rodadas': return d.n+(d.n===1?' rodada':' rodadas')+(d.resta!=null && d.resta!==d.n ? ', faltam '+d.resta : '')+(d.porRodada ? ' (contando pelas rodadas)' : ref);
    case 'ate_inicio_turno': return 'Até o início do próximo turno'+ref;
    case 'ate_fim_turno': return 'Até o fim do próximo turno'+ref;
    case 'ate_resistencia': return 'Até passar numa resistência de '+d.atr+' CD '+d.cd+' (no fim do turno)';
    case 'ate_descanso': return 'Até um descanso '+(d.descanso==='curto'?'curto ou longo':'longo');
    case 'minutos_horas': return minTxt(d.n)+(d.resta!=null && d.resta!==d.n ? ', faltam '+minTxt(d.resta) : '');
    default: return d.txt || 'Até o mestre tirar';
  }
}
const nomeEf = ef => ef.nome + (ef.k==='exaustao' ? ' '+(ef.nivel||1) : '');
/* chips de um alvo: tocar abre o detalhe */
function chips(efs, op){
  op = op || {};
  return efs.map(ef=>`<button type="button" class="ef-chip${ef.visivel?'':' oculto'}" data-efa="det" data-id="${h(ef.id)}" title="${h(nomeEf(ef))}${ef.visivel?'':' (escondido dos jogadores)'}">${h(ef.ico||'✨')}${op.so ? '' : ' '+h(nomeEf(ef))}${ef.conc?' <span aria-hidden="true">🧠</span>':''}${ef.visivel?'':' <span aria-hidden="true">🔒</span>'}</button>`).join('');
}

/* ---------- janela de aplicar ---------- */
const V0 = {tipo:'condicao', k:'envenenado', nivel:1, nome:'', ico:'✨', lembrete:'', desc:'', origem:'', conc:false, durTipo:'indefinida', n:1, unid:'rod', atr:'SAB', cd:13, descanso:'longo', ref:'', visivel:true};
function abrir(o){
  if (!mestre()) { M.toast('Só o mestre aplica condições e efeitos.'); return; }
  const c = M.efCandidatos ? M.efCandidatos(o||{}) : {alvos:[], origens:[]};
  U.form = {mid:(o&&o.mid)||'', alvos:c.alvos, origens:c.origens, v:{...V0, ...((o&&o.v)||{})}}; U.det = null; U.msg = ''; M.render();
}
function lerForm(){
  const f = document.querySelector('.ef-modal form'); if (!f || !U.form) return;
  const v = U.form.v, el = n => f.elements[n];
  ['tipo','k','nome','ico','lembrete','desc','origem','durTipo','unid','atr','descanso','ref'].forEach(n=>{ const x = el(n); if (x){ if (x.length && x[0] && x[0].type==='radio') { const on = [...x].find(r=>r.checked); if (on) v[n] = on.value; } else v[n] = x.value; } });
  ['nivel','n','cd'].forEach(n=>{ const x = el(n); if (x) v[n] = x.value; });
  ['conc','visivel'].forEach(n=>{ const x = el(n); if (x) v[n] = !!x.checked; });
  U.form.alvos.forEach((a, i)=>{ const x = f.querySelector(`[data-ef-alvo="${i}"]`); if (x) a.on = x.checked; const q = f.querySelector(`[data-ef-qual="${i}"]`); if (q) a.qual = q.value; });
}
function formHtml(){
  const F = U.form, v = F.v, sel = (n, l, cur) => `<select name="${n}">${l.map(([k,t])=>`<option value="${h(k)}"${String(k)===String(cur)?' selected':''}>${h(t)}</option>`).join('')}</select>`;
  const cond = v.tipo==='condicao', niveis = cond && E.COND[v.k] && E.COND[v.k].niveis;
  const alvos = F.alvos.length ? F.alvos.map((a, i)=>`<label class="ef-alvo"><input type="checkbox" data-ef-alvo="${i}" ${a.on?'checked':''}> ${a.tipo==='pj'?'🧝':'👹'} ${h(a.nome)}${a.qtd>1?` <span class="muted">×${a.qtd}</span>`:''}</label>${a.qtd>1 && a.opcoes && a.opcoes.length ? `<span class="small">qual deles? <select data-ef-qual="${i}" aria-label="Qual ${h(a.nome)}">${a.opcoes.map(o=>`<option value="${h(o.v)}"${o.v===a.qual?' selected':''}>${h(o.nome)}</option>`).join('')}</select></span>` : ''}`).join('') : '<span class="small muted">Nenhum alvo disponível.</span>';
  const origens = [['','— ninguém —'], ...F.origens.map(o=>[o.id, o.nome])];
  const orig = F.origens.find(o=>o.id===v.origem), podeConc = !!(orig && orig.charId);
  const d = v.durTipo;
  const durCampos = d==='rodadas' ? `<label class="f">Quantas rodadas<input name="n" type="number" min="1" max="999" value="${h(v.n)}"></label><span class="small muted">1 minuto = 10 rodadas</span>`
    : d==='minutos_horas' ? `<label class="f">Quanto tempo<input name="n" type="number" min="1" max="99999" value="${h(v.n)}"></label>${sel('unid', [['min','minutos'],['h','horas']], v.unid)}`
    : d==='ate_resistencia' ? `<label class="f">Atributo${sel('atr', E.ATRS.map(a=>[a,a]), v.atr)}</label><label class="f">CD<input name="cd" type="number" min="1" max="40" value="${h(v.cd)}"></label>`
    : d==='ate_descanso' ? `<label class="f">Descanso${sel('descanso', [['curto','curto (ou longo)'],['longo','só longo']], v.descanso)}</label>` : '';
  const refCampo = ['rodadas','ate_inicio_turno','ate_fim_turno'].includes(d) ? `<label class="f">Contado no turno de${sel('ref', [['','quem causou (origem)'], ...F.alvos.map(a=>[a.cmb||a.id, a.nome])], v.ref)}</label>` : '';
  return `<div class="ef-modal" role="dialog" aria-modal="true" aria-label="Aplicar condição ou efeito"><form class="panel ef-form" data-ef-form onsubmit="return false">
    <div class="row between"><h3 style="margin:0">Aplicar condição ou efeito</h3><button type="button" class="btn sm" data-efa="fechar" aria-label="Fechar">✕</button></div>
    <div class="row" style="gap:12px"><label><input type="radio" name="tipo" value="condicao" data-ef-re ${cond?'checked':''}> Condição</label><label><input type="radio" name="tipo" value="efeito" data-ef-re ${cond?'':'checked'}> Efeito livre (magia, habilidade...)</label></div>
    ${cond ? `<div class="row" style="gap:8px;align-items:end"><label class="f">Condição<select name="k" data-ef-re>${E.CATALOGO.map(x=>`<option value="${x.k}"${x.k===v.k?' selected':''}>${x.ico} ${h(x.nome)}</option>`).join('')}</select></label>${niveis ? `<label class="f">Níveis a somar<input name="nivel" type="number" min="1" max="6" value="${h(v.nivel)}"></label>` : ''}</div>
      <div class="small muted">${h((E.COND[v.k]||{}).txt||'')}${E.incluidas(v.k).length ? ' <b>Inclui: '+E.incluidas(v.k).map(k=>E.COND[k].nome).join(' e ')+'.</b>' : ''}</div>`
    : `<div class="row" style="gap:8px"><label class="f" style="flex:1">Nome<input name="nome" maxlength="60" value="${h(v.nome)}" placeholder="Ex.: Bênção"></label><label class="f" style="width:64px">Ícone<input name="ico" maxlength="4" value="${h(v.ico)}"></label></div>
      <label class="f">Lembrete para quem rola<input name="lembrete" maxlength="200" value="${h(v.lembrete)}" placeholder="Ex.: +1d4 em ataques e resistências"></label>
      <label class="f">Descrição (opcional)<input name="desc" maxlength="400" value="${h(v.desc)}"></label>`}
    <fieldset class="ef-alvos"><legend class="small">Alvos (um efeito para cada)</legend>${alvos}</fieldset>
    <div class="row" style="gap:8px;align-items:end"><label class="f">Quem causou${sel('origem', origens, v.origem).replace('<select name="origem"', '<select name="origem" data-ef-re')}</label>
      <label class="small" title="${podeConc?'':'Escolha um personagem como origem'}"><input type="checkbox" name="conc" ${v.conc&&podeConc?'checked':''} ${podeConc?'':'disabled'}> Mantido por concentração${orig&&podeConc?' de '+h(orig.nome):''}</label></div>
    <div class="row" style="gap:8px;align-items:end"><label class="f">Duração${sel('durTipo', Object.entries(E.DURACOES), d).replace('<select name="durTipo"', '<select name="durTipo" data-ef-re')}</label>${durCampos}${refCampo}</div>
    <label class="small"><input type="checkbox" name="visivel" ${v.visivel?'checked':''}> Visível para os jogadores <span class="muted">(o jogador sempre vê o que está no próprio personagem)</span></label>
    ${U.msg ? `<div class="small n1" role="alert">${h(U.msg)}</div>` : ''}
    ${F.confirma ? `<div class="cmb-emp" role="alert">🧠 ${h(F.confirma)}<div class="row" style="gap:6px;margin-top:6px"><button type="button" class="btn sm pri" data-efa="aplicar-conc">Encerrar a anterior e aplicar</button><button type="button" class="btn sm" data-efa="conc-nao">Voltar</button></div></div>` : ''}
    <div class="row" style="gap:8px"><button type="button" class="btn pri" data-efa="aplicar">Aplicar</button><button type="button" class="btn" data-efa="fechar">Cancelar</button></div>
  </form></div>`;
}
/* monta o pedido a partir da janela e aplica */
function enviar(trocar){
  lerForm(); const F = U.form, v = F.v; F.confirma = '';
  const orig = F.origens.find(o=>o.id===v.origem) || null;
  const marcados = F.alvos.filter(a=>a.on);
  if (!marcados.length){ U.msg = 'Marque pelo menos um alvo.'; M.render(); return; }
  const refAlvo = v.ref ? F.alvos.find(a=>(a.cmb||a.id)===v.ref) : null;
  const ref = refAlvo ? {id:refAlvo.tipo==='pj' ? 'pj:'+refAlvo.id : (refAlvo.cmb||refAlvo.id), nome:refAlvo.nome} : orig ? {id:orig.id, nome:orig.nome} : null;
  const n = Math.floor(+v.n) || 0;
  const dur = {tipo:v.durTipo, n:v.durTipo==='minutos_horas' && v.unid==='h' ? n*60 : n, ref, atr:v.atr, cd:+v.cd, descanso:v.descanso};
  const p = {tipo:v.tipo, k:v.k, nivel:v.nivel, nome:v.nome, ico:v.ico, lembrete:v.lembrete, desc:v.desc, visivel:v.visivel, dur,
    origem:orig ? {id:orig.id, nome:orig.nome} : null, conc:v.conc && orig && orig.charId ? {charId:orig.charId, nome:orig.nome} : null};
  const t = E.novoEfeito({...p, alvo:{tipo:'pj', id:'x'}}); if (t.erro){ U.msg = t.erro; M.render(); return; }
  if (p.conc && !trocar){ const velhos = concDe(p.conc.charId, true);
    if (velhos.length){ U.msg = ''; U.form.confirma = concAviso(p.conc, velhos, p); M.render(); return; } }
  const alvos = marcados.map(a=>M.efResolver ? M.efResolver(a, a.qual) : {tipo:a.tipo, id:a.id, nome:a.nome, mid:a.mid});
  const r = aplicar(p, alvos, {trocarConc:!!trocar});
  if (r.erro || r.confirmar){ U.msg = r.erro || r.confirmar; M.render(); return; }
  U.form = null; M.render();
  M.toast((r.efs.length ? nomeEf(r.efs[0])+' aplicado em '+r.efs.length+(r.efs.length===1?' alvo':' alvos')+'.' : 'Nada novo aplicado.')+(r.avisos.length ? ' '+r.avisos.join(' ') : ''));
}

/* ---------- detalhe de um efeito ---------- */
function detHtml(){
  const ef = lista().find(x=>x.id===U.det); if (!ef){ U.det = null; return ''; }
  const m = mestre(), c = ef.k && E.COND[ef.k], inc = ef.k ? E.incluidas(ef.k) : [];
  const mesmaOrigem = m && ef.origem ? Object.values(U.mest).filter(E.ativo).filter(x=>x.origem && x.origem.id===ef.origem.id).length : 0;
  return `<div class="ef-modal" role="dialog" aria-modal="true" aria-label="${h(nomeEf(ef))}"><div class="panel ef-form">
    <div class="row between"><h3 style="margin:0">${h(ef.ico||'✨')} ${h(nomeEf(ef))}</h3><button type="button" class="btn sm" data-efa="fechar" aria-label="Fechar">✕</button></div>
    <div class="small">Em <b>${h(ef.alvo.nome||'?')}</b>${ef.origem && ef.origem.nome ? ' · causado por <b>'+h(ef.origem.nome)+'</b>' : ''}${ef.conc ? ' · 🧠 concentração de <b>'+h(ef.conc.nome)+'</b>' : ''}</div>
    <div class="small">⏳ ${h(durTxt(ef.dur))}${m ? (ef.visivel ? ' · visível para os jogadores' : ' · 🔒 escondido dos jogadores') : ''}</div>
    ${ef.desc ? `<div class="small">${h(ef.desc)}</div>` : ''}
    ${ef.lembrete ? `<div class="small"><b>Lembrete:</b> ${h(ef.lembrete)}</div>` : ''}
    ${inc.length ? `<div class="small"><b>Inclui:</b> ${inc.map(k=>E.COND[k].ico+' '+h(E.COND[k].nome)).join(', ')}</div>` : ''}
    ${c && c.contra ? `<div class="small muted">Ataques contra: ${h(c.contra)}</div>` : ''}
    ${ef.resPend ? `<div class="small" role="status">🎲 Resistência de ${h(ef.dur.atr)} CD ${h(ef.dur.cd)} pendente (fim do turno de ${h(ef.alvo.nome)}).</div>${m ? resBotoes(ef) : ''}` : ''}
    ${ef.virtual && M.efVirtualBt ? `<div class="row" style="gap:8px">${M.efVirtualBt(ef)}</div>` : ''}
    ${m && !ef.virtual ? `<div class="row" style="gap:8px">${ef.k==='exaustao' ? `<button type="button" class="btn sm" data-efa="ex" data-id="${h(ef.id)}" data-d="-1">− 1 nível</button><button type="button" class="btn sm" data-efa="ex" data-id="${h(ef.id)}" data-d="1" ${ef.nivel>=6?'disabled':''}>+ 1 nível</button>` : ''}
      <button type="button" class="btn sm" data-efa="remover" data-id="${h(ef.id)}">Remover</button>
      ${ef.conc ? `<button type="button" class="btn sm" data-efa="conc-fim" data-id="${h(ef.conc.charId)}">Encerrar concentração de ${h(ef.conc.nome)}</button>` : ''}
      ${mesmaOrigem>1 ? `<button type="button" class="btn sm" data-efa="remover-origem" data-id="${h(ef.origem.id)}">Remover tudo de ${h(ef.origem.nome)} (${mesmaOrigem})</button>` : ''}</div>` : ''}
  </div></div>`;
}
function modal(){
  if (U.form && !mestre()) U.form = null;
  if (U.form) lerForm(); /* a tela vai ser redesenhada: guarda o que já foi digitado */
  return U.form ? formHtml().replace(/ name="(?!tipo")(\w+)"/g, ' name="$1" id="ef-$1"') : U.det ? detHtml() : '';
}

/* ---------- eventos da tela (atributos data-efa; o mesa.html não trata esses) ---------- */
document.addEventListener('click', e=>{
  const t = e.target.closest('[data-efa]'); if (!t) return;
  const a = t.dataset.efa; e.preventDefault(); e.stopPropagation();
  if (a==='abrir') abrir({mid:t.dataset.mid||'', foco:t.dataset.foco||''});
  else if (a==='fechar'){ U.form = null; U.det = null; M.render(); }
  else if (a==='aplicar') enviar();
  else if (a==='aplicar-conc') enviar(true);
  else if (a==='conc-nao'){ if (U.form) U.form.confirma = ''; M.render(); }
  else if (a==='conc-fim'){ const r = encerrarConc(t.dataset.id, 'o mestre encerrou'); if (r.erro) M.toast(r.erro); else if (r.n) M.toast(U.ultimaConc); U.det = null; M.render(); }
  else if (a==='det'){ U.det = t.dataset.id; U.form = null; M.render(); }
  else if (a==='remover'){ const r = remover(t.dataset.id); if (r.erro) M.toast(r.erro); U.det = null; M.render(); }
  else if (a==='remover-origem'){ const r = removerOrigem(t.dataset.id); if (r.erro) M.toast(r.erro); else M.toast(r.n+' efeitos removidos.'); U.det = null; M.render(); }
  else if (a==='res-ok' || a==='res-nao'){ resDecidir(t.dataset.id, a==='res-ok'); }
  else if (a==='ex'){ const ef = U.mest[t.dataset.id]; if (ef) mudarExaustao(ef.alvo.tipo, ef.alvo.id, ef.alvo.nome, +t.dataset.d||0); }
}, true);
document.addEventListener('change', e=>{ if (e.target.closest('.ef-modal') && e.target.hasAttribute('data-ef-re')){ lerForm(); M.render(); } }, true);
document.addEventListener('keydown', e=>{ if (e.key==='Escape' && (U.form || U.det)){ U.form = null; U.det = null; M.render(); } });

(function css(){
  const c = document.createElement('style');
  c.textContent = `
.ef-modal{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.55);display:flex;align-items:flex-start;justify-content:center;padding:24px 12px;overflow:auto}
.ef-modal .ef-form{width:min(560px,100%);display:flex;flex-direction:column;gap:10px;margin:0}
.ef-modal label.f{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--muted);min-width:0}
.ef-modal fieldset{border:1px solid var(--line);border-radius:8px;padding:6px 10px;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}
.ef-modal .ef-alvo{display:inline-flex;gap:4px;align-items:center;font-size:13px}
.ef-chip{display:inline-flex;align-items:center;gap:3px;font:inherit;font-size:12px;padding:2px 7px;border-radius:999px;border:1px solid #b5653a;background:rgba(181,101,58,.15);color:#f3e3c8;cursor:pointer}
.ef-chip.oculto{border-style:dashed;opacity:.85}
.ef-chip.inc{cursor:default;opacity:.75;border-style:dotted}
.cmb-efs{display:inline-flex;gap:2px;flex-wrap:wrap}.cmb-efs .ef-chip{padding:1px 4px;font-size:11px}
.cmb-add-ef{padding:0 6px;font-size:12px;line-height:18px;border-radius:999px;border:1px dashed var(--line2,#666);background:none;color:inherit;cursor:pointer}`;
  document.head.appendChild(c);
})();

return {start, incapaz, lista, doAlvo, doAlvoTodos, resumo, icones, chips, aplicar, remover, removerOrigem, mudarExaustao, abrir, modal, durTxt,
  turno, fimCombate, resistPend, resDecidir, resBotoes, nomeEf, concDe, concTxt, encerrarConc, comTempo, passarTempo, descanso, minTxt,
  pronto: () => U.prontoM, aberto: () => !!(U.form || U.det), _U: U};
};
