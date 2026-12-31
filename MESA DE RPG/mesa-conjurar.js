/* Mesa de RPG — conjurar magias pela ficha e rolar recursos com dado (Fases 4 e 5 da spec magias-rolagens-spec.md).
   Carregado antes do script principal; o mesa.html chama window.MESA_CONJ() depois de montar tudo e guarda em window.MESA_CJ.
   Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html): tudo fica dentro da função.
   Usa do mesa.html: S, SPELLS, ruleKey, derive, efetiva, est, changeEstado, testeD20, modoJunto, rollFormula, registrarRolagem,
   aplicarPv, isMine, rolFeed, toast, render, h, sg, AB_NOME, modDe, classRes, EF, DANO.
   Como cada magia rola vem de window.MESA_SPELL_ROLL (dados-magias-rolagem.js, gerado por FERRAMENTAS/srd/magias-rolagem.js).

   Conjurar: escolhe o círculo (só os com espaço livre e >= círculo da magia; Pacto conta), gasta o espaço (ou não, para item ou
   recurso que conjura de graça) e rola conforme o modo:
     atk   d20 + ataque de magia pelo motor testeD20; dano no r.extra/danoN (o mestre aplica com 🎯). Um ataque por raio.
     res   rola o dano e manda r.area (como os itens do Homebrew): o mestre abre o Efeito em área já preenchido.
     auto  rola o dano (por dardo) e vai para 🎯 Aplicar dano, que acerta sempre (r.semAtaque).
     cura  rola a cura; o mestre (ou o dono, nas próprias fichas) aplica com 💚.  temp: PV temporários no próprio conjurador.
     extra só registra; o dano extra rola pelos dados clicáveis do texto quando acertar.   nada: só registra.
   Concentração: efeito "Concentrando: <magia>" no próprio conjurador (decisão de 2026-12-15). Quem aplica efeitos é o mestre:
   se o mestre conjura, aplica na hora; se é o jogador, a rolagem leva r.conc e a tela do mestre aplica quando a vê (vigiar). */
window.MESA_CONJ = function(){
'use strict';
const ROLL = () => window.MESA_SPELL_ROLL || {};
const FACES = n => n>=17?12:n>=11?10:n>=5?8:6;
const TIPOS = ['ácido','contundente','cortante','elétrico','energia','fogo','frio','necrótico','perfurante','psíquico','radiante','trovejante','venenoso'];
const curaFeita = {};

function magia(nome){ return SPELLS[ruleKey(nome)] || null; }
function regra(m){ return m ? ROLL()[m.en] || null : null; }
/* em Fúria (mesa-furia.js) e na Forma Selvagem (mesa-forma.js) não se conjura: nem abrir o quadro, nem confirmar um que já estava aberto */
const impede = (c, nome) => naoConjura(c, nome), semIcone = t => t.replace(/^\S+ /, '');
/* área da magia (spec areas-magia-mapa.md): a forma da regra, com o raio que cresce por círculo (Nuvem de Névoa: +6 m) */
function formaDe(R, m, circ){
  if (!R || !R.forma || !window.MESA_AREAS) return null;
  const fo = {...R.forma}, x = Math.max(0, (+circ||0) - (+m.circ||0)); if (fo.sobe && x) fo.t = fo.t + fo.sobe*x; delete fo.sobe;
  return MESA_AREAS.valida(fo);
}
const temConc = (m, R) => !!(R && R.conc) || /concentra/i.test(m && m.dur || '');
/* Fase 4 das áreas: o jogador escolhe no mapa onde a magia cai. Vale com o mapa da masmorra na tela, o token do personagem nele
   e combate rolando ali; senão conjura como antes. Só nas magias de resistência e nas que só registram (Teia, Névoa). */
const MODOS_MAPA = {res:1, nada:1};
function mapaDe(c){
  const T = typeof MAS!=='undefined' && MAS.tok, cx = T && MAS.ctx ? MAS.ctx() : null;
  if (!T || !T.area || !T.area.pode || !cx || !cx.mid || !(typeof cmbDoc==='function' && cmbDoc(cx.mid)) || !T.area.pode(cx.mid, 'pj:'+c.id)) return null;
  return {T, mid:cx.mid};
}
/* círculo do quadro aberto */
function circDe(c, d, m, Q){
  const truque = +m.circ===0, ops = opcoes(c, d, m), op = ops.find(o=>o.v===Q.slot) || ops[0];
  return truque ? 0 : Q.gastar ? (op ? op.circ : +m.circ) : Math.max(+m.circ, +Q.circLivre||+m.circ);
}
function formaQuadro(c, Q){
  const m = magia(Q.nome), R = regra(m); if (!m || !R || !MODOS_MAPA[R.modo]) return null;
  return formaDe(R, m, circDe(c, derive(efetiva(c)), m, Q));
}
/* "📐 Escolher onde": o quadro some e a área abre no mapa, saindo do token do personagem; "✔ Conjurar aqui" conjura */
function onde(c){
  const Q = S.conj; if (!Q || Q.charId!==c.id) return;
  const m = magia(Q.nome), R = regra(m), fo = formaQuadro(c, Q), L = mapaDe(c);
  if (!fo || !L){ toast('Abra o mapa da masmorra do combate, com o seu token, para escolher onde.'); return; }
  const tipo = R.tipo==='escolha' ? (Q.tipo||'fogo') : R.tipo || '', solta = !fo.pessoal && fo.f!=='emanacao';
  Q.mapa = true; delete Q.posta; delete Q.dentro;
  const ok = L.T.area.abrir({mid:L.mid, forma:fo, de:'pj:'+c.id, tipo, nome:m.nome, fixo:true, sai:true, alc:fo.alc||0, okRot:'✔ Conjurar aqui', xRot:'✖ Voltar',
    dica:solta ? 'Toque onde '+m.nome+' vai '+(fo.f==='esfera' ? 'explodir' : 'cair')+'.' : '',
    ao:(pos, tids)=>{ const q = S.conj; if (!q || q.charId!==c.id) return; q.mapa = false; q.posta = pos; q.dentro = tids; confirmar(c); },
    fim:()=>{ if (S.conj){ S.conj.mapa = false; render(true); } }});
  if (!ok){ Q.mapa = false; toast('Abra o mapa da masmorra do combate, com o seu token, para escolher onde.'); }
  render(true);
  /* o mapa sobe para o topo da tela (a faixa da área fica embaixo, no celular) */
  if (ok) setTimeout(()=>{ const w = document.querySelector('.mapwrap'); if (w) window.scrollTo(0, Math.max(0, w.getBoundingClientRect().top + window.scrollY - 8)); }, 60);
}
/* "Conjurar" do quadro (e "✔ Conjurar aqui"): com a aprovação de jogadas ligada vira pedido (mesa-jogada.js); senão rola na hora */
async function confirmar(c){
  const Q = S.conj; if (!Q || !c) return null;
  if (typeof JOGADA!=='undefined' && JOGADA.usa(c)){ S.conj = null;
    JOGADA.iniciar(c, {tipo:'magia', ref:Q.nome, slot:Q.slot, gastar:Q.gastar, circLivre:Q.circLivre, tipoDano:Q.tipo, ...(Q.posta ? {posta:Q.posta, dentro:Q.dentro||[]} : {})}); return null; }
  return conjurar(c);
}
/* a área posta vai na rolagem: r.forma (pequeno, sem coleção nova) e r.alvos = quem o jogador vê dentro */
function comForma(r, Q, alvos){
  if (!Q || !Q.posta || !window.MESA_AREAS) return;
  const p = Q.posta, fo = MESA_AREAS.valida(p); if (!fo) return;
  ['x','y','ang'].forEach(k=>{ if (isFinite(+p[k])) fo[k] = +p[k]; }); if (p.de) fo.de = String(p.de); fo.mid = String(p.mid||''); fo.andar = +p.andar||0;
  r.forma = fo;
  if (!alvos.length && Array.isArray(Q.dentro) && Q.dentro.length) r.alvos = Q.dentro.slice(0, 40);
  try { if (typeof MAS!=='undefined' && MAS.tok && MAS.tok.area) MAS.tok.area.mostrar(fo, r.area ? r.area.tipo : '', r.rot || '', r.nome || ''); } catch(e){}
}

/* ---------- magias que mexem na CA (30/12) ----------
   A magia vira um efeito em quem a recebeu (r.alvos; sem alvo, r.quem ou quem conjurou) e a ficha soma sozinha enquanto ele durar
   (caMagia no mesa.html lê o campo acao). Em monstro o efeito é só lembrete. Quem aplica é o QG do mestre, como na concentração:
   na hora, se foi o mestre; pelo histórico (vigiar), se foi o jogador. Escudo da Fé entra na concentração e some com ela. */
const CA_MAG = {
  'Mage Armor':{acao:'armarcana', ico:'🔷', dur:{tipo:'minutos_horas', n:480}, desc:'Sem armadura, a CA base é 13 + Destreza (escudo soma). Acaba em 8 horas ou ao vestir uma armadura.', lembrete:'CA 13 + Destreza sem armadura: a ficha já soma'},
  'Shield of Faith':{acao:'escudofe', ico:'🔰', dur:{tipo:'minutos_horas', n:10}, desc:'+2 na CA enquanto durar a concentração (até 10 minutos).', lembrete:'+2 na CA: a ficha já soma'},
  'Barkskin':{acao:'pelearvore', ico:'🌳', dur:{tipo:'minutos_horas', n:60}, desc:'A CA não fica menor que 17. Acaba em 1 hora.', lembrete:'CA mínima 17: a ficha já conta'}
};
const caDe = nome => CA_MAG[(magia(nome) || {}).en] || null;
const deArmadura = c => !!c && c.armadura !== 'nenhuma' && !!ARMORS[c.armadura];
function aplicarCa(r){
  const X = r && caDe(r.magia); if (!X || !S.isMaster || !EF.aplicar) return;
  const m = magia(r.magia), quem = S.chars.find(c=>c.id===r.charId), nomeMon = id => { try { return (MAS.tok.monstrosPv(r.mid)||[]).find(t=>t.id===id)?.nome || ''; } catch(e){ return ''; } };
  const tids = (r.alvos||[]).length ? r.alvos : ['pj:'+(r.quem || r.charId)];
  tids.forEach(tid=>{
    const [t, id] = String(tid).split(/:(.*)/), c = t==='pj' ? S.chars.find(x=>x.id===id) : null;
    if (t==='pj' && !c) return;
    if (X.acao==='armarcana' && deArmadura(c)){ toast(c.nome+' está de armadura: '+m.nome+' não faz efeito.'); return; }
    const alvo = c ? {tipo:'pj', id, nome:c.nome} : efResolver({tipo:'mon', id, nome:nomeMon(id), mid:r.mid||''}); if (!alvo) return;
    const eid = 'ca-'+r.id+'-'+id, ja = EF.doAlvoTodos(alvo.tipo, alvo.id); if (ja.some(e=>e.id===eid)) return;
    /* a mesma magia de novo: vale a mais nova. A de concentração (outro conjurador) fica até a dele acabar; na CA conta uma vez só */
    ja.filter(e=>e.acao===X.acao && !e.conc).forEach(e=>EF.remover(e.id, 'conjurada de novo', {quieto:true, render:false}));
    const conc = temConc(m, regra(m)) && quem;
    const res = EF.aplicar({id:eid, tipo:'efeito', nome:m.nome, acao:X.acao, ico:X.ico, desc:X.desc, lembrete:X.lembrete, visivel:true, dur:{...X.dur},
      origem:quem ? {id:quem.id, nome:quem.nome} : null, ...(conc ? {conc:{charId:quem.id, nome:quem.nome}} : {})}, [alvo], {juntarConc:true});
    if (res && res.erro) toast(m.nome+': '+res.erro);
  });
}
/* QG do mestre: vestiu armadura, a Armadura Arcana acaba (a ficha já não soma; aqui o efeito sai da lista) */
function caArmadura(){
  if (!S.isMaster) return;
  S.chars.forEach(c=>{ if (!deArmadura(c)) return;
    EF.doAlvoTodos('pj', c.id).filter(e=>e.acao==='armarcana').forEach(e=>EF.remover(e.id, 'vestiu armadura', {render:false})); });
}

/* círculos que dá para usar: [{v:'3' ou 'pacto', circ, livres, rot}] */
function opcoes(c, d, m){
  if (!d.magia || !m || +m.circ===0) return [];
  const e = est(c), out = [];
  (d.magia.slots||[]).forEach((n,i)=>{ const circ=i+1, livres=n-(e.espacos[i]||0); if (circ>=m.circ && livres>0) out.push({v:String(circ), circ, livres, rot:circ+'º círculo ('+livres+(livres>1?' livres':' livre')+')'}); });
  const p = d.magia.pacto; if (p && p.circ>=m.circ && p.qtd-(e.pacto||0)>0){ const l=p.qtd-(e.pacto||0); out.push({v:'pacto', circ:p.circ, livres:l, rot:'Pacto, '+p.circ+'º círculo ('+l+(l>1?' livres':' livre')+')'}); }
  return out;
}
/* "8d6" + 2×"1d6" = "10d6"; dados diferentes viram soma ("2d10+4d6"). O modificador fixo da base fica no fim. */
function somaDados(base, sobe, x){
  if (!sobe || x<=0) return base;
  const b = /^(\d+)d(\d+)(.*)$/.exec(base), s = /^(\d+)d(\d+)$/.exec(sobe); if (!b || !s) return base+'+'+(x*(+(s&&s[1])||1))+'d'+(s?s[2]:6);
  if (b[2]===s[2]) return (+b[1]+x*+s[1])+'d'+b[2]+b[3];
  return base+'+'+(x*+s[1])+'d'+s[2];
}
const multDados = (f, k) => k<=1 ? f : f.replace(/^(\d+)d/, (_, n)=>(+n*k)+'d');
const comMod = (f, m) => m ? f+(m>0?'+':'')+m : f;

/* Afinidade Elemental (Feitiçaria Dracônica 6): Carisma em uma jogada de dano da magia do tipo escolhido ("Veneno" vale para "venenoso") */
const semAc = s => String(s||'').normalize('NFD').replace(/[^A-Za-z]/g,'').toLowerCase();
function afim(c, tipo){ const a = semAc(escLista(c,'afinidade')[0]); return a && tipo && semAc(tipo).startsWith(a) ? Math.max(0, modDe(c,'CAR')||0) : 0; }
/* o que a magia vai fazer, em texto, para o quadro de conjurar */
function resumo(c, d, m, R, circ, tipo){
  const f = formula(c, d, m, R, circ);
  if (!R || R.modo==='nada') return 'Sem rolagem ao conjurar.';
  const t0 = R.tipo==='escolha' ? (tipo||'tipo à escolha') : R.tipo, af = f.dano && ['atk','res','auto'].includes(R.modo) ? afim(c, t0) : 0;
  const t = t0+(af ? ` (+${af} da Afinidade Elemental${f.n>1 ? ' em uma das jogadas' : ''})` : '');
  if (R.modo==='atk') return `Ataque com magia ${sg(d.magia?d.magia.atk:0)}${f.n>1?` · ${f.n} ${R.sobeN||R.raios?'raios':'ataques'}`:''} · dano ${f.dano} ${t}`;
  if (R.modo==='res') return `Teste de resistência de ${AB_NOME[R.ab]} CD ${d.magia?d.magia.cd:'?'} · dano ${f.dano} ${t}${R.metade?' (sucesso: metade)':' (sucesso: nada)'}`;
  if (R.modo==='auto') return `Acerta sempre${f.n>1?` · ${f.n} dardos de ${f.dano}`:` · dano ${f.dano}`} ${t}`;
  if (R.modo==='cura') return `Cura ${f.cura}${R.alvos>1?` (até ${R.alvos} criaturas)`:''}`;
  if (R.modo==='temp') return `${f.cura} PV temporários`;
  if (R.modo==='extra') return `+${f.dano} de dano ${t} nos acertos (role pelos dados do texto da magia)`;
  return '';
}
function formula(c, d, m, R, circ){
  const x = Math.max(0, (circ||0) - (+m.circ||0)), nv = +c.nivel||1, mult = +m.circ===0 ? (nv>=17?4:nv>=11?3:nv>=5?2:1) : 1;
  const mod = d.magia ? (modDe(c, d.magia.ab)||0) : 0;
  let dano = R && R.dano ? somaDados(R.dano, R.sobe, x) : '', cura = R && R.cura ? somaDados(R.cura, R.sobe, x) : '';
  if (R && R.truque) dano = multDados(dano, mult);
  /* Explosão Agonizante (Bruxo): Carisma no dano do truque escolhido */
  if (+m.circ===0 && dano && !(R && R.somaMod) && escLista(c,'invocacao').some(s=>s==='Explosão Agonizante ('+m.nome+')')) dano = comMod(dano, modDe(c,'CAR')||0);
  /* Conjuração Potente (Clérigo e Druida, nível 7): Sabedoria no dano dos truques da classe */
  if (+m.circ===0 && dano && !(R && R.somaMod) && ['golpes','furiaelem'].some(k=>escLista(c,k).includes('Conjuração Potente')) && magiaDaClasse(m.nome, c.classe)) dano = comMod(dano, modDe(c,'SAB')||0);
  if (R && R.somaMod){ if (dano) dano = comMod(dano, mod); if (cura) cura = comMod(cura, mod); }
  if (R && R.sobeFixo && x) cura = comMod(cura, R.sobeFixo*x);
  let n = (R && R.n) || 1; if (R && R.sobeN) n += R.sobeN*x; if (R && R.raios) n = mult;
  return {dano, cura, n};
}

/* ---------- botão e quadro na ficha ---------- */
function botao(c, s){
  if (!isMine(c)) return '';
  const m = magia(s.nome); if (!m) return '';
  if (+s.circ>0 && !s.prep && !s.extra) return '';
  const nao = impede(c, m.nome); if (nao) return ` <button type="button" class="btn sm conj-b" disabled title="${h(semIcone(nao))}" aria-label="${h(semIcone(nao))}">✨</button>`;
  return ` <button type="button" class="btn sm conj-b" data-act="conj-abrir" data-n="${h(s.nome)}" title="Conjurar ${h(m.nome)}" aria-label="Conjurar ${h(m.nome)}">✨</button>`;
}
/* magia que a ficha conjura sem gastar espaço: Invocações, Arcano Místico, Domínio de Magias e Magias Assinatura.
   {src, livres, rec, nome}: rec = o contador que ela gasta (uma vez por descanso). null = não tem */
function semEspacoDe(c, nome){
  const a = semprePrep(c).find(x=>x.livre && ruleKey(x.nome)===ruleKey(nome)); if (!a) return null;
  if (!a.rec) return {src:a.src, livres:Infinity, rec:''};
  const r = classRes(c).find(x=>x.k===a.rec); return r ? {src:a.src, rec:a.rec, nome:r.nome, livres:Math.max(0, r.total - (+(est(c).recursos||{})[a.rec]||0))} : null;
}
/* Armadura de Sombras (invocação): Armadura Arcana sem espaço, só em quem conjura */
const soEmSi = (c, m) => m.en==='Mage Armor' && S.conj && !S.conj.gastar && escLista(c,'invocacao').includes('Armadura de Sombras');
function painel(c, d){
  const Q = S.conj; if (!Q || Q.charId!==c.id || Q.mapa) return '';
  const m = magia(Q.nome); if (!m) return '';
  const R = regra(m), ops = opcoes(c, d, m), truque = +m.circ===0;
  const op = ops.find(o=>o.v===Q.slot) || ops[0];
  const LV = truque ? null : semEspacoDe(c, m.nome); /* sem espaço, sai no círculo da própria magia */
  const circ = truque ? 0 : Q.gastar ? (op ? op.circ : 0) : LV ? +m.circ : Math.max(+m.circ, +Q.circLivre||+m.circ);
  const semEspaco = !truque && Q.gastar && !op;
  /* em quem cai a magia de CA; no pedido com alvo (mesa-jogada.js) a escolha é no mapa ou na lista */
  const X = CA_MAG[m.en], emQuem = X && !(typeof JOGADA!=='undefined' && JOGADA.usa(c)) && !soEmSi(c, m) ? S.chars.filter(x=>x.id===c.id || !x.status || !x.status.tipo || x.status.tipo==='ativo') : [];
  const alvoCa = X && (emQuem.find(x=>x.id===Q.quem) || c), caSel = X ? `<div class="small row" style="gap:6px;flex-wrap:wrap">${emQuem.length>1 ? `<label>Em quem <select data-conj="quem">${emQuem.map(x=>`<option value="${h(x.id)}"${x.id===alvoCa.id?' selected':''}>${h(x.nome)}</option>`).join('')}</select></label>` : ''}
    <span class="muted">${h(X.desc)} A CA da ficha muda sozinha.</span></div>${X.acao==='armarcana' && deArmadura(efetiva(alvoCa)) ? `<div class="small" style="color:var(--orange)">⚠️ ${h(alvoCa.nome)} está de armadura: a magia não faz efeito.</div>` : ''}` : '';
  const conc = temConc(m, R), velhos = conc && EF.concDe ? EF.concDe(c.id) : [];
  const circSel = truque ? '' : Q.gastar
    ? (ops.length ? `<label class="small">Círculo <select data-conj="slot">${ops.map(o=>`<option value="${o.v}"${op&&o.v===op.v?' selected':''}>${h(o.rot)}</option>`).join('')}</select></label>` : `<span class="err small">Sem espaço de ${m.circ}º círculo ou maior.</span>`)
    : LV ? `<span class="small muted">No ${m.circ}º círculo.</span>` : `<label class="small">Círculo <select data-conj="circLivre">${[1,2,3,4,5,6,7,8,9].filter(k=>k>=m.circ).map(k=>`<option value="${k}"${k===circ?' selected':''}>${k}º</option>`).join('')}</select></label>`;
  const onde = mapaDe(c) ? formaQuadro(c, Q) : null;
  const tipoSel = R && R.tipo==='escolha' ? `<label class="small">Tipo de dano <select data-conj="tipo">${TIPOS.map(t=>`<option${t===(Q.tipo||'fogo')?' selected':''}>${t}</option>`).join('')}</select></label>` : '';
  return `<div class="conj-fundo"><div class="conj-q" role="group" aria-label="Conjurar ${h(m.nome)}">
    <div class="row between" style="align-items:flex-start"><b>✨ Conjurar ${h(m.nome)}</b><span class="small muted">${truque?'Truque':m.circ+'º círculo'}${conc?' · Concentração':''}</span></div>
    <div class="small">${h(resumo(c, d, m, R, circ, Q.tipo||'fogo'))}${R && R.obs ? ` <span class="muted">(${h(R.obs)})</span>` : ''}</div>
    <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">${circSel}${tipoSel}
      ${truque ? '' : `<label class="small row" style="gap:4px"><input type="checkbox" data-conj="gastar"${Q.gastar?' checked':''}> Gastar espaço</label>`}</div>
    ${caSel}
    ${LV ? `<div class="small muted">${h(LV.src)}: ${!LV.rec ? 'sai sem gastar espaço, quantas vezes quiser.' : LV.livres>0 ? (Q.gastar ? 'desmarque "Gastar espaço" para usar a vez de graça.' : 'sai sem gastar espaço e usa a vez até o próximo descanso.') : 'a vez sem gastar espaço já foi usada. Volta no descanso.'}</div>`
      : !truque && !Q.gastar ? '<div class="small muted">Sem gastar espaço: para item, recurso de subclasse ou ritual que conjura de graça.</div>' : ''}
    ${velhos.length ? `<div class="small" style="color:var(--orange)">🧠 ${h(c.nome)} já mantém concentração em ${h(EF.concTxt(velhos))}: ela termina ao conjurar esta.</div>` : ''}
    ${(fo => fo ? `<div class="small muted">📐 Área: ${h(MESA_AREAS.rot(fo))}${fo.alc ? ' · alcance '+h(String(fo.alc).replace('.', ','))+' m' : ''}. Escolha no mapa onde ela cai.</div>` : '')(onde)}
    <div class="row" style="gap:6px">${onde ? `<button class="btn sm pri" data-act="conj-onde"${semEspaco?' disabled':''}>📐 Escolher onde</button>` : ''}<button class="btn sm${onde?'':' pri'}" data-act="conj-ok"${semEspaco?' disabled':''}>${onde ? 'Conjurar sem o mapa' : 'Conjurar'}</button><button class="btn sm" data-act="conj-nao">Cancelar</button></div></div></div>`;
}
function abrir(c, nome){
  { const nao = impede(c, nome); if (nao){ toast(nao); return; } }
  const d = derive(efetiva(c)), m = magia(nome); if (!m) return;
  const ops = opcoes(c, d, m);
  S.conj = {charId:c.id, nome, slot:ops[0] ? ops[0].v : '', gastar:!((semEspacoDe(c, nome)||{}).livres>0), tipo:'fogo', circLivre:+m.circ};
  render(true);
}
function mudar(campo, v){ if (!S.conj) return; if (campo==='gastar') S.conj.gastar = !!v; else S.conj[campo] = v; render(true); }

/* para o pedido com alvo (mesa-jogada.js): a magia como vai ser conjurada. n = raios ou dardos; falta = por que não dá */
function info(c, q){
  const m = magia(q.ref); if (!m) return null;
  const ce = efetiva(c), d = derive(ce), R = regra(m), truque = +m.circ===0, gasta = !truque && q.gastar!==false;
  const ops = opcoes(c, d, m), op = ops.find(o=>o.v===q.slot) || ops[0], circ = truque ? 0 : gasta ? (op ? op.circ : +m.circ) : Math.max(+m.circ, +q.circLivre||+m.circ);
  return {m, R, circ, n:formula(c, d, m, R, circ).n, slot:gasta && op ? op.v : '', rot:m.nome + (circ > +m.circ ? ' ('+circ+'º círculo)' : ''),
    gasto:truque ? 'truque' : !gasta ? (LV => LV && LV.rec && LV.livres>0 ? '1 uso de '+LV.nome : 'sem gastar espaço')(semEspacoDe(ce, m.nome)) : op ? (op.v==='pacto' ? '1 espaço de pacto' : '1 espaço de '+circ+'º círculo') : '', falta:gasta && !op ? 'Sem espaço de '+m.circ+'º círculo ou maior para '+m.nome+'.' : ''};
}

/* ---------- conjurar ----------
   o (pedido aprovado pelo mestre) = {Q, modo(alvo), alvos:[{tid, nome, n}], mid, para, resolver(r, alvo)}; sem o, vale o quadro aberto (S.conj) */
async function conjurar(c, o){
  const Q = o ? o.Q : S.conj; if (!Q || !c || !isMine(c)) return null;
  { const nao = impede(c, Q.nome); if (nao){ S.conj = null; toast(nao); render(true); return null; } }
  const m = magia(Q.nome); if (!m) return null;
  const ce = efetiva(c), d = derive(ce), R = regra(m), truque = +m.circ===0;
  const ops = opcoes(c, d, m), op = ops.find(o=>o.v===Q.slot) || ops[0];
  if (!truque && Q.gastar && !op){ toast('Sem espaço de '+m.circ+'º círculo ou maior para '+m.nome+'.'); return null; }
  if (o && !truque && Q.gastar && Q.slot && op.v!==Q.slot){ toast('O espaço pedido para '+m.nome+' já foi gasto. Recuse para o jogador escolher outro círculo.'); return null; }
  const circ = truque ? 0 : Q.gastar ? op.circ : Math.max(+m.circ, +Q.circLivre||+m.circ);
  if (!truque && Q.gastar){
    await changeEstado(c, (e, dd)=>{ if (op.v==='pacto') e.pacto = Math.min(dd.magia.pacto.qtd, (e.pacto||0)+1); else { const i = op.circ-1; e.espacos[i] = Math.min(dd.magia.slots[i]||0, (e.espacos[i]||0)+1); } });
  }
  /* Arcano Místico e Magia Assinatura: sem espaço, gasta o contador dela */
  { const LV = !truque && !Q.gastar ? semEspacoDe(ce, m.nome) : null;
    if (LV && LV.rec && LV.livres>0) await changeEstado(c, e=>{ e.recursos ||= {}; e.recursos[LV.rec] = (+e.recursos[LV.rec]||0)+1; }); }
  const soEmSi0 = !o && soEmSi(ce, m);
  if (!o) S.conj = null;
  const alvos = o ? o.alvos : [], extra = o ? {mid:o.mid||'', para:o.para||''} : {}, nomes = alvos.map(a=>a.nome).join(', '), cada = alvos.flatMap(a=>Array.from({length:a.n||1}, ()=>a));
  const rot = m.nome + (circ > +m.circ ? ' ('+circ+'º círculo)' : ''), f = formula(c, d, m, R, circ);
  const tipo = R && R.tipo==='escolha' ? (Q.tipo||'fogo') : R ? R.tipo : '';
  const af = f.dano ? afim(ce, tipo) : 0, dano1 = af ? comMod(f.dano, af) : f.dano; /* Afinidade Elemental: só na primeira jogada de dano */
  const base = {charId:c.id, nome:c.nome, rot, magia:m.nome, circ, at:Date.now(), ...extra};
  const conc = temConc(m, R) ? {magia:m.nome, dur:m.dur} : null;
  const rs = [];
  const modo = R ? R.modo : 'nada';
  if (modo==='atk' && d.magia){
    for (let i=0; i<f.n; i++){
      const r = testeD20({c:ce, rot:rot+(f.n>1?' · '+(i+1)+'/'+f.n:''), tipo:'ataque', bonus:d.magia.atk, modo:o ? o.modo(cada[i]) : modoJunto(S.rolModo)});
      const crit = r.nat===20, fd = i ? f.dano : dano1, x = rollFormula(fd, crit) || {total:0, dados:[]};
      Object.assign(r, {magia:m.nome, circ, danoN:x.total, danoTipo:tipo, extra:`dano ${fd}${crit?' (dados ×2)':''} [${x.dados.join(', ')}] = ${x.total} ${tipo}`});
      Object.assign(r, extra); if (cada[i]) o.resolver(r, cada[i]);
      if (i===0 && conc) r.conc = conc;
      registrarRolagem(r, i<f.n-1); rs.push(r);
    }
  } else if (modo==='res' && d.magia){
    const x = rollFormula(dano1) || {total:0, dados:[]};
    const r = {...base, tipo:'efeito', texto:`conjurou ${rot}: dano ${dano1} [${x.dados.join(', ')}] = ${x.total} ${tipo} · resistência de ${AB_NOME[R.ab]} CD ${d.magia.cd} (sucesso: ${R.metade?'metade':'nada'})`,
      area:{ab:R.ab, cd:+d.magia.cd, tipo, metade:!!R.metade, dano:{expr:dano1, total:x.total, dados:x.dados}}};
    const fo = formaDe(R, m, circ); if (fo) r.area.forma = fo;
    if (conc) r.conc = conc;
    if (alvos.length){ r.alvos = alvos.map(a=>a.tid); r.texto += ' · em '+nomes; }
    comForma(r, Q, alvos);
    registrarRolagem(r); rs.push(r);
    if (S.isMaster && DANO && DANO.abrirArea) DANO.abrirArea(r.id);
  } else if (modo==='auto'){
    const grupos = alvos.length ? alvos : [null];
    grupos.forEach((g, gi)=>{
    const k = g && f.n>1 ? g.n||1 : f.n;
    const xs = Array.from({length:k}, (_, j)=>rollFormula(gi || j ? f.dano : dano1) || {total:0, dados:[], mod:0});
    const total = xs.reduce((t,x)=>t+x.total, 0);
    const r = {...base, tipo:'ataque', semAtaque:true, formula:(k>1?k+'× ':'')+f.dano, dados:xs.flatMap(x=>x.dados), mod:xs.reduce((t,x)=>t+(x.mod||0),0), total, danoN:total, danoTipo:tipo};
    if (g) o.resolver(r, g);
    if (conc && !gi) r.conc = conc;
    registrarRolagem(r, gi<grupos.length-1); rs.push(r); });
  } else if (modo==='cura' || modo==='temp'){
    const F = rollFormula(f.cura), total = F ? F.total : (+f.cura||0);
    const r = {...base, tipo:'cura', formula:f.cura, dados:F?F.dados:[], mod:F?F.mod:0, total, cura:{n:total, temp:modo==='temp', alvos:R.alvos||1, ...(alvos.length ? {quem:alvos.filter(a=>a.pj).map(a=>a.tid.slice(3)), crias:alvos.filter(a=>String(a.tid).startsWith('cv:')).map(a=>a.tid)} : {})}};
    if (nomes && modo==='cura') r.texto = 'em '+nomes;
    if (conc) r.conc = conc;
    registrarRolagem(r); rs.push(r);
    if (modo==='temp') await aplicarPv(c, 'temp', total);
  } else {
    const r = {...base, tipo:'magia', texto:`conjurou ${rot}${modo==='extra' ? `: +${f.dano} de dano ${tipo} nos acertos` : ''}${nomes ? ' · em '+nomes : ''}`};
    if (CA_MAG[m.en] && !alvos.length && Q.quem && Q.quem!==c.id && !soEmSi0){ const a = S.chars.find(x=>x.id===Q.quem); if (a){ r.quem = a.id; r.texto += ' · em '+a.nome; } }
    if (alvos.length) r.alvos = alvos.map(a=>a.tid); /* alvos escolhidos no pedido (Queda Suave: o efeito entra neles, mesa-reacoes.js) */
    if (modo==='nada') comForma(r, Q, alvos);
    if (conc) r.conc = conc;
    registrarRolagem(r); rs.push(r);
  }
  if (conc) concentrar(c, m, rs[0]);
  if (CA_MAG[m.en]){ if (S.isMaster) aplicarCa(rs[0]); else if (!conc) toast(m.nome+': a CA muda quando o QG do mestre recebe a magia.'); }
  if (conc && S.isMaster && rs[0] && rs[0].forma) fixar(rs[0], m.en); /* Fase 6: a área fica no mapa enquanto durar a concentração */
  render(true);
  return rs;
}

/* ---------- concentração: efeito no próprio conjurador ---------- */
/* área de concentração posta no mapa: fica desenhada até a concentração acabar (mesa-tokens.js, Fase 6 das áreas) */
function fixar(r, en){ try { if (typeof MAS!=='undefined' && MAS.tok && MAS.tok.area && MAS.tok.area.fixar) MAS.tok.area.fixar(r, en || ''); } catch(e){ console.warn('área fixa', e); } }
function durDe(t){
  t = String(t||'');
  const min = /até (\d+) minutos?/i.exec(t), hr = /até (\d+) horas?/i.exec(t), dia = /até (\d+) dias?/i.exec(t);
  if (min) return +min[1] <= 1 ? {tipo:'rodadas', n:10} : {tipo:'minutos_horas', n:+min[1]};
  if (hr) return {tipo:'minutos_horas', n:+hr[1]*60};
  if (dia) return {tipo:'minutos_horas', n:+dia[1]*1440};
  if (/1 rodada/i.test(t)) return {tipo:'rodadas', n:1};
  return {tipo:'indefinida'};
}
function concentrar(c, m, r){
  if (!S.isMaster){ toast('🧠 Concentração em '+m.nome+': o mestre vê o efeito em '+c.nome+'.'); return; }
  aplicarConc({charId:c.id, nome:c.nome}, {magia:m.nome, dur:m.dur}, r && r.id);
}
function aplicarConc(quem, conc, rid){
  if (!S.isMaster || !EF.aplicar) return null;
  const id = 'conc-' + (rid || Date.now().toString(36));
  if (EF.doAlvoTodos('pj', quem.charId).some(x=>x.id===id)) return null;
  const p = {id, tipo:'efeito', nome:'Concentrando: '+conc.magia, ico:'🧠', desc:'Mantendo a magia '+conc.magia+'.', lembrete:'Dano pede teste de Constituição; 0 PV ou Incapacitado encerra.',
    conc:{charId:quem.charId, nome:quem.nome}, dur:durDe(conc.dur), visivel:true};
  const res = EF.aplicar(p, [{tipo:'pj', id:quem.charId, nome:quem.nome}], {trocarConc:true});
  if (res && res.erro) toast('Concentração: '+res.erro);
  return res;
}
/* tela do mestre: rolagens de jogadores com r.conc viram o efeito de concentração (uma vez por rolagem) */
/* a primeira leitura só marca o que já existia: reabrir a Mesa não recria concentrações que o mestre já encerrou */
const vistos = new Set(); let primeira = true;
function vigiar(){
  if (!S.isMaster) return;
  const feed = rolFeed();
  if (primeira){ primeira = false; feed.forEach(r=>{ if (r && r.id) vistos.add(r.id); }); return; }
  feed.forEach(r=>{
    if (!r || !(r.conc || caDe(r.magia)) || !r.charId || vistos.has(r.id)) return; vistos.add(r.id);
    if (r.by && r.by===S.myId) return;
    if (Date.now()-(r.at||0) > 3600e3) return;
    if (r.conc) aplicarConc({charId:r.charId, nome:r.nome}, r.conc, r.id);
    aplicarCa(r); /* depois da concentração: o Escudo da Fé entra nela */
    if (r.conc && r.forma) fixar(r, (magia(r.magia) || {}).en);
  });
}

/* ---------- cura: 💚 no histórico ---------- */
function curaBotao(r){
  if (!r.cura || r.cura.temp || !(r.cura.n>0)) return '';
  if (curaFeita[r.id]) return ` <span class="small dn-feito">✓ ${h(curaFeita[r.id].join(', '))}</span>`;
  const quem = [...(r.cura.quem||[]).map(id=>S.chars.find(c=>c.id===id)).filter(c=>c && isMine(c)), ...criasCura(r)];
  if (quem.length) return ` <button class="btn sm" data-act="conj-curar" data-id="${h(r.id)}">💚 Curar ${r.cura.n} em ${h(quem.map(c=>c.nome).join(', '))}</button>`;
  const alvos = S.chars.filter(c=>isMine(c) && (!c.status || c.status.tipo==='ativo' || !c.status.tipo));
  if (!alvos.length) return '';
  const cvs = CRIA ? CRIA.de(alvos.map(c=>c.id)) : [];
  return ` <span class="row" style="gap:4px;display:inline-flex"><select class="btn sm" data-cura-alvo="${h(r.id)}" aria-label="Quem recebe a cura">${alvos.map(c=>`<option value="${h(c.id)}"${c.id===r.charId?' selected':''}>${h(c.nome)}</option>`).join('')}${cvs.map(v=>`<option value="${h(v.tid)}">✦ ${h(v.nome)}</option>`).join('')}</select><button class="btn sm" data-act="conj-curar" data-id="${h(r.id)}">💚 Curar ${r.cura.n}</button></span>`;
}
/* criaturas dos jogadores (mesa-criaturas.js) escolhidas como alvo da cura */
const criasCura = r => CRIA ? (r.cura.crias||[]).map(CRIA.acha).filter(v=>v && isMine(S.chars.find(c=>c.id===v.cid))) : [];
async function curar(rid){
  const r = rolFeed().find(x=>x.id===rid); if (!r || !r.cura) return;
  const quem = (r.cura.quem||[]).map(id=>S.chars.find(c=>c.id===id)).filter(c=>c && isMine(c)), cvs = criasCura(r);
  if (quem.length || cvs.length){ if (curaFeita[rid]) return; curaFeita[rid] = [...quem, ...cvs].map(c=>c.nome); for (const c of quem) await aplicarPv(c, 'cura', r.cura.n); cvs.forEach(v=>CRIA.mudarPv(v.tid, r.cura.n)); render(true); return; }
  const sel = document.querySelector(`[data-cura-alvo="${rid}"]`);
  if (CRIA && sel && sel.value.startsWith('cv:')){ const v = CRIA.acha(sel.value); if (!v || !isMine(S.chars.find(x=>x.id===v.cid))) return; CRIA.mudarPv(v.tid, r.cura.n); (curaFeita[rid] ||= []).push(v.nome); render(true); return; }
  const c = S.chars.find(x=>x.id===(sel ? sel.value : r.charId)); if (!c || !isMine(c)) return;
  await aplicarPv(c, 'cura', r.cura.n);
  (curaFeita[rid] ||= []).push(c.nome); render(true);
}

/* ---------- Fase 5: recursos de classe e subclasse com dado (campo dado nos objetos de CLASS_RES / SUB_RES) ---------- */
function recursoBotao(c, r, left){
  if (!r.dado || !isMine(c)) return '';
  return ` <button type="button" class="btn sm" data-act="res-rolar" data-k="${h(r.k)}"${left>0?'':' disabled'} title="${left>0?'Gasta 1 uso e rola':'Sem usos'}">🎲 ${h(r.dado(c.nivel, c))}</button>`;
}
async function rolarRecurso(c, k){
  if (!c || !isMine(c)) return null;
  const r = classRes(c).find(x=>x.k===k); if (!r || !r.dado) return null;
  const e = est(c), gastos = Math.min(r.total, +(e.recursos||{})[r.k]||0);
  if (gastos >= r.total){ toast('Sem usos de '+r.nome+'.'); return null; }
  await changeEstado(c, e2=>{ e2.recursos ||= {}; e2.recursos[r.k] = Math.min(r.total, (+e2.recursos[r.k]||0)+1); });
  const f = r.dado(c.nivel, c), F = rollFormula(f); if (!F) return null;
  const x = {charId:c.id, nome:c.nome, rot:r.nome, tipo:'recurso', formula:f, dados:F.dados, mod:F.mod, total:F.total, at:Date.now()};
  if (r.cura==='si') x.texto = 'recuperou '+F.total+' PV';
  else if (r.cura) x.cura = {n:F.total, alvos:1};
  registrarRolagem(x);
  if (r.cura==='si') await aplicarPv(c, 'cura', F.total);
  return x;
}

/* ---------- eventos ---------- */
/* no celular o quadro abre por cima da ficha (a lista de magias é longa e ele ficava fora da tela); no computador continua no lugar */
(function(){
  const c = document.createElement('style');
  c.textContent = `.conj-fundo{display:contents}
@media (max-width:720px){
  .conj-fundo{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px 12px;overflow:auto;overscroll-behavior:contain}
  .conj-fundo .conj-q{width:min(460px,100%);margin:auto;padding:14px;gap:12px;box-shadow:0 12px 40px rgba(0,0,0,.5)}
  .conj-fundo .conj-q > .row:last-child .btn{flex:1;min-height:44px}
}`;
  document.head.appendChild(c);
})();
const fechar = () => { S.conj = null; render(true); };
document.addEventListener('click', e=>{ if (S.conj && e.target.classList && e.target.classList.contains('conj-fundo')) fechar(); });
document.addEventListener('keydown', e=>{ if (e.key==='Escape' && S.conj && !S.pop) fechar(); });
document.addEventListener('change', e=>{ const k = e.target && e.target.dataset && e.target.dataset.conj; if (!k) return; mudar(k, k==='gastar' ? e.target.checked : e.target.value); });

return {botao, painel, abrir, info, conjurar, onde, confirmar, mapaDe:c => !!mapaDe(c), curaBotao, curar, vigiar, caArmadura, semEspacoDe, recursoBotao, rolarRecurso, teste:{opcoes, somaDados, formula, durDe, regra, magia, aplicarConc, formaDe, tipos:TIPOS}};
};
