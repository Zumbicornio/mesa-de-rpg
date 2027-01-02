/* Mesa de RPG — aba Homebrew (só mestres). Carregado antes do script principal (separado para a página caber na revisão de compartilhamento).
   Aqui só fica a função; o mesa.html a chama no mesmo lugar de antes: const HB = window.MESA_HB(MESA_API, MAS.hb, AV); */
/* ================= HOMEBREW (aba só de mestres) =================
   O mestre manda prints (vários), texto colado ou o link da fonte; o Claude lê a ficha, traduz e diz de onde ela veio.
   O mestre revisa e salva na coleção "homebrew". Os monstros e itens entram nas listas da Mesa (MAS.hb.aplicar):
   monstros nos temas escolhidos (ou só como chefe), itens nos tesouros da raridade. Todo item do catálogo tem fonte. */
window.MESA_HB = function(M, X, AVm){
const $ = s => document.querySelector(s);
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr = x => Array.isArray(x) ? x : [];
const str = x => (x === null || x === undefined) ? '' : String(x).trim();
const fmt = n => Number(n || 0).toLocaleString('pt-BR');
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'x';
const render = () => M.render();
const RARS = {comum:'Comum', incomum:'Incomum', rara:'Rara', muitorara:'Muito rara', lendaria:'Lendária'};
const RAR_PL = {comum:'comuns', incomum:'incomuns', rara:'raros', muitorara:'muito raros', lendaria:'lendários'};
const CRS = Object.keys(X.CRXP);
const ATR = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'];
const mod = v => { const m = Math.floor((v - 10) / 2); return (m >= 0 ? '+' : '−') + Math.abs(m); };
const DEMO = 'mesa-homebrew-demo';

const formVazio = () => ({tipo:'monstro', imgs:[], texto:'', link:'', fonte:'', soChefe:false, soSalas:false});
const UM = {monstro:'um monstro', item:'um item mágico', armadilha:'uma armadilha', perigo:'um perigo (de ambiente ou de masmorra)', classe:'uma classe de personagem', subclasse:'uma subclasse de personagem', talento:'um talento de personagem', antecedente:'um antecedente de personagem', especie:'uma espécie de personagem'};
const ORDEM = {monstro:0, item:1, armadilha:2, perigo:3, classe:4, subclasse:5, talento:6, antecedente:7, especie:8};
/* classes, subclasses e talentos: vão para as fichas (aplicarHbRegras) */
const REGRA_T = {classe:1, subclasse:1, talento:1, antecedente:1, especie:1};
/* conteúdo de personagem com "descrição simples" (modo guiado da criação de ficha) */
const DESC_T = {classe:1, subclasse:1, talento:1, antecedente:1, especie:1};
const AVISO_PRIV = '<p class="notice hb-priv" role="note"><b>🔒 Conteúdo privado desta mesa.</b> O que você cadastra aqui só aparece neste QG (para você e os seus jogadores). Não vai para outras mesas e não entra nas fichas exportadas. Não publique texto de livros fora desta mesa.</p>';
const CLS_EN = {barbaro:'barbarian', bardo:'bard', bruxo:'warlock', clerigo:'cleric', druida:'druid', feiticeiro:'sorcerer', guerreiro:'fighter', ladino:'rogue', mago:'wizard', monge:'monk', paladino:'paladin', patrulheiro:'ranger'};
const classesLista = () => Object.entries(CLASSES).map(([k, c]) => ({k, nome:c.nome, hb:!!c.hb}));
const classeDe = v => { const n = norm(v).replace(/^classe\s+(d[eo]\s+)?/, ''); if (!n) return ''; const L = classesLista();
  return (L.find(c => c.k === str(v)) || L.find(c => norm(c.nome) === n) || L.find(c => CLS_EN[c.k] === n) || L.find(c => n.includes(norm(c.nome))) || {}).k || ''; };
const classeNome = k => (CLASSES[k] && !(CLASSES[k] === HB_CLS_VAZIA)) ? CLASSES[k].nome : 'classe que não existe mais';
const periciaDe = v => { const n = norm(v); return (SKILLS.find(s => norm(s[1]) === n || s[0] === n) || [])[0] || ''; };
const MAGIA_T = {'':'Não conjura', total:'Conjurador completo (como Mago)', meia:'Meio conjurador (como Paladino)', pacto:'Magia de Pacto (como Bruxo)'};
const CAT_T = {origem:'Origem', geral:'Geral (nível 4+)', estilo:'Estilo de luta', epica:'Dádiva épica (nível 19+)'};
/* características em cartões (contador de usos), lista de magias e sempre preparadas: mesa-classes-hb.js */
const HC = window.MESA_HBC;
const nomeDe = x => x.tipo === 'monstro' ? x.pt : x.nome;
const S = {tela:'catalogo', filtro:'todos', lista:{}, carregou:false, aviso:'', msg:'', erro:'', db:null, sample:null, lim:null,
  form:formVazio(), ger:null, rev:null, apagar:null, aberto:null, salvando:false};

/* ---------- dados ---------- */
function aplicar(){ X.aplicar(S.lista); if (AVm && AVm.reindexar) AVm.reindexar(); }
function lerDemo(){ try { return JSON.parse(localStorage.getItem(DEMO) || '{}') || {}; } catch { return {}; } }
function gravarDemo(){ try { const o = {}; Object.values(S.lista).forEach(x => { const {id, ...r} = x; o[id] = r; }); localStorage.setItem(DEMO, JSON.stringify(o)); } catch {} }
async function salvarDoc(id, doc){
  S.lista = {...S.lista, [id]:{id, ...doc}};
  if (S.db) await S.db.collection('homebrew').doc(id).set(doc); else gravarDemo();
  aplicar();
}
async function excluirDoc(id){
  const novo = {...S.lista}; delete novo[id]; S.lista = novo;
  if (S.db) await S.db.collection('homebrew').doc(id).delete(); else gravarDemo();
  aplicar();
}

/* ---------- Claude ---------- */
const ERROS = {
  not_granted:'O Claude não foi liberado para esta página. Permita o uso do Claude no menu de permissões do QG, ou preencha à mão.',
  sampling_disabled:'O Claude não está disponível nesta conta. Use Preencher à mão.',
  rate_limited:'Limite de uso do Claude atingido por agora. Espere um pouco e tente de novo.',
  refused:'O Claude recusou o pedido. Confira o material enviado e tente de novo.',
  invalid_json:'A resposta veio num formato que a página não entendeu. Tente de novo.',
  prompt_too_large:'O texto colado é grande demais. Mande só a ficha do monstro ou do item.',
  images_unavailable:'Esta visualização não consegue enviar imagens ao Claude. Cole o texto da ficha no campo de texto.',
  image_rejected:'O Claude não aceitou uma das imagens (formato, tamanho ou quantidade). Use PNG, JPG ou WebP.',
  session_expired:'Sua sessão expirou. Entre de novo no claude.ai e recarregue a página.',
  empty_completion:'O Claude não respondeu nada. Tente de novo.'
};
const msgErro = e => ERROS[e && e.code] || (e && e.code === 'cancelled' ? 'Leitura parada.' : 'Falha ao falar com o Claude (' + h((e && (e.code || e.message)) || 'erro') + '). Tente de novo.');

function prompt(f){
  const temas = Object.entries(X.temas()).map(([k, t]) => `${k} (${t.nome}${t.aberto ? ', ao ar livre' : ''})`).join(', ');
  const mat = [];
  if (f.imgs.length) mat.push(`- ${f.imgs.length === 1 ? '1 imagem anexada (print da ficha)' : f.imgs.length + ' imagens anexadas, na ordem em que o mestre enviou; podem ser partes da mesma ficha (continue de uma para a outra)'}`);
  if (str(f.texto)) mat.push('- Texto colado pelo mestre:\n"""\n' + str(f.texto).slice(0, 12000) + '\n"""');
  if (str(f.link)) mat.push('- Link de onde o conteúdo veio (você não consegue abrir; use só o endereço como pista da fonte): ' + str(f.link).slice(0, 500));
  if (str(f.fonte)) mat.push('- Fonte informada pelo mestre: ' + str(f.fonte).slice(0, 200));
  const mon = f.tipo === 'monstro', arm = f.tipo === 'armadilha', per = f.tipo === 'perigo';
  const it = f.tipo === 'item', imgFmt = (mon || it) && f.imgs.length ? ', "imagem": {"print": 1, "caixa": [0.05, 0.1, 0.5, 0.6]}' : '';
  const fonteFmt = '"fonte": {"nome": "", "pagina": "", "certeza": "alta, media ou baixa", "como": "uma frase dizendo como identificou"}';
  const cls = f.tipo === 'classe', scl = f.tipo === 'subclasse', tal = f.tipo === 'talento', ant = f.tipo === 'antecedente', esp = f.tipo === 'especie';
  const feitos = '"caracteristicas": [[nível de 1 a 20, "Nome da característica", "o que ela faz, completo"], ...]';
  const formato = ant
    ? `{"nome": "nome em português", "original": "nome original, como está na fonte", "atributos": ["as três siglas de atributo que o antecedente pode aumentar (FOR DES CON INT SAB CAR)"], "pericias": ["as duas perícias, em português"], "talento": "nome do talento de origem em português", "equipamento": "o equipamento inicial, em uma linha", ${fonteFmt}}`
    : esp
    ? `{"nome": "nome em português", "original": "nome original, como está na fonte", "tamanho": "Pequeno, Médio ou Grande", "deslocamento": "deslocamento em pés, só o número", "tracos": [["Nome do traço", "o que ele faz, completo"], ...], ${fonteFmt}}`
    : cls
    ? `{"nome": "nome em português", "original": "nome original, como está na fonte", "dado": dado de vida só o número (6, 8, 10 ou 12), "saves": ["os dois atributos de salvaguarda, em siglas FOR DES CON INT SAB CAR"], "pericias": ["perícias que a classe pode escolher, com os nomes oficiais em português"], "nPericias": quantas perícias escolhe, "armaduras": "treino com armaduras, ex.: Leves, médias e escudos (ou Nenhuma)", "armas": "simples ou marciais (marciais = simples e marciais)", "magia": {"tipo": "nenhuma, total, meia ou pacto", "atributo": "sigla do atributo de conjuração, ou vazio"}, "truques": [truques conhecidos no nível 1, no nível 4 e no nível 10], ${feitos}, ${fonteFmt}}`
    : scl
    ? `{"nome": "nome em português", "original": "nome original, como está na fonte", "classe": "nome da classe base em português, ex.: Mago", ${feitos}, ${fonteFmt}}`
    : tal
    ? `{"nome": "nome em português", "original": "nome original, como está na fonte", "categoria": "origem, geral, estilo ou epica", "atributos": ["siglas dos atributos que o talento pode aumentar em +1, ou vazio"], "prereq": {"atributos": ["siglas, se o pré-requisito for um atributo mínimo"], "minimo": 13, "conjurador": false, "outro": "outro pré-requisito, em texto, ou vazio"}, "repetivel": false, "texto": "o que o talento faz, completo; um benefício por linha, começando com •", ${fonteFmt}}`
    : per
    ? `{"nome": "nome em português", "original": "nome original, como está na fonte", "descricao": "como o perigo é e onde costuma estar", "efeito": "o que acontece com quem entra em contato, com salvaguardas, CDs e dano", "cd": "CD para perceber ou identificar o perigo, só o número, ou vazio", "lidar": "como evitar, destruir ou remover, se a fonte disser, ou vazio", "niveis": [nível mínimo, nível máximo do grupo, de 1 a 20], "temas": ["chaves dos temas"], ${fonteFmt}}`
    : arm
    ? `{"nome": "nome em português", "original": "nome original, como está na fonte", "gatilho": "o que dispara a armadilha", "efeito": "o que acontece, com salvaguardas, CDs e dano", "cd": "CD para perceber e desarmar, só o número, ou vazio", "desarmar": "como desarmar, se a fonte disser, ou vazio", "temas": ["chaves dos temas"], ${fonteFmt}}`
    : mon
    ? `{"pt": "nome em português", "en": "nome original, como está na fonte", "cr": "Nível de Desafio só com o número: 0, 1/8, 1/4, 1/2, 1 a 30", "tipo": "Tamanho, tipo e tendência, ex.: Médio Morto-Vivo, Neutro e Mau", "ca": "16", "pv": "45 (6d10+12)", "desl": "9 m, voo 18 m", "ini": "+2 (12), ou vazio", "atr": [FOR, DES, CON, INT, SAB, CAR], "info": [["Salvaguardas", "..."], ["Perícias", "..."], ["Resistências", "..."], ["Imunidades", "..."], ["Sentidos", "..."], ["Idiomas", "..."]], "linhas": ["— Traços —", "Nome do traço. Texto.", "— Ações —", "Ataque Múltiplo. Texto.", "Nome do ataque. Corpo a corpo +5 (1,5 m). Acerto: 8 (1d10+3) Perfurante."], "temas": ["chaves dos temas"], "fonte": {"nome": "", "pagina": "", "certeza": "alta, media ou baixa", "como": "uma frase dizendo como identificou"}${imgFmt}}`
    : `{"nome": "nome em português", "original": "nome original, como está na fonte", "raridade": "comum, incomum, rara, muitorara, lendaria ou artefato", "categoria": "ex.: Arma (espada longa), Anel, Poção, Item Maravilhoso", "sint": "Exige sintonia (e por quem), ou vazio se não exige", "linhas": ["Nome da propriedade. Texto.", "..."], "usos": quantas vezes por dia o item pode ser usado (cargas que voltam ao amanhecer ou num descanso longo), só o número, 0 se não tiver, "arma": null se o item não for uma arma; se for, {"base": "chave da arma comum em que ela se baseia (${Object.keys(X.armas().lista).join(', ')}) ou custom se não houver", "bonus": bônus mágico no ataque e no dano (0, 1, 2 ou 3), "dado": "dado de dano, ex.: 1d8 (só para custom)", "dano": "tipo de dano em português (só para custom)", "categoria": "simples ou marcial (só para custom)", "distancia": true se for arma à distância, "propriedades": ["propriedades em português, ex.: acuidade, leve, versátil (só para custom)"], "versatil": "dado com duas mãos, se versátil (só para custom)", "alcance": "alcance em pés, ex.: 80/320 (só para custom)"}, "acao": null se o item não causa dano por conta própria (armas comuns também ficam null: o ataque delas já vem de "arma"); se o item solta um ataque ou um efeito com dano (varinha, cajado, fogo alquímico), {"tipo": "ataque" ou "resistencia", "nome": "nome curto da ação, ex.: Raio de Fogo", "bonus": bônus para acertar (só para ataque), "atributo": "FOR, DES, CON, INT, SAB ou CAR (só para resistência)", "cd": CD da resistência (só para resistência), "dano": "dado de dano, ex.: 8d6 ou 2d6+3", "tipoDano": "um de: ${X.armas().danos.join(', ')}", "metade": true se quem passa na resistência leva metade do dano, "alcance": alcance em metros, só o número (a fonte em pés: divida por 5 e multiplique por 1,5; 1.5 se for toque ou corpo a corpo; 0 se não disser)}, "municao": null se o item não for munição; se for (flechas, virotes, balas, agulhas), {"tipo": "flecha, virote, funda, agulha, bala ou qualquer", "bonus": bônus mágico no ataque e no dano (0, 1, 2 ou 3), "dano": "dano extra ao acertar, ex.: 1d6 (vazio se não tiver)", "tipoDano": "um de: ${X.armas().danos.join(', ')}", "area": null se o dano extra for só no alvo; se explodir em área, {"forma": "esfera, cilindro ou cubo", "tamanho": metros (raio, ou o lado do cubo), "atributo": "FOR, DES, CON, INT, SAB ou CAR", "cd": CD da resistência, "metade": true se quem passa leva metade}}, "fonte": {"nome": "", "pagina": "", "certeza": "alta, media ou baixa", "como": "uma frase dizendo como identificou"}${imgFmt}}`;
  const oQue = ant ? 'a descrição do antecedente' : esp ? 'a descrição da espécie' : mon ? 'a ficha do monstro' : arm ? 'a descrição da armadilha' : per ? 'a descrição do perigo' : cls ? 'a descrição da classe' : scl ? 'a descrição da subclasse' : tal ? 'a descrição do talento' : 'a descrição do item', ser = mon ? 'a ficha de um monstro' : arm ? 'uma armadilha' : per ? 'um perigo' : cls ? 'uma classe' : scl ? 'uma subclasse' : tal ? 'um talento' : 'um item';
  const passo3 = cls ? 'Em "caracteristicas", ponha uma entrada para cada característica da tabela da classe, com o nível em que ela é ganha (inclua as que se repetem com nome diferente, mas não a escolha de subclasse nem as Melhorias de Atributo, que a Mesa já trata). Se a característica melhora em níveis mais altos, explique no próprio texto. Em "truques", use 0 se a classe não conhece truques.'
    : scl ? 'Em "caracteristicas", ponha uma entrada para cada característica da subclasse, com o nível em que ela é ganha. Se a característica melhora em níveis mais altos, explique no próprio texto.'
    : tal ? 'Em "categoria": origem (talentos de antecedente, nível 1), geral (pré-requisito nível 4), estilo (Estilo de Luta) ou epica (Dádiva Épica, nível 19). Em "atributos", só os que o próprio talento aumenta; se for qualquer um, ponha as seis siglas. Não repita o aumento de atributo nem o pré-requisito no "texto".' : '';
  return `Você ajuda um mestre de RPG da 5ª edição (regras de 2024) a cadastrar ${UM[f.tipo] || UM.monstro} no QG do Aventureiro dele.

## Material
${mat.join('\n')}

## O que fazer
1. Leia ${oQue} e transcreva todo o conteúdo em português do Brasil, com os termos oficiais da 5ª edição (regras de 2024) em português (Classe de Armadura, Pontos de Vida, Vantagem, Ação Bônus, Reação, salvaguarda, Força, Destreza, Constituição, Inteligência, Sabedoria, Carisma, condições e tipos de dano com inicial maiúscula). Converta distâncias para metros (5 pés = 1,5 m).
2. Não invente nada. Se uma parte estiver ilegível ou cortada, escreva [ilegível] no lugar. Se o material não for ${ser}, devolva os campos vazios e explique em fonte.como.
3. ${passo3 ? passo3 : per ? 'Em "descricao", diga como o perigo é (aparência, onde fica). Em "efeito", escreva em texto corrido o que acontece (salvaguardas, CDs, dano, condições, duração). Em "cd", ponha só o número da CD para perceber ou identificar o perigo; as outras CDs ficam no efeito. Se a fonte disser como evitar, destruir ou remover (ex.: fogo, luz do sol, frio), explique em "lidar". Em "niveis", ponha a faixa de níveis do grupo para a qual a fonte indica o perigo (se ela disser como escalar para níveis mais altos, vá até 20; se não disser nada, use [1, 20]); se houver tabela de níveis mais altos, inclua os valores dela no efeito.' : arm ? 'Em "efeito", escreva em texto corrido o que acontece (salvaguardas, CDs, dano, condições, duração). Em "cd", ponha só o número da CD para perceber ou desarmar a armadilha; as outras CDs ficam no efeito. Se a fonte disser como desarmar, explique em "desarmar".' : 'Cada linha de "linhas" começa com o nome do traço, ação ou propriedade seguido de ponto. Use linhas de seção como "— Ações —" quando a ficha tiver seções.'}
4. Fonte: diga de onde o conteúdo foi tirado (livro, suplemento, revista, site ou autor). Use logotipos, rodapé, número de página, marca d'água, o estilo da diagramação, o endereço do link e o seu conhecimento. Dê a página só se ela aparecer no material ou se você tiver certeza. Se não conseguir identificar, use o nome do site do link; sem link, escreva "Homebrew (fonte não identificada)" com certeza baixa. Se o mestre informou a fonte, use a dele.
${mon || arm || per ? `5. Escolha de 1 a 3 temas de masmorra em que ${mon ? 'esta criatura' : arm ? 'esta armadilha' : 'este perigo'} faz sentido, usando só estas chaves: ${temas}.\n` : ''}${(mon || it) && f.imgs.length ? `${mon ? 6 : 5}. Se algum print mostrar a ilustração ${mon ? 'da criatura' : 'do item'} (desenho ou arte), diga em qual print ela está (1 = o primeiro) e a caixa que contém só a ilustração, em frações da largura e da altura da imagem: [esquerda, topo, direita, base], de 0 a 1. Sem ilustração, use "print": 0.\n` : ''}
## Formato
Responda somente com um objeto JSON, sem texto antes ou depois:
${formato}`;
}
const crDe = v => { const m = str(v).replace(/^nd\s*/i, '').match(/^(\d+\/\d+|\d+)/); return m && X.CRXP[m[1]] != null ? m[1] : ''; };
const certeza = v => { const n = norm(v); return n.startsWith('alt') ? 'alta' : n.startsWith('med') ? 'media' : n.startsWith('baix') ? 'baixa' : ''; };
function fonteDe(r, f){
  const o = r && typeof r.fonte === 'object' && r.fonte ? r.fonte : {};
  return {nome:str(o.nome) || str(f.fonte), pagina:str(o.pagina), link:str(f.link), certeza:certeza(o.certeza), como:str(o.como)};
}
/* chave da imagem: monstro pelo nome original, item pelo nome (X.img.item) */
const imgK = x => x.tipo === 'item' ? X.img.item(x.nome) : (x.en || x.pt);
/* imagem do monstro ou do item na revisão: modo recorte (de um print), arquivo, atual (já salva) ou nenhuma */
/* jogadores: monstro começa escondido; item (e arma) começa visível */
function imgInicial(r, f, jog = false){
  const im = r && r.imagem && typeof r.imagem === 'object' ? r.imagem : null, n = parseInt(im && im.print, 10);
  const cx = im && Array.isArray(im.caixa) && im.caixa.length === 4 && im.caixa.every(v => Number.isFinite(+v)) ? im.caixa.map(Number) : null;
  if (f.imgs.length && n >= 1 && n <= f.imgs.length && cx && cx[2] > cx[0] && cx[3] > cx[1]){
    const m = .02; /* folga para não cortar a borda da arte */
    return {modo:'recorte', i:n - 1, caixa:[Math.max(0, cx[0] - m), Math.max(0, cx[1] - m), Math.min(1, cx[2] + m), Math.min(1, cx[3] + m)], achou:true, jogadores:jog, arquivo:null};
  }
  return {modo:'nenhuma', i:0, caixa:[0, 0, 1, 1], achou:false, jogadores:jog, arquivo:null};
}
function revDe(r, f){
  r = r && typeof r === 'object' ? r : {};
  const sigla = L => ATR.filter(a => arr(L).map(v => str(v).toUpperCase()).includes(a));
  if (f.tipo === 'classe'){
    const mt = norm(r.magia && r.magia.tipo), tipo = mt.startsWith('tot') || mt.startsWith('comp') ? 'total' : mt.startsWith('mei') ? 'meia' : mt.startsWith('pac') ? 'pacto' : '';
    const ab = str(r.magia && r.magia.atributo).toUpperCase(), tr = arr(r.truques).map(v => parseInt(v, 10) || 0);
    return {tipo:'classe', nome:str(r.nome), original:str(r.original), dado:[6, 8, 10, 12].includes(+r.dado) ? String(+r.dado) : '', saves:sigla(r.saves).slice(0, 2),
      pericias:[...new Set(arr(r.pericias).map(periciaDe).filter(Boolean))], nPericias:str(r.nPericias).match(/^\d$/) ? str(r.nPericias) : '2',
      armaduras:str(r.armaduras), armas:/marcia/i.test(str(r.armas)) ? 'sm' : 's', magia:tipo, magiaAb:ATR.includes(ab) ? ab : '',
      truques:tr.length === 3 && tr.some(Boolean) ? tr.join('/') : '', ...HC.magiaRev(null), feats:HC.cartoes(r.caracteristicas, 1), fonte:fonteDe(r, f)};
  }
  if (f.tipo === 'subclasse') return {tipo:'subclasse', nome:str(r.nome), original:str(r.original), classe:classeDe(r.classe), feats:HC.cartoes(r.caracteristicas, 3), sempre:[], descSimples:'', fonte:fonteDe(r, f)};
  if (f.tipo === 'antecedente') return {tipo:'antecedente', nome:str(r.nome), original:str(r.original), atributos:sigla(r.atributos).slice(0, 3), pericias:[...new Set(arr(r.pericias).map(periciaDe).filter(Boolean))].slice(0, 2),
    talento:str(r.talento), equipamento:str(r.equipamento), descSimples:'', fonte:fonteDe(r, f)};
  if (f.tipo === 'especie') return {tipo:'especie', nome:str(r.nome), original:str(r.original), tamanho:str(r.tamanho), desl:(str(r.deslocamento).match(/\d+/) || ['30'])[0],
    tracosTxt:arr(r.tracos).filter(x => Array.isArray(x) && str(x[0])).map(x => str(x[0]) + '. ' + str(x[1])).join('\n'), descSimples:'', fonte:fonteDe(r, f)};
  if (f.tipo === 'talento'){
    const c = norm(r.categoria), p = r.prereq && typeof r.prereq === 'object' ? r.prereq : {};
    return {tipo:'talento', nome:str(r.nome), original:str(r.original), categoria:c.startsWith('orig') ? 'origem' : c.startsWith('est') ? 'estilo' : c.startsWith('ep') ? 'epica' : 'geral',
      atributos:sigla(r.atributos), reqAtr:sigla(p.atributos), reqMin:parseInt(p.minimo, 10) >= 1 ? String(parseInt(p.minimo, 10)) : '13', reqMagia:!!p.conjurador, reqOutro:str(p.outro),
      repetivel:!!r.repetivel, texto:str(r.texto), fonte:fonteDe(r, f)};
  }
  if (f.tipo === 'armadilha'){
    const cd = str(r.cd).match(/\d{1,2}/);
    return {tipo:'armadilha', nome:str(r.nome), original:str(r.original), gatilho:str(r.gatilho), efeito:str(r.efeito), cd:cd ? cd[0] : '', desarmar:str(r.desarmar),
      temas:arr(r.temas).map(str).filter(t => X.temas()[t]).slice(0, 4), soSalas:!!f.soSalas, fonte:fonteDe(r, f)};
  }
  if (f.tipo === 'perigo'){
    const cd = str(r.cd).match(/\d{1,2}/);
    const nv = arr(r.niveis).map(v => parseInt(v, 10)).filter(n => n >= 1 && n <= 20);
    return {tipo:'perigo', nome:str(r.nome), original:str(r.original), descricao:str(r.descricao), efeito:str(r.efeito), cd:cd ? cd[0] : '', lidar:str(r.lidar),
      nivelMin:nv.length === 2 ? String(Math.min(...nv)) : '', nivelMax:nv.length === 2 ? String(Math.max(...nv)) : '',
      temas:arr(r.temas).map(str).filter(t => X.temas()[t]).slice(0, 4), soSalas:!!f.soSalas, fonte:fonteDe(r, f)};
  }
  if (f.tipo === 'monstro'){
    const atr = arr(r.atr).length === 6 ? arr(r.atr).map(v => str(v)) : ['', '', '', '', '', ''];
    const temas = arr(r.temas).map(str).filter(t => X.temas()[t]).slice(0, 4);
    return {tipo:'monstro', pt:str(r.pt), en:str(r.en), cr:crDe(r.cr), soChefe:!!f.soChefe, temas,
      ficha:{tipo:str(r.tipo), ca:str(r.ca), pv:str(r.pv), desl:str(r.desl), ini:str(r.ini), atr,
        infoTxt:arr(r.info).filter(x => Array.isArray(x) && str(x[0]) && str(x[1])).map(x => str(x[0]) + ': ' + str(x[1])).join('\n'),
        linhasTxt:arr(r.linhas).map(str).filter(Boolean).join('\n')},
      fonte:fonteDe(r, f), img:imgInicial(r, f)};
  }
  let rar = norm(r.raridade).replace(/\s+/g, ''), tes = true;
  if (rar.startsWith('artef')){ rar = 'lendaria'; tes = false; }
  rar = rar.startsWith('muito') ? 'muitorara' : rar.startsWith('lend') ? 'lendaria' : rar.startsWith('rar') ? 'rara' : rar.startsWith('incom') ? 'incomum' : rar.startsWith('com') ? 'comum' : '';
  return {tipo:'item', nome:str(r.nome), original:str(r.original), raridade:rar, categoria:str(r.categoria), sint:str(r.sint),
    linhasTxt:arr(r.linhas).map(str).filter(Boolean).join('\n'), tesouro:tes, fonte:fonteDe(r, f), arma:armaLida(r), acao:acaoRev(acaoLida(r)), mun:munRev(munLida(r)), usos:String(Math.max(0, Math.min(20, Math.floor(+r.usos || 0)))), img:imgInicial(r, f, true)};
}
/* arma do item lido: base pela chave, ou pelo nome da arma na categoria ("Arma (espada longa)"); bônus do campo ou do nome (+1) */
function armaLida(r){
  const A = r.arma && typeof r.arma === 'object' ? r.arma : null, AX = X.armas(), cat = norm(r.categoria);
  let base = A && AX.lista[str(A.base)] ? str(A.base) : '';
  const custom = !!(A && norm(A.base) === 'custom' && str(A.dado));
  if (!base && !custom && (A || cat.startsWith('arma'))){ const hit = Object.entries(AX.lista).sort((a, b) => b[1].length - a[1].length).find(([, n]) => cat.includes(norm(n))); if (hit) base = hit[0]; }
  const on = !!(base || (A && str(A.dado)));
  const bn = A && +A.bonus ? +A.bonus : +((/[+]([123])\b/.exec(str(r.nome) + ' ' + str(r.categoria)) || [])[1] || 0);
  return armaRev(on ? {base:base || 'custom', bonus:bn, dado:str(A && A.dado), dano:(AX.danos.find(d => norm(d) === norm(A && A.dano)) || 'cortante'),
    cat:/simples/.test(norm(A && A.categoria)) ? 's' : 'm', dist:!!(A && A.distancia), props:arr(A && A.propriedades).map(x => norm(x)).filter(Boolean), vers:str(A && A.versatil), alc:str(A && A.alcance)} : null);
}
/* ação de dano do item (varinha, cajado...): {tipo:'ataque', rot, bonus, dano, dt} ou {tipo:'res', rot, ab, cd, dano, dt, metade}.
   Na ficha vira o botão "Usar" (mesa.html itemAcao); o mestre aplica com mesa-dano.js. */
const acaoRev = a => ({on:!!a, tipo:a && a.tipo === 'res' ? 'res' : 'ataque', rot:a && a.rot || '', bonus:String(a && a.bonus != null ? a.bonus : 5),
  ab:a && a.ab || 'DES', cd:String(a && a.cd || 13), dano:a && a.dano || '', dt:a && a.dt || 'fogo', metade:a ? a.metade !== false : true, alc:a && +a.alc > 0 ? String(+a.alc).replace('.', ',') : '',
  fo:a && a.forma && a.forma.f || '', ft:a && a.forma && +a.forma.t > 0 ? String(+a.forma.t).replace('.', ',') : ''});
/* área do efeito (mesa-areas.js): {f, t} do banco, do editor ou do texto */
const formaOk = o => window.MESA_AREAS ? MESA_AREAS.valida(o) : null;
/* resumo da munição salva: "Flechas (arco) · +1 no ataque e no dano · +2d6 de fogo em área (...)" */
const munTxt = m => { const f = X.mun().ok(m); return f ? [X.mun().tipos[f.tipo], X.mun().txt(f)].filter(Boolean).join(' · ') : ''; };
/* alcance da ação em metros: "18", "18 m", "1,5"; 0 = sem limite conhecido; null = inválido */
const alcDe = v => { const t = String(v == null ? '' : v).trim().replace(',', '.').replace(/\s*m(etros?)?$/i, ''); if (!t || t === '0') return 0; const n = +t; return Number.isFinite(n) && n > 0 && n <= 300 ? Math.round(n * 10) / 10 : null; };
/* no texto: "alcance de 18 m", "a até 36 metros", "alcance de 60 pés" (pés → metros: ÷5 ×1,5) */
const alcDoTexto = l => { const m = /(?:alcance(?: de)?|a até)\s+([\d.,]+)\s*(m\b|metros?|p[ée]s|ft)/i.exec(l || ''); if (!m) return 0; const n = parseFloat(m[1].replace(',', '.')); return /^m/i.test(m[2]) ? n : Math.round(n / 5 * 1.5 * 10) / 10; };
const ATR_PT = {for:'FOR', forca:'FOR', des:'DES', destreza:'DES', con:'CON', constituicao:'CON', int:'INT', inteligencia:'INT', sab:'SAB', sabedoria:'SAB', car:'CAR', carisma:'CAR'};
const tipoDanoDe = t => { const n = norm(t), L = X.armas().danos; return L.find(d => norm(d) === n) || (n.startsWith('contund') ? 'concussão' : n.startsWith('venen') ? 'veneno' : n.startsWith('energ') || n === 'forca' ? 'energia' : L.find(d => n.startsWith(norm(d).slice(0, 4))) || ''); };
const danoExpr = s => { const d = String(s || '').toLowerCase().replace(/\s+/g, '').replace(/−/g, '-'); return /^(\d+d\d+([+-]\d+)?|\d+)$/.test(d) ? d : ''; };
function acaoLida(r){
  const a = r.acao && typeof r.acao === 'object' ? r.acao : null; if (!a) return null;
  const dano = danoExpr(a.dano), dt = tipoDanoDe(a.tipoDano || a.dt); if (!dano || !dt) return null;
  if (norm(a.tipo).startsWith('res')){ const ab = ATR_PT[norm(a.atributo || a.ab)] || ''; const cd = Math.floor(+a.cd || 0); if (!ab || !cd) return null;
    const forma = formaOk(a.forma); return {tipo:'res', rot:str(a.nome || a.rot), ab, cd, dano, dt, metade:a.metade !== false, alc:alcDe(a.alcance ?? a.alc) || 0, ...(forma ? {forma} : {})}; }
  const b = Math.floor(+a.bonus); return Number.isFinite(b) ? {tipo:'ataque', rot:str(a.nome || a.rot), bonus:b, dano, dt, alc:alcDe(a.alcance ?? a.alc) || 0} : null;
}
/* itens antigos: tenta achar a ação no texto ("Destreza CD 15 ... 8d6 de dano de fogo ... metade" ou "+7 para acertar ... 2d6 radiante") */
function acaoDoTexto(txt){
  const ls = String(txt || '').split('\n');
  for (const l of ls){
    const dn = /(\d+d\d+(?:\s*[+−-]\s*\d+)?)\s*(?:de\s+)?(?:dano\s+)?(?:de\s+)?([A-Za-zÀ-ú]+)/i.exec(l), dt = dn && tipoDanoDe(dn[2]);
    if (!dn || !dt) continue;
    const i = l.indexOf('. '), rot = i > 0 && i < 60 ? l.slice(0, i) : '';
    const sv = /(For[çc]a|Destreza|Constitui[çc][ãa]o|Intelig[êe]ncia|Sabedoria|Carisma)[^.]{0,50}?CD\s*(\d+)|CD\s*(\d+)[^.]{0,50}?(For[çc]a|Destreza|Constitui[çc][ãa]o|Intelig[êe]ncia|Sabedoria|Carisma)/i.exec(l);
    if (sv){ const forma = window.MESA_AREAS ? MESA_AREAS.deTexto(txt) : null;
      return {tipo:'res', rot, ab:ATR_PT[norm(sv[1] || sv[4])], cd:+(sv[2] || sv[3]), dano:danoExpr(dn[1]), dt, metade:/metade/i.test(l), alc:alcDoTexto(l), ...(forma ? {forma} : {})}; }
    const at = /([+]\s*\d+)\s*(?:para acertar|no ataque|de ataque|na jogada de ataque)|(?:ataque|acertar)[^.]{0,30}?([+]\s*\d+)/i.exec(l);
    if (at) return {tipo:'ataque', rot, bonus:parseInt((at[1] || at[2]).replace(/\s/g, ''), 10), dano:danoExpr(dn[1]), dt, alc:alcDoTexto(l)};
  }
  return null;
}
/* munição do item (pedido de 25/12): no banco municao {tipo, bonus, dano, dt, area:{f, t, ab, cd, metade}} (validada por X.mun().ok);
   na ficha, o ataque com arco, besta etc. que usa a munição soma o bônus e o dano extra e, com área, abre o Efeito em área no alvo */
const munRev = m => ({on:!!m, tipo:m && m.tipo || 'flecha', bonus:String(m && m.bonus || 0), dano:m && m.dano || '', dt:m && m.dt || 'fogo', area:!!(m && m.area),
  af:m && m.area && m.area.f || 'esfera', at:m && m.area && +m.area.t > 0 ? String(+m.area.t).replace('.', ',') : '3', ab:m && m.area && m.area.ab || 'DES', cd:String(m && m.area && m.area.cd || 13), metade:m && m.area ? m.area.metade !== false : true});
function munLida(r){
  const m = r.municao && typeof r.municao === 'object' ? r.municao : null; if (!m) return null;
  const T = {flecha:'flecha', flechas:'flecha', virote:'virote', virotes:'virote', funda:'funda', agulha:'agulha', agulhas:'agulha', bala:'bala', balas:'bala'}, A = m.area && typeof m.area === 'object' ? m.area : null;
  return X.mun().ok({tipo:T[norm(m.tipo)] || 'qualquer', bonus:+m.bonus || 0, dano:danoExpr(m.dano), dt:tipoDanoDe(m.tipoDano || m.dt),
    area:A ? {f:norm(A.forma || A.f) || 'esfera', t:+String(A.tamanho ?? A.t ?? '').replace(',', '.'), ab:ATR_PT[norm(A.atributo || A.ab)] || '', cd:+A.cd, metade:A.metade !== false} : null});
}
const armaRev = a => ({on:!!a, base:a ? a.base : 'espada_longa', bonus:String(a ? a.bonus || 0 : 0), dado:a && a.dado || '', dano:a && a.dano || 'cortante', cat:a && a.cat || 'm', dist:!!(a && a.dist), props:arr(a && a.props).join(', '), vers:a && a.vers || '', alc:a && a.alc || ''});
async function ler(){
  const f = S.form;
  if (!S.sample || S.ger) return;
  if (!f.imgs.length && !str(f.texto) && !str(f.link)){ S.erro = 'Mande pelo menos um print, o texto da ficha ou o link.'; render(); return; }
  if (f.imgs.length && !(S.lim && S.lim.images)){ S.erro = ERROS.images_unavailable; render(); return; }
  const ctl = new AbortController();
  S.erro = ''; S.ger = {chars:0, ctl}; render();
  try {
    const op = {modelTier:'default', cache:false, signal:ctl.signal,
      onText:({text}) => { if (S.ger){ S.ger.chars = text.length; const el = $('#hb-chars'); if (el) el.textContent = fmt(text.length) + ' caracteres recebidos'; } }};
    if (f.imgs.length) op.images = f.imgs.map(i => i.blob);
    const r = await S.sample.json(prompt(f), op);
    S.rev = revDe(r, f); S.rev.ia = true; S.tela = 'revisar';
    if (!S.rev.fonte.nome) S.rev.fonte.nome = str(f.link) ? siteDe(f.link) : 'Homebrew (fonte não identificada)';
  } catch (e){
    S.erro = msgErro(e);
    if (e && e.code === 'not_granted') S.negado = true;
  }
  S.ger = null; render(); window.scrollTo(0, 0);
}
const siteDe = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

/* ---------- prints ---------- */
async function miniatura(blob){
  const bmp = await createImageBitmap(blob);
  const k = Math.min(1, 220 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); if (bmp.close) bmp.close();
  return c.toDataURL('image/jpeg', .8);
}
async function addImgs(files){
  const tipos = S.lim && S.lim.images && arr(S.lim.images.mediaTypes).length ? S.lim.images.mediaTypes : ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  const max = S.lim && S.lim.images && S.lim.images.maxCount ? S.lim.images.maxCount : 5;
  const ruins = [];
  for (const file of Array.from(files || [])){
    if (!file || !String(file.type).startsWith('image/')) continue;
    if (!tipos.includes(file.type)){ ruins.push(file.name || file.type); continue; }
    if (S.form.imgs.length >= max){ S.erro = 'Cabem até ' + max + ' prints por leitura. Os outros ficaram de fora.'; break; }
    let mini = ''; try { mini = await miniatura(file); } catch { ruins.push(file.name || 'imagem'); continue; }
    S.form.imgs.push({id:Math.random().toString(36).slice(2), blob:file, mini, nome:file.name || 'print colado'});
  }
  if (ruins.length) S.erro = 'Não consegui usar: ' + ruins.map(h).join(', ') + '. Use PNG, JPG ou WebP (fotos HEIC do iPhone: tire um print da tela).';
  render();
}
/* PDF na tela "novo": texto no campo da ficha; com poucas páginas, elas viram prints também */
const TEXTO_IA = 12000;
async function formPdf(file){
  if (S.pdf) return;
  if (file.size > 60 * 1024 * 1024){ S.erro = 'PDF grande demais (até 60 MB).'; render(); return; }
  const podeImg = !!(S.lim && S.lim.images), max = podeImg && S.lim.images.maxCount ? S.lim.images.maxCount : 5;
  const livres = podeImg ? Math.max(0, max - S.form.imgs.length) : 0;
  S.erro = ''; S.pdfAviso = ''; S.pdf = 'abrindo o arquivo…'; render();
  try {
    const r = await textoDoPdf(file, (i, n) => { S.pdf = 'página ' + i + ' de ' + n; const el = $('#hb-pdf-prog'); if (el) el.textContent = S.pdf; }, {max:60000, paginas:S.form.pdfPags, imgs:livres});
    S.pdf = null;
    if (r.imgs.length) await addImgs(r.imgs);
    const tx = r.texto.trim();
    if (tx) S.form.texto = str(S.form.texto) ? S.form.texto.replace(/\s+$/, '') + '\n\n' + tx : tx;
    const pg = n => n + (n === 1 ? ' página' : ' páginas');
    const partes = ['PDF lido: ' + (r.lidas < r.paginas ? pg(r.lidas) + ' de ' + r.paginas : pg(r.paginas)) + '.'];
    if (tx) partes.push(fmt(tx.length) + ' caracteres de texto no campo abaixo.');
    if (r.imgs.length) partes.push(r.imgs.length === 1 ? 'A página entrou como print.' : 'As páginas entraram como prints.');
    if (!tx) partes.push(r.imgs.length ? 'O PDF não tem texto (deve ser escaneado); o Claude lê pelos prints.' : 'O PDF não tem texto (deve ser escaneado). Diga as páginas da ficha para elas entrarem como prints' + (podeImg ? '.' : ', ou tire prints da tela.'));
    else if (r.muitasPags && livres) partes.push('São muitas páginas para virarem prints (cabem ' + livres + '); diga as páginas da ficha se quiser que o Claude veja o layout e a ilustração.');
    if (str(S.form.texto).length > TEXTO_IA || r.cortou) partes.push('Só os primeiros ' + fmt(TEXTO_IA) + ' caracteres vão para o Claude: num livro, diga as páginas da ficha.');
    S.pdfAviso = partes.join(' ');
  } catch (e){
    S.pdf = null;
    S.erro = /password/i.test(String(e && (e.name || e.message))) ? 'Este PDF tem senha. Abra-o, salve uma cópia sem senha e tente de novo.' : 'Não consegui ler este PDF. Tire prints da ficha ou copie e cole o texto.';
  }
  render();
}

/* ---------- revisão: validar e salvar ---------- */
const linhas = t => String(t || '').split('\n').map(s => s.trim()).filter(Boolean);
function montar(r){
  const fonte = {nome:str(r.fonte.nome), pagina:str(r.fonte.pagina), link:str(r.fonte.link), certeza:r.fonte.certeza || '', como:str(r.fonte.como)};
  if (!fonte.nome) return {erro:'Diga de onde veio o conteúdo (campo Fonte). Se foi você que criou, escreva "Criação do mestre".'};
  if (fonte.link && !/^https?:\/\//i.test(fonte.link)) return {erro:'O link precisa começar com http:// ou https://.'};
  /* nome de magia digitado e não acrescentado: avisa, para não se perder ao salvar */
  const sobrou = () => str(r.magNova) ? {erro:'O campo Magia tem um nome que ainda não entrou: toque em Acrescentar ou apague.'} : null;
  if (r.tipo === 'classe'){
    const nome = str(r.nome);
    if (!nome) return {erro:'Dê um nome à classe.'};
    if (!r.dado) return {erro:'Escolha o dado de vida da classe.'};
    if (r.saves.length !== 2) return {erro:'Marque os dois atributos de salvaguarda da classe.'};
    if (!/^\d$/.test(str(r.nPericias))) return {erro:'Diga quantas perícias a classe escolhe (0 a 8).'};
    if (r.magia && !r.magiaAb) return {erro:'Escolha o atributo de conjuração da classe.'};
    const tr = str(r.truques) ? str(r.truques).split(/[\/,; ]+/).filter(Boolean).map(Number) : [];
    if (tr.length && !(tr.length === 3 && tr.every(n => Number.isInteger(n) && n >= 0 && n <= 10))) return {erro:'Truques: escreva três números, nos níveis 1, 4 e 10 (ex.: 2/3/4), ou deixe vazio.'};
    if (r.magia && sobrou()) return sobrou();
    const ft = HC.montarCartoes(r, 'a classe'); if (ft.erro) return ft;
    if (X.conflito('classe', [nome], r.id)) return {erro:'Já existe uma classe chamada "' + h(nome) + '" no QG. Mude o nome.'};
    return {doc:{tipo:'classe', nome, original:str(r.original), dado:+r.dado, saves:r.saves, pericias:r.pericias, nPericias:+r.nPericias, armaduras:str(r.armaduras), armas:r.armas === 'sm' ? 'sm' : 's',
      magia:r.magia ? {tipo:r.magia, ab:r.magiaAb, ...HC.montarMagia(r)} : null, truques:tr.length ? tr : null, caracteristicas:ft.fs, descSimples:str(r.descSimples), fonte}};
  }
  if (r.tipo === 'subclasse'){
    const nome = str(r.nome);
    if (!nome) return {erro:'Dê um nome à subclasse.'};
    if (!r.classe || !CLASSES[r.classe] || CLASSES[r.classe] === HB_CLS_VAZIA) return {erro:'Escolha a classe da subclasse.'};
    if (sobrou()) return sobrou();
    const ft = HC.montarCartoes(r, 'a subclasse'); if (ft.erro) return ft;
    if (X.conflito('subclasse', [nome], r.id)) return {erro:'Já existe uma subclasse chamada "' + h(nome) + '" no QG. Mude o nome.'};
    return {doc:{tipo:'subclasse', nome, original:str(r.original), classe:r.classe, caracteristicas:ft.fs, sempre:r.sempre.map(s => [...s]), descSimples:str(r.descSimples), fonte}};
  }
  if (r.tipo === 'antecedente'){
    const nome = str(r.nome);
    if (!nome) return {erro:'Dê um nome ao antecedente.'};
    if (r.atributos.length !== 3) return {erro:'Marque os três atributos que o antecedente pode aumentar.'};
    if (r.pericias.length !== 2) return {erro:'Marque as duas perícias do antecedente.'};
    if (!str(r.talento)) return {erro:'Escreva o talento de origem do antecedente.'};
    if (X.conflito('antecedente', [nome], r.id)) return {erro:'Já existe um antecedente chamado "' + h(nome) + '" no QG. Mude o nome.'};
    return {doc:{tipo:'antecedente', nome, original:str(r.original), atributos:r.atributos, pericias:r.pericias, talento:str(r.talento), equipamento:str(r.equipamento), descSimples:str(r.descSimples), fonte}};
  }
  if (r.tipo === 'especie'){
    const nome = str(r.nome), desl = str(r.desl);
    if (!nome) return {erro:'Dê um nome à espécie.'};
    if (!(/^\d{1,3}$/.test(desl) && +desl >= 5 && +desl <= 120)) return {erro:'O deslocamento é um número em pés (ex.: 30).'};
    const tracos = linhas(r.tracosTxt).map(l => { const i = l.indexOf('. '); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 2).trim()] : [l.replace(/\.$/, '').trim(), '']; }).filter(t => t[0]);
    if (!tracos.length) return {erro:'Escreva pelo menos um traço da espécie, um por linha: "Nome. O que faz."'};
    if (X.conflito('especie', [nome], r.id)) return {erro:'Já existe uma espécie chamada "' + h(nome) + '" no QG. Mude o nome.'};
    return {doc:{tipo:'especie', nome, original:str(r.original), tamanho:str(r.tamanho), desl:+desl, tracos, descSimples:str(r.descSimples), fonte}};
  }
  if (r.tipo === 'talento'){
    const nome = str(r.nome), min = str(r.reqMin);
    if (!nome) return {erro:'Dê um nome ao talento.'};
    if (!str(r.texto)) return {erro:'Escreva o que o talento faz.'};
    if (r.reqAtr.length && !(/^\d{1,2}$/.test(min) && +min >= 1 && +min <= 30)) return {erro:'O valor mínimo do atributo precisa ser um número de 1 a 30.'};
    if (X.conflito('talento', [nome, str(r.original)].filter(Boolean), r.id)) return {erro:'Já existe um talento chamado "' + h(nome) + '"' + (str(r.original) ? ' ou "' + h(r.original) + '"' : '') + ' no QG. Mude o nome.'};
    return {doc:{tipo:'talento', nome, original:str(r.original), categoria:r.categoria, atributos:r.atributos, reqAtr:r.reqAtr, reqMin:r.reqAtr.length ? +min : null, reqMagia:!!r.reqMagia, reqOutro:str(r.reqOutro),
      repetivel:!!r.repetivel, texto:str(r.texto), descSimples:str(r.descSimples), fonte}};
  }
  if (r.tipo === 'armadilha'){
    const nome = str(r.nome), cd = str(r.cd);
    if (!nome) return {erro:'Dê um nome à armadilha.'};
    if (!str(r.efeito)) return {erro:'Escreva o efeito da armadilha (o que acontece quando ela dispara).'};
    if (cd && !(/^\d{1,2}$/.test(cd) && +cd >= 1 && +cd <= 30)) return {erro:'A CD precisa ser um número de 1 a 30, ou fique vazia (aí o QG usa a CD do nível do grupo).'};
    if (!r.temas.length) return {erro:'Escolha pelo menos um tema de masmorra.'};
    if (X.conflito('armadilha', [nome], r.id)) return {erro:'Já existe uma armadilha chamada "' + h(nome) + '" no QG. Mude o nome.'};
    return {doc:{tipo:'armadilha', nome, original:str(r.original), gatilho:str(r.gatilho), efeito:str(r.efeito), cd, desarmar:str(r.desarmar), temas:r.temas, soSalas:!!r.soSalas, fonte}};
  }
  if (r.tipo === 'perigo'){
    const nome = str(r.nome), cd = str(r.cd);
    if (!nome) return {erro:'Dê um nome ao perigo.'};
    if (!str(r.efeito)) return {erro:'Escreva o efeito do perigo (o que acontece com quem entra em contato).'};
    if (cd && !(/^\d{1,2}$/.test(cd) && +cd >= 1 && +cd <= 30)) return {erro:'A CD precisa ser um número de 1 a 30, ou fique vazia (aí o QG usa a CD do nível do grupo).'};
    const nMin = str(r.nivelMin), nMax = str(r.nivelMax), okN = v => !v || (/^\d{1,2}$/.test(v) && +v >= 1 && +v <= 20);
    if (!okN(nMin) || !okN(nMax)) return {erro:'Os níveis precisam ser números de 1 a 20 (ou fiquem vazios: de 1 até 20).'};
    if ((+nMin || 1) > (+nMax || 20)) return {erro:'O nível mínimo não pode ser maior que o máximo.'};
    if (!r.temas.length) return {erro:'Escolha pelo menos um tema de masmorra.'};
    if (X.conflito('perigo', [nome], r.id)) return {erro:'Já existe um perigo chamado "' + h(nome) + '" no catálogo. Mude o nome.'};
    return {doc:{tipo:'perigo', nome, original:str(r.original), descricao:str(r.descricao), efeito:str(r.efeito), cd, lidar:str(r.lidar), nivelMin:nMin ? +nMin : 1, nivelMax:nMax ? +nMax : 20, temas:r.temas, soSalas:!!r.soSalas, fonte}};
  }
  if (r.tipo === 'monstro'){
    const pt = str(r.pt), en = str(r.en) || pt;
    if (!pt) return {erro:'Dê um nome em português ao monstro.'};
    if (X.CRXP[r.cr] == null) return {erro:'Escolha o Nível de Desafio (ND).'};
    if (!r.temas.length) return {erro:'Escolha pelo menos um tema de masmorra' + (r.soChefe ? ' (o monstro só vai ser chefe nas masmorras desses temas).' : '.')};
    const a = r.ficha.atr.map(str), algum = a.some(Boolean);
    if (algum && !a.every(v => /^\d{1,2}$/.test(v))) return {erro:'Preencha os seis atributos com números (ex.: 14) ou deixe todos vazios.'};
    if (X.conflito('monstro', [pt, en], r.id)) return {erro:'Já existe um monstro com o nome "' + h(pt) + '" ou "' + h(en) + '" no QG. Mude o nome.'};
    const info = linhas(r.ficha.infoTxt).map(l => { const i = l.indexOf(':'); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : ['Outros', l]; });
    return {doc:{tipo:'monstro', pt, en, cr:r.cr, soChefe:!!r.soChefe, temas:r.temas,
      ficha:{tipo:str(r.ficha.tipo), ca:str(r.ficha.ca), pv:str(r.ficha.pv), desl:str(r.ficha.desl), ini:str(r.ficha.ini), atr:algum ? a.map(Number) : null, info, linhas:linhas(r.ficha.linhasTxt)}, fonte}};
  }
  const nome = str(r.nome);
  if (!nome) return {erro:'Dê um nome ao item.'};
  if (!RARS[r.raridade]) return {erro:'Escolha a raridade do item.'};
  if (!linhas(r.linhasTxt).length) return {erro:'Escreva o que o item faz.'};
  if (X.conflito('item', [nome], r.id)) return {erro:'Já existe um item chamado "' + h(nome) + '" no QG. Mude o nome.'};
  const usos = Math.floor(+r.usos || 0); if (!(usos >= 0 && usos <= 20)) return {erro:'Usos por dia: use um número de 0 a 20.'};
  let arma = null; const A = r.arma || {};
  if (A.on){ const AX = X.armas(), bonus = Math.max(0, Math.min(3, Math.floor(+A.bonus || 0)));
    if (A.base !== 'custom'){ if (!AX.lista[A.base]) return {erro:'Escolha a arma base.'}; arma = {base:A.base, bonus}; }
    else { const dado = str(A.dado), vers = str(A.vers);
      if (!/^(\d+d\d+|\d+)$/.test(dado)) return {erro:'Dado de dano da arma inválido (use o formato 1d8).'};
      if (vers && !/^\d+d\d+$/.test(vers)) return {erro:'Dado com 2 mãos inválido (use o formato 1d10).'};
      arma = {base:'custom', bonus, dado, dano:AX.danos.includes(A.dano) ? A.dano : 'cortante', cat:A.cat === 's' ? 's' : 'm', dist:!!A.dist,
        props:str(A.props).split(',').map(x => x.trim().toLowerCase()).filter(Boolean).slice(0, 8), vers, alc:str(A.alc).slice(0, 20)}; } }
  let acao = null; const C = r.acao || {};
  if (C.on){ const dano = danoExpr(C.dano), dt = X.armas().danos.includes(C.dt) ? C.dt : '', rot = str(C.rot).slice(0, 60), alc = alcDe(C.alc);
    if (!dano) return {erro:'Ação de dano: dano inválido (use 8d6, 2d6+3 ou um número).'};
    if (alc === null) return {erro:'Ação de dano: alcance em metros, de 1,5 a 300 (ou vazio, se não tiver limite).'};
    if (!dt) return {erro:'Ação de dano: escolha o tipo de dano.'};
    if (C.tipo === 'res'){ const cd = Math.floor(+C.cd || 0); if (!ATR.includes(C.ab) || cd < 5 || cd > 30) return {erro:'Ação de dano: escolha o atributo da resistência e uma CD de 5 a 30.'};
      let forma = null;
      if (C.fo){ forma = formaOk({f:C.fo, t:+String(C.ft || '').replace(',', '.')}); if (!forma) return {erro:'Ação de dano: área em metros, maior que zero (ou escolha "sem área").'}; }
      acao = {tipo:'res', rot, ab:C.ab, cd, dano, dt, metade:C.metade !== false, ...(alc ? {alc} : {}), ...(forma ? {forma} : {})}; }
    else { const b = Math.floor(+C.bonus); if (!Number.isFinite(b) || b < -5 || b > 20) return {erro:'Ação de dano: bônus para acertar de −5 a +20.'};
      acao = {tipo:'ataque', rot, bonus:b, dano, dt, ...(alc ? {alc} : {})}; } }
  let municao = null; const U = r.mun || {};
  if (U.on){ if (A.on) return {erro:'Um item não pode ser arma e munição ao mesmo tempo: desmarque "É uma arma" ou "É munição".'};
    const dano = str(U.dano) ? danoExpr(U.dano) : '';
    if (str(U.dano) && !dano) return {erro:'Munição: dano extra inválido (use 1d6, 2d6+1 ou um número; vazio = sem dano extra).'};
    let area = null;
    if (U.area){ const t = +String(U.at || '').replace(',', '.'), cd = Math.floor(+U.cd || 0);
      if (!dano) return {erro:'Munição em área: escreva o dano extra da explosão (ex.: 2d6).'};
      if (!(t >= 1.5 && t <= 36)) return {erro:'Munição em área: tamanho em metros, de 1,5 a 36.'};
      if (!ATR.includes(U.ab) || cd < 5 || cd > 30) return {erro:'Munição em área: escolha o atributo da resistência e uma CD de 5 a 30.'};
      area = {f:U.af, t, ab:U.ab, cd, metade:U.metade !== false}; }
    municao = X.mun().ok({tipo:U.tipo, bonus:U.bonus, dano, dt:U.dt, area}); }
  return {doc:{tipo:'item', nome, original:str(r.original), raridade:r.raridade, categoria:str(r.categoria), sint:str(r.sint), linhas:linhas(r.linhasTxt), tesouro:!!r.tesouro, usos, arma, acao, municao, fonte}};
}
async function salvar(){
  const r = S.rev; if (!r || S.salvando) return;
  if (!M.isMestre()){ S.erro = 'Só o mestre cadastra e edita o homebrew.'; render(); return; }
  const m = montar(r); if (m.erro){ S.erro = m.erro; render(); return; }
  const antigo = r.id && S.lista[r.id];
  const id = r.id || ({item:'i-', armadilha:'a-', perigo:'p-', classe:'c-', subclasse:'s-', talento:'t-', antecedente:'b-', especie:'e-'}[r.tipo] || 'm-') + slug(nomeDe(m.doc)) + '-' + Math.random().toString(36).slice(2, 6);
  const doc = {...m.doc, autor:(antigo && antigo.autor) || M.myId() || '', criado:(antigo && antigo.criado) || Date.now(), atualizado:Date.now(), ...(r.ia || (antigo && antigo.ia) ? {ia:true} : {})};
  /* item renomeado: o nome antigo fica guardado, para fichas, masmorras e lojas que usavam o nome antigo acharem o item */
  if (doc.tipo === 'item' && antigo && antigo.tipo === 'item'){
    const ants = [...arr(antigo.antigos), antigo.nome].map(x => String(x || '').trim()).filter(x => x && x.toLowerCase() !== String(doc.nome).toLowerCase());
    if (ants.length) doc.antigos = [...new Set(ants)].slice(-10);
  }
  S.salvando = true; S.erro = ''; render();
  try {
    await salvarDoc(id, doc);
    const avisoImg = doc.tipo === 'monstro' || doc.tipo === 'item' ? await gravarImg(r, antigo, doc) : '';
    const nome = nomeDe(doc), temasTxt = () => arr(doc.temas).map(t => (X.temas()[t] || {}).nome || t).join(', ');
    const fem = doc.tipo === 'armadilha' || doc.tipo === 'classe' || doc.tipo === 'subclasse' || doc.tipo === 'especie';
    S.msg = h(nome) + (antigo ? (fem ? ' foi atualizada.' : ' foi atualizado.') : ' entrou no catálogo.') + ' ' + (REGRA_T[doc.tipo]
      ? (doc.tipo === 'antecedente' ? 'Ele já aparece na criação de ficha desta mesa, marcado como conteúdo da mesa.' : doc.tipo === 'especie' ? 'Ela já aparece na criação de ficha desta mesa, marcada como conteúdo da mesa.' : doc.tipo === 'classe' ? 'Ela já aparece na lista de classes ao criar uma ficha.' : doc.tipo === 'subclasse' ? 'Ela já aparece na escolha de subclasse (nível 3) de ' + h(classeNome(doc.classe)) + '.' : 'Ele já aparece na escolha de talentos das fichas' + (doc.categoria === 'origem' ? '' : ' (na subida de nível)') + '.')
        + (!antigo ? '' : doc.tipo === 'classe' ? ' As fichas desta classe já pegam a mudança.' : antigo.nome !== doc.nome ? ' Atenção: as fichas que usavam o nome antigo ("' + h(antigo.nome) + '") deixam de reconhecer ' + (doc.tipo === 'talento' ? 'o talento' : 'a subclasse') + '; troque o nome nelas.' : ' As fichas que usam este nome já pegam a mudança.')
      : doc.tipo === 'armadilha' || doc.tipo === 'perigo'
      ? (doc.tipo === 'perigo' ? 'Ele' : 'Ela') + ' já pode aparecer ' + (doc.soSalas ? 'nas salas' : 'nas salas e nos corredores') + ' das masmorras novas de ' + temasTxt() + (doc.tipo === 'perigo' && niveisTxt(doc) !== 'qualquer nível' ? ', para grupos de ' + niveisTxt(doc) : '') + '.'
      : doc.tipo === 'monstro'
      ? (doc.soChefe ? 'Ele só aparece como chefe, nas masmorras novas de ' : 'Ele já pode aparecer nas masmorras novas de ') + doc.temas.map(t => (X.temas()[t] || {}).nome || t).join(', ') + '.'
      : (doc.tesouro ? 'Ele já pode aparecer nos tesouros das masmorras novas (itens ' + RAR_PL[doc.raridade] + ').' : 'Ele fica só no catálogo, fora dos tesouros sorteados.')) + avisoImg;
    S.rev = null; S.form = formVazio(); S.pdfAviso = ''; S.tela = 'catalogo'; S.aberto = id;
  } catch (e){ S.erro = 'Não foi possível salvar (' + h((e && (e.code || e.message)) || 'erro') + ').'; }
  S.salvando = false; render(); window.scrollTo(0, 0);
}
/* "descrição simples" pedida à IA: vira rascunho (S.rev.descIa) até o mestre usar e salvar */
function regrasTxt(r){
  if (r.tipo === 'antecedente') return `Antecedente ${r.nome}. Aumenta: ${r.atributos.map(a => AB_NOME[a]).join(', ')}. Perícias: ${r.pericias.map(k => SKILL_NOME[k] || k).join(', ')}. Talento de origem: ${r.talento}.${r.equipamento ? ' Equipamento: ' + r.equipamento + '.' : ''}`;
  if (r.tipo === 'especie') return `Espécie ${r.nome}. ${r.tamanho ? 'Tamanho ' + r.tamanho + '. ' : ''}Deslocamento ${r.desl} pés. Traços:\n${r.tracosTxt || ''}`;
  if (r.tipo === 'talento') return `Talento ${r.nome} (${CAT_T[r.categoria] || ''}).\n${r.texto || ''}`;
  if (r.tipo === 'subclasse') return `Subclasse ${r.nome} de ${classeNome(r.classe)}.\n${HC.textoDe(r)}`;
  if (r.tipo === 'classe') return `Classe ${r.nome}. Dado de vida d${r.dado}. ${r.magia ? 'Conjura magias.' : 'Não conjura.'}\n${HC.textoDe(r)}`;
  return '';
}
async function descIa(){
  const r = S.rev; if (!r || !S.sample || S.descIa) return;
  if (!str(r.nome)){ S.descErro = 'Escreva o nome antes de pedir o rascunho.'; render(); return; }
  S.descIa = true; S.descErro = ''; render();
  const p = `Escreva a "descrição simples" de ${UM[r.tipo] || 'um conteúdo'} de RPG da 5ª edição para quem nunca jogou, em português do Brasil.
Use só as regras abaixo, que o mestre cadastrou. No máximo 2 frases: o que é e um exemplo curto de situação de jogo. Não diga que é a melhor opção e não recomende escolher.
Responda só com o texto, sem aspas.

Regras cadastradas:
"""
${regrasTxt(r).slice(0, 4000)}
"""`;
  try { const x = await S.sample(p, {modelTier:'default', cache:false}); const t = str(x && x.text).replace(/^["“]|["”]$/g, '').trim();
    if (!t) throw {code:'empty_completion'}; if (S.rev === r) r.descIa = t.slice(0, 600); }
  catch (e){ S.descErro = msgErro(e); if (e && e.code === 'not_granted') S.negado = true; }
  S.descIa = false; render();
}
/* grava a imagem escolhida na revisão (depois do monstro ou item salvo); devolve um aviso se falhar */
async function gravarImg(r, antigo, doc){
  const I = X.img, im = r.img; if (!im || !I.pode()) return '';
  const enVelho = antigo && antigo.tipo === doc.tipo ? imgK(antigo) : null, en = imgK(doc);
  try {
    if (enVelho && JSON.stringify(enVelho) !== JSON.stringify(en) && I.de(enVelho)) await I.mover(enVelho, en);
    if (im.modo === 'recorte'){ const p = S.form.imgs[im.i]; if (p) await I.salvar(en, await I.recortar(p.blob, im.caixa), im.jogadores); }
    else if (im.modo === 'arquivo'){ if (im.arquivo) await I.salvar(en, await I.recortar(im.arquivo, null), im.jogadores); }
    else if (im.modo === 'atual'){ const a = I.de(en); if (a && a.jogadores !== !!im.jogadores) await I.jogadores(en, im.jogadores); }
    else if (I.de(en)) await I.remover(en);
    return '';
  } catch (e){ return ' A imagem não foi salva: ' + I.erro(e); }
}
function editar(id){
  const x = S.lista[id]; if (!x) return;
  if (x.tipo === 'monstro'){ const f = x.ficha || {};
    S.rev = {id, tipo:'monstro', pt:x.pt || '', en:x.en || '', cr:x.cr || '', soChefe:!!x.soChefe, temas:arr(x.temas).slice(),
      ficha:{tipo:f.tipo || '', ca:f.ca || '', pv:f.pv || '', desl:f.desl || '', ini:f.ini || '', atr:arr(f.atr).length === 6 ? f.atr.map(String) : ['', '', '', '', '', ''],
        infoTxt:arr(f.info).map(i => i[0] + ': ' + i[1]).join('\n'), linhasTxt:arr(f.linhas).join('\n')}, fonte:{...(x.fonte || {})}};
    const a = X.img.de(x.en || x.pt);
    S.rev.img = {modo:a ? 'atual' : 'nenhuma', i:0, caixa:[0, 0, 1, 1], achou:false, jogadores:!!(a && a.jogadores), arquivo:null};
  } else if (x.tipo === 'armadilha') S.rev = {id, tipo:'armadilha', nome:x.nome || '', original:x.original || '', gatilho:x.gatilho || '', efeito:x.efeito || '', cd:str(x.cd), desarmar:x.desarmar || '', temas:arr(x.temas).slice(), soSalas:!!x.soSalas, fonte:{...(x.fonte || {})}};
  else if (x.tipo === 'classe') S.rev = {id, tipo:'classe', nome:x.nome || '', original:x.original || '', dado:x.dado ? String(x.dado) : '', saves:arr(x.saves).slice(), pericias:arr(x.pericias).slice(),
    nPericias:str(x.nPericias) || '2', armaduras:x.armaduras || '', armas:x.armas === 'sm' ? 'sm' : 's', magia:x.magia ? x.magia.tipo : '', magiaAb:x.magia ? x.magia.ab : '',
    truques:arr(x.truques).length === 3 ? x.truques.join('/') : '', ...HC.magiaRev(x.magia), feats:HC.cartoes(x.caracteristicas, 1), fonte:{...(x.fonte || {})}};
  else if (x.tipo === 'subclasse') S.rev = {id, tipo:'subclasse', nome:x.nome || '', original:x.original || '', classe:x.classe || '', feats:HC.cartoes(x.caracteristicas, 3), sempre:HC.sempreRev(x.sempre), fonte:{...(x.fonte || {})}};
  else if (x.tipo === 'antecedente') S.rev = {id, tipo:'antecedente', nome:x.nome || '', original:x.original || '', atributos:arr(x.atributos).slice(), pericias:arr(x.pericias).slice(), talento:x.talento || '', equipamento:x.equipamento || '', fonte:{...(x.fonte || {})}};
  else if (x.tipo === 'especie') S.rev = {id, tipo:'especie', nome:x.nome || '', original:x.original || '', tamanho:x.tamanho || '', desl:String(x.desl || 30), tracosTxt:arr(x.tracos).map(t => t[0] + (t[1] ? '. ' + t[1] : '')).join('\n'), fonte:{...(x.fonte || {})}};
  else if (x.tipo === 'talento') S.rev = {id, tipo:'talento', nome:x.nome || '', original:x.original || '', categoria:x.categoria || 'geral', atributos:arr(x.atributos).slice(), reqAtr:arr(x.reqAtr).slice(),
    reqMin:x.reqMin ? String(x.reqMin) : '13', reqMagia:!!x.reqMagia, reqOutro:x.reqOutro || '', repetivel:!!x.repetivel, texto:x.texto || '', fonte:{...(x.fonte || {})}};
  else if (x.tipo === 'perigo') S.rev = {id, tipo:'perigo', nome:x.nome || '', original:x.original || '', descricao:x.descricao || '', efeito:x.efeito || '', cd:str(x.cd), lidar:x.lidar || '', nivelMin:str(x.nivelMin), nivelMax:str(x.nivelMax), temas:arr(x.temas).slice(), soSalas:!!x.soSalas, fonte:{...(x.fonte || {})}};
  else S.rev = {id, tipo:'item', nome:x.nome || '', original:x.original || '', raridade:x.raridade || '', categoria:x.categoria || '', sint:x.sint || '', linhasTxt:arr(x.linhas).join('\n'), tesouro:x.tesouro !== false, usos:String(x.usos || 0), arma:armaRev(x.arma), acao:acaoRev(x.acao), mun:munRev(x.municao), fonte:{...(x.fonte || {})}};
  if (x.tipo === 'item'){ const a = X.img.de(imgK(x)); S.rev.img = {modo:a ? 'atual' : 'nenhuma', i:0, caixa:[0, 0, 1, 1], achou:false, jogadores:a ? !!a.jogadores : true, arquivo:null}; }
  S.rev.fonte = {nome:'', pagina:'', link:'', certeza:'', como:'', ...S.rev.fonte};
  if (DESC_T[x.tipo]) S.rev.descSimples = x.descSimples || '';
  S.tela = 'revisar'; S.erro = ''; S.msg = ''; render(); window.scrollTo(0, 0);
}
function manual(){
  const f = S.form;
  S.rev = revDe({}, f); S.rev.fonte.nome = str(f.fonte) || (str(f.link) ? siteDe(f.link) : '');
  S.tela = 'revisar'; S.erro = ''; render(); window.scrollTo(0, 0);
}

/* ---------- telas ---------- */
const fonteHtml = f => { f = f || {}; const t = h(X.fonteTxt(f)); return f.link ? `<a href="${h(f.link)}" target="_blank" rel="noopener noreferrer">${t} ↗</a>` : t; };
const linhasTxtHtml = t => String(t || '').split('\n').filter(s => s.trim()).map(l => `<p>${h(l)}</p>`).join('');
function fichaHtml(x){
  const orig = x.original && x.original !== x.nome ? `<p class="muted small">${h(x.original)}</p>` : '';
  if (x.tipo === 'classe'){
    const pr = arr(x.pericias).map(k => SKILL_NOME[k] || k);
    return `<div class="ficha">${orig}
    <p><b>Dado de vida</b> d${h(x.dado)} · <b>Salvaguardas</b> ${arr(x.saves).map(a => AB_NOME[a] || a).join(' e ')}</p>
    <p><b>Perícias.</b> Escolha ${h(x.nPericias)} entre ${pr.length ? h(pr.join(', ')) : 'todas'}.</p>
    <p><b>Armaduras.</b> ${h(x.armaduras || 'Nenhuma')} · <b>Armas.</b> ${x.armas === 'sm' ? 'Simples e marciais' : 'Simples'}</p>
    <p><b>Magia.</b> ${x.magia ? h(MAGIA_T[x.magia.tipo]) + ', com ' + h(AB_NOME[x.magia.ab]) + (arr(x.truques).length === 3 ? ' · truques ' + x.truques.join('/') + ' (níveis 1, 4 e 10)' : '') : 'Não conjura.'}</p>${x.magia ? `
    <p><b>Lista de magias.</b> ${h(HC.listaTxt(x.magia))}</p>` : ''}
    ${x.descSimples ? `<p class="hb-desc"><b>Descrição simples.</b> ${h(x.descSimples)}</p>` : ''}<h5>Características</h5>${HC.featsHtml(x.caracteristicas)}</div>`;
  }
  const ds = x.descSimples ? `<p class="hb-desc"><b>Descrição simples.</b> ${h(x.descSimples)}</p>` : '';
  if (x.tipo === 'subclasse') return `<div class="ficha">${orig}${ds}<p><b>Classe.</b> ${h(classeNome(x.classe))}</p>${HC.sempreTxt(x) ? `<p><b>Sempre preparadas.</b> ${h(HC.sempreTxt(x))}.</p>` : ''}<h5>Características</h5>${HC.featsHtml(x.caracteristicas)}</div>`;
  if (x.tipo === 'antecedente') return `<div class="ficha">${orig}${ds}<p><b>Aumentos.</b> ${arr(x.atributos).map(a => AB_NOME[a] || a).join(', ')} · <b>Perícias.</b> ${arr(x.pericias).map(k => SKILL_NOME[k] || k).join(', ')}</p>
    <p><b>Talento de origem.</b> ${h(x.talento)}</p>${x.equipamento ? `<p><b>Equipamento.</b> ${h(x.equipamento)}</p>` : ''}</div>`;
  if (x.tipo === 'especie') return `<div class="ficha">${orig}${ds}<p>${x.tamanho ? '<b>Tamanho.</b> ' + h(x.tamanho) + ' · ' : ''}<b>Deslocamento.</b> ${h(x.desl)} pés</p>${arr(x.tracos).map(t => `<p><b>${h(t[0])}.</b> ${h(t[1])}</p>`).join('')}</div>`;
  if (x.tipo === 'talento'){
    const pre = [x.categoria === 'geral' ? 'nível 4+' : x.categoria === 'epica' ? 'nível 19+' : '', arr(x.reqAtr).length ? x.reqAtr.map(a => AB_NOME[a]).join(' ou ') + ' ' + x.reqMin + '+' : '', x.reqMagia ? 'conjuração ou Magia de Pacto' : '', x.reqOutro].filter(Boolean);
    return `<div class="ficha">${orig}<p class="muted small">${h(CAT_T[x.categoria] || '')}${x.repetivel ? ' · pode ser escolhido mais de uma vez' : ''}</p>
    ${pre.length ? `<p><b>Pré-requisito.</b> ${h(pre.join(', '))}</p>` : ''}${arr(x.atributos).length ? `<p><b>Aumento de atributo.</b> +1 em ${x.atributos.length === 6 ? 'um atributo à escolha' : h(x.atributos.map(a => AB_NOME[a]).join(' ou '))}</p>` : ''}
    ${linhasTxtHtml(x.texto)}</div>`;
  }
  if (x.tipo === 'armadilha') return `<div class="ficha">${x.original && x.original !== x.nome ? `<p class="muted small">${h(x.original)}</p>` : ''}
    <p><b>Gatilho.</b> ${h(x.gatilho || 'A critério do mestre.')}</p>
    <p><b>Perceber e desarmar.</b> ${x.cd ? 'CD ' + h(x.cd) : 'CD da faixa de nível do grupo'}${x.desarmar ? '. ' + h(x.desarmar) : ''}</p>
    <p><b>Efeito.</b> ${h(x.efeito)}</p></div>`;
  if (x.tipo === 'perigo') return `<div class="ficha">${x.original && x.original !== x.nome ? `<p class="muted small">${h(x.original)}</p>` : ''}
    ${x.descricao ? `<p><b>Como é.</b> ${h(x.descricao)}</p>` : ''}
    <p><b>Perceber.</b> ${x.cd ? 'CD ' + h(x.cd) : 'CD da faixa de nível do grupo'}</p>
    <p><b>Níveis.</b> ${niveisTxt(x)}</p>
    <p><b>Efeito.</b> ${h(x.efeito)}</p>${x.lidar ? `<p><b>Como lidar.</b> ${h(x.lidar)}</p>` : ''}</div>`;
  if (x.tipo === 'item'){ const im = X.img.de(imgK(x)); return `<div class="ficha">${im ? `<img class="hb-img" src="${h(im.src)}" alt="Imagem de ${h(x.nome)}"><p class="small muted">${im.jogadores ? 'Os jogadores veem esta imagem.' : 'Só o mestre vê esta imagem.'}</p>` : ''}${x.categoria || x.sint ? `<p class="muted small">${h([x.categoria, x.sint || 'Não exige sintonia'].filter(Boolean).join(' · '))}</p>` : ''}${+x.usos ? `<p class="small"><b>Usos por dia:</b> ${+x.usos} (o descanso longo recarrega)</p>` : ''}${x.arma && X.armas().txt(x.arma) ? `<p class="small"><b>Arma na ficha:</b> ${h(X.armas().txt(x.arma))}</p>` : ''}${x.municao ? `<p class="small"><b>Munição:</b> ${h(munTxt(x.municao))}</p>` : ''}${arr(x.linhas).map(linhaHtml).join('')}</div>`; }
  const f = x.ficha || {}, im = X.img.de(x.en || x.pt);
  const kv = [['CA', f.ca], ['PV', f.pv], ['Deslocamento', f.desl], ['Iniciativa', f.ini]].filter(([, v]) => str(v));
  return `<div class="ficha">${im ? `<img class="hb-img" src="${h(im.src)}" alt="Imagem de ${h(x.pt)}"><p class="small muted">${im.jogadores ? 'Os jogadores veem esta imagem.' : 'Só o mestre vê esta imagem.'}</p>` : ''}${f.tipo ? `<p class="muted small">${h(f.tipo)}</p>` : ''}
    ${kv.length ? `<p>${kv.map(([k, v]) => `<b>${k}</b> ${h(v)}`).join(' · ')}</p>` : ''}
    ${arr(f.atr).length === 6 ? `<div class="attrs">${f.atr.map((v, i) => `<div><b>${ATR[i]}</b>${h(v)} (${mod(+v)})</div>`).join('')}</div>` : ''}
    ${arr(f.info).map(([k, v]) => `<p><b>${h(k)}.</b> ${h(v)}</p>`).join('')}
    ${arr(f.linhas).map(linhaHtml).join('')}</div>`;
}
const niveisTxt = x => { const a = +x.nivelMin || 1, b = +x.nivelMax || 20; return a === 1 && b === 20 ? 'qualquer nível' : a === b ? 'nível ' + a : 'níveis ' + a + ' a ' + b; };
const linhaHtml = l => { l = String(l); if (/^—.*—$/.test(l.trim())) return `<h5>${h(l.replace(/—/g, '').trim())}</h5>`; const i = l.indexOf('. '); return i > 0 && i < 70 ? `<p><b>${h(l.slice(0, i + 1))}</b> ${h(l.slice(i + 2))}</p>` : `<p>${h(l)}</p>`; };
const sub = n => `<div class="subnav" role="group" aria-label="Homebrew">${[['catalogo', 'Catálogo' + (n ? ' (' + n + ')' : '')], ['novo', 'Adicionar'], ['refs', 'Referências' + (Object.keys(R.lista).length ? ' (' + Object.keys(R.lista).length + ')' : '')], ['masmorras', 'Gerador de masmorras']].map(([k, l]) => { const on = S.tela === k || (k === 'novo' && S.tela === 'revisar'); return `<button class="${on ? 'on' : ''}" data-act="hb-${k}" ${on ? 'aria-current="page"' : ''}>${h(l)}</button>`; }).join('')}</div>`;
function catalogo(){
  const todos = Object.values(S.lista).sort((a, b) => ((ORDEM[a.tipo] ?? 9) - (ORDEM[b.tipo] ?? 9)) || String(nomeDe(a) || '').localeCompare(String(nomeDe(b) || ''), 'pt'));
  const nM = todos.filter(x => x.tipo === 'monstro').length, nI = todos.filter(x => x.tipo === 'item').length, nA = todos.filter(x => x.tipo === 'armadilha').length, nP = todos.filter(x => x.tipo === 'perigo').length;
  const nC = todos.filter(x => x.tipo === 'classe').length, nS = todos.filter(x => x.tipo === 'subclasse').length, nT = todos.filter(x => x.tipo === 'talento').length;
  const FT = {monstros:'monstro', itens:'item', armadilhas:'armadilha', perigos:'perigo', classes:'classe', subclasses:'subclasse', talentos:'talento', antecedentes:'antecedente', especies:'especie'};
  const nB = todos.filter(x => x.tipo === 'antecedente').length, nE = todos.filter(x => x.tipo === 'especie').length;
  const lista = todos.filter(x => S.filtro === 'todos' || x.tipo === FT[S.filtro]);
  if (!S.carregou) return `<div class="panel muted">Carregando o catálogo…</div>`;
  if (!todos.length) return `<div class="panel empty"><h2>Nenhum homebrew ainda</h2><p>Mande prints de uma ficha de monstro, de um item mágico, de uma armadilha, de um perigo, de uma classe, de uma subclasse ou de um talento (de um livro, de um site ou criado por você). O Claude lê, traduz e anota de onde veio; você revisa e salva. Os monstros, as armadilhas e os perigos entram no sorteio das masmorras dos temas escolhidos, os itens nos tesouros, e as classes, subclasses e talentos nas fichas dos personagens.</p><button class="btn pri" data-act="hb-novo">Adicionar o primeiro</button></div>`;
  const temas = X.temas();
  const card = x => {
    const mon = x.tipo === 'monstro', ehArm = x.tipo === 'armadilha', ehPer = x.tipo === 'perigo', ehRegra = !!REGRA_T[x.tipo], nome = nomeDe(x), ok = X.ativo(x.id), aberto = S.aberto === x.id, arm = S.apagar === x.id;
    const uso = arm ? X.emUso(x) : 0;
    const linha2 = x.tipo === 'classe' ? `Classe · d${h(x.dado)}${x.magia ? ' · conjura com ' + h(AB_NOME[x.magia.ab]) : ''}${x.original && x.original !== x.nome ? ' · ' + h(x.original) : ''}`
      : x.tipo === 'subclasse' ? `Subclasse de ${h(classeNome(x.classe))}${x.original && x.original !== x.nome ? ' · ' + h(x.original) : ''}`
      : x.tipo === 'talento' ? `Talento · ${h(CAT_T[x.categoria] || '')}${x.original && x.original !== x.nome ? ' · ' + h(x.original) : ''}`
      : x.tipo === 'antecedente' ? `Antecedente · talento ${h(x.talento || '')}${x.original && x.original !== x.nome ? ' · ' + h(x.original) : ''}`
      : x.tipo === 'especie' ? `Espécie · ${h(x.desl)} pés${x.original && x.original !== x.nome ? ' · ' + h(x.original) : ''}`
      : mon ? `Monstro · ND ${h(x.cr)} · ${fmt(X.CRXP[x.cr])} XP${x.en && x.en !== x.pt ? ' · ' + h(x.en) : ''}`
      : ehArm || ehPer ? `${ehPer ? 'Perigo' : 'Armadilha'} · ${x.cd ? 'CD ' + h(x.cd) : 'CD pelo nível'}${x.original && x.original !== x.nome ? ' · ' + h(x.original) : ''}`
      : `Item mágico · ${h((RARS[x.raridade] || '').toLowerCase())}${x.categoria ? ' · ' + h(x.categoria) : ''}`;
    const chips = [];
    if (!ok) chips.push(`<span class="chip bad" title="Outro conteúdo do QG já usa este nome">${ehArm || ehPer ? 'Fora do sorteio: nome repetido ou campos faltando' : x.tipo === 'subclasse' && !(CLASSES[x.classe] && CLASSES[x.classe] !== HB_CLS_VAZIA) ? 'Fora das fichas: a classe dela não existe mais' : ehRegra ? 'Fora das fichas: nome repetido' : 'Fora das listas: nome repetido'}</span>`);
    if (ehRegra && ok) chips.push('<span class="chip">Nas fichas</span>');
    if (x.tipo === 'classe' || x.tipo === 'subclasse'){ const n = HC.nContadores(x); if (n) chips.push(`<span class="chip">${n} ${n === 1 ? 'contador' : 'contadores'}</span>`); }
    if (x.tipo === 'classe' && x.magia && !HC.daClasse(x.magia).length) chips.push('<span class="chip warn" title="Edite a classe e escolha de qual lista ela usa as magias">Sem lista de magias</span>');
    if (DESC_T[x.tipo]) chips.push(x.descSimples ? '<span class="chip">Com descrição simples</span>' : '<span class="chip warn" title="O modo guiado usa a explicação da IA ou as regras cadastradas">Sem descrição simples</span>');
    if (mon && x.soChefe) chips.push('<span class="chip gold">Só chefe de masmorra</span>');
    if (ehPer) chips.push(`<span class="chip gold">${h(niveisTxt(x).replace(/^./, c => c.toUpperCase()))}</span>`);
    if (ehArm || ehPer) chips.push(x.soSalas ? '<span class="chip gold">Só nas salas</span>' : '<span class="chip">Salas e corredores</span>');
    if (mon || ehArm || ehPer) arr(x.temas).forEach(t => chips.push(`<span class="chip">${h((temas[t] || {}).nome || t)}</span>`));
    if (x.tipo === 'item' && x.arma) chips.push('<span class="chip">Arma</span>');
    if (x.tipo === 'item' && x.municao) chips.push('<span class="chip">Munição</span>');
    if (x.tipo === 'item') chips.push(x.tesouro !== false ? '<span class="chip">Nos tesouros</span>' : '<span class="chip">Fora dos tesouros</span>');
    return `<div class="panel hb-card" data-busca="${h(norm([nome, x.en, x.original, x.fonte && x.fonte.nome].join(' ')))}">
      <div class="row between" style="align-items:flex-start"><div style="min-width:0"><h3>${h(nome)}</h3><p class="muted small" style="margin:2px 0 0">${linha2}${x.ia ? ' ' + (window.IA_TAG||'') : ''}</p></div></div>
      ${chips.length ? `<div class="row" style="gap:6px">${chips.join('')}</div>` : ''}
      <p class="small" style="margin:0"><span class="muted">Fonte:</span> ${fonteHtml(x.fonte)}</p>
      ${aberto ? fichaHtml(x) : ''}
      <div class="row"><button class="btn sm" data-act="hb-ver" data-id="${h(x.id)}" aria-expanded="${aberto}">${aberto ? 'Fechar ficha' : 'Ver ficha'}</button><button class="btn sm" data-act="hb-editar" data-id="${h(x.id)}">Editar</button>
        <button class="btn sm danger" data-act="hb-excluir" data-id="${h(x.id)}">${arm ? 'Confirmar exclusão' : 'Excluir'}</button>${arm ? `<button class="btn sm" data-act="hb-nao">Cancelar</button>` : ''}</div>
      ${arm ? `<p class="small" style="margin:0;color:var(--orange)">${ehRegra ? (uso ? `${uso} ${uso === 1 ? 'ficha usa' : 'fichas usam'} ${x.tipo === 'talento' ? 'este talento' : 'esta ' + x.tipo}. ${x.tipo === 'classe' ? 'Sem a classe, essas fichas ficam com dado d8, sem salvaguardas e sem magia de classe até você salvar a classe de novo.' : 'O nome continua nas fichas, mas o texto e os recursos somem.'}` : 'Sai do catálogo e das fichas novas. Nenhuma ficha usa agora.') : uso ? (ehArm || ehPer ? `Está em ${uso} ${uso === 1 ? 'lugar' : 'lugares'} de masmorras salvas: lá ${ehPer ? 'ele' : 'ela'} continua como está; só sai das masmorras novas.` : `Está em ${uso} ${uso === 1 ? 'sala' : 'salas'} de masmorras salvas: o nome continua lá, mas a ficha some.`) : 'Sai do catálogo e das masmorras novas.'}</p>` : ''}
    </div>`;
  };
  const f = (k, l) => `<button class="btn sm${S.filtro === k ? ' pri' : ''}" data-act="hb-filtro" data-f="${k}" aria-pressed="${S.filtro === k}">${l}</button>`;
  return `<div class="row between"><div class="row" style="gap:6px">${f('todos', 'Todos (' + todos.length + ')')}${f('monstros', 'Monstros (' + nM + ')')}${f('itens', 'Itens (' + nI + ')')}${f('armadilhas', 'Armadilhas (' + nA + ')')}${f('perigos', 'Perigos (' + nP + ')')}${f('classes', 'Classes (' + nC + ')')}${f('subclasses', 'Subclasses (' + nS + ')')}${f('talentos', 'Talentos (' + nT + ')')}${f('antecedentes', 'Antecedentes (' + nB + ')')}${f('especies', 'Espécies (' + nE + ')')}</div>
      <div class="f" style="flex:1 1 200px;max-width:320px"><input id="hb-busca" data-hb-busca type="search" placeholder="Buscar por nome ou fonte" aria-label="Buscar no catálogo"></div></div>
    ${lista.length ? `<div class="cards" id="hb-cards">${lista.map(card).join('')}</div><p class="muted small" id="hb-nada" hidden>Nada encontrado.</p>` : '<p class="muted">Nada nesta categoria.</p>'}`;
}
const soSalasChk = (k, on, ele) => `<label class="hb-check"><input type="checkbox" data-hbc="${k}" ${on ? 'checked' : ''}> <span><b>Só nas salas</b><br><span class="muted small">${ele ? 'Ele nunca é sorteado' : 'Ela nunca é sorteada'} nos corredores (nem nas trilhas, nos temas ao ar livre): só dentro das salas.</span></span></label>`;
function novo(){
  const f = S.form, mon = f.tipo === 'monstro', podeImg = !!(S.lim && S.lim.images), max = podeImg && S.lim.images.maxCount ? S.lim.images.maxCount : 5;
  const semIa = !S.sample || S.negado;
  const tipoBtn = (k, l) => `<button class="btn${f.tipo === k ? ' pri' : ''}" data-act="hb-tipo" data-t="${k}" aria-pressed="${f.tipo === k}">${l}</button>`;
  const ger = S.ger ? `<div class="row" aria-live="polite"><span class="st run">Lendo</span><span class="small muted" id="hb-chars">${S.ger.chars ? fmt(S.ger.chars) + ' caracteres recebidos' : 'o Claude está lendo a ficha…'}</span><button class="btn sm" data-act="hb-parar">Parar</button></div>` : '';
  return `<div class="stack">
    <div class="panel"><h3>1. O que você vai adicionar</h3><div class="row">${tipoBtn('monstro', 'Monstro')}${tipoBtn('item', 'Item mágico')}${tipoBtn('armadilha', 'Armadilha')}${tipoBtn('perigo', 'Perigo')}${tipoBtn('classe', 'Classe')}${tipoBtn('subclasse', 'Subclasse')}${tipoBtn('talento', 'Talento')}${tipoBtn('antecedente', 'Antecedente')}${tipoBtn('especie', 'Espécie')}</div>
      ${f.tipo === 'antecedente' ? '<p class="small muted" style="margin:8px 0 0">O antecedente entra na criação de ficha desta mesa (modo guiado e ficha completa), com os três atributos, as duas perícias e o talento de origem.</p>' : f.tipo === 'especie' ? '<p class="small muted" style="margin:8px 0 0">A espécie entra na criação de ficha desta mesa, com o deslocamento e os traços (os traços aparecem na ficha com o texto).</p>' : ''}
      ${AVISO_PRIV}
      ${REGRA_T[f.tipo] ? `<p class="small muted" style="margin:8px 0 0">${f.tipo === 'classe' ? 'A classe entra na lista de classes da criação de ficha, com dado de vida, salvaguardas, perícias, treino e magia. As características aparecem na ficha conforme o nível.' : f.tipo === 'subclasse' ? 'A subclasse entra na escolha do nível 3 da classe dela. As características aparecem na ficha conforme o nível.' : 'O talento entra na escolha de talentos das fichas, com pré-requisito e aumento de atributo.'}</p>` : ''}
      ${mon ? `<label class="hb-check"><input type="checkbox" data-hbc="soChefe" ${f.soChefe ? 'checked' : ''}> <span><b>Só chefe de masmorra</b><br><span class="muted small">Ele nunca aparece como monstro comum: só pode ser sorteado para a sala do chefe.</span></span></label>` : ''}
      ${f.tipo === 'armadilha' || f.tipo === 'perigo' ? soSalasChk('soSalas', f.soSalas, f.tipo === 'perigo') : ''}</div>
    <div class="panel"><h3>2. Material</h3>
      ${podeImg ? `<label class="hb-drop" id="hb-drop"><input type="file" data-hb-file multiple accept="${h(arr(S.lim.images.mediaTypes).join(',') || 'image/*')}">
        <b>Escolher prints</b><span class="muted small">ou arraste para cá, ou cole com Ctrl+V · até ${max} imagens, podem ser partes da mesma ficha</span></label>${AVISO_APP}
        ${f.imgs.length ? `<div class="hb-thumbs">${f.imgs.map((im, i) => `<figure><img src="${im.mini}" alt="Print ${i + 1}: ${h(im.nome)}"><button class="btn sm" data-act="hb-img-del" data-i="${i}" aria-label="Tirar o print ${i + 1}">✕</button><figcaption class="small muted">${i + 1}</figcaption></figure>`).join('')}</div>` : ''}`
        : `<p class="notice">${S.lim ? 'Esta visualização não consegue enviar imagens ao Claude.' : 'Prints ficam disponíveis quando o Claude estiver liberado nesta página.'} Cole o texto da ficha abaixo.</p>`}
      <div class="hb-pdf" style="margin-top:12px"><div class="row" style="align-items:flex-end">
        <label class="btn"${S.pdf ? ' style="opacity:.5;pointer-events:none"' : ''}><input type="file" accept=".pdf,application/pdf" data-hb-pdf hidden ${S.pdf || S.ger ? 'disabled' : ''}>Abrir PDF</label>
        <div class="f" style="flex:0 1 230px"><label for="hb-pdfpags" class="small">Páginas do PDF (opcional)</label><input id="hb-pdfpags" data-hbm="pdfPags" value="${h(f.pdfPags || '')}" placeholder="ex.: 120-121" inputmode="numeric"></div></div>
        <span class="hint small muted">O texto do PDF entra no campo abaixo${podeImg ? ` e, se forem até ${max} páginas, elas entram também como prints (para o Claude ver o layout e para recortar a ilustração)` : ''}. Num livro inteiro, diga as páginas da ficha.</span>
        ${S.pdf ? `<div class="row" aria-live="polite"><span class="st run">Lendo PDF</span><span class="small muted" id="hb-pdf-prog">${h(S.pdf)}</span></div>` : ''}
        ${S.pdfAviso ? `<p class="notice" role="status" style="margin:8px 0 0">${h(S.pdfAviso)}</p>` : ''}</div>
      <div class="form" style="margin-top:12px">
        <div class="f wide"><label for="hb-texto">Texto da ficha (opcional)</label><textarea id="hb-texto" data-hbm="texto" placeholder="Cole aqui o texto, se tiver">${h(f.texto)}</textarea></div>
        <div class="f half"><label for="hb-link">Link de onde veio (opcional)</label><input id="hb-link" data-hbm="link" type="url" inputmode="url" value="${h(f.link)}" placeholder="https://…"><span class="hint">O Claude não abre o link; ele vira a referência da fonte.</span></div>
        <div class="f half"><label for="hb-fonte">Fonte, se você souber (opcional)</label><input id="hb-fonte" data-hbm="fonte" value="${h(f.fonte)}" placeholder="ex.: Meu suplemento, p. 12"><span class="hint">Se ficar vazio, o Claude identifica de onde veio.</span></div>
      </div></div>
    ${S.erro ? `<p class="notice bad" role="alert">${S.erro}</p>` : ''}
    <div class="row"><button class="btn pri" data-act="hb-ler" ${semIa || S.ger ? 'disabled' : ''}>Ler com o Claude</button><button class="btn" data-act="hb-manual" ${S.ger ? 'disabled' : ''}>Preencher à mão</button>
      ${semIa ? `<span class="small muted">${S.negado ? 'O Claude não foi liberado nesta página.' : 'O Claude não está disponível nesta visualização.'}</span>` : '<span class="small muted">A leitura gasta um pedido ao Claude.</span>'}</div>
    ${ger}</div>`;
}
/* painel "Imagem do monstro" (ou do item) na revisão: recorte de um print (com bordas ajustáveis), outro arquivo, a atual ou nenhuma */
function imgPainel(r){
  const im = r.img, orig = r.id && S.lista[r.id], atual = orig ? X.img.de(imgK(orig)) : null, prints = S.form.imgs;
  if (im.modo === 'recorte' && !prints[im.i]) im.modo = 'nenhuma';
  const bt = (m, l) => `<button class="btn sm${im.modo === m ? ' pri' : ''}" data-act="hb-img-modo" data-m="${m}" aria-pressed="${im.modo === m}">${l}</button>`;
  let corpo = '';
  if (im.modo === 'recorte'){
    corpo = `${prints.length > 1 ? `<div class="row" style="gap:6px"><span class="small muted">Print</span>${prints.map((p, i) => `<button class="btn sm${im.i === i ? ' pri' : ''}" data-act="hb-img-print" data-i="${i}" aria-pressed="${im.i === i}">${i + 1}</button>`).join('')}</div>` : ''}
      <div class="hb-crop"><div class="hb-crop-quadro"><canvas id="hb-crop-prev" role="img" aria-label="Print inteiro com a área do recorte marcada"></canvas></div><div class="hb-sliders">${['Esquerda', 'Topo', 'Direita', 'Base'].map((l, k) => `<label><span>${l}</span><input type="range" min="0" max="100" step="1" value="${Math.round(im.caixa[k] * 100)}" data-hb-caixa="${k}" aria-label="Borda ${l.toLowerCase()} do recorte"></label>`).join('')}</div></div>
      <p class="small muted" style="margin:0">${im.achou ? 'O Claude marcou onde está a ilustração (a parte clara). Se não ficou bom, ajuste as bordas ou arraste no print para marcar de novo.' : 'Ajuste as bordas ou arraste no print para marcar só a ilustração.'}</p>`;
    queueMicrotask(desenharRecorte);
  } else if (im.modo === 'arquivo'){
    corpo = `<label class="hb-drop"><input type="file" data-hb-imgfile accept="image/png,image/jpeg,image/webp,image/gif"><b>${im.arquivo ? 'Trocar arquivo' : 'Escolher imagem'}</b><span class="muted small">PNG, JPG ou WebP</span></label>${AVISO_APP}${im.mini ? `<img class="hb-img" src="${im.mini}" alt="Imagem escolhida">` : ''}`;
  } else if (im.modo === 'atual' && atual) corpo = `<img class="hb-img" src="${h(atual.src)}" alt="Imagem atual">`;
  return `<div class="panel"><h3>Imagem do ${r.tipo === 'item' ? 'item' : 'monstro'}</h3><div class="stack" style="gap:10px">
    <div class="row" style="gap:6px">${atual ? bt('atual', 'Manter a atual') : ''}${prints.length ? bt('recorte', 'Recorte do print') : ''}${bt('arquivo', atual ? 'Trocar por outro arquivo' : 'Outro arquivo')}${bt('nenhuma', atual ? 'Remover a imagem' : 'Sem imagem')}</div>
    ${corpo}
    ${im.modo !== 'nenhuma' ? `<label class="hb-check" style="margin-top:0"><input type="checkbox" data-hbc="rev.img.jogadores" ${im.jogadores ? 'checked' : ''}> <span><b>Mostrar aos jogadores</b><br><span class="muted small">${r.tipo === 'item' ? 'Eles veem a imagem ao abrir o item no tesouro e na ficha do personagem.' : 'Eles veem a imagem na ficha do monstro. Dá para mudar depois, na própria ficha.'}</span></span></label>` : ''}
  </div></div>`;
}
/* prévia do recorte: o print inteiro num quadro de tamanho fixo (nada na tela muda de lugar ao mexer nas bordas),
   com a área de fora escurecida; arrastar no print marca uma área nova */
async function desenharRecorte(){
  const r = S.rev, im = r && r.img, cv = $('#hb-crop-prev'); if (!im || im.modo !== 'recorte' || !cv) return;
  const p = S.form.imgs[im.i]; if (!p) return;
  try {
    const bmp = await (p.bmp ||= createImageBitmap(p.blob));
    const k = Math.min(840 / bmp.width, 640 / bmp.height), w = Math.max(1, Math.round(bmp.width * k)), hh = Math.max(1, Math.round(bmp.height * k));
    if (cv.width !== w || cv.height !== hh){ cv.width = w; cv.height = hh; }
    const x = cv.getContext('2d'), [l, t, rr, b] = im.caixa, X0 = l * w, Y0 = t * hh, W = (rr - l) * w, H = (b - t) * hh;
    x.drawImage(bmp, 0, 0, w, hh);
    x.fillStyle = 'rgba(10,8,6,.62)'; x.beginPath(); x.rect(0, 0, w, hh); x.rect(X0, Y0, W, H); x.fill('evenodd');
    x.lineWidth = Math.max(2, w / 280); x.strokeStyle = '#e0b555'; x.strokeRect(X0, Y0, W, H);
    if (!cv.dataset.ligado){ cv.dataset.ligado = '1'; ligarArrasto(cv); }
  } catch {}
}
function ligarArrasto(cv){
  let ini = null;
  const pos = e => { const b = cv.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), Math.max(0, Math.min(1, (e.clientY - b.top) / b.height))]; };
  const marca = e => { const im = S.rev && S.rev.img; if (!ini || !im) return; const [a, c] = pos(e), min = .04;
    let l = Math.min(ini[0], a), rr = Math.max(ini[0], a), t = Math.min(ini[1], c), b = Math.max(ini[1], c);
    if (rr - l < min){ rr = Math.min(1, l + min); l = rr - min; } if (b - t < min){ b = Math.min(1, t + min); t = b - min; }
    im.caixa = [l, t, rr, b];
    document.querySelectorAll('[data-hb-caixa]').forEach(s => { s.value = Math.round(im.caixa[+s.dataset.hbCaixa] * 100); });
    desenharRecorte(); };
  cv.addEventListener('pointerdown', e => { if (e.button) return; ini = pos(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
  cv.addEventListener('pointermove', e => { if (ini && (e.buttons & 1 || e.pointerType !== 'mouse')) marca(e); });
  const solta = e => { if (!ini) return; const [a, c] = pos(e); if (Math.abs(a - ini[0]) > .01 || Math.abs(c - ini[1]) > .01) marca(e); ini = null; };
  cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', () => { ini = null; });
}
function revisar(){
  const r = S.rev, mon = r.tipo === 'monstro', fo = r.fonte;
  const inp = (path, rot, val, extra = '', ph = '', im = '') => `<div class="f${extra.includes('wide') ? ' wide' : extra.includes('half') ? ' half' : extra ? ' ' + extra : ''}"><label for="hb-r-${path}">${rot}</label><input id="hb-r-${path}" data-hbf="${path}" value="${h(val)}"${ph ? ` placeholder="${h(ph)}"` : ''}${im ? ` inputmode="${im}"` : ''}></div>`;
  const ta = (path, rot, val, hint) => `<div class="f wide"><label for="hb-r-${path}">${rot}</label><textarea id="hb-r-${path}" data-hbf="${path}" rows="${Math.min(18, Math.max(4, String(val).split('\n').length + 1))}">${h(val)}</textarea>${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
  const cert = fo.certeza ? `<span class="chip ${fo.certeza === 'alta' ? 'ok' : fo.certeza === 'media' ? 'warn' : 'bad'}">certeza ${fo.certeza === 'media' ? 'média' : fo.certeza}</span>` : '';
  const temas = X.temas();
  const temaBtns = () => `<div class="row" style="gap:6px">${Object.entries(temas).map(([k, t]) => `<button class="btn sm${r.temas.includes(k) ? ' pri' : ''}" data-act="hb-tema" data-t="${k}" aria-pressed="${r.temas.includes(k)}">${h(t.nome)}</button>`).join('')}</div>`;
  const tog = (k, v, l, max) => { const on = r[k].includes(v); return `<button class="btn sm${on ? ' pri' : ''}" data-act="hb-tog" data-k="${k}" data-v="${h(v)}"${max ? ` data-max="${max}"` : ''} aria-pressed="${on}">${h(l)}</button>`; };
  const togs = (k, L, max) => `<div class="row" style="gap:6px">${L.map(([v, l]) => tog(k, v, l, max)).join('')}</div>`;
  const armaPainel = r => { const A = r.arma || (r.arma = armaRev(null)), AX = X.armas();
    return `<div class="panel"><h3>Arma</h3>
      <label class="hb-check"><input type="checkbox" data-hbc="rev.arma.on" ${A.on ? 'checked' : ''}> <span><b>É uma arma</b><br><span class="muted small">Vira ataque na ficha: aparece no pedido "Adicionar arma" e entra nos ataques quando o personagem recebe este item.</span></span></label>
      ${A.on ? `<div class="form">${sel('arma.base', 'Arma base', A.base, [['custom', 'Personalizada (digitar os números)'], ...Object.entries(AX.lista)])}${sel('arma.bonus', 'Bônus mágico', A.bonus, [['0', 'Nenhum'], ['1', '+1'], ['2', '+2'], ['3', '+3']])}
        ${A.base === 'custom' ? `${inp('arma.dado', 'Dado de dano *', A.dado, 'half')}${sel('arma.dano', 'Tipo de dano', A.dano, AX.danos.map(d => [d, d]))}${sel('arma.cat', 'Categoria', A.cat, [['s', 'Simples'], ['m', 'Marcial']])}${inp('arma.vers', 'Dado com 2 mãos (versátil)', A.vers, 'half')}${inp('arma.alc', 'Alcance em pés, ex.: 80/320', A.alc, 'half')}${inp('arma.props', 'Propriedades, separadas por vírgula (acuidade, leve, pesada, duas mãos, versátil, arremesso, alcance, munição)', A.props, 'wide')}
          <label class="hb-check"><input type="checkbox" data-hbc="rev.arma.dist" ${A.dist ? 'checked' : ''}> <span><b>Arma à distância</b></span></label>` : `<p class="small muted" style="margin:0">${h(AX.resumo[A.base] || '')}</p>`}</div>` : ''}</div>`; };
  /* munição (pedido de 25/12): tipo, bônus, dano extra com o tipo e, se explode, a área com a resistência */
  const munPainel = r => { const U = r.mun || (r.mun = munRev(null)), AX = X.armas(), MX = X.mun();
    return `<div class="panel"><h3>Munição</h3>
      ${chk('mun.on', U.on, 'É munição', 'Flechas, virotes, balas ou agulhas. Na ficha ganha um contador; o ataque com a arma certa usa esta munição, gasta 1 e soma o que ela faz. Na sessão, com a aprovação das jogadas ligada, munição especial sempre espera o mestre.')}
      ${U.on ? `<div class="form">${sel('mun.tipo', 'Serve em', U.tipo, Object.entries(MX.tipos))}${sel('mun.bonus', 'Bônus mágico (ataque e dano)', U.bonus, [['0', 'Nenhum'], ['1', '+1'], ['2', '+2'], ['3', '+3']])}
        ${inp('mun.dano', 'Dano extra ao acertar (ex.: 1d6; vazio = nenhum)', U.dano, 'half')}${sel('mun.dt', 'Tipo do dano extra', U.dt, AX.danos.map(d => [d, d]))}</div>
        ${chk('mun.area', U.area, 'O dano extra é em área (explode no alvo)', 'Quem estiver na área faz o teste de resistência; o QG abre o Efeito em área do combate com a área centrada no alvo. Sem marcar, o dano extra vai só no alvo e dobra no crítico.')}
        ${U.area ? `<div class="form">${sel('mun.af', 'Forma da área', U.af, Object.entries(MX.formas))}${inp('mun.at', U.af === 'cubo' ? 'Lado em metros *' : 'Raio em metros *', U.at, 'half')}${sel('mun.ab', 'Resistência de', U.ab, atrs)}${inp('mun.cd', 'CD *', U.cd, 'half')}</div>${chk('mun.metade', U.metade, 'Quem passa na resistência leva metade', 'Sem marcar, quem passa não leva dano.')}` : ''}` : ''}</div>`; };
  const acaoPainel = r => { const C = r.acao || (r.acao = acaoRev(null)), AX = X.armas();
    return `<div class="panel"><h3>Ação de dano</h3>
      <label class="hb-check"><input type="checkbox" data-hbc="rev.acao.on" ${C.on ? 'checked' : ''}> <span><b>O item causa dano quando usado</b><br><span class="muted small">Varinha, cajado, fogo alquímico... Na ficha do jogador aparece "Usar": gasta 1 uso (se o item tiver usos por dia), rola o dano e manda para o mestre aplicar. Na sessão, com a aprovação das jogadas ligada, o jogador escolhe o alvo antes, o QG confere o alcance e o uso só é gasto quando o mestre aprova. Armas comuns não precisam: o ataque delas já vem de "É uma arma".</span></span></label>
      ${C.on ? `<div class="form">${sel('acao.tipo', 'Tipo', C.tipo, [['ataque', 'Ataque (rola para acertar)'], ['res', 'Teste de resistência (efeito)']])}${inp('acao.rot', 'Nome da ação', C.rot, 'half')}
        ${C.tipo === 'res' ? `${sel('acao.ab', 'Resistência de', C.ab, atrs)}${inp('acao.cd', 'CD', C.cd, 'half')}` : inp('acao.bonus', 'Bônus para acertar', C.bonus, 'half')}
        ${inp('acao.dano', 'Dano * (ex.: 8d6, 2d6+3)', C.dano, 'half')}${sel('acao.dt', 'Tipo de dano', C.dt, AX.danos.map(d => [d, d]))}${inp('acao.alc', 'Alcance em metros (ex.: 18; 1,5 = toque ou corpo a corpo; vazio = sem limite)', C.alc, 'half')}</div>
        ${C.tipo === 'res' ? chk('acao.metade', C.metade, 'Quem passa na resistência leva metade', 'Sem marcar, quem passa não leva dano.') : ''}
        ${C.tipo === 'res' && window.MESA_AREAS ? `<div class="form">${sel('acao.fo', 'Área no mapa', C.fo, [['', 'Sem área (marcar à mão)'], ...Object.entries(MESA_AREAS.FORMAS)])}${C.fo ? inp('acao.ft', C.fo === 'esfera' || C.fo === 'cilindro' ? 'Raio em metros *' : C.fo === 'cubo' ? 'Lado em metros *' : C.fo === 'emanacao' ? 'Distância em metros *' : 'Comprimento em metros *', C.ft, 'half') : ''}</div>` : ''}` : ''}
      ${acaoDoTexto(r.linhasTxt) ? `<div class="row" style="margin-top:6px"><button class="btn sm" data-act="hb-acao-texto">Preencher pelo texto do item</button><span class="small muted">Lê a CD, o bônus e o dano da descrição. Confira antes de salvar.</span></div>` : ''}</div>`; };
  const sel = (path, rot, val, ops, red, extra) => `<div class="f${extra ? ' ' + extra : ''}"><label for="hb-r-${path}">${rot}</label><select id="hb-r-${path}" data-hbf="${path}"${red ? ' data-hbr' : ''}>${ops.map(([v, l]) => `<option value="${h(v)}"${String(v) === String(val) ? ' selected' : ''}>${h(l)}</option>`).join('')}</select></div>`;
  const chk = (path, on, tit, txt) => `<label class="hb-check"><input type="checkbox" data-hbc="rev.${path}" ${on ? 'checked' : ''}> <span><b>${tit}</b>${txt ? `<br><span class="muted small">${txt}</span>` : ''}</span></label>`;
  const atrs = ATR.map(a => [a, AB_NOME[a]]);
  const HU = {inp, ta, sel, togs}; /* campos usados por mesa-classes-hb.js */
  const descPainel = !DESC_T[r.tipo] ? '' : `<div class="panel hb-descp"><h3>Descrição simples</h3>
    <p class="small muted" style="margin:0 0 6px">Uma ou duas frases em português simples para quem nunca jogou: o que é e um exemplo de situação de jogo. Aparece no modo guiado e no botão "O que isso significa?".</p>
    <div class="form">${ta('descSimples', 'Descrição simples (opcional)', r.descSimples || '', 'Sem ela, o QG usa uma explicação da IA ou as regras cadastradas.')}</div>
    ${r.descIa ? `<div class="hb-rasc" role="status"><b>Rascunho da IA (ainda não salvo)</b><p>${h(r.descIa)}</p><div class="row"><button class="btn sm pri" data-act="hb-desc-usar">Usar este rascunho</button><button class="btn sm" data-act="hb-desc-x">Descartar</button></div><p class="small muted" style="margin:4px 0 0">Revise o texto; ele só fica guardado quando você usar o rascunho e salvar.</p></div>`
      : S.descIa ? '<p class="small muted" aria-live="polite">A IA está escrevendo o rascunho…</p>'
      : `<button class="btn sm" data-act="hb-desc-ia" ${!S.sample || S.negado ? 'disabled' : ''}>Pedir um rascunho à IA</button>${!S.sample || S.negado ? ' <span class="small muted">A IA não está disponível nesta visualização.</span>' : ''}`}
    ${S.descErro ? `<p class="notice bad" role="alert">${h(S.descErro)}</p>` : ''}</div>`;
  const corpo = r.tipo === 'antecedente' ? `<div class="panel"><h3>Antecedente</h3><div class="form">
      ${inp('nome', 'Nome em português *', r.nome, 'half')}${inp('original', 'Nome original', r.original, 'half')}
      <div class="f wide"><span class="small muted">Atributos que ele pode aumentar * (três)</span>${togs('atributos', atrs, 3)}</div>
      <div class="f wide"><span class="small muted">Perícias * (duas)</span>${togs('pericias', SKILLS.map(s => [s[0], s[1]]), 2)}</div>
      ${inp('talento', 'Talento de origem *', r.talento, 'half')}${inp('equipamento', 'Equipamento inicial (opcional)', r.equipamento, 'half')}
    </div></div>`
    : r.tipo === 'especie' ? `<div class="panel"><h3>Espécie</h3><div class="form">
      ${inp('nome', 'Nome em português *', r.nome, 'half')}${inp('original', 'Nome original', r.original, 'half')}
      ${sel('tamanho', 'Tamanho', r.tamanho, [['', '—'], ['Pequeno', 'Pequeno'], ['Médio', 'Médio'], ['Grande', 'Grande']])}
      <div class="f"><label for="hb-r-desl">Deslocamento (pés) *</label><input id="hb-r-desl" data-hbf="desl" inputmode="numeric" value="${h(r.desl)}"></div>
      ${ta('tracosTxt', 'Traços *', r.tracosTxt || '', 'Um por linha: "Nome. O que faz." O nome vira um link na ficha, com o texto.')}
    </div></div>`
    : r.tipo === 'classe' ? `<div class="panel"><h3>Classe</h3><div class="form">
      ${inp('nome', 'Nome em português *', r.nome, 'half')}${inp('original', 'Nome original', r.original, 'half')}
      ${sel('dado', 'Dado de vida *', r.dado, [['', '—'], ['6', 'd6'], ['8', 'd8'], ['10', 'd10'], ['12', 'd12']])}
      ${sel('armas', 'Treino com armas', r.armas, [['s', 'Simples'], ['sm', 'Simples e marciais']])}
      ${inp('armaduras', 'Treino com armaduras', r.armaduras, 'half')}
      <div class="f wide"><span class="small muted">Salvaguardas * (duas)</span>${togs('saves', atrs, 2)}</div>
      <div class="f"><label for="hb-r-nPericias">Perícias a escolher *</label><input id="hb-r-nPericias" data-hbf="nPericias" inputmode="numeric" value="${h(r.nPericias)}"></div>
      <div class="f wide"><span class="small muted">Lista de perícias da classe (nenhuma marcada = todas)</span>${togs('pericias', SKILLS.map(s => [s[0], s[1]]))}</div>
    </div></div>
    <div class="panel"><h3>Magia</h3><div class="form">
      ${sel('magia', 'Conjuração', r.magia, Object.entries(MAGIA_T))}
      ${r.magia ? sel('magiaAb', 'Atributo de conjuração *', r.magiaAb, [['', '—'], ...atrs]) : ''}
      ${r.magia ? `<div class="f"><label for="hb-r-truques">Truques (níveis 1, 4 e 10)</label><input id="hb-r-truques" data-hbf="truques" value="${h(r.truques)}" placeholder="${r.magia === 'meia' ? '0/0/0' : '2/3/4'}"><span class="hint">Vazio = ${r.magia === 'meia' ? 'nenhum' : '2/3/4'}.</span></div>` : ''}
      ${r.magia ? `<p class="small muted" style="flex-basis:100%;margin:0">Espaços de magia e magias preparadas seguem a tabela ${r.magia === 'total' ? 'do Mago/Clérigo (conjurador completo)' : r.magia === 'meia' ? 'do Paladino (meio conjurador)' : 'do Bruxo (Magia de Pacto)'}.</p>` : ''}
    </div></div>
    ${HC.listaHtml(r, HU)}${HC.cartoesHtml(r, HU)}`
    : r.tipo === 'subclasse' ? `<div class="panel"><h3>Subclasse</h3><div class="form">
      ${inp('nome', 'Nome em português *', r.nome, 'half')}${inp('original', 'Nome original', r.original, 'half')}
      ${sel('classe', 'Classe *', r.classe, [['', '—'], ...classesLista().map(c => [c.k, c.nome + (c.hb ? ' (Homebrew)' : '')])], 1)}
    </div></div>
    ${HC.cartoesHtml(r, HU)}${HC.sempreHtml(r, HU)}`
    : r.tipo === 'talento' ? `<div class="panel"><h3>Talento</h3><div class="form">
      ${inp('nome', 'Nome em português *', r.nome, 'half')}${inp('original', 'Nome original', r.original, 'half')}
      ${sel('categoria', 'Categoria *', r.categoria, Object.entries(CAT_T))}
      <div class="f wide"><span class="small muted">Aumento de atributo (+1): quais o talento pode aumentar (nenhum = não aumenta; todos = qualquer um)</span>${togs('atributos', atrs)}</div>
      ${ta('texto', 'O que o talento faz *', r.texto, 'Um benefício por linha. Não precisa repetir o aumento de atributo nem o pré-requisito.')}
    </div></div>
    <div class="panel"><h3>Pré-requisito</h3><div class="form">
      <div class="f wide"><span class="small muted">Atributo mínimo (basta um dos marcados)</span>${togs('reqAtr', atrs)}</div>
      ${r.reqAtr.length ? `<div class="f"><label for="hb-r-reqMin">Valor mínimo</label><input id="hb-r-reqMin" data-hbf="reqMin" inputmode="numeric" value="${h(r.reqMin)}"></div>` : ''}
      ${inp('reqOutro', 'Outro pré-requisito (opcional)', r.reqOutro, 'half')}
    </div>${chk('reqMagia', r.reqMagia, 'Exige conjuração', 'Só personagens de classe que conjura podem pegar.')}${chk('repetivel', r.repetivel, 'Pode ser escolhido mais de uma vez')}
      <p class="small muted" style="margin:8px 0 0">${r.categoria === 'geral' ? 'Talentos gerais já exigem nível 4.' : r.categoria === 'epica' ? 'Dádivas épicas já exigem nível 19.' : r.categoria === 'estilo' ? 'Talentos de estilo exigem a característica Estilo de Luta.' : 'Talentos de origem não têm nível mínimo.'}</p></div>`
    : r.tipo === 'perigo' ? `<div class="panel"><h3>Perigo</h3><div class="form">
      ${inp('nome', 'Nome em português *', r.nome, 'half')}${inp('original', 'Nome original', r.original, 'half')}
      ${ta('descricao', 'Como é', r.descricao, 'Aparência e onde costuma estar (ex.: manchas marrons no teto e nas paredes).')}
      ${ta('efeito', 'Efeito *', r.efeito, 'O que acontece com quem entra em contato. Para o dano e as CDs acompanharem o nível do grupo, escreva {dano} (dano forte), {leve} (dano leve) e {sv} (CD da salvaguarda); números escritos ficam fixos.')}
      <div class="f"><label for="hb-r-cd">CD para perceber</label><input id="hb-r-cd" data-hbf="cd" inputmode="numeric" value="${h(r.cd)}" placeholder="pelo nível"><span class="hint">Vazio = CD da faixa de nível do grupo.</span></div>
      ${inp('lidar', 'Como lidar (opcional)', r.lidar, 'half')}
    </div></div>
    <div class="panel"><h3>Onde ele aparece</h3>
      <div class="form" style="margin-bottom:10px"><div class="f"><label for="hb-r-nivelMin">Nível do grupo: de</label><input id="hb-r-nivelMin" data-hbf="nivelMin" inputmode="numeric" value="${h(r.nivelMin)}" placeholder="1"></div>
        <div class="f"><label for="hb-r-nivelMax">até</label><input id="hb-r-nivelMax" data-hbf="nivelMax" inputmode="numeric" value="${h(r.nivelMax)}" placeholder="20"></div>
        <span class="hint" style="flex-basis:100%">Ele só é sorteado quando o nível do grupo (ou do andar) está nesta faixa. Vazio = de 1 até 20.</span></div>
      <p class="small muted" style="margin:0 0 8px">Temas de masmorra *</p>${temaBtns()}
      ${soSalasChk('rev.soSalas', r.soSalas, true)}</div>`
    : r.tipo === 'armadilha' ? `<div class="panel"><h3>Armadilha</h3><div class="form">
      ${inp('nome', 'Nome em português *', r.nome, 'half')}${inp('original', 'Nome original', r.original, 'half')}
      ${ta('gatilho', 'Gatilho', r.gatilho, 'O que dispara a armadilha. Nas armadilhas sobre um tesouro, o QG troca por "Mexer no tesouro".')}
      ${ta('efeito', 'Efeito *', r.efeito, 'O que acontece quando dispara. Para o dano e as CDs acompanharem o nível do grupo, escreva {dano} (dano forte), {leve} (dano leve) e {sv} (CD da salvaguarda); números escritos ficam fixos.')}
      <div class="f"><label for="hb-r-cd">CD para perceber e desarmar</label><input id="hb-r-cd" data-hbf="cd" inputmode="numeric" value="${h(r.cd)}" placeholder="pelo nível"><span class="hint">Vazio = CD da faixa de nível do grupo.</span></div>
      ${inp('desarmar', 'Como desarmar (opcional)', r.desarmar, 'half')}
    </div></div>
    <div class="panel"><h3>Onde ela aparece</h3>
      <p class="small muted" style="margin:0 0 8px">Temas de masmorra *</p>${temaBtns()}
      ${soSalasChk('rev.soSalas', r.soSalas)}</div>`
    : mon ? `<div class="panel"><h3>Monstro</h3><div class="form">
      ${inp('pt', 'Nome em português *', r.pt, 'half')}${inp('en', 'Nome original', r.en, 'half')}
      <div class="f"><label for="hb-r-cr">Nível de Desafio *</label><select id="hb-r-cr" data-hbf="cr"><option value="">—</option>${CRS.map(c => `<option value="${c}"${c === r.cr ? ' selected' : ''}>ND ${c} (${fmt(X.CRXP[c])} XP)</option>`).join('')}</select></div>
      ${inp('ficha.tipo', 'Tamanho, tipo e tendência', r.ficha.tipo, 'half')}${inp('ficha.ca', 'Classe de Armadura', r.ficha.ca)}
      ${inp('ficha.pv', 'Pontos de Vida', r.ficha.pv)}${inp('ficha.desl', 'Deslocamento', r.ficha.desl, 'half')}${inp('ficha.ini', 'Iniciativa', r.ficha.ini)}
      <div class="f wide"><span class="small muted">Atributos</span><div class="hb-atr">${ATR.map((a, i) => `<label><b>${a}</b><input id="hb-r-atr${i}" data-hbf="ficha.atr.${i}" inputmode="numeric" value="${h(r.ficha.atr[i])}" aria-label="${a}"></label>`).join('')}</div></div>
      ${ta('ficha.infoTxt', 'Salvaguardas, perícias, resistências, sentidos, idiomas', r.ficha.infoTxt, 'Uma por linha, no formato "Sentidos: Visão no Escuro 18 m".')}
      ${ta('ficha.linhasTxt', 'Traços e ações', r.ficha.linhasTxt, 'Uma por linha. O trecho até o primeiro ponto aparece em destaque. Linhas como "— Ações —" viram títulos.')}
    </div></div>
    <div class="panel"><h3>Onde ele aparece</h3>
      <p class="small muted" style="margin:0 0 8px">Temas de masmorra *</p>
      <div class="row" style="gap:6px">${Object.entries(temas).map(([k, t]) => `<button class="btn sm${r.temas.includes(k) ? ' pri' : ''}" data-act="hb-tema" data-t="${k}" aria-pressed="${r.temas.includes(k)}">${h(t.nome)}</button>`).join('')}</div>
      <label class="hb-check"><input type="checkbox" data-hbc="rev.soChefe" ${r.soChefe ? 'checked' : ''}> <span><b>Só chefe de masmorra</b><br><span class="muted small">Só pode ser sorteado para a sala do chefe, nunca como monstro comum.</span></span></label></div>`
    : `<div class="panel"><h3>Item mágico</h3><div class="form">
      ${inp('nome', 'Nome em português *', r.nome, 'half')}${inp('original', 'Nome original', r.original, 'half')}
      <div class="f"><label for="hb-r-raridade">Raridade *</label><select id="hb-r-raridade" data-hbf="raridade"><option value="">—</option>${Object.entries(RARS).map(([k, l]) => `<option value="${k}"${k === r.raridade ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
      ${inp('categoria', 'Categoria', r.categoria)}${inp('sint', 'Sintonia', r.sint, 'half')}${inp('usos', 'Usos por dia (0 = não tem)', r.usos || '0', 'half')}
      ${ta('linhasTxt', 'O que o item faz *', r.linhasTxt, 'Uma propriedade por linha. O trecho até o primeiro ponto aparece em destaque.')}
    </div>
    <label class="hb-check"><input type="checkbox" data-hbc="rev.tesouro" ${r.tesouro ? 'checked' : ''}> <span><b>Pode aparecer nos tesouros das masmorras</b><br><span class="muted small">Entra no sorteio de tesouros da raridade escolhida.</span></span></label></div>
    ${armaPainel(r)}${munPainel(r)}${acaoPainel(r)}`;
  return `<div class="stack">
    <p class="notice">${r.id ? 'Editando um homebrew do catálogo.' : 'Confira o que o Claude leu. Corrija o que precisar antes de salvar.'}</p>
    ${AVISO_PRIV}
    ${corpo}${descPainel}${(mon || r.tipo === 'item') && r.img && X.img.pode() ? imgPainel(r) : ''}
    <div class="panel"><h3>Fonte *</h3><div class="form">
      ${inp('fonte.nome', 'De onde veio (livro, site, autor)', fo.nome, 'half')}${inp('fonte.pagina', 'Página', fo.pagina)}${inp('fonte.link', 'Link', fo.link)}
    </div>${fo.como || cert ? `<p class="small muted" style="margin:10px 0 0">${cert} ${fo.como ? 'Como o Claude identificou: ' + h(fo.como) : ''}</p>` : ''}</div>
    ${S.erro ? `<p class="notice bad" role="alert">${S.erro}</p>` : ''}
    <div class="row"><button class="btn pri" data-act="hb-salvar" ${S.salvando ? 'disabled' : ''}>${S.salvando ? 'Salvando…' : r.id ? 'Salvar alterações' : 'Salvar no catálogo'}</button>
      ${r.id ? '' : '<button class="btn" data-act="hb-voltar">Voltar ao material</button>'}<button class="btn" data-act="hb-descartar">${r.id ? 'Cancelar' : 'Descartar'}</button></div></div>`;
}
function view(){
  if (!M.isMestre()) return '';
  const n = Object.keys(S.lista).length;
  if (S.tela === 'masmorras') return `<div class="av hb">${sub(n)}${M.geradorView()}</div>`; /* o gerador é das masmorras (mesa-masmorras.js); aqui só o lugar dele */
  const corpo = S.tela === 'refs' ? refsView() : S.tela === 'novo' ? novo() : S.tela === 'revisar' && S.rev ? revisar() : catalogo();
  return `<div class="av hb">${sub(n)}<div class="stack">
    <p class="small muted hb-legal">⚖️ O que você cadastra aqui é responsabilidade da sua mesa. Use material próprio ou com licença aberta (como o SRD 5.2.1); não cadastre nem compartilhe texto ou imagem de livros e PDFs protegidos sem permissão.</p>
    ${S.tela === 'revisar' && S.rev && S.rev.ia ? `<p class="notice">${(window.IA_TAG||'')} Lido pela IA (Claude) a partir dos prints, do PDF ou do texto. Confira tudo antes de salvar.</p>` : ''}
    ${S.aviso ? `<p class="notice bad">${h(S.aviso)}</p>` : ''}${S.msg && S.tela === 'catalogo' ? `<p class="notice" role="status">${S.msg}</p>` : ''}${corpo}</div></div>`;
}

/* ---------- referências (textos de consulta do mestre, sem regras) ----------
   Coleção "referencias" (read admin, write admin): {titulo, tags[], fonte, texto, criado, atualizado}.
   Nada daqui entra nas fichas nem nos sorteios: é só para o mestre ler e pesquisar. */
const REF_DEMO = 'mesa-referencias-demo', REF_MAX = 200000;
const R = {lista:{}, carregou:false, aviso:'', msg:'', ed:null, aberto:null, apagar:null, busca:'', salvando:false, arrumando:null, erro:'', lendoPdf:null, pdfAviso:''};
const refVazia = () => ({titulo:'', tags:'', fonte:'', texto:''});
/* PDF: o pdf.js vem do cdnjs só quando alguém abre um PDF. O worker entra como <script> e roda na página
   (o sandbox do artifact não cria Worker de outro site); para ler texto isso basta. */
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
let pdfjsProm = null;
const carregaScript = src => new Promise((ok, falha) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = falha; document.head.appendChild(s); });
const pdfjs = () => pdfjsProm || (pdfjsProm = carregaScript(PDFJS + 'pdf.min.js').then(() => carregaScript(PDFJS + 'pdf.worker.min.js')).then(() => {
  const L = window.pdfjsLib; if (!L) throw new Error('pdfjs');
  L.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; return L;
}).catch(e => { pdfjsProm = null; throw e; }));
/* "3-5, 8" -> [3,4,5,8] (dentro de 1..n); vazio ou inválido -> todas */
const paginasDe = (s, n) => {
  const out = new Set();
  String(s || '').split(/[,;\s]+/).filter(Boolean).forEach(p => {
    const m = p.match(/^(\d+)(?:-(\d+))?$/); if (!m) return;
    let a = +m[1], b = m[2] ? +m[2] : a; if (a > b) [a, b] = [b, a];
    for (let i = Math.max(1, a); i <= Math.min(n, b) && out.size < 2000; i++) out.add(i);
  });
  return out.size ? [...out].sort((x, y) => x - y) : Array.from({length:n}, (_, i) => i + 1);
};
async function paginaImg(pg){
  const v0 = pg.getViewport({scale:1}), vp = pg.getViewport({scale:Math.min(3, 1400 / Math.max(v0.width, v0.height))});
  const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  await pg.render({canvasContext:ctx, viewport:vp}).promise;
  const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .88));
  return b ? new File([b], 'pagina-' + pg.pageNumber + '.jpg', {type:'image/jpeg'}) : null;
}
async function textoDoPdf(f, prog, op = {}){
  const L = await pdfjs(), max = op.max || REF_MAX;
  const doc = await L.getDocument({data:new Uint8Array(await f.arrayBuffer()), isEvalSupported:false}).promise;
  const lista = paginasDe(op.paginas, doc.numPages), pags = [], imgs = [];
  const fazImg = op.imgs > 0 && lista.length <= op.imgs;
  let total = 0, cortou = false;
  for (const [k, i] of lista.entries()){
    prog(k + 1, lista.length);
    const pg = await doc.getPage(i);
    if (fazImg){ try { const im = await paginaImg(pg); if (im) imgs.push(im); } catch {} }
    const tc = await pg.getTextContent();
    let linha = '', y = null; const linhas = [];
    for (const it of tc.items){
      if (typeof it.str !== 'string') continue;
      const yi = it.transform ? Math.round(it.transform[5]) : y;
      if (y !== null && yi !== null && Math.abs(yi - y) > 2 && linha.trim()){ linhas.push(linha); linha = ''; }
      linha += it.str; y = yi;
      if (it.hasEOL){ linhas.push(linha); linha = ''; }
    }
    if (linha.trim()) linhas.push(linha);
    const tx = linhas.map(l => l.replace(/\s+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
    if (tx){ pags.push(tx); total += tx.length + 2; }
    if (total > max){ cortou = true; break; }
  }
  const paginas = doc.numPages; doc.destroy();
  return {texto:pags.join('\n\n'), paginas, lidas:lista.length, cortou, imgs, muitasPags:op.imgs > 0 && !fazImg};
}
const tagsDe = s => Array.from(new Set(String(s || '').split(/[,;\n]/).map(t => t.trim()).filter(Boolean))).slice(0, 20);
/* dobra acentos e caixa sem mudar o tamanho do texto (os índices servem para recortar o original) */
const dobra = s => String(s || '').split('').map(c => (c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()[0] || c)).join('');
const termosDe = q => Array.from(new Set(norm(q).split(' ').filter(t => t.length > 1)));
function refLerDemo(){ try { return JSON.parse(localStorage.getItem(REF_DEMO) || '{}') || {}; } catch { return {}; } }
function refGravarDemo(){ try { const o = {}; Object.values(R.lista).forEach(x => { const {id, ...r} = x; o[id] = r; }); localStorage.setItem(REF_DEMO, JSON.stringify(o)); } catch {} }
/* marca os termos da busca num trecho de texto (já escapando o resto) */
function marca(txt, termos){
  txt = String(txt || '');
  if (!termos.length) return h(txt);
  const d = dobra(txt), rs = [];
  termos.forEach(t => { let i = d.indexOf(t); while (i >= 0){ rs.push([i, i + t.length]); i = d.indexOf(t, i + t.length); } });
  if (!rs.length) return h(txt);
  rs.sort((a, b) => a[0] - b[0]);
  let out = '', p = 0;
  rs.forEach(([a, b]) => { if (a < p) a = p; if (b <= a) return; out += h(txt.slice(p, a)) + '<mark>' + h(txt.slice(a, b)) + '</mark>'; p = b; });
  return out + h(txt.slice(p));
}
const inl = (s, termos) => marca(s, termos).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
/* texto → html: "# Título", "## Subtítulo", "- item"/"• item", parágrafos por linha em branco.
   Linhas quebradas no meio da frase (texto colado de PDF) voltam a ficar juntas. */
function refHtml(texto, termos){
  const L = String(texto || '').replace(/\r/g, '').split('\n').map(l => l.replace(/\s+$/, ''))
    .filter(l => !/^\s*(page|p[áa]gina)\s+\d+\s+(of|de)\s+\d+\s*$/i.test(l));
  const out = []; let par = null, lista = null;
  const fechaPar = () => { if (par){ out.push('<p>' + inl(par, termos) + '</p>'); par = null; } };
  const fechaLista = () => { if (lista){ out.push('<ul>' + lista.map(i => '<li>' + inl(i, termos) + '</li>').join('') + '</ul>'); lista = null; } };
  L.forEach(l0 => {
    const l = l0.trim();
    if (!l){ fechaPar(); fechaLista(); return; }
    let m;
    if ((m = l.match(/^(#{1,3})\s+(.+)$/))){ fechaPar(); fechaLista(); out.push((m[1].length === 1 ? '<h4>' : '<h5>') + inl(m[2], termos) + (m[1].length === 1 ? '</h4>' : '</h5>')); return; }
    if ((m = l.match(/^[-*•·●▪]\s+(.+)$/))){ fechaPar(); (lista = lista || []).push(m[1]); return; }
    if (/^\d+(\.\d+)*\.?\s+\S/.test(l) && l.length <= 70 && !/[.:;,]$/.test(l)){ fechaPar(); fechaLista(); out.push('<h5>' + inl(l, termos) + '</h5>'); return; }
    if (lista && !/[.!?:]$/.test(lista[lista.length - 1])){ lista[lista.length - 1] += ' ' + l; return; }
    fechaLista();
    par = par ? (/-$/.test(par) ? par.slice(0, -1) + l : par + ' ' + l) : l;
  });
  fechaPar(); fechaLista();
  return out.join('');
}
/* trecho do texto em volta do primeiro termo achado */
function trecho(x, termos){
  const t = String(x.texto || '').replace(/^\s*(page|p[áa]gina)\s+\d+\s+(of|de)\s+\d+\s*$/gim, '').replace(/^\s*#+\s*/gm, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  if (!termos.length) return h(t.slice(0, 220)) + (t.length > 220 ? '…' : '');
  const d = dobra(t); let i = -1;
  termos.some(k => { i = d.indexOf(k); return i >= 0; });
  if (i < 0) return h(t.slice(0, 220)) + (t.length > 220 ? '…' : '');
  const a = Math.max(0, i - 90), b = Math.min(t.length, i + 170);
  return (a ? '…' : '') + marca(t.slice(a, b), termos) + (b < t.length ? '…' : '');
}
function refAchados(){
  const termos = termosDe(R.busca);
  const todos = Object.values(R.lista).map(x => {
    if (!termos.length) return {x, p:0};
    const ti = dobra(x.titulo), tg = dobra(arr(x.tags).join(' ')), fo = dobra(x.fonte), tx = dobra(x.texto);
    let p = 0;
    for (const t of termos){
      const s = (ti.includes(t) ? 10 : 0) + (tg.includes(t) ? 6 : 0) + (fo.includes(t) ? 2 : 0) + (tx.includes(t) ? 1 + Math.min(4, tx.split(t).length - 2) * .25 : 0);
      if (!s) return null; p += s;
    }
    return {x, p};
  }).filter(Boolean);
  todos.sort((a, b) => (b.p - a.p) || String(a.x.titulo).localeCompare(String(b.x.titulo), 'pt'));
  return {termos, achados:todos.map(o => o.x)};
}
const dataTxt = ms => ms ? new Date(ms).toLocaleDateString('pt-BR') : '';
function refsLista(){
  if (!R.carregou) return '<div class="panel muted">Carregando as referências…</div>';
  const n = Object.keys(R.lista).length;
  if (!n) return `<div class="panel empty"><h2>Nenhuma referência ainda</h2><p>Guarde aqui textos para consultar durante o jogo: guias, lore, anotações de regras da casa, resumos de artigos. Nada disso vira regra nas fichas nem entra nos sorteios; é só para o mestre ler e pesquisar. Os jogadores não veem.</p><button class="btn pri" data-act="hb-ref-nova">Adicionar a primeira</button></div>`;
  const {termos, achados} = refAchados();
  if (!achados.length) return `<p class="muted">Nada encontrado para "${h(R.busca)}".</p>`;
  return `${termos.length ? `<p class="small muted" style="margin:0">${achados.length} de ${n} ${n === 1 ? 'referência' : 'referências'}</p>` : ''}<div class="cards">${achados.map(x => {
    const ab = R.aberto === x.id, ap = R.apagar === x.id;
    return `<div class="panel hb-card hb-ref${ab ? ' aberto' : ''}">
      <div style="min-width:0"><h3>${marca(x.titulo || 'Sem título', termos)}</h3>
        <p class="muted small" style="margin:2px 0 0">${x.fonte ? 'Fonte: ' + marca(x.fonte, termos) + ' · ' : ''}${fmt(String(x.texto || '').length)} caracteres${x.atualizado ? ' · ' + dataTxt(x.atualizado) : ''}${x.ia ? ' · organizado por IA ' + (window.IA_TAG||'') : ''}</p></div>
      ${arr(x.tags).length ? `<div class="row" style="gap:6px">${arr(x.tags).map(t => `<button class="chip hb-tag" data-act="hb-ref-tag" data-t="${h(t)}" title="Buscar esta etiqueta">${marca(t, termos)}</button>`).join('')}</div>` : ''}
      ${ab ? `<div class="ficha hb-ref-texto">${refHtml(x.texto, termos)}</div>` : `<p class="small hb-trecho" style="margin:0">${trecho(x, termos)}</p>`}
      <div class="row"><button class="btn sm${ab ? '' : ' pri'}" data-act="hb-ref-ler" data-id="${h(x.id)}" aria-expanded="${ab}">${ab ? 'Fechar' : 'Ler'}</button><button class="btn sm" data-act="hb-ref-editar" data-id="${h(x.id)}">Editar</button>
        <button class="btn sm danger" data-act="hb-ref-excluir" data-id="${h(x.id)}">${ap ? 'Confirmar exclusão' : 'Excluir'}</button>${ap ? '<button class="btn sm" data-act="hb-ref-nao">Cancelar</button>' : ''}</div>
    </div>`; }).join('')}</div>`;
}
function refEditor(){
  const e = R.ed, n = String(e.texto || '').length, podeIa = !!S.sample && !S.negado;
  const ger = R.arrumando ? `<div class="row" aria-live="polite"><span class="st run">Arrumando</span><span class="small muted" id="hb-ref-chars">${R.arrumando.chars ? fmt(R.arrumando.chars) + ' caracteres recebidos' : 'o Claude está organizando o texto…'}</span><button class="btn sm" data-act="hb-ref-parar">Parar</button></div>` : '';
  return `<div class="panel"><h3>${e.id ? 'Editar referência' : 'Nova referência'}</h3>
    <div class="form">
      <div class="f wide"><label for="hb-ref-titulo">Título *</label><input id="hb-ref-titulo" data-ref="titulo" value="${h(e.titulo)}" placeholder="Ex.: O caminho para a lichdom"></div>
      <div class="f half"><label for="hb-ref-tags">Etiquetas</label><input id="hb-ref-tags" data-ref="tags" value="${h(e.tags)}" placeholder="lich, morto-vivo, vilão"><span class="hint">Separadas por vírgula. Ajudam na busca.</span></div>
      <div class="f half"><label for="hb-ref-fonte">Fonte</label><input id="hb-ref-fonte" data-ref="fonte" value="${h(e.fonte)}" placeholder="Site, livro, autor ou &quot;anotação minha&quot;"></div>
      <div class="f wide"><label for="hb-ref-texto">Texto *</label><textarea id="hb-ref-texto" data-ref="texto" rows="${Math.min(28, Math.max(10, String(e.texto).split('\n').length + 2))}" placeholder="Cole o texto aqui.">${h(e.texto)}</textarea>
        <span class="hint">De um PDF: use o botão "Abrir arquivo" abaixo (ou copie e cole o texto). Para organizar à mão: "# Título", "## Subtítulo" e "- item" no começo da linha; **assim** fica em negrito. <span id="hb-ref-n">${fmt(n)}</span> de ${fmt(REF_MAX)} caracteres.</span></div>
    </div>
    <div class="row" style="margin-top:10px"><label class="btn sm"${R.lendoPdf ? ' style="opacity:.5;pointer-events:none"' : ''}><input type="file" accept=".pdf,application/pdf,.txt,.md,.markdown,text/plain,text/markdown" data-hb-reffile hidden ${R.lendoPdf ? 'disabled' : ''}>Abrir arquivo (PDF, .txt ou .md)</label>
      ${podeIa ? `<button class="btn sm" data-act="hb-ref-arrumar" ${R.arrumando || !n ? 'disabled' : ''} title="Títulos, listas e parágrafos; não resume nem muda as palavras">Organizar com o Claude</button>` : ''}</div>
    ${ger}
    ${R.lendoPdf ? `<div class="row" aria-live="polite"><span class="st run">Lendo PDF</span><span class="small muted" id="hb-ref-pdf">${h(R.lendoPdf)}</span></div>` : ''}
    ${R.pdfAviso ? `<p class="notice" role="status">${h(R.pdfAviso)}</p>` : ''}
    ${R.erro ? `<p class="notice bad" role="alert">${h(R.erro)}</p>` : ''}
    ${n ? `<details style="margin-top:10px"><summary class="small">Prévia</summary><div class="ficha hb-ref-texto" style="margin-top:8px">${refHtml(e.texto, [])}</div></details>` : ''}
    <div class="row" style="margin-top:12px"><button class="btn pri" data-act="hb-ref-salvar" ${R.salvando || R.arrumando ? 'disabled' : ''}>${R.salvando ? 'Salvando…' : e.id ? 'Salvar alterações' : 'Salvar referência'}</button><button class="btn" data-act="hb-ref-cancelar">Cancelar</button></div></div>`;
}
function refsView(){
  if (R.ed) return refEditor();
  return `${R.aviso ? `<p class="notice bad">${h(R.aviso)}</p>` : ''}${R.msg ? `<p class="notice" role="status">${R.msg}</p>` : ''}
    <div class="row between"><button class="btn pri" data-act="hb-ref-nova">Nova referência</button>
      <div class="f" style="flex:1 1 220px;max-width:380px"><input id="hb-ref-busca" data-hb-refbusca type="search" value="${h(R.busca)}" placeholder="Pesquisar no título, nas etiquetas e no texto" aria-label="Pesquisar nas referências"></div></div>
    <p class="small muted" style="margin:0">Textos só de consulta, para o mestre. Não viram regra nas fichas nem entram nos sorteios, e os jogadores não veem.</p>
    <div id="hb-ref-lista" class="stack">${refsLista()}</div>`;
}
function juntaTexto(tx, nome){
  R.ed.texto = str(R.ed.texto) ? R.ed.texto.replace(/\s+$/, '') + '\n\n' + tx : tx;
  if (!str(R.ed.titulo)) R.ed.titulo = nome.replace(/\.[^.]+$/, '');
}
async function refPdf(f){
  if (R.lendoPdf) return;
  if (f.size > 60 * 1024 * 1024){ R.erro = 'PDF grande demais (até 60 MB).'; render(); return; }
  R.erro = ''; R.pdfAviso = ''; R.lendoPdf = 'abrindo o arquivo…'; render();
  try {
    const r = await textoDoPdf(f, (i, n) => { R.lendoPdf = 'página ' + i + ' de ' + n; const el = $('#hb-ref-pdf'); if (el) el.textContent = R.lendoPdf; });
    R.lendoPdf = null;
    if (!R.ed) return;
    if (!r.texto.trim()){ R.erro = 'Este PDF não tem texto para copiar (deve ser página escaneada, só imagem). Não dá para ler o texto dele aqui.'; render(); return; }
    const livre = REF_MAX - String(R.ed.texto || '').length - 2;
    let tx = r.texto, cortou = r.cortou;
    if (tx.length > livre){ tx = tx.slice(0, Math.max(0, livre)); cortou = true; }
    if (!tx.trim()){ R.erro = 'Não cabe mais texto nesta referência (limite de ' + fmt(REF_MAX) + ' caracteres).'; render(); return; }
    juntaTexto(tx, f.name);
    R.pdfAviso = 'PDF lido: ' + r.paginas + (r.paginas === 1 ? ' página' : ' páginas') + ', ' + fmt(tx.length) + ' caracteres.' + (cortou ? ' O texto passou do limite de ' + fmt(REF_MAX) + ' caracteres e foi cortado; o resto pode ir numa segunda referência.' : '') + ' Confira a prévia; o botão Organizar com o Claude arruma títulos e listas.';
  } catch (e){
    R.lendoPdf = null;
    R.erro = /password/i.test(String(e && (e.name || e.message))) ? 'Este PDF tem senha. Abra-o, salve uma cópia sem senha e tente de novo.' : 'Não consegui ler este PDF. Se continuar, abra o arquivo, Ctrl+A, Ctrl+C e cole o texto.';
  }
  render();
}
async function refSalvar(){
  const e = R.ed; if (!e || R.salvando) return;
  const titulo = str(e.titulo), texto = String(e.texto || '').replace(/\r/g, '').trim();
  if (!titulo || !texto){ R.erro = 'Preencha o título e o texto.'; render(); return; }
  if (texto.length > REF_MAX){ R.erro = 'O texto passou de ' + fmt(REF_MAX) + ' caracteres. Divida em duas referências.'; render(); return; }
  const agora = Date.now(), antigo = e.id ? R.lista[e.id] : null;
  const id = e.id || 'r-' + slug(titulo) + '-' + Math.random().toString(36).slice(2, 6);
  const doc = {titulo, tags:tagsDe(e.tags), fonte:str(e.fonte), texto, criado:(antigo && antigo.criado) || agora, atualizado:agora};
  R.salvando = true; R.erro = ''; render();
  try {
    if (S.db) await S.db.collection('referencias').doc(id).set(doc);
    R.lista = {...R.lista, [id]:{id, ...doc}}; if (!S.db) refGravarDemo();
    R.ed = null; R.pdfAviso = ''; R.aberto = id; R.msg = h(titulo) + (antigo ? ' foi atualizada.' : ' foi guardada nas referências.');
  } catch (err){ R.erro = 'Não foi possível salvar (' + ((err && (err.code || err.message)) || 'erro') + ').'; }
  R.salvando = false; render();
}
async function refArrumar(){
  const e = R.ed; if (!e || !S.sample || R.arrumando) return;
  const texto = String(e.texto || '').trim(); if (!texto) return;
  if (texto.length > 60000){ R.erro = 'Texto grande demais para organizar de uma vez (mais de 60 mil caracteres). Organize em partes ou salve como está.'; render(); return; }
  const ctl = new AbortController();
  R.erro = ''; R.arrumando = {chars:0, ctl}; render();
  const prompt = `Organize o texto abaixo para leitura numa ferramenta de mestre de RPG. Ele foi colado de um PDF ou site, com quebras de linha no meio das frases.

Regras:
- NÃO resuma, NÃO traduza e NÃO mude, acrescente ou tire palavras do conteúdo. Mantenha tudo, na mesma ordem.
- Junte as linhas quebradas no meio da frase. Separe parágrafos com uma linha em branco.
- Títulos de seção: linha começando com "## " (o título principal do documento com "# ").
- Itens de lista: linha começando com "- ".
- Termos em destaque no começo de um parágrafo ou item (como "Alinhamento." ou "Forma:") podem ficar em **negrito**.
- Tire cabeçalhos e rodapés de página, como "Page 1 of 5" ou números de página soltos.
- Responda SÓ com o texto organizado, sem comentários antes ou depois.

Texto:
"""
${texto}
"""`;
  try {
    const r = await S.sample(prompt, {modelTier:'default', cache:false, signal:ctl.signal,
      onText:({text}) => { if (R.arrumando){ R.arrumando.chars = text.length; const el = $('#hb-ref-chars'); if (el) el.textContent = fmt(text.length) + ' caracteres recebidos'; } }});
    const novo = String((r && r.text) || '').replace(/^\s*"""\s*|\s*"""\s*$/g, '').trim();
    if (r && r.truncated) R.erro = 'A resposta veio cortada: o texto original foi mantido.';
    else if (!novo || novo.length < texto.length * .6) R.erro = 'A organização veio incompleta: o texto original foi mantido.';
    else { e.texto = novo; e.ia = true; if (!str(e.titulo)){ const m = novo.match(/^#\s+(.+)$/m); if (m) e.titulo = m[1].trim(); } }
  } catch (err){
    R.erro = err && err.name === 'AbortError' ? 'Organização interrompida: o texto original foi mantido.' : msgErro(err);
    if (err && err.code === 'not_granted') S.negado = true;
  }
  R.arrumando = null; render();
}
function refsStart(db){
  if (!db){ const o = refLerDemo(); R.lista = Object.fromEntries(Object.entries(o).map(([id, x]) => [id, {id, ...x}])); R.carregou = true; return; }
  const t = setTimeout(() => { if (!R.carregou){ R.aviso = 'Ainda não consegui ler as referências. Elas aparecem assim que a conexão responder.'; render(); } }, 10000);
  db.collection('referencias').onSnapshot(snap => {
    const novo = {}; snap.docs.forEach(d => { novo[d.id] = {id:d.id, ...d.data()}; });
    R.lista = novo; if (!snap.metadata || !snap.metadata.fromCache){ clearTimeout(t); R.carregou = true; R.aviso = ''; }
    if (M.abaHb()) render();
  }, err => { clearTimeout(t); R.carregou = true; R.aviso = 'Não consegui ler as referências (' + ((err && err.code) || 'erro') + ').'; render(); });
}
function refClick(a, t){
  const id = t.dataset.id;
  if (a === 'nova'){ R.ed = refVazia(); R.erro = ''; R.pdfAviso = ''; R.msg = ''; render(); setTimeout(() => { const el = $('#hb-ref-titulo'); if (el) el.focus(); }, 0); return true; }
  if (a === 'editar'){ const x = R.lista[id]; if (!x) return true; R.pdfAviso = ''; R.ed = {id, titulo:x.titulo || '', tags:arr(x.tags).join(', '), fonte:x.fonte || '', texto:x.texto || ''}; R.erro = ''; R.msg = ''; render(); window.scrollTo(0, 0); return true; }
  if (a === 'cancelar'){ if (R.arrumando) R.arrumando.ctl.abort(); R.ed = null; R.erro = ''; R.pdfAviso = ''; render(); return true; }
  if (a === 'salvar'){ refSalvar(); return true; }
  if (a === 'arrumar'){ refArrumar(); return true; }
  if (a === 'parar'){ if (R.arrumando) R.arrumando.ctl.abort(); return true; }
  if (a === 'ler'){ R.aberto = R.aberto === id ? null : id; R.msg = ''; render(); return true; }
  if (a === 'tag'){ R.busca = t.dataset.t || ''; render(); return true; }
  if (a === 'nao'){ R.apagar = null; render(); return true; }
  if (a === 'excluir'){
    if (R.apagar !== id){ R.apagar = id; render(); return true; }
    const x = R.lista[id], nome = x ? x.titulo : ''; R.apagar = null;
    (S.db ? S.db.collection('referencias').doc(id).delete() : Promise.resolve()).then(() => {
      const L = {...R.lista}; delete L[id]; R.lista = L; if (!S.db) refGravarDemo(); if (R.aberto === id) R.aberto = null;
      R.msg = h(nome) + ' saiu das referências.'; render();
    }, err => { R.msg = 'Não foi possível excluir (' + h((err && (err.code || err.message)) || 'erro') + ').'; render(); });
    return true;
  }
  return false;
}

/* ---------- eventos (só nesta aba) ---------- */
function setPath(o, path, v){ const ks = path.split('.'); let x = o; ks.slice(0, -1).forEach(k => { x = x[k]; }); x[ks[ks.length - 1]] = v; }
document.addEventListener('click', e => {
  if (!M.abaHb()) return;
  const t = e.target.closest('[data-act^="hb-"]'); if (!t) return;
  const a = t.dataset.act.slice(3), id = t.dataset.id;
  if (a === 'catalogo'){ S.tela = 'catalogo'; S.erro = ''; render(); return; }
  if (a === 'masmorras'){ S.tela = 'masmorras'; S.erro = ''; S.msg = ''; render(); return; }
  if (a === 'refs'){ S.tela = 'refs'; S.msg = ''; R.msg = ''; render(); return; }
  if (a.startsWith('ref-') && refClick(a.slice(4), t)) return;
  if (a === 'novo'){ S.tela = S.rev && !S.rev.id ? 'revisar' : 'novo'; if (S.rev && S.rev.id){ S.rev = null; S.tela = 'novo'; } S.msg = ''; S.erro = ''; render(); return; }
  if (a === 'filtro'){ S.filtro = t.dataset.f; render(); return; }
  if (a === 'tipo'){ S.form.tipo = t.dataset.t; render(); return; }
  if (a === 'img-del'){ S.form.imgs.splice(+t.dataset.i, 1); S.erro = ''; render(); return; }
  if (a === 'ler'){ ler(); return; }
  if (a === 'parar'){ if (S.ger) S.ger.ctl.abort(); return; }
  if (a === 'manual'){ manual(); return; }
  if (a === 'img-modo' && S.rev && S.rev.img){ S.rev.img.modo = t.dataset.m; render(); return; }
  if (a === 'img-print' && S.rev && S.rev.img){ const im = S.rev.img, i = +t.dataset.i; if (im.i !== i){ im.i = i; im.caixa = [0, 0, 1, 1]; im.achou = false; } render(); return; }
  if (a === 'tog' && S.rev){ const L = S.rev[t.dataset.k], v = t.dataset.v, i = L.indexOf(v), max = +t.dataset.max || 0;
    if (i >= 0) L.splice(i, 1); else { if (max && L.length >= max) L.shift(); L.push(v); } render(); return; }
  if (/^(feat|mag|sem)-/.test(a) && S.rev && S.rev.feats && HC.clique(a, t, S.rev)){ S.erro = ''; render(); const fo = S.rev.foco; S.rev.foco = ''; if (fo){ const el = document.getElementById(fo); if (el) el.focus(); } return; }
  if (a === 'tema'){ const k = t.dataset.t, L = S.rev.temas; const i = L.indexOf(k); if (i >= 0) L.splice(i, 1); else L.push(k); render(); return; }
  if (a === 'salvar'){ salvar(); return; }
  if (a === 'desc-ia'){ descIa(); return; }
  if (a === 'acao-texto' && S.rev){ const x = acaoDoTexto(S.rev.linhasTxt); if (x){ S.rev.acao = acaoRev(x); S.rev.acao.on = true; } render(); return; }
  if (a === 'desc-usar' && S.rev){ S.rev.descSimples = S.rev.descIa || ''; S.rev.descIa = ''; render(); return; }
  if (a === 'desc-x' && S.rev){ S.rev.descIa = ''; render(); return; }
  if (a === 'voltar'){ S.tela = 'novo'; S.erro = ''; render(); return; }
  if (a === 'descartar'){ const ed = S.rev && S.rev.id; S.rev = null; S.erro = ''; if (!ed) S.form = formVazio(); S.pdfAviso = ''; S.tela = ed ? 'catalogo' : 'novo'; render(); return; }
  if (a === 'ver'){ S.aberto = S.aberto === id ? null : id; render(); return; }
  if (a === 'editar'){ editar(id); return; }
  if (a === 'nao'){ S.apagar = null; render(); return; }
  if (a === 'excluir'){
    if (S.apagar !== id){ S.apagar = id; render(); return; }
    const x = S.lista[id], nome = x ? x.pt || x.nome : '';
    S.apagar = null;
    excluirDoc(id).then(() => { S.msg = h(nome) + ' saiu do catálogo.'; if (x && (x.tipo === 'monstro' || x.tipo === 'item') && X.img.de(imgK(x))) X.img.remover(imgK(x)).catch(e => falhou('apagar imagem do homebrew', e)); render(); }, err => { S.msg = 'Não foi possível excluir (' + h((err && (err.code || err.message)) || 'erro') + ').'; render(); });
    return;
  }
});
document.addEventListener('input', e => {
  if (!M.abaHb()) return;
  const el = e.target;
  if (el.dataset.ref && R.ed){ R.ed[el.dataset.ref] = el.value; if (el.dataset.ref === 'texto'){ const c = $('#hb-ref-n'); if (c) c.textContent = fmt(el.value.length); } return; }
  if (el.hasAttribute('data-hb-refbusca')){ R.busca = el.value; const l = $('#hb-ref-lista'); if (l) l.innerHTML = refsLista(); return; }
  if (el.dataset.hbm){ S.form[el.dataset.hbm] = el.value; return; }
  if (el.dataset.hbf && S.rev){ setPath(S.rev, el.dataset.hbf, el.value); if (S.rev.feats) HC.vivo(S.rev, el.dataset.hbf); return; }
  if (el.dataset.hbCaixa != null && S.rev && S.rev.img){
    const c = S.rev.img.caixa, k = +el.dataset.hbCaixa, v = +el.value / 100, min = .04;
    c[k] = k < 2 ? Math.min(v, c[k + 2] - min) : Math.max(v, c[k - 2] + min);
    c[k] = Math.max(0, Math.min(1, c[k])); if (Math.round(c[k] * 100) !== +el.value) el.value = Math.round(c[k] * 100);
    desenharRecorte(); return;
  }
  if (el.hasAttribute('data-hb-busca')){
    const q = norm(el.value); let vis = 0;
    document.querySelectorAll('#hb-cards .hb-card').forEach(c => { const ok = !q || c.dataset.busca.includes(q); c.hidden = !ok; if (ok) vis++; });
    const n = $('#hb-nada'); if (n) n.hidden = vis > 0;
  }
});
document.addEventListener('change', e => {
  if (!M.abaHb()) return;
  const el = e.target;
  if (el.dataset.hbc){ const k = el.dataset.hbc; if (k.startsWith('rev.')){ if (S.rev){ setPath(S.rev, k.slice(4), el.checked); if (k === 'rev.arma.on' || k === 'rev.acao.on' || k === 'rev.mun.on' || k === 'rev.mun.area' || el.hasAttribute('data-hbr')) render(); } } else S.form[k] = el.checked; return; }
  if (el.hasAttribute('data-hb-imgfile') && S.rev && S.rev.img){
    const f = el.files && el.files[0]; el.value = ''; if (!f) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)){ S.erro = 'Formato de imagem não aceito. Use PNG, JPG ou WebP.'; render(); return; }
    miniatura(f).then(mini => { S.rev.img.arquivo = f; S.rev.img.mini = mini; S.erro = ''; render(); }, () => { S.erro = 'Não consegui abrir esta imagem.'; render(); });
    return;
  }
  if (el.dataset.hbf && S.rev){ setPath(S.rev, el.dataset.hbf, el.value); if (el.dataset.hbf === 'magia' || el.dataset.hbf === 'categoria' || el.dataset.hbf === 'arma.base' || el.dataset.hbf === 'acao.tipo' || el.dataset.hbf === 'acao.fo' || el.dataset.hbf === 'mun.af' || el.hasAttribute('data-hbr')) render(); return; }
  if (el.hasAttribute('data-hb-reffile') && R.ed){
    const f = el.files && el.files[0]; el.value = ''; if (!f) return;
    if (f.size > REF_MAX * 4 && !/\.pdf$/i.test(f.name) && f.type !== 'application/pdf'){ R.erro = 'Arquivo grande demais.'; render(); return; }
    if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf'){ refPdf(f); return; }
    f.text().then(tx => { R.ed.texto = str(R.ed.texto) ? R.ed.texto.replace(/\s+$/, '') + '\n\n' + tx : tx; if (!str(R.ed.titulo)) R.ed.titulo = f.name.replace(/\.[^.]+$/, ''); R.erro = ''; render(); }, () => { R.erro = 'Não consegui ler o arquivo.'; render(); });
    return;
  }
  if (el.hasAttribute('data-hb-pdf')){ const f = el.files && el.files[0]; el.value = ''; if (f) formPdf(f); return; }
  if (el.hasAttribute('data-hb-file')){ const fs = Array.from(el.files || []); el.value = ''; addImgs(fs); }
});
document.addEventListener('paste', e => {
  if (!M.abaHb() || S.tela !== 'novo' || !(S.lim && S.lim.images)) return;
  const fs = Array.from((e.clipboardData && e.clipboardData.files) || []).filter(f => String(f.type).startsWith('image/'));
  if (fs.length){ e.preventDefault(); addImgs(fs); }
});
document.addEventListener('dragover', e => { if (M.abaHb() && e.target.closest && e.target.closest('#hb-drop')){ e.preventDefault(); e.target.closest('#hb-drop').classList.add('sobre'); } });
document.addEventListener('dragleave', e => { const d = e.target.closest && e.target.closest('#hb-drop'); if (d) d.classList.remove('sobre'); });
document.addEventListener('drop', e => { if (!M.abaHb()) return; const d = e.target.closest && e.target.closest('#hb-drop'); if (!d) return; e.preventDefault(); d.classList.remove('sobre'); addImgs(e.dataTransfer && e.dataTransfer.files); });

/* ---------- início ---------- */
function start(db){
  S.db = db || null;
  refsStart(db);
  if (!db){ const o = lerDemo(); S.lista = Object.fromEntries(Object.entries(o).map(([id, x]) => [id, {id, ...x}])); S.carregou = true; aplicar(); }
  else {
    const t = setTimeout(() => { if (!S.carregou){ S.aviso = 'Ainda não consegui ler o catálogo de homebrew. Ele aparece assim que a conexão responder.'; render(); } }, 10000);
    db.collection('homebrew').onSnapshot(snap => {
      const novo = {}; snap.docs.forEach(d => { const v = d.data(); if (v && v.tipo === 'eventos') return; /* eventos (aba Eventos) moram nesta coleção */ novo[d.id] = {id:d.id, ...v}; });
      S.lista = novo; if (!snap.metadata || !snap.metadata.fromCache){ clearTimeout(t); S.carregou = true; S.aviso = ''; }
      aplicar(); render();
    }, err => { clearTimeout(t); S.carregou = true; S.aviso = 'Não consegui ler o catálogo de homebrew (' + ((err && err.code) || 'erro') + ').'; render(); });
  }
  if (window.claude && typeof window.claude.use === 'function'){
    Promise.resolve(window.claude.use('sample')).then(async x => {
      S.sample = x || null;
      if (x && typeof x.limits === 'function'){ try { S.lim = await x.limits(); } catch { S.lim = {}; } } else S.lim = {};
      render();
    }, () => {});
  }
}
return {view, start, gerador:() => S.tela === 'masmorras', irGerador:() => { S.tela = 'masmorras'; S.erro = ''; S.msg = ''; }, iaTeste:fn => { S.sample = fn; }, _S:S};
};
