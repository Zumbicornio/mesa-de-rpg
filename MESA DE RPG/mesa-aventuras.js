/* Mesa de RPG — aba Aventuras (gerador de aventuras; só mestres). Carregado antes do script principal (separado para a página caber na revisão de compartilhamento).
   Aqui só fica a função; o mesa.html a chama no mesmo lugar de antes: const AV = window.MESA_AV(MESA_API, MAS.av); */
/* ============ AVENTURAS (gerador de aventuras; só mestres) ============
   Veio da pasta GERADOR DE AVENTURAS. Usa a lista de monstros e o gerador de masmorras da Mesa (MAS.av). */
window.MESA_AV = function(M, X){
const {BUD, CRXP, MON} = X.dados;
const foraSorteio = X.dados.foraSorteio || (() => false);
/* ================= utilidades ================= */
const $ = s => document.querySelector(s);
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* texto vindo do Claude: escapa, marca [Inventado] e mantém quebras de linha */
const tx = s => h(s).replace(/\[\s*inventad[oa]\s*\]/gi, '<span class="chip inv" title="Não vem da história original">Inventado</span>').replace(/\n/g, '<br>');
const arr = x => Array.isArray(x) ? x : [];
const str = x => (x === null || x === undefined) ? '' : (typeof x === 'object' ? JSON.stringify(x) : String(x));
const int = (x, d) => { const n = parseInt(x, 10); return Number.isFinite(n) ? n : d; };
const fmt = n => Number(n || 0).toLocaleString('pt-BR');
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DIFN = ['Baixa', 'Moderada', 'Alta', 'Acima de Alta'];
const difIdx = s => { s = norm(s); return s.startsWith('baix') ? 0 : s.startsWith('mod') ? 1 : s.startsWith('alt') ? 2 : -1; };
const orc = (nivel, jog) => BUD[clamp(int(nivel, 1), 1, 20)].map(v => v * jog);
const MON_IDX = {}; /* refeito quando chegam monstros homebrew (reindexar) */
function reindexar(){ Object.keys(MON_IDX).forEach(k => delete MON_IDX[k]); MON.forEach(m => { MON_IDX[norm(m.en)] = m; MON_IDX[norm(m.pt)] = m; }); }
reindexar();
const crXp = cr => CRXP[String(cr ?? '').trim().replace(/^nd\s*/i, '')] ?? null;
/* recompensas do capítulo (conferência de 26/12): as raridades da faixa do nível, as mesmas do tesouro das masmorras, e os nomes que o QG conhece
   (com lembrete na ficha). Sem a lista (versão antiga das masmorras), o pedido antigo */
const ouLista = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' ou ' + L[L.length - 1] : L.join('');
function recompensasTxt(nivel){
  const R = X.recompensas ? X.recompensas(nivel) : null;
  if (!R || !R.rar.length) return '- Recompensas: itens mágicos da 5ª edição (regras de 2024) adequados ao nível, mais ouro.';
  return `- Recompensas: 1 a 3 itens mágicos ${ouLista(R.rar)} (o que a faixa do nível ${nivel} costuma dar pelas regras de 2024; nada mais raro), mais ouro. Use de preferência nomes desta lista, escritos exatamente assim: ${R.nomes.join(', ')}${R.mais.length ? `; ou uma arma ou armadura ${ouLista(R.mais.map(n => '+' + n))} (ex.: "Espada Longa +${R.mais[0]}")` : ''}.`;
}
/* monstros do Homebrew: o gerador reconhece pelo nome (completo, sem artigo ou só a parte antes da vírgula) e usa a ficha do mestre */
const semArt = s => s.replace(/^(o|a|os|as|the)\s+/, '');
const nomesHb = m => [...new Set([m.pt, m.en, m.pt.split(',')[0], m.en.split(',')[0]].map(x => semArt(norm(x))).filter(x => x.length >= 4))];
const hbMons = () => MON.filter(m => m.hb);
const hbDe = nome => { const n = semArt(norm(nome)), n1 = semArt(norm(String(nome).split(',')[0])); return hbMons().find(m => { const ns = nomesHb(m); return ns.includes(n) || ns.includes(n1); }) || null; };
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hbCitados = texto => { const t = norm(texto); return hbMons().filter(m => nomesHb(m).some(n => new RegExp('(^|[^a-z0-9])' + escRe(n) + '([^a-z0-9]|$)').test(t))); };
const linhaNome = l => { const k = String(l).trim().match(/^([^.]{1,70})\.\s+([\s\S]+)$/); return k ? {nome:k[1].trim(), texto:k[2].trim()} : {nome:'', texto:String(l).trim()}; };
function hbResumo(m){
  const f = X.hbFicha(m.en) || {}, ls = arr(f.linhas).map(str);
  const lore = ls.map(linhaNome).find(x => /^(lore|descri|hist)/i.test(norm(x.nome)));
  const habs = ls.filter(l => !/^—/.test(l.trim())).map(l => linhaNome(l).nome).filter(n => n && !/^(\d|lore|descri|hist|chefe)/i.test(norm(n))).slice(0, 8);
  return `- ${m.pt} · ND ${m.cr} · ${fmt(m.xp)} XP${f.tipo ? ' · ' + f.tipo : ''}${m.soChefe ? ' · só como chefe' : ''}${lore ? '. Quem é: ' + lore.texto.slice(0, 600).replace(/[.\s]+$/, '') : ''}${habs.length ? '. Habilidades: ' + habs.join(', ') : ''}`;
}
/* ficha do Homebrew no formato das fichas da aventura */
function fichaHb(a){
  const f = X.hbFicha(a.hb); if (!f) return null;
  const info = {}; arr(f.info).forEach(x => { if (Array.isArray(x)) info[norm(x[0])] = str(x[1]); });
  const at = Array.isArray(f.atr) && f.atr.length === 6 ? f.atr : [10,10,10,10,10,10];
  const secs = {tracos:[], acoes:[], acoes_bonus:[], reacoes:[], lendarias:[]}; let cur = 'tracos';
  arr(f.linhas).map(str).forEach(l => {
    const t = l.trim(); if (!t) return;
    const sec = t.match(/^—\s*(.+?)\s*—$/);
    if (sec){ const k = norm(sec[1]); cur = k.startsWith('acoes lend') ? 'lendarias' : k.startsWith('acoes bonus') || k.startsWith('acao bonus') ? 'acoes_bonus' : k.startsWith('aco') || k.startsWith('acao') ? 'acoes' : k.startsWith('reac') ? 'reacoes' : 'tracos'; return; }
    secs[cur].push(linhaNome(t));
  });
  const vul = info['vulnerabilidades'];
  return {nome:a.nome, tipo:str(f.tipo), nd:a.nd, ca:str(f.ca), pv:str(f.pv), deslocamento:str(f.desl),
    atributos:Object.fromEntries(['FOR','DES','CON','INT','SAB','CAR'].map((k, i) => [k, int(at[i], 10)])),
    salvaguardas:info['salvaguardas'] || '', pericias:info['pericias'] || '', resistencias:[info['resistencias'], vul ? 'Vulnerabilidades: ' + vul : ''].filter(Boolean).join('; '),
    imunidades:info['imunidades'] || '', sentidos:info['sentidos'] || '', idiomas:info['idiomas'] || '', ...secs, hb:true};
}
/* antagonista com nome de monstro do Homebrew: usa o ND dele */
const marcarHb = P => { arr(P && P.antagonistas).forEach(a => { const m = hbDe(a.nome); if (m){ a.hb = m.en; a.nd = m.cr; } else delete a.hb; }); };
const FIDEL = {fiel:'fiel: siga a trama e a ordem dos acontecimentos da história', adaptada:'adaptada: mantenha o essencial da trama e ajuste o resto ao grupo', livre:'livre: use só a premissa, os locais e os personagens como inspiração'};
const PAPEIS = ['PNJs contratantes', 'Aliados do grupo', 'Antagonistas', 'Ausentes (só citados)', 'Misturado: alguns aliados, alguns antagonistas'];
const TIERS = {complex:'Mais completa (mais lenta)', default:'Mais rápida'};

/* ================= estado ================= */
const S = {
  tela:'lista', atual:null, lista:{}, caps:{}, carregou:false, avisoDb:'',
  db:null, sample:null, dl:null, semIa:false, semDb:false, iaNegada:false,
  ger:null, excluir:false, msg:'', mz:null, mzForm:{}, abrirArm:null, dbRaw:null, avt:{},
  form:{historia:'', jogadores:4, nivel:3, sessoes:4, fidelidade:'adaptada', papel:PAPEIS[0], obs:'', tier:'complex'}
};
try { const f = JSON.parse(localStorage.getItem('aventuras-form') || 'null'); if (f) Object.assign(S.form, f); } catch {}
const guardarForm = () => { try { localStorage.setItem('aventuras-form', JSON.stringify(S.form)); } catch {} };
const capsDe = id => (id === EXEMPLO.id ? EXEMPLO.caps : S.caps[id]) || {};
const aventura = id => id === EXEMPLO.id ? EXEMPLO : S.lista[id];

/* ================= conferência de XP ================= */
function fichaDe(fichas, nome){ const n = norm(nome); return arr(fichas).find(f => norm(f.nome) === n) || arr(fichas).find(f => n && (norm(f.nome).startsWith(n) || n.startsWith(norm(f.nome)))); }
function avaliar(c, nivel, jog, fichas){
  const linhas = arr(c.inimigos).map(i => {
    const q = Math.max(1, int(i.qtd, 1)), nome = str(i.nome).trim(), f = fichaDe(fichas, nome);
    if (f){ const xp = crXp(f.nd); return {nome:f.nome, det:'ND '+f.nd+' · ficha nos apêndices', q, xp:xp||0, ok:xp!==null}; }
    const m = MON_IDX[norm(nome)];
    if (m) return {nome:m.pt, en:m.en, det:'ND '+m.cr, q, xp:m.xp, ok:true};
    return {nome, det:'não está na lista de monstros', q, xp:0, ok:false};
  });
  const total = linhas.reduce((t, l) => t + l.xp*l.q, 0), B = orc(nivel, jog);
  const cls = total <= B[0] ? 0 : total <= B[1] ? 1 : total <= B[2] ? 2 : 3, dec = difIdx(c.dificuldade);
  const achou = linhas.every(l => l.ok);
  return {linhas, total, B, cls, dec, achou, ok: achou && cls === dec};
}

/* ================= normalização das respostas ================= */
function normPlano(r, p){
  r = (r && typeof r === 'object' && !Array.isArray(r)) ? r : {};
  const caps = arr(r.capitulos).slice(0, p.sessoes);
  let nv = p.nivel;
  const capitulos = Array.from({length:p.sessoes}, (_, i) => { const c = caps[i] || {};
    nv = clamp(int(c.nivel, nv), nv, 20); const x = {n:i+1, titulo:str(c.titulo)||'Capítulo '+(i+1), nivel:i===0?p.nivel:nv, dificuldade:DIFN[difIdx(c.dificuldade)]||'Moderada', resumo:str(c.resumo), segredo:str(c.segredo), local:str(c.local)}; nv = x.nivel; return x; });
  const em = r.escolha_moral && typeof r.escolha_moral === 'object' ? r.escolha_moral : {};
  return {
    titulo:str(r.titulo)||'Aventura sem título', cenario:str(r.cenario), temas:arr(r.temas).map(str), origem:str(r.origem), dificuldade:str(r.dificuldade),
    premissa:str(r.premissa), gancho:str(r.gancho),
    contratante:{nome:str(r.contratante?.nome), quem:str(r.contratante?.quem), sabe:str(r.contratante?.sabe), esconde:str(r.contratante?.esconde)},
    antagonistas:arr(r.antagonistas).map(a => ({nome:str(a.nome), papel:str(a.papel), nd:str(a.nd), capitulos:arr(a.capitulos).map(x=>int(x,0)).filter(Boolean), foge:str(a.foge)})).filter(a => a.nome),
    aliados:arr(r.aliados).map(a => ({nome:str(a.nome), quem:str(a.quem), personalidade:str(a.personalidade), ficha:str(a.ficha)})).filter(a => a.nome),
    capitulos, escolha:{capitulo:int(em.capitulo,0), descricao:str(em.descricao), consequencia_capitulo:int(em.consequencia_capitulo,0), consequencia:str(em.consequencia)},
    marcos:str(r.marcos)
  };
}
const normLista = x => arr(x).map(t => typeof t === 'string' ? {nome:'', texto:t} : {nome:str(t.nome), texto:str(t.texto ?? t.descricao)}).filter(t => t.nome || t.texto);
function normFichas(r){
  return arr(Array.isArray(r) ? r : r?.fichas).map(f => ({
    nome:str(f.nome), tipo:str(f.tipo), nd:str(f.nd).replace(/^nd\s*/i,''), ca:str(f.ca), pv:str(f.pv), deslocamento:str(f.deslocamento),
    atributos:Object.fromEntries(['FOR','DES','CON','INT','SAB','CAR'].map(k => [k, int(f.atributos?.[k], 10)])),
    salvaguardas:str(f.salvaguardas), pericias:str(f.pericias), resistencias:str(f.resistencias), imunidades:str(f.imunidades), sentidos:str(f.sentidos), idiomas:str(f.idiomas),
    tracos:normLista(f.tracos), acoes:normLista(f.acoes), acoes_bonus:normLista(f.acoes_bonus), reacoes:normLista(f.reacoes), lendarias:normLista(f.lendarias)
  })).filter(f => f.nome);
}
function normCap(r, n, nivel){
  r = (r && typeof r === 'object' && !Array.isArray(r)) ? r : {};
  return {
    n, titulo:str(r.titulo)||'Capítulo '+n, nivel:clamp(int(r.nivel, nivel), 1, 20), resumo:str(r.resumo), abertura:str(r.abertura),
    cenas:arr(r.cenas).map(c => ({nome:str(c.nome), objetivo:str(c.objetivo), testes:arr(c.testes).map(t => ({pericia:str(t.pericia), cd:int(t.cd,0), uso:str(t.uso)})), sucesso:str(c.sucesso), falha:str(c.falha)})),
    combates:arr(r.combates).map(c => ({nome:str(c.nome), principal:!!c.principal, dificuldade:DIFN[difIdx(c.dificuldade)]||str(c.dificuldade), inimigos:arr(c.inimigos).map(i => ({nome:str(i.nome), qtd:Math.max(1,int(i.qtd,1))})), terreno:str(c.terreno), objetivo:str(c.objetivo), tatica:str(c.tatica), fuga:str(c.fuga)})),
    evento:str(r.evento), gancho:str(r.gancho), subida:str(r.subida), recompensas:arr(r.recompensas).map(str), ouro:str(r.ouro), masmorra:normMz(r.masmorra)
  };
}

/* ================= prompts ================= */
const REGRAS = `1. Os jogadores usam os próprios personagens. Os protagonistas da história original viram PNJs, conforme o papel indicado. Nunca deixe um PNJ resolver o conflito no lugar dos jogadores.
2. Use a trama, os locais e os personagens da história, mas escreva todo o texto com palavras suas. Não copie falas nem trechos do original.
3. Cada capítulo equivale a uma sessão e tem pelo menos um combate principal.
4. Distribua as reviravoltas e os segredos da história, no máximo um por capítulo.
5. Antagonistas recorrentes podem fugir em capítulos iniciais. Sempre explique como.
6. Inclua pelo menos uma escolha moral com consequência mecânica num capítulo posterior (se houver só um capítulo, a consequência vem no fim dele).
7. Se faltar informação na história, invente de forma coerente e marque com [Inventado].`;
/* aventura que nasce de um pedido de trabalho da aba Loja (pedido de 24/12): não há história de origem; o pedido é o gancho */
const REGRAS_PEDIDO = `1. Os jogadores usam os próprios personagens. Quem fez o pedido é o contratante, e o gancho é o grupo aceitar o trabalho. Nunca deixe um PNJ resolver o conflito no lugar dos jogadores.
2. Desenvolva o pedido numa história original: o trabalho que parece simples leva a algo maior, com causas, culpados e lugares coerentes com o pedido e com o lugar onde ele foi encontrado.
3. Cada capítulo equivale a uma sessão e tem pelo menos um combate principal.
4. Distribua as reviravoltas e os segredos, no máximo um por capítulo.
5. Antagonistas recorrentes podem fugir em capítulos iniciais. Sempre explique como.
6. Inclua pelo menos uma escolha moral com consequência mecânica num capítulo posterior (se houver só um capítulo, a consequência vem no fim dele).
7. A recompensa do pedido é o pagamento combinado. Ela pode crescer ou mudar conforme o que o grupo descobrir.`;
const marcaInv = p => p && p.pedido ? 'A aventura é toda original: não use a marca [Inventado].' : 'Marque com [Inventado] o que não vem da história.';
function cabecalho(p){
  if (p.pedido) return `Você é um designer de aventuras de RPG de mesa da 5ª edição (regras de 2024). Sua tarefa é criar uma aventura original e jogável a partir de um pedido de trabalho que o grupo encontrou. Escreva em português do Brasil.

## Entrada
- Pedido de trabalho (base da aventura): "${p.pedido.titulo}". ${p.historia}
- Recompensa oferecida: ${p.pedido.paga || 'a combinar'}
- Onde o grupo encontrou o pedido: ${p.pedido.onde || 'numa loja da cidade'}
- Número de jogadores: ${p.jogadores}
- Nível inicial do grupo: ${p.nivel}
- Número de sessões (um capítulo por sessão): ${p.sessoes}
- Observações do mestre: ${p.obs || 'nenhuma'}

## Regras da aventura
${REGRAS_PEDIDO}`;
  return `Você é um designer de aventuras de RPG de mesa da 5ª edição (regras de 2024). Sua tarefa é transformar uma história numa aventura jogável. Escreva em português do Brasil.

## Entrada
- História ou conto: ${p.historia}
- Número de jogadores: ${p.jogadores}
- Nível inicial do grupo: ${p.nivel}
- Número de sessões (um capítulo por sessão): ${p.sessoes}
- Fidelidade à história: ${FIDEL[p.fidelidade] || p.fidelidade}
- Papel dos protagonistas originais: ${p.papel}
- Observações do mestre: ${p.obs || 'nenhuma'}

## Regras de adaptação
${REGRAS}`;
}
const linhaOrc = (nv, jog) => { const B = orc(nv, jog); return `Nível ${nv}: Baixa até ${fmt(B[0])} XP · Moderada de ${fmt(B[0]+1)} a ${fmt(B[1])} XP · Alta de ${fmt(B[1]+1)} a ${fmt(B[2])} XP`; };
const planoDif = n => n === 1 ? 'Alta' : n === 2 ? 'Moderada no capítulo 1 e Alta no capítulo 2' : 'Moderada nos primeiros capítulos, Alta em um ou dois capítulos do meio e Alta no último, contra o chefe';
function promptPlano(p){
  const niveis = []; for (let n = p.nivel; n <= Math.min(20, p.nivel + p.sessoes); n++) niveis.push('- ' + linhaOrc(n, p.jogadores));
  const hb = hbCitados(p.historia + '\n' + (p.obs || ''));
  return cabecalho(p) + (hb.length ? `

## Monstros do Homebrew do mestre citados no pedido
Estes monstros já têm ficha pronta na Mesa. Quando um deles for antagonista, use exatamente o nome abaixo e o ND indicado: não mude o ND nem invente outra criatura com o mesmo nome. Se o XP dele passar do orçamento Alto do capítulo em que luta, coloque-o num capítulo de nível maior ou dê ao grupo uma vantagem clara na cena (aliado, fraqueza, terreno), sem mudar o ND.
${hb.map(hbResumo).join('\n')}` : '') + `

## Progressão e dificuldade
- Defina o nível do grupo em cada capítulo. O capítulo 1 é no nível ${p.nivel}. O grupo sobe no máximo 1 nível por capítulo, em marcos coerentes com a história, e nunca passa do nível 20.
- Dificuldade do combate principal de cada capítulo: ${planoDif(p.sessoes)}.
- Orçamento de XP do grupo inteiro (regras de 2024, já multiplicado pelos ${p.jogadores} jogadores):
${niveis.join('\n')}
- Antagonistas nomeados terão ficha própria. Dê a cada um um ND coerente com o papel. Um antagonista sozinho não deve passar do orçamento Alto do capítulo em que luta.

## Esta etapa
Escreva só o PLANO da aventura. Os capítulos serão escritos depois, um por vez, a partir dele.

## Formato
Responda somente com um objeto JSON, sem texto antes ou depois, neste formato:
{
  "titulo": "nome da aventura",
  "cenario": "mundo e região onde se passa",
  "temas": ["2 a 4 temas, ex.: horror, intriga, viagem"],
  "origem": "de qual história, e de qual parte dela, a aventura vem",
  "dificuldade": "Baixa, Moderada ou Alta (geral)",
  "premissa": "2 a 4 frases",
  "gancho": "como os personagens entram na história",
  "contratante": {"nome": "", "quem": "quem é", "sabe": "o que ele sabe", "esconde": "o que ele esconde"},
  "antagonistas": [{"nome": "", "papel": "", "nd": "ex.: 3 ou 1/2", "capitulos": [1, 2], "foge": "em que capítulo e como escapa, ou vazio"}],
  "aliados": [{"nome": "", "quem": "", "personalidade": "", "ficha": "criatura da 5ª edição sugerida, nome em inglês"}],
  "capitulos": [{"n": 1, "titulo": "", "nivel": ${p.nivel}, "dificuldade": "Moderada", "resumo": "uma frase", "segredo": "reviravolta ou segredo revelado neste capítulo (no máximo um), ou vazio", "local": "onde acontece"}],
  "escolha_moral": {"capitulo": 1, "descricao": "a escolha", "consequencia_capitulo": 2, "consequencia": "efeito mecânico concreto"},
  "marcos": "quando e por que o grupo sobe de nível"
}
Use exatamente ${p.sessoes} capítulo(s). ${marcaInv(p)}${p.pedido ? ' Em "origem", escreva: Pedido de trabalho, e onde o grupo o encontrou.' : ''}`;
}
function promptFichas(A, lista){
  const P = A.plano;
  return `Você é um designer de monstros de RPG de mesa da 5ª edição (regras de 2024). Crie as fichas de estatísticas dos antagonistas nomeados da aventura "${P.titulo}". Escreva em português do Brasil.

## Contexto
${P.premissa}
Grupo: ${A.params.jogadores} jogadores, do nível ${A.params.nivel} ao ${P.capitulos[P.capitulos.length-1].nivel}.

## Antagonistas
${lista.map(a => `- ${a.nome} (ND ${a.nd}): ${a.papel}. Aparece nos capítulos ${a.capitulos.join(', ') || '?'}.${a.foge ? ' Foge: ' + a.foge : ''}`).join('\n')}

## Regras
- Use o ND indicado. CA, PV, bônus de ataque, dano por rodada e CD de salvaguarda seguem os valores típicos desse ND nas regras de 2024 da 5ª edição.
- Escreva traços e ações com palavras suas.
- Dano sempre com média e dados, ex.: "13 (2d8 + 4) de dano cortante".
- Ações lendárias só para o chefe final, e só se o ND for 5 ou mais.
- Quem foge precisa de um meio de fuga na ficha (ação, magia, item ou traço).

## Formato
Responda somente com um array JSON, uma ficha por antagonista, sem texto antes ou depois:
[{"nome": "", "tipo": "Humanoide Médio (humano), Neutro e Mau", "nd": "3", "ca": "15 (cota de malha)", "pv": "58 (9d8 + 18)", "deslocamento": "9 m", "atributos": {"FOR": 14, "DES": 12, "CON": 14, "INT": 10, "SAB": 13, "CAR": 16}, "salvaguardas": "Sab +3", "pericias": "Enganação +5", "resistencias": "", "imunidades": "", "sentidos": "Percepção passiva 11", "idiomas": "Comum", "tracos": [{"nome": "", "texto": ""}], "acoes": [{"nome": "", "texto": ""}], "acoes_bonus": [], "reacoes": [], "lendarias": []}]`;
}
function promptCapitulo(A, n){
  const P = A.plano, p = A.params, pc = P.capitulos[n-1], caps = capsDe(A.id), B = orc(pc.nivel, p.jogadores);
  const ant = [];
  for (let k = 1; k < n; k++){ const c = caps[k]; ant.push(c ? `- Capítulo ${k}, ${c.titulo}: ${c.resumo} Evento: ${c.evento} Gancho: ${c.gancho}` : `- Capítulo ${k}, ${P.capitulos[k-1].titulo} (ainda não escrito): ${P.capitulos[k-1].resumo}`); }
  const fichas = arr(A.fichas).map(f => `- ${f.nome} · ND ${f.nd} · ${fmt(crXp(f.nd)||0)} XP`).join('\n') || '- nenhum';
  const mons = MON.filter(m => m.xp <= B[2] && !foraSorteio(m)).map(m => `${m.en} · ${m.pt} · ND ${m.cr} · ${m.xp} XP${m.soChefe ? ' · só como chefe' : ''}`).join('\n');
  const em = P.escolha, extra = [];
  if (em.capitulo === n) extra.push(`- Este capítulo apresenta a escolha moral do plano: ${em.descricao}`);
  if (em.consequencia_capitulo === n) extra.push(`- Neste capítulo aparece a consequência da escolha moral: ${em.consequencia}`);
  if (pc.segredo) extra.push(`- Segredo ou reviravolta a revelar neste capítulo: ${pc.segredo}`);
  const planoCurto = {titulo:P.titulo, cenario:P.cenario, premissa:P.premissa, gancho:P.gancho, contratante:P.contratante, antagonistas:P.antagonistas, aliados:P.aliados.map(a=>a.nome+': '+a.quem), capitulos:P.capitulos, escolha_moral:P.escolha, marcos:P.marcos};
  return cabecalho(p) + `

## Plano da aventura (já definido; siga-o)
${JSON.stringify(planoCurto)}

## Antagonistas com ficha própria
${fichas}

## Capítulos anteriores
${ant.length ? ant.join('\n') : '- Este é o primeiro capítulo.'}

## Escreva agora o capítulo ${n} de ${p.sessoes}
Plano deste capítulo: ${JSON.stringify(pc)}
Nível do grupo: ${pc.nivel}. Orçamento do grupo inteiro: Baixa até ${fmt(B[0])} XP; Moderada de ${fmt(B[0]+1)} a ${fmt(B[1])} XP; Alta de ${fmt(B[1]+1)} a ${fmt(B[2])} XP.
- Pelo menos um combate principal ("principal": true) com dificuldade ${pc.dificuldade}. Pode haver até 2 combates secundários, mais leves.
- A soma de XP de cada combate precisa cair na faixa da dificuldade declarada. A página que recebe a resposta soma o XP e marca os combates fora da faixa.
- Inimigos: use só criaturas da lista abaixo, com o nome em inglês escrito exatamente como está, ou os antagonistas com ficha, com o nome exato da ficha.
- Cada combate tem um elemento de terreno interativo e um objetivo além de "matar todos" (resgatar, impedir um ritual, proteger alguém, cronômetro).
- Antagonista recorrente que foge neste capítulo: explique como, no campo "fuga".
- 2 a 4 cenas, cada uma com objetivo, testes (perícia em português e CD) e consequências de sucesso e de falha.
${recompensasTxt(pc.nivel)}
- Se algum combate deste capítulo acontece num lugar explorável (cripta, caverna, forte, templo, esgoto, covil, ruína, floresta, pântano, montanha, estrada), descreva esse lugar em "masmorra": a Mesa vai desenhar o mapa dele. Se nenhum combate acontece num lugar assim (ex.: briga numa taverna), use null.
${extra.join('\n')}
${marcaInv(A.params)}

## Criaturas permitidas (nome em inglês · nome em português · ND · XP cada)
${mons}

## Formato
Responda somente com um objeto JSON, sem texto antes ou depois:
{"titulo": "", "nivel": ${pc.nivel}, "resumo": "uma frase", "abertura": "texto para ler em voz alta, 2 a 4 frases", "cenas": [{"nome": "", "objetivo": "", "testes": [{"pericia": "Percepção", "cd": 13, "uso": "para que serve"}], "sucesso": "", "falha": ""}], "combates": [{"nome": "", "principal": true, "dificuldade": "${pc.dificuldade}", "inimigos": [{"nome": "Ghoul", "qtd": 2}], "terreno": "", "objetivo": "", "tatica": "tática dos inimigos", "fuga": "condição de fuga ou rendição"}], "evento": "reviravolta ou escolha do capítulo", "gancho": "gancho para o próximo capítulo", "subida": "subida de nível ao fim do capítulo, ou vazio", "recompensas": ["item ou tesouro"], "ouro": "ex.: 150 po", "masmorra": {"nome": "nome do lugar", "tema": "um destes: ${Object.keys(TEMAS_AV).join(', ')}", "tamanho": "pequena ou media", "descricao": "como é o lugar, 1 a 2 frases", "combates": ["nomes exatos dos combates que acontecem lá"]}}`;
}

/* ================= banco de dados ================= */
const semCampos = A => { const {id, exemplo, ...r} = A; return JSON.parse(JSON.stringify(r)); };
async function salvarAv(A){ A.atualizada = Date.now(); S.lista[A.id] = A; if (S.db) await S.db.collection('aventuras').doc(A.id).set(semCampos(A)); }
async function salvarCap(id, n, dados){ (S.caps[id] ||= {})[n] = dados; if (S.db) await S.db.collection('capitulos').doc(id+'--'+n).set({aventura:id, n, dados}); }
async function excluirAv(id){
  const n = Object.keys(S.caps[id] || {});
  delete S.lista[id]; delete S.caps[id];
  if (S.db){ for (const k of n) await S.db.collection('capitulos').doc(id+'--'+k).delete(); await S.db.collection('aventuras').doc(id).delete(); }
}
function assinar(){
  const t = setTimeout(() => { if (!S.carregou){ S.avisoDb = 'Ainda não consegui ler as aventuras salvas. Elas aparecem assim que a conexão responder.'; render(); } }, 10000);
  unsubs.push(S.db.collection('aventuras').onSnapshot(snap => {
    const novo = {}; snap.docs.forEach(d => { novo[d.id] = {id:d.id, ...d.data()}; });
    S.lista = novo; if (!snap.metadata.fromCache){ clearTimeout(t); S.carregou = true; S.avisoDb = ''; } render();
  }, e => { clearTimeout(t); S.carregou = true; S.avisoDb = 'Não consegui ler as aventuras salvas (' + e.code + '). Recarregue a página mais tarde.'; render(); }));
  unsubs.push(S.db.collection('capitulos').onSnapshot(snap => {
    const novo = {}; snap.docs.forEach(d => { const x = d.data(); if (x && x.aventura) (novo[x.aventura] ||= {})[x.n] = x.dados; });
    S.caps = novo; render();
  }, falhouLeitura('capítulos das aventuras')));
}

/* ================= geração ================= */
const ERROS = {
  not_granted:'O Claude não foi liberado para esta página. Para gerar aventuras, permita o uso do Claude no menu de permissões do QG.',
  sampling_disabled:'O Claude não está disponível nesta conta.', rate_limited:'Limite de uso do Claude atingido por agora. Espere um pouco e clique em Continuar.',
  refused:'O Claude recusou esta etapa. Mude a história ou as observações e tente de novo.', invalid_json:'A resposta veio num formato que a página não entendeu. Clique em Continuar para tentar de novo.',
  prompt_too_large:'O texto da história está grande demais. Encurte o resumo.', session_expired:'Sua sessão expirou. Entre de novo no claude.ai e recarregue.',
  empty_completion:'O Claude não respondeu nada nesta etapa. Clique em Continuar para tentar de novo.'
};
const msgErro = e => ERROS[e?.code] || (e?.code === 'cancelled' ? 'Geração parada. O que já ficou pronto está salvo; clique em Continuar para seguir.' : 'Falha de conexão com o Claude (' + (e?.code || e?.message || 'erro') + '). Clique em Continuar para tentar de novo.');
function pedir(prompt, ctl){
  return S.sample.json(prompt, {modelTier:S.form.tier === 'default' ? 'default' : 'complex', cache:false, signal:ctl.signal,
    onText:({text}) => { if (S.ger){ S.ger.chars = text.length; const el = $('#chars'); if (el) el.textContent = fmt(text.length) + ' caracteres recebidos'; } }});
}
function passosFaltando(A){
  const p = [], caps = capsDe(A.id);
  if (!A.plano) p.push({k:'plano', rot:'Plano da aventura'});
  if (!A.fichas) p.push({k:'fichas', rot:'Fichas dos antagonistas (as do Homebrew vêm prontas)'});
  for (let i = 1; i <= A.params.sessoes; i++) if (!caps[i]) p.push({k:'cap', n:i, rot:'Capítulo ' + i});
  return p;
}
async function gerar(id, so){
  if (ocupado()) return;
  const A = S.lista[id]; if (!A || !S.sample) return;
  const passos = so ? [{k:'cap', n:so, rot:'Capítulo ' + so + ' (de novo)'}] : passosFaltando(A);
  if (!passos.length) return;
  S.ger = {id, passos:passos.map(x => ({...x, st:'pend'})), chars:0, ctl:null, erro:'', fim:false};
  render();
  for (const ps of S.ger.passos){
    ps.st = 'run'; S.ger.chars = 0; render();
    const ctl = S.ger.ctl = new AbortController();
    try {
      if (ps.k === 'plano'){ A.plano = normPlano(await pedir(promptPlano(A.params), ctl), A.params); marcarHb(A.plano); A.titulo = A.plano.titulo; await salvarAv(A); }
      else if (ps.k === 'fichas'){
        marcarHb(A.plano); const ants = A.plano.antagonistas, deHb = ants.filter(a => a.hb).map(fichaHb).filter(Boolean), resto = ants.filter(a => !a.hb || !deHb.some(f => f.nome === a.nome));
        A.fichas = [...deHb, ...(resto.length ? normFichas(await pedir(promptFichas(A, resto), ctl)) : [])]; await salvarAv(A); }
      else { const nv = A.plano.capitulos[ps.n-1].nivel; await salvarCap(id, ps.n, normCap(await pedir(promptCapitulo(A, ps.n), ctl), ps.n, nv)); await salvarAv(A); }
      ps.st = 'ok';
    } catch (e){
      ps.st = 'erro'; S.ger.erro = e && e.code ? msgErro(e) : 'Erro ao salvar: ' + (e?.message || e); if (e?.code === 'not_granted') S.iaNegada = true; break;
    }
  }
  S.ger.fim = true; S.ger.ctl = null;
  if (!S.ger.erro) S.msg = so ? 'Capítulo ' + so + ' gerado de novo.' : 'Aventura pronta. Confira as verificações de XP antes de jogar.';
  if (!S.ger.erro) S.ger = null;
  render();
}

/* ================= exportação em Markdown ================= */
function markdown(A){
  const P = A.plano, p = A.params, caps = capsDe(A.id), L = [];
  const lista = (t, xs) => { if (xs.length){ L.push('**' + t + '**', ''); xs.forEach(x => L.push('- ' + x)); L.push(''); } };
  L.push('# ' + P.titulo, '', '## Metadados', '',
    '- Título: ' + P.titulo, '- Mundo/cenário: ' + P.cenario, '- Nível: ' + p.nivel + ' → ' + P.capitulos[P.capitulos.length-1].nivel,
    '- Jogadores: ' + p.jogadores, '- Sessões: ' + p.sessoes, '- Dificuldade geral: ' + P.dificuldade, '- Temas: ' + P.temas.join(', '), '- História de origem: ' + P.origem, '',
    '## Visão geral', '', P.premissa, '', '**Gancho.** ' + P.gancho, '',
    '**Contratante: ' + P.contratante.nome + '.** ' + P.contratante.quem, '', '- Sabe: ' + P.contratante.sabe, '- Esconde: ' + P.contratante.esconde, '',
    '| Antagonista | Papel | ND | Capítulos |', '|---|---|---|---|', ...P.antagonistas.map(a => `| ${a.nome} | ${a.papel} | ${a.nd} | ${a.capitulos.join(', ')} |`), '',
    '| Capítulo | Nível | Orçamento Moderado | Orçamento Alto | Combate principal |', '|---|---|---|---|---|',
    ...P.capitulos.map(c => { const B = orc(c.nivel, p.jogadores); return `| ${c.n}. ${c.titulo} | ${c.nivel} | ${fmt(B[1])} XP | ${fmt(B[2])} XP | ${c.dificuldade} |`; }), '',
    '**Marcos de nível.** ' + P.marcos, '', '**Escolha moral (capítulo ' + P.escolha.capitulo + ').** ' + P.escolha.descricao + ' Consequência no capítulo ' + P.escolha.consequencia_capitulo + ': ' + P.escolha.consequencia, '');
  P.capitulos.forEach(pc => {
    const c = caps[pc.n]; L.push('## Capítulo ' + pc.n + ' — ' + (c ? c.titulo : pc.titulo), '');
    if (!c){ L.push('_Ainda não gerado._ ' + pc.resumo, ''); return; }
    L.push('*Nível ' + c.nivel + ' · Sessão ' + pc.n + '.* ' + c.resumo, '', '> ' + c.abertura.replace(/\n/g, '\n> '), '', '### Cenas', '');
    c.cenas.forEach(s => { L.push('#### ' + s.nome, '', '- Objetivo: ' + s.objetivo); s.testes.forEach(t => L.push('- Teste: ' + t.pericia + ' CD ' + t.cd + (t.uso ? ' (' + t.uso + ')' : ''))); L.push('- Sucesso: ' + s.sucesso, '- Falha: ' + s.falha, ''); });
    L.push('### Combates', '');
    c.combates.forEach(cb => { const v = avaliar(cb, c.nivel, p.jogadores, A.fichas);
      L.push('#### ' + cb.nome + (cb.principal ? ' (principal)' : '') + ' · ' + cb.dificuldade, '', '| Inimigo | Qtd | XP | Total |', '|---|---|---|---|',
        ...v.linhas.map(l => `| ${l.nome}${l.en ? ' (' + l.en + ')' : ''} | ${l.q} | ${fmt(l.xp)} | ${fmt(l.xp*l.q)} |`), `| **Total** | | | **${fmt(v.total)}** |`, '',
        'Faixa do grupo no nível ' + c.nivel + ': Baixa até ' + fmt(v.B[0]) + ' · Moderada até ' + fmt(v.B[1]) + ' · Alta até ' + fmt(v.B[2]) + ' XP. Resultado: ' + DIFN[v.cls] + '.', '',
        '- Terreno: ' + cb.terreno, '- Objetivo: ' + cb.objetivo, '- Tática: ' + cb.tatica, '- Fuga ou rendição: ' + cb.fuga, ''); });
    L.push('### Evento', '', c.evento, '', '### Fim do capítulo', '', '- Gancho: ' + c.gancho);
    if (c.subida) L.push('- Subida de nível: ' + c.subida);
    L.push('- Ouro: ' + c.ouro, ''); lista('Recompensas', c.recompensas);
  });
  L.push('## Apêndices', '', '### Fichas dos inimigos personalizados', '');
  arr(A.fichas).forEach(f => {
    L.push('#### ' + f.nome, '', '*' + f.tipo + '*', '', '- CA ' + f.ca + ' · PV ' + f.pv + ' · Deslocamento ' + f.deslocamento,
      '- ' + Object.entries(f.atributos).map(([k, v]) => k + ' ' + v + ' (' + mod(v) + ')').join(' · '));
    [['Salvaguardas', f.salvaguardas], ['Perícias', f.pericias], ['Resistências', f.resistencias], ['Imunidades', f.imunidades], ['Sentidos', f.sentidos], ['Idiomas', f.idiomas]].forEach(([k, v]) => v && L.push('- ' + k + ': ' + v));
    L.push('- ND ' + f.nd + ' (' + fmt(crXp(f.nd)||0) + ' XP)', '');
    [['Traços', f.tracos], ['Ações', f.acoes], ['Ações bônus', f.acoes_bonus], ['Reações', f.reacoes], ['Ações lendárias', f.lendarias]].forEach(([k, xs]) => { if (xs.length){ L.push('**' + k + '**', ''); xs.forEach(x => L.push('- ' + (x.nome ? '***' + x.nome + '.*** ' : '') + x.texto)); L.push(''); } });
  });
  L.push('### PNJs aliados', '', '| Nome | Quem é | Personalidade | Ficha sugerida |', '|---|---|---|---|', ...P.aliados.map(a => `| ${a.nome} | ${a.quem} | ${a.personalidade} | ${a.ficha} |`), '');
  return L.join('\n');
}
const mod = v => { const m = Math.floor((v - 10) / 2); return (m >= 0 ? '+' : '') + m; };

/* ================= telas ================= */
function view(){
  if (!M.isMestre()) return '';
  const n = Object.keys(S.lista).length;
  const sub = `<div class="subnav" role="group" aria-label="Aventuras">${[['lista', 'Aventuras criadas' + (n ? ' (' + n + ')' : '')], ['nova', 'Nova aventura']].map(([k, l]) => { const on = S.tela === k || (k === 'lista' && S.tela === 'ver'); return `<button class="${on ? 'on' : ''}" data-act="av-${k}" ${on ? 'aria-current="page"' : ''}>${h(l)}</button>`; }).join('')}</div>`;
  const avisos = [];
  if (S.semIa && S.tela !== 'ver') avisos.push(`<div class="notice"><b>Gerar aventuras só funciona dentro do claude.ai.</b> Aqui dá para ver o exemplo e as aventuras salvas.</div>`);
  if (S.semDb && !S.semIa) avisos.push(`<div class="notice"><b>Não dá para salvar nesta visualização.</b> A aventura fica só nesta aba; baixe o arquivo antes de fechar.</div>`);
  if (S.avisoDb) avisos.push(`<div class="notice bad">${h(S.avisoDb)}</div>`);
  if (S.msg) avisos.push(`<div class="notice" role="status"><b>${h(S.msg)}</b></div>`);
  const corpo = S.tela === 'nova' ? telaNova() : S.tela === 'ver' && aventura(S.atual) ? telaVer(aventura(S.atual)) : telaLista();
  return `<div class="av">${sub}<div class="stack">${avisos.join('')}${corpo}</div></div>`;
}
const render = () => M.render();

function telaLista(){
  const xs = Object.values(S.lista).sort((a, b) => (b.atualizada||0) - (a.atualizada||0));
  const card = (A, ex) => { const caps = capsDe(A.id), feitos = Object.keys(caps).length, n = A.params.sessoes, P = A.plano;
    const st = ex ? '<span class="chip gold">Exemplo</span>' : !P ? '<span class="chip warn">Sem plano</span>' : feitos >= n && A.fichas ? '<span class="chip ok">Completa</span>' : `<span class="chip warn">${feitos} de ${n} capítulos</span>`;
    return `<button class="panel card" data-act="av-abrir" data-id="${h(A.id)}"><div class="row between"><span class="eyebrow">${P && P.cenario ? h(P.cenario.slice(0, 40)) : 'Aventura'}</span>${st}</div>
      <h3>${h(A.titulo || 'Nova aventura')}</h3>
      <span class="muted small">${A.params.jogadores} jogadores · nível ${A.params.nivel}${P ? ' → ' + P.capitulos[P.capitulos.length-1].nivel : ''} · ${A.params.sessoes} ${A.params.sessoes > 1 ? 'sessões' : 'sessão'}</span>
      ${P ? `<span class="small">${tx(P.premissa.slice(0, 180))}${P.premissa.length > 180 ? '…' : ''}</span>` : ''}</button>`; };
  const vazio = !xs.length ? `<div class="panel empty"><h2>Nenhuma aventura ainda</h2><p>Conte uma história, de um livro, de uma série ou sua, e o gerador monta a aventura: plano, capítulos com cenas e combates, fichas dos vilões e a conferência de XP de cada combate. Abaixo há um exemplo pronto para você ver como fica.</p><button class="btn pri" data-act="av-nova">Criar a primeira aventura</button></div>` : '';
  return `${vazio}<div class="cards">${xs.map(A => card(A)).join('')}${!xs.length ? card(EXEMPLO, true) : ''}</div>`;
}

function telaNova(){
  const f = S.form, ok = !S.semIa && !S.iaNegada;
  const opt = (o, v) => Object.entries(o).map(([k, t]) => `<option value="${h(k)}"${k === v ? ' selected' : ''}>${h(t)}</option>`).join('');
  return `<form class="panel stack" id="av-form-nova"><h3 style="margin:0">Nova aventura</h3>
    <div class="form">
      <div class="f wide"><label for="f-historia">História ou conto</label>
        <textarea id="f-historia" data-avf="historia" rows="6" required placeholder="Ex.: Vox Machina, arco de Briarwood: o grupo volta a Whitestone para enfrentar os Briarwood. Pode colar um resumo com os acontecimentos, locais e personagens.">${h(f.historia)}</textarea>
        <span class="hint">O Claude conhece histórias famosas, mas pode errar detalhes. Um resumo colado aqui deixa a aventura mais fiel.</span></div>
      <div class="f"><label for="f-jogadores">Jogadores</label><input id="f-jogadores" data-avf="jogadores" type="number" min="1" max="8" value="${f.jogadores}"></div>
      <div class="f"><label for="f-nivel">Nível inicial</label><input id="f-nivel" data-avf="nivel" type="number" min="1" max="20" value="${f.nivel}"></div>
      <div class="f"><label for="f-sessoes">Sessões (capítulos)</label><input id="f-sessoes" data-avf="sessoes" type="number" min="1" max="8" value="${f.sessoes}"></div>
      <div class="f"><label for="f-fidelidade">Fidelidade à história</label><select id="f-fidelidade" data-avf="fidelidade">${opt({fiel:'Fiel', adaptada:'Adaptada', livre:'Livre'}, f.fidelidade)}</select></div>
      <div class="f half"><label for="f-papel">Papel dos protagonistas originais</label><input id="f-papel" data-avf="papel" list="papeis" value="${h(f.papel)}"><datalist id="papeis">${PAPEIS.map(x => `<option value="${h(x)}">`).join('')}</datalist></div>
      <div class="f half"><label for="f-tier">Geração</label><select id="f-tier" data-avf="tier">${opt(TIERS, f.tier)}</select></div>
      <div class="f wide"><label for="f-obs">Observações para o Claude (opcional)</label><textarea id="f-obs" data-avf="obs" rows="3" placeholder="Ex.: o grupo tem um paladino e um bardo; evitar aranhas; quero mais intriga do que combate.">${h(f.obs)}</textarea></div>
    </div>
    <p class="muted small" style="margin:0">A aventura sai em <span id="n-etapas">${2 + clamp(int(f.sessoes, 1), 1, 8)}</span> etapas: plano, fichas dos vilões e um pedido por capítulo. Cada etapa leva de 1 a 3 minutos e usa o limite de uso da sua conta do Claude. O que fica pronto é salvo na hora.</p>
    <div class="row"><button class="btn pri" type="submit"${ok ? '' : ' disabled'}>Gerar aventura</button><button class="btn" type="button" data-act="av-lista">Cancelar</button>
    ${ok ? '' : `<span class="muted small">${S.iaNegada ? 'O Claude não foi liberado para esta página. Libere no menu de permissões do QG e recarregue.' : 'Disponível só dentro do claude.ai.'}</span>`}</div></form>`;
}

/* ---------- leitura ---------- */
function telaVer(A){
  const P = A.plano, p = A.params, caps = capsDe(A.id), ex = !!A.exemplo, g = S.ger && S.ger.id === A.id ? S.ger : null;
  const falta = !ex && passosFaltando(A).length, ativo = S.ger && !S.ger.fim;
  const acoes = [];
  if (S.dl && P) acoes.push(`<button class="btn" data-act="av-baixar">Baixar (.md)</button>`);
  if (!ex && falta && !ativo && S.sample && !S.iaNegada) acoes.push(`<button class="btn pri" data-act="av-continuar">${P ? 'Continuar geração' : 'Gerar'}</button>`);
  if (!ex && !ativo) acoes.push(`<button class="btn danger" data-act="av-excluir">Excluir</button>`);
  const conf = S.excluir ? `<div class="confirm"><span>Excluir “${h(A.titulo)}” para sempre?</span><button class="btn sm danger" data-act="av-excluir-sim">Excluir</button><button class="btn sm" data-act="av-excluir-nao">Manter</button></div>` : '';
  const prog = g ? `<div class="panel" aria-live="polite"><div class="row between"><h3 style="margin:0">${g.fim ? 'Geração interrompida' : 'Gerando a aventura'}</h3>${g.fim ? `<button class="btn sm" data-act="av-fechar-ger">Fechar</button>` : `<button class="btn sm danger" data-act="av-parar">Parar</button>`}</div>
    <ol class="passos" style="margin-top:10px">${g.passos.map(x => `<li><span class="st ${x.st}">${{pend:'Na fila', run:'Gerando', ok:'Pronto', erro:'Falhou'}[x.st]}</span><span>${h(x.rot)}${x.st === 'run' ? ` <span class="muted small" id="chars">${g.chars ? fmt(g.chars) + ' caracteres recebidos' : 'o Claude está pensando…'}</span>` : ''}</span></li>`).join('')}</ol>
    ${g.erro ? `<p class="small" style="color:var(--red);margin:10px 0 0">${h(g.erro)}</p>` : ''}</div>` : '';
  if (!P) return `${conf}${prog}<div class="panel empty"><h2>${h(A.titulo || 'Nova aventura')}</h2><p>${tx(p.historia.slice(0, 300))}</p><p>O plano ainda não foi gerado.</p><div class="row">${acoes.join('')}</div></div>`;
  const nvF = P.capitulos[P.capitulos.length-1].nivel;
  const toc = [['visao', 'Visão geral'], ['verif', 'Verificações'], ...P.capitulos.map(c => ['cap-' + c.n, c.n + '. ' + ((caps[c.n] || c).titulo)]), ['apend', 'Apêndices']];
  return `${conf}${prog}
  <div class="panel titulo stack">
    <div class="row between"><span class="eyebrow">${ex ? 'Exemplo · ' : ''}${h(P.origem.slice(0, 90))}</span><div class="row">${acoes.join('')}</div></div>
    <p class="small muted" style="margin:0">${(window.IA_TAG||'')} Aventura ${ex ? 'de exemplo ' : ''}escrita por IA (Claude) a partir da história informada. Confira antes de usar na mesa.</p>
    <h2>${h(P.titulo)}</h2>
    <dl class="meta">
      <div><dt>Cenário</dt><dd>${tx(P.cenario)}</dd></div>
      <div><dt>Nível</dt><dd class="num">${p.nivel} → ${nvF}</dd></div>
      <div><dt>Jogadores</dt><dd class="num">${p.jogadores}</dd></div>
      <div><dt>Sessões</dt><dd class="num">${p.sessoes}</dd></div>
      <div><dt>Dificuldade geral</dt><dd>${h(P.dificuldade)}</dd></div>
      <div><dt>Temas</dt><dd>${h(P.temas.join(', '))}</dd></div>
    </dl>
  </div>
  <div class="leitura">
    <nav class="toc" aria-label="Sumário">${toc.map(([k, t]) => `<button data-act="av-ir" data-k="${k}">${h(t)}</button>`).join('')}</nav>
    <div class="stack">${secVisao(A)}${secVerif(A)}${P.capitulos.map(c => secCap(A, c)).join('')}${secApend(A)}</div>
  </div>`;
}

function secVisao(A){
  const P = A.plano, p = A.params, caps = capsDe(A.id);
  const prog = P.capitulos.map(c => { const B = orc(c.nivel, p.jogadores), cap = caps[c.n], pr = cap && cap.combates.find(x => x.principal) || cap && cap.combates[0];
    const v = pr ? avaliar(pr, cap.nivel, p.jogadores, A.fichas) : null;
    return `<tr><td>${c.n}. ${h((cap || c).titulo)}</td><td class="n">${c.nivel}</td><td class="n">${fmt(B[1])}</td><td class="n">${fmt(B[2])}</td><td>${h(c.dificuldade)}</td><td class="n">${v ? fmt(v.total) + ' ' + chipXp(v) : '<span class="muted">—</span>'}</td></tr>`; }).join('');
  return `<section class="panel cap" id="visao"><span class="eyebrow">Visão geral</span>
    <div class="prosa"><p>${tx(P.premissa)}</p><p><b>Gancho.</b> ${tx(P.gancho)}</p></div>
    <div class="prosa"><p><b>${h(P.contratante.nome || 'Contratante')}.</b> ${tx(P.contratante.quem)}</p><p><b>O que sabe.</b> ${tx(P.contratante.sabe)}</p><p><b>O que esconde.</b> ${tx(P.contratante.esconde)}</p></div>
    <h3>Antagonistas</h3>
    <div class="tabwrap"><table><thead><tr><th>Nome</th><th>Papel</th><th class="n">ND</th><th>Capítulos</th><th>Fuga</th></tr></thead><tbody>
      ${P.antagonistas.map(a => `<tr><td>${h(a.nome)}</td><td>${tx(a.papel)}</td><td class="n">${h(a.nd)}</td><td class="num">${a.capitulos.join(', ')}</td><td class="small">${tx(a.foge) || '<span class="muted">—</span>'}</td></tr>`).join('')}</tbody></table></div>
    <h3>Progressão</h3>
    <div class="tabwrap"><table><thead><tr><th>Capítulo</th><th class="n">Nível</th><th class="n">Moderado</th><th class="n">Alto</th><th>Combate principal</th><th class="n">XP real</th></tr></thead><tbody>${prog}</tbody></table></div>
    <p class="muted small" style="margin:0">Orçamentos do grupo inteiro (${p.jogadores} jogadores), pelas regras de dificuldade de encontros da 5E.</p>
    <div class="prosa"><p><b>Marcos de nível.</b> ${tx(P.marcos)}</p>
    <p><b>Escolha moral, capítulo ${P.escolha.capitulo}.</b> ${tx(P.escolha.descricao)}</p><p><b>Consequência, capítulo ${P.escolha.consequencia_capitulo}.</b> ${tx(P.escolha.consequencia)}</p></div>
  </section>`;
}
const chipXp = v => !v.achou ? '<span class="chip bad">Criatura desconhecida</span>' : v.ok ? `<span class="chip ok">${DIFN[v.cls]}</span>` : `<span class="chip warn" title="Declarada: ${DIFN[v.dec] || '?'}">${DIFN[v.cls]}</span>`;

function verificacoes(A){
  const P = A.plano, p = A.params, caps = capsDe(A.id), out = [];
  const feitos = P.capitulos.filter(c => caps[c.n]);
  if (feitos.length < P.capitulos.length) out.push(['warn', `${P.capitulos.length - feitos.length} capítulo(s) ainda não gerado(s).`]);
  let fora = [], desc = [], semPrincipal = [];
  feitos.forEach(c => { const cap = caps[c.n]; if (!cap.combates.some(x => x.principal)) semPrincipal.push(c.n);
    cap.combates.forEach(cb => { const v = avaliar(cb, cap.nivel, p.jogadores, A.fichas);
      v.linhas.filter(l => !l.ok).forEach(l => desc.push(l.nome + ' (cap. ' + c.n + ')'));
      if (v.achou && v.cls !== v.dec) fora.push(`${cb.nome} (cap. ${c.n}): declarado ${DIFN[v.dec] || '?'}, soma ${fmt(v.total)} XP = ${DIFN[v.cls]}`); }); });
  if (feitos.length) out.push(fora.length ? ['warn', 'Combates fora da faixa declarada: ' + fora.join('; ') + '.'] : ['ok', 'Todos os combates gerados batem com a dificuldade declarada.']);
  if (desc.length) out.push(['bad', 'Criaturas que não estão na lista de monstros nem nas fichas: ' + desc.join(', ') + '.']);
  if (semPrincipal.length) out.push(['warn', 'Capítulo(s) sem combate principal: ' + semPrincipal.join(', ') + '.']);
  let sobe = true; P.capitulos.forEach((c, i) => { if (i && (c.nivel < P.capitulos[i-1].nivel || c.nivel > P.capitulos[i-1].nivel + 1)) sobe = false; });
  out.push(sobe && P.capitulos[0].nivel === p.nivel ? ['ok', `Progressão de nível coerente: ${P.capitulos.map(c => c.nivel).join(' → ')}.`] : ['warn', `Progressão de nível estranha: ${P.capitulos.map(c => c.nivel).join(' → ')}.`]);
  const fogem = P.antagonistas.filter(a => a.foge);
  fogem.forEach(a => { const ult = Math.max(0, ...a.capitulos); const primeiro = Math.min(...a.capitulos.length ? a.capitulos : [0]);
    out.push(ult > primeiro ? ['ok', `${a.nome} foge e reaparece no capítulo ${ult}.`] : ['warn', `${a.nome} foge, mas o plano não mostra ele voltando depois.`]); });
  const em = P.escolha;
  if (!em.descricao) out.push(['warn', 'O plano não tem escolha moral.']);
  else out.push(em.consequencia_capitulo > em.capitulo || (p.sessoes === 1 && em.consequencia_capitulo === 1) ? ['ok', `Escolha moral no capítulo ${em.capitulo}, com consequência no capítulo ${em.consequencia_capitulo}.`] : ['warn', `A consequência da escolha moral (capítulo ${em.consequencia_capitulo}) não vem depois da escolha (capítulo ${em.capitulo}).`]);
  P.antagonistas.filter(a => a.hb).forEach(a => { const xp = crXp(a.nd) || 0;
    const caps = (a.capitulos.length ? a.capitulos : []).map(n => P.capitulos[n-1]).filter(Boolean), alem = caps.filter(c => xp > orc(c.nivel, p.jogadores)[2]);
    out.push(alem.length ? ['warn', `${a.nome} (Homebrew, ND ${a.nd}, ${fmt(xp)} XP) passa do orçamento Alto ${alem.map(c => `do capítulo ${c.n} (nível ${c.nivel}: até ${fmt(orc(c.nivel, p.jogadores)[2])} XP)`).join(' e ')}. Pense em subir o nível ${alem.length > 1 ? 'desses capítulos' : 'desse capítulo'} ou dar ao grupo uma vantagem na luta.`]
      : ['ok', `${a.nome} usa a ficha do Homebrew (ND ${a.nd}).`]); });
  const semFicha = P.antagonistas.filter(a => !fichaDe(A.fichas, a.nome));
  if (A.fichas && semFicha.length) out.push(['warn', 'Antagonistas sem ficha: ' + semFicha.map(a => a.nome).join(', ') + '.']);
  return out;
}
function secVerif(A){
  const xs = verificacoes(A), rot = {ok:'Certo', warn:'Atenção', bad:'Problema'};
  return `<section class="panel cap" id="verif"><span class="eyebrow">Verificações feitas pela página</span>
    <ul class="checks">${xs.map(([t, m]) => `<li><span class="chip ${t}">${rot[t]}</span><span>${h(m)}</span></li>`).join('')}</ul>
    <p class="muted small" style="margin:0">A página soma o XP de cada combate com a lista de monstros do QG e as fichas dos antagonistas. Se um combate sair da faixa, ajuste as quantidades na mesa ou gere o capítulo de novo.</p></section>`;
}

/* ===== testes das cenas: o mestre rola pela ficha ou pede aos jogadores (como nas masmorras).
   "Esconder CD e resultado": a rolagem sai sem CD, então o jogador vê o dado e o total, e só o mestre vê se passou.
   Pedidos e rolagens ficam ligados a um documento de combate próprio da aventura (combate/av-<id>, sem combate ativo),
   que é por onde o pedido chega na tela dos jogadores. A aventura guarda os ids dos pedidos (A.tst) para mostrar as respostas. */
const avtMid = A => 'av-' + A.id;
const avtChave = (A, n, si, ti) => A.id + '|' + n + '|' + si + '|' + ti;
function avtK(pericia){
  const t = norm(pericia), AB = window.AB_NOME || (typeof AB_NOME !== 'undefined' ? AB_NOME : {}), SK = typeof SKILLS !== 'undefined' ? SKILLS : [];
  const atr = Object.keys(AB).find(k => t.includes(norm(AB[k])));
  if (/salvaguarda|resist/.test(t) && atr) return 'res:' + atr;
  const sk = SK.find(([, nome]) => t.includes(norm(nome))); if (sk) return 'per:' + sk[0];
  return atr ? 'atr:' + atr : null;
}
const avtGrupo = A => arr(M.grupo && M.grupo((A.params && A.params.campanha) || '')).filter(c => !c.segredo);
function avtRespostas(A, chave){
  const ids = [chave, ...arr(((A.tst || {})[chave] || {}).ids)], mid = avtMid(A), vistos = new Set();
  return ids.flatMap(id => arr(M.cmbRespostas(mid, id))).filter(r => r && !vistos.has(r.id) && vistos.add(r.id)).sort((a, b) => (b.at || 0) - (a.at || 0));
}
function avtHtml(A, n, si, ti, t, s){
  const k = avtK(t.pericia); if (!k) return '';
  const chave = avtChave(A, n, si, ti), st = S.avt[chave] || {}, g = avtGrupo(A), ek = h(chave);
  if (!g.length) return `<div class="avt small muted">Nenhuma ficha ativa${A.params.campanha ? ' no grupo ' + h(A.params.campanha) : ''} para rolar.</div>`;
  const quem = `<select class="btn sm" style="width:auto;flex:none" data-avt-quem="${ek}" aria-label="Quem rola"><option value="">Todo o grupo</option>${g.map(c => `<option value="${h(c.id)}"${st.quem === c.id ? ' selected' : ''}>${h(c.nome)}</option>`).join('')}</select>`;
  const rs = avtRespostas(A, chave).slice(0, 8), cd = +t.cd || null;
  const pend = (() => { const pd = M.cmbPedido(avtMid(A)); if (!pd || !arr(((A.tst || {})[chave] || {}).ids).includes(pd.id) || Date.now() - (pd.at || 0) > 3*3600e3) return '';
    const falta = arr(pd.alvos).filter(id => !rs.some(r => r.pedido === pd.id && r.charId === id)).map(id => (g.find(c => c.id === id) || {}).nome).filter(Boolean);
    return falta.length ? `<div class="small muted">📱 Esperando: ${h(falta.join(', '))}</div>` : ''; })();
  const linha = r => { const ok = cd != null && r.total != null ? r.total >= cd : r.ok;
    return `<li><b>${h(r.nome)}</b>: ${r.total ?? '?'}${r.nat != null ? ` <span class="muted small">(d20 ${r.nat}${r.piso ? ' → ' + r.piso : ''}${r.bonus ? ' ' + (r.bonus > 0 ? '+' : '−') + Math.abs(r.bonus) : ''})</span>` : ''} ${ok == null ? '' : ok ? '<span class="chip ok">passou</span>' : '<span class="chip falha">falhou</span>'}${r.cd == null && cd != null ? ' <span class="small muted" title="O jogador não viu a CD nem o resultado">🔒</span>' : ''}</li>`; };
  return `<div class="avt"><div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">${quem}
      <button class="btn sm" data-act="av-t-rolar" data-k="${ek}" title="Você rola agora, pela ficha do personagem">🎲 Rolar</button>
      <button class="btn sm" data-act="av-t-pedir" data-k="${ek}" title="Aparece na tela do jogador para ele rolar pela própria ficha">📱 Pedir aos jogadores</button>
      <label class="small row" style="gap:4px;align-items:center"><input type="checkbox" data-avt-oculta="${ek}"${st.oculta ? ' checked' : ''}> Esconder CD e resultado</label></div>
    ${pend}${rs.length ? `<ul class="avt-res">${rs.map(linha).join('')}</ul>` : ''}</div>`;
}
function avtAlvo(chave){
  const [id, n, si, ti] = chave.split('|'), A = S.lista[id], c = A && capsDe(id)[+n], s = c && c.cenas[+si], t = s && s.testes[+ti];
  return t ? {A, c, s, t, k:avtK(t.pericia), st:S.avt[chave] || {}} : null;
}
async function avtGuardar(A, chave, pid){
  const tst = {...(A.tst || {})}; tst[chave] = {ids:[pid, ...arr((tst[chave] || {}).ids)].slice(0, 20)}; A.tst = tst;
  try { await salvarAv(A); } catch (e){ S.msg = 'Não consegui guardar o pedido na aventura (' + (e.code || e.message) + ').'; }
}
function avtAcao(a, chave){
  const x = avtAlvo(chave); if (!x || !x.k) return;
  const g = avtGrupo(x.A), alvos = x.st.quem ? g.filter(c => c.id === x.st.quem) : g; if (!alvos.length){ M.toast('Nenhum personagem do grupo para rolar.'); return; }
  const cd = x.st.oculta ? undefined : (+x.t.cd || undefined), local = 'Aventura: ' + x.c.titulo + ' · ' + x.s.nome;
  if (a === 'av-t-rolar'){ alvos.forEach(c => M.teste(c.id, x.k, {cd, local, mid:avtMid(x.A), pedido:chave})); render(); return; }
  const pid = M.cmbPedir(avtMid(x.A), {chave:x.k, rot:x.t.pericia, cd:cd ?? null, oculta:false, local, alvos:alvos.map(c => c.id)});
  avtGuardar(x.A, chave, pid).then(render);
  M.toast('Pedido enviado a ' + alvos.map(c => c.nome).join(', ') + '.');
}
function secCap(A, pc){
  const c = capsDe(A.id)[pc.n], p = A.params, pode = !A.exemplo && S.sample && !S.iaNegada && !ocupado() && A.fichas;
  if (!c) return `<section class="panel cap" id="cap-${pc.n}"><div class="caphead"><span class="eyebrow">Capítulo ${pc.n} · Nível ${pc.nivel} · ainda não gerado</span><h2>${h(pc.titulo)}</h2><p class="muted" style="margin:0">${tx(pc.resumo)}</p></div>
    ${pode ? `<div><button class="btn" data-act="av-gerar-cap" data-n="${pc.n}">Gerar este capítulo</button></div>` : ''}</section>`;
  const cenas = c.cenas.map((s, si) => `<div class="cena"><h4>${h(s.nome)}</h4>
      <p style="margin:0"><b style="color:var(--gold2)">Objetivo.</b> ${tx(s.objetivo)}</p>
      ${s.testes.length ? `<ul class="testes">${s.testes.map((t, ti) => `<li><span class="chip gold">${h(t.pericia)} CD ${t.cd || '?'}</span> ${tx(t.uso)}${A.exemplo ? '' : avtHtml(A, pc.n, si, ti, t, s)}</li>`).join('')}</ul>` : ''}
      <p style="margin:0"><b style="color:var(--green)">Sucesso.</b> ${tx(s.sucesso)}</p><p style="margin:0"><b style="color:var(--red)">Falha.</b> ${tx(s.falha)}</p></div>`).join('');
  const combates = c.combates.map(cb => { const v = avaliar(cb, c.nivel, p.jogadores, A.fichas);
    return `<div class="combate${v.ok ? '' : ' fora'}"><div class="row between"><h4>${h(cb.nome)}</h4><div class="row">${cb.principal ? '<span class="chip gold">Principal</span>' : ''}<span class="chip">Declarado: ${h(cb.dificuldade)}</span>${chipXp(v)}</div></div>
      <div class="tabwrap"><table><thead><tr><th>Inimigo</th><th class="n">Qtd</th><th class="n">XP cada</th><th class="n">Total</th></tr></thead><tbody>
        ${v.linhas.map(l => `<tr><td>${h(l.nome)}${l.en ? ` <span class="muted small">(${h(l.en)})</span>` : ''}<div class="small ${l.ok ? 'muted' : ''}" ${l.ok ? '' : 'style="color:var(--red)"'}>${h(l.det)}</div></td><td class="n">${l.q}</td><td class="n">${fmt(l.xp)}</td><td class="n">${fmt(l.xp*l.q)}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td colspan="3">Soma</td><td class="n">${fmt(v.total)} XP</td></tr></tfoot></table></div>
      <div class="faixa" aria-label="Faixa de dificuldade do grupo">${['Baixa até ' + fmt(v.B[0]), 'Moderada até ' + fmt(v.B[1]), 'Alta até ' + fmt(v.B[2]), 'Acima de ' + fmt(v.B[2])].map((t, i) => `<span class="${i === v.cls ? 'aqui' : ''}">${t}</span>`).join('')}</div>
      <div class="prosa small"><p><b>Terreno.</b> ${tx(cb.terreno)}</p><p><b>Objetivo.</b> ${tx(cb.objetivo)}</p><p><b>Tática.</b> ${tx(cb.tatica)}</p><p><b>Fuga ou rendição.</b> ${tx(cb.fuga)}</p></div></div>`; }).join('');
  return `<section class="panel cap" id="cap-${pc.n}">
    <div class="row between" style="align-items:flex-start"><div class="caphead"><span class="eyebrow">Capítulo ${pc.n} · Sessão ${pc.n} · Nível ${c.nivel}</span><h2>${h(c.titulo)}</h2><p class="muted" style="margin:0">${tx(c.resumo)}</p></div>
      ${pode ? `<button class="btn sm" data-act="av-gerar-cap" data-n="${pc.n}">Gerar de novo</button>` : ''}</div>
    <blockquote class="ler"><span class="eyebrow">Leia em voz alta</span>${tx(c.abertura)}</blockquote>
    <h3>Cenas</h3>${cenas || '<p class="muted">Sem cenas.</p>'}
    <h3>Combates</h3>${combates || '<p class="muted">Sem combates.</p>'}
    ${secMz(A, pc, c)}
    <h3>Evento</h3><div class="prosa"><p>${tx(c.evento)}</p></div>
    <h3>Fim do capítulo</h3><div class="prosa"><p><b>Gancho.</b> ${tx(c.gancho)}</p>${c.subida ? `<p><b>Subida de nível.</b> ${tx(c.subida)}</p>` : ''}
      <p><b>Recompensas.</b> ${c.recompensas.map(tx).join(' · ') || '—'}${c.ouro ? ' · ' + tx(c.ouro) : ''}</p></div>
  </section>`;
}

function fichaHtml(f){
  const bloco = (t, xs) => xs.length ? `<h5>${t}</h5>${xs.map(x => `<p>${x.nome ? `<b><i>${h(x.nome)}.</i></b> ` : ''}${tx(x.texto)}</p>`).join('')}` : '';
  const linhas = [['Salvaguardas', f.salvaguardas], ['Perícias', f.pericias], ['Resistências', f.resistencias], ['Imunidades', f.imunidades], ['Sentidos', f.sentidos], ['Idiomas', f.idiomas]].filter(x => x[1]);
  return `<div class="ficha"><div><h4>${h(f.nome)}${f.hb ? ' <span class="chip gold" title="Ficha cadastrada no Homebrew">Homebrew</span>' : ''}</h4><span class="muted small"><i>${h(f.tipo)}</i></span></div>
    <p class="linha"><b>CA</b> ${h(f.ca)} · <b>PV</b> ${h(f.pv)} · <b>Deslocamento</b> ${h(f.deslocamento)}</p>
    <div class="attrs num">${Object.entries(f.atributos).map(([k, v]) => `<div><b>${k}</b>${v} (${mod(v)})</div>`).join('')}</div>
    ${linhas.map(([k, v]) => `<p class="linha"><b>${k}</b> ${tx(v)}</p>`).join('')}
    <p class="linha"><b>ND</b> ${h(f.nd)} <span class="muted num">(${fmt(crXp(f.nd) || 0)} XP)</span></p>
    ${bloco('Traços', f.tracos)}${bloco('Ações', f.acoes)}${bloco('Ações bônus', f.acoes_bonus)}${bloco('Reações', f.reacoes)}${bloco('Ações lendárias', f.lendarias)}</div>`;
}
function secApend(A){
  const P = A.plano;
  return `<section class="panel cap" id="apend"><span class="eyebrow">Apêndices</span>
    <h3>Fichas dos inimigos personalizados</h3>
    ${A.fichas ? (A.fichas.length ? `<div class="cards">${A.fichas.map(fichaHtml).join('')}</div>` : '<p class="muted">Esta aventura não tem antagonistas com ficha própria.</p>') : '<p class="muted">As fichas ainda não foram geradas.</p>'}
    <h3>PNJs aliados</h3>
    <div class="tabwrap"><table><thead><tr><th>Nome</th><th>Quem é</th><th>Personalidade</th><th>Ficha sugerida</th></tr></thead><tbody>
      ${P.aliados.map(a => { const m = MON_IDX[norm(a.ficha)]; return `<tr><td>${h(a.nome)}</td><td>${tx(a.quem)}</td><td>${tx(a.personalidade)}</td><td>${h(a.ficha)}${m ? ` <span class="muted small">(${h(m.pt)}, ND ${m.cr})</span>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="4" class="muted">Nenhum.</td></tr>'}</tbody></table></div>
  </section>`;
}

/* ================= eventos ================= */
document.addEventListener('click', async e => {
  if (!M.abaAv()) return;
  const t = e.target.closest('[data-act]'); if (!t || t.tagName === 'SELECT') return;
  const a = t.dataset.act; if (!a.startsWith('av-')) return;
  if (a !== 'av-ir') S.msg = '';
  if (a === 'av-nova'){ S.tela = 'nova'; S.excluir = false; render(); window.scrollTo(0, 0); }
  else if (a === 'av-lista'){ S.tela = 'lista'; S.excluir = false; render(); }
  else if (a === 'av-abrir'){ S.tela = 'ver'; S.atual = t.dataset.id; S.excluir = false; render(); window.scrollTo(0, 0); }
  else if (a === 'av-ir'){ const el = document.getElementById(t.dataset.k); if (el) el.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'start'}); }
  else if (a === 'av-continuar'){ gerar(S.atual); }
  else if (a === 'av-gerar-cap'){ gerar(S.atual, int(t.dataset.n, 1)); }
  else if (a === 'av-parar'){ S.ger?.ctl?.abort(); }
  else if (a === 'av-fechar-ger'){ S.ger = null; render(); }
  else if (a === 'av-excluir'){ S.excluir = true; render(); }
  else if (a === 'av-excluir-nao'){ S.excluir = false; render(); }
  else if (a === 'av-excluir-sim'){ const id = S.atual; S.excluir = false; S.tela = 'lista'; render();
    try { await excluirAv(id); S.msg = 'Aventura excluída.'; } catch (x){ S.msg = 'Não consegui excluir agora (' + (x.code || x.message) + ').'; } render(); }
  else if (a === 'av-mz-criar'){ S.abrirArm = null; criarMz(S.atual, int(t.dataset.n, 1)); }
  else if (a === 'av-mz-parar'){ S.mz?.ctl?.abort(); }
  else if (a === 'av-t-rolar' || a === 'av-t-pedir'){ avtAcao(a, t.dataset.k); }
  else if (a === 'av-mz-abrir'){ const A = aventura(S.atual), n = int(t.dataset.n, 1), mid = A && (A.masmorras || {})[n]; if (!mid) return;
    const r = X.abrir(mid, S.abrirArm === mid); S.abrirArm = null;
    if (r === 'sujo'){ S.abrirArm = mid; S.msg = 'A masmorra aberta no Gerador de masmorras tem alterações não salvas. Clique de novo em Abrir para trocar por esta mesmo assim.'; render(); return; }
    if (r === 'sumiu'){ S.msg = 'Essa masmorra foi excluída. Crie outra.'; render(); return; }
    M.irAba('masmorras'); }
  else if (a === 'av-baixar'){ const A = aventura(S.atual); if (!A || !S.dl) return;
    const nome = (A.titulo || 'aventura').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w -]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'aventura';
    try { await S.dl.save({filename:nome + '.md', data:markdown(A)}); S.msg = 'Arquivo salvo.'; }
    catch (x){ S.msg = x.code === 'declined' ? '' : 'Não consegui baixar o arquivo (' + x.code + ').'; } render(); }
});
document.addEventListener('input', e => { if (!M.abaAv()) return; const k = e.target.dataset?.avf; if (!k) return; S.form[k] = e.target.value; guardarForm();
  if (k === 'sessoes'){ const el = $('#n-etapas'); if (el) el.textContent = String(2 + clamp(int(e.target.value, 1), 1, 8)); } });
document.addEventListener('change', e => { if (!M.abaAv()) return;
  const aq = e.target.dataset?.avtQuem, ao = e.target.dataset?.avtOculta;
  if (aq != null){ (S.avt[aq] ||= {}).quem = e.target.value; return; }
  if (ao != null){ (S.avt[ao] ||= {}).oculta = e.target.checked; return; }
  const mz = e.target.dataset?.mz; if (mz){ const A = S.lista[S.atual], n = int(String(e.target.dataset.k).split('--').pop(), 0), c = A && capsDe(A.id)[n]; if (!c) return;
    const cfg = {...mzCfg(A, n, c), [mz]:mz === 'andares' ? int(e.target.value, 1) : e.target.value}; S.mzForm[e.target.dataset.k] = cfg; if (mz === 'tema' || mz === 'grupo') render(); return; }
  const k = e.target.dataset?.avf; if (k){ S.form[k] = e.target.value; guardarForm(); } });
document.addEventListener('submit', async e => {
  if (e.target.id !== 'av-form-nova') return; e.preventDefault();
  const f = S.form, historia = String(f.historia || '').trim();
  if (!historia){ $('#f-historia')?.focus(); return; }
  const params = {historia, jogadores:clamp(int(f.jogadores, 4), 1, 8), nivel:clamp(int(f.nivel, 1), 1, 20), sessoes:clamp(int(f.sessoes, 3), 1, 8), fidelidade:f.fidelidade, papel:String(f.papel || PAPEIS[0]).trim(), obs:String(f.obs || '').trim()};
  const id = 'av' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const A = {id, titulo:'Nova aventura', params, plano:null, fichas:null, criada:Date.now(), atualizada:Date.now()};
  try { await salvarAv(A); } catch (x){ S.msg = 'Não consegui salvar a aventura (' + (x.code || x.message) + ').'; render(); return; }
  S.tela = 'ver'; S.atual = id; render(); window.scrollTo(0, 0);
  gerar(id);
});

/* ================= exemplo (aventura original, só para mostrar o formato) ================= */
const EXEMPLO = {id:'exemplo', exemplo:true, titulo:'O Sino Afogado de Vau-Cinzento',
  params:{historia:'Exemplo: um vilarejo à beira de um lago onde um sino afundado volta a tocar à noite.', jogadores:4, nivel:3, sessoes:2, fidelidade:'livre', papel:'Ausentes (só citados)', obs:''},
  plano:{titulo:'O Sino Afogado de Vau-Cinzento', cenario:'Vau-Cinzento, vilarejo de pescadores à beira do Lago Turvo', temas:['horror', 'mistério'], origem:'Aventura de exemplo, criada para mostrar o formato do gerador', dificuldade:'Moderada',
    premissa:'Há vinte anos, o sino da capela de Vau-Cinzento afundou no lago durante uma tempestade. Agora ele toca toda noite, debaixo da água, e quem escuta o som sonha com afogados. Na terceira noite, os mortos do lago começaram a sair para a margem.',
    gancho:'O alcaide oferece 200 po para quem descobrir por que o sino toca e fazer os mortos voltarem para o fundo.',
    contratante:{nome:'Alcaide Oswin Darrow', quem:'Velho pescador que comanda o vilarejo há duas décadas.', sabe:'Que o sino não afundou sozinho: foi derrubado de propósito.', esconde:'Foi ele quem derrubou o sino, para esconder no fundo do lago o corpo de um rival que ele matou. [Inventado]'},
    antagonistas:[{nome:'Irmã Maren', papel:'Sacerdotisa afogada que voltou como morta-viva e quer que o vilarejo pague pelo crime do alcaide.', nd:'3', capitulos:[1, 2], foge:'No capítulo 1, mergulha no lago e some na neblina quando perde metade dos PV.'}],
    aliados:[{nome:'Tilda Vaurel', quem:'Filha do homem que o alcaide matou.', personalidade:'Desconfiada, corajosa e boa de barco.', ficha:'Scout'}],
    capitulos:[{n:1, titulo:'Os Afogados da Margem', nivel:3, dificuldade:'Moderada', resumo:'O grupo defende o vilarejo dos mortos que saem do lago e vê Irmã Maren pela primeira vez.', segredo:'O sino foi derrubado de propósito.', local:'Margem do Lago Turvo'},
      {n:2, titulo:'A Capela Submersa', nivel:4, dificuldade:'Alta', resumo:'O grupo desce até a capela afundada para silenciar o sino e enfrentar Irmã Maren.', segredo:'O alcaide é o assassino.', local:'Capela no fundo do lago'}],
    escolha:{capitulo:1, descricao:'Entregar o alcaide para Irmã Maren em troca de paz, ou protegê-lo até o julgamento.', consequencia_capitulo:2, consequencia:'Se o grupo protegeu o alcaide, Maren tem vantagem nas jogadas de ataque contra quem o defendeu. Se o entregou, Tilda se junta ao grupo e dá vantagem nos testes de Sobrevivência no lago.'},
    marcos:'O grupo sobe para o nível 4 ao fim do capítulo 1, depois de salvar o vilarejo na primeira noite.'},
  fichas:[{nome:'Irmã Maren', tipo:'Morto-vivo Médio, Neutro e Mau', nd:'3', ca:'14 (vestes encharcadas, escudo)', pv:'60 (11d8 + 11)', deslocamento:'9 m, natação 9 m', atributos:{FOR:12, DES:14, CON:12, INT:11, SAB:16, CAR:15},
    salvaguardas:'Sab +5', pericias:'Religião +2, Intimidação +4', resistencias:'Necrótico', imunidades:'Veneno; Envenenado, Exaustão', sentidos:'Visão no escuro 18 m, Percepção passiva 13', idiomas:'Comum',
    tracos:[{nome:'Anfíbia', texto:'Respira ar e água.'}, {nome:'Badalo do Fundo', texto:'Enquanto o sino estiver tocando, Maren recupera 5 PV no início de cada turno dela, se tiver pelo menos 1 PV.'}],
    acoes:[{nome:'Ataques Múltiplos', texto:'Maren faz dois ataques de Toque Gélido.'}, {nome:'Toque Gélido', texto:'Ataque corpo a corpo: +5 para acertar, alcance 1,5 m. Acerto: 7 (1d8 + 3) de dano necrótico.'}, {nome:'Chamado das Águas (Recarga 5–6)', texto:'Cada criatura num raio de 3 m faz uma salvaguarda de Força CD 13. Falha: 10 (3d6) de dano de concussão e fica Caída. Sucesso: metade do dano.'}],
    acoes_bonus:[{nome:'Mergulho na Neblina', texto:'Se estiver a até 1,5 m de água, Maren some debaixo dela e fica Invisível até o início do próximo turno dela.'}], reacoes:[], lendarias:[]}],
  caps:{
    1:{n:1, titulo:'Os Afogados da Margem', nivel:3, resumo:'Na primeira noite, os mortos saem do lago e o grupo precisa proteger o vilarejo.',
      abertura:'A neblina cobre o lago como um lençol molhado. Debaixo da água, um sino bate devagar, e cada badalada parece mais perto. Na margem, alguém grita: as redes estão se mexendo sozinhas.',
      cenas:[{nome:'A taverna do Anzol Torto', objetivo:'Descobrir o que os moradores sabem sobre o sino.', testes:[{pericia:'Persuasão', cd:12, uso:'convencer o taverneiro a contar a história do naufrágio'}, {pericia:'Intuição', cd:14, uso:'perceber que o alcaide mente sobre a tempestade'}], sucesso:'O grupo descobre que não houve tempestade na noite em que o sino afundou.', falha:'Os moradores se fecham, e o grupo só ouve boatos.'},
        {nome:'As redes da margem', objetivo:'Achar a origem dos mortos.', testes:[{pericia:'Sobrevivência', cd:13, uso:'seguir as pegadas molhadas até a água'}], sucesso:'O grupo encontra o ponto onde o sino está, a 20 metros da margem.', falha:'Os mortos chegam antes, e o grupo começa o combate cercado.'}],
      combates:[{nome:'A primeira maré', principal:true, dificuldade:'Moderada', inimigos:[{nome:'Ghoul', qtd:2}, {nome:'Zombie', qtd:6}], terreno:'Píer de madeira podre: quem passar de 2 criaturas num mesmo trecho faz salvaguarda de Destreza CD 12 ou cai na água.', objetivo:'Impedir que os mortos cheguem às casas por 5 rodadas.', tatica:'Os zumbis avançam em linha; os carniçais esperam alguém cair no píer para atacar.', fuga:'Com o amanhecer, os mortos voltam para o lago. Irmã Maren aparece na neblina e mergulha quando perde metade dos PV.'}],
      evento:'Irmã Maren fala com o grupo de dentro da água: “Tragam o homem que me afogou, e o sino se cala.” Começa a escolha moral.', gancho:'Tilda Vaurel procura o grupo à noite e diz saber onde fica a capela afundada.', subida:'O grupo sobe para o nível 4.', recompensas:['Poção de Respirar na Água', 'Amuleto de prata da capela (25 po)'], ouro:'200 po do alcaide'},
    2:{n:2, titulo:'A Capela Submersa', nivel:4, resumo:'O grupo desce até a capela no fundo do lago para silenciar o sino.',
      abertura:'A água é fria e escura, e a luz da superfície some depois de poucos metros. Lá embaixo, entre as algas, a torre da capela ainda está de pé, e o sino balança sem que ninguém o toque.',
      cenas:[{nome:'A descida', objetivo:'Chegar à capela sem se perder.', testes:[{pericia:'Atletismo', cd:13, uso:'nadar contra a correnteza'}, {pericia:'Percepção', cd:14, uso:'ver a entrada pela janela quebrada'}], sucesso:'O grupo entra pela janela e pega os mortos de surpresa.', falha:'Cada personagem fica com 1 nível de Exaustão ao chegar.'},
        {nome:'O corpo no sino', objetivo:'Descobrir o segredo do alcaide.', testes:[{pericia:'Investigação', cd:13, uso:'achar o corpo do pai de Tilda preso no sino'}], sucesso:'O grupo encontra o broche do alcaide junto ao corpo: a prova do crime.', falha:'A prova só aparece depois do combate.'}],
      combates:[{nome:'O altar afogado', principal:true, dificuldade:'Alta', inimigos:[{nome:'Irmã Maren', qtd:1}, {nome:'Ghoul', qtd:3}, {nome:'Zombie', qtd:6}], terreno:'O sino pode ser preso com uma ação e um teste de Atletismo CD 15; isso desliga o traço Badalo do Fundo.', objetivo:'Silenciar o sino antes que Maren recupere toda a vida.', tatica:'Os carniçais protegem o sino; Maren usa Chamado das Águas quando 3 ou mais personagens estão juntos.', fuga:'Maren não foge: com o sino calado, ela pede para o grupo levar a prova ao vilarejo e se desfaz na água.'}],
      evento:'A consequência da escolha moral entra em jogo, e o grupo decide o que fazer com a prova contra o alcaide.', gancho:'Com o alcaide preso ou fugido, Vau-Cinzento precisa de um novo líder.', subida:'', recompensas:['Tridente +1', 'Sino de prata recuperado (vale 250 po)'], ouro:'120 po no altar'}}
};

/* ================= masmorra do capítulo =================
   A Mesa desenha a planta (gerador de masmorras); o Claude dá nome e descrição às salas, e a página põe nelas os combates do capítulo. */
const TEMAS_AV = X.temas(), TIPOS_AV = X.tipos();
const TAMS = {pequena:'Pequena (6–8 salas)', media:'Média (10–13 salas)', grande:'Grande (15–19 salas)'};
function temaDe(t){
  const n = norm(t); if (!n) return '';
  if (TEMAS_AV[n]) return n;
  return Object.keys(TEMAS_AV).find(k => n.includes(k) || norm(TEMAS_AV[k].nome).includes(n) || n.includes(norm(TEMAS_AV[k].nome))) || '';
}
function normMz(m){
  if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
  const tam = norm(m.tamanho);
  return {nome:str(m.nome), tema:temaDe(m.tema), tamanho:TAMS[tam] ? tam : '', descricao:str(m.descricao), combates:arr(m.combates).map(str).filter(Boolean)};
}
const mzChave = (id, n) => id + '--' + n;
function mzCfg(A, n, c){
  const sv = S.mzForm[mzChave(A.id, n)]; if (sv) return sv;
  const m = c.masmorra, nc = combatesMz(c).length;
  return {tema:(m && m.tema) || 'caverna', tamanho:(m && m.tamanho) || (nc > 2 ? 'media' : 'pequena'), andares:1, grupo:(A.params && A.params.campanha) || ''};
}
/* combates do capítulo que acontecem na masmorra (os que o Claude listou; sem lista, todos) */
function combatesMz(c){
  const ns = c.masmorra && c.masmorra.combates.length ? c.masmorra.combates.map(norm).filter(Boolean) : null;
  const cbs = ns ? c.combates.filter(cb => { const x = norm(cb.nome); return ns.some(y => x === y || x.includes(y) || y.includes(x)); }) : c.combates.slice();
  return cbs.length ? cbs : c.combates.slice();
}
function grupoDe(nome, qtd, fichas){
  const f = fichaDe(fichas, nome);
  if (f){ const xp = crXp(f.nd); return xp === null ? null : {pt:f.nome, en:'', cr:f.nd, xp, qtd, ficha:true}; }
  const m = MON_IDX[norm(nome)]; return m ? {pt:m.pt, en:m.en, cr:m.cr, xp:m.xp, qtd} : null;
}
function encDe(inimigos, nivel, jog, fichas, comport){
  const grupos = arr(inimigos).map(i => grupoDe(str(i.nome), clamp(int(i.qtd, 1), 1, 20), fichas)).filter(Boolean);
  if (!grupos.length) return null;
  const xp = grupos.reduce((t, g) => t + g.xp*g.qtd, 0), B = orc(nivel, jog), dif = xp <= B[0] ? 0 : xp <= B[1] ? 1 : 2;
  return {dif, orcamento:B[dif], xp, grupos, comport:comport || ''};
}
const fichaTexto = f => `Ficha de ${f.nome} (${f.tipo}) · ND ${f.nd} · CA ${f.ca} · PV ${f.pv} · Deslocamento ${f.deslocamento}\n`
  + Object.entries(f.atributos).map(([k, v]) => k + ' ' + v + ' (' + mod(v) + ')').join(' · ')
  + [['Traços', f.tracos], ['Ações', f.acoes], ['Ações bônus', f.acoes_bonus], ['Reações', f.reacoes], ['Ações lendárias', f.lendarias]]
      .filter(([, xs]) => xs.length).map(([t, xs]) => '\n' + t + ': ' + xs.map(x => (x.nome ? x.nome + '. ' : '') + x.texto).join(' | ')).join('');
/* todas as salas da masmorra, de todos os andares */
function salasMz(d){
  const fl = d.andares ? d.andares.map(a => ({salas:a.salas, mapa:a.mapa})) : [{salas:d.salas, mapa:d.mapa}];
  const out = [];
  fl.forEach((F, k) => F.salas.forEach((s, i) => out.push({ref:fl.length > 1 ? (k+1) + '.' + (i+1) : String(i+1), andar:k, i, s, sec:(F.mapa.secretas||[]).some(x => x.sala === i), cb:null})));
  return out;
}
/* põe os combates do capítulo nas salas: o principal (ou o mais forte) na sala do chefe, os outros espalhados pelas salas de combate */
function distribuir(A, c, d){
  const xs = salasMz(d), cbs = combatesMz(c);
  const xpDe = cb => avaliar(cb, c.nivel, A.params.jogadores, A.fichas).total;
  const boss = cbs.find(x => x.principal) || [...cbs].sort((a, b) => xpDe(b) - xpDe(a))[0] || null;
  const chefe = xs.find(x => x.s.tipo === 'chefe'); if (boss && chefe) chefe.cb = boss;
  const resto = cbs.filter(x => x !== boss);
  resto.forEach((cb, j) => {
    const livres = xs.filter(x => x.s.tipo === 'combate' && !x.cb);
    let alvo = livres.length ? livres[Math.min(livres.length - 1, Math.floor(livres.length * (j + 1) / (resto.length + 1)))] : null;
    if (!alvo){ alvo = xs.find(x => !x.cb && !x.sec && ['descanso', 'misterio', 'vazia'].includes(x.s.tipo)); if (alvo){ alvo.s.tipo = 'combate'; alvo.s.misterio = ''; alvo.s.descanso = ''; alvo.s.pista = ''; } }
    if (alvo) alvo.cb = cb;
  });
  return {xs, boss, cbs};
}
/* uma linha da planta para o Claude (masmorra de capítulo e de pedido) */
const inimTxt = cb => cb.inimigos.map(i => i.qtd + '× ' + i.nome).join(', ');
function linhaMz(x){
  const s = x.s, e = s.encontro, ps = [`${x.ref}. ${TIPOS_AV[s.tipo] || s.tipo}${x.sec ? ' (sala secreta)' : ''}`];
  if (x.cb) ps.push(`combate do capítulo: "${x.cb.nome}" (${inimTxt(x.cb)})`);
  else if (e) ps.push(`monstros sorteados: ${e.grupos.map(g => g.qtd + '× ' + g.en).join(', ')} (${fmt(e.xp)} XP)`);
  if (s.armadilha) ps.push('armadilha: ' + s.armadilha.nome);
  if (s.tesouro) ps.push('tem tesouro');
  if (s.misterio) ps.push('mistério: ' + s.misterio);
  if (s.descanso) ps.push('lugar seguro para descansar');
  return '- ' + ps.join(' · ');
}
function promptMz(A, c, d, pl){
  const P = A.plano, p = A.params, B = orc(c.nivel, p.jogadores), m = c.masmorra, T = TEMAS_AV[d.params.tema];
  const doCap = pl.cbs.flatMap(cb => cb.inimigos).map(i => MON_IDX[norm(i.nome)]).filter(Boolean);
  const perm = [...new Map([...doCap, ...X.pool(d.params.tema).filter(x => x.xp <= B[2])].map(x => [x.en, x])).values()];
  const inim = inimTxt, linha = linhaMz;
  return `Você é um mestre de RPG de mesa da 5ª edição preparando uma masmorra para a mesa. Escreva em português do Brasil.

## A aventura
"${P.titulo}". Cenário: ${P.cenario}. ${P.premissa}

## Capítulo ${c.n}: ${c.titulo}
Grupo de ${p.jogadores} jogadores, nível ${c.nivel}. ${c.resumo}
Lugar: ${m ? m.nome + '. ' + m.descricao : (P.capitulos[c.n-1] || {}).local || ''}
Combates deste capítulo que acontecem aqui:
${pl.cbs.map(cb => `- "${cb.nome}": ${inim(cb)}. Terreno: ${cb.terreno} Objetivo: ${cb.objetivo} Tática: ${cb.tatica}`).join('\n') || '- nenhum'}

## A planta (já desenhada pela Mesa; tema ${T.nome}${d.andares ? ', ' + d.andares.length + ' andares; ref = andar.sala' : ''})
A sala 1 é a entrada. A sala do chefe é o fim da masmorra.
${pl.xs.map(linha).join('\n')}

## O que fazer
Dê a cada sala um nome e uma descrição que combinem com a história e com o lugar.
- "desc": 1 a 3 frases sobre o que os personagens veem ao entrar. Os jogadores leem este texto: não revele segredos, armadilhas nem quem está escondido.
- "notas": só para o mestre: o que a sala tem a ver com a história (pistas, PNJs, segredos). Pode ficar vazio.
- "comport": nas salas com monstros, o que eles fazem quando o grupo chega e como lutam. Nas salas com combate do capítulo, siga a tática do combate.
- Nas salas com "monstros sorteados", você pode trocar os monstros por outros da lista abaixo que façam mais sentido na história, com XP parecido (de 60% a 140% do total da sala). Para manter os sorteados, deixe "inimigos" fora.
- Não mude os inimigos das salas com combate do capítulo.
- Responda uma entrada para cada sala da planta, com o mesmo "ref". Não crie salas novas.
${marcaInv(A.params)}

## Criaturas permitidas nas trocas (nome em inglês · ND · XP cada)
${perm.map(x => `${x.en} · ND ${x.cr} · ${x.xp} XP`).join('\n')}

## Formato
Responda somente com um objeto JSON, sem texto antes ou depois:
{"nome": "nome da masmorra", "gancho": "1 a 2 frases, para os jogadores: por que o grupo entra aqui", "salas": [{"ref": "1", "nome": "", "desc": "", "notas": "", "comport": "", "inimigos": [{"nome": "Zombie", "qtd": 3}]}]}`;
}
function aplicarMz(A, c, d, pl, r){
  r = r && typeof r === 'object' && !Array.isArray(r) ? r : {};
  const por = {}; arr(r.salas).forEach(x => { if (x && x.ref != null) por[String(x.ref).trim()] = x; });
  const jog = A.params.jogadores, B = orc(c.nivel, jog), limpa = t => str(t).replace(/\[\s*inventad[oa]\s*\]/gi, '').replace(/\s{2,}/g, ' ').trim();
  pl.xs.forEach(x => {
    const s = x.s, q = por[x.ref] || {}, notas = [];
    if (limpa(q.nome)) s.nome = limpa(q.nome).slice(0, 80);
    if (limpa(q.desc)) s.desc = limpa(q.desc);
    if (str(q.notas)) notas.push(str(q.notas));
    if (x.cb){
      const e = encDe(x.cb.inimigos, c.nivel, jog, A.fichas, limpa(q.comport) || x.cb.tatica);
      if (e){ s.encontro = e;
        notas.push(`Combate do capítulo ${c.n}: ${x.cb.nome}.${x.cb.objetivo ? ' Objetivo: ' + x.cb.objetivo : ''}${x.cb.terreno ? ' Terreno: ' + x.cb.terreno : ''}${x.cb.fuga ? ' Fuga ou rendição: ' + x.cb.fuga : ''}`);
        e.grupos.filter(g => g.ficha).forEach(g => { const f = fichaDe(A.fichas, g.pt); if (f) notas.push(fichaTexto(f)); }); }
    } else if (s.encontro){
      const qi = arr(q.inimigos), e = qi.length ? encDe(qi, c.nivel, jog, [], '') : null;
      const xp0 = s.encontro.xp || 0; /* troca só com XP parecido (de 60% a 140% do sorteado) e dentro do orçamento Alto */
      if (e && e.grupos.length === qi.length && e.xp <= B[2] && e.xp >= xp0*.6 && e.xp <= xp0*1.4){ e.comport = limpa(q.comport) || s.encontro.comport; s.encontro = e; }
      else if (limpa(q.comport)) s.encontro.comport = limpa(q.comport);
    }
    s.notas = notas.join('\n\n');
  });
  d.nome = limpa(r.nome) || (c.masmorra && c.masmorra.nome) || d.nome;
  if (limpa(r.gancho)) d.gancho = limpa(r.gancho);
  const b = pl.boss;
  if (b){ const f = b.inimigos.map(i => fichaDe(A.fichas, i.nome)).find(Boolean), g = b.inimigos[0] && grupoDe(b.inimigos[0].nome, 1, A.fichas); d.vilao = f ? f.nome : g ? g.pt : d.vilao; }
  d.chefe = null; /* o chefe agora é o da aventura */
  d.aventura = {id:A.id, n:c.n, titulo:A.plano.titulo};
}
const ocupado = () => (S.ger && !S.ger.fim) || (S.mz && S.mz.st === 'run');
async function criarMz(id, n){
  const A = S.lista[id], c = capsDe(id)[n]; if (!A || !c || !S.sample || ocupado()) return;
  const cfg = mzCfg(A, n, c), p = A.params;
  const ctl = new AbortController();
  S.mz = {id, n, st:'run', erro:'', chars:0, ctl}; render();
  try {
    const d = X.gerar({tema:TEMAS_AV[cfg.tema] ? cfg.tema : 'caverna', tamanho:TAMS[cfg.tamanho] ? cfg.tamanho : 'pequena', andares:clamp(int(cfg.andares, 1), 1, 3), nivel:c.nivel, jogadores:p.jogadores, campanha:String(cfg.grupo || ''),
      ritmo:'padrao', itens:'normal', semente:'av-' + id + '-' + n + '-' + Date.now().toString(36), nome:(c.masmorra && c.masmorra.nome) || ''});
    const pl = distribuir(A, c, d);
    const r = await S.sample.json(promptMz(A, c, d, pl), {modelTier:S.form.tier === 'default' ? 'default' : 'complex', cache:false, signal:ctl.signal,
      onText:({text}) => { if (S.mz){ S.mz.chars = text.length; const el = $('#mz-chars'); if (el) el.textContent = fmt(text.length) + ' caracteres recebidos'; } }});
    aplicarMz(A, c, d, pl, r);
    const mid = await X.guardar(d);
    A.masmorras = {...(A.masmorras || {}), [n]:mid}; A.params = {...A.params, campanha:String(cfg.grupo || '')}; await salvarAv(A); /* o grupo escolhido vira o padrão dos próximos capítulos */
    S.mz = null; S.msg = 'Masmorra criada: ' + d.nome + '. Ela fica na aba Masmorras, em Masmorras salvas, escondida dos jogadores até você mostrar.';
  } catch (e){
    S.mz = {id, n, st:'erro', erro:e && e.code ? msgErro(e).replace('Clique em Continuar', 'Clique em Criar masmorra').replace('clique em Continuar para seguir', 'clique em Criar masmorra para tentar de novo') : 'Erro ao criar a masmorra: ' + (e?.message || e)};
    if (e?.code === 'not_granted') S.iaNegada = true;
  }
  render();
}
/* grupo das fichas da masmorra (campanha): só os personagens dele entram nos tokens, no painel de vida e nos testes */
function selGrupo(cfg, n, k){
  const camps = [...new Set([...arr(M.campanhas && M.campanhas()), ...(cfg.grupo ? [cfg.grupo] : [])])];
  return `<div class="f"><label for="mz-grupo-${n}">Grupo</label><select id="mz-grupo-${n}" data-mz="grupo" data-k="${k}"><option value=""${cfg.grupo ? '' : ' selected'}>Todos os ativos</option>${camps.map(c => `<option value="${h(c)}"${c === cfg.grupo ? ' selected' : ''}>${h(c)}</option>`).join('')}</select></div>`;
}
function grupoInfo(cfg){
  const g = arr(M.grupo && M.grupo(cfg.grupo || '')), nomes = g.map(c => c.nome).filter(Boolean);
  if (!g.length) return `<p class="small" style="margin:0;color:var(--red)">Nenhuma ficha ativa ${cfg.grupo ? 'no grupo ' + h(cfg.grupo) : 'na mesa'}. A masmorra fica sem personagens até você escolher o grupo na aba Masmorras.</p>`;
  return `<p class="small muted" style="margin:0">Entram na masmorra: ${h(nomes.join(', '))}.${cfg.grupo ? '' : ' <b>Todos os personagens ativos da mesa</b>: escolha o grupo se esta aventura for só de uma campanha.'}</p>`;
}
function secMz(A, pc, c){
  const m = c.masmorra, cbs = combatesMz(c), mid = (A.masmorras || {})[pc.n], existe = mid && X.existe(mid);
  const z = S.mz && S.mz.id === A.id && S.mz.n === pc.n ? S.mz : null, pode = !A.exemplo && S.sample && !S.iaNegada && !ocupado();
  const cfg = mzCfg(A, pc.n, c), k = h(mzChave(A.id, pc.n));
  const sel = (campo, ops, v, rot) => `<div class="f"><label for="mz-${campo}-${pc.n}">${rot}</label><select id="mz-${campo}-${pc.n}" data-mz="${campo}" data-k="${k}">${Object.entries(ops).map(([o, t]) => `<option value="${h(o)}"${String(o) === String(v) ? ' selected' : ''}>${h(t)}</option>`).join('')}</select></div>`;
  const temas = Object.fromEntries(Object.entries(TEMAS_AV).map(([t, T]) => [t, T.nome]));
  const desc = m ? `<p style="margin:0"><b>${h(m.nome || 'Lugar do capítulo')}.</b> ${tx(m.descricao)}</p>` : `<p class="muted" style="margin:0">O Claude não marcou um lugar explorável neste capítulo. Mesmo assim, dá para criar uma masmorra para ele.</p>`;
  const prog = z ? (z.st === 'run'
      ? `<div class="row" aria-live="polite"><span class="st run">Gerando</span><span class="small muted" id="mz-chars">${z.chars ? fmt(z.chars) + ' caracteres recebidos' : 'o QG desenhou a planta; o Claude está vestindo as salas…'}</span><button class="btn sm danger" data-act="av-mz-parar">Parar</button></div>`
      : `<p class="small" style="color:var(--red);margin:0" role="alert">${h(z.erro)}</p>`) : '';
  const form = A.exemplo ? '<p class="muted small" style="margin:0">Nas aventuras criadas por você, aqui aparece o botão para criar a masmorra deste capítulo.</p>'
    : `<div class="form">${sel('tema', temas, cfg.tema, 'Tema')}${sel('tamanho', TAMS, cfg.tamanho, 'Tamanho')}${TEMAS_AV[cfg.tema] && TEMAS_AV[cfg.tema].aberto ? '' : sel('andares', {1:'1 andar', 2:'2 andares', 3:'3 andares'}, cfg.andares, 'Andares')}${selGrupo(cfg, pc.n, k)}</div>
      ${grupoInfo(cfg)}
      <div class="row"><button class="btn${existe ? '' : ' pri'}" data-act="av-mz-criar" data-n="${pc.n}"${pode ? '' : ' disabled'}>${existe ? 'Criar outra masmorra' : 'Criar masmorra'}</button>
      ${existe ? `<button class="btn pri" data-act="av-mz-abrir" data-n="${pc.n}">Abrir “${h(X.nome(mid))}”</button>` : ''}</div>
      <p class="muted small" style="margin:0">O QG desenha a planta e o Claude dá nome e descrição às salas, com ${cbs.length === 1 ? 'o combate' : 'os ' + cbs.length + ' combates'} deste capítulo dentro dela${cbs.length ? ' (o principal fica na sala do chefe)' : ''}. Usa mais um pedido ao Claude, uns 5 a 10 mil tokens.</p>`;
  return `<h3>Masmorra</h3><div class="combate">${desc}${m && m.combates.length ? `<p class="small muted" style="margin:0">Combates que acontecem lá: ${m.combates.map(h).join(', ')}.</p>` : ''}${form}${prog}</div>`;
}

/* ================= início (chamado pela Mesa) ================= */
let unsubs = [];
function papel(){
  const pode = M.podeMestrar();
  if (pode && S.dbRaw && !unsubs.length){ S.db = S.dbRaw; S.carregou = false; assinar(); }
  if (!pode && unsubs.length){ unsubs.forEach(u => { try { typeof u === 'function' && u(); } catch {} }); unsubs = []; S.lista = {}; S.caps = {}; S.db = null; S.tela = 'lista'; }
}
function start(db){
  S.dbRaw = db || null;
  if (!db){ S.semDb = true; S.carregou = true; }
  if (window.claude && typeof window.claude.use === 'function'){
    Promise.resolve(window.claude.use('sample')).then(x => { S.sample = x; S.semIa = !x; render(); }, () => { S.semIa = true; render(); });
    Promise.resolve(window.claude.use('downloads')).then(x => { S.dl = x; render(); }, () => {});
  } else S.semIa = true;
  papel();
}
/* aventura a partir de um pedido de trabalho da aba Loja (pedido de 24/12): o = {titulo, texto, paga, onde, nivel, sessoes, jogadores}.
   Cria e começa a gerar na hora (como "Gerar aventura"); devolve {id} ou {erro}. */
function daPedido(o){
  if (S.iaNegada) return {erro:'O Claude não foi liberado para esta página. Libere no menu de permissões do QG e recarregue.'};
  if (!S.sample) return {erro:'O gerador de aventuras precisa do Claude: só funciona dentro do claude.ai.'};
  if (ocupado()) return {erro:'Já há uma aventura sendo gerada. Espere terminar (ou pare) na aba Aventuras.'};
  const titulo = String(o.titulo || 'Pedido').trim().slice(0, 80);
  const params = {historia:String(o.texto || '').trim().slice(0, 2000), jogadores:clamp(int(o.jogadores, 4), 1, 8), nivel:clamp(int(o.nivel, 1), 1, 20), sessoes:clamp(int(o.sessoes, 2), 1, 8),
    fidelidade:'livre', papel:PAPEIS[0], obs:String(o.obs || '').trim().slice(0, 1000), pedido:{titulo, paga:String(o.paga || ''), onde:String(o.onde || ''), tipo:String(o.tipo || '')}};
  const id = 'av' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const A = {id, titulo, params, plano:null, fichas:null, criada:Date.now(), atualizada:Date.now()};
  S.tela = 'ver'; S.atual = id; S.msg = '';
  salvarAv(A).then(() => { render(); gerar(id); }, x => { S.msg = 'Não consegui salvar a aventura (' + (x.code || x.message) + ').'; render(); });
  return {id};
}
/* aventuras com plano, para virarem pedidos nas lojas (pedido de 24/12); null enquanto a lista não chegou */
function prontas(){
  if (!S.carregou) return null;
  return Object.values(S.lista).filter(A => A && !A.exemplo && A.plano && A.params).map(A => ({id:A.id, titulo:A.titulo || A.plano.titulo || 'Aventura', nivel:A.params.nivel, sessoes:A.params.sessoes,
    historia:String(A.params.historia || ''), pedido:A.params.pedido || null, gancho:String(A.plano.gancho || ''), contratante:String((A.plano.contratante || {}).nome || '')}));
}
function abrir(id){ if (!S.lista[id]) return false; S.tela = 'ver'; S.atual = id; S.msg = ''; return true; }

/* ================= masmorra a partir de um pedido da aba Loja (pedido de 24/12) =================
   Trabalhos curtos não precisam de uma aventura inteira. O QG desenha a planta (gerador de masmorras) e, com o Claude (o.ia),
   ele dá nome e descrição às salas a partir do pedido e pode trocar os monstros por outros que combinem; sem o Claude, o pedido
   vira o nome e o gancho. A masmorra guarda o pedido (d.pedido), e a loja mostra "Abrir masmorra pronta". */
const temIa = () => !!S.sample && !S.iaNegada;
const ganchoPed = pd => (pd.texto + (pd.paga ? ' Recompensa: ' + pd.paga + '.' : '')).trim();
/* monstros citados no pedido ("ratos gigantes" -> Rato Gigante), para a lista das trocas */
const plurais = w => [w, w + 's', w + 'es', w.replace(/ao$/, 'oes'), w.replace(/l$/, 'is')];
function citadosNoPedido(txt){
  const W = new Set(norm(txt).split(/[^a-z0-9]+/).filter(Boolean));
  return MON.filter(m => !m.hb && !foraSorteio(m) && m.xp > 0).filter(m => {
    const ws = norm(m.pt).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !['dos', 'das', 'com'].includes(w));
    return ws.length && ws.every(w => plurais(w).some(x => W.has(x))); });
}
function promptPedMz(d, xs){
  const p = d.params, pd = d.pedido, B = orc(p.nivel, p.jogadores), T = TEMAS_AV[p.tema];
  const perm = [...new Map([...citadosNoPedido(pd.titulo + ' ' + pd.texto), ...X.pool(p.tema)].filter(x => x.xp > 0 && x.xp <= B[2]).map(x => [x.en, x])).values()];
  return `Você é um mestre de RPG de mesa da 5ª edição preparando uma masmorra curta a partir de um pedido de trabalho que o grupo encontrou. Escreva em português do Brasil.

## O pedido de trabalho (a base da masmorra)
"${pd.titulo}". ${pd.texto}
Recompensa oferecida: ${pd.paga || 'a combinar'}. Onde o grupo encontrou o pedido: ${pd.onde || 'numa loja da cidade'}.
Grupo de ${p.jogadores} jogadores, nível ${p.nivel}. É um trabalho curto, para uma sessão.

## A planta (já desenhada pelo QG; tema ${T.nome})
A sala 1 é a entrada. A sala do chefe é o fim da masmorra. O chefe sorteado: ${d.vilao}${d.chefe && d.chefe.b ? ', ' + d.chefe.b : ''}.
${xs.map(linhaMz).join('\n')}

## O que fazer
Faça desta masmorra o lugar onde o trabalho acontece e dê a cada sala um nome e uma descrição que combinem com o pedido.
- "desc": 1 a 3 frases sobre o que os personagens veem ao entrar. Os jogadores leem este texto: não revele segredos, armadilhas nem quem está escondido.
- "notas": só para o mestre: o que a sala tem a ver com o pedido (pistas, PNJs, segredos, o que o contratante quer de volta). Pode ficar vazio.
- "comport": nas salas com monstros, o que eles fazem quando o grupo chega e como lutam.
- Nas salas com "monstros sorteados", inclusive a do chefe, você pode trocar os monstros por outros da lista abaixo que façam mais sentido no pedido, com XP parecido (de 60% a 140% do total da sala). Para manter os sorteados, deixe "inimigos" fora.
- O alvo do pedido (a criatura, o líder, o objeto ou a pessoa a resgatar) fica na sala do chefe. Dê ao chefe um nome em "chefe".
- Os jogadores usam os próprios personagens: quem fez o pedido é o contratante e não resolve o trabalho no lugar deles.
- Tudo é original: não use nomes, lugares nem personagens de livros, filmes ou jogos.
- Responda uma entrada para cada sala da planta, com o mesmo "ref". Não crie salas novas.

## Criaturas permitidas nas trocas (nome em inglês · ND · XP cada)
${perm.map(x => `${x.en} · ND ${x.cr} · ${x.xp} XP`).join('\n')}

## Formato
Responda somente com um objeto JSON, sem texto antes ou depois:
{"nome": "nome da masmorra", "gancho": "1 a 2 frases, para os jogadores: o trabalho e por que o grupo vem até aqui", "chefe": "nome do chefe", "salas": [{"ref": "1", "nome": "", "desc": "", "notas": "", "comport": "", "inimigos": [{"nome": "Giant Rat", "qtd": 3}]}]}`;
}
function aplicarPedMz(d, xs, r){
  r = r && typeof r === 'object' && !Array.isArray(r) ? r : {};
  const por = {}; arr(r.salas).forEach(x => { if (x && x.ref != null) por[String(x.ref).trim()] = x; });
  const p = d.params, B = orc(p.nivel, p.jogadores), limpa = t => str(t).replace(/\[\s*inventad[oa]\s*\]/gi, '').replace(/\s{2,}/g, ' ').trim();
  let chefeNovo = null;
  xs.forEach(x => {
    const s = x.s, q = por[x.ref] || {};
    if (limpa(q.nome)) s.nome = limpa(q.nome).slice(0, 80);
    if (limpa(q.desc)) s.desc = limpa(q.desc);
    s.notas = limpa(q.notas);
    if (!s.encontro) return;
    const qi = arr(q.inimigos), e = qi.length ? encDe(qi, p.nivel, p.jogadores, [], '') : null, xp0 = s.encontro.xp || 0;
    /* troca só com XP parecido (de 60% a 140% do sorteado) e dentro do orçamento Alto (o chefe pode ficar no XP dele) */
    if (e && e.grupos.length === qi.length && e.xp <= Math.max(B[2], s.tipo === 'chefe' ? xp0 : 0) && e.xp >= xp0*.6 && e.xp <= xp0*1.4){
      e.comport = limpa(q.comport) || s.encontro.comport; s.encontro = e; if (s.tipo === 'chefe') chefeNovo = e; }
    else if (limpa(q.comport)) s.encontro.comport = limpa(q.comport);
  });
  d.nome = limpa(r.nome).slice(0, 80) || d.pedido.titulo;
  d.gancho = limpa(r.gancho) || ganchoPed(d.pedido);
  const ch = limpa(r.chefe).slice(0, 60);
  if (chefeNovo){ const g = [...chefeNovo.grupos].sort((a, b) => b.xp - a.xp)[0]; d.chefe = null; d.vilao = ch || (g ? g.pt : d.vilao); }
  else if (ch){ d.vilao = ch; if (d.chefe) d.chefe.nome = ch; }
}
/* o = {titulo, texto, paga, onde, tipo, nivel, jogadores, tema, tamanho, grupo, ia}; cb = {signal, onText(n)}. Promessa de {id, nome}; erro = {erro}. */
async function mzDePedido(o, cb){
  cb = cb || {};
  const ia = !!o.ia;
  if (ia && S.iaNegada) throw {erro:'O Claude não foi liberado para esta página. Libere no menu de permissões do QG e recarregue, ou desmarque a opção do Claude.'};
  if (ia && !S.sample) throw {erro:'Descrever as salas precisa do Claude: só funciona dentro do claude.ai. Desmarque a opção para o QG gerar sozinho.'};
  const titulo = String(o.titulo || 'Pedido').trim().slice(0, 80), texto = String(o.texto || '').trim().slice(0, 600);
  const d = X.gerar({tema:TEMAS_AV[o.tema] ? o.tema : 'caverna', tamanho:TAMS[o.tamanho] ? o.tamanho : 'pequena', andares:1, nivel:clamp(int(o.nivel, 3), 1, 20), jogadores:clamp(int(o.jogadores, 4), 1, 8),
    campanha:String(o.grupo || ''), ritmo:'padrao', itens:'normal', semente:'ped-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nome:''});
  d.pedido = {titulo, texto, paga:String(o.paga || ''), onde:String(o.onde || ''), tipo:String(o.tipo || ''), ia};
  if (ia){
    const xs = salasMz(d); let r;
    try { r = await S.sample.json(promptPedMz(d, xs), {modelTier:S.form.tier === 'default' ? 'default' : 'complex', cache:false, signal:cb.signal,
      onText:({text}) => { try { if (cb.onText) cb.onText(text.length); } catch {} }}); }
    catch (e){
      if (e?.code === 'not_granted') S.iaNegada = true;
      throw {erro:e?.code === 'cancelled' ? 'Geração parada. Nada foi salvo.' : e?.code ? msgErro(e).replace(/([Cc])lique em Continuar( para tentar de novo| para seguir)?/, (_, c) => (c === 'C' ? 'T' : 't') + 'oque em Gerar masmorra para tentar de novo')
        : 'Erro ao falar com o Claude: ' + (e?.message || e)};
    }
    aplicarPedMz(d, xs, r);
  } else { d.nome = titulo; d.gancho = ganchoPed(d.pedido); }
  try { const id = await X.guardar(d); return {id, nome:d.nome}; }
  catch (e){ throw {erro:'Não consegui salvar a masmorra (' + (e?.code || e?.message || e) + ').'}; }
}
return {view, start, papel, reindexar, daPedido, prontas, abrir, mzDePedido, temIa, _teste:{S, EXEMPLO, criarMz, avtK, promptPedMz, citadosNoPedido, recompensasTxt}}; /* _teste: só para TESTES/casos */
};
