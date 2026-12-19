/* ================= ESPADA LÍNGUA FLAMEJANTE =================
   Como a Fúria (mesa-furia.js), é exceção à regra de só lembrar: com a arma acesa, o QG aplica de verdade
     dano  +2d6 de Fogo em todo ataque com ela (attacks e rolExec no mesa.html; os dados dobram no crítico; entra como segunda parte do dano);
     luz   o token ilumina 12 m de luz plena e mais 12 m de penumbra (mesa-luz.js, pelo luzExtra das masmorras).
   Vale com o item no inventário, sintonizado (exige sintonia) e a arma dele na lista de ataques.
   Regras (Livro do Mestre / SRD 5.2.1): acende com uma Ação Bônus até apagar (outra Ação Bônus) ou soltar a arma.
   Quem acende e apaga é o dono da ficha, sem aprovação; o mestre também apaga. Caiu a 0 PV = soltou a arma: apaga sozinha.
   Na vez dele em combate, acender e apagar gastam a ação bônus do turno (mesa-acoes.js: M.bonus diz se está livre, M.marcaBonus grava).
   Apagar sem a ação bônus livre não dá (só o mestre apaga). Apagar fora da vez dele não conta (o mestre decide na mesa).
   Banco: nada novo. Fica em estado/<dono>.chars[ficha].chama = {on, arma (id da arma em c.armas), at, fim (motivo)}.
   O update do banco mescla os campos: apagar grava on:false, nunca apaga o campo.
   Nos chips (ficha, token, fila, Início) vira um efeito "virtual" (id chama:<ficha>), como a Fúria. */
window.MESA_CHAMA = function(M){
'use strict';
const h = M.h, DADO = '2d6', TIPO = 'fogo', LUZ = {b:8, f:8}; /* luz em quadrados de 1,5 m */
const ficha = id => M.chars().find(c => c.id === id);
const bruta = c => { const f = c && M.bruto(c).chama; return f && f.on ? f : null; };
const caido = c => (+M.bruto(c).dano || 0) >= M.maxPv(c);
/* armas da ficha que são Língua Flamejante e valem agora (item no inventário e sintonizado) */
const armas = c => (c && c.armas || []).filter(w => M.ehChama(w) && M.itemVale(c, w));
const temArma = c => (c && c.armas || []).some(w => M.ehChama(w));

/* por que a chama não vale mais ('' = vale) */
function porque(c, f){
  const w = (c.armas || []).find(x => x.id === f.arma);
  if (!w || !M.ehChama(w)) return 'a arma saiu da ficha';
  if (!M.itemVale(c, w)) return 'perdeu a sintonia com a arma';
  if (caido(c)) return 'caiu a 0 PV e soltou a arma';
  return '';
}
/* arma acesa agora (a arma de c.armas) ou null */
function acesa(c){ const f = bruta(c); if (!f || porque(c, f)) return null; return (c.armas || []).find(w => w.id === f.arma) || null; }

function podeAcender(c, w){
  if (!w || !M.ehChama(w)) return {ok:false, motivo:'Esta arma não é uma Língua Flamejante.'};
  if (!M.itemVale(c, w)) return {ok:false, motivo:'Sintonize com ' + (w.item || 'a arma') + ' para acender.'};
  if (caido(c)) return {ok:false, motivo:'Está com 0 PV.'};
  const x = M.incapaz(c.id, false); if (x) return {ok:false, motivo:'Não dá para agir: está ' + x + '.'};
  return bonusOk(c) ? {ok:true, motivo:''} : {ok:false, motivo:'Ação bônus já usada neste turno.'};
}
const bonusOk = c => { const b = M.bonus && M.bonus(c); return !b || b.ok; };
function evento(tipo, c, texto, motivo){
  M.evento(tipo, {charId:c.id, charNome:c.nome, segredo:M.oculta(c), texto, dados:{efeito:'chama:' + c.id, tipo:'efeito', k:'', nome:'Língua Flamejante', alvo:{tipo:'pj', id:c.id, nome:c.nome}, visivel:!M.oculta(c), ...(motivo ? {motivo} : {})}});
}
async function acender(c, wid){
  if (!c || !M.isMine(c)) return false;
  const w = (c.armas || []).find(x => x.id === wid) || armas(c)[0], p = podeAcender(c, w);
  if (!p.ok){ M.toast(p.motivo); return false; }
  const b = M.bonus && M.bonus(c);
  await M.mudar(c, e => { if (b && b.ch && M.marcaBonus) M.marcaBonus(e, b.ch, 'acendeu a Língua Flamejante'); e.chama = {on:true, arma:w.id, at:Date.now(), fim:''}; });
  evento('condicao_aplicada', c, `${c.nome} acendeu ${w.nome}`);
  M.toast(`🔥 ${w.nome} pegou fogo: +2d6 de Fogo nos ataques com ela e luz de 12 m (mais 12 m de penumbra).`); M.render();
  return true;
}
const meus = new Set(); /* chamas que esta tela apagou: não avisa de novo */
/* gasta = apagar pelo botão do dono (Ação Bônus); apagar sozinha (0 PV, sintonia) ou pelo mestre não gasta */
async function apagar(c, motivo, quieto, gasta){
  const f = c && bruta(c); if (!f || !M.isMine(c)) return false;
  const b = gasta && M.bonus ? M.bonus(c) : null;
  if (b && !b.ok){ M.toast('Ação bônus já usada neste turno: a chama só apaga no próximo turno (ou o mestre apaga).'); return false; }
  meus.add(c.id + ':' + f.at);
  await M.mudar(c, e => { if (b && b.ch && M.marcaBonus) M.marcaBonus(e, b.ch, 'apagou a Língua Flamejante'); if (e.chama && e.chama.on) e.chama = {...e.chama, on:false, fim:motivo || ''}; });
  evento('condicao_removida', c, `${c.nome} apagou a Língua Flamejante${motivo ? ' · ' + motivo : ''}`, motivo);
  if (!quieto) M.toast(`A chama de ${c.nome} apagou${motivo ? ': ' + motivo : ''}.`);
  M.render(); return true;
}

/* a cada desenho da tela (dono e mestre): grava o fim quando deixa de valer e avisa o dono quando outra pessoa apagou */
const feito = new Set(), antes = {};
function vigia(){
  M.chars().forEach(c => {
    if (!M.isMine(c)) return;
    const f = bruta(c), tinha = antes[c.id]; antes[c.id] = f ? f.at : 0;
    if (!f){ if (tinha && !M.mestre() && !meus.has(c.id + ':' + tinha)) M.toast(`A chama de ${c.nome} apagou${(M.bruto(c).chama || {}).fim ? ': ' + M.bruto(c).chama.fim : ''}.`); return; }
    const p = porque(c, f), k = c.id + ':' + f.at + ':' + p; if (!p) return;
    if (!feito.has(k)){ feito.add(k); apagar(c, p); }
  });
}

/* ---------- telas ---------- */
const btApagar = (c, rot) => `<button type="button" class="btn sm" data-act="chama-apagar" data-id="${h(c.id)}" title="Ação Bônus">${rot || 'Apagar'}</button>`;
const btAcender = (c, w, p) => `<button type="button" class="btn sm${p.ok ? ' pri' : ''}" data-act="chama-acender" data-id="${h(c.id)}" data-w="${h(w.id)}" title="${h(p.ok ? 'Ação Bônus: +2d6 de Fogo nos ataques com ela e luz de 12 m' : p.motivo)}"${p.ok ? '' : ' disabled'}>🔥 Acender</button>`;
/* na linha do ataque (a = ataque de attacks(), a.id = id da arma) */
function botao(c, a){
  const w = (c.armas || []).find(x => x.id === a.id); if (!w || !M.ehChama(w) || !M.isMine(c)) return '';
  const ac = acesa(c);
  if (ac && ac.id === w.id) return btApagar(c);
  return btAcender(c, w, ac ? {ok:false, motivo:'Já tem outra Língua Flamejante acesa.'} : podeAcender(c, w));
}
/* aviso na ficha: tem a arma mas ainda falta sintonizar */
function nota(c){
  if (!c || armas(c).length) return '';
  const t = temArma(c) ? 'Língua Flamejante: sintonize com ela para poder acender (+2d6 de Fogo e luz).'
    : M.temItem(c) ? 'Língua Flamejante no inventário, mas a arma não está nos ataques: tire o item e adicione de novo pela lista de itens mágicos, escolhendo a arma.' : '';
  return t ? `<div class="small muted" style="margin-bottom:8px">🔥 ${t}</div>` : '';
}
/* no quadro "O que fazer agora", durante o combate */
function agora(c){
  if (!M.emCombate(c) || acesa(c)) return null;
  const w = armas(c)[0]; if (!w || !podeAcender(c, w).ok) return null;
  return {k:'chama', ic:'🔥', txt:`<b>Você pode acender ${h(w.nome)}</b> (ação bônus). <span class="muted small">+2d6 de Fogo nos ataques com ela e luz de 12 m.</span>`, btn:btAcender(c, w, {ok:true})};
}
function virtuais(){
  const out = []; M.chars().forEach(c => { const w = acesa(c); if (!w) return;
    out.push({id:'chama:' + c.id, virtual:'chama', sessao:'', alvo:{tipo:'pj', id:c.id, nome:c.nome, mid:''}, tipo:'efeito', k:'', nome:'Língua Flamejante acesa', ico:'🔥',
      desc:`${w.nome} em chamas: +2d6 de Fogo em todo ataque com ela (o QG já soma; no crítico, os dados dobram). Luz plena em 12 m e penumbra por mais 12 m: o mapa já mostra. Apagar é uma Ação Bônus; soltar a arma também apaga.`,
      lembrete:'', origem:null, conc:null, grupo:'', visivel:!M.oculta(c), criadoEm:bruta(c).at || 1, fimEm:null, fimMotivo:'', dur:{tipo:'indefinida', txt:'Até apagar ou soltar a arma'}}); });
  return out;
}
/* luz que o personagem carrega por causa da chama ({b, f} em quadrados) ou null */
const luz = c => acesa(c) ? LUZ : null;

document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-act^="chama-"]'); if (!t || t.disabled) return;
  const c = ficha(t.dataset.id), a = t.dataset.act; if (!c) return;
  if (a === 'chama-acender') acender(c, t.dataset.w);
  else if (a === 'chama-apagar'){ const mes = M.mestre() && !M.dono(c); apagar(c, mes ? 'o mestre apagou' : '', false, !mes); }
});
return {DADO, TIPO, LUZ, acesa, armas, podeAcender, acender, apagar, vigia, botao, nota, agora, virtuais, luz, btApagar};
};
