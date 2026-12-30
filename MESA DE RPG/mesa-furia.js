/* ================= FÚRIA DO BÁRBARO =================
   EXCEÇÃO À REGRA GERAL: condições e efeitos só lembram (nada entra sozinho na rolagem). A Fúria é a única que a Mesa aplica de verdade:
     dano    +2 / +3 (nível 9) / +4 (nível 16) nos ataques que usam Força (attacks() no mesa.html; modificador, não dobra no crítico);
     d20     vantagem em testes e resistências de Força (rolAlvo no mesa.html);
     defesa  resistência a concussão, perfurante e cortante (pjResist no mesa.html, lido pelo mesa-dano.js);
     magia   não conjura (mesa-conjurar.js) e perde a concentração (quem encerra é a tela do mestre, efConcVigia).
   Regras: SRD 5.2.1. Quem entra é o jogador (ação bônus), sem aprovação; dono da ficha e mestre podem encerrar.
   Na vez dele em combate, entrar gasta a ação bônus do turno (mesa-acoes.js: M.bonus diz se está livre, M.marcaBonus grava); sem ela, não entra.
   Banco: nada novo. Fica em estado/<dono>.chars[ficha]:
     furia {on, at, cmb (combate em que entrou), ok (última rodada já respondida), ext (turno em que usou o dano extra), caiu, fim (motivo)}
     furiaImp  quantas vezes usou a Fúria Implacável desde o último descanso (a CD sobe 5 por vez)
   O update do banco mescla os campos: desligar grava on:false, nunca apaga.
     imprud {ch (janela: do turno em que usou até o começo do próximo turno dele, como a da reação), on}
   ATAQUE IMPRUDENTE (nível 2, SRD 5.2.1, pedido de 28/12): escolhido antes do primeiro ataque do turno, sem gastar ação. Até o início do próximo
     turno, vantagem nos ataques com Força (rolAlvo no mesa.html; pedido em mesa-jogada.js) e os ataques contra ele têm vantagem (aviso e botão em mesa-dano.js).
   Para os chips (ficha, token, fila, Início) vira um efeito "virtual" (id furia:<ficha>), que não existe em efeitos/.
   "A Fúria continua?" sai dos dados da fila (vez e rodada), sem depender da tela do mestre. */
window.MESA_FURIA = function(M){
'use strict';
const h = M.h, TIPOS = ['concussão', 'perfurante', 'cortante'];
const bonus = n => n >= 16 ? 4 : n >= 9 ? 3 : 2;
const bruta = c => { const f = c && M.bruto(c).furia; return f && f.on ? f : null; };
const ficha = id => M.chars().find(c => c.id === id);
const caido = c => (+M.bruto(c).dano || 0) >= M.maxPv(c);

/* por que a Fúria não vale mais ('' = vale). 'implacavel' = caiu a 0 PV no nível 11+, falta decidir no teste.
   Nada aqui pode chamar derive() nem efetiva(): derive() chama ativa(). */
function porque(c, f){
  if (c.classe !== 'barbaro') return 'mudou de classe';
  if (M.pesada(c)) return 'vestiu armadura pesada';
  const cai = caido(c), morto = ((M.bruto(c).morte || {}).f || 0) >= 3;
  if (cai) return c.nivel >= 11 && !morto ? 'implacavel' : 'caiu a 0 PV';
  if (f.caiu) return 'caiu a 0 PV';
  const x = M.incapaz(c.id, c.nivel >= 15); return x ? 'ficou ' + x : '';
}
/* Fúria valendo agora: {bonus, f} ou null */
function ativa(c){ const f = bruta(c); return f && !porque(c, f) ? {bonus:bonus(c.nivel), f} : null; }

/* combate ativo em que o personagem está, com iniciativa: ult = última rodada em que o turno dele já terminou */
function turno(c){
  for (const [mid, doc] of Object.entries(M.combates())){
    if (!doc || !doc.ativo || !(doc.pjs || []).some(p => p.charId === c.id)) continue;
    const com = M.ordem(doc, mid).com, eu = com.findIndex(x => x.id === 'pj:' + c.id), k = com.findIndex(x => x.id === doc.vez), rod = doc.rodada || 1;
    return {mid, chave:mid + '|' + (doc.inicio || 0), rod, vez:doc.vez || '', minha:eu >= 0 && eu === k, ult:eu >= 0 && k > eu ? rod : rod - 1};
  }
  return null;
}
/* o turno dele acabou (fora aquele em que entrou em Fúria) e ninguém respondeu se continua. Fúria Persistente (nível 15) não pergunta */
function pergunta(c){
  const a = ativa(c), t = a && c.nivel < 15 ? turno(c) : null;
  return !!t && t.ult > (a.f.cmb === t.chave ? a.f.ok || 0 : 0);
}

function podeEntrar(c){
  const e = M.efetiva(c), u = M.usos(c);
  if (c.classe !== 'barbaro') return {ok:false, motivo:'Só o Bárbaro entra em Fúria.'};
  if (bruta(c)) return {ok:false, motivo:'Já está em Fúria.'};
  if (u.livres <= 0) return {ok:false, motivo:'Sem usos de Fúria. Um descanso curto devolve 1; o longo, todos.'};
  if (M.pesada(e)) return {ok:false, motivo:'Não dá para entrar em Fúria com armadura pesada.'};
  if (caido(e)) return {ok:false, motivo:'Está com 0 PV.'};
  const x = M.incapaz(c.id, false); if (x) return {ok:false, motivo:'Não dá para agir: está ' + x + '.'};
  const b = M.bonus && M.bonus(c); return b && !b.ok ? {ok:false, motivo:'Ação bônus já usada neste turno.'} : {ok:true, motivo:''};
}
function evento(tipo, c, texto, motivo){
  M.evento(tipo, {charId:c.id, charNome:c.nome, segredo:M.oculta(c), texto, dados:{efeito:'furia:' + c.id, tipo:'efeito', k:'', nome:'Fúria', alvo:{tipo:'pj', id:c.id, nome:c.nome}, visivel:!M.oculta(c), ...(motivo ? {motivo} : {})}});
}
async function entrar(c){
  if (!c || !M.isMine(c)) return false;
  const p = podeEntrar(c); if (!p.ok){ M.toast(p.motivo); return false; }
  const t = turno(c), conc = M.conc(c), u = M.usos(c), b = M.bonus && M.bonus(c);
  await M.mudar(c, e => { if (b && b.ch && M.marcaBonus) M.marcaBonus(e, b.ch, 'Fúria'); e.recursos ||= {}; e.recursos.furia = Math.min(u.total, (+e.recursos.furia || 0) + 1);
    e.furia = {on:true, at:Date.now(), cmb:t ? t.chave : '', ok:t ? (t.minha ? t.rod : t.ult) : 0, ext:'', caiu:0, fim:''}; });
  const r = u.livres - 1, resta = r === 1 ? 'resta 1 uso' : r ? `restam ${r} usos` : 'era o último uso';
  evento('condicao_aplicada', c, `${c.nome} entrou em Fúria (${resta})`);
  M.toast(`😡 ${c.nome} entrou em Fúria (${resta}).${conc ? ' A concentração em ' + conc + ' termina.' : ''}`); M.render();
  return true;
}
const meus = new Set(); /* fúrias que esta tela encerrou: não avisa de novo */
async function encerrar(c, motivo, quieto){
  const f = c && bruta(c); if (!f || !M.isMine(c)) return false;
  meus.add(c.id + ':' + f.at);
  await M.mudar(c, e => { desligar(e, motivo); });
  evento('condicao_removida', c, `${c.nome} saiu da Fúria${motivo ? ' · ' + motivo : ''}`, motivo);
  if (!quieto) M.toast(`A Fúria de ${c.nome} terminou${motivo ? ': ' + motivo : ''}.`);
  M.render(); return true;
}
function desligar(e, motivo){ if (e.furia && e.furia.on) e.furia = {...e.furia, on:false, caiu:0, fim:motivo || ''}; }
function descanso(e){ desligar(e, 'descanso'); if (e.furiaImp) e.furiaImp = 0; }
async function continuar(c){ const t = turno(c); if (!t || !bruta(c) || !M.isMine(c)) return; await M.mudar(c, e => { e.furia = {...e.furia, cmb:t.chave, ok:t.ult}; }); M.render(); }
function fimCombate(doc){ if (M.mestre()) (doc && doc.pjs || []).forEach(p => { const c = ficha(p.charId); if (c) encerrar(c, 'o combate terminou'); }); }
function tempo(min){ if (M.mestre() && min >= 10) M.chars().forEach(c => { if (bruta(c)) encerrar(c, 'passaram 10 minutos'); }); }

/* a cada desenho da tela (dono e mestre): grava o fim quando ela deixa de valer e avisa o dono quando outra pessoa encerrou */
const feito = new Set(), antes = {};
function vigia(){
  M.chars().forEach(c => {
    if (!M.isMine(c)) return;
    const f = bruta(c), tinha = antes[c.id]; antes[c.id] = f ? f.at : 0;
    if (!f){ if (tinha && !M.mestre() && !meus.has(c.id + ':' + tinha)) M.toast(`A Fúria de ${c.nome} terminou${(M.bruto(c).furia || {}).fim ? ': ' + M.bruto(c).furia.fim : ''}.`); return; }
    const p = porque(M.efetiva(c), f), k = c.id + ':' + f.at + ':' + p; if (!p) return;
    if (p === 'implacavel'){ if (!f.caiu) M.mudar(c, e => { e.furia = {...e.furia, caiu:Date.now()}; }); return; }
    if (!feito.has(k)){ feito.add(k); encerrar(c, p); }
  });
}

/* ---------- nível 11: Fúria Implacável ---------- */
const cdImp = c => 10 + 5 * (+M.bruto(c).furiaImp || 0);
const espImp = c => { const f = bruta(c); return !!f && porque(c, f) === 'implacavel'; };
async function implacavel(c){
  if (!c || !M.isMine(c) || !espImp(c)) return null;
  if (M.semCura(c)){ M.toast(c.nome + ' está com Sem cura: não recupera PV.'); return null; }
  const r = M.rolarCon(c, cdImp(c)); if (!r) return null;
  if (!r.ok){ await encerrar(c, 'falhou na Fúria Implacável'); return r; }
  const pv = 2 * c.nivel;
  await M.mudar(c, (e, d) => { e.dano = Math.max(0, d.max - pv); e.furiaImp = (+e.furiaImp || 0) + 1; e.furia = {...e.furia, caiu:0}; });
  M.toast(`😡 Fúria Implacável: ${c.nome} fica de pé com ${pv} PV.`); M.render(); return r;
}

/* ---------- Ataque Imprudente ---------- */
function imprudente(c){ const x = c && M.bruto(c).imprud; if (!x || !x.on || !x.ch || c.classe !== 'barbaro') return false; return x.ch === M.janela(c); }
/* {ok, motivo}: na vez dele, antes do primeiro ataque */
function podeImprud(c){
  if (c.classe !== 'barbaro' || c.nivel < 2) return {ok:false, motivo:'só o Bárbaro de nível 2 ou mais'};
  const t = turno(c); if (!t || !t.minha) return {ok:false, motivo:'só na sua vez, em combate'};
  if (M.jaAtacou(c)) return {ok:false, motivo:'você já atacou neste turno: a escolha é antes do primeiro ataque'};
  const x = M.incapaz(c.id, false); return x ? {ok:false, motivo:'não dá para agir: está ' + x} : {ok:true, motivo:''};
}
function eventoImp(tipo, c, texto){ M.evento(tipo, {charId:c.id, charNome:c.nome, segredo:M.oculta(c), texto, dados:{efeito:'imprud:' + c.id, tipo:'efeito', k:'', nome:'Ataque Imprudente', alvo:{tipo:'pj', id:c.id, nome:c.nome}, visivel:!M.oculta(c)}}); }
async function usarImprud(c){
  if (!c || !M.isMine(c) || imprudente(c)) return false;
  const p = podeImprud(c); if (!p.ok){ M.toast('Ataque Imprudente: ' + p.motivo + '.'); return false; }
  await M.mudar(c, e => { e.imprud = {ch:M.janela(c), on:true}; });
  eventoImp('condicao_aplicada', c, c.nome + ' ataca com imprudência');
  M.toast('💢 ' + c.nome + ': vantagem nos ataques com Força até o início do próximo turno. Ataques contra você também têm vantagem.'); M.render(); return true;
}
/* o jogador só desiste antes de atacar; o mestre tira quando quiser */
async function tirarImprud(c){
  if (!c || !M.isMine(c) || !imprudente(c)) return false;
  if (!M.mestre() && !podeImprud(c).ok){ M.toast('Depois do primeiro ataque não dá para desistir: vale até o início do seu próximo turno.'); return false; }
  await M.mudar(c, e => { e.imprud = {...e.imprud, on:false}; });
  eventoImp('condicao_removida', c, 'Ataque Imprudente saiu de ' + c.nome); M.render(); return true;
}
const IMP_TXT = 'Vantagem nos seus ataques com Força até o início do seu próximo turno; até lá, os ataques contra você também têm vantagem.';
/* no quadro Ataques da ficha */
function imprudHtml(c){
  if (c.classe !== 'barbaro' || c.nivel < 2 || !turno(c)) return '';
  const on = imprudente(c), p = podeImprud(c);
  return `<div class="li" style="align-items:center"><span><b>💢 Ataque Imprudente</b>${on ? ' <span class="badge gold">valendo</span>' : ''}<br><span class="small muted">${h(IMP_TXT)}${on || p.ok ? '' : ' <b>Agora não: ' + h(p.motivo) + '.</b>'}</span></span>
    ${M.isMine(c) ? `<button type="button" class="btn sm" data-act="furia-imprud${on ? '-x' : ''}" data-id="${h(c.id)}"${on ? (p.ok || M.mestre() ? '' : ' disabled') : p.ok ? '' : ' disabled'}>${on ? 'Desistir' : 'Usar'}</button>` : ''}</div>`;
}
/* opções do painel do alvo (mesa-acoes.js) */
function opcoes(c){
  if (c.classe !== 'barbaro') return [];
  const out = [], L = s => String(s || '').replace(/\.$/, '').replace(/^./, x => x.toLowerCase()), u = M.usos(c), p = podeEntrar(c);
  out.push({ref:'furia', nome:'😡 ' + (bruta(c) ? 'Fúria (valendo)' : 'Entrar em Fúria'), info:`+${bonus(c.nivel)} no dano com Força, vantagem em testes de Força e metade do dano de concussão, perfurante e cortante. Gasta a ação bônus · ${u.livres} de ${u.total} usos`, nao:p.ok ? '' : L(p.motivo), fazer:entrar});
  if (c.nivel >= 2){ const on = imprudente(c), q = podeImprud(c);
    out.push({ref:'imprud', nome:'💢 Ataque Imprudente' + (on ? ' (valendo)' : ''), info:IMP_TXT + (on ? q.ok ? ' Toque para desistir.' : '' : ' Não gasta ação: escolha antes do primeiro ataque.'), nao:q.ok ? '' : on ? 'já está valendo até o início do seu próximo turno' : q.motivo, fazer:on ? tirarImprud : usarImprud}); }
  return out;
}

/* ---------- dano extra da subclasse, uma vez por turno ---------- */
/* o último ataque dele (até 5 minutos): dá o tipo de dano do Frenesi e diz se foi crítico */
const ultimo = (c, sohForca) => M.feed().find(r => r.charId === c.id && r.tipo === 'ataque' && r.danoTipo && !r.magia && !r.furiaExtra && Date.now() - (r.at || 0) < 3e5 && (!sohForca || r.furiaD)) || null;
/* Ataque Furtivo do Ladino: usa o mesmo quadro (uma vez por turno, dobra no crítico, vai para o alvo do último ataque) */
function furtivo(c){
  const f = M.bruto(c).furia || {}, t = turno(c), u = M.feed().find(r => r.charId === c.id && r.tipo === 'ataque' && r.danoTipo && !r.magia && !r.furiaExtra && Date.now() - (r.at || 0) < 3e5) || null, v = u && u.furtivo ? u : null;
  return {ic:'🗡️', nome:'Ataque Furtivo', f:Math.ceil(c.nivel / 2) + 'd6', ult:v, tipos:[v ? v.danoTipo : 'perfurante'], crit:!!v && v.nat >= (v.critMin || 20), usado:!!t && f.ext === t.chave + '|' + t.rod + '|' + t.vez,
    txt:'Depois de acertar com arma de Acuidade ou à distância, uma vez por turno: com Vantagem no ataque, ou com um aliado a até 1,5 m do alvo e sem Desvantagem.'};
}
/* escolhas de classe com dano a mais, uma vez por turno ao acertar com arma: Golpe Divino (Clérigo 7), Golpe Primal (Druida 7) e Matador de Colossos (Caçador 3) */
function deClasse(c){
  const tem = (k, n) => (M.esc ? M.esc(c, k) : []).includes(n);
  const X = tem('golpes', 'Golpe Divino') ? {ic:'✨', nome:'Golpe Divino', f:(c.nivel >= 14 ? 2 : 1) + 'd8', tipos:['radiante', 'necrótico'], txt:'Depois de acertar com arma, uma vez em cada turno seu.'}
    : tem('furiaelem', 'Golpe Primal') ? {ic:'🌿', nome:'Golpe Primal', f:(c.nivel >= 15 ? 2 : 1) + 'd8', tipos:['fogo', 'frio', 'elétrico', 'trovejante'], txt:'Depois de acertar com arma ou com um ataque da Forma Selvagem, uma vez em cada turno seu.'}
    : tem('presa', 'Matador de Colossos') ? {ic:'🏹', nome:'Matador de Colossos', f:'1d8', txt:'Depois de acertar com arma uma criatura que já está ferida, uma vez por turno.'} : null;
  if (!X) return null;
  const f = M.bruto(c).furia || {}, t = turno(c), u = M.feed().find(r => r.charId === c.id && r.tipo === 'ataque' && r.comArma && r.danoTipo && Date.now() - (r.at || 0) < 3e5) || null;
  return {...X, tipos:X.tipos || [u ? u.danoTipo : 'perfurante'], ult:u, crit:!!u && u.nat >= (u.critMin || 20), usado:!!t && f.ext === t.chave + '|' + t.rod + '|' + t.vez};
}
function extra(c, d){
  if (c.classe === 'ladino') return furtivo(c);
  { const x = deClasse(c); if (x) return x; }
  const a = ativa(c); if (!a || c.nivel < 3) return null;
  const s = M.sub(c), t = turno(c), usado = !!t && a.f.ext === t.chave + '|' + t.rod + '|' + t.vez;
  if (/Berserker/.test(s)){ const u = ultimo(c, true), arma = (d.ataques || []).find(x => x.furia && x.id !== '_desarmado');
    return {nome:'Frenesi', f:a.bonus + 'd6', tipos:[u ? u.danoTipo : arma ? arma.dano : 'concussão'], crit:!!u && u.nat >= (u.critMin || 20), usado, txt:'Com Ataque Imprudente: no primeiro acerto do seu turno com um ataque de Força. O tipo é o da arma.'}; }
  if (/Fanático/.test(s)){ const u = ultimo(c, false), m = Math.floor(c.nivel / 2);
    return {nome:'Fúria Divina', f:'1d6' + (m ? '+' + m : ''), tipos:['necrótico', 'radiante'], crit:!!u && u.nat >= (u.critMin || 20), usado, txt:'No primeiro acerto de cada turno seu, com arma ou ataque desarmado.'}; }
  return null;
}
async function rolarExtra(c, tipo){
  if (!c || !M.isMine(c)) return null;
  const x = extra(c, M.derive(M.efetiva(c))); if (!x) return null;
  if (x.usado){ M.toast(x.nome + ': já usado neste turno.'); return null; }
  const F = M.rollFormula(x.f, x.crit), t = turno(c);
  if (t) await M.mudar(c, e => { e.furia = {...e.furia, ext:t.chave + '|' + t.rod + '|' + t.vez}; });
  const r = {charId:c.id, nome:c.nome, rot:x.nome + (x.crit ? ' (crítico: dados em dobro)' : ''), tipo:'ataque', semAtaque:true, furiaExtra:true, formula:x.f, dados:F.dados, mod:F.mod, total:F.total, danoN:F.total, danoTipo:x.tipos.includes(tipo) ? tipo : x.tipos[0], at:Date.now()};
  { const u = 'ult' in x ? x.ult : ultimo(c, x.nome === 'Frenesi'); if (u && u.alvo){ r.alvo = u.alvo; r.mid = u.mid || ''; if (u.mon) r.mon = u.mon; } } /* mesmo alvo do ataque que acertou */
  M.registrar(r); return r;
}
function extraHtml(c, d){
  const x = extra(c, d); if (!x) return '';
  return `<div class="li" style="align-items:center"><span><b>${x.ic || '😡'} ${h(x.nome)}</b><br><span class="small muted">${h(x.txt)}${x.nome === 'Frenesi' && turno(c) && !imprudente(c) ? ' <b>Você não está com Ataque Imprudente.</b>' : ''}${x.usado ? ' <b>Já usado neste turno.</b>' : x.crit ? ' <b>O último ataque foi crítico: rola o dobro de dados.</b>' : ''}</span></span>
    <span class="row" style="gap:6px"><span class="small">${h(x.f)}</span>${M.isMine(c) ? x.tipos.map(t => `<button class="btn sm" data-act="furia-extra" data-id="${h(c.id)}" data-t="${h(t)}"${x.usado ? ' disabled' : ''}>${x.tipos.length > 1 ? h(t[0].toUpperCase() + t.slice(1)) : 'Rolar ' + h(t)}</button>`).join('') : ''}</span></div>`;
}

/* ---------- textos e telas ---------- */
function descricao(c){
  const n = c.nivel, s = M.sub(c), L = [`+${bonus(n)} no dano dos ataques com Força, vantagem em testes e resistências de Força, e metade do dano de concussão, perfurante e cortante: o QG já conta. Sem conjurar nem se concentrar.`];
  L.push(n >= 15 ? 'Fúria Persistente: dura 10 minutos sem precisar estender. Ao rolar iniciativa, uma vez por descanso longo, você pode recuperar todos os usos de Fúria.'
    : 'Dura até o fim do próximo turno. Atacar um inimigo, forçar um teste de resistência ou gastar a ação bônus estende por mais um turno, até 10 minutos.');
  if (n >= 11) L.push(`Fúria Implacável: ao cair a 0 PV, teste de Constituição CD ${cdImp(c)} para ficar com ${2 * n} PV.`);
  if (n >= 3 && /Coração/.test(s)) L.push('Lembrete do Coração Selvagem (o QG não aplica): escolha o espírito ao entrar. Urso: metade de todo dano, menos energia, necrótico, psíquico e radiante. Águia: Desengajar e Disparada junto com a ação bônus. Lobo: aliados têm vantagem contra inimigos a até 1,5 m de você.');
  if (n >= 3 && /Árvore/.test(s)) L.push(`Lembrete da Árvore do Mundo (o QG não aplica): ao entrar, ${n} PV temporários para você; no início de cada turno seu, outra criatura a até 3 m ganha ${bonus(n)}d6 PV temporários.`);
  return L.join(' ');
}
function virtuais(){
  const out = []; M.chars().forEach(c => {
    /* sem lembrete: com ele, toda rolagem abriria a janela de escolha */
    if (imprudente(c)) out.push({id:'imprud:' + c.id, virtual:'imprud', sessao:'', alvo:{tipo:'pj', id:c.id, nome:c.nome, mid:''}, tipo:'efeito', k:'', nome:'Ataque Imprudente', ico:'💢', desc:IMP_TXT, lembrete:'', origem:null, conc:null, grupo:'',
      visivel:!M.oculta(c), criadoEm:2, fimEm:null, fimMotivo:'', dur:{tipo:'indefinida', txt:'Até o início do próximo turno de ' + c.nome}});
    if (!ativa(c)) return;
    out.push({id:'furia:' + c.id, virtual:'furia', sessao:'', alvo:{tipo:'pj', id:c.id, nome:c.nome, mid:''}, tipo:'efeito', k:'', nome:'Fúria', ico:'😡', desc:descricao(c), lembrete:'', origem:null, conc:null, grupo:'',
      visivel:!M.oculta(c), criadoEm:bruta(c).at || 1, fimEm:null, fimMotivo:'', dur:{tipo:'indefinida', txt:c.nivel >= 15 ? 'Até 10 minutos' : 'Até o fim do próximo turno, se não estender'}}); });
  return out;
}
const btFim = (c, rot) => `<button type="button" class="btn sm" data-act="furia-fim" data-id="${h(c.id)}">${rot || 'Encerrar Fúria'}</button>`;
const btEntrar = (c, p) => `<button type="button" class="btn sm${p.ok ? ' pri' : ''}" data-act="furia-entrar" data-id="${h(c.id)}"${p.ok ? '' : ' disabled'}>😡 Entrar em Fúria</button>`;
/* na linha do recurso Fúria */
function linha(c){
  if (!M.isMine(c)) return '';
  if (bruta(c)) return ` ${btFim(c)}`;
  const p = podeEntrar(c); return ` ${btEntrar(c, p)}${p.ok ? '' : ` <span class="small muted">${h(p.motivo)}</span>`}`;
}
/* no quadro "O que fazer agora", durante o combate */
function agora(c){
  if (c.classe !== 'barbaro' || !turno(c) || !podeEntrar(c).ok) return null;
  const u = M.usos(c); return {k:'furia', ic:'😡', txt:`<b>Você pode entrar em Fúria</b> (ação bônus). <span class="muted small">${u.livres} de ${u.total} usos.</span>`, btn:btEntrar(c, {ok:true})};
}
const btsPerg = c => `<span class="row" style="gap:6px"><button type="button" class="btn sm pri" data-act="furia-sim" data-id="${h(c.id)}">Sim, continua</button>${btFim(c, 'Encerrar')}</span>`;
/* alertas do dono (os dois) e do mestre (só a Fúria Implacável; a pergunta do turno aparece na fila) */
function alertas(){
  const out = []; M.chars().forEach(c => { if (!bruta(c) || !M.isMine(c)) return;
    if (espImp(c)) out.push({id:c.id, k:'implacavel', ic:'😡', txt:`${h(c.nome)} caiu em Fúria. Fúria Implacável: Constituição CD ${cdImp(c)} para ficar com ${2 * c.nivel} PV`, btn:`<span class="row" style="gap:6px"><button type="button" class="btn pri" data-act="furia-imp" data-id="${h(c.id)}">Rolar Constituição</button>${btFim(c)}</span>`});
    else if (!M.mestre() && pergunta(c)) out.push({id:c.id, k:'furia-fim', ic:'😡', txt:`A Fúria de ${h(c.nome)} continua? <span class="small">Só se você atacou um inimigo, forçou um teste de resistência ou gastou a ação bônus.</span>`, btn:btsPerg(c)}); });
  return out;
}
function fila(doc){
  return !M.mestre() ? '' : (doc.pjs || []).map(p => ficha(p.charId)).filter(c => c && pergunta(c)).map(c => `<div class="cmb-emp cmb-furia">😡 <b>A Fúria de ${h(c.nome)} continua?</b> <span class="small muted">Continua se atacou um inimigo, forçou um teste de resistência ou gastou a ação bônus.</span> ${btsPerg(c)}</div>`).join('');
}
document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-act^="furia-"]'); if (!t || t.disabled) return;
  const c = ficha(t.dataset.id), a = t.dataset.act; if (!c) return;
  if (a === 'furia-entrar') entrar(c); else if (a === 'furia-fim') encerrar(c, M.mestre() && !M.dono(c) ? 'o mestre encerrou' : '');
  else if (a === 'furia-imprud') usarImprud(c); else if (a === 'furia-imprud-x') tirarImprud(c);
  else if (a === 'furia-sim') continuar(c); else if (a === 'furia-imp') implacavel(c); else if (a === 'furia-extra') rolarExtra(c, t.dataset.t);
});
return {imprudente, podeImprud, usarImprud, tirarImprud, imprudHtml, opcoes, TIPOS, ativa, entrar, encerrar, podeEntrar, continuar, descanso, fimCombate, tempo, vigia, virtuais, linha, agora, alertas, fila, extraHtml, rolarExtra, implacavel, pergunta, turno, emFuria:c => !!bruta(c)};
};
