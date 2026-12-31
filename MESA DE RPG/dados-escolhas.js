/* Escolhas de classe e magias sempre preparadas (revisão das classes, 30/12).
   Textos: resumos escritos para o QG. MESA_ESCOLHAS: o que a ficha escolhe (campo onde fica guardado, quantas por nível e a lista).
   op: {n:nome, nv:nível mínimo, req:outra escolha exigida, alvo:'dano'|'atk'|'alc'|'talento' (pode repetir com outro alvo), magia:[magia que dá para conjurar sem gastar espaço], txt}
   tipo:'magia' = as opções são magias: listas (classes) ou grim (o grimório da ficha), circs(nível) = círculos, porCirc = uma de cada círculo; ficam sempre preparadas.
     livre = conjura sem gastar espaço; rec(círculo, posição) = contador que ela gasta (CLASS_RES).
     subs = {subclasse: escola} e grimorio = a observação com que elas entram no grimório (c.magias), sem ficar sempre preparadas; tetos = o círculo máximo de cada uma, na ordem em que são ganhas.
   tipo:'pericia' = perícias que entram em c.pericias; lista = chave da classe ou perícias (sem lista, todas).
   troca:'nivel' (uma ao subir), 'ganho' (quando ganha mais), 'descanso' (sem aprovação do mestre) ou 'fixa'.
   As de subclasses fora do SRD ficam listadas em MESA_ESCOLHAS_FORA: rever quando virar app. */
window.MESA_ESCOLHAS = {
  invocacao:{campo:'invocacoes', classe:'bruxo', nome:'Invocações Místicas', um:'Invocação Mística', acao:'Escolher Invocações Místicas', curto:['invocação', 'invocações'], troca:'nivel',
    qtd:n => n>=18?10 : n>=15?9 : n>=12?8 : n>=9?7 : n>=7?6 : n>=5?5 : n>=2?3 : 1,
    dica:'Poderes permanentes do Bruxo. Ao subir de nível, dá para trocar uma (menos a que outra invocação exige).',
    ops:[
      {n:'Armadura de Sombras', nv:1, magia:['Armadura Arcana'], txt:'Conjura Armadura Arcana em si mesmo sem gastar espaço.'},
      {n:'Mente Mística', nv:1, txt:'Vantagem nos testes de Constituição para manter a Concentração.'},
      {n:'Pacto da Corrente', nv:1, magia:['Convocar Familiar'], txt:'Convocar Familiar como ação e sem espaço, com formas especiais (diabrete, pseudodragão, quasit e outras). Pode trocar um ataque seu por um ataque do familiar.'},
      {n:'Pacto da Lâmina', nv:1, txt:'Ação bônus: cria uma arma corpo a corpo na mão ou se vincula a uma arma mágica. Com ela você é proficiente, pode usar Carisma no ataque e no dano, e escolher dano necrótico, psíquico ou radiante. No QG: quadro Ataques da ficha.'},
      {n:'Pacto do Tomo', nv:1, txt:'Ao fim de um descanso, cria um livro com 3 truques e 2 rituais de 1º círculo de qualquer classe, todos preparados enquanto o livro estiver com você.'},
      {n:'Explosão Agonizante', nv:2, alvo:'dano', txt:'Soma o modificador de Carisma no dano de um truque de Bruxo. O QG já soma ao conjurar.'},
      {n:'Explosão Repulsiva', nv:2, alvo:'atk', txt:'Quando o truque escolhido acerta uma criatura Grande ou menor, pode empurrá-la até 3 m para longe.'},
      {n:'Lança Mística', nv:2, alvo:'alc', txt:'O alcance do truque escolhido aumenta 9 m por nível de Bruxo.'},
      {n:'Lições dos Grandes Antigos', nv:2, alvo:'talento', txt:'Ganha um talento de origem, que entra na lista de talentos da ficha.'},
      {n:'Máscara das Muitas Faces', nv:2, magia:['Disfarçar-se'], txt:'Conjura Disfarçar-se sem gastar espaço.'},
      {n:'Salto Sobrenatural', nv:2, magia:['Salto'], txt:'Conjura Salto em si mesmo sem gastar espaço.'},
      {n:'Vigor Ínfero', nv:2, magia:['Vida Falsa'], txt:'Conjura Vida Falsa em si mesmo sem gastar espaço, sempre com o valor máximo do dado.'},
      {n:'Visão Diabólica', nv:2, txt:'Enxerga normalmente na penumbra e na escuridão, até a mágica, a até 36 m.'},
      {n:'Visões Nebulosas', nv:2, magia:['Imagem Silenciosa'], txt:'Conjura Imagem Silenciosa sem gastar espaço.'},
      {n:'Investimento do Mestre da Corrente', nv:5, req:'Pacto da Corrente', txt:'O familiar fica mais forte: voo ou natação de 12 m, ataca com a sua ação bônus, usa a sua CD, pode causar dano necrótico ou radiante, e você usa a reação para dar resistência a ele.'},
      {n:'Lâmina Sedenta', nv:5, req:'Pacto da Lâmina', txt:'Com a arma do pacto, ataca duas vezes na ação de Atacar. O QG já conta.'},
      {n:'Mestre das Infindáveis Formas', nv:5, magia:['Alterar-se'], txt:'Conjura Alterar-se sem gastar espaço.'},
      {n:'Olhar de Duas Mentes', nv:5, txt:'Ação bônus: toca uma criatura voluntária e percebe pelos sentidos dela até o fim do próximo turno (renova com ação bônus). A até 18 m, pode conjurar a partir dela.'},
      {n:'Passo Ascendente', nv:5, magia:['Levitação'], txt:'Conjura Levitação em si mesmo sem gastar espaço.'},
      {n:'Presente das Profundezas', nv:5, txt:'Respira embaixo d\'água e nada com o mesmo deslocamento de andar. Conjura Respirar na Água sem espaço 1 vez por descanso longo.'},
      {n:'Punição Mística', nv:5, req:'Pacto da Lâmina', txt:'1 vez por turno, ao acertar com a arma do pacto, gasta um espaço de pacto: +1d8 de energia e mais 1d8 por círculo, e pode derrubar um alvo Enorme ou menor. O QG oferece depois do acerto.'},
      {n:'Uno com as Sombras', nv:5, magia:['Invisibilidade'], txt:'Na penumbra ou na escuridão, conjura Invisibilidade em si mesmo sem gastar espaço.'},
      {n:'Lamento das Sepulturas', nv:7, magia:['Falar com os Mortos'], txt:'Conjura Falar com os Mortos sem gastar espaço.'},
      {n:'Presente dos Protetores', nv:9, req:'Pacto do Tomo', txt:'O livro guarda nomes de criaturas (até o seu modificador de Carisma, mínimo 1). Uma delas que cairia a 0 PV fica com 1. Uma vez por descanso longo.'},
      {n:'Sorvedouro de Vida', nv:9, req:'Pacto da Lâmina', txt:'1 vez por turno, ao acertar com a arma do pacto: +1d6 necrótico, psíquico ou radiante, e pode gastar um dado de vida para se curar. O QG oferece depois do acerto.'},
      {n:'Visões de Reinos Distantes', nv:9, magia:['Olho Arcano'], txt:'Conjura Olho Arcano sem gastar espaço.'},
      {n:'Lâmina Devoradora', nv:12, req:'Lâmina Sedenta', txt:'A Lâmina Sedenta passa a dar dois ataques extras. O QG já conta.'},
      {n:'Visão da Bruxa', nv:15, txt:'Visão verdadeira a até 9 m.'}
    ]},
  metamagia:{campo:'metamagias', classe:'feiticeiro', nome:'Metamagia', um:'opção de Metamagia', acao:'Escolher Metamagia', curto:['opção de Metamagia', 'opções de Metamagia'], troca:'nivel',
    qtd:n => n>=17?6 : n>=10?4 : n>=2?2 : 0,
    dica:'Jeitos de alterar uma magia gastando Pontos de Feitiçaria. Só uma por magia, salvo aviso. Ao subir de nível, dá para trocar uma.',
    ops:[
      {n:'Magia Acelerada', nv:2, custo:2, txt:'Magia de ação vira ação bônus. No mesmo turno, só uma magia de 1º círculo ou maior.'},
      {n:'Magia Agravada', nv:2, custo:2, txt:'Um alvo tem desvantagem nos testes de resistência contra a magia.'},
      {n:'Magia Buscadora', nv:2, custo:1, txt:'Errou o ataque com magia: role o d20 de novo e use o novo resultado. Pode somar com outra Metamagia.'},
      {n:'Magia Cautelosa', nv:2, custo:1, txt:'Protege até o seu modificador de Carisma em criaturas (mínimo 1): passam no teste e não sofrem a metade do dano.'},
      {n:'Magia Distante', nv:2, custo:1, txt:'Dobra o alcance; magia de toque passa a alcançar 9 m.'},
      {n:'Magia Duplicada', nv:2, custo:1, txt:'Magia que ganha mais um alvo em círculo maior conta como 1 círculo acima.'},
      {n:'Magia Persistente', nv:2, custo:1, txt:'Dobra a duração (de 1 minuto ou mais, até 24 horas) e dá vantagem para manter a Concentração nela.'},
      {n:'Magia Potencializada', nv:2, custo:1, txt:'Rola de novo até o seu modificador de Carisma em dados de dano (mínimo 1). Pode somar com outra Metamagia.'},
      {n:'Magia Sutil', nv:2, custo:1, txt:'Conjura sem componentes verbais, somáticos ou materiais, menos os materiais com preço ou consumidos.'},
      {n:'Magia Transmutada', nv:2, custo:1, txt:'Troca o tipo de dano entre ácido, elétrico, frio, fogo, trovejante e venenoso.'}
    ]},
  manobra:{campo:'manobras', classe:'guerreiro', sub:'Mestre de Batalha', nv:3, nome:'Manobras', um:'manobra', acao:'Escolher manobras', curto:['manobra', 'manobras'], troca:'ganho',
    qtd:n => n>=15?9 : n>=10?7 : n>=7?5 : n>=3?3 : 0,
    dica:'Cada uma gasta um Dado de Superioridade; só uma por ataque. Quando ganha manobras novas, dá para trocar uma antiga.',
    ops:[
      {n:'Aparar', nv:3, txt:'Reação ao sofrer dano corpo a corpo: reduz o dano no dado + Força ou Destreza.'},
      {n:'Ataque Ameaçador', nv:3, txt:'Ao acertar: soma o dado no dano; o alvo resiste com Sabedoria ou fica Amedrontado até o fim do seu próximo turno.'},
      {n:'Ataque de Varredura', nv:3, txt:'Ao acertar corpo a corpo: outra criatura a até 1,5 m do alvo sofre o valor do dado, se o mesmo ataque também a acertaria.'},
      {n:'Ataque Estendido', nv:3, txt:'Ação bônus: Disparada. Se andar 1,5 m em linha reta antes de um ataque corpo a corpo, soma o dado no dano.'},
      {n:'Ataque para Distrair', nv:3, txt:'Ao acertar: soma o dado no dano; o próximo ataque de outra pessoa contra o alvo tem vantagem.'},
      {n:'Ataque Preciso', nv:3, txt:'Errou o ataque: soma o dado na jogada, o que pode fazer acertar.'},
      {n:'Ataque Provocante', nv:3, txt:'Ao acertar: soma o dado no dano; o alvo resiste com Sabedoria ou tem desvantagem para atacar outros que não você.'},
      {n:'Avaliação Tática', nv:3, txt:'Soma o dado num teste de História, Investigação ou Intuição.'},
      {n:'Contra-ataque', nv:3, txt:'Reação quando erram você corpo a corpo: ataca de volta e soma o dado no dano.'},
      {n:'Desarme', nv:3, txt:'Ao acertar: soma o dado no dano; o alvo resiste com Força ou larga um objeto que segura.'},
      {n:'Emboscada', nv:3, txt:'Soma o dado num teste de Furtividade ou na Iniciativa.'},
      {n:'Encontrão', nv:3, txt:'Ao acertar: soma o dado no dano; alvo Grande ou menor resiste com Força ou é empurrado até 4,5 m.'},
      {n:'Finta', nv:3, txt:'Ação bônus: vantagem no próximo ataque deste turno contra uma criatura a até 1,5 m; se acertar, soma o dado no dano.'},
      {n:'Gato por Lebre', nv:3, txt:'Troca de lugar com uma criatura voluntária a até 1,5 m; você ou ela ganha o dado na CA até o seu próximo turno.'},
      {n:'Golpe do Comandante', nv:3, txt:'Troca um ataque seu: um aliado usa a reação para atacar e soma o dado no dano.'},
      {n:'Manobrar', nv:3, txt:'Ao acertar: soma o dado no dano; um aliado usa a reação para andar metade do deslocamento, sem ataque de oportunidade do alvo.'},
      {n:'Movimentação Evasiva', nv:3, txt:'Ação bônus: Desengajar, e soma o dado na CA até o seu próximo turno.'},
      {n:'Presença de Autoridade', nv:3, txt:'Soma o dado num teste de Atuação, Intimidação ou Persuasão.'},
      {n:'Prostrar', nv:3, txt:'Ao acertar: soma o dado no dano; alvo Grande ou menor resiste com Força ou fica Caído.'},
      {n:'Recuperar Energia', nv:3, txt:'Ação bônus: aliado a até 9 m ganha PV temporários iguais ao dado + metade do seu nível de Guerreiro.'}
    ]},
  arcano:{campo:'arcanos', classe:'bruxo', nome:'Arcano Místico', um:'magia do Arcano Místico', acao:'Escolher magias do Arcano Místico', curto:['magia do Arcano Místico', 'magias do Arcano Místico'], troca:'nivel',
    tipo:'magia', listas:['bruxo'], circs:n => [6,7,8,9].filter((x, i) => n >= 11 + 2*i), porCirc:true, livre:true, rec:circ => 'arcano'+circ,
    qtd:n => n>=17?4 : n>=15?3 : n>=13?2 : n>=11?1 : 0,
    dica:'Uma magia de Bruxo de cada círculo (6º no nível 11, 7º no 13, 8º no 15, 9º no 17). Conjura cada uma 1 vez por descanso longo, sem gastar espaço. Ao subir de nível, dá para trocar uma.'},
  golpes:{campo:'golpes', classe:'clerigo', nome:'Golpes Abençoados', um:'opção', acao:'Escolher Golpes Abençoados', curto:['opção de Golpes Abençoados', 'opções de Golpes Abençoados'], troca:'fixa', qtd:n => n>=7?1:0,
    dica:'Escolha uma; não muda depois.',
    ops:[
      {n:'Conjuração Potente', nv:7, txt:'Soma o modificador de Sabedoria no dano dos truques de Clérigo: o QG já soma ao conjurar. No nível 14, quando o truque causa dano, você ou alguém a até 18 m ganha PV temporários iguais ao dobro do modificador.'},
      {n:'Golpe Divino', nv:7, txt:'Uma vez em cada turno seu, ao acertar com arma: +1d8 necrótico ou radiante (2d8 no nível 14). O botão fica no quadro Ataques.'}
    ]},
  furiaelem:{campo:'furiaElemental', classe:'druida', nome:'Fúria Elemental', um:'opção', acao:'Escolher Fúria Elemental', curto:['opção de Fúria Elemental', 'opções de Fúria Elemental'], troca:'fixa', qtd:n => n>=7?1:0,
    dica:'Escolha uma; não muda depois.',
    ops:[
      {n:'Conjuração Potente', nv:7, txt:'Soma o modificador de Sabedoria no dano dos truques de Druida: o QG já soma ao conjurar. No nível 15, truques com alcance de 3 m ou mais passam a alcançar 90 m a mais.'},
      {n:'Golpe Primal', nv:7, txt:'Uma vez em cada turno seu, ao acertar com arma ou com a Forma Selvagem: +1d8 elétrico, de fogo, de frio ou trovejante (2d8 no nível 15). O botão fica no quadro Ataques.'}
    ]},
  presa:{campo:'presa', classe:'patrulheiro', sub:'Caçador', nv:3, nome:'Presa do Caçador', um:'opção', acao:'Escolher Presa do Caçador', curto:['opção de Presa do Caçador', 'opções de Presa do Caçador'], troca:'descanso', qtd:n => n>=3?1:0,
    dica:'Pode trocar em qualquer descanso, sem aprovação do mestre.',
    ops:[
      {n:'Matador de Colossos', nv:3, txt:'Uma vez por turno, ao acertar com arma uma criatura já ferida: +1d8 do tipo da arma. O botão fica no quadro Ataques.'},
      {n:'Destruidor de Hordas', nv:3, txt:'Uma vez em cada turno seu, ao atacar com arma: outro ataque com ela contra outra criatura a até 1,5 m do primeiro alvo, que você ainda não atacou no turno.'}
    ]},
  taticas:{campo:'taticas', classe:'patrulheiro', sub:'Caçador', nv:7, nome:'Táticas Defensivas', um:'opção', acao:'Escolher Táticas Defensivas', curto:['opção de Táticas Defensivas', 'opções de Táticas Defensivas'], troca:'descanso', qtd:n => n>=7?1:0,
    dica:'Pode trocar em qualquer descanso, sem aprovação do mestre.',
    ops:[
      {n:'Defesa Multiataque', nv:7, txt:'Quando uma criatura acerta você, ela tem desvantagem nos outros ataques contra você neste turno.'},
      {n:'Escapar da Horda', nv:7, txt:'Ataques de oportunidade contra você têm desvantagem. O aviso do mestre lembra disso.'}
    ]},
  afinidade:{campo:'afinidade', classe:'feiticeiro', sub:'Feitiçaria Dracônica', nv:6, nome:'Afinidade Elemental', um:'tipo de dano', acao:'Escolher Afinidade Elemental', curto:['tipo de dano da Afinidade Elemental', 'tipos de dano da Afinidade Elemental'], troca:'fixa', qtd:n => n>=6?1:0,
    dica:'Resistência ao tipo escolhido e o modificador de Carisma numa jogada de dano das magias desse tipo. O QG já conta as duas coisas.',
    ops:[{n:'Ácido', nv:6, txt:''}, {n:'Elétrico', nv:6, txt:''}, {n:'Fogo', nv:6, txt:''}, {n:'Frio', nv:6, txt:''}, {n:'Veneno', nv:6, txt:''}]},
  profbardo:{campo:'profBardo', classe:'bardo', sub:'Colégio do Conhecimento', nv:3, nome:'Proficiências Adicionais', um:'perícia', acao:'Escolher Proficiências Adicionais', curto:['perícia do Colégio do Conhecimento', 'perícias do Colégio do Conhecimento'], troca:'fixa',
    tipo:'pericia', qtd:n => n>=3?3:0, dica:'Três perícias à sua escolha. Elas entram na ficha com proficiência.'},
  descobertas:{campo:'descobertas', classe:'bardo', sub:'Colégio do Conhecimento', nv:6, nome:'Descobertas Mágicas', um:'magia', acao:'Escolher Descobertas Mágicas', curto:['magia das Descobertas Mágicas', 'magias das Descobertas Mágicas'], troca:'nivel',
    tipo:'magia', listas:['clerigo','druida','mago'], circs:n => Array.from({length:Math.min(9, Math.ceil(n/2)) + 1}, (_, i) => i), qtd:n => n>=6?2:0,
    dica:'Duas magias de Clérigo, Druida ou Mago (truque ou círculo que você já conjura). Ficam sempre preparadas e não contam no limite. Ao subir de nível, dá para trocar uma.'},
  sabio:{campo:'magiasEscola', classe:'mago', nv:3, subs:{Abjurador:'Abjuração', Adivinho:'Adivinhação', Evocador:'Evocação', Ilusionista:'Ilusão'}, nome:'Magias grátis da escola', um:'magia', acao:'Escolher magias grátis da escola',
    curto:['magia grátis da escola', 'magias grátis da escola'], troca:'fixa', tipo:'magia', listas:['mago'], grimorio:'grátis da escola', tetos:[2,2,3,4,5,6,7,8,9], circs:n => Array.from({length:Math.min(9, Math.ceil(n/2))}, (_, i) => i + 1),
    qtd:n => n>=3 ? 2 + Math.floor((Math.min(n, 17) - 3) / 2) : 0,
    dica:'Magias de Mago da sua escola que entram no grimório de graça: duas de até 2º círculo no nível 3 e mais uma sempre que você ganha um círculo novo. Entram sem preparar e contam no limite quando você prepara. Se você já tinha anotado alguma à mão, marque-a aqui: ela não entra duas vezes.'},
  dominio:{campo:'dominioMagias', classe:'mago', nome:'Domínio de Magias', um:'magia', acao:'Escolher Domínio de Magias', curto:['magia do Domínio de Magias', 'magias do Domínio de Magias'], troca:'descanso',
    tipo:'magia', grim:true, tempo:'Ação', circs:() => [1,2], porCirc:true, livre:true, qtd:n => n>=18?2:0,
    dica:'Uma magia de 1º e uma de 2º círculo do seu grimório, com tempo de conjuração de ação. Ficam sempre preparadas e saem sem gastar espaço, no círculo mais baixo. Pode trocar no descanso longo, sem aprovação do mestre.'},
  assinatura:{campo:'assinaturas', classe:'mago', nome:'Magias Assinatura', um:'magia', acao:'Escolher Magias Assinatura', curto:['Magia Assinatura', 'Magias Assinatura'], troca:'fixa',
    tipo:'magia', grim:true, circs:() => [3], livre:true, rec:(circ, i) => 'assin'+(i+1), qtd:n => n>=20?2:0,
    dica:'Duas magias de 3º círculo do seu grimório. Ficam sempre preparadas, e cada uma sai 1 vez sem gastar espaço até o próximo descanso curto ou longo.'},
  guerraper:{campo:'guerraPericia', classe:'guerreiro', sub:'Mestre de Batalha', nv:3, nome:'Estudante da Guerra', um:'perícia', acao:'Escolher perícia do Estudante da Guerra', curto:['perícia do Estudante da Guerra', 'perícias do Estudante da Guerra'], troca:'fixa',
    tipo:'pericia', lista:'guerreiro', qtd:n => n>=3?1:0, dica:'Uma perícia da lista do Guerreiro. O tipo de ferramenta de artesão você marca no quadro Ferramentas, na ficha.'},
  primalper:{campo:'primalPericia', classe:'barbaro', nome:'Conhecimento Primal', um:'perícia', acao:'Escolher perícia do Conhecimento Primal', curto:['perícia do Conhecimento Primal', 'perícias do Conhecimento Primal'], troca:'fixa',
    tipo:'pericia', lista:'barbaro', qtd:n => n>=3?1:0, dica:'Mais uma perícia da lista do Bárbaro.'},
  encanto:{campo:'encantoPericia', classe:'patrulheiro', sub:'Andarilho Feérico', nv:3, nome:'Encanto Sobrenatural', um:'perícia', acao:'Escolher perícia do Encanto Sobrenatural', curto:['perícia do Encanto Sobrenatural', 'perícias do Encanto Sobrenatural'], troca:'fixa',
    tipo:'pericia', lista:['atuacao','enganacao','persuasao'], qtd:n => n>=3?1:0, dica:'Uma entre Atuação, Enganação e Persuasão. O bônus de Sabedoria nos testes de Carisma o QG já soma.'},
  aspecto:{campo:'aspecto', classe:'barbaro', sub:'Caminho do Coração Selvagem', nv:6, nome:'Aspecto da Natureza Selvagem', um:'aspecto', acao:'Escolher Aspecto da Natureza Selvagem', curto:['Aspecto da Natureza Selvagem', 'Aspectos da Natureza Selvagem'], troca:'descanso', qtd:n => n>=6?1:0,
    dica:'Pode trocar no descanso longo, sem aprovação do mestre.',
    ops:[
      {n:'Coruja', nv:6, txt:'Visão no escuro de 18 m, ou 18 m a mais para quem já tem. Vale na iluminação do mapa.'},
      {n:'Pantera', nv:6, txt:'Deslocamento de escalada igual ao seu deslocamento.'},
      {n:'Salmão', nv:6, txt:'Deslocamento de natação igual ao seu deslocamento.'}
    ]},
  resinfernal:{campo:'resInfernal', classe:'bruxo', sub:'Patrono Corruptor', nv:10, nome:'Resiliência Infernal', um:'tipo de dano', acao:'Escolher Resiliência Infernal', curto:['tipo de dano da Resiliência Infernal', 'tipos de dano da Resiliência Infernal'], troca:'descanso', qtd:n => n>=10?1:0,
    dica:'Resistência ao tipo escolhido: o QG já conta. Pode trocar em qualquer descanso, sem aprovação do mestre.',
    ops:['Ácido','Concussão','Cortante','Elétrico','Fogo','Frio','Necrótico','Perfurante','Psíquico','Radiante','Trovejante','Veneno'].map(n => ({n, nv:10, txt:''}))}
};
/* perícias que a subclasse dá sem escolha (nível 3) */
window.MESA_PER_FIXA = {'Guerreiro da Misericórdia':['intuicao','medicina']};
window.MESA_ESCOLHAS_FORA = ['manobra', 'guerraper', 'encanto', 'aspecto'];
/* conjuradores que vêm da subclasse: lista de Mago, Inteligência, a partir do nível 3 (preparadas do nível 3 ao 20) */
window.MESA_CONJ_SUB = {'Cavaleiro Arcano':'guerreiro', 'Trapaceiro Arcano':'ladino'};
window.MESA_PREP_TERCO = [0,0,3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13];
/* sempre preparadas que não estão numa lista "Sempre preparadas: … (nível)" do dados-regras.js: [nível, característica, [magias]] */
window.MESA_SEMPRE = {
  classe:{
    bardo:[[20,'Palavras da Criação',['Palavra de Poder Curar','Palavra de Poder Matar']]],
    bruxo:[[9,'Contatar Patrono',['Contatar Outro Plano']]],
    druida:[[1,'Druídico',['Falar com Animais']]],
    paladino:[[2,'Golpe do Paladino',['Golpe Divino']],[5,'Corcel Fiel',['Convocar Corcel']]],
    patrulheiro:[[1,'Inimigo Favorito',['Marca do Caçador']]]
  },
  sub:{
    'Colégio do Glamour':[[3,'Magia Sedutora',['Enfeitiçar Pessoa','Imagem Espelhada']],[6,'Manto de Majestade',['Comando']]],
    'Círculo das Estrelas':[[3,'Mapa Estelar',['Orientação','Raio Guiador']]],
    'Guerreiro Psíquico':[[18,'Mestre Telecinético',['Telecinese']]],
    'Guerreiro da Sombra':[[3,'Artes da Sombra',['Ilusão Menor']]],
    'Guerreiro dos Elementos':[[3,'Manipular Elementos',['Elementalismo']]],
    'Trapaceiro Arcano':[[3,'Conjuração do Trapaceiro Arcano',['Mão Mágica']]],
    'Patrono Grande Antigo':[[10,'Bruxaria Mística',['Bruxaria']]],
    'Abjurador':[[10,'Rompedor de Magias',['Contramágica','Dissipar Magia']]],
    'Ilusionista':[[6,'Criaturas Fantasmagóricas',['Convocar Fera','Convocar Feérico']]]
  }
};
/* Círculo da Terra: o terreno, escolhido a cada descanso longo, define as magias sempre preparadas (nível → magias) */
window.MESA_TERRENOS = {
  arido:{nome:'Árido', magias:{3:['Nublar','Mãos Flamejantes','Raio de Fogo'], 5:['Bola de Fogo'], 7:['Praga'], 9:['Muralha de Pedra']}},
  polar:{nome:'Polar', magias:{3:['Nuvem de Névoa','Imobilizar Pessoa','Raio de Gelo'], 5:['Tempestade de Granizo'], 7:['Tempestade de Gelo'], 9:['Cone de Frio']}},
  temperado:{nome:'Temperado', magias:{3:['Passo Nebuloso','Toque Chocante','Sono'], 5:['Relâmpago'], 7:['Liberdade de Movimento'], 9:['Caminhar em Árvores']}},
  tropical:{nome:'Tropical', magias:{3:['Respingo Ácido','Raio Nauseante','Teia'], 5:['Nuvem Fétida'], 7:['Metamorfose'], 9:['Praga de Insetos']}}
};
