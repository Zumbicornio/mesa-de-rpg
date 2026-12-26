/* ================= ITENS MÁGICOS DA LISTA: CARGAS, POÇÕES E LUAR =================
   Carregado antes do script principal; o mesa.html chama window.MESA_ITUSO(M) e guarda em ITUSO.
   Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html): tudo fica dentro da função.

   Cargas  itens da lista com cargas ganham o contador (as bolinhas dos "usos" do Homebrew: magico.usos = total,
           estado itemUsos[chave] = gastas). No descanso longo cada item recupera o que a regra manda (rec):
           dados ('1d6+1'), 'todos' ou '' (não recupera: Colar de Bolas de Fogo, Anel de Três Desejos).
           Varinha com cinzas: gastar a última carga rola 1d20; com 1 ela vira cinzas (o QG avisa, o mestre tira da ficha).
           acao = o "⚡ Usar" do mesmo jeito que os itens do Homebrew (itemAcao no mesa.html; na sessão, pedido com alvo):
             res   rola o dano e o mestre aplica na área (CD do próprio item);  auto  acerta sempre, dardos repartidos.
           Cada carga a mais sobe um círculo: res soma sobe ('1d6') no dano, auto soma sobeN dardos.
   Poções  botão "🧪 Beber" (Ação Bônus na vez do personagem): a poção sai do inventário sem aprovação (mudança 'beber',
           como adicionar item), cura rola e soma no PV, Heroísmo dá 10 PV temporários; as outras só registram o efeito.
   Luar    Espada Tocada pela Lua: entra nos ataques (ITEM_EF no mesa.html) e, desembainhada, ilumina 4,5 m + 4,5 m no mapa.
           Guardar e desembainhar fica no estado (luarGuardada); não gasta ação. */
window.MESA_ITUSO = function(M){
'use strict';
const h = M.h;
const CARGAS = {
  'varinha de misseis magicos':{n:7, rec:'1d6+1', cinzas:1, acao:{tipo:'auto', rot:'Mísseis Mágicos', dano:'1d4+1', dt:'energia', n:3, sobeN:1, circ:1, alc:36}},
  'varinha de bolas de fogo':{n:7, rec:'1d6+1', cinzas:1, acao:{tipo:'res', rot:'Bola de Fogo', ab:'DES', cd:15, dano:'8d6', dt:'fogo', metade:true, sobe:'1d6', circ:3, alc:45, forma:{f:'esfera', t:6}}},
  'varinha de relampagos':{n:7, rec:'1d6+1', cinzas:1, acao:{tipo:'res', rot:'Relâmpago', ab:'DES', cd:15, dano:'8d6', dt:'elétrico', metade:true, sobe:'1d6', circ:3, alc:30, forma:{f:'linha', t:30, l:1.5, pessoal:true}}},
  'varinha da polimorfia':{n:7, rec:'1d6+1', cinzas:1},
  'cajado do poder':{n:20, rec:'2d8+4'},
  'cajado dos magos':{n:50, rec:'4d6+2'},
  'manto de invisibilidade':{n:3, rec:'1d3'},
  'anel de evasao':{n:3, rec:'1d3'},
  'anel de tres desejos':{n:3, rec:''},
  'perola do poder':{n:1, rec:'todos'},
  'colar de bolas de fogo':{n:'1d6+3', rec:'', unidade:'conta', acao:{tipo:'res', rot:'Conta de Bola de Fogo', ab:'DES', cd:15, dano:'8d6', dt:'fogo', metade:true, sobe:'1d6', circ:3, alc:18, forma:{f:'esfera', t:6}}},
  /* itens acrescentados em 26/12 (dados-itens.js): só o contador e a recarga */
  'varinha da prisao':{n:7, rec:'1d6+1', cinzas:1},
  'varinha da deteccao de inimigos':{n:7, rec:'1d6+1', cinzas:1},
  'varinha do medo':{n:7, rec:'1d6+1', cinzas:1},
  'varinha da deteccao de magia':{n:3, rec:'1d3'},
  'varinha da paralisia':{n:7, rec:'1d6+1', cinzas:1},
  'varinha dos segredos':{n:3, rec:'1d3'},
  'varinha de teia':{n:7, rec:'1d6+1', cinzas:1},
  'varinha das maravilhas':{n:7, rec:'1d6+1', cinzas:1},
  'cajado do encanto':{n:10, rec:'1d8+2'},
  'cajado do fogo':{n:10, rec:'1d6+4'},
  'cajado do gelo':{n:10, rec:'1d6+4'},
  'cajado da cura':{n:10, rec:'1d6+4'},
  'cajado do golpe':{n:10, rec:'1d6+4'},
  'cajado dos insetos':{n:10, rec:'1d6+4'},
  'cajado dos bosques':{n:6, rec:'1d6'},
  'cajado do definhar':{n:3, rec:'1d3'},
  'bastao da ressurreicao':{n:5, rec:'1'},
  'cubo de energia':{n:10, rec:'1d6'},
  'portal cubico':{n:3, rec:'1d3'},
  'gema do brilho':{n:50, rec:''},
  'gema da visao':{n:3, rec:'1d3'},
  'medalhao dos pensamentos':{n:5, rec:'1d4'},
  'olhos do encanto':{n:3, rec:'todos'},
  'botas aladas':{n:4, rec:'1d4'},
  'elmo do teleporte':{n:3, rec:'1d3'},
  'flauta assombrosa':{n:3, rec:'1d3'},
  'flauta dos esgotos':{n:3, rec:'1d3'},
  'anel da influencia animal':{n:3, rec:'1d3'},
  'anel das estrelas cadentes':{n:6, rec:'1d6'},
  'anel do carneiro':{n:3, rec:'1d3'},
  'tunica das cores cintilantes':{n:3, rec:'1d3'},
  'maca do terror':{n:3, rec:'1d3'},
  'tridente do comando dos peixes':{n:3, rec:'1d3'},
  'martelo dos raios':{n:5, rec:'1d4+1'},
  'ladra das nove vidas':{n:'1d8+1', rec:''},
  'sino da abertura':{n:10, rec:''},
  'escaravelho da protecao':{n:12, rec:''},
  'talisma do bem puro':{n:7, rec:''},
  'talisma do mal supremo':{n:6, rec:''},
  /* só do livro do mestre de 2024 (dados-itens.js, 26/12) */
  'chapeu dos bichinhos':{n:3, rec:'todos'},
  'bolsa de temperos':{n:10, rec:'1d6+4'},
  'trompa do alarme silencioso':{n:4, rec:'1d4'},
  'instrumento da escrita':{n:3, rec:'todos'},
  'moeda dos rivais':{n:1, rec:'todos'},
  'cajado do canto dos passaros':{n:10, rec:'1d6+4'},
  'cajado das flores':{n:10, rec:'1d6+4'},
  'varinha da regencia':{n:3, rec:'todos', cinzas:1},
  'varinha da pirotecnia':{n:7, rec:'1d6+1', cinzas:1},
  'olho da bruxa':{n:3, rec:'todos'},
  'tabua dos espiritos':{n:3, rec:'1'}
};
['armadura', 'arma', 'cajado'].forEach(t => ['até 1º círculo', '2º ou 3º círculo', '4º ou 5º círculo', '6º a 8º círculo'].forEach(v => { CARGAS[M.normItem(t + ' com magia (' + v + ')')] = {n:6, rec:'1d6'}; }));
const POCOES = {
  'pocao de cura':{cura:'2d4+2'},
  'pocao de cura maior':{cura:'4d4+4'},
  'pocao de cura superior':{cura:'8d4+8'},
  'pocao de cura suprema':{cura:'10d4+20'},
  'pocao de heroismo':{temp:10, txt:'10 PV temporários e o efeito de Bênção por 1 hora (o mestre marca o efeito)'},
  'pocao de escalada':{txt:'deslocamento de escalada igual ao deslocamento e Vantagem em Força (Atletismo) para escalar, por 1 hora'},
  'pocao de respirar na agua':{txt:'respira debaixo da água por 24 horas'},
  'pocao de forca de gigante da colina':{txt:'Força 21 por 1 hora'},
  'pocao de forca de gigante de pedra':{txt:'Força 23 por 1 hora'},
  'pocao de forca de gigante das nuvens':{txt:'Força 27 por 1 hora'},
  'pocao de forca de gigante da tempestade':{txt:'Força 29 por 1 hora'},
  'pocao de resistencia':{txt:'Resistência a um tipo de dano por 1 hora'},
  'pocao de invisibilidade':{txt:'Invisível por 1 hora; acaba ao atacar, causar dano ou conjurar'},
  'pocao de velocidade':{txt:'efeito de Velocidade por 1 minuto, sem precisar de concentração'},
  'pocao de voo':{txt:'deslocamento de voo igual ao deslocamento por 1 hora'},
  'oleo escorregadio':{txt:'passou o óleo: efeito de Movimentação Livre por 8 horas (ou derramou para fazer Área Escorregadia)', verbo:'usou'},
  /* poções acrescentadas em 26/12 (dados-itens.js) */
  'pocao de forca de gigante do gelo':{txt:'Força 23 por 1 hora'},
  'pocao de forca de gigante de fogo':{txt:'Força 25 por 1 hora'},
  'pocao de amizade animal':{txt:'conjura Amizade Animal (3º círculo, CD 13)'},
  'pocao da clarividencia':{txt:'efeito de Clarividência, sem concentração'},
  'pocao da diminuicao':{txt:'efeito "reduzir" de Aumentar/Reduzir por 1d4 horas, sem concentração'},
  'pocao da forma gasosa':{txt:'efeito de Forma Gasosa por 1 hora, sem concentração'},
  'pocao do crescimento':{txt:'efeito "aumentar" de Aumentar/Reduzir por 10 minutos, sem concentração'},
  'pocao da invulnerabilidade':{txt:'Resistência a todo dano por 1 minuto'},
  'pocao da longevidade':{txt:'rejuvenesce 1d6 + 6 anos (o mestre confere a chance de envelhecer)'},
  'pocao da leitura mental':{txt:'efeito de Detectar Pensamentos (CD 13) por 10 minutos, sem concentração'},
  'pocao de veneno':{txt:'era veneno: 4d6 de dano de Veneno e Constituição CD 13 ou Envenenado (o mestre aplica)'},
  'pocao da vitalidade':{txt:'sem Exaustão nem Envenenado; por 24 horas, dados de vida curam o máximo'},
  'elixir da saude':{txt:'curou as doenças mágicas e acabou com Cego, Surdo, Paralisado e Envenenado'},
  'filtro do amor':{txt:'fica Enfeitiçado pela primeira criatura que vir nos próximos 10 minutos, por 1 hora'},
  'oleo da etereidade':{txt:'passou o óleo (10 minutos): efeito de Etereidade por 1 hora', verbo:'usou'},
  'oleo do afiamento':{txt:'passou o óleo numa arma ou em 20 munições: viram +3 por 1 hora', verbo:'usou'},
  'pocao de sopro de fogo':{txt:'por 1 hora, Ação Bônus: sopro de fogo a até 9 m (Destreza CD 13, 4d6 de Fogo), até três vezes'},
  'pocao da compreensao':{txt:'efeito de Compreender Idiomas por 1 hora'},
  'pocao do pugilista':{txt:'por 10 minutos, cada Ataque Desarmado que acertar causa +1d6 de dano de Energia'},
  'pocao de invisibilidade maior':{txt:'Invisível por 1 hora, mesmo que ataque ou conjure'}
};
const LUAR = {b:3, f:3}; /* 4,5 m + 4,5 m, em quadrados de 1,5 m */

const ef = i => i ? CARGAS[M.normItem(i.nome)] || null : null;
const pocaoDe = i => i ? POCOES[M.normItem(i.nome)] || null : null;
const media = f => { const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(String(f)); return m ? Math.floor(+m[1]*(+m[2]+1)/2 + (+m[3]||0)) : +f||0; };
/* total de cargas (ou usos por dia) do item: o gravado no item; itens antigos sem o número usam o da regra */
function total(i){ const m = i && i.magico; if (m && +m.usos) return +m.usos; const C = ef(i); return C ? (typeof C.n === 'number' ? C.n : media(C.n)) : 0; }
/* cargas ao pôr o item na ficha (o Colar rola as contas uma vez só: o número fica no pedido, p.cargasN) */
function cargasIni(nome, p){
  const C = CARGAS[M.normItem(nome)]; if (!C) return 0;
  if (typeof C.n === 'number') return C.n;
  if (!(+p.cargasN > 0)){ const F = M.rollFormula(C.n); p.cargasN = F ? F.total : media(C.n); }
  return +p.cargasN;
}
/* a ação do item gastando n cargas: cada carga a mais sobe um círculo */
function acaoCom(ac, n){
  const x = Math.max(0, (Math.floor(+n) || 1) - 1); if (!x) return {...ac};
  const o = {...ac, rot:ac.rot + (ac.circ ? ' (' + (ac.circ + x) + 'º círculo)' : '')};
  if (ac.sobe){ const b = /^(\d+)d(\d+)$/.exec(ac.dano), s = /^(\d+)d(\d+)$/.exec(ac.sobe);
    o.dano = b && s && b[2] === s[2] ? (+b[1] + x*+s[1]) + 'd' + b[2] : ac.dano + '+' + (x*+(s ? s[1] : 1)) + 'd' + (s ? s[2] : 6); }
  if (ac.sobeN) o.n = (ac.n || 1) + ac.sobeN*x;
  return o;
}
const unidade = (i, n) => { const C = ef(i), u = C && C.unidade || 'carga'; return n === 1 ? u : u + 's'; };
const temCargas = i => !!ef(i);

/* descanso longo: quanto cada item recupera. {chave: n | 'todos' | null (não recupera)}; itens sem regra (Homebrew) voltam todos */
function recarga(c, gastas){
  const out = {}, txt = [];
  (c.inventario || []).forEach(i => { if (!i.magico) return; const k = M.ammoKey(i), C = ef(i); if (!C) return;
    const g = +gastas[k] || 0;
    if (C.rec === 'todos'){ out[k] = 'todos'; return; }
    if (!C.rec){ out[k] = null; return; }
    if (!g){ out[k] = 0; return; }
    const F = M.rollFormula(C.rec), n = F ? F.total : media(C.rec); out[k] = n;
    txt.push(`${i.nome} recuperou ${Math.min(g, n)} ${unidade(i, Math.min(g, n))} (${C.rec}: ${n})`); });
  return {out, txt};
}
/* depois de gastar: varinha que ficou sem cargas rola 1d20 (com 1, vira cinzas) */
function cinzas(c, it, sobra){
  const C = ef(it); if (!C || !C.cinzas || sobra > 0) return;
  const F = M.rollFormula('1d20'), v = F ? F.total : 20;
  M.registrar({charId:c.id, nome:c.nome, rot:it.nome + ': última carga', tipo:'recurso', formula:'1d20', dados:F ? F.dados : [v], mod:0, total:v, at:Date.now(),
    texto:v === 1 ? `🔥 tirou 1: ${it.nome} virou cinzas (o mestre tira da ficha)` : `a varinha aguentou (tirou ${v}); recupera cargas ao amanhecer`});
  if (v === 1) M.toast(`💨 ${it.nome} virou cinzas: gastou a última carga e tirou 1 no d20.`);
}

/* ---------- poções ---------- */
async function beber(c, nome){
  if (!c || !M.isMine(c)) return false;
  const it = (c.inventario || []).find(i => i.nome === nome), P = pocaoDe(it); if (!P || !(it.qtd > 0)) return false;
  const x = M.incapaz(c.id); if (x){ M.toast('Não dá para agir: está ' + x + '.'); return false; }
  const b = M.bonus(c); if (b && !b.ok){ M.toast('Ação bônus já usada neste turno: a poção fica para o próximo.'); return false; }
  if (!(await M.enviarMudanca(c, 'beber', {nome}))) return false;
  if (b && b.ch) await M.mudar(c, e => M.marcaBonus(e, b.ch, (P.verbo || 'bebeu') + ' ' + nome));
  const verbo = P.verbo || 'bebeu', base = {charId:c.id, nome:c.nome, rot:nome, at:Date.now()};
  if (P.cura){
    const F = M.rollFormula(P.cura), n = F ? F.total : media(P.cura), sem = M.semCura(c);
    M.registrar({...base, tipo:'recurso', formula:P.cura, dados:F ? F.dados : [], mod:F ? F.mod : 0, total:n, texto:sem ? `bebeu, mas está com Sem cura: não recupera PV` : `bebeu e recuperou ${n} PV`});
    if (!sem) await M.aplicarPv(c, 'cura', n); else M.toast(c.nome + ' está com Sem cura: a poção não recupera PV.');
  } else {
    M.registrar({...base, tipo:'recurso', texto:`${verbo} ${nome}: ${P.txt}`});
    if (P.temp) await M.aplicarPv(c, 'temp', P.temp);
  }
  M.render(); return true;
}
function botaoBeber(c, i){
  const P = pocaoDe(i); if (!P || !M.isMine(c)) return '';
  const b = M.bonus(c), nao = b && !b.ok, v = P.verbo === 'usou' ? 'Usar' : 'Beber';
  const t = nao ? 'Ação bônus já usada neste turno' : `Ação Bônus. ${P.cura ? 'Rola ' + P.cura + ' e soma no PV' : P.txt}; gasta 1`;
  return ` <button type="button" class="btn sm pri" data-act="it-beber" data-id="${h(c.id)}" data-n="${h(i.nome)}" title="${h(t)}"${nao ? ' disabled' : ''}>🧪 ${v}${P.cura ? ' (' + P.cura + ')' : ''}</button>`;
}

/* ---------- Espada Tocada pela Lua ---------- */
const luarArma = c => (c && c.armas || []).find(w => w.item && M.ehLuar(w.item) && (c.inventario || []).some(i => i.nome === w.item)) || null;
const guardada = c => !!M.bruto(c).luarGuardada;
const luz = c => luarArma(c) && !guardada(c) && !M.caido(c) ? LUAR : null;
function botaoLuar(c, a){
  const w = luarArma(c); if (!w || w.id !== a.id || !M.isMine(c)) return '';
  const g = guardada(c);
  return `<button type="button" class="btn sm" data-act="it-luar" data-id="${h(c.id)}" title="${g ? 'Desembainhada no escuro, a lâmina emite luz plena em 4,5 m e penumbra por mais 4,5 m' : 'Guardar a espada apaga a luz'}">🌙 ${g ? 'Desembainhar' : 'Guardar'}</button>`;
}
async function luar(c){
  if (!c || !M.isMine(c) || !luarArma(c)) return;
  const g = guardada(c);
  await M.mudar(c, e => { e.luarGuardada = !g; });
  M.toast(g ? '🌙 Espada desembainhada: luz de 4,5 m (e mais 4,5 m de penumbra) no escuro.' : '🌙 Espada guardada: sem luz.'); M.render();
}

document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-act^="it-"]'); if (!t || t.disabled) return;
  const c = M.chars().find(x => x.id === t.dataset.id); if (!c) return;
  if (t.dataset.act === 'it-beber') beber(c, t.dataset.n);
  else if (t.dataset.act === 'it-luar') luar(c);
});
/* quantas cargas gastar no "⚡ Usar" (cada uma a mais sobe um círculo) */
const escolha = {};
document.addEventListener('change', ev => { const k = ev.target && ev.target.dataset && ev.target.dataset.itcargas; if (k) escolha[k] = Math.max(1, Math.floor(+ev.target.value) || 1); });
function seletor(i, left){
  const C = ef(i), k = M.ammoKey(i); if (!C || !C.acao || !(C.acao.sobe || C.acao.sobeN) || left < 2) return '';
  const v = Math.min(left, escolha[k] || 1);
  return ` <select class="btn sm" data-itcargas="${h(k)}" aria-label="Quantas ${unidade(i, 2)} gastar">${Array.from({length:left}, (_, j) => `<option value="${j+1}"${j+1 === v ? ' selected' : ''}>${j+1} ${unidade(i, j+1)}${j && C.acao.circ ? ' · ' + (C.acao.circ + j) + 'º' : ''}</option>`).join('')}</select>`;
}
const cargasEscolhidas = (i, left) => Math.min(Math.max(1, left), escolha[M.ammoKey(i)] || 1);

return {CARGAS, POCOES, LUAR, ef, pocaoDe, total, cargasIni, acaoCom, unidade, temCargas, recarga, cinzas, beber, botaoBeber, luz, botaoLuar, luar, luarArma, seletor, cargasEscolhidas};
};
