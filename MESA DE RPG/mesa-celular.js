/* ================= TELAS DO CELULAR: masmorra (jogador e mestre), ficha, Mundo e Loja =================
   Só em tela de até 720 px; o computador continua com a tela de sempre. A do jogador vem primeiro; a do mestre está em "tela do mestre", mais embaixo,
   a ficha completa (abas Minha ficha, Grupo e Fichas) em "ficha completa", e a peça comum do Mundo e da Loja em "tela comum".
   O mapa ocupa a tela e não sai dela. Embaixo fica a barra do personagem (PV, CA, movimento e os botões), e cada botão abre uma folha
   que sobe por cima do mapa. Com a folha aberta o mapa encolhe e continua mostrando o mesmo ponto.
   1. tela(d, P): o desenho inteiro (mesa-masmorras.js chama no lugar da tela comum). P = pedaços que só as masmorras têm.
   2. medir(altMapa): dá ao mapa a altura que sobra entre o topo e o que estiver embaixo (barra, folha, pedido de jogada, painel do alvo).
   3. As folhas usam os mesmos quadros da ficha completa (M.folha), então os botões e as regras são os mesmos.
   Nada é gravado no banco: a folha aberta e a rolagem ficam só na memória da página.
   M = {h, mestre(), render(), chars() (os do jogador), derive(c), est(c), pv(c, d), cor(r), conds(c), avisos(c), mov(cid), combate(mid), ordem(doc, mid),
        turno(c), quadro() (o quadro Conjurar aberto, de onde quer que tenha sido aberto), ocupado() (escolhendo alvo ou com o painel do alvo aberto), naMasmorra(), do mestre: naMasmorraM(), soltar() (token ou ponte escolhidos),
        pendCombate(mid) (dano para aplicar, resistências e empates), tokDaVez(x, mid) (token do monstro que está na vez), mapaDoMestre() (escolhendo alvo ou pondo uma área: a tela é do mapa), da ficha: naFicha(), parte(k) (lê ou muda a parte aberta), verFicha(id), minhas(), desl(d), retrato(c), chip(c), dono(c), pedidos() (quantos esperam o mestre), partes:{resumo, atacar…}(c, d, ro), folha:{ficha, atacar, magias, testes, itens, talentos, comp, combate, rolagens, notas}} */
window.MESA_CEL = function(M){
'use strict';
const h = M.h, mq = window.matchMedia('(max-width:720px)'), MIN = 150;
const C = {folha:'', alta:false, abre:false, rol:{}, ultVez:'', mid:'', comb:null, sala:null};
const TIT = {ficha:'Ficha', atacar:'Atacar', magias:'Magias', testes:'Testes', itens:'Itens', mais:'Mais', combate:'Combate', rolagens:'Rolagens da mesa', talentos:'Traços e talentos', comp:'Companheiro', notas:'Anotações', ajuda:'Ajuda do mapa', sala:'Salas', mapa:'Mapa', grupo:'Grupo', opcoes:'Masmorra'};
const DO_MAIS = ['combate', 'rolagens', 'talentos', 'comp', 'notas', 'ajuda'], SEM_FICHA = ['mais', 'combate', 'rolagens', 'notas', 'ajuda'];
const on = () => mq.matches && !M.mestre(), onM = () => mq.matches && M.mestre();
const ativo = () => on() && M.naMasmorra(), ativoM = () => onM() && M.naMasmorraM();
const abrir = k => { C.abre = !C.folha && !!k; C.folha = k; if (!k) C.alta = false; };

/* ---------- topo: nome da masmorra ou, em combate, de quem é a vez ---------- */
function topo(d, P, c){
  const doc = d.id ? M.combate(d.id) : null;
  if (!doc) return `<div class="cel-topo"><h2>${h(d.nome)}</h2>${P.outras ? '<button type="button" class="btn sm" data-act="voltar">Outras</button>' : ''}</div>`;
  const com = M.ordem(doc, d.id).com, k = com.findIndex(x => x.id === doc.vez), eu = c ? com.findIndex(x => x.id === 'pj:' + c.id) : -1, rod = `Rodada ${h(doc.rodada || 1)}`;
  const minha = k >= 0 && k === eu, prox = !minha && k >= 0 && eu >= 0 && (k + 1) % com.length === eu;
  const txt = k < 0 ? '<b>⚔️ Combate começando</b>' : minha ? `<b>⚔️ É a sua vez${P.varios ? ', ' + h(nome1(c)) : ''}!</b> <span>${rod}</span>` : prox ? `<b>⏭️ Você é o próximo</b> <span>Agora: ${h(com[k].nome)}</span>` : `<b>Vez de ${h(com[k].nome)}</b> <span>${rod}</span>`;
  const t = minha ? M.turno(c) : '';
  return `<button type="button" class="cel-topo cel-vez${minha ? ' minha' : ''}" data-cel="combate" aria-expanded="${C.folha === 'combate'}" title="Ver a fila do combate"><span class="cel-vl" role="status">${txt}</span>${t ? `<span class="cel-eco">${h(t)}</span>` : ''}</button>`;
}
const nome1 = c => String(c.nome || '').trim().split(/\s+/)[0];

/* ---------- ícones em cima do mapa ---------- */
function icones(P){
  if (/dz-barra/.test(P.desenhar)) return `<div class="cel-des">${P.desenhar}</div>`; /* caneta ligada: as cores tomam o lugar dos ícones */
  const b = (attr, ic, rot) => `<button type="button" class="cel-i" ${attr} aria-label="${rot}" title="${rot}">${ic}</button>`;
  if (C.folha) return P.foco ? `<div class="cel-ic">${b('data-act="foco-centrar"', '🎯', 'Centralizar no meu personagem')}</div>` : ''; /* folha aberta: o mapa está baixo, e a fila inteira taparia os tokens */
  return `<div class="cel-ic" role="group" aria-label="Mapa">
    ${P.clima ? b('data-cel="ajuda"', P.climaIco || '🌦️', 'Clima no mapa: ver o efeito') : ''}
    ${P.desenhar ? b('data-act="tok-dz"', '✏️', 'Desenhar no mapa') : ''}
    ${P.foco ? b('data-act="foco-centrar"', '🎯', 'Centralizar no meu personagem') + b('data-act="foco-nivel"', P.foco === 2 ? '➕' : '➖', P.foco === 2 ? 'Mais perto' : 'Menos perto') + b('data-act="foco-sair"', '🗺️', 'Ver o mapa inteiro')
      : P.podeFocar ? b('data-act="foco"', '🎯', 'Focar no meu personagem') : ''}
    ${b('data-cel="ajuda"', '?', 'Ajuda do mapa')}</div>`;
}

/* ---------- barra do personagem ---------- */
function movTxt(id){
  const v = M.mov(id); if (!v) return '';
  return `<span class="${v.bloq ? 'muted' : ''}" title="${h(v.bloq || `Restam ${v.resta} de ${v.lim}`)}">🏃 ${h(v.bloq ? v.lim : v.resta)}</span>`;
}
/* PV, CA e condições: iguais na masmorra e na ficha. mov = o que vem depois da CA */
function vitais(c, D, mov){
  const pv = M.pv(c, D), r = Math.max(0, Math.min(1, pv / D.max)), temp = +M.est(c).temp || 0, cd = M.conds(c), av = M.avisos(c);
  return {pv, html:`<span class="cel-pv"><span>❤️ <b class="num">${pv}</b>/${D.max}${temp ? ` <span class="cel-tmp">+${temp}</span>` : ''}</span><span class="cel-pvb" aria-hidden="true"><i style="width:${r * 100}%;background:${M.cor(r)}"></i></span></span>
        <span class="num">🛡️ ${D.ac}</span>${mov}
        ${cd.length ? `<span class="cel-cd" title="${h(cd.map(x => x.nome).join(', '))}">${cd.slice(0, 3).map(x => h(x.ico)).join('')}${cd.length > 3 ? '+' + (cd.length - 3) : ''}</span>` : ''}
        ${av ? `<span class="count" title="Avisos na ficha">${av}</span>` : ''}`};
}
function barra(d, P, c){
  if (!c) return '<div class="cel-barra"><p class="small muted" style="margin:0">Quando o mestre aprovar seu personagem, ele aparece aqui.</p></div>';
  const D = M.derive(c), V = vitais(c, D, `<span class="num" id="cel-mov" data-id="${h(c.id)}">${movTxt(c.id)}</span>`);
  const bt = (k, ic, on) => `<button type="button" class="cel-b${on ? ' on' : ''}" data-cel="${k}" aria-expanded="${!!on}"><span aria-hidden="true">${ic}</span>${TIT[k]}</button>`;
  const f = C.folha, naMais = f === 'mais' || DO_MAIS.includes(f);
  return `<div class="cel-barra">
    <div class="cel-l1">${P.varios ? `<button type="button" class="cel-nome" data-act="mini-ficha" data-id="${h(P.prox)}" title="Trocar de personagem">${h(nome1(c))} <span aria-hidden="true">⇄</span></button>` : ''}
      <button type="button" class="cel-info${f === 'ficha' ? ' on' : ''}" data-cel="ficha" aria-expanded="${f === 'ficha'}" aria-label="Ficha de ${h(c.nome)}: ${V.pv} de ${D.max} pontos de vida, CA ${D.ac}">
        ${V.html}<span class="cel-seta" aria-hidden="true">Ficha ▴</span></button></div>
    <div class="cel-bts" role="group" aria-label="O que você quer fazer">${bt('atacar', '⚔️', f === 'atacar')}${D.magia || M.temMagia(c) ? bt('magias', '✨', f === 'magias') : ''}${bt('testes', '🎲', f === 'testes')}${bt('itens', '🎒', f === 'itens')}${bt('mais', '☰', naMais)}</div></div>`;
}

/* ---------- folhas ---------- */
function mais(d, P, c){
  const b = (attr, ic, rot) => `<button type="button" class="cel-m" ${attr}><span aria-hidden="true">${ic}</span>${rot}</button>`;
  return `<div class="cel-menu">${d.id && M.combate(d.id) ? b('data-cel="combate"', '⚔️', 'Fila do combate') : ''}${b('data-cel="rolagens"', '🎲', TIT.rolagens)}${c ? b('data-cel="talentos"', '📜', TIT.talentos) : ''}${c && M.temComp(c) ? b('data-cel="comp"', '🐾', TIT.comp) : ''}
    ${b('data-cel="notas"', '📝', TIT.notas)}${b('data-cel="ajuda"', '❔', TIT.ajuda)}${P.outras ? b('data-act="voltar"', '🏰', 'Outras masmorras') : ''}</div>${c ? `<div class="mas-ficha" data-ficha="${h(c.id)}">${b(`data-act="mini-abrir" data-id="${h(c.id)}"`, '📄', 'Ficha completa (sai da masmorra)')}</div>` : ''}`;
}
function ajuda(P){
  return `<div class="cel-aj">${P.clima || ''}${P.controles || ''}
    <p class="small muted">1 quadrado = 1,5 m. Com o 🎯 ligado, arraste o chão para ver outras partes do mapa. Na sua vez, toque num inimigo para ver o que dá para fazer contra ele.</p>
    <p class="small muted">${P.desenhar ? '✏️ desenha no mapa para todos. ' : ''}🎯 volta para o seu personagem. ➕ e ➖ aproximam e afastam. 🗺️ mostra o mapa inteiro.</p>${P.luz || ''}</div>`;
}
function folha(d, P, c){
  if (M.ocupado()){ C.folha = ''; C.alta = false; return ''; } /* escolhendo o alvo: a tela é do mapa */
  let k = C.folha; if (!k) return '';
  if ((k === 'combate' && !(d.id && M.combate(d.id))) || (!c && !SEM_FICHA.includes(k))){ C.folha = ''; return ''; }
  const corpo = k === 'mais' ? mais(d, P, c) : k === 'ajuda' ? ajuda(P) : SEM_FICHA.includes(k) ? M.folha[k](d) : `<div class="mas-ficha" data-ficha="${h(c.id)}">${M.folha[k](c, M.derive(c)) || '<p class="small muted">Nada aqui ainda.</p>'}</div>`;
  const abre = C.abre; C.abre = false;
  return `<section class="cel-folha${C.alta ? ' alta' : ''}${abre ? ' abre' : ''}" role="region" aria-label="${TIT[k]}"><div class="cel-cab">${DO_MAIS.includes(k) && k !== 'ajuda' ? '<button type="button" class="btn sm" data-cel="mais" data-fica="1" aria-label="Voltar para Mais">‹</button>' : ''}<b>${TIT[k]}</b>
    <button type="button" class="btn sm" data-cel="altura" aria-pressed="${C.alta}" aria-label="${C.alta ? 'Diminuir' : 'Aumentar'} a folha">${C.alta ? '▾ Menor' : '▴ Maior'}</button><button type="button" class="btn sm" data-cel="fechar" aria-label="Fechar">✕</button></div>
    <div class="cel-corpo" data-k="${k}">${corpo}</div></section>`;
}

/* ---------- a tela ---------- */
function tela(d, P){
  if (C.mid !== d.id){ C.mid = d.id; C.ultVez = ''; }
  const L = M.chars();
  /* começou o turno de outro personagem do mesmo jogador: a barra passa para ele (uma vez por turno; depois ele troca à vontade) */
  const doc = d.id ? M.combate(d.id) : null, vez = doc ? (doc.inicio || 0) + '|' + (doc.rodada || 1) + '|' + (doc.vez || '') : '';
  if (vez !== C.ultVez){ C.ultVez = vez; const x = doc && L.find(y => 'pj:' + y.id === doc.vez); if (x) P.escolher(x.id); }
  const sel = P.sel(), i = Math.max(0, L.findIndex(x => x.id === sel)), c = L[i] || null; P.varios = L.length > 1; P.prox = P.varios ? L[(i + 1) % L.length].id : '';
  const F = folha(d, P, c), area = /tok-area/.test(P.selecao || ''); /* a faixa da área de magia é fixa embaixo, por cima da barra */
  return `<div class="mesa cel">${topo(d, P, c)}${P.andares}<div class="cel-mapa">${P.mapa}${P.selecao && !area ? `<div class="cel-sel">${P.selecao}</div>` : ''}${icones(P)}</div>
    <div class="cel-pe">${F}${barra(d, P, c)}</div>${area ? P.selecao : ''}${M.quadro()}</div>`;
}

/* ================= tela do mestre =================
   P (de viewMesaCelM, mesa-masmorras.js) = {W (palavras: sala/área), sala (nº da sala aberta ou null), selecao (token ou ponte), grupo, sujo, salvando, ver(o que pôr no meio do mapa), folha:{sala, combate, grupo, mapa, rolagens, opcoes}…} */
const MAIS_M = ['grupo', 'opcoes'];
const titM = (k, P) => k === 'sala' ? (P.sala == null ? 'Visão geral' : P.W.S + ' ' + (P.sala + 1)) : TIT[k];
function topoM(d, P, doc){
  const f = C.folha, eng = `<button type="button" class="btn sm cel-eng${f === 'opcoes' ? ' pri' : ''}" data-cel="opcoes" aria-expanded="${f === 'opcoes'}" aria-label="Masmorra: salvar, mostrar aos jogadores e sessão" title="Salvar, mostrar aos jogadores e sessão">⚙</button>`;
  const salvar = P.sujo ? `<button type="button" class="btn sm pri" data-act="salvar"${P.salvando ? ' disabled' : ''}>${P.salvando ? 'Salvando…' : 'Salvar'}</button>` : '';
  if (!doc) return `<div class="cel-topo"><h2>${d.sessao ? '<span title="Sessão de hoje">🎲</span> ' : P.exemplo ? 'Exemplo: ' : ''}${h(d.nome)}</h2>${P.exemplo ? '<button type="button" class="btn sm pri" data-act="gen-ir">＋ Nova</button>' : salvar}${eng}</div>`;
  const {com, sem} = M.ordem(doc, d.id), v = com.find(x => x.id === doc.vez);
  const txt = v ? `<b>Vez de ${h(v.nome)}</b> <span>Rodada ${h(doc.rodada || 1)}</span>` : sem.length ? `<b>⏳ Falta: ${h(sem.map(nome1).join(', '))}</b> <span>iniciativa</span>` : '<b>Todos rolaram</b>';
  return `<div class="cel-topo"><button type="button" class="cel-vez${v && v.pj ? '' : ' minha'}" data-cel="combate" aria-expanded="${f === 'combate'}" title="Ver a fila do combate"><span class="cel-vl" role="status">${txt}</span></button>
    <span class="mas-ficha" data-ficha=""><button type="button" class="btn sm pri cel-prox" data-act="cmb-prox" data-mid="${h(d.id)}"${com.length ? '' : ' disabled'} aria-label="${doc.vez ? 'Próximo turno' : 'Começar a 1ª rodada'}">${doc.vez ? 'Próximo' : 'Começar'}</button></span>${salvar}${eng}</div>`;
}
function iconesM(P){
  if (/dz-barra/.test(P.desenhar)) return `<div class="cel-des">${P.desenhar}</div>`;
  const b = (attr, ic, rot) => `<button type="button" class="cel-i" ${attr} aria-label="${rot}" title="${rot}">${ic}</button>`;
  const zoom = P.foco ? b('data-act="foco-centrar"', '🎯', 'Centralizar') + b('data-act="foco-sair"', '🗺️', 'Ver o mapa inteiro') : (P.podeFocar ? b('data-act="foco"', '🎯', 'Focar no token ou no grupo') : '') + b('data-act="zoom"', P.zoom ? '🗺️' : '➕', P.zoom ? 'Ver o mapa inteiro' : 'Ampliar o mapa');
  if (C.folha || P.tok) return `<div class="cel-ic">${zoom}</div>`;
  return `<div class="cel-ic" role="group" aria-label="Mapa">${document.getElementById('dr-fab') ? b('data-dra="abrir"', '🖋️', 'Anotar no diário da sessão') : ''}${P.desenhar ? b('data-act="tok-dz"', '✏️', 'Desenhar no mapa') : ''}${zoom}</div>`;
}
function barraM(d, P){
  const f = P.tok ? '' : C.folha, G = P.grupo, um = c => c.segredo ? `<span class="cel-g1">${h(nome1(c))}</span>` : (r => `<span class="cel-g1"><span>${h(nome1(c))} <b class="num">${c.pv}</b>/${c.max}</span><span class="cel-pvb" aria-hidden="true"><i style="width:${r * 100}%;background:${c.cor}"></i></span></span>`)(c.max ? Math.max(0, Math.min(1, c.pv / c.max)) : 0);
  const pend = M.pendCombate(d.id), bt = (k, ic, rot, on, n) => `<button type="button" class="cel-b${on ? ' on' : ''}" data-cel="${k}" aria-expanded="${!!on}"><span aria-hidden="true">${ic}</span>${h(rot)}${n ? `<span class="count cel-cont" title="Esperando você no combate">${n}</span>` : ''}</button>`;
  return `<div class="cel-barra"><button type="button" class="cel-info cel-gr${f === 'grupo' ? ' on' : ''}" data-cel="grupo" aria-expanded="${f === 'grupo'}" aria-label="Grupo: pontos de vida">${G.length ? G.slice(0, 4).map(um).join('') + (G.length > 4 ? `<span class="muted">+${G.length - 4}</span>` : '') : '<span class="muted small">Ninguém no grupo ainda</span>'}<span class="cel-seta" aria-hidden="true">▴</span></button>
    <div class="cel-bts" role="group" aria-label="Painéis do mestre">${bt('sala', '🚪', P.sala == null ? P.W.P : P.W.S + ' ' + (P.sala + 1), f === 'sala')}${bt('combate', '⚔️', 'Combate', f === 'combate', pend)}${bt('mapa', '💡', 'Mapa', f === 'mapa')}${bt('rolagens', '🎲', 'Rolagens', f === 'rolagens')}${bt('mais', '☰', 'Mais', f === 'mais' || MAIS_M.includes(f))}</div></div>`;
}
function maisM(P){
  const b = (attr, ic, rot) => `<button type="button" class="cel-m" ${attr}><span aria-hidden="true">${ic}</span>${rot}</button>`;
  return `<div class="cel-menu">${b('data-cel="grupo"', '👥', 'Grupo: pontos de vida e quem participa')}${b('data-cel="opcoes"', '⚙', 'Masmorra: salvar, mostrar aos jogadores e sessão')}${document.getElementById('dr-fab') ? b('data-dra="abrir"', '🖋️', 'Anotar no diário da sessão') : ''}
    ${b('data-act="tab" data-tab="salvas"', '🏰', 'Masmorras salvas' + (P.salvas ? ` (${P.salvas})` : ''))}${b('data-act="gen-ir"', '＋', 'Nova masmorra')}</div>`;
}
function folhaM(P){
  if (M.mapaDoMestre()) return ''; /* a folha volta sozinha quando o mestre terminar no mapa */
  if (P.tok) return `<section class="cel-folha cel-tok" role="region" aria-label="Escolhido no mapa"><div class="cel-corpo" data-k="tok">${P.selecao}</div></section>`;
  const k = C.folha; if (!k) return ''; if (k !== 'mais' && !P.folha[k]){ C.folha = ''; return ''; }
  const abre = C.abre; C.abre = false;
  return `<section class="cel-folha${C.alta ? ' alta' : ''}${abre ? ' abre' : ''}" role="region" aria-label="${h(titM(k, P))}"><div class="cel-cab">${MAIS_M.includes(k) ? '<button type="button" class="btn sm" data-cel="mais" data-fica="1" aria-label="Voltar para Mais">‹</button>' : ''}<b>${h(titM(k, P))}</b>
    <button type="button" class="btn sm" data-cel="altura" aria-pressed="${C.alta}" aria-label="${C.alta ? 'Diminuir' : 'Aumentar'} a folha">${C.alta ? '▾ Menor' : '▴ Maior'}</button><button type="button" class="btn sm" data-cel="fechar" aria-label="Fechar">✕</button></div>
    <div class="cel-corpo" data-k="${k}">${k === 'mais' ? maisM(P) : P.folha[k]()}</div></section>`;
}
function telaM(d, P){
  if (C.mid !== 'm|' + d.id){ C.mid = 'm|' + d.id; abrir(M.combate(d.id) ? 'combate' : ''); C.comb = null; C.sala = null; C.ultVez = ''; } /* com combate em andamento, já abre na fila */
  const doc = M.combate(d.id), ini = doc ? String(doc.inicio || 1) : '';
  /* o combate começou: a fila abre sozinha; acabou: ela fecha */
  if (C.comb !== null && ini !== C.comb){ if (ini) abrir('combate'); else if (C.folha === 'combate') abrir(''); }
  C.comb = ini;
  /* o que fica no meio do mapa: a sala aberta ou quem está na vez (só quando muda, ou ao abrir a fila) */
  const s = (C.folha === 'sala' || (C.folha === 'combate' && !doc)) && P.sala != null ? (d.andar || 0) + '|' + P.sala : null; if (s !== C.sala){ C.sala = s; if (s) P.ver({sala:P.sala}); C.rol.sala = 0; }
  const vez = doc && doc.vez && (!C.folha || C.folha === 'combate') ? (doc.rodada || 1) + '|' + doc.vez + '|' + C.folha : ''; if (vez !== C.ultVez){ C.ultVez = vez; const x = vez && M.ordem(doc, d.id).com.find(y => y.id === doc.vez); if (x) P.ver({tid:x.pj ? x.id : M.tokDaVez(x, d.id)}); }
  const area = /tok-area/.test(P.selecao) && !/tok-area-mover/.test(P.selecao), marcada = /tok-area-mover/.test(P.selecao); /* sendo posta: faixa fixa embaixo; já marcada: por cima do mapa, e as folhas voltam */
  P.tok = !!P.selecao && !area && !marcada;
  const F = folhaM(P);
  return `<div class="mesa cel cel-mestre">${topoM(d, P, doc)}${P.andares}<div class="cel-mapa">${P.mapa}${marcada ? `<div class="cel-sel">${P.selecao}</div>` : ''}${iconesM(P)}</div>
    <div class="cel-pe">${F}${barraM(d, P)}</div>${area ? P.selecao : ''}</div>`;
}
/* o mestre tocou numa sala do mapa. Com a fila do combate aberta o mapa é dos tokens: um toque fora deles não troca a folha */
function salaTocada(mesma){
  if (C.folha === 'combate') return '';
  if (mesma && C.folha === 'sala'){ abrir(''); return 'fecha'; }
  abrir('sala'); return 'abre';
}

/* ================= ficha completa =================
   Uma parte da ficha de cada vez, com a barra do personagem embaixo (a mesma da masmorra). A parte aberta fica em S.fparte (M.parte): '' = resumo.
   As partes são os quadros da ficha de sempre (M.partes, em mesa.html). Ficha de outro jogador (ro): só leitura, sem anotações nem mudanças. */
const TIT_F = {mudar:'Mudar a ficha', talentos:TIT.talentos, comp:TIT.comp, notas:TIT.notas, hist:'Histórico de mudanças', opcoes:'Imagem, cópia e exportar'};
const ficha = () => mq.matches && M.naFicha();
function parteF(c, D, ro){ /* parte aberta, se ela existe nesta ficha */
  const k = M.parte();
  return k === 'mais' || (M.partes[k] && k !== 'resumo' && !(ro && (k === 'mudar' || k === 'notas')) && !(k === 'comp' && !M.temComp(c)) && !(k === 'magias' && !(D.magia || M.temMagia(c)))) ? k : '';
}
function maisF(c, ro, n){
  const b = (attr, ic, rot, q) => `<button type="button" class="cel-m" ${attr}><span aria-hidden="true">${ic}</span>${rot}${q ? `<span class="count">${q}</span>` : ''}</button>`, p = (k, ic, rot, q) => b(`data-fcel="${k}"`, ic, rot || TIT_F[k], q), mestre = M.mestre();
  return `<div class="cel-menu">${ro ? '' : p('mudar', '⬆️', 'Subir de nível e outras mudanças', mestre ? n : 0)}${p('talentos', '📜')}${M.temComp(c) ? p('comp', '🐾') : ''}${ro ? '' : p('notas', '📝')}${p('hist', '🕘')}${p('opcoes', '🖼️', ro ? 'Imagem e exportar' : mestre ? 'Imagem, cópia, dono e excluir' : '')}
    ${mestre && document.getElementById('dr-fab') ? b('data-dra="abrir"', '🖋️', 'Anotar no diário da sessão') : ''}${mestre || ro ? '' : b('data-act="tab" data-tab="solicitacoes"', '⏳', 'Minhas solicitações', M.pedidos()) + b('data-act="tab" data-tab="criar"', '＋', 'Criar outro personagem')}</div>`;
}
function telaFicha(c, D, ro, n){
  const k = parteF(c, D, ro), sub = !!TIT_F[k], L = M.minhas(), i = L.findIndex(x => x.id === c.id), prox = !ro && !M.mestre() && L.length > 1 ? L[(i + 1) % L.length] : null;
  const V = vitais(c, D, `<span class="num" title="Deslocamento">🏃 ${h(M.desl(D))} m</span>`), corpo = k === 'mais' ? maisF(c, ro, n) : M.partes[k || 'resumo'](c, D, ro);
  const bt = (q, ic, rot, on, q2) => `<button type="button" class="cel-b${on ? ' on' : ''}" data-fcel="${q}" aria-pressed="${!!on}"><span aria-hidden="true">${ic}</span>${rot}${q2 ? `<span class="count cel-cont" title="Esperando aprovação">${q2}</span>` : ''}</button>`;
  return `<div class="fcel"><div class="cel-topo"><button type="button" class="btn sm fcel-v" data-act="tab" data-tab="personagens" aria-label="Voltar para a lista de personagens" title="Voltar">‹</button>${M.retrato(c)}
      <div class="fcel-id"><h2>${h(c.nome)}</h2><div class="small muted">${h(D.cls.nome)} ${c.nivel}${c.subclasse ? ` (${h(c.subclasse)})` : ''} · ${h(D.sp.nome)} · ${h(c.antecedenteNome)}${c.alinhamento ? ` · ${h(c.alinhamento)}` : ''}</div>
      <div class="small muted">${M.chip(c)}${ro ? ` Ficha de ${h(M.dono(c))} · só leitura` : M.mestre() ? ` Jogador: ${h(M.dono(c))}` : ''}</div></div>
      <button type="button" class="btn sm cel-eng${k === 'opcoes' ? ' pri' : ''}" data-fcel="opcoes" aria-pressed="${k === 'opcoes'}" aria-label="${TIT_F.opcoes}" title="${TIT_F.opcoes}">⚙</button></div>
    ${sub ? `<div class="fcel-cab"><button type="button" class="btn sm" data-fcel="mais">‹ Mais</button><b>${h(TIT_F[k])}</b></div>` : ''}
    <div class="mas-ficha fcel-corpo" data-ficha="${h(c.id)}" data-k="${k || 'resumo'}">${corpo || '<p class="small muted">Nada aqui ainda.</p>'}</div>
    <div class="cel-pe"><div class="cel-barra"><div class="cel-l1">${prox ? `<button type="button" class="cel-nome" data-fcel-char="${h(prox.id)}" title="Trocar de personagem">${h(nome1(c))} <span aria-hidden="true">⇄</span></button>` : ''}
      <button type="button" class="cel-info${k ? '' : ' on'}" data-fcel="" aria-pressed="${!k}" aria-label="Resumo de ${h(c.nome)}: ${V.pv} de ${D.max} pontos de vida, CA ${D.ac}">${V.html}<span class="cel-seta" aria-hidden="true">Resumo</span></button></div>
      <div class="cel-bts" role="group" aria-label="Partes da ficha">${bt('atacar', '⚔️', ro ? 'Ataques' : TIT.atacar, k === 'atacar')}${D.magia || M.temMagia(c) ? bt('magias', '✨', TIT.magias, k === 'magias') : ''}${bt('testes', '🎲', TIT.testes, k === 'testes')}${bt('itens', '🎒', TIT.itens, k === 'itens')}${bt('mais', '☰', TIT.mais, k === 'mais' || sub, M.mestre() ? n : 0)}</div></div></div></div>`;
}
/* ================= tela comum (Mundo e Loja) =================
   O módulo desenha <div class="ccel"> e põe pe(o) no fim: a barra fixa em cima das abas, com uma folha por cima quando o.folha existe.
   o = {folha:{k, tit, html, fechar (botões do canto), abre, semtit} | null, linha (html da 1ª linha da barra), bts:[{a (atributos), ic, rot, on, n}], desl (a fila de botões desliza), rot}
   Com .cheia, o quadro .ccel-mapa ocupa o que sobra da tela. pousar() acerta as medidas depois de cada desenho. Os cliques são do próprio módulo. */
function pe(o){
  const f = o.folha, bt = b => `<button type="button" class="cel-b${b.on ? ' on' : ''}" ${b.a} aria-pressed="${!!b.on}"><span aria-hidden="true">${b.ic}</span>${h(b.rot)}${b.n ? `<span class="count cel-cont">${b.n}</span>` : ''}</button>`;
  const fila = `<div class="cel-bts" role="group" aria-label="${h(o.rot || '')}">${o.bts.map(bt).join('')}</div>`;
  return `<div class="cel-pe">${f ? `<section class="cel-folha${f.abre ? ' abre' : ''}" role="region" aria-label="${h(f.tit)}"><div class="cel-cab"><b>${h(f.tit)}</b>${f.fechar || ''}</div><div class="cel-corpo${f.semtit ? ' semtit' : ''}" data-k="${h(f.k)}">${f.html}</div></section>` : ''}
    <div class="cel-barra">${o.linha ? `<div class="cel-l1">${o.linha}</div>` : ''}${o.desl ? `<div class="cel-desl">${fila}</div>` : fila}</div></div>`;
}
/* fila de botões que desliza: guarda o ponto, mostra o ligado e acende o brilho do lado que tem mais */
function deslizar(cx){
  const s = cx.firstElementChild, on = s.querySelector('.on'), luz = () => { cx.classList.toggle('esq', s.scrollLeft > 4); cx.classList.toggle('dir', s.scrollLeft + s.clientWidth < s.scrollWidth - 4); };
  s.scrollLeft = C.desl || 0;
  if (on){ const a = on.offsetLeft - s.offsetLeft, b = a + on.offsetWidth; if (a - 20 < s.scrollLeft || b + 20 > s.scrollLeft + s.clientWidth) s.scrollLeft = a - (s.clientWidth - on.offsetWidth) / 2; }
  C.desl = s.scrollLeft; luz(); s.addEventListener('scroll', () => { C.desl = s.scrollLeft; luz(); }, {passive:true});
}
const comum = () => mq.matches && !!document.querySelector('.ccel');

/* trocou de parte: volta ao começo da ficha, sem descer se os avisos do alto ainda estão na tela */
function topo_F(){ const f = document.querySelector('.fcel,.ccel'); if (!f) return; const y = f.getBoundingClientRect().top + window.scrollY - 8; if (window.scrollY > y) window.scrollTo(0, Math.max(0, y)); }
/* a barra fica em cima das abas (e do cartão do treino), e a página ganha esse espaço no fim */
function pousar(){
  const f = document.querySelector('.fcel,.ccel'); if (!f) return;
  const pe = f.querySelector('.cel-pe'), nav = document.getElementById('nav'), tr = document.getElementById('treino'), extra = tr ? tr.offsetHeight : 0, base = (nav ? nav.offsetHeight : 0) + extra;
  vigiarTreino(tr); if (pe) pe.style.bottom = base + 'px';
  const mp = f.querySelector('.ccel-mapa');
  if (mp){
    const cima = mp.getBoundingClientRect().top + window.scrollY, fo = pe && pe.querySelector('.cel-folha');
    if (fo){ fo.style.maxHeight = ''; const cabe = Math.max(170, window.innerHeight - base - pe.querySelector('.cel-barra').offsetHeight - cima - MIN - 6); if (fo.offsetHeight > cabe) fo.style.maxHeight = cabe + 'px'; } /* a folha não tapa o mapa: rola por dentro */
    mp.style.height = Math.max(MIN, Math.round((pe ? pe.offsetTop : window.innerHeight - base) - cima - 6)) + 'px';
  }
  document.body.style.setProperty('--fcel-h', (pe ? pe.offsetHeight : 0) + extra + 'px');
  if (f.classList.contains('ccel')){ const d = f.querySelector('.cel-desl'); if (d) deslizar(d); depois(); }
}
document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-fcel],[data-fcel-char]'); if (!t || !ficha()) return;
  if (t.dataset.fcelChar) M.verFicha(t.dataset.fcelChar);
  else { const k = t.dataset.fcel; M.parte(k === M.parte() ? '' : k); } /* tocar de novo no botão ligado volta ao resumo */
  M.render(); topo_F();
});

/* largura do mapa no foco: 2x ou 3x a tela, ou mais se for preciso para encher a altura; limite de área porque são quatro telas de desenho desse tamanho */
function largura(base, m, foco){
  const alvo = Math.max(base * foco, (window.innerHeight - 230) * m.w / m.h * foco / 2), dpr = window.devicePixelRatio || 1;
  return Math.max(base * foco, Math.min(alvo, base * foco * 1.6, Math.sqrt(8e6 * m.w / m.h) / dpr));
}
/* offsetTop em vez de getBoundingClientRect: não muda no meio da animação de subida */
const COBRE = '.cel-pe,.jog-p,.aco-p,.mesa.cel>.tokbar .tok-area';
let vigiaTr = null; /* cartão do combate de treino: fica embaixo, e a barra sobe para cima dele */
function vigiarTreino(tr){ if (tr && window.ResizeObserver && (!vigiaTr || vigiaTr.de !== tr)){ vigiaTr = new ResizeObserver(() => { if (ativo() || ativoM()) medir(); else if (ficha() || comum()) pousar(); }); vigiaTr.de = tr; vigiaTr.observe(tr); } }
function medir(altMapa){
  const q = document.querySelector('.cel-mapa'), w = q && q.querySelector('.mapwrap'), pe = document.querySelector('.cel-pe'), nav = document.getElementById('nav'); if (!w || !pe) return;
  if (altMapa) C.altMapa = altMapa;
  const tr = document.getElementById('treino'), base = (nav ? nav.offsetHeight : 0) + (tr ? tr.offsetHeight : 0);
  vigiarTreino(tr);
  pe.style.bottom = base + 'px';
  const pai = q.parentElement, cima = pai.getBoundingClientRect().top + window.scrollY + [...pai.children].slice(0, [...pai.children].indexOf(q)).reduce((s, e) => s + e.offsetHeight + 6, 0);
  /* celular pequeno: a folha não passa por cima do mapa; ela fica mais baixa e rola por dentro (a folha aumentada pode cobrir) */
  const f = pe.querySelector('.cel-folha'), pn = pe.querySelector('.cel-barra');
  if (f){ f.style.maxHeight = ''; if (!C.alta){ const cabe = Math.max(170, window.innerHeight - base - pn.offsetHeight - cima - MIN - 6); if (f.offsetHeight > cabe) f.style.maxHeight = cabe + 'px'; } }
  const baixo = Math.min(...[...document.querySelectorAll(COBRE)].filter(e => e.offsetHeight).map(e => e.offsetTop));
  const H = Math.max(MIN, Math.round(baixo - cima - 6));
  q.style.height = H + 'px'; w.style.height = Math.min(H, Math.round(C.altMapa || H)) + 'px';
  pai.style.paddingBottom = Math.max(0, Math.min(window.innerHeight - baixo, window.innerHeight - cima - H)) + 'px';
}
/* depois de cada desenho da página: a folha volta para onde estava rolada */
function depois(){
  { const n = document.querySelector('.cel-nums'), p = n && n.querySelector('.pri'); if (p) n.scrollLeft = p.offsetLeft - n.offsetLeft - (n.clientWidth - p.offsetWidth) / 2; }
  const b = document.querySelector('.cel-corpo'); if (!b) return;
  b.scrollTop = C.rol[b.dataset.k] || 0; b.addEventListener('scroll', () => { C.rol[b.dataset.k] = b.scrollTop; }, {passive:true});
}
/* o token andou: só o número do movimento muda, sem redesenhar a página */
function mov(){ const e = document.getElementById('cel-mov'); if (e){ const n = movTxt(e.dataset.id); if (e._t !== n){ e._t = n; e.innerHTML = n; } } }

document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-cel]'); if (!t) return;
  const k = t.dataset.cel, tok = M.mestre() && !!document.querySelector('.cel-tok'); if (M.mestre()) M.soltar(); /* o quadro do token sai, e a folha pedida entra */
  if (k === 'fechar') abrir(''); else if (k === 'altura') C.alta = !C.alta;
  else { const mesma = !tok && (C.folha === k || (k === 'mais' && !t.dataset.fica && (M.mestre() ? MAIS_M : DO_MAIS).includes(C.folha))); if (!mesma) C.rol[k] = 0; abrir(mesma ? '' : k); }
  M.render();
});
/* token do próprio jogador: "Abrir ficha" abre a folha, sem sair da masmorra (captura: antes de quem abriria a ficha completa) */
document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('.mesa.cel [data-act="abrir-ficha"]'); if (!t || M.mestre() || !M.chars().some(c => c.id === t.dataset.id)) return;
  ev.stopImmediatePropagation(); M.trocar(t.dataset.id); abrir('ficha'); M.render();
}, true);
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && C.folha && (ativo() ? !M.ocupado() : ativoM() && !document.querySelector('.cel-tok') && !M.mapaDoMestre())){ abrir(''); M.render(); } });
mq.addEventListener('change', () => { if (M.naFicha() || M.naComum() || (M.mestre() ? M.naMasmorraM() : M.naMasmorra())) M.render(); }); /* girou o aparelho */
window.addEventListener('resize', () => { if (ativo() || ativoM()) medir(); else if (ficha() || comum()) pousar(); });

(function(){
  const s = document.createElement('style');
  s.textContent = `.mas .mesa.cel{display:flex;flex-direction:column;align-items:stretch;gap:6px}
.cel-topo{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:30px}
.cel-topo h2{font-size:15px;color:var(--gold2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.cel-vez{flex-wrap:wrap;gap:0 10px;width:100%;min-height:40px;padding:5px 12px;font:inherit;text-align:left;color:inherit;background:var(--panel);border:1px solid var(--line2);border-radius:8px;cursor:pointer}
.cel-vez .cel-vl{flex:1;display:flex;justify-content:space-between;gap:8px;min-width:0}.cel-vez .cel-vl b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cel-vez .cel-vl span{color:var(--muted);white-space:nowrap}
.cel-vez.minha{border-color:var(--gold);background:rgba(209,168,78,.18)}.cel-vez.minha b{color:var(--gold2)}.cel-eco{flex-basis:100%;font-size:12px}
.mas .cel-mapa{position:sticky;top:env(safe-area-inset-top,0px);z-index:6;display:flex;align-items:center;justify-content:center;background:#050403;border:1px solid var(--line);border-radius:8px;overflow:hidden}
.mas .cel-mapa .mapwrap{position:relative;top:auto;z-index:auto;flex:1;min-width:0;max-height:none;border:0;border-radius:0;box-shadow:none;background:none;scrollbar-width:none}.mas .cel-mapa .mapwrap::-webkit-scrollbar{display:none}
.cel-ic{position:absolute;right:6px;bottom:6px;display:flex;gap:6px}.cel-i{width:44px;height:44px;padding:0;font:inherit;font-size:18px;color:var(--gold2);background:rgba(20,16,12,.82);border:1px solid var(--line2);border-radius:10px;cursor:pointer}
.cel-des{position:absolute;left:6px;right:6px;bottom:6px;padding:6px 8px;background:rgba(20,16,12,.92);border:1px solid var(--line2);border-radius:10px}.cel-des .dz-dica{display:none}
.cel-sel{position:absolute;left:6px;right:6px;top:6px;max-height:70%;overflow:auto;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.6)}
.cel-pe{position:fixed;left:0;right:0;bottom:calc(66px + env(safe-area-inset-bottom,0px));z-index:6;display:flex;flex-direction:column}
.cel-barra{display:flex;flex-direction:column;gap:6px;padding:7px 8px 6px;background:var(--panel);border-top:1px solid var(--gold)}
.cel-l1{display:flex;gap:6px}.cel-nome{max-width:34%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cel-nome,.cel-info{min-height:40px;padding:3px 10px;font:inherit;color:inherit;background:var(--bg);border:1px solid var(--line2);border-radius:8px;cursor:pointer}.cel-nome{color:var(--gold2)}
.cel-info{flex:1;min-width:0;display:flex;align-items:center;gap:10px;white-space:nowrap;overflow:hidden}.cel-info.on{border-color:var(--gold)}.cel-pv{display:flex;flex-direction:column;gap:3px;min-width:64px}.cel-pvb{height:4px;border-radius:9px;overflow:hidden;background:#2c241d}.cel-pvb i{display:block;height:100%}.cel-tmp{color:var(--blue)}
.cel-seta{margin-left:auto;font-size:12px;color:var(--muted)}.cel-info .count{background:var(--red);color:#fff;border-radius:99px;padding:0 6px;font-size:11px}
.cel-bts{display:flex;gap:5px}.cel-b{flex:1 1 0;min-width:0;min-height:46px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:3px 0;font:inherit;font-size:12.5px;color:inherit;background:var(--bg);border:1px solid var(--line2);border-radius:8px;cursor:pointer}.cel-b.on{background:var(--gold);border-color:var(--gold);color:#1a140c;font-weight:600}
.cel-folha{display:flex;flex-direction:column;max-height:max(200px,calc((100vh - 215px)*.62));max-height:max(200px,calc((100dvh - 215px)*.62));background:var(--panel);border-top:1px solid var(--gold);border-radius:14px 14px 0 0;box-shadow:0 -8px 22px rgba(0,0,0,.6)}
.cel-folha.alta{height:calc(100vh - 215px);height:calc(100dvh - 215px);max-height:none}.cel-cab{display:flex;align-items:center;gap:6px;padding:7px 8px 7px 12px;border-bottom:1px solid var(--line)}.cel-cab b{flex:1;color:var(--gold2);font-family:var(--display)}.cel-cab .btn{min-height:36px;min-width:40px}
.cel-corpo{overflow:auto;overscroll-behavior:contain;padding:8px;min-height:0}.cel-corpo .panel{padding:10px}
.cel-menu,.cel-aj{display:flex;flex-direction:column;gap:6px}.cel-aj p{margin:0}.cel-m{width:100%;min-height:46px;display:flex;align-items:center;gap:12px;padding:8px 12px;font:inherit;text-align:left;color:inherit;background:var(--bg);border:1px solid var(--line2);border-radius:8px;cursor:pointer}.cel-menu+.mas-ficha{margin-top:6px}
.cel-mestre>.cel-topo>h2{flex:1}.cel-topo>.cel-vez{flex:1;width:auto;min-width:0}.cel-topo .btn{min-height:40px}.cel-topo .cel-eng{min-width:44px;font-size:20px}.cel-nums{display:flex;gap:6px;overflow-x:auto;overscroll-behavior:contain;padding:2px 2px 8px;scrollbar-width:none}.cel-nums .btn{flex:none;min-width:44px;min-height:40px;padding:4px 8px}.cel-nums~* .sala-ir{display:none!important}.cel-ini{gap:8px;padding:6px 0 10px}.cel-corpo>.tokbar{margin:0 0 8px}.cel-gr{width:100%;gap:14px}.cel-g1{display:flex;flex-direction:column;gap:3px;min-width:0;overflow:hidden}.cel-g1>span:first-child{overflow:hidden;text-overflow:ellipsis}
.cel-bts .cel-b{position:relative}.cel-b .cel-cont{position:absolute;top:3px;right:4px;margin:0;min-width:18px;box-sizing:border-box;padding:0 5px;border-radius:9px;background:var(--red);color:#fff;font-size:12px;font-weight:700;line-height:18px;text-align:center}
.cel-tok{box-shadow:0 -8px 22px rgba(0,0,0,.6)}.cel-tok .tokbar{margin:0}.mas .cel-sel .tok-sel.tok-area{position:static;box-shadow:none}.cel-corpo .toolbar{flex-direction:column;align-items:stretch;margin:0 0 8px}.cel-corpo .toolbar .nm{width:100%;box-sizing:border-box}.cel-corpo .roomlink.on{border-color:var(--gold)}.cel-corpo .mini-abas{margin-bottom:8px}
.cel-avisos{max-height:34vh;overflow:auto;overscroll-behavior:contain}body:has(#treino) .cel-avisos{max-height:20vh}
.cel-topo:focus-visible,.cel-vez:focus-visible,.cel-i:focus-visible,.cel-nome:focus-visible,.cel-info:focus-visible,.cel-b:focus-visible,.cel-m:focus-visible{outline:2px solid var(--gold2);outline-offset:1px}
@media (max-width:720px){body:has(.mesa.cel) main{padding:6px 8px 0}body:has(.mesa.cel) .rodape,body:has(.mesa.cel) #app>.notice.demo{display:none}body:has(.mesa.cel) #app .cmb-alerta{padding:7px 10px;margin-bottom:6px;gap:6px 10px;font-size:15px}body:has(.mesa.cel) .dr-fab,.mas:has(.mesa.cel)>.subnav,body:has(#treino):has(.mesa.cel) #app>.notice{display:none}body:has(.mesa.cel) #dr-lembra .dr-lembra-card{bottom:190px}body:has(.mesa.cel) #toast{bottom:calc(180px + env(safe-area-inset-bottom,0px));box-sizing:border-box;width:max-content;max-width:calc(100vw - 24px)}}
.fcel{display:flex;flex-direction:column;gap:10px}.fcel .cel-topo{align-items:center}.fcel .cel-topo .btn{min-width:44px;font-size:20px}.fcel .cel-topo .portrait{width:44px;height:56px;font-size:20px}.fcel-id{flex:1;min-width:0}.fcel-id h2{font-size:18px;line-height:1.25}.fcel-id .small{line-height:1.45}
.fcel-cab{display:flex;align-items:center;gap:10px}.fcel-cab b{color:var(--gold2);font-family:var(--display)}.fcel-cab .btn{min-height:40px}.fcel-corpo .panel{padding:12px}.fcel-corpo .btn{min-height:40px}.fcel-corpo label.btn{display:inline-flex;align-items:center}.fcel-corpo .portrait.lg{max-width:180px}.fcel-corpo .rbtn{position:relative}.fcel-corpo .rbtn::after{content:'';position:absolute;inset:-8px -12px}.fcel-corpo[data-k="testes"] .list .li{min-height:36px;align-items:center}
.fcel-corpo .ab{gap:8px}.fcel-corpo .rol-modo{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:0}.fcel-corpo .rol-modo .lbl{grid-column:1/-1}.fcel-corpo .rol-modo .btn{padding-inline:4px}.fcel-ad .btn{flex:1 1 auto}.fcel-op{display:flex;flex-direction:column;gap:12px}.fcel-op .btn.danger{align-self:flex-start}.cel-m .count{margin-left:auto;background:var(--red);color:#fff;border-radius:99px;padding:0 8px;font-size:12px}
@media (max-width:720px){body:has(.fcel) main{padding-top:10px}body:has(.fcel) .rodape{padding-bottom:calc(90px + var(--fcel-h,110px) + env(safe-area-inset-bottom,0px))}body:has(.fcel) #app>.notice.demo,body:has(.fcel) .dr-fab{display:none}body:has(.fcel) #dr-lembra .dr-lembra-card{bottom:190px}body:has(.fcel) #toast{bottom:calc(180px + env(safe-area-inset-bottom,0px));box-sizing:border-box;width:max-content;max-width:calc(100vw - 24px)}}
.ccel{display:flex;flex-direction:column;gap:10px}.ccel.cheia{gap:6px}.ccel>.cel-topo{min-height:44px}.cel-m:disabled{opacity:.45;cursor:default}.ccel>.cel-topo .btn.sm{min-width:44px;padding:4px 8px;font-size:19px;display:inline-flex;align-items:center;justify-content:center}.ccel .cel-pe .btn,.ccel .cel-pe select,.ccel .cel-pe input:not([type=checkbox]):not([type=range]){min-height:40px}.ccel .cel-corpo.semtit>.panel:first-child>h3:first-child{display:none}
.ccel-mapa{position:relative;background:#050403;border:1px solid var(--line);border-radius:8px;overflow:hidden}
.cel-desl{position:relative;margin:0 -8px}.cel-desl .cel-bts{overflow-x:auto;overscroll-behavior-x:contain;padding:0 8px;scrollbar-width:none}.cel-desl .cel-bts::-webkit-scrollbar{display:none}.cel-desl .cel-b{flex:0 0 66px}
.cel-desl::before,.cel-desl::after{content:'';position:absolute;z-index:1;top:0;bottom:0;width:24px;pointer-events:none;opacity:0}.cel-desl::before{left:0;background:radial-gradient(farthest-side at 0 50%,rgba(209,168,78,.6),rgba(209,168,78,0))}.cel-desl::after{right:0;background:radial-gradient(farthest-side at 100% 50%,rgba(209,168,78,.6),rgba(209,168,78,0))}.cel-desl.esq::before,.cel-desl.dir::after{opacity:1}
@media (max-width:720px){body:has(.ccel.cheia) main{padding:6px 8px 0}body:has(.ccel) .rodape{padding-bottom:calc(90px + var(--fcel-h,110px) + env(safe-area-inset-bottom,0px))}body:has(.ccel.cheia) .rodape,body:has(.ccel) #app>.notice.demo,body:has(.ccel) .dr-fab{display:none}body:has(.ccel) #dr-lembra .dr-lembra-card{bottom:190px}body:has(.ccel) #toast{bottom:calc(180px + env(safe-area-inset-bottom,0px));box-sizing:border-box;width:max-content;max-width:calc(100vw - 24px)}}
@media (prefers-reduced-motion:no-preference){.cel-folha.abre{animation:cel-sobe .18s ease-out}}@keyframes cel-sobe{from{transform:translateY(40%);opacity:.3}to{transform:none;opacity:1}}`;
  document.head.appendChild(s);
})();

return {on, onM, ativo, ativoM, ficha, telaFicha, peq:() => mq.matches, comum, pe, topo:topo_F, pousar, tela, telaM, salaTocada, largura, medir, depois, mov, zerar:() => { abrir(''); C.rol = {}; C.ultVez = ''; C.mid = ''; }, teste:{C, abrir, folha:k => { abrir(k); M.render(); }}};
};
