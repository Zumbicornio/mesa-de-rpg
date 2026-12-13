/* Mesa de RPG — condições e efeitos com duração (spec condicoes-efeitos-mesa-de-rpg.md).
   Carregado antes do script principal. Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html).

   Fase 1: catálogo fixo das 15 condições do D&D 5.5 (+ a regra da casa "Sem cura") e o modelo EfeitoAtivo.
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
    txt:'Vira pedra (ou outra substância inanimada): Incapacitado, deslocamento 0, não envelhece. Falha automática nas resistências de Força e Destreza; ataques contra a criatura têm vantagem. Resistência a todo dano e imune a veneno.',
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
  if (o.conc && o.conc.charId) ef.conc = {charId:txtLim(o.conc.charId, 80), nome:txtLim(o.conc.nome, 60)};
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

return {ATRIBUICAO, CATALOGO, COND, OFICIAIS, DURACOES, ATRS, incluidas, normDur, novoEfeito, nivelExaustao, ativo, encerrar};
})();
