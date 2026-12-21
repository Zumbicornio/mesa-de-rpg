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

/* ===== Fase 3: "O que isso significa?" — explicações prontas (não chamam a IA) =====
   chave → [explicação, exemplo de situação de jogo, para que tipo de jogador costuma agradar (opcional)]. Nunca dizem qual é a melhor. */
const EXPLICA = {
  'etapa:estilo':['Antes de escolher, pense em como você gosta de jogar. As respostas só servem para sugerir classes; você pode escolher qualquer uma.','Se você gosta de resolver tudo na conversa, classes como o Bardo costumam combinar.'],
  'etapa:classe':['A classe define o que o personagem faz melhor e como ele ajuda o grupo: quem luta, quem usa magia, quem cura, quem se esgueira.','Num combate, o Guerreiro segura os inimigos na frente enquanto o Mago lança magias de longe.'],
  'etapa:origem':['O antecedente conta o que o personagem fazia antes de virar aventureiro. Ele dá aumentos de atributo, duas perícias e um talento de origem.','Um Soldado é treinado em Atletismo e Intimidação porque passou anos num exército.'],
  'etapa:especie':['A espécie é o povo do personagem (anão, elfo, humano…). Ela dá características especiais, como enxergar no escuro.','Um anão consegue ver numa caverna escura sem tocha, até certa distância.'],
  'etapa:atributos':['Os seis atributos medem o corpo e a mente do personagem. Valores altos dão bônus nas rolagens ligadas a eles.','Com Força 16 (modificador +3), você soma +3 quando tenta arrombar uma porta.'],
  'etapa:pericias':['Perícias são coisas em que o personagem é treinado. Num teste de perícia treinada, você soma também o bônus de proficiência.','Treinado em Furtividade, você tem mais chance de passar por um guarda sem ser visto.'],
  'etapa:equip':['É o que o personagem leva: armadura, armas, ferramentas e dinheiro. Quem conjura magias também escolhe as suas aqui.','Uma cota de malha deixa você difícil de acertar; um arco permite atacar de longe.'],
  'etapa:detalhes':['Nome, aparência e personalidade dão vida ao personagem. Não mudam números, mas ajudam todo mundo a imaginar a cena.','Dizer que sua personagem fala pouco e desconfia de nobres ajuda o mestre a criar boas cenas.'],

  'classe:barbaro':['Combatente que entra em Fúria: por um tempo bate mais forte e sofre menos dano de armas. Tem muitos pontos de vida.','Cercado por três orcs, o Bárbaro entra em Fúria e aguenta os golpes enquanto derruba um por turno.','Costuma agradar quem gosta de ação direta e de ser o primeiro a entrar na briga.'],
  'classe:bardo':['Usa música e palavras com magia. Dá dados de Inspiração aos amigos, é treinado em muitas perícias e tem magias de cura e de controle.','Antes de uma negociação difícil, o Bardo dá Inspiração ao amigo, que soma um dado extra no teste.','Costuma agradar quem gosta de conversar, improvisar e ajudar o grupo de vários jeitos.'],
  'classe:bruxo':['Ganhou magia num pacto com um patrono poderoso. Tem poucos espaços de magia, mas eles voltam num descanso curto, e a Rajada Mística é um ótimo ataque.','O Bruxo dispara Rajadas Místicas de longe todo turno, sem gastar nada.','Costuma agradar quem gosta de magia com um toque de mistério e de uma história de pacto.'],
  'classe:clerigo':['Recebe magia de uma divindade. Cura, protege e luta de armadura; muitas magias ajudam o grupo inteiro.','Um aliado cai a 0 PV; o Clérigo usa Palavra Curativa de longe e ele volta para a luta.','Costuma agradar quem gosta de cuidar do grupo sem deixar de lutar.'],
  'classe:druida':['Usa a magia da natureza: plantas, clima e animais. A partir do nível 2 pode virar um animal com a Forma Selvagem.','O Druida faz plantas brotarem do chão e prenderem os inimigos.','Costuma agradar quem gosta da natureza, de animais e de magias criativas.'],
  'classe:feiticeiro':['Nasceu com magia. Conhece menos magias que o Mago, mas usa Metamagia para mudar como elas funcionam.','O Feiticeiro aumenta o alcance de uma magia para atingir um inimigo que fugia.','Costuma agradar quem gosta de magia poderosa e de poucas opções bem usadas.'],
  'classe:guerreiro':['Especialista em armas e armaduras. Simples de jogar, se recupera sozinho com Retomar o Fôlego e mais tarde ataca várias vezes por turno.','O Guerreiro usa Surto de Ação para atacar de novo no mesmo turno e acabar com o chefe.','Costuma agradar quem quer aprender o jogo sem se perder em regras e quem gosta de combate.'],
  'classe:ladino':['Esperto e furtivo. Causa muito dano com o Ataque Furtivo e é treinado em muitas perícias, como abrir fechaduras e desarmar armadilhas.','Escondido atrás de uma pilastra, o Ladino acerta o guarda e soma vários dados de dano.','Costuma agradar quem gosta de explorar, se esgueirar e achar soluções espertas.'],
  'classe:mago':['Aprendeu magia estudando. Tem a maior lista de magias e anota novas no grimório, mas tem poucos pontos de vida.','Diante de um abismo, o Mago lança Queda Suave e o grupo desce em segurança.','Costuma agradar quem gosta de planejar e de ter uma solução mágica para cada problema.'],
  'classe:monge':['Luta com o próprio corpo e é muito rápido. Usa o Foco para golpes extras e para se mover e se defender melhor.','O Monge corre até o arqueiro inimigo e acerta uma sequência de golpes no mesmo turno.','Costuma agradar quem gosta de agilidade e de um jeito diferente de lutar.'],
  'classe:paladino':['Guerreiro sagrado de armadura pesada. Cura com Cura pelas Mãos e causa dano extra com golpes divinos.','O Paladino protege o amigo caído e, com um golpe divino, derruba o morto-vivo.','Costuma agradar quem quer lutar na frente e também proteger o grupo.'],
  'classe:patrulheiro':['Caçador e explorador, ótimo com arco. Usa a Marca do Caçador para causar mais dano num alvo e conhece magias da natureza.','Na floresta, o Patrulheiro segue os rastros até o acampamento dos bandidos.','Costuma agradar quem gosta de atacar de longe e de explorar lugares selvagens.'],

  'especie:anao':['Anões são resistentes: aguentam veneno, enxergam no escuro e ganham pontos de vida a mais.','Numa mina escura, o anão enxerga onde os outros precisariam de tocha.'],
  'especie:draconato':['Draconatos descendem de dragões: soltam um sopro de energia e resistem ao tipo de dano do seu ancestral.','Cercado, o draconato solta o sopro e atinge vários inimigos de uma vez.'],
  'especie:elfo':['Elfos têm sentidos aguçados, descansam em transe em vez de dormir e têm magias da sua linhagem.','Enquanto os amigos dormem, o elfo fica em transe e mais atento a barulhos.'],
  'especie:gnomo':['Gnomos são pequenos e espertos: resistem bem a magias que mexem com a mente e têm truques da sua linhagem.','Um mago inimigo tenta confundir a mente do gnomo, que tem mais facilidade para resistir.'],
  'especie:golias':['Golias têm sangue de gigantes: são fortes, carregam muito peso e têm um dom herdado dos gigantes.','O golias empurra sozinho a carroça atolada na lama.'],
  'especie:halfling':['Halflings são pequenos e sortudos: quando tiram 1 no d20, rolam de novo, e se escondem com facilidade.','O halfling tira 1 no dado e, por sorte, pode rolar de novo.'],
  'especie:humano':['Humanos são versáteis: ganham uma perícia, um talento de origem a mais e Inspiração Heroica a cada descanso longo.','Com um talento a mais, o humano começa com uma habilidade extra que outras espécies não têm.'],
  'especie:orc':['Orcs são fortes e incansáveis: ganham um surto de adrenalina e podem ficar de pé quando um golpe os derrubaria.','Um golpe derrubaria o orc, mas ele fica de pé com 1 ponto de vida.'],
  'especie:tiefling':['Tieflings têm sangue de outros planos: resistem a um tipo de dano e nascem sabendo algumas magias.','O tiefling sofre menos dano de fogo e conhece uma magia de nascença.'],

  'antecedente:acolito':['Cresceu servindo num templo: é treinado em Intuição e Religião e ganha o talento Iniciado em Magia.','Num templo desconhecido, o acólito reconhece os símbolos e sabe como se comportar.'],
  'antecedente:criminoso':['Viveu fora da lei: é treinado em Prestidigitação e Furtividade e ganha o talento Alerta.','O criminoso percebe que a fechadura da porta é fácil de abrir.'],
  'antecedente:sabio':['Passou anos estudando: é treinado em Arcanismo e História e ganha o talento Iniciado em Magia.','Diante de uma inscrição antiga, o sábio lembra de onde ela vem.'],
  'antecedente:soldado':['Treinou num exército: é treinado em Atletismo e Intimidação e ganha o talento Atacante Selvagem.','Numa briga, o soldado mantém a calma e ataca com força.'],
  'antecedente:andarilho':['Viveu pelas estradas, sempre com um pouco de sorte.','Numa estrada perigosa, o andarilho conta com a sorte para escapar de um problema.'],
  'antecedente:artesao':['Aprendeu um ofício e sabe fabricar e consertar coisas.','O artesão conserta uma armadura amassada antes da próxima luta.'],
  'antecedente:artista':['Ganhava a vida se apresentando: música, acrobacia, palco.','Na taverna, o artista distrai todo mundo com uma apresentação.'],
  'antecedente:charlatao':['Vivia de golpes e de lábia.','O charlatão convence o guarda de que tem permissão para entrar.'],
  'antecedente:eremita':['Viveu isolado e aprendeu a cuidar de si e dos outros.','O eremita cuida de um ferido com ervas do caminho.'],
  'antecedente:escriba':['Trabalhou copiando e organizando textos; atento aos detalhes.','O escriba nota que o contrato tem uma cláusula escondida.'],
  'antecedente:fazendeiro':['Cresceu no campo, com trabalho duro e animais.','O fazendeiro acalma o cavalo assustado.'],
  'antecedente:guarda':['Vigiava muralhas e portões: atento e forte.','O guarda percebe que alguém está seguindo o grupo.'],
  'antecedente:guia':['Levava viajantes pela natureza selvagem.','O guia encontra um caminho seguro pela floresta.'],
  'antecedente:marinheiro':['Viveu no mar: ágil e acostumado às brigas do porto.','O marinheiro sobe no mastro com facilidade durante a tempestade.'],
  'antecedente:mercador':['Comprava e vendia: bom de negócio e de conversa.','O mercador consegue um preço melhor na loja.'],
  'antecedente:nobre':['Nasceu numa família importante: educado e influente.','O nobre consegue ser recebido pelo barão.'],
  'antecedente:custom':['Um antecedente de outro livro ou criado com o mestre. Você escolhe os três atributos, as duas perícias e o talento de origem que ele dá.','Combinado com o mestre, um ex-pirata pode ter Atletismo, Percepção e o talento Brigão de Taverna.'],

  'atributo:FOR':['Força mede o poder físico.','Arrombar uma porta, escalar um muro, atacar com machado ou espada grande.'],
  'atributo:DES':['Destreza mede agilidade, mira e reflexos.','Andar sem fazer barulho, desviar de uma armadilha, atirar com arco.'],
  'atributo:CON':['Constituição mede a saúde e o fôlego; dá mais pontos de vida.','Aguentar veneno e cansaço e manter a concentração numa magia depois de levar dano.'],
  'atributo:INT':['Inteligência mede raciocínio, memória e estudo.','Lembrar uma história antiga, investigar uma pista, entender um mecanismo.'],
  'atributo:SAB':['Sabedoria mede percepção e intuição.','Perceber uma emboscada, notar que alguém mente, sobreviver na natureza.'],
  'atributo:CAR':['Carisma mede presença, confiança e lábia.','Convencer o rei, enganar o guarda, intimidar um bandido.'],

  'campo:nome':['Como o personagem se chama. O botão de sugerir nome dá ideias de acordo com a espécie.','Lyra Ventoalto, Brom Martelo-de-Pedra.'],
  'campo:imagem':['Uma imagem do personagem, só para ilustrar a ficha e o token no mapa.','Um desenho seu ou uma ilustração que lembre o personagem.'],
  'campo:alinhamento':['Uma ideia rápida da moral do personagem (bom, neutro ou mau; leal ou caótico). É opcional e não muda números.','Um ladrão que rouba só dos ricos pode ser Caótico e Bom.'],
  'campo:campanha':['Em qual campanha o personagem vai jogar, para o mestre organizar as fichas.','Se a mesa joga duas histórias, cada personagem fica na sua.'],
  'campo:metodo':['Como você define os atributos antes dos aumentos: conjunto padrão (valores prontos), compra de pontos (você distribui 27 pontos) ou rolagem de dados. Combine com o mestre.','No conjunto padrão você só posiciona 15, 14, 13, 12, 10 e 8.'],
  'campo:bonus':['O antecedente aumenta seus atributos: +2 num e +1 em outro, ou +1 em três, sempre entre os três que ele lista. Nenhum passa de 20.','Com Soldado, dá para pôr +2 em Força e +1 em Constituição.'],
  'campo:pericias':['Escolha as perícias da sua classe. Nelas você soma o bônus de proficiência nos testes.','Com Percepção treinada, fica mais fácil notar a armadilha no corredor.'],
  'campo:nivel':['O nível mostra a experiência do personagem. Quase toda campanha começa no nível 1; só comece acima se o mestre pedir.','No nível 3, cada classe escolhe a sua subclasse.'],
  'campo:armadura':['A armadura aumenta a Classe de Armadura (CA): quanto maior, mais difícil te acertar. Use só as que a sua classe tem treino.','Com CA 18, um goblin precisa tirar um resultado alto para te acertar.'],
  'campo:escudo':['O escudo dá +2 na CA, mas ocupa uma das mãos.','Com escudo, você não usa uma espada de duas mãos ao mesmo tempo.'],
  'campo:ouro':['Dinheiro para comprar coisas e pagar serviços.','Com 15 PO dá para comprar uma corda, rações e uma noite na estalagem.'],
  'campo:arma':['Sua arma principal e a secundária. Com proficiência, você soma o bônus de proficiência no ataque.','Um arco longo ataca de longe; uma espada grande bate forte, mas usa as duas mãos.'],
  'campo:historia':['Anotações livres sobre o passado do personagem. Ajudam o mestre a ligar o personagem à história.','Diga de onde veio, o que procura e quem deixou para trás.'],
  'campo:linhagem':['Algumas espécies têm variações (linhagens ou ancestralidades) que trocam algumas características.','Um elfo pode ser drow, alto elfo ou elfo silvestre, cada um com magias diferentes.'],
  'campo:ordem':['Clérigos e Druidas escolhem no nível 1 um foco: mais luta (armas e armaduras) ou mais magia (um truque a mais e bônus em algumas perícias).','Um Clérigo Protetor usa armadura pesada; um Taumaturgo conhece um truque a mais.'],
  'campo:estilo':['O Estilo de Luta é um jeito preferido de lutar que dá uma vantagem pequena e constante.','Com Defesa, você ganha +1 na CA sempre que usa armadura.'],
  'campo:magias':['Truques podem ser usados à vontade. Magias de 1º círculo gastam um espaço de magia, que volta no descanso longo (no Bruxo, também no curto).','O Mago lança Mísseis Mágicos gastando um espaço de 1º círculo.'],
  'campo:versatil':['Humanos têm o traço Versátil: ganham um talento de origem a mais, além do que vem do antecedente. Talentos de origem são habilidades simples de nível 1.','Com Alerta, o personagem age mais cedo no combate; com Iniciado em Magia, aprende dois truques e uma magia de 1º círculo.'],
  'campo:itens':['Outros itens que o personagem carrega: mochila, ferramentas, munição.','Uma corda e um pé de cabra podem resolver um problema sem luta.']
};

/* resumo de uma magia: a frase acima, ou a primeira frase do resumo da lista (até 140 letras) */
function fraseMagia(en, txt){
  if (MAGIA_FRASE[en]) return MAGIA_FRASE[en];
  const s = String(txt || '').split(/(?<=[.!?])\s/)[0] || '';
  return s.length > 140 ? s.slice(0, 137) + '…' : s;
}

/* subclasses na hora da escolha (nível 3): estilo de jogo em 1 ou 2 frases, textos próprios. As características do nível 3 vêm de window.MESA_SUBCLASSES */
const SUBCLASSES = {
  'Caminho do Berserker':'Pura agressão: quanto mais você arrisca, mais dano causa. Em Fúria, o Ataque Imprudente bate ainda mais forte. Simples de jogar.',
  'Caminho do Coração Selvagem':'Guerreiro ligado aos animais. A cada Fúria você escolhe um espírito: aguentar mais dano, se mover com agilidade ou ajudar os aliados.',
  'Caminho da Árvore do Mundo':'Protetor do grupo. Sua Fúria dá pontos de vida temporários a você e aos aliados próximos. Bom para quem quer ser o escudo da equipe.',
  'Caminho do Fanático':'Lutador movido por fé. Em Fúria causa dano divino extra e tem uma reserva de dados para se curar sozinho no meio da luta.',
  'Colégio da Dança':'Luta dançando, sem armadura e com golpes desarmados. Bom para quem quer um Bardo ágil, sempre em movimento.',
  'Colégio do Glamour':'Encanta plateias e inimigos com magia das fadas. Protege os aliados com vida temporária e ajuda todos a se reposicionar.',
  'Colégio do Conhecimento':'O Bardo que sabe de tudo: três perícias a mais e palavras que atrapalham ataques e testes dos inimigos. Ótimo fora e dentro do combate.',
  'Colégio da Bravura':'Bardo de linha de frente, com armas marciais, armadura média e escudo. Sua inspiração também ajuda a causar dano e a se defender.',
  'Domínio da Vida':'O melhor curandeiro: suas magias de cura recuperam mais vida e você pode curar vários feridos de uma vez. Simples e sempre útil.',
  'Domínio da Luz':'Clérigo de fogo e luz, com magias de ataque em área. Também ofusca inimigos para proteger a si e aos amigos.',
  'Domínio da Trapaça':'Ilusões, disfarces e furtividade. Você cria uma cópia sua para confundir os inimigos e conjurar de longe.',
  'Domínio da Guerra':'Clérigo guerreiro: ataca mais vezes com a arma e transforma erros em acertos, seus ou dos aliados.',
  'Círculo da Terra':'O Druida mais focado em magia. Você escolhe um tipo de terreno a cada dia e ganha magias dele, e sua natureza fere inimigos e cura um aliado.',
  'Círculo da Lua':'O mestre das transformações: vira feras mais fortes e luta corpo a corpo nessa forma. Para quem quer brigar como urso ou lobo.',
  'Círculo do Mar':'Druida das tempestades. Uma aura de água e frio à sua volta machuca os inimigos próximos, então você luta perto deles.',
  'Círculo das Estrelas':'Lê o céu e assume uma forma luminosa que muda o seu papel: atacar, curar mais ou manter magias com firmeza. Versátil.',
  'Mestre de Batalha':'Usa dados de superioridade para manobras: derrubar, desarmar, empurrar. Bom para quem gosta de tática e de escolher a cada golpe.',
  'Campeão':'O Guerreiro mais simples e direto: acerta críticos com mais frequência e se destaca na força física. Ótimo para começar.',
  'Cavaleiro Arcano':'Mistura espada e magia de Mago. Sua arma volta para a mão quando você chama, e as magias ajudam a se defender e atacar.',
  'Guerreiro Psíquico':'Luta com a força da mente: reduz dano com um escudo invisível, golpeia mais forte e move coisas sem tocar nelas.',
  'Faca da Alma':'Cria lâminas feitas de pensamento, que ninguém pode tirar de você. Também conversa por telepatia e se sai melhor em testes difíceis.',
  'Ladrão':'O Ladino clássico: mãos rápidas para usar objetos e abrir fechaduras no meio da luta, e facilidade para escalar e saltar.',
  'Assassino':'Tudo no primeiro golpe: age cedo e causa muito dano em quem ainda não reagiu. Também é bom com disfarces e venenos.',
  'Trapaceiro Arcano':'Ladino com magias de Mago. Uma mão mágica invisível pega objetos e mexe em fechaduras à distância.',
  'Guerreiro da Misericórdia':'O mesmo toque cura os amigos e enfraquece os inimigos. Um Monge que ajuda o grupo sem parar de lutar.',
  'Guerreiro da Sombra':'Monge ninja: cria escuridão e enxerga através dela. Para quem gosta de furtividade e de atacar sem ser visto.',
  'Guerreiro dos Elementos':'Seus golpes ganham fogo, gelo, raio ou trovão, alcançam mais longe e empurram ou puxam os inimigos.',
  'Guerreiro da Mão Aberta':'O mestre das artes marciais: seus golpes derrubam, empurram ou deixam o inimigo sem reação. Controle simples e eficiente.',
  'Juramento de Devoção':'O cavaleiro honrado clássico. Abençoa a própria arma para acertar mais e tem magias para proteger o grupo.',
  'Juramento de Glória':'O herói das lendas: faz proezas atléticas e inspira os aliados com vida temporária depois de um grande golpe.',
  'Juramento dos Anciões':'Defensor da natureza e da alegria. Prende inimigos com vinhas e combina magias de proteção com as da natureza.',
  'Juramento de Vingança':'Caçador de um alvo só: escolhe o pior inimigo e o ataca com vantagem. Para quem quer causar muito dano.',
  'Mestre das Feras':'Luta ao lado de uma fera companheira da terra, do mar ou do céu, que obedece às suas ordens e atrapalha os inimigos.',
  'Andarilho Feérico':'Tocado pela magia das fadas: golpes que ferem a mente, magias de encanto e muito mais jeito para conversar.',
  'Espreitador Sombrio':'Especialista em emboscadas no escuro. Começa a luta com tudo e é difícil de ver nas sombras.',
  'Caçador':'Estuda e abate presas. Descobre os pontos fracos do alvo e escolhe entre bater mais forte em um inimigo ou acertar mais de um.',
  'Feitiçaria Aberrante':'Poderes estranhos da mente: fala por telepatia e tem magias que confundem e assustam. Bom para um personagem misterioso.',
  'Feitiçaria Mecânica':'A magia da ordem: anula a sorte e o azar dos dados, seus ou dos outros, e tem magias que protegem o grupo.',
  'Feitiçaria Dracônica':'Sangue de dragão nas veias: mais vida, pele resistente sem armadura e magias ligadas aos dragões. Boa escolha para começar.',
  'Feitiçaria da Magia Selvagem':'Puro caos: suas magias podem disparar efeitos imprevisíveis, bons ou ruins. Para quem se diverte com surpresas.',
  'Patrono Arquifada':'Pacto com um ser das fadas. Você some e reaparece em outro lugar, ajudando aliados ou provocando inimigos no caminho.',
  'Patrono Celestial':'Pacto com um ser de luz. Um Bruxo que também cura: tem uma reserva de dados para recuperar a vida dos amigos.',
  'Patrono Corruptor':'Pacto com um ser dos planos inferiores. Magias de fogo e vida temporária cada vez que um inimigo cai. Direto e resistente.',
  'Patrono Grande Antigo':'Pacto com algo além da compreensão. Fala dentro da mente dos outros e usa magias que confundem e amedrontam.',
  'Abjurador':'O Mago da proteção: cria um escudo mágico que absorve dano no seu lugar. Boa escolha para quem tem medo de cair cedo.',
  'Adivinho':'Vê pedaços do futuro: guarda resultados de dados no começo do dia e troca por eles as rolagens que importam.',
  'Evocador':'O Mago das explosões. Até os truques causam dano quando o alvo resiste. Fácil de entender e bom em combate.',
  'Ilusionista':'Engana os sentidos com imagens e sons mais convincentes. Para quem gosta de resolver problemas com criatividade.'
};

/* áreas de magia no mapa (spec areas-magia-mapa.md, Fase 5): o "Como funciona?" da faixa da área (mesa-tokens.js) */
const AREA = {
  comum:[
    'Toque ou arraste no mapa para pôr a área. Esfera e cilindro ficam presos nos cantos dos quadrados; cone e linha saem de um token e giram com o dedo.',
    'Entra quem tem pelo menos metade de um quadrado dentro da área. Parede e porta fechada protegem quem está atrás delas.',
    'O aliado dentro da área também é marcado: a explosão não escolhe lado. Se alguém não deve ser atingido, o mestre desmarca depois.'],
  jogador:['Você vê só quem está à vista. Quando o mestre abrir o efeito, o QG confere de novo com o que só ele vê.',
    'Fora do alcance a área fica vermelha e não dá para conjurar ali.'],
  mestre:['As marcas continuam editáveis no Efeito em área. Mexer na área depois de rolar as resistências não muda o que já foi rolado.']
};

return {SUBCLASSES, ESTILO, DIFS, CLASSES, ESPECIES, ANTECEDENTES, ATRIBUTOS, MAGIA_FRASE, EXPLICA, AREA, fraseMagia};
})();
