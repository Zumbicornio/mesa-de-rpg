/* ===== Combate de treino (pedido de 28/12): o próprio QG, com as telas de verdade, numa cópia de mentira =====
   Como funciona: o botão do guia do mestre grava uma marca no sessionStorage e recarrega a página. Ao abrir com a marca, este arquivo (que é o
   primeiro módulo a carregar) troca o localStorage e o sessionStorage por cópias só na memória e esconde window.claude.use. Sem banco, sem arquivos
   e sem IA, o QG abre no modo demonstração (init em mesa.html), com a masmorra e as fichas daqui. Nada vai para a mesa, nem para os jogadores,
   nem para as guardas deste aparelho. A marca vale uma vez: recarregar a página sempre volta para a mesa de verdade.
   Se alguma troca não funcionar, tudo volta a ser como era e o QG abre normal (melhor sem treino do que um treino que grava na mesa).
   1. preparo (roda já);  2. window.MESA_TREINO(M): convite, montagem do cenário, jogadores que jogam sozinhos e o cartão que guia o mestre.
   No aparelho de verdade fica só 'mesa-treino' = 'feito' (para o ✓ do botão). */
(function(){
'use strict';
const MARCA = 'mesa-treino-ir', VALE = 60e3;
const T = window.MESA_TREINO_CFG = {on:false, falhou:false, real:null, sessao:null};
try { T.real = window.localStorage; T.sessao = window.sessionStorage; } catch {}
let pedido = 0; try { pedido = +sessionStorage.getItem(MARCA) || 0; if (pedido) sessionStorage.removeItem(MARCA); } catch {}
if (!pedido || Math.abs(Date.now() - pedido) > VALE) return;

const memoria = ini => { const m = new Map(Object.entries(ini)); return {getItem:k => m.has(String(k)) ? m.get(String(k)) : null, setItem:(k, v) => { m.set(String(k), String(v)); }, removeItem:k => { m.delete(String(k)); },
  clear:() => m.clear(), key:i => [...m.keys()][i] ?? null, get length(){ return m.size; }}; };
/* preferências do aparelho que valem também no treino (só lidas) */
const pref = {'mesa-guia-masmorra':'1', 'mesa-guia-mestre':'{"modo":"sozinho"}'};
['mesa-som', 'mesa-musica', 'mesa-musica-vol', 'mesa-dado3d', 'mesa-desempate'].forEach(k => { try { const v = T.real.getItem(k); if (v != null) pref[k] = v; } catch {} });
const antes = {};
const troca = (nome, desc) => { antes[nome] = Object.getOwnPropertyDescriptor(window, nome) || null; Object.defineProperty(window, nome, desc); };
try {
  const L = memoria(pref), S = memoria({});
  troca('localStorage', {configurable:true, enumerable:true, value:L}); troca('sessionStorage', {configurable:true, enumerable:true, value:S});
  /* só o "use" some (banco, pessoas, arquivos, IA, sala ao vivo); o resto do objeto da plataforma continua */
  const semUse = o => o && typeof o === 'object' ? Object.create(o, {use:{value:undefined}}) : o;
  let atual = semUse(window.claude);
  troca('claude', {configurable:true, enumerable:true, get:() => atual, set:o => { atual = semUse(o); }});
  if (window.localStorage !== L || window.sessionStorage !== S || (window.claude && typeof window.claude.use === 'function')) throw new Error('troca não valeu');
  T.on = true;
} catch (e){
  T.falhou = true; T.on = false;
  Object.entries(antes).forEach(([k, d]) => { try { if (d) Object.defineProperty(window, k, d); else delete window[k]; } catch {} });
}
})();

/* fichas do treino (mesmo formato de demoFichas, em mesa.html) */
window.MESA_TREINO_FICHAS = [
  {idTreino:'treino-toren', nome:'Toren', especie:'humano', talentoHumano:'Alerta', classe:'guerreiro', antecedente:'soldado', b2:'FOR', b1:'CON', classSkills:['acrobacia', 'percepcao'], extraSkill:'sobrevivencia',
    manual:{FOR:15, DES:13, CON:14, INT:8, SAB:12, CAR:10}, estilo:'Defesa', armadura:'malha', escudo:true, arma1:'espada_longa', arma2:'besta_leve', itens:[['Virotes', 20]], ouro:10},
  {idTreino:'treino-lia', nome:'Lia', especie:'elfo', linhagem:'silvestre', classe:'guerreiro', antecedente:'soldado', b2:'DES', b1:'CON', classSkills:['acrobacia', 'historia'], extraSkill:'percepcao',
    manual:{FOR:10, DES:15, CON:14, INT:10, SAB:13, CAR:8}, estilo:'Arquearia', armadura:'couro', escudo:false, arma1:'arco_longo', arma2:'espada_curta', itens:[['Flechas', 20]], ouro:10}
];

window.MESA_TREINO = function(M){
'use strict';
const h = M.h, CFG = window.MESA_TREINO_CFG, MARCA = 'mesa-treino-ir', FEITO = 'mesa-treino';
const EN = 'Goblin Minion', PT = 'Goblin Lacaio', TOREN = 'treino-toren', LIA = 'treino-lia', SALA = 1;
const primeiro = n => String(n || '').split(' ')[0];
const jaFez = () => { try { return CFG.real.getItem(FEITO) === 'feito'; } catch { return false; } };

/* ================= convite (QG de verdade) ================= */
let caixa = null, foco = null;
function fechar(){ if (caixa){ caixa.remove(); caixa = null; if (foco && foco.isConnected) foco.focus(); } }
function perguntar(){
  if (CFG.on || caixa) return; foco = document.activeElement;
  caixa = document.createElement('div'); caixa.className = 'tr-fundo';
  caixa.innerHTML = `<div class="panel tr-caixa" role="dialog" aria-modal="true" aria-labelledby="tr-tit"><h3 id="tr-tit">⚔️ Combate de treino</h3>
    <p>Dois personagens e dois goblins de mentira, nas telas de verdade do QG. Um cartão mostra o que fazer em cada momento, e os jogadores do treino jogam sozinhos. É um combate curto.</p>
    <ul><li><b>Nada vai para a sua mesa.</b> Seus jogadores não veem o treino, e as suas fichas e masmorras não mudam.</li>
      <li>A página recarrega para entrar e para sair. <b>Salve antes</b> o que estiver no meio: masmorra gerada, ficha ou texto.</li>
      ${M.emSessao() ? '<li><b>Você tem uma sessão aberta.</b> Os pedidos dos jogadores esperam até você voltar do treino.</li>' : ''}</ul>
    <div class="row" style="gap:8px"><button type="button" class="btn pri" data-tr="ir">Começar o treino</button><button type="button" class="btn" data-tr="nao">Agora não</button></div></div>`;
  document.body.appendChild(caixa); caixa.querySelector('.btn.pri').focus();
}
function ir(){
  try { sessionStorage.setItem(MARCA, String(Date.now())); if (!sessionStorage.getItem(MARCA)) throw 0; }
  catch { fechar(); M.toast('Este navegador não deixa abrir o treino (guarda da página desligada).'); return; }
  location.reload();
}
const botao = () => `<button type="button" class="btn sm" data-tr="abrir">⚔️ Combate de treino${jaFez() ? ' ✓' : ''}</button>`;

/* ================= o cenário ================= */
const X = {mid:'', pronto:false, turno:'', turnoAt:0, passos:new Set(), feitos:new Set(), rec:false, lista:false, ocup:false, agendado:'', pediu:new Set(), semAlvo:new Set(), comecou:0, acabou:false, fim:false, html:'', k:''};
/* masmorra de verdade do gerador (para vir completa), com a planta trocada por duas salas simples */
function masmorra(){
  const d = M.gerar({tema:'caverna', tamanho:'pequena', nivel:1, jogadores:2, ritmo:'leve', andares:1, itens:'normal', campanha:'', semente:'treino-do-mestre', nome:'Combate de treino'});
  const W = 21, H = 10, m = d.mapa; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += (y >= 1 && y <= 8 && ((x >= 1 && x <= 6) || (x >= 8 && x <= 19))) || (x === 7 && y === 4) ? '1' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:6, h:8}, {x:8, y:1, w:12, h:8}], doors:[{x:7, y:4, o:'v', t:'normal'}], conex:[[0, 1]], secretas:[], abertas:[4 * W + 7], luzes:[]});
  ['planta', 'chanfros', 'escombros'].forEach(k => delete m[k]);
  const tes = (d.salas.find(s => s.tesouro) || {}).tesouro || null;
  d.salas = d.salas.slice(0, 2);
  d.salas.forEach((s, i) => { ['armadilha', 'perigo', 'misterio', 'pista', 'tesouro'].forEach(k => delete s[k]); Object.assign(s, {encontro:null, obj:[], revelada:true, notas:'', tipo:i ? 'combate' : 'entrada',
    nome:i ? 'Acampamento dos goblins' : 'Boca da caverna', desc:i ? 'Uma fogueira quase apagada, restos de comida e dois goblins que acabaram de ouvir passos.' : 'A luz de fora ainda alcança as primeiras pedras.'}); });
  d.salas[1].encontro = {dif:0, xp:50, orcamento:100, comport:'Atacam quem estiver mais perto e fogem se o outro cair.', grupos:[{cr:'1/8', en:EN, pt:PT, qtd:2, xp:25}]};
  if (tes) d.salas[1].tesouro = tes;
  delete d.andares; delete d.armCorr; delete d.perCorr; d.errantes = []; d.nevoa = false; d.luz = {on:false, pj:{}}; d.grupoEm = {andar:0, sala:1}; d.publicada = true; d.sessao = Date.now(); d.nome = 'Combate de treino';
  delete d.chefe; d.vilao = 'dois goblins famintos'; d.gancho = 'Dois goblins roubaram a carroça do moleiro e se esconderam numa caverna perto da estrada. Toren e Lia seguiram as pegadas.';
  return d;
}
/* os tokens já em posição: Toren ao lado dos dois goblins, Lia atrás com o arco */
function porTokens(){
  const K = 'mesa-tokens-demo', at = Date.now(), pv = 12; /* o máximo dos dados do Goblin Lacaio (2d6): com a média, 7, o grupo podia vencer antes de um goblin agir */
  const mon = (n, x, y) => ({nome:PT + ' ' + n, en:EN, n, x, y, andar:0, tam:1, vis:true, pv, max:pv, caido:false, sala:SALA});
  const mons = {g1:mon(1, 13, 3), g2:mon(2, 13, 5)}, pj = {[TOREN]:{x:12, y:4, andar:0, at}, [LIA]:{x:9, y:2, andar:0, at}};
  const pub = Object.fromEntries(Object.entries(mons).map(([k, { pv, max, ...t }]) => [k, t]));
  let mem = null; try { mem = JSON.parse(localStorage.getItem(K) || 'null'); } catch {}
  mem = mem || {mest:{}, pub:{}, jog:{}}; mem.mest[X.mid] = {at, mon:mons, pj}; mem.pub[X.mid] = {at, mon:pub, pj};
  localStorage.setItem(K, JSON.stringify(mem)); window.dispatchEvent(new StorageEvent('storage', {key:K}));
}
async function comecar(){
  if (!CFG.on){ if (CFG.falhou) setTimeout(() => M.toast('O treino não abriu neste navegador. Você está na sua mesa de verdade, e nada mudou.'), 1500); return; }
  for (let i = 0; i < 100 && !M.carregou(); i++) await new Promise(r => setTimeout(r, 60));
  try { X.mid = await M.guardar(masmorra()); porTokens(); M.abrir(X.mid); X.pronto = true; }
  catch (e){ M.falhou('combate de treino', e); }
  tique(); setInterval(tique, 400);
}

/* ================= os jogadores do treino ================= */
const doc = () => M.combate(X.mid);
const viva = c => c && M.pv(c) > 0;
/* espera um pouco antes de cada jogada, como uma pessoa; uma por vez */
function daqui(k, ms, fn){ if (X.agendado) return; X.agendado = k; setTimeout(async () => { try { if (M.mestre()) await fn(); } catch (e){ M.falhou('jogador do treino', e); } X.agendado = ''; tique(); }, ms); }
function jogadores(D, F){
  /* Toren rola a própria iniciativa; por Lia, quem rola é o mestre */
  if (F.sem.some(x => x.charId === TOREN)) return daqui('ini', 1600, () => { const d = doc(); if (!d || !M.fila(X.mid).sem.some(x => x.charId === TOREN)) return; M.rolarIni(TOREN, X.mid); M.toast('🎲 Toren rolou a própria iniciativa.'); M.render(); });
  const id = String(D.vez || '').startsWith('pj:') ? D.vez.slice(3) : '', c = id && M.ficha(id);
  if (!c || !viva(c) || X.pediu.has(X.turno) || F.sem.length || !vivos().length) return;
  const t = X.turno;
  daqui('jogada', 1400, async () => { if (X.turno !== t || X.pediu.has(t) || !doc()) return; X.pediu.add(t);
    if (await M.pedirAtaque(id)) M.toast(`⚔️ ${primeiro(c.nome)} pediu para atacar.`); else X.semAlvo.add(t); });
}

/* ================= o que já foi feito e o que fazer agora ================= */
const TAREFAS = [['iniciativa', 'Começar o combate'], ['rolarpor', 'Completar a iniciativa'], ['comecar', 'Começar a 1ª rodada'], ['aprovar', 'Aprovar o ataque de um jogador'], ['dano', 'Aplicar o dano num goblin'],
  ['monstro', 'Atacar com um goblin'], ['defesa', 'Decidir o ataque do goblin'], ['turno', 'Passar o turno'], ['condicao', 'Aplicar uma condição (extra)'], ['encerrar', 'Encerrar o combate'], ['tesouro', 'Entregar o tesouro']];
const mons = () => M.mons(X.mid), vivos = () => mons().filter(t => !t.caido);
const ataques = D => M.feed().filter(r => r.mid === X.mid && r.tipo === 'ataque' && !r.desfeita && (r.at || 0) >= (D.inicio || 0));
const deMon = r => r.mon === EN;
const temTesouro = () => { const s = M.sala(X.mid, SALA); return !!(s && s.tesouro); }, noBau = () => { const s = M.sala(X.mid, SALA); return !!(s && s.tesouro && s.tesouro.bau); };
function olhar(D, F){
  const f = X.feitos, faz = (k, v) => { if (v) f.add(k); };
  if (D){
    if (!X.comecou) X.comecou = D.inicio || Date.now();
    const t = (D.rodada || 1) + '|' + (D.vez || ''); if (t !== X.turno){ if (X.turno && !X.turno.endsWith('|')) f.add('turno'); X.turno = t; X.turnoAt = Date.now(); }
    const A = ataques(D);
    faz('iniciativa', true); faz('rolarpor', !F.sem.length && F.com.length > 0); faz('comecar', !!D.vez);
    faz('aprovar', A.some(r => !deMon(r))); faz('dano', A.some(r => !deMon(r) && M.aplicado(r.id))); faz('monstro', A.some(deMon)); faz('defesa', A.some(r => deMon(r) && M.aplicado(r.id)));
    faz('condicao', M.temCondicao(X.mid));
  } else if (X.comecou) f.add('encerrar');
  faz('tesouro', noBau());
}
const SEL = {passar:`[data-act="cmb-prox"]`, aplicar:['.jog-r [data-dn="aplicar"]', '.dn-painel [data-dn="aplicar"].pri', '.dn-painel [data-dn="aplicar"]', '[data-dn="abrir"]'],
  defesa:[`.dn-painel [data-dn="aplicar"].pri[data-t="${TOREN}"]`, '.dn-painel [data-dn="aplicar"].pri', '.dn-painel ~ [data-dn="errou"]', '.dn-mon-res [data-dn="errou"]', '.cmb-atq [data-dn="errou"]', '[data-dn="errou"]', '[data-dn="abrir"]']};
/* {k, tit, txt, alvo:[seletores], bt:[[ação, texto]]}: os seletores vão do mais perto do objetivo ao mais longe */
function agora(D, F){
  if (!X.pronto) return {k:'abrindo', tit:'Montando o treino…', txt:'Só um instante.', alvo:[]};
  if (!M.mestre()) return {k:'jogador', tit:'Você está vendo como jogador', txt:'É assim que os jogadores veem o combate: sem os PV dos goblins. Volte para <b>Mestre</b>, no topo, para continuar o treino.', alvo:['[data-act="ver-como"][data-v="mestre"]']};
  if (X.fim) return {k:'fim', tit:'🎉 Treino completo', txt:'Você conduziu um combate do começo ao fim. Na mesa de verdade é igual: a diferença é que os pedidos vêm dos seus jogadores.', alvo:[], bt:[['sair', 'Voltar para a minha mesa'], ['denovo', 'Treinar de novo']]};
  if (!M.naMasmorra(X.mid)) return {k:'voltar', tit:'O treino está na aba Masmorras', txt:'Pode olhar as outras abas à vontade: tudo aqui é de mentira.', alvo:[], bt:[['voltar', 'Voltar para o combate']]};
  if (!D && !X.comecou){
    if (!X.passos.has('mapa')) return {k:'mapa', tit:'Conheça a cena', txt:'<b>Toren</b> e <b>Lia</b> entraram no acampamento, e dois goblins os viram. No mapa, cada círculo é uma criatura. A borda brilhante, em qualquer lugar da tela, mostra onde tocar no próximo passo.', alvo:['.mapwrap'], bt:[['ok', 'Entendi']]};
    return {k:'iniciativa', tit:'Comece o combate', txt:'Abra a sala 2, depois a mini aba <b>Eventos</b>, e toque em <b>⚔️ Rolar iniciativa</b>. A iniciativa decide quem age primeiro. A dos goblins o QG rola sozinho.',
      alvo:[`[data-act="cmb-come"][data-i="${SALA}"]`, M.salaAberta() === SALA ? '[data-act="mini-aba"][data-k="eventos"]' : `[data-act="sel"][data-i="${SALA}"]`, '[data-act="sel"][data-i=""]']};
  }
  if (!D){
    if (temTesouro() && !noBau() && !X.passos.has('tesouro')) return {k:'tesouro', tit:'Entregue o tesouro', txt:'O combate acabou. Na sala 2, toque no botão que manda o tesouro para o <b>baú do grupo</b>: de lá, os jogadores repartem.', bt:[['pula-tesouro', 'Pular']],
      alvo:[`[data-act="tes-bau"][data-i="${SALA}"]`, M.salaAberta() === SALA ? '[data-act="mini-aba"][data-k="sala"]' : `[data-act="sel"][data-i="${SALA}"]`, '[data-act="sel"][data-i=""]']};
    X.fim = true; try { CFG.real.setItem(FEITO, 'feito'); } catch {} return agora(D, F);
  }
  if (F.sem.length){ const so = F.sem.every(x => x.charId === TOREN);
    return so ? {k:'espera-ini', tit:'Espere o jogador', txt:'Na mesa de verdade, cada jogador recebe um aviso e rola no próprio aparelho.', alvo:[]}
      : {k:'rolarpor', tit:'Role por quem falta', txt:'Toren rola sozinho. Lia se distraiu: toque em <b>Rolar por Lia</b>. Serve também para quem está sem o celular.', alvo:[`[data-act="cmb-rolar-por"][data-id="${LIA}"]`]}; }
  if (!D.vez) return {k:'comecar', tit:'Todos rolaram', txt:'A fila está em ordem, do maior número para o menor. Toque em <b>Começar a 1ª rodada</b>. Numa rodada, cada um age uma vez.', alvo:[SEL.passar]};
  const A = ataques(D), pend = A.filter(r => r.danoN > 0 && !M.aplicado(r.id)), pjs = [TOREN, LIA].map(M.ficha), pedido = M.pedidos()[0];
  if (pjs.every(c => !viva(c))) return {k:'caidos', tit:'O grupo caiu', txt:'Acontece, e aqui não custa nada. Cure alguém com o número e o <b>+</b> na fila, ou recomece. Na mesa de verdade, os goblins poderiam só roubar o grupo e fugir.', alvo:['.cmb-chip.pj [data-m="cura"]'], bt:[['denovo', 'Recomeçar o treino']]};
  if (pend.length){ const r = pend[0];
    if (deMon(r)) return {k:'defesa', tit:'O goblin acertou?', txt:'O QG compara a rolagem com a CA de cada personagem e diz quem ela acerta. Escolha o alvo e toque em <b>Aplicar</b>. Se ela não acerta ninguém, toque em <b>❌ Errou</b>. Toren está ao lado deles; em Lia, a adaga é arremessada.', alvo:SEL.defesa};
    return {k:'dano', tit:'Acertou! Aplique o dano', txt:'O ataque passou da CA do goblin. Toque em <b>🎯 Aplicar</b>: os PV dele caem na fila e no mapa. Os jogadores não veem esse número.', alvo:SEL.aplicar}; }
  if (pedido) return {k:'aprovar', tit:`${h(primeiro(pedido.nome))} quer atacar`, txt:'Os pedidos dos jogadores chegam no topo da tela, já com o alvo. Confira e toque em <b>Aprovar e rolar</b>. <b>Recusar…</b> serve para quando algo não faz sentido na cena.', alvo:[`.jog-c [data-jog="aprovar"][data-id="${pedido.id}"]`, '.jog-c [data-jog="aprovar"]']};
  if (!vivos().length) return {k:'encerrar', tit:'Os goblins caíram', txt:'Toque em <b>Encerrar combate</b>. Num combate longo, o <b>✕</b> ao lado do nome tira da fila só quem já foi derrotado.', alvo:['[data-act="cmb-fim"]']};
  const passar = (tit, txt) => ({k:'turno', tit, txt:txt + ((D.rodada || 1) > 1 && !X.feitos.has('condicao') ? ' <b>Se quiser</b>, antes experimente o botão <b>+🩹</b> da fila: ele põe uma condição, como Caído, em alguém.' : ''), alvo:[SEL.passar]});
  if (D.vez.startsWith('pj:')){ const c = M.ficha(D.vez.slice(3)), n = h(primeiro(c && c.nome));
    if (!viva(c)) return passar(`${n} está com 0 PV`, `No turno de quem caiu, o jogador rola um teste contra a morte na ficha: 10 ou mais é um sucesso, e três sucessos estabilizam. No treino, toque em <b>Próximo turno</b>.`);
    if (!X.pediu.has(X.turno) || X.agendado === 'jogada') return {k:'espera', tit:`Vez de ${n}`, txt:`${n} está escolhendo o que fazer. Na mesa, é a hora de perguntar: “O que você faz?”`, alvo:[]};
    return X.semAlvo.has(X.turno) ? passar(`${n} não alcança ninguém`, 'Toque em <b>Próximo turno</b>.') : passar(`${n} já agiu`, 'Conte em uma frase o que aconteceu, tenha acertado ou errado. Depois toque em <b>Próximo turno</b>.'); }
  const rolou = A.some(r => deMon(r) && (r.at || 0) >= X.turnoAt);
  if (!rolou) return {k:'monstro', tit:'Vez dos goblins', txt:`Aqui quem joga é você. Toque no nome <b>${PT}</b> na fila para abrir a ficha dele e, em Adaga, toque no <b>🎲</b> para rolar o ataque.`, alvo:[`[data-act="mon-atk"]`, `[data-act="cmb-mon"][data-en="${EN}"]`]};
  return passar('Os goblins já agiram', vivos().length > 1 ? 'Os dois agem na mesma vez: se quiser, role outro ataque para o segundo. Quando terminar, toque em <b>Próximo turno</b>.' : 'Toque em <b>Próximo turno</b>.');
}

/* ================= o cartão e a borda brilhante ================= */
const aVista = e => !!e && e.getClientRects().length > 0;
/* janela aberta por cima da página: a ficha do monstro (mesa-masmorras.js) ou um texto de regra (#pop) */
const janela = () => { const m = document.querySelector('.mas [data-act="pop-bg"]'); if (aVista(m)) return m; const p = document.getElementById('pop'); return p && !p.hidden && aVista(p.firstElementChild) ? p : null; };
function achar(sels){
  const p = janela(), acha = raiz => { for (const s of sels){ const e = [...raiz.querySelectorAll(s)].find(x => aVista(x) && !x.disabled); if (e) return e; } return null; };
  if (!sels.length) return null;
  if (p) return acha(p) || [...p.querySelectorAll('[data-act="pop-close"]')].find(aVista) || null;
  return acha(document);
}
/* celular (mesa-celular.js): se o lugar do toque está numa folha fechada, a borda vai para o botão que abre a folha */
const CEL_DE = {iniciativa:'sala', tesouro:'sala', rolarpor:'combate', comecar:'combate', dano:'combate', monstro:'combate', defesa:'combate', turno:'combate', encerrar:'combate', caidos:'combate'};
const celAlvo = P => CEL_DE[P.k] ? [`.cel-bts [data-cel="${CEL_DE[P.k]}"][aria-expanded="false"]`] : [];
function brilhar(sels){
  const e = achar(sels), v = document.querySelector('.tr-alvo'); if (v === e) return e;
  if (v) v.classList.remove('tr-alvo'); if (e) e.classList.add('tr-alvo'); return e;
}
function mostrar(){
  const e = document.querySelector('.tr-alvo'); if (!e) return;
  e.scrollIntoView({block:'center'}); /* no celular o mapa fica preso no topo e o cartão embaixo: centraliza no que sobra */
  const c = document.querySelector('.tr-cartao'), mp = document.querySelector('.mapwrap'), preso = mp && !mp.contains(e) && getComputedStyle(mp).position === 'sticky';
  if (!janela() && c && preso){ const topo = Math.max(0, mp.getBoundingClientRect().bottom), r = e.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - (topo + c.getBoundingClientRect().top) / 2); }
}
function cartao(P, alvo){
  const n = TAREFAS.filter(([k]) => X.feitos.has(k)).length;
  if (X.rec) return `<button type="button" class="btn pri tr-abre" data-tr="recolher">🧭 ${P.tit}</button>`;
  return `<div class="row between tr-cab"><b>🧭 ${P.tit}</b><button type="button" class="btn sm" data-tr="recolher" aria-label="Recolher o cartão do treino">–</button></div>
    <p role="status">${P.txt}${alvo && alvo.dataset.act === 'pop-close' && P.k !== 'mapa' ? ' <b>Antes, feche a janela aberta.</b>' : ''}</p>
    <div class="row tr-bts">${(P.bt || []).map(([a, t], i) => `<button type="button" class="btn sm${i ? '' : ' pri'}" data-tr="${a}">${t}</button>`).join('')}${alvo && P.k !== 'mapa' ? '<button type="button" class="btn sm" data-tr="mostrar">Mostrar onde</button>' : ''}
      <button type="button" class="btn sm" data-tr="lista" aria-expanded="${X.lista}">${n} de ${TAREFAS.length} feitos</button>${P.k === 'fim' ? '' : '<button type="button" class="btn sm" data-tr="sair">Sair do treino</button>'}</div>
    ${X.lista ? `<ul class="tr-lista">${TAREFAS.map(([k, t]) => `<li class="${X.feitos.has(k) ? 'ok' : ''}">${X.feitos.has(k) ? '✓' : '○'} ${t}</li>`).join('')}</ul>` : ''}`;
}
function tique(){
  if (!CFG.on) return;
  try {
    const D = X.pronto ? doc() : null, F = D ? M.fila(X.mid) : {com:[], sem:[]};
    if (X.pronto) olhar(D, F);
    if (D && M.mestre()) jogadores(D, F);
    const P = agora(D, F), alvo = brilhar([...(P.alvo || []), ...celAlvo(P)]), html = cartao(P, alvo);
    let el = document.getElementById('treino'); if (!el){ el = document.createElement('section'); el.id = 'treino'; el.setAttribute('aria-label', 'Guia do combate de treino'); document.body.appendChild(el); }
    el.className = 'tr-cartao' + (X.rec ? ' rec' : ''); X.k = P.k;
    if (html !== X.html){ const a = document.activeElement, k = a && el.contains(a) ? a.dataset.tr : ''; el.innerHTML = html; X.html = html; if (k){ const b = el.querySelector(`[data-tr="${k}"]`); if (b) b.focus(); } }
  } catch (e){ if (!X.erro){ X.erro = true; M.falhou('cartão do treino', e); } }
}

document.addEventListener('click', e => {
  if (caixa && e.target === caixa){ fechar(); return; }
  const t = e.target.closest && e.target.closest('[data-tr]'); if (!t){ if (CFG.on) setTimeout(tique, 60); return; }
  const a = t.dataset.tr;
  if (a === 'abrir') perguntar(); else if (a === 'nao') fechar(); else if (a === 'ir'){ t.disabled = true; ir(); }
  else if (a === 'sair') location.reload(); /* a marca já foi usada: recarregar abre a mesa de verdade */
  else if (a === 'denovo') denovo();
  else if (a === 'ok') X.passos.add('mapa'); else if (a === 'pula-tesouro') X.passos.add('tesouro');
  else if (a === 'recolher') X.rec = !X.rec; else if (a === 'lista') X.lista = !X.lista;
  else if (a === 'mostrar') mostrar(); else if (a === 'voltar') M.abrir(X.mid);
  if (CFG.on) tique();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && caixa) fechar(); });
/* recomeçar: a marca vai para o sessionStorage de verdade (o da página está trocado) */
function denovo(){ let ok = false; try { CFG.sessao.setItem(MARCA, String(Date.now())); ok = !!CFG.sessao.getItem(MARCA); } catch {} if (ok) location.reload(); else M.toast('Não deu para recomeçar. Saia e abra o treino de novo.'); }

(function(){ const c = document.createElement('style'); c.textContent = `
.tr-fundo{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.65)}
.tr-caixa{max-width:520px;max-height:90vh;overflow:auto;margin:0}.tr-caixa ul{padding-left:20px}.tr-caixa li{margin:6px 0}.tr-caixa .btn{min-height:44px}
.tr-cartao{position:fixed;left:16px;bottom:16px;z-index:29;box-sizing:border-box;width:min(400px,calc(100vw - 32px));max-height:60vh;overflow:auto;padding:12px 14px;background:var(--panel2);border:1px solid var(--gold);border-radius:var(--r);box-shadow:0 10px 34px rgba(0,0,0,.65)}
.tr-cartao.rec{width:auto;padding:0;border:0;background:none;box-shadow:none}.tr-cab{gap:8px;flex-wrap:nowrap}.tr-cab b{color:var(--gold2);font-size:15px}.tr-cartao p{margin:6px 0 10px}.tr-bts{gap:6px;flex-wrap:wrap}
.tr-lista{list-style:none;margin:10px 0 0;padding:8px 0 0;border-top:1px solid var(--line);font-size:13px;color:var(--muted)}.tr-lista .ok{color:var(--green)}
.tr-alvo{outline:3px solid var(--gold2)!important;outline-offset:3px;border-radius:6px;animation:tr-pisca 1.2s ease-in-out infinite alternate}
@keyframes tr-pisca{from{outline-color:var(--gold2)}to{outline-color:rgba(240,205,122,.25)}}
@media (prefers-reduced-motion:reduce){.tr-alvo{animation:none}}
body:has(#treino) .rodape{padding-bottom:240px}
@media (max-width:720px){body:has(#treino) .dr-fab{display:none}.tr-cartao{left:8px;right:8px;width:auto;bottom:calc(66px + env(safe-area-inset-bottom,0px));max-height:34vh;padding:10px 12px}.tr-cartao.rec{right:auto}.tr-cartao .btn{min-height:40px}}`;
  document.head.appendChild(c); })();

return {on:CFG.on, botao, perguntar, comecar, tarefas:TAREFAS, teste:{X, CFG, tique, agora:() => X.k}};
};
