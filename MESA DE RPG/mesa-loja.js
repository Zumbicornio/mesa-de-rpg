/* ================= LOJAS (aba Loja) =================
   Arquivo separado do mesa.html. O mestre sorteia lojas de uma cidade (armazém, ferreiro, templo...): cada loja tem
   o estoque básico do tipo (preços do SRD 5.2.1, limitado pela riqueza da cidade) e de 1 a 5 itens mágicos de raridade
   mais alta (mais itens e raridades maiores quanto mais rica a cidade), sorteados dos itens da Mesa e do Homebrew.
   O mestre ajusta e mostra a loja aos jogadores (só vitrine: não há compra pela Mesa).
   Dados: coleção "lojas" (só mestres) e "lojasPub" (cópia dos jogadores, sem os itens escondidos).
   O estoque básico não vai para o banco: sai sempre igual da semente, do tipo e da riqueza da loja. */
window.MESA_LOJA = function(M){
'use strict';
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr = x => Array.isArray(x) ? x : [];
const novoId = () => 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const DEMO = 'mesa-loja-demo';
const render = () => M.render();

/* ---------- sorteio com semente (estoque básico estável) ---------- */
function rngDe(seed){
  let a = 1779033703 ^ String(seed).length;
  for (let i = 0; i < String(seed).length; i++){ a = Math.imul(a ^ String(seed).charCodeAt(i), 3432918353); a = a << 13 | a >>> 19; }
  let s = a >>> 0;
  return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const rnd = Math.random;
const pick = (L, r = rnd) => L[Math.floor(r() * L.length)];
const entre = (a, b, r = rnd) => a + Math.floor(r() * (b - a + 1));
function embaralhar(L, r = rnd){ const x = L.slice(); for (let i = x.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; }

/* ---------- riqueza ---------- */
const RIQ = {
  pobre:    {nome:'Pobre',    lugar:'aldeia',        lim:5000,     comuns:[0, 1], raros:[1, 1], pesos:{incomum:1}},
  modesta:  {nome:'Modesta',  lugar:'vila',          lim:20000,    comuns:[1, 1], raros:[1, 2], pesos:{incomum:.85, rara:.15}},
  prospera: {nome:'Próspera', lugar:'cidade',        lim:100000,   comuns:[1, 2], raros:[2, 3], pesos:{incomum:.55, rara:.4, muitorara:.05}},
  rica:     {nome:'Rica',     lugar:'cidade grande', lim:500000,   comuns:[1, 2], raros:[3, 4], pesos:{incomum:.3, rara:.5, muitorara:.18, lendaria:.02}},
  opulenta: {nome:'Opulenta', lugar:'metrópole',     lim:Infinity, comuns:[2, 3], raros:[4, 5], pesos:{incomum:.15, rara:.45, muitorara:.3, lendaria:.1}}
};
const RIQ_ORD = Object.keys(RIQ);
const RAR = {comum:'Comum', incomum:'Incomum', rara:'Raro', muitorara:'Muito raro', lendaria:'Lendário'};
const RAR_ORD = Object.keys(RAR);
/* valores do SRD 5.2.1 (100, 400, 4.000, 40.000, 200.000 PO); a loja sorteia de metade a uma vez e meia */
const RAR_PO = {comum:[50, 150], incomum:[200, 600], rara:[2000, 6000], muitorara:[20000, 60000], lendaria:[100000, 300000]};

/* ---------- tipos de loja ---------- */
const TIPOS = {
  armazem:   {nome:'Armazém geral',          ic:'🛒', min:'pobre'},
  ferreiro:  {nome:'Ferreiro e armeiro',     ic:'⚒️', min:'pobre'},
  armaduras: {nome:'Armaduras',              ic:'🛡️', min:'prospera'},
  alquimista:{nome:'Alquimista e boticário', ic:'⚗️', min:'modesta'},
  arcana:    {nome:'Loja arcana',            ic:'🔮', min:'prospera'},
  templo:    {nome:'Templo',                 ic:'⛪', min:'pobre'},
  arqueiro:  {nome:'Arqueiro e caçador',     ic:'🏹', min:'modesta'},
  estabulo:  {nome:'Estábulo e cocheira',    ic:'🐎', min:'pobre'},
  alfaiate:  {nome:'Alfaiate e couro',       ic:'🧵', min:'modesta'},
  joalheiro: {nome:'Joalheiro',              ic:'💎', min:'rica'},
  taverna:   {nome:'Taverna e estalagem',    ic:'🍺', min:'pobre'}
};
const NOMES = {
  armazem:['Armazém do Viajante','Empório da Encruzilhada','Secos e Molhados da Praça','O Baú Sem Fundo','Mercearia do Velho Tobias','Provisões da Estrada'],
  ferreiro:['A Bigorna Rubra','Forja do Martelo Alto','Lâminas de Brasa','O Malho de Ferro','Forja dos Três Martelos','Aço e Faísca'],
  armaduras:['Escudo e Cota','A Couraça Dourada','Armaduras do Bastião','O Elmo Amassado','Placas e Rebites','Guarda de Aço'],
  alquimista:['O Caldeirão Borbulhante','Ervas e Frascos','Boticário da Lua Verde','O Alambique Fumegante','Remédios da Senhora Ilma','Essências Raras'],
  arcana:['O Tomo Cintilante','Torre do Arcano','Velas e Pergaminhos','O Olho do Mago','Curiosidades Arcanas','A Varinha Torta'],
  templo:['Templo da Aurora','Santuário da Luz Serena','Capela do Peregrino','Casa da Misericórdia','Templo do Sol Nascente','Abrigo dos Fiéis'],
  arqueiro:['A Flecha Certeira','Arcos do Bosque','O Caçador Paciente','Pena e Corda','Aljava Cheia','Trilha do Cervo'],
  estabulo:['Estábulo da Ferradura','Cocheira do Portão','Rédeas Firmes','O Potro Malhado','Cavalariça do Moinho','Estrebaria da Colina'],
  alfaiate:['Agulha de Prata','Couros e Costuras','O Manto Bordado','Tecidos Finos da Rua Alta','Selaria e Curtume','Linha e Dedal'],
  joalheiro:['O Brilho da Gema','Joias do Dragão Adormecido','Ourivesaria Lua de Prata','A Pérola Negra','Pedras e Anéis','O Cofre Cintilante'],
  taverna:['A Caneca Transbordante','Estalagem do Viajante Cansado','O Dragão Sonolento','Taverna da Lareira','O Barril Furado','Pouso do Corvo']
};

/* ---------- estoque básico (preços do SRD 5.2.1 em peças de cobre: 1 PO = 100 PC, 1 PP = 10 PC) ----------
   [nome, preço, informação, riqueza mínima]. Itens acima do limite da riqueza não aparecem. */
const PRECO_ARMA = {adaga:200, azagaia:50, bordao:20, clava:10, clava_grande:20, foice_curta:100, lanca:100, maca:500, machadinha:500, martelo_leve:200,
  arco_curto:2500, besta_leve:2500, dardo:5, funda:10, alabarda:2000, chicote:200, cimitarra:2500, espada_curta:1000, espada_grande:5000, espada_longa:1500,
  glaive:2000, lanca_montaria:1000, maca_estrela:1500, machado_batalha:1000, machado_grande:3000, malho:1000, mangual:1000, martelo_guerra:1500, picareta:500,
  pique:500, rapieira:2500, tridente:500, arco_longo:5000, besta_mao:7500, besta_pesada:5000, zarabatana:1000, mosquete:50000, pistola:25000};
const PRECO_ARMADURA = {acolchoada:500, couro:1000, couro_batido:4500, gibao:1000, camisao:5000, brunea:5000, peitoral:40000, meia:75000, aneis:3000, malha:7500, talas:20000, placas:150000};
const A_DIST = ['arco_curto','besta_leve','dardo','funda','arco_longo','besta_mao','besta_pesada','zarabatana','mosquete','pistola'];
const FOGO = ['mosquete','pistola'];
/* armas que costumam aparecer como +1, +2, +3 (as mais comuns repetidas para saírem mais) */
const ARMA_MAG = {perto:['espada_longa','espada_longa','espada_curta','adaga','adaga','machado_batalha','maca','martelo_guerra','rapieira','cimitarra','espada_grande','machado_grande','lanca','mangual','alabarda','glaive','maca_estrela','picareta','tridente','malho','machadinha'],
  dist:['arco_longo','arco_longo','arco_curto','arco_curto','besta_leve','besta_pesada','besta_mao']};
/* loja sem item do próprio tipo naquela raridade: tenta estas antes de qualquer outra */
const VIZINHAS = {estabulo:['armazem','alfaiate','alquimista'], taverna:[]};
const GEMAS = [[1000,['Ágata musgo','Quartzo azul','Hematita','Malaquita','Obsidiana','Turquesa']],[5000,['Calcedônia','Cornalina','Jaspe','Ônix','Pedra-da-lua','Zircão']],
  [10000,['Âmbar','Ametista','Coral','Granada','Jade']],[50000,['Alexandrita','Água-marinha','Pérola negra','Topázio']],[100000,['Esmeralda','Opala de fogo','Safira']],[500000,['Rubi','Safira-estrela','Jacinto']]];
const ARTE = [[2500,['Cálice de prata','Estatueta de marfim','Pulseira de ouro','Espelho de bronze emoldurado']],[25000,['Pente de ouro com pedras','Estatueta de jade','Coroa de prata simples']],
  [75000,['Taça de ouro com rubis','Máscara cerimonial de ouro']],[250000,['Coroa de ouro com gemas','Tiara de diamantes']]];
const B = {
  armazem:[
    ['Exploração', [['Mochila',200],['Saco de dormir',100],['Cobertor',50],['Corda de cânhamo (15 m)',100],['Tocha',1],['Vela',1],['Pederneira',50],['Rações (1 dia)',50],['Cantil',20],
      ['Lamparina',50],['Lanterna coberta',500],['Lanterna furta-fogo',1000],['Óleo (frasco)',10],['Tenda (2 pessoas)',200],['Kit de escalada',2500],['Gancho de escalada',200],['Apito de sinalização',5],['Sino',100],['Barbante (3 m)',10]]],
    ['Ferramentas e utilidades', [['Pé de cabra',200],['Pá',200],['Cravos de ferro (10)',100],['Vara (3 m)',5],['Escada (3 m)',10],['Corrente (3 m)',500],['Cadeado',1000],['Algemas',200],
      ['Ferramentas de ladrão',2500],['Esferas de metal (bolsa)',100],['Estrepes (bolsa)',100],['Rede',100],['Armadilha de caça',500],['Talha',100],['Aríete portátil',400],['Espelho',500],['Lupa',10000,'','prospera'],['Luneta',100000,'','rica']]],
    ['Recipientes', [['Saco',1],['Bolsa',50],['Cesto',40],['Balde',5],['Jarro',2],['Frasco',2],['Ampola',100],['Garrafa de vidro',200],['Barril',200],['Baú',500],['Panela de ferro',200]]],
    ['Escrita', [['Papel (folha)',20],['Pergaminho (folha)',10],['Tinta (frasco)',1000],['Pena de escrever',2],['Livro em branco',2500],['Estojo de mapas ou pergaminhos',100],['Mapa da região',100]]],
    ['Ferramentas de artesão', [['Ferramentas de carpinteiro',800],['Utensílios de cozinheiro',100],['Ferramentas de oleiro',1000],['Ferramentas de pedreiro',1000],['Ferramentas de entalhador',100],
      ['Ferramentas de funileiro',5000],['Ferramentas de cartógrafo',1500],['Ferramentas de navegador',2500],['Suprimentos de cervejeiro',2000],['Ferramentas de vidreiro',3000],['Suprimentos de pintor',1000],
      ['Jogo de dados',10],['Baralho',50],['Xadrez dos dragões',100],['Jogo dos três dragões',100]]],
    /* instrumentos musicais e pacotes de diplomata e de artista (livro de regras livre, 5.2.1): faltavam na lista (conferência de 26/12) */
    ['Instrumentos musicais', [['Flauta',200],['Charamela',200],['Trompa',300],['Tambor',600],['Flauta de Pã',1200],['Saltério',2500],['Gaita de foles',3000],['Lira',3000],['Viola',3000],['Alaúde',3500]]],
    ['Pacotes', [['Pacote de aventureiro',1000],['Pacote de explorador de masmorras',1200],['Pacote de ladrão',1600],['Pacote de diplomata',3900],['Pacote de artista',4000]]]
  ],
  ferreiro:[
    ['Armas simples', 'armas:s:perto'], ['Armas marciais', 'armas:m:perto'], ['Armas de fogo', 'armas:fogo'],
    ['Do ferreiro', [['Ferramentas de ferreiro',2000],['Corrente (3 m)',500],['Cravos de ferro (10)',100],['Algemas',200],['Pé de cabra',200],['Ferraduras (4)',400],['Panela de ferro',200]]]
  ],
  armaduras:[
    ['Armaduras leves', 'armaduras:leve'], ['Armaduras médias', 'armaduras:media'], ['Armaduras pesadas', 'armaduras:pesada'],
    ['Escudos e reparos', [['Escudo',1000,'+2 na CA'],['Ferramentas de ferreiro',2000],['Ferramentas de coureiro',500]]]
  ],
  alquimista:[
    ['Poções e remédios', [['Poção de Cura',5000,'Recupera 2d4 + 2 PV'],['Antitoxina',5000,'Vantagem contra veneno por 1 hora'],['Kit de curandeiro',500,'10 usos'],['Kit de herbalismo',500]]],
    ['Alquimia', [['Ácido (frasco)',2500,'2d6 de ácido'],['Fogo alquímico (frasco)',5000,'1d4 de fogo por turno'],['Óleo (frasco)',10],['Perfume',500],['Veneno básico (frasco)',10000,'','modesta'],
      ['Suprimentos de alquimista',5000],['Kit de envenenador',5000,'','modesta'],['Ampola',100],['Garrafa de vidro',200]]]
  ],
  arcana:[
    ['Focos e componentes', [['Bolsa de componentes',2500],['Foco arcano: cristal',1000],['Foco arcano: orbe',2000],['Foco arcano: bastão',1000],['Foco arcano: cajado',500],['Foco arcano: varinha',1000]]],
    ['Escrita e estudo', [['Grimório em branco',5000],['Papel (folha)',20],['Pergaminho (folha)',10],['Tinta (frasco)',1000],['Pena de escrever',2],['Estojo de pergaminhos',100],['Ferramentas de caligrafia',1000],
      ['Pacote de estudioso',4000],['Lupa',10000,'','prospera']]],
    ['Pergaminhos', [['Pergaminho de Magia (truque)',3000,'Item mágico comum'],['Pergaminho de Magia (1º círculo)',5000,'Item mágico comum']]]
  ],
  templo:[
    ['Fé', [['Símbolo sagrado: amuleto',500],['Símbolo sagrado: emblema',500],['Símbolo sagrado: relicário',500],['Água benta (frasco)',2500,'2d8 radiante em mortos-vivos e corruptores'],['Vela',1],['Livro de orações',2500],['Manto (veste)',100],['Pacote de sacerdote',3300]]],
    ['Cura', [['Poção de Cura',5000,'Recupera 2d4 + 2 PV'],['Kit de curandeiro',500,'10 usos'],['Antitoxina',5000,'Vantagem contra veneno por 1 hora'],['Pergaminho de Magia (truque)',3000,'Item mágico comum'],['Pergaminho de Magia (1º círculo)',5000,'Item mágico comum']]],
    ['Foco druídico', [['Ramo de visco',100],['Totem de madeira',100],['Cajado de madeira',500],['Varinha de teixo',1000]]]
  ],
  arqueiro:[
    ['Armas', 'armas:dist'], ['Para arremessar', [['Azagaia',50,'1d6 perfurante · arremesso'],['Lança',100,'1d6 perfurante · arremesso, versátil'],['Machadinha',500,'1d6 cortante · leve, arremesso']]],
    ['Munição', [['Flechas (20)',100],['Virotes (20)',100],['Balas de funda (20)',4],['Agulhas de zarabatana (50)',100],['Balas de arma de fogo (10)',300,'','rica'],['Aljava',100],['Estojo de virotes',100]]],
    ['Caça', [['Armadilha de caça',500],['Rede',100],['Kit de herbalismo',500],['Rações (1 dia)',50],['Cantil',20],['Saco de dormir',100],['Roupas de viajante',200]]]
  ],
  estabulo:[
    ['Montarias e animais', [['Mula',800],['Pônei',3000],['Cavalo de tração',5000],['Camelo',5000],['Cavalo de montaria',7500],['Mastim',2500],['Cavalo de guerra',40000,'','prospera'],['Elefante',20000,'','rica']]],
    ['Arreios', [['Sela de montaria',1000],['Sela militar',2000],['Sela exótica',6000,'','prospera'],['Ferraduras (4)',400],['Ração animal (1 dia)',5]]],
    ['Veículos', [['Carroça',1500],['Carroção',3500],['Trenó',2000],['Carruagem',10000,'','modesta'],['Biga',25000,'','prospera'],['Barco a remo',5000]]]
  ],
  alfaiate:[
    ['Roupas', [['Roupas de viajante',200],['Roupas finas',1500],['Fantasia',500],['Manto (veste)',100],['Cobertor',50]]],
    ['Couro', [['Bolsa',50],['Mochila',200],['Saco de dormir',100],['Aljava',100],['Estojo de mapas ou pergaminhos',100],['Armadura acolchoada',500,'CA 11 + Des'],['Armadura de couro',1000,'CA 11 + Des']]],
    ['Ofício', [['Ferramentas de coureiro',500],['Ferramentas de tecelão',100],['Ferramentas de sapateiro',500],['Kit de disfarce',2500],['Kit de falsificação',1500,'','modesta'],['Perfume',500]]]
  ],
  joalheiro:[
    ['Gemas', 'gemas'], ['Objetos de arte', 'arte'],
    ['Componentes de magia', [['Pérola (componente de Identificar)',10000],['Pó de diamante (componente de Pele de Pedra)',10000],['Diamante (componente de Revivificar)',30000]]],
    ['Ofício', [['Ferramentas de joalheiro',2500],['Lupa',10000],['Espelho',500],['Perfume',500]]]
  ],
  taverna:[
    ['Comida e bebida', [['Cerveja (caneca)',4],['Pão',2],['Queijo (fatia)',10],['Vinho comum (garrafa)',20],['Vinho fino (garrafa)',1000,'','prospera'],['Rações (1 dia)',50]]],
    ['Refeições', [['Refeição miserável',1],['Refeição pobre',2],['Refeição modesta',10],['Refeição confortável',20,'','modesta'],['Refeição rica',30,'','prospera'],['Refeição aristocrática',60,'','rica']]],
    ['Estadia (por noite)', [['Quarto miserável',7],['Quarto pobre',10],['Quarto modesto',50],['Quarto confortável',80,'','modesta'],['Quarto rico',200,'','prospera'],['Quarto aristocrático',400,'','rica']]],
    ['Diversão', [['Jogo de dados',10],['Baralho',50],['Xadrez dos dragões',100],['Jogo dos três dragões',100]]]
  ]
};
function moeda(pc){
  pc = Math.round(pc);
  if (pc >= 100 && pc % 100 === 0) return (pc / 100).toLocaleString('pt-BR') + ' PO';
  if (pc >= 100 && pc % 10 === 0) return Math.floor(pc / 100).toLocaleString('pt-BR') + ' PO e ' + (pc % 100) / 10 + ' PP';
  if (pc >= 100) return (pc / 100).toLocaleString('pt-BR', {maximumFractionDigits:2}) + ' PO';
  if (pc >= 10 && pc % 10 === 0) return (pc / 10) + ' PP';
  return pc + ' PC';
}
const po = n => Number(n || 0).toLocaleString('pt-BR') + ' PO';
const riqIdx = k => Math.max(0, RIQ_ORD.indexOf(k));

/* ---------- serviços (magias pela tabela de serviços de conjuração do SRD 5.2.1: truque 30, 1º 50, 2º 200, 3º 300,
   4º–5º 2.000, 6º–8º 20.000, 9º 100.000 PO, mais os componentes caros; os outros preços são sugestões da Mesa) ----------
   [nome, preço em PC (ou texto), informação, riqueza mínima] */
const SERV = {
  templo:[['Curar ferimentos (Curar Ferimentos)',5000,'1º círculo'],['Bênção para a jornada (Bênção)',5000,'1º círculo'],
    ['Augúrio sobre um plano (Augúrio)',22500,'2º círculo + varetas de 25 PO'],['Curar doença, veneno, cegueira ou surdez (Restauração Menor)',20000,'2º círculo'],
    ['Remover maldição (Remover Maldição)',30000,'3º círculo','modesta'],['Dissipar magia (Dissipar Magia)',30000,'3º círculo','modesta'],
    ['Falar com os mortos (Falar com os Mortos)',30000,'3º círculo','modesta'],['Trazer de volta quem morreu há até 1 minuto (Revivificar)',60000,'3º círculo + diamante de 300 PO','modesta'],
    ['Restauração Maior',210000,'5º círculo + pó de diamante de 100 PO','prospera'],['Reviver os Mortos',250000,'5º círculo + diamante de 500 PO','prospera'],
    ['Ressurreição',2100000,'7º círculo + diamante de 1.000 PO','rica'],['Ressurreição Verdadeira',12500000,'9º círculo + diamantes de 25.000 PO','opulenta'],
    ['Rito fúnebre e sepultamento',500,''],['Abrigo e sopa para necessitados','Doação','o quanto puder']],
  arcana:[['Identificar um item mágico (Identificar)',15000,'1º círculo + pérola de 100 PO'],['Detectar magia num lugar ou objeto (Detectar Magia)',5000,'1º círculo'],
    ['Traduzir um texto (Compreender Idiomas)',5000,'1º círculo'],['Consertar um objeto quebrado (Consertar)',3000,'truque'],
    ['Copiar uma magia para o grimório',5000,'por círculo da magia, 2 horas por círculo'],['Convocar um familiar (Convocar Familiar)',6000,'1º círculo + 10 PO de ervas e incenso'],
    ['Dissipar magia (Dissipar Magia)',30000,'3º círculo','modesta'],['Enviar mensagem a alguém distante (Enviar Mensagem)',30000,'3º círculo','modesta'],
    ['Descobrir a lenda de um item, lugar ou pessoa (Lenda)',230000,'5º círculo + incenso e marfim de 300 PO','prospera'],
    ['Viagem por círculo de teletransporte (Círculo de Teletransporte)',205000,'5º círculo + giz e tinta de 50 PO','prospera'],['Teletransporte',2000000,'7º círculo','rica']],
  alquimista:[['Identificar uma poção (teste com suprimentos de alquimista)',1000,''],['Tratamento com ervas (1 dia de repouso assistido)',500,'vantagem no próximo teste contra doença'],
    ['Preparar antitoxina sob encomenda (pronta no dia seguinte)',4000,''],['Avaliar partes de monstros para compra','Avaliação','o mestre decide o valor']],
  ferreiro:[['Afiar ou consertar uma arma',100,''],['Gravar nome ou brasão numa arma',500,''],['Pratear uma arma ou 10 munições',10000,'atravessa resistências a armas não prateadas','modesta'],
    ['Forjar arma sob encomenda','Preço da arma','1 dia de trabalho a cada 10 PO'],['Ferrar um cavalo',400,'']],
  armaduras:[['Consertar e ajustar uma armadura',500,''],['Pintar brasão num escudo',500,''],['Armadura sob medida','Preço da armadura','1 dia de trabalho a cada 10 PO'],
    ['Barda (armadura para montaria)','4× o preço','da armadura escolhida']],
  arqueiro:[['Encordoar arco ou besta',50,''],['Guia de caça na região (por dia)',200,'contratado treinado'],['Esfolar e vender caça','Metade do valor','do couro e da carne']],
  estabulo:[['Estábulo e ração (por dia)',55,''],['Aluguel de cavalo de montaria (por dia)',500,'caução de 75 PO'],['Aluguel de carroça com mula (por dia)',300,''],
    ['Lugar numa caravana (por dia de viagem)',50,'com refeições simples'],['Contratar caravana própria (carroção, condutor e guardas, por dia)',1500,'','modesta'],
    ['Diligência para a próxima cidade (por 1,5 km)',3,''],['Mensageiro a cavalo (por 1,5 km)',2,''],['Guia para a viagem (por dia)',200,'contratado treinado']],
  alfaiate:[['Lavar e remendar roupas',5,''],['Roupas sob medida (3 dias)','Preço + 50%',''],['Disfarce sob encomenda',1000,'','modesta'],['Bordar brasão ou insígnia',300,'']],
  joalheiro:[['Avaliar gema ou objeto de arte',100,'por peça'],['Comprar gemas e joias dos aventureiros','Valor de mercado','pago em moedas'],
    ['Lapidar ou engastar uma gema',1000,''],['Trocar moedas por gemas (mais leves de carregar)','5% de taxa','']],
  taverna:[['Descanso completo (quarto modesto, jantar e café)',70,'um descanso longo sem sobressaltos'],['Descanso completo confortável (quarto, banho e refeições)',120,'','modesta'],
    ['Banho quente',20,''],['Guardar bagagem (por dia)',10,''],['Pagar uma rodada para a casa e ouvir boatos',50,''],
    ['Contratar carregador ou ajudante (por dia)',20,'contratado não treinado'],['Contratar mercenário ou especialista (por dia)',200,'contratado treinado'],['Mensageiro na cidade (por 1,5 km)',2,'']]
};
/* trabalhos oferecidos (quadro de avisos): [título, o que é, recompensa base em PO]; a recompensa cresce com a riqueza */
const TRAB = {
  taverna:[['Escolta de caravana','Um mercador procura guardas para levar a carga até a próxima cidade (3 dias de estrada).',60],
    ['Ratos no porão','O taverneiro quer o porão limpo de ratos gigantes antes da festa da colheita.',15],
    ['Carga roubada','Bandidos levaram caixotes de um comerciante na estrada do norte. Ele paga para recuperá-los.',80],
    ['Desaparecidos','Dois lenhadores não voltaram da floresta. A família junta o que tem para quem os encontrar.',40],
    ['Carta selada','Entregar uma carta selada em mãos, sem fazer perguntas, num vilarejo a dois dias daqui.',30],
    ['Fera nos campos','Algo está matando o gado à noite. Os fazendeiros pagam pela cabeça da criatura.',70],
    ['Guarda-costas','Um nobre de passagem quer proteção discreta durante a estadia na cidade.',90],
    ['Dívida antiga','Um agiota quer cobrar um devedor que fugiu para as colinas. Paga uma parte do que recuperarem.',50],
    ['Ruína explorada','Um estudioso paga para ser acompanhado até uma ruína próxima e voltar inteiro.',100],
    ['Lobos na estrada','A guarda da cidade oferece recompensa por cada lobo da alcateia que ataca viajantes.',35],
    ['Resgate de refém','Uma família teve a filha levada por sequestradores que pedem resgate. Pagam a quem a trouxer de volta em segurança.',120]],
  ferreiro:[['Minério raro','O ferreiro precisa de um minério raro que só existe numa caverna perigosa nas colinas. Paga pelo carregamento.',70],
    ['Arma roubada','Uma arma encomendada por um cliente importante foi roubada da forja. O ferreiro paga para recuperá-la intacta.',60]],
  arcana:[['Ruína do rumor estranho','Viajantes falam de luzes e vozes numa ruína antiga. O lojista paga para alguém explorar o lugar e contar o que viu.',90],
    ['Artefato perdido','Um artefato antigo está esquecido numa ruína. O lojista paga bem para quem o trouxer sem abrir nem usar.',150]],
  estabulo:[['Guardas para a caravana','Uma caravana parte em dois dias e ainda precisa de guardas montados.',60],
    ['Cavalos roubados','Ladrões levaram três cavalos do estábulo. O dono paga pelo retorno dos animais.',45]],
  templo:[['Peregrinos sem proteção','Um grupo de peregrinos precisa de escolta até um santuário nas montanhas.',50],
    ['Mortos inquietos','O cemitério da cidade tem mortos-vivos andando à noite. O templo paga para acabar com isso.',75]]
};
const TRAB_N = {taverna:[2, 3], estabulo:[1, 1], templo:[1, 1], ferreiro:[1, 1], arcana:[1, 1]};
const TRAB_MULT = {pobre:.5, modesta:1, prospera:1.5, rica:2.5, opulenta:4};
function servicos(l){
  const ri = riqIdx(l.riqueza);
  return (SERV[l.tipo] || []).filter(([, , , w]) => !w || ri >= riqIdx(w)).map(([n, p, info]) => ({n, preco:typeof p === 'number' ? moeda(p) : p, info:info || ''}));
}
/* aventuras prontas viram pedidos (pedido de 24/12): a taverna (quadro de avisos) recebe qualquer aventura com plano; os outros tipos com trabalhos,
   as que nasceram de um pedido daquele tipo de loja. O pedido sorteado fica na loja (l.av = {id, t, d, v}), então os jogadores veem o mesmo.
   l.av indefinido = ainda não sorteado (o QG do mestre sorteia ao abrir a loja, se houver aventura); null = sorteado e não havia nenhuma. */
const semInv = s => String(s || '').replace(/\s*\[\s*inventad[oa]\s*\]/gi, '').trim();
function pedidoDeAv(A){
  if (A.pedido && A.pedido.titulo) return {t:String(A.pedido.titulo).slice(0, 80), d:semInv(A.historia).slice(0, 400), v:parseInt(String(A.pedido.paga || '').replace(/\./g, ''), 10) || 0};
  const g = semInv(A.gancho); if (!g) return null;
  const m = /(\d{1,3}(?:\.\d{3})+|\d+)\s*(?:po\b|peças de ouro|moedas de ouro)/i.exec(g);
  return {t:(A.contratante ? 'Pedido de ' + A.contratante : A.titulo).slice(0, 80), d:g.slice(0, 400), v:m ? parseInt(m[1].replace(/\./g, ''), 10) : Math.max(30, Math.round((+A.nivel || 1) * (+A.sessoes || 1) * 4) * 10)};
}
function avCands(l){
  const P = M.aventurasProntas ? M.aventurasProntas() : null; if (!P) return null;
  if (l.tipo === 'taverna') return P.filter(A => pedidoDeAv(A));
  if (!TRAB[l.tipo]) return [];
  return P.filter(A => A.pedido && A.pedido.tipo === l.tipo && pedidoDeAv(A));
}
/* sorteia o pedido de aventura da loja; usados = aventuras já postas em outras lojas da mesma cidade. Devolve true se mudou. */
function sortearAv(l, usados){
  const C = avCands(l); if (!C) return false;
  const ja = usados || new Set(Object.values(S.lista).filter(x => x.id !== l.id && x.cidade === l.cidade && x.av && x.av.id).map(x => x.av.id));
  let L = C.filter(A => !ja.has(A.id)); if (L.length > 1 && l.av && l.av.id) L = L.filter(A => A.id !== l.av.id); /* de novo: outra, se houver */
  const A = L.length ? L[Math.floor(Math.random() * L.length)] : null, antes = JSON.stringify(l.av === undefined ? 'u' : l.av);
  l.av = A ? {id:A.id, ...pedidoDeAv(A)} : null;
  if (A && usados) usados.add(A.id);
  return JSON.stringify(l.av) !== antes;
}
/* QG do mestre ao abrir a loja: sorteia se ainda não sorteou e há aventura, e troca a de uma aventura apagada */
function ajustarAv(l){
  const P = M.aventurasProntas ? M.aventurasProntas() : null; if (!P) return false;
  if (l.av === undefined){ const C = avCands(l); return !!(C && C.length) && sortearAv(l); }
  if (l.av && l.av.id && !P.some(A => A.id === l.av.id)){ l.av = undefined; sortearAv(l); return true; }
  return false;
}
function trabalhos(l){
  const L = TRAB[l.tipo]; if (!L) return [];
  const r = rngDe((l.semente || l.id) + ':t' + (l.trab || 0)), [a, b] = TRAB_N[l.tipo], m = TRAB_MULT[l.riqueza] || 1;
  return embaralhar(L, r).slice(0, entre(a, b, r)).map(([t, d, v]) => ({t, d, v:arred(v * m * (.8 + r() * .4))}));
}

/* estoque básico de uma loja: grupos [{g, itens:[{n, pc, info}]}] */
function basicos(l){
  const D = M.loja(), lim = (RIQ[l.riqueza] || RIQ.modesta).lim, ri = riqIdx(l.riqueza), r = rngDe(l.semente || l.id || 'x');
  const ok = (pc, w) => pc <= lim && (!w || ri >= riqIdx(w));
  const out = [];
  for (const [g, fonte] of B[l.tipo] || []){
    let itens = [];
    if (Array.isArray(fonte)) itens = fonte.filter(([, pc, , w]) => ok(pc, w)).map(([n, pc, info]) => ({n, pc, info:info || ''}));
    else if (fonte.startsWith('armas')){
      const [, cat, onde] = fonte.split(':');
      Object.entries(D.armas).forEach(([k, w]) => {
        const fogo = FOGO.includes(k), dist = A_DIST.includes(k);
        if (cat === 'fogo' ? !fogo : cat === 'dist' ? !dist || fogo : fogo || dist || w.cat !== cat) return;
        const pc = PRECO_ARMA[k]; if (pc == null || !ok(pc)) return;
        itens.push({n:w.nome, pc, info:D.resumo(w)});
      });
    } else if (fonte.startsWith('armaduras')){
      const tipo = fonte.split(':')[1];
      Object.entries(D.armaduras).forEach(([k, a]) => {
        const pc = PRECO_ARMADURA[k]; if (pc == null || !ok(pc) || !norm(a.nome).includes('(' + tipo)) return;
        itens.push({n:a.nome.replace(/\s*\(.*\)$/, ''), pc, info:'CA ' + a.base + (a.dex === 'full' ? ' + Des' : a.dex ? ' + Des (máx. ' + a.dex + ')' : '')});
      });
    } else if (fonte === 'gemas' || fonte === 'arte'){
      (fonte === 'gemas' ? GEMAS : ARTE).forEach(([pc, nomes]) => {
        if (!ok(pc)) return;
        embaralhar(nomes, r).slice(0, fonte === 'gemas' ? 2 : 1).forEach(n => itens.push({n, pc, info:fonte === 'gemas' ? 'Gema' : 'Objeto de arte'}));
      });
    }
    if (itens.length) out.push({g, itens:itens.sort((a, b) => a.pc - b.pc || a.n.localeCompare(b.n))});
  }
  return out;
}

/* ---------- itens mágicos: de que loja cada um é ---------- */
function lojasDoItem(nome, cat, arma){
  const t = norm(nome + ' ' + (cat || '')), L = new Set();
  if (arma) L.add(arma.dist ? 'arqueiro' : 'ferreiro');
  if (/\{arma\}/.test(nome)){ L.add('ferreiro'); L.add('arqueiro'); }
  if (/\{armadura\}|^escudo|armadura|\bescudo\b|\bcota\b|couro batido/.test(t)) L.add('armaduras'); /* cota e couro batido: itens de 26/12 */
  if (/\barco\b|\bbesta\b|flecha|virote|arquearia|aljava|municao/.test(t)) L.add('arqueiro');
  if (/espada|machado|martelo|\bmaca\b|lanca|defensora|vingadora|adaga|tridente|cimitarra|rapieira|mangual|\barma\b|azagaia|\bclava\b|bordao|matadora|lamina|ladra das nove/.test(t)) L.add('ferreiro');
  if (/pocao|oleo|elixir|filtro|antidoto|unguento|veneno|pomada|perfume|\bpo d[aoe]/.test(t)) L.add('alquimista');
  if (/pocao de cura|heroismo|pocao de resistencia|sagrad|santo|bento|divin|amuleto da saude|reliqu|simbolo|talisma|pomada|contas de oracao/.test(t)) L.add('templo');
  if (/pergaminho/.test(t)){ L.add('arcana'); L.add('templo'); }
  if (/varinha|cajado|bastao|bola de cristal|tomo|manual|grimorio|vela|chave|rubi do mago|orbe|lanterna da revela|livro|foco/.test(t)) L.add('arcana');
  if (/\banel\b|amuleto|colar|pedra|perola|broche|rubi|joia|gema|tiara|coroa|pingente|brinco|periapto|medalhao|diadema|escaravelho|talisma/.test(t)) L.add('joalheiro');
  if (/manto|capa|botas|luvas|manoplas|cinto|chapeu|robe|veste|tunica|oculos|elmo|roupa|faixas do lutador|bracelete|bracadeira|mascara|sapato/.test(t)) L.add('alfaiate');
  if (/elmo|manoplas|bracadeira/.test(t)) L.add('armaduras');
  if (/sela|ferradura|redea|estatueta|figura|cavalo|montaria/.test(t)) L.add('estabulo');
  if (/corda|bolsa|tapete|pedras mensageiras|amuleto mecanico|lanterna|mochila|saco|bau/.test(t)) L.add('armazem');
  if (/caneca|barril|garrafa|jarra|taca|calice|cerveja|vinho/.test(t)) L.add('taverna');
  if (!L.size){ L.add('armazem'); L.add('arcana'); }
  return [...L];
}
const consumivel = n => /po[cç][aã]o|[oó]leo|elixir|pergaminho|filtro|flecha|virote|muni[cç][aã]o|ant[ií]doto|unguento/i.test(n);
const arred = v => { const e = Math.pow(10, Math.max(0, String(Math.round(v)).length - 2)); return Math.round(v / e) * e; };
function precoMagico(rar, nome, basePc){
  const [a, b] = RAR_PO[rar] || RAR_PO.incomum;
  let v = a + rnd() * (b - a);
  if (consumivel(nome)) v /= 2;
  return arred(v + (basePc || 0) / 100);
}
/* lista de itens mágicos possíveis: da Mesa (sem os do Homebrew, que vêm à parte com tudo o que têm) e do Homebrew */
function catalogo(){
  const D = M.loja(), HBI = D.hb || {}, out = [];
  RAR_ORD.forEach(r => arr(D.itens[r]).forEach(n => { if (!HBI[n]) out.push({n, r, lojas:lojasDoItem(n)}); }));
  Object.entries(HBI).forEach(([n, x]) => { if (!RAR[x.raridade]) return; out.push({n, r:x.raridade, hb:true, lojas:lojasDoItem(n, x.categoria, x.arma ? {dist:!!(x.arma.dist || x.arma.distancia)} : null)}); });
  return out;
}
/* sorteia o nome concreto de um item: "{arma} +1" vira uma arma, "Pergaminho de Magia (3º círculo)" vira uma magia */
const CLS_LOJA = {arcana:['mago','feiticeiro','bruxo','bardo'], templo:['clerigo','paladino','druida']};
function concretizar(e, tipo){
  const D = M.loja();
  if (/\{arma\}/.test(e.n)){
    const ks = ARMA_MAG[tipo === 'arqueiro' ? 'dist' : 'perto'].filter(k => D.armas[k]);
    const k = pick(ks.length ? ks : Object.keys(D.armas)), bn = e.n.match(/\+(\d)/)[1];
    return {n:D.armas[k].nome + ' +' + bn, k:'Arma +' + bn, base:'arma:' + k, basePc:PRECO_ARMA[k]};
  }
  if (/\{armadura\}/.test(e.n)){
    const k = pick(Object.keys(PRECO_ARMADURA)), bn = e.n.match(/\+(\d)/)[1];
    return {n:D.armaduras[k].nome.replace(/\s*\(.*\)$/, '') + ' +' + bn, k:'Armadura +' + bn, base:'armadura:' + k, basePc:PRECO_ARMADURA[k]};
  }
  const pg = e.n.match(/^Pergaminho de Magia \((truque|(\d)º círculo)\)/);
  if (pg){
    const circ = pg[2] ? +pg[2] : 0, CL = window.MESA_MAGIAS_CLASSES || {}, cls = CLS_LOJA[tipo];
    const M2 = arr(M.magias()).filter(s => s[2] === circ), pref = cls ? M2.filter(s => String(CL[s[1]] || '').split(',').some(c => cls.includes(c))) : [];
    const s = pick(pref.length ? pref : M2);
    return {n:s ? `Pergaminho de Magia: ${s[0]} (${circ ? circ + 'º círculo' : 'truque'})` : e.n, k:'Pergaminho de Magia', magia:s ? s[0] : ''};
  }
  return {n:e.n, k:e.n};
}
function sortearRar(pesos){
  const t = Object.values(pesos).reduce((a, b) => a + b, 0); let x = rnd() * t;
  for (const [r, p] of Object.entries(pesos)){ x -= p; if (x <= 0) return r; }
  return Object.keys(pesos)[0];
}
/* um item mágico para a loja: raridade pedida (cai para as menores se faltar), da própria loja; sem nada, de qualquer loja */
function sortearItem(l, rar, usados){
  const C = catalogo(), livre = e => !usados.has(e.n) || /\{|Pergaminho de Magia \(/.test(e.n);
  const ordem = rar === 'comum' ? ['comum'] : [rar, ...RAR_ORD.slice(1, RAR_ORD.indexOf(rar)).reverse()];
  const de = tipos => { for (const r of ordem){ const P = C.filter(x => x.r === r && livre(x) && (!tipos || x.lojas.some(t => tipos.includes(t)))); if (P.length) return pick(P); } return null; };
  /* a própria loja; depois as vizinhas; por fim qualquer uma (a taverna pega de todas sem marcar; comuns não vêm de fora) */
  let e = de(l.tipo === 'taverna' ? null : [l.tipo]), fora = false;
  if (!e && rar !== 'comum'){ const V = VIZINHAS[l.tipo]; if (V && V.length) e = de(V); if (!e) e = de(null); fora = !!e && l.tipo !== 'taverna'; }
  if (!e) return null;
  /* o mesmo nome concreto (ex.: duas Espadas longas +1) é sorteado de novo algumas vezes */
  let c = concretizar(e, l.tipo);
  for (let t = 0; t < 6 && usados.has(c.n); t++) c = concretizar(e, l.tipo);
  if (usados.has(c.n)) return null;
  usados.add(e.n); usados.add(c.n);
  const it = {n:c.n, k:c.k, r:e.r, p:precoMagico(e.r, c.n, c.basePc)};
  if (e.hb){ it.hb = true; const x = (M.loja().hb || {})[e.n]; if (x && x.id) it.hbId = x.id; }
  if (c.base) it.base = c.base;
  if (fora) it.fora = true;
  return it;
}
function sortearDestaques(l){
  const q = RIQ[l.riqueza] || RIQ.modesta, usados = new Set(), out = [];
  const nc = entre(...q.comuns), nr = entre(...q.raros);
  for (let i = 0; i < nr; i++){ let it = null; for (let t = 0; t < 4 && !it; t++) it = sortearItem(l, sortearRar(q.pesos), usados); if (it) out.push(it); }
  for (let i = 0; i < nc; i++){ const it = sortearItem(l, 'comum', usados); if (it) out.push(it); }
  return out.sort((a, b) => RAR_ORD.indexOf(b.r) - RAR_ORD.indexOf(a.r) || a.n.localeCompare(b.n));
}
function novaLoja(cidade, tipo, riqueza){
  const nomesUsados = new Set(Object.values(S.lista).filter(x => x.cidade === cidade).map(x => x.nome));
  const livres = NOMES[tipo].filter(n => !nomesUsados.has(n));
  const l = {id:novoId(), nome:pick(livres.length ? livres : NOMES[tipo]), cidade:cidade || 'Cidade sem nome', tipo, riqueza, semente:Math.random().toString(36).slice(2, 10),
    destaques:[], pub:false, at:Date.now(), autor:M.myId() || ''};
  l.destaques = sortearDestaques(l);
  return l;
}

/* ---------- estado e banco ---------- */
const S = {db:null, lista:{}, pubs:{}, carregou:false, aviso:'', id:null, jid:null, cidadeJ:null, sujo:{}, abertos:new Set(),
  novo:{cidade:'', riqueza:'modesta', tipo:'armazem'}, apagar:null, parte:'itens', /* celular: parte aberta da loja */ add:{n:'', r:'incomum'},
  rasc:null}; /* nome, cidade ou preço em digitação: {id, k, n, v} (n = item, só no preço) */
const rascDe = (l, k, n, v) => { const r = S.rasc; return r && r.id === l.id && r.k === k && r.n === n ? r.v : v; };
let tSalvar = null;
function paraDoc(l){ const o = {...l}; delete o.id; return o; }
function copiaJog(l){ return {nome:l.nome, cidade:l.cidade, tipo:l.tipo, riqueza:l.riqueza, semente:l.semente, trab:l.trab || 0, at:l.at, destaques:arr(l.destaques).filter(d => !d.oc).map(d => { const o = {...d}; delete o.oc; delete o.fora; return o; }), ...(l.av ? {av:{t:l.av.t, d:l.av.d, v:l.av.v}} : {})}; }
function deDoc(id, v){
  return {id, nome:String(v.nome || 'Loja'), cidade:String(v.cidade || 'Cidade sem nome'), tipo:TIPOS[v.tipo] ? v.tipo : 'armazem', riqueza:RIQ[v.riqueza] ? v.riqueza : 'modesta',
    semente:String(v.semente || id), destaques:arr(v.destaques).filter(d => d && d.n).map(d => ({...d, r:RAR[d.r] ? d.r : 'incomum', p:Math.max(0, Math.round(+d.p || 0))})),
    trab:Math.max(0, Math.floor(+v.trab || 0)), pub:!!v.pub, at:+v.at || 0, autor:v.autor || '',
    ...(v.av && v.av.t ? {av:{id:String(v.av.id || ''), t:String(v.av.t), d:String(v.av.d || ''), v:Math.max(0, Math.round(+v.av.v || 0))}} : v.av === null ? {av:null} : {})};
}
function lerDemo(){ try { return JSON.parse(localStorage.getItem(DEMO) || '{}') || {}; } catch { return {}; } }
function gravarDemo(){ try { const o = {}; Object.values(S.lista).forEach(l => { o[l.id] = paraDoc(l); }); localStorage.setItem(DEMO, JSON.stringify(o)); } catch { M.toast('O navegador não tem mais espaço para guardar as lojas de demonstração.'); } }
function marcar(l){ l.at = Date.now(); S.lista[l.id] = l; S.sujo[l.id] = true; clearTimeout(tSalvar); tSalvar = setTimeout(salvarTudo, 700); }
async function salvarTudo(){
  clearTimeout(tSalvar);
  const ids = Object.keys(S.sujo); S.sujo = {};
  if (!S.db){ gravarDemo(); return; }
  for (const id of ids){
    const l = S.lista[id]; if (!l) continue;
    try {
      await S.db.collection('lojas').doc(id).set(paraDoc(l));
      if (l.pub) await S.db.collection('lojasPub').doc(id).set(copiaJog(l));
    } catch (err){ S.sujo[id] = true; M.toast('Não consegui salvar a loja (' + ((err && err.code) || 'erro') + '). Tento de novo na próxima mudança.'); }
  }
}
async function publicar(L, v){
  try {
    for (const l of L){
      l.pub = !!v; S.lista[l.id] = l;
      if (S.db){
        await S.db.collection('lojas').doc(l.id).set(paraDoc(l));
        if (v) await S.db.collection('lojasPub').doc(l.id).set(copiaJog(l)); else await S.db.collection('lojasPub').doc(l.id).delete();
      }
    }
    if (!S.db) gravarDemo();
    M.toast(v ? (L.length > 1 ? 'Os jogadores já veem estas lojas (aba Loja).' : 'Os jogadores já veem esta loja (aba Loja).') : (L.length > 1 ? 'As lojas saíram da tela dos jogadores.' : 'A loja saiu da tela dos jogadores.'));
  } catch (err){ M.toast('Não consegui mudar a visibilidade (' + ((err && err.code) || 'erro') + ').'); }
  render();
}
async function apagar(ids){
  const L = ids.map(id => S.lista[id]).filter(Boolean);
  L.forEach(l => { delete S.lista[l.id]; delete S.sujo[l.id]; });
  if (S.id && !S.lista[S.id]) S.id = null;
  try {
    if (S.db) for (const l of L){ await S.db.collection('lojas').doc(l.id).delete(); if (l.pub) await S.db.collection('lojasPub').doc(l.id).delete(); }
    else gravarDemo();
    M.toast(L.length > 1 ? L.length + ' lojas apagadas.' : 'Loja apagada.');
  } catch (err){ M.toast('Não consegui apagar (' + ((err && err.code) || 'erro') + ').'); }
  render();
}
async function criar(L){
  L.forEach(l => { S.lista[l.id] = l; });
  if (S.db){
    try { for (const l of L) await S.db.collection('lojas').doc(l.id).set(paraDoc(l)); }
    catch (err){ M.toast('Não consegui salvar (' + ((err && err.code) || 'erro') + ').'); }
  } else gravarDemo();
}

/* ---------- estilos ---------- */
(function css(){
  const c = document.createElement('style');
  c.textContent = `
.lj{display:flex;flex-direction:column;gap:14px}
.lj h2{font-family:var(--display);color:var(--gold2);font-size:20px;margin:0}
.lj h3{margin:0}
.lj .lj-form{display:grid;grid-template-columns:minmax(0,2fr) repeat(2,minmax(0,1fr));gap:8px;align-items:end}
.lj label.f{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted);min-width:0}
.lj .lj-bts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.lj .btn.sm{padding:5px 10px;font-size:13px}
.lj .btn.on{border-color:var(--gold);color:var(--gold2)}
.lj .lj-cid{display:flex;flex-direction:column;gap:10px}
.lj .lj-cid-top{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:baseline;border-bottom:1px solid var(--line);padding-bottom:6px}
.lj .lj-cid-top h3{font-family:var(--display);color:var(--gold);font-size:18px}
.lj .lj-cid-top .lj-bts{margin-left:auto}
.lj .lj-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
.lj .lj-card{display:flex;gap:10px;align-items:flex-start;text-align:left;background:var(--panel);border:1px solid var(--line);border-radius:var(--r);padding:12px;cursor:pointer;color:var(--text);font:inherit}
.lj .lj-card:hover{border-color:var(--gold)}
.lj .lj-card .ic{font-size:26px;line-height:1}
.lj .lj-card b{display:block;font-size:15px}
.lj .lj-card .sub{display:block;color:var(--muted);font-size:12.5px;margin-top:2px}
.lj .lj-tag{display:inline-block;padding:0 8px;border-radius:99px;border:1px solid var(--line2);font-size:11.5px;color:var(--muted);white-space:nowrap}
.lj .lj-tag.pub{border-color:#3f6b3a;color:#b6e0ae}
.lj .rar{display:inline-block;padding:0 8px;border-radius:99px;font-size:11.5px;font-weight:600;white-space:nowrap;border:1px solid}
.lj .rar.comum{color:#cfc6b8;border-color:#5a5248}
.lj .rar.incomum{color:#8fd88a;border-color:#3f6b3a}
.lj .rar.rara{color:#8cb8ff;border-color:#34507a}
.lj .rar.muitorara{color:#cfa2ff;border-color:#5d3f80}
.lj .rar.lendaria{color:#ffb35c;border-color:#80541f}
.lj .lj-top{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center}
.lj .lj-top .ic{font-size:30px;line-height:1}
.lj .lj-top .tit{display:flex;flex-direction:column;gap:2px;min-width:0}
.lj .lj-top .tit .sub{color:var(--muted);font-size:13px}
.lj .lj-top .lj-bts{margin-left:auto}
.lj .lj-campos{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.lj .lj-sec{display:flex;flex-direction:column;gap:6px}
.lj .lj-sec>h3{font-size:15px;color:var(--gold);display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
.lj .lj-sec>h3 .small{color:var(--muted);font-weight:400}
.lj details.dq{background:var(--panel);border:1px solid var(--line);border-radius:var(--r)}
.lj details.dq[open]{border-color:var(--line2)}
.lj details.dq.oc{opacity:.6;border-style:dashed}
.lj details.dq summary{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;padding:10px 12px;cursor:pointer;list-style:none}
.lj details.dq summary::-webkit-details-marker{display:none}
.lj details.dq summary b{font-size:15px}
.lj details.dq summary .preco{margin-left:auto;color:var(--gold2);font-weight:600;white-space:nowrap}
.lj .dq-corpo{padding:0 12px 12px;display:flex;flex-direction:column;gap:8px;font-size:14px;line-height:1.5}
.lj .dq-corpo p{margin:0}
.lj .dq-corpo img{display:block;max-width:100%;max-height:240px;object-fit:contain;border:1px solid var(--line2);border-radius:8px;background:var(--bg)}
.lj .dq-ed{display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-top:1px solid var(--line);padding-top:8px}
.lj .dq-ed input{width:110px}
.lj .lj-add{display:flex;flex-wrap:wrap;gap:8px;align-items:end}
.lj .lj-add label.f{flex:1 1 220px}
.lj .lj-grupo{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);padding:10px 12px}
.lj .lj-grupo h4{margin:0 0 6px;font-size:13px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.lj .lj-linha{display:flex;gap:10px;align-items:baseline;padding:4px 0;border-top:1px dashed var(--line);font-size:14px}
.lj .lj-linha:first-of-type{border-top:0}
.lj .lj-linha .info{color:var(--muted);font-size:12.5px}
.lj .lj-linha .preco{margin-left:auto;white-space:nowrap;color:var(--gold2)}
.lj .lj-basicos{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px;align-items:start}
.lj .aviso{color:var(--muted);font-size:13px}
.lj .riq{display:inline-flex;align-items:center;gap:5px;padding:0 8px 0 6px;border-radius:99px;border:1px solid;font-size:11.5px;font-weight:600;white-space:nowrap;vertical-align:middle}
.lj .riq .pips{font-size:9.5px;letter-spacing:1px}
.lj .riq .pips i{font-style:normal;opacity:.25}
.lj .riq-pobre{color:#b9a58c;border-color:#5a4a38}
.lj .riq-modesta{color:#d2965a;border-color:#7a5330}
.lj .riq-prospera{color:#cfd6de;border-color:#5f6a75}
.lj .riq-rica{color:#f0c75a;border-color:#8a6a1e}
.lj .riq-opulenta{color:#d7a6ff;border-color:#6a4590}
.lj .lj-card .sub .riq{margin-top:4px}
.lj .lj-serv .lj-linha .preco{max-width:45%;text-align:right}
.lj .lj-sec>h3 .btn{font-family:var(--body);font-variant:normal;text-transform:none;letter-spacing:0;font-weight:400}
.lj .lj-trab{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}
.lj .lj-trab .panel{padding:10px 12px;display:flex;flex-direction:column;gap:4px}
.lj .lj-trab b{color:var(--text)} .lj .lj-trab .paga{color:var(--gold2);font-weight:600;font-size:13px}
.lj .lj-trab p{margin:0;font-size:13.5px;color:var(--muted);line-height:1.45}
.lj .lj-trab .btn{align-self:flex-start}
.lj .lj-chip-av{color:var(--gold2);text-transform:none;letter-spacing:0}
.lj .lj-avped{margin-top:6px;padding:8px;border:1px dashed var(--line2);border-radius:8px;display:flex;flex-direction:column;gap:6px}
.lj .lj-avped .f{display:flex;flex-direction:column;gap:2px}
.lj .lj-ped-bts{gap:6px;flex-wrap:wrap;margin-top:6px} .lj .lj-mz-run{gap:6px;align-items:center;flex-wrap:wrap}
.lj .lj-erro{margin:0;color:var(--red)} .lj .lj-mz-ia{display:flex;gap:6px;align-items:flex-start} .lj .lj-mz-ia input{margin-top:2px}
@media (max-width:720px){ .lj .lj-form{grid-template-columns:1fr 1fr} .lj .lj-form .cid{grid-column:1/-1} .lj .lj-campos{grid-template-columns:1fr 1fr} .lj .lj-top .lj-bts{margin-left:0} .lj .lj-basicos{grid-template-columns:1fr} }
.lj.ccel .cel-topo .ic{font-size:26px;line-height:1}.lj.ccel .lj-tit{flex:1;min-width:0}.lj.ccel .lj-tit h2{font-size:18px;line-height:1.25;white-space:normal}.lj.ccel .lj-tit .sub{display:flex;flex-wrap:wrap;gap:3px 8px;align-items:center;color:var(--muted);font-size:12.5px;margin-top:2px}
.lj.ccel .lj-parte{display:flex;flex-direction:column;gap:14px}.lj.ccel .lj-parte .btn{min-height:40px}.lj.ccel .lj-op{display:flex;flex-direction:column;gap:12px}.lj.ccel .lj-op .btn{align-self:flex-start}.lj.ccel details.dq summary{min-height:44px;box-sizing:border-box}
.lj .lj-dob>summary{cursor:pointer;color:var(--gold);font-weight:600;min-height:28px}.lj .lj-dob[open]>summary{margin-bottom:10px}
@media (max-width:720px){.lj.lista .lj-cards{grid-template-columns:1fr 1fr;gap:8px}.lj.lista .lj-card{flex-direction:column;gap:4px;padding:10px}.lj.lista .lj-card b{font-size:14.5px;line-height:1.3}.lj.lista .lj-bts .btn{min-height:40px}}`;
  document.head.appendChild(c);
})();

/* ---------- telas ---------- */
const opt = (v, t, sel) => `<option value="${h(v)}" ${String(v) === String(sel) ? 'selected' : ''}>${h(t)}</option>`;
const riqTxt = k => { const q = RIQ[k] || RIQ.modesta; return q.nome + ' (' + q.lugar + ')'; };
/* marcador de riqueza: cor própria e de 1 a 5 moedas cheias */
const riqTag = k => { const i = riqIdx(k), q = RIQ[k] || RIQ.modesta; return `<span class="riq riq-${h(k)}" title="Riqueza: ${h(q.nome)} (${h(q.lugar)})"><span class="pips" aria-hidden="true">${'●'.repeat(i + 1)}<i>${'●'.repeat(4 - i)}</i></span>${h(q.nome)}</span>`; };
const rarTag = r => `<span class="rar ${h(r)}">${h(RAR[r] || r)}</span>`;
function cidades(L){
  const C = {};
  L.forEach(l => { (C[l.cidade] = C[l.cidade] || []).push(l); });
  Object.values(C).forEach(x => x.sort((a, b) => Object.keys(TIPOS).indexOf(a.tipo) - Object.keys(TIPOS).indexOf(b.tipo) || a.nome.localeCompare(b.nome)));
  return Object.entries(C).sort((a, b) => a[0].localeCompare(b[0]));
}
function cartao(l, mestre){
  const t = TIPOS[l.tipo], vis = arr(l.destaques).filter(d => mestre || !d.oc).length;
  return `<button class="lj-card" data-lj="abrir" data-v="${h(l.id)}"><span class="ic" aria-hidden="true">${t.ic}</span><span>
    <b>${h(l.nome)}</b><span class="sub">${h(t.nome)} · ${vis} ${vis === 1 ? 'item especial' : 'itens especiais'}</span><span class="sub">${riqTag(l.riqueza)}</span>
    ${mestre ? `<span class="sub">${l.pub ? '<span class="lj-tag pub">Jogadores veem</span>' : '<span class="lj-tag">Escondida</span>'}</span>` : ''}</span></button>`;
}
function descHtml(d){
  const D = M.loja(), out = [];
  if (d.base){
    const [tipo, k] = d.base.split(':');
    if (tipo === 'arma' && D.armas[k]) out.push(`<p class="small muted">${h(D.armas[k].nome)}: ${h(D.resumo(D.armas[k]))}</p>`);
    if (tipo === 'armadura' && D.armaduras[k]){ const a = D.armaduras[k]; out.push(`<p class="small muted">${h(a.nome)}: CA ${a.base}${a.dex === 'full' ? ' + Des' : a.dex ? ' + Des (máx. ' + a.dex + ')' : ''}</p>`); }
  }
  if (d.hb){ const src = D.img(d.n); if (src) out.push(`<img src="${h(src)}" alt="${h(d.n)}" loading="lazy">`); }
  const x = D.desc(d.k || d.n);
  if (x){
    const s = String(x.sint || '').trim();
    if (s && !/n[aã]o exige/i.test(s)) out.push(`<p class="small"><b>Sintonia:</b> ${h(s)}</p>`);
    arr(x.linhas).filter(Boolean).forEach(t => out.push(`<p>${h(t)}</p>`));
  } else out.push('<p class="small muted">Sem descrição no QG. Combine com o mestre o que o item faz.</p>');
  if (d.hb) out.push('<p class="small muted">Item do Homebrew.</p>');
  return out.join('');
}
function destaqueHtml(l, d, i, mestre){
  const nOrig = d.n;
  if (d.hb){ const n = M.loja().hbAtual({hb:d.hbId, nome:d.n}); if (n && n !== d.n) d = {...d, n, k:n}; }
  const key = l.id + ':' + i + ':' + d.n;
  return `<details class="dq ${d.oc ? 'oc' : ''}" data-lj-d="${h(key)}" ${S.abertos.has(key) ? 'open' : ''}><summary><b>${h(d.n)}</b>${rarTag(d.r)}${d.oc ? '<span class="lj-tag">Escondido dos jogadores</span>' : ''}${mestre && d.fora ? '<span class="lj-tag" title="Não havia item desta raridade do tipo da loja">De outra loja</span>' : ''}<span class="preco">${po(d.p)}</span></summary>
    <div class="dq-corpo">${descHtml(d)}
    ${mestre ? `<div class="dq-ed"><label class="small muted">Preço (PO) <input type="number" min="0" step="1" id="lj-preco-${i}" value="${h(rascDe(l, 'preco', nOrig, d.p))}" data-ljf="preco" data-i="${i}"></label>
      <button class="btn sm" data-lj="trocar" data-i="${i}" title="Sorteia outro item da mesma raridade">🎲 Trocar</button>
      <button class="btn sm" data-lj="preco" data-i="${i}" title="Sorteia outro preço dentro da faixa da raridade">Outro preço</button>
      <button class="btn sm" data-lj="oc" data-i="${i}">${d.oc ? 'Mostrar aos jogadores' : 'Esconder dos jogadores'}</button>
      <button class="btn sm danger" data-lj="tirar" data-i="${i}">Tirar da loja</button></div>` : ''}</div></details>`;
}
const cel = () => { const C = M.celular && M.celular(); return C && C.peq && C.peq() ? C : null; }; /* tela de celular (mesa-celular.js) */
/* os pedaços da loja: o computador mostra todos seguidos; o celular, um de cada vez */
function itensHtml(l, mestre){
  const D = arr(l.destaques).map((d, i) => [d, i]).filter(([d]) => mestre || !d.oc);
  const raros = D.filter(([d]) => d.r !== 'comum'), comuns = D.filter(([d]) => d.r === 'comum');
  return `<div class="lj-sec"><h3>Itens especiais <span class="small">${mestre ? 'sorteados conforme a riqueza: ' + h(riqTxt(l.riqueza)) : 'peça ao lojista para ver de perto'}</span></h3>
      ${raros.length ? raros.map(([d, i]) => destaqueHtml(l, d, i, mestre)).join('') : '<p class="aviso">Nenhum item especial no momento.</p>'}</div>
    ${comuns.length ? `<div class="lj-sec"><h3>Itens mágicos comuns</h3>${comuns.map(([d, i]) => destaqueHtml(l, d, i, mestre)).join('')}</div>` : ''}`;
}
function estoqueHtml(l){
  const t = TIPOS[l.tipo], bas = basicos(l);
  return `<div class="lj-sec"><h3>Estoque ${t.nome === 'Templo' ? 'do templo' : 'da loja'} <span class="small">preços do SRD 5.2.1</span></h3>
      ${bas.length ? `<div class="lj-basicos">${bas.map(g => `<div class="lj-grupo"><h4>${h(g.g)}</h4>${g.itens.map(x => `<div class="lj-linha"><span>${h(x.n)}${x.info ? ` <span class="info">${h(x.info)}</span>` : ''}</span><span class="preco">${moeda(x.pc)}</span></div>`).join('')}</div>`).join('')}</div>` : '<p class="aviso">Nada no estoque.</p>'}</div>`;
}
function vitrine(l, mestre){
  return `${itensHtml(l, mestre)}
    ${mestre ? addHtml() : ''}
    ${servHtml(l, mestre)}
    ${estoqueHtml(l)}`;
}
function servHtml(l, mestre){ aventurasDaLoja(l, mestre); return servicosHtml(l) + trabHtml(l, mestre); }
/* as aventuras prontas mudaram: o pedido da loja acompanha */
function aventurasDaLoja(l, mestre){
  if (mestre && !S.ajustando){ S.ajustando = true; setTimeout(() => { S.ajustando = false; if (ajustarAv(l)){ marcar(l); render(); } }); }
}
function servicosHtml(l){
  const S2 = servicos(l);
  return !S2.length ? '' : `<div class="lj-sec"><h3>Serviços <span class="small">magias pela tabela do SRD 5.2.1; os outros preços são sugestões</span></h3>
    <div class="lj-grupo lj-serv">${S2.map(x => `<div class="lj-linha"><span>${h(x.n)}${x.info ? ` <span class="info">${h(x.info)}</span>` : ''}</span><span class="preco">${h(x.preco)}</span></div>`).join('')}</div></div>`;
}
function trabHtml(l, mestre){
  const T = trabalhos(l), AVP = mestre && M.aventurasProntas ? M.aventurasProntas() || [] : [];
  const avCard = l.av ? `<div class="panel lj-avpronta"><b>${h(l.av.t)}</b><span class="paga">Paga ${po(l.av.v)}</span><p>${h(l.av.d)}</p>${mestre
    ? `<span class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><span class="chip lj-chip-av">📜 Aventura pronta</span>${AVP.some(A => A.id === l.av.id) ? `<button class="btn sm" data-lj="av-abrir" data-v="${h(l.av.id)}">Abrir aventura</button>` : ''}</span>` : ''}</div>` : '';
  return !(T.length || avCard) ? '' : `<div class="lj-sec"><h3>Trabalhos oferecidos <span class="small">${l.tipo === 'taverna' ? 'no quadro de avisos' : 'pergunte ao responsável'}</span>${mestre ? ' <button class="btn sm" data-lj="trab">🎲 Outros trabalhos</button>' : ''}</h3>
    <div class="lj-trab">${avCard}${T.map((x, k) => `<div class="panel"><b>${h(x.t)}</b><span class="paga">Paga ${po(x.v)}</span><p>${h(x.d)}</p>${mestre ? avPedHtml(l, k, x, AVP) : ''}</div>`).join('')}</div></div>`;
}
/* tema sugerido para a masmorra de um pedido, pelas palavras dele (o mestre pode trocar no formulário) */
const TEMA_PED = [[/cemit|mortos|cripta|tumba|mausol|catacumb/, 'cripta'], [/esgoto/, 'esgoto'], [/caverna|minerio|\bmina\b|gruta/, 'caverna'], [/ruina|artefato|arcan/, 'arcana'],
  [/porao|taverna|estalagem/, 'estalagem'], [/docas|porto|armazem|navio/, 'docas'], [/nobre|mansao/, 'mansao'], [/goblin|bugbear/, 'covil'], [/bandid|sequestr|refem|fortaleza|\bforte\b/, 'fortaleza'],
  [/pantano|brejo|charco/, 'pantano'], [/floresta|bosque|lenhador/, 'floresta'], [/montanha|colina|penhasco/, 'montanha'], [/templo|santuario|culto|seita/, 'templo'],
  [/estrada|caravana|campos|gado|lobo|alcateia|vilarejo|viagem/, 'ermos'], [/cidade|\brua|beco|ladr|roubad/, 'cidade']];
function temaDoPedido(x){
  const t = norm(x.t + ' ' + x.d), T = (M.temasMz && M.temasMz()) || {}, m = TEMA_PED.find(([re, k]) => T[k] && re.test(t));
  return m ? m[1] : T.caverna ? 'caverna' : Object.keys(T)[0] || 'caverna';
}
const TAMS_MZ = {pequena:'Pequena (6–8 salas)', media:'Média (10–13 salas)', grande:'Grande (15–19 salas)'};
const nivelGrupo = () => { const g = M.grupo ? M.grupo('') : [], nv = g.length ? Math.round(g.reduce((t, c) => t + (+c.nivel || 1), 0) / g.length) : 3; return Math.max(1, Math.min(20, nv)); };
const jogGrupo = () => { const g = M.grupo ? M.grupo('') : []; return Math.max(1, Math.min(8, g.length || 4)); };
/* a masmorra mais nova feita deste pedido (pelo título) */
const mzDoPedido = t => arr(M.masmorrasDePedidos && M.masmorrasDePedidos()).filter(d => d.titulo === t).sort((a, b) => b.criada - a.criada)[0] || null;
/* onde o pedido foi achado, para o Claude: "Javali Dourado (taverna), em Hardby (vila modesta)" */
function ondeDe(l){
  const t = TIPOS[l.tipo];
  return (l.nome || (t ? t.nome : 'loja')) + (t && l.nome !== t.nome ? ' (' + t.nome.toLowerCase() + ')' : '') + ', em ' + (l.cidade || 'uma cidade') + (RIQ[l.riqueza] ? ' (' + RIQ[l.riqueza].lugar + ' ' + RIQ[l.riqueza].nome.toLowerCase() + ')' : '');
}
/* "📜 Gerar aventura" e "🗺️ Gerar masmorra" num pedido (pedidos de 24/12). A aventura pergunta o nível do grupo e as sessões e vai ao gerador
   de aventuras; a masmorra, para os trabalhos curtos, pergunta nível, jogadores, tema e tamanho e fica em Mestre › Masmorras. */
function avPedHtml(l, k, x, AVP){
  const f = S.avPed && S.avPed.l === l.id && S.avPed.k === k ? S.avPed : null;
  const fm = !f && S.mzPed && S.mzPed.l === l.id && S.mzPed.k === k ? S.mzPed : null;
  if (fm) return mzFormHtml(fm, k);
  if (!f){
    /* este pedido já virou aventura ou masmorra: abrir a pronta em vez de criar outra */
    const pronta = x && (AVP || []).find(A => A.pedido && A.pedido.titulo === x.t), mz = x && mzDoPedido(x.t);
    const run = x && S.mzRun && S.mzRun.l === l.id && S.mzRun.t === x.t ? S.mzRun : null;
    const bAv = pronta ? `<button class="btn sm pri" data-lj="av-abrir" data-v="${h(pronta.id)}">📜 Abrir aventura pronta</button><button class="btn sm" data-lj="trab-av" data-i="${k}">Gerar outra aventura</button>`
      : `<button class="btn sm" data-lj="trab-av" data-i="${k}">📜 Gerar aventura</button>`;
    const bMz = run && !run.erro ? '' : mz ? `<button class="btn sm pri" data-lj="mz-abrir" data-v="${h(mz.id)}">🗺️ Abrir masmorra pronta</button><button class="btn sm" data-lj="trab-mz" data-i="${k}">Gerar outra masmorra</button>`
      : `<button class="btn sm" data-lj="trab-mz" data-i="${k}" title="Para trabalhos curtos: só a masmorra, sem a aventura inteira">🗺️ Gerar masmorra</button>`;
    const prog = !run ? '' : run.erro ? `<p class="small lj-erro" role="alert">${h(run.erro)}</p>`
      : `<div class="row lj-mz-run" aria-live="polite"><span class="small muted" id="lj-mz-chars">${run.ia ? (run.chars ? run.chars.toLocaleString('pt-BR') + ' caracteres recebidos' : 'O QG desenhou a planta; o Claude está descrevendo as salas…') : 'Desenhando a masmorra…'}</span>${run.ia ? '<button class="btn sm danger" data-lj="trab-mz-parar">Parar</button>' : ''}</div>`;
    return `<span class="row lj-ped-bts">${bAv}${bMz}</span>${prog}`;
  }
  return `<div class="lj-avped"><b class="small">Aventura a partir deste pedido</b>
    <div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">
      <label class="f small">Nível do grupo<input type="number" min="1" max="20" inputmode="numeric" id="lj-av-nivel" value="${f.nivel}" style="width:70px"></label>
      <label class="f small">Sessões<input type="number" min="1" max="8" inputmode="numeric" id="lj-av-sessoes" value="${f.sessoes}" style="width:70px"></label>
      <label class="f small">Jogadores<input type="number" min="1" max="8" inputmode="numeric" id="lj-av-jog" value="${f.jogadores}" style="width:70px"></label></div>
    <span class="muted small">O Claude cria uma aventura original com este pedido como gancho: plano, fichas dos vilões e um capítulo por sessão (cada etapa leva de 1 a 3 minutos). Ela fica em Mestre › Aventuras.</span>
    <div class="row" style="gap:6px"><button class="btn sm pri" data-lj="trab-av-ok" data-i="${k}">Gerar aventura</button><button class="btn sm" data-lj="trab-av-x">Cancelar</button></div></div>`;
}
function mzFormHtml(f, k){
  const T = (M.temasMz && M.temasMz()) || {}, camps = arr(M.campanhas && M.campanhas()), ia = !!(M.mzIa && M.mzIa());
  const op = (v, t, s) => `<option value="${h(v)}"${v === s ? ' selected' : ''}>${h(t)}</option>`;
  return `<div class="lj-avped lj-mzped"><b class="small">Masmorra a partir deste pedido</b>
    <div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">
      <label class="f small">Nível do grupo<input type="number" min="1" max="20" inputmode="numeric" id="lj-mz-nivel" data-ljmz="nivel" value="${h(f.nivel)}" style="width:70px"></label>
      <label class="f small">Jogadores<input type="number" min="1" max="8" inputmode="numeric" id="lj-mz-jog" data-ljmz="jogadores" value="${h(f.jogadores)}" style="width:70px"></label>
      <label class="f small">Tema<select id="lj-mz-tema" data-ljmz="tema">${Object.entries(T).map(([v, t]) => op(v, t.nome, f.tema)).join('')}</select></label>
      <label class="f small">Tamanho<select id="lj-mz-tam" data-ljmz="tamanho">${Object.entries(TAMS_MZ).map(([v, t]) => op(v, t, f.tamanho)).join('')}</select></label>
      ${camps.length ? `<label class="f small">Grupo<select id="lj-mz-grupo" data-ljmz="grupo">${op('', 'Todos os ativos', f.grupo)}${camps.map(c => op(c, c, f.grupo)).join('')}</select></label>` : ''}</div>
    ${ia ? `<label class="small lj-mz-ia"><input type="checkbox" id="lj-mz-ia" data-ljmz="ia"${f.ia ? ' checked' : ''}><span>O Claude descreve as salas a partir do pedido ${window.IA_TAG || ''}</span></label>` : ''}
    <span class="muted small">${ia ? 'O QG desenha a planta na hora, com monstros, armadilhas e tesouros para o nível do grupo. Com o Claude, as salas ganham nome e descrição ligados ao pedido (mais 1 a 2 minutos).'
      : 'O QG desenha a planta na hora, com monstros, armadilhas e tesouros para o nível do grupo, e o pedido vira o nome e o gancho.'} Ela fica em Mestre › Masmorras, escondida dos jogadores.</span>
    <div class="row" style="gap:6px"><button class="btn sm pri" data-lj="trab-mz-ok" data-i="${k}">Gerar masmorra</button><button class="btn sm" data-lj="trab-mz-x">Cancelar</button></div></div>`;
}
function addHtml(){
  const nomes = [...new Set(catalogo().filter(e => !/\{/.test(e.n)).map(e => e.n))].sort((a, b) => a.localeCompare(b));
  return `<div class="lj-sec"><h3>Pôr um item na loja</h3><div class="lj-add">
    <label class="f">Item (da lista ou um nome qualquer)<input id="lj-add-n" data-ljf="add-n" list="lj-itens" value="${h(S.add.n)}" placeholder="Ex.: Bolsa de Contenção" autocomplete="off"></label>
    <datalist id="lj-itens">${nomes.map(n => `<option value="${h(n)}">`).join('')}</datalist>
    <label class="f" style="flex:0 1 160px">Raridade<select data-ljf="add-r">${RAR_ORD.map(r => opt(r, RAR[r], S.add.r)).join('')}</select></label>
    <button class="btn sm" data-lj="add">Pôr na loja</button>
    <button class="btn sm" data-lj="add-sorteio" title="Sorteia mais um item conforme a riqueza">🎲 Sortear mais um</button></div></div>`;
}
function camposHtml(l){
  return `<div class="panel lj-campos">
      <label class="f">Nome da loja<input id="lj-nome" data-ljf="nome" value="${h(rascDe(l, 'nome', '', l.nome))}" maxlength="60"></label>
      <label class="f">Cidade<input id="lj-cidade" data-ljf="cidade" value="${h(rascDe(l, 'cidade', '', l.cidade))}" maxlength="60" list="lj-cidades"></label>
      <label class="f">Tipo<select data-ljf="tipo">${Object.entries(TIPOS).map(([k, x]) => opt(k, x.nome, l.tipo)).join('')}</select></label>
      <label class="f">Riqueza<select data-ljf="riqueza">${RIQ_ORD.map(k => opt(k, '●'.repeat(riqIdx(k) + 1) + '○'.repeat(4 - riqIdx(k)) + ' ' + riqTxt(k), l.riqueza)).join('')}</select></label>
      <datalist id="lj-cidades">${cidades(Object.values(S.lista)).map(([c]) => `<option value="${h(c)}">`).join('')}</datalist>
    </div>
    <p class="aviso">Mudar a riqueza muda o estoque comum na hora; os itens especiais só mudam se você sortear de novo. Os jogadores não veem os itens escondidos.</p>`;
}
/* ---------- loja no celular: uma parte de cada vez, com a barra embaixo ----------
   viz = lojas da mesma cidade (as que a pessoa vê), para andar pela cidade sem voltar à lista */
function lojaCel(C, l, mestre, L){
  const t = TIPOS[l.tipo], viz = (cidades(L).find(([c]) => c === l.cidade) || [0, [l]])[1], n = viz.findIndex(x => x.id === l.id);
  if (mestre) aventurasDaLoja(l, mestre);
  const P = [['itens', '✨', 'Especiais', () => itensHtml(l, mestre)], ['serv', '🛎️', 'Serviços', () => servicosHtml(l)], ['trab', '📜', 'Trabalhos', () => trabHtml(l, mestre)], ['estoque', '📦', 'Estoque', () => estoqueHtml(l)]]
    .filter(([k, , , f]) => (k !== 'serv' && k !== 'trab') || f());
  if (mestre) P.push(['por', '➕', 'Pôr item', addHtml]);
  const op = mestre && S.parte === 'opcoes', p = op ? null : P.find(x => x[0] === S.parte) || P[0], arm = S.apagar === 'l:' + l.id;
  const viz1 = (x, s, r) => x ? `<button type="button" class="btn sm" data-lj="viz" data-v="${h(x.id)}" aria-label="${r}: ${h(x.nome)}" title="${h(x.nome)}">${s}</button>` : '';
  const linha = viz.length > 1 ? `${viz1(viz[(n - 1 + viz.length) % viz.length], '‹', 'Loja anterior')}<button type="button" class="cel-info" data-lj="voltar"><span><b>${h(l.cidade)}</b> · loja ${n + 1} de ${viz.length}</span><span class="cel-seta" aria-hidden="true">Todas</span></button>${viz1(viz[(n + 1) % viz.length], '›', 'Próxima loja')}` : '';
  return `<div class="lj ccel"><div class="cel-topo"><button type="button" class="btn sm" data-lj="voltar" aria-label="Voltar para as lojas" title="Lojas">‹</button><span class="ic" aria-hidden="true">${t.ic}</span>
      <div class="lj-tit"><h2>${h(l.nome)}</h2><div class="sub"><span>${h(t.nome)}${viz.length > 1 ? '' : ' · ' + h(l.cidade)}</span>${riqTag(l.riqueza)}${mestre ? `<span class="lj-tag${l.pub ? ' pub' : ''}">${l.pub ? 'Jogadores veem' : 'Escondida'}</span>` : ''}</div></div>
      ${mestre ? `<button type="button" class="btn sm${op ? ' pri' : ''}" data-lj="parte" data-v="opcoes" aria-pressed="${op}" aria-label="Mudar a loja, mostrar aos jogadores e apagar" title="Mudar a loja">⚙</button>` : ''}</div>
    <div class="lj-parte" data-k="${op ? 'opcoes' : p[0]}">${op ? `<div class="lj-op"><button class="btn${l.pub ? '' : ' pri'}" data-lj="pub" aria-pressed="${l.pub}">${l.pub ? '👁 Esconder dos jogadores' : '👁 Mostrar aos jogadores'}</button>${camposHtml(l)}
      <button class="btn" data-lj="resortear" title="Troca todos os itens especiais">🎲 Sortear itens de novo</button><button class="btn danger" data-lj="apagar" data-v="${h(l.id)}">${arm ? 'Toque de novo para apagar' : 'Apagar loja'}</button></div>` : p[3]()}</div>
    ${C.pe({linha, rot:'Partes da loja', bts:P.map(([k, ic, rot]) => ({a:`data-lj="parte" data-v="${k}"`, ic, rot, on:!!p && p[0] === k}))})}</div>`;
}
function viewLoja(l){
  const t = TIPOS[l.tipo], C = cel(); if (C) return lojaCel(C, l, true, Object.values(S.lista));
  const apagarArm = S.apagar === 'l:' + l.id;
  return `<div class="lj">
    <div class="lj-top"><button class="btn sm" data-lj="voltar">← Lojas</button><span class="ic" aria-hidden="true">${t.ic}</span>
      <div class="tit"><h2>${h(l.nome)}</h2><span class="sub">${h(t.nome)} · ${h(l.cidade)} · ${riqTag(l.riqueza)}</span></div>
      <div class="lj-bts"><button class="btn sm ${l.pub ? 'on' : ''}" data-lj="pub" aria-pressed="${l.pub}">${l.pub ? '👁 Jogadores veem' : 'Mostrar aos jogadores'}</button>
      <button class="btn sm" data-lj="resortear" title="Troca todos os itens especiais">🎲 Sortear itens de novo</button>
      <button class="btn sm danger" data-lj="apagar" data-v="${h(l.id)}">${apagarArm ? 'Toque de novo para apagar' : 'Apagar loja'}</button></div></div>
    ${camposHtml(l)}
    ${vitrine(l, true)}
  </div>`;
}
function viewLista(){
  const L = Object.values(S.lista), C = cidades(L), n = S.novo;
  const sugestao = Object.keys(TIPOS).filter(k => riqIdx(n.riqueza) >= riqIdx(TIPOS[k].min));
  const dob = cel() && C.length; /* celular com lojas: elas vêm primeiro, e o sorteio fica recolhido */
  return `<div class="lj lista">
    ${dob ? '<details class="panel lj-dob"><summary>🎲 Sortear lojas</summary>' : '<div class="panel"><h3 style="margin-bottom:10px">Sortear lojas</h3>'}
      <div class="lj-form">
        <label class="f cid">Cidade<input id="lj-n-cidade" data-ljf="n-cidade" value="${h(n.cidade)}" maxlength="60" list="lj-cidades" placeholder="Ex.: Hardby"></label>
        <label class="f">Riqueza<select data-ljf="n-riqueza">${RIQ_ORD.map(k => opt(k, '●'.repeat(riqIdx(k) + 1) + '○'.repeat(4 - riqIdx(k)) + ' ' + riqTxt(k), n.riqueza)).join('')}</select></label>
        <label class="f">Tipo de loja<select data-ljf="n-tipo">${Object.entries(TIPOS).map(([k, x]) => opt(k, x.ic + ' ' + x.nome, n.tipo)).join('')}</select></label>
        <datalist id="lj-cidades">${C.map(([c]) => `<option value="${h(c)}">`).join('')}</datalist>
      </div>
      <div class="lj-bts" style="margin-top:10px"><button class="btn pri" data-lj="nova">Sortear esta loja</button>
        <button class="btn" data-lj="cidade" title="${h(sugestao.map(k => TIPOS[k].nome).join(', '))}">Sortear a cidade inteira (${sugestao.length} lojas)</button></div>
      <p class="aviso" style="margin:8px 0 0">Riqueza: ${h(RIQ[n.riqueza].nome.toLowerCase())} = ${RIQ[n.riqueza].raros[0] === RIQ[n.riqueza].raros[1] ? RIQ[n.riqueza].raros[0] : RIQ[n.riqueza].raros.join(' a ')} ${RIQ[n.riqueza].raros[1] === 1 ? 'item especial' : 'itens especiais'} por loja, até ${h(RAR[Object.keys(RIQ[n.riqueza].pesos).pop()].toLowerCase())}. A cidade inteira tem: ${h(sugestao.map(k => TIPOS[k].nome).join(', '))}.</p>
    ${dob ? '</details>' : '</div>'}
    ${S.aviso ? `<p class="aviso">${h(S.aviso)}</p>` : ''}
    ${!S.carregou ? '<div class="empty">Carregando lojas…</div>' : C.length ? C.map(([c, ls]) => {
      const todasPub = ls.every(l => l.pub), arm = S.apagar === 'c:' + c;
      return `<section class="lj-cid"><div class="lj-cid-top"><h3>${h(c)}</h3>${[...new Set(ls.map(l => l.riqueza))].sort((a, b) => riqIdx(a) - riqIdx(b)).map(riqTag).join('')}
        <div class="lj-bts"><button class="btn sm" data-lj="cid-pub" data-v="${h(c)}">${todasPub ? 'Esconder todas' : 'Mostrar todas aos jogadores'}</button>
        <button class="btn sm danger" data-lj="cid-apagar" data-v="${h(c)}">${arm ? 'Toque de novo para apagar ' + ls.length + (ls.length === 1 ? ' loja' : ' lojas') : 'Apagar cidade'}</button></div></div>
        <div class="lj-cards">${ls.map(l => cartao(l, true)).join('')}</div></section>`;
    }).join('') : '<div class="empty">Nenhuma loja ainda. Escolha a cidade e a riqueza e sorteie.</div>'}
  </div>`;
}
/* jogadores (e mestre em "Ver como jogador"): só as lojas mostradas, sem os itens escondidos */
function pubsVisiveis(){
  if (M.podeMestrar()){ const o = {}; Object.values(S.lista).filter(l => l.pub).forEach(l => { o[l.id] = copiaJog(l); }); return o; }
  return S.pubs;
}
function viewJog(){
  const P = pubsVisiveis(), L = Object.entries(P).map(([id, v]) => deDoc(id, v));
  if (S.jid && P[S.jid]){
    const l = deDoc(S.jid, P[S.jid]), t = TIPOS[l.tipo], C = cel(); if (C) return lojaCel(C, l, false, L);
    return `<div class="lj"><div class="lj-top"><button class="btn sm" data-lj="voltar">← Lojas</button><span class="ic" aria-hidden="true">${t.ic}</span>
      <div class="tit"><h2>${h(l.nome)}</h2><span class="sub">${h(t.nome)} · ${h(l.cidade)} · ${riqTag(l.riqueza)}</span></div></div>${vitrine(l, false)}</div>`;
  }
  if (!L.length) return '<div class="lj"><div class="empty">O mestre ainda não mostrou nenhuma loja.</div></div>';
  return `<div class="lj lista">${cidades(L).map(([c, ls]) => `<section class="lj-cid"><div class="lj-cid-top"><h3>${h(c)}</h3></div><div class="lj-cards">${ls.map(l => cartao(l, false)).join('')}</div></section>`).join('')}</div>`;
}
function view(){
  if (!M.isMestre()) return viewJog();
  const l = S.id && S.lista[S.id];
  return l ? viewLoja(l) : viewLista();
}

/* ---------- ações ---------- */
const atual = () => S.id && S.lista[S.id];
document.addEventListener('toggle', e => {
  const d = e.target; if (!M.abaLoja() || !d.dataset || !d.dataset.ljD) return;
  if (d.open) S.abertos.add(d.dataset.ljD); else S.abertos.delete(d.dataset.ljD);
}, true);
document.addEventListener('click', e => {
  if (!M.abaLoja()) return;
  const b = e.target.closest('[data-lj]'); if (!b) return;
  const a = b.dataset.lj, v = b.dataset.v, i = +b.dataset.i, l = atual();
  if (a !== 'apagar' && a !== 'cid-apagar') S.apagar = null;
  switch (a){
    case 'abrir': if (M.isMestre()) S.id = v; else S.jid = v; S.abertos.clear(); S.parte = 'itens'; render(); window.scrollTo(0, 0); return;
    case 'voltar': if (M.isMestre()) S.id = null; else S.jid = null; render(); return;
    /* celular: outra parte da loja (tocar no ⚙ ligado volta aos itens) ou outra loja da mesma cidade */
    case 'parte': S.parte = S.parte === v && v === 'opcoes' ? 'itens' : v; render(); { const C = cel(); if (C) C.topo(); } return;
    case 'viz': if (M.isMestre()) S.id = v; else S.jid = v; S.abertos.clear(); if (S.parte === 'opcoes') S.parte = 'itens'; S.avPed = null; S.mzPed = null; render(); { const C = cel(); if (C) C.topo(); } return;
    case 'nova': {
      const n = novaLoja(S.novo.cidade.trim(), S.novo.tipo, S.novo.riqueza); sortearAv(n);
      criar([n]).then(() => { S.id = n.id; S.parte = 'itens'; render(); window.scrollTo(0, 0); }); return;
    }
    case 'cidade': {
      const cid = S.novo.cidade.trim() || 'Cidade sem nome';
      const L = Object.keys(TIPOS).filter(k => riqIdx(S.novo.riqueza) >= riqIdx(TIPOS[k].min)).map(k => novaLoja(cid, k, S.novo.riqueza));
      { const us = new Set(Object.values(S.lista).filter(x => x.cidade === cid && x.av && x.av.id).map(x => x.av.id)); /* aventuras prontas: primeiro as lojas de um tipo, depois a taverna */
        [...L.filter(x => x.tipo !== 'taverna'), ...L.filter(x => x.tipo === 'taverna')].forEach(x => sortearAv(x, us)); }
      criar(L).then(() => { M.toast(L.length + ' lojas sorteadas em ' + cid + '.'); render(); }); return;
    }
    case 'cid-pub': { const L = Object.values(S.lista).filter(x => x.cidade === v); publicar(L, !L.every(x => x.pub)); return; }
    case 'cid-apagar':
      if (S.apagar !== 'c:' + v){ S.apagar = 'c:' + v; render(); return; }
      S.apagar = null; apagar(Object.values(S.lista).filter(x => x.cidade === v).map(x => x.id)); return;
  }
  if (!l || !M.isMestre()) return;
  switch (a){
    case 'pub': publicar([l], !l.pub); return;
    case 'apagar':
      if (S.apagar !== 'l:' + l.id){ S.apagar = 'l:' + l.id; render(); return; }
      S.apagar = null; apagar([l.id]); return;
    case 'trab': l.trab = (l.trab || 0) + 1; S.avPed = null; S.mzPed = null; sortearAv(l); marcar(l); render(); return;
    case 'av-abrir': if (!M.abrirAventura || !M.abrirAventura(v)) M.toast('Essa aventura não existe mais.'); return;
    case 'trab-av': {
      S.mzPed = null; S.avPed = {l:l.id, k:i, nivel:nivelGrupo(), sessoes:2, jogadores:jogGrupo()}; render(); const x = document.getElementById('lj-av-nivel'); if (x) x.focus(); return; }
    case 'trab-av-x': S.avPed = null; render(); return;
    case 'trab-av-ok': {
      const x = trabalhos(l)[i]; if (!x || !M.avPedido) return;
      const num = (id, a, b, d) => Math.max(a, Math.min(b, Math.floor(+((document.getElementById(id) || {}).value) || d)));
      const r = M.avPedido({titulo:x.t, texto:x.d, paga:po(x.v), tipo:l.tipo, onde:ondeDe(l),
        nivel:num('lj-av-nivel', 1, 20, 3), sessoes:num('lj-av-sessoes', 1, 8, 2), jogadores:num('lj-av-jog', 1, 8, 4)});
      if (!r || r.erro){ M.toast(r && r.erro || 'O gerador de aventuras não carregou.'); return; }
      S.avPed = null; M.toast('Gerando a aventura "' + x.t + '" na aba Aventuras.'); M.irAba('aventuras'); return; }
    /* masmorra a partir do pedido (pedido de 24/12): o gerador fica em mesa-aventuras.js (Claude) e mesa-masmorras.js (planta) */
    case 'trab-mz': {
      if (S.mzRun && !S.mzRun.erro){ M.toast('Já há uma masmorra sendo gerada. Espere terminar (ou pare).'); return; }
      const x = trabalhos(l)[i]; if (!x) return;
      if (S.mzRun && S.mzRun.l === l.id && S.mzRun.t === x.t) S.mzRun = null;
      S.avPed = null; S.mzPed = {l:l.id, k:i, nivel:nivelGrupo(), jogadores:jogGrupo(), tema:temaDoPedido(x), tamanho:'pequena', grupo:'', ia:!!(M.mzIa && M.mzIa())};
      render(); const n = document.getElementById('lj-mz-nivel'); if (n) n.focus(); return; }
    case 'trab-mz-x': S.mzPed = null; render(); return;
    case 'trab-mz-parar': if (S.mzRun && S.mzRun.ctl) S.mzRun.ctl.abort(); return;
    case 'trab-mz-ok': {
      const x = trabalhos(l)[i], f = S.mzPed; if (!x || !f || !M.mzPedido) return;
      const val = (id, d) => { const e = document.getElementById(id); return !e ? d : e.type === 'checkbox' ? e.checked : e.value; };
      const o = {titulo:x.t, texto:x.d, paga:po(x.v), tipo:l.tipo, onde:ondeDe(l), nivel:val('lj-mz-nivel', f.nivel), jogadores:val('lj-mz-jog', f.jogadores),
        tema:val('lj-mz-tema', f.tema), tamanho:val('lj-mz-tam', f.tamanho), grupo:val('lj-mz-grupo', f.grupo), ia:!!val('lj-mz-ia', false) && !!(M.mzIa && M.mzIa())};
      const ctl = typeof AbortController === 'function' ? new AbortController() : null, run = {l:l.id, t:x.t, chars:0, ctl, ia:o.ia};
      S.mzPed = null; S.mzRun = run; render();
      Promise.resolve(M.mzPedido(o, {signal:ctl ? ctl.signal : undefined, onText:n => { run.chars = n; const el = document.getElementById('lj-mz-chars'); if (el) el.textContent = n.toLocaleString('pt-BR') + ' caracteres recebidos'; }}))
        .then(r => { if (S.mzRun === run) S.mzRun = null; M.toast('Masmorra pronta: ' + r.nome + '. Ela fica em Mestre › Masmorras, escondida dos jogadores.'); if (M.abaLoja()) render(); },
          e => { if (S.mzRun === run) S.mzRun = {...run, ctl:null, erro:(e && e.erro) || 'Erro ao gerar a masmorra: ' + (e && e.message || e)}; if (M.abaLoja()) render(); });
      return; }
    case 'mz-abrir': {
      const r = M.abrirMasmorra ? M.abrirMasmorra(v, S.mzArm === v) : 'sumiu';
      if (r === 'sujo'){ S.mzArm = v; M.toast('A masmorra aberta na aba Masmorras tem alterações não salvas. Toque de novo em Abrir para trocar por esta mesmo assim.'); return; }
      S.mzArm = null; if (r === 'sumiu'){ M.toast('Essa masmorra foi excluída.'); render(); } return; }
    case 'resortear': l.destaques = sortearDestaques(l); S.abertos.clear(); marcar(l); render(); return;
    case 'trocar': {
      const d = l.destaques[i]; if (!d) return;
      const usados = new Set(l.destaques.map(x => x.n)), novo = sortearItem(l, d.r, usados);
      if (!novo){ M.toast('Não há outro item dessa raridade.'); return; }
      if (d.oc) novo.oc = true;
      l.destaques[i] = novo; S.abertos.clear(); marcar(l); render(); return;
    }
    case 'preco': { const d = l.destaques[i]; if (!d) return; const bp = d.base ? (d.base.startsWith('arma:') ? PRECO_ARMA : PRECO_ARMADURA)[d.base.split(':')[1]] : 0; d.p = precoMagico(d.r, d.n, bp); marcar(l); render(); return; }
    case 'oc': { const d = l.destaques[i]; if (!d) return; d.oc = !d.oc; if (!d.oc) delete d.oc; marcar(l); render(); return; }
    case 'tirar': l.destaques.splice(i, 1); S.abertos.clear(); marcar(l); render(); return;
    case 'add': {
      const nome = S.add.n.trim(); if (!nome){ M.toast('Escreva o nome do item.'); return; }
      const e = catalogo().find(x => norm(x.n) === norm(nome));
      const r = e ? e.r : S.add.r, c = e ? concretizar(e, l.tipo) : {n:nome, k:nome};
      const it = {n:c.n, k:c.k, r, p:precoMagico(r, c.n, c.basePc)}; if (e && e.hb){ it.hb = true; const x = (M.loja().hb || {})[e.n]; if (x && x.id) it.hbId = x.id; } if (c.base) it.base = c.base;
      l.destaques.push(it); S.add.n = ''; if (cel()) S.parte = 'itens'; marcar(l); render(); return;
    }
    case 'add-sorteio': {
      const it = sortearItem(l, sortearRar((RIQ[l.riqueza] || RIQ.modesta).pesos), new Set(l.destaques.map(x => x.n)));
      if (!it){ M.toast('Não sobrou item para sortear.'); return; }
      l.destaques.push(it); if (cel()) S.parte = 'itens'; marcar(l); render(); return;
    }
  }
});
document.addEventListener('change', e => {
  if (!M.abaLoja()) return;
  const f = e.target.closest && e.target.closest('[data-ljf]'); if (!f) return;
  const k = f.dataset.ljf, v = f.value, l = atual();
  if (k === 'n-cidade'){ S.novo.cidade = v; return; }
  if (k === 'n-riqueza' || k === 'n-tipo'){ S.novo[k.slice(2)] = v; render(); return; }
  if (k === 'add-n'){ S.add.n = v; return; }
  if (k === 'add-r'){ S.add.r = v; return; }
  if (!l || !M.isMestre()) return;
  if (CAMPOS_TXT.includes(k)){ S.rasc = rascCampo(f, l); gravarRasc(); return; }
  if (k === 'tipo' && TIPOS[v]){ l.tipo = v; marcar(l); render(); return; }
  if (k === 'riqueza' && RIQ[v]){ l.riqueza = v; marcar(l); render(); return; }
});
/* nome, cidade e preço: cada letra fica em S.rasc e só vai para a loja ao sair do campo. Se uma rolagem refaz a tela no
   meio da digitação, o campo volta com o texto, mas o navegador pode não avisar a mudança: o focusout garante. */
const CAMPOS_TXT = ['nome', 'cidade', 'preco'];
function rascCampo(f, l){ const k = f.dataset.ljf, d = k === 'preco' ? l.destaques[+f.dataset.i] : null; return k === 'preco' && !d ? null : {id:l.id, k, n:d ? d.n : '', i:+f.dataset.i, v:f.value}; }
function gravarRasc(){
  const r = S.rasc; S.rasc = null; const l = r && S.lista[r.id]; if (!l || !M.isMestre()) return;
  if (r.k === 'preco'){ const d = l.destaques[r.i] && l.destaques[r.i].n === r.n ? l.destaques[r.i] : l.destaques.find(x => x.n === r.n); if (!d) return; d.p = Math.max(0, Math.round(+r.v || 0)); }
  else l[r.k] = r.v.trim() || l[r.k];
  marcar(l); setTimeout(() => { if (M.abaLoja()) render(); }); /* depois que o campo perde o foco, para a tela nova não puxar o foco de volta */
}
document.addEventListener('focusout', e => {
  if (!S.rasc || !e.target.dataset || !CAMPOS_TXT.includes(e.target.dataset.ljf)) return;
  const id = e.target.id; setTimeout(() => { const a = document.activeElement; if (S.rasc && !(a && a.id === id)) gravarRasc(); });
});
/* o campo da cidade nova é lido também ao digitar (o botão pode ser clicado sem o campo perder o foco antes) */
document.addEventListener('input', e => {
  if (!M.abaLoja()) return;
  const f = e.target.closest && e.target.closest('[data-ljf]'); if (!f) return;
  if (f.dataset.ljf === 'n-cidade') S.novo.cidade = f.value;
  if (f.dataset.ljf === 'add-n') S.add.n = f.value;
  if (CAMPOS_TXT.includes(f.dataset.ljf)){ const l = atual(); if (l && M.isMestre()) S.rasc = rascCampo(f, l); }
});
['input', 'change'].forEach(ev => document.addEventListener(ev, e => {
  const f = e.target.closest && e.target.closest('[data-ljmz]'); if (!f || !S.mzPed || !M.abaLoja()) return;
  S.mzPed[f.dataset.ljmz] = f.type === 'checkbox' ? f.checked : f.value;
}));
window.addEventListener('beforeunload', () => { if (S.rasc) gravarRasc(); if (Object.keys(S.sujo).length) salvarTudo(); });

/* ---------- banco ---------- */
function papel(){
  if (!S.db || S.subMestre || !M.podeMestrar()) return;
  S.subMestre = true;
  S.db.collection('lojas').onSnapshot(snap => {
    const novo = {};
    snap.docs.forEach(d => { const v = d.data(); if (v) novo[d.id] = deDoc(d.id, v); });
    Object.keys(S.sujo).forEach(id => { if (S.lista[id]) novo[id] = S.lista[id]; });
    S.lista = novo;
    if (!snap.metadata || !snap.metadata.fromCache){ S.carregou = true; S.aviso = ''; }
    if (M.abaLoja()) render();
  }, err => { S.subMestre = false; S.carregou = true; S.aviso = 'Não consegui ler as lojas (' + ((err && err.code) || 'erro') + ').'; render(); });
}
function start(db){
  S.db = db || null;
  if (!db){ S.lista = Object.fromEntries(Object.entries(lerDemo()).map(([id, v]) => [id, deDoc(id, v)])); S.carregou = true; return; }
  db.collection('lojasPub').onSnapshot(snap => {
    const novo = {}; snap.docs.forEach(d => { const v = d.data(); if (v) novo[d.id] = v; });
    S.pubs = novo; render();
  }, falhouLeitura('lojas visíveis'));
  papel();
}
const temPub = () => Object.keys(pubsVisiveis()).length > 0;
return {view, start, papel, temPub, celAberta:() => !!cel() && !!(M.isMestre() ? S.id && S.lista[S.id] : S.jid && pubsVisiveis()[S.jid]), teste:{S}};
};
