/* Mesa de RPG — textos e recomendações do modo guiado da criação de ficha (spec ficha-guiada, Fase 2).
   Textos próprios em português simples, conferidos no SRD 5.2.1 (CC BY 4.0). Nada copiado de livros fora do SRD.
   Equipamento recomendado = opção A do equipamento inicial de cada classe no SRD 5.2.1, nas armas e armaduras da Mesa.
   Magias por nome em inglês (o mesa.html acha a magia pelo nome em inglês ou português). */
window.MESA_GUIA_DADOS = (function(){
'use strict';

/* 2.1 estilo de jogo */
const ESTILO = {
  pergunta:'Numa aventura, o que você mais gostaria de fazer?',
  ops:[
    {k:'frente', t:'Lutar na linha de frente', d:'Ficar perto dos inimigos, bater forte e aguentar os golpes.'},
    {k:'longe', t:'Atacar de longe', d:'Acertar os inimigos à distância, com arco ou besta, sem ficar no meio da briga.'},
    {k:'magia', t:'Usar magia', d:'Lançar feitiços: bolas de fogo, ilusões, controlar a batalha.'},
    {k:'cura', t:'Proteger e curar o grupo', d:'Cuidar dos amigos, fechar ferimentos e deixar o grupo mais forte.'},
    {k:'conversa', t:'Resolver conversando ou enganando', d:'Convencer, negociar, mentir, se esgueirar e achar outro caminho.'}
  ],
  pergunta2:'Quanto você quer se preocupar com regras?',
  ops2:[
    {k:1, t:'Quero algo simples', d:'Poucas escolhas por turno.'},
    {k:2, t:'Um pouco de cada', d:'Algumas opções, sem exagero.'},
    {k:3, t:'Gosto de muitas opções', d:'Muitas magias ou habilidades para combinar.'}
  ]
};
const DIFS = {1:'Fácil para iniciantes', 2:'Média', 3:'Exige mais atenção às regras'};

/* classes: frase (o que faz no grupo), fortes, dif (1 fácil a 3), est (peso por estilo), atr (ordem de importância),
   equip (opção A do SRD), truques e magias recomendados (os primeiros cabem no limite do nível 1) */
const CLASSES = {
  barbaro:{frase:'Guerreiro furioso que entra na briga e aguenta muito dano.', fortes:['Muitos pontos de vida','Fúria: bate mais forte e sofre menos dano','Simples de jogar'], dif:1, est:{frente:3},
    atr:['FOR','CON','DES','SAB','CAR','INT'], equip:{armadura:'nenhuma', escudo:false, arma1:'machado_grande', arma2:'machadinha', ouro:15, itens:[['Machadinha',3],['Mochila de explorador',1]]}},
  bardo:{frase:'Artista mágico que inspira os amigos, conversa bem e sabe um pouco de tudo.', fortes:['Inspiração de Bardo: dá um dado extra aos amigos','Ótimo em conversas e perícias','Cura e magias de controle'], dif:2, est:{conversa:3, magia:2, cura:1},
    atr:['CAR','DES','CON','SAB','INT','FOR'], equip:{armadura:'couro', escudo:false, arma1:'adaga', arma2:'', ouro:19, itens:[['Adaga',1],['Instrumento musical',1],['Mochila de artista',1]]},
    truques:['Vicious Mockery','Minor Illusion','Light'], magias:['Healing Word','Dissonant Whispers','Charm Person','Thunderwave','Sleep']},
  bruxo:{frase:'Fez um pacto com um ser poderoso e recebeu magia em troca; seu ataque mágico é forte e certeiro.', fortes:['Rajada Mística: ótimo ataque à distância','Recupera magia num descanso curto','Invocações dão poderes especiais'], dif:2, est:{magia:3, conversa:1},
    atr:['CAR','CON','DES','SAB','INT','FOR'], equip:{armadura:'couro', escudo:false, arma1:'foice_curta', arma2:'adaga', ouro:15, itens:[['Adaga',1],['Foco arcano (orbe)',1],['Livro de conhecimento oculto',1],['Mochila de estudioso',1]]},
    truques:['Eldritch Blast','Minor Illusion','Mage Hand'], magias:['Hex','Armor of Agathys','Charm Person']},
  clerigo:{frase:'Servo de uma divindade: cura, protege e enfrenta o mal com armadura e magia.', fortes:['Melhor curandeiro','Usa armadura e escudo','Magias que ajudam o grupo todo'], dif:1, est:{cura:3, frente:2, magia:1},
    atr:['SAB','CON','FOR','DES','CAR','INT'], equip:{armadura:'camisao', escudo:true, arma1:'maca', arma2:'', ouro:7, itens:[['Símbolo sagrado',1],['Mochila de sacerdote',1]]},
    truques:['Sacred Flame','Guidance','Light','Thaumaturgy'], magias:['Cure Wounds','Bless','Healing Word','Guiding Bolt','Shield of Faith']},
  druida:{frase:'Guardião da natureza que usa magia selvagem e, mais tarde, vira animal.', fortes:['Magias de natureza e cura','Forma Selvagem: vira um animal','Bom em explorar'], dif:2, est:{magia:2, cura:2, longe:1},
    atr:['SAB','CON','DES','INT','CAR','FOR'], equip:{armadura:'couro', escudo:true, arma1:'foice_curta', arma2:'bordao', ouro:9, itens:[['Mochila de explorador',1],['Kit de herbalismo',1]]},
    truques:['Produce Flame','Guidance','Shillelagh'], magias:['Cure Wounds','Entangle','Thunderwave','Faerie Fire','Goodberry']},
  feiticeiro:{frase:'Nasceu com magia no sangue; conhece poucas magias, mas consegue moldá-las.', fortes:['Muitos truques de ataque','Metamagia: muda como a magia funciona','Magias poderosas'], dif:2, est:{magia:3},
    atr:['CAR','CON','DES','SAB','INT','FOR'], equip:{armadura:'nenhuma', escudo:false, arma1:'lanca', arma2:'adaga', ouro:28, itens:[['Adaga',1],['Foco arcano (cristal)',1],['Mochila de explorador de masmorras',1]]},
    truques:['Fire Bolt','Sorcerous Burst','Light','Mage Hand','Prestidigitation'], magias:['Magic Missile','Shield','Burning Hands']},
  guerreiro:{frase:'Mestre das armas e das armaduras; simples de jogar e bom em qualquer luta.', fortes:['Usa qualquer arma e armadura','Retomar o Fôlego: se cura sozinho','Ataca mais vezes depois'], dif:1, est:{frente:3, longe:2},
    atr:['FOR','CON','DES','SAB','INT','CAR'], estilo:'Combate com Armas Grandes', equip:{armadura:'malha', escudo:false, arma1:'espada_grande', arma2:'mangual', ouro:4, itens:[['Azagaia',8],['Mochila de explorador de masmorras',1]]}},
  ladino:{frase:'Especialista furtivo: abre fechaduras, desarma armadilhas e acerta golpes certeiros.', fortes:['Ataque Furtivo: muito dano num golpe','Muitas perícias','Esconde-se e foge com facilidade'], dif:2, est:{conversa:2, longe:2, frente:1},
    atr:['DES','CON','INT','SAB','CAR','FOR'], equip:{armadura:'couro', escudo:false, arma1:'espada_curta', arma2:'arco_curto', ouro:8, itens:[['Adaga',2],['Flechas',20],['Aljava',1],['Ferramentas de ladrão',1],['Mochila de assaltante',1]]}},
  mago:{frase:'Estudioso da magia com o maior número de feitiços; frágil, mas muito versátil.', fortes:['A maior lista de magias','Grimório: aprende magias novas','Resolve problemas de muitos jeitos'], dif:3, est:{magia:3},
    atr:['INT','CON','DES','SAB','CAR','FOR'], equip:{armadura:'nenhuma', escudo:false, arma1:'bordao', arma2:'adaga', ouro:5, itens:[['Adaga',1],['Túnica',1],['Grimório',1],['Mochila de estudioso',1]]},
    truques:['Fire Bolt','Mage Hand','Light','Minor Illusion'], magias:['Magic Missile','Shield','Sleep','Detect Magic','Mage Armor']},
  monge:{frase:'Lutador ágil que usa o próprio corpo, golpes rápidos e foco interior.', fortes:['Golpes rápidos sem arma','Rápido e difícil de acertar','Desvia de ataques'], dif:2, est:{frente:3},
    atr:['DES','SAB','CON','FOR','INT','CAR'], equip:{armadura:'nenhuma', escudo:false, arma1:'lanca', arma2:'adaga', ouro:11, itens:[['Adaga',4],['Ferramentas de artesão ou instrumento musical',1],['Mochila de explorador',1]]}},
  paladino:{frase:'Cavaleiro sagrado: luta de armadura pesada, protege os amigos e cura com as mãos.', fortes:['Muito resistente','Cura pelas Mãos','Golpes divinos poderosos'], dif:1, est:{frente:3, cura:2},
    atr:['FOR','CAR','CON','SAB','DES','INT'], equip:{armadura:'malha', escudo:true, arma1:'espada_longa', arma2:'azagaia', ouro:9, itens:[['Azagaia',5],['Símbolo sagrado',1],['Mochila de sacerdote',1]]},
    magias:['Bless','Cure Wounds','Shield of Faith']},
  patrulheiro:{frase:'Caçador e explorador: ótimo com arco e em terreno selvagem.', fortes:['Excelente à distância','Marca do Caçador: mais dano no alvo','Rastreia e sobrevive na natureza'], dif:2, est:{longe:3, frente:1},
    atr:['DES','SAB','CON','FOR','INT','CAR'], equip:{armadura:'couro_batido', escudo:false, arma1:'arco_longo', arma2:'cimitarra', ouro:7, itens:[['Espada curta',1],['Flechas',20],['Aljava',1],['Foco druídico (ramo de visco)',1],['Mochila de explorador',1]]},
    magias:["Hunter's Mark",'Cure Wounds','Ensnaring Strike']}
};

const ESPECIES = {
  anao:'Resistente e teimoso: aguenta veneno, enxerga no escuro e tem mais pontos de vida.',
  draconato:'Descendente de dragões: solta um sopro de energia e resiste a um tipo de dano.',
  elfo:'Ágil e de sentidos aguçados: medita em vez de dormir e tem magia ligada à sua linhagem.',
  gnomo:'Pequeno e esperto: resiste bem a magias que mexem com a mente e conhece truques de ilusão ou de invenção.',
  golias:'Gigante entre as pessoas: forte, carrega muito peso e tem um dom herdado dos gigantes.',
  halfling:'Pequeno e sortudo: pode rolar de novo quando tira 1 e passa despercebido com facilidade.',
  humano:'Versátil e determinado: ganha uma perícia, um talento de origem a mais e Inspiração Heroica.',
  orc:'Forte e incansável: corre mais rápido num surto de adrenalina e resiste a cair quando leva um golpe fatal.',
  tiefling:'Com sangue de outros planos: resiste a um tipo de dano e nasce sabendo algumas magias.'
};

/* antecedentes: srd = está no SRD 5.2.1; os outros são conteúdo da mesa */
const ANTECEDENTES = {
  acolito:{srd:true, frase:'Cresceu servindo num templo: conhece religião e sabe ler as pessoas.'},
  criminoso:{srd:true, frase:'Viveu fora da lei: é discreto, tem mãos leves e fica sempre alerta.'},
  sabio:{srd:true, frase:'Passou anos estudando: sabe muito de história e de magia.'},
  soldado:{srd:true, frase:'Treinou num exército: é forte, durão e ataca com vontade.'},
  andarilho:{frase:'Viveu pelas estradas, sempre com um pouco de sorte.'},
  artesao:{frase:'Aprendeu um ofício e sabe fabricar coisas.'},
  artista:{frase:'Ganhava a vida se apresentando: música, acrobacia, palco.'},
  charlatao:{frase:'Vivia de golpes e de lábia.'},
  eremita:{frase:'Viveu isolado, cuidando de si e dos outros com ervas.'},
  escriba:{frase:'Trabalhou copiando e organizando textos; atento aos detalhes.'},
  fazendeiro:{frase:'Cresceu no campo: trabalho duro e lida com animais.'},
  guarda:{frase:'Vigiava muralhas e portões: atento e forte.'},
  guia:{frase:'Levava viajantes pela natureza selvagem.'},
  marinheiro:{frase:'Viveu no mar: ágil e acostumado às brigas do porto.'},
  mercador:{frase:'Comprava e vendia: bom de negócio e de conversa.'},
  nobre:{frase:'Nasceu numa família importante: educado e influente.'}
};

const ATRIBUTOS = {
  FOR:'Força: bater forte com armas pesadas, carregar peso, escalar e empurrar.',
  DES:'Destreza: agilidade, mira e esquiva; deixa a CA melhor com armadura leve ou sem armadura e ajuda a se esconder.',
  CON:'Constituição: saúde e resistência; dá mais pontos de vida.',
  INT:'Inteligência: raciocínio, memória e estudo; é o atributo da magia do Mago.',
  SAB:'Sabedoria: percepção e intuição; é o atributo da magia do Clérigo, do Druida e do Patrulheiro.',
  CAR:'Carisma: presença e lábia; é o atributo da magia do Bardo, do Bruxo, do Feiticeiro e do Paladino.'
};

/* uma frase por magia (truques e 1º círculo das listas de classe do SRD), pelo nome em inglês */
const MAGIA_FRASE = {
  'Acid Splash':'Joga ácido em uma ou duas criaturas próximas uma da outra.',
  'Chill Touch':'Toque gelado que causa dano e impede o alvo de se curar por um turno.',
  'Dancing Lights':'Cria até quatro luzes que flutuam e você move.',
  'Druidcraft':'Pequenos efeitos da natureza: prever o tempo, fazer uma flor brotar.',
  'Eldritch Blast':'Raio de energia mágica à distância; o principal ataque do Bruxo.',
  'Elementalism':'Pequenos efeitos com fogo, água, ar ou terra.',
  'Fire Bolt':'Lança uma chama num alvo distante; bom dano para um truque.',
  'Guidance':'Dá +1d4 num teste de atributo de um aliado.',
  'Light':'Faz um objeto brilhar como uma tocha.',
  'Mage Hand':'Cria uma mão mágica que pega e move objetos leves de longe.',
  'Mending':'Conserta um objeto quebrado ou rasgado.',
  'Message':'Sussurra uma mensagem para alguém longe, que pode responder.',
  'Minor Illusion':'Cria um som ou uma imagem falsa e parada.',
  'Poison Spray':'Jato de veneno num alvo perto de você.',
  'Prestidigitation':'Truques simples: limpar, esquentar, acender uma vela, marcar algo.',
  'Produce Flame':'Uma chama na mão que ilumina e pode ser arremessada.',
  'Ray of Frost':'Raio gelado que causa dano e deixa o alvo mais lento.',
  'Resistance':'Ajuda um aliado a aguentar dano de um tipo escolhido.',
  'Sacred Flame':'Fogo sagrado cai sobre o alvo, que precisa se esquivar.',
  'Shillelagh':'Deixa seu cajado ou clava mais forte e usa sua magia para acertar.',
  'Shocking Grasp':'Choque elétrico pelo toque; o alvo não consegue reagir.',
  'Spare the Dying':'Estabiliza um aliado caído a 0 pontos de vida.',
  'Starry Wisp':'Lança um brilho de estrela que causa dano e revela o alvo.',
  'Sorcerous Burst':'Explosão de energia do tipo que você escolher; pode estourar de novo.',
  'Thaumaturgy':'Efeitos impressionantes: voz trovejante, chamas que tremem, tremores.',
  'True Strike':'Usa sua magia para guiar um golpe de arma.',
  'Vicious Mockery':'Ofensa mágica que causa dano e atrapalha o próximo ataque do alvo.',
  'Alarm':'Protege uma área e avisa quando alguém entra.',
  'Animal Friendship':'Convence um animal de que você é amigo.',
  'Armor of Agathys':'Uma camada de gelo protege você e machuca quem te acerta de perto.',
  'Bane':'Atrapalha até três inimigos: −1d4 em ataques e resistências.',
  'Bless':'Abençoa até três aliados: +1d4 em ataques e resistências.',
  'Burning Hands':'Leque de fogo que sai das suas mãos e atinge várias criaturas.',
  'Charm Person':'Faz uma pessoa te ver como amigo por um tempo.',
  'Chromatic Orb':'Esfera de energia do tipo que você escolher, que pode pular para outro alvo.',
  'Color Spray':'Clarão de cores que deixa criaturas cegas por um momento.',
  'Command':'Dá uma ordem de uma palavra que o alvo obedece ("Fuja!", "Caia!").',
  'Comprehend Languages':'Entende qualquer idioma falado ou escrito por um tempo.',
  'Create or Destroy Water':'Cria ou faz sumir água.',
  'Cure Wounds':'Cura os ferimentos de quem você tocar.',
  'Detect Evil and Good':'Sente criaturas como mortos-vivos, demônios ou celestiais por perto.',
  'Detect Magic':'Sente magia por perto e vê de onde ela vem.',
  'Detect Poison and Disease':'Sente venenos e doenças por perto.',
  'Disguise Self':'Muda sua aparência com uma ilusão.',
  'Dissonant Whispers':'Sussurro que causa dano psíquico e faz o alvo fugir.',
  'Divine Favor':'Seus ataques com arma causam dano radiante extra.',
  'Divine Smite':'Ao acertar com arma, soma um golpe de energia sagrada.',
  'Ensnaring Strike':'Ao acertar, plantas prendem o alvo.',
  'Entangle':'Plantas brotam do chão e prendem quem está na área.',
  'Expeditious Retreat':'Deixa você muito rápido por um tempo.',
  'Faerie Fire':'Contorna criaturas com luz: ficam fáceis de acertar e não conseguem se esconder.',
  'False Life':'Ganha pontos de vida temporários.',
  'Feather Fall':'Faz quem está caindo descer devagar, sem se machucar.',
  'Find Familiar':'Chama um espírito em forma de animal que te ajuda.',
  'Floating Disk':'Cria um disco que flutua e carrega peso para você.',
  'Fog Cloud':'Cria uma nuvem de névoa que bloqueia a visão.',
  'Goodberry':'Cria frutinhas mágicas que curam e alimentam.',
  'Grease':'Cobre o chão de gordura escorregadia; quem passa pode cair.',
  'Guiding Bolt':'Raio de luz que causa dano e facilita o próximo ataque contra o alvo.',
  'Healing Word':'Cura um aliado de longe com uma palavra; rápida de lançar.',
  'Hellish Rebuke':'Quando alguém te machuca, envolve essa criatura em chamas.',
  'Heroism':'Deixa um aliado sem medo e com pontos de vida extras a cada turno.',
  'Hex':'Amaldiçoa um alvo: você causa dano extra nele e ele vai mal num atributo.',
  'Hideous Laughter':'Faz o alvo cair de tanto rir, sem conseguir agir.',
  "Hunter's Mark":'Marca um alvo: seus ataques causam dano extra nele e você o encontra mais fácil.',
  'Ice Knife':'Lança uma lasca de gelo que explode em estilhaços.',
  'Identify':'Descobre o que um item mágico faz.',
  'Illusory Script':'Escreve uma mensagem que só quem você quiser consegue ler.',
  'Inflict Wounds':'Toque que causa muito dano necrótico.',
  'Jump':'Faz alguém pular muito mais longe.',
  'Longstrider':'Aumenta o deslocamento de alguém por uma hora.',
  'Mage Armor':'Protege você como uma armadura, sem precisar vestir nada.',
  'Magic Missile':'Dardos mágicos que sempre acertam.',
  'Protection from Evil and Good':'Protege um aliado contra certos tipos de criaturas, como mortos-vivos e demônios.',
  'Purify Food and Drink':'Tira o veneno e a sujeira de comida e bebida.',
  'Ray of Sickness':'Raio que causa dano de veneno e pode deixar o alvo Envenenado.',
  'Sanctuary':'Protege um aliado: quem quiser atacá-lo pode desistir.',
  'Searing Smite':'Ao acertar com arma, o alvo pega fogo.',
  'Shield':'Reação: +5 na CA até o seu próximo turno; ótimo para evitar um golpe.',
  'Shield of Faith':'Dá +2 na CA de um aliado.',
  'Silent Image':'Cria uma imagem ilusória que se mexe, sem som.',
  'Sleep':'Faz criaturas ficarem tontas e depois dormirem.',
  'Speak with Animals':'Conversa com animais por um tempo.',
  'Thunderwave':'Onda de trovão que causa dano e empurra quem está perto.',
  'Unseen Servant':'Cria um ajudante invisível que faz tarefas simples.'
};

/* resumo de uma magia: a frase acima, ou a primeira frase do resumo da lista (até 140 letras) */
function fraseMagia(en, txt){
  if (MAGIA_FRASE[en]) return MAGIA_FRASE[en];
  const s = String(txt || '').split(/(?<=[.!?])\s/)[0] || '';
  return s.length > 140 ? s.slice(0, 137) + '…' : s;
}

return {ESTILO, DIFS, CLASSES, ESPECIES, ANTECEDENTES, ATRIBUTOS, MAGIA_FRASE, fraseMagia};
})();
