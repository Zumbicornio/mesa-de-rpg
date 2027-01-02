/* ================= GERADOR DE MASMORRAS (aba Masmorras): window.MESA_MAS(M) devolve o MAS
   Arquivo separado do mesa.html (carregado por <script src> antes do script principal). O código foi movido sem
   mudanças: a função é chamada no mesmo ponto onde antes rodava o bloco, então os nomes do script principal
   (S, derive, MESA_API...) já existem quando ela roda. ================= */
window.MESA_MAS = function(M){
'use strict';
/* ================= utilidades ================= */
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const fmt = n => Number(n).toLocaleString('pt-BR');
function hashStr(str){ let a=1779033703^str.length; for(let i=0;i<str.length;i++){ a=Math.imul(a^str.charCodeAt(i),3432918353); a=a<<13|a>>>19; } a=Math.imul(a^a>>>16,2246822507); a=Math.imul(a^a>>>13,3266489909); return (a^=a>>>16)>>>0; }
function makeRng(seed){
  let s = hashStr(String(seed));
  const f = () => { s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  const R = {
    f, int:(a,b)=>a+Math.floor(f()*(b-a+1)), pick:arr=>arr[Math.floor(f()*arr.length)], chance:p=>f()<p,
    roll:(n,d)=>{ let t=0; for(let i=0;i<n;i++) t+=1+Math.floor(f()*d); return t; },
    shuffle:arr=>{ const a=[...arr]; for(let i=a.length-1;i>0;i--){ const j=Math.floor(f()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; },
    weighted:obj=>{ let tot=0; for(const k in obj) tot+=obj[k]; let x=f()*tot; for(const k in obj){ x-=obj[k]; if(x<0) return k; } return Object.keys(obj)[0]; }
  };
  return R;
}
const SEED_WORDS=['lua','osso','ferro','cinza','corvo','brasa','nevoa','pedra','sal','espinho','raiz','prata','sombra','vela','cripta','dente'];
const randSeed = () => SEED_WORDS[Math.floor(Math.random()*SEED_WORDS.length)]+'-'+(1000+Math.floor(Math.random()*9000));
const newId = () => 'm'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);

/* ================= regras: orçamento de XP (regras de 2024) ================= */
/* XP por personagem: [Baixa, Moderada, Alta] */
const BUD = {1:[50,75,100],2:[100,150,200],3:[150,225,400],4:[250,375,500],5:[500,750,1100],6:[600,1000,1400],7:[750,1300,1700],8:[1000,1700,2100],9:[1300,2000,2600],10:[1600,2300,3100],11:[1900,2900,4100],12:[2200,3700,4700],13:[2600,4200,5400],14:[2900,4900,6200],15:[3300,5400,7800],16:[3800,6100,9800],17:[4500,7200,11700],18:[5000,8700,14200],19:[5500,10700,17200],20:[6400,13200,22000]};
const DIFS = ['Baixa','Moderada','Alta'];
const CRXP = {'0':10,'1/8':25,'1/4':50,'1/2':100,'1':200,'2':450,'3':700,'4':1100,'5':1800,'6':2300,'7':2900,'8':3900,'9':5000,'10':5900,'11':7200,'12':8400,'13':10000,'14':11500,'15':13000,'16':15000,'17':18000,'18':20000,'19':22000,'20':25000,'21':33000,'22':41000,'23':50000,'24':62000,'25':75000,'26':90000,'27':105000,'28':120000,'29':135000,'30':155000};
const tierOf = l => l<=4?1:l<=10?2:l<=16?3:4;
const TDC = {det:[12,14,16,18], sv:[13,15,17,19]};
/* dano das armadilhas por nível (1 a 20), crescendo aos poucos: forte chega a 4d10 no 5, 10d10 no 13 e 18d10 no 20
   (faixas das regras de 2024); leve é cerca de metade */
const DANO_ARM = {forte:[2,2,3,3,4,4,5,5,6,7,8,9,10,11,12,13,15,16,17,18], leve:[1,1,2,2,2,2,3,3,3,4,4,5,5,6,6,7,8,9,9,10]};
const danoArm = (nivel, tipo) => DANO_ARM[tipo][Math.max(1, Math.min(20, +nivel||1))-1]+'d10';

/* Monstros (nome, nome em inglês, ND, temas). Temas: c cripta, v caverna, f fortaleza, t templo, e esgoto, g covil, a arcana */
const MON = [
['Rato Gigante','Giant Rat','1/8','ve'],['Kobold Guerreiro','Kobold Warrior','1/8','vg'],['Bandido','Bandit','1/8','fe'],['Cultista','Cultist','1/8','t'],['Guarda','Guard','1/8','f'],
['Enxame de Ratos','Swarm of Rats','1/4','ec'],['Morcego Gigante','Giant Bat','1/4','vc'],['Esqueleto','Skeleton','1/4','cfa'],['Zumbi','Zombie','1/4','ce'],['Goblin Guerreiro','Goblin Warrior','1/4','gv'],
['Lobo','Wolf','1/4','g'],['Grimlock','Grimlock','1/4','v'],['Fungo Violeta','Violet Fungus','1/4','ve'],['Espada Voadora','Flying Sword','1/4','a'],['Dretch','Dretch','1/4','t'],['Acólito','Priest Acolyte','1/4','t'],
['Sombra','Shadow','1/2','ct'],['Hobgoblin Guerreiro','Hobgoblin Warrior','1/2','gf'],['Gnoll Guerreiro','Gnoll Warrior','1/2','gv'],['Worg','Worg','1/2','g'],['Lodo Cinzento','Gray Ooze','1/2','ve'],
['Crocodilo','Crocodile','1/2','e'],['Brutamontes','Tough','1/2','fe'],['Batedor','Scout','1/2','f'],['Cocatriz','Cockatrice','1/2','v'],
['Armadura Animada','Animated Armor','1','acf'],['Carniçal','Ghoul','1','ce'],['Aranha Gigante','Giant Spider','1','vc'],['Bugbear Guerreiro','Bugbear Warrior','1','g'],['Goblin Chefe','Goblin Boss','1','g'],
['Diabrete','Imp','1','ta'],['Quasit','Quasit','1','t'],['Espectro','Specter','1','c'],['Espião','Spy','1','fe'],
['Lívido','Ghast','2','ce'],['Cubo Gelatinoso','Gelatinous Cube','2','vea'],['Gosma Ocre','Ochre Jelly','2','ve'],['Mímico','Mimic','2','av'],['Ogro','Ogre','2','vgf'],['Zumbi Ogro','Ogre Zombie','2','c'],
['Esqueleto de Minotauro','Minotaur Skeleton','2','c'],['Gárgula','Gargoyle','2','taf'],['Ettercap','Ettercap','2','v'],['Grick','Grick','2','v'],['Ankheg','Ankheg','2','v'],['Tapete Sufocante','Rug of Smothering','2','a'],
['Capitão Bandido','Bandit Captain','2','fe'],['Cultista Fanático','Cultist Fanatic','2','t'],['Sacerdote','Priest','2','t'],['Homem-Rato','Wererat','2','e'],
['Wight','Wight','3','cf'],['Múmia','Mummy','3','ct'],['Basilisco','Basilisk','3','v'],['Cão Infernal','Hell Hound','3','t'],['Diabo Barbado','Bearded Devil','3','t'],['Capitão Hobgoblin','Hobgoblin Captain','3','gf'],
['Bugbear Espreitador','Bugbear Stalker','3','g'],['Cavaleiro','Knight','3','f'],['Guerreiro Veterano','Warrior Veteran','3','f'],['Mantícora','Manticore','3','gv'],['Urso-Coruja','Owlbear','3','gv'],
['Fantasma','Ghost','4','ca'],['Banshee','Banshee','4','c'],['Pudim Negro','Black Pudding','4','ve'],
['Otyugh','Otyugh','5','ev'],['Troll','Troll','5','vg'],['Aparição','Wraith','5','c'],['Cria Vampírica','Vampire Spawn','5','ce'],['Golem de Carne','Flesh Golem','5','a'],['Elemental da Terra','Earth Elemental','5','av'],
['Crocodilo Gigante','Giant Crocodile','5','e'],['Gigante da Colina','Hill Giant','5','gf'],['Gladiador','Gladiator','5','f'],['Umber Hulk','Umber Hulk','5','v'],['Roper','Roper','5','v'],
['Mago','Mage','6','at'],['Medusa','Medusa','6','t'],['Vrock','Vrock','6','t'],['Quimera','Chimera','6','g'],['Serpe','Wyvern','6','gv'],
['Escudo Guardião','Shield Guardian','7','a'],['Dragão Negro Jovem','Young Black Dragon','7','ve'],['Gigante de Pedra','Stone Giant','7','gv'],
['Assassino','Assassin','8','fe'],['Hezrou','Hezrou','8','t'],['Diabo das Correntes','Chain Devil','8','tc'],['Hidra','Hydra','8','ev'],['Gigante do Gelo','Frost Giant','8','g'],
['Golem de Barro','Clay Golem','9','a'],['Diabo Ósseo','Bone Devil','9','tc'],['Gigante de Fogo','Fire Giant','9','fg'],['Glabrezu','Glabrezu','9','t'],
['Golem de Pedra','Stone Golem','10','ac'],['Dragão Vermelho Jovem','Young Red Dragon','10','vf'],['Aboleth','Aboleth','10','e'],
['Behir','Behir','11','v'],['Diabo Chifrudo','Horned Devil','11','t'],['Arquimago','Archmage','12','a'],
['Vampiro','Vampire','13','c'],['Nalfeshnee','Nalfeshnee','13','t'],['Dragão Negro Adulto','Adult Black Dragon','14','ve'],
['Múmia Senhora','Mummy Lord','15','c'],['Verme Púrpura','Purple Worm','15','v'],['Golem de Ferro','Iron Golem','16','a'],['Marilith','Marilith','16','t'],
['Dragão Vermelho Adulto','Adult Red Dragon','17','vfg'],['Balor','Balor','19','t'],['Pit Fiend','Pit Fiend','20','t'],['Lich','Lich','21','ca'],['Dragão Negro Ancião','Ancient Black Dragon','21','ve'],
/* criaturas fora do SRD 5.2.1 (regras de 2024; saem antes do app). Etiqueta 'x' = só ao ar livre: não entra nos sorteios de masmorra. */
['Rato','Rat','0','e'],['Morcego','Bat','0','v'],['Gato','Cat','0','x'],['Sapo','Frog','0','e'],['Lagarto','Lizard','0','v'],['Aranha','Spider','0','v'],['Escorpião','Scorpion','0','v'],['Corvo','Raven','0','x'],['Coruja','Owl','0','x'],
['Falcão','Hawk','0','x'],['Águia','Eagle','0','x'],['Hiena','Hyena','0','x'],['Chacal','Jackal','0','x'],['Babuíno','Baboon','0','x'],['Texugo','Badger','0','x'],['Bode','Goat','0','x'],['Abutre','Vulture','0','x'],['Doninha','Weasel','0','x'],
['Caranguejo','Crab','0','e'],['Polvo','Octopus','0','e'],['Piranha','Piranha','0','e'],['Arbusto Desperto','Awakened Shrub','0','x'],['Lêmure','Lemure','0','t'],['Homúnculo','Homunculus','0','a'],
['Fungo Guinchador','Shrieker Fungus','0','v'],['Broto Miconídeo','Myconid Sprout','0','v'],['Besouro de Fogo Gigante','Giant Fire Beetle','0','v'],['Rato Craniano','Cranium Rat','1/8','e'],['Plebeu','Commoner','0','f'],
['Falcão Sangrento','Blood Hawk','1/8','x'],['Camelo','Camel','1/8','x'],['Mula','Mule','1/8','x'],['Pônei','Pony','1/8','x'],['Mastim','Mastiff','1/8','x'],['Cobra Venenosa','Venomous Snake','1/8','ve'],['Caranguejo Gigante','Giant Crab','1/8','e'],
['Doninha Gigante','Giant Weasel','1/8','x'],['Estirge','Stirge','1/8','vc'],['Flumph','Flumph','1/8','v'],['Manes','Manes','1/8','t'],['Goblin Lacaio','Goblin Minion','1/8','g'],['Guerreiro de Infantaria','Warrior Infantry','1/8','f'],['Nobre','Noble','1/8','f'],
['Tritão Escaramuçador','Merfolk Skirmisher','1/8','e'],['Girino de Slaad','Slaad Tadpole','1/8','a'],['Monodrone','Monodrone','1/8','a'],['Arbusto de Galhos','Twig Blight','1/8','x'],
['Cavalo de Montaria','Riding Horse','1/4','x'],['Cavalo de Tração','Draft Horse','1/4','x'],['Javali','Boar','1/4','x'],['Alce','Elk','1/4','x'],['Pantera','Panther','1/4','x'],['Bico-de-Machado','Axe Beak','1/4','x'],['Cão Intermitente','Blink Dog','1/4','x'],
['Cobra Constritora','Constrictor Snake','1/4','e'],['Texugo Gigante','Giant Badger','1/4','g'],['Centopeia Gigante','Giant Centipede','1/4','v'],['Sapo Gigante','Giant Frog','1/4','e'],['Lagarto Gigante','Giant Lizard','1/4','v'],['Coruja Gigante','Giant Owl','1/4','x'],
['Cobra Venenosa Gigante','Giant Venomous Snake','1/4','ve'],['Aranha-Lobo Gigante','Giant Wolf Spider','1/4','v'],['Pteranodonte','Pteranodon','1/4','x'],['Enxame de Morcegos','Swarm of Bats','1/4','vc'],['Enxame de Corvos','Swarm of Ravens','1/4','x'],
['Arbusto de Agulhas','Needle Blight','1/4','x'],['Pixie','Pixie','1/4','x'],['Sprite','Sprite','1/4','x'],['Pseudodragão','Pseudodragon','1/4','a'],['Kobold Inventor','Kobold Inventor','1/4','v'],['Kuo-toa','Kuo-toa','1/4','e'],['Troglodita','Troglodyte','1/4','v'],
['Guerreiro Bullywug','Bullywug Warrior','1/4','e'],['Escaramuçador Aarakocra','Aarakocra Skirmisher','1/4','x'],['Duodrone','Duodrone','1/4','a'],['Mefite da Lama','Mud Mephit','1/4','e'],['Mefite da Fumaça','Smoke Mephit','1/4','a'],['Mefite do Vapor','Steam Mephit','1/4','a'],
['Macaco','Ape','1/2','x'],['Urso Negro','Black Bear','1/2','x'],['Cavalo de Guerra','Warhorse','1/2','x'],['Bode Gigante','Giant Goat','1/2','x'],['Vespa Gigante','Giant Wasp','1/2','x'],['Cavalo-Marinho Gigante','Giant Seahorse','1/2','e'],['Tubarão de Recife','Reef Shark','1/2','e'],
['Enxame de Insetos','Swarm of Insects','1/2','ec'],['Arbusto de Vinhas','Vine Blight','1/2','x'],['Sátiro','Satyr','1/2','x'],['Homem-Chacal','Jackalwere','1/2','x'],['Manto Escuro','Darkmantle','1/2','v'],['Perfurador','Piercer','1/2','v'],
['Monstro da Ferrugem','Rust Monster','1/2','v'],['Esporo Gasoso','Gas Spore Fungus','1/2','v'],['Miconídeo Adulto','Myconid Adult','1/2','v'],['Magmin','Magmin','1/2','a'],['Mefite da Poeira','Dust Mephit','1/2','ac'],['Mefite do Gelo','Ice Mephit','1/2','a'],
['Mefite do Magma','Magma Mephit','1/2','a'],['Tridrone','Tridrone','1/2','a'],['Homem-Lagarto','Lizardfolk','1/2','e'],['Guerreiro Sahuagin','Sahuagin Warrior','1/2','e'],['Esqueleto de Cavalo de Guerra','Warhorse Skeleton','1/2','c'],
['Urso Pardo','Brown Bear','1','g'],['Leão','Lion','1','x'],['Tigre','Tiger','1','x'],['Lobo Atroz','Dire Wolf','1','g'],['Hiena Gigante','Giant Hyena','1','g'],['Águia Gigante','Giant Eagle','1','x'],['Abutre Gigante','Giant Vulture','1','x'],
['Polvo Gigante','Giant Octopus','1','e'],['Sapo-Boi Gigante','Giant Toad','1','e'],['Cão da Morte','Death Dog','1','g'],['Harpia','Harpy','1','x'],['Hipogrifo','Hippogriff','1','x'],['Dríade','Dryad','1','x'],['Kobold Escudo-Dracônico','Kobold Dragonshield','1','v'],
['Kobold Feiticeiro de Escamas','Kobold Scale Sorcerer','1','v'],['Chicote Kuo-toa','Kuo-toa Whip','1','e'],['Quadrone','Quadrone','1','a'],['Cobra de Fogo','Salamander Fire Snake','1','a'],['Esfinge da Maravilha','Sphinx of Wonder','1','t'],['Enxame de Piranhas','Swarm of Piranhas','1','e'],
['Filhote de Dragão de Latão','Brass Dragon Wyrmling','1','x'],['Filhote de Dragão de Cobre','Copper Dragon Wyrmling','1','x'],
['Alossauro','Allosaurus','2','x'],['Plesiossauro','Plesiosaurus','2','e'],['Urso Polar','Polar Bear','2','x'],['Javali Gigante','Giant Boar','2','x'],['Alce Gigante','Giant Elk','2','x'],['Cobra Constritora Gigante','Giant Constrictor Snake','2','ev'],
['Tubarão Caçador','Hunter Shark','2','e'],['Rinoceronte','Rhinoceros','2','x'],['Tigre-Dentes-de-Sabre','Saber-Toothed Tiger','2','x'],['Enxame de Cobras Venenosas','Swarm of Venomous Snakes','2','e'],['Árvore Desperta','Awakened Tree','2','x'],
['Grifo','Griffon','2','x'],['Pégaso','Pegasus','2','x'],['Peryton','Peryton','2','x'],['Centauro Combatente','Centaur Trooper','2','x'],['Rastejador Carniceiro','Carrion Crawler','2','vc'],['Bocarra Balbuciante','Gibbering Mouther','2','v'],
['Devorador de Intelecto','Intellect Devourer','2','v'],['Nothic','Nothic','2','a'],['Quaggoth','Quaggoth','2','v'],['Miconídeo Soberano','Myconid Sovereign','2','v'],['Fogo-Fátuo',"Will-o'-Wisp",'2','c'],['Diabo Espinhoso','Spined Devil','2','t'],
['Bruxa do Mar','Sea Hag','2','e'],['Merrow','Merrow','2','e'],['Sacerdote Sahuagin','Sahuagin Priest','2','e'],['Sentinela Azer','Azer Sentinel','2','f'],['Monge Githzerai','Githzerai Monk','2','a'],['Pentadrone','Pentadrone','2','a'],
['Berserker','Berserker','2','fg'],['Druida','Druid','2','x'],['Aprendiz de Mago','Mage Apprentice','2','a'],['Senhor da Matilha Gnoll','Gnoll Pack Lord','2','g'],
['Filhote de Dragão Negro','Black Dragon Wyrmling','2','ve'],['Filhote de Dragão Verde','Green Dragon Wyrmling','2','vg'],['Filhote de Dragão Branco','White Dragon Wyrmling','2','vg'],['Filhote de Dragão de Bronze','Bronze Dragon Wyrmling','2','e'],['Filhote de Dragão de Prata','Silver Dragon Wyrmling','2','x'],
['Anquilossauro','Ankylosaurus','3','x'],['Escorpião Gigante','Giant Scorpion','3','v'],['Orca','Killer Whale','3','e'],['Lobisomem','Werewolf','3','x'],['Lobo Invernal','Winter Wolf','3','g'],['Yeti','Yeti','3','g'],['Besta Deslocadora','Displacer Beast','3','g'],
['Aranha de Fase','Phase Spider','3','va'],['Horror Gancho','Hook Horror','3','v'],['Espectador','Spectator','3','a'],['Doppelganger','Doppelganger','3','f'],['Pesadelo','Nightmare','3','t'],['Bruxa Verde','Green Hag','3','x'],['Estranho da Água','Water Weird','3','ae'],
['Minotauro de Baphomet','Minotaur of Baphomet','3','g'],['Guerreiro Githyanki','Githyanki Warrior','3','a'],['Malison Yuan-ti','Yuan-ti Malison','3','t'],['Filhote de Dragão Azul','Blue Dragon Wyrmling','3','vg'],['Filhote de Dragão de Ouro','Gold Dragon Wyrmling','3','x'],
['Elefante','Elephant','4','x'],['Javali-Lobisomem','Wereboar','4','x'],['Tigre-Lobisomem','Weretiger','4','x'],['Ettin','Ettin','4','g'],['Chuul','Chuul','4','e'],['Couatl','Couatl','4','t'],['Lâmia','Lamia','4','t'],['Súcubo','Succubus','4','t'],['Íncubo','Incubus','4','t'],
['Demônio das Sombras','Shadow Demon','4','tc'],['Caveira Flamejante','Flameskull','4','ca'],['Naga Óssea','Bone Naga','4','c'],['Horror de Elmo','Helmed Horror','4','af'],['Capitão da Guarda','Guard Captain','4','f'],['Aeromante Aarakocra','Aarakocra Aeromancer','4','x'],
['Presa de Yeenoghu','Gnoll Fang of Yeenoghu','4','g'],['Filhote de Dragão Vermelho','Red Dragon Wyrmling','4','vg'],
['Triceratops','Triceratops','5','x'],['Tubarão Gigante','Giant Shark','5','e'],['Urso-Lobisomem','Werebear','5','x'],['Unicórnio','Unicorn','5','x'],['Elemental do Ar','Air Elemental','5','a'],['Elemental do Fogo','Fire Elemental','5','af'],['Elemental da Água','Water Elemental','5','ae'],
['Salamandra','Salamander','5','a'],['Xorn','Xorn','5','v'],['Bulette','Bulette','5','v'],['Górgona','Gorgon','5','g'],['Remorhaz Jovem','Young Remorhaz','5','v'],['Monte Rastejante','Shambling Mound','5','e'],['Enxame de Ratos Cranianos','Swarm of Cranium Rats','5','e'],
['Zumbi Observador','Beholder Zombie','5','c'],['Revenant','Revenant','5','c'],['Meio-Dragão','Half-Dragon','5','g'],['Bruxa da Noite','Night Hag','5','t'],['Cambion','Cambion','5','t'],['Diabo Farpado','Barbed Devil','5','t'],['Barlgura','Barlgura','5','t'],
['Mezzoloth','Mezzoloth','5','t'],['Slaad Vermelho','Red Slaad','5','a'],['Barão Sahuagin','Sahuagin Baron','5','e'],
['Mamute','Mammoth','6','x'],['Drider','Drider','6','v'],['Galeb Duhr','Galeb Duhr','6','v'],['Perseguidor Invisível','Invisible Stalker','6','a'],['Chasme','Chasme','6','t'],['Ciclope Sentinela','Cyclops Sentry','6','g'],['Piromante Azer','Azer Pyromancer','6','f'],
['Arquissacerdote Kuo-toa','Kuo-toa Archpriest','6','e'],['Zerth Githzerai','Githzerai Zerth','6','a'],['Dragão Branco Jovem','Young White Dragon','6','vg'],['Dragão de Latão Jovem','Young Brass Dragon','6','x'],
['Macaco Gigante','Giant Ape','7','x'],['Devorador de Mentes','Mind Flayer','7','v'],['Oni','Oni','7','g'],['Slaad Azul','Blue Slaad','7','a'],['Abominação Yuan-ti','Yuan-ti Abomination','7','t'],['Dragão de Cobre Jovem','Young Copper Dragon','7','x'],
['Tiranossauro Rex','Tyrannosaurus Rex','8','x'],['Manto Sombrio','Cloaker','8','v'],['Fomoriano','Fomorian','8','v'],['Naga Espiritual','Spirit Naga','8','t'],['Slaad Verde','Green Slaad','8','a'],['Cavaleiro Githyanki','Githyanki Knight','8','a'],
['Cavaleiro Sombrio','Blackguard','8','f'],['Dragão Verde Jovem','Young Green Dragon','8','vg'],['Dragão de Bronze Jovem','Young Bronze Dragon','8','e'],
['Yeti Abominável','Abominable Yeti','9','g'],['Treant','Treant','9','x'],['Gigante das Nuvens','Cloud Giant','9','g'],['Nycaloth','Nycaloth','9','t'],['Slaad Cinzento','Gray Slaad','9','a'],['Campeão','Champion','9','f'],
['Dragão Azul Jovem','Young Blue Dragon','9','vg'],['Dragão de Prata Jovem','Young Silver Dragon','9','x'],
['Naga Guardiã','Guardian Naga','10','t'],['Deva','Deva','10','t'],['Slaad da Morte','Death Slaad','10','a'],['Dragão de Ouro Jovem','Young Gold Dragon','10','x'],
['Remorhaz','Remorhaz','11','v'],['Roca','Roc','11','x'],['Esfinge do Saber','Sphinx of Lore','11','t'],['Djinni','Djinni','11','a'],['Efreeti','Efreeti','11','af'],['Dao','Dao','11','av'],['Marid','Marid','11','ae'],
['Arcanaloth','Arcanaloth','12','ta'],['Erínia','Erinyes','12','t'],['Arquissacerdote','Archpriest','12','t'],
['Observador','Beholder','13','v'],['Rakshasa','Rakshasa','13','t'],['Gigante da Tempestade','Storm Giant','13','g'],['Ultroloth','Ultroloth','13','t'],['Dragão Branco Adulto','Adult White Dragon','13','vg'],['Dragão de Latão Adulto','Adult Brass Dragon','13','x'],
['Tirano da Morte','Death Tyrant','14','c'],['Diabo do Gelo','Ice Devil','14','t'],['Dragão de Cobre Adulto','Adult Copper Dragon','14','x'],
['Dragão Verde Adulto','Adult Green Dragon','15','vg'],['Dragão de Bronze Adulto','Adult Bronze Dragon','15','e'],
['Planetar','Planetar','16','t'],['Dragão Azul Adulto','Adult Blue Dragon','16','vg'],['Dragão de Prata Adulto','Adult Silver Dragon','16','x'],
['Cavaleiro da Morte','Death Knight','17','cf'],['Tartaruga-Dragão','Dragon Turtle','17','e'],['Goristro','Goristro','17','t'],['Esfinge do Valor','Sphinx of Valor','17','t'],['Dragão de Ouro Adulto','Adult Gold Dragon','17','x'],
['Demilich','Demilich','18','c'],['Dragão Branco Ancião','Ancient White Dragon','20','vg'],['Dragão de Latão Ancião','Ancient Brass Dragon','20','x'],['Solar','Solar','21','t'],['Dragão de Cobre Ancião','Ancient Copper Dragon','21','x'],
['Dragão Verde Ancião','Ancient Green Dragon','22','vg'],['Dragão de Bronze Ancião','Ancient Bronze Dragon','22','e'],['Dragão Azul Ancião','Ancient Blue Dragon','23','vg'],['Dragão de Prata Ancião','Ancient Silver Dragon','23','x'],
['Enxame de Mãos Rastejantes','Swarm of Crawling Claws','3','c'],['Pirata','Pirate','1','fe'],['Capitão Pirata','Pirate Captain','6','fe'],['Chefe dos Brutamontes','Tough Boss','4','fe'],['Membro de Troll','Troll Limb','1/2','v'],['Familiar Vampírico','Vampire Familiar','3','c'],
['Arquelon','Archelon','4','e'],['Cervo','Deer','0','x'],['Cobra Voadora','Flying Snake','1/8','x'],['Hipopótamo','Hippopotamus','4','x'],['Cavalo-Marinho','Seahorse','0','e'],
['Kraken','Kraken','23','e'],['Empiriano','Empyrean','23','t'],['Dragão Vermelho Ancião','Ancient Red Dragon','24','vfg'],['Dragão de Ouro Ancião','Ancient Gold Dragon','24','x'],['Tarrasque','Tarrasque','30','x']
].map(([pt,en,cr,tags]) => ({pt,en,cr,xp:CRXP[cr],tags}));
const MON_BY_EN = Object.fromEntries(MON.map(m=>[m.en,m]));
const MON_BY_PT = Object.fromEntries(MON.map(m=>[m.pt,m]));
/* monstros sem ficha (fora do SRD, sem ficha própria, não homebrew) de ND 10 ou menos: ficam fora dos sorteios; o nome continua com link */
const semFicha = m => !m.hb && !SRD[m.en] && !STATS[m.en];
const foraSorteio = m => semFicha(m) && m.xp <= CRXP['10'];

/* ================= fichas resumidas dos monstros =================
   Resumo baseado no SRD (valores do SRD 5.1, com ajustes do 5.2 onde conhecidos). O mestre pode substituir o texto.
   S(en, CA, PV, deslocamento, "FOR DES CON INT SAB CAR", "Linha 1|Linha 2|...") — cada linha começa com "Nome." */
const STATS = {};
function S_(en, ca, pv, desl, atr, txt){ STATS[en] = {ca, pv, desl, atr:atr.split(' ').map(Number), linhas:txt.split('|')}; }
(window.MESA_STATS || []).forEach(a => S_(...a)); /* arquivo dados-regras.js */
/* SRD-INICIO: fichas oficiais do System Reference Document 5.2.1 (CC-BY-4.0), geradas a partir do PDF. Não editar à mão. */
const SRD = window.MESA_SRD || {}; /* fichas oficiais do SRD 5.2.1: arquivo dados-srd.js */
/* SRD-FIM */
const monSlug = en => String(en).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const mod = v => { const m = Math.floor((v-10)/2); return (m>=0?'+':'−')+Math.abs(m); };
/* troca nomes de monstros conhecidos dentro de um texto por links (nomes mais longos primeiro) */
let MON_RE; /* refeito quando chegam monstros homebrew */
function remontarMonRe(){ MON_RE = new RegExp('('+MON.map(m=>m.pt).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','g'); }
remontarMonRe();
const linkMon = txt => h(txt).replace(MON_RE, n => MON_BY_PT[n] ? `<button class="rl" data-act="mon" data-en="${h(MON_BY_PT[n].en)}">${n}</button>` : n);

/* ================= temas ================= */
const TEMAS = {
 cripta:{nome:'Cripta', tag:'c', predio:{lado:6, min:3, anexos:[0,2], atalhos:.12, corredores:.6},
  titulos:['A Cripta de {n}','As Catacumbas de {n}','O Mausoléu de {n}'],
  titulo:'pessoa', viloes:['Valdren, o Esquecido','Lady Isembra Corvalto','Orsik Mão-de-Ferro','o Abade Morcant','a Rainha Cinzenta','Theodric Velanor'],
  lugares:['o Vale dos Corvos','o Morro das Lápides','a Colina Cinzenta','Pedravelha','o Bosque dos Salgueiros'], apelidos:['a Coisa Pálida','o Devorador de Ossos','a Fome da Tumba','o Guardião Sem Rosto'],
  ganchos:{pessoa:['Os mortos do vilarejo vizinho começaram a sair das covas. Quem sobreviveu fala de {V}, {b}, que despertou na cripta.','Um nobre paga 500 PO para recuperar o anel de sinete enterrado com {V}, mas os coveiros juram que {V} voltou: agora é {b}.','Um sacerdote precisa reconsagrar o lugar antes da próxima lua nova, quando {V}, {b}, deve recuperar todo o seu poder.'],
   fera:['Saqueadores entraram na cripta de {L} há três dias e só um voltou, falando de {b} que ele chama de {Vs}.','Os coveiros de {L} abandonaram o cemitério: algo que eles chamam de {Vs} saiu das catacumbas. Pelas marcas, é {b}.','Um nobre paga 500 PO pelo anel de sinete da família, perdido na cripta de {L}, onde hoje vive {b} que os moradores chamam de {Vs}.']},
  salas:['Ossuário','Câmara de sarcófagos','Capela profanada','Galeria de nichos funerários','Sala de embalsamamento','Cripta familiar','Salão das efígies','Câmara das urnas','Sala do guardião de pedra','Galeria dos lamentos'],
  chefe:['Câmara funerária de {n}','Sepulcro de {n}','Trono de ossos de {n}'],
  entrada:['Uma escadaria de pedra desce sob um portão de ferro enferrujado. Inscrições funerárias cobrem o arco.','Uma laje tombada revela degraus cobertos de musgo que descem para o frio.','A porta de bronze do mausoléu está entreaberta; marcas de unhas riscam o lado de dentro.'],
  detalhes:['Ossos empilhados em padrões geométricos formam as paredes.','Velas pretas derretidas cobrem um pequeno altar.','Uma tampa de sarcófago está partida no chão.','Teias grossas pendem do teto abobadado.','Afrescos desbotados mostram uma procissão fúnebre.','Uma camada de pó cinzento cobre o chão, marcada só por pegadas pequenas.','Nichos nas paredes guardam crânios com moedas sobre os olhos.','Uma estátua de anjo sem cabeça segura uma tocha apagada.','Correntes enferrujadas pendem de argolas na parede.','Um fosso raso no centro está cheio de cinzas antigas.'],
  sentidos:['Cheiro de terra úmida e incenso velho.','Um gotejar constante ecoa em algum lugar.','O ar é tão frio que a respiração vira névoa.','Silêncio absoluto; os passos parecem altos demais.','Um sussurro baixo some quando alguém presta atenção.','Cheiro adocicado de carne em decomposição.']},
 caverna:{nome:'Cavernas', tag:'v',
  titulos:['As Cavernas de {n}','O Abismo de {n}','As Grutas de {n}'],
  titulo:'lugar', viloes:['Kragmor','Vel’Thuun','a Mãe das Aranhas','Olho Cego','Sskarith, o Paciente','a Bruxa das Profundezas'],
  lugares:['a Garganta Funda','a Pedra-que-Chora','o Poço Negro','as Fendas de Durn','o Monte Rachado'], apelidos:['a Fome do Escuro','o Velho Garra','a Coisa que Rasteja','o Terror das Galerias'],
  ganchos:{pessoa:['Mineiros romperam uma parede em {L} e acharam cavernas antigas. Três deles sumiram, e o único que voltou fala de {V}, {b}.','Um cristal raro, essencial para um alquimista, só cresce no coração de {L}, onde {V}, {b}, fez seu covil.','Um mapa antigo marca um tesouro anão perdido em {L}. Um velho guia avisa que {V}, {b}, chegou lá primeiro.'],
   fera:['Gado está desaparecendo e as trilhas de sangue levam até {L}. Os pastores chamam a criatura de {Vs}; pelas pegadas, é {b}.','Mineiros romperam uma parede em {L} e libertaram {b}, que eles agora chamam de {Vs}.','Um cristal raro, essencial para um alquimista, só cresce no coração de {L}, bem no covil de {b} conhecido como {V}.']},
  salas:['Gruta de estalactites','Lago subterrâneo','Galeria de cristais','Câmara de fungos luminosos','Ninho abandonado','Fenda estreita','Salão de colunas naturais','Poço de guano','Gruta da cascata','Antigo veio de mineração'],
  chefe:['Covil de {n}','O coração de {n}','Caverna profunda de {n}'],
  entrada:['Uma boca de caverna se abre na encosta, escondida atrás de uma cortina de raízes.','Uma fenda no fundo de um barranco desce em espiral para a escuridão.','A galeria de uma mina abandonada termina numa parede quebrada que dá para cavernas naturais.'],
  detalhes:['Estalactites pingam sobre poças rasas e geladas.','Cogumelos azulados emitem uma luz fraca (Penumbra).','O chão é irregular e escorregadio (Terreno Difícil em metade da sala).','Ossos roídos de animais se espalham pelo chão.','Um riacho subterrâneo corta a sala.','Cristais nas paredes refletem qualquer luz em mil pontos.','Uma coluna de pedra natural vai do chão ao teto.','Rachaduras no teto deixam cair poeira a cada tremor.','Restos de um acampamento antigo: tochas e uma mochila podre.','Marcas de garras profundas riscam a rocha.'],
  sentidos:['Cheiro de mofo e minerais.','O eco devolve cada som com atraso.','Um vento frio sopra de uma fenda.','Ruído distante de água corrente.','Estalos de pedras se acomodando.','Cheiro forte de amônia.']},
 fortaleza:{nome:'Fortaleza em ruínas', tag:'f', predio:{lado:7, min:4, anexos:[2,4], atalhos:.15, corredores:.35, torres:true, desabadas:.15},
  titulos:['A Fortaleza de {n}','O Forte Caído de {n}','A Cidadela de {n}'],
  titulo:'lugar', viloes:['o Barão Aldemar','a Comandante Rhessa','Lorde Vorgan','a Capitã Maren Ferro-Frio','Sir Odric, o Traidor','Grimwald, o Usurpador'],
  lugares:['a Torre Cinzenta','a Guarda do Vale','a Sentinela do Norte','o Forte Corvo','Rochafria'], apelidos:['a Fera do Pátio','o Horror da Torre','o Cão do Barão','a Coisa no Fosso'],
  ganchos:{pessoa:['{Vc}, {b}, tomou as ruínas de {L} e cobra pedágio na estrada do rei.','Um desertor conta que {V}, {b}, comanda {L} e prepara um ataque à cidade.','Sinais de fogo voltaram a ser acesos nas torres de {L}, abandonada há um século. Quem os acende é {V}, {b}.'],
   fera:['{Lc} está abandonada há um século, mas viajantes somem perto dela. Os sobreviventes falam de {b} que chamam de {Vs}.','Um herdeiro quer de volta a escritura guardada no cofre de {L}, onde hoje vive {b} que os camponeses chamam de {Vs}.','Os bandidos que ocupavam {L} fugiram apavorados de algo que chamam de {Vs}: {b}.']},
  salas:['Quartel','Arsenal','Refeitório','Sala da guarda','Cozinha','Capela militar','Corredor das celas','Salão nobre','Estábulo arruinado','Sala de mapas'],
  chefe:['Salão de {n}','Aposentos de {n}','Torre de comando de {n}'],
  entrada:['O portão principal está caído; a ponte levadiça apodrecida ainda aguenta peso com cuidado.','Uma poterna escondida pela hera dá acesso aos porões.','A muralha desabou num trecho, abrindo uma passagem entre escombros.'],
  detalhes:['Estandartes rasgados pendem das vigas.','Camas de palha e cobertores sujos se alinham junto à parede.','Uma mesa longa ainda tem restos de uma refeição.','Armas quebradas estão empilhadas num canto.','Uma lareira grande guarda brasas ainda mornas.','Seteiras deixam entrar faixas de luz.','Um mapa da região, cheio de marcações, está pregado na parede.','Barris de cerveja, alguns furados.','Um boneco de treino retalhado por golpes.','Grades de ferro dividem a sala ao meio.'],
  sentidos:['Cheiro de fumaça e suor.','Vozes abafadas vindas de outro cômodo.','Vento assobiando pelas seteiras.','Cheiro de cerveja azeda.','Ruído de metal batendo em metal.','Ratos correndo nas vigas.']},
 templo:{nome:'Templo profano', tag:'t', predio:{lado:6, min:3, anexos:[1,2], atalhos:.12, corredores:.45, salaoP:1, salaoMax:4},
  titulos:['O Templo de {n}','O Santuário Profano de {n}','O Altar Afundado de {n}'],
  titulo:'lugar', viloes:['o Sumo Sacerdote Velkor','a Profetisa Ilvaine','o Irmão Cassius','a Mãe Serafa','o Arauto Sem Rosto','Draven, o Ungido'],
  lugares:['Zhar’uul','a Serpente de Olhos Fechados','Morvath','o Deus Sem Nome','Ysgrath','a Chama Negra'], apelidos:['a Prole do Altar','o Escolhido','a Coisa Invocada','o Faminto'],
  ganchos:{pessoa:['Um culto liderado por {V}, {b}, sequestrou peregrinos para um ritual em honra de {L}.','Sonhos com {L} se espalham pela cidade. Os sonhadores andam até o templo dormindo, chamados por {V}, {b}.','Um paladino moribundo pede que alguém destrua o ídolo de {L}, guardado por {V}, {b}.'],
   fera:['Um terremoto revelou um templo de {L}, enterrado há mil anos. O que os cultistas despertaram lá dentro, {b} que chamam de {Vs}, ainda está à solta.','Um culto de {L} alimenta {b} que chamam de {Vs} com peregrinos sequestrados.','Um paladino moribundo pede que alguém mate {V}, {b} que guarda o altar de {L}.']},
  salas:['Nave dos fiéis','Câmara de purificação','Biblioteca de pergaminhos proibidos','Cela de penitência','Sala das oferendas','Galeria de ídolos','Dormitório dos acólitos','Câmara de rituais','Salão das colunas serpentinas','Cripta dos sumos sacerdotes'],
  chefe:['Santuário interno de {n}','Altar de {n}','Câmara da invocação de {n}'],
  entrada:['Degraus largos descem até portas gravadas com um olho fechado.','Um poço ritual no centro de ruínas leva, por uma escada estreita, ao templo subterrâneo.','Atrás de uma cachoeira, um portal de pedra negra se abre para dentro da montanha.'],
  detalhes:['Um círculo ritual pintado com sangue seco cobre o chão.','Ídolos com muitos olhos observam de nichos.','Bancos de pedra estão virados para um altar vazio.','Incensários de bronze ainda soltam fumaça.','Mosaicos mostram criaturas devorando estrelas.','Correntes presas a um pilar central.','Pergaminhos queimados se espalham pelo chão.','Uma fonte de água escura que não reflete nada.','Velas vermelhas formam um caminho até a parede norte.','Máscaras cerimoniais penduradas em ganchos.'],
  sentidos:['Cânticos distantes numa língua desconhecida.','Cheiro de enxofre.','O ar é quente e pesado.','Um tambor bate devagar, sem origem visível.','Cheiro de incenso e sangue.','Sussurros que parecem dizer o nome de um dos personagens.']},
 esgoto:{nome:'Esgotos', tag:'e',
  titulos:['Os Esgotos de {n}','As Galerias sob {n}','O Labirinto Úmido de {n}'],
  titulo:'lugar', viloes:['Grizzek','Madame Fenda','o Colecionador','o Velho Sarna','a Irmã Lodosa','Mestre Remendo'],
  lugares:['Porto Cinzento','Vila Alta','Valmarco','Pedra Rasa','Ponte Velha','Mercado Baixo'], apelidos:['o Rei dos Ratos','a Coisa do Bueiro','o Engolidor','a Boca do Cano'],
  ganchos:{pessoa:['Algo nos esgotos de {L} puxa gente para os bueiros à noite. Um mendigo jura que é {V}, {b}.','A guilda de ladrões de {L} perdeu um carregamento nas galerias e culpa {V}, {b}, que tomou o lugar.','Uma praga começou nos bairros baixos de {L}; a fonte é {V}, {b}, escondido nos esgotos.'],
   fera:['Algo nos esgotos de {L} puxa gente para os bueiros à noite. Os moradores chamam de {Vs}; pelas marcas, é {b}.','A guilda de ladrões de {L} perdeu dois homens e um carregamento para {b} que vive nas galerias e que eles chamam de {Vs}.','Os ratos fugiram dos esgotos de {L}. Os limpadores dizem que {V}, {b}, se instalou na grande cisterna.']},
  salas:['Cisterna','Câmara de comportas','Junção de canais','Depósito de contrabando','Antiga sala de manutenção','Galeria desabada','Ninho de lixo','Câmara do vertedouro','Passagem para um porão','Reservatório de lodo'],
  chefe:['Covil de {n}','Grande cisterna de {n}','Câmara de {n}'],
  entrada:['Uma grade de bueiro solta num beco escuro dá para uma escada de ferro.','O cano de saída no rio é largo o bastante para entrar curvado.','Um alçapão no porão de uma taverna desce direto para as galerias.'],
  detalhes:['Um canal de água imunda corre pelo meio (a água chega à cintura).','Passarelas estreitas de pedra correm junto às paredes.','Caixas de contrabando cobertas por lona.','Uma comporta enferrujada bloqueia metade da sala.','Montes de lixo que se mexem sozinhos.','Símbolos de ladrões riscados a giz na parede.','Um barco pequeno amarrado a uma argola.','Canos de cerâmica antigos vazam por toda parte.','Restos de uma fogueira e cobertores: alguém mora aqui.','Uma grade no teto deixa ver os pés de quem passa na rua.'],
  sentidos:['Fedor insuportável.','Gotas caem do teto sem parar.','Guinchos de ratos por todos os lados.','O som da cidade lá em cima, abafado.','Água corrente ruge atrás de uma parede.','Cheiro químico e ácido.']},
 covil:{nome:'Covil goblinoide', tag:'g',
  titulos:['O Covil de {n}','O Ninho de {n}','A Toca de {n}'],
  titulo:'pessoa', viloes:['Dente-Podre','Krug, o Caolho','Grashnak','a Rainha Vespa','Ulgrim Quebra-Ossos','Nurza, a Xamã'],
  lugares:['o Clã do Punho Sangrento','o Clã da Lua Torta','a Colina dos Ossos','o Bosque Negro','a Ravina Funda'], apelidos:['o Mascote do Clã','a Fera Sagrada','o Comedor de Goblins','o Velho Presa'],
  ganchos:{pessoa:['O bando de {V}, {b}, atacou uma caravana e levou a filha do mercador.','{Vc}, {b}, uniu três tribos e está pronto para atacar o vilarejo.','Um xamã a serviço de {V}, {b}, roubou uma relíquia do templo local.'],
   fera:['Os goblins de {L} adoram {b} que chamam de {Vs} e alimentam a criatura com prisioneiros.','Batedores viram {b} entrando e saindo do covil de {L}; os goblins a chamam de {Vs}.','O chefe do bando de {L} morreu, e agora {V}, {b}, domina o covil e caça nos arredores.']},
  salas:['Canil de lobos','Despensa saqueada','Sala do xamã','Dormitório imundo','Arena de lutas','Depósito de saque','Cozinha fumacenta','Posto de vigia','Cela de prisioneiros','Forja improvisada'],
  chefe:['Salão de {n}','Trono de {n}','Câmara de {n}'],
  entrada:['Uma boca de caverna guardada por estacas com crânios.','Uma paliçada mal construída esconde a entrada de uma toca na colina.','Um tronco oco gigante leva para túneis cavados à mão.'],
  detalhes:['Peles fedorentas cobrem o chão.','Saque de caravana: tecidos, barris, uma roda de carroça.','Totens grosseiros pintados com sangue.','Ossos roídos e restos de comida.','Uma fogueira central enche a sala de fumaça.','Armadilhas de caça penduradas para secar.','Desenhos de batalhas riscados na parede.','Gaiolas de madeira vazias.','Um gongo improvisado feito de escudo.','Montes de lixo usados como camas.'],
  sentidos:['Cheiro de fumaça e carne queimada.','Risadas agudas e brigas ao longe.','Latidos e uivos.','Tambores de guerra irregulares.','Cheiro de animal molhado.','O silêncio de alguém prendendo a respiração.']},
 arcana:{nome:'Ruínas arcanas', tag:'a', predio:{lado:6, min:3, anexos:[1,3], atalhos:.15, corredores:.5, desabadas:.2},
  titulos:['As Ruínas Arcanas de {n}','O Laboratório de {n}','A Torre Submersa de {n}'],
  titulo:'pessoa', viloes:['Mestre Elandor','a Arquimaga Sevrine','Quorrin, o Insone','Magnus Vael','Ilyra das Mil Chaves','o Alquimista Dornn'],
  lugares:['o Colégio Esquecido','a Torre de Vidro','o Observatório de Ardel','a Academia Partida'], apelidos:['o Experimento Treze','a Criatura do Frasco','o Guardião Esquecido','o Erro do Mestre'],
  ganchos:{pessoa:['Explosões de luz colorida saem das ruínas de {L} toda noite. Quem está por trás é {V}, {b}.','Um grimório de {L} apareceu num leilão; o vendedor fugiu de {V}, {b}, que guarda o resto da coleção.','Os construtos de {L} começaram a patrulhar a estrada, sob as ordens de {V}, {b}.'],
   fera:['Os experimentos de {L} escaparam. O pior deles, {b} que os aprendizes chamam de {Vs}, tomou o laboratório principal.','Um grimório de {L} apareceu num leilão; o resto da coleção está no covil de {V}, {b}.','Explosões de luz saem das ruínas de {L} toda noite: {V}, {b}, está destruindo tudo lá dentro.']},
  salas:['Biblioteca','Laboratório alquímico','Observatório','Sala de invocação','Galeria de construtos','Estufa de plantas mágicas','Sala dos espelhos','Depósito de componentes','Escritório','Câmara de testes'],
  chefe:['Sanctum de {n}','Câmara do grande círculo de {n}','Oficina de {n}'],
  entrada:['Uma porta de bronze sem maçaneta se abre a quem diz "amigo" em élfico.','Uma escadaria em espiral desce de um jardim tomado por plantas que brilham.','Um arco de pedra com runas apagadas zumbe baixo quando alguém passa.'],
  detalhes:['Estantes até o teto, com livros cujos títulos mudam sozinhos.','Frascos borbulham sobre chamas azuis.','Um telescópio de latão aponta para uma claraboia rachada.','Círculos de invocação gravados em prata no chão.','Peças de construtos desmontados sobre mesas.','Plantas carnívoras em vasos de cristal.','Espelhos que mostram a sala com alguns segundos de atraso.','Gavetas com rótulos como "olhos de salamandra" e "pó de estrela".','Um globo flutuante gira devagar sobre um pedestal.','Anotações espalhadas, algumas com a tinta ainda fresca.'],
  sentidos:['Cheiro de ozônio, como depois de um raio.','Um zumbido grave faz os dentes vibrarem.','A luz muda de cor sem motivo.','Páginas viram sozinhas em algum lugar.','Cheiro de ervas e enxofre.','A gravidade parece um pouco mais leve.']},
 /* ---- campo aberto: clareiras ligadas por trilhas, sem portas; pool = criaturas (nomes em inglês) do cenário ---- */
 floresta:{nome:'Floresta selvagem', tag:'x', aberto:true,
  cores:{fundo:'#1d2a19', blob:['#2c4024','#3a5230','#253820'], chao:'#c3c48e', trilha:'#b09468', borda:'#4a5a33'},
  pool:['Cat','Owl','Raven','Deer','Spider','Awakened Shrub','Twig Blight','Giant Weasel','Wolf','Boar','Elk','Panther','Giant Owl','Needle Blight','Pixie','Sprite','Blink Dog','Goblin Warrior','Giant Venomous Snake','Ape','Black Bear','Giant Wasp','Vine Blight','Satyr','Swarm of Insects','Scout','Dire Wolf','Brown Bear','Giant Spider','Dryad','Bugbear Warrior','Goblin Boss','Tiger','Ettercap','Awakened Tree','Giant Boar','Giant Elk','Centaur Trooper','Druid','Bandit Captain','Gnoll Pack Lord','Green Dragon Wyrmling','Giant Constrictor Snake','Werewolf','Green Hag','Owlbear','Displacer Beast','Bugbear Stalker','Wereboar','Werebear','Unicorn','Shambling Mound','Giant Ape','Oni','Young Green Dragon','Treant','Adult Green Dragon','Ancient Green Dragon'],
  titulos:['A Floresta de {n}','O Bosque de {n}','A Mata de {n}'],
  titulo:'lugar', viloes:['Morwen do Musgo','o Caçador Cinzento','Thalric Pele-de-Lobo','Ysolde, a Esquecida','Gorran Dente-Quebrado','o Rei dos Espinhos'],
  lugares:['o Vale dos Espinhos','a Mata Sombria','Folhagris','o Riacho dos Lobos','a Clareira da Lua'], apelidos:['o Uivo da Mata','a Sombra entre as Árvores','o Devorador de Gado','o Velho Garra-Torta'],
  ganchos:{pessoa:['Lenhadores de {L} desapareceram um a um. Os que restam falam de {V}, {b}, que reclama a floresta para si.','Uma caravana foi atacada na estrada que corta {L}. O único sobrevivente diz que {V}, {b}, comanda os atacantes.','A druida da aldeia pede ajuda: {V}, {b}, está envenenando o coração de {L}.'],
   fera:['Algo que os caçadores chamam de {Vs} está matando o gado perto de {L}. Pelos rastros, é {b}.','A trilha de {L} ficou perigosa: viajantes contam de {b} que chamam de {Vs}.','O conde paga 300 PO pela cabeça de {b} conhecido como {V}, que vive no fundo de {L}.']},
  salas:['Clareira dos cogumelos','Riacho raso','Árvore oca gigante','Ruínas cobertas de hera','Ponte de troncos','Bosque de bétulas','Acampamento abandonado','Toca sob as raízes','Lagoa escura','Círculo de pedras'],
  chefe:['Coração da mata de {n}','Covil de {n}','Clareira de {n}'],
  entrada:['Uma trilha de caçadores some entre árvores antigas; galhos quebrados mostram que alguém passou há pouco.','Um marco de pedra coberto de musgo indica o limite da floresta. Além dele, a luz cai pela metade.','A estrada termina numa ponte de madeira podre sobre um riacho; do outro lado começa a mata fechada.'],
  detalhes:['Raízes grossas formam degraus naturais no chão.','Teias de aranha brilham entre os galhos baixos.','Um tronco caído e coberto de musgo atravessa a área.','Cogumelos pálidos crescem em círculo.','Marcas de garras riscam a casca de uma árvore.','Ossos de cervo estão espalhados entre as folhas.','Um raio de sol atravessa as copas e ilumina flores raras.','Uma fogueira apagada ainda está morna.'],
  sentidos:['Cheiro de terra molhada e folhas podres.','Os pássaros se calam de repente.','O vento faz as copas rangerem como portas velhas.','Um zumbido de insetos enche o ar.','Galhos estalam em algum lugar fora de vista.','A névoa baixa cobre o chão até os joelhos.']},
 pantano:{nome:'Pântano', tag:'x', aberto:true,
  cores:{fundo:'#1a2622', blob:['#24382f','#2f4636','#1e302a'], chao:'#a9ad7c', trilha:'#8f7a52', borda:'#3c4f3d'},
  pool:['Frog','Rat','Venomous Snake','Stirge','Giant Frog','Constrictor Snake','Giant Lizard','Giant Venomous Snake','Bullywug Warrior','Mud Mephit','Twig Blight','Crocodile','Lizardfolk','Swarm of Insects','Vine Blight','Gray Ooze','Zombie','Giant Toad','Ghoul','Giant Spider','Giant Constrictor Snake','Swarm of Venomous Snakes','Wererat','Black Dragon Wyrmling','Ochre Jelly','Sea Hag','Green Hag','Yuan-ti Malison','Hippopotamus','Chuul','Bone Naga','Troll','Otyugh','Giant Crocodile','Shambling Mound','Night Hag','Young Black Dragon','Yuan-ti Abomination','Hydra','Spirit Naga','Adult Black Dragon','Ancient Black Dragon'],
  titulos:['O Pântano de {n}','O Charco de {n}','Os Alagados de {n}'],
  titulo:'lugar', viloes:['Mãe Lodo','Sseth’ka, o Paciente','o Barqueiro Afogado','Grenna, a Senhora do Brejo','Vork Pele-Úmida','o Profeta da Lama'],
  lugares:['o Brejo Cinzento','os Alagados do Sapo','a Lagoa Negra','Junco-Velho','o Charco dos Enforcados'], apelidos:['a Boca do Lodo','o Rei dos Juncos','a Fome do Charco','o Olho Sob a Água'],
  ganchos:{pessoa:['Barqueiros que cruzam {L} estão sumindo. Os pescadores culpam {V}, {b}, que dizem morar nas águas paradas.','Uma erva que cura a febre do vilarejo só cresce em {L}, território de {V}, {b}.','Um mensageiro com cartas importantes se perdeu em {L}; o último sinal dele aponta para o covil de {V}, {b}.'],
   fera:['Algo que os pescadores chamam de {Vs} vira os barcos em {L}. Pelos relatos, é {b}.','Gado afogado aparece nas margens de {L}; os caçadores falam de {b} que chamam de {Vs}.','Um alquimista paga bem por uma glândula de {b}, a criatura de {L} conhecida como {V}.']},
  salas:['Ilhota de juncos','Passarela de tábuas podres','Cabana sobre palafitas','Lagoa coberta de lírios','Árvore afogada','Ninho de sapos','Barcaça encalhada','Ruína meio submersa','Banco de lama','Bosque de ciprestes'],
  chefe:['Trono de lodo de {n}','Toca alagada de {n}','Ilha de {n}'],
  entrada:['Uma passarela de tábuas sai da estrada e some na névoa sobre a água parada.','Um barqueiro deixa o grupo numa margem lamacenta e se recusa a seguir adiante.','Postes com amuletos de osso marcam a entrada do brejo; alguns foram arrancados.'],
  detalhes:['A água chega aos joelhos e esconde raízes escorregadias.','Bolhas sobem da lama com cheiro de ovo podre.','Um barco virado apodrece entre os juncos.','Fios de musgo pendem dos galhos até a água.','Ossos pequenos estão presos na lama.','Luzes pálidas dançam ao longe e somem.','Um totem de madeira com rosto de sapo vigia a área.','Nuvens de mosquitos sobem a cada passo.'],
  sentidos:['Cheiro de podridão e água parada.','O coaxar dos sapos para de uma vez.','A névoa é tão densa que as tochas viram borrões.','Algo grande se move debaixo da água.','O calor úmido gruda a roupa na pele.','Um chapinhar ecoa logo atrás do grupo.']},
 montanha:{nome:'Montanhas e penhascos', tag:'x', aberto:true,
  cores:{fundo:'#25221f', blob:['#3a3632','#4a4540','#302c28'], chao:'#c9bfa6', trilha:'#a8956f', borda:'#55504a'},
  pool:['Goat','Eagle','Hawk','Vulture','Blood Hawk','Mule','Kobold Warrior','Goblin Warrior','Axe Beak','Pteranodon','Swarm of Ravens','Aarakocra Skirmisher','Giant Goat','Hobgoblin Warrior','Worg','Kobold Dragonshield','Giant Eagle','Giant Vulture','Harpy','Hippogriff','Copper Dragon Wyrmling','Ogre','Berserker','Griffon','Peryton','Polar Bear','Silver Dragon Wyrmling','White Dragon Wyrmling','Basilisk','Manticore','Winter Wolf','Yeti','Hobgoblin Captain','Ettin','Aarakocra Aeromancer','Red Dragon Wyrmling','Hill Giant','Troll','Earth Elemental','Air Elemental','Bulette','Gorgon','Galeb Duhr','Cyclops Sentry','Chimera','Wyvern','Mammoth','Young Copper Dragon','Stone Giant','Frost Giant','Fire Giant','Abominable Yeti','Cloud Giant','Young Silver Dragon','Young Red Dragon','Roc','Storm Giant','Adult Copper Dragon','Adult Silver Dragon','Adult Red Dragon','Ancient Copper Dragon','Ancient Silver Dragon','Ancient Red Dragon'],
  titulos:['O Pico de {n}','A Garganta de {n}','Os Penhascos de {n}'],
  titulo:'lugar', viloes:['Grumvar, o Chefe do Clã','a Rainha do Pico','Skarn Olho-de-Pedra','o Ermitão do Pico','Vael, a Senhora dos Ventos','Thorgar Mão-de-Gelo'],
  lugares:['o Pico Partido','a Garganta do Vento','os Dentes de Pedra','Altaneira','o Passo do Corvo'], apelidos:['o Terror do Passo','a Sombra nas Alturas','o Rugido da Montanha','o Quebra-Ossos'],
  ganchos:{pessoa:['Caravanas que cruzam {L} estão sendo saqueadas. Os sobreviventes falam de {V}, {b}, que cobra pedágio com sangue.','Um mosteiro no alto de {L} parou de mandar notícias. O último recado mencionava {V}, {b}.','Mineiros acharam um veio de prata em {L}, mas {V}, {b}, diz que a montanha é sua.'],
   fera:['Algo que os pastores chamam de {Vs} leva cabras e pastores das encostas de {L}. Pelas marcas, é {b}.','O passo de {L} está fechado: ninguém volta de lá desde que {b} que chamam de {Vs} fez ninho nos penhascos.','Um nobre quer o ovo de {b} que vive no alto de {L}, conhecido como {V}.']},
  salas:['Platô ventoso','Ponte de corda','Trilha à beira do abismo','Caverna rasa','Campo de pedras soltas','Ninho abandonado','Fonte termal','Santuário de pedra','Passagem estreita','Mirante sobre o vale'],
  chefe:['Ninho de {n}','Fortaleza de pedra de {n}','Cume de {n}'],
  entrada:['Uma trilha de cabras sobe em zigue-zague pela encosta, marcada por montes de pedras.','A estrada do passo termina num portão de troncos quebrado; além dele, só rocha e vento.','Uma escada escavada na rocha sobe ao lado de uma cachoeira congelada.'],
  detalhes:['Rajadas de vento ameaçam derrubar quem fica na borda.','Pedras soltas rolam ladeira abaixo a cada passo.','Penas enormes estão presas entre as rochas.','Um monte de pedras marca o túmulo de um viajante.','Neve velha se acumula nas fendas.','Ossos roídos se espalham perto de uma fenda.','Uma estátua de anão gasta pelo tempo aponta para o alto.','O vale inteiro se vê daqui, muito lá embaixo.'],
  sentidos:['O ar é fino e frio; respirar cansa.','O eco devolve cada palavra duas vezes.','Um grito de ave de rapina corta o silêncio.','O vento uiva entre as pedras.','Cheiro de neve e pedra molhada.','Pedrinhas caem do alto sem motivo aparente.']},
 ermos:{nome:'Estradas e ermos', tag:'x', aberto:true,
  cores:{fundo:'#2a2618', blob:['#3d3a22','#4a4628','#34311d'], chao:'#d0c08a', trilha:'#b49a64', borda:'#5a5432'},
  pool:['Commoner','Jackal','Hyena','Vulture','Mastiff','Bandit','Guard','Warrior Infantry','Riding Horse','Wolf','Axe Beak','Cultist','Tough','Scout','Gnoll Warrior','Worg','Warhorse','Jackalwere','Lion','Giant Hyena','Death Dog','Spy','Pirate','Bandit Captain','Berserker','Gnoll Pack Lord','Cultist Fanatic','Priest','Ankheg','Centaur Trooper','Brass Dragon Wyrmling','Knight','Warrior Veteran','Werewolf','Doppelganger','Blue Dragon Wyrmling','Tough Boss','Gnoll Fang of Yeenoghu','Guard Captain','Wereboar','Ettin','Gladiator','Bulette','Hill Giant','Mage','Young Brass Dragon','Assassin','Blackguard','Champion','Young Blue Dragon','Archmage','Adult Brass Dragon','Adult Blue Dragon','Ancient Brass Dragon','Ancient Blue Dragon'],
  titulos:['O Acampamento de {n}','A Emboscada de {n}','Os Ermos de {n}'],
  titulo:'pessoa', viloes:['Varga, a Rainha da Estrada','Corvo Vermelho','o Capitão Desfigurado','Malko Três-Dedos','Irmã Sela, a Falsa Profeta','Durn, o Cobrador'],
  lugares:['a Estrada Velha','os Campos Queimados','a Encruzilhada dos Enforcados','Poeira-Alta','as Colinas Secas'], apelidos:['o Terror da Estrada','a Fera dos Campos','o Caçador da Poeira','o Rasga-Carroças'],
  ganchos:{pessoa:['Carroças de grãos somem na estrada de {L}. Um cocheiro que escapou diz que {V}, {b}, comanda o bando.','O magistrado paga 500 PO pela captura de {V}, {b}, escondido em algum lugar de {L}.','Peregrinos a caminho do templo foram sequestrados em {L}; o bilhete de resgate é assinado por {V}, {b}.'],
   fera:['Rebanhos inteiros somem nos campos de {L}. Os pastores chamam a criatura de {Vs}; pelos rastros, é {b}.','A estrada de {L} está deserta: os mercadores têm medo de {b} que chamam de {Vs}.','Um cavaleiro desafia o grupo a caçar {b} conhecido como {V}, que assombra {L}.']},
  salas:['Encruzilhada','Moinho em ruínas','Carroças viradas','Celeiro queimado','Ponte de pedra','Poço seco','Torre de vigia caída','Acampamento de tendas','Pasto cercado','Estalagem abandonada'],
  chefe:['Tenda de comando de {n}','Covil de {n}','Forte improvisado de {n}'],
  entrada:['Marcas de rodas e cascos saem da estrada principal e seguem por um campo de capim alto.','Um marco de estrada derrubado aponta para uma trilha secundária, cheia de pegadas.','Uma carroça abandonada bloqueia a estrada; atrás dela, uma trilha desce para o vale.'],
  detalhes:['Capim alto esconde buracos e pedras.','Uma forca improvisada balança ao vento.','Restos de uma fogueira e ossos de galinha.','Flechas quebradas estão cravadas num poste.','Um cartaz de "procurado" rasgado ainda mostra um rosto.','Rastros de cavalos cruzam a área em todas as direções.','Um corvo bica algo brilhante no chão.','Uma cerca de madeira caída marca um antigo sítio.'],
  sentidos:['Poeira seca no ar e cheiro de cavalo.','O vento leva o som de vozes distantes.','Moscas zumbem sobre algo morto no capim.','Cheiro de fumaça de lenha.','O sol forte faz o ar tremer no horizonte.','Um cão late longe e para de repente.']},
 /* ---- cidade e prédios: mesma geração das masmorras (áreas, passagens e portas); urbano:true usa as tabelas urbanas
    de armadilhas, mistérios, descansos e pistas; palavras = como o mapa chama as áreas e passagens ---- */
 cidade:{nome:'Ruas da cidade', tag:'u', urbano:true, ruasLargas:1/3, palavras:{s:'área', S:'Área', p:'áreas', P:'Áreas', c:'rua', cs:'ruas'},
  pool:['Commoner','Noble','Giant Rat','Mastiff','Swarm of Rats','Cranium Rat','Bandit','Guard','Cultist','Warrior Infantry','Priest Acolyte','Tough','Scout','Spy','Imp','Shadow','Ghoul','Pirate','Bandit Captain','Cultist Fanatic','Priest','Wererat','Mage Apprentice','Berserker','Gargoyle','Swarm of Cranium Rats','Doppelganger','Knight','Warrior Veteran','Werewolf','Tough Boss','Guard Captain','Succubus','Incubus','Gladiator','Vampire Spawn','Cambion','Mage','Pirate Captain','Invisible Stalker','Oni','Assassin','Blackguard','Champion','Archmage','Archpriest','Rakshasa','Vampire'],
  titulos:['Os Becos de {n}','O Bairro de {n}','As Ruas de {n}'],
  titulo:'lugar', viloes:['Madame Corvina','o Mestre da Guilda Sombria','Lorde Valtiero','a Viúva Escarlate','Fenrick Dedos-Leves','o Magistrado Aurelius'],
  lugares:['o Bairro do Porto','a Cidade Baixa','o Mercado Velho','a Rua dos Curtumes','o Distrito das Lanternas','a Ponte dos Mendigos'], apelidos:['o Estrangulador das Vielas','a Sombra do Mercado','o Açougueiro da Ponte','a Coisa dos Telhados'],
  ganchos:{pessoa:['Comerciantes de {L} pagam "proteção" a {V}, {b}. Quem se recusa amanhece boiando no canal.','A guarda de {L} foi comprada. Um capitão honesto pede ajuda para derrubar {V}, {b}, antes do festival.','Um nobre foi sequestrado em plena luz do dia em {L}. O bilhete de resgate é assinado por {V}, {b}.'],
   fera:['Corpos aparecem nas vielas de {L} toda lua cheia. Os moradores falam de {b} que chamam de {Vs}.','A guarda fecha os portões de {L} ao anoitecer por medo de {b} conhecido como {Vs}.','Um alquimista de {L} paga bem pela captura viva de {b} que os moradores chamam de {Vs}.']},
  salas:['Praça do mercado','Beco sem saída','Pátio de cortiço','Ponte sobre o canal','Feira noturna','Cemitério do bairro','Oficina de ferreiro','Estábulo público','Posto da guarda','Fonte da praça','Cais dos pescadores','Pátio de templo'],
  chefe:['Esconderijo de {n}','Quartel-general de {n}','Casa de {n}'],
  entrada:['A rua principal do bairro começa num arco de pedra com lanternas apagadas; ninguém olha nos olhos de quem passa.','Um portão da muralha interna está aberto pela metade, e o guarda dorme encostado nele.','Uma ponte sobre o canal leva ao bairro. Do outro lado, as janelas se fecham uma a uma.'],
  detalhes:['Varais cruzam a rua de janela a janela.','Barracas de feira vazias, com toldos rasgados.','Um poço público com a corda cortada.','Cartazes de "procurado" cobrem uma parede inteira.','Lama e esterco cobrem o calçamento.','Uma carroça tombada bloqueia metade da passagem.','Lanternas penduradas balançam ao vento.','Uma estátua de um herói local, pichada com símbolos de gangue.','Crianças observam de uma janela e somem quando alguém olha.','Uma escada de madeira sobe para os telhados.'],
  sentidos:['Cheiro de peixe, fumaça e esgoto.','Um sino de templo toca ao longe.','Gritos de vendedores e o barulho de rodas no calçamento.','Um cão vira-lata late para as sombras.','O silêncio de uma rua onde todo mundo está escondido.','Cheiro de pão saindo do forno de alguma casa.']},
 mansao:{nome:'Mansão nobre', tag:'u', urbano:true, predio:{lado:7, min:4, anexos:[2,3], atalhos:.2},
  pool:['Commoner','Noble','Cat','Mastiff','Swarm of Rats','Homunculus','Guard','Cultist','Flying Sword','Animated Armor','Imp','Spy','Shadow','Rug of Smothering','Mimic','Specter','Bandit Captain','Cultist Fanatic','Priest','Gargoyle','Wererat','Knight','Warrior Veteran','Doppelganger','Ghost','Banshee','Helmed Horror','Guard Captain','Succubus','Incubus','Flesh Golem','Wraith','Vampire Spawn','Cambion','Mage','Shield Guardian','Assassin','Clay Golem','Blackguard','Champion','Stone Golem','Archmage','Rakshasa','Vampire'],
  titulos:['A Mansão de {n}','O Casarão de {n}','A Residência de {n}'],
  titulo:'pessoa', viloes:['Lady Morvena Astrell','o Conde Valerian','a Baronesa Ilse Corvel','Sir Edmund Grey','o Mordomo Halbrecht','a Herdeira Selene'],
  lugares:['a Colina dos Nobres','a Avenida das Tílias','o Bairro Alto','a Rua dos Ourives'], apelidos:['a Coisa no Sótão','o Retrato que Respira','a Fome da Casa','o Hóspede Eterno'],
  ganchos:{pessoa:['Convidados de um baile na casa de {V} nunca voltaram para casa. Dizem que {V} é {b}.','Um criado foge da mansão e jura que {V} virou {b}.','Um herdeiro quer provar que {V}, {b}, falsificou o testamento guardado no escritório da mansão.'],
   fera:['A mansão de {L} está fechada há anos, mas há luz nas janelas à noite. Os vizinhos falam de {b} que chamam de {Vs}.','A família que comprou o casarão de {L} sumiu na primeira semana. Os criados culpam {b} conhecido como {Vs}.','Um colecionador paga 500 PO por uma joia esquecida no casarão de {L}, onde mora {b} que chamam de {Vs}.']},
  salas:['Saguão de entrada','Salão de baile','Sala de jantar','Biblioteca','Galeria de retratos','Cozinha','Adega','Quarto principal','Sala de música','Estufa','Escritório','Aposentos dos criados','Sala de troféus','Capela da família'],
  chefe:['Aposentos de {n}','Salão nobre de {n}','Câmara secreta de {n}'],
  entrada:['O portão de ferro do jardim range ao abrir. A trilha de cascalho leva até uma porta dupla de carvalho.','Uma porta de serviço nos fundos, junto às latas de lixo da cozinha, está destrancada.','Uma janela do porão, meio escondida por arbustos, dá para a adega.'],
  detalhes:['Lençóis brancos cobrem os móveis.','Um lustre de cristal pende torto do teto.','Retratos de família parecem acompanhar o grupo com os olhos.','Um tapete persa esconde uma mancha escura no assoalho.','Uma lareira de mármore ainda tem brasas.','Prataria arrumada para um jantar que nunca aconteceu.','Cortinas de veludo pesado bloqueiam toda a luz.','Um relógio de pêndulo parado às três horas.','Estantes de livros encadernados em couro, alguns rasgados.','Um piano coberto de poeira, com uma tecla manchada de sangue.'],
  sentidos:['Cheiro de cera de vela e mofo.','O assoalho range a cada passo.','Um relógio bate as horas em algum cômodo distante.','Perfume doce e antigo no ar.','Passos no andar de cima, onde ninguém deveria estar.','Uma corrente de ar frio apaga as velas.']},
 estalagem:{nome:'Taverna e estalagem', tag:'u', urbano:true, predio:{lado:6, min:4, anexos:[1,2], atalhos:.15},
  pool:['Commoner','Cat','Giant Rat','Mastiff','Swarm of Rats','Bandit','Guard','Cultist','Tough','Spy','Pirate','Bandit Captain','Cultist Fanatic','Wererat','Mimic','Berserker','Mage Apprentice','Doppelganger','Warrior Veteran','Werewolf','Ghost','Tough Boss','Succubus','Incubus','Gladiator','Vampire Spawn','Cambion','Mage','Pirate Captain','Oni','Assassin','Blackguard','Champion','Rakshasa'],
  titulos:['A Taverna de {n}','A Estalagem de {n}','O Pouso de {n}'],
  titulo:'lugar', viloes:['Bartolo, o Estalajadeiro','Mama Rosalva','Gerrick Barril-Fundo','a Cantora Lívia','o Contrabandista Orlo','Velha Hulda'],
  lugares:['o Javali Dourado','o Caneco Furado','a Sereia Bêbada','o Último Pouso','o Corvo e a Coroa'], apelidos:['o Hóspede do Quarto 7','a Coisa da Adega','o Bebedor de Sangue','o Visitante da Meia-Noite'],
  ganchos:{pessoa:['Viajantes que dormem n{L} somem antes do amanhecer. Por trás disso está {V}, {b}.','O dono d{L} deve dinheiro a {V}, {b}, que tomou a taverna como pagamento.','Contrabandistas usam a adega d{L}; quem comanda o esquema é {V}, {b}.'],
   fera:['Algo na adega d{L} come os barris e, agora, os ajudantes. Os bêbados chamam a coisa de {Vs}; é {b}.','Os hóspedes d{L} acordam fracos e com marcas no pescoço. O cozinheiro culpa {b} que chama de {Vs}.','A estalagem d{L} está vazia há uma semana: {b} conhecido como {Vs} fez dela o seu covil.']},
  salas:['Salão da taverna','Balcão','Cozinha','Despensa','Adega','Quarto de hóspedes','Estábulo','Sala de jogos','Casa de banho','Sótão','Quarto do estalajadeiro','Sala reservada'],
  chefe:['Quarto de {n}','Adega secreta de {n}','Salão de {n}'],
  entrada:['Uma placa de madeira balança sobre a porta; lá dentro, o barulho para quando o grupo entra.','O pátio do estábulo está vazio, e a porta dos fundos da cozinha está aberta.','Uma escada externa sobe direto para o corredor dos quartos.'],
  detalhes:['Mesas pegajosas de cerveja derramada.','Um bardo afina o alaúde num canto.','Canecos pendurados em ganchos sobre o balcão.','Um javali assa num espeto na lareira.','Camas de palha e baús de viajantes.','Barris empilhados até o teto.','Um quadro de avisos com pedidos de trabalho.','Cartas de baralho espalhadas sobre uma mesa virada.','Uma cabeça de urso empalhada vigia a sala.','Manchas de vinho, ou de algo pior, no assoalho.'],
  sentidos:['Cheiro de cerveja, fumaça e ensopado.','Risadas e uma canção desafinada.','O assoalho range sob as botas.','Moscas zumbem sobre os restos de comida.','Um cavalo relincha no estábulo.','Sussurros param quando o grupo se aproxima.']},
 docas:{nome:'Armazéns e docas', tag:'u', urbano:true, predio:{lado:9, min:5, anexos:[0,2], atalhos:.3, pieres:[1,3]},
  pool:['Commoner','Crab','Giant Rat','Swarm of Rats','Cranium Rat','Giant Crab','Bandit','Guard','Cultist','Merfolk Skirmisher','Tough','Scout','Spy','Constrictor Snake','Kuo-toa','Reef Shark','Sahuagin Warrior','Crocodile','Gray Ooze','Pirate','Giant Octopus','Wererat','Bandit Captain','Mimic','Ochre Jelly','Sea Hag','Merrow','Sahuagin Priest','Hunter Shark','Doppelganger','Water Weird','Tough Boss','Chuul','Otyugh','Swarm of Cranium Rats','Gladiator','Water Elemental','Giant Shark','Sahuagin Baron','Pirate Captain','Kuo-toa Archpriest','Assassin','Mage','Blackguard','Champion','Aboleth'],
  titulos:['Os Armazéns de {n}','O Cais de {n}','As Docas de {n}'],
  titulo:'pessoa', viloes:['Capitã Morgana Sal-Negro','o Mestre do Porto Velasco','Gorlak, o Estivador','a Viúva do Farol','Silas Rede-Rota','o Contramestre Brann'],
  lugares:['o Cais Sete','o Porto Cinzento','o Armazém da Companhia Real','a Doca dos Afogados','o Molhe Velho'], apelidos:['a Coisa do Porão','o Terror da Maré','a Boca do Cais','o Rei dos Ratos-do-Porto'],
  ganchos:{pessoa:['Navios descarregam à noite no armazém de {V}, {b}, e as caixas fazem barulho por dentro.','Estivadores somem nas docas. Os que sobram trabalham calados para {V}, {b}.','A guarda do porto pede ajuda para pegar {V}, {b}, que usa os armazéns para contrabando de armas.'],
   fera:['Algo sobe da água e arrasta os vigias d{L}. Os pescadores chamam a criatura de {Vs}; pelos relatos, é {b}.','Um navio atracou n{L} sem tripulação. No porão estava {b}, que agora os estivadores chamam de {Vs}.','Os ratos fugiram dos armazéns d{L}: lá dentro mora {b} conhecido como {Vs}.']},
  salas:['Armazém de grãos','Depósito de barris','Galpão de cordas e velas','Cais de carga','Escritório do mestre do porto','Doca seca','Estaleiro','Pátio de guindastes','Casa de pesagem','Porão alagado','Taverna do cais','Depósito alfandegário'],
  chefe:['Navio de {n}','Escritório secreto de {n}','Armazém particular de {n}'],
  entrada:['O portão do cais está trancado, mas uma tábua solta na cerca deixa passar uma pessoa de cada vez.','Um barco a remo encosta numa escada de ferro coberta de cracas que sobe para o cais.','O portão de carga de um armazém está entreaberto; lá dentro, só escuridão e cheiro de peixe.'],
  detalhes:['Caixas empilhadas até o teto, marcadas com selos de outros reinos.','Redes de pesca penduradas para secar.','Um guindaste de madeira range com o vento.','Barris de rum com a tampa arrombada.','Tábuas podres deixam ver a água escura lá embaixo.','Cordas grossas enroladas no chão.','Uma âncora enorme encostada na parede.','Gaiolas vazias com penas e escamas no fundo.','Um livro de cargas aberto sobre um balcão, com páginas arrancadas.','Gaivotas brigam por restos de peixe.'],
  sentidos:['Cheiro de sal, alcatrão e peixe podre.','Ondas batendo nas estacas do cais.','O ranger das tábuas e das cordas.','Um sino de navio toca na neblina.','Gritos de gaivotas e de estivadores.','A neblina do mar deixa tudo úmido e frio.']}
};
/* tabelas dos cenários urbanos (cidade e prédios); {k} = número de outra área/sala */
const ARMADILHAS_URB = [
 {nome:'Alçapão no assoalho', gat:'Tábua solta no piso', ef:'O chão se abre sobre o porão. Destreza CD {sv}: falha, a criatura cai 3 m, sofre {leve} de dano Contundente e fica Caída.'},
 {nome:'Besta armada', gat:'Fio preso à maçaneta', ef:'Um virote dispara de um móvel. Destreza CD {sv}: falha, {dano} de dano Perfurante.'},
 {nome:'Veneno de contato', gat:'Tocar na maçaneta ou no corrimão', ef:'Uma pasta quase invisível cobre o metal. Constituição CD {sv}: falha, {leve} de dano Venenoso e a criatura fica Envenenada por 1 hora.'},
 {nome:'Estante que tomba', gat:'Puxar o objeto errado da prateleira', ef:'Uma estante pesada desaba. Destreza CD {sv}: falha, {dano} de dano Contundente e a criatura fica Caída.'},
 {nome:'Lustre que despenca', gat:'Pisar na tábua presa à corda do lustre', ef:'O lustre cai sobre um quadrado de 3 m. Destreza CD {sv}: falha, {dano} de dano Contundente; sucesso, metade.'},
 {nome:'Barril de pólvora alquímica', gat:'Abrir a porta com uma chama acesa por perto', ef:'Uma explosão num raio de 3 m. Destreza CD {sv}: falha, {dano} de dano Ígneo; sucesso, metade.'},
 {nome:'Sinos de alarme', gat:'Fio fino esticado na passagem', ef:'Sinos tocam por toda parte. Quem está no local {k} vem ver o que houve e chega em 1d4 rodadas.'},
 {nome:'Agulha na fechadura', gat:'Tentar abrir a fechadura sem desarmar', ef:'Uma agulha espeta a mão. Constituição CD {sv}: falha, {leve} de dano Venenoso e Envenenado por 1 hora.'},
 {nome:'Gás sonífero', gat:'Abrir a gaveta ou o baú', ef:'Um gás enche o cômodo. Constituição CD {sv}: falha, a criatura fica Inconsciente por 1 minuto ou até sofrer dano.'}
];
const MISTERIOS_URB = [
 'Um mendigo cego sabe tudo o que acontece por aqui. Por 1 PO, ou um gesto de bondade, ensina o caminho até o local {k} e conta um hábito de {n}.',
 'Um retrato tem olhos que seguem o grupo. Inteligência (Investigação) CD {det} encontra um compartimento atrás da moldura com {pouco}.',
 'Uma carta lacrada foi esquecida sobre a mesa. Ela revela um segredo de {n}; Destreza (Prestidigitação) CD {det} abre o lacre sem deixar marcas.',
 'Um papagaio repete frases que ouviu aqui. Com um petisco e Carisma (Persuasão) CD {det}, ele repete a senha usada no local {k}.',
 'Um baú com fechadura de três rodas com símbolos. A combinação está num livro de contas no local {k}. Com a combinação errada, uma agulha: Constituição CD {sv} ou {leve} de dano Venenoso.',
 'Uma criança perdida chora num canto. Se o grupo a levar para casa, a família conta onde {n} costuma se esconder.',
 'Um cravo toca sozinho uma melodia triste. Quem tocar a música até o fim (Carisma (Atuação) CD {det}) acalma o fantasma, que mostra onde escondeu {pouco}.',
 'Um quadro de avisos com cartazes de "procurado". Um deles mostra um capanga de {n}, visto pela última vez no local {k}.',
 'Um guarda oferece fazer vista grossa por 10 PO. Role 1d6: par, ele cumpre a palavra; ímpar, avisa os capangas de {n}.',
 'Uma passagem pelos telhados leva ao local {k}. Força (Atletismo) CD {det} para saltar entre os prédios; falha, a criatura cai e sofre {leve} de dano Contundente.'
];
const DESCANSOS_URB = ['Um quarto alugado com tranca na porta. O grupo pode fazer um Descanso Curto sem ser incomodado.','Uma capela de bairro com um sacerdote que não faz perguntas.','Um sótão empoeirado, esquecido pelos moradores.','A casa de um aliado, que oferece comida quente e 1d4 rações.'];
const PISTAS_URB = ['Pegadas de lama levam para o local {k}.','Um bilhete amassado menciona um ponto fraco de {n}.','Uma bolsa esquecida atrás de um móvel guarda {pouco}.','Nada além de poeira e móveis velhos.','Um rabisco na parede avisa: "não vá ao local {k}".'];


/* ================= tabelas genéricas ================= */
const TIPOS = {entrada:'Entrada',subida:'Escada (sobe)',descida:'Escada (desce)',combate:'Combate',chefe:'Chefe',armadilha:'Armadilha',tesouro:'Tesouro',misterio:'Mistério',descanso:'Descanso',vazia:'Vazia',secreta:'Secreta'};
const COMPORT = ['Estão dormindo; Destreza (Furtividade) CD {det} para passar sem acordá-los.','Montam guarda e atacam ao primeiro sinal de intrusos.','Discutem sobre a divisão de um saque; podem ser negociados.','Estão distraídos com outra coisa; os personagens têm Vantagem na Iniciativa.','Preparam uma emboscada perto da porta: Sabedoria (Percepção) CD {det} para notar.','Patrulham entre esta sala e a sala {k}.','Estão feridos por um combate recente (metade dos Pontos de Vida).','Guardam um prisioneiro acorrentado.','Executam um ritual; interrompê-lo é prioridade deles.','Fogem para avisar o chefe se a luta ficar ruim.'];
const COMPORT_URB = COMPORT.map(x=>x.replace('esta sala e a sala','este local e o local'));
const COMPORT_AB = COMPORT.map(x=>x.replace('perto da porta','atrás da vegetação ou das pedras').replace('esta sala e a sala','esta área e a área').replace('acorrentado','amarrado'));
const ARMADILHAS = [
 {nome:'Fosso com estacas', gat:'Placa de pressão no meio da sala', ef:'O chão se abre. Destreza CD {sv}: sucesso, a criatura se agarra à borda; falha, cai sobre estacas e sofre {dano} de dano Perfurante.'},
 {nome:'Dardos envenenados', gat:'Fio esticado perto da porta', ef:'Dardos saem das paredes. Destreza CD {sv}: falha, {leve} de dano Perfurante e Constituição CD {sv} ou fica Envenenado por 1 hora.'},
 {nome:'Lâmina pendular', gat:'Ladrilho solto no corredor central', ef:'Uma lâmina desce do teto. Destreza CD {sv}: falha, {dano} de dano Cortante; sucesso, metade.'},
 {nome:'Bloco que despenca', gat:'Abrir a porta oposta', ef:'Um bloco de pedra cai do teto. Destreza CD {sv}: falha, {dano} de dano Contundente e a criatura fica Caída.'},
 {nome:'Runa de fogo', gat:'Pisar sobre a runa gravada no chão', ef:'Chamas explodem num raio de 3 m. Destreza CD {sv}: falha, {dano} de dano Ígneo; sucesso, metade.'},
 {nome:'Gás sonífero', gat:'Abrir o baú ou a urna da sala', ef:'Um gás enche a sala. Constituição CD {sv}: falha, a criatura fica Inconsciente por 1 minuto ou até sofrer dano.'},
 {nome:'Agulha na fechadura', gat:'Tentar abrir a fechadura sem desarmar', ef:'Uma agulha espeta a mão. Constituição CD {sv}: falha, {leve} de dano Venenoso e Envenenado por 1 hora.'},
 {nome:'Teto que desce', gat:'Fechar a porta de entrada', ef:'As portas trancam e o teto desce. Cada criatura sofre {leve} de dano Contundente no fim de cada rodada até alguém travar o mecanismo: Força (Atletismo) CD {sv}.'},
 {nome:'Glifo de relâmpago', gat:'Tocar no objeto em exposição', ef:'Um raio salta para quem tocou. Destreza CD {sv}: falha, {dano} de dano Elétrico; sucesso, metade.'},
 {nome:'Rede com sino', gat:'Fio esticado na entrada', ef:'Uma rede cai sobre 3 m quadrados. Destreza CD {sv}: falha, a criatura fica Impedida (Força (Atletismo) CD {sv} para escapar). O sino alerta a sala {k}.'},
 {nome:'Jato de ácido', gat:'Mover a estátua ou a alavanca', ef:'Bicos nas paredes cospem ácido. Destreza CD {sv}: falha, {dano} de dano Ácido; sucesso, metade.'},
 {nome:'Rampa escorregadia', gat:'Placa de pressão na descida', ef:'Os degraus viram uma rampa. Destreza CD {sv}: falha, a criatura escorrega até o fundo, sofre {leve} de dano Contundente e fica Caída.'}
];
/* armadilhas de corredor: mesmas armadilhas das salas, com gatilho de corredor */
const GAT_CORR = {'Fosso com estacas':'Placa de pressão no meio do corredor','Dardos envenenados':'Fio esticado na altura do tornozelo','Lâmina pendular':'Ladrilho solto no corredor','Bloco que despenca':'Pedra solta no piso do corredor','Runa de fogo':'Pisar sobre a runa gravada no chão','Rede com sino':'Fio esticado no corredor','Jato de ácido':'Placa de pressão junto à parede','Rampa escorregadia':'Placa de pressão numa descida do corredor'};
const ARMADILHAS_CORR = ARMADILHAS.filter(a=>GAT_CORR[a.nome]).map(a=>({...a, gat:GAT_CORR[a.nome]}));
/* armadilhas do Homebrew (HB_ARM, preenchida por aplicarHb) entram no fim da lista dos temas escolhidos;
   as marcadas "só nas salas" não vão para os corredores. Sem homebrew, as listas são as de sempre (masmorras iguais pela semente). */
const armSalas = tema => { const base = TEMAS[tema].aberto ? ARMADILHAS_AB : TEMAS[tema].urbano ? ARMADILHAS_URB : ARMADILHAS, hb = HB_ARM.filter(a=>a.temas.includes(tema)); return hb.length ? base.concat(hb) : base; };
const armCorrDe = tema => { const base = TEMAS[tema].aberto ? ARMADILHAS_AB : TEMAS[tema].urbano ? ARMADILHAS_URB : ARMADILHAS_CORR, hb = HB_ARM.filter(a=>!a.soSalas && a.temas.includes(tema)); return hb.length ? base.concat(hb) : base; };
/* armadilha sorteada: gatilho próprio (ou o pedido), efeito com {sv}/{dano}/{leve}/{det} trocados; CD do homebrew, se tiver, senão a da faixa de nível */
const armDe = (a, ctx, gat) => ({nome:a.nome, gatilho:gat || a.gat, efeito:fill(a.ef, ctx), det:a.cd || ctx.det, ...(a.des ? {desarmar:a.des} : {})});
/* perigos (bolor, limo, gelo fino...): só existem no Homebrew (HB_PER, preenchida por aplicarHb). Sorteados por último, com rng próprio,
   então o resto da masmorra não muda; sem perigo do tema, nada é sorteado. Chance por sala e por corredor; no máximo 1 a cada 4 salas e 1 a cada 6 corredores. */
const PER_SALA = .1, PER_CORR = .08;
const perDe = (p, ctx) => ({nome:p.nome, desc:p.desc, efeito:fill(p.ef, ctx), det:p.cd || ctx.det, ...(p.lidar ? {lidar:p.lidar} : {})});
/* chance de armadilha por corredor, conforme a quantidade de tesouro (campo Itens mágicos); nunca mais de 2 a cada 5 corredores
   (o dobro desde 23/12, pedido do usuário depois das armadilhas no mapa) */
const ARM_CORR = {poucos:.16, normal:.24, muitos:.32, fartura:.4};
/* campo aberto: armadilhas, mistérios, descansos, pistas e comportamentos sem paredes nem portas */
const ARMADILHAS_AB = [
 {nome:'Fosso camuflado', gat:'Folhas e galhos cobrem um buraco no caminho', ef:'Destreza CD {sv}: falha, a criatura cai 3 m num fosso com estacas e sofre {dano} de dano Perfurante.'},
 {nome:'Laço de caçador', gat:'Laço escondido sob as folhas', ef:'Uma corda prende o tornozelo e ergue a criatura de cabeça para baixo. Destreza CD {sv}: falha, ela fica Impedida e pendurada a 3 m do chão até cortar a corda (CA 10, 5 PV) ou passar em Força (Atletismo) CD {sv}.'},
 {nome:'Armadilha de urso', gat:'Mandíbula de ferro escondida no capim', ef:'Destreza CD {sv}: falha, {leve} de dano Perfurante e a criatura fica Impedida; abrir a mandíbula exige Força (Atletismo) CD {sv}.'},
 {nome:'Tronco balançante', gat:'Fio esticado entre duas árvores ou rochas', ef:'Um tronco preso por cordas varre o caminho. Destreza CD {sv}: falha, {dano} de dano Contundente e a criatura fica Caída.'},
 {nome:'Flechas escondidas', gat:'Fio esticado na altura do tornozelo', ef:'Arcos escondidos disparam. Destreza CD {sv}: falha, {leve} de dano Perfurante; sucesso, metade.'},
 {nome:'Rede de caçador', gat:'Corda escondida no caminho', ef:'Uma rede cai do alto sobre 3 m quadrados. Destreza CD {sv}: falha, a criatura fica Impedida (Força (Atletismo) CD {sv} para escapar). Quem armou a rede, na área {k}, ouve o barulho.'},
 {nome:'Desmoronamento', gat:'Pedra de apoio solta na encosta', ef:'Pedras rolam do alto. Destreza CD {sv}: falha, {dano} de dano Contundente; sucesso, metade.'},
 {nome:'Espinhos envenenados', gat:'Arbusto espinhoso cobrindo a passagem', ef:'Constituição CD {sv}: falha, {leve} de dano Venenoso e a criatura fica Envenenada por 1 hora.'},
 {nome:'Lamaçal traiçoeiro', gat:'Chão firme só na aparência', ef:'A criatura afunda até a cintura e fica Impedida. A cada rodada, Força (Atletismo) CD {sv} para sair; depois de três falhas, ela afunda e começa a sufocar.'}
];
const MISTERIOS_AB = [
 'Um altar de pedra coberto de musgo recebe oferendas. Quem deixa algo de valor (10 PO ou mais) ganha uma bênção: Vantagem na próxima salvaguarda nesta aventura.',
 'Uma fonte cristalina brota de uma rocha. Quem bebe rola 1d4: 1, recupera 2d4 + 2 Pontos de Vida; 2, fica Envenenado por 1 hora; 3, ganha Visão no Escuro de 18 m por 1 hora; 4, nada acontece.',
 'Um corvo falante repete frases que ouviu de quem passou por aqui; Carisma (Persuasão) CD {det} para ele contar o que viu na área {k}.',
 'Um viajante ferido pede ajuda. Ele conhece um atalho até a área {k}, mas pode ser um espião (role 1d6: par, aliado; ímpar, traidor).',
 'Uma estátua tombada aponta para a área {k}. Inteligência (História) CD {det} reconhece o herói retratado e revela uma fraqueza de {n}.',
 'Cogumelos em círculo marcam um anel de fadas. Quem entra faz Sabedoria CD {sv} ou fica Enfeitiçado por 1 minuto e ouve uma barganha feérica em troca de uma lembrança querida.',
 'Três pedras com runas guardam {pouco} enterrado. Inteligência (Arcanismo) CD {det} lê o aviso: quem cavar sem pedir licença sofre {leve} de dano Necrótico.',
 'Uma árvore oca, ou uma fenda na rocha, guarda um esconderijo de caçadores: Sabedoria (Percepção) CD {det} encontra {pouco}.',
 'Um círculo de pedras antigas zumbe ao anoitecer. Quem passa a noite dentro dele sonha com o covil de {n}: Vantagem em testes para rastrear o chefe.',
 'Pegadas enormes cruzam a área. Sabedoria (Sobrevivência) CD {det} mostra que vêm da área {k} e que a criatura passa por aqui todo dia ao amanhecer.'
];
const DESCANSOS_AB = ['Uma clareira escondida por arbustos densos. O grupo pode fazer um Descanso Curto sem ser incomodado.','Uma gruta rasa e seca, fácil de vigiar.','Um riacho de água limpa e frutas silvestres; ninguém passa fome aqui.','Restos de um acampamento de aventureiros, com 1d4 rações e um kit de curandeiro com 3 usos.'];
const PISTAS_AB = ['Pegadas recentes levam para a área {k}.','Um diário rasgado, preso num galho, menciona um ponto fraco de {n}.','Os restos de um viajante ainda carregam {pouco}.','Só o vento e o canto dos pássaros.','Um aviso entalhado numa árvore: "não sigam para a área {k}".'];
const MISTERIOS = [
 'Uma estátua de mãos estendidas segura uma tigela vazia. Quem deixa nela uma oferenda de valor (10 PO ou mais) recebe uma bênção: Vantagem na próxima salvaguarda dentro desta masmorra.',
 'Quatro alavancas na parede, cada uma com um símbolo (sol, lua, estrela, olho). A ordem certa está num mural da sala {k} (Inteligência (Investigação) CD {det}). A ordem errada dispara um alarme.',
 'Uma fonte de água prateada. Quem bebe rola 1d4: 1, recupera 2d4 + 2 Pontos de Vida; 2, fica Envenenado por 1 hora; 3, ganha Visão no Escuro de 18 m por 1 hora; 4, nada acontece.',
 'Um espelho de corpo inteiro mostra os personagens alguns segundos no futuro. Uma vez por dia, quem o toca pode fazer ao mestre uma pergunta de sim ou não.',
 'Um tabuleiro de xadrez gigante com peças de pedra. Vencer uma partida (três testes resistidos de Inteligência) abre um compartimento com {pouco}.',
 'Uma porta sem fechadura com um enigma gravado: "Quanto mais se tira, maior fica." A resposta, dita em voz alta, abre a porta: um buraco.',
 'Uma placa com runas antigas. Inteligência (Arcanismo) CD {det} revela a palavra de comando que desativa a armadilha mais próxima.',
 'Um prisioneiro acorrentado implora por liberdade. Ele conhece o caminho até a sala {k}, mas pode ser um traidor (role 1d6: par, aliado; ímpar, traidor).',
 'Três baús idênticos. Um tem {pouco}, outro está vazio, e o terceiro tem uma agulha envenenada (Constituição CD {sv} ou {leve} de dano Venenoso).',
 'Uma esfera de Escuridão mágica preenche metade da sala. De dentro dela, uma voz oferece uma barganha em troca de uma lembrança querida.',
 'Um mural mostra a planta desta masmorra. Sabedoria (Percepção) CD {det} encontra a marca de uma porta secreta na parede {sdir} da sala {ks}.',
 'O chão é um mosaico de ladrilhos claros e escuros. Pisar só nos claros é seguro; pisar num escuro causa {leve} de dano Elétrico (Destreza CD {sv} para metade).'
];
const DESCANSOS = ['Um nicho seco e escondido. O grupo pode fazer um Descanso Curto sem ser incomodado.','Uma pequena capela ainda consagrada; mortos-vivos e Infernais evitam entrar.','Uma porta grossa que tranca por dentro e uma fonte de água limpa.','Restos de um acampamento de aventureiros, com 1d4 rações e um kit de curandeiro com 3 usos.'];
/* escadas entre andares */
const MAX_ANDARES = 5;
const DESCIDA_NOMES = ['Escadaria para as profundezas','Poço com escada em espiral','Rampa que desce','Degraus gastos para baixo','Alçapão com escada'];
const DESCIDA_DESC = ['Uma escada estreita desce para a escuridão do andar {a2}; o ar que sobe é mais frio.','Degraus de pedra em espiral descem para o andar {a2}. Há marcas de garras nos primeiros.','Uma rampa íngreme, escorregadia de umidade, leva ao andar {a2}.','Um alçapão pesado, já entreaberto, revela uma escada de ferro que desce ao andar {a2}.'];
const SUBIDA_DESC = ['A escada que vem do andar {a1} termina aqui, num patamar de pedra rachada.','Os degraus vindos do andar {a1} acabam numa câmara baixa; o eco dos passos demora a sumir.','Aqui chega a passagem do andar {a1}. Quem desce encontra o ar mais pesado e quente.'];
const GUARDA_ESCADA = 'Guardam a passagem para o andar {a2} e não deixam ninguém descer.';
/* sala do tipo Armadilha com monstros (pedido de 23/12): eles sabem da armadilha e lutam em volta dela */
const ARM_GUARDA = ['Conhecem a armadilha e lutam para empurrar os personagens para cima dela.',
  'Esperam do outro lado da armadilha e atacam quem ficar preso ou cair nela.',
  'Foram postos aqui para vigiar a armadilha; um deles tenta rearmá-la depois que ela dispara.',
  'Caíram na própria armadilha há pouco: estão feridos, furiosos e atacam o primeiro que aparecer.',
  'Usam a armadilha como isca: deixam algo brilhante à vista, bem em cima do gatilho, e atacam quando alguém se aproxima.'];
const SECRETA_NOMES = ['Câmara oculta','Cofre esquecido','Esconderijo secreto','Sala selada','Santuário escondido','Depósito escondido'];
const SECRETA_DESC = ['O ar está parado, como se ninguém entrasse aqui há décadas.','Uma camada grossa de pó cobre tudo, sem nenhuma pegada.','As paredes têm entalhes mais antigos que o resto da masmorra.','Alguém guardou aqui o que não queria que fosse achado.','Prateleiras e baús foram arrumados com cuidado, longe dos olhos de todos.'];
const SECRETA_GUARDA = ['Guardam o esconderijo e atacam qualquer um que entre.','Estão presos aqui há muito tempo e atacam por fome.','Dormem junto ao tesouro; Destreza (Furtividade) CD {det} para passar sem acordá-los.','Foram deixados aqui para proteger o tesouro e não sabem que o antigo dono morreu.'];
const PISTA_SECRETA = 'Marcas de arrasto vão até a parede {sdir} e somem sob ela: há uma porta secreta ali (Sabedoria (Percepção) CD {det} para encontrar).';
const PISTAS = ['Pegadas recentes levam para a sala {k}.','Um diário rasgado menciona um ponto fraco de {n}.','Os restos de um aventureiro ainda carregam {pouco}.','Nada além de poeira e ecos.','Um aviso riscado na parede: "não abram a sala {k}".'];

/* tesouro */
/* gemas por valor (regras de 2024: as mesmas faixas e pedras do livro do mestre, nomes em português) */
const GEMAS = {10:['Azurita','Ágata listrada','Quartzo azul','Ágata-olho','Hematita','Lápis-lazúli','Malaquita','Ágata musgo','Obsidiana','Rodocrosita','Olho de tigre','Turquesa'],
  50:['Heliotrópio','Cornalina','Calcedônia','Crisoprásio','Citrino','Jaspe','Pedra-da-lua','Ônix','Quartzo','Sardônica','Quartzo rosa estrelado','Zircão'],
  100:['Âmbar','Ametista','Crisoberilo','Coral','Granada','Jade','Azeviche','Pérola','Espinélio','Turmalina'],
  500:['Alexandrita','Água-marinha','Pérola negra','Espinélio azul','Peridoto','Topázio'],
  1000:['Opala negra','Safira azul','Esmeralda','Opala de fogo','Opala','Rubi-estrela','Safira-estrela','Safira amarela'],
  5000:['Safira negra','Diamante','Jacinto','Rubi']};
/* obras de arte por valor (as cinco faixas de 2024; descrições inventadas, não as do livro) */
const ARTE = {25:['Cálice de prata','Estatueta de marfim','Pulseira de ouro','Espelho de bronze emoldurado','Castiçal de estanho com figuras de lobos','Fivela de prata com runas antigas','Pente de casco de tartaruga com aro de cobre','Miniatura pintada de um navio'],
  250:['Coroa de prata simples','Pente de ouro com pedras','Estatueta de jade','Tapeçaria fina','Leque de seda com varetas de marfim','Vaso de porcelana pintado com garças','Caneca de prata com tampa lavrada','Mapa antigo em pergaminho iluminado'],
  750:['Ídolo de ouro maciço','Taça de ouro com rubis','Máscara cerimonial de ouro','Relicário de ouro com a mecha de cabelo de um santo','Ampulheta de cristal com areia de ouro','Sino cerimonial de bronze dourado','Cinto de elos de ouro com granadas'],
  2500:['Coroa de ouro com gemas','Anel de platina com safira','Tiara de diamantes','Espada cerimonial de prata com punho de jade','Globo celeste de prata com estrelas de diamante','Livro de orações com capa de ouro e esmalte','Estátua de bronze de um herói antigo'],
  7500:['Cetro de platina com esmeraldas','Trono portátil de ébano com incrustações de ouro','Mapa do mundo gravado numa placa de ouro','Coroa de platina de uma dinastia esquecida','Relógio de sol de ouro maciço com rubis','Máscara funerária de ouro e lápis-lazúli de um rei antigo']};
/* barras de comércio (regras de 2024): prata de 1 kg (10 PO), prata de 2,5 kg (25 PO), ouro de 2,5 kg (250 PO) */
const BARRAS = [[10, 'Barra de prata de 1 kg'], [25, 'Barra de prata de 2,5 kg'], [250, 'Barra de ouro de 2,5 kg']];
const ARMAS = ['Espada Longa','Machado de Batalha','Arco Longo','Adaga','Maça','Lança','Martelo de Guerra','Rapieira','Besta Leve','Espada Curta'];
const ARMADURAS = ['Cota de Malha','Couro Batido','Meia-Armadura','Brunea','Placas','Camisão de Malha'];
const ITENS = {
 comum:['Poção de Cura','Pergaminho de Magia (truque)','Pergaminho de Magia (1º círculo)','Espada Tocada pela Lua','Manto de Muitas Modas',
   'Poção de Escalada','Amuleto Mecânico','Chave Misteriosa','Rubi do Mago de Guerra','Vela das Profundezas','Grimório Durável'],
 incomum:['Poção de Cura Maior','{arma} +1','Escudo +1','Bolsa de Contenção','Botas Élficas','Manto Élfico','Capa de Proteção','Óculos da Noite','Varinha de Mísseis Mágicos','Manoplas de Poder Ogro','Pergaminho de Magia (2º círculo)','Pergaminho de Magia (3º círculo)','Corda de Escalada','Bastão Imóvel',
   'Poção de Respirar na Água','Poção de Força de Gigante da Colina','Poção de Resistência','Óleo Escorregadio','Elmo de Compreender Idiomas','Pedras Mensageiras','Lanterna da Revelação','Braceletes de Arquearia','Escudo Sentinela','Pedra da Sorte','Chapéu do Disfarce','Pérola do Poder'],
 rara:['Poção de Cura Superior','{arma} +2','{armadura} +1','Escudo +2','Anel de Proteção','Anel de Resistência','Amuleto da Saúde','Varinha de Bolas de Fogo','Cinto de Força de Gigante da Colina','Botas da Velocidade','Manto de Deslocamento','Pergaminho de Magia (4º círculo)','Pergaminho de Magia (5º círculo)',
   'Poção de Heroísmo','Poção de Força de Gigante de Pedra','Poção de Invisibilidade','Anel de Evasão','Anel de Ação Livre','Anel de Armazenar Magias','Botas de Levitação','Espada Língua Flamejante','Espada Matadora de Dragões','Varinha de Relâmpagos','Colar de Bolas de Fogo'],
 muitorara:['Poção de Cura Suprema','{arma} +3','{armadura} +2','Escudo +3','Anel de Regeneração','Cajado do Poder','Espada Dançante','Tapete Voador','Cinto de Força de Gigante de Fogo','Pergaminho de Magia (6º círculo)','Pergaminho de Magia (7º círculo)','Pergaminho de Magia (8º círculo)',
   'Poção de Velocidade','Poção de Voo','Poção de Força de Gigante das Nuvens','Anel de Telecinese','Espada Afiada','Varinha da Polimorfia','Bola de Cristal','Manual de Saúde Corporal','Manual de Exercício Benéfico','Tomo do Pensamento Claro'],
 lendaria:['Espada Vorpal','Manto de Invisibilidade','{armadura} +3','Anel de Três Desejos','Cajado dos Magos','Cinto de Força de Gigante da Tempestade','Pergaminho de Magia (9º círculo)',
   'Poção de Força de Gigante da Tempestade','Manto do Arquimago','Armadura de Invulnerabilidade','Defensora','Vingadora Sagrada','Anel de Invisibilidade']
};
/* itens acrescentados em 26/12 (dados-itens.js: livro de regras livre 5.2.1 e livro do mestre), pela raridade. artefato: só na lista de itens */
Object.entries(window.MESA_ITENS_RAR || {}).forEach(([r, L]) => { const A = ITENS[r] || (ITENS[r] = []); L.forEach(n => { if (!A.includes(n)) A.push(n); }); });
/* quantidade de itens mágicos (campo do formulário). chefe: soma no dado de itens do covil de 2024 (HOARD_ITENS; Normal = a tabela do livro);
   tes: garantidos + chance de mais um; ind: chance */
const ITEM_QTD = {
  poucos:{nome:'Poucos', chefe:-1, tes:[0,.25], ind:.08},
  normal:{nome:'Normal', chefe:0, tes:[0,.45], ind:.15},
  muitos:{nome:'Muitos', chefe:1, tes:[1,.5], ind:.3},
  fartura:{nome:'Fartura', chefe:2, tes:[2,.6], ind:.5}
};
const RAR_NOME = {comum:'comum',incomum:'incomum',rara:'raro',muitorara:'muito raro',lendaria:'lendário'};

/* lembrete dos itens mágicos: resumo próprio (regras de 2024 onde conhecidas). O mestre pode substituir o texto.
   I_(chave, sintonia, "Linha|Linha") — sintonia: '' (não exige) ou o texto de quem pode se sintonizar */
const ITEM_DESC = {};
function I_(k, sint, txt){ ITEM_DESC[k] = {sint, linhas:txt.split('|')}; }
(window.MESA_ITENS || []).forEach(a => I_(...a)); /* arquivo dados-regras.js */
/* "Espada Longa +1 · incomum" -> "Arma +1"; "Pergaminho de Magia (2º círculo)" -> "Pergaminho de Magia" */
function itemKey(txt){
  const nome = String(txt).split(' · ')[0].trim();
  if (ITEM_DESC[nome]) return nome;
  const ant = HB_ANT[nome.toLowerCase()]; if (ant && ITEM_DESC[ant]) return ant;
  const m = nome.match(/^(.+) \+([123])$/);
  if (m){ if (ARMAS.includes(m[1])) return 'Arma +'+m[2]; if (ARMADURAS.includes(m[1])) return 'Armadura +'+m[2]; }
  if (nome.startsWith('Pergaminho de Magia')) return 'Pergaminho de Magia';
  return null;
}
const itemSlug = k => 'item-'+String(k).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const linkItem = txt => itemKey(txt) ? `<button class="rl" data-act="item" data-it="${h(txt)}">${h(txt)}</button>` : h(txt);
/* raridade de cada item mágico pela faixa de nível: os pesos do d100 da tabela de raridades do livro do mestre de 2024
   (níveis 1–4: 01–54 comum, 55–91 incomum, 92–00 raro; 5–10: 01–30, 31–81, 82–98, 99–00 muito raro; 11–16: 01–11, 12–34, 35–70, 71–93, 94–00 lendário;
   17–20: 01–20 raro, 21–64 muito raro, 65–00 lendário). Antes (até 26/12) eram só duas raridades por faixa, sem saltos */
const RAR_TIER = {1:{comum:54, incomum:37, rara:9}, 2:{comum:30, incomum:51, rara:17, muitorara:2}, 3:{comum:11, incomum:23, rara:36, muitorara:23, lendaria:7}, 4:{rara:20, muitorara:44, lendaria:36}};
/* covil (tesouro do chefe), regras de 2024: valor total em PO pelo ND (o de 11–16 está impresso "8d8 × 10.000 (36.000)": vale a média, 8d8 × 1.000)
   e o dado de itens mágicos. O valor sai em moedas, gemas, obras de arte e barras de comércio */
const HOARD_PO = {1:[2, 4, 100], 2:[8, 10, 100], 3:[8, 8, 1000], 4:[6, 10, 10000]};
const HOARD_ITENS = {1:[1, 4, -1], 2:[1, 3, 0], 3:[1, 4, 0], 4:[1, 6, 0]};
const HOARD_GEMAS = {1:[10, 50], 2:[50, 100, 500], 3:[100, 500, 1000], 4:[1000, 5000]}, HOARD_ARTE = {1:[25], 2:[250, 750], 3:[750, 2500], 4:[2500, 7500]};

/* ================= gerador de mapa ================= */
/* v18: salas com o dobro de quadrados de cada lado (8–18 × 8–16); a grade dobrou junto. Cada quadrado = 1,5 m. */
const SIZES = {pequena:{w:80,h:60,n:[6,8],nome:'Pequena (6–8 salas)'}, media:{w:108,h:76,n:[10,13],nome:'Média (10–13 salas)'}, grande:{w:136,h:96,n:[15,19],nome:'Grande (15–19 salas)'}};
/* o caminho mais curto da entrada (sala 1) até o chefe passa por pelo menos esta fração das salas (entrada e chefe contam).
   Pedido do usuário em 2026-12-15. As salas secretas contam no total; portas secretas contam como fechadas. */
const CAMINHO_MIN = .8;
/* salas no caminho mais curto até o chefe, medido no desenho final: sala A liga com B quando dá para andar de uma até a outra
   por passagens (corredor, porta, rua) sem atravessar uma terceira sala. Porta secreta = fechada. */
function salasNoCaminho(m){
  const W = m.w, H = m.h, G = m.grid, rooms = m.rooms, N = rooms.length, boss = N-1-((m.secretas||[]).length);
  const fechada = new Set((m.doors||[]).filter(d=>d.t==='secreta').map(d=>d.y*W+d.x));
  const dono = new Int16Array(W*H).fill(-1);
  rooms.forEach((r,i)=>{ for (let y=r.y; y<r.y+r.h; y++) for (let x=r.x; x<r.x+r.w; x++) if (G[y*W+x]!=='0') dono[y*W+x]=i; });
  const anda = n => G[n]!=='0' && !fechada.has(n);
  const viz = rooms.map(()=>new Set());
  rooms.forEach((r,i)=>{
    const seen = new Uint8Array(W*H), fila = [];
    for (let y=r.y; y<r.y+r.h; y++) for (let x=r.x; x<r.x+r.w; x++){ const n=y*W+x; if (dono[n]===i && anda(n)){ seen[n]=1; fila.push(n); } }
    for (let q=0; q<fila.length; q++){ const c=fila[q], x=c%W, y=(c-x)/W;
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a=x+dx, b=y+dy, n=b*W+a; if (a<0||b<0||a>=W||b>=H||seen[n]||!anda(n)) continue; seen[n]=1;
        if (dono[n]>=0 && dono[n]!==i){ viz[i].add(dono[n]); continue; }
        fila.push(n); } }
  });
  const dist = {0:0}, f = [0];
  for (let q=0; q<f.length; q++){ const u=f[q]; if (u===boss) return dist[u]+1; for (const v of viz[u]) if (dist[v]===undefined){ dist[v]=dist[u]+1; f.push(v); } }
  return 0;
}
/* tenta de novo (com o mesmo sorteio seguindo) até o caminho até o chefe passar por CAMINHO_MIN das salas; a última tentativa vale sempre */
function comCaminhoLongo(gerar){ for (let t=0; t<200; t++){ const m = gerar(t===199); if (m) return m; } return null; }
/* ---- prédios (tema com predio:{...}): planta compacta, sem corredores. O retângulo do prédio é dividido em cômodos
   (divisão binária), com um salão grande que não se divide e alguns anexos saindo das paredes de fora. Cômodos vizinhos
   dividem a parede (1 quadrado) e se ligam por portas nela. O mapa tem o mesmo formato das masmorras (salas, portas,
   conexões, secretas) e mais "planta": os quadrados que são do prédio (cômodos e paredes), para o desenho. ---- */
function genPredio(rng, tamanho, tema, rngSec){ return comCaminhoLongo(ultima => genPredioUma(rng, tamanho, tema, rngSec, ultima)); }
function genPredioUma(rng, tamanho, tema, rngSec, ultima){
  const Z = SIZES[tamanho]||SIZES.media, P = TEMAS[tema].predio, alvo = rng.int(Z.n[0], Z.n[1]);
  const MIN = P.min||4, LADO = P.lado||7;
  /* docas: água de um lado do prédio (sul ou leste), com píeres saindo para ela */
  const agua = P.pieres ? rng.pick(['s','l']) : null;
  const nPier = P.pieres ? rng.int(P.pieres[0], P.pieres[1]) : 0;
  const nAnexo = Math.max(0, Math.min(alvo-4-nPier, rng.int(P.anexos[0], P.anexos[1]))), nMain = alvo-nAnexo-nPier;
  const area = nMain*(LADO+1)*(LADO+1)*1.15, asp = 1.3+rng.f()*.4;
  const FW = Math.max(2*MIN+3, Math.round(Math.sqrt(area*asp))), FH = Math.max(2*MIN+3, Math.round(area/Math.sqrt(area*asp)));
  /* retângulos com as paredes: x0 e x1 são colunas de parede; o cômodo fica entre elas */
  const iw = r => r.x1-r.x0-1, ih = r => r.y1-r.y0-1, ar = r => iw(r)*ih(r);
  /* píeres: tablados estreitos e compridos sobre a água, sem paredes (só o lado que encosta no prédio) */
  const PI = [];
  for (let t=0; PI.length<nPier && t<60; t++){
    const pw = rng.int(2,3), len = rng.int(9,13);
    let a;
    if (agua==='s'){ if (pw+4>FW) continue; const x0 = rng.int(1, FW-pw-2); a = {x0, x1:x0+pw+1, y0:FH, y1:FH+len+1}; }
    else { if (pw+4>FH) continue; const y0 = rng.int(1, FH-pw-2); a = {x0:FW, x1:FW+len+1, y0, y1:y0+pw+1}; }
    if (PI.some(b => a.x0<b.x1+3 && a.x1+3>b.x0 && a.y0<b.y1+3 && a.y1+3>b.y0)) continue;
    PI.push({...a, pier:true});
  }
  /* anexos: cômodos que saem das paredes de fora (deixam o contorno do prédio irregular); nunca do lado da água */
  const AX = [];
  for (let t=0; AX.length<nAnexo && t<80; t++){
    const lado = rng.pick(['n','s','l','o'].filter(l=>l!==agua)), aw = rng.int(MIN+1, MIN+4), ad = P.torres ? aw-1 : rng.int(MIN, MIN+2);
    let a;
    /* torres (fortaleza): anexos quase quadrados, encostados nas pontas de um lado do prédio */
    if (lado==='n' || lado==='s'){ if (aw+2>FW) continue; const x0 = P.torres ? rng.pick([0, FW-aw-1]) : rng.int(0, FW-aw-1); a = lado==='n' ? {x0, x1:x0+aw+1, y0:-ad-1, y1:0} : {x0, x1:x0+aw+1, y0:FH, y1:FH+ad+1}; }
    else { if (aw+2>FH) continue; const y0 = P.torres ? rng.pick([0, FH-aw-1]) : rng.int(0, FH-aw-1); a = lado==='o' ? {x0:-ad-1, x1:0, y0, y1:y0+aw+1} : {x0:FW, x1:FW+ad+1, y0, y1:y0+aw+1}; }
    if (AX.some(b => a.x0<b.x1+2 && a.x1+2>b.x0 && a.y0<b.y1+2 && a.y1+2>b.y0)) continue;
    AX.push(a);
  }
  /* o prédio principal é dividido até completar o número de cômodos (se não couber, o salão também se divide) */
  const nFora = AX.length+PI.length;
  const R = [{x0:0, y0:0, x1:FW, y1:FH}], media = (FW-1)*(FH-1)/(alvo-nFora);
  let salao = -1;
  const nSalas = () => R.filter(r=>!r.corr).length;
  for (let t=0; nSalas()<alvo-nFora && t<400; t++){
    let cand = R.map((_,i)=>i).filter(i=>i!==salao && !R[i].corr && (iw(R[i])>=2*MIN+1 || ih(R[i])>=2*MIN+1));
    if (!cand.length && salao>=0){ salao = -2; continue; }
    if (!cand.length) break;
    cand.sort((a,b)=>ar(R[b])-ar(R[a]));
    const i = rng.chance(.7) ? cand[0] : rng.pick(cand.slice(0, Math.max(1, Math.ceil(cand.length/2)))), r = R[i];
    /* salão: o primeiro cômodo com perto de 2x o tamanho médio fica inteiro */
    if (salao===-1 && ar(r)<=media*(P.salaoMax||2.6) && ar(r)>=media*1.5 && rng.chance(P.salaoP||.6)){ salao = i; continue; }
    const podeV = iw(r)>=2*MIN+1, podeH = ih(r)>=2*MIN+1;
    const vert = podeV && (!podeH || (iw(r)>ih(r)*1.15 ? true : ih(r)>iw(r)*1.15 ? false : rng.chance(.5)));
    const corte = (a, b, e=0) => Math.max(a+MIN+1, Math.min(b-MIN-1-e, Math.round(a+(b-a-e)*(.35+rng.f()*.3))));
    /* corredor (cripta): em áreas grandes, o corte vira um corredor de 1 ou 2 quadrados entre as duas metades */
    const cw = rng.chance(.55) ? 1 : 2;
    if (P.corredores && ar(r)>media*2.2 && (vert ? iw(r) : ih(r))>=2*MIN+cw+2 && rng.chance(P.corredores)){
      if (vert){ const s = corte(r.x0, r.x1, cw+1); R.splice(i, 1, {...r, x1:s}, {...r, x0:s, x1:s+cw+1, corr:true}, {...r, x0:s+cw+1}); }
      else { const s = corte(r.y0, r.y1, cw+1); R.splice(i, 1, {...r, y1:s}, {...r, y0:s, y1:s+cw+1, corr:true}, {...r, y0:s+cw+1}); }
      if (salao>i) salao+=2;
      continue;
    }
    if (vert){ const s = corte(r.x0, r.x1); R.splice(i, 1, {...r, x1:s}, {...r, x0:s}); }
    else { const s = corte(r.y0, r.y1); R.splice(i, 1, {...r, y1:s}, {...r, y0:s}); }
    if (salao>i) salao++;
  }
  if (salao<0) salao = -1;
  const nPrinc = R.length; R.push(...AX, ...PI);
  /* vizinhos: dividem um trecho de parede com pelo menos 1 quadrado livre dos dois lados */
  const viz = [];
  for (let a=0; a<R.length; a++) for (let b=a+1; b<R.length; b++){
    const A=R[a], B=R[b];
    if (A.x1===B.x0 || B.x1===A.x0){ const lo=Math.max(A.y0,B.y0)+1, hi=Math.min(A.y1,B.y1)-1; if (hi>=lo) viz.push({a, b, o:'h', x:A.x1===B.x0?A.x1:A.x0, lo, hi}); }
    if (A.y1===B.y0 || B.y1===A.y0){ const lo=Math.max(A.x0,B.x0)+1, hi=Math.min(A.x1,B.x1)-1; if (hi>=lo) viz.push({a, b, o:'v', y:A.y1===B.y0?A.y1:A.y0, lo, hi}); }
  }
  /* corredor com corredor: passagem aberta (sem porta) */
  const pai = R.map((_,i)=>i), raiz = i => pai[i]===i ? i : (pai[i] = raiz(pai[i]));
  const abertos = viz.filter(e=>R[e.a].corr && R[e.b].corr);
  abertos.forEach(e=>{ const A=raiz(e.a), B=raiz(e.b); if (A!==B) pai[A]=B; });
  /* entrada: cômodo do prédio principal na frente (parede de baixo; de cima, se a água estiver embaixo) */
  const frente = R.map((r,i)=>i).filter(i=>i<nPrinc && !R[i].corr && (agua==='s' ? R[i].y0===0 : R[i].y1===FH));
  const ent = rng.pick(frente.filter(i=>i!==salao).length ? frente.filter(i=>i!==salao) : frente.length ? frente : R.map((r,i)=>i).filter(i=>i<nPrinc && !R[i].corr));
  /* portas: um caminho longo da entrada até o chefe que passa por pelo menos CAMINHO_MIN dos cômodos (busca que prefere o vizinho
     com menos saídas livres, várias vezes, fica com o melhor); os cômodos que sobram viram becos presos a quem já está ligado.
     Corredores ligados entre si contam como um nó só. Atalhos e paredes desabadas só entram se não encurtarem o caminho. */
  const no = i => raiz(i), ehSala = n => !R[n].corr;
  const portasPoss = viz.filter(e=>!abertos.includes(e) && no(e.a)!==no(e.b));
  const nos = [...new Set(R.map((_,i)=>no(i)))], vizN = new Map(nos.map(n=>[n,[]]));
  portasPoss.forEach(e=>{ const A=no(e.a), B=no(e.b); vizN.get(A).push({v:B, e}); vizN.get(B).push({v:A, e}); });
  const nTot = R.filter(r=>!r.corr).length, alvoP = Math.ceil(nTot*CAMINHO_MIN), salasDe = p => p.filter(ehSala).length;
  let melhor = null;
  for (let t=0; t<150; t++){
    const p = [no(ent)], vis = new Set(p);
    for (;;){
      const ops = [...new Set(vizN.get(p[p.length-1]).map(x=>x.v).filter(v=>!vis.has(v)))]; if (!ops.length) break;
      const livres = v => new Set(vizN.get(v).map(x=>x.v).filter(w=>!vis.has(w))).size, mn = Math.min(...ops.map(livres));
      const c = rng.pick(t%3===2 ? ops : ops.filter(v=>livres(v)===mn)); p.push(c); vis.add(c);
    }
    while (p.length>1 && !ehSala(p[p.length-1])) p.pop();
    if (!melhor || salasDe(p) > salasDe(melhor)) melhor = p;
    if (salasDe(melhor) >= alvoP && t>=8) break;
  }
  if (salasDe(melhor) < alvoP && !ultima) return null;
  const usa = [], dentro = new Set(melhor), entre = (A,B) => portasPoss.filter(e=>(no(e.a)===A && no(e.b)===B) || (no(e.a)===B && no(e.b)===A));
  for (let k=1; k<melhor.length; k++) usa.push(rng.pick(entre(melhor[k-1], melhor[k])));
  for (let mudou=true; mudou;){ mudou = false;
    for (const n of rng.shuffle([...nos])){ if (dentro.has(n)) continue; const liga = vizN.get(n).filter(x=>dentro.has(x.v)); if (!liga.length) continue;
      usa.push(rng.pick(liga).e); dentro.add(n); mudou = true; } }
  const bossN = melhor[melhor.length-1];
  const caminhoOk = extra => { const ad = new Map(nos.map(n=>[n,[]])); [...usa, ...extra].forEach(e=>{ ad.get(no(e.a)).push(no(e.b)); ad.get(no(e.b)).push(no(e.a)); });
    const pai2 = new Map([[no(ent), null]]), f = [no(ent)];
    for (let q=0; q<f.length; q++){ const u=f[q]; if (u===bossN) break; for (const v of ad.get(u)) if (!pai2.has(v)){ pai2.set(v, u); f.push(v); } }
    let n = 0; for (let u=bossN; u!=null; u=pai2.get(u)) if (ehSala(u)) n++; return n >= Math.min(alvoP, salasDe(melhor)); };
  const resto = rng.shuffle(portasPoss.filter(e=>!usa.includes(e) && e.hi>e.lo)), atalhos = [];
  for (const e of resto){ if (atalhos.length >= Math.round(R.length*(P.atalhos||.2))) break; if (caminhoOk([...atalhos, e])) atalhos.push(e); }
  usa.push(...atalhos);
  /* paredes desabadas (ruínas): trechos de 2 ou 3 quadrados abertos entre vizinhos, cheios de escombros */
  const desab = [];
  if (P.desabadas) for (const e of resto.filter(e=>!usa.includes(e) && !R[e.a].pier && !R[e.b].pier)){ if (desab.length >= Math.round(alvo*P.desabadas)) break; if (caminhoOk([...desab, e])) desab.push(e); }
  abertos.push(...desab);
  const adj = R.map(()=>[]); [...usa, ...abertos].forEach(e=>{ adj[e.a].push(e.b); adj[e.b].push(e.a); });
  const order=[ent], depth={[ent]:0}; for (let q=0;q<order.length;q++){ const u=order[q]; for (const v of adj[u]) if (depth[v]===undefined){ depth[v]=depth[u]+1; order.push(v); } }
  const salasOrd = order.filter(i=>!R[i].corr);
  const boss = bossN;
  const ord = salasOrd.filter(i=>i!==boss).concat([boss]), remap = {}; ord.forEach((old,nw)=>remap[old]=nw);
  /* corredores ganham números depois das salas (só para o alcance) */
  const corrs = R.map((r,i)=>i).filter(i=>R[i].corr); corrs.forEach((old,k)=>remap[old]=ord.length+k);
  /* coordenadas do mapa: o prédio com 2 quadrados de folga em volta (para a faixa do lado de fora) */
  const mx = Math.min(...R.map(r=>r.x0)), my = Math.min(...R.map(r=>r.y0)), ox = 2-mx, oy = 2-my;
  const W = Math.max(...R.map(r=>r.x1))+ox+3, H = Math.max(...R.map(r=>r.y1))+oy+3;
  const g = new Uint8Array(W*H), planta = new Uint8Array(W*H);
  const PIER_NOMES = ['Píer de carga','Píer dos pescadores','Píer velho','Atracadouro','Píer da alfândega'];
  let rooms = ord.map(i=>{ const r=R[i], o={x:r.x0+ox+1, y:r.y0+oy+1, w:iw(r), h:ih(r)}; if (r.pier) o.nome = rng.pick(PIER_NOMES); return o; });
  /* planta: 1 = prédio (cômodos e paredes; do píer, só o tablado), 2 = água */
  R.forEach(r=>{ const d = r.pier ? 1 : 0; for (let y=r.y0+oy+d; y<=r.y1+oy-d; y++) for (let x=r.x0+ox+d; x<=r.x1+ox-d; x++) planta[y*W+x]=1; });
  if (agua) for (let y=0; y<H; y++) for (let x=0; x<W; x++) if (!planta[y*W+x] && (agua==='s' ? y>FH+oy : x>FW+ox)) planta[y*W+x]=2;
  rooms.forEach(r=>{ for (let y=r.y; y<r.y+r.h; y++) for (let x=r.x; x<r.x+r.w; x++) g[y*W+x]=1; });
  /* corredores: quadrados de passagem (2), como nas masmorras; onde um corredor encontra outro, a parede se abre */
  corrs.forEach(i=>{ const r=R[i]; for (let y=r.y0+oy+1; y<r.y1+oy; y++) for (let x=r.x0+ox+1; x<r.x1+ox; x++) g[y*W+x]=2; });
  const escombros = [];
  abertos.forEach(e=>{ let lo = e.lo, hi = e.hi;
    if (desab.includes(e)){ const L = Math.min(hi-lo+1, rng.int(2,3)); lo = rng.int(e.lo, e.hi-L+1); hi = lo+L-1; }
    for (let k=lo; k<=hi; k++){ const x = (e.o==='h' ? e.x : k)+ox, y = (e.o==='h' ? k : e.y)+oy; g[y*W+x]=2; if (desab.includes(e)) escombros.push(y*W+x); } });
  const livres = abertos.map(e=>[remap[e.a], remap[e.b]]);
  const portas = usa.map(e=>{ const k = e.hi-e.lo>=2 ? rng.int(e.lo+1, e.hi-1) : rng.int(e.lo, e.hi);
    const x = (e.o==='h' ? e.x : k)+ox, y = (e.o==='h' ? k : e.y)+oy; g[y*W+x]=2;
    const t = rng.weighted({normal:70,trancada:14,secreta:8,emperrada:8});
    return {x, y, o:e.o, t: R[e.a].pier || R[e.b].pier ? 'normal' : t, a:remap[e.a], b:remap[e.b]}; });
  /* ligações entre salas: porta direta ou pelo mesmo corredor */
  const NS = ord.length, conex = portas.filter(p=>p.a<NS && p.b<NS).map(p=>({a:p.a, b:p.b}));
  /* alcance pelos cômodos e corredores, sem as portas bloqueadas */
  const vizinhos = (bloq, u) => { const out = []; portas.forEach((p,k)=>{ if (!bloq.has(k)){ if (p.a===u) out.push(p.b); else if (p.b===u) out.push(p.a); } });
    livres.forEach(([a,b])=>{ if (a===u) out.push(b); else if (b===u) out.push(a); }); return out; };
  const alcance = (bloq, de=0) => { const vis = new Set([de]), f=[de];
    while (f.length){ const u=f.pop(); for (const v of vizinhos(bloq,u)) if (!vis.has(v)){ vis.add(v); f.push(v); } }
    return vis; };
  const saltos = (bloq, a, b) => { const dist={[a]:0}, f=[a]; for (let q=0;q<f.length;q++){ const u=f[q]; if (u===b) return dist[u];
    for (const v of vizinhos(bloq,u)) if (dist[v]===undefined){ dist[v]=dist[u]+1; f.push(v); } } return Infinity; };
  const nVis = vis => [...vis].filter(v=>v<NS).length;
  const bloq = new Set();
  /* porta secreta só em atalho de verdade: sem ela tudo continua alcançável e o outro caminho dá pelo menos 3 cômodos */
  portas.forEach((p,k)=>{ if (p.t!=='secreta') return; bloq.add(k); if (nVis(alcance(bloq))<NS || saltos(bloq,p.a,p.b)<3){ bloq.delete(k); p.t='normal'; } });
  /* confere no desenho final: o caminho mais curto até o chefe passa por CAMINHO_MIN das salas */
  if (!ultima && salasNoCaminho({w:W, h:H, grid:Array.from(g).join(''), doors:portas, rooms, secretas:[]}) < alvoP) return null;
  let secretas = [];
  if (rngSec){
    const ultima = rooms.length-1;
    const qtd = tamanho==='grande' ? rngSec.int(1,2) : tamanho==='pequena' ? (rngSec.chance(.5)?1:0) : (rngSec.chance(.75)?1:0);
    for (let q=0; q<qtd; q++){
      const cand = [];
      portas.forEach((p,k)=>{ if (p.t==='secreta') return; bloq.add(k); const vis = alcance(bloq); bloq.delete(k);
        const fora = rooms.map((_,i)=>i).filter(i=>!vis.has(i) && !secretas.some(x=>x.sala===i));
        if (fora.length===1 && fora[0]!==0 && fora[0]!==ultima && !rooms[fora[0]].nome) cand.push({k, sala:fora[0]}); });
      const c = rngSec.pick(cand); if (!c) break;
      portas[c.k].t='secreta'; bloq.add(c.k); secretas.push({sala:c.sala, x:portas[c.k].x, y:portas[c.k].y});
    }
    if (secretas.length){
      const sec = secretas.map(x=>x.sala), o2 = rooms.map((_,i)=>i).filter(i=>!sec.includes(i)).concat(sec);
      const novo = {}; o2.forEach((old,nw)=>novo[old]=nw);
      rooms = o2.map(i=>rooms[i]);
      conex.forEach(c=>{ c.a=novo[c.a]; c.b=novo[c.b]; });
      secretas = secretas.map(x=>({...x, sala:novo[x.sala]}));
    }
  }
  /* paredes em diagonal (cantos cortados, como as janelas salientes): nos dois cantos de fora de parte dos anexos
     e, às vezes, num canto do prédio. x,y = quadrado de parede do canto; q = qual canto (no, ne, so, se); s = tamanho do corte */
  const chanfros = [], ent0 = ord[0];
  AX.forEach(a=>{ if (!rng.chance(P.torres ? 1 : .65)) return;
    const s = Math.max(2, Math.min(4, Math.round(Math.min(iw(a), ih(a))*.55)));
    const qs = a.y1===0 ? ['no','ne'] : a.y0===FH ? ['so','se'] : a.x1===0 ? ['no','so'] : ['ne','se'];
    qs.forEach(q=>chanfros.push({x:(q[1]==='o' ? a.x0 : a.x1)+ox, y:(q[0]==='n' ? a.y0 : a.y1)+oy, q, s})); });
  [['no',0,0],['ne',FW,0],['so',0,FH],['se',FW,FH]].forEach(([q,x,y])=>{
    if (!rng.chance(.3)) return; const s = rng.int(2,3);
    if ((agua==='s' && q[0]==='s') || (agua==='l' && q[1]==='e')) return;
    if (R.slice(nPrinc).some(b => x>=b.x0-s-2 && x<=b.x1+s+2 && y>=b.y0-s-2 && y<=b.y1+s+2)) return;
    const k = R.findIndex((r,i)=>i<nPrinc && !r.corr && (q[1]==='o' ? r.x0===0 : r.x1===FW) && (q[0]==='n' ? r.y0===0 : r.y1===FH));
    if (k<0 || k===ent0 || iw(R[k])<s+3 || ih(R[k])<s+3) return;
    chanfros.push({x:x+ox, y:y+oy, q, s}); });
  return {w:W, h:H, grid:Array.from(g).join(''), planta:Array.from(planta).join(''), chanfros, escombros, doors:portas.map(({x,y,o,t})=>({x,y,o,t})), rooms, conex, secretas};
}
function genMap(rng, tamanho, tema, rngSec){
  if (TEMAS[tema] && TEMAS[tema].predio) return genPredio(rng, tamanho, tema, rngSec);
  return comCaminhoLongo(ultima => genMapUma(rng, tamanho, tema, rngSec, ultima));
}
function genMapUma(rng, tamanho, tema, rngSec, ultima){
  const Z = SIZES[tamanho]||SIZES.media, W=Z.w, H=Z.h, alvo=rng.int(Z.n[0],Z.n[1]);
  const aberto = !!(TEMAS[tema] && TEMAS[tema].aberto); /* campo aberto: sem portas, clareiras arredondadas */
  const largas = (TEMAS[tema] && TEMAS[tema].ruasLargas) || 0;
  const g = new Uint8Array(W*H); let rooms=[];
  for(let a=0; a<900 && rooms.length<alvo; a++){
    const w=rng.int(8,18), hh=rng.int(8,16), x=rng.int(1,W-w-1), y=rng.int(1,H-hh-1);
    if (rooms.some(r => x<r.x+r.w+3 && x+w+3>r.x && y<r.y+r.h+3 && y+hh+3>r.y)) continue;
    rooms.push({x,y,w,h:hh});
  }
  const cen = r => [r.x+(r.w>>1), r.y+(r.h>>1)];
  const dist = (a,b) => { const [p,q]=cen(a),[s,t]=cen(b); return Math.hypot(p-s,q-t); };
  /* entrada = sala mais perto da borda */
  let ent=0, bd=1e9; rooms.forEach((r,i)=>{ const d=Math.min(r.x, r.y, W-(r.x+r.w), H-(r.y+r.h)); if(d<bd){bd=d; ent=i;} });
  /* caminho longo até o chefe: da entrada, vai sempre para uma das salas livres mais perto (uma sequência que passa por todas);
     até 1 - CAMINHO_MIN das salas saem da sequência e viram becos presos a uma vizinha (podem virar salas secretas).
     O chefe fica no fim da sequência. Atalhos (ciclos) só entram se não encurtarem o caminho abaixo de CAMINHO_MIN. */
  const N = rooms.length, alvoP = Math.ceil(N*CAMINHO_MIN);
  const cadeia = [ent], livres = rooms.map((_,i)=>i).filter(i=>i!==ent);
  while (livres.length){ const u = cadeia[cadeia.length-1], c = livres.map(j=>[j, dist(rooms[u], rooms[j])]).sort((a,b)=>a[1]-b[1]);
    const j = (c.length>1 && rng.chance(.25) ? c[1] : c[0])[0]; cadeia.push(j); livres.splice(livres.indexOf(j), 1); }
  const becos = new Set(), nBeco = N>=4 ? rng.int(0, N-alvoP) : 0;
  for (let t=0; t<30 && becos.size<nBeco; t++){ const k = rng.int(1, N-2), i = cadeia[k];
    if (becos.has(i) || becos.has(cadeia[k-1]) || becos.has(cadeia[k+1])) continue; becos.add(i); }
  const linha = cadeia.filter(i=>!becos.has(i)), edges = [];
  for (let k=1; k<linha.length; k++) edges.push([linha[k-1], linha[k]]);
  becos.forEach(i=>{ const k = cadeia.indexOf(i), a = cadeia[k-1], b = cadeia[k+1]; edges.push([i, dist(rooms[i], rooms[a]) <= dist(rooms[i], rooms[b]) ? a : b]); });
  const boss = linha[linha.length-1];
  const has = (i,j) => edges.some(e => (e[0]===i&&e[1]===j)||(e[0]===j&&e[1]===i));
  const noCaminho = es => { const ad = rooms.map(()=>[]); es.forEach(([a,b])=>{ ad[a].push(b); ad[b].push(a); });
    const d = {[ent]:0}, f = [ent]; for (let q=0; q<f.length; q++){ const u=f[q]; if (u===boss) return d[u]+1; for (const v of ad[u]) if (d[v]===undefined){ d[v]=d[u]+1; f.push(v); } } return 0; };
  for(let k=0;k<Math.max(1,Math.round(N*.18));k++){
    const i=rng.int(0,N-1); const c=rooms.map((r,j)=>[j,dist(rooms[i],r)]).filter(([j])=>j!==i&&!has(i,j)).sort((a,b)=>a[1]-b[1]);
    if (c.length && c[0][1] < 44 && noCaminho([...edges, [i, c[0][0]]]) >= alvoP) edges.push([i,c[0][0]]);
  }
  /* numeração em ordem de exploração (busca em largura); o chefe por último */
  const adj = rooms.map(()=>[]); edges.forEach(([a,b])=>{ adj[a].push(b); adj[b].push(a); });
  const order=[ent], depth={[ent]:0}; for(let q=0;q<order.length;q++){ const u=order[q]; for(const v of adj[u]) if(depth[v]===undefined){ depth[v]=depth[u]+1; order.push(v); } }
  const ord = order.filter(i=>i!==boss).concat([boss]);
  const remap = {}; ord.forEach((old,nw)=>remap[old]=nw);
  rooms = ord.map(i=>rooms[i]);
  const conex = edges.map(([a,b])=>({a:remap[a], b:remap[b]}));
  rooms.forEach(r=>{ for(let j=r.y;j<r.y+r.h;j++) for(let i=r.x;i<r.x+r.w;i++) g[j*W+i]=1; });
  const roomAt = (x,y) => rooms.findIndex(r => x>=r.x && x<r.x+r.w && y>=r.y && y<r.y+r.h);
  const doors = new Map();
  /* corredor em L entre os centros; "paralelo" conta quantos quadrados novos correm lado a lado
     (a 1 ou 2 quadrados) com um corredor que já existe */
  const caminho = (a,b,xPrimeiro) => {
    const [x0,y0]=cen(rooms[a]), [x1,y1]=cen(rooms[b]); const path=[[x0,y0]]; let x=x0, y=y0;
    const sx=()=>{ while(x!==x1){ x+=Math.sign(x1-x); path.push([x,y]); } }, sy=()=>{ while(y!==y1){ y+=Math.sign(y1-y); path.push([x,y]); } };
    if (xPrimeiro){ sx(); sy(); } else { sy(); sx(); }
    return path;
  };
  const corr = (i,j) => i>=0 && j>=0 && i<W && j<H && g[j*W+i]===2;
  const paralelo = path => {
    let n=0;
    for(let k=1;k<path.length;k++){
      const [px,py]=path[k], [qx,qy]=path[k-1]; if (roomAt(px,py)>=0 || g[py*W+px]!==0) continue;
      const hor = py===qy, lado = d => hor ? corr(px,py+d)||corr(px,py-d) : corr(px+d,py)||corr(px-d,py);
      if (lado(1) || lado(2)) n++;
    }
    return n;
  };
  const feitas = [], viaCorr = new Set(); /* quadrados por onde passa algum corredor (a erosão da caverna não pode cortá-los) */
  /* distância andando pelo que já foi escavado (salas e corredores), de centro a centro */
  const distJa = (a,b) => {
    const [x0,y0]=cen(rooms[a]), [x1,y1]=cen(rooms[b]), alvo=y1*W+x1, dist=new Int32Array(W*H).fill(-1), fila=[y0*W+x0]; dist[fila[0]]=0;
    for (let q=0;q<fila.length;q++){ const c=fila[q]; if (c===alvo) return dist[c]; const x=c%W, y=(c-x)/W;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const i=x+dx, j=y+dy, n=j*W+i;
        if (i>=0 && j>=0 && i<W && j<H && g[n] && dist[n]<0){ dist[n]=dist[c]+1; fila.push(n); } } }
    return Infinity;
  };
  const perto = (a,b) => { if (a===b) return true; const [ax,ay]=cen(rooms[a]), [bx,by]=cen(rooms[b]); return distJa(a,b) <= 1.5*(Math.abs(ax-bx)+Math.abs(ay-by)) + 8; };
  conex.forEach(({a,b}, idx)=>{
    /* salas que já estão ligadas por um caminho curto (por exemplo, um corredor que passou por dentro de uma delas) não ganham outro corredor */
    if (perto(a,b)){ rng.chance(.5); return; }
    /* entre os dois L, prefere o que não corre paralelo a outro corredor e atravessa menos salas */
    const pref = rng.chance(.5), p1 = caminho(a,b,pref), p2 = caminho(a,b,!pref), s1 = paralelo(p1), s2 = paralelo(p2);
    const raspa = p => { let n=0; for(let k=1;k<p.length-1;k++){ const [x,y]=p[k]; if (roomAt(x,y)>=0) continue;
      const viz = [roomAt(...p[k-1]), roomAt(...p[k+1])];
      if ([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>{ const r=roomAt(x+dx,y+dy); return r>=0 && !viz.includes(r); })) n++; } return n; };
    const nota = (p,sp) => sp*10 + raspa(p)*6 + new Set(p.map(([x,y])=>roomAt(x,y)).filter(r=>r>=0 && r!==a && r!==b)).size*25; /* atravessar outra sala abre atalho no caminho até o chefe */
    const path = nota(p2,s2) < nota(p1,s1) ? p2 : p1, atalho = idx >= rooms.length-1;
    /* atalho que duplicaria um corredor ou rasparia na parede de outra sala é descartado */
    if (atalho && (Math.min(s1,s2) >= 2 || raspa(path) > 0)) return;
    /* se o L atravessa outras salas, só escava o trecho que falta: começa na última sala já perto de a
       e para na primeira sala já perto de b */
    const salaK = path.map(([x,y])=>roomAt(x,y));
    let ini = 0, fim = path.length-1;
    for (let k=1;k<path.length;k++){ const r=salaK[k]; if (r>=0 && r!==b && r!==salaK[k-1] && perto(a,r)){ ini=k; } }
    while (ini<fim && salaK[ini]>=0 && salaK[ini+1]===salaK[ini]) ini++;
    for (let k=ini+1;k<path.length;k++){ const r=salaK[k]; if (r>=0 && r!==salaK[k-1] && (r===b || perto(r,b))){ fim=k; break; } }
    if (salaK[ini]>=0 && salaK[ini]===salaK[fim]) return;
    feitas.push(conex[idx]);
    const [x0,y0]=path[ini];
    let prev = salaK[ini];
    for(let k=ini+1;k<=fim;k++){
      const [px,py]=path[k], ri=salaK[k];
      viaCorr.add(py*W+px);
      if (ri<0 && g[py*W+px]===0) g[py*W+px]=2;
      if (prev>=0 && ri<0) doors.set(px+','+py,{x:px,y:py});
      if (prev<0 && ri>=0){ const [qx,qy]=path[k-1]; doors.set(qx+','+qy,{x:qx,y:qy}); }
      prev=ri;
    }
    /* ruas largas (cidade): parte das passagens ganha 2 quadrados de largura; sem porta onde a rua larga encosta na área */
    if (largas && rng.chance(largas)) for (let k=ini;k<=fim;k++){ if (salaK[k]>=0) continue; const [px,py]=path[k];
      for (const [dx,dy] of [[1,0],[0,1],[1,1]]){ const i=px+dx, j=py+dy; if (i>0 && j>0 && i<W-1 && j<H-1 && g[j*W+i]===0 && roomAt(i,j)<0) g[j*W+i]=2; } }
  });
  conex.splice(0, conex.length, ...feitas);
  const at = (i,j) => (i<0||j<0||i>=W||j>=H) ? 0 : g[j*W+i];
  /* porta só onde a passagem tem exatamente dois lados abertos e opostos */
  const dl = [];
  if (!aberto) for (const d of doors.values()){
    const L=!!at(d.x-1,d.y), R=!!at(d.x+1,d.y), U=!!at(d.x,d.y-1), D=!!at(d.x,d.y+1);
    if ((L&&R&&!U&&!D) || (U&&D&&!L&&!R)) dl.push({x:d.x, y:d.y, o:(L&&R)?'h':'v', t:rng.weighted({normal:70,trancada:14,secreta:8,emperrada:8})});
  }
  const g0 = (tema==='caverna' || aberto) ? g.slice() : null;
  if (aberto){
    /* clareiras: só a elipse dentro do retângulo (com borda irregular), menos onde passa trilha */
    rooms.forEach(r=>{
      const cx=r.x+r.w/2, cy=r.y+r.h/2, rx=r.w/2, ry=r.h/2;
      for(let j=r.y;j<r.y+r.h;j++) for(let i=r.x;i<r.x+r.w;i++){
        if (viaCorr.has(j*W+i)) continue;
        const dx=(i+.5-cx)/rx, dy=(j+.5-cy)/ry;
        if (dx*dx+dy*dy > .85 + rng.f()*.35) g[j*W+i]=0;
      }
      for(let j=r.y-1;j<=r.y+r.h;j++) for(let i=r.x-1;i<=r.x+r.w;i++){
        if (i<1||j<1||i>=W-1||j>=H-1) continue;
        const out = i<r.x||j<r.y||i>=r.x+r.w||j>=r.y+r.h, corner=(i<r.x||i>=r.x+r.w)&&(j<r.y||j>=r.y+r.h);
        if (out && !corner && g[j*W+i]===0 && rng.chance(.12)) g[j*W+i]=1;
      }
    });
  }
  else if (tema==='caverna'){
    /* bordas irregulares nas grutas */
    const keep = new Set(); dl.forEach(d=>{ for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) keep.add((d.x+dx)+','+(d.y+dy)); });
    rooms.forEach(r=>{
      for(let j=r.y;j<r.y+r.h;j++) for(let i=r.x;i<r.x+r.w;i++){
        const edge = i===r.x||j===r.y||i===r.x+r.w-1||j===r.y+r.h-1, corner=(i===r.x||i===r.x+r.w-1)&&(j===r.y||j===r.y+r.h-1);
        if (!edge || keep.has(i+','+j) || viaCorr.has(j*W+i)) continue;
        const nearCorr = [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>at(i+dx,j+dy)===2);
        if (!nearCorr && (corner || rng.chance(.35))) g[j*W+i]=0;
      }
      for(let j=r.y-1;j<=r.y+r.h;j++) for(let i=r.x-1;i<=r.x+r.w;i++){
        if (i<1||j<1||i>=W-1||j>=H-1) continue;
        const out = i<r.x||j<r.y||i>=r.x+r.w||j>=r.y+r.h, corner=(i<r.x||i>=r.x+r.w)&&(j<r.y||j>=r.y+r.h);
        if (out && !corner && g[j*W+i]===0 && rng.chance(.18)) g[j*W+i]=1;
      }
    });
  }
  /* porta secreta só em atalho: sem ela, todas as salas continuam alcançáveis a partir da entrada (sala 1) */
  const foraDoAlcance = bloq => {
    const seen = new Uint8Array(W*H), [sx,sy] = cen(rooms[0]), fila=[sy*W+sx]; seen[sy*W+sx]=1;
    while(fila.length){ const c=fila.pop(), x=c%W, y=(c-x)/W;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const i=x+dx, j=y+dy, n=j*W+i;
        if (at(i,j) && !seen[n] && !bloq.has(n)){ seen[n]=1; fila.push(n); } } }
    return rooms.map((r,i)=>i).filter(i=>{ const [cx,cy]=cen(rooms[i]); return !seen[cy*W+cx]; });
  };
  const alcancaTudo = bloq => !foraDoAlcance(bloq).length;
  /* se as bordas irregulares da caverna cortaram alguma passagem, desfaz a erosão neste mapa */
  /* campo aberto: se arredondar uma clareira cortou a passagem, religa só o caminho mais curto (pelo mapa antes de arredondar) */
  if (aberto) for (let tent=0; tent<60; tent++){
    const fora = foraDoAlcance(new Set()); if (!fora.length) break;
    const alcan = new Uint8Array(W*H), [sx,sy] = cen(rooms[0]), f0=[sy*W+sx]; alcan[f0[0]]=1;
    while(f0.length){ const c=f0.pop(), x=c%W, y=(c-x)/W; for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const i=x+dx, j=y+dy, n=j*W+i; if (at(i,j) && !alcan[n]){ alcan[n]=1; f0.push(n); } } }
    const [tx,ty] = cen(rooms[fora[0]]), alvo = ty*W+tx, pai = new Int32Array(W*H).fill(-2), fila=[];
    for (let n=0;n<W*H;n++) if (alcan[n]){ pai[n]=-1; fila.push(n); }
    for (let q=0; q<fila.length && pai[alvo]===-2; q++){ const c=fila[q], x=c%W, y=(c-x)/W;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const i=x+dx, j=y+dy, n=j*W+i; if (i<0||j<0||i>=W||j>=H||pai[n]!==-2||!g0[n]) continue; pai[n]=c; fila.push(n); } }
    if (pai[alvo]===-2) break;
    for (let n=alvo; n>=0 && !alcan[n]; n=pai[n]) g[n]=g0[n];
  }
  if (g0 && !alcancaTudo(new Set())) g.set(g0);
  const bloq = new Set();
  /* ...e atalho de verdade: sem a porta, o outro caminho entre os dois lados dela tem que ser bem mais longo */
  const desvio = (dr, bl) => {
    const [ax,ay,bx,by] = dr.o==='h' ? [dr.x-1,dr.y,dr.x+1,dr.y] : [dr.x,dr.y-1,dr.x,dr.y+1];
    const dist = new Int32Array(W*H).fill(-1), fila=[ay*W+ax]; dist[ay*W+ax]=0;
    for (let q=0;q<fila.length;q++){ const c=fila[q], x=c%W, y=(c-x)/W; if (c===by*W+bx) return dist[c];
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const i=x+dx, j=y+dy, n=j*W+i;
        if (at(i,j) && dist[n]<0 && !bl.has(n)){ dist[n]=dist[c]+1; fila.push(n); } } }
    return Infinity;
  };
  for (const dr of dl) if (dr.t==='secreta'){ const n=dr.y*W+dr.x; bloq.add(n); if (!alcancaTudo(bloq) || desvio(dr,bloq) < 48){ bloq.delete(n); dr.t='normal'; } }
  /* salas secretas: uma sala que só se alcança por uma porta secreta, fora do caminho até o chefe.
     A porta fica, de preferência, na parede da sala vizinha, escondendo também o corredor. */
  /* confere no desenho final (corredores que passam por dentro de outras salas abrem caminhos novos): o caminho mais curto até o chefe passa por CAMINHO_MIN das salas */
  if (!ultima && salasNoCaminho({w:W, h:H, grid:Array.from(g).join(''), doors:dl, rooms, secretas:[]}) < alvoP) return null;
  let secretas = [];
  if (rngSec){
    const ultima = rooms.length-1;
    const qtd = tamanho==='grande' ? rngSec.int(1,2) : tamanho==='pequena' ? (rngSec.chance(.5)?1:0) : (rngSec.chance(.75)?1:0);
    const encosta = (dr,r) => (dr.x>=r.x && dr.x<r.x+r.w && (dr.y===r.y-1 || dr.y===r.y+r.h)) || (dr.y>=r.y && dr.y<r.y+r.h && (dr.x===r.x-1 || dr.x===r.x+r.w));
    for (let k=0;k<qtd;k++){
      const cand = [];
      for (const dr of dl) if (dr.t!=='secreta'){
        const n=dr.y*W+dr.x; bloq.add(n); const fora = foraDoAlcance(bloq).filter(ri=>!secretas.some(x=>x.sala===ri)); bloq.delete(n);
        if (fora.length===1 && fora[0]!==0 && fora[0]!==ultima && !secretas.some(x=>x.sala===fora[0])) cand.push({dr, sala:fora[0], longe:!encosta(dr, rooms[fora[0]])});
      }
      const melhores = cand.filter(c=>c.longe); const c = rngSec.pick(melhores.length ? melhores : cand); if (!c) break;
      c.dr.t='secreta'; bloq.add(c.dr.y*W+c.dr.x); secretas.push({sala:c.sala, x:c.dr.x, y:c.dr.y});
    }
    /* salas secretas vão para o fim da numeração (depois do chefe), para não deixar buracos na lista dos jogadores */
    if (secretas.length){
      const sec = secretas.map(x=>x.sala), ord = rooms.map((r,i)=>i).filter(i=>!sec.includes(i)).concat(sec);
      const novo = {}; ord.forEach((old,nw)=>novo[old]=nw);
      rooms = ord.map(i=>rooms[i]);
      conex.forEach(c=>{ c.a=novo[c.a]; c.b=novo[c.b]; });
      secretas = secretas.map(x=>({...x, sala:novo[x.sala]}));
    }
  }
  return {w:W, h:H, grid:Array.from(g).join(''), doors:dl, rooms, conex, secretas};
}

/* ================= gerador de conteúdo ================= */
const MON_DG = MON.filter(m=>m.tags!=='x' && !foraSorteio(m)); /* reserva quando o tema não tem opções: só criaturas de masmorra */
/* reserva do campo aberto: criaturas de ar livre e as dos cenários abertos */
const MON_AB = MON.filter(m=>!foraSorteio(m) && (m.tags.includes('x') || Object.values(TEMAS).some(t=>t.aberto && t.pool.includes(m.en))));
/* homebrew entra no fim da lista (sem homebrew as masmorras saem iguais); "só chefe" só entra quando a lista é para o chefe */
function poolFor(tema, chefe){ const T=TEMAS[tema];
  const base = (T.pool ? MON.filter(m=>!m.hb && T.pool.includes(m.en)) : MON.filter(m=>!m.hb && m.tags.includes(T.tag))).filter(m=>!foraSorteio(m));
  const hb = MON.filter(m=>m.hb && m.temas.includes(tema) && (chefe || !m.soChefe));
  return hb.length ? base.concat(hb) : base; }
function buildEncounter(rng, p, dif, chefe, forcar){
  const per = BUD[p.nivel][dif]; let alvo = per*p.jogadores; if (chefe && p.ritmo==='pesado') alvo=Math.round(alvo*1.25);
  const pool = poolFor(p.tema, chefe), RES = TEMAS[p.tema].aberto ? MON_AB : MON_DG;
  const fits = (list,lo,hi) => list.filter(m=>m.xp<=hi && m.xp>=lo);
  let cand = fits(pool, alvo/(chefe?4:10), alvo*(chefe?.85:1)); if (cand.length<2) cand = fits(RES, alvo/(chefe?4:10), alvo*(chefe?.85:1));
  if (!cand.length) cand = [RES.filter(m=>m.xp<=alvo).sort((a,b)=>b.xp-a.xp)[0] || MON[0]];
  let prim, n;
  if (chefe){ const sorted=[...cand].sort((a,b)=>b.xp-a.xp); prim = forcar || rng.pick(sorted.slice(0,Math.max(1,Math.ceil(sorted.length/3)))); n=1; }
  else { prim = rng.pick(cand); const maxN=Math.max(1,Math.min(8,Math.floor(alvo/prim.xp))); n=Math.max(1,Math.round(maxN*(.6+.4*rng.f()))); }
  const grupos=[{pt:prim.pt,en:prim.en,cr:prim.cr,xp:prim.xp,qtd:n}];
  let resto = alvo - n*prim.xp;
  if (resto >= alvo*.2){
    let c2 = pool.filter(m=>m.xp<=resto && m.pt!==prim.pt && m.xp>=resto/6 && !m.soChefe); if(!c2.length) c2 = RES.filter(m=>m.xp<=resto && m.pt!==prim.pt && m.xp>=resto/6);
    if (c2.length){ const s=rng.pick(c2); const k=Math.max(1,Math.min(6,Math.floor(resto/s.xp))); grupos.push({pt:s.pt,en:s.en,cr:s.cr,xp:s.xp,qtd:k}); }
  }
  const xp = grupos.reduce((t,gp)=>t+gp.xp*gp.qtd,0);
  return {dif, orcamento:alvo, xp, grupos, comport:''};
}
const fill = (txt, ctx) => txt.replace(/\{(\w+)\}/g,(m,k)=>ctx[k]!==undefined?ctx[k]:m)
  .replace(/\bde o /g,'do ').replace(/\bde a /g,'da ').replace(/\bde os /g,'dos ').replace(/\bde as /g,'das ')
  .replace(/\bem o /g,'no ').replace(/\bem a /g,'na ').replace(/\bem as /g,'nas ').replace(/\bpor o /g,'pelo ').replace(/\bpor a /g,'pela ')
  .replace(/^(o|a|as|os) /,c=>c.charAt(0).toUpperCase()+c.slice(1));
const cap = s => s ? s.charAt(0).toUpperCase()+s.slice(1) : s;

/* ===== chefe da masmorra: tipo de criatura, nome e textos coerentes ===== */
const CAT_EXTRA = { /* monstros fora do SRD: categoria */
  morto:['Banshee','Flameskull','Bone Naga','Beholder Zombie','Revenant','Death Tyrant','Death Knight','Demilich'],
  aberracao:['Flumph','Slaad Tadpole','Intellect Devourer','Nothic','Spectator','Red Slaad','Blue Slaad','Green Slaad','Gray Slaad','Death Slaad','Mind Flayer','Beholder','Cranium Rat','Swarm of Cranium Rats'],
  constructo:['Monodrone','Duodrone','Tridrone','Quadrone','Pentadrone','Helmed Horror'],
  elemental:['Mud Mephit','Smoke Mephit','Salamander Fire Snake','Water Weird','Galeb Duhr','Dao','Marid','Azer Pyromancer'],
  planta:['Myconid Sprout','Myconid Adult','Myconid Sovereign','Twig Blight','Needle Blight','Vine Blight','Gas Spore Fungus'],
  fada:['Pixie'], celestial:['Empyrean'], gigante:['Cyclops Sentry','Fomorian'],
  infero:['Manes','Spined Devil','Shadow Demon','Cambion','Barlgura','Mezzoloth','Chasme','Nycaloth','Arcanaloth','Ultroloth','Goristro'],
  monstro:['Umber Hulk','Piercer','Peryton','Carrion Crawler','Quaggoth','Displacer Beast','Hook Horror','Young Remorhaz','Yeti','Abominable Yeti','Jackalwere','Yuan-ti Malison','Yuan-ti Abomination']
};
const CAT_DE = {}; Object.entries(CAT_EXTRA).forEach(([c,l])=>l.forEach(en=>CAT_DE[en]=c));
const FERAS_EXTRA = new Set(['Umber Hulk','Piercer','Peryton','Carrion Crawler','Quaggoth','Displacer Beast','Hook Horror','Young Remorhaz','Yeti','Abominable Yeti','Gas Spore Fungus','Twig Blight','Needle Blight','Vine Blight','Myconid Sprout','Cranium Rat','Mud Mephit','Smoke Mephit','Salamander Fire Snake','Water Weird','Manes','Barlgura','Chasme','Goristro','Monodrone','Duodrone','Helmed Horror','Beholder Zombie','Swarm of Cranium Rats','Slaad Tadpole']);
const CAT_PALAVRA = [['Morto-Vivo','morto'],['Mortos-Vivos','morto'],['Dragão','dragao'],['Ínfero','infero'],['Gigante','gigante'],['Aberração','aberracao'],['Constructo','constructo'],['Elemental','elemental'],['Feras','fera'],['Fera','fera'],['Monstruosidade','monstro'],['Gosma','gosma'],['Planta','planta'],['Humanoide','humanoide'],['Celestial','celestial'],['Fada','fada']];
const FEM = new Set(['Aranha','Múmia','Serpe','Hidra','Quimera','Medusa','Banshee','Harpia','Gárgula','Bruxa','Mantícora','Naga','Esfinge','Lâmia','Dríade','Erínia','Marilith','Tartaruga-Dragão','Gosma','Armadura','Espada','Cobra','Coruja','Águia','Aparição','Sombra','Górgona','Abominação','Cria','Roca','Vespa','Hiena','Pantera','Orca','Centopeia','Estirge','Caveira','Salamandra','Piranha','Cocatriz','Doninha','Mula','Arquimaga']);
const PROPRIOS = ['Baphomet','Yeenoghu'];
const NOMES_MONSTRO = ['Vhaerun','Ssalith','Krovax','Zhenna','Orrimax','Thal’Zur','Ixarra','Mordrekh'];
function chefeInfo(en){
  const m = MON_BY_EN[en]; if (!m) return null;
  const f = monstro(en, {semMestre:true});
  let cat = CAT_DE[en] || 'monstro';
  const tp = f.oficial ? f.oficial.tipo : f.hb ? f.tipo : '';
  if (tp){ const p = CAT_PALAVRA.find(([w])=>tp.includes(w)); if (p) cat = p[1]; }
  const intel = f.atr ? f.atr[3] : null;
  let tipo;
  if (['fera','gosma','planta'].includes(cat) || FERAS_EXTRA.has(en) || (intel!=null && intel<=5)) tipo = 'fera';
  else if (cat==='humanoide' || (cat==='morto' && (intel==null || intel>=8))) tipo = 'pessoa';
  else tipo = 'inteligente';
  const fem = FEM.has(m.pt.split(' ')[0]);
  let nome = m.pt.toLowerCase(); PROPRIOS.forEach(p=>{ nome = nome.replace(p.toLowerCase(), p); });
  const papel = tipo==='fera' && (cat==='constructo' || cat==='elemental') ? 'guardiao' : tipo;
  return {en, pt:m.pt, cat, tipo, papel, fem, b:(fem?'uma ':'um ')+nome};
}
const COVIL_CAT = {
  morto:['O ar gela a cada passo, e a luz das tochas fica fraca e azulada.','Restos das vítimas foram arrumados como uma corte silenciosa ao redor de um trono.','Símbolos necromânticos brilham fracamente no chão, ainda úmidos.'],
  dragao:['Moedas e ossos se misturam num monte que serve de cama.','As paredes estão derretidas, corroídas ou congeladas pelo sopro da criatura.','Escamas soltas, do tamanho de escudos, brilham entre os escombros.'],
  infero:['Um círculo de invocação rachado ainda solta fumaça com cheiro de enxofre.','As sombras se movem um instante depois de quem as projeta.','Inscrições infernais prometem poder em troca de um nome verdadeiro.'],
  gigante:['Móveis do tamanho de casas: uma mesa de troncos e um trono de pedra bruta.','Ossos de gado empilhados ao lado de um caldeirão enorme.','O teto foi escavado para caber alguém muito maior que um humano.'],
  aberracao:['As paredes têm marcas que doem nos olhos de quem tenta lê-las.','Um zumbido sem origem dá dor de cabeça a quem fica muito tempo aqui.','Restos de criaturas jazem com o crânio aberto e vazio.'],
  constructo:['Engrenagens, runas e peças de reposição cobrem bancadas de pedra.','Um pedestal com runas acesas parece ser o ponto de comando de algo grande.','Marcas regulares no chão mostram uma patrulha repetida mil vezes.'],
  elemental:['O elemento domina a sala: brasas, rochas soltas, poças agitadas ou rajadas de vento.','Um portal instável pulsa num canto, ligado a um plano elemental.','Nada aqui foi feito por mãos; tudo foi moldado pela força bruta da natureza.'],
  fera:['O chão está coberto de ossos roídos e restos de presas recentes.','Um ninho enorme de galhos, panos e pelos ocupa o fundo da sala.','Marcas de garras e sangue seco mostram onde a criatura costuma se deitar.'],
  monstro:['Restos de aventureiros e seus equipamentos se espalham perto da toca.','O cheiro de almíscar e carniça é forte e impregna tudo.','Riscos fundos nas paredes marcam o território da criatura.'],
  gosma:['Uma película viscosa cobre o chão e as paredes, dissolvendo devagar o que toca.','Objetos de metal e ossos limpos estão presos na gosma.','O chão é liso e corroído, como se tivesse sido lambido por ácido.'],
  planta:['Raízes e trepadeiras cobrem tudo, apertando ossos e armaduras velhas.','Esporos flutuam no ar, iluminados por fungos pálidos.','O chão é fofo, feito de folhas podres e terra fértil.'],
  humanoide:['Uma mesa com mapas, cartas e um diário de planos ocupa o centro.','Um trono improvisado domina a sala, cercado pelos estandartes do bando.','Um baú trancado fica sempre à vista de quem se senta no trono.'],
  celestial:['Uma luz suave sem origem enche a sala, mesmo no escuro.','Inscrições sagradas, algumas riscadas com raiva, cobrem as paredes.','Penas brancas maiores que um braço se espalham pelo chão.'],
  fada:['Flores fora de estação crescem entre as pedras e perfumam o ar.','Risos baixos parecem vir de todos os lados.','Nada fica no mesmo lugar quando se olha de novo.']
};
const PRESENCA = {
  pessoa:['{Vc}, {b}, espera aqui com seus seguidores.','É aqui que {V}, {b}, planeja o próximo passo.','{Vc}, {b}, governa a masmorra desta sala.'],
  inteligente:['{Vc}, {b}, espera aqui e observa cada intruso.','É aqui que {V}, {b}, guarda o que mais preza.','{Vc}, {b}, governa a masmorra desta sala.'],
  fera:['Esta é a toca de {b} que chamam de {Vs}.','{Vc}, {b}, dorme aqui entre os restos das presas.','O cheiro e os ossos não deixam dúvida: aqui vive {V}, {b}.']
};
PRESENCA.guardiao = ['{Vc}, {b}, guarda esta sala sem descanso.','Aqui fica {V}, {b}, imóvel como uma estátua até alguém entrar.','{Vc}, {b}, cumpre aqui a última ordem que recebeu: ninguém passa.'];
const COMPORT_CHEFE = {
  pessoa:'{Oc} chefe, {V}, lidera os defensores e luta até o fim, a menos que os personagens ofereçam algo que deseje mais do que a vitória.',
  inteligente:'{Vc} luta com astúcia, usa o terreno e os aliados e pode negociar se perceber que vai perder.',
  fera:'{Vc} ataca qualquer um que entre no covil e luta até a morte para defender seu território.',
  guardiao:'{Vc} ataca qualquer intruso e não recua, não negocia e não se rende.'
};
/* nomes e contexto do chefe, gravados em d.chefe na geração */
function montarChefe(rng, T, en){
  const ci = chefeInfo(en); if (!ci) return null;
  const V = ci.tipo==='fera' ? rng.pick(T.apelidos) : ci.tipo==='pessoa' ? rng.pick(T.viloes) : rng.pick(NOMES_MONSTRO);
  /* vilã: a descrição vai para o feminino ("uma capitã pirata", "uma maga") */
  const vf = ci.tipo==='pessoa' && vilaFem(V);
  return {...ci, nome:V, lugar:rng.pick(T.lugares), ...(vf ? {vfem:true, b:femB(ci.b)} : {})};
}
/* gênero do nome do vilão: começa com "a", tem título feminino ou aposto ", a …" */
const VILAS_FEM = new Set(['Morwen do Musgo','Ilyra das Mil Chaves']);
const vilaFem = n => /^(a |Lady |Madame |Mama |Mãe |Irmã |Velha |Capitã |Baronesa |Viúva |Rainha |Dama |Senhora )/.test(n) || /, a /.test(n) || VILAS_FEM.has(n);
/* "um capitão pirata" → "uma capitã pirata"; criaturas (espectro, lich, fantasma…) ficam como estão */
const FEM_PAL = {bandido:'bandida', 'acólito':'acólita', batedor:'batedora', 'espião':'espiã', 'capitão':'capitã', 'fanático':'fanática', sacerdote:'sacerdotisa', cavaleiro:'cavaleira',
  guerreiro:'guerreira', veterano:'veterana', gladiador:'gladiadora', mago:'maga', assassino:'assassina', arquimago:'arquimaga', vampiro:'vampira', plebeu:'plebeia', bruxo:'bruxa', monge:'monja', 'campeão':'campeã', duque:'duquesa', conde:'condessa', rei:'rainha', lorde:'lady'};
const FEM_IGUAL = new Set(['cultista','guarda','brutamontes','nobre','druida','pirata','berserker','chefe','espiã','agente','líder','xamã']);
function femB(b){
  const m = /^um (.+)$/.exec(b||''); if (!m) return b;
  const ws = m[1].split(' '); if (!(FEM_PAL[ws[0]] || FEM_IGUAL.has(ws[0]))) return b;
  return 'uma ' + ws.map(w => FEM_PAL[w] || w).join(' ');
}
const chefeForcado = d => d && d.chefe && MON_BY_EN[d.chefe.en] || null;
const ctxChefe = c => ({V:c.nome, Vc:cap(c.nome), Oc:c.vfem ? 'A' : 'O', Vs:c.nome.replace(/^(o|a|os|as) /,''), b:c.b, L:c.lugar, Lc:cap(c.lugar)});
/* sorteia um item mágico que ainda não está na masmorra (usados = Set de nomes sem raridade).
   Se a raridade esgotou, tenta as outras do mesmo tier e depois as menores; sem opção, devolve null. */
const RAR_ORDEM = ['comum','incomum','rara','muitorara','lendaria'];
/* peso no sorteio dentro da raridade (1 = igual aos outros): com os comuns curiosos de 26/12, a poção de cura e os pergaminhos simples
   sumiriam do tesouro; com estes pesos ficam perto da chance das tabelas de 2024 */
const ITEM_PESO = {'Poção de Cura':5, 'Pergaminho de Magia (truque)':3, 'Pergaminho de Magia (1º círculo)':3};
const itemNome = txt => String(txt).split(' · ')[0].trim();
function pickItem(rng, rar, usados, t){
  usados = usados || new Set();
  const ordem = [rar, ...(t ? Object.keys(RAR_TIER[t]).filter(r=>r!==rar) : []), ...RAR_ORDEM.slice(0, RAR_ORDEM.indexOf(rar)).reverse()];
  for (const r of [...new Set(ordem)]){
    const livres = [];
    for (const tpl of ITENS[r]){
      const vs = tpl.includes('{arma}') ? ARMAS.map(a=>tpl.replace('{arma}',a)) : tpl.includes('{armadura}') ? ARMADURAS.map(a=>tpl.replace('{armadura}',a)) : [tpl];
      const ok = vs.filter(v=>!usados.has(v)); if (ok.length) for (let k = ITEM_PESO[tpl] || 1; k > 0; k--) livres.push(ok);
    }
    if (livres.length){ const nome = rng.pick(rng.pick(livres)); usados.add(nome); return nome+' · '+RAR_NOME[r]; }
  }
  return null;
}
function usadosNa(d, excetoI){
  const u = new Set();
  (d.salas||[]).forEach((s,j)=>{ if (j!==excetoI && s && s.tesouro) s.tesouro.itens.forEach(it=>u.add(itemNome(it))); });
  return u;
}
function gem(rng, v){ return rng.pick(GEMAS[v])+' ('+fmt(v)+' PO)'; }
function individual(rng,t){ return t===1?rng.roll(3,6)+' PO' : t===2?fmt(rng.roll(2,8)*10)+' PO' : t===3?fmt(rng.roll(2,10)*10)+' PL' : fmt(rng.roll(2,8)*100)+' PL'; }
function pouco(rng,t){ return individual(rng,t); }
function genTesouro(rng, t, tipo, qtd, usados){
  const Q = ITEM_QTD[qtd] || ITEM_QTD.normal; usados = usados || new Set();
  const itens=[], mag=[]; let moedas;
  const add = rar => { const it = pickItem(rng, rar, usados, t); if (it) mag.push(it); };
  const baixa = Object.keys(RAR_TIER[t])[0];
  if (tipo==='chefe'){
    /* covil (regras de 2024): valor total pelo ND; de 25% a 45% dele vira gemas, obras de arte e barras de comércio (até 12 peças), o resto é moeda
       (a partir de 1.000 PO nas faixas 3 e 4, cerca de 30% em platina) */
    const [hn, hd, hx] = HOARD_PO[t], V = rng.roll(hn, hd) * hx; let parte = Math.floor(V * rng.int(25, 45) / 100), gasto = 0;
    for (let k = 0; k < 12 && parte > 0; k++){
      const tp = rng.f() < .55 ? 'g' : rng.f() < .65 ? 'a' : 'b';
      const vals = (tp==='g' ? HOARD_GEMAS[t] : tp==='a' ? HOARD_ARTE[t] : BARRAS.map(b=>b[0])).filter(v => v <= parte); if (!vals.length) continue;
      const v = rng.pick(vals);
      if (tp==='b'){ const q = Math.max(1, Math.min(20, Math.floor(parte / v / 2))); itens.push((q>1 ? q+'× ' : '')+BARRAS.find(b=>b[0]===v)[1]+' ('+fmt(v)+' PO'+(q>1 ? ' cada' : '')+')'); parte -= q*v; gasto += q*v; }
      else { itens.push(tp==='g' ? gem(rng, v) : rng.pick(ARTE[v])+' ('+fmt(v)+' PO)'); parte -= v; gasto += v; }
    }
    const mv = V - gasto, pl = t>=3 && mv>=1000 ? Math.floor(mv * .3 / 10) : 0;
    moedas = fmt(mv - pl*10)+' PO'+(pl ? ' e '+fmt(pl)+' PL' : '');
    /* itens mágicos: o dado do covil de 2024 (1d4 − 1, 1d3, 1d4, 1d6) mais o ajuste do formulário (Poucos −1, Muitos +1, Fartura +2) */
    const [in_, id_, im] = HOARD_ITENS[t], nm = Math.max(0, rng.roll(in_, id_) + im + (+Q.chefe || 0));
    for(let i=0;i<nm;i++) add(rng.weighted(RAR_TIER[t]));
  } else if (tipo==='tesouro'){
    moedas = individual(rng,t)+' + '+individual(rng,t)+' + '+individual(rng,t);
    itens.push(gem(rng, {1:10,2:50,3:100,4:1000}[t]));
    for(let i=0;i<Q.tes[0];i++) add(i===0 ? baixa : rng.weighted(RAR_TIER[t]));
    if (rng.chance(Q.tes[1])) add(Q.tes[0] ? rng.weighted(RAR_TIER[t]) : baixa);
  } else {
    moedas = individual(rng,t);
    if (rng.chance(Q.ind)) add(baixa);
  }
  return {moedas, itens:[...itens, ...mag]};
}
function portaNaParede(dr, r, dir){
  const dentroX = dr.x>=r.x && dr.x<r.x+r.w, dentroY = dr.y>=r.y && dr.y<r.y+r.h;
  return dir==='norte' ? dentroX && dr.y===r.y-1 : dir==='sul' ? dentroX && dr.y===r.y+r.h : dir==='oeste' ? dentroY && dr.x===r.x-1 : dentroY && dr.x===r.x+r.w;
}
/* portas secretas do mapa: em que sala ficam e em qual parede */
function portasSecretas(m){
  const out = [];
  for (const dr of m.doors) if (dr.t==='secreta') m.rooms.forEach((r,ri)=>{
    const dentroX = dr.x>=r.x && dr.x<r.x+r.w, dentroY = dr.y>=r.y && dr.y<r.y+r.h;
    let dir = null;
    if (dentroX && dr.y===r.y-1) dir='norte'; else if (dentroX && dr.y===r.y+r.h) dir='sul';
    else if (dentroY && dr.x===r.x-1) dir='oeste'; else if (dentroY && dr.x===r.x+r.w) dir='leste';
    if (dir) out.push({sala:ri, dir});
  });
  return out;
}
/* salas secretas ainda não reveladas pelo mestre ficam fora da visão do jogador */
/* o que os jogadores veem de cada sala/área: com névoa de guerra (d.nevoa), só as que o mestre revelou;
   sem névoa (masmorras antigas), todas menos as secretas não reveladas */
function reveladaJog(d, i){
  const s = d.salas[i]; if (!s) return false;
  if (d.nevoa === true || (d.mapa.secretas||[]).some(x=>x.sala===i)) return s.revelada === true;
  return true;
}
const salaVisivel = (d,i) => isMestre() || reveladaJog(d,i);
const ehEscada = (s, k) => !!s && (s.tipo===k || s.escada===k);
const grupoAqui = (d,i) => !!d.grupoEm && (d.grupoEm.andar||0)===(d.andar||0) && d.grupoEm.sala===i;
/* corredores da planta compacta: cada quadrado de passagem (fora de sala, porta e vão desabado) ganha o número do
   seu corredor = o menor índice de quadrado do trecho ligado. Corredores que se cruzam formam um só. */
const CORR_CACHE = new WeakMap();
function corredoresPlanta(m){
  if (CORR_CACHE.has(m)) return CORR_CACHE.get(m);
  const W=m.w, H=m.h, G=m.grid, comp = new Int32Array(W*H).fill(-1), ids = [];
  const sala = new Uint8Array(W*H); m.rooms.forEach(r=>{ for(let y=r.y;y<r.y+r.h;y++) for(let x=r.x;x<r.x+r.w;x++) sala[y*W+x]=1; });
  const fora = new Set([...m.doors.map(p=>p.y*W+p.x), ...(m.escombros||[])]);
  const passa = n => G[n]!=='0' && !sala[n] && !fora.has(n);
  for (let n=0;n<W*H;n++){ if (!passa(n) || comp[n]>=0) continue;
    ids.push(n); comp[n]=n; const f=[n];
    while (f.length){ const c=f.pop(), x=c%W, y=(c-x)/W;
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const i=x+dx, j=y+dy, k=j*W+i; if (i<0||j<0||i>=W||j>=H||comp[k]>=0||!passa(k)) continue; comp[k]=n; f.push(k); } } }
  const out = {comp, ids}; CORR_CACHE.set(m, out); return out;
}
function celulasOcultas(d){
  if (isMestre()) return null;
  const m = d.mapa, W=m.w, H=m.h, G=m.grid, V4=[[1,0],[-1,0],[0,1],[0,-1]];
  /* iluminação ligada: quem esconde o mapa é a luz (o escuro cobre o que o grupo não vê). A névoa por salas deixa de esconder
     o chão; só as salas atrás de porta secreta continuam escondidas até o mestre revelar */
  const luz = !!(LUZ && LUZ.ativa(d)), nev = d.nevoa===true && !luz;
  const vis = m.rooms.map((_,i)=> luz && !(m.secretas||[]).some(x=>x.sala===i) ? true : reveladaJog(d,i));
  const salaDe = new Int16Array(W*H).fill(-1);
  m.rooms.forEach((r,i)=>salaRets(r).forEach(q=>{ for(let y=q.y;y<q.y+q.h;y++) for(let x=q.x;x<q.x+q.w;x++) salaDe[y*W+x]=i; }));
  const bloq = new Set(m.doors.filter(x=>x.t==='secreta').map(x=>x.y*W+x.x));
  (m.secretas||[]).forEach(x=>{ if (vis[x.sala]) bloq.delete(x.y*W+x.x); });
  const corredor = n => G[n]!=='0' && salaDe[n]<0 && !bloq.has(n);
  /* planta compacta: com névoa, cada corredor fica escondido até o mestre revelar (m.corrRev). Portas e vãos desabados
     aparecem junto de uma sala ou corredor visível; porta secreta fechada nunca aparece */
  if (m.planta){
    const fog = nev, rev = new Set(m.corrRev||[]), comp = corredoresPlanta(m).comp;
    const vivo = n => salaDe[n]>=0 ? vis[salaDe[n]] : comp[n]>=0 ? (!fog || rev.has(comp[n])) : false;
    const outP = new Set();
    for (let n=0;n<W*H;n++){
      if (G[n]==='0') continue;
      if (salaDe[n]>=0 || comp[n]>=0){ if (!vivo(n)) outP.add(n); continue; }
      const x=n%W, y=(n-x)/W;
      if (bloq.has(n) || !V4.some(([dx,dy])=>{ const i=x+dx, j=y+dy; return i>=0 && j>=0 && i<W && j<H && vivo(j*W+i); })) outP.add(n);
    }
    return outP.size ? outP : null;
  }
  const ver = new Uint8Array(W*H), dist = new Int32Array(W*H).fill(-1), fila = [];
  for (let n=0;n<W*H;n++) if (G[n]!=='0' && salaDe[n]>=0 && vis[salaDe[n]]){ ver[n]=1; dist[n]=0; fila.push(n); }
  const LIM = nev ? 6 : 1e9;
  for (let q=0;q<fila.length;q++){ const c=fila[q], x=c%W, y=(c-x)/W; if (dist[c]>=LIM) continue;
    for (const [dx,dy] of V4){ const i=x+dx, j=y+dy, n=j*W+i; if (i<0||j<0||i>=W||j>=H||dist[n]>=0||!corredor(n)) continue; dist[n]=dist[c]+1; ver[n]=1; fila.push(n); } }
  if (nev){ /* trechos de corredor que só ligam salas reveladas aparecem inteiros */
    const seen = new Uint8Array(W*H);
    for (let n=0;n<W*H;n++){ if (seen[n] || !corredor(n)) continue;
      const cells=[], f=[n], salas=new Set(); seen[n]=1;
      while(f.length){ const c=f.pop(), x=c%W, y=(c-x)/W; cells.push(c);
        for (const [dx,dy] of V4){ const i=x+dx, j=y+dy, k=j*W+i; if (i<0||j<0||i>=W||j>=H) continue;
          if (salaDe[k]>=0 && G[k]!=='0') salas.add(salaDe[k]); else if (!seen[k] && corredor(k)){ seen[k]=1; f.push(k); } } }
      if (salas.size && [...salas].every(r=>vis[r])) cells.forEach(c=>ver[c]=1); }
  }
  const out = new Set(); for (let n=0;n<W*H;n++) if (G[n]!=='0' && !ver[n]) out.add(n);
  return out.size ? out : null;
}
/* para onde leva uma porta secreta encostada na sala i (busca pelo corredor até a próxima sala) */
function destinoPorta(m, dr, i){
  const W=m.w, H=m.h, G=m.grid, dentro=(x,y,r)=>naSala(r,x,y);
  const seen = new Set([dr.y*W+dr.x]), fila=[[dr.x,dr.y]];
  while(fila.length){ const [x,y]=fila.shift();
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a=x+dx, b=y+dy, n=b*W+a;
      if (a<0||b<0||a>=W||b>=H||G[n]==='0'||seen.has(n)||dentro(a,b,m.rooms[i])) continue;
      const r = m.rooms.findIndex(rr=>dentro(a,b,rr)); if (r>=0) return r;
      seen.add(n); fila.push([a,b]); } }
  return -1;
}
function genSala(rng, d, i, tipo, nomeUsado){
  const p=paramsAndar(d), T=TEMAS[p.tema], AB=!!T.aberto, ARM=armSalas(p.tema), t=tierOf(p.nivel), r=d.mapa.rooms[i], ns=d.mapa.rooms.length;
  const US = usadosNa(d, i);
  const nsv = ns - (d.mapa.secretas||[]).length; /* {k} só aponta salas comuns */
  let k = rng.int(1,nsv); if (k===i+1) k = (k % nsv)+1;
  const ctx = {det:TDC.det[t-1], sv:TDC.sv[t-1], dano:danoArm(p.nivel,'forte'), leve:danoArm(p.nivel,'leve'), k, n:d.vilao, pouco:pouco(rng,t)};
  const s = {tipo, nome:'', desc:'', sentido:rng.pick(T.sentidos), encontro:null, armadilha:null, tesouro:null, misterio:'', descanso:'', pista:'', notas:''};
  const det = rng.shuffle(T.detalhes);
  const an = (d.andar||0)+1; ctx.a1 = an-1; ctx.a2 = an+1;
  if (tipo==='entrada'){ s.nome='Entrada'; s.desc = rng.pick(T.entrada)+' '+det[0]; }
  else if (tipo==='subida'){ s.nome='Pé da escada'; s.desc = fill(rng.pick(SUBIDA_DESC), ctx)+' '+det[0]; }
  else if (tipo==='descida'){ s.nome = rng.pick(DESCIDA_NOMES); s.desc = fill(rng.pick(DESCIDA_DESC), ctx)+' '+det[0]; }
  else if (tipo==='chefe'){ s.nome = fill(rng.pick(T.chefe), ctx);
    if (d.chefe){ const c=d.chefe, cx=ctxChefe(c); s.desc = fill(rng.pick(PRESENCA[c.papel||c.tipo]), cx)+' '+rng.pick(COVIL_CAT[c.cat]||COVIL_CAT.monstro)+' '+det[0]; }
    else s.desc = det[0]+' '+det[1]; }
  else if (tipo==='secreta'){ s.nome = rng.pick(SECRETA_NOMES); s.desc = rng.pick(SECRETA_DESC)+' '+det[0]; }
  else { s.nome = nomeUsado || rng.pick(T.salas); s.desc = det[0] + (rng.chance(.5)?' '+det[1]:''); }
  const ritmo = {leve:{0:6,1:3,2:1}, padrao:{0:4,1:4,2:2}, pesado:{0:2,1:4,2:4}}[p.ritmo] || {0:4,1:4,2:2};
  const enc = chefe => { const e = buildEncounter(rng, p, chefe?2:+rng.weighted(ritmo), chefe, chefe ? chefeForcado(d) : null);
    e.comport = chefe ? (d.chefe ? fill(COMPORT_CHEFE[d.chefe.papel||d.chefe.tipo], ctxChefe(d.chefe)) : fill('O chefe, {n}, lidera os defensores e luta até o fim, a menos que os personagens ofereçam algo que deseje mais do que a vitória.', ctx)) : fill(rng.pick(AB?COMPORT_AB:T.urbano?COMPORT_URB:COMPORT), ctx); return e; };
  if (tipo==='descida' && rng.chance(.6)){ s.encontro = buildEncounter(rng,p,rng.chance(.5)?2:1,false); s.encontro.comport = fill(GUARDA_ESCADA, ctx); }
  if (tipo==='combate'){ s.encontro = enc(false); if (rng.chance(.5)) s.tesouro = genTesouro(rng,t,'individual',p.itens,US); }
  if (tipo==='chefe'){ s.encontro = enc(true); s.tesouro = genTesouro(rng,t,'chefe',p.itens,US); }
  if (tipo==='entrada' && rng.chance(.35)){ s.encontro = buildEncounter(rng,p,0,false); s.encontro.comport = 'Vigiam a entrada; um deles corre para dar o alarme na '+(AB?'área ':T.palavras?T.palavras.s+' ':'sala ')+Math.min(2,ns)+'.'; }
  /* sala Armadilha (pedido de 23/12): metade das vezes com monstros que lutam em volta da armadilha (encontro mais leve) e metade com tesouro */
  if (tipo==='armadilha'){ s.armadilha = armDe(rng.pick(ARM), ctx);
    if (rng.chance(.5)){ s.encontro = buildEncounter(rng, p, rng.chance(.6)?0:1, false); s.encontro.comport = rng.pick(ARM_GUARDA); }
    if (rng.chance(.5)) s.tesouro = genTesouro(rng,t,'individual',p.itens,US); }
  if (tipo==='tesouro'){ s.tesouro = genTesouro(rng,t,'tesouro',p.itens,US); if (rng.chance(.4)) s.armadilha = armDe(rng.pick(ARM), ctx, 'Mexer no tesouro'); }
  if (tipo==='secreta'){
    s.tesouro = genTesouro(rng,t,'tesouro',p.itens,US);
    if (rng.chance(.6)){ s.encontro = buildEncounter(rng,p,1,false); s.encontro.comport = fill(rng.pick(SECRETA_GUARDA), ctx); }
    else if (rng.chance(.5)) s.armadilha = armDe(rng.pick(ARM), ctx, 'Mexer no tesouro');
  }
  const sec = portasSecretas(d.mapa);
  if (tipo==='misterio'){
    const outras = sec.filter(x=>x.sala!==i), alvo = outras.length ? rng.pick(outras) : (sec.length ? rng.pick(sec) : null);
    if (alvo){ ctx.ks = alvo.sala+1; ctx.sdir = alvo.dir; }
    s.misterio = fill(rng.pick(AB ? MISTERIOS_AB : T.urbano ? MISTERIOS_URB : alvo ? MISTERIOS : MISTERIOS.filter(x=>!x.includes('{ks}'))), ctx);
  }
  if (tipo==='descanso') s.descanso = rng.pick(AB?DESCANSOS_AB:T.urbano?DESCANSOS_URB:DESCANSOS);
  if (tipo==='vazia'){
    const aqui = sec.filter(x=>x.sala===i);
    if (aqui.length){ ctx.sdir = rng.pick(aqui).dir; s.pista = fill(PISTA_SECRETA, ctx); }
    else s.pista = fill(rng.pick(AB?PISTAS_AB:T.urbano?PISTAS_URB:PISTAS), ctx);
  }
  return s;
}
/* ===== armadilhas nos corredores (trilhas, no campo aberto) =====
   Corredor = trecho ligado de quadrados de corredor do mapa. No máximo 2 armadilhas a cada 5 corredores;
   a chance cai com menos tesouro (ARM_CORR). Fica fora do quadrado encostado em sala ou porta. */
/* corredores do andar aberto: salas que cada um liga e quadrados livres (longe de salas e portas) */
function corredoresDe(d){
  const m=d.mapa, W=m.w, H=m.h, G=m.grid;
  const seen=new Uint8Array(W*H), comps=[], V4=[[1,0],[-1,0],[0,1],[0,-1]];
  for (let n=0;n<W*H;n++){
    if (G[n]!=='2' || seen[n]) continue;
    const cells=[], fila=[n]; seen[n]=1;
    while(fila.length){ const c=fila.pop(); cells.push(c); const x=c%W, y=(c-x)/W;
      for (const [dx,dy] of V4){ const i=x+dx, j=y+dy, k=j*W+i; if (i<0||j<0||i>=W||j>=H||seen[k]||G[k]!=='2') continue; seen[k]=1; fila.push(k); } }
    comps.push(cells.sort((a,b)=>a-b));
  }
  const salaDe = (x,y) => m.rooms.findIndex(r=>naSala(r,x,y));
  const portas = new Set(m.doors.map(p=>p.y*W+p.x));
  const info = comps.map(cells=>{
    const salas=new Set(), livres=[];
    cells.forEach(c=>{ const x=c%W, y=(c-x)/W; let encosta=false;
      for (const [dx,dy] of V4){ const i=x+dx, j=y+dy; if (i<0||j<0||i>=W||j>=H) continue;
        if (G[j*W+i]==='1'){ encosta=true; const r=salaDe(i,j); if (r>=0) salas.add(r); } }
      if (!encosta && !portas.has(c) && !vaoTem(m, c)) livres.push(c); });
    return {salas:[...salas].sort((a,b)=>a-b), livres, cells};
  }).filter(o=>o.salas.length);
  return info;
}
/* salas (número, a partir de 1) ligadas pelo corredor que passa em (x, y); trecho solto = a sala mais próxima */
function corrSalas(d, x, y){
  const n = y*d.mapa.w+x, o = corredoresDe(d).find(q=>q.cells.includes(n)); if (o) return o.salas.map(s=>s+1);
  let b = 0, bd = 1e9; d.mapa.rooms.forEach((r, i)=>{ const dd = Math.hypot(r.x+r.w/2-x-.5, r.y+r.h/2-y-.5); if (dd<bd){ bd = dd; b = i; } }); return [b+1];
}
/* planta editada: o que está em corredor e continua em cima de chão fica, com os números novos das salas */
const corrRever = (d, L) => L.filter(a=>a && d.mapa.grid[a.y*d.mapa.w+a.x]==='2' && !vaoTem(d.mapa, a.y*d.mapa.w+a.x)).map(a=>({...a, salas:corrSalas(d, a.x, a.y)}));
function genArmCorr(d, rng){
  const m=d.mapa, W=m.w, t=tierOf(paramsAndar(d).nivel), info = corredoresDe(d);
  const N = info.length, max = Math.floor(N*2/5);
  const n = Math.min(max, Math.floor(N*(ARM_CORR[d.params.itens] ?? ARM_CORR.normal) + rng.f()));
  if (n<=0) return [];
  const cand = rng.shuffle(info.filter(o=>o.livres.length)).sort((a,b)=>(b.livres.length>=3)-(a.livres.length>=3));
  const lista = armCorrDe(d.params.tema), usadas = new Set();
  return cand.slice(0,n).map(o=>{
    const c = o.livres[Math.floor(o.livres.length/2)], x=c%W, y=(c-x)/W;
    const livres = lista.filter(z=>!usadas.has(z.nome)), a = rng.pick(livres.length ? livres : lista); usadas.add(a.nome);
    const nv = paramsAndar(d).nivel, ctx = {det:TDC.det[t-1], sv:TDC.sv[t-1], dano:danoArm(nv,'forte'), leve:danoArm(nv,'leve'), k:o.salas[o.salas.length-1]+1, n:d.vilao, pouco:''};
    return {x, y, salas:o.salas.map(s=>s+1), ...armDe(a, ctx)};
  });
}
/* perigos do Homebrew em todos os andares: s.perigo nas salas e perCorr (A.perCorr) nos corredores. Só roda se houver perigo do tema;
   em cada andar só entram os perigos cuja faixa de níveis inclui o nível daquele andar. */
function genPerigos(d, rng){
  const doTema = HB_PER.filter(x=>x.temas.includes(d.params.tema)); if (!doTema.length) return;
  (d.andares || [d]).forEach((A, k)=>{
    if (d.andares) irAndar(d, k);
    const p = paramsAndar(d), lista = doTema.filter(x=>p.nivel>=x.min && p.nivel<=x.max), corr = lista.filter(x=>!x.soSalas);
    if (!lista.length){ A.perCorr = []; d.perCorr = A.perCorr; return; }
    const t = tierOf(p.nivel), m = d.mapa, W = m.w, ns = m.rooms.length, nsv = ns - (m.secretas||[]).length;
    const ctx = kk => ({det:TDC.det[t-1], sv:TDC.sv[t-1], dano:danoArm(p.nivel,'forte'), leve:danoArm(p.nivel,'leve'), k:kk, n:d.vilao, pouco:''});
    const maxS = Math.max(1, Math.floor(ns/4)); let n = 0;
    rng.shuffle(d.salas.map((_,i)=>i)).forEach(i=>{
      if (n>=maxS || d.salas[i].tipo==='entrada' || !rng.chance(PER_SALA)) return;
      d.salas[i].perigo = perDe(rng.pick(lista), ctx(i+1<nsv ? i+2 : 1)); n++; });
    const out = [];
    if (corr.length){
      const info = corredoresDe(d).filter(o=>o.livres.length), maxC = Math.max(1, Math.floor(info.length/6));
      const arm = new Set((d.armCorr||[]).map(a=>a.y*W+a.x));
      rng.shuffle(info).forEach(o=>{
        if (out.length>=maxC || !rng.chance(PER_CORR)) return;
        const livres = o.livres.filter(c=>!arm.has(c)); if (!livres.length) return;
        const c = livres[Math.floor(livres.length/4)], x = c%W, y = (c-x)/W;
        out.push({x, y, salas:o.salas.map(s=>s+1), ...perDe(rng.pick(corr), ctx(o.salas[o.salas.length-1]+1))}); });
    }
    A.perCorr = out; d.perCorr = out;
  });
  if (d.andares) irAndar(d, 0);
}
/* ===== rios, abismos e lava com ponte (pedido de 30/12, mesa-pontes.js gerar) =====
   Só nos lugares abertos e nas cavernas; prédio não tem. p = chance de um andar ter (campo "Rios e pontes" em "Às vezes"); v = sorteio do tipo.
   A altura do abismo cresce com o nível (1d6 de dano a cada 3 m de queda). Rng próprio: o resto da masmorra sai igual. */
const RIOS = {
  floresta:{p:.6, v:{r:1}, mats:['madeira','madeira','pedra','corda']}, pantano:{p:.5, v:{r:1}, mats:['madeira']}, ermos:{p:.5, v:{r:1}, mats:['pedra','madeira']},
  montanha:{p:.7, v:{a:75, r:25}, mats:['corda','corda','madeira']}, caverna:{p:.55, v:{r:45, a:45, l:10}, mats:['corda','madeira','pedra']}, esgoto:{p:.7, v:{r:1}, mats:['pedra','pedra','madeira'], reto:true}
};
const RIOS_OP = {tema:'Às vezes', sim:'Sempre', nao:'Nunca'};
function genVaos(d, k, rng){
  const R = RIOS[d.params.tema], q = d.params.rios || 'tema'; if (!R || q==='nao' || !PT() || !PT().gerar) return;
  if (q!=='sim' && !rng.chance(R.p)) return;
  const t = rng.weighted(R.v), nv = paramsAndar(d).nivel, m = d.mapa, esc = d.salas.map((s, i)=>ehEscada(s, 'descida') || ehEscada(s, 'subida') ? i : -1).filter(i=>i>=0);
  const v = t==='a' ? 'a'+3*rng.int(2, nv<5 ? 3 : nv<11 ? 5 : 8) : t;
  if (!PT().gerar(m, rng, {v, larg:t==='a' || !rng.chance(.3) ? 2 : 3, mats:R.mats, reto:!!R.reto, fora:[...esc, ...(m.secretas||[]).map(x=>x.sala)]})) return;
  d.salas.forEach((s, i)=>{ const f = vaoFrase(d, i); if (f) s.desc = (s.desc ? s.desc+' ' : '')+f; });
}
/* a frase da descrição da sala cortada por um vão ('' = não tem) */
const VAO_PONTE = {madeira:'uma ponte de madeira', pedra:'uma ponte de pedra', corda:'uma ponte de corda, que balança a cada passo,'};
function vaoFrase(d, i){
  const m = d.mapa, r = m.rooms[i], P = PT(); if (!r || !P || !P.tem(m)) return '';
  const dentro = n => { const x = n % m.w, y = Math.floor(n / m.w); return x>=r.x && y>=r.y && x<r.x+r.w && y<r.y+r.h; }, n = Object.keys(m.vaos).map(Number).filter(dentro); if (n.length < 4) return '';
  const p = (m.pontes||[]).filter(x=>x.c.some(dentro)), t = P.tipo(m, n[0]), esg = d.params.tema==='esgoto';
  const que = t==='a' ? 'Um abismo de '+String(P.altura(m, n[0])).replace('.', ',')+' m de fundo' : t==='l' ? 'Um rio de lava' : esg ? 'Um canal de água suja' : d.params.tema==='caverna' ? 'Um rio subterrâneo' : 'Um rio';
  return que+' corta o lugar de lado a lado'+(p.length===1 ? '; '+(VAO_PONTE[p[0].m]||VAO_PONTE.madeira)+' liga as margens' : p.length>1 ? '; pontes ligam as margens' : '')+'.';
}
function genErrantes(rng, d){
  const out=[]; for(let i=0;i<6;i++){ const e=buildEncounter(rng, d.params, 0, false); out.push(e.grupos.map(gp=>gp.qtd+'× '+gp.pt).join(' e ')+' ('+fmt(e.xp)+' XP)'); }
  return out;
}
/* tipos das salas de um andar: a primeira é a chegada, a última comum é o chefe (ou a escada para baixo), depois as secretas */
function tiposAndar(rng, mapa, primeiro, ultimo){
  const ns = mapa.rooms.length, nb = ns - mapa.secretas.length;
  const tipos = [primeiro];
  /* sala vazia: só 10% das que saem vazias ficam assim; as outras 90% são sorteadas de novo entre os outros tipos */
  /* armadilha com peso 26 (o dobro desde 23/12) */
  const sortear = () => { const t = rng.weighted({combate:40, armadilha:26, tesouro:9, vazia:18, misterio:12, descanso:5});
    return t==='vazia' && !rng.chance(0.1) ? rng.weighted({combate:40, armadilha:26, tesouro:9, misterio:12, descanso:5}) : t; };
  for(let i=1;i<nb-1;i++) tipos.push(sortear());
  tipos.push(ultimo);
  if (nb>=6){
    if (!tipos.includes('tesouro')) tipos[rng.int(1,nb-2)]='tesouro';
    if (!tipos.includes('armadilha')){ let j=rng.int(1,nb-2); if (tipos[j]==='tesouro') j = j===1?2:j-1; tipos[j]='armadilha'; }
  }
  for(let i=nb;i<ns;i++) tipos.push('secreta');
  return tipos;
}
/* masmorra de vários andares: d.andares[k] = {mapa, salas, armCorr}. d.mapa, d.salas e d.armCorr apontam
   para o andar aberto (os mesmos objetos), então o resto do gerador funciona sem mudar. Ao salvar, só vai d.andares. */
function irAndar(d, k){
  if (!d || !d.andares || !d.andares.length) return;
  k = Math.max(0, Math.min(d.andares.length-1, +k||0)); const A = d.andares[k];
  d.andar = k; d.mapa = A.mapa; d.salas = A.salas; d.armCorr = A.armCorr; d.perCorr = A.perCorr; d.armAchCorr = A.armAchCorr; d.perAchCorr = A.perAchCorr;
  if (d.id) S.andarDe[d.id] = k;
}
function prepar(d){ if (d && !d.luz) d.luz = {on:true, pj:{}}; /* masmorras antigas, sem configuração de luz: iluminação ligada (o mestre pode desligar) */
  if (d && d.andares) irAndar(d, d.id && S.andarDe[d.id]!=null ? S.andarDe[d.id] : d.grupoEm ? d.grupoEm.andar : (d.andar||0)); return d; }
function paraSalvar(d){ const c = clone(d); if (c.andares){ delete c.mapa; delete c.salas; delete c.armCorr; delete c.perCorr; delete c.armAchCorr; delete c.perAchCorr; delete c.andar; } return c; }
const nAndares = d => d.andares ? d.andares.length : 1;
/* andares mais fundos são mais difíceis: cada andar abaixo do primeiro conta como 1 nível a mais
   para encontros, CDs de armadilhas e portas e tesouro. O nível do grupo (d.params.nivel) não muda. */
const nivelAndar = (nivel, k) => Math.min(20, nivel + (k||0));
function paramsAndar(d){ const k = d && d.andares ? (d.andar||0) : 0; return k ? {...d.params, nivel:nivelAndar(d.params.nivel, k)} : d.params; }
/* traços de criaturas (regras de 2024 para mestres): dão personalidade sem mudar PV nem dano, então o ND fica igual.
   Na geração, 10% dos monstros (arredondado) ganham 1 traço sorteado; o chefe nunca. Só o mestre vê. */
const TRACOS = {
  'Agouro da Morte':'Ao morrer, uma criatura aleatória a até 3 m dela sofre os efeitos da magia Perdição (CD 13 para evitar), pela duração completa.',
  'Ancestralidade Feérica':'Vantagem nas salvaguardas contra ficar ou continuar Enfeitiçada, e magia não a faz dormir.',
  'Aversão ao Fogo':'Quando sofre dano de fogo, tem desvantagem em jogadas de ataque e testes de atributo até o fim do próximo turno dela.',
  'Caos Dimensional':'Emanação de 9 m de energia caótica: ninguém mais consegue se teleportar para dentro ou para fora dela; a tentativa é perdida.',
  'Cólera de Guerreiro':'Vantagem nas jogadas de ataque corpo a corpo contra criaturas Sangrando (com metade dos PV ou menos).',
  'Conexão Ressonante':'Ligada por magia a uma criatura ou objeto: sabe o caminho mais direto até ele enquanto estiverem a até 1,5 km.',
  'Desintegração':'Ao morrer, o corpo e os pertences não mágicos viram pó; os itens mágicos ficam no lugar.',
  'Discípulo dos Nove Infernos':'Ao morrer, do corpo sai um diabrete hostil, no mesmo espaço.',
  'Emissário de Juiblex':'Ao morrer, do corpo sai uma geleia ocre hostil, no mesmo espaço.',
  'Empatia com Feras':'Conversa com feras como se tivessem um idioma em comum.',
  'Hospedeiro de Slaad':'Ao morrer, do corpo sai um girino de slaad hostil, no mesmo espaço.',
  'Inabalável':'Não pode ficar Amedrontada enquanto enxergar um aliado a até 9 m.',
  'Luz':'Brilha com luz plena num raio de 3 m e meia-luz por mais 3 m. Ação bônus: apaga ou reacende. A luz some quando morre.',
  'Manto de Melancolia':'Emanação de 6 m de energia do Sombral: as outras criaturas nela têm desvantagem em testes e salvaguardas de Carisma.',
  'Manto Telepático':'Imune a efeitos que percebam suas emoções ou leiam seus pensamentos e a magias de Adivinhação. Ação bônus: desliga ou religa o traço.',
  'Mimetismo':'Imita sons de feras e vozes de humanoides. Quem ouvir percebe a imitação com Sabedoria (Intuição) CD 14.',
  'Monstro de Cerco':'Causa dano dobrado a objetos e estruturas.',
  'Proibição':'Não consegue entrar numa residência sem ser convidada por alguém que mora nela.',
  'Prontidão em Batalha':'Vantagem nas jogadas de iniciativa.',
  'Talento Selvagem':'Conjura um truque à escolha do mestre, sem componentes, usando Inteligência, Sabedoria ou Carisma.',
  'Tolerância a Veneno':'Vantagem nas salvaguardas contra ficar ou continuar Envenenada.',
  'Ventriloquismo':'Ao falar, pode fazer a voz sair de um ponto a até 9 m dela.',
  'Vínculo Telepático':'Ligada à mente de outra criatura: conversam por telepatia enquanto estiverem no mesmo plano.'
};
const TRACOS_N = Object.keys(TRACOS), TRACO_CHANCE = .1;
/* grupos que podem ganhar traço: o primeiro grupo do encontro do chefe é o próprio chefe */
const gruposComTraco = (e, chefe) => e ? e.grupos.filter((g,j)=>!(chefe && j===0)) : [];
function sortearTraco(rng, usados){ const livres = TRACOS_N.filter(n=>!usados.has(n)); const n = rng.pick(livres.length ? livres : TRACOS_N); usados.add(n); return n; }
/* masmorra nova: exatamente 10% dos monstros (arredondado), sorteados entre todos os andares */
function aplicarTracos(d, rng){
  const todas = d.andares ? d.andares.flatMap(A=>A.salas) : d.salas, vagas = [];
  todas.forEach(x=>gruposComTraco(x.encontro, x.tipo==='chefe').forEach(g=>{ for (let q=0;q<g.qtd;q++) vagas.push(g); }));
  const n = Math.round(vagas.length*TRACO_CHANCE), usados = new Set();
  rng.shuffle(vagas).slice(0, n).forEach(g=>{ (g.tracos = g.tracos||[]).push(sortearTraco(rng, usados)); });
}
/* encontro gerado de novo: cada monstro (menos o chefe) tem 10% de chance */
function tracosEncontro(rng, e, chefe){
  const usados = new Set();
  gruposComTraco(e, chefe).forEach(g=>{ for (let q=0;q<g.qtd;q++) if (rng.chance(TRACO_CHANCE)) (g.tracos = g.tracos||[]).push(sortearTraco(rng, usados)); });
}
function genDungeon(params){
  const p = {...params, nivel:Math.max(1,Math.min(20,+params.nivel||1)), jogadores:Math.max(1,Math.min(8,+params.jogadores||4))};
  const semente = (p.semente||'').trim() || randSeed();
  const rng = makeRng(semente+'|'+p.tema+'|'+p.tamanho+'|'+p.nivel+'|'+p.jogadores+'|'+p.ritmo);
  const T = TEMAS[p.tema];
  /* andares: o mestre escolhe antes de gerar (campo Andares). Campo aberto tem sempre 1. */
  const nA = T.aberto ? 1 : Math.max(1, Math.min(MAX_ANDARES, Math.floor(+p.andares||1)));
  /* o chefe mora no último andar: escolhido para o desafio daquele andar */
  const chefe = montarChefe(rng, T, buildEncounter(rng, nA>1 ? {...p, nivel:nivelAndar(p.nivel, nA-1)} : p, 2, true).grupos[0].en);
  const cx = ctxChefe(chefe), vilao = chefe.nome;
  const nomeTit = T.titulo==='pessoa' && chefe.tipo==='pessoa' ? vilao : chefe.lugar;
  const mapa = genMap(rng, p.tamanho, p.tema, T.aberto ? null : makeRng(semente+'|secretas|'+p.tamanho+'|'+p.tema));
  const ns = mapa.rooms.length;
  const d = {id:null, nome:(p.nome||'').trim() || fill(rng.pick(T.titulos),{n:nomeTit}), vilao, chefe, gancho:fill(rng.pick(T.ganchos[chefe.tipo==='fera'?'fera':'pessoa']), cx), semente,
    params:{tema:p.tema, tamanho:p.tamanho, nivel:p.nivel, jogadores:p.jogadores, ritmo:p.ritmo, itens:ITEM_QTD[p.itens]?p.itens:'normal', campanha:String(p.campanha||''), ...(p.rios && p.rios!=='tema' && RIOS_OP[p.rios] ? {rios:p.rios} : {})}, mapa, salas:[], errantes:[], publicada:false, criada:Date.now(), atualizada:Date.now()};
  if (nA>1){ d.params.andares = nA; d.andar = 0; d.andares = [{mapa:d.mapa, salas:d.salas}]; }
  const gerarSalas = (r, m, primeiro, ultimo) => {
    const tipos = tiposAndar(r, m, primeiro, ultimo), nomes = r.shuffle(T.salas); let ni=0;
    tipos.forEach((tp,i)=>{ d.salas.push(genSala(r, d, i, tp, d.mapa.rooms[i].nome || nomes[(ni++)%nomes.length])); });
  };
  gerarSalas(rng, mapa, 'entrada', nA>1 ? 'descida' : 'chefe');
  for (let k=1; k<nA; k++){ /* cada andar com rng próprio: o 1º andar não muda */
    const rk = makeRng(semente+'|andar|'+k+'|'+p.tema+'|'+p.tamanho+'|'+p.nivel+'|'+p.jogadores+'|'+p.ritmo);
    const mk = genMap(rk, p.tamanho, p.tema, makeRng(semente+'|secretas|'+k+'|'+p.tamanho+'|'+p.tema));
    d.andares.push({mapa:mk, salas:[]}); irAndar(d, k);
    gerarSalas(rk, mk, 'subida', k===nA-1 ? 'chefe' : 'descida');
  }
  if (nA>1){ d.andares.forEach((A, k)=>{ irAndar(d, k); genVaos(d, k, makeRng(semente+'|vaos|'+k+'|'+p.tamanho+'|'+p.tema)); }); irAndar(d, 0); }
  else genVaos(d, 0, makeRng(semente+'|vaos|0|'+p.tamanho+'|'+p.tema));
  d.errantes = genErrantes(rng, d);
  if (nA>1) d.andares.forEach((A,k)=>{ irAndar(d, k); A.armCorr = genArmCorr(d, makeRng(semente+'|corredores|'+(k?k+'|':'')+p.tamanho+'|'+p.tema)); });
  if (nA>1) irAndar(d, 0);
  else d.armCorr = genArmCorr(d, makeRng(semente+'|corredores|'+p.tamanho+'|'+p.tema)); /* rng próprio: não muda o resto da masmorra */
  aplicarTracos(d, makeRng(semente+'|tracos')); /* rng próprio: não muda o resto da masmorra */
  genPerigos(d, makeRng(semente+'|perigos')); /* idem; só com perigos do Homebrew */
  /* névoa de guerra: os jogadores começam vendo só a entrada, onde o grupo está */
  genObjetos(d, makeRng(semente+'|objetos')); /* rng próprio: não muda o resto da masmorra */
  d.nevoa = true; (d.andares ? d.andares[0].salas : d.salas)[0].revelada = true; d.grupoEm = {andar:0, sala:0};
  d.luz = {on:true, pj:{}}; /* iluminação dinâmica ligada por padrão nas masmorras novas (o mestre pode desligar) */
  return d;
}

/* ================= montar a masmorra à mão (pedido de 2026-12-15) =================
   O mestre desenha a planta na grade, como no mapa do mundo: salas (arrastando um retângulo), corredores (arrastando),
   portas (tocando na passagem; cada toque troca o tipo), apagar, e marca a entrada e o chefe. Enquanto monta, cada sala
   tem um conteúdo provisório (s.mt). Em "Pronto", a Mesa numera as salas a partir da entrada (chefe por último, salas que
   só se alcançam por porta secreta depois dele), sorteia o chefe e preenche as salas novas pelo tema e nível, como o gerador
   (as salas que já tinham conteúdo continuam iguais). O resultado tem o mesmo formato das masmorras geradas, então tokens,
   luz, névoa, combate e o painel de cada sala funcionam igual. Também serve para mexer na planta de uma masmorra gerada
   (de um andar e sem planta de prédio). Estado da edição em S.mt; a sala guarda o id "rid" para não perder o conteúdo. */
const MT_FERR = {sala:['▭','Sala','Arraste no mapa para desenhar uma sala (pelo menos 2×2 quadrados; pode encostar em outra sala, mas não ficar por cima).'],
  corredor:['┅','Corredor','Arraste para abrir passagens de 1 quadrado entre as salas.'],
  porta:['🚪','Porta','Toque num quadrado de passagem logo fora da sala para pôr uma porta. Cada toque troca: comum, trancada, emperrada, secreta, sem porta.'],
  janela:['🪟','Janela','Toque num quadrado de passagem logo fora da sala (como a porta) ou numa linha da grade para pôr uma janela: ninguém passa, ataca ou lança magia por ela; a visão e a luz passam quando ela está aberta. No jogo, com a iluminação ligada, o mestre toca nela para abrir ou fechar. Toque de novo para tirar.'],
  /* paredes finas (Parte 3, Bloco A): na linha entre dois quadrados */
  parede:['📏','Parede fina','Arraste de um canto da grade até outro para pôr uma parede na linha entre os quadrados (reta ou em diagonal; para curvas, vários trechos curtos). Toque numa parede fina para apagar o trecho.'],
  portaL:['🚪','Porta na linha','Toque numa linha da grade (a borda entre dois quadrados) para pôr uma porta de 1 quadrado. Cada toque troca: comum, trancada, emperrada, secreta, janela, nada. Vale também para as portas e janelas de um mapa importado.'],
  apagar:['🧽','Apagar','Arraste para apagar passagens. Tocar numa sala apaga a sala inteira.'],
  entrada:['🏁','Entrada','Toque na sala onde o grupo chega.'],
  chefe:['👑','Chefe','Toque na sala do chefe.'],
  /* só nas masmorras que vieram da imagem (Parte 2, Etapa 1) */
  juntar:['🧩','Juntar','Toque em duas salas vizinhas para virarem uma só (a primeira fica com o número).'],
  separar:['🔀','Separar','Toque numa sala juntada para as partes voltarem a ser salas separadas.'],
  /* vãos e pontes (mesa-pontes.js, pedido de 28/12) */
  vao:['🌊','Vão','Arraste para pintar um rio, um abismo ou lava, dentro de uma sala, num corredor ou na rocha entre duas salas. Dá para ver, atirar e lançar magia por cima, mas não para andar.'],
  ponte:['🌉','Ponte','Arraste de uma margem à outra, por cima de um vão, para pôr uma ponte (arraste um retângulo para uma ponte larga). Toque numa ponte para tirar. No jogo, o mestre toca nela para levantar, baixar ou quebrar.'],
  virar:['🏠','Virar sala','Toque num recanto (chão sem número, contornado de pontinhos) para ele virar sala.']};
const MT_FERR_IMG = new Set(['juntar','separar','virar']);
const mtDaImagem = d => !!(d && d.mapa && (d.mapa.daImagem || d.mapa.fundo));
const MT_PORTAS = ['normal','trancada','emperrada','secreta'];
let mtRid = 0;
const mtNovoRid = () => 'r'+Date.now().toString(36)+(mtRid++);
const mtProvisoria = k => ({tipo:'vazia', nome:'Sala '+(k+1), desc:'', notas:'', mt:true});
/* ---- paredes finas e portas na linha (mesa-paredes.js) ---- */
const mtPW = () => window.MESA_PAREDES || null;
const mtNovoPid = () => Date.now().toString(36).slice(-5) + (mtRid++).toString(36);
const mtCanto = (m, fx, fy) => [Math.max(0, Math.min(m.w, Math.round(fx))), Math.max(0, Math.min(m.h, Math.round(fy)))];
/* soltou o arraste da Parede fina: canto a canto vira um trecho; tocar (sem arrastar) apaga o trecho mais perto */
function mtParede(d, a, b, f){
  const m = d.mapa, PW = mtPW(); if (!PW) return 'As paredes finas não carregaram. Recarregue a página.';
  if (a[0]===b[0] && a[1]===b[1]){
    const q = PW.perto(m, f[0], f[1], 'parede'); if (!q || q.parede==null) return 'Arraste de um canto da grade até outro para pôr uma parede. Para apagar, toque em cima de uma parede fina.';
    m.paredes.splice(q.parede, 1); if (!m.paredes.length) delete m.paredes; return '';
  }
  (m.paredes || (m.paredes = [])).push({i:mtNovoPid(), a:a.slice(), b:b.slice()}); return '';
}
/* 🪟 Janela (pedido de 23/12): num quadrado de passagem entre paredes, como a porta (m.doors com t 'janela'), ou numa linha da grade
   (m.janelas, como a das paredes finas). Ninguém passa, ataca ou lança magia por ela; a visão e a luz passam quando está aberta
   (começa aberta; f = fechada). Tocar de novo tira; numa porta, a porta vira janela. */
function mtJanela(d, fx, fy){
  const m = d.mapa, PW = mtPW(), ex = Math.abs(fx - Math.round(fx)), ey = Math.abs(fy - Math.round(fy));
  if (PW && Math.min(ex, ey) <= .2){
    const q = PW.perto(m, fx, fy, 'linha');
    if (q && q.janela != null){ m.janelas.splice(q.janela, 1); if (!m.janelas.length) delete m.janelas; return ''; }
    const L = m.janelas || [];
    if (q && q.porta){ const P = m.portasL, ch = PW.chaveP(q.porta); P.splice(P.indexOf(q.porta), 1); if (!P.length) delete m.portasL; if (m.abertas) m.abertas = m.abertas.filter(x=>x!==ch);
      L.push({i:mtNovoPid(), a:q.porta.a.slice(), b:q.porta.b.slice()}); m.janelas = L; return ''; }
    let a, b; if (ex <= ey){ const X = Math.round(fx), Y = Math.floor(fy); a = [X, Y]; b = [X, Y+1]; } else { const Y = Math.round(fy), X = Math.floor(fx); a = [X, Y]; b = [X+1, Y]; }
    if (a[0]<0 || a[1]<0 || b[0]>m.w || b[1]>m.h) return 'Toque numa linha dentro do mapa.';
    L.push({i:mtNovoPid(), a, b}); m.janelas = L; return '';
  }
  const i = Math.floor(fx), j = Math.floor(fy), at = (x, y) => x<0 || y<0 || x>=m.w || y>=m.h ? false : m.grid[y*m.w+x]!=='0';
  const k = m.doors.findIndex(dr=>dr.x===i && dr.y===j);
  if (k >= 0 && m.doors[k].t==='janela'){ m.doors.splice(k, 1); return ''; }
  if (!at(i, j) || mtSalaEm(m, i, j)>=0) return 'A janela vai num quadrado de passagem logo fora da sala (como a porta) ou numa linha da grade.';
  const L = at(i-1, j), R = at(i+1, j), U = at(i, j-1), D = at(i, j+1);
  if (!((L&&R&&!U&&!D) || (U&&D&&!L&&!R))) return 'Aqui não cabe janela: ela precisa de parede dos dois lados e passagem na frente e atrás.';
  if (k >= 0){ const dr = m.doors[k]; dr.t = 'janela'; delete dr.f; if (m.abertas) m.abertas = m.abertas.filter(x=>x!==j*m.w+i); return ''; }
  m.doors.push({x:i, y:j, o:L&&R ? 'h' : 'v', t:'janela'}); return '';
}
/* toque com a Porta na linha: a borda mais perto do toque; cada toque troca o tipo (comum, trancada, emperrada, secreta),
   depois vira janela, depois sai. Porta ou janela que já está ali (também as importadas, de mais de 1 quadrado) é a que muda. */
function mtPortaL(d, fx, fy){
  const m = d.mapa, PW = mtPW(); if (!PW) return 'As paredes finas não carregaram. Recarregue a página.';
  const q = PW.perto(m, fx, fy, 'linha');
  if (q && q.porta){ const L = m.portasL, i = L.indexOf(q.porta), prox = MT_PORTAS.indexOf(q.porta.t) + 1;
    if (prox < MT_PORTAS.length){ q.porta.t = MT_PORTAS[prox]; return ''; }
    const ch = PW.chaveP(q.porta); L.splice(i, 1); if (m.abertas) m.abertas = m.abertas.filter(x=>x!==ch); if (!L.length) delete m.portasL;
    (m.janelas || (m.janelas = [])).push({i:mtNovoPid(), a:q.porta.a.slice(), b:q.porta.b.slice()}); return ''; }
  if (q && q.janela != null){ m.janelas.splice(q.janela, 1); if (!m.janelas.length) delete m.janelas; return ''; }
  const ex = Math.abs(fx - Math.round(fx)), ey = Math.abs(fy - Math.round(fy));
  if (Math.min(ex, ey) > .3) return 'Toque bem em cima de uma linha da grade (a borda entre dois quadrados).';
  let a, b;
  if (ex <= ey){ const X = Math.round(fx), Y = Math.floor(fy); a = [X, Y]; b = [X, Y+1]; } else { const Y = Math.round(fy), X = Math.floor(fx); a = [X, Y]; b = [X+1, Y]; }
  if (a[0]<0 || a[1]<0 || b[0]>m.w || b[1]>m.h) return 'Toque numa linha dentro do mapa.';
  const k = PW.chave(a[0], a[1], b[0], b[1]), L = m.portasL || (m.portasL = []), i = L.findIndex(p=>PW.chave(p.a[0], p.a[1], p.b[0], p.b[1])===k);
  if (i < 0){ L.push({i:mtNovoPid(), a, b, t:'normal'}); return ''; }
  const prox = MT_PORTAS.indexOf(L[i].t) + 1;
  if (prox < MT_PORTAS.length){ L[i].t = MT_PORTAS[prox]; return ''; }
  const ch = PW.chaveP(L[i]); L.splice(i, 1); if (m.abertas) m.abertas = m.abertas.filter(x=>x!==ch);
  if (!L.length) delete m.portasL; return '';
}
/* no editor, com imagem por cima (referência ou fundo), as paredes finas, portas e janelas são desenhadas de novo por cima dela, em dourado:
   sem isso a imagem meio transparente esconde o que o mestre precisa conferir e corrigir (fora do cache do mapa) */
function mtFinasPintar(cv, d, c, dpr){
  const PW = mtPW(); if (!S.mt || S.mt.d!==d || !(MT_IMG || d.mapa.fundo) || !PW || !PW.tem(d.mapa)) return;
  const x = cv.getContext('2d'), css = getComputedStyle(document.documentElement), col = n => css.getPropertyValue(n).trim();
  x.save(); x.setTransform(dpr,0,0,dpr,0,0); desenhaFinas(x, c, d, d.mapa, null, true, '#e0b555', col('--floor'), col); x.restore();
}
/* prévia do trecho enquanto arrasta (fora do cache do mapa) */
function mtParPintar(cv, d, c, dpr){
  const A = mtParArr; if (!A || !S.mt || S.mt.d!==d) return; const x = cv.getContext('2d'), PW = mtPW(); if (!PW) return;
  x.save(); x.setTransform(dpr,0,0,dpr,0,0); x.strokeStyle = 'rgba(240,205,122,.95)'; x.lineWidth = Math.max(3, c*.22); x.lineCap = 'round'; x.setLineDash([6, 4]);
  const P = PW.pontos({a:A.a, b:A.b}); x.beginPath(); P.forEach(([px, py], k)=>{ if (k) x.lineTo(px*c, py*c); else x.moveTo(px*c, py*c); }); x.stroke();
  x.setLineDash([]); x.fillStyle = '#f0cd7a'; [A.a, A.b].forEach(([px, py])=>{ x.beginPath(); x.arc(px*c, py*c, Math.max(3, c*.18), 0, Math.PI*2); x.fill(); }); x.restore();
}
function mtNova(p){
  const Z = SIZES[p.tamanho]||SIZES.media;
  return {id:null, nome:(p.nome||'').trim() || 'Masmorra do mestre', vilao:'', chefe:null, gancho:'', semente:'mao-'+randSeed(),
    params:{tema:p.tema, tamanho:p.tamanho, nivel:+p.nivel||1, jogadores:+p.jogadores||4, ritmo:p.ritmo||'padrao', itens:ITEM_QTD[p.itens]?p.itens:'normal', campanha:String(p.campanha||'')},
    mapa:{w:Z.w, h:Z.h, grid:'0'.repeat(Z.w*Z.h), doors:[], rooms:[], conex:[], secretas:[]}, salas:[], errantes:[], publicada:false,
    criada:Date.now(), atualizada:Date.now(), montada:true, nevoa:true, luz:{on:true, pj:{}}};
}
const mtPode = d => !!d && !d.andares && !(d.mapa && d.mapa.planta);
function mtAbrir(d){
  if (!mtPode(d)) return;
  d.mapa.rooms.forEach(r=>{ if (!r.rid) r.rid = mtNovoRid(); });
  const n = d.mapa.rooms.length - (d.mapa.secretas||[]).length;
  S.mt = {d, ferr:d.mapa.rooms.length ? 'corredor' : 'sala', hist:[], msg:'', luz:d.luz ? d.luz.on : true, nevoa:d.nevoa,
    ent:d.mapa.rooms[0] ? d.mapa.rooms[0].rid : null, chefe:n>1 ? d.mapa.rooms[n-1].rid : null};
  if (d.luz) d.luz.on = false; d.nevoa = false; S.zoom = true; S.foco = 0; S.sel = null;
  mtMarcar(d); MAPA_CACHE = null; render();
}
/* conteúdo provisório mostra quem é a entrada e o chefe (só nas salas ainda sem conteúdo) */
function mtMarcar(d){ d.mapa.rooms.forEach((r,k)=>{ const s = d.salas[k]; if (!s || !s.mt) return; s.tipo = r.rid===S.mt.ent ? 'entrada' : r.rid===S.mt.chefe ? 'chefe' : 'vazia'; s.nome = s.tipo==='entrada' ? 'Entrada' : s.tipo==='chefe' ? 'Chefe' : 'Sala '+(k+1); }); }
function mtFoto(d){ S.mt.hist.push(JSON.stringify({mapa:d.mapa, salas:d.salas, ent:S.mt.ent, chefe:S.mt.chefe, armCorr:d.armCorr, img:MT_IMG ? {larg:MT_IMG.larg, dx:MT_IMG.dx, dy:MT_IMG.dy} : null})); if (S.mt.hist.length>40) S.mt.hist.shift(); }
function mtDesfazer(d){ const x = S.mt.hist.pop(); if (!x) return; const o = JSON.parse(x), fu = d.mapa.fundo, fv = o.mapa.fundo; d.mapa = o.mapa;
  /* o fundo é sempre o atual (Desfazer não ressuscita arquivo tirado); se for o mesmo arquivo, volta também a posição dele */
  /* fundo que entrou depois da foto e nunca foi salvo (ex.: importar um mapa VTT) sai junto */
  if (fu && !fv && !fu.asset){ d.mapa.fundo = fu; fundoSoltar(d); delete d.mapa.fundo; if (MT_IMG) MT_IMG.fundo = false; }
  else if (fu) d.mapa.fundo = fv && ['asset','url','pend'].every(k=>fu[k]===fv[k]) ? fv : fu; else delete d.mapa.fundo;
  d.salas = o.salas; S.mt.ent = o.ent; S.mt.chefe = o.chefe; if ('armCorr' in o) d.armCorr = o.armCorr;
  if (o.img && MT_IMG){ MT_IMG.larg = o.img.larg; MT_IMG.dx = o.img.dx; MT_IMG.dy = o.img.dy; delete MT_IMG.auto; } if (S.mt.alin) S.mt.alin = null; S.dirty = true; MAPA_CACHE = null; render(); }
/* salas juntadas (DOCUMENTOS/melhorias-masmorras.md, Parte 2): r.partes = [{x,y,w,h}] são da sala r (o retângulo r é o principal) */
const salaRets = r => r ? [r, ...(r.partes||[])] : [];
const naSala = (r, x, y) => salaRets(r).some(q => x>=q.x && x<q.x+q.w && y>=q.y && y<q.y+q.h);
const salaArea = r => salaRets(r).reduce((t, q)=>t + q.w*q.h, 0);
const PT = () => window.MESA_PONTES || null;
const vaoTem = (m, n) => !!(m.vaos && m.vaos[n]);
/* o vão escolhido no editor: 'r', 'l' ou 'a<metros>' */
const mtVaoV = () => (S.mt.vaoT||'r')==='a' ? 'a'+(S.mt.vaoA||9) : S.mt.vaoT||'r';
/* pinta (v) ou apaga ('') um quadrado de vão; os objetos que estavam nele saem */
function mtVao(d, i, j, v){
  const m = d.mapa, P = PT(); if (!P || !P.pintar(m, i, j, v, (x, y)=>mtSalaEm(m, x, y)>=0)) return false;
  if (v) d.salas.forEach(s=>{ if (s && Array.isArray(s.obj)) s.obj = s.obj.filter(o=>!(i>=o.x && i<o.x+o.w && j>=o.y && j<o.y+o.h)); });
  return true;
}
const mtSalaEm = (m, i, j) => m.rooms.findIndex(r => naSala(r, i, j));
function mtSet(m, G, i, j, v){ if (i<1 || j<1 || i>=m.w-1 || j>=m.h-1) return false; const n = j*m.w+i; if (G[n]===v) return false; G[n] = v; return true; }
/* uma sala nova: retângulo de 2x2 ou mais, dentro do mapa, sem ficar por cima de outra sala. Só aqui no editor uma sala pode
   encostar em outra (pedido de 21/12): as duas ficam abertas uma para a outra, sem parede no meio. O gerador continua com folga. */
function mtSala(d, a, b){
  const m = d.mapa, x = Math.max(1, Math.min(a[0], b[0])), y = Math.max(1, Math.min(a[1], b[1])), x1 = Math.min(m.w-2, Math.max(a[0], b[0])), y1 = Math.min(m.h-2, Math.max(a[1], b[1]));
  const w = x1-x+1, hh = y1-y+1;
  if (w<2 || hh<2) return 'A sala precisa de pelo menos 2×2 quadrados.';
  if (m.rooms.some(r => salaRets(r).some(q => x<q.x+q.w && x+w>q.x && y<q.y+q.h && y+hh>q.y))) return 'A sala ficaria por cima de outra. Ela pode encostar, mas não sobrepor.';
  const G = m.grid.split('');
  for (let j=y; j<y+hh; j++) for (let i=x; i<x+w; i++) G[j*m.w+i] = '1';
  m.doors = m.doors.filter(dr => !(dr.x>=x && dr.x<x+w && dr.y>=y && dr.y<y+hh));
  m.grid = G.join(''); m.rooms.push({x, y, w, h:hh, rid:mtNovoRid()}); d.salas.push(mtProvisoria(m.rooms.length-1));
  if (!S.mt.ent) S.mt.ent = m.rooms[m.rooms.length-1].rid;
  else if (m.rooms.length>1 && (!S.mt.chefe || S.mt.chefe===S.mt.ent)) S.mt.chefe = m.rooms[m.rooms.length-1].rid;
  mtMarcar(d); return '';
}
function mtApagarSala(d, k){
  const m = d.mapa, r = m.rooms[k], G = m.grid.split('');
  salaRets(r).forEach(q=>{ for (let j=q.y; j<q.y+q.h; j++) for (let i=q.x; i<q.x+q.w; i++) G[j*m.w+i] = '0'; });
  m.grid = G.join(''); m.rooms.splice(k, 1); d.salas.splice(k, 1);
  m.doors = m.doors.filter(dr => !naSala(r, dr.x, dr.y));
  m.secretas = (m.secretas||[]).filter(s=>s.sala!==k).map(s=>({...s, sala:s.sala>k ? s.sala-1 : s.sala}));
  if (S.mt.ent===r.rid) S.mt.ent = m.rooms[0] ? m.rooms[0].rid : null;
  if (S.mt.chefe===r.rid) S.mt.chefe = null;
  if (PT()) PT().limpar(m);
  mtMarcar(d);
}
/* pinta (corredor) ou apaga uma passagem; apagar uma sala inteira é com toque */
function mtPintar(d, i, j, v){
  const m = d.mapa; if (mtSalaEm(m, i, j)>=0) return false;
  const G = m.grid.split(''); if (!mtSet(m, G, i, j, v)) return false;
  m.grid = G.join(''); if (v==='0'){ m.doors = m.doors.filter(dr => !(dr.x===i && dr.y===j)); if (PT()) PT().limpar(m); } return true;
}
function mtPorta(d, i, j){
  const m = d.mapa, at = (x,y) => x<0||y<0||x>=m.w||y>=m.h ? false : m.grid[y*m.w+x]!=='0';
  if (!at(i,j) || mtSalaEm(m, i, j)>=0) return 'A porta vai num quadrado de passagem, fora da sala.';
  const L = at(i-1,j), R = at(i+1,j), U = at(i,j-1), D = at(i,j+1);
  if (!((L&&R&&!U&&!D) || (U&&D&&!L&&!R))) return 'Aqui não cabe porta: ela precisa de parede dos dois lados e passagem na frente e atrás.';
  const k = m.doors.findIndex(dr => dr.x===i && dr.y===j);
  if (k<0){ m.doors.push({x:i, y:j, o:L&&R ? 'h' : 'v', t:'normal'}); return ''; }
  const prox = MT_PORTAS.indexOf(m.doors[k].t)+1;
  if (prox>=MT_PORTAS.length) m.doors.splice(k, 1); else { m.doors[k].t = MT_PORTAS[prox]; delete m.doors[k].f; } /* janela que vira porta */
  return '';
}
/* salas ligadas pelo desenho (passagens sem atravessar uma terceira sala); secretas: portas secretas abertas ou fechadas */
function mtLigacoes(m, secretasAbertas){
  const W = m.w, G = m.grid, dono = new Int16Array(W*m.h).fill(-1), N = m.rooms.length;
  m.rooms.forEach((r,i)=>salaRets(r).forEach(q=>{ for (let y=q.y; y<q.y+q.h; y++) for (let x=q.x; x<q.x+q.w; x++) dono[y*W+x] = i; }));
  const fechada = new Set((m.doors||[]).filter(dr=>dr.t==='janela' || (!secretasAbertas && dr.t==='secreta')).map(dr=>dr.y*W+dr.x)); /* janela não liga as salas */
  /* paredes finas separam as salas; porta na linha liga (a secreta, só com as secretas abertas) */
  const PW = mtPW(), B = PW && PW.bloq(m, p => !secretasAbertas && p.t==='secreta');
  const viz = Array.from({length:N}, ()=>new Set());
  for (let i=0; i<N; i++){
    const r = m.rooms[i], seen = new Uint8Array(W*m.h), f = [];
    salaRets(r).forEach(q=>{ for (let y=q.y; y<q.y+q.h; y++) for (let x=q.x; x<q.x+q.w; x++){ const n=y*W+x; if (G[n]!=='0'){ seen[n]=1; f.push(n); } } });
    for (let q=0; q<f.length; q++){ const c=f[q], x=c%W, y=(c-x)/W;
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a=x+dx, b=y+dy, n=b*W+a;
        if (a<0||b<0||a>=W||b>=m.h||seen[n]||G[n]==='0'||fechada.has(n)) continue;
        if (B && (B.diag.has(n) || !PW.passo(B, x, y, dx, dy))) continue; seen[n]=1;
        if (dono[n]>=0 && dono[n]!==i){ viz[i].add(dono[n]); continue; } f.push(n); } }
  }
  return viz;
}
const mtAlcance = (viz, de) => { const vis = new Set([de]), f = [de]; for (let q=0; q<f.length; q++) for (const v of viz[f[q]]) if (!vis.has(v)){ vis.add(v); f.push(v); } return vis; };
/* salas a que ninguém chega andando desde a entrada, com todas as portas abertas e todas as pontes abaixadas (só por causa dos vãos) */
function mtSemPonte(d){
  const m = d.mapa, P = PT(); if (!P || !P.tem(m) || !LUZ) return [];
  const W = m.w, r0 = m.rooms[0], V = P.bloq({...m, pontes:(m.pontes||[]).map(p=>({...p, e:''}))}), jan = new Set((m.doors||[]).filter(p=>p.t==='janela').map(p=>p.y*W+p.x)), PW = mtPW(), B = PW && PW.bloq(m, ()=>false);
  const livre = (x, y) => m.grid[y*W+x]!=='0' && !V.has(y*W+x) && !jan.has(y*W+x) && !(B && B.diag.has(y*W+x));
  const celulas = r => salaRets(r).flatMap(q=>Array.from({length:q.w*q.h}, (_, k)=>[q.x+k%q.w, q.y+Math.floor(k/q.w)])).filter(([x, y])=>livre(x, y));
  const ini = r0 && celulas(r0)[0]; if (!ini) return [];
  const R = LUZ.inundar(W, m.h, livre, ini[0], ini[1], -1, B ? (x, y, dx, dy)=>PW.passo(B, x, y, dx, dy) : null);
  return m.rooms.map((r, k)=>k && !celulas(r).some(([x, y])=>R.dist[y*W+x]>=0) ? k+1 : 0).filter(Boolean);
}
/* "Pronto": numera, acha as salas secretas, sorteia o chefe e preenche as salas novas */
function mtPronto(d, op){ op = op || {};
  const m = d.mapa, N = m.rooms.length, num = k => k+1;
  if (N<2) return 'Desenhe pelo menos duas salas: a entrada e a do chefe.';
  const ent = m.rooms.findIndex(r=>r.rid===S.mt.ent), boss = m.rooms.findIndex(r=>r.rid===S.mt.chefe);
  if (ent<0) return 'Marque a entrada (ferramenta 🏁).';
  if (boss<0 || boss===ent) return 'Marque a sala do chefe (ferramenta 👑), diferente da entrada.';
  const abertas = mtLigacoes(m, true), soltas = [...Array(N).keys()].filter(k=>!mtAlcance(abertas, ent).has(k));
  if (soltas.length) return 'Sala'+(soltas.length>1?'s ':' ')+soltas.map(num).join(', ')+(soltas.length>1?' não se ligam':' não se liga')+' à entrada. Ligue com um corredor (ou apague).';
  const visiveis = mtAlcance(mtLigacoes(m, false), ent);
  if (!visiveis.has(boss)) return 'A sala do chefe só se alcança por porta secreta. Deixe um caminho sem porta secreta até ela.';
  /* ordem: busca em largura a partir da entrada (sem passar pelas secretas), o chefe por último, depois as secretas */
  const viz2 = mtLigacoes(m, false), ordem = [ent], vis = new Set([ent]);
  for (let q=0; q<ordem.length; q++) for (const v of [...viz2[ordem[q]]].sort((a,b)=>a-b)) if (!vis.has(v)){ vis.add(v); ordem.push(v); }
  const sec = [...Array(N).keys()].filter(k=>!visiveis.has(k));
  const ord = ordem.filter(k=>k!==boss).concat([boss], sec), novo = {}; ord.forEach((old,nw)=>novo[old]=nw);
  const salasPorRid = {}; m.rooms.forEach((r,k)=>{ salasPorRid[r.rid] = d.salas[k]; });
  m.rooms = ord.map(k=>m.rooms[k]);
  m.conex = []; abertas.forEach((s,a)=>s.forEach(b=>{ if (a<b) m.conex.push({a:novo[a], b:novo[b]}); }));
  m.secretas = sec.map(k=>{ const r = m.rooms[novo[k]], cx = r.x+r.w/2, cy = r.y+r.h/2;
    const dr = (m.doors||[]).filter(x=>x.t==='secreta').sort((p,q)=>Math.hypot(p.x-cx,p.y-cy)-Math.hypot(q.x-cx,q.y-cy))[0];
    return {sala:novo[k], x:dr ? dr.x : r.x, y:dr ? dr.y : r.y}; });
  /* conteúdo: o chefe (se ainda não há) e as salas */
  const T = TEMAS[d.params.tema], rng = makeRng(d.semente+'|mt|'+Date.now()), p = d.params;
  if (!d.chefe){
    const chefe = montarChefe(rng, T, buildEncounter(rng, p, 2, true).grupos[0].en), cx = ctxChefe(chefe);
    d.chefe = chefe; d.vilao = chefe.nome; d.gancho = fill(rng.pick(T.ganchos[chefe.tipo==='fera'?'fera':'pessoa']), cx);
    if (d.montada && (!d.nome || d.nome==='Masmorra do mestre')) d.nome = fill(rng.pick(T.titulos), {n:T.titulo==='pessoa' && chefe.tipo==='pessoa' ? chefe.nome : chefe.lugar});
  }
  const tipos = tiposAndar(rng, m, 'entrada', 'chefe'), nb = N - sec.length, nomes = rng.shuffle([...T.salas]); let ni = 0;
  const papel = k => k===0 ? 'entrada' : k===nb-1 ? 'chefe' : k>=nb ? 'secreta' : '';
  const primeira = !d.salas.some(s=>s && !s.mt);
  /* cota de combates (Parte 2, Etapa 2): conta as salas que já têm conteúdo e não mudam */
  if (!op.recalc){ const fica = m.rooms.map((r,k)=>{ const v = salasPorRid[r.rid], pp = papel(k); return v && !v.mt && (pp ? v.tipo===pp : !['entrada','chefe','secreta'].includes(v.tipo)) ? v : null; });
    mtCota(rng, d, tipos, fica, nb); }
  d.salas = m.rooms.map((r,k)=>{
    const velha = salasPorRid[r.rid], pp = papel(k);
    if (velha && !velha.mt && (pp ? velha.tipo===pp : !['entrada','chefe','secreta'].includes(velha.tipo))) return velha;
    const s = genSala(rng, d, k, pp || tipos[k] || 'vazia', r.nome || nomes[(ni++)%nomes.length]);
    if (velha && velha.notas) s.notas = velha.notas;
    return s;
  });
  /* limite de monstros pelo tamanho da sala (Etapa 3) e teto no mapa (Etapa 2); só nas salas preenchidas agora */
  if (!op.recalc){ d.salas.forEach((s,k)=>{ if (s && s.encontro && s.tipo!=='chefe' && s !== salasPorRid[m.rooms[k].rid]) mtLimitarEnc(s.encontro, mtMaxSala(d, k), p, rng); });
    mtTeto(rng, d, nb); }
  d.salas.forEach((s,k)=>{ if (k>0) s.revelada = !!s.revelada; });
  d.salas[0].revelada = true;
  if (!d.errantes || !d.errantes.length) d.errantes = genErrantes(rng, d);
  if (!op.recalc || op.corr){ const mao = corrRever(d, (d.armCorr||[]).filter(a=>a && a.mao)); /* as que o mestre pôs à mão ficam (30/12) */
    d.armCorr = mao.concat(genArmCorr(d, makeRng(d.semente+'|corredores|mt|'+Date.now())).filter(a=>!mao.some(b=>b.x===a.x && b.y===a.y)));
    if (!primeira && (d.perCorr||[]).length) d.perCorr = corrRever(d, d.perCorr); }
  if (primeira){ aplicarTracos(d, makeRng(d.semente+'|tracos')); genPerigos(d, makeRng(d.semente+'|perigos')); genObjetos(d, makeRng(d.semente+'|objetos')); }
  else if (temObjetos(d)) d.salas.forEach((s,k)=>{ if (!s.obj) s.obj = objSala(d, k, rng, s); });
  d.nevoa = S.mt.nevoa!==false; if (d.luz) d.luz.on = S.mt.luz!==false; d.grupoEm = d.grupoEm || {andar:0, sala:0};
  d.mapa = m; if (op.previa) return '';
  S.mt = null; mtImgTirar(); S.sel = null; S.dirty = true; MAPA_CACHE = null;
  return '';
}
/* ---- juntar pedaços de sala (Parte 2, Etapa 1): só masmorras que vieram da imagem ----
   Dois pedaços viram uma sala quando têm entre si uma abertura de 3 quadrados ou mais, com no máximo 1 quadrado de distância
   e sem porta no meio. Área com menos de 20 quadrados depois de juntar vira recanto: o chão fica (corredor), sem número nem
   encontro; m.recantos guarda os retângulos para "Virar sala". */
const MT_RECANTO = 20;
/* Bq = paredes finas do mapa (todas as portas fechadas): a abertura não atravessa parede fina nem porta na linha */
function mtAbertura(m, A, B, Bq){
  const G = m.grid, porta = new Set((m.doors||[]).map(p=>p.y*m.w+p.x)), chao = (x, y) => x>=0 && y>=0 && x<m.w && y<m.h && G[y*m.w+x]!=='0' && !porta.has(y*m.w+x) && !(Bq && Bq.diag.has(y*m.w+x));
  const PW = mtPW(), pp = (x, y, dx, dy) => !Bq || PW.passo(Bq, x, y, dx, dy);
  let n = 0;
  const lado = (a, b, vert) => { /* a à esquerda/acima de b */
    const g = vert ? b.x - (a.x + a.w) : b.y - (a.y + a.h); if (g < 0 || g > 1) return;
    const i0 = vert ? Math.max(a.y, b.y) : Math.max(a.x, b.x), i1 = vert ? Math.min(a.y+a.h, b.y+b.h) : Math.min(a.x+a.w, b.x+b.w);
    for (let i=i0; i<i1; i++){
      if (vert){ const x = a.x + a.w; if (!g){ if (pp(x-1, i, 1, 0)) n++; continue; } if (chao(x, i) && pp(x-1, i, 1, 0) && pp(x, i, 1, 0)) n++; }
      else { const y = a.y + a.h; if (!g){ if (pp(i, y-1, 0, 1)) n++; continue; } if (chao(i, y) && pp(i, y-1, 0, 1) && pp(i, y, 0, 1)) n++; } } };
  lado(A, B, true); lado(B, A, true); lado(A, B, false); lado(B, A, false);
  return n;
}
function mtJuntarPedacos(d, op){
  const fica = (op && op.fica) || new Set(), sep = (op && op.sep) || new Set(), m = d.mapa, N = m.rooms.length, pai = [...Array(N).keys()], acha = i => pai[i]===i ? i : (pai[i] = acha(pai[i]));
  const marca = m.rooms.map(r=>sep.has(r.rid)); /* entrada e chefe (Recalcular) não viram a mesma sala */
  const PW = mtPW(), Bq = PW && PW.bloq(m, ()=>true);
  for (let a=0; a<N; a++) for (let b=a+1; b<N; b++){ const A = m.rooms[a], B = m.rooms[b];
    if (salaRets(A).some(p=>salaRets(B).some(q=>mtAbertura(m, p, q, Bq) >= 3))){ const x = acha(a), y = acha(b); if (x!==y && !(marca[x] && marca[y])){ pai[y] = x; marca[x] = marca[x] || marca[y]; } } }
  const grupos = {}; m.rooms.forEach((_, i)=>{ (grupos[acha(i)] = grupos[acha(i)] || []).push(i); });
  const novas = [], novasS = [], G = m.grid.split(''); let rec = 0; m.recantos = m.recantos || [];
  Object.values(grupos).forEach(ix=>{
    const rets = ix.flatMap(i=>salaRets(m.rooms[i]).map(q=>({x:q.x, y:q.y, w:q.w, h:q.h}))).sort((p, q)=>q.w*q.h - p.w*p.h);
    const area = rets.reduce((t, q)=>t + q.w*q.h, 0), prin = m.rooms[ix.find(i=>salaArea(m.rooms[i])===Math.max(...ix.map(k=>salaArea(m.rooms[k]))))];
    if (area < MT_RECANTO && !ix.some(i=>fica.has(m.rooms[i].rid))){ rec++; rets.forEach(q=>{ for (let y=q.y; y<q.y+q.h; y++) for (let x=q.x; x<q.x+q.w; x++) G[y*m.w+x] = '2'; }); m.recantos.push(rets);
      ix.forEach(i=>{ const rid = m.rooms[i].rid; if (S.mt.ent===rid) S.mt.ent = null; if (S.mt.chefe===rid) S.mt.chefe = null; }); return; }
    const R = {...prin, x:rets[0].x, y:rets[0].y, w:rets[0].w, h:rets[0].h}; if (rets.length > 1) R.partes = rets.slice(1); else delete R.partes;
    ix.forEach(i=>{ const rid = m.rooms[i].rid; if (rid!==R.rid){ if (S.mt.ent===rid) S.mt.ent = R.rid; if (S.mt.chefe===rid) S.mt.chefe = R.rid; } });
    novas.push(R); novasS.push(d.salas[m.rooms.indexOf(prin)] || mtProvisoria(novas.length-1));
  });
  m.grid = G.join(''); m.rooms = novas; d.salas = novasS;
  if (!S.mt.ent && novas.length) S.mt.ent = novas[0].rid;
  if ((!S.mt.chefe || S.mt.chefe===S.mt.ent) && novas.length > 1) S.mt.chefe = [...novas].filter(q=>q.rid!==S.mt.ent).sort((p, q)=>salaArea(q)-salaArea(p))[0].rid;
  if (S.mt.chefe===S.mt.ent) S.mt.chefe = null;
  if (!m.recantos.length) delete m.recantos;
  mtMarcar(d);
  return {antes:N, salas:novas.length, recantos:rec};
}
/* desenho dos recantos no editor: contorno de pontinhos */
function mtRecantosPintar(cv, d, c, dpr){
  const m = d.mapa; if (!m.recantos || !S.mt || S.mt.d!==d) return; const x = cv.getContext('2d');
  x.save(); x.setTransform(dpr,0,0,dpr,0,0); x.strokeStyle = 'rgba(240,205,122,.9)'; x.lineWidth = 1.5; x.setLineDash([2, 3]);
  m.recantos.forEach(g=>g.forEach(q=>x.strokeRect(q.x*c+1.5, q.y*c+1.5, q.w*c-3, q.h*c-3))); x.restore();
}
function mtJuntarToque(d, k){
  const m = d.mapa, F = S.mt.ferr;
  if (F==='juntar'){
    if (k < 0){ S.mt.juntarA = null; return 'Toque dentro de uma sala.'; }
    const A = m.rooms.find(q=>q.rid===S.mt.juntarA);
    if (!A || A===m.rooms[k]){ S.mt.juntarA = m.rooms[k].rid; return ''; }
    const B = m.rooms[k], perto = salaRets(A).some(p=>salaRets(B).some(q=>Math.max(q.x - (p.x+p.w), p.x - (q.x+q.w), q.y - (p.y+p.h), p.y - (q.y+q.h)) <= 2));
    if (!perto){ S.mt.juntarA = null; return 'Só dá para juntar salas vizinhas (no máximo 2 quadrados entre elas).'; }
    mtFoto(d); A.partes = [...(A.partes||[]), ...salaRets(B).map(q=>({x:q.x, y:q.y, w:q.w, h:q.h}))];
    const kb = m.rooms.indexOf(B); m.rooms.splice(kb, 1); d.salas.splice(kb, 1);
    if (S.mt.ent===B.rid) S.mt.ent = A.rid; if (S.mt.chefe===B.rid) S.mt.chefe = S.mt.ent===A.rid ? null : A.rid;
    S.mt.juntarA = null; mtMarcar(d); return '';
  }
  if (F==='separar'){
    if (k < 0 || !(m.rooms[k].partes||[]).length) return 'Toque numa sala juntada (que tem mais de uma parte).';
    mtFoto(d); const R = m.rooms[k], ps = R.partes; delete R.partes;
    ps.forEach(q=>{ m.rooms.push({x:q.x, y:q.y, w:q.w, h:q.h, rid:mtNovoRid()}); d.salas.push(mtProvisoria(m.rooms.length-1)); });
    mtMarcar(d); return '';
  }
  return '';
}
function mtVirarSala(d, i, j){
  const m = d.mapa, gi = (m.recantos||[]).findIndex(g=>g.some(q=>i>=q.x && i<q.x+q.w && j>=q.y && j<q.y+q.h));
  if (gi < 0) return 'Toque dentro de um recanto (contornado de pontinhos).';
  mtFoto(d); const g = m.recantos[gi], G = m.grid.split('');
  g.forEach(q=>{ for (let y=q.y; y<q.y+q.h; y++) for (let x=q.x; x<q.x+q.w; x++) G[y*m.w+x] = '1'; });
  m.grid = G.join(''); const R = {x:g[0].x, y:g[0].y, w:g[0].w, h:g[0].h, rid:mtNovoRid()}; if (g.length > 1) R.partes = g.slice(1);
  m.rooms.push(R); d.salas.push(mtProvisoria(m.rooms.length-1)); m.recantos.splice(gi, 1); if (!m.recantos.length) delete m.recantos;
  mtMarcar(d); return '';
}
/* ---- controle de inimigos (Parte 2, Etapas 2 e 3): só no Pronto do editor; o gerador automático não passa por aqui ---- */
const MT_COTA = {leve:{pct:.25, teto:4}, padrao:{pct:.35, teto:6}, pesado:{pct:.45, teto:8}};
const mtCotaDe = d => { const b = MT_COTA[d.params.ritmo] || MT_COTA.padrao, k = (S.mt && S.mt.inimigos) || 0; return {pct:Math.max(0, Math.min(1, Math.round((b.pct + .1*k)*100)/100)), teto:Math.max(1, b.teto + 2*k)}; };
const encPeso = g => (+g.qtd||1) * Math.pow(tokTam(g.en)||1, 2);
const encQtd = e => e ? (e.grupos||[]).reduce((t, g)=>t + (+g.qtd||1), 0) : 0;
const encXp = e => (e.grupos||[]).reduce((t, g)=>t + (+g.xp||0)*(+g.qtd||1), 0);
/* no máximo: 1 criatura Média a cada 6 quadrados (Grande conta 4), 2 por personagem, 10 */
const mtMaxSala = (d, k) => Math.max(1, Math.min(Math.floor(salaArea(d.mapa.rooms[k])/6), 2*(+d.params.jogadores||4), 10));
function mtLimitarEnc(e, max, p, rng){
  if (!e || !e.grupos || e.grupos.reduce((t, g)=>t + encPeso(g), 0) <= max) return;
  const alvo = e.xp || encXp(e), pool = poolFor(p.tema, false).filter(m=>!m.soChefe);
  /* menos criaturas, porém mais fortes, dentro do mesmo XP */
  const opc = pool.map(m=>{ const tam = Math.pow(tokTam(m.en)||1, 2), n = Math.max(1, Math.min(Math.floor(max/tam), Math.round(alvo/m.xp))); return {m, n, xp:n*m.xp}; })
    .filter(o=>o.n*Math.pow(tokTam(o.m.en)||1, 2) <= max && o.xp >= .7*alvo && o.xp <= 1.15*alvo).sort((a, b)=>Math.abs(a.xp-alvo) - Math.abs(b.xp-alvo));
  if (opc.length){ const o = rng.pick(opc.slice(0, 3)); e.grupos = [{pt:o.m.pt, en:o.m.en, cr:o.m.cr, xp:o.m.xp, qtd:o.n}]; e.xp = o.xp; e.limitado = 'forte'; return; }
  /* nenhuma serve: o encontro fica mais fácil */
  while (e.grupos.reduce((t, g)=>t + encPeso(g), 0) > max){ const g = [...e.grupos].sort((a, b)=>encPeso(b) - encPeso(a))[0];
    if ((+g.qtd||1) > 1) g.qtd = (+g.qtd||1) - 1; else if (e.grupos.length > 1) e.grupos.splice(e.grupos.indexOf(g), 1); else break; }
  e.xp = encXp(e); e.limitado = 'facil';
}
/* cota de combates nas salas comuns (não conta entrada, chefe e secretas); fica[k] = sala que já tinha conteúdo e não muda */
function mtCota(rng, d, tipos, fica, nb){
  const comuns = []; for (let k=1; k<nb-1; k++) comuns.push(k);
  const alvo = Math.round(mtCotaDe(d).pct * comuns.length), eCombate = k => (fica[k] ? fica[k].tipo : tipos[k])==='combate';
  let n = comuns.filter(eCombate).length;
  const outros = () => rng.weighted({armadilha:26, tesouro:9, misterio:12, descanso:5});
  for (const k of rng.shuffle(comuns.filter(k=>!fica[k] && tipos[k]==='combate'))){ if (n <= alvo) break; tipos[k] = outros(); n--; }
  for (const k of rng.shuffle(comuns.filter(k=>!fica[k] && tipos[k]!=='combate'))){ if (n >= alvo) break; tipos[k] = 'combate'; n++; }
}
/* teto de monstros no mapa (chefe e guardas contam): diminui os grupos maiores; se não der, salas de combate viram outra coisa */
function mtTeto(rng, d, nb){
  const teto = mtCotaDe(d).teto * (+d.params.jogadores||4), tot = () => d.salas.reduce((t, s)=>t + encQtd(s && s.encontro), 0);
  let guarda = 0;
  while (tot() > teto && guarda++ < 500){
    const cand = d.salas.map((s, k)=>({s, k})).filter(o=>o.s && o.s.encontro && o.s.tipo!=='chefe' && encQtd(o.s.encontro) > 1).sort((a, b)=>encQtd(b.s.encontro) - encQtd(a.s.encontro));
    if (cand.length){ const e = cand[0].s.encontro, g = [...e.grupos].sort((a, b)=>(+b.qtd||1) - (+a.qtd||1))[0]; if ((+g.qtd||1) > 1) g.qtd = (+g.qtd||1) - 1; else e.grupos.splice(e.grupos.indexOf(g), 1); e.xp = encXp(e); continue; }
    const k = d.salas.findIndex((s, i)=>s && s.tipo==='combate' && i>0 && i<nb-1); if (k < 0) break;
    /* a sala que sai do combate não ganha monstros de novo (a Armadilha pode sortear monstros): o teto continua valendo */
    d.salas[k] = mtManter(d.salas[k], (x => { x.encontro = null; return x; })(genSala(rng, d, k, rng.pick(['armadilha','misterio','tesouro']), d.salas[k].nome)));
  }
}
/* resumo do Pronto (Etapa 4) */
function mtResumo(d){
  const ss = d.salas || [], comb = ss.filter(s=>s && s.encontro && (s.tipo==='combate' || s.tipo==='chefe')).length;
  return {salas:d.mapa.rooms.length, combates:comb, monstros:ss.reduce((t, s)=>t + encQtd(s && s.encontro), 0), xp:ss.reduce((t, s)=>t + (s && s.encontro ? (+s.encontro.xp||encXp(s.encontro)) : 0), 0),
    recantos:(d.mapa.recantos||[]).length};
}
function mtPrevia(d){
  const c = JSON.parse(JSON.stringify(d)); const msg = mtPronto(c, {previa:true});
  if (msg){ S.mt.previa = null; return msg; }
  S.mt.previa = {c, r:mtResumo(c)}; return '';
}
function mtPreviaHtml(){
  const ilha = mtSemPonte(S.mt.previa.c), P = S.mt.previa, R = P.r, k = S.mt.inimigos||0, p = S.mt.d.params, jog = +p.jogadores||4;
  return `<div class="mt-previa" style="display:flex;flex-direction:column;gap:6px;margin-top:6px;border:1px solid var(--gold2);border-radius:8px;padding:8px">
    <b>✅ Confira antes de preencher</b>
    <span class="mt-previa-r"><b>${R.salas} ${R.salas===1?'sala':'salas'}</b> · ${R.combates} ${R.combates===1?'combate':'combates'} · cerca de ${R.monstros} ${R.monstros===1?'monstro':'monstros'} · ${fmt(R.xp)} XP${R.recantos ? ` · ${R.recantos} ${R.recantos===1?'recanto':'recantos'}` : ''}</span>
    <span class="muted small">${jog} personagens de nível ${p.nivel}: cerca de ${fmt(Math.round(R.xp/jog))} XP para cada um.${k ? ` Inimigos: ${k > 0 ? 'mais' : 'menos'} que o normal (${k > 0 ? '+' : ''}${k}).` : ''}</span>
    ${ilha.length ? `<span class="small mt-ilha" style="color:var(--orange)">⚠ Sem ponte: ${ilha.length>1 ? 'as salas '+ilha.join(', ')+' só se alcançam' : 'a sala '+ilha[0]+' só se alcança'} nadando, pulando ou voando por cima do vão. Se não era a ideia, volte a editar e ponha uma ponte.</span>` : ''}
    <div class="row small" style="gap:6px;flex-wrap:wrap"><button class="btn sm" data-act="mt-previa-k" data-k="-1" ${k <= -2 ? 'disabled' : ''}>Menos inimigos</button><button class="btn sm" data-act="mt-previa-k" data-k="1" ${k >= 2 ? 'disabled' : ''}>Mais inimigos</button>
      <button class="btn sm" data-act="mt-previa-sortear">Sortear de novo</button><button class="btn sm pri" data-act="mt-pronto-ok">✔ Confirmar</button><button class="btn sm" data-act="mt-previa-x">Voltar a editar</button></div></div>`;
}
function mtPreviaConfirmar(d){
  const P = S.mt && S.mt.previa; if (!P) return;
  Object.keys(d).forEach(k=>{ if (!(k in P.c)) delete d[k]; }); Object.assign(d, P.c);
  S.mt = null; mtImgTirar(); S.sel = null; S.dirty = true; MAPA_CACHE = null;
}
/* ---- Recalcular encontros (Parte 2, Etapa 5): masmorra montada (à mão ou por imagem) já salva; só age quando o mestre toca ----
   Junta os pedaços (só se veio da imagem), renumera (o mesmo Pronto do editor), aplica a cota, o limite por sala e o teto e troca
   os encontros. Ficam: planta, fundo, chefe (e a sala dele), notas, salas reveladas, posição dos personagens. Ao confirmar, os
   monstros do mapa são trocados e a masmorra é salva; "Desfazer" volta tudo (inclusive os monstros) até sair da masmorra. */
const mtRecalcPode = d => !!d && !!d.id && !!d.montada && mtPode(d) && d.mapa.rooms.length > 1 && !!(d.salas||[]).length && !(d.salas||[]).some(s=>s && s.mt);
/* a sala nova (outro tipo) fica com o que é do lugar: nome, descrição, notas, revelada, objetos, perigo e tesouro */
function mtManter(v, n){
  if (!v) return n;
  ['nome','desc','sentido','notas','revelada','obj','perigo','verTes'].forEach(k=>{ if (v[k]!=null && v[k]!=='') n[k] = v[k]; });
  if (v.tesouro) n.tesouro = v.tesouro;
  if (v.armadilha && v.armadilha.mao) n.armadilha = v.armadilha; /* posta à mão (30/12) */
  return n;
}
/* o que um pedaço que deixa de ser sala leva para a sala que fica com ele */
function mtReunir(a, b){
  if (!a || !b || a===b) return;
  const nt = [a.notas, b.notas].map(x=>String(x||'').trim()).filter(Boolean); if (nt.length) a.notas = [...new Set(nt)].join('\n\n');
  if (b.tesouro){ const A = a.tesouro; a.tesouro = A ? {moedas:[A.moedas, b.tesouro.moedas].filter(Boolean).join(' + '), itens:[...(A.itens||[]), ...(b.tesouro.itens||[])]} : b.tesouro; }
  if (b.armadilha && !a.armadilha) a.armadilha = b.armadilha;
  if (b.revelada===true) a.revelada = true;
}
function mtRecalcular(d, k){
  const c = JSON.parse(JSON.stringify(d)), m = c.mapa, mtEra = S.mt;
  m.rooms.forEach(r=>{ if (!r.rid) r.rid = mtNovoRid(); });
  const velhas = m.rooms.map((r, i)=>({r, s:c.salas[i], rid:r.rid, i})), nb0 = m.rooms.length - (m.secretas||[]).length;
  const iEnt = Math.max(0, c.salas.findIndex(s=>s && s.tipo==='entrada')), iBoss = (k=>k<0 ? nb0-1 : k)(c.salas.findIndex(s=>s && s.tipo==='chefe'));
  const g = c.grupoEm && !(c.grupoEm.andar||0) && velhas[c.grupoEm.sala] ? velhas[c.grupoEm.sala].rid : null;
  S.mt = {d:c, hist:[], ent:velhas[iEnt].rid, chefe:velhas[iBoss] ? velhas[iBoss].rid : null, nevoa:c.nevoa===true, luz:c.luz ? c.luz.on!==false : true, inimigos:k||0};
  try {
    let junta = null;
    if (mtDaImagem(c)){
      const fica = new Set([S.mt.ent, S.mt.chefe, g, ...(m.secretas||[]).map(x=>velhas[x.sala] && velhas[x.sala].rid)].filter(Boolean));
      junta = mtJuntarPedacos(c, {fica, sep:new Set([S.mt.ent, S.mt.chefe].filter(Boolean))});
      /* cada pedaço antigo: a sala nova que o contém, ou (recanto) a mais próxima pela borda */
      const perto = q => { let b = -1, bd = 1e9; m.rooms.forEach((R, j)=>salaRets(R).forEach(p=>{ const gx = Math.max(0, p.x-(q.x+q.w), q.x-(p.x+p.w)), gy = Math.max(0, p.y-(q.y+q.h), q.y-(p.y+p.h)), dd = Math.hypot(gx, gy)*100 + Math.hypot(p.x+p.w/2-(q.x+q.w/2), p.y+p.h/2-(q.y+q.h/2)); if (dd < bd){ bd = dd; b = j; } })); return b; };
      velhas.forEach(v=>{ v.j = m.rooms.findIndex(R=>naSala(R, v.r.x, v.r.y)); v.rec = v.j < 0; if (v.rec) v.j = perto(v.r); });
      c.salas = m.rooms.map((R, j)=>{ const ps = velhas.filter(v=>v.j===j && !v.rec), base = ps.find(v=>v.s && v.s.tipo==='chefe') || ps.find(v=>v.s && v.s.tipo==='entrada') || ps.find(v=>v.rid===R.rid) || ps[0];
        const s = base ? base.s : mtProvisoria(j); ps.forEach(v=>{ if (v!==base) mtReunir(s, v.s); }); return s; });
      velhas.filter(v=>v.rec && v.j >= 0).forEach(v=>mtReunir(c.salas[v.j], v.s));
      if (g){ const v = velhas.find(x=>x.rid===g); c.grupoEm = {andar:0, sala:v ? v.j : 0}; }
    }
    /* o grupo: pelo rid da sala, porque o Pronto renumera */
    const gRid = c.grupoEm && m.rooms[c.grupoEm.sala] ? m.rooms[c.grupoEm.sala].rid : null;
    const msg = mtPronto(c, {previa:true, recalc:true, corr:!!(junta && (junta.recantos || junta.salas < junta.antes))});
    if (msg) return {erro:msg};
    if (gRid){ const j = c.mapa.rooms.findIndex(R=>R.rid===gRid); c.grupoEm = {andar:0, sala:Math.max(0, j)}; }
    /* troca os encontros: cota nas salas comuns, limite pelo tamanho e teto no mapa; o chefe fica como está */
    const M2 = c.mapa, nb = M2.rooms.length - (M2.secretas||[]).length, rng = makeRng(c.semente+'|recalc|'+Date.now()), p = c.params;
    const tipos = c.salas.map(s=>s.tipo), era = tipos.slice();
    mtCota(rng, c, tipos, c.salas.map(()=>null), nb);
    for (let j=1; j<nb-1; j++){
      const s = c.salas[j];
      if (tipos[j]==='combate'){ const ns = genSala(rng, c, j, 'combate', s.nome); if (era[j]==='combate'){ s.encontro = ns.encontro; delete s.verEnc; } else c.salas[j] = mtManter(s, ns); }
      else if (era[j]==='combate') c.salas[j] = mtManter(s, genSala(rng, c, j, tipos[j], s.nome));
    }
    c.salas.forEach((s, j)=>{ if (s && s.encontro && s.tipo!=='chefe') mtLimitarEnc(s.encontro, mtMaxSala(c, j), p, rng); });
    mtTeto(rng, c, nb);
    return {c, antes:mtResumo(d), depois:mtResumo(c), junta};
  } finally { S.mt = mtEra; }
}
function mtRecalcAbrir(d){
  if (!mtRecalcPode(d)) return;
  if (M.cmbAtivo && M.cmbAtivo(d.id)){ M.toast('Há um combate em andamento nesta masmorra. Encerre o combate para recalcular os encontros.'); return; }
  const k = S.rc && S.rc.d===d ? S.rc.k : 0, R = mtRecalcular(d, k);
  S.rc = R.erro ? {d, k, erro:R.erro} : {d, k, ...R}; render();
}
function mtRecalcHtml(d){
  if (S.rcDesf && S.rcDesf.d!==S.cur) S.rcDesf = null;
  if (S.rc && S.rc.d!==d) S.rc = null;
  const U = S.rcDesf ? `<div class="mt-recalc-desf row small" style="gap:6px;margin:6px 0;align-items:center"><span class="muted">Encontros recalculados.</span><button class="btn sm" data-act="mt-recalc-desf">↩ Desfazer</button></div>` : '';
  const P = S.rc; if (!P) return U;
  if (P.erro) return `<div class="mt-recalc" style="border:1px solid var(--gold2);border-radius:8px;padding:8px;margin:6px 0"><b>Não deu para recalcular.</b> <span>${h(P.erro)}</span> <button class="btn sm" data-act="mt-recalc-x">Fechar</button></div>`;
  const A = P.antes, B = P.depois, jog = +d.params.jogadores||4, k = P.k||0, J = P.junta;
  const lin = R => `<b>${R.salas} ${R.salas===1?'sala':'salas'}</b> · ${R.combates} ${R.combates===1?'combate':'combates'} · ${R.monstros} ${R.monstros===1?'monstro':'monstros'} · ${fmt(R.xp)} XP (${fmt(Math.round(R.xp/jog))} por personagem)${R.recantos ? ` · ${R.recantos} ${R.recantos===1?'recanto':'recantos'}` : ''}`;
  return `${U}<div class="mt-recalc" style="display:flex;flex-direction:column;gap:6px;border:1px solid var(--gold2);border-radius:8px;padding:8px;margin:6px 0">
    <b>⚖️ Recalcular encontros: confira antes de trocar</b>
    <span class="mt-recalc-antes">Antes: ${lin(A)}</span>
    <span class="mt-recalc-depois">Depois: ${lin(B)}</span>
    <span class="muted small">${J && J.salas < J.antes ? `${J.antes} pedaços viram ${J.salas} salas${J.recantos ? ` e ${J.recantos} ${J.recantos===1?'recanto':'recantos'}` : ''}; as notas e os tesouros dos pedaços vão para a sala que fica com eles. ` : ''}Ficam iguais a planta, o chefe, as notas, as salas reveladas e a posição dos personagens. Os monstros do mapa saem e os novos entram.${k ? ` Inimigos: ${k > 0 ? 'mais' : 'menos'} que o normal (${k > 0 ? '+' : ''}${k}).` : ''}</span>
    <div class="row small" style="gap:6px;flex-wrap:wrap"><button class="btn sm" data-act="mt-recalc-k" data-k="-1" ${k <= -2 ? 'disabled' : ''}>Menos inimigos</button><button class="btn sm" data-act="mt-recalc-k" data-k="1" ${k >= 2 ? 'disabled' : ''}>Mais inimigos</button>
      <button class="btn sm" data-act="mt-recalc-sortear">Sortear de novo</button><button class="btn sm pri" data-act="mt-recalc-ok">✔ Confirmar</button><button class="btn sm" data-act="mt-recalc-x">Cancelar</button></div></div>`;
}
function mtRecalcConfirmar(d){
  const P = S.rc; if (!P || P.d!==d || !P.c) return;
  if (M.cmbAtivo && M.cmbAtivo(d.id)){ S.rc = null; M.toast('Há um combate em andamento nesta masmorra. Encerre o combate para recalcular os encontros.'); render(); return; }
  S.rcDesf = {d, antes:JSON.stringify(d), mon:TOK.monFoto ? TOK.monFoto(d.id) : null};
  Object.keys(d).forEach(k=>{ if (!(k in P.c)) delete d[k]; }); Object.assign(d, P.c);
  S.rc = null; S.sel = null; MAPA_CACHE = null; VISTAS[d.id] = new Set(salasRev(d));
  const n = TOK.monTrocar ? TOK.monTrocar(d) : 0;
  S.dirty = true; salvar(); M.toast('Encontros recalculados: ' + d.mapa.rooms.length + ' ' + palavras(d).p + ', ' + n + (n===1 ? ' monstro' : ' monstros') + ' no mapa. Para voltar, toque em Desfazer.');
}
function mtRecalcDesfazer(d){
  const U = S.rcDesf; if (!U || U.d!==d) return;
  const o = JSON.parse(U.antes); Object.keys(d).forEach(k=>{ if (!(k in o)) delete d[k]; }); Object.assign(d, o);
  if (U.mon && TOK.monVolta) TOK.monVolta(d.id, U.mon);
  S.rcDesf = null; S.sel = null; MAPA_CACHE = null; VISTAS[d.id] = new Set(salasRev(d));
  S.dirty = true; salvar(); M.toast('Voltou como era antes de recalcular, inclusive os monstros do mapa.');
}
/* ---- tela ---- */
/* ---- imagem de fundo da masmorra (pedido de 21/12, depois de testar Sugerir planta) ----
   m.fundo = {asset | url (demonstração), x, y, w, h em quadrados}. Com fundo, o mapa mostra só a imagem e as linhas da grade
   (o mestre vê também números das salas, armadilhas e portas secretas; os jogadores, só o que o grupo já enxerga, o resto escuro).
   "📌 Guardar como fundo" só marca a imagem (m.fundo.pend, guardada na memória desta página em FUNDO_PEND); ela vai ao servidor
   quando a masmorra é salva (DOCUMENTOS/melhorias-masmorras.md, Parte 5): recarregar sem salvar não deixa arquivo sobrando.
   Tirar o fundo (e salvar) ou excluir a masmorra apaga o arquivo do servidor, se nenhuma outra masmorra usa o mesmo arquivo. */
const FUNDO_IMG = {}, FUNDO_PEND = {}; /* FUNDO_PEND[pend] = {blob, bmp (para desenhar), id (depois de enviado)} */
const fundoPendente = d => !!d && (d.andares ? d.andares.map(a=>a && a.mapa) : [d.mapa]).some(m=>m && m.fundo && m.fundo.pend);
function fundoImg(f){
  if (f && f.pend){ const P = FUNDO_PEND[f.pend]; return P && P.bmp ? P.bmp : null; }
  const src = imgSrc(f); if (!src) return null;
  let im = FUNDO_IMG[src];
  if (!im){ im = FUNDO_IMG[src] = new Image(); im.onload = ()=>{ MAPA_CACHE = null; if (M.ativo()){ const d = mapaAtual(); if (d) drawMap(d); } }; im.src = src; }
  return im.complete && im.naturalWidth ? im : null;
}
const fundoAssets = d => !d ? [] : (d.andares ? d.andares.map(a=>a && a.mapa) : [d.mapa]).filter(m=>m && m.fundo && m.fundo.asset).map(m=>m.fundo.asset);
/* apaga do servidor os arquivos de fundo que nenhuma outra masmorra usa (id = a masmorra que deixou de usar; manter = os que ela ainda usa) */
function fundoApagar(ids, id, manter){
  if (!ids || !ids.length || !S.assets) return;
  const uso = new Set(manter||[]);
  Object.values(S.lista||{}).forEach(x=>{ if (x && x.id!==id) fundoAssets(x).forEach(a=>uso.add(a)); });
  if (S.cur && S.cur.id!==id) fundoAssets(S.cur).forEach(a=>uso.add(a));
  [...new Set(ids)].filter(a=>!uso.has(a)).forEach(a=>S.assets.delete(a).catch(e=>falhou('apagar imagem de fundo', e)));
}
function fundoSync(d){ const I = MT_IMG, f = d && d.mapa && d.mapa.fundo; if (!I || !I.fundo || !f) return;
  const larg = Math.max(1, +I.larg || d.mapa.w); f.x = +I.dx||0; f.y = +I.dy||0; f.w = larg; f.h = Math.round(larg*I.h/I.w*100)/100; S.dirty = true; }
async function fundoGuardar(d){
  const I = MT_IMG; if (!I || !d || !S.mt || S.fundoBusy) return;
  if (S.dbMode && !S.assets){ S.mt.msg = erroImg({code:'sem_permissao'}); render(); return; }
  S.fundoBusy = true; S.mt.msg = ''; render();
  try {
    let blob = await new Promise(res=>I.cv.toBlob(res, 'image/webp', .85));
    if (!blob || blob.type!=='image/webp') blob = await new Promise(res=>I.cv.toBlob(res, 'image/jpeg', .85));
    let fonte;
    if (S.dbMode){ const pend = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); FUNDO_PEND[pend] = {blob, bmp:await createImageBitmap(blob)}; fonte = {pend}; }
    else fonte = {url:await lerDataUrl(await recortarImg(blob, null, 1400))};
    fundoSoltar(d);
    d.mapa.fundo = {...fonte, x:0, y:0, w:1, h:1}; I.fundo = true; fundoSync(d);
    MAPA_CACHE = null; M.toast(S.dbMode ? 'Imagem marcada como fundo. Ela só vai para o servidor quando você salvar a masmorra: se fechar a página antes, ela se perde.' : 'Imagem guardada como fundo. Salve a masmorra para ela ficar.');
  } catch (e){ if (S.mt) S.mt.msg = erroImg(e); }
  S.fundoBusy = false; render();
}
/* o fundo que sai da masmorra antes de salvar: se foi enviado agora e nunca salvo, apaga do servidor já */
function fundoSoltar(d){ const f = d && d.mapa && d.mapa.fundo; if (f && f.pend){ const P = FUNDO_PEND[f.pend]; if (P && P.id) fundoApagar([P.id], d.id, fundoAssets(S.lista && S.lista[d.id])); if (P && P.bmp && P.bmp.close) P.bmp.close(); delete FUNDO_PEND[f.pend]; return; }
  const a = f && f.asset; if (!a) return; const salvo = fundoAssets(S.lista && S.lista[d.id]); if (!salvo.includes(a)) fundoApagar([a], d.id, salvo); }
function fundoTirar(d){
  if (!d || !d.mapa || !d.mapa.fundo) return; fundoSoltar(d); delete d.mapa.fundo; if (MT_IMG) MT_IMG.fundo = false;
  S.dirty = true; MAPA_CACHE = null; render(); M.toast('Imagem de fundo tirada. Ao salvar, o arquivo é apagado do servidor.');
}
/* com fundo: a imagem e as linhas da grade no lugar do desenho */
function desenhaFundo(x, c, cssW, cssH, m, at, im, f, col){
  const mestre = isMestre(), W = m.w, H = m.h;
  x.fillStyle = '#0c0a08'; x.fillRect(0, 0, cssW, cssH);
  /* jogadores: só o chão que o grupo enxerga e 1 quadrado em volta (as paredes da imagem); o resto fica escuro */
  let vis = null;
  if (!mestre){ vis = new Uint8Array(W*H);
    for (let j=0; j<H; j++) for (let i=0; i<W; i++) if (at(i,j)) for (let b=-1; b<=1; b++) for (let a=-1; a<=1; a++){ const p = i+a, q = j+b; if (p>=0 && q>=0 && p<W && q<H) vis[q*W+p] = 1; } }
  x.save();
  if (vis){ x.beginPath(); for (let n=0; n<W*H; n++) if (vis[n]) x.rect((n%W)*c, Math.floor(n/W)*c, c+.5, c+.5); x.clip(); }
  x.drawImage(im, (+f.x||0)*c, (+f.y||0)*c, (+f.w||W)*c, (+f.h||H)*c);
  if (c >= 5){ x.strokeStyle = 'rgba(16,12,8,.45)'; x.lineWidth = 1; x.beginPath();
    for (let i=0; i<=W; i++){ x.moveTo(i*c+.5, 0); x.lineTo(i*c+.5, cssH); }
    for (let j=0; j<=H; j++){ x.moveTo(0, j*c+.5); x.lineTo(cssW, j*c+.5); } x.stroke(); }
  x.restore();
  /* portas secretas: só o mestre vê o S */
  if (mestre){ x.fillStyle = col('--sel'); x.font = `700 ${Math.max(8,c*.7)}px ${col('--display')}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    (m.doors||[]).forEach(dr=>{ if (dr.t==='secreta') x.fillText('S', dr.x*c+c/2, dr.y*c+c/2); }); }
}
/* no editor, o fundo guardado aparece meio transparente por cima da planta (a imagem de referência, se aberta, toma o lugar dele) */
function fundoEditor(cv, d, c, dpr){
  if (MT_IMG || !S.mt || S.mt.d!==d || !d.mapa.fundo) return; const im = fundoImg(d.mapa.fundo), f = d.mapa.fundo; if (!im) return;
  const x = cv.getContext('2d'); x.save(); x.setTransform(dpr,0,0,dpr,0,0); x.globalAlpha = .5; x.drawImage(im, (+f.x||0)*c, (+f.y||0)*c, (+f.w||d.mapa.w)*c, (+f.h||d.mapa.h)*c); x.restore();
}
/* ---- imagem de referência (spec DOCUMENTOS/mapa-de-imagem.md, Fase 2) ----
   A imagem de um mapa fica por cima da grade, semitransparente, para o mestre montar a planta seguindo ela.
   Fica SÓ na memória desta página: nunca vai para o servidor (assets), nem para o banco, nem para o rascunho, nem para o localStorage.
   Some ao tirar, ao sair do editor (S.mt vira null) ou ao recarregar. MT_IMG = {cv (canvas reduzido, até 2048 px), w, h, larg (quadrados), dx, dy, alfa} */
let MT_IMG = null;
const MT_IMG_MAX = 2048;
function mtImgTirar(){ if (MT_IMG) [MT_IMG.cv, MT_IMG.orig].forEach(c=>{ if (c){ c.width = 0; c.height = 0; } }); MT_IMG = null; if (S.mt){ S.mt.imgModo = null; S.mt.alin = null; } }
async function mtImgCarregar(arq){
  if (!S.mt || !S.cur || !arq || !/^image\//.test(arq.type || '')){ if (S.mt){ S.mt.msg = 'Escolha um arquivo de imagem (PNG, JPG ou WebP).'; render(); } return false; }
  let bmp = null;
  try { bmp = await createImageBitmap(arq); } catch { S.mt.msg = 'Não consegui abrir essa imagem.'; render(); return false; }
  const k = Math.min(1, MT_IMG_MAX / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width*k)), h2 = Math.max(1, Math.round(bmp.height*k));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h2; cv.getContext('2d').drawImage(bmp, 0, 0, w, h2); if (bmp.close) bmp.close();
  mtImgTirar(); if (S.mt) S.mt.alin = null; MT_IMG = {orig:cv, cv:null, rot:0, fino:0, corte:null, w, h:h2, larg:S.cur.mapa.w, dx:0, dy:0, alfa:.5}; mtImgMontar(); mtImgCaber(S.cur); S.mt.msg = ''; S.mt.ultSug = null; render(); return true;
}
/* ---- ajustar a imagem (pedido de 21/12): girar de 90 em 90°, endireitar alguns graus, cortar, mover e zoom ----
   A original (orig) fica guardada; a mostrada (cv) é refeita dela: gira (rot × 90° + fino graus) e depois corta
   (corte = frações da imagem já girada). Assim dá para desfazer tudo e nada perde qualidade de tanto girar. */
function mtImgMontar(){
  const I = MT_IMG, O = I.orig, th = ((((+I.rot||0)%4)+4)%4*90 + (+I.fino||0)) * Math.PI/180;
  const cs = Math.abs(Math.cos(th)), sn = Math.abs(Math.sin(th)), RW = O.width*cs + O.height*sn, RH = O.width*sn + O.height*cs;
  const k = I.corte || {x0:0, y0:0, x1:1, y1:1}, sw = (k.x1-k.x0)*RW, sh = (k.y1-k.y0)*RH;
  const f = Math.min(1, MT_IMG_MAX/Math.max(sw, sh)), w = Math.max(1, Math.round(sw*f)), h2 = Math.max(1, Math.round(sh*f));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h2; const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.setTransform(f, 0, 0, f, -k.x0*RW*f, -k.y0*RH*f); x.translate(RW/2, RH/2); x.rotate(th); x.drawImage(O, -O.width/2, -O.height/2);
  if (I.cv && I.cv!==O){ I.cv.width = 0; I.cv.height = 0; }
  I.cv = cv; I.w = w; I.h = h2; I.rw = sw; delete I.px; delete I.tons; delete I.tonsK; delete I.auto; delete I.perfis; delete I.feat; delete I.featK; delete I.amos; delete I.bordas; delete I.bordasK;
  delete I.pinta; delete I.pintaK; delete I.pisoC; delete I.portaEx; delete I.portaOk; delete I.portaS; delete I.portaSK;
}
const mtR2 = v => Math.round(v*100)/100;
/* a imagem mudou de desenho: se era o fundo guardado, o fundo da masmorra continua o antigo até guardar de novo */
function mtImgMudou(d){ const I = MT_IMG; if (I && I.fundo && d && d.mapa.fundo){ I.fundo = false; S.mt.msg = 'A imagem mudou. Toque em 📌 Guardar como fundo para trocar o fundo da masmorra por esta.'; } }
/* girar/endireitar sem a imagem pular: mantém o centro e o tamanho dos quadrados */
function mtImgMudar(d, fn){
  const I = MT_IMG; if (!I) return; const s = (+I.larg||1)/(I.rw||I.w), cx = (+I.dx||0) + I.larg/2, cy = (+I.dy||0) + I.larg*I.h/I.w/2;
  fn(I); mtImgMontar();
  I.larg = Math.max(1, mtR2(s*I.rw)); I.dx = mtR2(cx - I.larg/2); I.dy = mtR2(cy - I.larg*I.h/I.w/2);
  mtImgMudou(d);
}
/* dir 1 = 90° para a direita, -1 = para a esquerda; o corte gira junto */
function mtImgGirar(d, dir){
  mtImgMudar(d, I=>{ const k = I.corte;
    if (k) I.corte = dir>0 ? {x0:1-k.y1, x1:1-k.y0, y0:k.x0, y1:k.x1} : {x0:k.y0, x1:k.y1, y0:1-k.x1, y1:1-k.x0};
    I.rot = ((((+I.rot||0)+dir)%4)+4)%4; });
}
/* corta pelo retângulo a..b (em quadrados do mapa, com fração); a parte que fica não sai do lugar */
function mtImgCortar(d, a, b){
  const I = MT_IMG; if (!I) return ''; const alt = I.larg*I.h/I.w, cl = v => Math.max(0, Math.min(1, v));
  const fx0 = cl((Math.min(a[0],b[0]) - I.dx)/I.larg), fx1 = cl((Math.max(a[0],b[0]) - I.dx)/I.larg), fy0 = cl((Math.min(a[1],b[1]) - I.dy)/alt), fy1 = cl((Math.max(a[1],b[1]) - I.dy)/alt);
  if (fx1-fx0 < .02 || fy1-fy0 < .02) return 'Arraste um retângulo maior por cima da imagem: o que fica dentro dele é o que sobra.';
  const k = I.corte || {x0:0, y0:0, x1:1, y1:1}, kw = k.x1-k.x0, kh = k.y1-k.y0;
  I.corte = {x0:k.x0+fx0*kw, x1:k.x0+fx1*kw, y0:k.y0+fy0*kh, y1:k.y0+fy1*kh};
  const dx = I.dx + fx0*I.larg, dy = I.dy + fy0*alt, larg = I.larg*(fx1-fx0);
  mtImgMontar(); I.larg = Math.max(1, mtR2(larg)); I.dx = mtR2(dx); I.dy = mtR2(dy);
  mtImgMudou(d); return '';
}
/* zoom em volta de um ponto (em quadrados); sem ponto, em volta do centro da imagem */
function mtImgZoom(d, z, p){
  const I = MT_IMG; if (!I) return; p = p || [I.dx + I.larg/2, I.dy + I.larg*I.h/I.w/2];
  const u = (p[0]-I.dx)/I.larg, v = (p[1]-I.dy)/I.larg; I.larg = mtR2(Math.max(1, Math.min(400, I.larg*z)));
  I.dx = mtR2(p[0] - u*I.larg); I.dy = mtR2(p[1] - v*I.larg); delete I.auto; fundoSync(d);
}
function mtImgOriginal(d){ const I = MT_IMG; if (!I) return; I.rot = 0; I.fino = 0; I.corte = null; mtImgMontar(); mtImgCaber(d); mtImgMudou(d); fundoSync(d); }
/* ---- alinhar a grade (DOCUMENTOS/melhorias-masmorras.md, Parte 1) ----
   Procura na imagem linhas que se repetem à mesma distância (perfil das bordas em cada direção + autocorrelação). A prévia é a
   própria grade do mapa: a imagem é posta com o quadrado dela do tamanho de 1 quadrado do mapa. Confirmar troca o tamanho da grade
   pelo tamanho da imagem + 1 quadrado de borda (10×10 a 136×96). Roda no aparelho, sem IA. */
const MT_GRADE = {min:[10, 10], max:[136, 96]};
function mtPerfis(){
  const I = MT_IMG; if (I.perfis) return I.perfis;
  if (!I.px) I.px = I.cv.getContext('2d').getImageData(0, 0, I.w, I.h).data;
  const P = I.px, W = I.w, H = I.h, L = new Float32Array(W*H), A = new Uint8Array(W*H);
  for (let n=0; n<W*H; n++){ const o = n*4; L[n] = .299*P[o] + .587*P[o+1] + .114*P[o+2]; A[n] = P[o+3] >= 32 ? 1 : 0; }
  const px = new Float64Array(W), py = new Float64Array(H);
  for (let y=0; y<H; y++) for (let x=0; x<W; x++){ const n = y*W+x; if (!A[n]) continue;
    if (x+1 < W && A[n+1]) px[x] += Math.abs(L[n+1]-L[n]); if (y+1 < H && A[n+W]) py[y] += Math.abs(L[n+W]-L[n]); }
  return I.perfis = {px, py};
}
/* período (em pixels) das linhas num perfil, pelo "pente": para cada tamanho p, conta em quantos dos pontos o, o+p, o+2p... há
   uma linha (o ponto se destaca do fundo em volta dele, então textura e linhas apagadas em parte do mapa não enganam). 2p e 3p acertam
   as mesmas linhas, p/2 só a metade: ganha o MENOR p que chega perto do melhor. Os candidatos vêm da autocorrelação e são medidos com
   passo fino (um quadrado de 27,8 px não pode escorregar das linhas depois de 30 repetições). Depois o p é refinado pela posição das linhas. */
function mtPeriodo(v){
  const n = v.length, r = 12, d = new Float64Array(n), ps = new Float64Array(n+1);
  for (let i=0; i<n; i++) ps[i+1] = ps[i] + v[i];
  for (let i=0; i<n; i++){ const a = Math.max(0, i-r), b = Math.min(n, i+r+1); d[i] = Math.max(0, v[i] - (ps[b]-ps[a])/(b-a)); }
  const sm = new Float64Array(n); for (let i=1; i<n; i++) sm[i] = d[i] + d[i-1]; /* as duas bordas de uma linha fina juntas */
  const mx = new Float64Array(n), sp = new Float64Array(n+1);
  for (let i=0; i<n; i++){ mx[i] = Math.max(sm[i]||0, sm[i-1]||0, sm[i+1]||0); sp[i+1] = sp[i] + sm[i]; }
  if (!(sp[n] > 0)) return null;
  /* há linha em i se o ponto vale pelo menos 2,5× a média do quadrado em volta dele */
  const LIM = 2.2;
  const linha = (i, p) => { const h = Math.max(10, Math.round(p)), a = Math.max(0, i-h), b = Math.min(n, i+h+1), fundo = (sp[b]-sp[a])/(b-a); return mx[i] > 0 && mx[i] >= LIM*fundo; };
  const taxa = (p, o) => { let k = 0, t = 0; for (let x=o; x<n-1; x+=p){ k++; if (linha(Math.round(x), p)) t++; } return k < 4 ? 0 : t/k; };
  const melhor = p => { let best = 0, bo = 0; for (let o=0; o<p; o++){ const t = taxa(p, o); if (t > best){ best = t; bo = o; } } return [best, bo]; };
  const pMax = Math.floor(n/4), Lmax = Math.min(n-1, pMax+2), ac = new Float64Array(Lmax+2);
  for (let L=1; L<=Lmax; L++){ let t = 0; for (let i=0; i+L<n; i++) t += d[i]*d[i+L]; ac[L] = t/(n-L); }
  const picos = []; for (let L=6; L<=pMax; L++) if (ac[L] > 0 && ac[L] > ac[L-1] && ac[L] >= ac[L+1]) picos.push(L);
  picos.sort((x,y)=>ac[y]-ac[x]);
  /* os 8 picos mais fortes e os 8 menores que ainda são fortes (paredes grandes inflam as distâncias longas) */
  const forte = picos.length ? ac[picos[0]]*.3 : 0, curtos = picos.filter(L=>ac[L] >= forte).sort((x,y)=>x-y).slice(0, 8);
  const centros = new Set(); [...picos.slice(0, 8), ...curtos].forEach(L=>{ for (let k=1; k<=6; k++) if (L/k >= 6) centros.add(Math.round(L/k*10)/10); });
  const cand = [], visto = new Set();
  centros.forEach(c0=>{ for (let p=Math.max(6, c0-.6); p<=Math.min(pMax, c0+.6); p+=.02){ const pk = Math.round(p*50); if (visto.has(pk)) continue; visto.add(pk);
    const [t, o] = melhor(p); cand.push({p, o, t}); } });
  if (!cand.length) return null; cand.sort((x,y)=>x.p-y.p);
  const topo = Math.max(...cand.map(c=>c.t)); if (!(topo > 0)) return null;
  const pri = cand.find(c=>c.t >= .85*topo);
  /* no grupo do menor que passou, o de melhor taxa */
  let esc = pri; cand.forEach(c=>{ if (Math.abs(c.p - pri.p) < .7 && c.t > esc.t) esc = c; });
  /* linhas alternadas (uma sim, uma não): o quadrado de verdade é 2× ou 3× maior */
  for (let volta=0; volta<3; volta++){ let mudou = false;
    for (const mm of [2, 3]){ const cl = Array.from({length:mm}, ()=>[0, 0]);
      for (let k=0; esc.o + k*esc.p < n-1; k++){ const c = cl[k%mm]; c[1]++; if (linha(Math.round(esc.o + k*esc.p), esc.p*mm)) c[0]++; }
      const tx = cl.map(([a, b])=>b ? a/b : 0), mxT = Math.max(...tx), mnT = Math.min(...tx);
      if (mxT >= .6 && mnT < .45*mxT && cl[0][1] >= 3){ const j = tx.indexOf(mxT); esc = {p:esc.p*mm, o:esc.o + j*esc.p, t:mxT}; mudou = true; break; } }
    if (!mudou) break; }
  /* refino: acha cada linha perto de o + k·p e ajusta uma reta posição = a + p·k */
  let sx = 0, sy = 0, sxx = 0, sxy = 0, m = 0;
  for (let k=0; esc.o + k*esc.p < n-1; k++){ const c = Math.round(esc.o + k*esc.p); let i = c; for (let j=c-2; j<=c+2; j++) if (j>0 && j<n && sm[j] > sm[i]) i = j;
    if (!linha(i, esc.p)) continue; const y0 = sm[i-1]||0, y1 = sm[i], y2 = sm[i+1]||0, den = y0 - 2*y1 + y2, pos = (den < 0 ? i + .5*(y0-y2)/den : i);
    sx += k; sy += pos; sxx += k*k; sxy += k*pos; m++; }
  let p = esc.p; if (m >= 3){ const den = m*sxx - sx*sx, pr = den ? (m*sxy - sx*sy)/den : p; if (Math.abs(pr - p) < .015*p) p = pr; }
  return {p, conf:esc.t, n:m};
}
/* onde caem as linhas (0 ≤ o < p, em pixels), dado o período */
function mtFase(v, p){
  const n = v.length; let best = 0, bs = -1;
  for (let o=0; o<Math.ceil(p); o++){ let t = 0; for (let k=0; o + k*p < n; k++){ const i = Math.round(o + k*p); t += (v[i]||0) + (v[i-1]||0); } if (t > bs){ bs = t; best = o; } }
  return best + .5; /* as duas bordas de uma linha fina ficam em best-1 e best: o meio é best - .5 + 1 */
}
function mtGradeDetectar(){
  const {px, py} = mtPerfis(), a = mtPeriodo(px), b = mtPeriodo(py);
  if (!a || !b) return {ok:false};
  const perto = Math.abs(a.p - b.p) / Math.max(a.p, b.p) <= .04, conf = Math.min(a.conf, b.conf), ok = perto && conf >= .75;
  return {ok, p:perto ? (a.p + b.p)/2 : null, conf, px:a.p, py:b.p};
}
/* põe a imagem com o quadrado dela = 1 quadrado do mapa (p = pixels por quadrado), com uma linha na borda de cima/esquerda do quadrado 1 */
function mtAlinPor(p){
  const I = MT_IMG, {px, py} = mtPerfis(); if (!(p > 2)) return;
  const ox = mtFase(px, p)/p, oy = mtFase(py, p)/p;
  I.larg = I.w/p; I.dx = 1 - (ox - Math.floor(ox)); I.dy = 1 - (oy - Math.floor(oy)); delete I.auto;
  if (S.cur) fundoSync(S.cur);
}
const mtAlinP = () => MT_IMG.w / MT_IMG.larg;
function mtAlinAbrir(d){
  const I = MT_IMG; if (!I || !S.mt) return;
  S.mt.imgModo = null; const r = mtGradeDetectar();
  S.mt.alin = {antes:{larg:I.larg, dx:I.dx, dy:I.dy}, ok:r.ok, conf:r.conf, armar:false, marca:null, ajustar:!r.ok};
  if (r.p) mtAlinPor(r.p);
  S.mt.msg = '';
}
function mtAlinCancelar(d){ const I = MT_IMG, A = S.mt && S.mt.alin; if (!A) return; if (I){ Object.assign(I, A.antes); delete I.auto; fundoSync(d); } S.mt.alin = null; S.mt.imgModo = null; }
/* conta: quadrados da imagem e o tamanho em metros */
/* tamanho da grade nova: a faixa parcial da esquerda/de cima cai na borda; a da direita/de baixo ganha quadrado só se tiver meio quadrado ou mais */
function mtAlinDims(){ const I = MT_IMG, sx = Math.ceil(I.dx) - 1, sy = Math.ceil(I.dy) - 1; let dx = I.dx - sx, dy = I.dy - sy; if (dx <= .5) dx += 1; if (dy <= .5) dy += 1; return {dx, dy, W:Math.round(dx + I.larg) + 1, H:Math.round(dy + I.larg*I.h/I.w) + 1}; }
function mtAlinConta(){ const D = mtAlinDims(), nx = Math.max(1, D.W-2), ny = Math.max(1, D.H-2), f = v => String(Math.round(v*1.5*10)/10).replace('.', ','); return {nx, ny, mx:f(nx), my:f(ny)}; }
function mtAlinConfirmar(d){
  const I = MT_IMG, A = S.mt && S.mt.alin, m = d.mapa; if (!I || !A) return '';
  let {dx, dy, W, H} = mtAlinDims();
  if (W > MT_GRADE.max[0] || H > MT_GRADE.max[1]){ const c = mtAlinConta(); return `A imagem tem ${c.nx} × ${c.ny} quadrados e não cabe: o máximo é ${MT_GRADE.max[0]-2} × ${MT_GRADE.max[1]-2}. Corte a imagem (✂ Cortar) e alinhe de novo.`; }
  if (W < MT_GRADE.min[0]){ const k = Math.floor((MT_GRADE.min[0]-W)/2); dx += k; W = MT_GRADE.min[0]; }
  if (H < MT_GRADE.min[1]){ const k = Math.floor((MT_GRADE.min[1]-H)/2); dy += k; H = MT_GRADE.min[1]; }
  let nTok = 0; try { nTok = (TOK.lista() || []).length; } catch {}
  const planta = m.rooms.length || /[12]/.test(m.grid) || (window.MESA_PAREDES && window.MESA_PAREDES.tem(m));
  if ((planta || nTok) && !A.armar){ A.armar = true;
    return (planta ? `A grade vai mudar de tamanho e a planta desenhada (${m.rooms.length} ${m.rooms.length===1?'sala':'salas'} e corredores) será apagada. ` : '') + (nTok ? `Há ${nTok} ${nTok===1?'token':'tokens'} no mapa: eles não mudam de lugar, confira a posição depois. ` : '') + 'Toque em ✔ Confirmar de novo para seguir. ↶ Desfazer volta.'; }
  mtFoto(d);
  const ddx = dx - I.dx, ddy = dy - I.dy;
  m.w = W; m.h = H; m.grid = '0'.repeat(W*H); m.rooms = []; m.doors = []; m.conex = []; m.secretas = []; delete m.luzes; delete m.abertas; delete m.paredes; delete m.portasL; delete m.janelas; delete m.finasVtt; delete m.vaos; delete m.pontes;
  d.salas = []; d.armCorr = []; S.mt.ent = null; S.mt.chefe = null;
  I.dx = dx; I.dy = dy; delete I.auto;
  if (m.fundo){ if (I.fundo) fundoSync(d); else { m.fundo.x = (+m.fundo.x||0) + ddx; m.fundo.y = (+m.fundo.y||0) + ddy; } }
  m.alinhada = true; S.mt.alin = null; S.mt.ultSug = null; S.dirty = true; MAPA_CACHE = null;
  M.toast(`Grade alinhada: ${W-2} × ${H-2} quadrados, mais a borda.`);
  return '';
}
const mtImgMexida = I => !!(I && ((+I.rot||0) || (+I.fino||0) || I.corte));
/* a imagem inteira dentro do mapa, centralizada (foto em pé do celular não fica cortada embaixo) */
function mtImgCaber(d){
  const I = MT_IMG, m = d && d.mapa; if (!I || !m) return;
  const larg = Math.max(1, Math.floor(Math.min(m.w, m.h * I.w / I.h) * 2) / 2), alt = larg * I.h / I.w;
  I.larg = larg; I.dx = Math.max(0, Math.floor(m.w - larg) / 2); I.dy = Math.max(0, Math.floor(m.h - alt) / 2); delete I.auto;
}
function mtImgPintar(cv, d, c, dpr){
  if (!MT_IMG) return; if (!S.mt || S.mt.d!==d){ mtImgTirar(); return; }
  const x = cv.getContext('2d'), I = MT_IMG, larg = Math.max(1, +I.larg || d.mapa.w), wPx = larg*c, hPx = wPx * I.h / I.w;
  x.save(); x.setTransform(dpr,0,0,dpr,0,0); x.globalAlpha = Math.max(.05, Math.min(1, +I.alfa)); x.drawImage(I.cv, (+I.dx||0)*c, (+I.dy||0)*c, wPx, hPx); x.restore();
  /* alinhando a grade: as linhas do mapa por cima da imagem, para ver se casam com as dela */
  if (S.mt.alin && c >= 4){ const m = d.mapa; x.save(); x.setTransform(dpr,0,0,dpr,0,0); x.strokeStyle = 'rgba(0,200,255,.75)'; x.lineWidth = 1; x.beginPath();
    for (let i=0; i<=m.w; i++){ x.moveTo(i*c+.5, 0); x.lineTo(i*c+.5, m.h*c); } for (let j=0; j<=m.h; j++){ x.moveTo(0, j*c+.5); x.lineTo(m.w*c, j*c+.5); } x.stroke(); x.restore(); }
  if (I.prev){ const S0 = mtImgPiso(d); if (S0){ const m = d.mapa; x.save(); x.setTransform(dpr,0,0,dpr,0,0); x.fillStyle = 'rgba(80,200,110,.5)';
    for (let n=0; n<m.w*m.h; n++) if (S0.P[n]){ const i = n % m.w, j = (n - i)/m.w; x.fillRect(i*c + 1, j*c + 1, c - 2, c - 2); } x.restore();
    /* dúvidas (B5), em amarelo */
    if (S0.D){ x.save(); x.setTransform(dpr,0,0,dpr,0,0); x.fillStyle = 'rgba(245,205,40,.62)';
      for (let n=0; n<m.w*m.h; n++) if (S0.D[n]){ const i = n % m.w, j = (n - i)/m.w; x.fillRect(i*c + 1, j*c + 1, c - 2, c - 2); } x.restore(); }
    /* paredes achadas nas linhas (B2), em vermelho */
    const LN = mtImgLinhas(d, S0.P); if (LN && LN.trechos.length){ x.save(); x.setTransform(dpr,0,0,dpr,0,0); x.strokeStyle = 'rgba(235,60,45,.95)'; x.lineWidth = Math.max(2, c*.18); x.lineCap = 'round'; x.beginPath();
      LN.trechos.forEach(t=>{ x.moveTo(t.a[0]*c, t.a[1]*c); x.lineTo(t.b[0]*c, t.b[1]*c); }); x.stroke(); x.restore(); }
    /* portas parecidas (B4): laranja = a confirmar, verde = confirmada; o exemplo com borda branca */
    const PR = mtImgPortas(d); if (PR){ x.save(); x.setTransform(dpr,0,0,dpr,0,0);
      const pinta = (k, cor, ex) => { const [a, b] = mtBordaAB(k), vert = a[0]===b[0], L = c*.8, G = Math.max(4, c*.34), cx = (a[0]+b[0])/2*c, cy = (a[1]+b[1])/2*c, w = vert ? G : L, hh = vert ? L : G;
        x.fillStyle = cor; x.fillRect(cx - w/2, cy - hh/2, w, hh); x.lineWidth = ex ? 3 : 1.5; x.strokeStyle = ex ? '#fff' : 'rgba(0,0,0,.7)'; x.strokeRect(cx - w/2, cy - hh/2, w, hh); };
      PR.ach.forEach(e=>pinta(e.k, PR.ok.has(e.k) ? 'rgba(60,200,90,.9)' : 'rgba(255,150,30,.85)', false)); pinta(PR.ex, 'rgba(60,200,90,1)', true); x.restore(); } }
    x.save(); x.setTransform(dpr,0,0,dpr,0,0); mtAmosPintar(x, d, c); x.restore(); }
}
/* ---- sugerir a planta pela imagem (spec mapa-de-imagem.md, Fase 3): tudo calculado aqui, sem IA e sem enviar nada ----
   Cada quadrado da grade pega o tom médio da parte da imagem que fica embaixo dele (16 pontos). O limite entre chão e parede sai
   sozinho (método de Otsu) e o mestre ajusta ("mais chão / mais parede") e diz se o chão é claro ou escuro. */
function mtImgTons(d){
  const I = MT_IMG, m = d.mapa; if (!I) return null;
  const chave = [m.w, m.h, I.larg, I.dx, I.dy].join('|'); if (I.tons && I.tonsK === chave) return I.tons;
  if (!I.px) I.px = I.cv.getContext('2d').getImageData(0, 0, I.w, I.h).data;
  const P = I.px, k = I.w / Math.max(1, +I.larg || m.w), L = new Float32Array(m.w*m.h).fill(-1);
  for (let j=0; j<m.h; j++) for (let i=0; i<m.w; i++){
    const x0 = (i - (+I.dx||0))*k, y0 = (j - (+I.dy||0))*k; if (x0 + k <= 0 || y0 + k <= 0 || x0 >= I.w || y0 >= I.h) continue;
    let s = 0, n = 0;
    for (let b=0; b<4; b++) for (let a=0; a<4; a++){ const px = Math.floor(x0 + (a + .5)*k/4), py = Math.floor(y0 + (b + .5)*k/4);
      if (px < 0 || py < 0 || px >= I.w || py >= I.h) continue; const o = (py*I.w + px)*4; if (P[o+3] < 32) continue; s += .299*P[o] + .587*P[o+1] + .114*P[o+2]; n++; }
    if (n) L[j*m.w+i] = s/n;
  }
  I.tons = L; I.tonsK = chave; return L;
}
function mtOtsu(L){
  const hist = new Array(256).fill(0); let tot = 0, soma = 0; L.forEach(v=>{ if (v >= 0){ hist[Math.min(255, Math.round(v))]++; tot++; soma += Math.round(v); } });
  if (!tot) return 128; let sB = 0, wB = 0, best = -1, t = 128;
  for (let i=0; i<256; i++){ wB += hist[i]; if (!wB) continue; const wF = tot - wB; if (!wF) break; sB += i*hist[i]; const mB = sB/wB, mF = (soma - sB)/wF, v = wB*wF*(mB - mF)*(mB - mF); if (v > best){ best = v; t = (mB + mF)/2; } } /* o limite fica no meio entre o tom médio do escuro e o do claro */
  return t;
}
/* quadrados de chão (1) da sugestão, só por dentro da borda do mapa */
function mtImgPiso(d){
  if (mtAmosOk(MT_IMG)){ const A = mtImgPisoAmos(d); if (A) return A; }
  const L = mtImgTons(d); if (!L) return null; const I = MT_IMG, m = d.mapa;
  if (I.auto == null) I.auto = mtOtsu(L);
  const t = I.limiar != null ? +I.limiar : I.auto, claro = I.claro !== false, P = new Uint8Array(m.w*m.h), D = new Uint8Array(m.w*m.h);
  /* dúvida (B5): o tom fica perto do limite (12% da distância entre o tom médio do chão e o da parede) */
  let s1 = 0, n1 = 0, s0 = 0, n0 = 0; for (let c=0; c<L.length; c++){ const v = L[c]; if (v < 0) continue; if (v > t){ s1 += v; n1++; } else { s0 += v; n0++; } }
  const marg = Math.max(6, .12*Math.abs((n1 ? s1/n1 : t) - (n0 ? s0/n0 : t)));
  for (let j=1; j<m.h-1; j++) for (let i=1; i<m.w-1; i++){ const v = L[j*m.w+i]; if (v < 0) continue; if (claro ? v > t : v < t) P[j*m.w+i] = 1; if (Math.abs(v - t) < marg) D[j*m.w+i] = 1; }
  return mtForcar(d, {P, t, D});
}
/* ---- dúvidas e pincel (Parte 3, B5) ----
   O pincel pinta quadrados de chão ou de parede: eles ficam como o mestre pintou e viram amostras novas (a sugestão refaz a conta
   com eles). I.pinta = {chao:Set, parede:Set} de índices da grade; vale só para a mesma posição da imagem (I.pintaK). */
const mtGeoK = d => [d.mapa.w, d.mapa.h, MT_IMG.larg, MT_IMG.dx, MT_IMG.dy, MT_IMG.w, MT_IMG.h].join('|');
function mtPinta(){ const I = MT_IMG, d = S.cur; if (!I || !I.pinta || !d) return null; if (I.pintaK !== mtGeoK(d)){ delete I.pinta; return null; } return I.pinta; }
/* os quadrados pintados ficam como o mestre pintou e sem dúvida; conta o chão */
function mtForcar(d, R){
  const F = mtPinta(); if (F){ F.chao.forEach(c=>{ R.P[c] = 1; R.D[c] = 0; }); F.parede.forEach(c=>{ R.P[c] = 0; R.D[c] = 0; }); }
  let n = 0, nd = 0; for (let c=0; c<R.P.length; c++){ n += R.P[c]; nd += R.D[c]; } R.n = n; R.nd = nd; return R;
}
function mtPincel(d, p, q){
  const I = MT_IMG, m = d.mapa, t = S.mt.imgModo==='pchao' ? 'chao' : 'parede', o = t==='chao' ? 'parede' : 'chao';
  if (!mtPinta()){ I.pinta = {chao:new Set(), parede:new Set()}; I.pintaK = mtGeoK(d); }
  const n = Math.max(1, Math.ceil(Math.hypot(p[0]-q[0], p[1]-q[1])*3));
  for (let s=0; s<=n; s++){ const i = Math.floor(q[0] + (p[0]-q[0])*s/n), j = Math.floor(q[1] + (p[1]-q[1])*s/n); if (i < 1 || j < 1 || i >= m.w-1 || j >= m.h-1) continue;
    const c = j*m.w + i; I.pinta[t].add(c); I.pinta[o].delete(c); }
  I.pintaV = (I.pintaV||0) + 1;
}
const mtPintaN = () => { const F = mtPinta(); return F ? F.chao.size + F.parede.size : 0; };
/* ---- portas parecidas (Parte 3, B4): só com a grade alinhada ----
   O mestre toca numa porta desenhada na linha entre dois quadrados (o exemplo). Cada borda da grade vira um retrato pequeno da imagem
   em volta dela (10 pontos ao longo × 8 de través, em cor), sempre na mesma posição em relação à linha: em pé e deitada ficam iguais.
   O retrato de cada borda é comparado com o do exemplo (correlação, também espelhado nos dois sentidos) e as mais parecidas são
   sugeridas em laranja. Nenhuma entra sem o mestre confirmar (tocar nela ou ✔ Confirmar todas). */
const MT_PORTA = {NA:10, NC:8, lim:.8, max:80};
const mtBordaAB = k => { const [X, Y] = k.slice(1).split(',').map(Number); return k[0]==='v' ? [[X, Y], [X, Y+1]] : [[X, Y], [X+1, Y]]; };
const mtBordaOk = (m, k) => { const [X, Y] = k.slice(1).split(',').map(Number); return k[0]==='v' ? X >= 2 && X <= m.w-2 && Y >= 1 && Y <= m.h-2 : Y >= 2 && Y <= m.h-2 && X >= 1 && X <= m.w-2; };
function mtBordaRet(d, k, out){
  const I = MT_IMG, m = d.mapa, K = I.w / Math.max(1, +I.larg || m.w), ox = +I.dx||0, oy = +I.dy||0, P = I.px, {NA, NC} = MT_PORTA;
  const vert = k[0]==='v', [X, Y] = k.slice(1).split(',').map(Number), L = ((vert ? X : Y) - (vert ? ox : oy))*K, S0 = ((vert ? Y : X) - (vert ? oy : ox))*K;
  let o = 0, falta = 0, soma = 0;
  for (let a=0; a<NA; a++){ const s = S0 + (a + .5)/NA*K;
    for (let c=0; c<NC; c++){ const t = L + (-.4 + .8*(c + .5)/NC)*K, x = Math.round(vert ? t : s), y = Math.round(vert ? s : t);
      if (x < 0 || y < 0 || x >= I.w || y >= I.h){ out[o++] = 0; out[o++] = 0; out[o++] = 0; falta++; continue; }
      const q = (y*I.w + x)*4; out[o++] = P[q]; out[o++] = P[q+1]; out[o++] = P[q+2]; soma += P[q] + P[q+1] + P[q+2]; } }
  if (falta > NA*NC/4) return false;
  /* sem a média e com tamanho 1 (a correlação não liga para claro ou escuro no geral) */
  const med = soma/(out.length - falta*3); let n2 = 0; for (let i=0; i<out.length; i++){ out[i] -= med; n2 += out[i]*out[i]; }
  if (n2 < out.length*25) return false; /* borda lisa: nada para comparar */
  const nr = Math.sqrt(n2); for (let i=0; i<out.length; i++) out[i] /= nr; return true;
}
function mtImgPortas(d){
  const I = MT_IMG, m = d.mapa; if (!I || !I.portaEx || !m.alinhada) return null;
  if (I.portaK !== mtGeoK(d) || !mtBordaOk(m, I.portaEx)){ delete I.portaEx; delete I.portaOk; delete I.portaS; return null; }
  const ch = mtGeoK(d) + '|' + I.portaEx;
  if (!(I.portaS && I.portaSK === ch)){
    if (!I.px) I.px = I.cv.getContext('2d').getImageData(0, 0, I.w, I.h).data;
    const {NA, NC} = MT_PORTA, N = NA*NC*3, T = new Float32Array(N), X = new Float32Array(N), S = [];
    if (!mtBordaRet(d, I.portaEx, T)){ I.portaS = []; I.portaSK = ch; return {ex:I.portaEx, ach:[], ok:I.portaOk || new Set(), liso:true}; }
    /* o exemplo espelhado: através da linha e ao longo dela */
    const V = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([fa, fc])=>{ const v = new Float32Array(N);
      for (let a=0; a<NA; a++) for (let c=0; c<NC; c++) for (let h=0; h<3; h++) v[((fa ? NA-1-a : a)*NC + (fc ? NC-1-c : c))*3 + h] = T[(a*NC + c)*3 + h]; return v; });
    const ver = k => { if (k === I.portaEx || !mtBordaRet(d, k, X)) return; let best = -1; for (const v of V){ let s = 0; for (let i=0; i<N; i++) s += v[i]*X[i]; if (s > best) best = s; } if (best >= .5) S.push({k, s:best}); };
    for (let y=1; y<m.h-1; y++) for (let x=2; x<m.w-1; x++) ver('v' + x + ',' + y);
    for (let y=2; y<m.h-1; y++) for (let x=1; x<m.w-1; x++) ver('h' + x + ',' + y);
    S.sort((a, b)=>b.s - a.s); I.portaS = S; I.portaSK = ch;
  }
  const lim = MT_PORTA.lim - .15*(+I.portaSens||0);
  return {ex:I.portaEx, ach:I.portaS.filter(e=>e.s >= lim).slice(0, MT_PORTA.max), ok:I.portaOk || new Set()};
}
/* tocar com 🚪 Exemplo de porta: numa achada, confirma ou desconfirma; no exemplo, tira; noutra linha, vira o novo exemplo */
function mtPortaTocar(d, p){
  const I = MT_IMG, m = d.mapa; if (!m.alinhada){ S.mt.msg = 'Alinhe a grade (📐) antes de procurar portas.'; return; }
  const ex = Math.abs(p[0] - Math.round(p[0])), ey = Math.abs(p[1] - Math.round(p[1]));
  if (Math.min(ex, ey) > .3){ S.mt.msg = 'Toque bem em cima de uma porta da imagem, na linha da grade onde ela está.'; return; }
  const k = ex <= ey ? 'v' + Math.round(p[0]) + ',' + Math.floor(p[1]) : 'h' + Math.floor(p[0]) + ',' + Math.round(p[1]);
  if (!mtBordaOk(m, k)){ S.mt.msg = 'Toque numa linha dentro do mapa.'; return; }
  const R = mtImgPortas(d); S.mt.msg = '';
  if (R && k === R.ex){ delete I.portaEx; delete I.portaOk; delete I.portaS; return; }
  if (R && R.ach.some(e=>e.k === k)){ const ok = I.portaOk || (I.portaOk = new Set()); if (ok.has(k)) ok.delete(k); else ok.add(k); return; }
  I.portaEx = k; I.portaOk = new Set(); I.portaK = mtGeoK(d); delete I.portaS;
  const R2 = mtImgPortas(d); if (R2 && R2.liso) S.mt.msg = 'Aqui a imagem é lisa: toque em cima do desenho de uma porta.';
  else if (R2 && R2.ach.length >= MT_PORTA.max) S.mt.msg = 'Achei parecidas demais: este lugar parece uma linha comum, não uma porta. Toque bem em cima do desenho de uma porta (ou mexa em "menos / mais").';
}
/* as portas que vão para a planta: o exemplo e as confirmadas que ainda aparecem */
function mtPortasConf(d){ const R = mtImgPortas(d); if (!R) return []; const vis = new Set(R.ach.map(e=>e.k)); return [R.ex, ...[...R.ok].filter(k=>vis.has(k))]; }
/* ---- amostras de chão e parede (DOCUMENTOS/melhorias-masmorras.md, Parte 3, B1) ----
   O mestre toca em pontos de chão e de parede (I.amos = {chao:[{x,y}], parede:[{x,y}]}, em pixels da imagem). Cada quadrado
   ganha cor média (R, G, B) e textura (variação do tom), medidas em 25 pontos; vira chão se a amostra de chão mais parecida
   estiver mais perto que a de parede ("mais chão / mais parede" pesa um lado). Sem amostra dos dois tipos, vale o tom (Otsu). */
const mtAmosOk = I => { if (!I) return false; const F = I.pinta ? mtPinta() : null, q = t => (I.amos ? I.amos[t].length : 0) + (F ? F[t].size : 0); return q('chao') > 0 && q('parede') > 0; };
function mtImgFeat(d){
  const I = MT_IMG, m = d.mapa; if (!I) return null;
  const chave = [m.w, m.h, I.larg, I.dx, I.dy].join('|'); if (I.feat && I.featK === chave) return I.feat;
  if (!I.px) I.px = I.cv.getContext('2d').getImageData(0, 0, I.w, I.h).data;
  const P = I.px, k = I.w / Math.max(1, +I.larg || m.w), N = m.w*m.h, F = new Float32Array(N*4), ok = new Uint8Array(N);
  for (let j=0; j<m.h; j++) for (let i=0; i<m.w; i++){
    const x0 = (i - (+I.dx||0))*k, y0 = (j - (+I.dy||0))*k; if (x0 + k <= 0 || y0 + k <= 0 || x0 >= I.w || y0 >= I.h) continue;
    let r = 0, g = 0, b = 0, l = 0, l2 = 0, n = 0;
    for (let bb=0; bb<5; bb++) for (let a=0; a<5; a++){ const px = Math.floor(x0 + (a + .5)*k/5), py = Math.floor(y0 + (bb + .5)*k/5);
      if (px < 0 || py < 0 || px >= I.w || py >= I.h) continue; const o = (py*I.w + px)*4; if (P[o+3] < 32) continue;
      const L = .299*P[o] + .587*P[o+1] + .114*P[o+2]; r += P[o]; g += P[o+1]; b += P[o+2]; l += L; l2 += L*L; n++; }
    if (!n) continue; const c = j*m.w+i; ok[c] = 1;
    F[c*4] = r/n; F[c*4+1] = g/n; F[c*4+2] = b/n; F[c*4+3] = Math.sqrt(Math.max(0, l2/n - (l/n)*(l/n)));
  }
  /* escala de cada medida: a variação dela no mapa todo (uma medida não manda mais que as outras) */
  const esc = [0, 1, 2, 3].map(q=>{ let s = 0, s2 = 0, n = 0; for (let c=0; c<N; c++) if (ok[c]){ const v = F[c*4+q]; s += v; s2 += v*v; n++; } return n ? Math.max(4, Math.sqrt(Math.max(0, s2/n - (s/n)*(s/n)))) : 1; });
  I.feat = {F, ok, esc, k}; I.featK = chave; return I.feat;
}
/* quadrado do mapa onde está um ponto da imagem */
const mtAmosCel = (d, p) => { const I = MT_IMG, k = I.w / Math.max(1, +I.larg || d.mapa.w); return [Math.floor(p.x/k + (+I.dx||0)), Math.floor(p.y/k + (+I.dy||0))]; };
function mtImgPisoAmos(d){
  const I = MT_IMG, m = d.mapa, FT = mtImgFeat(d); if (!FT) return null;
  const Fp = mtPinta(), chv = [I.featK, JSON.stringify(I.amos || null), Fp ? I.pintaV : 0, +I.vies||0].join('|');
  if (I.pisoC && I.pisoC.k === chv) return I.pisoC.r;
  const {F, ok, esc} = FT, W = m.w, vet = c => [0, 1, 2, 3].map(q=>F[c*4+q]/esc[q]);
  /* amostras: os pontos tocados e os quadrados pintados com o pincel (até 64 de cada, espalhados) */
  const am = t => { const L = (I.amos ? I.amos[t] : []).map(p=>{ const [i, j] = mtAmosCel(d, p); const c = j*W+i; return i >= 0 && j >= 0 && i < W && j < m.h && ok[c] ? vet(c) : null; }).filter(Boolean);
    if (Fp){ const cs = [...Fp[t]].filter(c=>ok[c]), pas = Math.max(1, Math.ceil(cs.length/64)); for (let q=0; q<cs.length; q+=pas) L.push(vet(cs[q])); } return L; };
  const A = am('chao'), B = am('parede'); if (!A.length || !B.length) return null;
  const dist = (v, L) => { let b = 1e9; for (const u of L){ const e = (v[0]-u[0])**2 + (v[1]-u[1])**2 + (v[2]-u[2])**2 + (v[3]-u[3])**2; if (e < b) b = e; } return Math.sqrt(b); };
  /* dúvida (B5): a amostra de chão e a de parede mais parecidas estão quase à mesma distância (até 25% de diferença) */
  const f = Math.pow(2, -(+I.vies||0)), P = new Uint8Array(W*m.h), D = new Uint8Array(W*m.h);
  for (let j=1; j<m.h-1; j++) for (let i=1; i<W-1; i++){ const c = j*W+i; if (!ok[c]) continue; const v = vet(c), a = dist(v, A), b = dist(v, B)*f; if (a < b) P[c] = 1;
    if (a > 0 && b > 0 && a/b > .8 && a/b < 1.25) D[c] = 1; }
  /* limpeza leve: chão solto (sem vizinho de chão) sai, buraco de 1 quadrado cercado de chão entra; corredor de 1 continua */
  const Q = P.slice();
  for (let j=1; j<m.h-1; j++) for (let i=1; i<W-1; i++){ const c = j*W+i, v = P[c-1] + P[c+1] + P[c-W] + P[c+W]; if (P[c] && !v) Q[c] = 0; else if (!P[c] && v===4 && ok[c]) Q[c] = 1; }
  const r = mtForcar(d, {P:Q, t:128, amos:true, D});
  I.pisoC = {k:chv, r}; return r;
}
function mtAmosTocar(d, p){
  const I = MT_IMG, t = S.mt.imgModo==='parede' ? 'parede' : 'chao'; if (!I) return;
  I.amos = I.amos || {chao:[], parede:[]};
  const k = I.w / Math.max(1, +I.larg || d.mapa.w), x = (p[0] - (+I.dx||0))*k, y = (p[1] - (+I.dy||0))*k;
  if (x < 0 || y < 0 || x >= I.w || y >= I.h){ S.mt.msg = 'Toque em cima da imagem.'; return; }
  const [ci, cj] = mtAmosCel(d, {x, y});
  /* tocar de novo no mesmo quadrado tira a amostra */
  for (const q of ['chao', 'parede']){ const z = I.amos[q].findIndex(a=>{ const [i, j] = mtAmosCel(d, a); return i===ci && j===cj; }); if (z >= 0){ I.amos[q].splice(z, 1); S.mt.msg = ''; return; } }
  if (I.amos[t].length >= 8){ S.mt.msg = 'Já tem 8 amostras de ' + (t==='chao' ? 'chão' : 'parede') + '. Toque numa para tirar.'; return; }
  I.amos[t].push({x, y}); S.mt.msg = '';
}
function mtAmosPintar(x, d, c){
  const I = MT_IMG; if (!I || !I.amos) return; const k = I.w / Math.max(1, +I.larg || d.mapa.w);
  for (const [t, cor] of [['chao', '#3fd06b'], ['parede', '#e0543c']]) I.amos[t].forEach(p=>{ const X = (p.x/k + (+I.dx||0))*c, Y = (p.y/k + (+I.dy||0))*c, r = Math.max(5, c*.45);
    x.beginPath(); x.arc(X, Y, r, 0, Math.PI*2); x.fillStyle = cor; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); });
}
/* ---- paredes nas linhas (DOCUMENTOS/melhorias-masmorras.md, Parte 3, B2): só com a grade alinhada ----
   Cada borda entre dois quadrados é medida em 8 pontos ao longo dela, longe das pontas. Em cada ponto, procura um risco perto da
   linha (até 20% do quadrado para cada lado): uma faixa (cerca de 8% do quadrado de largura) com cor própria, diferente das faixas
   logo ao lado dela, e que não seja mistura das duas (a divisa entre dois pisos de cores diferentes não é risco). A borda fica com o
   3º menor dos 8 pontos, que só é alto se o risco for contínuo (6 de 8). As linhas da grade estão em quase todas as bordas, então a
   borda típica do mapa (mediana) é a própria linha da grade: vira parede só a borda bem acima dela. Pedaço solto de 1 quadrado no
   meio do chão fica de fora. Medido no mapa ilustrado de um .dd2vtt (paredes do arquivo como gabarito): esta conta achou o dobro
   das paredes da conta pela cor do meio do quadrado, com menos erros. Tudo no aparelho, sem IA. */
const MT_LIN = {min:22, kMin:10};
function mtImgBordas(d){
  const I = MT_IMG, m = d.mapa; if (!I) return null;
  const W = m.w, H = m.h, k = I.w / Math.max(1, +I.larg || W), ch = [W, H, I.larg, I.dx, I.dy, I.w, I.h].join('|');
  if (I.bordas && I.bordasK === ch) return I.bordas;
  if (!I.px) I.px = I.cv.getContext('2d').getImageData(0, 0, I.w, I.h).data;
  const P = I.px, IW = I.w, IH = I.h, ox = +I.dx||0, oy = +I.dy||0;
  /* V[y*W+x] = borda em pé na linha x (entre os quadrados x-1 e x), fileira y; Hz[y*W+x] = borda deitada na linha y, coluna x */
  const V = new Float32Array(W*H).fill(-1), Hz = new Float32Array(W*H).fill(-1);
  /* hw = até onde o risco pode estar; jan = largura do risco; fl = largura das faixas ao lado, g = folga entre elas */
  const hw = Math.max(2, Math.round(.2*k)), jan = Math.max(2, Math.round(.08*k)), fl = jan, g = 1, R0 = hw + g + fl, N = 2*R0 + 1, FR = [0, 1, 2, 3, 4, 5, 6, 7].map(q=>.2 + .6*q/7);
  const ac = new Float64Array((N + 1)*3), vals = new Float32Array(8), c = [0, 0, 0], C = [0, 0, 0], A = [0, 0, 0], Bf = [0, 0, 0];
  const pega = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= IW || y >= IH) return false; const o = (y*IW + x)*4; if (P[o+3] < 32) return false; c[0] = P[o]; c[1] = P[o+1]; c[2] = P[o+2]; return true; };
  /* média da cor de t0 a t1 (posições da faixa medida, -R0..R0), pelas somas acumuladas */
  const media = (t0, t1, out) => { const a = (t0 + R0)*3, b = (t1 + R0 + 1)*3, n = t1 - t0 + 1; out[0] = (ac[b] - ac[a])/n; out[1] = (ac[b+1] - ac[a+1])/n; out[2] = (ac[b+2] - ac[a+2])/n; };
  /* distância da cor C ao trecho de cores entre A e B (a mistura dos dois lados não conta) */
  const fora = () => { const e0 = Bf[0]-A[0], e1 = Bf[1]-A[1], e2 = Bf[2]-A[2], l = e0*e0 + e1*e1 + e2*e2;
    const t = l ? Math.max(0, Math.min(1, ((C[0]-A[0])*e0 + (C[1]-A[1])*e1 + (C[2]-A[2])*e2)/l)) : 0;
    const d0 = C[0] - A[0] - e0*t, d1 = C[1] - A[1] - e1*t, d2 = C[2] - A[2] - e2*t; return Math.sqrt((d0*d0 + d1*d1 + d2*d2)/3); };
  /* L = posição da linha (px), S0 = começo da borda ao longo dela (px); vert = linha em pé */
  const medir = (L, S0, vert) => {
    let falta = 0;
    for (let p=0; p<8; p++){ const s = S0 + FR[p]*k; let ok = true;
      for (let i=0; i<N; i++){ if (!(vert ? pega(L - R0 + i, s) : pega(s, L - R0 + i))){ ok = false; break; } const o = (i + 1)*3; ac[o] = ac[o-3] + c[0]; ac[o+1] = ac[o-2] + c[1]; ac[o+2] = ac[o-1] + c[2]; }
      if (!ok){ vals[p] = 0; falta++; continue; }
      let best = 0;
      for (let t=-hw; t+jan-1<=hw; t++){ media(t, t+jan-1, C); media(t-g-fl, t-g-1, A); media(t+jan+g, t+jan+g+fl-1, Bf); const v = fora(); if (v > best) best = v; }
      vals[p] = best; }
    if (falta >= 4) return -1;
    vals.sort(); return vals[2];
  };
  for (let y=1; y<H-1; y++) for (let x=2; x<W-1; x++) V[y*W+x] = medir((x - ox)*k, (y - oy)*k, true);
  for (let y=2; y<H-1; y++) for (let x=1; x<W-1; x++) Hz[y*W+x] = medir((y - oy)*k, (x - ox)*k, false);
  I.bordas = {V, H:Hz}; I.bordasK = ch; return I.bordas;
}
/* as paredes achadas entre os quadrados de chão P: trechos {a, b} juntando os pedaços seguidos da mesma linha */
/* as paredes vieram de um mapa VTT (Parte 4, fase 2): ficam as do arquivo e a busca nas linhas não roda */
const mtFinasVtt = m => !!(m && m.finasVtt && mtPW() && mtPW().tem(m));
function mtImgLinhas(d, P){
  const I = MT_IMG, m = d.mapa; if (!I || !P || !m.alinhada || I.linhas === false || mtFinasVtt(m)) return null;
  const W = m.w, H = m.h; if (I.w / Math.max(1, +I.larg || W) < MT_LIN.kMin) return null;
  const Bd = mtImgBordas(d); if (!Bd) return null;
  const vOk = (x, y) => P[y*W+x-1] && P[y*W+x] && Bd.V[y*W+x] >= 0, hOk = (x, y) => P[(y-1)*W+x] && P[y*W+x] && Bd.H[y*W+x] >= 0, cand = [];
  for (let y=1; y<H-1; y++) for (let x=2; x<W-1; x++) if (vOk(x, y)) cand.push(Bd.V[y*W+x]);
  for (let y=2; y<H-1; y++) for (let x=1; x<W-1; x++) if (hOk(x, y)) cand.push(Bd.H[y*W+x]);
  if (cand.length < 12) return {trechos:[], n:0, pecas:0};
  cand.sort((a, b)=>a - b); const med = cand[cand.length >> 1], dv = cand.map(v=>Math.abs(v - med)).sort((a, b)=>a - b), mad = dv[dv.length >> 1];
  const lim = med + Math.max(MT_LIN.min, 4*mad) * Math.pow(2, -(+I.lsens||0));
  const pv = new Uint8Array(W*H), ph = new Uint8Array(W*H);
  for (let y=1; y<H-1; y++) for (let x=2; x<W-1; x++) if (vOk(x, y) && Bd.V[y*W+x] >= lim) pv[y*W+x] = 1;
  for (let y=2; y<H-1; y++) for (let x=1; x<W-1; x++) if (hOk(x, y) && Bd.H[y*W+x] >= lim) ph[y*W+x] = 1;
  /* pedaço que fica: encosta noutro pedaço ou em quadrado que não é chão por uma das pontas */
  const nC = (cx, cy) => (pv[(cy-1)*W+cx]||0) + (pv[cy*W+cx]||0) + (ph[cy*W+cx-1]||0) + (ph[cy*W+cx]||0);
  const firme = (cx, cy) => nC(cx, cy) >= 2 || !P[(cy-1)*W+cx-1] || !P[(cy-1)*W+cx] || !P[cy*W+cx-1] || !P[cy*W+cx];
  const fv = new Uint8Array(W*H), fh = new Uint8Array(W*H); let pecas = 0;
  for (let n=0; n<W*H; n++){ const x = n % W, y = (n - x)/W;
    if (pv[n] && (firme(x, y) || firme(x, y+1))){ fv[n] = 1; pecas++; }
    if (ph[n] && (firme(x, y) || firme(x+1, y))){ fh[n] = 1; pecas++; } }
  const trechos = [];
  for (let x=2; x<W-1; x++){ let y0 = -1; for (let y=1; y<=H-1; y++){ const on = y < H-1 && fv[y*W+x]; if (on && y0 < 0) y0 = y; if (!on && y0 >= 0){ trechos.push({a:[x, y0], b:[x, y]}); y0 = -1; } } }
  for (let y=2; y<H-1; y++){ let x0 = -1; for (let x=1; x<=W-1; x++){ const on = x < W-1 && fh[y*W+x]; if (on && x0 < 0) x0 = x; if (!on && x0 >= 0){ trechos.push({a:[x0, y], b:[x, y]}); x0 = -1; } } }
  return {trechos, n:trechos.length, pecas, lim, med};
}
const mtLinTxt = LN => { const n = LN ? LN.n : 0; return `${n} ${n===1?'trecho':'trechos'} (em vermelho)`; };
/* ---- salas por área contínua (Parte 3, B3): chão que cabe um bloco de 3×3 é sala; onde a passagem estreita para 1 ou 2
   quadrados, é corredor e separa as salas (a mesma regra da Parte 2: abertura de 3 ou mais junta). Cada área vira uma sala:
   o maior retângulo é o principal, os outros vão em partes. Com paredes finas (B), o bloco de 3×3 não pode ter parede por
   dentro, e perto de uma parede só se passa de um quadrado ao outro onde cabe um bloco livre com os dois (vão de 1 ou 2 na
   parede separa as salas, como o gargalo). ---- */
function mtAbrir3(P, W, H, B){
  const S3 = new Uint8Array(W*H), O = new Uint8Array(W*H);
  const livre = (i, j) => { if (!B) return true;
    for (let b=0; b<3; b++) for (let a=1; a<3; a++) if (B.orto.has('v' + (i+a) + ',' + (j+b)) || B.orto.has('h' + (i+b) + ',' + (j+a))) return false;
    for (let b=0; b<3; b++) for (let a=0; a<3; a++) if (B.diag.has((j+b)*W + i+a)) return false;
    return true; };
  for (let j=0; j+2<H; j++) for (let i=0; i+2<W; i++){ let t = 1;
    for (let b=0; b<3 && t; b++) for (let a=0; a<3; a++) if (!P[(j+b)*W+i+a]){ t = 0; break; }
    if (t && livre(i, j)){ O[j*W+i] = 1; for (let b=0; b<3; b++) for (let a=0; a<3; a++) S3[(j+b)*W+i+a] = 1; } }
  S3.O = O; return S3;
}
function mtRetsDe(M, W, H, bx){
  const L = M.slice(), out = [], alt = new Int32Array(W), B = bx || {x0:0, y0:0, x1:W-1, y1:H-1};
  for (let g=0; g<400; g++){
    let best = null; alt.fill(0);
    for (let j=B.y0; j<=B.y1; j++){
      for (let i=B.x0; i<=B.x1; i++) alt[i] = L[j*W+i] ? alt[i] + 1 : 0;
      for (let i=B.x0; i<=B.x1; i++){ if (!alt[i]) continue; let mh = 1e9;
        for (let e=i; e<=B.x1 && alt[e]; e++){ mh = Math.min(mh, alt[e]); const w = e - i + 1; if (!best || w*mh > best.w*best.h) best = {x:i, y:j - mh + 1, w, h:mh}; } }
    }
    if (!best) break; out.push(best);
    for (let j=best.y; j<best.y+best.h; j++) for (let i=best.x; i<best.x+best.w; i++) L[j*W+i] = 0;
  }
  return out;
}
function mtSalasArea(d, P, B){
  const m = d.mapa, W = m.w, H = m.h, S3 = mtAbrir3(P, W, H, B), comp = new Int32Array(W*H).fill(-1), G = '0'.repeat(W*H).split(''), salas = [], PW = mtPW();
  const cruza = (x, y, dx, dy) => { if (!B) return true; if (!PW.passo(B, x, y, dx, dy)) return false;
    const ax = Math.min(x, x+dx), ay = Math.min(y, y+dy), hz = dx !== 0; let perto = false;
    for (let t=-2; t<=2 && !perto; t++) perto = hz ? B.orto.has('v' + (ax+1) + ',' + (ay+t)) : B.orto.has('h' + (ax+t) + ',' + (ay+1));
    if (!perto) return true;
    for (let i=ax-(hz?1:2); i<=ax; i++) for (let j=ay-(hz?2:1); j<=ay; j++) if (i >= 0 && j >= 0 && S3.O[j*W+i]) return true;
    return false; };
  for (let n=0; n<W*H; n++){ if (!S3[n] || comp[n] >= 0) continue;
    const id = salas.length, f = [n], M = new Uint8Array(W*H), bx = {x0:W, y0:H, x1:0, y1:0}; comp[n] = id; M[n] = 1;
    for (let q=0; q<f.length; q++){ const c = f[q], x = c % W, y = (c - x)/W; bx.x0 = Math.min(bx.x0, x); bx.x1 = Math.max(bx.x1, x); bx.y0 = Math.min(bx.y0, y); bx.y1 = Math.max(bx.y1, y);
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a = x+dx, b = y+dy, v = b*W+a; if (a<0 || b<0 || a>=W || b>=H || !S3[v] || comp[v] >= 0 || !cruza(x, y, dx, dy)) continue; comp[v] = id; M[v] = 1; f.push(v); } }
    const rets = mtRetsDe(M, W, H, bx); f.forEach(c=>{ G[c] = '1'; });
    const R = {...rets[0], rid:mtNovoRid()}; if (rets.length > 1) R.partes = rets.slice(1); salas.push(R); }
  let corr = 0; for (let n=0; n<W*H; n++) if (P[n] && !S3[n]){ const i = n % W, j = (n - i)/W; if (i>0 && j>0 && i<W-1 && j<H-1){ G[n] = '2'; corr++; } }
  m.grid = G.join(''); m.rooms = salas; d.salas = salas.map((_, k)=>mtProvisoria(k));
  return {salas:salas.length, corr};
}
/* maior retângulo de chão livre com pelo menos 3×3 (vira sala); Q (paredes finas retas, de mtMuros) = o retângulo não tem parede por dentro */
function mtMuros(B, W, H){
  const hw = new Uint8Array(W*H), lw = new Int32Array(W*H);
  for (let y=0; y<H; y++) for (let x=0; x<W; x++){ const n = y*W+x; if (B.orto.has('h' + x + ',' + y)) hw[n] = 1; lw[n] = B.orto.has('v' + x + ',' + y) ? y : (y ? lw[n-W] : -1); }
  return {hw, lw};
}
function mtMaiorRet(L, W, H, Q){
  const alt = new Int32Array(W); let best = null;
  for (let j=0; j<H; j++){
    for (let i=0; i<W; i++) alt[i] = L[j*W+i] ? (Q && Q.hw[j*W+i] ? 1 : alt[i] + 1) : 0;
    for (let i=0; i<W; i++){ let mh = 1e9;
      for (let e=i; e<W && alt[e] >= 3; e++){ mh = Math.min(mh, alt[e]); if (Q && e > i) mh = Math.min(mh, j - Q.lw[j*W+e]); if (mh < 3) break;
        const w = e - i + 1; if (w >= 3 && mh >= 3 && (!best || w*mh > best.w*best.h)) best = {x:i, y:j - mh + 1, w, h:mh}; } }
  }
  return best;
}
/* ferramentas da prévia (amostras, pincel, exemplo de porta): saem ao usar ou cancelar a planta */
const MT_MODOS_PREV = ['chao', 'parede', 'pchao', 'pparede', 'porta'];
function mtImgUsar(d){
  const S0 = mtImgPiso(d); if (!S0) return 'Abra uma imagem primeiro.'; if (!S0.n) return 'Nenhum chão na sugestão: mexa no controle "mais chão / mais parede" ou troque "o chão é claro / escuro".';
  const m = d.mapa, W = m.w, H = m.h, P = S0.P;
  const vtt = mtFinasVtt(m), LN = vtt ? null : mtImgLinhas(d, P);
  mtFoto(d);
  m.grid = '0'.repeat(W*H); m.rooms = []; m.doors = []; m.conex = []; m.secretas = []; d.salas = []; S.mt.ent = null; S.mt.chefe = null; delete m.vaos; delete m.pontes;
  /* paredes nas linhas (B2): a planta nova traz as dela (as finas de antes saem junto com a planta; Desfazer volta).
     Mapa VTT: as paredes, portas e janelas do arquivo ficam (e as portas abertas dele continuam abertas) */
  MAPA_CACHE = null;
  if (vtt){ m.abertas = (m.abertas||[]).filter(x=>typeof x === 'string'); if (!m.abertas.length) delete m.abertas; }
  else { delete m.paredes; delete m.portasL; delete m.janelas; delete m.abertas;
    if (LN && LN.trechos.length) m.paredes = LN.trechos.map(t=>({i:mtNovoPid(), a:t.a.slice(), b:t.b.slice()})); }
  /* portas parecidas confirmadas (B4): portas na linha (tomam o lugar da parede achada ali) */
  let nPor = 0; { const PWp = mtPW(), ks = mtPortasConf(d); if (PWp && ks.length){ const L = m.portasL || [], tem = new Set(L.map(p=>PWp.chave(p.a[0], p.a[1], p.b[0], p.b[1])));
    ks.forEach(k=>{ if (tem.has(k)) return; const [a, b] = mtBordaAB(k); L.push({i:mtNovoPid(), a, b, t:'normal'}); nPor++; }); if (L.length) m.portasL = L; } }
  const PW = mtPW(), B = PW && PW.bloq(m, ()=>true), nPar = (m.paredes||[]).length;
  if (S0.amos){
    const A = mtSalasArea(d, P, B);
    MT_IMG.prev = false; if (MT_MODOS_PREV.includes(S.mt.imgModo)) S.mt.imgModo = null; m.daImagem = true; delete m.recantos;
    const J = mtJuntarPedacos(d); S.dirty = true;
    S.mt.ultSug = {salas:m.rooms.length, corr:A.corr, pedacos:J.antes, recantos:J.recantos, area:true, paredes:nPar, parVtt:vtt, portas:nPor};
    return '';
  }
  const livre = P.slice(), Q = B ? mtMuros(B, W, H) : null;
  for (let k=0; k<80; k++){
    const r = mtMaiorRet(livre, W, H, Q); if (!r) break;
    const msg = mtSala(d, [r.x, r.y], [r.x + r.w - 1, r.y + r.h - 1]);
    for (let j=r.y-(msg?0:1); j<r.y+r.h+(msg?0:1); j++) for (let i=r.x-(msg?0:1); i<r.x+r.w+(msg?0:1); i++) if (i>=0 && j>=0 && i<W && j<H) livre[j*W+i] = 0;
  }
  const G = m.grid.split(''); let c = 0;
  for (let n=0; n<W*H; n++) if (P[n] && G[n] === '0'){ const i = n % W, j = (n - i)/W; if (mtSalaEm(m, i, j) < 0 && mtSet(m, G, i, j, '2')) c++; }
  m.grid = G.join('');
  MT_IMG.prev = false; if (MT_MODOS_PREV.includes(S.mt.imgModo)) S.mt.imgModo = null; m.daImagem = true; delete m.recantos;
  const J = mtJuntarPedacos(d); S.dirty = true;
  S.mt.ultSug = {salas:m.rooms.length, corr:c, pedacos:J.antes, recantos:J.recantos, paredes:nPar, parVtt:vtt, portas:nPor};
  return '';
}
function mtAlinHtml(d){
  const A = S.mt.alin;
  if (!A) return `<div class="row small" style="gap:6px;flex-wrap:wrap;align-items:center;flex-basis:100%"><button class="btn sm" data-act="mt-alin" title="Acha os quadrados da imagem e deixa a grade do mapa do mesmo tamanho">📐 Alinhar grade</button>${d.mapa.alinhada ? '<span class="muted">✔ grade alinhada com a imagem</span>' : '<span class="muted">Encaixa os quadrados da imagem nos da grade e acerta o tamanho do mapa.</span>'}</div>`;
  const c = mtAlinConta(), mo = S.mt.imgModo, mv = (k, x, y, t) => `<button class="btn sm" data-act="mt-alin-mov" data-x="${x}" data-y="${y}" aria-label="${t}" title="${t}">${k}</button>`;
  return `<div class="mt-alin" style="flex-basis:100%;display:flex;flex-direction:column;gap:6px;border:1px solid var(--gold2);border-radius:8px;padding:8px">
    <div class="row small" style="gap:8px;flex-wrap:wrap;align-items:center"><b>📐 Grade:</b> <span class="mt-alin-conta"><b>${c.nx} × ${c.ny} quadrados</b> · ${c.mx} × ${c.my} m</span>
      ${A.ok ? '' : '<span style="color:var(--orange)">Não tive certeza dos quadrados desta imagem: confira e ajuste abaixo.</span>'}</div>
    <div class="row small" style="gap:6px;flex-wrap:wrap;align-items:center">
      <button class="btn sm pri" data-act="mt-alin-ok">✔ Confirmar</button>
      <button class="btn sm" data-act="mt-alin-x2" title="Cada quadrado vira 4: use se a grade pulou uma linha">Dobrar</button>
      <button class="btn sm" data-act="mt-alin-d2" title="Junta os quadrados de 2 em 2: use se a grade contou meio quadrado">Dividir por 2</button>
      <button class="btn sm${A.ajustar?' pri':''}" data-act="mt-alin-aj" aria-pressed="${!!A.ajustar}">Ajustar</button>
      <button class="btn sm" data-act="mt-alin-x">Cancelar</button></div>
    ${A.ajustar ? `<div class="row small" style="gap:6px;flex-wrap:wrap;align-items:center;border-top:1px solid var(--line);padding-top:6px">
      <label class="small row" style="gap:4px;align-items:center">Tamanho: <input type="number" data-alin="nx" min="1" max="400" value="${c.nx}" style="width:60px" aria-label="Largura em quadrados"> × <input type="number" data-alin="ny" min="1" max="400" value="${c.ny}" style="width:60px" aria-label="Altura em quadrados"></label><button class="btn sm" data-act="mt-alin-medida">Usar</button>
      <button class="btn sm${mo==='marcar'?' pri':''}" data-act="mt-img-modo" data-m="marcar" aria-pressed="${mo==='marcar'}" title="Arraste sobre um trecho da imagem e diga quantos quadrados ele tem">📏 Marcar quadrados</button>
      ${A.marca ? `<label class="small row" style="gap:4px;align-items:center">O trecho tem <input type="number" data-alin="n" min="1" max="400" value="5" style="width:56px" aria-label="Quadrados no trecho"> quadrados</label><button class="btn sm" data-act="mt-alin-trecho">Usar</button>` : ''}
      <span class="row" style="gap:4px;align-items:center">Mover a imagem: ${mv('←', -1, 0, 'Para a esquerda')}${mv('→', 1, 0, 'Para a direita')}${mv('↑', 0, -1, 'Para cima')}${mv('↓', 0, 1, 'Para baixo')}</span>
      <span class="row" style="gap:4px;align-items:center">Quadrado: <button class="btn sm" data-act="mt-alin-tam" data-k="0.99" title="Quadrado da imagem um pouco maior (menos quadrados)">▢ maior</button><button class="btn sm" data-act="mt-alin-tam" data-k="1.01" title="Quadrado da imagem um pouco menor (mais quadrados)">▢ menor</button></span>
      <span class="muted" style="flex-basis:100%">${mo==='marcar' ? 'Arraste no mapa ao longo de uma fileira de quadrados da imagem, de uma linha da grade até outra. Marcar 5 ou mais dá um resultado mais certo.' : 'Informe o tamanho do mapa em quadrados, marque um trecho, ou mova e aumente aos poucos até as linhas da imagem ficarem em cima das da grade.'}</span></div>` : ''}
    ${(()=>{ const mx = MT_GRADE.max[0]-2, my = MT_GRADE.max[1]-2, pq = Math.round(MT_IMG.w/MT_IMG.larg), grande = c.nx > mx || c.ny > my;
      return `<div class="small mt-alin-ideal" style="display:flex;flex-direction:column;gap:2px"><span>📏 Ideal: até <b>${mx} × ${my} quadrados</b> (${String(mx*1.5).replace('.', ',')} × ${String(my*1.5).replace('.', ',')} m) e pelo menos 20 px por quadrado. Esta imagem: <b>${pq} px</b> por quadrado.</span>
        ${grande ? `<span style="color:var(--orange)">Grande demais: use ✂ Cortar (acima) e deixe só a parte do mapa, até ${mx} × ${my} quadrados. O retângulo do corte mostra a conta.</span>` : ''}
        ${pq < 20 ? '<span style="color:var(--orange)">Pouco nítida: com menos de 20 px por quadrado, a imagem pode borrar no zoom. Se tiver, use um arquivo da imagem com mais resolução.</span>' : ''}</div>`; })()}
    ${ajuda(`A grade do mapa aparece por cima da imagem: as linhas dela devem cair em cima das da imagem. Ao confirmar, o mapa fica com ${c.nx} × ${c.ny} quadrados mais 1 de borda em cada lado (1 quadrado = 1,5 m).`, 'Sobre a grade')}</div>`;
}
/* ---- importar mapa Universal VTT (.dd2vtt, .df2vtt, .uvtt) — DOCUMENTOS/melhorias-masmorras.md, Parte 4, fase 1 ----
   O arquivo é lido só no aparelho (nunca vai ao servidor) e descartado: ficam a imagem leve (WebP, como fundo, se o mestre quiser),
   o tamanho da grade e as luzes. Paredes e portas do arquivo (line_of_sight, portals) ficam para a fase 2 (paredes finas). */
const VTT_MAX = 60*1024*1024;
async function vttLer(arq){
  if (!S.mt || !S.cur || !arq) return;
  const erro = t => { S.mt.vtt = null; S.mt.msg = t; render(); };
  if (arq.size > VTT_MAX) return erro(`O arquivo tem ${(arq.size/1048576).toFixed(1).replace('.', ',')} MB: o máximo é 60 MB.`);
  let J; try { J = JSON.parse(await arq.text()); } catch { return erro('Esse arquivo não é um mapa Universal VTT (.dd2vtt, .df2vtt ou .uvtt).'); }
  const R = J && J.resolution, ms = R && R.map_size, ppg = +(R && R.pixels_per_grid), nx = Math.round(+(ms && ms.x)), ny = Math.round(+(ms && ms.y));
  if (!(nx > 0) || !(ny > 0) || !(ppg > 0)) return erro('O arquivo não diz o tamanho da grade do mapa (resolution). Não dá para importar.');
  const mx = MT_GRADE.max[0]-2, my = MT_GRADE.max[1]-2;
  if (nx > mx || ny > my) return erro(`O mapa tem ${nx} × ${ny} quadrados e não cabe: o máximo é ${mx} × ${my}.`);
  const org = {x:+(R.map_origin && R.map_origin.x) || 0, y:+(R.map_origin && R.map_origin.y) || 0}, lst = v => Array.isArray(v) ? v : [];
  let blob = null, iw = 0, ih = 0, peso = 0, semImg = '';
  if (typeof J.image === 'string' && J.image.length > 32){
    try {
      const b64 = J.image.replace(/^data:[^,]*,/, '').replace(/\s+/g, ''), bin = atob(b64), u8 = new Uint8Array(bin.length);
      for (let i=0; i<bin.length; i++) u8[i] = bin.charCodeAt(i);
      const tipo = u8[0]===0x89 && u8[1]===0x50 ? 'image/png' : u8[0]===0xFF && u8[1]===0xD8 ? 'image/jpeg' : u8[8]===0x57 && u8[9]===0x45 ? 'image/webp' : 'image/png';
      blob = new Blob([u8], {type:tipo}); const bmp = await createImageBitmap(blob); iw = bmp.width; ih = bmp.height;
      /* o peso da imagem leve, como ela vai ficar guardada */
      const k = Math.min(1, MT_IMG_MAX/Math.max(iw, ih)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(iw*k)); cv.height = Math.max(1, Math.round(ih*k));
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height); if (bmp.close) bmp.close();
      let lev = await new Promise(res=>cv.toBlob(res, 'image/webp', .85)); if (!lev || lev.type!=='image/webp') lev = await new Promise(res=>cv.toBlob(res, 'image/jpeg', .85));
      peso = lev ? lev.size : 0; cv.width = 0;
    } catch { blob = null; semImg = 'A imagem do arquivo não abriu.'; }
  } else semImg = 'O arquivo não traz imagem.';
  const luzes = lst(J.lights).map(l=>({x:+(l && l.position && l.position.x), y:+(l && l.position && l.position.y), r:+(l && l.range) || 0})).filter(l=>isFinite(l.x) && isFinite(l.y));
  /* fase 2: paredes (line_of_sight), objetos que tapam a visão (objects_line_of_sight) e portais (portas e janelas) */
  const pt = p => p && isFinite(+p.x) && isFinite(+p.y), pol = v => lst(v).map(L=>lst(L).filter(pt)).filter(L=>L.length >= 2);
  const los = pol(J.line_of_sight), obj = pol(J.objects_line_of_sight), port = lst(J.portals).filter(p=>p && Array.isArray(p.bounds) && pt(p.bounds[0]) && pt(p.bounds[1]));
  const abertos = port.filter(p=>p.closed === false).length;
  S.mt.vtt = {nome:String(arq.name||'mapa').slice(0, 80), tam:arq.size, nx, ny, ppg, org, luzes, paredes:los.length, objetos:obj.length, portas:port.length - abertos, abertos,
    dados:{los, obj, port}, blob, iw, ih, peso, semImg, usarLuzes:luzes.length > 0, usarFundo:!!blob, usarParedes:los.length + port.length > 0, usarObjetos:obj.length > 0, abertosComo:'janela', armar:false};
  S.mt.msg = ''; render();
}
const mtTam = b => b >= 1048576 ? (b/1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b/1024)) + ' KB';
/* troca o tamanho da grade sem imagem (mapa VTT sem imagem): planta apagada, como no alinhamento */
/* paredes, portas e janelas do arquivo, nos cantos da grade mais próximos (o QG só tem paredes de canto a canto).
   Polilinha = trechos seguidos; trechos retos na mesma direção viram um só. Portal fechado = porta; aberto = janela (ou porta aberta). */
function vttFinas(V, m){
  const T = p => [Math.max(0, Math.min(m.w, Math.round(+p.x - V.org.x) + 1)), Math.max(0, Math.min(m.h, Math.round(+p.y - V.org.y) + 1))];
  const reto = (u, v) => u[0]===v[0] || u[1]===v[1] || Math.abs(v[0]-u[0])===Math.abs(v[1]-u[1]), dir = (u, v) => Math.sign(v[0]-u[0]) + ',' + Math.sign(v[1]-u[1]);
  const tr = [], linha = L => { const P = []; L.forEach(p=>{ const q = T(p), u = P[P.length-1]; if (!u || u[0]!==q[0] || u[1]!==q[1]) P.push(q); });
    for (let k=1; k<P.length; k++){ const a = P[k-1], b = P[k], t = k > 1 ? tr[tr.length-1] : null;
      if (t && reto(t.a, t.b) && reto(a, b) && dir(t.a, t.b)===dir(a, b)) t.b = b.slice(); else tr.push({a:a.slice(), b:b.slice()}); } };
  if (V.usarParedes) V.dados.los.forEach(linha);
  if (V.usarObjetos) V.dados.obj.forEach(linha);
  const out = {paredes:tr.map(t=>({i:mtNovoPid(), a:t.a, b:t.b})), portas:[], janelas:[], abertas:[]}, vistos = new Set();
  if (V.usarParedes) V.dados.port.forEach(p=>{ const a = T(p.bounds[0]), b = T(p.bounds[1]); if (a[0]===b[0] && a[1]===b[1]) return;
    const k = [a.join(), b.join()].sort().join('|'); if (vistos.has(k)) return; vistos.add(k);
    if (p.closed === false && V.abertosComo !== 'porta'){ out.janelas.push({i:mtNovoPid(), a, b}); return; }
    const o = {i:mtNovoPid(), a, b, t:'normal'}; out.portas.push(o); if (p.closed === false) out.abertas.push('P' + o.i); });
  return out;
}
function mtGradeNova(d, W, H){
  const m = d.mapa; m.w = W; m.h = H; m.grid = '0'.repeat(W*H); delete m.vaos; delete m.pontes; m.rooms = []; m.doors = []; m.conex = []; m.secretas = []; delete m.luzes; delete m.abertas; delete m.paredes; delete m.portasL; delete m.janelas; delete m.finasVtt;
  d.salas = []; d.armCorr = []; S.mt.ent = null; S.mt.chefe = null; m.alinhada = true; S.mt.ultSug = null; S.dirty = true; MAPA_CACHE = null;
}
async function vttAplicar(d){
  const V = S.mt && S.mt.vtt; if (!V || !d) return '';
  const m = d.mapa; let nTok = 0; try { nTok = (TOK.lista() || []).length; } catch {}
  const planta = m.rooms.length || /[12]/.test(m.grid) || (window.MESA_PAREDES && window.MESA_PAREDES.tem(m));
  if ((planta || nTok) && !V.armar){ V.armar = true;
    return (planta ? `A grade vai mudar de tamanho e a planta desenhada (${m.rooms.length} ${m.rooms.length===1?'sala':'salas'} e corredores) será apagada. ` : '') + (nTok ? `Há ${nTok} ${nTok===1?'token':'tokens'} no mapa: eles não mudam de lugar, confira a posição depois. ` : '') + 'Toque em ✔ Importar de novo para seguir. ↶ Desfazer volta.'; }
  if (V.blob){
    const ok = await mtImgCarregar(new File([V.blob], V.nome.replace(/\.[^.]*$/, '') + '.' + V.blob.type.split('/')[1], {type:V.blob.type}));
    if (!ok || !MT_IMG) return 'A imagem do arquivo não abriu.';
    const I = MT_IMG; I.larg = V.iw / V.ppg; I.dx = 1; I.dy = 1; /* a imagem começa no canto do mapa; map_origin só desloca as coordenadas das luzes */ delete I.auto;
    S.mt.alin = {antes:{larg:I.larg, dx:I.dx, dy:I.dy}, ok:true, armar:true};
    const msg = mtAlinConfirmar(d); if (msg) return msg;
  } else { mtFoto(d); mtGradeNova(d, V.nx + 2, V.ny + 2); }
  /* paredes, portas e janelas (fase 2) */
  let F = null;
  if (V.usarParedes || V.usarObjetos){ F = vttFinas(V, m);
    if (F.paredes.length) m.paredes = F.paredes; if (F.portas.length) m.portasL = F.portas; if (F.janelas.length) m.janelas = F.janelas;
    if (F.abertas.length) m.abertas = [...(m.abertas||[]), ...F.abertas];
    if (F.paredes.length || F.portas.length || F.janelas.length) m.finasVtt = true; }
  /* luzes: no quadrado mais próximo; o alcance do arquivo (em quadrados) vira metade luz plena, metade penumbra */
  if (V.usarLuzes && V.luzes.length){ const vis = new Set();
    m.luzes = V.luzes.map(l=>{ const x = Math.min(m.w-2, Math.max(1, Math.floor(l.x - V.org.x) + 1)), y = Math.min(m.h-2, Math.max(1, Math.floor(l.y - V.org.y) + 1)), r = Math.max(1, Math.round(l.r || 8)), b = Math.max(1, Math.round(r/2));
      return {x, y, b, f:Math.max(0, r - b)}; }).filter(l=>{ const k = l.x + ',' + l.y; if (vis.has(k)) return false; vis.add(k); return true; }); }
  if (V.blob && V.usarFundo) await fundoGuardar(d);
  S.mt.vtt = null; MAPA_CACHE = null; S.dirty = true;
  const nn = (k, um, varios) => `${k} ${k===1 ? um : varios}`;
  M.toast(`Mapa importado: ${V.nx} × ${V.ny} quadrados${V.usarLuzes && V.luzes.length ? `, ${nn((m.luzes||[]).length, 'luz', 'luzes')}` : ''}${F && m.finasVtt ? `, ${nn(F.paredes.length, 'trecho de parede', 'trechos de parede')}, ${nn(F.portas.length, 'porta', 'portas')} e ${nn(F.janelas.length, 'janela', 'janelas')}` : ''}. Desenhe a planta ou use ✨ Sugerir planta.`);
  return '';
}
function vttHtml(d){
  const V = S.mt.vtt, n = (k, um, varios) => `${k} ${k===1 ? um : varios}`;
  return `<div class="mt-vtt" style="display:flex;flex-direction:column;gap:6px;margin-top:6px;border:1px solid var(--gold2);border-radius:8px;padding:8px">
    <div class="small"><b>📦 ${h(V.nome)}</b>: <b>${V.nx} × ${V.ny} quadrados</b> (${String(V.nx*1.5).replace('.', ',')} × ${String(V.ny*1.5).replace('.', ',')} m, ${Math.round(V.ppg)} px por quadrado) · ${n(V.luzes.length, 'luz', 'luzes')} · ${n(V.paredes, 'parede', 'paredes')} e ${n(V.portas, 'porta', 'portas')}${V.abertos ? ` · ${n(V.abertos, 'portal aberto', 'portais abertos')}` : ''}${V.objetos ? ` · ${n(V.objetos, 'objeto que tapa a visão', 'objetos que tapam a visão')}` : ''}</div>
    ${V.paredes + V.portas + V.abertos ? `<label class="small" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-vtt="paredes" ${V.usarParedes?'checked':''} style="margin-top:3px"><span>Usar as paredes e portas do arquivo (ficam nos cantos da grade mais próximos; corrija com 📏 Parede fina e 🚪 Porta na linha)</span></label>` : ''}
    ${V.objetos ? `<label class="small" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-vtt="objetos" ${V.usarObjetos?'checked':''} style="margin-top:3px"><span>Usar os objetos que tapam a visão (pilares, árvores, estátuas): viram paredes</span></label>` : ''}
    ${V.abertos && V.usarParedes ? `<label class="small row" style="gap:6px;align-items:center;flex-wrap:wrap">Os portais abertos do arquivo entram como <select class="btn sm" data-vtt-sel="abertos" aria-label="Os portais abertos entram como"><option value="janela"${V.abertosComo!=='porta'?' selected':''}>janelas (deixam ver, não deixam passar)</option><option value="porta"${V.abertosComo==='porta'?' selected':''}>portas abertas</option></select></label>` : ''}
    ${V.luzes.length ? `<label class="small" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-vtt="luzes" ${V.usarLuzes?'checked':''} style="margin-top:3px"><span>Usar as luzes do arquivo (desligue se a luz já está pintada na imagem)</span></label>` : ''}
    ${V.blob ? `<label class="small" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-vtt="fundo" ${V.usarFundo?'checked':''} style="margin-top:3px"><span>Usar a imagem como fundo do mapa</span></label>` : `<span class="small" style="color:var(--orange)">${h(V.semImg)} O mapa fica com a grade do tamanho certo${V.luzes.length ? ' e as luzes' : ''}, sem imagem.</span>`}
    <span class="small">Tamanho: o arquivo tem ${mtTam(V.tam)}. ${V.blob ? (V.usarFundo ? `O QG guarda só a imagem leve (cerca de ${mtTam(V.peso)}) e os dados.` : 'Sem a imagem como fundo, o QG guarda só os dados (alguns KB).') : 'O QG guarda só os dados (alguns KB).'} ${ajuda('O arquivo original não é enviado nem guardado: guarde o seu se quiser importar de novo.', 'Sobre o arquivo')}</span>
    ${V.paredes + V.portas + V.abertos ? '<span class="muted small">O arquivo não traz as salas: depois de importar, use ✨ Sugerir planta (as paredes e portas do arquivo ficam e separam as salas) ou desenhe por cima.</span>' : ''}
    <div class="row small" style="gap:6px;flex-wrap:wrap"><button class="btn sm pri" data-act="mt-vtt-ok">✔ Importar</button><button class="btn sm" data-act="mt-vtt-x">Cancelar</button></div></div>`;
}
const vttBotao = () => '<label class="btn sm" title="Mapa exportado do Dungeondraft, DungeonFog e outros (.dd2vtt, .df2vtt, .uvtt)">📦 Importar mapa VTT<input type="file" data-vtt-file hidden></label>';
document.addEventListener('change', e=>{ const t = e.target; if (!t || !t.dataset) return;
  if (t.dataset.vttFile != null){ const f = t.files && t.files[0]; t.value = ''; if (f) vttLer(f); return; }
  if (t.dataset.vtt && S.mt && S.mt.vtt){ const k = {luzes:'usarLuzes', fundo:'usarFundo', paredes:'usarParedes', objetos:'usarObjetos'}[t.dataset.vtt]; if (k){ S.mt.vtt[k] = !!t.checked; render(); } return; }
  if (t.dataset.vttSel === 'abertos' && S.mt && S.mt.vtt){ S.mt.vtt.abertosComo = t.value === 'porta' ? 'porta' : 'janela'; render(); } });
/* painel da imagem em abas (pedido de 23/12): Imagem, Ajustar, Grade e Sugerir planta, uma de cada vez. As outras ficam na página,
   só escondidas (os botões continuam valendo). Alinhando a grade, fica na aba Grade. Textos longos ficam no "?" (ajudaHtml, mesa.html). */
const MT_IMG_ABAS = [['imagem', '🖼 Imagem'], ['ajustar', '✋ Ajustar'], ['grade', '📐 Grade'], ['sug', '✨ Sugerir planta']];
const ajuda = (t, r) => window.ajudaHtml ? window.ajudaHtml(t, r) : `<span class="muted small">${t}</span>`;
function mtImgHtml(d){
  const fundoTem = !!(d.mapa && d.mapa.fundo);
  if (!MT_IMG) return `<div class="row small mt-img" style="gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px"><label class="btn sm">🖼 Usar imagem de um mapa<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-mtimg-file hidden></label>${vttBotao()}
    ${fundoTem ? '<button class="btn sm" data-act="mt-fundo-tirar">Tirar imagem de fundo</button>' : ''}
    ${ajuda(`${fundoTem ? 'Esta masmorra tem imagem de fundo (aparece meio transparente enquanto você edita). ' : ''}Também dá para colar (Ctrl+V). A imagem fica só neste aparelho e some ao sair do editor, a não ser que você toque em 📌 Guardar como fundo.`, 'Sobre a imagem')}</div>`;
  const I = MT_IMG, inp = (k, rot, min, max, st, v) => `<label class="small row" style="gap:4px;align-items:center">${rot} <input type="${k==='alfa'?'range':'number'}" data-mtimg="${k}" min="${min}" max="${max}" step="${st}" value="${v}" style="width:${k==='alfa'?'90px':'64px'}"></label>`;
  const aba = S.mt.alin ? 'grade' : (S.mt.imgAba || 'imagem'), sec = (k, html) => `<div class="mt-aba${aba===k?'':' mt-oculta'}" data-aba="${k}">${html}</div>`;
  const abas = `<div class="row small mt-img-abas" role="tablist" aria-label="Imagem de referência" style="gap:6px;flex-wrap:wrap;align-items:center"><b>🖼 Imagem de referência</b>
    ${MT_IMG_ABAS.map(([k, n])=>`<button class="btn sm${aba===k?' pri':''}" role="tab" aria-selected="${aba===k}" data-act="mt-img-aba" data-a="${k}">${n}</button>`).join('')}</div>`;
  const imagem = `<div class="row small" style="gap:8px;flex-wrap:wrap;align-items:center">
    ${inp('alfa', 'Transparência', .1, 1, .05, I.alfa)}${inp('larg', 'Largura (quadrados)', 1, 400, .5, I.larg)}${inp('dx', 'Mover →', -200, 200, .5, I.dx)}${inp('dy', '↓', -200, 200, .5, I.dy)}
    <button class="btn sm" data-act="mt-img-caber" title="Mostra a imagem inteira dentro do mapa">⤢ Caber inteira</button><button class="btn sm" data-act="mt-img-tirar">Tirar imagem</button>${vttBotao()}
    ${I.fundo && fundoTem ? '<span class="badge gold" style="font-size:12px">📌 É o fundo da masmorra' + (d.mapa.fundo.pend ? ' · vai ao servidor ao salvar' : '') + '</span><button class="btn sm" data-act="mt-fundo-tirar">Não usar como fundo</button>' : `<button class="btn sm" data-act="mt-img-fundo" ${S.fundoBusy?'disabled':''} title="Guarda a imagem no servidor e mostra no mapa no lugar do desenho, só com a grade">${S.fundoBusy?'Enviando…':fundoTem?'📌 Trocar o fundo por esta':'📌 Guardar como fundo'}</button>`}
    ${ajuda(`${I.fundo && fundoTem ? 'A imagem vai ficar no mapa no lugar do desenho, só com a grade por cima (salve a masmorra). Os jogadores veem só o que o grupo já descobriu.' : 'Só neste aparelho: a imagem não é salva nem enviada e some ao sair do editor ou recarregar a página. Com 📌 Guardar como fundo ela vai para o servidor e fica no mapa.'} Ajuste a largura até os quadrados da imagem casarem com os da grade (ou use a aba 📐 Grade).`, 'Sobre a imagem')}</div>`;
  const mo = S.mt.imgModo, b = (k, tx, ti) => `<button class="btn sm${mo===k?' pri':''}" data-act="mt-img-modo" data-m="${k}" aria-pressed="${mo===k}" title="${ti}">${tx}</button>`;
  const ajustar = `<div class="row small mt-img-aj" style="gap:6px;flex-wrap:wrap;align-items:center">
    ${b('mover', '✋ Mover e zoom', 'Arraste a imagem no mapa; pinça ou rodinha do mouse para zoom')}${b('cortar', '✂ Cortar', 'Arraste um retângulo: só o que fica dentro dele sobra')}
    <button class="btn sm" data-act="mt-img-zoom" data-z="1.1" title="Aumentar a imagem" aria-label="Aumentar a imagem">🔍＋</button><button class="btn sm" data-act="mt-img-zoom" data-z="0.9090909" title="Diminuir a imagem" aria-label="Diminuir a imagem">🔍－</button>
    <button class="btn sm" data-act="mt-img-girar" data-g="-1" title="Girar 90° para a esquerda">↺ 90°</button><button class="btn sm" data-act="mt-img-girar" data-g="1" title="Girar 90° para a direita">↻ 90°</button>
    <label class="small row" style="gap:4px;align-items:center">Endireitar <input type="range" data-mtimg-fino min="-15" max="15" step="0.5" value="${+I.fino||0}" style="width:100px" aria-label="Endireitar a imagem, em graus"> <span class="mt-fino">${String(+I.fino||0).replace('.', ',')}°</span></label>
    ${mtImgMexida(I) ? '<button class="btn sm" data-act="mt-img-original" title="Volta a imagem como foi aberta: sem giro e sem corte">Desfazer ajustes</button>' : ''}
    ${mo==='mover' || mo==='cortar' ? `<span class="muted" style="flex-basis:100%">${mo==='mover' ? 'Arraste a imagem no mapa para mover. Zoom: pinça com dois dedos, rodinha do mouse ou 🔍.' : `Arraste um retângulo por cima da imagem: o que fica dentro dele sobra, o resto é cortado. O retângulo mostra quantos quadrados vão sobrar: o ideal é até ${MT_GRADE.max[0]-2} × ${MT_GRADE.max[1]-2} (verde)${d.mapa.alinhada || S.mt.alin ? '' : '. Com 📐 Alinhar grade antes, a conta é em quadrados da imagem'}.`} Toque de novo no botão, ou numa ferramenta, para voltar a desenhar.</span>` : ''}</div>`;
  const sug = `${I.prev || S.mt.alin ? '' : '<div><button class="btn sm pri" data-act="mt-img-sug">✨ Sugerir planta</button></div>'}${mtSugHtml(d)}`;
  return `<div class="mt-img" style="display:flex;flex-direction:column;gap:8px;margin-top:6px">${abas}${sec('imagem', imagem)}${sec('ajustar', ajustar)}${sec('grade', mtAlinHtml(d))}${sec('sug', sug)}</div>`;
}
/* a aba ✨ Sugerir planta: o resultado da última sugestão ou a prévia (amostras, dúvidas, paredes nas linhas, portas parecidas) */
function mtSugHtml(d){
  const I = MT_IMG;
  if (!I.prev) return S.mt.ultSug ? `<span class="small">✨ Planta sugerida: ${S.mt.ultSug.salas} ${S.mt.ultSug.salas===1?'sala':'salas'}${S.mt.ultSug.pedacos > S.mt.ultSug.salas + (S.mt.ultSug.recantos||0) ? ` (de ${S.mt.ultSug.pedacos} pedaços: os vizinhos com abertura larga viraram uma sala só)` : ''}${S.mt.ultSug.recantos ? `, ${S.mt.ultSug.recantos} ${S.mt.ultSug.recantos===1?'recanto':'recantos'} (chão pequeno, sem número)` : ''}${S.mt.ultSug.paredes && S.mt.ultSug.parVtt ? `, com as paredes, portas e janelas do arquivo VTT` : S.mt.ultSug.paredes ? `, ${S.mt.ultSug.paredes} ${S.mt.ultSug.paredes===1?'parede fina':'paredes finas'} nas linhas (a errada sai tocando nela com 📏 Parede fina; onde for porta, use 🚪 Porta na linha)` : ''}${S.mt.ultSug.portas ? `, ${S.mt.ultSug.portas} ${S.mt.ultSug.portas===1?'porta':'portas'} da busca por portas parecidas` : ''} e ${S.mt.ultSug.corr} quadrados de corredor.</span> ${ajuda('Corrija com 🧩 Juntar, 🔀 Separar e 🏠 Virar sala. Confira, ponha as portas, a entrada 🏁 e o chefe 👑. "Desfazer" volta ao que era.', 'Como corrigir a planta')}` : '';
  const S0 = mtImgPiso(d) || {n:0, t:128}, mo = S.mt.imgModo, b = (k, tx, ti) => `<button class="btn sm${mo===k?' pri':''}" data-act="mt-img-modo" data-m="${k}" aria-pressed="${mo===k}" title="${ti}">${tx}</button>`;
  const na = I.amos ? I.amos.chao.length : 0, np = I.amos ? I.amos.parede.length : 0;
  const amostras = `<div class="row small mt-amos" style="gap:6px;flex-wrap:wrap;align-items:center;flex-basis:100%"><b>Amostras:</b>${b('chao', '🟩 Chão (' + na + ')', 'Toque em pontos de chão da imagem')}${b('parede', '🧱 Parede (' + np + ')', 'Toque em pontos de parede ou de fora do mapa')}${na || np ? '<button class="btn sm" data-act="mt-amos-limpar">Limpar amostras</button>' : ''}
    ${!S0.amos && (na || np) ? `<span class="small" style="color:var(--orange)">Falta pelo menos 1 amostra de ${na ? 'parede' : 'chão'}.</span>` : ''}${mo==='chao' || mo==='parede' ? '<span class="small" style="flex-basis:100%;color:var(--gold2)">Toque na imagem para marcar; tocar de novo no mesmo quadrado tira a amostra.</span>' : ''}
    ${ajuda(S0.amos ? 'Comparando a cor e a textura de cada quadrado com as amostras. Onde a passagem estreita para 1 ou 2 quadrados vira corredor e separa as salas.' : 'Erra em piso texturizado, sombra ou mapa colorido? Toque em 🟩 Chão e marque 2 ou 3 pontos de chão, depois em 🧱 Parede e marque 1 ou 2 de parede.', 'Sobre as amostras')}</div>`;
  const pincel = `<div class="row small mt-pincel" style="gap:6px;flex-wrap:wrap;align-items:center;flex-basis:100%"><b>Dúvidas:</b> <span class="mt-duv-n">${S0.nd ? S0.nd + (S0.nd===1 ? ' quadrado' : ' quadrados') + ' em amarelo' : 'nenhuma'}</span>
    ${b('pchao', '🖌 Pincel: chão', 'Arraste sobre os quadrados que são chão')}${b('pparede', '🖌 Pincel: parede', 'Arraste sobre os quadrados que são parede')}${mtPintaN() ? `<button class="btn sm" data-act="mt-pinta-limpar">Limpar pincel (${mtPintaN()})</button>` : ''}
    ${mo==='pchao' || mo==='pparede' ? '<span class="small" style="flex-basis:100%;color:var(--gold2)">Arraste por cima dos quadrados para pintar.</span>' : ''}
    ${ajuda('Em amarelo, os quadrados em que o app ficou em dúvida entre chão e parede. Corrija com o pincel: os quadrados pintados ficam como você pintou e viram amostras, e o resto da sugestão se ajusta.', 'Sobre as dúvidas')}</div>`;
  const linhas = (()=>{ if (mtFinasVtt(d.mapa)){ const m = d.mapa, n = (k, um, varios) => `${k} ${k===1 ? um : varios}`;
      return `<span class="small mt-lin" style="flex-basis:100%">🧱 <b>Paredes do arquivo VTT:</b> ${n((m.paredes||[]).length, 'trecho de parede', 'trechos de parede')}, ${n((m.portasL||[]).length, 'porta', 'portas')} e ${n((m.janelas||[]).length, 'janela', 'janelas')}. Ficam na planta e separam as salas (a busca nas linhas fica desligada).</span>`; }
    if (!d.mapa.alinhada) return '<span class="muted mt-lin" style="flex-basis:100%">🧱 Com 📐 Alinhar grade antes, o app também procura paredes finas nas linhas entre os quadrados.</span>';
    const liga = I.linhas !== false, pouco = I.w / Math.max(1, +I.larg || d.mapa.w) < MT_LIN.kMin, LN = liga && !pouco ? mtImgLinhas(d, S0.P) : null;
    return `<div class="row small mt-lin" style="gap:6px;flex-wrap:wrap;align-items:center;flex-basis:100%"><b>🧱 Paredes nas linhas:</b><label class="small row" style="gap:4px;align-items:center"><input type="checkbox" data-mtimg-lin ${liga?'checked':''}> procurar</label>
      ${liga && !pouco ? `<span class="mt-lin-n">${mtLinTxt(LN)}</span><label class="small">menos <input type="range" data-mtimg="lsens" min="-1" max="1" step="0.05" value="${+I.lsens||0}" style="width:110px" aria-label="Achar menos ou mais paredes nas linhas"> mais</label>` : ''}
      ${pouco ? '<span class="muted small">A imagem tem poucos pixels por quadrado para achar paredes finas.</span>' : liga ? ajuda('Um traço contínuo entre dois quadrados de chão vira parede fina (em vermelho); as linhas da grade não contam. Porta desenhada na linha também vira parede: use 🚪 Portas parecidas abaixo ou, depois, 🚪 Porta na linha.', 'Sobre as paredes nas linhas') : '<span class="muted small">Desligado: a planta sai só pelos quadrados.</span>'}</div>`; })();
  const portas = (()=>{ if (!d.mapa.alinhada) return '';
    const R = mtImgPortas(d);
    return `<div class="row small mt-port" style="gap:6px;flex-wrap:wrap;align-items:center;flex-basis:100%"><b>🚪 Portas parecidas:</b>
      <button class="btn sm${mo==='porta'?' pri':''}" data-act="mt-img-modo" data-m="porta" aria-pressed="${mo==='porta'}" title="Toque numa porta da imagem: o app procura as parecidas">🚪 ${R ? 'Exemplo e confirmar' : 'Tocar numa porta'}</button>
      ${R ? `<span class="mt-port-n">${mtPortaTxt(R)}</span><label class="small">menos <input type="range" data-mtimg="portaSens" min="-1" max="1" step="0.05" value="${+MT_IMG.portaSens||0}" style="width:100px" aria-label="Achar portas menos ou mais parecidas com o exemplo"> mais</label>${R.ach.length ? '<button class="btn sm" data-act="mt-porta-todas">✔ Confirmar todas</button><button class="btn sm" data-act="mt-porta-nenhuma">✖ Nenhuma</button>' : ''}` : ''}
      ${ajuda(R ? 'Em laranja as achadas, em verde as confirmadas (o exemplo tem borda branca). Toque numa achada para confirmar ou desfazer; só as verdes entram na planta. Tocar no exemplo tira a busca; noutra porta, ela vira o exemplo.' : 'Toque em 🚪 e depois numa porta desenhada na linha entre dois quadrados: o app procura as portas parecidas, em pé e deitadas, para você confirmar.', 'Sobre as portas parecidas')}</div>`; })();
  return `<div class="row small mt-sug" style="gap:8px;flex-wrap:wrap;align-items:center;flex-basis:100%"><b>✨ Prévia:</b> <span>${mtPisoTxt(S0)}</span>
    ${S0.amos ? `<label class="small">mais chão <input type="range" data-mtimg="vies" min="-1" max="1" step="0.05" value="${+I.vies||0}" style="width:110px" aria-label="Pesar mais o chão ou a parede"> mais parede</label>`
      : `<label class="small">mais chão <input type="range" data-mtimg="limiar" min="0" max="255" step="1" value="${Math.round(S0.t)}" style="width:110px" aria-label="Limite entre chão e parede"> mais parede</label>
    <label class="small row" style="gap:4px;align-items:center">O chão é <select class="btn sm" data-mtimg-sel="claro" aria-label="O chão é claro ou escuro"><option value="1"${I.claro!==false?' selected':''}>claro</option><option value="0"${I.claro===false?' selected':''}>escuro</option></select></label>`}
    <button class="btn sm pri" data-act="mt-img-usar">✔ Usar esta planta</button><button class="btn sm" data-act="mt-img-sug-x">Cancelar</button>
    ${ajuda(`Usar troca a planta que está no editor (Desfazer volta). ${S0.amos ? 'Cada área de chão vira uma sala, mesmo irregular; as passagens estreitas viram corredor.' : 'Áreas de chão de 3×3 ou mais viram salas; o resto vira corredor.'}${d.mapa.alinhada ? '' : ' Dica: 📐 Alinhar grade antes deixa cada quadrado no lugar certo.'}`, 'Sobre a prévia')}
    ${amostras}${pincel}${linhas}${portas}</div>`;
}
document.addEventListener('change', e=>{ const t = e.target; if (!t || !t.matches || !t.matches('[data-mtimg-file]')) return; const f = t.files && t.files[0]; t.value = ''; if (f) mtImgCarregar(f); });
document.addEventListener('input', e=>{ const t = e.target; if (!t || !t.dataset || !t.dataset.mtimg || !MT_IMG) return; const v = parseFloat(String(t.value).replace(',', '.')); if (!isFinite(v)) return;
  MT_IMG[t.dataset.mtimg] = v; if (!['limiar', 'alfa', 'vies', 'lsens', 'portaSens'].includes(t.dataset.mtimg)){ delete MT_IMG.auto; if (S.cur) fundoSync(S.cur); }
  if (S.cur) drawMap(S.cur); const n = document.querySelector('.mt-sug span'); if (n && MT_IMG.prev && S.cur){ const S0 = mtImgPiso(S.cur); if (S0) n.textContent = mtPisoTxt(S0);
    const ln = document.querySelector('.mt-lin-n'); if (ln && S0) ln.textContent = mtLinTxt(mtImgLinhas(S.cur, S0.P));
    const du = document.querySelector('.mt-duv-n'); if (du && S0) du.textContent = S0.nd ? S0.nd + (S0.nd===1 ? ' quadrado' : ' quadrados') + ' em amarelo' : 'nenhuma';
    const pn = document.querySelector('.mt-port-n'), R = pn && mtImgPortas(S.cur); if (R) pn.textContent = mtPortaTxt(R); } });
const mtPisoTxt = S0 => `${S0.n} quadrados de chão (em verde)${S0.nd ? ` · ${S0.nd} em dúvida (amarelo)` : ''}`;
const mtPortaTxt = R => { const v = new Set(R.ach.map(e=>e.k)), ok = [...R.ok].filter(k=>v.has(k)).length; return `${R.ach.length} ${R.ach.length===1?'parecida':'parecidas'} · ${ok + 1} ${ok ? 'confirmadas' : 'confirmada'} (com o exemplo)`; };
document.addEventListener('change', e=>{ const t = e.target; if (!t || !t.dataset || t.dataset.mtimgLin == null || !MT_IMG) return; MT_IMG.linhas = !!t.checked; if (S.cur) drawMap(S.cur); render(); });
document.addEventListener('input', e=>{ const t = e.target; if (!t || !t.dataset || !S.mt) return;
  if (t.dataset.mtimgFino == null || !MT_IMG || !S.cur) return; const v = Math.max(-15, Math.min(15, parseFloat(t.value) || 0));
  mtImgMudar(S.cur, I=>{ I.fino = v; }); const sp = t.parentElement && t.parentElement.querySelector('.mt-fino'); if (sp) sp.textContent = String(v).replace('.', ',') + '°'; drawMap(S.cur); });
document.addEventListener('change', e=>{ const t = e.target; if (t && t.dataset && t.dataset.mtimgFino != null && MT_IMG && S.cur){ fundoSync(S.cur); render(); } });
document.addEventListener('change', e=>{ const t = e.target; if (!t || !t.dataset || t.dataset.mtimgSel !== 'claro' || !MT_IMG) return; MT_IMG.claro = t.value === '1'; if (S.cur) drawMap(S.cur); render(); });
document.addEventListener('paste', e=>{ if (!S.mt || !S.cur || S.tab!=='gerar') return; const it = [...((e.clipboardData && e.clipboardData.items) || [])].find(x=>/^image\//.test(x.type)); if (!it) return;
  const f = it.getAsFile(); if (f){ e.preventDefault(); mtImgCarregar(f); } });
/* ferramentas em grupos (pedido de 23/12) */
const MT_GRUPOS = [['Desenhar', ['sala', 'corredor', 'apagar']], ['Portas e paredes', ['porta', 'janela', 'portaL', 'parede']], ['Água e pontes', ['vao', 'ponte']], ['Marcar', ['entrada', 'chefe']], ['Salas da imagem', ['juntar', 'separar', 'virar']]];
/* opções do Vão (rio, abismo com a altura, lava) e da Ponte (material) */
function mtVaoHtml(d){
  const F = S.mt.ferr, P = PT(); if (!P || (F!=='vao' && F!=='ponte')) return '';
  const bt = (k, v, on, nm) => `<button class="btn sm${on?' pri':''}" data-act="mt-vao-op" data-k="${k}" data-v="${v}" aria-pressed="${on}">${nm}</button>`;
  if (F==='ponte') return `<div class="row small" style="gap:6px;margin-top:6px;align-items:center;flex-wrap:wrap"><span>Ponte de</span>${Object.entries(P.MATS).map(([k, n])=>bt('ponteM', k, (S.mt.ponteM||'madeira')===k, n)).join('')}</div>`;
  const t = S.mt.vaoT||'r';
  return `<div class="row small" style="gap:6px;margin-top:6px;align-items:center;flex-wrap:wrap"><span>Pintar</span>${Object.entries(P.TIPOS).map(([k, n])=>bt('vaoT', k, t===k, n)).join('')}
    ${t==='a' ? `<label class="row" style="gap:4px;align-items:center">Altura da queda <input type="number" id="mt-vao-alt" data-act-change="mt-vao-alt" min="3" max="300" step="3" value="${S.mt.vaoA||9}" style="width:76px"> m (${P.dados(S.mt.vaoA||9)}d6)</label>` : ''}<span class="muted">Para tirar, use 🧽 Apagar em cima do vão.</span></div>`;
}
function mtBarra(d){
  const F = S.mt.ferr, m = d.mapa, idx = rid => m.rooms.findIndex(r=>r.rid===rid);
  const e = idx(S.mt.ent), c = idx(S.mt.chefe);
  const bt = k => { const [ic, nm] = MT_FERR[k]; return `<button class="btn sm${F===k?' pri':''}" data-act="mt-ferr" data-f="${k}" aria-pressed="${F===k}">${ic} ${nm}</button>`; };
  const grupos = MT_GRUPOS.map(([nome, ks])=>{ const v = ks.filter(k=>MT_FERR[k] && (!MT_FERR_IMG.has(k) || mtDaImagem(d)));
    return v.length ? `<span class="mt-grupo" role="group" aria-label="${nome}"><span class="mt-grupo-n">${nome}</span>${v.map(bt).join('')}</span>` : ''; }).join('');
  return `<section class="panel mt-barra" aria-label="Montar a planta"><div class="row mt-ferrs" style="gap:8px;flex-wrap:wrap;align-items:center">
    <b style="color:var(--gold2)">✏️ Montando a planta</b>${grupos}
    <span class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm" data-act="mt-desfazer" ${S.mt.hist.length?'':'disabled'}>↶ Desfazer</button>
    <button class="btn sm pri" data-act="mt-pronto">✅ Pronto: preencher as salas</button></span></div>
    <p class="small" style="margin:6px 0 0"><b>${MT_FERR[F][0]} ${h(MT_FERR[F][1])}:</b> <span class="muted">${h(MT_FERR[F][2])}</span> <span class="badge">${m.rooms.length} ${m.rooms.length===1?'sala':'salas'} · entrada: ${e>=0?'sala '+(e+1):'—'} · chefe: ${c>=0?'sala '+(c+1):'—'}</span></p>
    ${mtVaoHtml(d)}
    ${S.mt.previa ? mtPreviaHtml() : S.mt.vtt ? vttHtml(d) : mtImgHtml(d)}
    ${S.mt.msg ? `<p class="small" style="margin:6px 0 0;color:var(--orange)" role="alert">${h(S.mt.msg)}</p>` : ''}</section>`;
}
function mtLado(d){
  return `<div class="panel"><h3>Como funciona</h3><ol class="small" style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px">
    <li>Desenhe as salas e ligue com corredores. Tem o mapa de uma aventura? Use <b>🖼 Usar imagem de um mapa</b>: corte, gire e ajuste a imagem e desenhe por cima dela, ou toque em <b>✨ Sugerir planta</b>. Com <b>📌 Guardar como fundo</b> a imagem fica no mapa.</li><li>Ponha portas onde quiser (comum, trancada, emperrada ou secreta). Uma sala que só se alcança por porta secreta vira sala secreta.</li>
    <li>Quer um rio ou um abismo? Pinte com <b>🌊 Vão</b> e ligue as margens com <b>🌉 Ponte</b>. Entre duas torres, pinte um abismo com a altura da queda.</li>
    <li>Marque a entrada 🏁 e o chefe 👑.</li><li>Em <b>Pronto</b>, o QG numera as salas a partir da entrada e sorteia o que tem em cada uma (combates, armadilhas, tesouros...) pelo tema e pelo nível. Depois dá para trocar o tipo de qualquer sala no painel dela, como nas masmorras geradas.</li>
    <li>Para mexer na planta depois, use "✏️ Editar planta": as salas que já têm conteúdo continuam iguais.</li></ol></div>`;
}
/* ---- arrastar e tocar no mapa (antes dos tokens) ---- */
let mtArr = null, mtParArr = null;
function mtCelula(e){ const cv = document.getElementById('mapa'), d = S.cur; if (!cv || !d) return null; const rc = cv.getBoundingClientRect(), c = rc.width/d.mapa.w;
  return [Math.floor((e.clientX-rc.left)/c), Math.floor((e.clientY-rc.top)/c), c, rc]; }
function mtCaixa(a, b, c){
  let el = document.querySelector('.mt-sel'); const wrap = document.getElementById('mapa') && document.getElementById('mapa').parentElement; if (!wrap) return;
  if (!a){ if (el) el.remove(); return; }
  if (!el){ el = document.createElement('div'); el.className = 'mt-sel'; wrap.appendChild(el); }
  const cv = document.getElementById('mapa'), ox = cv.offsetLeft, oy = cv.offsetTop;
  el.style.left = (ox+Math.min(a[0],b[0])*c)+'px'; el.style.top = (oy+Math.min(a[1],b[1])*c)+'px';
  el.style.width = ((Math.abs(a[0]-b[0])+1)*c)+'px'; el.style.height = ((Math.abs(a[1]-b[1])+1)*c)+'px';
}
/* retângulo do corte (sem encaixar nos quadrados) */
function mtCaixaF(a, b, c, rot){
  let el = document.querySelector('.mt-sel'); const cv = document.getElementById('mapa'), wrap = cv && cv.parentElement; if (!wrap) return;
  if (!a){ if (el) el.remove(); return; }
  if (!el){ el = document.createElement('div'); el.className = 'mt-sel'; wrap.appendChild(el); }
  el.style.left = (cv.offsetLeft+Math.min(a[0],b[0])*c)+'px'; el.style.top = (cv.offsetTop+Math.min(a[1],b[1])*c)+'px';
  el.style.width = (Math.abs(a[0]-b[0])*c)+'px'; el.style.height = (Math.abs(a[1]-b[1])*c)+'px';
  /* etiqueta do corte: quantos quadrados sobram, verde se cabe na grade, vermelho se passa */
  let et = el.querySelector('.mt-sel-rot');
  if (!rot){ if (et) et.remove(); el.style.borderColor = ''; return; }
  if (!et){ et = document.createElement('span'); et.className = 'mt-sel-rot'; et.style.cssText = 'position:absolute;left:0;top:-22px;white-space:nowrap;font:600 12px/1.4 system-ui,sans-serif;padding:1px 6px;border-radius:4px;color:#fff'; el.appendChild(et); }
  et.textContent = rot.txt; et.style.background = rot.ok ? '#2f7d3a' : '#b03a2e'; el.style.borderColor = rot.ok ? '#4fbf5d' : '#e0533f';
}
/* tamanho que sobra do corte, em quadrados do mapa (com a grade alinhada, quadrados da imagem), e se cabe na grade */
function mtCorteRot(a, b){
  const I = MT_IMG; if (!I) return null; const alt = I.larg*I.h/I.w;
  const x0 = Math.max(Math.min(a[0],b[0]), I.dx), x1 = Math.min(Math.max(a[0],b[0]), I.dx + I.larg), y0 = Math.max(Math.min(a[1],b[1]), I.dy), y1 = Math.min(Math.max(a[1],b[1]), I.dy + alt);
  const nx = Math.max(0, Math.round(x1 - x0)), ny = Math.max(0, Math.round(y1 - y0)), mx = MT_GRADE.max[0]-2, my = MT_GRADE.max[1]-2, ok = nx <= mx && ny <= my;
  return {txt:`${nx} × ${ny} quadrados${ok ? ' · cabe' : ` · passa de ${mx} × ${my}`}`, ok, nx, ny};
}
function mtPosF(e){ const cv = document.getElementById('mapa'), d = S.cur; if (!cv || !d) return null; const rc = cv.getBoundingClientRect(), c = rc.width/d.mapa.w; return [(e.clientX-rc.left)/c, (e.clientY-rc.top)/c, c]; }
let mtImgArr = null, mtImgRaf = 0, mtRoda = 0;
const mtImgRedesenhar = () => { if (mtImgRaf) return; mtImgRaf = requestAnimationFrame(()=>{ mtImgRaf = 0; if (S.cur) drawMap(S.cur); }); };
function mtImgBase(){ const I = MT_IMG; mtImgArr.base = {larg:I.larg, dx:I.dx, dy:I.dy, p:Object.values(mtImgArr.ptrs).map(p=>p.slice())}; }
function mtImgDown(e){
  const p = mtPosF(e); if (!p || !MT_IMG) return;
  if (!mtImgArr) mtImgArr = {modo:S.mt.imgModo, ptrs:{}, ini:p};
  mtImgArr.ptrs[e.pointerId] = p; mtImgBase();
  if (mtImgArr.modo==='cortar') mtCaixaF(mtImgArr.ini, p, p[2], mtCorteRot(mtImgArr.ini, p));
  if ((mtImgArr.modo==='pchao' || mtImgArr.modo==='pparede') && S.cur){ mtPincel(S.cur, p, p); mtImgArr.ult = p; mtImgRedesenhar(); }
  try { e.target.setPointerCapture(e.pointerId); } catch {}
}
function mtImgMove(e){
  const A = mtImgArr, p = mtPosF(e), I = MT_IMG; if (!p || !I || !A.ptrs[e.pointerId]) return; A.ptrs[e.pointerId] = p;
  if (A.modo==='chao' || A.modo==='parede' || A.modo==='porta') return;
  if (A.modo==='pchao' || A.modo==='pparede'){ if (S.cur){ mtPincel(S.cur, p, A.ult || p); A.ult = p; mtImgRedesenhar(); } return; }
  if (A.modo==='cortar' || A.modo==='marcar'){ A.fim = p; mtCaixaF(A.ini, p, p[2], A.modo==='cortar' ? mtCorteRot(A.ini, p) : null); return; }
  const B = A.base, P = Object.values(A.ptrs);
  if (P.length===1 || B.p.length<2){ I.dx = mtR2(B.dx + P[0][0]-B.p[0][0]); I.dy = mtR2(B.dy + P[0][1]-B.p[0][1]); }
  else { const mid = (a,b) => [(a[0]+b[0])/2, (a[1]+b[1])/2], dist = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
    const m0 = mid(B.p[0], B.p[1]), m1 = mid(P[0], P[1]), d0 = dist(B.p[0], B.p[1]), z = d0 > .3 ? dist(P[0], P[1])/d0 : 1;
    const u = (m0[0]-B.dx)/B.larg, v = (m0[1]-B.dy)/B.larg; I.larg = mtR2(Math.max(1, Math.min(400, B.larg*z))); I.dx = mtR2(m1[0]-u*I.larg); I.dy = mtR2(m1[1]-v*I.larg); }
  delete I.auto; mtImgRedesenhar();
}
function mtImgUp(e){
  const A = mtImgArr; delete A.ptrs[e.pointerId];
  if (Object.keys(A.ptrs).length){ mtImgBase(); return; }
  mtImgArr = null; mtCaixaF(null); const d = S.cur; if (!d || !S.mt) return;
  if (A.modo==='chao' || A.modo==='parede'){ mtAmosTocar(d, A.ini); }
  else if (A.modo==='porta'){ mtPortaTocar(d, A.ini); }
  else if (A.modo==='pchao' || A.modo==='pparede'){ S.mt.msg = ''; }
  else if (A.modo==='cortar'){ if (A.fim){ const msg = mtImgCortar(d, A.ini, A.fim); S.mt.msg = msg; if (!msg){ S.mt.imgModo = null; fundoSync(d); } } }
  else if (A.modo==='marcar'){ if (A.fim && S.mt.alin && MT_IMG){ const len = Math.max(Math.abs(A.fim[0]-A.ini[0]), Math.abs(A.fim[1]-A.ini[1]));
    if (len < .5) S.mt.msg = 'Arraste ao longo de vários quadrados da imagem, de uma linha da grade até outra.'; else { S.mt.alin.marca = len * MT_IMG.w / MT_IMG.larg; S.mt.imgModo = null; S.mt.msg = ''; } } }
  else { fundoSync(d); S.mt.msg = ''; }
  render();
}
document.addEventListener('wheel', e=>{
  if (!S.mt || S.mt.imgModo!=='mover' || !MT_IMG || !S.cur || !e.target || e.target.id!=='mapa') return;
  e.preventDefault(); mtImgZoom(S.cur, e.deltaY<0 ? 1.1 : 1/1.1, mtPosF(e)); mtImgRedesenhar();
  clearTimeout(mtRoda); mtRoda = setTimeout(()=>{ mtRoda = 0; if (S.mt && !mtImgArr){ fundoSync(S.cur); render(); } }, 400);
}, {passive:false, capture:true});
let mtRaf = 0;
const mtRedesenhar = () => { if (mtRaf) return; mtRaf = requestAnimationFrame(()=>{ mtRaf = 0; MAPA_CACHE = null; if (S.cur) drawMap(S.cur); }); };
function mtToque(d, cel){
  const F = S.mt.ferr, m = d.mapa, k = mtSalaEm(m, cel[0], cel[1]);
  if (F==='porta'){ mtFoto(d); const msg = mtPorta(d, cel[0], cel[1]); S.mt.msg = msg; if (msg) S.mt.hist.pop(); }
  else if (F==='entrada' || F==='chefe'){ if (k<0){ S.mt.msg = 'Toque dentro de uma sala.'; } else { mtFoto(d); S.mt[F==='entrada'?'ent':'chefe'] = m.rooms[k].rid; if (S.mt.ent===S.mt.chefe) S.mt[F==='entrada'?'chefe':'ent'] = null; S.mt.msg = ''; mtMarcar(d); } }
  else if (F==='apagar' && k>=0){ mtFoto(d); mtApagarSala(d, k); S.mt.msg = ''; }
  else if (F==='juntar' || F==='separar') S.mt.msg = mtJuntarToque(d, k);
  else if (F==='virar') S.mt.msg = mtVirarSala(d, cel[0], cel[1]);
  S.dirty = true; MAPA_CACHE = null; render();
}
document.addEventListener('pointerdown', e=>{
  if (!S.mt || !S.cur || !e.target || e.target.id!=='mapa' || e.button>0) return;
  e.stopPropagation(); e.preventDefault();
  if (S.mt.imgModo && MT_IMG){ mtImgDown(e); return; }
  const cel = mtCelula(e); if (!cel) return; const d = S.cur, F = S.mt.ferr;
  if (F==='parede' || F==='portaL' || F==='janela'){ const p = mtPosF(e); if (!p) return;
    if (F==='portaL' || F==='janela'){ mtFoto(d); const msg = F==='janela' ? mtJanela(d, p[0], p[1]) : mtPortaL(d, p[0], p[1]); S.mt.msg = msg; if (msg) S.mt.hist.pop(); else S.dirty = true; MAPA_CACHE = null; render(); return; }
    const a = mtCanto(d.mapa, p[0], p[1]); mtParArr = {a, b:a, f:p}; mtImgRedesenhar();
    try { e.target.setPointerCapture(e.pointerId); } catch {} return; }
  /* vão: pinta arrastando; 🧽 Apagar começando em cima de um vão só apaga vãos (a sala fica) */
  const apVao = F==='apagar' && vaoTem(d.mapa, cel[1]*d.mapa.w+cel[0]);
  if (F==='vao' || apVao){ mtFoto(d); mtArr = {ini:cel, fim:cel, vao:apVao ? '' : mtVaoV()}; mtArr.mudou = mtVao(d, cel[0], cel[1], mtArr.vao); mtRedesenhar(); try { e.target.setPointerCapture(e.pointerId); } catch {} return; }
  if (F==='sala' || F==='ponte' || F==='corredor' || (F==='apagar' && mtSalaEm(d.mapa, cel[0], cel[1])<0)){
    mtFoto(d); mtArr = {ini:cel, fim:cel, mudou:false};
    if (F!=='sala' && F!=='ponte'){ mtArr.mudou = mtPintar(d, cel[0], cel[1], F==='corredor' ? '2' : '0'); mtRedesenhar(); } else mtCaixa(cel, cel, cel[2]);
    try { e.target.setPointerCapture(e.pointerId); } catch {}
  } else mtToque(d, cel);
}, true);
document.addEventListener('pointermove', e=>{
  if (mtImgArr && S.mt && S.cur){ e.preventDefault(); mtImgMove(e); return; }
  if (mtParArr && S.mt && S.cur){ e.preventDefault(); const p = mtPosF(e); if (!p) return; const b = mtCanto(S.cur.mapa, p[0], p[1]); if (b[0]!==mtParArr.b[0] || b[1]!==mtParArr.b[1]){ mtParArr.b = b; mtImgRedesenhar(); } return; }
  if (!mtArr || !S.mt || !S.cur) return; e.preventDefault();
  const cel = mtCelula(e); if (!cel) return; const d = S.cur, F = S.mt.ferr;
  if (F==='sala' || F==='ponte'){ mtArr.fim = cel; mtCaixa(mtArr.ini, cel, cel[2]); return; }
  /* corredor/apagar: pinta também os quadrados no meio (movimento rápido pula quadrados) */
  const [x0,y0] = mtArr.fim, n = Math.max(Math.abs(cel[0]-x0), Math.abs(cel[1]-y0));
  for (let s=1; s<=n; s++){ const i = Math.round(x0+(cel[0]-x0)*s/n), j = Math.round(y0+(cel[1]-y0)*s/n);
    if (mtArr.vao!=null){ if (mtVao(d, i, j, mtArr.vao)) mtArr.mudou = true; continue; }
    if (mtPintar(d, i, j, F==='corredor' ? '2' : '0')) mtArr.mudou = true;
    /* em diagonal, o corredor ganha o quadrado do canto para não ficar só encostando pela ponta */
    if (F==='corredor' && s>1){ const pi = Math.round(x0+(cel[0]-x0)*(s-1)/n), pj = Math.round(y0+(cel[1]-y0)*(s-1)/n); if (pi!==i && pj!==j) mtPintar(d, i, pj, '2'); } }
  mtArr.fim = cel; if (mtArr.mudou) mtRedesenhar();
}, true);
function mtSoltar(e){
  if (mtImgArr){ mtImgUp(e); return; }
  if (mtParArr){ const A = mtParArr; mtParArr = null; const d = S.cur; if (!d || !S.mt) return;
    mtFoto(d); const msg = mtParede(d, A.a, A.b, A.f); S.mt.msg = msg; if (msg) S.mt.hist.pop(); else S.dirty = true; MAPA_CACHE = null; render(); return; }
  if (!mtArr || !S.mt || !S.cur) return; const d = S.cur, F = S.mt.ferr, a = mtArr; mtArr = null; mtCaixa(null);
  if (F==='sala'){ const msg = mtSala(d, a.ini, a.fim); S.mt.msg = msg; if (msg) S.mt.hist.pop(); else S.dirty = true; }
  else if (F==='ponte'){ const msg = PT() ? PT().por(d.mapa, a.ini, a.fim, S.mt.ponteM) : 'As pontes não carregaram. Recarregue a página.'; S.mt.msg = msg; if (msg) S.mt.hist.pop(); else S.dirty = true; }
  else { S.mt.msg = ''; if (!a.mudou) S.mt.hist.pop(); else S.dirty = true; }
  MAPA_CACHE = null; render();
}
document.addEventListener('pointerup', mtSoltar, true);
document.addEventListener('pointercancel', mtSoltar, true);
/* o clique que vem depois do toque não pode selecionar sala nem token */
document.addEventListener('click', e=>{ if (S.mt && e.target && e.target.id==='mapa'){ e.stopPropagation(); e.preventDefault(); } }, true);

/* ================= estado ================= */
const S = {
  mode:'local', isOwner:true, viewAs:'mestre', tab:'gerar', myId:null,
  params:{tema:'cripta', tamanho:'media', nivel:3, jogadores:4, ritmo:'padrao', itens:'normal', andares:1, semente:'', nome:''}, andarDe:{},
  cur:null, sel:null, objEdit:null, tst:{}, salvasF:(()=>{ try { return localStorage.getItem('mesa-salvas-f')||''; } catch { return ''; } })(), mini:(()=>{ try { return localStorage.getItem('mesa-mini')||'sala'; } catch { return 'sala'; } })(), miniM:'sala', miniFicha:'', dirty:false, genArm:false, zoom:false, foco:0, focoCentrar:false,
  lista:{}, publicas:{}, openPub:null, notice:'', saving:false, delArm:null, loaded:false,
  monTxt:{}, pop:null, popEdit:false, popRasc:{}, popResetArm:false, imgs:{}, assets:null, dbMode:false, imgZoom:false, imgBusy:false, imgMsg:'', imgDelArm:false,
  mestres:[], pessoas:[], nomes:{}, busca:'', achados:[], userApi:null
};
/* toda vez que algo marca S.dirty = true, S.mexeu sobe: o salvar() só tira o "não salvo" se nada mudou durante a gravação */
{ let dv = !!S.dirty; Object.defineProperty(S, 'dirty', {get:()=>dv, set:v=>{ if (v) S.mexeu = (S.mexeu||0) + 1; dv = !!v; }, enumerable:true, configurable:true}); }
/* mestre = dono do app ou alguém que o dono pôs na lista (config/mestres) */
/* papel e nomes vêm da Mesa (lista única de mestres, "Ver como") */
const podeMestrar = () => M.podeMestrar();
const isMestre = () => M.isMestre();
let store = null;

/* cópia para os jogadores: sem anotações do mestre e sem armadilhas nem perigos (de sala ou de corredor). Sala do tipo Armadilha aparece como Vazia. */
/* Salas não reveladas vão vazias; monstros e tesouro só se o mestre mostrou (verEnc/verTes); o tipo da sala só aparece na Entrada; textos de Mistério e Pista ficam só com o mestre;
   sem monstros errantes nem ficha do chefe. */
function playerCopy(d){
  const c = paraSalvar(d), fog = c.nevoa===true, luzObj = !!(c.luz && c.luz.on);
  (c.andares||[c]).forEach(a=>{
    const ctxSalas = a.salas.slice();
    /* armadilhas de corredor encontradas: só nome, gatilho, quadrados e se foi desarmada */
    a.armAchCorr = (a.armCorr||[]).map((x, n)=>x && x.achada ? {nome:x.nome, gatilho:x.gatilho, desarmada:!!x.desarmada, cel:armCel({mapa:a.mapa, salas:ctxSalas, armCorr:a.armCorr}, 'c'+n)} : null).filter(Boolean);
    /* perigos encontrados (28/12): nome, aparência, quadrados e se já foi resolvido; o efeito fica com o mestre */
    const ctxPer = {mapa:a.mapa, salas:ctxSalas, armCorr:a.armCorr, perCorr:a.perCorr}, perPub = (p, k) => ({nome:p.nome, desc:p.desc||'', resolvido:!!p.desarmada, cel:armCel(ctxPer, k)});
    a.perAchCorr = (a.perCorr||[]).map((x, n)=>x && x.achada ? perPub(x, 'q'+n) : null).filter(Boolean);
    a.salas = a.salas.map((s,i)=>{
      const sec = (a.mapa.secretas||[]).some(x=>x.sala===i);
      /* sala ainda não revelada: vai vazia. Com a iluminação ligada, os objetos vão junto (o escuro esconde o que o grupo não viu) */
      if ((fog || sec) && s.revelada!==true) return {tipo:'', nome:'', desc:'', sentido:'', revelada:false, ...(luzObj && !sec && Array.isArray(s.obj) ? {obj:s.obj} : {})};
      if (s.armadilha && s.armadilha.achada) s.armAchada = {nome:s.armadilha.nome, gatilho:s.armadilha.gatilho, desarmada:!!s.armadilha.desarmada, cel:armCel({mapa:a.mapa, salas:ctxSalas, armCorr:a.armCorr}, 'a'+i)};
      if (s.perigo && s.perigo.achada) s.perAchado = perPub(s.perigo, 'p'+i);
      delete s.notas; delete s.armadilha; delete s.perigo; delete s.misterio; delete s.pista;
      if (s.tipo==='descida' || s.tipo==='subida') s.escada = s.tipo; /* a escada continua desenhada e com os botões de andar */
      if (s.tipo!=='entrada') s.tipo=''; /* o tipo da sala só aparece na Entrada */
      if (!s.verEnc) delete s.encontro; else if (s.encontro){ delete s.encontro.comport; s.encontro.grupos.forEach(g=>delete g.tracos); }
      if (!s.verTes) delete s.tesouro;
      return s; });
    delete a.armCorr; delete a.perCorr; });
  delete c.armCorr; delete c.perCorr; delete c.errantes; delete c.chefe; delete c.aventura; delete c.pedido; return c;
}

function makeLocalStore(){
  let mem = {masmorras:{}, publicas:{}};
  try { const raw = localStorage.getItem('gerador-masmorras-demo'); if (raw) mem = JSON.parse(raw); } catch {}
  const persist = () => { try { localStorage.setItem('gerador-masmorras-demo', JSON.stringify(mem)); } catch {} };
  const L=[], P=[], M=[], IM=[];
  return {
    onLista(cb){ L.push(cb); setTimeout(()=>cb(clone(mem.masmorras))); },
    onPublicas(cb){ P.push(cb); setTimeout(()=>cb(clone(mem.publicas))); },
    async save(d){ mem.masmorras[d.id]=clone(d); if (d.publicada) mem.publicas[d.id]=playerCopy(d); else delete mem.publicas[d.id]; persist(); L.forEach(f=>f(clone(mem.masmorras))); P.forEach(f=>f(clone(mem.publicas))); },
    async remove(id){ delete mem.masmorras[id]; delete mem.publicas[id]; persist(); L.forEach(f=>f(clone(mem.masmorras))); P.forEach(f=>f(clone(mem.publicas))); },
    onMestres(cb){ setTimeout(()=>cb([])); },
    async saveMestres(){}, registrar(){ return Promise.resolve(); }, onPessoas(){},
    onMonstros(cb){ M.push(cb); setTimeout(()=>cb(clone(mem.monstros||{}))); },
    async saveMonstro(slug, dados){ mem.monstros = mem.monstros||{}; mem.monstros[slug] = clone(dados); persist(); M.forEach(f=>f(clone(mem.monstros))); },
    async delMonstro(slug){ if (mem.monstros) delete mem.monstros[slug]; persist(); M.forEach(f=>f(clone(mem.monstros||{}))); },
    onImagens(cb){ IM.push(cb); setTimeout(()=>cb(clone(mem.imagens||{}))); },
    async saveImagem(slug, d){ mem.imagens = mem.imagens||{}; mem.imagens[slug] = clone(d); persist(); IM.forEach(f=>f(clone(mem.imagens))); },
    async delImagem(slug){ if (mem.imagens) delete mem.imagens[slug]; persist(); IM.forEach(f=>f(clone(mem.imagens||{}))); }
  };
}
function makeDbStore(db){
  const chain = {};
  const q = (k,fn) => (chain[k] = (chain[k]||Promise.resolve()).catch(()=>{}).then(fn));
  /* só a última versão: enquanto uma gravação espera na fila, a nova toma o lugar dela (a velha nem vai ao banco).
     Sem isso, arrastar ou mexer rápido enfileirava cada passo e a posição final chegava aos outros só depois de todos. */
  const ult = {};
  const qUlt = (k, fn) => new Promise((res, rej) => { const w = ult[k]; if (w){ w.fn = fn; w.esp.push([res, rej]); return; }
    ult[k] = {fn, esp:[[res, rej]]};
    q(k, async () => { const x = ult[k]; delete ult[k]; try { await x.fn(); x.esp.forEach(([r]) => r()); } catch (e){ x.esp.forEach(([, j]) => j(e)); } }); });
  const toMap = s => { const m={}; s.docs.forEach(x=>{ if (x.exists) m[x.id] = {...clone(x.data()), id:x.id}; }); return m; };
  return {
    onLista(cb, err){ return db.collection('masmorras').onSnapshot(s=>cb(toMap(s)), err); },
    onPublicas(cb, err){ return db.collection('publicas').onSnapshot(s=>cb(toMap(s)), err); },
    /* a cópia do mestre e a dos jogadores vão juntas (antes a dos jogadores esperava a do mestre terminar) */
    save(d){ const {id, ...rest} = clone(d), pub = d.publicada ? playerCopy(d) : null; if (pub) delete pub.id;
      if (globalThis.VIA) VIA.avisar('publicas/'+id, pub ? 'set' : 'delete', pub); /* sai na hora, mesmo com a gravação anterior esperando */
      return qUlt(id, ()=>Promise.all([db.doc('masmorras/'+id).set(rest), pub ? db.doc('publicas/'+id).set(pub) : db.doc('publicas/'+id).delete().catch(()=>{})])); },
    remove(id){ return q(id, async ()=>{ await db.doc('publicas/'+id).delete().catch(()=>{}); await db.doc('masmorras/'+id).delete(); }); },
    onMestres(cb, err){ return db.collection('config').onSnapshot(s=>{ const m = toMap(s).mestres; cb(m && Array.isArray(m.ids) ? m.ids.filter(x=>typeof x==='string') : []); }, err); },
    saveMestres(ids){ return q('config/mestres', ()=>db.doc('config/mestres').set({ids:[...ids]})); },
    /* cada pessoa que abre o app deixa um registro (só o id), para o dono poder escolhê-la como mestre */
    registrar(id){ return db.doc('pessoas/'+id).set({visto:Date.now()}); },
    onPessoas(cb, err){ return db.collection('pessoas').onSnapshot(s=>cb(Object.keys(toMap(s))), err); },
    onMonstros(cb, err){ return db.collection('monstros').onSnapshot(s=>cb(toMap(s)), err); },
    saveMonstro(slug, dados){ return q('mon:'+slug, ()=>db.doc('monstros/'+slug).set(dados)); },
    delMonstro(slug){ return q('mon:'+slug, ()=>db.doc('monstros/'+slug).delete()); },
    onImagens(cb, err){ return db.collection('imagens').onSnapshot(s=>cb(toMap(s)), err); },
    saveImagem(slug, d){ return q('img:'+slug, ()=>db.doc('imagens/'+slug).set(d)); },
    delImagem(slug){ return q('img:'+slug, ()=>db.doc('imagens/'+slug).delete()); }
  };
}

/* ================= desenho do mapa ================= */
/* texturas do mapa por ambiente: só visual (não muda a geração nem as masmorras salvas).
   tons = variação do piso por quadrado; det/risco/agua/osso/brilho = detalhes desenhados quando o quadrado tem 5 px ou mais */
const TEX = {
  cripta:   {tipo:'lajes',    rocha:'#15161b', hach:'#2e3039', parede:'#1e1f26', grade:'rgba(30,32,42,.20)', tons:['#bdbbb2','#b2b0a7','#c7c5bc','#aba9a0'], risco:'rgba(50,50,58,.55)'},
  caverna:  {tipo:'rocha',    rocha:'#1b150f', hach:'#3a2d20', parede:'#2c2015', grade:'rgba(60,42,24,.16)', tons:['#c0a884','#b59d78','#c9b28f','#ab9370'], det:['#8f7859','#d6c3a2','#7d684c'], mancha:'rgba(90,70,45,.22)'},
  fortaleza:{tipo:'blocos',   rocha:'#17150f', hach:'#35301f', parede:'#26221a', grade:'rgba(50,44,30,.10)', tons:['#c6bb9f','#bcb194','#cfc5aa','#b4a98c'], risco:'rgba(70,60,42,.40)', quebra:'rgba(60,50,35,.28)'},
  templo:   {tipo:'ladrilhos',rocha:'#170d0d', hach:'#3d1f1f', parede:'#2a1414', grade:'rgba(70,30,28,.25)', tons:['#bc9d92','#a9877c'], det:['#7a3b33','#c9a64f']},
  esgoto:   {tipo:'umido',    rocha:'#0f1512', hach:'#25352c', parede:'#1a241f', grade:'rgba(30,48,38,.20)', tons:['#a9b096','#a0a78c','#b2b9a0','#98a084'], det:['#6f8550','#5f7a48'], agua:'rgba(54,92,86,.55)'},
  covil:    {tipo:'terra',    rocha:'#16110b', hach:'#382a1a', parede:'#2a1e12', grade:'rgba(70,48,22,.14)', tons:['#c3a878','#b89c6c','#cbb184','#ae9262'], det:['#e0c97f','#d2b768'], osso:'#efe6d0', mancha:'rgba(80,55,30,.22)'},
  arcana:   {tipo:'runas',    rocha:'#111122', hach:'#2a2a4a', parede:'#1c1c33', grade:'rgba(40,40,80,.18)', tons:['#b8b8c8','#afafc0','#c1c1d0','#a8a8ba'], risco:'rgba(80,80,130,.35)', brilho:'rgba(70,120,220,.75)'},
  floresta: {tipo:'grama',    det:['#7d8a4c','#8f9a55','#6c7a40'], flor:['#d9c45a','#c97a8a']},
  pantano:  {tipo:'lama',     det:['#7c7c55','#6b6e4a'], agua:'rgba(60,88,78,.55)'},
  montanha: {tipo:'cascalho', det:['#9f9580','#b3a990','#857c68']},
  ermos:    {tipo:'estrada',  det:['#b9a671','#a8945f'], mancha:'rgba(120,100,60,.18)'},
  cidade:   {tipo:'blocos',   rocha:'#1a1a1c', hach:'#3a3a40', parede:'#2a2a30', grade:'rgba(40,40,48,.10)', tons:['#b9b6ae','#aeaba3','#c3c0b8','#a5a29a'], risco:'rgba(60,60,66,.45)', quebra:'rgba(90,80,60,.25)'},
  mansao:   {tipo:'ladrilhos',rocha:'#161210', hach:'#3a2c22', parede:'#2a1f18', grade:'rgba(60,45,35,.18)', tons:['#d9d3c6','#a99f90'], det:['#7a5a3a','#c9a64f']},
  estalagem:{tipo:'tabuas',   rocha:'#17110b', hach:'#3d2c1a', parede:'#2b1f13', grade:'rgba(70,48,22,.12)', tons:['#b48a5c','#aa8152','#bd9466','#a17a4d'], risco:'rgba(70,45,20,.55)'},
  docas:    {tipo:'tabuas',   rocha:'#0f1719', hach:'#22363b', parede:'#18262a', grade:'rgba(30,48,52,.14)', tons:['#9d927f','#948a77','#a69b88','#8b816f'], risco:'rgba(45,50,48,.55)'}
};
/* faixa em volta das salas e corredores (estilo hachura de mapa desenhado à mão), uma variação por ambiente */
const BORDA = {
  cripta:   {tipo:'hachura',   cor:'#5d6172'},
  caverna:  {tipo:'pedras',    cor:'#5e4a33', cor2:'#3a2e21'},
  fortaleza:{tipo:'alvenaria', cor:'#5c543e', cor2:'#2f2b21'},
  templo:   {tipo:'brasas',    cor:'#61302b', cor2:'#b5482f'},
  esgoto:   {tipo:'limo',      cor:'#3f5648', cor2:'#557540'},
  covil:    {tipo:'estacas',   cor:'#5c442a', cor2:'#80603a', osso:'#cfc4a8'},
  arcana:   {tipo:'cristais',  cor:'#40406e', cor2:'#5d7fd0', cor3:'#b4c8ff'},
  floresta: {tipo:'arvores',   hach:false, cor:'#121c0c', cor2:'#3a5a2a', cor3:'#4d7336'},
  pantano:  {tipo:'juncos',    hach:false, cor:'#2c3a2a', cor2:'#7c8650', cor3:'rgba(140,170,160,.45)'},
  montanha: {tipo:'rochedo',   cor:'#615a52', cor2:'#3f3a35'},
  ermos:    {tipo:'arbustos',  hach:false, cor:'#22200f', cor2:'#5e5e2e', cor3:'#76733a'},
  cidade:   {tipo:'alvenaria', cor:'#55555c', cor2:'#2d2d33'},
  mansao:   {tipo:'alvenaria', cor:'#5e4a3a', cor2:'#33271e'},
  estalagem:{tipo:'alvenaria', cor:'#5c442a', cor2:'#33251a'},
  docas:    {tipo:'limo',      cor:'#2f4a50', cor2:'#4f7a72'}
};
Object.keys(BORDA).forEach(k => { if (TEX[k]) TEX[k].borda = BORDA[k]; });
function texBorda(x, c, m, at, B){
  const R = 3, lw = Math.max(1, c*.07);
  for(let j=0;j<m.h;j++) for(let i=0;i<m.w;i++){
    if (at(i,j)) continue;
    let d = 0;
    for(let r=1; r<=R && !d; r++) for(let dy=-r; dy<=r && !d; dy++) for(let dx=-r; dx<=r; dx++) if (Math.max(Math.abs(dx),Math.abs(dy))===r && at(i+dx,j+dy)){ d = r; break; }
    if (!d) continue;
    const k = texHash(i+911, j+353), rr = n => ((k>>>n)&255)/255;
    if ((d===2 && k%4===0) || (d===3 && k%2)) continue; /* mais rala longe da parede */
    const px = i*c, py = j*c;
    if (c < 5){ if (d===1){ x.globalAlpha = .35; x.fillStyle = B.cor; x.fillRect(px, py, c+.5, c+.5); x.globalAlpha = 1; } continue; }
    const cx = px+c*(.3+rr(3)*.4), cy = py+c*(.3+rr(11)*.4);
    /* grupo de traços paralelos com ângulo sorteado */
    if (B.hach!==false && !(B.tipo==='alvenaria' && d===1)){
      const a = rr(19)*Math.PI, n = 4+(k%3), L = c*(.35+rr(7)*.3), sp = c*.13, ca = Math.cos(a), sa = Math.sin(a);
      x.strokeStyle = B.cor; x.lineWidth = lw; x.beginPath();
      for(let t=0; t<n; t++){ const o = (t-(n-1)/2)*sp, ox = -sa*o, oy = ca*o; x.moveTo(cx+ox-ca*L, cy+oy-sa*L); x.lineTo(cx+ox+ca*L, cy+oy+sa*L); }
      x.stroke();
    }
    const pedra = (raio, fundo, linha) => { x.fillStyle = fundo; x.strokeStyle = linha; x.lineWidth = lw; x.beginPath();
      for(let t=0; t<6; t++){ const a = t*Math.PI/3 + rr(5), q = raio*(.7+((k>>>(t*3))&7)/20); t ? x.lineTo(cx+Math.cos(a)*q, cy+Math.sin(a)*q) : x.moveTo(cx+Math.cos(a)*q, cy+Math.sin(a)*q); }
      x.closePath(); x.fill(); x.stroke(); };
    switch (B.tipo){
      case 'pedras': case 'rochedo':
        if (k%(B.tipo==='rochedo'?3:4)===0) pedra(c*(.22+rr(23)*.16), B.cor2, B.cor);
        break;
      case 'alvenaria':
        if (d===1){ x.fillStyle = B.cor2; x.strokeStyle = B.cor; x.lineWidth = lw;
          const sh = (j&1) ? c*.25 : 0;
          [[px+.06*c, py+.08*c, .88*c, .38*c], [px+.06*c-sh, py+.54*c, .42*c, .38*c], [px+.52*c-sh, py+.54*c, .42*c, .38*c]].forEach(b => { x.fillRect(b[0], b[1], b[2], b[3]); x.strokeRect(b[0], b[1], b[2], b[3]); }); }
        break;
      case 'brasas':
        if (k%11===0){ x.fillStyle = B.cor2; x.beginPath(); x.arc(cx, cy, c*.08, 0, Math.PI*2); x.fill(); }
        break;
      case 'limo':
        if (d===1 && k%3===0){ x.fillStyle = B.cor2; x.beginPath(); x.ellipse(cx, cy, c*(.25+rr(13)*.2), c*.15, rr(9)*3, 0, Math.PI*2); x.fill(); x.fillRect(cx-lw/2, cy, lw, c*(.2+rr(17)*.3)); }
        break;
      case 'estacas':
        if (k%5===0){ x.strokeStyle = B.cor2; x.lineWidth = lw*2; const a = rr(21)*Math.PI; x.beginPath(); x.moveTo(cx-Math.cos(a)*c*.35, cy-Math.sin(a)*c*.35); x.lineTo(cx+Math.cos(a)*c*.35, cy+Math.sin(a)*c*.35); x.stroke(); }
        if (k%19===0){ x.fillStyle = B.osso; x.beginPath(); x.arc(cx, cy, c*.13, 0, Math.PI*2); x.fill(); x.fillStyle = B.cor; x.fillRect(cx-c*.06, cy-c*.03, c*.04, c*.04); x.fillRect(cx+c*.02, cy-c*.03, c*.04, c*.04); }
        break;
      case 'cristais':
        if (k%6===0){ const s = c*(.18+rr(25)*.14), a = rr(9)*Math.PI; x.fillStyle = B.cor2; x.strokeStyle = B.cor3; x.lineWidth = lw; x.beginPath();
          x.moveTo(cx+Math.cos(a)*s*1.6, cy+Math.sin(a)*s*1.6); x.lineTo(cx+Math.cos(a+1.57)*s*.5, cy+Math.sin(a+1.57)*s*.5); x.lineTo(cx-Math.cos(a)*s*1.6, cy-Math.sin(a)*s*1.6); x.lineTo(cx-Math.cos(a+1.57)*s*.5, cy-Math.sin(a+1.57)*s*.5); x.closePath(); x.fill(); x.stroke(); }
        break;
      case 'arvores':
        if (k%2===0){ const q = c*(.45+rr(23)*.3); x.fillStyle = (k&4) ? B.cor2 : B.cor3; x.strokeStyle = B.cor; x.lineWidth = lw*1.3; x.beginPath(); x.arc(cx, cy, q, 0, Math.PI*2); x.fill(); x.stroke();
          x.lineWidth = lw; x.beginPath(); x.arc(cx-q*.15, cy-q*.15, q*.55, Math.PI*.9, Math.PI*1.7); x.stroke(); }
        break;
      case 'juncos':
        if (k%2===0){ x.strokeStyle = B.cor2; x.lineWidth = lw; x.beginPath(); for(let t=-1; t<=1; t++){ x.moveTo(cx+t*c*.12, cy+c*.3); x.lineTo(cx+t*c*.2, cy-c*.3); } x.stroke(); x.fillStyle = B.cor; x.beginPath(); x.arc(cx, cy-c*.32, c*.06, 0, Math.PI*2); x.fill(); }
        if (k%7===0){ x.strokeStyle = B.cor3; x.lineWidth = lw; x.beginPath(); x.ellipse(cx, cy, c*.35, c*.15, 0, 0, Math.PI*2); x.stroke(); }
        break;
      case 'arbustos':
        if (k%3===0){ x.strokeStyle = B.cor; x.lineWidth = lw; [[-.15,.05],[.15,.05],[0,-.12]].forEach((o,t) => { x.fillStyle = t===2 ? B.cor3 : B.cor2; x.beginPath(); x.arc(cx+o[0]*c, cy+o[1]*c, c*.17, 0, Math.PI*2); x.fill(); x.stroke(); }); }
        else if (k%3===1){ x.strokeStyle = B.cor3; x.lineWidth = lw; x.beginPath(); x.moveTo(cx, cy+c*.2); x.lineTo(cx-c*.12, cy-c*.15); x.moveTo(cx, cy+c*.2); x.lineTo(cx, cy-c*.2); x.moveTo(cx, cy+c*.2); x.lineTo(cx+c*.12, cy-c*.15); x.stroke(); }
        break;
    }
  }
}
const texHash = (i,j) => { let k = (i*374761393 + j*668265263)|0; k = Math.imul(k ^ (k>>>13), 1274126177); return (k ^ (k>>>16))>>>0; };
function texCelula(x, c, i, j, T, v){
  const k = texHash(i,j), px = i*c, py = j*c, lw = Math.max(1, c*.07), r = n => ((k>>>n)&255)/255;
  if (T.tons){ x.fillStyle = T.tipo==='ladrilhos' ? T.tons[(i+j)&1] : T.tons[k%T.tons.length]; x.fillRect(px, py, c+.5, c+.5); }
  if (c < 5) return;
  const ponto = (cor, rr) => { x.fillStyle = cor; x.beginPath(); x.arc(px+c*(.15+r(4)*.7), py+c*(.15+r(12)*.7), rr, 0, Math.PI*2); x.fill(); };
  switch (T.tipo){
    case 'lajes':
      if (k%7===0){ x.strokeStyle = T.risco; x.lineWidth = lw; x.beginPath(); x.moveTo(px+c*(.1+r(3)*.5), py+c*.1); x.lineTo(px+c*(.35+r(9)*.3), py+c*.5); x.lineTo(px+c*(.3+r(17)*.6), py+c*.92); x.stroke(); }
      break;
    case 'blocos':
      x.strokeStyle = T.risco; x.lineWidth = lw; x.beginPath();
      x.moveTo(px, py+c/2); x.lineTo(px+c, py+c/2);
      if (j&1){ x.moveTo(px+c/2, py+c/2); x.lineTo(px+c/2, py+c); } else { x.moveTo(px+c/2, py); x.lineTo(px+c/2, py+c/2); }
      x.stroke();
      if (k%13===0){ x.fillStyle = T.quebra; x.fillRect(px+(k&2?c/2:0), py+(k&4?c/2:0), c/2, c/2); }
      break;
    case 'tabuas':
      x.strokeStyle = T.risco; x.lineWidth = lw; x.beginPath();
      x.moveTo(px, py+c/2); x.lineTo(px+c, py+c/2); x.moveTo(px, py+c); x.lineTo(px+c, py+c);
      if (k%3===0){ const jx = px+c*(.2+r(5)*.6), jy = k%2 ? py : py+c/2; x.moveTo(jx, jy); x.lineTo(jx, jy+c/2); }
      x.stroke();
      if (k%17===0) ponto(T.risco, c*.05);
      break;
    case 'ladrilhos':
      if (k%6===0){ x.fillStyle = T.det[k%11===0?1:0]; const cx = px+c/2, cy = py+c/2, s = c*.16; x.beginPath(); x.moveTo(cx, cy-s); x.lineTo(cx+s, cy); x.lineTo(cx, cy+s); x.lineTo(cx-s, cy); x.closePath(); x.fill(); }
      break;
    case 'rocha': case 'cascalho':
      if (T.mancha && k%9===0){ x.fillStyle = T.mancha; x.beginPath(); x.ellipse(px+c/2, py+c/2, c*.55, c*.35, r(6)*3, 0, Math.PI*2); x.fill(); }
      if (k%(T.tipo==='rocha'?3:2)===0) ponto(T.det[k%T.det.length], c*(.06+r(20)*.08));
      if (T.tipo==='cascalho' && k%5===0) ponto(T.det[(k>>3)%T.det.length], c*(.05+r(24)*.06));
      break;
    case 'umido': case 'lama':
      if (k%(T.tipo==='umido'?11:6)===0){ x.fillStyle = T.agua; x.beginPath(); x.ellipse(px+c*(.3+r(5)*.4), py+c*(.3+r(13)*.4), c*(.35+r(21)*.3), c*(.22+r(7)*.15), r(15)*3, 0, Math.PI*2); x.fill(); }
      if (k%4===0) ponto(T.det[k%T.det.length], c*.07);
      break;
    case 'terra':
      if (T.mancha && k%10===0){ x.fillStyle = T.mancha; x.beginPath(); x.ellipse(px+c/2, py+c/2, c*.5, c*.3, r(6)*3, 0, Math.PI*2); x.fill(); }
      if (k%3===0){ x.strokeStyle = T.det[k%T.det.length]; x.lineWidth = lw; x.beginPath(); const a = r(9)*Math.PI, cx = px+c*(.25+r(3)*.5), cy = py+c*(.25+r(17)*.5), l = c*.3; x.moveTo(cx-Math.cos(a)*l, cy-Math.sin(a)*l); x.lineTo(cx+Math.cos(a)*l, cy+Math.sin(a)*l); x.moveTo(cx-Math.cos(a+.5)*l*.7, cy-Math.sin(a+.5)*l*.7); x.lineTo(cx+Math.cos(a+.5)*l*.7, cy+Math.sin(a+.5)*l*.7); x.stroke(); }
      if (k%23===0){ x.strokeStyle = x.fillStyle = T.osso; x.lineWidth = lw*1.6; const a = r(5)*Math.PI, cx = px+c/2, cy = py+c/2, l = c*.28; x.beginPath(); x.moveTo(cx-Math.cos(a)*l, cy-Math.sin(a)*l); x.lineTo(cx+Math.cos(a)*l, cy+Math.sin(a)*l); x.stroke(); [-1,1].forEach(s => { x.beginPath(); x.arc(cx+s*Math.cos(a)*l, cy+s*Math.sin(a)*l, lw*1.4, 0, Math.PI*2); x.fill(); }); }
      break;
    case 'runas':
      if (k%8===0){ x.strokeStyle = T.risco; x.lineWidth = lw; x.beginPath(); x.moveTo(px, py+c*r(3)); x.quadraticCurveTo(px+c*r(11), py+c*r(19), px+c, py+c*r(27)); x.stroke(); }
      if (k%29===0){ x.strokeStyle = T.brilho; x.lineWidth = lw; const cx = px+c/2, cy = py+c/2, s = c*.28; x.beginPath(); x.arc(cx, cy, s, 0, Math.PI*2); x.moveTo(cx, cy-s); x.lineTo(cx, cy+s); x.moveTo(cx-s*.6, cy-s*.3); x.lineTo(cx+s*.6, cy+s*.3); x.stroke(); }
      break;
    case 'grama':
      if (v===1 && k%2===0){ x.strokeStyle = T.det[k%T.det.length]; x.lineWidth = lw; const bx = px+c*(.2+r(4)*.6), by = py+c*(.55+r(12)*.3), hh = c*.3; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx-c*.1, by-hh); x.moveTo(bx, by); x.lineTo(bx, by-hh*1.1); x.moveTo(bx, by); x.lineTo(bx+c*.1, by-hh); x.stroke(); }
      if (v===1 && k%37===0) ponto(T.flor[k%2], c*.09);
      if (v===2 && k%5===0) ponto('rgba(90,70,40,.35)', c*.06);
      break;
    case 'estrada':
      if (T.mancha && k%8===0){ x.fillStyle = T.mancha; x.beginPath(); x.ellipse(px+c/2, py+c/2, c*.5, c*.3, r(6)*3, 0, Math.PI*2); x.fill(); }
      if (k%3===0) ponto(T.det[k%T.det.length], c*.06);
      if (v===2 && k%4===0){ x.strokeStyle = 'rgba(90,70,40,.30)'; x.lineWidth = lw; x.beginPath(); x.moveTo(px+c*.1, py+c*.3); x.lineTo(px+c*.9, py+c*.3); x.moveTo(px+c*.1, py+c*.7); x.lineTo(px+c*.9, py+c*.7); x.stroke(); }
      break;
  }
}
/* planta de prédio: toda parede, de dentro ou de fora, ocupa o quadrado inteiro e tem o mesmo desenho, e o que ainda está escondido
   do jogador fica igual ao lado de fora do prédio: nada entrega que há um cômodo atrás. Só aparece a parede junto de um quadrado visível. */
function desenhaPlanta(x, c, m, at, TX, cor, col){
  const W=m.w, H=m.h, P=m.planta, G=m.grid;
  const dentro = (i,j) => i>=0 && j>=0 && i<W && j<H && P[j*W+i]==='1';
  const V8 = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  const portasM = new Set(m.doors.map(d=>d.y*W+d.x));
  /* parede: quadrado de parede do prédio junto de algo visível; porta escondida do jogador (secreta) conta como parede */
  const parede = (i,j) => dentro(i,j) && (G[j*W+i]==='0' || (portasM.has(j*W+i) && !(at(i,j)>0))) && V8.some(([dx,dy])=>at(i+dx,j+dy)>0);
  /* faixa do ambiente em volta do prédio (por fora da parede externa) */
  if (TX && TX.borda) texBorda(x, c, m, (i,j) => dentro(i,j) && (at(i,j)>0 || parede(i,j)) ? 1 : 0, TX.borda);
  /* água (docas): por cima da faixa, com marolas */
  const agua = (i,j) => i>=0 && j>=0 && i<W && j<H && P[j*W+i]==='2';
  if (P.includes('2')){
    x.fillStyle = '#1b3640'; for (let j=0;j<H;j++) for (let i=0;i<W;i++) if (agua(i,j)) x.fillRect(i*c, j*c, c+.5, c+.5);
    x.strokeStyle = 'rgba(150,200,210,.28)'; x.lineWidth = Math.max(1, c*.08); x.beginPath();
    for (let j=0;j<H;j++) for (let i=0;i<W;i++) if (agua(i,j) && (i*7+j*13)%5===0){ const px=i*c, py=j*c; x.moveTo(px+c*.1, py+c*.6); x.quadraticCurveTo(px+c*.5, py+c*.25, px+c*.9, py+c*.6); }
    x.stroke();
  }
  x.fillStyle = col('--floor');
  const chao = (i,j) => at(i,j)>0;
  for (let j=0;j<H;j++) for (let i=0;i<W;i++) if (chao(i,j)){ if (TX) texCelula(x, c, i, j, TX, 1); else x.fillRect(i*c, j*c, c+.5, c+.5); }
  x.strokeStyle = cor('--floorgrid'); x.lineWidth = 1; x.beginPath();
  if (c >= 5) for (let j=0;j<H;j++) for (let i=0;i<W;i++) if (chao(i,j)) x.rect(i*c+.5, j*c+.5, c-1, c-1);
  x.stroke();
  /* paredes: quadrado cheio e liso; o filete claro fica no chão, encostado nela (na parede, apareceria também do outro lado) */
  x.fillStyle = cor('--wall');
  for (let j=0;j<H;j++) for (let i=0;i<W;i++) if (parede(i,j)) x.fillRect(i*c, j*c, c+.5, c+.5);
  if (c >= 5){ const k = Math.max(1, c*.08); x.fillStyle = (TX && TX.borda && TX.borda.cor) || cor('--hatch');
    for (let j=0;j<H;j++) for (let i=0;i<W;i++){ if (!(at(i,j)>0)) continue; const px=i*c, py=j*c;
      if (parede(i,j-1)) x.fillRect(px, py+.5, c, k); if (parede(i,j+1)) x.fillRect(px, py+c-k, c, k);
      if (parede(i-1,j)) x.fillRect(px+.5, py, k, c); if (parede(i+1,j)) x.fillRect(px+c-k, py, k, c); } }
  /* píeres: borda escura do tablado onde encosta na água, com estacas */
  if (P.includes('2')){
    const borda = [];
    for (let j=0;j<H;j++) for (let i=0;i<W;i++) if (at(i,j)>0) for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if (agua(i+dx,j+dy)){
      const ax = dx>0 ? (i+1)*c : i*c, ay = dy>0 ? (j+1)*c : j*c;
      borda.push(dx ? [ax, j*c, ax, (j+1)*c] : [i*c, ay, (i+1)*c, ay]); }
    x.strokeStyle = '#3a2816'; x.lineWidth = Math.max(1.5, c*.16); x.lineCap='square'; x.beginPath();
    borda.forEach(([a,b,cc,dd])=>{ x.moveTo(a,b); x.lineTo(cc,dd); }); x.stroke();
    x.fillStyle = '#2a1c0f'; const e = Math.max(3, c*.3);
    borda.forEach(([a,b,cc,dd],k)=>{ if (k%2) return; x.fillRect(a-e/2, b-e/2, e, e); x.fillRect(cc-e/2, dd-e/2, e, e); });
  }
  /* paredes desabadas: pedras soltas no vão */
  (m.escombros||[]).forEach(n=>{ const i=n%W, j=(n-i)/W; if (!(at(i,j)>0)) return;
    [[.25,.3,.16],[.62,.22,.12],[.45,.62,.18],[.78,.7,.11],[.2,.78,.1]].forEach(([u,v,r],k)=>{
      x.fillStyle = k%2 ? cor('--wall') : 'rgba(110,104,96,.9)'; x.beginPath(); x.arc((i+u)*c, (j+v)*c, Math.max(1.5, r*c), 0, Math.PI*2); x.fill(); }); });
  /* paredes em diagonal: apaga o canto e desenha a parede cortando na diagonal */
  const poli = pts => { x.beginPath(); pts.forEach(([a,b],k)=>k ? x.lineTo(a,b) : x.moveTo(a,b)); x.closePath(); x.fill(); };
  (m.chanfros||[]).forEach(ch=>{
    const dx = ch.q[1]==='o' ? 1 : -1, dy = ch.q[0]==='n' ? 1 : -1;
    if (!(at(ch.x+dx*ch.s, ch.y+dy*ch.s)>0)) return;
    const X = (ch.x+(dx<0?1:0))*c, Y = (ch.y+(dy<0?1:0))*c, s = ch.s*c, b = c*Math.SQRT2;
    x.fillStyle = cor('--rock'); poli([[X,Y],[X+dx*s,Y],[X,Y+dy*s]]);
    x.fillStyle = cor('--wall'); poli([[X+dx*s,Y],[X,Y+dy*s],[X,Y+dy*(s+b)],[X+dx*(s+b),Y]]);
  });
}
/* ===== objetos nas salas: móveis e obstáculos (bloqueiam os tokens) =====
   s.obj = [{t, x, y, w, h}] em quadrados do mapa do andar da sala. Gerados com rng próprio (semente+'|objetos'): o resto da masmorra não muda.
   Masmorras antigas ficam sem objetos até o mestre usar "Pôr objetos nas salas". Os cantos (▲ ◆ G, escada) e o número da sala ficam livres,
   e um caminho entre todas as entradas da sala continua aberto. */
const OBJ = {
  sarcofago:{nome:'Sarcófago', m:'pedra'}, urna:{nome:'Urna', m:'pedra'}, altar:{nome:'Altar', m:'pedra'}, estatua:{nome:'Estátua', m:'pedra'},
  pilar:{nome:'Pilar', m:'pedra'}, banco:{nome:'Banco', m:'madeira'}, mesa:{nome:'Mesa', m:'madeira'}, estante:{nome:'Estante', m:'madeira'},
  cama:{nome:'Cama', m:'madeira'}, barril:{nome:'Barril', m:'madeira'}, caixote:{nome:'Caixote', m:'madeira'}, bau:{nome:'Baú', m:'madeira'},
  trono:{nome:'Trono', m:'pedra'}, braseiro:{nome:'Braseiro', m:'ferro'}, balcao:{nome:'Balcão', m:'madeira'}, lareira:{nome:'Lareira', m:'pedra'},
  rocha:{nome:'Rocha', m:'rocha'}, estalagmite:{nome:'Estalagmite', m:'rocha'}, arvore:{nome:'Árvore', m:'planta'}, tronco:{nome:'Tronco caído', m:'planta'},
  armas:{nome:'Suporte de armas', m:'ferro'}, carroca:{nome:'Carroça', m:'madeira'}
};
/* conjuntos por ambiente: [tipo, onde, w, h, min, max]. onde: parede | centro | livre | pilares | bancos */
const OBJ_TEMA = {
  cripta:   [['pilar','pilares',1,1],['sarcofago','livre',2,1,1,3],['urna','parede',1,1,1,3],['estatua','livre',1,1,0,1]],
  templo:   [['pilar','pilares',1,1],['banco','bancos',3,1],['braseiro','livre',1,1,0,2],['estatua','parede',1,1,0,2]],
  fortaleza:[['mesa','centro',3,2,0,1],['armas','parede',2,1,0,2],['barril','parede',1,1,1,3],['caixote','livre',1,1,0,2],['pilar','pilares',1,1]],
  arcana:   [['estante','parede',3,1,1,3],['mesa','centro',2,2,0,1],['estatua','livre',1,1,0,1],['pilar','pilares',1,1]],
  caverna:  [['rocha','livre',1,1,1,3],['rocha','livre',2,2,0,1],['estalagmite','livre',1,1,1,4]],
  covil:    [['rocha','livre',1,1,1,3],['rocha','livre',2,2,0,1],['estalagmite','livre',1,1,0,2]],
  esgoto:   [['caixote','livre',1,1,0,2],['barril','parede',1,1,0,2],['rocha','livre',1,1,0,2],['pilar','pilares',1,1]],
  floresta: [['arvore','livre',1,1,2,5],['arvore','livre',2,2,0,1],['tronco','livre',3,1,0,1],['rocha','livre',1,1,0,2]],
  pantano:  [['arvore','livre',1,1,1,3],['tronco','livre',3,1,0,1],['rocha','livre',1,1,0,2]],
  montanha: [['rocha','livre',1,1,2,4],['rocha','livre',2,2,0,2],['estalagmite','livre',1,1,0,2]],
  ermos:    [['rocha','livre',1,1,1,3],['arvore','livre',1,1,0,2],['tronco','livre',3,1,0,1],['carroca','livre',3,2,0,1]],
  cidade:   [['caixote','livre',1,1,1,3],['barril','parede',1,1,1,3],['mesa','centro',2,1,0,1],['carroca','livre',3,2,0,1]],
  docas:    [['caixote','livre',1,1,2,4],['barril','parede',1,1,1,4],['pilar','pilares',1,1]],
  mansao:   [['mesa','centro',3,2,0,1],['estante','parede',3,1,0,2],['estatua','parede',1,1,0,1],['lareira','parede',2,1,0,1],['banco','parede',2,1,0,1]],
  estalagem:[['mesa','livre',2,1,1,3],['banco','livre',2,1,0,2],['balcao','parede',4,1,0,1],['barril','parede',1,1,1,3],['lareira','parede',2,1,0,1]]
};
/* extras pelo tipo da sala */
const OBJ_SALA = {
  chefe:[['trono','centro',1,1,1,1],['braseiro','livre',1,1,1,2]], tesouro:[['bau','livre',1,1,1,3]], descanso:[['cama','parede',1,2,1,3]],
  misterio:[['altar','centro',2,1,0,1],['estatua','livre',1,1,0,1]], entrada:[]
};
function objSala(d, i, rng, s){
  const m = d.mapa, r = m.rooms[i], tema = d.params.tema; s = s || d.salas[i];
  if (!r || !s || s.tipo==='secreta') return [];
  const W = m.w, cel = (x, y) => y*W+x, dentro = (x, y) => x>=r.x && y>=r.y && x<r.x+r.w && y<r.y+r.h && m.grid[cel(x,y)]!=='0';
  const salaCel = []; for (let y=r.y; y<r.y+r.h; y++) for (let x=r.x; x<r.x+r.w; x++) if (dentro(x,y)) salaCel.push(cel(x,y));
  if (salaCel.length < 12) return [];
  const peq = r.w < 8 || r.h < 8; /* salas das plantas compactas: reservas menores */
  /* entradas: quadrados da sala encostados em chão de fora (porta, corredor, trilha) */
  const fora = (x, y) => x>=0 && y>=0 && x<W && y<m.h && m.grid[cel(x,y)]!=='0' && !(x>=r.x && y>=r.y && x<r.x+r.w && y<r.y+r.h);
  const entradas = salaCel.filter(n=>{ const x=n%W, y=(n-x)/W; return fora(x-1,y)||fora(x+1,y)||fora(x,y-1)||fora(x,y+1); });
  /* reservados: perto das entradas, cantos com marcadores, número no centro, escada */
  const res = new Set(), reserva = (x0, y0, x1, y1) => { for (let y=y0; y<=y1; y++) for (let x=x0; x<=x1; x++) res.add(cel(x,y)); };
  entradas.forEach(n=>{ const x=n%W, y=(n-x)/W; reserva(x-1, y-1, x+1, y+1); });
  const q = peq ? 0 : 1;
  reserva(r.x, r.y, r.x+q, r.y+q); reserva(r.x+r.w-1-q, r.y, r.x+r.w-1, r.y+q); reserva(r.x, r.y+r.h-1-q, r.x+q, r.y+r.h-1);
  const cx = Math.floor(r.x+r.w/2), cy = Math.floor(r.y+r.h/2); if (peq) reserva(cx-1, cy, cx, cy); else reserva(cx-2, cy-1, cx+1, cy);
  if (i===0 || ehEscada(s,'descida') || ehEscada(s,'subida')) reserva(r.x, r.y, r.x+2, r.y+2);
  const bloq = new Set(), out = [];
  /* vão cortando a sala: a ponte e as cabeceiras ficam livres, e os objetos não podem isolar um lado do outro */
  let VAO = PT() ? PT().bloq(m) : null; (m.pontes||[]).forEach(p=>p.c.forEach(n=>{ const x=n%W, y=(n-x)/W; if (dentro(x, y)) reserva(x-1, y-1, x+1, y+1); }));
  const livre = (x, y, w, h) => { for (let yy=y; yy<y+h; yy++) for (let xx=x; xx<x+w; xx++){ if (!dentro(xx,yy) || vaoTem(m, cel(xx,yy)) || res.has(cel(xx,yy)) || bloq.has(cel(xx,yy))) return false; } return true; };
  const folga = (x, y, w, h) => { for (let yy=y-1; yy<=y+h; yy++) for (let xx=x-1; xx<=x+w; xx++) if (bloq.has(cel(xx,yy))) return false; return true; };
  /* todas as entradas continuam ligadas e quase toda a sala alcançável */
  const conectada = () => {
    const agua = n => !!VAO && VAO.has(n), livres = salaCel.filter(n=>!bloq.has(n) && !agua(n)), ini = entradas.find(n=>!bloq.has(n) && !agua(n)); if (ini==null) return true;
    const vis = new Set([ini]), fila = [ini];
    while (fila.length){ const n = fila.pop(), x = n%W, y = (n-x)/W;
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{ const a = x+dx, b = y+dy; if (!dentro(a,b)) return; const k = cel(a,b); if (bloq.has(k) || vis.has(k) || agua(k)) return; vis.add(k); fila.push(k); }); }
    return entradas.every(n=>vis.has(n) || agua(n)) && vis.size >= livres.length*.97;
  };
  if (VAO && !conectada()) VAO = null; /* vão sem ponte (feito à mão): os lados já não se ligam */
  const max = Math.floor(salaCel.length*(peq ? .22 : .16));
  const por = (t, x, y, w, h) => {
    if (!livre(x, y, w, h)) return false;
    const novos = []; for (let yy=y; yy<y+h; yy++) for (let xx=x; xx<x+w; xx++){ novos.push(cel(xx,yy)); }
    if (bloq.size + novos.length > max) return false;
    novos.forEach(n=>bloq.add(n));
    if (!conectada()){ novos.forEach(n=>bloq.delete(n)); return false; }
    out.push({t, x, y, w, h}); return true;
  };
  const tenta = (t, onde, w, h) => {
    for (let k=0; k<40; k++){
      let x, y, ww = w, hh = h;
      if (onde==='parede'){ const lado = rng.int(0,3); if (lado>1){ ww = h; hh = w; }
        if (lado===0){ x = rng.int(r.x, r.x+r.w-ww); y = r.y; } else if (lado===1){ x = rng.int(r.x, r.x+r.w-ww); y = r.y+r.h-hh; }
        else if (lado===2){ x = r.x; y = rng.int(r.y, r.y+r.h-hh); } else { x = r.x+r.w-ww; y = rng.int(r.y, r.y+r.h-hh); } }
      else if (onde==='centro'){ x = cx - Math.floor(w/2) + rng.int(-1,1); y = cy + 1 + rng.int(0,1); }
      else { if (rng.chance(.5)){ ww = h; hh = w; } x = rng.int(r.x+1, r.x+r.w-1-ww); y = rng.int(r.y+1, r.y+r.h-1-hh); }
      if (onde!=='parede' && !folga(x, y, ww, hh)) continue;
      if (por(t, x, y, ww, hh)) return true;
    }
    return false;
  };
  /* primeiro o que a descrição da sala cita (estátua, altar, mesa...): o mapa combina com o texto */
  const txt = (s.desc||'')+' '+(s.nome||'');
  OBJ_TEXTO.forEach(([re, t, onde, w, h])=>{ if (re.test(txt)) tenta(t, onde, w, h) || tenta(t, 'livre', w, h) || tenta(t, 'parede', w, h); });
  const conj = [...(OBJ_SALA[s.tipo]||[]), ...(OBJ_TEMA[tema] || OBJ_TEMA.cripta)];
  conj.forEach(([t, onde, w, h, mi, ma])=>{
    if (onde==='pilares'){ /* duas fileiras de pilares em salas grandes */
      if (r.w < 8 || r.h < 7 || !rng.chance(.7)) return;
      for (let y=r.y+2; y<=r.y+r.h-3; y+=3){ por(t, r.x+2, y, 1, 1); por(t, r.x+r.w-3, y, 1, 1); }
      return; }
    if (onde==='bancos'){ /* fileiras de bancos com corredor no meio, na metade de baixo */
      if (r.w < 7 || r.h < 5) return;
      const bw = Math.max(2, Math.min(w, Math.floor((r.w-3)/2)));
      for (let y=cy+(peq?1:2); y<=r.y+r.h-2; y+=2){ por(t, cx-1-bw, y, bw, 1); por(t, cx+1, y, bw, 1); }
      return; }
    const n = rng.int(mi||0, ma||0);
    for (let k=0; k<n; k++) tenta(t, onde, w, h);
  });
  return out;
}
/* gera os objetos de todas as salas de todos os andares (rng próprio) */
function genObjetos(d, rng){
  const ant = d.andar||0;
  (d.andares||[d]).forEach((A, k)=>{ if (d.andares) irAndar(d, k); d.salas.forEach((s, i)=>{ s.obj = objSala(d, i, rng); }); });
  if (d.andares) irAndar(d, ant);
}
const temObjetos = d => (d.andares||[d]).some(A=>(A.salas||[]).some(s=>s && s.obj && s.obj.length));
/* quadrados bloqueados por objetos no andar aberto (os tokens não param neles) */
function obstaculos(d){
  const set = new Set(); if (!d || !d.mapa || !d.salas) return set; const W = d.mapa.w;
  d.salas.forEach(s=>(s && Array.isArray(s.obj) ? s.obj : []).forEach(o=>{ for (let y=o.y; y<o.y+o.h; y++) for (let x=o.x; x<o.x+o.w; x++) set.add(y*W+x); }));
  const V = PT() && PT().bloq(d.mapa); if (V) V.forEach(n=>set.add(n)); /* vão sem ponte abaixada: ninguém para nele */
  return set;
}
const objNomes = l => { const n = {}; (l||[]).forEach(o=>{ const k = (OBJ[o.t]||{nome:o.t}).nome; n[k] = (n[k]||0)+1; }); return Object.entries(n).map(([k,v])=>v>1 ? v+'× '+k : k).join(', '); };
/* desenho: formas simples no tom do material */
function desenhaObj(x, c, o){
  const X0 = o.x*c, Y0 = o.y*c, W_ = o.w*c, H_ = o.h*c, p = c*.12, mx = X0+W_/2, my = Y0+H_/2, k = Math.min(W_, H_);
  const M_ = {pedra:['#a9a49b','#4a453e'], madeira:['#8a5a32','#3b2614'], ferro:['#5d5f63','#222'], rocha:['#9a9284','#2e2924'], planta:['#5c9a48','#16260f']}[(OBJ[o.t]||{}).m||'pedra'];
  x.save(); x.lineWidth = Math.max(1, c*.08); x.strokeStyle = M_[1]; x.fillStyle = M_[0];
  x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = c*.25; x.shadowOffsetY = c*.06;
  const rr = (a, b, w, h, rad) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, rad) : x.rect(a, b, w, h); };
  const circ = (a, b, rad) => { x.beginPath(); x.arc(a, b, rad, 0, Math.PI*2); };
  switch (o.t){
    case 'pilar': case 'estalagmite': circ(mx, my, k*.42); x.fill(); x.shadowColor='transparent'; x.stroke();
      if (o.t==='pilar'){ circ(mx, my, k*.26); x.stroke(); } else { x.fillStyle = '#9c9484'; circ(mx-k*.08, my-k*.08, k*.16); x.fill(); } break;
    case 'barril': case 'urna': case 'braseiro': circ(mx, my, k*.38); x.fill(); x.shadowColor='transparent'; x.stroke(); circ(mx, my, k*.22); x.stroke();
      if (o.t==='braseiro'){ x.fillStyle = '#e0702a'; circ(mx, my, k*.18); x.fill(); } break;
    case 'arvore': circ(mx, my, k*.5); x.fill(); x.shadowColor='transparent'; x.lineWidth = Math.max(1.5, c*.12); x.stroke(); x.fillStyle = '#86c06a'; circ(mx-k*.14, my-k*.14, k*.2); x.fill(); x.fillStyle = '#5a3a1e'; circ(mx, my, k*.08); x.fill(); break;
    case 'rocha': x.beginPath(); for (let a=0;a<7;a++){ const ang = a/7*Math.PI*2, rad = k*(.42+.07*Math.sin(a*2.3+o.x)); const px = mx+Math.cos(ang)*rad, py = my+Math.sin(ang)*rad; a ? x.lineTo(px,py) : x.moveTo(px,py); }
      x.closePath(); x.fill(); x.shadowColor='transparent'; x.stroke(); break;
    default:
      rr(X0+p, Y0+p, W_-2*p, H_-2*p, c*.15); x.fill(); x.shadowColor='transparent'; x.stroke();
      x.beginPath();
      if (o.t==='sarcofago'){ x.moveTo(mx, Y0+p*2.5); x.lineTo(mx, Y0+H_-p*2.5); if (W_>H_){ x.moveTo(X0+p*2.5, my); x.lineTo(X0+W_-p*2.5, my); } else { x.moveTo(X0+p*2.5, Y0+H_*.35); x.lineTo(X0+W_-p*2.5, Y0+H_*.35); } }
      else if (o.t==='mesa' || o.t==='banco' || o.t==='balcao' || o.t==='tronco' || o.t==='carroca'){ const n = Math.max(1, Math.round((W_>H_?W_:H_)/c)); for (let q=1;q<n*2;q++){ if (W_>H_){ const xx = X0+W_*q/(n*2); x.moveTo(xx, Y0+p); x.lineTo(xx, Y0+H_-p); } else { const yy = Y0+H_*q/(n*2); x.moveTo(X0+p, yy); x.lineTo(X0+W_-p, yy); } } }
      else if (o.t==='estante' || o.t==='armas'){ const n = 3; for (let q=1;q<n;q++){ if (W_>H_){ x.moveTo(X0+p, Y0+H_*q/n); x.lineTo(X0+W_-p, Y0+H_*q/n); } else { x.moveTo(X0+W_*q/n, Y0+p); x.lineTo(X0+W_*q/n, Y0+H_-p); } } }
      else if (o.t==='cama'){ x.fillStyle = '#d8d2c4'; if (H_>W_) x.fillRect(X0+p*2, Y0+p*2, W_-p*4, H_*.22); else x.fillRect(X0+p*2, Y0+p*2, W_*.22, H_-p*4); }
      else if (o.t==='bau' || o.t==='caixote'){ x.moveTo(X0+p, my); x.lineTo(X0+W_-p, my); if (o.t==='caixote'){ x.moveTo(X0+p, Y0+p); x.lineTo(X0+W_-p, Y0+H_-p); } else { x.fillStyle = '#c9a64f'; x.fillRect(mx-k*.08, my-k*.12, k*.16, k*.24); } }
      else if (o.t==='altar' || o.t==='trono' || o.t==='estatua' || o.t==='lareira'){ x.fillStyle = o.t==='lareira' ? '#e0702a' : '#c9a64f'; const q = k*.28; x.fillRect(mx-q/2, my-q/2, q, q); }
      x.stroke();
  }
  x.restore();
}
/* ----- objetos: edição pelo mestre e ambientação ----- */
/* gramática para a frase de ambientação: gênero, singular, plural */
const OBJ_G = {
  sarcofago:['m','sarcófago de pedra','sarcófagos de pedra'], urna:['f','urna funerária','urnas funerárias'], altar:['m','altar','altares'],
  estatua:['f','estátua','estátuas'], pilar:['m','pilar de pedra','pilares de pedra'], banco:['m','banco de madeira','bancos de madeira'],
  mesa:['f','mesa','mesas'], estante:['f','estante','estantes'], cama:['f','cama','camas'], barril:['m','barril','barris'], caixote:['m','caixote','caixotes'],
  bau:['m','baú','baús'], trono:['m','trono','tronos'], braseiro:['m','braseiro aceso','braseiros acesos'], balcao:['m','balcão','balcões'],
  lareira:['f','lareira','lareiras'], rocha:['f','rocha','rochas'], estalagmite:['f','estalagmite','estalagmites'], arvore:['f','árvore','árvores'],
  tronco:['m','tronco caído','troncos caídos'], armas:['m','suporte de armas','suportes de armas'], carroca:['f','carroça','carroças']
};
const NUM_PT = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
function objAmbiente(s, i){
  const l = s && Array.isArray(s.obj) ? s.obj : []; if (!l.length) return '';
  const n = {}; l.forEach(o=>{ n[o.t] = (n[o.t]||0)+1; });
  const itens = Object.entries(n).sort((a,b)=>b[1]-a[1]).map(([t, q])=>{ const g = OBJ_G[t] || ['m', (OBJ[t]||{nome:t}).nome.toLowerCase(), (OBJ[t]||{nome:t}).nome.toLowerCase()];
    const num = q===1 ? (g[0]==='f' ? 'uma' : 'um') : q===2 ? (g[0]==='f' ? 'duas' : 'dois') : q<=10 ? NUM_PT[q] : (g[0]==='f' ? 'várias' : 'vários');
    return num + ' ' + (q===1 ? g[1] : g[2]); });
  const lista = itens.length===1 ? itens[0] : itens.slice(0,-1).join(', ') + ' e ' + itens[itens.length-1];
  const L = lista.charAt(0).toUpperCase() + lista.slice(1), varios = l.length>1, k = (i||0) % 3;
  if (!varios) return [L+' ocupa o lugar.', 'Aqui há '+lista+'.', 'Chama a atenção '+lista+'.'][k];
  return [L+' ocupam o lugar.', 'Pelo espaço, '+lista+'.', 'Aqui há '+lista+'.'][k];
}
/* o que a descrição da sala cita vira objeto no mapa (um de cada) */
const OBJ_TEXTO = [
  [/estátua/i,'estatua','livre',1,1], [/sarcófago/i,'sarcofago','livre',2,1], [/\baltar/i,'altar','centro',2,1], [/\bmesas?\b/i,'mesa','centro',2,1],
  [/estante|prateleira|livros/i,'estante','parede',3,1], [/\btrono/i,'trono','centro',1,1], [/barril|barris|tonéis|tonel/i,'barril','parede',1,1],
  [/caixote|caixas/i,'caixote','livre',1,1], [/\bcamas?\b|catre|beliche/i,'cama','parede',1,2], [/pilar|coluna/i,'pilar','livre',1,1],
  [/\burna/i,'urna','parede',1,1], [/\bbaú/i,'bau','livre',1,1], [/braseiro/i,'braseiro','livre',1,1], [/lareira/i,'lareira','parede',2,1],
  [/\bbancos?\b/i,'banco','livre',2,1], [/árvore|carvalho|salgueiro/i,'arvore','livre',1,1], [/pedregulho|rochedo|\brochas?\b/i,'rocha','livre',1,1],
  [/tronco caído|troncos caídos/i,'tronco','livre',3,1], [/estalagmite/i,'estalagmite','livre',1,1], [/carroça/i,'carroca','livre',3,2], [/balcão/i,'balcao','parede',4,1]
];
/* tamanho padrão de um tipo (para acrescentar à mão) */
function objTam(t){
  for (const l of [...Object.values(OBJ_TEMA), ...Object.values(OBJ_SALA), OBJ_TEXTO.map(x=>x.slice(1))]) for (const e of l) if (e[0]===t && e[1]!=='pilares') return [e[2]||1, e[3]||1];
  return [1, 1];
}
/* cabe o objeto k da sala i em (nx, ny)? dentro da sala, no chão, sem encostar em outro objeto */
function objCabe(d, i, k, nx, ny, w, h){
  const r = d.mapa.rooms[i], s = d.salas[i], o = k!=null ? s.obj[k] : null; if (!r) return false;
  w = w || o.w; h = h || o.h;
  const ob = obstaculos(d), W = d.mapa.w;
  if (o) for (let y=o.y; y<o.y+o.h; y++) for (let x=o.x; x<o.x+o.w; x++) ob.delete(y*W+x);
  for (let y=ny; y<ny+h; y++) for (let x=nx; x<nx+w; x++){
    if (x<r.x || y<r.y || x>=r.x+r.w || y>=r.y+r.h || d.mapa.grid[y*W+x]==='0' || ob.has(y*W+x) || vaoTem(d.mapa, y*W+x)) return false; }
  return true;
}
function objMover(d, i, k, nx, ny){ const s = d.salas[i]; if (!s || !s.obj || !s.obj[k] || !objCabe(d, i, k, nx, ny)) return false; s.obj[k].x = nx; s.obj[k].y = ny; mudouVisao(); return true; }
function objPor(d, i, t){
  const r = d.mapa.rooms[i], s = d.salas[i]; if (!r || !s || !OBJ[t]) return false;
  const [w, h] = objTam(t), cx = r.x + r.w/2, cy = r.y + r.h/2, opc = [];
  for (let y=r.y; y<r.y+r.h; y++) for (let x=r.x; x<r.x+r.w; x++) opc.push({x, y, k:Math.hypot(x+w/2-cx, y+h/2-cy+1.5)});
  opc.sort((a,b)=>a.k-b.k);
  for (const p of opc) for (const [ww, hh] of [[w,h],[h,w]]) if (objCabe(d, i, null, p.x, p.y, ww, hh)){ s.obj = [...(s.obj||[]), {t, x:p.x, y:p.y, w:ww, h:hh}]; mudouVisao(); return true; }
  return false;
}
/* quadro da sala (mestre): lista, apagar um, acrescentar, mover no mapa, trocar/tirar todos */
function objPainel(d, i){
  const s = d.salas[i], l = (s && s.obj) || [], movendo = S.objEdit===i;
  const tema = d.params.tema, primeiro = [...new Set([...(OBJ_SALA[s.tipo]||[]), ...(OBJ_TEMA[tema]||[])].map(e=>e[0]))];
  const tipos = [...primeiro, ...Object.keys(OBJ).filter(t=>!primeiro.includes(t))];
  return `<div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Objetos</h3>
      <button class="btn sm${movendo?' pri':''}" data-act="obj-mover" data-i="${i}" aria-pressed="${movendo}">${movendo?'Parar de mover':'Mover no mapa'}</button></div>
    ${movendo ? '<p class="small" style="margin:6px 0 0;color:var(--gold2)">Arraste os objetos desta sala no mapa (contorno tracejado). Eles ficam dentro da sala e não encostam em outro objeto.</p>' : ''}
    ${l.length ? `<div class="row" style="gap:6px;margin-top:8px">${l.map((o,k)=>`<span class="cond-chip">${h((OBJ[o.t]||{nome:o.t}).nome)} <button class="cmb-x" data-act="obj-del" data-i="${i}" data-k="${k}" aria-label="Apagar ${h((OBJ[o.t]||{nome:o.t}).nome)}">✕</button></span>`).join('')}</div>` : '<p class="small muted" style="margin:6px 0 0">Nenhum objeto nesta sala.</p>'}
    <div class="row" style="gap:6px;margin-top:8px"><select class="btn sm" data-act-change="obj-add" data-i="${i}" aria-label="Acrescentar objeto"><option value="">+ Objeto…</option>${tipos.map(t=>`<option value="${t}">${h(OBJ[t].nome)}</option>`).join('')}</select>
      <button class="btn sm" data-act="obj-trocar" data-i="${i}">Sortear de novo</button>${l.length?`<button class="btn sm" data-act="obj-tirar" data-i="${i}">Tirar todos</button>`:''}</div></div>`;
}
/* desempenho (medido em 2026-12-12: o mapa era ~70% de cada redesenho da aba, 130-200 ms num celular médio):
   a Mesa refaz a tela inteira a cada mudança (PV, rolagem...) e o canvas novo nasce vazio. O último desenho do mapa
   (sem os tokens, que ficam no canvas de cima) fica guardado em MAPA_CACHE com uma chave de tudo o que aparece nele;
   se a chave não mudou, o mapa é só copiado. Qualquer mudança na masmorra, seleção, zoom, tamanho ou papel muda a chave. */
let MAPA_CACHE = null, MAPA_USOS = 0;
function chaveMapa(d, cssW, dpr){
  try { return JSON.stringify([cssW, dpr, isMestre(), S.sel, S.objEdit, S.pteSel||'', d.andar||0, d.params && d.params.tema, d.nevoa, !!(LUZ && LUZ.ativa(d)), d.mapa, d.salas, d.armCorr, d.perCorr, d.armAchCorr, d.perAchCorr]); }
  catch { return null; }
}
function drawMap(d){
  const cv = document.getElementById('mapa'); if (!cv || !d) return;
  const wrap = cv.parentElement, m = d.mapa;
  /* foco: o quadro fica do tamanho normal e o mapa dentro dele 2x ou 3x maior */
  const cel = wrap.closest('.cel-mapa') ? celular() : null;
  const base = wrap.clientWidth; if (!cel) wrap.style.height = S.foco && base ? Math.round(Math.min(base*m.h/m.w, innerHeight*(matchMedia('(max-width:720px)').matches ? .42 : .8)))+'px' : '';
  const cssW = S.foco ? (cel ? cel.largura(base, m, S.foco) : base*S.foco) : S.zoom ? m.w*(m.w>70?12:18) : base; if (!cssW) return; /* mapas antigos (grade menor) continuam com 18 px por quadrado */
  const c = cssW/m.w, cssH = c*m.h, dpr = window.devicePixelRatio||1; if (cel) cel.medir(cssH);
  cv.width = Math.round(cssW*dpr); cv.height = Math.round(cssH*dpr); cv.style.width = cssW+'px'; cv.style.height = cssH+'px';
  const FI = m.fundo && !(S.mt && S.mt.d===d) ? fundoImg(m.fundo) : null; /* fora do editor, a imagem de fundo toma o lugar do desenho */
  let chave = chaveMapa(d, cssW, dpr); if (chave!==null && FI) chave += '|fundo';
  if (chave!==null && MAPA_CACHE && MAPA_CACHE.chave===chave && MAPA_CACHE.cv.width===cv.width && MAPA_CACHE.cv.height===cv.height){
    cv.getContext('2d').drawImage(MAPA_CACHE.cv, 0, 0); MAPA_USOS++; fundoEditor(cv, d, c, dpr); mtRecantosPintar(cv, d, c, dpr); mtImgPintar(cv, d, c, dpr); mtFinasPintar(cv, d, c, dpr); mtParPintar(cv, d, c, dpr); TOK.desenhar(); return; }
  const x = cv.getContext('2d'); x.setTransform(dpr,0,0,dpr,0,0);
  const css = getComputedStyle(document.documentElement), col = n => css.getPropertyValue(n).trim();
  const G = m.grid, oculto = celulasOcultas(d), at = (i,j) => (i<0||j<0||i>=m.w||j>=m.h||(oculto&&oculto.has(j*m.w+i))) ? 0 : +G[j*m.w+i];
  const TA = TEMAS[d.params.tema];
  const TX = TEX[d.params.tema];
  if (FI) desenhaFundo(x, c, cssW, cssH, m, at, FI, m.fundo, col);
  else if (TA && TA.aberto) desenhaAberto(x, c, cssW, cssH, m, at, TA.cores, TX);
  else {
  const cor = n => TX ? TX[{'--rock':'rocha','--hatch':'hach','--wall':'parede','--floorgrid':'grade'}[n]] || col(n) : col(n);
  x.fillStyle = cor('--rock'); x.fillRect(0,0,cssW,cssH);
  if (m.planta) desenhaPlanta(x, c, m, at, TX, cor, col);
  else {
  /* hachura da rocha junto às paredes (com textura: faixa própria do ambiente) */
  if (TX && TX.borda) texBorda(x, c, m, at, TX.borda);
  else {
  x.strokeStyle = cor('--hatch'); x.lineWidth = 1; x.beginPath();
  for(let j=0;j<m.h;j++) for(let i=0;i<m.w;i++){
    if (at(i,j)) continue; let near=false; for(let dy=-1;dy<=1&&!near;dy++) for(let dx=-1;dx<=1;dx++) if (at(i+dx,j+dy)){ near=true; break; }
    if (!near) continue; const px=i*c, py=j*c;
    x.moveTo(px,py+c); x.lineTo(px+c,py);
    x.moveTo(px,py+c/2); x.lineTo(px+c/2,py); x.moveTo(px+c/2,py+c); x.lineTo(px+c,py+c/2);
  }
  x.stroke();
  }
  x.fillStyle = col('--floor');
  for(let j=0;j<m.h;j++) for(let i=0;i<m.w;i++) if (at(i,j)){ if (TX) texCelula(x, c, i, j, TX, 1); else x.fillRect(i*c, j*c, c+.5, c+.5); }
  x.strokeStyle = cor('--floorgrid'); x.lineWidth = 1; x.beginPath();
  if (c >= 5) for(let j=0;j<m.h;j++) for(let i=0;i<m.w;i++) if (at(i,j)) x.rect(i*c+.5, j*c+.5, c-1, c-1); /* quadrados muito pequenos (celular): sem linhas da grade */
  x.stroke();
  /* paredes */
  x.strokeStyle = cor('--wall'); x.lineWidth = Math.max(2, c*.18); x.lineCap='square'; x.beginPath();
  for(let j=0;j<m.h;j++) for(let i=0;i<m.w;i++){
    if (!at(i,j)) continue; const px=i*c, py=j*c;
    if (!at(i,j-1)){ x.moveTo(px,py); x.lineTo(px+c,py); }
    if (!at(i,j+1)){ x.moveTo(px,py+c); x.lineTo(px+c,py+c); }
    if (!at(i-1,j)){ x.moveTo(px,py); x.lineTo(px,py+c); }
    if (!at(i+1,j)){ x.moveTo(px+c,py); x.lineTo(px+c,py+c); }
  }
  x.stroke();
  }
  /* portas */
  const showSecret = isMestre();
  /* iluminação ligada: porta aberta = batentes e a folha encostada na parede (passagem livre) */
  const abertas = LUZ && LUZ.ativa(d) ? new Set(m.abertas||[]) : null;
  const portaAberta = dr => { const cx=dr.x*c+c/2, cy=dr.y*c+c/2, horiz = dr.o==='h', L_ = c*.86, k = Math.max(2, c*.16);
    x.fillStyle = cor('--wall'); x.strokeStyle = '#6b4a2b'; x.lineWidth = Math.max(1.5, c*.14); x.lineCap = 'round'; x.beginPath();
    if (horiz){ x.fillRect(cx-k/2, cy-L_/2-k/2, k, k); x.fillRect(cx-k/2, cy+L_/2-k/2, k, k); x.moveTo(cx, cy-L_/2); x.lineTo(cx+L_*.85, cy-L_/2+k*.6); }
    else { x.fillRect(cx-L_/2-k/2, cy-k/2, k, k); x.fillRect(cx+L_/2-k/2, cy-k/2, k, k); x.moveTo(cx-L_/2, cy); x.lineTo(cx-L_/2+k*.6, cy+L_*.85); }
    x.stroke(); x.lineCap = 'square'; };
  m.doors.forEach(dr=>{
    if (oculto && oculto.has(dr.y*m.w+dr.x)) return;
    /* janela: vidro azul no batente; fechada, cinza com a veneziana em X */
    if (dr.t==='janela'){ const cx = dr.x*c+c/2, cy = dr.y*c+c/2, horiz = dr.o==='h', dw = horiz ? c*.36 : c*.86, dh = horiz ? c*.86 : c*.36;
      x.fillStyle = dr.f ? '#5d6b75' : '#9fd8ec'; x.fillRect(cx-dw/2, cy-dh/2, dw, dh);
      x.strokeStyle = cor('--wall'); x.lineWidth = Math.max(1.5, c*.1); x.strokeRect(cx-dw/2, cy-dh/2, dw, dh); x.lineWidth = Math.max(1, c*.05); x.beginPath();
      if (dr.f){ x.moveTo(cx-dw/2, cy-dh/2); x.lineTo(cx+dw/2, cy+dh/2); x.moveTo(cx+dw/2, cy-dh/2); x.lineTo(cx-dw/2, cy+dh/2); }
      else if (c < 16){ /* quadrado pequeno: só o vidro */ } else if (horiz){ x.moveTo(cx, cy-dh/2); x.lineTo(cx, cy+dh/2); } else { x.moveTo(cx-dw/2, cy); x.lineTo(cx+dw/2, cy); }
      x.stroke(); return; }
    if (abertas && abertas.has(dr.y*m.w+dr.x)){ portaAberta(dr); return; }
    const revelada = !showSecret && dr.t==='secreta' && (m.secretas||[]).some(x=>x.x===dr.x&&x.y===dr.y);
    const cx=dr.x*c+c/2, cy=dr.y*c+c/2, horiz = dr.o==='h'; const dw = horiz? c*.32 : c*.86, dh = horiz? c*.86 : c*.32;
    if (dr.t==='secreta' && !revelada){
      if (m.planta){ x.fillStyle = cor('--wall'); x.fillRect(dr.x*c, dr.y*c, c+.5, c+.5); } /* parede cheia, como as vizinhas */
      x.strokeStyle = cor('--wall'); x.lineWidth = Math.max(2,c*.18); x.beginPath();
      if (horiz){ x.moveTo(cx,dr.y*c); x.lineTo(cx,dr.y*c+c); } else { x.moveTo(dr.x*c,cy); x.lineTo(dr.x*c+c,cy); } x.stroke();
      if (showSecret){ x.fillStyle = col('--sel'); x.font = `700 ${Math.max(8,c*.7)}px ${col('--display')}`; x.textAlign='center'; x.textBaseline='middle'; x.fillText('S', cx + (horiz && !m.planta ? c*.32:0), cy + (horiz || m.planta ? 0:-c*.32)); }
      return;
    }
    x.fillStyle = TX && TX.tons ? TX.tons[0] : col('--floor');
    x.fillRect(cx-dw/2, cy-dh/2, dw, dh);
    x.strokeStyle = cor('--wall'); x.lineWidth = Math.max(1, c*.08); x.strokeRect(cx-dw/2, cy-dh/2, dw, dh);
    if (dr.t==='emperrada' && showSecret){ /* só o mestre vê que a porta está emperrada */ x.beginPath(); x.moveTo(cx-dw/2,cy-dh/2); x.lineTo(cx+dw/2,cy+dh/2); x.stroke(); }
    /* trancada: cadeado dourado em cima da porta */
    if (dr.t==='trancada' && showSecret){ /* só o mestre vê que a porta está trancada */
      const k = Math.max(11, c*.85), bw = k*.78, bh = k*.58, by = cy - bh*.25;
      x.lineWidth = Math.max(1.5, k*.16); x.strokeStyle = '#2a1d10';
      x.beginPath(); x.arc(cx, by, bw*.3, Math.PI, 0); x.stroke();
      x.strokeStyle = '#e0b555'; x.lineWidth = Math.max(1, k*.09); x.beginPath(); x.arc(cx, by, bw*.3, Math.PI, 0); x.stroke();
      x.fillStyle = '#e0b555'; x.fillRect(cx-bw/2, by, bw, bh);
      x.strokeStyle = '#2a1d10'; x.lineWidth = Math.max(1, k*.08); x.strokeRect(cx-bw/2, by, bw, bh);
      x.fillStyle = '#2a1d10'; x.fillRect(cx-k*.05, by+bh*.3, k*.1, bh*.4);
    }
  });
  /* escada na entrada */
  const esc = [m.rooms[0], ...m.rooms.filter((r,i)=>ehEscada(d.salas[i],'descida'))];
  esc.forEach(e=>{ if (!e) return; const sx=(e.x+1)*c, sy=(e.y+1)*c; x.strokeStyle=col('--ink'); x.lineWidth=Math.max(1,c*.08); x.beginPath(); for(let k=0;k<5;k++){ const yy=sy+k*c/5+c*.1; x.moveTo(sx+c*.1,yy); x.lineTo(sx+c*.9,yy); } x.stroke(); });
  }
  /* rios, abismos, lava e pontes (mesa-pontes.js). Com a imagem de fundo, o jogador vê só as pontes (o rio já está na imagem) */
  if (PT()) PT().desenhar(x, c, m, oculto, {sel:isMestre() ? S.pteSel : '', semVao:FI && !isMestre(), alfa:FI ? .45 : 1});
  desenhaFinas(x, c, d, m, oculto, FI, TX ? TX.parede || col('--wall') : col('--wall'), TX && TX.tons ? TX.tons[0] : col('--floor'), col);
  /* objetos das salas (os de salas escondidas não vêm na cópia dos jogadores) */
  if (!FI) d.salas.forEach(s=>{ if (s && Array.isArray(s.obj)) s.obj.forEach(o=>{ if (oculto && oculto.has(o.y*m.w+o.x)) return; desenhaObj(x, c, o); }); });
  if (isMestre() && S.objEdit!=null && S.objEdit===S.sel && d.salas[S.objEdit]){ x.save(); x.strokeStyle = '#e0b555'; x.lineWidth = Math.max(1.5, c*.1); x.setLineDash([4,3]);
    (d.salas[S.objEdit].obj||[]).forEach(o=>x.strokeRect(o.x*c+1, o.y*c+1, o.w*c-2, o.h*c-2)); x.restore(); }
  /* armadilhas: ▲ nos corredores/trilhas e no canto das salas/áreas com armadilha. Só o mestre vê */
  const tri = (gx, gy) => { const cx=(gx+.5)*c, cy=(gy+.5)*c, r=Math.max(5, c*.55);
    x.fillStyle = col('--sel'); x.beginPath(); x.moveTo(cx, cy-r); x.lineTo(cx+r*.9, cy+r*.7); x.lineTo(cx-r*.9, cy+r*.7); x.closePath(); x.fill();
    x.strokeStyle = '#fff4dc'; x.lineWidth = Math.max(1, c*.08); x.stroke(); };
  /* armadilhas no mapa (pedido de 23/12): quadrados; o jogador vê só as encontradas (cópia dos jogadores) */
  if (!isMestre()){
    d.salas.forEach(s=>{ if (s && s.armAchada && armCelOk(m, s.armAchada.cel)) armBloco(x, c, s.armAchada.cel, s.armAchada.desarmada ? 'des' : 'ach'); });
    (d.armAchCorr||[]).forEach(a=>{ if (!a || !armCelOk(m, a.cel) || (oculto && a.cel.some(([i, j])=>oculto.has(j*m.w+i)))) return; armBloco(x, c, a.cel, a.desarmada ? 'des' : 'ach'); });
    [...d.salas.map(s=>s && s.perAchado), ...(d.perAchCorr||[])].forEach(p=>{ if (!p || !armCelOk(m, p.cel)) return; const v = oculto ? p.cel.filter(([i, j])=>!oculto.has(j*m.w+i)) : p.cel; if (v.length) armBloco(x, c, v, p.resolvido ? 'des' : 'ach', true); });
  }
  if (isMestre()){
    void tri;
    armLista(d).forEach(A=>{ if ('ap'.includes(A.k[0]) && !salaVisivel(d, A.sala)) return; armBloco(x, c, A.cel, A.o.desarmada ? 'des' : A.o.achada ? 'ach' : 'esc', armPer(A.k)); });
  }
  /* névoa: para o mestre, as salas que os jogadores ainda não veem ficam escurecidas */
  if (isMestre() && d.nevoa===true) m.rooms.forEach((r,i)=>{ if (!reveladaJog(d,i)){ x.fillStyle = 'rgba(12,10,8,.5)'; x.fillRect(r.x*c, r.y*c, r.w*c, r.h*c); } });
  /* corredores ainda escondidos dos jogadores também ficam escurecidos para o mestre */
  if (isMestre() && d.nevoa===true && m.planta){ const cp = corredoresPlanta(m).comp, rev = new Set(m.corrRev||[]); x.fillStyle = 'rgba(12,10,8,.5)';
    for (let n=0;n<m.w*m.h;n++) if (cp[n]>=0 && !rev.has(cp[n])) x.fillRect((n%m.w)*c, Math.floor(n/m.w)*c, c, c); }
  /* números das salas */
  x.textAlign='center'; x.textBaseline='middle';
  m.rooms.forEach((r,i)=>{
    if (!salaVisivel(d,i) || (FI && !isMestre())) return; /* com fundo, os jogadores veem só a imagem e a grade */
    const fs = Math.max(10, Math.min(c*(m.w>70?2.2:1.1), 22)); x.font = `700 ${fs}px ${col('--display')}`;
    const cx=(r.x+r.w/2)*c, cy=(r.y+r.h/2)*c;
    x.fillStyle = col('--ink'); x.fillText(String(i+1), cx, cy);
    if (S.sel===i){ x.strokeStyle = col('--sel'); x.lineWidth = Math.max(2,c*.2); x.strokeRect(r.x*c+c*.2, r.y*c+c*.2, r.w*c-c*.4, r.h*c-c*.4); }
  });
  /* entrada da masmorra: etiqueta dourada no canto de baixo da sala inicial (andar 1, sala 1; todos veem) */
  /* no editor, a etiqueta acompanha a sala marcada com 🏁 (antes ficava na sala 1 até o Pronto, e parecia que a Entrada não mudava) e o chefe ganha a dele */
  const noEd = S.mt && S.mt.d===d, iEnt = noEd ? m.rooms.findIndex(r=>r.rid===S.mt.ent) : 0, iChe = noEd ? m.rooms.findIndex(r=>r.rid===S.mt.chefe) : -1;
  if (iChe>=0){ const r = m.rooms[iChe], fs = Math.max(8, Math.min(c*.75, 14)); x.font = `700 ${fs}px ${col('--display')}`;
    const tw = x.measureText('👑 Chefe').width + fs*.9, th = fs*1.5, bx = r.x*c + c*.25, by = (r.y+r.h)*c - c*.25 - th;
    x.fillStyle = '#7a2e22'; x.beginPath(); x.roundRect ? x.roundRect(bx, by, tw, th, th/3) : x.rect(bx, by, tw, th); x.fill();
    x.fillStyle = '#fff4dc'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('👑 Chefe', bx+tw/2, by+th/2+fs*.05); }
  if (!(d.andar||0) && iEnt>=0 && m.rooms[iEnt] && salaVisivel(d,iEnt) && !(FI && !isMestre())){ const r = m.rooms[iEnt];
    const fs = Math.max(8, Math.min(c*.75, 14)); x.font = `700 ${fs}px ${col('--display')}`;
    const tw = x.measureText('Entrada').width + fs*.9, th = fs*1.5, bx = r.x*c + c*.25, by = (r.y+r.h)*c - c*.25 - th;
    x.fillStyle = '#e0b555'; x.beginPath(); x.roundRect ? x.roundRect(bx, by, tw, th, th/3) : x.rect(bx, by, tw, th); x.fill();
    x.strokeStyle = '#2a1d10'; x.lineWidth = Math.max(1, c*.08); x.stroke();
    x.fillStyle = '#2a1d10'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('Entrada', bx+tw/2, by+th/2+fs*.05); }
  if (chave!==null){ try { const k = (MAPA_CACHE && MAPA_CACHE.cv) || document.createElement('canvas'); k.width = cv.width; k.height = cv.height; k.getContext('2d').drawImage(cv, 0, 0); MAPA_CACHE = {chave, cv:k}; } catch { MAPA_CACHE = null; } }
  fundoEditor(cv, d, c, dpr); mtRecantosPintar(cv, d, c, dpr); mtImgPintar(cv, d, c, dpr); mtFinasPintar(cv, d, c, dpr); mtParPintar(cv, d, c, dpr); /* imagem de referência do editor: por cima, fora do cache (Fase 2 do mapa-de-imagem) */
  TOK.desenhar(); /* tokens no canvas de cima */
}
/* paredes finas e portas na linha (mesa-paredes.js). Com a imagem de fundo, só o mestre vê (em dourado, por cima da imagem).
   Jogador: o trecho só aparece se algum quadrado vizinho não está escondido; porta secreta fechada parece parede. */
function desenhaFinas(x, c, d, m, oculto, FI, corParede, corChao, col){
  const PW = window.MESA_PAREDES; if (!PW || !PW.tem(m)) return;
  const mestre = isMestre(); if (FI && !mestre) return;
  const W = m.w, H = m.h, esc = (i, j) => i<0 || j<0 || i>=W || j>=H || (oculto && oculto.has(j*W+i));
  const escondida = q => { if (!oculto) return false; const X0 = Math.min(q.x1, q.x2), Y0 = Math.min(q.y1, q.y2);
    if (q.k[0]==='d') return esc(X0, Y0); if (q.k[0]==='h') return esc(X0, Y0-1) && esc(X0, Y0); return esc(X0-1, Y0) && esc(X0, Y0); };
  const ab = LUZ && LUZ.ativa(d) ? new Set(m.abertas||[]) : null, L = PW.pecas(m);
  const linha = (cor, lw) => { x.strokeStyle = cor; x.lineWidth = lw; x.lineCap = 'round'; };
  /* paredes */
  x.save(); linha(FI ? 'rgba(224,181,85,.9)' : corParede, Math.max(2.5, c*.22)); x.beginPath();
  L.forEach(q=>{ if (q.p || q.j != null || escondida(q)) return; x.moveTo(q.x1*c, q.y1*c); x.lineTo(q.x2*c, q.y2*c); });
  x.stroke();
  /* janelas: a parede com o vidro azul no meio */
  const jan = L.filter(q=>q.j != null && !escondida(q)), fJ = q => !!(m.janelas[q.j] && m.janelas[q.j].f);
  if (jan.length){ x.beginPath(); jan.forEach(q=>{ x.moveTo(q.x1*c, q.y1*c); x.lineTo(q.x2*c, q.y2*c); }); x.stroke();
    /* aberta: o vidro azul no meio; fechada: cinza */
    [[false, '#9fd8ec'], [true, '#5d6b75']].forEach(([f, cor])=>{ const qs = jan.filter(q=>fJ(q)===f); if (!qs.length) return;
      linha(cor, Math.max(1, c*.09)); x.beginPath(); qs.forEach(q=>{ x.moveTo(q.x1*c, q.y1*c); x.lineTo(q.x2*c, q.y2*c); }); x.stroke(); }); }
  /* portas na linha */
  L.forEach(q=>{ const p = q.p; if (!p || escondida(q)) return;
    const mx = (q.x1+q.x2)/2*c, my = (q.y1+q.y2)/2*c, deitada = q.y1===q.y2, aberta = ab && ab.has(PW.chaveP(p));
    if (aberta){ /* batentes nas pontas e a folha virada */
      const k = Math.max(2, c*.16); x.fillStyle = FI ? 'rgba(224,181,85,.9)' : corParede;
      x.fillRect(q.x1*c - k/2, q.y1*c - k/2, k, k); x.fillRect(q.x2*c - k/2, q.y2*c - k/2, k, k);
      linha('#6b4a2b', Math.max(1.5, c*.14)); x.beginPath(); x.moveTo(q.x1*c, q.y1*c);
      if (deitada) x.lineTo(q.x1*c + c*.12, q.y1*c - c*.8); else x.lineTo(q.x1*c + c*.8, q.y1*c + c*.12); x.stroke(); return; }
    if (p.t==='secreta' && !(mestre && FI)){
      linha(FI ? 'rgba(224,181,85,.9)' : corParede, Math.max(2.5, c*.22)); x.beginPath(); x.moveTo(q.x1*c, q.y1*c); x.lineTo(q.x2*c, q.y2*c); x.stroke();
      if (mestre){ x.fillStyle = col('--sel'); x.font = `700 ${Math.max(8, c*.6)}px ${col('--display')}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('S', mx + (deitada ? 0 : c*.32), my + (deitada ? -c*.32 : 0)); }
      return; }
    const dw = deitada ? c*.84 : c*.3, dh = deitada ? c*.3 : c*.84;
    x.fillStyle = corChao; x.fillRect(mx - dw/2, my - dh/2, dw, dh);
    x.strokeStyle = FI ? '#e0b555' : corParede; x.lineWidth = Math.max(1, c*.08); x.strokeRect(mx - dw/2, my - dh/2, dw, dh);
    if (mestre && p.t==='secreta'){ x.fillStyle = col('--sel'); x.font = `700 ${Math.max(8, c*.55)}px ${col('--display')}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('S', mx, my); }
    if (mestre && p.t==='emperrada'){ x.beginPath(); x.moveTo(mx - dw/2, my - dh/2); x.lineTo(mx + dw/2, my + dh/2); x.stroke(); }
    if (mestre && p.t==='trancada'){ const k = Math.max(8, c*.5); x.fillStyle = '#e0b555'; x.fillRect(mx - k/2, my - k*.35, k, k*.7); x.strokeStyle = '#2a1d10'; x.lineWidth = Math.max(1, k*.1); x.strokeRect(mx - k/2, my - k*.35, k, k*.7); }
  });
  x.restore();
}
function mapClick(e, d){
  const cv = e.currentTarget, rc = cv.getBoundingClientRect(), m = d.mapa;
  const fx = (e.clientX-rc.left)/rc.width*m.w, fy = (e.clientY-rc.top)/rc.height*m.h, i = Math.floor(fx), j = Math.floor(fy);
  if (S.armMov && isMestre() && S.cur){ armPor(d, S.armMov, i, j); return; } /* armadilha: Mover no mapa */
  if (S.arn && S.arn.tocar && isMestre() && S.cur && arnAberto(d)){ arnTocar(d, i, j); return; } /* pôr armadilha ou perigo no lugar tocado */
  /* ponte: o mestre toca nela e escolhe levantar, baixar ou quebrar */
  { const pt = isMestre() && S.cur && PT() && i>=0 && j>=0 && i<m.w && j<m.h && !(LUZ && LUZ.porTochas()) ? PT().ponteEm(m, j*m.w+i) : null;
    if (pt){ S.pteSel = S.pteSel===pt.i ? '' : pt.i; render(); return; } if (S.pteSel){ S.pteSel = ''; MAPA_CACHE = null; setTimeout(render); } }
  if (LUZ && LUZ.clique(d, i, j, fx, fy)) return; /* iluminação: mestre abre/fecha porta (também a porta na linha) ou põe tocha */
  const idx = m.rooms.findIndex(r => naSala(r, i, j));
  if (idx>=0 && salaVisivel(d,idx)){ if (!(isMestre() && S.cur)) return;
    { const cel = celular(); if (cel){ const r = cel.salaTocada(S.sel===idx); if (r) S.sel = r==='abre' ? idx : null; render(); return; } }
    S.sel = S.sel===idx ? null : idx; render(); const side=document.querySelector('.side'); if (side && window.innerWidth<=920) side.scrollIntoView({behavior:'smooth', block:'start'}); return; }
  /* planta compacta com névoa: o mestre toca num corredor para revelar ou esconder dos jogadores */
  if (idx<0 && m.planta && isMestre() && d.nevoa===true && i>=0 && j>=0 && i<m.w && j<m.h){
    const id = corredoresPlanta(m).comp[j*m.w+i]; if (id<0) return;
    const rev = new Set(m.corrRev||[]); if (rev.has(id)) rev.delete(id); else rev.add(id);
    m.corrRev = [...rev]; mudouVisao();
  }
}

/* ================= telas ================= */
const opt = (v, cur, label) => `<option value="${h(v)}" ${String(v)===String(cur)?'selected':''}>${h(label)}</option>`;
/* gerador (pedido de 02/01): mora em Mestre → Homebrew → Gerador de masmorras. A aba Masmorras fica só com o mapa, e "＋ Nova masmorra"
   (gen-ir) traz para cá. Gerar ou montar à mão leva de volta à aba Masmorras, com a masmorra nova aberta. */
function viewGeradorAba(){
  if (!isMestre()) return '';
  const guia = GUIAZ && GUIAZ.ativo() && !GUIAZ.comMapa();
  return `<div class="mas">${S.notice?`<div class="notice">${S.notice}</div>`:''}<div class="mas-body">${guia ? GUIAZ.view() : (GUIAZ ? GUIAZ.convite() : '') + viewGerador()}</div></div>`;
}
function viewGerador(){
  const p = S.params;
  return `<section class="panel"><div class="form">
    <label class="f">Tema<select id="p-tema" data-p="tema">${temaOpts(p.tema)}</select></label>
    <label class="f">Tamanho<select id="p-tamanho" data-p="tamanho">${Object.entries(SIZES).map(([k,z])=>opt(k,p.tamanho,z.nome)).join('')}</select></label>
    <label class="f">Nível do grupo<select id="p-nivel" data-p="nivel">${Array.from({length:20},(_,i)=>opt(i+1,p.nivel,'Nível '+(i+1))).join('')}</select></label>
    <label class="f">Personagens<select id="p-jog" data-p="jogadores">${Array.from({length:8},(_,i)=>opt(i+1,p.jogadores,(i+1)+(i?' personagens':' personagem'))).join('')}</select></label>
    <label class="f">Ritmo dos combates<select id="p-ritmo" data-p="ritmo">${opt('leve',p.ritmo,'Leve')}${opt('padrao',p.ritmo,'Equilibrado')}${opt('pesado',p.ritmo,'Pesado')}</select></label>
    <label class="f">Andares<select id="p-andares" data-p="andares" ${TEMAS[p.tema]&&TEMAS[p.tema].aberto?'disabled title="Campo aberto tem um andar só"':''}>${Array.from({length:MAX_ANDARES},(_,i)=>opt(i+1,TEMAS[p.tema]&&TEMAS[p.tema].aberto?1:(p.andares||1),(i+1)+(i?' andares':' andar'))).join('')}</select></label>
    <label class="f">Itens mágicos<select id="p-itens" data-p="itens">${Object.entries(ITEM_QTD).map(([k,q])=>opt(k,p.itens||'normal',q.nome)).join('')}</select></label>
    ${RIOS[p.tema] ? `<label class="f">Rios e pontes<select id="p-rios" data-p="rios">${Object.entries(RIOS_OP).map(([k,t])=>opt(k,p.rios||'tema',t)).join('')}</select></label>` : ''}
    <label class="f">Semente (opcional)<input id="p-semente" data-p="semente" value="${h(p.semente)}" placeholder="aleatória" autocomplete="off"></label>
    <label class="f wide">Nome (opcional)<input id="p-nome" data-p="nome" value="${h(p.nome)}" placeholder="gerado com o tema" autocomplete="off"></label>
    ${grupoForm()}
    <button class="btn pri" data-act="gerar">${S.genArm?'Gerar e descartar alterações':'Gerar masmorra'}</button>
    <button class="btn" data-act="mt-nova" title="Desenhar a planta na grade, como no mapa do mundo">${S.mtArm?'Montar e descartar alterações':'✏️ Montar à mão'}</button>
  </div>${(+p.andares||1)>1 && !(TEMAS[p.tema]&&TEMAS[p.tema].aberto) ? `<p class="muted small" style="margin:10px 0 0">${+p.andares} andares: cada um tem o tamanho escolhido, ligados por escadas. Quanto mais fundo, mais difícil: cada andar abaixo do primeiro conta como 1 nível a mais para encontros, armadilhas e tesouro (${Array.from({length:+p.andares},(_,k)=>'andar '+(k+1)+': nível '+Math.min(20,(+p.nivel||1)+k)).join(', ')}). O chefe fica no último andar.</p>` : ''}${grupoInfo()}${S.genArm?'<p class="dirty" style="margin:10px 0 0">A masmorra aberta tem alterações não salvas. Clique de novo para gerar outra mesmo assim.</p>':''}</section>`;
}
/* ---- grupo das fichas (Mesa) ---- */
const numBR = n => String(Math.round(n*10)/10).replace('.', ',');
function grupoForm(){
  if (!isMestre()) return '';
  const camp = S.params.campanha||'', camps = M.campanhas(), g = M.grupo(camp);
  return `<label class="f">Grupo das fichas<select id="p-campanha" data-p="campanha">${opt('',camp,'Todos os ativos')}${[...new Set([...camps, ...(camp?[camp]:[])])].map(c=>opt(c,camp,c)).join('')}</select></label>
    <button class="btn" data-act="usar-grupo" ${g.length?'':'disabled'}>Usar nível e quantidade</button>`;
}
function grupoInfo(){
  if (!isMestre()) return '';
  const g = M.grupo(S.params.campanha||'');
  if (!g.length) return `<p class="muted small grupo-info">Nenhuma ficha ativa de jogador${S.params.campanha?' nesta campanha':''} ainda. O painel de vida nas salas usa estas fichas.</p>`;
  const media = g.reduce((t,c)=>t+c.nivel,0)/g.length;
  return `<p class="muted small grupo-info">Grupo: ${g.map(c=>h(c.nome)+' ('+c.nivel+')').join(', ')} · nível médio ${numBR(media)}${g.length>8?' · o gerador conta no máximo 8 personagens':''}. A masmorra gerada guarda este grupo para o painel de vida.</p>`;
}
function grupoHtml(d, edit){
  const camp = (d.params && d.params.campanha) || '';
  const extras = (d.params && d.params.extras) || [], fora = (d.params && d.params.fora) || [], g = M.grupo(camp, extras, fora), camps = M.campanhas();
  const sel = edit && (camps.length || camp) ? `<select class="btn sm" data-act-change="grupo" aria-label="Grupo desta masmorra">${opt('',camp,'Todos os ativos')}${[...new Set([...camps, ...(camp?[camp]:[])])].map(c=>opt(c,camp,c)).join('')}</select>` : '';
  const tirar = c => edit ? `<button class="btn sm" data-act="grupo-tirar" data-id="${h(c.id)}" aria-label="Tirar ${h(c.nome)} do grupo">Tirar do grupo</button>` : '';
  const lista = g.length ? g.map(c=>{
    if (c.segredo) return `<div class="pvc"><div class="row" style="justify-content:space-between"><span>${h(c.nome)}</span><span class="chip t-vazia">Ficha do mestre</span></div></div>`;
    const r = c.max ? Math.max(0,Math.min(1,c.pv/c.max)) : 0;
    return `<div class="pvc"><div class="row" style="justify-content:space-between">
        <span>${edit?`<button class="rl" data-act="abrir-ficha" data-id="${h(c.id)}">${h(c.nome)}</button>`:h(c.nome)} <span class="muted small">${h(c.classe)} ${c.nivel} · CA ${c.ca}</span>${edit&&c.oculta?' <span class="chip t-vazia" title="Os jogadores veem só o nome desta ficha">Jogadores veem só o nome</span>':''}${edit&&c.extra&&!c.oculta?' <span class="chip t-vazia">Incluída</span>':''}</span>
        <span class="num">${c.pv}/${c.max}${c.temp?` <span class="small" style="color:var(--blue)">+${c.temp}</span>`:''}${c.pv===0?' <span class="chip t-chefe">Caído</span>':''}</span></div>
      ${(c.cond&&c.cond.length)||c.ex ? `<div class="row" style="gap:4px;margin:4px 0">${(c.cond||[]).map(x=>`<span class="cond-chip" title="${h(x.nome)}">${x.ico} ${h(x.nome)}</span>`).join('')}${c.ex?`<span class="cond-chip ex">😩 Exaustão ${c.ex}</span>`:''}</div>` : ''}
      <div class="pvbar"><i style="width:${r*100}%;background:${c.cor}"></i></div>
      ${edit?`<div class="row"><input id="pvn-${h(c.id)}" type="number" min="1" inputmode="numeric" placeholder="Qtd." aria-label="Pontos para ${h(c.nome)}" style="width:80px">
        <button class="btn sm danger" data-act="pv" data-mode="dano" data-id="${h(c.id)}">Dano</button><button class="btn sm" data-act="pv" data-mode="cura" data-id="${h(c.id)}" ${(c.cond||[]).some(x=>x.k==='semcura')?'disabled title="Sem cura"':''}>Cura</button><button class="btn sm" data-act="pv" data-mode="temp" data-id="${h(c.id)}">Temporários</button>${tirar(c)}</div>`:''}</div>`; }).join('')
    : `<p class="muted small" style="margin:0">${camp?'Nenhuma ficha ativa nesta campanha.':'Nenhuma ficha ativa de jogador ainda.'}</p>`;
  const cand = edit ? M.candidatos(camp, extras, fora) : [];
  const incluir = edit && cand.length ? `<div class="row" style="margin-top:12px"><select class="btn sm" data-act-change="grupo-incluir" aria-label="Incluir personagem no grupo"><option value="">Incluir personagem no grupo…</option>${cand.map(c=>`<option value="${h(c.id)}">${h(c.rotulo)}</option>`).join('')}</select></div>` : '';
  return `<div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Grupo · pontos de vida</h3>${sel}</div><div class="pvlist">${lista}</div>${incluir}${edit ? tesTodosHtml(d) : ''}</div>`;
}
/* "📦 Mandar o tesouro de N salas para o baú do grupo" (pedido de 25/12): salas deste andar com tesouro que ainda não foi para o baú,
   só as que os jogadores já veem (com a névoa ligada, as reveladas; secreta só depois de achada: reveladaJog) */
const tesPendentes = d => d.salas.map((s, i) => i).filter(i => { const t = d.salas[i].tesouro;
  return !!t && !t.bau && (String(t.moedas || '').trim() || (t.itens || []).length) && reveladaJog(d, i); });
function tesTodosHtml(d){
  if (!M.saque || !d.salas) return '';
  const L = tesPendentes(d), W_ = palavras(d), camp = (d.params && d.params.campanha) || '';
  if (!L.length) return '';
  return `<div class="row" style="margin-top:12px;gap:6px;align-items:center"><button class="btn sm" data-act="tes-bau-todos" ${S.tesTodos ? 'disabled' : ''}>📦 Mandar o tesouro de ${L.length} ${L.length > 1 ? W_.p : W_.s}${d.andares ? ' deste andar' : ''} para o baú do grupo${camp ? ' ' + h(camp) : ''}</button>
    ${d.nevoa === true ? `<span class="muted small">Só ${W_.p} já reveladas aos jogadores.</span>` : ''}</div>`;
}
/* palavras do mapa: masmorra (sala, corredor) ou campo aberto (área, trilha) */
const palavras = d => TEMAS[d.params.tema]?.palavras || (TEMAS[d.params.tema] && TEMAS[d.params.tema].aberto ? {s:'área', S:'Área', p:'áreas', P:'Áreas', c:'trilha', cs:'trilhas'} : {s:'sala', S:'Sala', p:'salas', P:'Salas', c:'corredor', cs:'corredores'});
function temaOpts(cur){
  const g = (ab, urb) => Object.entries(TEMAS).filter(([,t])=>!!t.aberto===ab && !!t.urbano===urb).map(([k,t])=>opt(k,cur,t.nome)).join('');
  return `<optgroup label="Masmorras">${g(false,false)}</optgroup><optgroup label="Cidade e prédios">${g(false,true)}</optgroup><optgroup label="Campo aberto">${g(true,false)}</optgroup>`;
}
function legenda(d, edit){
  const W_ = palavras(d), arm = (edit && ((d.armCorr||[]).length || d.salas.some(s=>s.armadilha)) ? ' · ▲ = armadilha (tracejada = escondida; os jogadores só veem as encontradas)' : '')
    + (edit && ((d.perCorr||[]).length || d.salas.some(s=>s.perigo)) ? ' · ◆ verde = área de perigo (tracejada = escondida; os jogadores só veem as encontradas)' : '')
    + (edit && d.nevoa===true ? ` · ${W_.s} escurecida = os jogadores ainda não veem` : '');
  return TEMAS[d.params.tema] && TEMAS[d.params.tema].aberto
    ? `1 quadrado = 1,5 m · toque numa ${W_.s} para ver os detalhes${arm}`
    : `1 quadrado = 1,5 m · toque numa ${W_.s} para ver os detalhes${edit?' · S = porta secreta · cadeado = porta trancada · traço = porta emperrada':''}${arm}`;
}
/* ===== armadilhas no mapa (pedido de 23/12): cada armadilha ocupa quadrados (cel = [[x, y], ...]) =====
   Sem cel gravado, o QG calcula sozinho a partir do mapa (sempre o mesmo resultado; vale também para masmorras antigas):
   sala = no meio do caminho entre as entradas da sala, de través (2 quadrados), fosso/poço/alçapão = 2×2, "mexer no tesouro" = o baú;
   corredor = o quadrado já sorteado (+1 seguindo o corredor, se for fosso). O mestre move e muda o tamanho (grava cel).
   Mestre vê todas (tracejada = escondida, laranja = encontrada, cinza = desarmada); jogador vê só as encontradas (cópia: armAchada.cel, armAchCorr).
   Token de personagem que passa por uma escondida e armada para nela e o mestre recebe o aviso, com o botão de rolar (decisão de 23/12). */
const ARM_FOSSO = /fosso|po[cç]o|al[cç]ap|buraco|abismo|desab|desmoron|piso falso|areia movedi|rede|jaula|esmag/i;
const ARM_TAMS = [[1,1],[2,1],[1,2],[2,2],[3,1],[1,3],[3,3],[3,2],[2,3],[4,2],[2,4],[4,3],[3,4],[4,4]];
/* perigos (pedido de 28/12) funcionam como as armadilhas, com as chaves p<sala> e q<n>. Diferenças: o padrão é uma área (2×2, ou 3×3 em sala grande),
   e o perigo encontrado continua valendo: avisa quem entra (sem parar o token) e quem começa o turno nele, até o mestre marcar como resolvido. */
const armPer = k => k[0]==='p' || k[0]==='q';
const armObj = (d, k) => { const n = +String(k).slice(1); return k[0]==='a' ? (d.salas[n]||{}).armadilha || null : k[0]==='c' ? (d.armCorr||[])[n] || null : k[0]==='p' ? (d.salas[n]||{}).perigo || null : k[0]==='q' ? (d.perCorr||[])[n] || null : null; };
const PER_MAX = 200; /* quadrados de um perigo pintado à mão */
const armCelOk = (m, cel) => Array.isArray(cel) && cel.length>0 && cel.length<=PER_MAX && cel.every(p=>Array.isArray(p) && Number.isInteger(p[0]) && Number.isInteger(p[1]) && p[0]>=0 && p[1]>=0 && p[0]<m.w && p[1]<m.h && m.grid[p[1]*m.w+p[0]]!=='0' && !vaoTem(m, p[1]*m.w+p[0]));
function armPadraoSala(d, i){
  const m = d.mapa, r = m.rooms[i], s = d.salas[i], o = s && s.armadilha; if (!r || !o) return [];
  const W = m.w, dentro = (x, y) => naSala(r, x, y), portas = new Set((m.doors||[]).map(p=>p.y*W+p.x)), objs = new Set();
  (s.obj||[]).forEach(b=>{ for (let j=0;j<(b.h||1);j++) for (let k=0;k<(b.w||1);k++) objs.add((b.y+j)*W+b.x+k); });
  Object.keys(m.vaos||{}).forEach(n=>objs.add(+n));
  const livre = (x, y) => dentro(x, y) && m.grid[y*W+x]!=='0' && !portas.has(y*W+x) && !objs.has(y*W+x);
  if (/tesouro|ba[uú]|cofre/i.test(o.gatilho||'')){ const b = (s.obj||[]).find(b=>/ba[uú]|cofre|tesouro|chest/i.test(String(b.t||b.tipo||b.nome||''))); if (b) return [[b.x, b.y]]; }
  /* entradas: quadrados da sala encostados em chão de fora (porta ou corredor) */
  const ent = [];
  for (let y=r.y;y<r.y+r.h;y++) for (let x=r.x;x<r.x+r.w;x++){ if (!dentro(x, y) || m.grid[y*W+x]==='0') continue;
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a = x+dx, b = y+dy; if (a<0||b<0||a>=W||b>=m.h||dentro(a, b)||m.grid[b*W+a]==='0') continue; ent.push([x, y, dx, dy]); break; } }
  let alvo = [r.x + Math.floor((r.w-1)/2), r.y + Math.floor((r.h-1)/2)], dir = ent.length ? [ent[0][2], ent[0][3]] : [1, 0];
  if (ent.length>=2){
    const e0 = ent[0], e1 = ent.slice(1).sort((p, q)=>(Math.abs(q[0]-e0[0])+Math.abs(q[1]-e0[1]))-(Math.abs(p[0]-e0[0])+Math.abs(p[1]-e0[1])))[0];
    const ini = e0[1]*W+e0[0], fim = e1[1]*W+e1[0], prev = new Map([[ini, -1]]), fila = [ini];
    while (fila.length && !prev.has(fim)){ const c = fila.shift(), x = c%W, y = (c-x)/W;
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a = x+dx, b = y+dy, n = b*W+a; if (prev.has(n) || !dentro(a, b) || m.grid[n]==='0' || objs.has(n)) continue; prev.set(n, c); fila.push(n); } }
    if (prev.has(fim)){ const cam = []; for (let c=fim; c!==-1; c=prev.get(c)) cam.push(c); cam.reverse();
      const k = Math.floor(cam.length/2), a = cam[Math.max(0, k-1)], b = cam[Math.min(cam.length-1, k+1)];
      alvo = [cam[k]%W, Math.floor(cam[k]/W)]; dir = [Math.sign((b%W)-(a%W)), Math.sign(Math.floor(b/W)-Math.floor(a/W))]; }
  }
  const [w, hh] = ARM_FOSSO.test((o.nome||'')+' '+(o.gatilho||'')) ? [2, 2] : dir[0] && !dir[1] ? [1, 2] : [2, 1];
  const tenta = (x0, y0, w0, h0) => { const cel = []; for (let j=0;j<h0;j++) for (let k=0;k<w0;k++){ if (!livre(x0+k, y0+j)) return null; cel.push([x0+k, y0+j]); } return cel; };
  for (const [ox, oy] of [[0,0],[-1,0],[0,-1],[-1,-1]]){ const cel = tenta(alvo[0]+ox, alvo[1]+oy, w, hh); if (cel) return cel; }
  for (const [ox, oy] of [[0,0],[-1,0],[0,-1]]){ const cel = tenta(alvo[0]+ox, alvo[1]+oy, hh, w); if (cel) return cel; }
  if (livre(alvo[0], alvo[1])) return [alvo];
  let melhor = null; for (let y=r.y;y<r.y+r.h;y++) for (let x=r.x;x<r.x+r.w;x++) if (livre(x, y)){ const dd = Math.abs(x-alvo[0])+Math.abs(y-alvo[1]); if (!melhor || dd<melhor[2]) melhor = [x, y, dd]; }
  return melhor ? [[melhor[0], melhor[1]]] : [];
}
function armPadraoCorr(d, o){
  const m = d.mapa, W = m.w; if (!Number.isInteger(o.x) || !Number.isInteger(o.y)) return [];
  const cel = [[o.x, o.y]];
  if (ARM_FOSSO.test((o.nome||'')+' '+(o.gatilho||''))){ const ps = new Set((m.doors||[]).map(p=>p.y*W+p.x));
    for (const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){ const a = o.x+dx, b = o.y+dy; if (a>=0 && b>=0 && a<W && b<m.h && m.grid[b*W+a]==='2' && !ps.has(b*W+a)){ cel.push([a, b]); break; } } }
  return cel;
}
/* área padrão do perigo: a maior que couber, o mais perto possível do meio da sala, sem porta, objeto, vão nem quadrado da armadilha da sala */
function perPadraoSala(d, i){
  const m = d.mapa, r = m.rooms[i], s = d.salas[i], W = m.w; if (!r || !s) return [];
  const nao = new Set((m.doors||[]).map(p=>p.y*W+p.x)); Object.keys(m.vaos||{}).forEach(n=>nao.add(+n));
  (s.obj||[]).forEach(b=>{ for (let j=0;j<(b.h||1);j++) for (let k=0;k<(b.w||1);k++) nao.add((b.y+j)*W+b.x+k); });
  if (s.armadilha) armCel(d, 'a'+i).forEach(([x, y])=>nao.add(y*W+x));
  const livre = (x, y) => naSala(r, x, y) && m.grid[y*W+x]!=='0' && !nao.has(y*W+x);
  for (const n of r.w*r.h>=30 ? [3, 2, 1] : [2, 1]){ let bom = null;
    for (let y=r.y;y+n<=r.y+r.h;y++) for (let x=r.x;x+n<=r.x+r.w;x++){
      const dd = Math.abs(x+n/2-r.x-r.w/2)+Math.abs(y+n/2-r.y-r.h/2); if (bom && dd>=bom.dd) continue;
      const cel = []; for (let b=0;b<n;b++) for (let a=0;a<n;a++) if (livre(x+a, y+b)) cel.push([x+a, y+b]);
      if (cel.length===n*n) bom = {dd, cel}; }
    if (bom) return bom.cel; }
  return [];
}
/* corredor: o quadrado sorteado e o vizinho do corredor */
function perPadraoCorr(d, o){
  const m = d.mapa, W = m.w; if (!Number.isInteger(o.x) || !Number.isInteger(o.y)) return [];
  const nao = new Set((m.doors||[]).map(p=>p.y*W+p.x)), cel = [[o.x, o.y]]; (d.armCorr||[]).forEach((a, n)=>{ if (a) armCel(d, 'c'+n).forEach(([x, y])=>nao.add(y*W+x)); });
  for (const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){ const a = o.x+dx, b = o.y+dy; if (a>=0 && b>=0 && a<W && b<m.h && m.grid[b*W+a]==='2' && !nao.has(b*W+a) && !vaoTem(m, b*W+a)){ cel.push([a, b]); break; } }
  return cel;
}
const ARM_CACHE = new WeakMap();
function armCel(d, k){
  const o = armObj(d, k); if (!o || !d.mapa) return [];
  if (armCelOk(d.mapa, o.cel)) return o.cel;
  const s = 'ap'.includes(k[0]) ? d.salas[+k.slice(1)] : null, ch = (armPer(k) ? JSON.stringify(s ? s.armadilha ? armCel(d, 'a'+k.slice(1)) : 0 : (d.armCorr||[]).map((a, n)=>a ? armCel(d, 'c'+n) : 0))+JSON.stringify(d.mapa.vaos||0) : '')+ k+'|'+(o.nome||'')+'|'+(o.gatilho||'')+'|'+(s ? JSON.stringify(s.obj||[]) : o.x+','+o.y)+'|'+(d.mapa.doors||[]).length+'|'+(d.mapa.rooms||[]).length;
  let C = ARM_CACHE.get(d.mapa); if (!C){ C = new Map(); ARM_CACHE.set(d.mapa, C); }
  if (!C.has(ch)) C.set(ch, k[0]==='p' ? perPadraoSala(d, +k.slice(1)) : k[0]==='q' ? perPadraoCorr(d, o) : k[0]==='a' ? armPadraoSala(d, +k.slice(1)) : armPadraoCorr(d, o));
  return C.get(ch);
}
function armLista(d){
  if (!d || !d.mapa) return [];
  const out = [];
  (d.salas||[]).forEach((s, i)=>{ if (s && s.armadilha && d.mapa.rooms[i]) out.push({k:'a'+i, o:s.armadilha, cel:armCel(d, 'a'+i), sala:i}); });
  (d.armCorr||[]).forEach((a, n)=>{ if (a) out.push({k:'c'+n, o:a, cel:armCel(d, 'c'+n), sala:(a.salas||[])[0] ? a.salas[0]-1 : null}); });
  (d.salas||[]).forEach((s, i)=>{ if (s && s.perigo && d.mapa.rooms[i]) out.push({k:'p'+i, o:s.perigo, cel:armCel(d, 'p'+i), sala:i}); });
  (d.perCorr||[]).forEach((a, n)=>{ if (a) out.push({k:'q'+n, o:a, cel:armCel(d, 'q'+n), sala:(a.salas||[])[0] ? a.salas[0]-1 : null}); });
  return out;
}
/* quadrados das armadilhas escondidas e armadas do andar aberto (para o módulo dos tokens, só no QG do mestre): índice → chave */
function armOcultas(d, cid){
  const M_ = new Map(); if (!isMestre() || !d || !d.mapa) return M_;
  /* cid: sem as que o mestre marcou "Não disparou" para esse personagem nem as que já têm aviso dele esperando */
  const fora = k => cid && ((S.armIgn||new Set()).has(d.id+'|'+(d.andar||0)+'|'+k+'|'+cid) || (S.armAv||[]).some(a=>a.mid===d.id && a.k===k && a.cid===cid));
  armLista(d).forEach(A=>{ if (A.o.achada || A.o.desarmada || (A.sala!=null && 'ap'.includes(A.k[0]) && !salaVisivel(d, A.sala)) || fora(A.k)) return; A.cel.forEach(([x, y])=>{ if (!M_.has(y*d.mapa.w+x)) M_.set(y*d.mapa.w+x, A.k); }); });
  return M_;
}
/* perigos encontrados e ainda valendo do andar aberto: índice → chave (o módulo dos tokens avisa quem entra) */
function perVistos(d){
  const M_ = new Map(); if (!isMestre() || !d || !d.mapa) return M_;
  armLista(d).forEach(A=>{ if (armPer(A.k) && A.o.achada && !A.o.desarmada) A.cel.forEach(([x, y])=>M_.set(y*d.mapa.w+x, A.k)); });
  return M_;
}
/* o turno do personagem começou em cima de um perigo cujo efeito vale para quem "começa o turno" ali */
function perTurno(mid, cid){
  const d = S.cur; if (!isMestre() || !d || d.id!==mid || !d.mapa) return;
  const t = TOK.lista().find(x=>x.pj && x.cid===cid), k = t && perVistos(d).get(t.y*d.mapa.w+t.x), o = k && armObj(d, k);
  if (o && /come[cç]ar? (o|seu) turno/i.test(o.efeito||'')) armPisou(d, t, k, true);
}
function armBloco(x, c, cel, est, per){
  if (!cel || !cel.length) return;
  const cor = est==='des' ? ['rgba(140,140,140,.28)', '#9a9a9a'] : per ? est==='esc' ? ['rgba(63,143,74,.24)', '#3f8f4a'] : ['rgba(120,200,70,.38)', '#7fc84a'] : est==='esc' ? ['rgba(190,50,40,.22)', '#d0483a'] : est==='ach' ? ['rgba(230,140,40,.34)', '#e8902e'] : ['rgba(140,140,140,.28)', '#9a9a9a'];
  x.save(); x.fillStyle = cor[0]; x.strokeStyle = cor[1]; x.lineWidth = Math.max(1, c*.09);
  const S_ = new Set(cel.map(([i, j])=>i+','+j));
  cel.forEach(([i, j])=>x.fillRect(i*c, j*c, c, c));
  if (est==='esc') x.setLineDash([Math.max(2, c*.22), Math.max(2, c*.14)]);
  x.beginPath();
  cel.forEach(([i, j])=>{ if (!S_.has(i+','+(j-1))){ x.moveTo(i*c, j*c); x.lineTo(i*c+c, j*c); } if (!S_.has(i+','+(j+1))){ x.moveTo(i*c, j*c+c); x.lineTo(i*c+c, j*c+c); }
    if (!S_.has((i-1)+','+j)){ x.moveTo(i*c, j*c); x.lineTo(i*c, j*c+c); } if (!S_.has((i+1)+','+j)){ x.moveTo(i*c+c, j*c); x.lineTo(i*c+c, j*c+c); } });
  x.stroke(); x.setLineDash([]);
  /* ícone no canto do primeiro quadrado (o meio da sala costuma ter o número da sala) */
  const [i0, j0] = cel[0], r = Math.max(3.5, c*.22), cx = i0*c + r*1.15 + 1, cy = j0*c + r*1.1 + 1;
  if (est==='des'){ x.strokeStyle = '#e4e4e4'; x.lineWidth = Math.max(1.5, c*.1); x.beginPath(); x.moveTo(cx-r*.7, cy); x.lineTo(cx-r*.15, cy+r*.55); x.lineTo(cx+r*.75, cy-r*.6); x.stroke(); }
  else if (per){ x.fillStyle = cor[1]; x.beginPath(); x.moveTo(cx, cy-r); x.lineTo(cx+r*.85, cy); x.lineTo(cx, cy+r); x.lineTo(cx-r*.85, cy); x.closePath(); x.fill(); x.strokeStyle = '#fff4dc'; x.lineWidth = Math.max(1, c*.06); x.stroke(); }
  else { x.fillStyle = cor[1]; x.beginPath(); x.moveTo(cx, cy-r); x.lineTo(cx+r*.9, cy+r*.7); x.lineTo(cx-r*.9, cy+r*.7); x.closePath(); x.fill(); x.strokeStyle = '#fff4dc'; x.lineWidth = Math.max(1, c*.06); x.stroke(); }
  x.restore();
}
/* mover (o mestre toca no quadrado de cima à esquerda) e tamanho */
function armPor(d, k, i, j){
  const o = armObj(d, k); S.armMov = null; if (!o) return;
  const cel0 = armCel(d, k), xs = cel0.map(p=>p[0]), ys = cel0.map(p=>p[1]);
  /* a forma vai junto (o perigo pode ter sido pintado quadrado por quadrado) */
  const cel = cel0.length ? cel0.map(([x, y])=>[x-Math.min(...xs)+i, y-Math.min(...ys)+j]) : [[i, j]];
  if (!armCelOk(d.mapa, cel)){ M.toast((armPer(k) ? 'O perigo' : 'A armadilha')+' não cabe aí: todos os quadrados precisam ser chão.'); render(); return; }
  o.cel = cel; if (k[0]==='c' || k[0]==='q'){ o.x = cel[0][0]; o.y = cel[0][1]; if (d.mapa.grid[o.y*d.mapa.w+o.x]==='2') o.salas = corrSalas(d, o.x, o.y); } mudouVisao();
}
function armTamanho(d, k, v){
  const o = armObj(d, k), t = ARM_TAMS[+v]; if (!o || !t) return;
  const cel0 = armCel(d, k), x0 = cel0.length ? Math.min(...cel0.map(p=>p[0])) : 0, y0 = cel0.length ? Math.min(...cel0.map(p=>p[1])) : 0, cel = [];
  for (let b=0;b<t[1];b++) for (let a=0;a<t[0];a++) cel.push([x0+a, y0+b]);
  if (!armCelOk(d.mapa, cel)){ M.toast(`Desse tamanho não cabe aqui. Mova ${armPer(k) ? 'o perigo' : 'a armadilha'} para um lugar com mais chão e tente de novo.`); render(); return; }
  o.cel = cel; mudouVisao();
}
/* ---- pintar o perigo quadrado por quadrado (pedido de 30/12) ----
   S.armPin = {k, ch}: enquanto está ligado, o mapa é do pincel. O primeiro quadrado do traço decide: vazio = o traço põe, pintado = o traço tira.
   O mapa muda na hora; grava ao soltar. S.pinHist = as formas de antes (Desfazer). */
const PIN = {t:null, raf:0};
const pinOn = d => !!(S.armPin && isMestre() && !S.mt && d && d===S.cur && S.armPin.ch===arnCh(d) && armPer(S.armPin.k) && armObj(d, S.armPin.k));
const pinCel = (x, y) => { const cv = document.getElementById('mapa'), m = S.cur.mapa, r = cv.getBoundingClientRect(); return [Math.floor((x-r.left)/r.width*m.w), Math.floor((y-r.top)/r.height*m.h)]; };
function pinPor(i, j, ini){
  const T = PIN.t, m = S.cur.mapa, n = j*m.w+i; if (i<0 || j<0 || i>=m.w || j>=m.h) return;
  if (!T.poe){ if (!T.S.has(n)) return; if (T.S.size===1){ if (!T.avisou){ T.avisou = true; M.toast('O perigo precisa de pelo menos 1 quadrado. Para apagar tudo, use Tirar.'); } return; } T.S.delete(n); T.mudou = true; return; }
  if (T.S.has(n)) return;
  if (m.grid[n]==='0' || vaoTem(m, n)){ if (ini) M.toast('Aí não é chão: pinte dentro das salas e dos corredores.'); return; }
  if (T.S.size>=PER_MAX){ if (!T.avisou){ T.avisou = true; M.toast('No máximo '+PER_MAX+' quadrados.'); } return; }
  T.S.add(n); T.mudou = true;
}
function pinIni(x, y){
  if (PIN.t) return; const d = S.cur, [i, j] = pinCel(x, y), W = d.mapa.w, S_ = new Set(armCel(d, S.armPin.k).map(([a, b])=>b*W+a));
  PIN.t = {k:S.armPin.k, S:S_, antes:[...S_], poe:!S_.has(j*W+i), ult:[i, j], mudou:false}; pinPor(i, j, true); pinDesenha();
}
function pinMexe(x, y){
  const T = PIN.t; if (!T || !S.cur) return; const [i, j] = pinCel(x, y), [a, b] = T.ult, n = Math.max(Math.abs(i-a), Math.abs(j-b)); if (!n) return;
  for (let q=1;q<=n;q++) pinPor(Math.round(a+(i-a)*q/n), Math.round(b+(j-b)*q/n)); /* dedo rápido não pula quadrado */
  T.ult = [i, j]; pinDesenha();
}
const pinLista = S_ => { const W = S.cur.mapa.w; return [...S_].sort((a, b)=>a-b).map(n=>[n%W, Math.floor(n/W)]); };
function pinDesenha(){
  if (PIN.raf || !PIN.t || !PIN.t.mudou) return;
  PIN.raf = requestAnimationFrame(()=>{ PIN.raf = 0; const T = PIN.t, o = T && S.cur && armObj(S.cur, T.k); if (!o) return; o.cel = pinLista(T.S); drawMap(S.cur); const e = document.getElementById('pin-n'); if (e) e.textContent = pinN(o.cel.length); });
}
const pinN = n => n+(n===1 ? ' quadrado' : ' quadrados');
function pinGrava(d, k, cel){
  const o = armObj(d, k); if (!o) return; o.cel = cel;
  if (k[0]==='q' && !cel.some(([x, y])=>x===o.x && y===o.y)){ const p = cel.find(([x, y])=>d.mapa.grid[y*d.mapa.w+x]==='2') || cel[0]; o.x = p[0]; o.y = p[1]; if (d.mapa.grid[o.y*d.mapa.w+o.x]==='2') o.salas = corrSalas(d, o.x, o.y); }
  mudouVisao();
}
function pinFim(){
  const T = PIN.t; PIN.t = null; if (PIN.raf){ cancelAnimationFrame(PIN.raf); PIN.raf = 0; } if (!T || !T.mudou || !S.cur) return;
  const W = S.cur.mapa.w; (S.pinHist = S.pinHist || []).push(T.antes.sort((a, b)=>a-b).map(n=>[n%W, Math.floor(n/W)])); S.pinHist = S.pinHist.slice(-20);
  pinGrava(S.cur, T.k, pinLista(T.S));
}
function pinAcao(a, t){
  const d = S.cur; if (!d || !isMestre()) return;
  if (a==='pin-fim') S.armPin = null;
  else if (a==='pin-desfaz'){ const c = (S.pinHist||[]).pop(); if (c && pinOn(d)){ pinGrava(d, S.armPin.k, c); return; } }
  else { const k = t.dataset.k; S.armPin = S.armPin && S.armPin.k===k && pinOn(d) ? null : {k, ch:arnCh(d)}; S.pinHist = []; S.armMov = null; S.arn = null;
    if (S.armPin){ setTimeout(()=>{ const w = document.querySelector('.mapwrap.pinta'), r = w && w.getBoundingClientRect(); if (r && !celular() && (r.top<0 || r.top>innerHeight*.6)) w.scrollIntoView({block:'center', behavior:'smooth'}); }, 60); } }
  render();
}
const pinHtml = d => { if (!pinOn(d)) return ''; const o = armObj(d, S.armPin.k); return `<div class="tokbar"><div class="tok-sel" data-pin><b>🖌 Pintando: ${h(o.nome)}</b><span class="small num" id="pin-n">${pinN(armCel(d, S.armPin.k).length)}</span><button class="btn sm" data-act="pin-desfaz"${(S.pinHist||[]).length ? '' : ' disabled'}>↶ Desfazer</button><button class="btn sm pri" data-act="pin-fim">Terminar</button><span class="small muted" style="flex-basis:100%">Arraste ou toque no mapa: quadrado vazio entra na área, quadrado pintado sai.</span></div></div>`; };
/* o pincel pega o toque antes dos tokens e das salas. Dedo: eventos de toque; mouse e caneta: eventos de ponteiro */
{ const meu = e => !!(e.target && e.target.id==='mapa' && pinOn(S.cur)), so = e => { e.stopPropagation(); }, toqueEv = 'ontouchstart' in window;
  document.addEventListener('pointerdown', e=>{ if (!meu(e)) return; so(e); if (e.button || (e.pointerType==='touch' && toqueEv)) return; e.preventDefault(); pinIni(e.clientX, e.clientY); }, true);
  document.addEventListener('pointermove', e=>{ if (PIN.t && !(e.pointerType==='touch' && toqueEv)) pinMexe(e.clientX, e.clientY); if (meu(e)) so(e); }, true);
  ['pointerup', 'pointercancel'].forEach(n=>document.addEventListener(n, e=>{ if (!(e.pointerType==='touch' && toqueEv)) pinFim(); }, true));
  document.addEventListener('touchstart', e=>{ if (!meu(e)) return; so(e); if (e.touches.length!==1){ pinFim(); return; } e.preventDefault(); pinIni(e.touches[0].clientX, e.touches[0].clientY); }, {capture:true, passive:false});
  document.addEventListener('touchmove', e=>{ if (!PIN.t || !e.touches[0]) return; so(e); e.preventDefault(); pinMexe(e.touches[0].clientX, e.touches[0].clientY); }, {capture:true, passive:false});
  ['touchend', 'touchcancel'].forEach(n=>document.addEventListener(n, e=>{ if (PIN.t){ so(e); if (e.cancelable) e.preventDefault(); pinFim(); } }, {capture:true, passive:false}));
  document.addEventListener('click', e=>{ if (meu(e)){ so(e); e.preventDefault(); } }, true); }
function armCtlHtml(d, k){
  const cel = armCel(d, k); if (!cel.length) return '';
  const xs = cel.map(p=>p[0]), ys = cel.map(p=>p[1]), w = Math.max(...xs)-Math.min(...xs)+1, hh = Math.max(...ys)-Math.min(...ys)+1, ti = cel.length===w*hh ? ARM_TAMS.findIndex(t=>t[0]===w && t[1]===hh) : -1, pin = armPer(k) && pinOn(d) && S.armPin.k===k;
  return `<div class="arm-ctl row small" style="margin-top:8px;gap:6px;align-items:center"><span>No mapa: ${cel.length} ${cel.length>1?'quadrados':'quadrado'}</span>
    <button class="btn sm${S.armMov===k?' pri':''}" data-act="arm-mover" data-k="${k}">${S.armMov===k ? 'Toque no mapa (canto de cima à esquerda)…' : 'Mover no mapa'}</button>${armPer(k) ? `<button class="btn sm${pin?' pri':''}" data-act="pin-liga" data-k="${k}" aria-pressed="${pin}" title="Desenhar a área do perigo com o dedo ou o mouse">${pin ? 'Terminar de pintar' : '🖌 Pintar a área'}</button>` : ''}
    <select class="btn sm" data-act-change="arm-tam" data-k="${k}" aria-label="Tamanho ${armPer(k) ? 'do perigo' : 'da armadilha'} no mapa">${ARM_TAMS.map((t, n)=>`<option value="${n}"${n===ti?' selected':''}>${t[0]} × ${t[1]}</option>`).join('')}${ti<0?`<option selected disabled>${cel.length===w*hh ? 'outro' : 'forma livre'}</option>`:''}</select>${armPer(k) ? (o=>`${o.achada ? '' : `<button class="btn sm" data-act="tst-achar" data-k="${k}" title="Os jogadores passam a ver a área no mapa">Marcar como encontrado</button>`}<button class="btn sm" data-act="per-resolver" data-k="${k}" title="Resolvido: para de avisar quando alguém entra">${o.desarmada ? 'Voltar a valer' : 'Perigo resolvido'}</button>`)(armObj(d, k)) : ''}</div>`;
}
/* ===== pôr, trocar e tirar armadilhas e perigos (pedido de 30/12) =====
   Numa sala cabe uma armadilha e um perigo; nos corredores, quantos o mestre quiser. S.arn = escolha aberta {ch, tipo, sala, k (troca), v (nome; vazio = sorteio), tocar}.
   Entram escondidos, com CD e dano do nível do andar, e marcados com mao: gerar a sala de novo ou editar a planta não apaga. */
const ARN = {armadilha:{s:'a', c:'c', lst:'armCorr', ic:'▲', um:'uma armadilha', a:'a armadilha', A:'Armadilha', f:'a'}, perigo:{s:'p', c:'q', lst:'perCorr', ic:'◆', um:'um perigo', a:'o perigo', A:'Perigo', f:'o'}};
const arnDe = k => armPer(k) ? 'perigo' : 'armadilha', arnCh = d => d.semente+'|'+(d.andar||0), arnAberto = d => !!(S.arn && S.arn.ch===arnCh(d));
/* [do tema (perigo: também do nível do andar), as outras], sem nome repetido */
function arnOpcoes(d, tipo){
  const tema = d.params.tema, nv = paramsAndar(d).nivel;
  if (tipo==='perigo'){ const serve = x => x.temas.includes(tema) && nv>=x.min && nv<=x.max; return [HB_PER.filter(serve), HB_PER.filter(x=>!serve(x))]; }
  const doTema = armSalas(tema), ja = new Set(doTema.map(x=>x.nome.toLowerCase()));
  return [doTema, [...ARMADILHAS, ...ARMADILHAS_AB, ...ARMADILHAS_URB, ...HB_ARM].filter(x=>{ const n = x.nome.toLowerCase(); if (ja.has(n)) return false; ja.add(n); return true; })];
}
function arnFazer(d, tipo, x, corr, kk){
  const nv = paramsAndar(d).nivel, t = tierOf(nv), T = TEMAS[d.params.tema]||{};
  const ctx = {det:TDC.det[t-1], sv:TDC.sv[t-1], dano:danoArm(nv,'forte'), leve:danoArm(nv,'leve'), k:kk, n:d.vilao, pouco:''};
  return {...(tipo==='perigo' ? perDe(x, ctx) : armDe(x, ctx, corr && !T.aberto && ARMADILHAS.includes(x) ? GAT_CORR[x.nome] : '')), mao:true};
}
/* escolhido pelo nome, ou sorteado entre os do tema (na falta, entre todos), sem repetir o que está saindo */
function arnEscolher(d, tipo, v, menos){
  const [a, b] = arnOpcoes(d, tipo); if (v) return [...a, ...b].find(x=>x.nome===v) || null;
  const L = (a.length ? a : b), M_ = L.filter(x=>x.nome!==menos), D = M_.length ? M_ : L;
  return D.length ? D[Math.floor(Math.random()*D.length)] : null;
}
const arnOutra = (d, i) => { const n = d.salas.length - (d.mapa.secretas||[]).length; return i+1<n ? i+2 : 1; }; /* {k} dos textos: outra sala */
/* o lugar automático do perigo desvia da armadilha: antes de mexer nela, o perigo fica preso onde está */
function arnFixar(d, k){
  const ks = k[0]==='a' ? ['p'+k.slice(1)] : k[0]==='c' ? (d.perCorr||[]).map((_, n)=>'q'+n) : [];
  ks.forEach(q=>{ const o = armObj(d, q); if (!o || armCelOk(d.mapa, o.cel)) return; const cel = armCel(d, q); if (cel.length) o.cel = cel.map(p=>[p[0], p[1]]); });
}
/* quadrados: null = o lugar automático serve; com alvo (toque no mapa), no tamanho de costume em volta do quadrado tocado */
function arnLugar(d, k, alvo){
  const m = d.mapa, W = m.w, base = armCel(d, k), r = 'ap'.includes(k[0]) ? m.rooms[+k.slice(1)] : null, nao = new Set();
  armLista(d).forEach(A=>{ if (A.k!==k) A.cel.forEach(([x, y])=>nao.add(y*W+x)); });
  if (!alvo && base.length && !base.some(([x, y])=>nao.has(y*W+x))) return null;
  (m.doors||[]).forEach(p=>nao.add(p.y*W+p.x));
  if (!alvo && r) (d.salas[+k.slice(1)].obj||[]).forEach(b=>{ for (let j=0;j<(b.h||1);j++) for (let i=0;i<(b.w||1);i++) nao.add((b.y+j)*W+b.x+i); });
  const livre = (x, y) => x>=0 && y>=0 && x<W && y<m.h && m.grid[y*W+x]!=='0' && !vaoTem(m, y*W+x) && !nao.has(y*W+x) && (r ? naSala(r, x, y) : !m.rooms.some(q=>naSala(q, x, y)));
  const xs = base.map(p=>p[0]), ys = base.map(p=>p[1]), bw = base.length ? Math.max(...xs)-Math.min(...xs)+1 : 1, bh = base.length ? Math.max(...ys)-Math.min(...ys)+1 : 1;
  const [ax, ay] = alvo || (base.length ? [Math.min(...xs), Math.min(...ys)] : [r ? r.x : 0, r ? r.y : 0]);
  for (const [w, hh] of [[bw, bh], [bh, bw], [1, 1]]){ let bom = null;
    const [x0, x1, y0, y1] = alvo || !r ? [ax-w+1, ax, ay-hh+1, ay] : [r.x, r.x+r.w-w, r.y, r.y+r.h-hh];
    for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++){ const dd = alvo ? Math.abs(x+(w-1)/2-ax)+Math.abs(y+(hh-1)/2-ay) : Math.abs(x-ax)+Math.abs(y-ay); if (bom && dd>=bom.dd) continue;
      const cel = []; for (let b=0;b<hh;b++) for (let a=0;a<w;a++) if (livre(x+a, y+b)) cel.push([x+a, y+b]);
      if (cel.length===w*hh) bom = {dd, cel}; }
    if (bom) return bom.cel; }
  return alvo ? [[ax, ay]] : null;
}
/* testes, avisos e pedidos seguem a chave: nova(k) devolve a chave depois da mudança ('' = saiu) */
function arnChaves(d, nova){
  const an = d.andar||0, tst = {}; Object.keys(S.tst).forEach(k=>{ const n = nova(k); if (n) tst[n] = S.tst[k]; }); S.tst = tst; S.armMov = null;
  S.armAv = (S.armAv||[]).map(a=>{ if (a.mid!==d.id || a.andar!==an) return a; const k = nova(a.k); return !k ? null : k===a.k ? a : {...a, k, ch:d.id+'|'+an+'|'+k+'|'+a.cid}; }).filter(Boolean);
  const pre = d.id+'|'+an+'|'; S.armIgn = new Set([...(S.armIgn||[])].map(c=>{ if (!c.startsWith(pre)) return c; const [k, ...r] = c.slice(pre.length).split('|'), n = nova(k); return n ? pre+n+'|'+r.join('|') : ''; }).filter(Boolean));
  const pd = d.id && M.cmbPedido(d.id); if (pd && pd.k) (S.pedK = S.pedK || {})[pd.id] = nova(pedChave(pd));
}
const pedChave = pd => S.pedK && pd.id in S.pedK ? S.pedK[pd.id] : pd.k;
/* onde: {sala} ou {x, y} de corredor; alvo = quadrado tocado. Devolve a chave */
function arnPor(d, tipo, x, onde, alvo){
  const T = ARN[tipo]; let k;
  if (onde.sala!=null){ const s = d.salas[onde.sala]; k = T.s+onde.sala; arnFixar(d, k); s[tipo] = arnFazer(d, tipo, x, false, arnOutra(d, onde.sala)); if (tipo==='armadilha' && s.tipo==='vazia') s.tipo = 'armadilha'; }
  else { if (!Array.isArray(d[T.lst])) d[T.lst] = []; if (d.andares) d.andares[d.andar||0][T.lst] = d[T.lst];
    const salas = corrSalas(d, onde.x, onde.y); k = T.c+d[T.lst].length; arnFixar(d, k); d[T.lst].push({x:onde.x, y:onde.y, salas, ...arnFazer(d, tipo, x, true, salas[salas.length-1])}); }
  const cel = arnLugar(d, k, alvo), o = armObj(d, k); if (cel){ o.cel = cel; if (onde.sala==null){ o.x = cel[0][0]; o.y = cel[0][1]; } }
  return k;
}
function arnTrocar(d, k, x){
  const o = armObj(d, k), sl = 'ap'.includes(k[0]), n = +k.slice(1); if (!o) return; arnFixar(d, k);
  const novo = {...(sl ? {} : {x:o.x, y:o.y, salas:o.salas}), ...arnFazer(d, arnDe(k), x, !sl, sl ? arnOutra(d, n) : (o.salas||[1])[(o.salas||[1]).length-1]), ...(armCelOk(d.mapa, o.cel) ? {cel:o.cel} : {})};
  if (sl) d.salas[n][arnDe(k)] = novo; else d[ARN[arnDe(k)].lst][n] = novo;
  if (!novo.cel){ const cel = arnLugar(d, k); if (cel) novo.cel = cel; }
  arnChaves(d, q=>q===k ? '' : q);
}
function arnTirar(d, k){
  const o = armObj(d, k), T = ARN[arnDe(k)], n = +k.slice(1); if (!o) return; arnFixar(d, k);
  if ('ap'.includes(k[0])){ const s = d.salas[n]; delete s[arnDe(k)]; if (k[0]==='a' && s.tipo==='armadilha') s.tipo = s.encontro ? 'combate' : s.tesouro ? 'tesouro' : 'vazia'; arnChaves(d, q=>q===k ? '' : q); }
  else { d[T.lst].splice(n, 1); arnChaves(d, q=>q===k ? '' : q[0]===k[0] && +q.slice(1)>n ? q[0]+(+q.slice(1)-1) : q); }
}
function arnTocar(d, i, j){
  const N = S.arn, T = ARN[N.tipo], m = d.mapa, n = j*m.w+i;
  if (!(i>=0 && j>=0 && i<m.w && j<m.h) || m.grid[n]==='0' || vaoTem(m, n)){ M.toast('Aí não tem chão. Toque numa sala ou num corredor.'); return; }
  const em = armLista(d).find(A=>A.cel.some(([x, y])=>x===i && y===j)); if (em){ M.toast(`Esse quadrado já é de "${em.o.nome}". Toque em outro.`); return; }
  const sala = m.rooms.findIndex(r=>naSala(r, i, j));
  if (sala>=0 && d.salas[sala][N.tipo]){ M.toast(`A ${palavras(d).s} ${sala+1} já tem ${T.um}. Abra a ${palavras(d).s} para trocar ou tirar.`); return; }
  const x = arnEscolher(d, N.tipo, N.v); if (!x){ S.arn = null; render(); return; }
  arnFeito(d, arnPor(d, N.tipo, x, sala>=0 ? {sala} : {x:i, y:j}, [i, j]));
}
function arnFeito(d, k){
  const o = armObj(d, k), T = ARN[arnDe(k)], n = +k.slice(1); S.arn = null;
  if ('ap'.includes(k[0])){ S.sel = n; S.miniM = 'eventos'; } else if (S.sel!=null){ if (o.salas.includes(S.sel+1)) S.miniM = 'eventos'; else S.sel = null; }
  M.toast(`${T.ic} ${o.nome}: no mapa, escondid${T.f} dos jogadores até ser encontrad${T.f}.`); mudouVisao();
}
/* a escolha: sorteio ou nome, com o texto já no nível do andar */
function arnForm(d){
  const N = S.arn, T = ARN[N.tipo], [a, b] = arnOpcoes(d, N.tipo), W_ = palavras(d), x_ = '<button class="btn sm" data-act="arn-x">Cancelar</button>';
  if (!a.length && !b.length) return `<div class="notice small arn">O QG não tem perigos prontos: eles vêm do Homebrew. Cadastre um perigo na aba Homebrew e ele aparece aqui. <button class="btn sm" data-act="arn-x">Entendi</button></div>`;
  if (N.tocar) return `<div class="notice arn" role="status">👆 <b>Toque no mapa</b> onde fica ${T.a}${N.v ? ' "'+h(N.v)+'"' : ''}: numa ${W_.s} ou num ${W_.c}. ${x_}</div>`;
  const nv = q => N.tipo==='perigo' && (q.min>1 || q.max<20) ? ` (níveis ${q.min} a ${q.max})` : '', gr = (t, L) => L.length ? `<optgroup label="${t}">${L.map(q=>opt(q.nome, N.v, q.nome+nv(q))).join('')}</optgroup>` : '';
  const q = N.v ? [...a, ...b].find(z=>z.nome===N.v) : null, corr = 'cq'.includes((N.k||' ')[0]), o = q && arnFazer(d, N.tipo, q, corr, N.sala!=null ? arnOutra(d, N.sala) : 1);
  return `<div class="notice arn" style="display:flex;flex-direction:column;gap:8px"><label class="small"><b>${N.k ? 'Trocar por' : 'Pôr '+T.um}</b>
      <select class="btn" style="width:100%;margin-top:4px" data-act-change="arn-v" aria-label="Qual ${N.tipo}">${opt('', N.v, a.length ? '🎲 Sortear do tema'+(N.tipo==='perigo' ? ' e do nível' : '') : '🎲 Sortear')}${gr(N.tipo==='perigo' ? 'Do tema e do nível' : 'Do tema', a)}${gr(a.length ? N.tipo==='perigo' ? 'Outros temas e níveis' : 'Outros temas' : 'De outros temas ou níveis', b)}</select></label>
    ${o ? `<div class="small">${o.gatilho ? '<b>Gatilho:</b> '+h(o.gatilho)+'. ' : o.desc ? h(o.desc)+' ' : ''}${h(o.efeito)} <span class="muted">Perceber: CD ${o.det}.</span></div>` : ''}
    <div class="row" style="gap:6px">${N.k ? '<button class="btn sm pri" data-act="arn-trocar">Trocar</button>' : (N.sala!=null ? `<button class="btn sm pri" data-act="arn-por">Pôr nesta ${W_.s}</button>` : '')+`<button class="btn sm${N.sala==null ? ' pri' : ''}" data-act="arn-tocar">Escolher o lugar no mapa</button>`}${x_}</div></div>`;
}
/* sala: botões do que ainda falta; sem i, os da visão geral */
function arnBotoes(d, i){
  if (arnAberto(d) && !S.arn.k && S.arn.sala===(i==null ? null : i)) return arnForm(d);
  const b = Object.keys(ARN).filter(t=>i==null || !d.salas[i][t]).map(t=>`<button class="btn sm" data-act="arn-abre" data-tipo="${t}" data-i="${i==null ? '' : i}">＋ ${ARN[t].A}</button>`).join('');
  return b && `<div class="row arn-b">${b}</div>`;
}
const arnMapaHtml = d => `<div class="panel"><h3>Pôr armadilha ou perigo</h3>${arnBotoes(d, null)}<p class="muted small" style="margin:8px 0 0">Escolha qual e toque no mapa, numa ${palavras(d).s} ou num ${palavras(d).c}. Os jogadores só veem depois de encontrar.</p></div>`;
/* no painel de cada uma: trocar e tirar (com confirmação) */
function arnCtl(d, k){
  if (arnAberto(d) && S.arn.k===k) return `<div style="margin-top:8px">${arnForm(d)}</div>`;
  if (S.arnTirar===k) return `<div class="row small" style="margin-top:8px;gap:6px"><span>Tirar ${ARN[arnDe(k)].a} do mapa?</span><button class="btn sm danger" data-act="arn-tirar-ok" data-k="${k}">Tirar</button><button class="btn sm" data-act="arn-x">Cancelar</button></div>`;
  return `<div class="row small" style="margin-top:8px;gap:6px"><button class="btn sm" data-act="arn-abre" data-tipo="${arnDe(k)}" data-k="${k}">Trocar</button><button class="btn sm" data-act="arn-tirar" data-k="${k}">Tirar</button></div>`;
}
function arnAcao(a, t){
  const d = S.cur, N = S.arn, k = t.dataset.k||''; if (!isMestre() || !d || !d.mapa) return;
  S.arnTirar = null;
  if (a==='arn-abre'){ const v = t.dataset.i; S.armMov = null; S.armPin = null; S.arn = {ch:arnCh(d), tipo:t.dataset.tipo==='perigo' ? 'perigo' : 'armadilha', sala:v ? +v : null, k, v:'', tocar:false}; }
  else if (a==='arn-tirar') { S.arn = null; S.arnTirar = k; }
  else if (a==='arn-tirar-ok'){ const o = armObj(d, k); if (o){ S.arn = null; arnTirar(d, k); M.toast(`"${o.nome}" saiu do mapa.`); mudouVisao(); return; } }
  else if (!N || !arnAberto(d) || a==='arn-x') S.arn = null;
  else if (a==='arn-tocar'){ N.tocar = true; M.toast(`Toque no mapa onde fica ${ARN[N.tipo].a}.`); render(); /* no celular o mapa costuma ficar preso no topo: só rola se ele estiver fora da tela */
    const c = document.getElementById('mapa'), q = c && c.getBoundingClientRect(); if (q && (q.bottom<120 || q.top>window.innerHeight-120)) c.scrollIntoView({behavior:'smooth', block:'center'}); return; }
  else if (a==='arn-por' && N.sala!=null && d.salas[N.sala] && !d.salas[N.sala][N.tipo]){ const x = arnEscolher(d, N.tipo, N.v); if (x){ arnFeito(d, arnPor(d, N.tipo, x, {sala:N.sala})); return; } }
  else if (a==='arn-trocar'){ const o = armObj(d, N.k), x = o && arnEscolher(d, N.tipo, N.v, o.nome); S.arn = null; if (x){ arnTrocar(d, N.k, x); M.toast(`"${o.nome}" virou "${x.nome}".`); mudouVisao(); return; } }
  render();
}
/* ===== "pisou na armadilha": aviso ao mestre (S.armAv), com rolar a resistência pela ficha do personagem ===== */
function armPisou(d, t, k, turno){
  if (!isMestre() || !d || !d.id || !t || !t.pj) return;
  const o = armObj(d, k), per = armPer(k); if (!o || o.desarmada || (o.achada && !per)) return;
  const ch = d.id+'|'+(d.andar||0)+'|'+k+'|'+t.cid;
  if ((!o.achada && (S.armIgn||new Set()).has(ch)) || (S.armAv||[]).some(a=>a.ch===ch)) return;
  const e = elem(d, k);
  (S.armAv = S.armAv || []).push({id:'ap'+Date.now().toString(36)+Math.random().toString(36).slice(2, 5), ch, mid:d.id, andar:d.andar||0, k, cid:t.cid, pj:t.nome, arm:o.nome, ...(per ? {per:true, visto:!!o.achada, turno:!!turno, ef:String(o.efeito||'')} : {}), lugar:e ? e.lugar : '', sv:e && e.sv ? e.sv.nome+' CD '+e.sv.cd : '', at:Date.now()});
  S.armAv = S.armAv.slice(-6);
  M.toast('⚠ '+t.nome+(per ? turno ? ' começou o turno num perigo: ' : ' entrou num perigo'+(o.achada ? '' : ' escondido')+': ' : ' pisou numa armadilha escondida: ')+o.nome+'.'); render();
}
function armAvisosHtml(){
  if (!isMestre() || !(S.armAv||[]).length) return '';
  return S.armAv.map(a=>`<div class="notice arm-aviso" role="alert">⚠ <b>${h(a.pj)} ${a.per ? a.turno ? 'começou o turno num perigo' : 'entrou num perigo'+(a.visto ? '' : ' escondido') : 'pisou numa armadilha escondida'}</b>: ${h(a.arm)}${a.lugar ? ' <span class="muted">('+h(a.lugar)+')</span>' : ''}. ${a.visto ? '' : `O token parou ${a.per ? 'nele' : 'nela'}. Os jogadores ainda não sabem.`}${a.ef ? `<div class="small" style="margin-top:4px">${h(a.ef)}</div>` : ''}
    <span class="row" style="gap:6px;margin-top:6px">${a.sv ? `<button class="btn sm pri" data-act="arm-av-rolar" data-id="${a.id}">Rolar a resistência de ${h(a.pj)} (${h(a.sv)})</button>` : `<button class="btn sm pri" data-act="arm-av-rolar" data-id="${a.id}">${a.per ? a.visto ? 'Entendi' : 'Marcar como encontrado' : 'Marcar como disparada'}</button>`}
    <button class="btn sm" data-act="arm-av-ver" data-id="${a.id}">Ver ${a.per ? 'o perigo' : 'a armadilha'}</button><button class="btn sm" data-act="arm-av-ign" data-id="${a.id}" title="${a.visto ? 'Fecha este aviso.' : 'Não disparou (por exemplo, o gatilho é outro). Não avisa de novo para este personagem.'}">${a.per ? 'Não afetou' : 'Não disparou'}</button></span></div>`).join('');
}
/* devolve true se tratou; ir = levar o mestre à aba da masmorra */
function armAcao(a, t){
  if (a==='arm-av-queda' || a==='arm-av-voa'){ const q = (S.quedas||[]).find(x=>x.id===t.dataset.id); if (!q) return false; S.quedas = S.quedas.filter(x=>x!==q); if (a==='arm-av-queda') quedaRolar(q); render(); return 'ok'; }
  const L = S.armAv||[], av = L.find(x=>x.id===t.dataset.id); if (!av) return false;
  S.armAv = L.filter(x=>x!==av);
  if (a==='arm-av-ign'){ if (!av.visto) (S.armIgn = S.armIgn || new Set()).add(av.ch); render(); return 'ok'; }
  const d = S.cur; if (!d || d.id!==av.mid){ M.toast('Abra a masmorra para ver a armadilha.'); render(); return 'ok'; }
  if (d.andares && (d.andar||0)!==av.andar) irAndar(d, av.andar);
  const o = armObj(d, av.k); if (!o){ render(); return 'ok'; }
  const sala = 'ap'.includes(av.k[0]) ? +av.k.slice(1) : ((o.salas||[])[0] ? o.salas[0]-1 : null);
  if (sala!=null && d.salas[sala]){ S.sel = sala; S.miniM = 'eventos'; }
  if (a==='arm-av-rolar'){
    const e = elem(d, av.k);
    if (e && e.sv){ (S.tst[av.k] = S.tst[av.k] || {alvo:'cada'}).alvo = av.cid; testar(d, av.k, 'sv'); }
    o.achada = true; o.disparou = Date.now(); mudouVisao();
  } else render();
  return 'ir';
}
/* ===== pontes no jogo (mesa-pontes.js): painel do mestre e aviso de queda ===== */
const pteDe = d => isMestre() && d && d.mapa && S.pteSel ? (d.mapa.pontes||[]).find(p=>p.i===S.pteSel) || null : null;
function pteHtml(d){
  const p = pteDe(d); if (!p) return '';
  const bt = (e, n) => (p.e||'')===e ? '' : `<button class="btn sm" data-act="pte-estado" data-e="${e}">${n}</button>`;
  return `<div class="tokbar"><div class="tok-sel"><b>🌉 Ponte de ${h(PT().MATS[p.m]||p.m)}</b><span class="small muted">${p.e || 'abaixada'}</span>${bt('', p.e==='quebrada' ? 'Consertar' : 'Baixar')}${p.e==='quebrada' ? '' : bt('levantada', 'Levantar')}${bt('quebrada', 'Quebrar')}
    <button class="btn sm" data-act="pte-x" aria-label="Fechar">✕</button></div></div>`;
}
function pteAcao(a, t){
  const d = S.cur, p = pteDe(d);
  if (a==='pte-x' || !p){ S.pteSel = ''; render(); return; }
  const e = t.dataset.e, P = PT(), L = TOK.lista ? TOK.lista() : [], antes = new Set(L.filter(k=>P.queda(d.mapa, k.x, k.y, k.tam||1)).map(k=>k.tid));
  if (e) p.e = e; else delete p.e;
  /* quem estava em cima e ficou sem chão */
  L.forEach(k=>{ if (antes.has(k.tid) || (k.mon && k.caido)) return; const q = P.queda(d.mapa, k.x, k.y, k.tam||1); if (q) caiu(d, k, q, true); });
  mudouVisao();
}
function caiu(d, t, q, quieto){
  if (!isMestre() || !d || !d.id) return;
  S.quedas = (S.quedas||[]).filter(x=>!(x.mid===d.id && x.tid===t.tid));
  S.quedas.push({id:'q'+Date.now().toString(36)+Math.random().toString(36).slice(2, 5), mid:d.id, tid:t.tid, cid:t.pj || t.conv ? t.cid : '', cvid:t.cvid||'', mon:t.mon ? t.mid : '', vis:t.vis!==false, nome:t.nome, t:q.t, alt:q.alt});
  S.quedas = S.quedas.slice(-8); if (!quieto) render();
}
function quedasHtml(){
  if (!isMestre() || !(S.quedas||[]).length) return '';
  return S.quedas.map(a=>{ const n = PT() ? PT().dados(a.alt) : 0, nm = h(a.nome), alt = String(a.alt).replace('.', ',');
    const txt = a.t==='r' ? `<b>${nm} caiu na água.</b> Sem dano de queda. Nadar gasta 1,5 m a mais de movimento a cada 1,5 m.` : a.t==='l' ? `<b>${nm} caiu na lava.</b> O dano fica com o mestre: aplique no painel do token.` : `<b>${nm} está sem chão, a ${alt} m de altura.</b> ${n ? `Queda: ${n}d6 de dano Contundente, e fica Caído.` : 'Menos de 3 m não causa dano.'}`;
    return `<div class="notice arm-aviso" role="alert">⚠ ${txt}<span class="row" style="gap:6px;margin-top:6px">${a.t==='a' && n ? `<button class="btn sm pri" data-act="arm-av-queda" data-id="${a.id}">Rolar a queda (${n}d6)</button><button class="btn sm" data-act="arm-av-voa" data-id="${a.id}" title="Voa, se segurou ou não chegou a cair">Não caiu</button>` : `<button class="btn sm pri" data-act="arm-av-voa" data-id="${a.id}">Entendi</button>`}</span></div>`; }).join('');
}
function quedaRolar(a){
  const n = PT().dados(a.alt), r = M.rolarQueda({cid:a.mon ? '' : a.cid, nome:a.nome, expr:n+'d6', alt:a.alt, mid:a.mid, oculta:!!a.mon && !a.vis});
  if (a.mon) TOK.danoMon(a.mid, a.mon, r.total); else if (a.cvid) M.convPv(a.cid, a.cvid, -r.total); else M.mudarPv(a.cid, 'dano', r.total);
  M.toast(`${a.nome} caiu ${String(a.alt).replace('.', ',')} m: −${r.total} PV. Marque Caído; se houver resistência a dano Contundente, devolva metade.`);
}
/* armadilhas nos corredores/trilhas: todas (visão geral) ou só as que encostam na sala i */
function armCorrHtml(d, i){
  const W_ = palavras(d), ab = TEMAS[d.params.tema] && TEMAS[d.params.tema].aberto;
  const lista = (d.armCorr||[]).map((a,ix)=>({...a, ix})).filter(a=>i==null || a.salas.includes(i+1)); if (!lista.length) return '';
  const lig = s => s.length===1 ? `saindo da ${W_.s} ${s[0]}` : `entre as ${W_.p} ${s.slice(0,-1).join(', ')} e ${s[s.length-1]}`;
  const tit = lista.length>1 ? (ab ? 'Armadilhas nas trilhas' : 'Armadilhas nos corredores') : (ab ? 'Armadilha na trilha' : 'Armadilha no corredor');
  return `<div class="panel"><h3>${tit}</h3>
    ${lista.map(a=>`<div style="margin-top:8px"><b>${h(a.nome)}</b> <span class="muted small">· ${W_.c} ${lig(a.salas)}</span>
      <dl class="kv" style="margin-top:6px"><dt>Gatilho</dt><dd>${h(a.gatilho)}</dd><dt>Perceber</dt><dd>Sabedoria (Percepção) CD ${a.det}</dd><dt>Desarmar</dt><dd>${a.desarmar ? h(a.desarmar)+' (CD '+a.det+')' : (ab?'Sabedoria (Sobrevivência) ou Destreza (Prestidigitação)':'Destreza (Prestidigitação) com Ferramentas de Ladrão')+' CD '+a.det}</dd></dl>
      <p style="margin:6px 0 0">${h(a.efeito)}</p>${testeCtl(d, 'c'+a.ix)}${armCtlHtml(d, 'c'+a.ix)}${arnCtl(d, 'c'+a.ix)}</div>`).join('')}
    <p class="muted small" style="margin:8px 0 0">Os jogadores não veem este quadro. Os quadrados da armadilha só aparecem para eles depois de encontrada.</p></div>`;
}
/* perigos nos corredores/trilhas: todos (visão geral) ou só os que encostam na sala i */
const perDl = p => `<dl class="kv" style="margin-top:6px">${p.desc ? `<dt>Como é</dt><dd>${h(p.desc)}</dd>` : ''}<dt>Perceber</dt><dd>Sabedoria (Percepção) CD ${p.det}</dd>${p.lidar ? `<dt>Como lidar</dt><dd>${h(p.lidar)}</dd>` : ''}</dl><p style="margin:6px 0 0">${h(p.efeito)}</p>`;
function perCorrHtml(d, i){
  const W_ = palavras(d), ab = TEMAS[d.params.tema] && TEMAS[d.params.tema].aberto;
  const lista = (d.perCorr||[]).map((a,ix)=>({...a, ix})).filter(a=>i==null || a.salas.includes(i+1)); if (!lista.length) return '';
  const lig = s => s.length===1 ? `saindo da ${W_.s} ${s[0]}` : `entre as ${W_.p} ${s.slice(0,-1).join(', ')} e ${s[s.length-1]}`;
  const tit = lista.length>1 ? (ab ? 'Perigos nas trilhas' : 'Perigos nos corredores') : (ab ? 'Perigo na trilha' : 'Perigo no corredor');
  return `<div class="panel"><h3>${tit}</h3>
    ${lista.map(a=>`<div style="margin-top:8px"><b>${h(a.nome)}</b> <span class="muted small">· ${W_.c} ${lig(a.salas)}</span>${perDl(a)}${testeCtl(d, 'q'+a.ix)}${armCtlHtml(d, 'q'+a.ix)}${arnCtl(d, 'q'+a.ix)}</div>`).join('')}
    <p class="muted small" style="margin:8px 0 0">Os jogadores não veem este quadro. A área do perigo só aparece para eles depois de encontrado.</p></div>`;
}
/* campo aberto: vegetação ou rochas em volta, clareiras e trilhas, sem paredes nem portas */
function desenhaAberto(x, c, cssW, cssH, m, at, cor, TX){
  x.fillStyle = cor.fundo; x.fillRect(0,0,cssW,cssH);
  const hs = (i,j) => ((i*73856093) ^ (j*19349663)) >>> 0;
  const perto = (i,j) => { for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++) if (at(i+dx,j+dy)) return true; return false; };
  for(let j=0;j<m.h;j++) for(let i=0;i<m.w;i++){
    if (at(i,j)) continue; const k = hs(i,j);
    if (!perto(i,j) && k%3) continue;
    x.fillStyle = cor.blob[k%3]; x.beginPath();
    x.arc((i+.5+((k>>3)%5-2)*.08)*c, (j+.5+((k>>6)%5-2)*.08)*c, c*(.55+((k>>9)%3)*.15), 0, Math.PI*2); x.fill();
  }
  if (TX && TX.borda) texBorda(x, c, m, at, TX.borda);
  for(let j=0;j<m.h;j++) for(let i=0;i<m.w;i++){ const v = at(i,j); if (!v) continue; x.fillStyle = v===2 ? cor.trilha : cor.chao; x.fillRect(i*c, j*c, c+.5, c+.5); }
  if (TX) for(let j=0;j<m.h;j++) for(let i=0;i<m.w;i++){ const v = at(i,j); if (v) texCelula(x, c, i, j, TX, v); }
  x.strokeStyle = 'rgba(40,32,20,.14)'; x.lineWidth = 1; x.beginPath();
  if (c >= 5) for(let j=0;j<m.h;j++) for(let i=0;i<m.w;i++) if (at(i,j)) x.rect(i*c+.5, j*c+.5, c-1, c-1);
  x.stroke();
  x.strokeStyle = cor.borda; x.lineWidth = Math.max(1, c*.12); x.lineCap='round'; x.beginPath();
  for(let j=0;j<m.h;j++) for(let i=0;i<m.w;i++){
    if (!at(i,j)) continue; const px=i*c, py=j*c;
    if (!at(i,j-1)){ x.moveTo(px,py); x.lineTo(px+c,py); }
    if (!at(i,j+1)){ x.moveTo(px,py+c); x.lineTo(px+c,py+c); }
    if (!at(i-1,j)){ x.moveTo(px,py); x.lineTo(px,py+c); }
    if (!at(i+1,j)){ x.moveTo(px+c,py); x.lineTo(px+c,py+c); }
  }
  x.stroke();
}
/* controle do mestre: mostrar/esconder dos jogadores (monstros, tesouro) */
const verCtl = (k, i, on) => `<span class="row" style="gap:6px"><span class="muted small">${on?'Os jogadores veem':'Escondido dos jogadores'}</span><button class="btn sm" data-act="ver-${k}" data-i="${i}">${on?'Esconder':'Mostrar aos jogadores'}</button></span>`;
const tracosHtml = g => (g.tracos||[]).map(n=>`<div class="small" style="flex-basis:100%;padding-left:12px;border-left:2px solid var(--gold)"><b>${g.qtd>1?'Um deles':'Traço'} · ${h(n)}.</b> ${h(TRACOS[n]||'')}</div>`).join('');
function encHtml(e, extra, jog){
  if (!e) return '';
  if (jog) return `<div class="panel"><h3>Monstros</h3><div class="mon">${e.grupos.map(g=>`<div class="m"><span>${imgMini(g)||icoMini(g)}<span class="q num">${g.qtd}×</span> ${fichaJog(g.en) ? `<button class="rl" data-act="jog-ver" data-en="${h(g.en)}">${h(g.pt)}</button>` : imgMini(g) ? `<button class="rl" data-act="img-ver" data-en="${h(g.en)}">${h(g.pt)}</button>` : h(g.pt)}</span></div>`).join('')}</div></div>`;
  return `<div class="panel"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">Encontro · dificuldade ${h(DIFS[e.dif])}</h3>${extra||''}</div>
    <div class="mon">${e.grupos.map(g=>`<div class="m"><span>${imgMini(g)||icoMini(g)}<span class="q num">${g.qtd}×</span> ${MON_BY_EN[g.en] ? `<button class="rl" data-act="mon" data-en="${h(g.en)}">${h(g.pt)}</button> <span class="en">(${h(g.en)})</span>` : `${h(g.pt)} <span class="en">(ficha nas anotações)</span>`}</span><span class="muted small num">ND ${h(g.cr)} · ${fmt(g.xp)} XP cada</span>${tracosHtml(g)}</div>`).join('')}</div>
    <p class="small muted num" style="margin:8px 0 0">Total ${fmt(e.xp)} XP · orçamento ${fmt(e.orcamento)} XP</p>
    ${e.comport?`<p style="margin:8px 0 0">${h(e.comport)}</p>`:''}</div>`;
}
/* ===== testes do mestre nos elementos da masmorra (armadilha, perigo, porta secreta) =====
   chave: a<sala> armadilha da sala, c<n> armadilha de corredor, p<sala> perigo da sala, q<n> perigo de corredor, s<sala> porta secreta.
   Encontrada/desarmada fica gravado no próprio elemento (achada, desarmada; porta: sala.portaAchada). */
const AB_PT = {'Força':'FOR','Destreza':'DES','Constituição':'CON','Inteligência':'INT','Sabedoria':'SAB','Carisma':'CAR'};
function svDe(txt){
  const m = /(Força|Destreza|Constituição|Inteligência|Sabedoria|Carisma) CD (\d+)/.exec(txt||''); if (!m) return null;
  const dn = /(\d+d\d+) de dano (\S+?)[.,;\s]/.exec((txt||'')+' ');
  return {ab:AB_PT[m[1]], nome:m[1], cd:+m[2], dano:dn?dn[1]:'', tipo:dn?dn[2]:'', metade:/sucesso, metade/i.test(txt||'')};
}
function desSk(txt){ const t = txt||''; return /Atletismo/.test(t) ? 'atletismo' : /Arcanismo/.test(t) ? 'arcanismo' : /Sobreviv/.test(t) ? 'sobrevivencia' : /Investiga/.test(t) ? 'investigacao' : 'prestidigitacao'; }
function elem(d, k){
  const t = k[0], n = +k.slice(1), sl = d.salas[n];
  const de = (o, trap, lugar) => o && {o, flag:'achada', nome:o.nome, det:+o.det, ef:o.efeito, sv:svDe(o.efeito), trap, des:desSk(o.desarmar), lugar};
  if (t==='a') return de(sl && sl.armadilha, true, palavras(d).S+' '+(n+1));
  if (t==='c') return de((d.armCorr||[])[n], true, (W=>W.c[0].toUpperCase()+W.c.slice(1))(palavras(d)));
  if (t==='p') return de(sl && sl.perigo, false, 'Sala '+(n+1));
  if (t==='q') return de((d.perCorr||[])[n], false, (W=>W.c[0].toUpperCase()+W.c.slice(1))(palavras(d)));
  if (t==='s' && sl) return {o:sl, flag:'portaAchada', nome:'Porta secreta', det:TDC.det[tierOf(paramsAndar(d).nivel)-1], lugar:'Sala '+(n+1)};
  return null;
}
/* bônus de iniciativa do monstro (modelo único: SRD, Homebrew ou Destreza do resumo) */
const monIni = en => monstro(en, {semMestre:true}).ini;
/* iniciativa da sala (25/12): com tokens de monstro na sala (ver TOK.naSala), entram os do mapa, ligados a eles: um só = tok; vários do mesmo
   tipo = um grupo com toks (ou um por um, com "monstros um por um"). Sem tokens, o encontro, com a sala de onde veio (a fila só liga os tokens
   daquela sala pelo nome). Antes a iniciativa usava sempre o encontro, e a fila ligava pelo nome em toda a masmorra. */
function monsDosTokens(toks){
  const G = new Map();
  toks.forEach(t=>{ const base = String(t.nome||'').replace(/\s+\d+$/, '').trim() || t.nome || '?', k = (t.en||'') + '|' + base.toLowerCase();
    if (!G.has(k)) G.set(k, {base, en:t.en||'', L:[]}); G.get(k).L.push(t); });
  const out = [];
  G.forEach(g=>{ const bonus = g.en ? +monIni(g.en)||0 : 0, en = g.en ? {en:g.en} : {};
    if (g.L.length===1 || S.cmbUm) g.L.forEach(t=>out.push({nome:t.nome, bonus, ...en, tok:t.id}));
    else out.push({nome:g.base, bonus, qtd:g.L.length, ...en, toks:g.L.map(t=>t.id)}); });
  return out;
}
function monsDoEncontro(enc, i, andar){
  const mons = [], de = {sala:i, andar};
  enc.grupos.forEach(g=>{ const b = monIni(g.en); if (S.cmbUm && g.qtd>1) for (let k=1;k<=g.qtd;k++) mons.push({nome:g.pt+' '+k, bonus:b, en:g.en, ...de}); else mons.push({nome:g.pt, bonus:b, qtd:g.qtd, en:g.en, ...de}); });
  return mons;
}
function cmbBtn(d, i){
  if (!d.id) return '<span class="muted small">Salve a masmorra para rolar iniciativa.</span>';
  const ja = M.cmbAtivo(d.id);
  /* surpresa (regras de 2024): quem foi surpreendido rola a iniciativa com desvantagem; vale para o combate que começa agora */
  const sp = S.cmbSurp || '';
  return `<button class="btn sm pri" data-act="cmb-come" data-i="${i}">${ja ? '⚔️ Pôr estes monstros no combate' : '⚔️ Rolar iniciativa'}</button><label class="small row" style="gap:4px"><input type="checkbox" data-act-change="cmb-um" ${S.cmbUm?'checked':''}> monstros um por um</label>
    <label class="small row" style="gap:4px" title="Surpreendido: desvantagem na iniciativa">😲 <select class="btn sm" style="width:auto" data-act-change="cmb-surp" aria-label="Quem foi surpreendido">${[['', 'Ninguém surpreso'], ['mons', 'Monstros surpresos'], ...(ja ? [] : [['pjs', 'Grupo surpreso']])].map(([k, t]) => `<option value="${k}"${sp===k?' selected':''}>${t}</option>`).join('')}</select></label>`;
}
function pedir(d, k){
  const e = elem(d, k); if (!e || !d.id) return;
  const T = S.tst[k] = S.tst[k] || {alvo:'cada'}, g = grupoTst(d), quem = T.alvo==='cada' || T.alvo==='grupo' ? g : g.filter(c=>c.id===T.alvo);
  if (!quem.length){ M.toast('Ponha personagens no grupo desta masmorra.'); return; }
  T.pedido = M.cmbPedir(d.id, {chave:'per:percepcao', rot:'Sabedoria (Percepção)', cd:e.det, oculta:!!T.oculta, local:e.lugar+' · Procurar', sala:e.lugar, alvos:quem.map(c=>c.id), k});
  M.toast('Pedido enviado: aparece na tela de '+quem.map(c=>c.nome).join(', ')+'.'); render();
}
const grupoTst = d => M.grupo((d.params&&d.params.campanha)||'', (d.params&&d.params.extras)||[], (d.params&&d.params.fora)||[]).filter(c=>!c.segredo);
function testar(d, k, tp){
  const e = elem(d, k); if (!e) return;
  const T = S.tst[k] = S.tst[k] || {alvo:'cada'}, g = grupoTst(d);
  const quem = T.alvo==='cada' || T.alvo==='grupo' ? g : g.filter(c=>c.id===T.alvo);
  if (!quem.length){ M.toast('Ponha personagens no grupo desta masmorra para rolar.'); return; }
  const cfg = {per:['per:percepcao', e.det, 'Procurar'], inv:['per:investigacao', e.det, 'Investigar'], des:[M.desarmar(e.des||'prestidigitacao'), e.det, 'Desarmar'], sv:e.sv ? ['res:'+e.sv.ab, e.sv.cd, 'Resistência'] : null}[tp];
  if (!cfg) return;
  const [chave, cd, rot] = cfg, local = e.lugar+' · '+rot; /* sem o nome do elemento: o histórico é visto pelos jogadores */
  T.tipo = tp; T.cd = cd; T.dano = null;
  T.res = quem.map(c=>{ const r = M.teste(c.id, chave, {cd, local, quieto:true, oculta:!!T.oculta, sala:e.lugar}); return r && {id:c.id, nome:c.nome, total:r.total, nat:r.nat, piso:r.piso||0, dados:r.dados, bonus:r.bonus, ok:r.ok}; }).filter(Boolean);
  const n = T.res.filter(x=>x.ok).length;
  T.grupo = T.alvo==='grupo' ? n*2 >= T.res.length : null;
  const passou = T.alvo==='grupo' ? T.grupo : n>0;
  if (tp==='sv' && e.sv.dano){ const r = rollExpr(e.sv.dano); T.dano = {expr:e.sv.dano, total:r.total, dados:r.dados, tipo:e.sv.tipo, metade:e.sv.metade};
    /* Evasão (mesa.html, evasaoDe): em Destreza com metade no sucesso, passar = sem dano e falhar = metade */
    T.res.forEach(x=>{ x.ev = e.sv.ab==='DES' && e.sv.metade && M.evasao ? M.evasao(x.id, d.id) : ''; x.n = x.ev ? (x.ok ? 0 : Math.floor(r.total/2)) : x.ok ? (e.sv.metade ? Math.floor(r.total/2) : 0) : r.total; }); }
  let mudou = false;
  if ((tp==='per' || tp==='inv') && passou && !e.o[e.flag]){ e.o[e.flag] = true; mudou = true; }
  if (tp==='des' && passou && !e.o.desarmada){ e.o.desarmada = true; e.o.achada = true; mudou = true; }
  if (mudou) mudouVisao(); else render();
}
function danoTeste(k, id){
  const T = S.tst[k]; if (!T || !T.res) return;
  T.res.filter(x=>(!id || x.id===id) && x.n>0 && !x.aplicado).forEach(x=>{ M.mudarPv(x.id, 'dano', x.n); x.aplicado = true; });
  render();
}
function testeCtl(d, k){
  const e = elem(d, k); if (!e) return '';
  const g = grupoTst(d);
  if (!g.length) return '<p class="muted small" style="margin:8px 0 0">Para rolar testes daqui, ponha personagens no grupo desta masmorra.</p>';
  const T = S.tst[k] || {alvo:'cada'}, achada = !!e.o[e.flag], desarm = !!e.o.desarmada;
  const pass = achada ? [] : g.map(c=>({c, p:M.passiva(c.id)})).filter(x=>x.p!=null && x.p>=e.det);
  const passiva = achada ? '' : pass.length
    ? '<div class="tst-pass">👁 <b>'+pass.map(x=>h(x.c.nome)+' ('+x.p+')').join(', ')+'</b> '+(pass.length>1?'notam':'nota')+' algo pela Percepção passiva (CD '+e.det+'). Só você vê este aviso.</div>'
    : '<div class="small muted">Ninguém do grupo nota pela Percepção passiva (CD '+e.det+').</div>';
  const st = armPer(k) ? desarm ? '<span class="badge">Resolvido</span>' : achada ? '<span class="badge gold">Encontrado</span>' : '<span class="badge">Escondido</span>'
    : desarm ? '<span class="badge">Desarmada</span>' : achada ? '<span class="badge gold">Encontrada</span>' : '<span class="badge">Escondida</span>';
  const alvo = '<select class="btn sm" data-act-change="tst-alvo" data-k="'+k+'" aria-label="Quem rola">'
    + [['cada','Todos (cada um por si)'],['grupo','Teste em grupo (metade passa)'], ...g.map(c=>[c.id, c.nome])].map(([v,l])=>'<option value="'+h(v)+'"'+(T.alvo===v?' selected':'')+'>'+h(l)+'</option>').join('') + '</select>';
  const bts = [];
  if (!achada){ bts.push('<button class="btn sm pri" data-act="tst" data-k="'+k+'" data-t="per">Procurar (Percepção)</button>'); bts.push('<button class="btn sm" data-act="tst" data-k="'+k+'" data-t="inv">Investigação</button>'); }
  if (e.trap && achada && !desarm) bts.push('<button class="btn sm pri" data-act="tst" data-k="'+k+'" data-t="des">Desarmar</button>');
  if (e.sv && !desarm) bts.push('<button class="btn sm" data-act="tst" data-k="'+k+'" data-t="sv">Teste de resistência ('+e.sv.nome+' CD '+e.sv.cd+')</button>');
  if (!achada && d.id) bts.push('<button class="btn sm" data-act="tst-pedir" data-k="'+k+'" title="Aparece na tela de cada jogador para ele rolar Percepção pela própria ficha">📱 Pedir aos jogadores</button>');
  if (achada && !desarm) bts.push('<button class="btn sm" data-act="tst-esconder" data-k="'+k+'" title="Marcar como não encontrada">Esconder de novo</button>');
  let res = '';
  if (T.res && T.res.length){
    const nome = {per:'Percepção', inv:'Investigação', des:'Desarmar', sv:'Resistência'}[T.tipo];
    const lin = T.res.map(x=>{
      const nat = x.nat===20 ? ' <span class="n20">20 natural</span>' : x.piso ? ' <span class="muted small">(Talento Confiável)</span>' : x.nat===1 ? ' <span class="n1">1 natural</span>' : '';
      const dano = x.n!=null ? (x.n>0 ? ' · '+x.n+' de dano '+(x.aplicado ? '<span class="muted">(aplicado)</span>' : '<button class="btn sm" data-act="tst-dano" data-k="'+k+'" data-id="'+h(x.id)+'">Aplicar</button>') : ' · sem dano')+(x.ev ? ' <span class="muted small">('+h(x.ev)+')</span>' : '') : '';
      const dispara = T.tipo==='des' && !x.ok && x.total <= T.cd-5 ? ' · <b class="n1">falhou por 5 ou mais: a armadilha dispara</b>' : '';
      return '<div><b>'+h(x.nome)+'</b> <span class="muted">· d20 ['+x.dados.join(', ')+']'+(x.piso?' → '+x.piso:'')+' '+(x.bonus<0?'−'+(-x.bonus):'+'+x.bonus)+' =</span> <span class="t">'+x.total+'</span> '+(x.ok?'<span class="n20">✅</span>':'<span class="n1">❌</span>')+nat+dano+dispara+'</div>';
    }).join('');
    const okN = T.res.filter(x=>x.ok).length;
    const resumo = T.grupo!=null ? 'Teste em grupo: '+okN+' de '+T.res.length+' passaram → <b class="'+(T.grupo?'n20':'n1')+'">o grupo '+(T.grupo?'passa':'falha')+'</b>'
      : T.tipo==='sv' ? okN+' de '+T.res.length+' passaram' : okN ? '<b class="n20">Sucesso</b>'+(T.tipo==='des'?': armadilha desarmada.':': elemento encontrado.') : '<b class="n1">Ninguém conseguiu.</b>'+(T.tipo==='des'?'':' O elemento continua escondido.');
    const dn = T.dano ? '<div>Dano: '+h(T.dano.expr)+' ['+T.dano.dados.join(', ')+'] = <b>'+T.dano.total+'</b> '+h(T.dano.tipo)+(T.dano.metade?' (sucesso: metade)':' (sucesso: nenhum)')+(T.res.some(x=>x.n>0 && !x.aplicado) ? ' <button class="btn sm pri" data-act="tst-dano" data-k="'+k+'" data-id="">Aplicar em todos</button>' : '')+'</div>' : '';
    res = '<div class="rol-lista" aria-live="polite" style="margin-top:6px"><div class="small muted">'+nome+' CD '+T.cd+'</div>'+lin+dn+'<div>'+resumo+'</div></div>';
  }
  const oc = '<label class="small row" style="gap:4px;align-items:center"><input type="checkbox" data-act-change="tst-oculta" data-k="'+k+'"'+(T.oculta?' checked':'')+'> Rolagem oculta</label>';
  let resp = '';
  const pdv = d.id && M.cmbPedido(d.id); if (!T.pedido && pdv && pedChave(pdv)===k) T.pedido = pdv.id;
  if (T.pedido && d.id){ const rs = M.cmbRespostas(d.id, T.pedido), esperam = grupoTst(d).filter(c=>!rs.some(r=>r.charId===c.id));
    const okR = rs.some(r=>r.ok);
    resp = '<div class="rol-lista" style="margin-top:6px"><div class="small muted">Pedido aos jogadores · Percepção CD '+e.det+'</div>'
      + rs.map(r=>'<div><b>'+h(r.nome)+'</b> '+(r.dados ? '<span class="muted">· d20 ['+r.dados.join(', ')+']'+(r.piso?' → '+r.piso:'')+' =</span> <span class="t">'+r.total+'</span> '+(r.ok?'<span class="n20">✅</span>':'<span class="n1">❌</span>') : '<span class="muted">· rolou</span>')+'</div>').join('')
      + (esperam.length ? '<div class="small muted">⏳ Esperando: '+esperam.map(c=>h(c.nome)).join(', ')+'</div>' : '')
      + (okR && !achada ? '<div><button class="btn sm pri" data-act="tst-achar" data-k="'+k+'">Marcar como encontrada</button></div>' : '') + '</div>'; }
  return '<div class="tst"><div class="row" style="gap:6px;align-items:center">'+st+alvo+oc+'</div>'+passiva+'<div class="row" style="gap:6px">'+bts.join('')+'</div>'+res+resp+'</div>';
}
function roomView(d, i, edit, parte){
  const s = d.salas[i], r = d.mapa.rooms[i], W_ = palavras(d);
  const vis = d.salas.map((_,j)=>j).filter(j=>salaVisivel(d,j)), pos = vis.indexOf(i), ant = vis[(pos-1+vis.length)%vis.length], prox = vis[(pos+1)%vis.length];
  const secreta = (d.mapa.secretas||[]).some(x=>x.sala===i);
  const tiposOpc = Object.entries(TIPOS).filter(([k])=>(k!=='secreta' || secreta || s.tipo==='secreta') && ((k!=='subida' && k!=='descida') || s.tipo===k));
  const det = TDC.det[tierOf(paramsAndar(d).nivel)-1];
  const portasSec = !edit ? [] : d.mapa.doors.filter(o=>o.t==='secreta').map(dr=>{
    const dir = ['norte','sul','oeste','leste'].find(dd=>portaNaParede(dr, r, dd)); if (!dir) return null;
    const dst = destinoPorta(d.mapa, dr, i);
    return 'Parede '+dir+(dst>=0?' → sala '+(dst+1)+((d.mapa.secretas||[]).some(y=>y.sala===dst)?' (secreta)':''):'');
  }).filter(Boolean);
  const soEv = parte==='eventos', semEv = parte==='sala';
  const cab = `<div class="panel" style="display:flex;flex-direction:column;gap:10px">
      <div class="row sala-ir" style="justify-content:space-between"><button class="btn sm" data-act="sel" data-i="">← Visão geral</button>
        <span class="row"><button class="btn sm" data-act="sel" data-i="${ant}" aria-label="${W_.S} anterior">‹</button><button class="btn sm" data-act="sel" data-i="${prox}" aria-label="Próxima ${W_.s}">›</button></span></div>
      <div class="row">${s.tipo?`<span class="chip t-${h(s.tipo)}">${h(TIPOS[s.tipo]||s.tipo)}</span>`:''}${grupoAqui(d,i)?'<span class="badge gold">O grupo está aqui</span>':''}${d.andares?`<span class="badge">Andar ${d.andar+1}</span>`:''}<span class="muted small num">${fmt(r.w*1.5)} × ${fmt(r.h*1.5)} m</span></div>
      <h2>${i+1}. ${h(s.nome)}</h2>
      <p class="prose" style="margin:0">${h(s.desc)}</p>
      <p class="muted" style="margin:0"><i>${h(s.sentido)}</i></p>
      ${s.obj && s.obj.length ? `<p class="prose" style="margin:0">${h(objAmbiente(s, i))}</p>` : ''}
      ${d.andares && ehEscada(s,'descida') && d.andar<d.andares.length-1 ? `<div class="row"><button class="btn sm pri" data-act="andar" data-k="${d.andar+1}" data-sel="0">Descer para o andar ${d.andar+2} →</button></div>` : ''}
      ${d.andares && ehEscada(s,'subida') && d.andar>0 ? `<div class="row"><button class="btn sm" data-act="andar" data-k="${d.andar-1}" data-sel="desce">← Subir para o andar ${d.andar}</button></div>` : ''}
      ${edit?`<div class="row"><button class="btn sm" data-act="reroll-sala" data-i="${i}">Gerar ${W_.s} de novo</button>${s.encontro?`<button class="btn sm" data-act="reroll-enc" data-i="${i}">Trocar encontro</button>`:''}
        <select id="tipo-${i}" class="btn sm" data-act-change="tipo" data-i="${i}" aria-label="Mudar tipo da ${W_.s}">${tiposOpc.map(([k,v])=>opt(k,s.tipo,'Tipo: '+v)).join('')}</select></div>${arnBotoes(d, i)}`:''}
      ${edit ? `<div class="row"><span class="muted small">${(d.nevoa===true || secreta) ? (s.revelada ? 'Os jogadores veem esta '+W_.s+' no mapa.' : 'Escondida dos jogadores até você revelar.') : 'Os jogadores veem esta '+W_.s+' (névoa de guerra desligada).'}</span>${(d.nevoa===true || secreta) ? `<button class="btn sm" data-act="revelar" data-i="${i}">${s.revelada?'Esconder dos jogadores':'Revelar aos jogadores'}</button>` : ''}${grupoAqui(d,i) ? '' : `<button class="btn sm" data-act="grupo-aqui" data-i="${i}">O grupo está aqui</button>`}</div>` : ''}
    </div>`;
  return `${soEv ? '' : cab}
    ${edit && !soEv ? objPainel(d, i) : ''}
    ${edit && !semEv ? armCorrHtml(d, i) + perCorrHtml(d, i) : ''}
    ${!soEv && portasSec.length ? `<div class="panel"><h3>Porta secreta</h3><ul class="plain">${portasSec.map(t=>`<li>${h(t)}</li>`).join('')}</ul><p class="muted small" style="margin:6px 0 0">Sabedoria (Percepção) CD ${det} para encontrar. Os jogadores não veem este quadro.</p>${testeCtl(d, 's'+i)}</div>` : ''}
    ${semEv ? '' : encHtml(s.encontro, edit ? '<span class="row">'+TOK.botaoEnc(d, i)+verCtl('enc', i, s.verEnc)+'</span>' : '', !edit)}
    ${!semEv && edit && (s.encontro || (d.id && TOK.naSala && TOK.naSala(d, i).length)) ? `<div class="row" style="gap:8px;margin:-4px 0 0">${cmbBtn(d, i)}</div>` : ''}
    ${soEv ? '' : grupoHtml(d, edit)}
    ${!semEv && s.armadilha?`<div class="panel"><h3>Armadilha · ${h(s.armadilha.nome)}</h3><dl class="kv"><dt>Gatilho</dt><dd>${h(s.armadilha.gatilho)}</dd><dt>Perceber</dt><dd>Sabedoria (Percepção) CD ${s.armadilha.det}</dd><dt>Desarmar</dt><dd>${s.armadilha.desarmar ? h(s.armadilha.desarmar)+' (CD '+s.armadilha.det+')' : 'Destreza (Prestidigitação) com Ferramentas de Ladrão CD '+s.armadilha.det}</dd></dl><p style="margin:8px 0 0">${h(s.armadilha.efeito)}</p>${edit ? testeCtl(d, 'a'+i) + armCtlHtml(d, 'a'+i) + arnCtl(d, 'a'+i) : ''}</div>`:''}
    ${!edit && !soEv && s.armAchada ? `<div class="panel"><h3>Armadilha encontrada · ${h(s.armAchada.nome)}</h3><p style="margin:0">Gatilho: ${h(s.armAchada.gatilho)}</p><p class="small ${s.armAchada.desarmada?'':'muted'}" style="margin:6px 0 0">${s.armAchada.desarmada ? 'Desarmada.' : 'Ainda armada.'}</p></div>` : ''}
    ${!semEv && s.perigo && edit ? `<div class="panel"><h3>Perigo · ${h(s.perigo.nome)}</h3>${perDl(s.perigo)}${testeCtl(d, 'p'+i)}${armCtlHtml(d, 'p'+i)}${arnCtl(d, 'p'+i)}<p class="muted small" style="margin:8px 0 0">Os jogadores não veem este quadro. A área do perigo só aparece para eles depois de encontrado.</p></div>` : ''}
    ${!edit && !soEv && s.perAchado ? `<div class="panel"><h3>Perigo encontrado · ${h(s.perAchado.nome)}</h3>${s.perAchado.desc ? `<p style="margin:0">${h(s.perAchado.desc)}</p>` : ''}<p class="small ${s.perAchado.resolvido?'':'muted'}" style="margin:6px 0 0">${s.perAchado.resolvido ? 'Resolvido.' : 'Ainda perigoso: evite a área verde no mapa.'}</p></div>` : ''}
    ${soEv && edit ? (b=>b && `<div class="panel">${b}</div>`)(arnBotoes(d, i)) : ''}
    ${!soEv && s.misterio?`<div class="panel"><h3>Mistério</h3><p class="prose" style="margin:0">${h(s.misterio)}</p></div>`:''}
    ${!soEv && s.descanso?`<div class="panel"><h3>Lugar seguro</h3><p style="margin:0">${h(s.descanso)}</p></div>`:''}
    ${!soEv && s.pista?`<div class="panel"><h3>Pista</h3><p style="margin:0">${h(s.pista)}</p></div>`:''}
    ${!soEv && s.tesouro?`<div class="panel"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">Tesouro</h3>${edit ? verCtl('tes', i, s.verTes) : ''}</div><dl class="kv"><dt>Moedas</dt><dd>${h(s.tesouro.moedas)}</dd></dl>${s.tesouro.itens.length?`<ul class="plain" style="margin-top:8px">${s.tesouro.itens.map(t=>`<li>${linkItem(t)}</li>`).join('')}</ul>`:''}${edit && M.saque ? M.saque.salaHtml(s, i) : ''}</div>`:''}
    ${edit && !soEv?`<div class="panel"><h3>Anotações do mestre</h3><textarea id="notas-${i}" data-notas="${i}" placeholder="Só você vê estas anotações.">${h(s.notas||'')}</textarea></div>`:''}${edit && !soEv && M.lembrancas ? M.lembrancas([s.nome, s.desc, s.notas].filter(Boolean).join(' ')) : ''}`;
}
/* o mestre vê a mini aba Eventos quando a sala tem encontro, armadilha, perigo ou armadilha/perigo de corredor perto */
const temEventos = (d, i) => { const s = d.salas[i]; return !!(s && (s.encontro || s.armadilha || s.perigo || (armCorrHtml(d, i) + perCorrHtml(d, i)).trim())); };
/* onde o grupo está (todos veem) */
function ondeGrupo(d){
  const g = d.grupoEm; if (!g) return '';
  if ((g.andar||0)!==(d.andar||0)) return `<dt>Onde o grupo está</dt><dd><button class="rl" data-act="andar" data-k="${g.andar||0}" data-sel="${g.sala}">no andar ${(g.andar||0)+1}</button></dd>`;
  if (!salaVisivel(d, g.sala)) return '';
  return `<dt>Onde o grupo está</dt><dd><button class="rl" data-act="sel" data-i="${g.sala}">${palavras(d).s} ${g.sala+1} · ${h(d.salas[g.sala].nome)}</button></dd>`;
}
/* painel do mestre: névoa de guerra */
function nevoaHtml(d){
  const W_ = palavras(d), on = d.nevoa===true;
  const comuns = d.salas.map((_,i)=>i).filter(i=>!(d.mapa.secretas||[]).some(x=>x.sala===i)), rev = comuns.filter(i=>d.salas[i].revelada===true).length;
  return `<div class="panel"><h3>O que os jogadores veem</h3>
    <div class="row" style="justify-content:space-between"><span>Névoa de guerra: <b>${on?'ligada':'desligada'}</b>${on?` · ${rev} de ${comuns.length} ${W_.p} reveladas${d.andares?' neste andar':''}`:''}</span><button class="btn sm" data-act="nevoa">${on?'Desligar':'Ligar'}</button></div>
    ${on ? `<div class="row" style="margin-top:8px"><button class="btn sm" data-act="revelar-todas">Revelar todas</button><button class="btn sm" data-act="esconder-todas">Esconder todas</button></div>` : ''}
    ${on && d.mapa.planta && corredoresPlanta(d.mapa).ids.length ? (()=>{ const ids = corredoresPlanta(d.mapa).ids, rv = new Set(d.mapa.corrRev||[]), n = ids.filter(x=>rv.has(x)).length;
      return `<p class="small" style="margin:8px 0 0">Corredores: <b>${n} de ${ids.length}</b> revelados. Toque num corredor no mapa para revelar ou esconder; os escondidos ficam escurecidos para você. "Revelar todas" e "Esconder todas" valem também para eles.</p>`; })() : ''}
    <p class="muted small" style="margin:8px 0 0">Monstros e tesouros ficam escondidos dos jogadores até você mostrar, no painel de cada ${W_.s}. Armadilhas, perigos, monstros errantes e anotações nunca aparecem para eles.${d.publicada?' Com a masmorra à vista dos jogadores, o que você revela é salvo na hora.':''}</p></div>`;
}
function overview(d, edit){
  const W_ = palavras(d), p = d.params, pa = paramsAndar(d), vis = d.salas.map((_,j)=>j).filter(j=>salaVisivel(d,j)), xpTot = vis.reduce((t,j)=>t+(d.salas[j].encontro?d.salas[j].encontro.xp:0),0);
  const oc = celulasOcultas(d), nSec = (d.mapa.secretas||[]).length;
  const portas = d.mapa.doors.filter(x=>!oc||!oc.has(x.y*d.mapa.w+x.x)).reduce((o,x)=>(o[x.t]=(o[x.t]||0)+1,o),{});
  return `<div class="panel" style="display:flex;flex-direction:column;gap:10px">
      <div class="row"><span class="badge gold">${h(TEMAS[p.tema].nome)}</span><span class="badge">Nível ${p.nivel}</span><span class="badge">${p.jogadores} personagens</span>${d.andares?`<span class="badge gold">Andar ${d.andar+1} de ${d.andares.length}</span>${d.andar?`<span class="badge" style="color:var(--orange);border-color:var(--orange)">Desafio de nível ${pa.nivel}</span>`:''}`:''}<span class="badge">${vis.length} ${W_.p}${d.andares?' neste andar':''}${edit&&nSec?` (${nSec} secreta${nSec>1?'s':''})`:''}</span></div>
      <h3 style="margin:0">Gancho</h3><p class="prose" style="margin:0">${h(d.gancho)}</p>${d.aventura ? `<p class="small muted" style="margin:0">${(window.IA_TAG||'')} Salas descritas por IA a partir da aventura.</p>` : d.pedido && d.pedido.ia ? `<p class="small muted" style="margin:0">${(window.IA_TAG||'')} Salas descritas por IA a partir do pedido.</p>` : ''}
      ${edit && !temObjetos(d) ? `<div class="notice small">Esta masmorra não tem objetos nas salas (móveis, pilares, rochas). <button class="btn sm" data-act="obj-por">Pôr objetos nas salas</button></div>` : ''}
      <dl class="kv">${ondeGrupo(d)}${edit && d.aventura ? `<dt>Aventura</dt><dd>${h(d.aventura.titulo)}, capítulo ${h(d.aventura.n)}</dd>` : ''}${edit && d.pedido ? `<dt>Pedido</dt><dd>${h(d.pedido.titulo)}${d.pedido.paga ? ' · paga ' + h(d.pedido.paga) : ''}${d.pedido.onde ? ' · ' + h(d.pedido.onde) : ''}</dd>` : ''}${edit ? `<dt>${d.chefe||d.aventura||d.pedido?'Chefe':'Mente por trás'}</dt><dd>${h(cap(d.vilao))}${d.chefe&&MON_BY_EN[d.chefe.en]?`, <button class="rl" data-act="mon" data-en="${h(d.chefe.en)}">${h(d.chefe.b)}</button>`:''}</dd><dt>XP dos encontros</dt><dd>${fmt(xpTot)} XP ${d.andares?'neste andar':'no total'}</dd>` : ''}${d.andares?`<dt>Andares</dt><dd>${d.andares.length} · o chefe está no andar ${d.andares.length}. Cada andar abaixo do primeiro tem desafio de 1 nível a mais (${d.andares.map((_,k)=>'andar '+(k+1)+': nível '+nivelAndar(p.nivel,k)).join(', ')}).</dd>`:''}
        ${TEMAS[p.tema].aberto || !edit ?'':`<dt>Portas</dt><dd>${portas.normal||0} comuns · ${portas.trancada||0} trancadas (Destreza (Prestidigitação) CD ${TDC.det[tierOf(pa.nivel)-1]}) · ${portas.emperrada||0} emperradas (Força (Atletismo) CD ${TDC.det[tierOf(pa.nivel)-1]-2})${edit?` · ${portas.secreta||0} secretas`:''}${portas.janela ? ` · ${portas.janela} ${portas.janela===1?'janela':'janelas'}` : ''}</dd>`}</dl>
    </div>
    ${edit ? nevoaHtml(d) : ''}
    ${grupoHtml(d, edit)}
    <div class="panel"><h3>${W_.P}${d.andares?' · andar '+(d.andar+1):''}</h3><div class="rooms">${d.salas.map((s,i)=>!salaVisivel(d,i)?'':`<button class="roomlink" data-act="sel" data-i="${i}"><span class="n">${i+1}</span><span>${h(s.nome)}${edit&&s.armadilha?'<span class="arm-m" title="Tem armadilha (só você vê)" aria-label="tem armadilha">▲</span>':''}${edit&&s.perigo?'<span class="per-m" title="Tem perigo (só você vê)" aria-label="tem perigo">◆</span>':''}${grupoAqui(d,i)?'<span class="grp-m" title="O grupo está aqui">G</span>':''}${edit&&d.nevoa===true&&!reveladaJog(d,i)?'<span class="muted small" style="margin-left:6px">(escondida)</span>':''}</span>${s.tipo?`<span class="chip t-${h(s.tipo)}">${h(TIPOS[s.tipo]||s.tipo)}</span>`:'<span></span>'}</button>`).join('')}</div></div>
    ${edit ? armCorrHtml(d) + perCorrHtml(d) + arnMapaHtml(d) : ''}
    ${edit && d.errantes ? `<div class="panel"><h3>Monstros errantes (role 1d6 a cada 30 minutos; 6 = encontro)</h3><table class="d6"><tbody>${d.errantes.map((e,i)=>`<tr><td>${i+1}</td><td>${linkMon(e)}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
}
/* en = monstro da ficha: o mestre ganha 🎲 nas ações com "Acerto:" (ataque rolado pela Mesa, mesa-dano.js) */
function statLinesHtml(lines, en){
  const atk = l => !en || !isMestre() ? '' : M.danoTem && M.danoTem(l) ? ` <button class="btn sm mon-atk-b" data-act="mon-atk" data-en="${h(en)}" data-l="${h(l)}" title="Rolar este ataque" aria-label="Rolar este ataque">🎲</button>`
    : M.danoTemRes && M.danoTemRes(l) ? ` <button class="btn sm mon-atk-b" data-act="mon-area" data-en="${h(en)}" data-l="${h(l)}" title="Usar como efeito em área no combate" aria-label="Usar como efeito em área no combate">💥</button>` : '';
  return lines.map(l=>{ const i = l.indexOf('. '); return (i>0 && i<70) ? `<p><b>${h(l.slice(0,i+1))}</b> ${h(l.slice(i+2))}${atk(l)}</p>` : `<p>${h(l)}${atk(l)}</p>`; }).join('');
}
/* textos do mestre de monstros e itens ficam na mesma coleção "monstros" (itens com prefixo "item-") */
/* o que o mestre digita na ficha fica em S.popRasc {id do campo: texto}: rolagens e combate redesenham a tela no meio da edição */
const rascPop = (id, v) => id in S.popRasc ? S.popRasc[id] : v;
function manterRolagem(){
  const ta = document.getElementById('mon-txt'), cx = ta && ta.closest('.mpop'); if (!ta) return;
  const y = ta.scrollTop, yc = cx ? cx.scrollTop : 0, alt = ta.style.height;
  queueMicrotask(() => { const t = document.getElementById('mon-txt'); if (!t || t === ta) return; if (alt) t.style.height = alt; t.scrollTop = y; const c = t.closest('.mpop'); if (c) c.scrollTop = yc; });
}
const isItemPop = () => typeof S.pop==='string' && S.pop.startsWith('item:');
const popSlug = () => isItemPop() ? itemSlug(itemKey(S.pop.slice(5))) : monSlug(S.pop);
function itemPopView(){
  const txt = S.pop.slice(5), k = itemKey(txt); if (!k) return '';
  const [nome, rar] = txt.split(' · '), it = ITEM_DESC[k], slug = itemSlug(k);
  const custom = S.monTxt[slug] && typeof S.monTxt[slug].texto==='string' ? S.monTxt[slug].texto : null;
  const base = it.linhas.join('\n'), im = HB_ITEM[k] && !S.popEdit ? imgDe({item:k}) : null, verImg = im && (isMestre() || im.jogadores);
  const body = S.popEdit ? `<textarea id="mon-txt" aria-label="Descrição do item">${h(rascPop('mon-txt', custom ?? base))}</textarea>
      <p class="small muted" style="margin:0">Uma linha por item. O trecho até o primeiro ponto aparece em destaque.${k!==nome?' O texto vale para todos os itens "'+h(k)+'".':''}</p>
      <div class="row"><button class="btn pri" data-act="mon-save">Salvar texto</button><button class="btn" data-act="mon-cancel">Cancelar</button></div>`
    : statLinesHtml((custom ?? base).split('\n').filter(x=>x.trim()));
  return `<div class="mpop-bg" data-act="pop-bg"><div class="mpop" data-act="noop" role="dialog" aria-modal="true" aria-label="Descrição de ${h(nome)}">
    <div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2>${h(nome)}</h2><div class="en">Item mágico${rar?' '+h(rar):''} · ${h(it.sint||'Não exige sintonia')}</div></div><button class="btn sm" data-act="pop-close" id="pop-close">Fechar</button></div>
    ${verImg?`<figure class="mon-img${S.imgZoom?' grande':''}"><button class="mon-img-b" data-act="img-zoom" aria-label="${S.imgZoom?'Diminuir':'Ampliar'} a imagem"><img src="${h(imgSrc(im))}" alt="Imagem de ${h(nome)}"></button></figure>${isMestre()?'<div class="row">'+(im.jogadores?'<span class="badge gold">Os jogadores veem a imagem</span>':'<span class="badge">Só o mestre vê a imagem</span>')+'</div>':''}`:''}
    <div class="sb">${body}</div>
    ${S.popEdit?'':`<div class="row" style="justify-content:space-between"><span class="small muted">${HB_ITEM[k]?'Homebrew · Fonte: '+h(fonteTxt(HB_ITEM[k].fonte))+(custom!=null?' · texto editado pelo mestre':''):custom!=null?'Texto editado pelo mestre.':'Resumo do app, escrito com ajuda de IA; em caso de dúvida, o mestre decide.'}</span>
      ${isMestre()?`<span class="row"><button class="btn sm" data-act="mon-edit">Editar texto</button>${custom!=null?`<button class="btn sm danger" data-act="mon-reset">${S.popResetArm?'Confirmar: voltar ao resumo':'Voltar ao resumo'}</button>`:''}</span>`:''}</div>`}
  </div></div>`;
}
/* ===== MODELO ÚNICO DE MONSTRO =====
   Fontes: ficha oficial (SRD 5.2.1, dados-srd.js), resumo em português (STATS, dados-regras.js), Homebrew (HB_MON; o
   Homebrew também entra em STATS) e o que o mestre salvou em monstros/{slug}. Toda a Mesa lê monstro por aqui:
   monstro(en) = com as edições do mestre; monstro(en, {semMestre:true}) = só os dados de base (geração de masmorras).
   Números: mestre > SRD > STATS/Homebrew. Campo salvo (mesmo vazio/null) vence; docs antigos só têm "texto".
   Campos: ca, pv, pvN (número), desl, atr[6] | null, ini (número), tipo, info [[rótulo, texto]], texto, pag,
   oficial (objeto do SRD), hb (doc do Homebrew), fonte ('srd' | 'homebrew' | 'resumo' | null), editada, textoMeu, resumoPt. */
const iniNum = v => { const m = /([+\-−]?\d+)/.exec(String(v==null?'':v)); return m ? +m[1].replace('−','-') : null; };
function monstro(en, op){ return monFicha(en, op && op.semMestre ? null : S.monTxt[monSlug(en)]); }
function monFicha(en, cu){
  const o = SRD[en] || null, s = STATS[en], c = cu && typeof cu==='object' ? cu : null;
  const b = o || s;
  const has = k => !!c && Object.prototype.hasOwnProperty.call(c, k);
  const txt = v => v==null ? '' : String(v);
  let atr = has('atr') ? c.atr : (b ? b.atr : null);
  atr = Array.isArray(atr) && atr.length===6 && atr.every(v=>Number.isFinite(Number(v)) && String(v).trim()!=='') ? atr.map(Number) : null;
  const meu = has('texto') && typeof c.texto==='string';
  const hb = HB_MON[en] || null, hf = hb && hb.ficha || null;
  const pv = has('pv') ? txt(c.pv) : (b ? b.pv : '');
  const iniB = iniNum(o && o.ini) ?? iniNum(hf && hf.ini);
  const atrB = s && Array.isArray(s.atr) ? s.atr : null;
  return {
    ca: has('ca') ? (c.ca==null || c.ca==='' ? null : txt(c.ca)) : (b ? String(b.ca) : null),
    pv,
    pvN: [pv, o && o.pv, s && s.pv, hf && hf.pv].map(v => parseInt(String(v||''), 10)).find(n => n > 0) || 0,
    tipo: String((o && o.tipo) || (hf && hf.tipo) || ''),
    ini: iniB != null ? iniB : atrB && atrB[1] ? Math.floor((atrB[1]-10)/2) : 0,
    info: o ? (o.info || []) : hf ? (hf.info || []).filter(x => Array.isArray(x) && x[0] && x[1]) : [],
    hb, fonte: o ? 'srd' : hb ? 'homebrew' : s ? 'resumo' : null,
    desl: has('desl') ? txt(c.desl) : (b ? b.desl : ''),
    atr, pag: has('pag') ? txt(c.pag) : '',
    texto: meu ? c.texto : (s && !o ? s.linhas.join('\n') : ''),
    textoMeu: meu, resumoPt: !meu && !!s && !o, oficial: o,
    editada: !!c
  };
}
const oficialTexto = o => o.secoes.map(([t,ls]) => '— '+t+' —\n'+ls.join('\n')).join('\n');
function oficialHtml(o, ingles, en){
  const ss = ingles ? (o.secoesEn || o.secoes) : o.secoes;
  return ss.map(([t,ls]) => `<h4>${h(t)}</h4>${statLinesHtml(ls, ingles ? null : en)}`).join('');
}
const originalHtml = o => o.secoesEn ? `<details class="oficial"><summary>Ver o texto original em inglês</summary>${oficialHtml(o, true)}</details>` : '';
const SRD_CREDITO = 'This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.';
function lerFichaForm(){
  const v = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
  const a = [0,1,2,3,4,5].map(i=>v('mf-a'+i));
  const algum = a.some(x=>x!==''), todos = a.every(x=>/^\d{1,2}$/.test(x));
  if (algum && !todos) return {erro:'Preencha os seis atributos com números (ex.: 14) ou deixe todos vazios.'};
  return {dados:{ca:v('mf-ca') || null, pv:v('mf-pv'), desl:v('mf-desl'), pag:v('mf-pag'), atr: algum ? a.map(Number) : null, texto: (document.getElementById('mon-txt')||{}).value || ''}};
}
/* ===== imagem dos monstros (coleção "imagens", doc m-<slug>: {asset, jogadores, autor, at}; na demonstração, {url} em dataURL) =====
   O arquivo fica no armazenamento da Mesa (assets, só Editores enviam); jogadores só veem quando jogadores=true. */
/* chave da imagem: nome do monstro (texto) ou {item:nome} para itens do Homebrew */
const imgSlug = en => en && typeof en==='object' ? 'i-'+itemSlug(en.item).slice(5) : 'm-'+monSlug(en);
const imgDe = en => S.imgs[imgSlug(en)] || null;
/* ícones do game-icons.net (dados-icones.js) para os monstros do SRD que não têm imagem enviada */
const ICO = window.MESA_ICONES || {m:{}, i:[]};
/* monstros do Homebrew sem imagem: ícone escolhido pelo nome (palavra-chave) ou, sem acerto, pelo tipo; cor pelo tipo (dragões pela cor no nome) */
const ICO_PALAVRA = [
  [/lich/, 'Lich'], [/vampir/, 'Vampire'], [/esquelet|skelet|ossad/, 'Skeleton'], [/carnical|ghoul|ghast/, 'Ghoul'], [/zumbi|zombie|morto.?vivo/, 'Zombie'],
  [/mumia|mummy/, 'Mummy'], [/fantasma|ghost|espectr|specter|spectre|assombra|banshee|carpideira/, 'Ghost'], [/aparic|wraith|sombra|shadow/, 'Wraith'],
  [/dragao|dragon|drac|serpe\b|wyrm|wyvern/, 'Young Red Dragon'], [/hidra|hydra/, 'Hydra'], [/beholder|observador|\bolho/, 'Gibbering Mouther'], [/devorador de mentes|mind flayer|illithid/, 'Aboleth'],
  [/aranha|spider|aracn/, 'Giant Spider'], [/escorpi|scorpion/, 'Giant Scorpion'], [/centopeia|centipede|verme|worm/, 'Purple Worm'], [/inseto|insect|enxame|swarm|vespa|abelha/, 'Swarm of Insects'],
  [/lobisomem|werewolf/, 'Werewolf'], [/urso.?coruja|owlbear/, 'Owlbear'], [/\blobo|wolf|warg|worg/, 'Wolf'], [/\burso|bear/, 'Brown Bear'], [/javali|boar|\bporco/, 'Boar'],
  [/tigre|tiger|\bleao|lion|pantera|panther|felin|\bgato|\bcat\b/, 'Tiger'], [/macaco|\bape\b|gorila/, 'Ape'], [/\brato|\brat\b|ratazana/, 'Rat'], [/morcego|\bbat\b/, 'Bat'],
  [/cobra|serpente|snake|vibora|naga/, 'Constrictor Snake'], [/crocodil|jacare/, 'Crocodile'], [/\bsapo|\bra\b|toad|frog/, 'Giant Toad'], [/caranguej|crab/, 'Giant Crab'],
  [/tubara|shark/, 'Giant Shark'], [/polvo|octopus|\blula|squid|kraken/, 'Kraken'], [/peixe|fish|sereia|tritao|merfolk|siren/, 'Merfolk Skirmisher'],
  [/harpia|harpy/, 'Harpy'], [/aguia|eagle|falcao|hawk|grifo|griffon/, 'Griffon'], [/corvo|raven|crow/, 'Raven'], [/coruja|\bowl\b/, 'Owl'], [/abutre|vulture/, 'Vulture'],
  [/unicornio|unicorn/, 'Unicorn'], [/cavalo|horse|pegaso|pegasus|corcel/, 'Riding Horse'], [/dinossaur|tiranoss|raptor|\bdino/, 'Tyrannosaurus Rex'],
  [/golem/, 'Iron Golem'], [/armadura|armor|construto|automato|automaton/, 'Animated Armor'], [/gargula|gargoyle|estatua|statue/, 'Gargoyle'],
  [/gosma|\blimo\b|\blodo|ooze|slime|geleia|pudim|pudding|\bcubo|\bcube/, 'Ochre Jelly'], [/mimico|mimic|\bbau\b|chest/, 'Mimic'],
  [/arvore|\btree|treant/, 'Treant'], [/driade|dryad|ninfa|nymph/, 'Dryad'], [/fungo|fungi|fungus|cogumel|mushroom|\bmofo|planta|plant|vinha|\bvine/, 'Shambling Mound'],
  [/succub|sucub|incub/, 'Succubus'], [/cao infernal|hell ?hound/, 'Hell Hound'], [/diabrete|\bimp\b|quasit/, 'Imp'], [/demonio|demon|balor|abismo|abyss/, 'Balor'], [/diabo|devil|infern/, 'Barbed Devil'],
  [/\banjo|angel|celest|\bdeva\b|planetar|\bsolar\b/, 'Deva'], [/\bgenio|djinn|efreet|ifrit/, 'Djinni'],
  [/\bfogo|\bfire|chama|flame|brasa|magma|\blava\b/, 'Fire Elemental'], [/\bagua\b|water|\bonda\b|\bmar\b/, 'Water Elemental'], [/\bar\b|\bair\b|vento|wind|tempest/, 'Air Elemental'], [/\bterra\b|earth|\bpedra|stone|\brocha/, 'Earth Elemental'],
  [/minotaur/, 'Minotaur of Baphomet'], [/\bogro|ogre/, 'Ogre'], [/troll/, 'Troll'], [/ettin/, 'Ettin'], [/gigante|giant|ciclope|cyclop|tita/, 'Hill Giant'],
  [/hobgoblin/, 'Hobgoblin Warrior'], [/bugbear/, 'Bugbear Warrior'], [/goblin/, 'Goblin Warrior'], [/kobold/, 'Kobold Warrior'], [/gnoll/, 'Gnoll Warrior'], [/\borc|\borque/, 'Hobgoblin Warrior'],
  [/bruxa|\bhag\b/, 'Green Hag'], [/medusa|gorgona/, 'Medusa'], [/\bfada|\bfey\b|pixie|sprite|duende/, 'Sprite'],
  [/\bmago|wizard|feiticeir|sorcer|bruxo|warlock|arquimago|archmage|necromant/, 'Mage'], [/sacerdot|clerigo|priest|cultist|\bculto|sectari/, 'Cultist'],
  [/cavaleir|knight|paladino|\bguarda|\bguard\b|soldad|soldier/, 'Knight'], [/assassin|\bladra|\bladrao|thief|ladino|rogue|espiao|\bspy\b/, 'Assassin'], [/bandid|bandit|pirat|saqueador|raider/, 'Bandit'],
  [/berserk|barbar/, 'Berserker'], [/druid/, 'Druid'], [/nobre|noble|\brei\b|rainha|\bking|queen/, 'Noble']
];
const ICO_TIPO = [[/aberra/, 'Aboleth', '#6b3fa0'], [/celest/, 'Deva', '#a87d14'], [/constru/, 'Animated Armor', '#56626b'], [/drag/, 'Young Red Dragon', '#a83232'],
  [/element/, 'Fire Elemental', '#b85a1a'], [/fada|fey/, 'Sprite', '#a8437f'], [/infer|fiend/, 'Barbed Devil', '#7a1f2b'], [/gigante|giant/, 'Hill Giant', '#3f5f8a'],
  [/morto|undead/, 'Skeleton', '#4a4560'], [/monstruos|monstrosit/, 'Chimera', '#5a6628'], [/gosma|ooze/, 'Ochre Jelly', '#3a8045'], [/planta|plant/, 'Shambling Mound', '#2d7438'],
  [/fera|beast/, 'Wolf', '#6d5a2e'], [/humanoid/, 'Bandit', '#2d6a6e']];
const ICO_COR_DRAG = [[/vermelh|\bred\b/, '#b3261e'], [/azul|blue/, '#2563b8'], [/verde|green/, '#2e7d46'], [/negr|\bpret|black/, '#26262b'], [/branc|white/, '#5f7884'],
  [/dourad|\bouro|gold/, '#b08410'], [/prata|prateado|silver/, '#6f7d87'], [/bronze/, '#85562a'], [/cobre|copper/, '#a85a2c'], [/latao|brass/, '#9c7020']];
const semAcento = s => String(s||'').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const icoHb = {};
function icoHomebrew(en){
  const hm = HB_MON[en], m = MON_BY_EN[en], chave = en + '|' + (m ? m.pt : '') + '|' + (hm && hm.ficha && hm.ficha.tipo || '');
  if (chave in icoHb) return icoHb[chave];
  let r = null;
  if (hm){
    const pt = semAcento(m ? m.pt : ''), ing = semAcento(en), nome = pt + ' ' + ing, tipo = semAcento(hm.ficha && hm.ficha.tipo);
    /* o substantivo manda: em português é a primeira palavra que acerta ("Lobo Sombrio"), em inglês a última ("Shadow Wolf") */
    const acha = (s, ultimo) => { let mel = null, pos = -1; ICO_PALAVRA.forEach(([re, alvo]) => { if (!ICO.m[alvo]) return; const g = new RegExp(re.source, 'g'); let k;
      while ((k = g.exec(s))){ if (mel===null || (ultimo ? k.index > pos : k.index < pos)){ mel = alvo; pos = k.index; } if (!k[0].length) g.lastIndex++; } }); return mel; };
    const t = ICO_TIPO.find(([re]) => re.test(tipo)), pa = acha(pt, false) || acha(ing, true), p = pa ? [null, pa] : null;
    const alvo = p ? p[1] : t ? t[1] : 'Bandit', x = ICO.m[alvo], i = x && ICO.i[x[0]];
    let cor = t ? t[2] : x ? x[1] : '#5a4a3a';
    if ((t && t[1]==='Young Red Dragon') || /dragao|dragon/.test(nome)){ const c = ICO_COR_DRAG.find(([re]) => re.test(nome)); if (c) cor = c[1]; }
    if (i) r = {cor, aut:i[0], d:i[2], hb:true};
  }
  return icoHb[chave] = r;
}
const icoDe = en => { const x = ICO.m[en], i = x && ICO.i[x[0]]; return i ? {cor:x[1], aut:i[0], d:i[2]} : HB_MON[en] ? icoHomebrew(en) : null; };
const icoSvg = (en, rot) => { const x = icoDe(en); return x ? `<svg viewBox="0 0 512 512" ${rot ? `role="img" aria-label="${h(rot)}"` : 'aria-hidden="true"'}><rect width="512" height="512" rx="64" fill="${h(x.cor)}"/><path fill="#fff" d="${h(x.d)}"/></svg>` : ''; };
const icoMini = g => icoDe(g.en) ? `<span class="mon-mini ico">${icoSvg(g.en)}</span>` : '';
const imgSrc = x => x ? (x.asset ? '/_blob/'+x.asset : (x.url||'')) : '';
const podeImg = () => !S.dbMode || !!S.assets;
/* recorta (caixa em frações [esq, topo, dir, base]) e reduz para no máximo 900 px; devolve um Blob WebP (ou JPEG) */
async function recortarImg(src, caixa, max){
  const bmp = await createImageBitmap(src);
  const [l,t,r,b] = Array.isArray(caixa) && caixa.length===4 ? caixa : [0,0,1,1];
  const sx = Math.round(Math.max(0,Math.min(1,l))*bmp.width), sy = Math.round(Math.max(0,Math.min(1,t))*bmp.height);
  const sw = Math.max(8, Math.round(Math.max(0,Math.min(1,r))*bmp.width) - sx), sh = Math.max(8, Math.round(Math.max(0,Math.min(1,b))*bmp.height) - sy);
  const k = Math.min(1, (max||900)/Math.max(sw, sh)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(sw*k)); c.height = Math.max(1, Math.round(sh*k));
  c.getContext('2d').drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height); if (bmp.close) bmp.close();
  let blob = await new Promise(res=>c.toBlob(res, 'image/webp', .85));
  if (!blob || blob.type!=='image/webp') blob = await new Promise(res=>c.toBlob(res, 'image/jpeg', .85));
  return blob;
}
const lerDataUrl = blob => new Promise((res, rej)=>{ const f = new FileReader(); f.onload = ()=>res(f.result); f.onerror = rej; f.readAsDataURL(blob); });
async function salvarImg(en, blob, jogadores){
  const slug = imgSlug(en), velho = S.imgs[slug];
  let doc;
  if (S.dbMode){
    if (!S.assets) throw {code:'sem_permissao'};
    const r = await S.assets.upload(blob, {type:blob.type});
    doc = {asset:r.id, jogadores:!!jogadores, autor:M.myId()||'', at:Date.now()};
  } else doc = {url:await lerDataUrl(await recortarImg(blob, null, 500)), jogadores:!!jogadores, autor:M.myId()||'', at:Date.now()};
  S.imgs = {...S.imgs, [slug]:doc};
  await store.saveImagem(slug, doc);
  if (velho && velho.asset && S.assets && velho.asset!==doc.asset) S.assets.delete(velho.asset).catch(e=>falhou('apagar imagem antiga', e));
}
async function removerImg(en){
  const slug = imgSlug(en), velho = S.imgs[slug]; if (!velho) return;
  const novo = {...S.imgs}; delete novo[slug]; S.imgs = novo;
  await store.delImagem(slug);
  if (velho.asset && S.assets) S.assets.delete(velho.asset).catch(e=>falhou('apagar imagem', e));
}
async function imgJogadores(en, v){ const slug = imgSlug(en), x = S.imgs[slug]; if (!x) return; const doc = {...x, jogadores:!!v}; S.imgs = {...S.imgs, [slug]:doc}; await store.saveImagem(slug, doc); }
async function moverImg(de, para){ const a = imgSlug(de), b = imgSlug(para), x = S.imgs[a]; if (!x || a===b) return; S.imgs = {...S.imgs, [b]:x}; await store.saveImagem(b, x); const n = {...S.imgs}; delete n[a]; S.imgs = n; await store.delImagem(a); }
const erroImg = e => e && e.code==='sem_permissao' ? 'Só quem tem acesso de Editor ao QG pode enviar imagens.' : e && e.code==='quota_exceeded' ? 'O espaço de arquivos do QG acabou. Remova imagens que não usa mais.' : e && e.code==='unsupported_type' ? 'Formato de imagem não aceito. Use PNG, JPG ou WebP.' : 'Não foi possível salvar a imagem ('+h((e && (e.code||e.message)) || 'erro')+').';
const IMG_TIPOS = /^image\/(png|jpeg|webp|gif)$/;
async function imgDoArquivo(en, file){
  if (!file) return;
  if (!IMG_TIPOS.test(file.type)){ S.imgMsg = 'Formato de imagem não aceito. Use PNG, JPG ou WebP (fotos HEIC do iPhone: tire um print da tela).'; render(); return; }
  S.imgBusy = true; S.imgMsg = ''; render();
  try { await salvarImg(en, await recortarImg(file, null), imgDe(en) ? imgDe(en).jogadores : false); }
  catch (e){ S.imgMsg = erroImg(e); }
  S.imgBusy = false; render();
}
function imgBloco(m){
  const im = imgDe(m.en), mestre = isMestre(), ver = im && (mestre || im.jogadores);
  const fig = ver ? `<figure class="mon-img${S.imgZoom?' grande':''}"><button class="mon-img-b" data-act="img-zoom" aria-label="${S.imgZoom?'Diminuir':'Ampliar'} a imagem"><img src="${h(imgSrc(im))}" alt="Imagem de ${h(m.pt)}"></button></figure>` : '';
  const ico = !ver && icoDe(m.en);
  const figI = ico ? `<figure class="mon-img mon-ico-fig">${icoSvg(m.en, 'Ícone de '+m.pt)}<figcaption class="credito">Ícone: ${h(ico.aut)}, game-icons.net (CC BY 3.0)${ico.hb ? ' · escolhido pelo nome ou pelo tipo' : ''}${mestre && podeImg() ? ' · uma imagem enviada fica no lugar dele' : ''}</figcaption></figure>` : '';
  if (!mestre || !podeImg()) return fig || figI;
  const ctl = `<div class="row img-ctl">
      <label class="btn sm">${S.imgBusy?'Enviando…':im?'Trocar imagem':'Adicionar imagem'}<input type="file" class="vh" accept="image/png,image/jpeg,image/webp,image/gif" data-img-mon="${h(m.en)}" ${S.imgBusy?'disabled':''}></label>
      ${im?`<button class="btn sm" data-act="img-jog">${im.jogadores?'Esconder dos jogadores':'Mostrar aos jogadores'}</button>
      <button class="btn sm danger" data-act="img-del">${S.imgDelArm?'Confirmar: remover':'Remover imagem'}</button>
      ${im.jogadores?'<span class="badge gold">Os jogadores veem</span>':'<span class="badge">Só o mestre vê</span>'}`:'<span class="small muted">ou cole com Ctrl+V</span>'}</div>${AVISO_APP}
    ${S.imgMsg?`<p class="small" role="alert" style="margin:0;color:var(--red)">${S.imgMsg}</p>`:''}`;
  return (fig || figI) + ctl;
}
/* só a imagem (é o que o jogador abre: ele não vê a ficha) */
function imgPopView(){
  const en = S.pop.slice(4), m = MON_BY_EN[en], im = imgDe(en);
  if (!im || (!isMestre() && !im.jogadores)) return '';
  const nome = m ? m.pt : en;
  return `<div class="mpop-bg" data-act="pop-bg"><div class="mpop" data-act="noop" role="dialog" aria-modal="true" aria-label="Imagem de ${h(nome)}">
    <div class="row" style="justify-content:space-between;align-items:flex-start"><h2>${h(nome)}</h2><button class="btn sm" data-act="pop-close" id="pop-close">Fechar</button></div>
    <figure class="mon-img grande"><img src="${h(imgSrc(im))}" alt="Imagem de ${h(nome)}"></figure></div></div>`;
}
const imgMini = g => { const im = imgDe(g.en); return im && (isMestre() || im.jogadores) ? `<button class="mon-mini" data-act="${fichaJog(g.en)?'jog-ver':'img-ver'}" data-en="${h(g.en)}" aria-label="Ver ${fichaJog(g.en)?'a ficha':'a imagem'} de ${h(g.pt)}"><img src="${h(imgSrc(im))}" alt=""></button>` : ''; };
/* ===== ficha resumida para os jogadores: coleção "monstros", doc jog-<slug> = {ver:true, autor, at}.
   O jogador vê só nome, resistências, imunidades, sentidos e traços (nada de CA, PV, atributos ou ações). */
const jogSlug = en => 'jog-'+monSlug(en);
const fichaJog = en => { const x = S.monTxt[jogSlug(en)]; return !!(x && x.ver); };
async function fichaJogMudar(en, v){
  const slug = jogSlug(en);
  if (v){ const doc = {ver:true, autor:M.myId()||'', at:Date.now()}; S.monTxt = {...S.monTxt, [slug]:doc}; await store.saveMonstro(slug, doc); }
  else { const n = {...S.monTxt}; delete n[slug]; S.monTxt = n; await store.delMonstro(slug); }
}
/* tira do texto da ficha (o do mestre, o do Homebrew/resumo ou o do SRD) só a seção de traços e as linhas de informação */
const MON_ACAO = /Acerto:|^(Multiataque|Ataque Múltiplo)\b|\(Recarga|Salvaguarda de (For|Des|Con|Int|Sab|Car)/i;
function fichaJogDados(en){
  const m = MON_BY_EN[en], st = monstro(en), o = st.oficial;
  const info = st.info;
  const r = {nome: m ? m.pt : en, resist:[], imun:[], sentidos:[], tracos:[]}, txt = {resist:[], imun:[], sentidos:[]};
  const poe = (k, v, alvo) => { const c = semAcento(k).trim(); v = String(v||'').trim(); if (!v) return false;
    const q = /^resist/.test(c) ? 'resist' : /^imun/.test(c) ? 'imun' : /^sentid/.test(c) ? 'sentidos' : ''; if (!q) return false; alvo[q].push(v); return true; };
  info.forEach(x => { if (Array.isArray(x)) poe(x[0], x[1], r); });
  const linhas = st.texto.trim() ? st.texto.split('\n').map(x=>x.trim()).filter(Boolean) : o ? o.secoes.flatMap(([t,ls]) => ['— '+t+' —', ...ls]) : [];
  const temSecao = linhas.some(l => /^—.*—$/.test(l));
  let sec = '';
  linhas.forEach(l => {
    const t = l.match(/^—\s*(.*?)\s*—$/); if (t){ sec = semAcento(t[1]); return; }
    /* linhas "Sentidos. ..." / "Resistências: ..." (resumos sem seções) contam como informação */
    const k = l.match(/^([^.:]{3,40})[.:]\s+(.*)$/); if (k && poe(k[1], k[2], txt)) return;
    if (temSecao ? /^tracos?\b/.test(sec) : !MON_ACAO.test(l)) r.tracos.push(l);
  });
  /* o que está escrito no texto (do mestre ou do resumo) vale no lugar da informação oficial */
  ['resist','imun','sentidos'].forEach(k => r[k] = [...new Set(txt[k].length ? txt[k] : r[k])]);
  return r;
}
function jogPopView(){
  const en = S.pop.slice(4); if (!MON_BY_EN[en] || (!isMestre() && !fichaJog(en))) return '';
  const r = fichaJogDados(en), im = imgDe(en), verImg = im && (isMestre() || im.jogadores), ico = !verImg && icoDe(en);
  const fig = verImg ? `<figure class="mon-img${S.imgZoom?' grande':''}"><button class="mon-img-b" data-act="img-zoom" aria-label="${S.imgZoom?'Diminuir':'Ampliar'} a imagem"><img src="${h(imgSrc(im))}" alt="Imagem de ${h(r.nome)}"></button></figure>`
    : ico ? `<figure class="mon-img mon-ico-fig">${icoSvg(en, 'Ícone de '+r.nome)}<figcaption class="credito">Ícone: ${h(ico.aut)}, game-icons.net (CC BY 3.0)</figcaption></figure>` : '';
  const lin = (rot, xs, vazio) => `<dt>${rot}</dt><dd>${xs.length ? h(xs.join('; ')) : `<span class="muted">${vazio}</span>`}</dd>`;
  return `<div class="mpop-bg" data-act="pop-bg"><div class="mpop" data-act="noop" role="dialog" aria-modal="true" aria-label="Ficha de ${h(r.nome)}">
    <div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2>${h(r.nome)}</h2>${isMestre()?'<div class="en">Como os jogadores veem a ficha</div>':''}</div><span class="row">${isMestre()?`<button class="btn sm" data-act="mon" data-en="${h(en)}">Ficha completa</button>`:''}<button class="btn sm" data-act="pop-close" id="pop-close">Fechar</button></span></div>
    ${fig}
    <dl class="kv info">${lin('Resistências', r.resist, 'Nenhuma')}${lin('Imunidades', r.imun, 'Nenhuma')}${lin('Sentidos', r.sentidos, 'Nenhum especial')}</dl>
    <div class="sb"><h4>Traços</h4>${r.tracos.length ? statLinesHtml(r.tracos) : '<p class="muted">Nenhum traço.</p>'}</div>
  </div></div>`;
}
/* ações da janela de ficha (usadas também na aba Eventos, que abre as fichas dos monstros ligados aos eventos) */
/* a ficha do monstro aberta fora da aba Masmorras: na aba Eventos e por cima do Compêndio (mesa-compendio.js) */
const popFora = () => M.abaEv() || !!(M.popFora && M.popFora());
const POP_ACTS = new Set(['mon-area','mon-atk','mon','item','noop','pop-close','pop-bg','img-zoom','img-ver','img-jog','img-del','mon-edit','mon-cancel','mon-save','mon-reset','jog-ver','mon-jog']);
function popView(){
  if (S.popEdit) manterRolagem();
  if (typeof S.pop==='string' && S.pop.startsWith('img:')) return imgPopView();
  if (typeof S.pop==='string' && S.pop.startsWith('jog:')) return jogPopView();
  if (isItemPop()) return itemPopView();
  const m = MON_BY_EN[S.pop]; if (!m) return '';
  const slug = monSlug(m.en), st = monstro(m.en), o = st.oficial, hbm = st.hb;
  const NOMES_ATR = ['FOR','DES','CON','INT','SAB','CAR'];
  const temFicha = st.ca!=null || st.pv || st.desl || st.atr;
  let corpo;
  if (S.popEdit) corpo = `<div class="mon-form">
      <label class="f">Classe de Armadura<input id="mf-ca" inputmode="numeric" value="${h(rascPop('mf-ca', st.ca ?? ''))}" placeholder="ex.: 15"></label>
      <label class="f">Pontos de Vida<input id="mf-pv" value="${h(rascPop('mf-pv', st.pv ?? ''))}" placeholder="ex.: 45 (6d10+12)"></label>
      <label class="f">Deslocamento<input id="mf-desl" value="${h(rascPop('mf-desl', st.desl ?? ''))}" placeholder="ex.: 9 m, voo 18 m"></label>
      <label class="f">Página do livro<input id="mf-pag" value="${h(rascPop('mf-pag', st.pag ?? ''))}" placeholder="ex.: 213"></label>
    </div>
    <div class="atr atr-ed">${NOMES_ATR.map((n,i)=>`<label><b>${n}</b><input id="mf-a${i}" inputmode="numeric" value="${h(rascPop('mf-a'+i, st.atr ? st.atr[i] : ''))}" aria-label="${n}"></label>`).join('')}</div>
    <label class="f">Traços, ações e o resto da ficha<textarea id="mon-txt" aria-label="Texto da ficha">${h(rascPop('mon-txt', st.texto || (o ? oficialTexto(o) : '')))}</textarea></label>
    <p class="small muted" style="margin:0">Uma linha por traço ou ação. O trecho até o primeiro ponto aparece em destaque, ex.: "Mordida. Corpo a corpo +5 (1,5 m). Acerto: 8 (1d10+3) Perfurante." Campos vazios ficam de fora.</p>
    <p id="mf-err" class="dirty" role="alert" style="margin:0"></p>
    <div class="row"><button class="btn pri" data-act="mon-save">Salvar ficha</button><button class="btn" data-act="mon-cancel">Cancelar</button></div>`;
  else {
    const info = st.info;
    const meuOuPt = st.texto.trim() ? statLinesHtml(st.texto.split('\n').filter(x=>x.trim()), m.en) : '';
    let texto;
    if (meuOuPt && o) texto = `${meuOuPt}
      <details class="oficial"><summary>Ficha oficial do SRD 5.2.1</summary>${oficialHtml(o, false, m.en)}${originalHtml(o)}</details>`;
    else if (meuOuPt) texto = meuOuPt;
    else if (o) texto = oficialHtml(o, false, m.en) + originalHtml(o);
    else texto = `<p class="muted">O app ainda não tem a ficha deste monstro: ele não faz parte do SRD 5.2.1. Consulte a ficha no seu material de referência${st.pag?'':' (nome em inglês: '+h(m.en)+')'}${isMestre()?'; com o botão Preencher ficha você copia CA, PV, atributos e ações do seu material para cá.':'.'}</p>`;
    corpo = `${temFicha?`<dl class="kv">${st.ca!=null?`<dt>Classe de Armadura</dt><dd>${h(st.ca)}</dd>`:''}${st.pv?`<dt>Pontos de Vida</dt><dd>${h(st.pv)}</dd>`:''}${st.desl?`<dt>Deslocamento</dt><dd>${h(st.desl)}</dd>`:''}${o&&o.ini?`<dt>Iniciativa</dt><dd>${h(o.ini)}</dd>`:hbm&&hbm.ficha.ini?`<dt>Iniciativa</dt><dd>${h(hbm.ficha.ini)}</dd>`:''}</dl>
    ${st.atr?`<div class="atr">${st.atr.map((v,i)=>`<div><b>${NOMES_ATR[i]}</b><span>${v} (${mod(v)})</span></div>`).join('')}</div>`:''}`:''}
    ${info.length?`<dl class="kv info">${info.map(([k,v])=>`<dt>${h(k)}</dt><dd>${h(v)}</dd>`).join('')}</dl>`:''}
    <div class="sb">${texto}</div>`;
  }
  const nota = hbm ? 'Homebrew'+(hbm.soChefe?' · só chefe de masmorra':'')+' · Fonte: '+h(fonteTxt(hbm.fonte))+(st.editada?' · ficha editada pelo mestre':'') : st.editada ? 'Ficha preenchida pelo mestre.' : o ? 'Ficha oficial do SRD 5.2.1, traduzida para o português.' : st.resumoPt ? 'Resumo escrito de memória (este monstro não está no SRD 5.2.1); confira o livro.' : '';
  return `<div class="mpop-bg" data-act="pop-bg"><div class="mpop" data-act="noop" role="dialog" aria-modal="true" aria-label="Ficha de ${h(m.pt)}">
    <div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2>${h(m.pt)}</h2><div class="en">${h(m.en)} · ND ${h(m.cr)} · ${fmt(m.xp)} XP${st.pag?` · <b>material de referência, p. ${h(st.pag)}</b>`:''}</div>${o?`<div class="en">${h(o.tipo)}</div>`:hbm&&hbm.ficha.tipo?`<div class="en">${h(hbm.ficha.tipo)}</div>`:''}</div><button class="btn sm" data-act="pop-close" id="pop-close">Fechar</button></div>
    ${S.popEdit || !isMestre() || !M.danoMonHtml ? '' : M.danoMonHtml(m.en)}
    ${S.popEdit?'':imgBloco(m)}
    ${corpo}
    ${S.popEdit?'':`<div class="row" style="justify-content:space-between"><span class="small muted">${nota}</span>
      ${isMestre()?`<span class="row"><button class="btn sm" data-act="mon-edit">${o||STATS[m.en]||st.editada?'Editar ficha':'Preencher ficha'}</button>${st.editada?`<button class="btn sm danger" data-act="mon-reset">${S.popResetArm?'Confirmar: apagar o que escrevi':'Apagar o que escrevi'}</button>`:''}</span>`:''}</div>
    ${isMestre()?`<div class="row img-ctl"><button class="btn sm${fichaJog(m.en)?'':' pri'}" data-act="mon-jog">${fichaJog(m.en)?'Esconder ficha dos jogadores':'Mostrar ficha aos jogadores'}</button>
      <button class="btn sm" data-act="jog-ver" data-en="${h(m.en)}">Ver como os jogadores</button>
      ${fichaJog(m.en)?'<span class="badge gold">Os jogadores veem a ficha</span>':'<span class="badge">Ficha só do mestre</span>'}
      <span class="small muted" style="flex-basis:100%">Os jogadores veem só nome, resistências, imunidades, sentidos e traços.</span></div>`:''}
    ${o?`<p class="credito">${h(SRD_CREDITO)}</p>`:''}`}
  </div></div>`;
}
function andaresHtml(d){
  if (!d.andares) return '';
  return `<div class="andares" role="group" aria-label="Andares"><span class="muted small">Andar</span>${d.andares.map((A,k)=>`<button class="btn sm ${k===d.andar?'on':''}" data-act="andar" data-k="${k}" title="Desafio de nível ${nivelAndar(d.params.nivel,k)}" ${k===d.andar?'aria-current="true"':''}>${k+1}${k===d.andares.length-1?' · chefe':''}</button>`).join('')}</div>`;
}
/* coluna ao lado do mapa com mini abas. Jogador (sem painel da sala nem do grupo): Ficha · Ataques e magias · Talentos e perícias · Anotações.
   Mestre: Sala · Eventos, só quando a sala aberta tem encontro, armadilha ou perigo. */
function ladoMesa(d, edit){
  const W_ = palavras(d), naSala = S.sel!=null && salaVisivel(d, S.sel);
  const abas = edit ? [['sala', naSala ? W_.S+' '+(S.sel+1) : 'Visão geral'], ...(naSala && temEventos(d, S.sel) ? [['eventos', 'Eventos']] : []), ...(d.id ? [['rolagens', 'Rolagens']] : [])]
    : [['ficha', 'Ficha'], ['ataques', 'Ataques e magias'], ['pericias', 'Talentos e perícias'], ['rolagens', 'Rolagens'], ['notas', 'Anotações']];
  let am = edit ? S.miniM : S.mini; if (!abas.some(x=>x[0]===am)) am = abas[0][0];
  const bar = abas.length>1 ? `<div class="mini-abas" role="tablist" aria-label="Painéis ao lado do mapa">${abas.map(([k, l])=>`<button class="btn sm${k===am?' pri':''}" role="tab" aria-selected="${k===am}" data-act="mini-aba" data-k="${k}">${h(l)}</button>`).join('')}</div>` : '';
  let corpo;
  if (am==='sala' || am==='eventos') corpo = naSala ? roomView(d, S.sel, edit, edit && abas.some(x=>x[0]==='eventos') ? am : undefined) : overview(d, edit);
  else if (am==='rolagens') corpo = M.rolHist(d);
  else corpo = M.fichaMini(am, d, S.miniFicha);
  return M.cmbBarra(d, edit ? grupoTst(d) : []) + bar + corpo;
}
/* nome, salvar, planta, mostrar aos jogadores e sessão: em cima do mapa no computador, na folha ⚙ no celular */
const barraMestre = d => `<div class="toolbar">
      <input class="nm" id="nome-masmorra" data-nome value="${h(d.nome)}" aria-label="Nome da masmorra">
      <div class="row">
        <span class="muted small">Semente <b class="num">${h(d.semente)}</b></span>
        <span class="salvo-st">${S.dirty?'<span class="dirty">Alterações não salvas</span>':(d.id?'<span class="ok">Salva</span>':'')}</span>
        <button class="btn salvar-b ${S.dirty||!d.id?'pri':''}" data-act="salvar" ${S.saving?'disabled':''}>${S.saving?'Salvando…':'Salvar'}</button>
        ${!S.mt && mtPode(d) ? '<button class="btn" data-act="mt-abrir" title="Mexer nas salas, corredores e portas">✏️ Editar planta</button>' : ''}
        ${!S.mt && mtRecalcPode(d) ? `<button class="btn" data-act="mt-recalc" ${M.cmbAtivo && M.cmbAtivo(d.id) ? 'disabled title="Encerre o combate para recalcular"' : 'title="Menos salas, combates e monstros: confere antes de trocar"'}>⚖️ Recalcular encontros</button>` : ''}
        ${!S.mt && d.mapa && d.mapa.fundo ? '<button class="btn" data-act="mt-fundo-tirar" title="Volta ao desenho da planta; ao salvar, o arquivo é apagado do servidor">🖼 Tirar imagem de fundo</button>' : ''}
        <button class="btn" data-act="publicar" ${S.saving?'disabled':''}>${d.publicada?'Ocultar dos jogadores':'Mostrar aos jogadores'}</button>
        ${d.publicada?(sessaoAtual()?'<span class="badge gold">Visível aos jogadores</span>':'<span class="badge" title="A aba Masmorra só aparece para os jogadores quando uma masmorra está marcada como sessão de hoje">Jogadores verão quando houver sessão</span>'):'<span class="badge">Só o mestre vê</span>'}
        <button class="btn${d.sessao?'':' pri'}" data-act="sessao" ${S.saving?'disabled':''}>${d.sessao?'Encerrar sessão':'🎲 Usar na sessão de hoje'}</button>
        ${d.sessao?'<span class="badge gold">🎲 Sessão de hoje</span>':''}
      </div></div>`;
/* celular: telas próprias (mesa-celular.js), com o mapa sempre à vista. A do mestre vale para qualquer masmorra aberta, salva ou não (pedido de 02/01);
   só montando a planta ou conferindo as salas no "criar com ajuda" continua a tela de sempre. */
const guiaNoMapa = () => !!(GUIAZ && GUIAZ.ativo() && GUIAZ.comMapa());
const celMestre = () => !!(isMestre() && S.tab!=='salvas' && S.cur && S.cur.mapa && !S.mt && !guiaNoMapa());
const celular = () => { const c = M.celular ? M.celular() : null; return c && (isMestre() ? c.onM() && celMestre() : c.on()) ? c : null; };
const MAPA_CEL = d => `<div class="mapwrap ${S.foco?'foco':S.zoom?'zoom':''}${pinOn(d)?' pinta':''}"><canvas id="mapa" role="img" aria-label="Mapa da masmorra ${h(d.nome)}"></canvas><canvas id="clima" aria-hidden="true"></canvas><canvas id="tokens" aria-hidden="true"></canvas><canvas id="desenho" aria-hidden="true"></canvas></div>`;
function viewMesaCelM(d, cel){
  const W_ = palavras(d), naSala = S.sel!=null && salaVisivel(d, S.sel), ev = naSala && temEventos(d, S.sel), par = d.params || {}, nl = Object.keys(S.lista).length;
  const sala = () => { const k = ev && S.miniM==='eventos' ? 'eventos' : 'sala';
    /* fila de números: vai de uma sala à outra sem precisar acertar o mapa cheio de tokens */
    return `<div class="cel-nums" role="group" aria-label="Ir para"><button class="btn sm${naSala?'':' pri'}" data-act="sel" data-i="" aria-pressed="${!naSala}">Geral</button>${d.salas.map((s, i)=>`<button class="btn sm${naSala && i===S.sel?' pri':''}" data-act="sel" data-i="${i}" aria-pressed="${!!naSala && i===S.sel}" aria-label="${W_.S} ${i+1}: ${h(s.nome)}${grupoAqui(d, i)?' (o grupo está aqui)':''}">${grupoAqui(d, i)?'👥 ':''}${i+1}</button>`).join('')}</div>`
      + (ev ? `<div class="mini-abas" role="tablist" aria-label="Partes da ${W_.s}">${[['sala', W_.S+' '+(S.sel+1)], ['eventos', 'Eventos']].map(([x, l])=>`<button class="btn sm${x===k?' pri':''}" role="tab" aria-selected="${x===k}" data-act="mini-aba" data-k="${x}">${h(l)}</button>`).join('')}</div>` : '')
      + (naSala ? roomView(d, S.sel, true, ev ? k : undefined) : overview(d, true)); };
  /* sem combate: escolhe onde estão os monstros e rola a iniciativa dali mesmo */
  const comecar = () => { const L = d.salas.map((s, i)=>i).filter(i=>d.salas[i].encontro || (TOK.naSala && TOK.naSala(d, i).length));
    return `<div class="panel"><h3>Começar um combate</h3>${L.length ? `<p class="small muted" style="margin:0 0 8px">Escolha onde estão os monstros:</p><div class="rooms">${L.map(i=>`<button class="roomlink cel-sl${i===S.sel?' on':''}" data-act="sel" data-i="${i}" aria-pressed="${i===S.sel}"><span class="n">${i+1}</span><span>${h(d.salas[i].nome)}${grupoAqui(d, i)?' <span class="muted small">(o grupo está aqui)</span>':''}</span></button>${i===S.sel ? `<div class="row cel-ini">${cmbBtn(d, i)}</div>` : ''}`).join('')}</div>`
      : `<p class="small muted" style="margin:0">Nenhuma ${W_.s} deste mapa tem monstros.</p>`}</div>`; };
  return cel.telaM(d, {W:W_, sala:naSala ? S.sel : null, andares:andaresHtml(d), selecao:pinHtml(d) + pteHtml(d) + TOK.selecao(d, true), desenhar:TOK.dzBarra ? TOK.dzBarra(d) : '', foco:S.foco, zoom:S.zoom, podeFocar:!!TOK.alvo(),
    sujo:S.dirty || !!S.saving || !d.id, exemplo:ehExemplo(d), salvando:!!S.saving, salvas:nl, grupo:M.grupo(par.campanha||'', par.extras||[], par.fora||[]), ver:v=>{ S.celVer = v; }, mapa:MAPA_CEL(d),
    folha:{sala, grupo:()=>grupoHtml(d, true), rolagens:()=>d.id ? M.rolHist(d) : '<p class="small muted">Salve a masmorra para ver aqui as rolagens da mesa.</p>', combate:()=>M.cmbAtivo(d.id) ? M.cmbBarra(d, grupoTst(d)) : comecar(),
      mapa:()=>`${LUZ ? LUZ.controles(d, true) : ''}${TOK.climaBarra ? '<div class="tokbar"><div class="row">'+TOK.climaBarra(d)+'</div></div>'+TOK.climaPainel(d) : ''}${TOK.controles(d, true)}${nevoaHtml(d)}<p class="small muted" style="margin:0">${legenda(d, true)}</p>`,
      opcoes:()=>(S.rc || S.rcDesf ? mtRecalcHtml(d) : '') + barraMestre(d) + `<div class="row"><button class="btn" data-act="tab" data-tab="salvas">🏰 Masmorras salvas${nl?` (${nl})`:''}</button><button class="btn" data-act="gen-ir">＋ Nova masmorra</button></div>`}});
}
/* celular do mestre: põe no meio do mapa a sala aberta ou o token de quem está na vez */
function celCentrar(wrap, cv, d){
  const v = S.celVer; S.celVer = null; if (!v) return;
  const r = v.sala!=null ? d.mapa.rooms[v.sala] : (t=>t && {x:t.x, y:t.y, w:t.tam||1, h:t.tam||1})(TOK.lista().find(t=>t.tid===v.tid)); if (!r) return;
  const c = parseFloat(cv.style.width)/d.mapa.w; wrap.scrollLeft = (r.x + r.w/2)*c - wrap.clientWidth/2; wrap.scrollTop = (r.y + r.h/2)*c - wrap.clientHeight/2;
}
function viewMesaCel(d, cel){
  S.zoom = false;
  return cel.tela(d, {andares:andaresHtml(d), selecao:TOK.selecao(d, false), desenhar:TOK.dzBarra ? TOK.dzBarra(d) : '', clima:TOK.climaPainel ? TOK.climaPainel(d) : '', controles:TOK.controles(d, false), luz:LUZ ? LUZ.controles(d, false) : '',
    foco:S.foco, podeFocar:!!TOK.alvo(), outras:!d.sessao || Object.keys(pubVisiveis()).length>1, sel:()=>S.miniFicha, escolher:id=>{ S.miniFicha = id; },
    mapa:MAPA_CEL(d)});
}
function viewMesa(d, edit){
  if (S.semLado == null){ try { S.semLado = localStorage.getItem('mesa-sem-lado')==='1'; } catch { S.semLado = false; } } /* painel da direita escondido (escolha guardada neste aparelho) */
  focoInicial(d);
  { const cel = celular(); if (cel && edit===isMestre()) return edit ? viewMesaCelM(d, cel) : viewMesaCel(d, cel); }
  const toolbar = edit ? barraMestre(d)
    : `<div class="toolbar"><h2 style="color:var(--gold2);font-size:20px">${h(d.nome)}${d.sessao?' <span class="badge gold" style="vertical-align:middle">🎲 Sessão de hoje</span>':''}</h2>${!d.sessao || Object.keys(pubVisiveis()).length>1 ? `<button class="btn" data-act="voltar">${d.sessao?'Outras masmorras':'← Todas as masmorras'}</button>` : ''}</div>`;
  if (S.mt && S.mt.d!==d){ S.mt = null; mtImgTirar(); }
  const luzM = !S.mt && edit && isMestre() && LUZ ? LUZ.controles(d, true) : '';
  return `${toolbar}${S.mt && edit ? mtBarra(d) : ''}${!S.mt && edit && (S.rc || S.rcDesf) ? mtRecalcHtml(d) : ''}${luzM ? `<section class="panel luz-painel">${luzM}</section>` : ''}<div class="mesa${S.semLado?' sem-lado':''}">
    <div class="mapbox">${andaresHtml(d)}${edit && !S.mt ? pinHtml(d) + pteHtml(d) : ''}${TOK.selecao(d, edit)}<div class="mapwrap ${S.foco?'foco':S.zoom?'zoom':''}${S.mt?' mt-on':''}${pinOn(d)?' pinta':''}"><canvas id="mapa" role="img" aria-label="Mapa da masmorra ${h(d.nome)}"></canvas><canvas id="clima" aria-hidden="true"></canvas><canvas id="tokens" aria-hidden="true"></canvas><canvas id="desenho" aria-hidden="true"></canvas></div>
      <div class="legend"><span>${legenda(d, edit)}</span><span class="row" style="gap:6px;flex-wrap:wrap">${!(S.mt && edit) && TOK.dzBarra ? TOK.dzBarra(d) + TOK.climaBarra(d) : ''}${botoesZoom()}<button class="btn sm lado-b" data-act="lado" aria-pressed="${!!S.semLado}" title="Só no computador: o mapa ocupa a largura toda">${S.semLado?'◀ Mostrar painel':'Esconder painel ▶'}</button></span></div>${!(S.mt && edit) && TOK.climaPainel ? TOK.climaPainel(d) : ''}${TOK.controles(d, edit)}${LUZ && !(edit && isMestre()) ? LUZ.controles(d, edit) : ''}</div>
    <aside class="side">${S.mt && edit ? mtLado(d) : ladoMesa(d, edit)}</aside></div>`;
}
function cards(map, actOpen, master, porCap){
  const list = Object.values(map).sort(porCap ? (a,b)=>(+a.aventura.n||0)-(+b.aventura.n||0) : (a,b)=>(+!!b.sessao)-(+!!a.sessao) || (b.atualizada||0)-(a.atualizada||0));
  return `<div class="grid-cards">${list.map(d=>`<div class="card" tabindex="0" role="button" data-act="${actOpen}" data-id="${h(d.id)}"${d.sessao?' style="border-color:var(--gold)"':''}>
    ${d.sessao?'<div><span class="badge gold">🎲 Sessão de hoje</span></div>':''}<h2>${h(d.nome)}</h2>
    <div class="row"><span class="badge gold">${h(TEMAS[d.params.tema]?.nome||'')}</span><span class="badge">Nível ${d.params.nivel}</span>${d.andares?`<span class="badge">${d.andares.length} andares</span>`:''}<span class="badge">${(d.andares||[d]).reduce((t,A)=>t+(master ? A.salas.length : A.salas.filter((x,i)=>x.revelada===true || (d.nevoa!==true && !(A.mapa.secretas||[]).some(y=>y.sala===i))).length),0)} ${palavras(d).p}</span>${master?(d.publicada?'<span class="badge gold">Visível aos jogadores</span>':'<span class="badge">Só o mestre</span>'):''}</div>
    ${master && d.pedido && !d.aventura ? `<div class="row"><span class="badge" style="border-color:var(--gold);color:var(--gold2)" title="Criada a partir de um pedido de trabalho da aba Loja">📌 Pedido: ${h(d.pedido.titulo)}</span></div>` : ''}
    ${master && d.aventura ? `<div class="row"><span class="badge" style="border-color:var(--gold);color:var(--gold2)" title="Criada a partir de um capítulo da aba Aventuras">📜 ${h(d.aventura.titulo||'Aventura')}${d.aventura.n ? ' · cap. '+h(d.aventura.n) : ''}</span></div>` : ''}
    <p class="muted small" style="margin:0">${h(d.gancho)}</p>
    ${master && M.mestres().length && d.autor ? `<div class="muted small">Criada por ${h(nomeDe(d.autor))}</div>` : ''}
    ${master?`<div class="row"><button class="btn sm danger" data-act="excluir" data-id="${h(d.id)}">${S.delArm===d.id?'Confirmar exclusão':'Excluir'}</button></div>`:''}
  </div>`).join('')}</div>`;
}
function viewSalvas(){
  const n = Object.keys(S.lista).length;
  if (!n) return `<div class="panel empty"><h2>Nenhuma masmorra salva</h2><p>Crie uma no Gerador de masmorras e clique em Salvar. Ela aparece aqui para você abrir depois.</p><button class="btn pri" data-act="gen-ir">＋ Nova masmorra</button></div>`;
  /* mini abas: avulsas (feitas no Gerador) e de aventuras (criadas por um capítulo), agrupadas por aventura */
  const todas = Object.values(S.lista), av = todas.filter(d=>d.aventura), sol = todas.filter(d=>!d.aventura);
  let k = S.salvasF || 'avulsas'; if (!av.length || !sol.length) k = 'todas';
  const abas = av.length && sol.length ? `<div class="mini-abas" role="tablist" aria-label="Quais masmorras">${[['avulsas','Avulsas',sol.length],['aventuras','De aventuras',av.length],['todas','Todas',todas.length]].map(([v,l,c])=>`<button class="btn sm${k===v?' pri':''}" role="tab" aria-selected="${k===v}" data-act="salvas-f" data-k="${v}">${l} <span class="num">(${c})</span></button>`).join('')}</div>` : '';
  const mapa = l => Object.fromEntries(l.map(d=>[d.id, d]));
  if (k==='avulsas') return abas + cards(mapa(sol), 'abrir', true);
  if (k==='todas') return abas + cards(S.lista, 'abrir', true);
  const grupos = {}; av.forEach(d=>{ const t = d.aventura.titulo || 'Aventura sem título'; (grupos[t] = grupos[t] || []).push(d); });
  return abas + Object.keys(grupos).sort((a,b)=>a.localeCompare(b)).map(t=>{
    const l = grupos[t].sort((a,b)=>(+a.aventura.n||0)-(+b.aventura.n||0));
    return `<h3 style="margin:16px 0 8px;color:var(--gold2)">📜 ${h(t)} <span class="muted small num">(${l.length})</span></h3>${cards(mapa(l), 'abrir', true, true)}`; }).join('');
}
const nomeDe = id => M.nomeDe(id);
function carregarNomes(){ M.loadNames(); }
/* jogador tirado do grupo da masmorra (params.fora) deixa de vê-la, se nenhuma ficha dele continua no grupo.
   É só na tela: os dados das masmorras à vista continuam no banco que todos leem. */
function barrado(d){
  const fora = (d && d.params && d.params.fora) || []; if (isMestre() || !fora.length) return false;
  const minhas = (M.fichas()||[]).filter(c=>c.ownerId===M.myId()); if (!minhas.length) return false;
  const g = new Set(grupoTst(d).map(c=>c.id));
  return minhas.some(c=>fora.includes(c.id)) && !minhas.some(c=>g.has(c.id));
}
const pubVisiveis = () => Object.fromEntries(Object.entries(S.publicas).filter(([, d])=>!barrado(d)));
/* masmorra da sessão: a marcada por último (d.sessao = quando o mestre marcou) */
const ultimaSessao = map => Object.values(map).filter(d=>d && d.sessao).sort((a,b)=>b.sessao-a.sessao)[0] || null;
const sessaoAtual = () => isMestre() ? ultimaSessao(S.lista) : ultimaSessao(pubVisiveis());
function abrirPub(id){ S.openPub = id; S.sel = null; } /* jogador não abre o painel da sala: o lado do mapa começa na Ficha */
function entrarSessao(){
  const s = sessaoAtual(); if (!s) return;
  if (!isMestre()){ S.sesVista = s.id+'|'+s.sessao; abrirPub(s.id); return; }
  S.tab = 'gerar';
  if (S.cur && S.cur.id===s.id) return;
  if (S.dirty && S.cur && !confirmLeave()) return;
  S.cur = prepar(clone(s)); S.sel = null; S.dirty = false;
}
function viewJogador(){
  const vis = pubVisiveis();
  /* ao entrar na aba, o jogador cai direto na masmorra da sessão (uma vez por marcação; "Outras masmorras" volta à lista) */
  const ses = ultimaSessao(vis);
  if (!S.openPub && ses && S.sesVista!==ses.id+'|'+ses.sessao){ S.sesVista = ses.id+'|'+ses.sessao; abrirPub(ses.id); }
  if (S.openPub && vis[S.openPub]) return viewMesa(vis[S.openPub], false);
  if (S.openPub && S.publicas[S.openPub]) S.openPub = null;
  const n = Object.keys(vis).length;
  if (!n) return `<div class="panel empty"><h2>Nenhuma masmorra à vista</h2><p>Quando o mestre mostrar uma masmorra, ela aparece aqui com o mapa.</p></div>`;
  return cards(vis, 'ver', false);
}
/* masmorra de exemplo: só para quem ainda não salvou nenhuma */
const ehExemplo = d => !!d && !d.id && d.semente==='exemplo-cripta';
/* o mestre entrou na aba sem nada aberto (pedido de 02/01): abre a masmorra da sessão de hoje; sem sessão marcada, a salva mexida por último.
   Só abre: quem marca a sessão (e avisa os jogadores) continua sendo o botão. */
function abrirDaVez(){
  S.tab = 'gerar';
  if (S.cur || !S.listaLida) return;
  const d = sessaoAtual() || Object.values(S.lista).sort((a,b)=>(b.atualizada||0)-(a.atualizada||0))[0];
  if (d){ S.cur = prepar(clone(d)); S.sel = null; S.dirty = false; }
  else if (S.querExemplo){ S.cur = genDungeon({...S.params, semente:'exemplo-cripta'}); S.sel = null; S.dirty = false; }
  S.querExemplo = false;
}
const semMasmorra = () => S.listaLida || S.listaErro ? '<div class="panel empty"><h2>Nenhuma masmorra aberta</h2><p>Crie uma nova ou abra uma das salvas. O mapa aparece aqui.</p><button class="btn pri" data-act="gen-ir">＋ Nova masmorra</button></div>'
  : '<div class="panel empty"><p>Abrindo a sua masmorra…</p></div>';
/* conteúdo das abas Masmorras (mestre) e Masmorra (jogador); a Mesa põe isto no <main> */
function view(){
  const mestre = isMestre();
  if (mestre && S.tab!=='salvas') abrirDaVez();
  if (S.cur) notarVisitas(S.cur, true);
  if (!mestre) S.tab = 'jogador'; else if (S.tab!=='gerar' && S.tab!=='salvas') S.tab = 'gerar';
  let body;
  if (mestre && celular()) body = viewMesa(S.cur, true); /* mestre no celular */
  else if (S.tab==='gerar' && !S.mt && guiaNoMapa()) body = GUIAZ.view() + viewMesa(S.cur, true); /* masmorra com ajuda (mesa-guia-mestre.js): conferir e salvar, com o mapa embaixo */
  else if (S.tab==='gerar') body = !S.cur ? semMasmorra() : (ehExemplo(S.cur) && !S.mt ? '<p class="notice">Esta é uma masmorra de exemplo. Para criar a sua, toque em <b>＋ Nova masmorra</b>.</p>' : '') + viewMesa(S.cur, true);
  else if (S.tab==='salvas') body = viewSalvas();
  else body = viewJogador();
  const nl = Object.keys(S.lista).length;
  const sub = mestre ? `<div class="subnav" role="group" aria-label="Masmorras">${[['gerar','Masmorra aberta'],['salvas','Masmorras salvas',nl]].map(([k,l,c])=>`<button class="${S.tab===k?'on':''}" data-act="tab" data-tab="${k}" ${S.tab===k?'aria-current="page"':''}>${l}${c?` (${c})`:''}</button>`).join('')}<button data-act="gen-ir" title="Gerar, criar com ajuda ou montar à mão">＋ Nova masmorra</button></div>` : '';
  return `<div class="mas">${S.notice?`<div class="notice">${S.notice}</div>`:''}${sub}<div class="mas-body">${body}</div>${S.pop?popView():''}</div>`;
}
/* botões de tamanho do mapa: Ampliar (mapa inteiro grande, com rolagem) ou Foco (quadro normal, mapa perto do token) */
function botoesZoom(){
  if (S.foco) return `<span class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm" data-act="foco-nivel">${S.foco===2?'Mais perto':'Menos perto'}</button><button class="btn sm" data-act="foco-centrar">Centralizar</button><button class="btn sm" data-act="foco-sair">Ver mapa inteiro</button></span>`;
  const a = TOK.alvo(), rot = !a ? '' : a.tipo==='meu' ? 'Focar no meu token' : a.tipo==='sel' ? 'Focar no token' : 'Focar no grupo';
  return `<span class="row" style="gap:6px;flex-wrap:wrap">${rot ? `<button class="btn sm pri" data-act="foco">${rot}</button>` : ''}<button class="btn sm" data-act="zoom">${S.zoom?'Ajustar à tela':'Ampliar mapa'}</button></span>`;
}
/* jogador abre cada masmorra já focado (2x) no próprio token, a não ser que tenha escolhido "Ver mapa inteiro" neste aparelho.
   O mestre abre com o mapa inteiro. (Pedido do usuário em 2026-12-13) */
const FOCO_PREF = 'mesa-foco-jog';
function focoInicial(d){
  if (isMestre() || !d || !d.id) return;
  const k = d.id + '|' + (d.andar||0); if (S.focoIni===k) return; S.focoIni = k;
  let pref = ''; try { pref = localStorage.getItem(FOCO_PREF) || ''; } catch {}
  if (pref==='0') return;
  S.foco = S.foco || 2; S.zoom = false; S.focoCentrar = true;
}
/* jogador no foco: quando o token dele muda de lugar (arrastou, setas, ou o mestre moveu), o mapa desliza até deixá-lo no centro */
function seguirToken(t){
  if (!S.foco || isMestre() || !t) return;
  const cv = document.getElementById('mapa'), d = mapaAtual(); if (!cv || !d || !d.mapa) return;
  const wrap = cv.parentElement, c = parseFloat(cv.style.width)/d.mapa.w;
  const l = Math.max(0, Math.min(wrap.scrollWidth - wrap.clientWidth, (t.x + t.tam/2)*c - wrap.clientWidth/2));
  const tp = Math.max(0, Math.min(wrap.scrollHeight - wrap.clientHeight, (t.y + t.tam/2)*c - wrap.clientHeight/2));
  S.mapRol = {k:chaveRol(d), l, t:tp, h:wrap.clientHeight}; S.focoAnim = Date.now() + 800; /* se a tela for redesenhada no meio do deslize, volta já no destino */
  if (wrap.scrollTo) wrap.scrollTo({left:l, top:tp, behavior:'smooth'}); else { wrap.scrollLeft = l; wrap.scrollTop = tp; }
}
function centrarFoco(wrap, cv, d){
  const a = TOK.alvo(); if (!a || !d.mapa) return;
  const c = parseFloat(cv.style.width)/d.mapa.w, t = a.t;
  wrap.scrollLeft = (t.x + t.tam/2)*c - wrap.clientWidth/2; wrap.scrollTop = (t.y + t.tam/2)*c - wrap.clientHeight/2;
  S.mapRol = {k:chaveRol(d), l:wrap.scrollLeft, t:wrap.scrollTop, h:wrap.clientHeight};
}
const chaveRol = d => (d.id||'') + '|' + (d.andar||0) + '|' + (S.foco ? 'f'+S.foco : S.zoom?1:0);
const mapaAtual = () => S.tab==='gerar' ? S.cur : (S.tab==='jogador' && S.openPub ? S.publicas[S.openPub] : null);
/* depois que a Mesa desenha a página: mapa no canvas */
function depois(){ const d = mapaAtual(), cv = document.getElementById('mapa'); if (cv && d){ drawMap(d); TOK.ligar(cv);
  /* mapa ampliado: mantém a rolagem entre um redesenho e outro (tocar num token redesenha a página) */
  const wrap = cv.parentElement, k = chaveRol(d);
  if (S.foco && (S.focoCentrar || !S.mapRol || S.mapRol.k!==k)){ S.focoCentrar = false; centrarFoco(wrap, cv, d); }
  /* celular: a folha abriu ou fechou e o mapa mudou de altura: o meio do mapa à vista continua no meio */
  else if (S.mapRol && S.mapRol.k===k){ wrap.scrollLeft = S.mapRol.l; wrap.scrollTop = S.mapRol.t + (celular() && S.mapRol.h ? (S.mapRol.h - wrap.clientHeight)/2 : 0); }
  { const cel = celular(); if (cel){ if (isMestre()){ celCentrar(wrap, cv, d); S.mapRol = {k, l:wrap.scrollLeft, t:wrap.scrollTop, h:wrap.clientHeight}; } cel.depois(); } }
  wrap.addEventListener('scroll', ()=>{ if (S.focoAnim && Date.now() < S.focoAnim) return; S.mapRol = {k, l:wrap.scrollLeft, t:wrap.scrollTop, h:wrap.clientHeight}; }, {passive:true});
  cv.addEventListener('click', e=>{ if (TOK.engoliu()) return; if (TOK.tocou(e)) return; /* token tem prioridade sobre a sala */ const tinha = TOK.limparSel(); mapClick(e,d); if (tinha) render(); }); } }
/* diário: sala revelada pela primeira vez (pelo mestre, à mão ou pela luz) vira evento sala_visitada.
   Ao abrir a masmorra, as já reveladas viram a base (não geram evento). */
const VISTAS = {};
function salasRev(d){ const out = []; (d.andares || [{salas:d.salas}]).forEach((A,ai)=>(A.salas||[]).forEach((s,i)=>{ if (s && s.revelada===true) out.push(ai+':'+i); })); return out; }
function notarVisitas(d, base){
  if (!d || !d.id || !isMestre() || !M.evento) return;
  const atual = salasRev(d); if (!VISTAS[d.id]){ VISTAS[d.id] = new Set(atual); return; } if (base) return;
  const W_ = palavras(d);
  atual.forEach(x=>{ if (VISTAS[d.id].has(x)) return; VISTAS[d.id].add(x);
    const [ai, i] = x.split(':').map(Number), A = d.andares ? d.andares[ai] : d, s = A.salas[i];
    M.evento('sala_visitada', {texto:`${W_.S} ${i+1}${s.nome?' ('+s.nome+')':''} revelada em ${d.nome||'masmorra'}${d.andares?' · andar '+(ai+1):''}`,
      dados:{mid:d.id, masmorra:d.nome||'', andar:ai, sala:i+1, nome:s.nome||''}}); });
}
function render(){ if (S.cur) notarVisitas(S.cur, true); M.render(); }

/* ================= ações ================= */
/* mudança no que os jogadores veem: com a masmorra à vista deles, salva na hora */
/* S.mexeu conta as mudanças (o setter de S.dirty, logo depois do S): o que mudou DURANTE uma gravação não pode ficar marcado como salvo (antes ficava, e a mudança
   só chegava aos jogadores na próxima vez que o mestre mexesse em algo). S.denovo = mudou a visão durante a gravação: grava de novo. */
function mudouVisao(){ notarVisitas(S.cur); S.dirty = true; if (S.cur && S.cur.id && S.cur.publicada){ if (S.saving){ S.denovo = true; viaPub(S.cur); render(); } else salvar(); } else render(); }
/* via rápida (mesa-via.js): com a gravação anterior ainda esperando o banco, a cópia dos jogadores sai na hora mesmo assim */
function viaPub(d){ if (!globalThis.VIA || !S.dbMode || !d || !d.id || !d.publicada || S.mt) return; try { const pub = playerCopy(d); delete pub.id; VIA.avisar('publicas/'+d.id, 'set', pub); } catch(e){ console.warn('via rápida', e); } }
function markDirty(){ const era = S.dirty; S.dirty = true; if (!era) render(); }
/* fundos marcados e ainda não enviados: sobem agora, uma vez só (se a gravação falhar, a próxima tentativa reaproveita o mesmo arquivo) */
async function fundoEnviar(d){
  const mapas = (d.andares ? d.andares.map(a=>a && a.mapa) : [d.mapa]).filter(m=>m && m.fundo && m.fundo.pend);
  for (const m of mapas){
    const f = m.fundo, P = FUNDO_PEND[f.pend];
    if (!P){ delete m.fundo; if (MT_IMG && S.mt && S.mt.d===d) MT_IMG.fundo = false; continue; } /* imagem perdida (não deveria acontecer): sem fundo */
    if (!S.assets) throw {code:'sem_permissao'};
    if (!P.id){ const r = await S.assets.upload(P.blob, {type:P.blob.type}); P.id = r.id; }
    if (m.fundo !== f) continue; /* o mestre trocou o fundo durante o envio */
    const {pend, ...resto} = f; m.fundo = {asset:P.id, ...resto};
    if (P.bmp && P.bmp.close) P.bmp.close(); delete FUNDO_PEND[pend];
  }
}
window.addEventListener('beforeunload', e=>{ if (S.cur && fundoPendente(S.cur)){ e.preventDefault(); e.returnValue = ''; } });
async function salvar(){
  const d = S.cur; if (!d || S.saving) return;
  if (!d.id) d.id = newId();
  if (!d.autor && M.myId()) d.autor = M.myId();
  d.atualizada = Date.now(); S.saving = true; S.denovo = false; const marca = S.mexeu||0; render();
  try { await fundoEnviar(d); }
  catch(err){ S.notice = 'Não foi possível enviar a imagem de fundo (' + h(err && (err.code||err.message) || 'erro') + '). A masmorra não foi salva: tente de novo.'; S.saving = false; render(); return; }
  const c = paraSalvar(d); if (S.mt){ if (c.luz) c.luz.on = S.mt.luz!==false; c.nevoa = S.mt.nevoa!==false; c.mtRascunho = true; } /* rascunho da planta: salva com luz e névoa como eram */
  const fundoAntes = fundoAssets(S.lista[d.id]);
  try { await store.save(c); if ((S.mexeu||0) === marca) S.dirty = false; S.notice = '';
    const fa = fundoAssets(c); fundoApagar(fundoAntes.filter(a=>!fa.includes(a)), d.id, fa); }
  catch(err){ S.notice = 'Não foi possível salvar ('+h(err && (err.code||err.message) || 'erro')+'). Tente de novo.'; }
  S.saving = false; render();
  if (S.denovo && S.cur === d){ S.denovo = false; salvar(); }
}
document.addEventListener('click', e=>{
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act;
  if (!(M.ativo() || M.gerador() || (popFora() && POP_ACTS.has(a))) || a==='aba' || a==='ver-como') return;
  if (t.closest('.mas-ficha')) return; /* ficha resumida nas mini abas: quem cuida é a parte das fichas */
  if (a.startsWith('comp-') || (t.closest('#comp') && !t.closest('.mpop-bg'))) return; /* Compêndio (mesa-compendio.js) */
  if (a!=='excluir') S.delArm = null;
  if (!/^(arn-|salvar$|zoom$|foco|noop$)/.test(a)){ S.arn = null; S.arnTirar = null; } /* mexeu em outra coisa: fecha a escolha de armadilha ou perigo */
  if (a!=='mon-reset') S.popResetArm = false;
  if (a==='noop') return;
  if (a.startsWith('tok-')){ TOK.acao(a, t, mapaAtual()); return; }
  if (a.startsWith('pin-')){ pinAcao(a, t); return; }
  if (a==='arm-mover'){ S.armPin = null; S.armMov = S.armMov===t.dataset.k ? null : t.dataset.k; if (S.armMov) M.toast(`Toque no mapa onde fica o canto de cima à esquerda ${armPer(S.armMov) ? 'do perigo' : 'da armadilha'}.`); render(); return; }
  if (a.startsWith('arn-')){ arnAcao(a, t); return; }
  if (a.startsWith('arm-av-')){ armAcao(a, t); return; }
  if (a.startsWith('pte-')){ if (isMestre() && S.cur) pteAcao(a, t); return; }
  if (a.startsWith('luz-')){ if (LUZ) LUZ.acao(a, t, mapaAtual()); return; }
  if (a==='mon' || a==='item'){ S.pop = a==='item' ? 'item:'+t.dataset.it : t.dataset.en; S.popEdit = false; S.imgZoom = false; S.imgMsg = ''; render(); const c=document.getElementById('pop-close'); if (c) c.focus(); return; }
  if (a!=='img-del') S.imgDelArm = false;
  if (a==='pop-close' || (a==='pop-bg' && e.target===t)){ S.pop = null; S.popEdit = false; S.imgZoom = false; S.imgMsg = ''; render(); return; }
  if (a==='img-zoom'){ S.imgZoom = !S.imgZoom; render(); return; }
  if (a==='mon-area'){ if (isMestre() && M.danoArea){ const mm = MON_BY_EN[t.dataset.en]; if (M.danoArea(t.dataset.en, mm ? mm.pt : t.dataset.en, t.dataset.l)){ S.pop = null; S.popEdit = false; render(); } } return; }
  if (a==='mon-atk'){ if (isMestre() && M.danoRolar){ const mm = MON_BY_EN[t.dataset.en]; M.danoRolar(t.dataset.en, mm ? mm.pt : t.dataset.en, t.dataset.l); } return; }
  if (a==='img-ver'){ S.pop = 'img:'+t.dataset.en; S.popEdit = false; render(); const c=document.getElementById('pop-close'); if (c) c.focus(); return; }
  if (a==='jog-ver'){ S.pop = 'jog:'+t.dataset.en; S.popEdit = false; S.imgZoom = false; render(); const c=document.getElementById('pop-close'); if (c) c.focus(); return; }
  if (a==='mon-jog' && typeof S.pop==='string' && MON_BY_EN[S.pop]){ fichaJogMudar(S.pop, !fichaJog(S.pop)).catch(err=>{ S.notice='Não foi possível mudar a ficha dos jogadores ('+h(err && (err.code||err.message))+').'; render(); }); render(); return; }
  if (a==='img-jog' && typeof S.pop==='string'){ const im = imgDe(S.pop); if (im) imgJogadores(S.pop, !im.jogadores).catch(e=>{ S.imgMsg = erroImg(e); render(); }); render(); return; }
  if (a==='img-del' && typeof S.pop==='string'){ if (!S.imgDelArm){ S.imgDelArm = true; render(); return; } S.imgDelArm = false; removerImg(S.pop).catch(e=>{ S.imgMsg = erroImg(e); render(); }); S.imgZoom = false; render(); return; }
  if (a==='mon-edit'){ S.popEdit = true; S.popRasc = {}; render(); const ta=document.getElementById('mon-txt'); if (ta) ta.focus(); return; }
  if (a==='mon-cancel'){ S.popEdit = false; render(); return; }
  if (a==='mon-save'){
    const slug = popSlug(); let dados;
    if (isItemPop()){ const ta = document.getElementById('mon-txt'); dados = {texto: ta ? ta.value : ''}; }
    else { const r = lerFichaForm(); if (r.erro){ const el = document.getElementById('mf-err'); if (el) el.textContent = r.erro; return; } dados = r.dados; }
    S.monTxt[slug] = dados; S.popEdit = false; render();
    store.saveMonstro(slug, dados).catch(err=>{ S.notice='Não foi possível salvar o texto do monstro ('+h(err && (err.code||err.message))+').'; render(); });
    return;
  }
  if (a==='mon-reset'){
    if (!S.popResetArm){ S.popResetArm = true; render(); return; }
    S.popResetArm = false; const slug = popSlug(); delete S.monTxt[slug]; render();
    store.delMonstro(slug).catch(err=>{ S.notice='Não foi possível restaurar o resumo ('+h(err && (err.code||err.message))+').'; render(); });
    return;
  }
  if (a==='tab'){ S.tab = t.dataset.tab; S.sel = null; render(); }
  else if (a==='lado'){ S.semLado = !S.semLado; try { localStorage.setItem('mesa-sem-lado', S.semLado ? '1' : ''); } catch {} render(); }
  else if (a==='gen-ir'){ S.genArm = S.mtArm = false; M.irGerador(); }
  else if (a==='usar-grupo'){ const g = M.grupo(S.params.campanha||''); if (!g.length) return;
    S.params.nivel = Math.max(1, Math.min(20, Math.round(g.reduce((t,c)=>t+c.nivel,0)/g.length))); S.params.jogadores = Math.min(8, g.length); render(); }
  else if (a==='pv'){ const inp = document.getElementById('pvn-'+t.dataset.id); const n = Math.floor(+(inp && inp.value) || 0);
    if (n<1){ M.toast('Digite a quantidade.'); if (inp) inp.focus(); return; } M.mudarPv(t.dataset.id, t.dataset.mode, n); }
  else if (a==='abrir-ficha'){ M.abrirFicha(t.dataset.id); }
  else if (a==='grupo-tirar'){ const d = S.cur, id = t.dataset.id; if (!d) return;
    const ex = d.params.extras||[];
    if (ex.includes(id)){ d.params.extras = ex.filter(x=>x!==id); if (!d.params.extras.length) delete d.params.extras; }
    else { const fo = d.params.fora = d.params.fora||[]; if (!fo.includes(id)) fo.push(id); }
    S.dirty = true; render(); M.toast(d.publicada ? 'Tirado do grupo. Salve para os jogadores verem.' : 'Tirado do grupo desta masmorra. Dá para incluir de novo pela lista "Incluir personagem no grupo".'); }
  else if (a==='mt-nova'){
    if (S.dirty && !S.mtArm){ S.mtArm = true; render(); return; }
    S.mtArm = false; S.genArm = false; S.mt = null; mtImgTirar(); S.cur = mtNova(S.params); S.dirty = true; S.tab = 'gerar'; mtAbrir(S.cur); M.irAba('masmorras');
  }
  else if (a==='mt-abrir'){ if (S.cur) mtAbrir(S.cur); }
  else if (a==='mt-vao-op'){ if (S.mt && ['vaoT','ponteM'].includes(t.dataset.k)){ S.mt[t.dataset.k] = t.dataset.v; render(); } }
  else if (a==='mt-ferr'){ if (S.mt){ S.mt.ferr = t.dataset.f; S.mt.imgModo = null; S.mt.juntarA = null; S.mt.msg = ''; render(); } }
  else if (a==='mt-desfazer'){ if (S.mt && S.cur) mtDesfazer(S.cur); }
  else if (a==='mt-img-modo'){ if (S.mt && MT_IMG){ S.mt.imgModo = S.mt.imgModo===t.dataset.m ? null : t.dataset.m; S.mt.msg = ''; render(); } }
  else if (a==='mt-img-zoom'){ if (MT_IMG && S.cur){ mtImgZoom(S.cur, +t.dataset.z || 1); render(); } }
  else if (a==='mt-img-girar'){ if (MT_IMG && S.cur){ mtImgGirar(S.cur, +t.dataset.g > 0 ? 1 : -1); fundoSync(S.cur); render(); } }
  else if (a==='mt-img-original'){ if (MT_IMG && S.cur){ mtImgOriginal(S.cur); render(); } }
  else if (a==='mt-vtt-ok'){ if (S.cur && S.mt && S.mt.vtt) vttAplicar(S.cur).then(msg=>{ if (S.mt){ S.mt.msg = msg; render(); } }); }
  else if (a==='mt-vtt-x'){ if (S.mt){ S.mt.vtt = null; render(); } }
  else if (a==='mt-alin'){ if (MT_IMG && S.cur){ mtAlinAbrir(S.cur); render(); } }
  else if (a==='mt-alin-x'){ if (S.cur){ mtAlinCancelar(S.cur); render(); } }
  else if (a==='mt-alin-ok'){ if (S.cur && S.mt && S.mt.alin){ S.mt.msg = mtAlinConfirmar(S.cur); render(); } }
  else if (a==='mt-alin-aj'){ if (S.mt && S.mt.alin){ S.mt.alin.ajustar = !S.mt.alin.ajustar; render(); } }
  else if (a==='mt-alin-x2' || a==='mt-alin-d2'){ if (MT_IMG && S.mt && S.mt.alin){ mtAlinPor(mtAlinP() / (a==='mt-alin-x2' ? 2 : .5)); S.mt.alin.armar = false; fundoSync(S.cur); render(); } }
  else if (a==='mt-alin-mov'){ if (MT_IMG && S.mt && S.mt.alin){ MT_IMG.dx = Math.round((MT_IMG.dx + .1*(+t.dataset.x||0))*1000)/1000; MT_IMG.dy = Math.round((MT_IMG.dy + .1*(+t.dataset.y||0))*1000)/1000; delete MT_IMG.auto; fundoSync(S.cur); render(); } }
  else if (a==='mt-alin-tam'){ if (MT_IMG && S.mt && S.mt.alin){ MT_IMG.larg = Math.round(MT_IMG.larg * (+t.dataset.k||1)*1000)/1000; delete MT_IMG.auto; fundoSync(S.cur); render(); } }
  else if (a==='mt-alin-medida'){ if (MT_IMG && S.mt && S.mt.alin){ const g = k => parseFloat(String((document.querySelector('[data-alin="'+k+'"]')||{}).value||'').replace(',', '.'));
    const nx = g('nx'), ny = g('ny');
    if (!(nx >= 1)) S.mt.msg = 'Informe a largura do mapa em quadrados.';
    else { MT_IMG.larg = nx; MT_IMG.dx = 1; MT_IMG.dy = 1; delete MT_IMG.auto; fundoSync(S.cur); S.mt.alin.armar = false; const ny2 = MT_IMG.larg*MT_IMG.h/MT_IMG.w;
      S.mt.msg = ny >= 1 && Math.abs(ny2 - ny)/ny > .04 ? `A imagem não tem a proporção de ${nx} × ${ny}: usei a largura, e a altura ficou com ${Math.round(ny2)} quadrados.` : ''; }
    render(); } }
  else if (a==='mt-alin-trecho'){ if (MT_IMG && S.mt && S.mt.alin && S.mt.alin.marca){ const n = parseFloat(String((document.querySelector('[data-alin="n"]')||{}).value||'').replace(',', '.'));
    if (!(n >= 1)) S.mt.msg = 'Diga quantos quadrados tem o trecho marcado.'; else { mtAlinPor(S.mt.alin.marca/n); S.mt.alin.marca = null; S.mt.alin.armar = false; S.mt.msg = ''; } render(); } }
  else if (a==='mt-img-caber'){ if (MT_IMG && S.cur){ mtImgCaber(S.cur); fundoSync(S.cur); render(); } }
  else if (a==='mt-img-fundo'){ if (S.cur) fundoGuardar(S.cur); }
  else if (a==='mt-fundo-tirar'){ fundoTirar(S.cur); }
  else if (a==='mt-recalc'){ if (S.cur){ S.rc = null; mtRecalcAbrir(S.cur); } }
  else if (a==='mt-recalc-k'){ if (S.cur && S.rc){ S.rc.k = Math.max(-2, Math.min(2, (S.rc.k||0) + (+t.dataset.k||0))); mtRecalcAbrir(S.cur); } }
  else if (a==='mt-recalc-sortear'){ if (S.cur && S.rc) mtRecalcAbrir(S.cur); }
  else if (a==='mt-recalc-x'){ S.rc = null; render(); }
  else if (a==='mt-recalc-ok'){ if (S.cur) mtRecalcConfirmar(S.cur); }
  else if (a==='mt-recalc-desf'){ if (S.cur) mtRecalcDesfazer(S.cur); }
  else if (a==='mt-img-tirar'){ mtImgTirar(); MAPA_CACHE = null; render(); }
  else if (a==='mt-img-sug'){ if (MT_IMG){ MT_IMG.prev = true; S.mt.ultSug = null; S.mt.imgAba = 'sug'; render(); } }
  else if (a==='mt-img-aba'){ if (S.mt && MT_IMG){ S.mt.imgAba = t.dataset.a; if (S.mt.imgModo && !S.mt.alin) S.mt.imgModo = null; S.mt.msg = ''; render(); } }
  else if (a==='mt-img-sug-x'){ if (MT_IMG){ MT_IMG.prev = false; if (S.mt && MT_MODOS_PREV.includes(S.mt.imgModo)) S.mt.imgModo = null; render(); } }
  else if (a==='mt-pinta-limpar'){ if (MT_IMG){ delete MT_IMG.pinta; if (S.cur) drawMap(S.cur); render(); } }
  else if (a==='mt-porta-todas' || a==='mt-porta-nenhuma'){ if (MT_IMG && S.cur){ const R = mtImgPortas(S.cur); if (R) MT_IMG.portaOk = new Set(a==='mt-porta-todas' ? R.ach.map(e=>e.k) : []); drawMap(S.cur); render(); } }
  else if (a==='mt-amos-limpar'){ if (MT_IMG){ delete MT_IMG.amos; if (S.cur) drawMap(S.cur); render(); } }
  else if (a==='mt-img-usar'){ if (!S.mt || !S.cur) return; const msg = mtImgUsar(S.cur); S.mt.msg = msg; MAPA_CACHE = null; render(); }
  else if (a==='mt-pronto'){ if (!S.mt || !S.cur) return; S.mt.msg = mtPrevia(S.cur); render(); }
  else if (a==='mt-previa-k'){ if (S.mt && S.cur){ S.mt.inimigos = Math.max(-2, Math.min(2, (S.mt.inimigos||0) + (+t.dataset.k||0))); S.mt.msg = mtPrevia(S.cur); render(); } }
  else if (a==='mt-previa-sortear'){ if (S.mt && S.cur){ S.mt.msg = mtPrevia(S.cur); render(); } }
  else if (a==='mt-previa-x'){ if (S.mt){ S.mt.previa = null; render(); } }
  else if (a==='mt-pronto-ok'){ if (!S.mt || !S.cur || !S.mt.previa) return; mtPreviaConfirmar(S.cur); delete S.cur.mtRascunho; render(); M.toast('Salas numeradas e preenchidas. Confira cada uma no painel da sala e salve.'); }
  else if (a==='gerar'){
    if (S.dirty && !S.genArm){ S.genArm = true; render(); return; }
    S.genArm = false; S.mtArm = false; S.mt = null; mtImgTirar(); S.cur = genDungeon(S.params); S.sel = null; S.dirty = true; S.tab = 'gerar'; if (GUIAZ) GUIAZ.gerou(S.cur); M.irAba('masmorras');
  }
  else if (a==='andar'){ const d = mapaAtual(); if (!d || !d.andares) return; irAndar(d, +t.dataset.k);
    const sv = t.dataset.sel; S.sel = sv==='0' ? 0 : sv==='desce' ? Math.max(0, d.salas.findIndex(x=>ehEscada(x,'descida'))) : null; render(); }
  else if (a==='sel'){ e.stopPropagation(); S.sel = t.dataset.i===''?null:+t.dataset.i; render(); }
  else if (a==='obj-por'){ const d = S.cur; if (!d) return; genObjetos(d, makeRng(d.semente+'|objetos')); mudouVisao(); M.toast('Objetos postos em todas as salas'+(d.andares?' de todos os andares':'')+'. Tokens que já estavam em cima de um continuam onde estão.'); }
  else if (a==='obj-mover'){ const i = +t.dataset.i; S.objEdit = S.objEdit===i ? null : i; render(); }
  else if (a==='obj-del'){ const d = S.cur, s = d && d.salas[+t.dataset.i]; if (!s || !s.obj) return; s.obj = s.obj.filter((_,k)=>k!==+t.dataset.k); mudouVisao(); }
  else if (a==='obj-trocar' || a==='obj-tirar'){ const d = S.cur, i = +t.dataset.i; if (!d || !d.salas[i]) return; d.salas[i].obj = a==='obj-tirar' ? [] : objSala(d, i, makeRng(d.semente+'|obj|'+i+'|'+Date.now())); mudouVisao(); }
  else if (a==='salvas-f'){ S.salvasF = t.dataset.k; try { localStorage.setItem('mesa-salvas-f', S.salvasF); } catch {} render(); }
  else if (a==='mini-aba'){ const k = t.dataset.k; if (isMestre() && S.cur) S.miniM = k; else { S.mini = k; try { localStorage.setItem('mesa-mini', k); } catch {} } render(); }
  else if (a==='mini-ficha'){ S.miniFicha = t.dataset.id; render(); }
  else if (a==='zoom'){ S.zoom = !S.zoom; S.foco = 0; render(); }
  else if (a==='foco'){ S.foco = 2; S.zoom = false; S.focoCentrar = true; if (!isMestre()) try { localStorage.setItem(FOCO_PREF, '1'); } catch {} render(); }
  else if (a==='foco-nivel'){ S.foco = S.foco===2 ? 3 : 2; S.focoCentrar = true; render(); }
  else if (a==='foco-centrar'){ const cv = document.getElementById('mapa'), d = mapaAtual(); if (cv && d) centrarFoco(cv.parentElement, cv, d); }
  else if (a==='foco-sair'){ S.foco = 0; if (!isMestre()) try { localStorage.setItem(FOCO_PREF, '0'); } catch {} render(); }
  else if (a==='tst'){ if (S.cur) testar(S.cur, t.dataset.k, t.dataset.t); }
  else if (a==='tst-dano'){ danoTeste(t.dataset.k, t.dataset.id); }
  else if (a==='tst-pedir'){ if (S.cur) pedir(S.cur, t.dataset.k); }
  else if (a==='per-resolver'){ const o = S.cur && armPer(t.dataset.k||'') ? armObj(S.cur, t.dataset.k) : null; if (o){ if (o.desarmada) delete o.desarmada; else { o.desarmada = true; o.achada = true; } mudouVisao(); } }
  else if (a==='tst-achar'){ const e = S.cur && elem(S.cur, t.dataset.k); if (e){ e.o[e.flag] = true; mudouVisao(); } }
  else if (a==='cmb-come'){ const d = S.cur, i = +t.dataset.i, sl = d && d.salas[i]; if (!d || !d.id || !sl) return;
    const pjs = grupoTst(d).map(c=>({charId:c.id, nome:c.nome})), toks = TOK.naSala ? TOK.naSala(d, i) : [];
    const mons = toks.length ? monsDosTokens(toks) : sl.encontro ? monsDoEncontro(sl.encontro, i, d.andar||0) : [];
    if (!mons.length) return;
    const surpresa = S.cmbSurp || ''; S.cmbSurp = ''; /* a surpresa vale para este começo de combate; o seletor volta para "Ninguém" */
    M.cmbIniciar(d.id, pjs, mons, {ocultar:true, ...(surpresa ? {surpresa} : {})}); }
  else if (a==='tst-esconder'){ const e = S.cur && elem(S.cur, t.dataset.k); if (e){ e.o[e.flag] = false; delete S.tst[t.dataset.k]; mudouVisao(); } }
  else if (a==='revelar'){ const sl = S.cur && S.cur.salas[+t.dataset.i]; if (!sl) return; sl.revelada = !sl.revelada; mudouVisao(); }
  /* tesouro da sala para o baú do grupo (mesa-saque.js) */
  else if (a==='tes-bau'){ const d = S.cur, i = +t.dataset.i, sl = d && d.salas[i]; if (!sl || !sl.tesouro || sl.tesouro.bau || !M.saque) return;
    M.saque.daSala((d.params && d.params.campanha) || '', sl.tesouro, (d.nome || 'Masmorra') + ' · ' + (sl.nome || 'Sala ' + (i+1))).then(r=>{
      sl.tesouro.bau = Date.now(); S.dirty = true; if (d.id){ if (S.saving){ S.denovo = true; render(); } else salvar(); } else render();
      M.toast('No baú do grupo: ' + [r.moedas, r.n ? r.n + (r.n>1 ? ' itens' : ' item') : ''].filter(Boolean).join(' e ') + '.'); }, e=>M.toast('Não foi possível (' + (e && (e.code || e.message) || 'erro') + ').')); }
  else if (a==='tes-bau-todos'){ const d = S.cur; if (!d || !M.saque || S.tesTodos) return; const L = tesPendentes(d); if (!L.length) return;
    S.tesTodos = true; render();
    M.saque.daSalas((d.params && d.params.campanha) || '', L.map(i=>({tes:d.salas[i].tesouro, de:(d.nome || 'Masmorra') + ' · ' + (d.salas[i].nome || 'Sala ' + (i+1))}))).then(r=>{
      S.tesTodos = false; const agora = Date.now(); L.forEach(i=>{ d.salas[i].tesouro.bau = agora; });
      S.dirty = true; if (d.id){ if (S.saving){ S.denovo = true; render(); } else salvar(); } else render();
      M.toast('No baú do grupo: ' + [r.moedas, r.n ? r.n + (r.n>1 ? ' itens' : ' item') : ''].filter(Boolean).join(' e ') + ' (' + L.length + ' ' + (L.length>1 ? palavras(d).p : palavras(d).s) + ').'); },
      e=>{ S.tesTodos = false; render(); M.toast('Não foi possível (' + (e && (e.code || e.message) || 'erro') + ').'); }); }
  else if (a==='ver-enc' || a==='ver-tes'){ const sl = S.cur && S.cur.salas[+t.dataset.i]; if (!sl) return; const k = a==='ver-enc' ? 'verEnc' : 'verTes'; sl[k] = !sl[k]; if (sl[k]) sl.revelada = true; mudouVisao(); }
  else if (a==='grupo-aqui'){ const d = S.cur, i = +t.dataset.i; if (!d || !d.salas[i]) return; d.grupoEm = {andar:d.andar||0, sala:i}; d.salas[i].revelada = true; mudouVisao(); }
  else if (a==='nevoa'){ const d = S.cur; if (!d) return; d.nevoa = d.nevoa!==true;
    if (d.nevoa){ const todas = d.andares ? d.andares.flatMap(A=>A.salas) : d.salas; if (!todas.some(x=>x.revelada)) (d.andares ? d.andares[0].salas : d.salas)[0].revelada = true;
      if (d.grupoEm){ const A = d.andares ? d.andares[d.grupoEm.andar||0] : d; if (A && A.salas[d.grupoEm.sala]) A.salas[d.grupoEm.sala].revelada = true; } }
    mudouVisao(); }
  else if (a==='revelar-todas' || a==='esconder-todas'){ const d = S.cur; if (!d) return; const sec = new Set((d.mapa.secretas||[]).map(x=>x.sala));
    d.salas.forEach((x,i)=>{ if (sec.has(i)) return; x.revelada = a==='revelar-todas' || grupoAqui(d,i); });
    if (d.mapa.planta) d.mapa.corrRev = a==='revelar-todas' ? [...corredoresPlanta(d.mapa).ids] : [];
    mudouVisao(); }
  else if (a==='salvar') salvar();
  else if (a==='publicar'){ if (!S.cur) return; S.cur.publicada = !S.cur.publicada; if (!S.cur.publicada) S.cur.sessao = 0; S.dirty = true; salvar(); }
  else if (a==='sessao'){ const d = S.cur; if (!d) return;
    if (d.sessao){ d.sessao = 0; M.toast('Sessão encerrada: a aba Masmorra some para os jogadores.'); }
    else { d.sessao = Date.now(); d.publicada = true;
      S.dirty = true;
      /* só uma masmorra da sessão por vez: desmarca as outras, depois de salvar esta (senão a aba Masmorra sumiria por um instante para os jogadores) */
      salvar().then(()=>{ if (S.dirty) return; Object.values(S.lista).forEach(x=>{ if (x.sessao && x.id!==d.id){ const y = clone(x); y.sessao = 0; store.save(y).catch(err=>{ S.notice='Não foi possível desmarcar "'+h(x.nome)+'" ('+h(err && (err.code||err.message))+').'; render(); }); } }); });
      M.toast('Masmorra da sessão de hoje: a aba Masmorra aparece para os jogadores, com o aviso para entrar.'); return; }
    S.dirty = true; salvar(); }
  else if (a==='reroll-sala' || a==='reroll-enc'){
    const i = +t.dataset.i, d = S.cur, rng = makeRng(d.semente+':'+i+':'+Date.now()+Math.random());
    const old = d.salas[i];
    /* os monstros da sala no mapa trocam junto (25/12): durante um combate nesta masmorra, só depois de encerrar (como no Recalcular encontros) */
    const comTok = !!(d.id && TOK.daSala && TOK.daSala(d, i));
    if (comTok && M.cmbAtivo && M.cmbAtivo(d.id)){ M.toast(`Há um combate em andamento nesta masmorra e ${a==='reroll-sala' ? 'esta '+palavras(d).s : 'este encontro'} já tem monstros no mapa. Encerre o combate para ${a==='reroll-sala' ? 'gerar a '+palavras(d).s+' de novo' : 'trocar o encontro'}.`); return; }
    if (a==='reroll-sala'){ const ns = genSala(rng, d, i, old.tipo, rng.pick(TEMAS[d.params.tema].salas)); ns.notas = old.notas||''; { const f = vaoFrase(d, i); if (f) ns.desc += ' '+f; } if (!['entrada','chefe','secreta','subida','descida'].includes(old.tipo)) ns.nome = rng.pick(TEMAS[d.params.tema].salas); ns.revelada = old.revelada; if (old.perigo) ns.perigo = old.perigo; if (old.armadilha && old.armadilha.mao) ns.armadilha = old.armadilha; tracosEncontro(rng, ns.encontro, ns.tipo==='chefe'); if (temObjetos(d)) ns.obj = objSala(d, i, rng, ns); d.salas[i] = ns; }
    else { const enc = buildEncounter(rng, paramsAndar(d), old.tipo==='chefe'?2:old.encontro.dif, old.tipo==='chefe', old.tipo==='chefe' ? chefeForcado(d) : null); enc.comport = old.encontro.comport; tracosEncontro(rng, enc, old.tipo==='chefe'); old.encontro = enc; }
    S.dirty = true;
    /* os tokens já estão gravados: a masmorra é salva junto, para o encontro salvo e o mapa não ficarem diferentes */
    const tr = comTok && TOK.trocarSala ? TOK.trocarSala(d, i) : null;
    if (tr){ if (S.saving){ S.denovo = true; render(); } else salvar();
      M.toast(`Os monstros desta ${palavras(d).s} no mapa também foram trocados: ${tr.saiu} ${tr.saiu>1 ? 'saíram' : 'saiu'}${tr.entrou ? `, ${tr.entrou} ${tr.entrou>1 ? 'entraram' : 'entrou'}` : ''}. A masmorra foi salva.`); }
    else render();
  }
  else if (a==='abrir'){ if (e.target.closest('[data-act="excluir"]')) return; const d = S.lista[t.dataset.id]; if (!d) return; if (S.dirty && S.cur && !confirmLeave()) return; S.cur = prepar(clone(d)); S.sel = null; S.dirty = false; S.tab = 'gerar'; render(); window.scrollTo(0,0); }
  else if (a==='excluir'){ e.stopPropagation(); const id = t.dataset.id;
    if (S.delArm !== id){ S.delArm = id; render(); return; }
    /* o combate da masmorra excluída acaba junto: sem isso ele ficava ativo no banco e confundia o turno e os alvos dos personagens */
    if (M.cmbEncerrar) M.cmbEncerrar(id);
    const fundoX = fundoAssets(S.lista[id]); /* a imagem de fundo sai do servidor junto com a masmorra */
    S.delArm = null; store.remove(id).then(()=>fundoApagar(fundoX, id), err=>{ S.notice='Não foi possível excluir ('+h(err && (err.code||err.message))+').'; render(); });
    if (S.cur && S.cur.id===id){ S.cur.id = null; S.cur.publicada = false; S.dirty = true; (S.cur.andares ? S.cur.andares.map(x=>x.mapa) : [S.cur.mapa]).forEach(m=>{ if (m) delete m.fundo; }); MAPA_CACHE = null; }
  }
  else if (a==='ver'){ abrirPub(t.dataset.id); render(); window.scrollTo(0,0); }
  else if (a==='voltar'){ S.openPub = null; S.sel = null; render(); }
});
/* abrir uma masmorra salva por cima de alterações não salvas: segundo clique confirma */
let leaveArm = 0;
function confirmLeave(){ if (Date.now()-leaveArm < 4000) return true; leaveArm = Date.now(); S.notice = 'A masmorra aberta tem alterações não salvas. Clique de novo na masmorra para abri-la mesmo assim.'; render(); return false; }
document.addEventListener('keydown', e=>{ if (!M.ativo() && !(popFora() && e.key==='Escape')) return; if (e.key==='Escape' && S.pop){ S.pop = null; S.popEdit = false; render(); return; }if ((e.key==='Enter'||e.key===' ') && e.target.classList && e.target.classList.contains('card')){ e.preventDefault(); e.target.click(); } });
document.addEventListener('input', e=>{ const t = e.target; if (S.popEdit && t.id && t.closest && t.closest('.mpop')) S.popRasc[t.id] = t.value; });
document.addEventListener('input', e=>{
  const t = e.target; if (!(M.ativo() || M.gerador()) || (t.closest && t.closest('.mas-ficha'))) return;
  if (t.dataset.p){ S.params[t.dataset.p] = t.value; return; }
  if (t.dataset.notas!==undefined && S.cur){ S.cur.salas[+t.dataset.notas].notas = t.value; if (!S.dirty){ S.dirty = true; const tb=document.querySelector('.toolbar .row'); if (tb) render(); } return; }
  if (t.dataset.nome!==undefined && S.cur){ S.cur.nome = t.value; if (!S.dirty){ S.dirty = true; render(); } }
});
document.addEventListener('change', e=>{
  const t = e.target; if (!M.ativo() && !M.gerador() && !(popFora() && t.dataset.imgMon)) return; if (t.closest && t.closest('.mas-ficha')) return;
  if (t.dataset.imgMon){ const f = t.files && t.files[0]; const en = t.dataset.imgMon; t.value = ''; imgDoArquivo(en, f); return; }
  if (t.dataset.tok){ TOK.mudou(t, mapaAtual()); return; }
  if (t.dataset.luz){ if (LUZ) LUZ.mudou(t, mapaAtual()); return; }
  if (t.dataset.actChange==='tst-alvo'){ const k = t.dataset.k; (S.tst[k] = S.tst[k] || {alvo:'cada'}).alvo = t.value; return; }
  if (t.dataset.actChange==='mt-vao-alt' && S.mt){ S.mt.vaoA = Math.max(3, Math.min(300, Math.round(+String(t.value).replace(',', '.')||9))); render(); return; }
  if (t.dataset.actChange==='arn-v'){ if (S.arn){ S.arn.v = t.value; render(); } return; }
  if (t.dataset.actChange==='arm-tam' && S.cur){ armTamanho(S.cur, t.dataset.k, t.value); return; }
  if (t.dataset.actChange==='obj-add' && S.cur){ if (!t.value) return; if (!objPor(S.cur, +t.dataset.i, t.value)) M.toast('Não coube: a sala não tem espaço livre para esse objeto.'); return; }
  if (t.dataset.actChange==='cmb-um'){ S.cmbUm = t.checked; return; }
  if (t.dataset.actChange==='cmb-surp'){ S.cmbSurp = t.value; return; }
  if (t.dataset.actChange==='tst-oculta'){ const k = t.dataset.k; (S.tst[k] = S.tst[k] || {alvo:'cada'}).oculta = t.checked; return; }
  if (t.dataset.actChange==='grupo-incluir' && S.cur){ if (!t.value) return;
    const fo = S.cur.params.fora||[];
    if (fo.includes(t.value)){ S.cur.params.fora = fo.filter(x=>x!==t.value); if (!S.cur.params.fora.length) delete S.cur.params.fora; }
    else { const ex = S.cur.params.extras = S.cur.params.extras||[]; if (!ex.includes(t.value)) ex.push(t.value); }
    S.dirty = true; render(); M.toast(S.cur.publicada ? 'Incluído. Salve para os jogadores verem.' : 'Incluído no grupo desta masmorra.'); return; }
  if (t.dataset.actChange==='grupo' && S.cur){ S.cur.params.campanha = t.value; S.dirty = true; render(); return; }
  if (t.dataset.p==='campanha'){ S.params.campanha = t.value; render(); return; }
  if (t.dataset.p==='tema' || t.dataset.p==='andares'){ S.params[t.dataset.p] = t.dataset.p==='andares' ? +t.value : t.value; render(); return; } /* Andares: some no campo aberto; aviso abaixo do formulário */
  if (t.dataset.p){ S.params[t.dataset.p] = t.tagName==='SELECT' && t.dataset.p!=='tema' && t.dataset.p!=='tamanho' && t.dataset.p!=='ritmo' && t.dataset.p!=='itens' && t.dataset.p!=='rios' ? +t.value : t.value; return; }
  if (t.dataset.actChange==='tipo' && S.cur){
    const i = +t.dataset.i, d = S.cur, rng = makeRng(d.semente+':t:'+i+':'+Date.now());
    const old = d.salas[i]; const ns = genSala(rng, d, i, t.value, old.nome); ns.notas = old.notas||''; { const f = vaoFrase(d, i); if (f) ns.desc += ' '+f; } if (t.value!=='entrada' && t.value!=='chefe' && t.value!=='secreta') ns.nome = ['entrada','chefe','subida','descida'].includes(old.tipo) ? rng.pick(TEMAS[d.params.tema].salas) : old.nome; ns.revelada = old.revelada; if (old.perigo) ns.perigo = old.perigo; if (old.armadilha && old.armadilha.mao) ns.armadilha = old.armadilha;
    if (temObjetos(d)) ns.obj = objSala(d, i, rng, ns);
    d.salas[i] = ns; S.dirty = true; render();
  }
});
let rzT; window.addEventListener('resize', ()=>{ clearTimeout(rzT); rzT = setTimeout(()=>{ if (M.ativo()) drawMap(mapaAtual()); }, 120); });
/* o navegador pode descartar o desenho (celular que trocou de aplicativo, placa de vídeo reiniciada): o mapa ficaria vazio */
document.addEventListener('contextlost', e=>{ if (e.target && (e.target.id==='mapa' || e.target.id==='tokens')) MAPA_CACHE = null; }, true);
document.addEventListener('contextrestored', e=>{ if (!e.target || (e.target.id!=='mapa' && e.target.id!=='tokens') || !M.ativo()) return; MAPA_CACHE = null; const d = mapaAtual(); if (d) drawMap(d); }, true);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(()=>{ MAPA_CACHE = null; /* desenho guardado pode ter a fonte provisória */ if (M.ativo()) drawMap(mapaAtual()); });

/* ================= início (chamado pela Mesa) ================= */
let listaUnsub = null;
/* liga/desliga as masmorras salvas (só mestres) quando a lista de mestres muda */
function papel(){
  if (!store) return;
  const pode = podeMestrar();
  if (pode && !listaUnsub) listaUnsub = store.onLista(m=>{ Object.values(m).forEach(prepar); S.lista = m; S.listaLida = true; S.listaErro = false; carregarNomes(); render(); if (M.cmbLimpar) M.cmbLimpar(); }, e=>{ S.listaErro = true; S.notice = 'Não foi possível carregar as masmorras salvas ('+h(e && (e.code||e.message))+').'; render(); }) || (()=>{});
  if (!pode && listaUnsub){ try { listaUnsub(); } catch {} listaUnsub = null; S.lista = {}; S.listaLida = false; }
  /* a masmorra de exemplo só é gerada quando o mestre abre a aba (gerar ao abrir a Mesa custava ~150 ms no celular) */
  S.querExemplo = pode && !S.cur;
  if (!pode){ S.cur = null; S.dirty = false; }
  TOK.papel();
}
function start(db){
  store = db ? makeDbStore(db) : makeLocalStore();
  const err = what => e => { S.notice = 'Não foi possível carregar '+what+' ('+h(e && (e.code||e.message))+').'; render(); };
  store.onMonstros(m=>{ S.monTxt = m; if (!S.popEdit) render(); }, err('os textos dos monstros'));
  S.dbMode = !!db;
  store.onImagens(m=>{ const n = {}; Object.entries(m||{}).forEach(([k,v])=>{ const {id, ...r} = v||{}; n[k] = r; }); S.imgs = n; S.imgsLidas = true; if (!S.popEdit) render(); }, falhouLeitura('imagens dos monstros'));
  if (db && window.claude && typeof window.claude.use==='function') Promise.resolve(window.claude.use('assets')).then(a=>{ S.assets = a || null; render(); }, ()=>{});
  store.onPublicas(m=>{ Object.values(m).forEach(prepar); S.publicas = m; S.pubLidas = true; if (S.openPub && !m[S.openPub]) S.openPub = null; render(); }, err('as masmorras visíveis'));
  S.loaded = true; papel(); TOK.start(db);
}
function reset(){ S.sel = null; S.openPub = null; S.pop = null; S.popEdit = false; S.foco = 0; S.focoIni = null; /* troca de papel: mestre não abre no foco */ }
const autores = () => Object.values(S.lista).map(d=>d.autor).filter(x=>typeof x==='string');
/* ===== homebrew (aba Homebrew): monstros e itens do mestre entram nas listas da Mesa =====
   Coleção "homebrew": monstro {tipo, pt, en, cr, soChefe, temas[], ficha{tipo,ca,pv,desl,ini,atr,info,linhas}, fonte{nome,pagina,link}}
   item {tipo, nome, raridade, categoria, sint, linhas[], tesouro, fonte}
   armadilha {tipo, nome, original, gatilho, efeito, cd, temas[], soSalas, fonte}
   perigo {tipo, nome, original, descricao, efeito, cd, lidar, temas[], soSalas, nivelMin, nivelMax (vazio = 1 e 20), fonte}. Nomes que já existem na Mesa ficam de fora. */
const HB_MON = {}, HB_ITEM = {}, HB_ARM = [], HB_PER = [];
const nomesArm = () => [...ARMADILHAS, ...ARMADILHAS_AB].map(a=>a.nome);
let hbFeitos = [];
const fonteTxt = f => { f = f || {}; const n = String(f.nome||'').trim() || 'não informada'; return n + (String(f.pagina||'').trim() ? ', p. '+String(f.pagina).trim() : ''); };
function hbConflito(tipo, nomes, ignorar){
  const lim = s => String(s||'').trim().toLowerCase();
  const alvo = nomes.map(lim).filter(Boolean);
  if (tipo==='item') return alvo.some(n => Object.keys(ITEM_DESC).some(k => lim(k)===n && !(HB_ITEM[k] && HB_ITEM[k].id===ignorar)));
  if (tipo==='armadilha') return alvo.some(n => nomesArm().some(k => lim(k)===n) || HB_ARM.some(a => lim(a.nome)===n && a.id!==ignorar));
  if (tipo==='perigo') return alvo.some(n => HB_PER.some(a => lim(a.nome)===n && a.id!==ignorar));
  if (tipo==='classe') return alvo.some(n => Object.values(CLASSES).some(c => ruleKey(c.nome)===ruleKey(n) && c.id!==ignorar));
  if (tipo==='talento') return alvo.some(n => { const f = FEATS[ruleKey(n)]; return f && f.id!==ignorar; });
  if (tipo==='antecedente') return alvo.some(n => Object.entries(BACKGROUNDS).some(([k, b]) => k!=='custom' && ruleKey(b.nome)===ruleKey(n) && b.id!==ignorar));
  if (tipo==='especie') return alvo.some(n => Object.values(SPECIES).some(s => ruleKey(s.nome)===ruleKey(n) && s.id!==ignorar));
  if (tipo==='subclasse') return alvo.some(n => Object.values(SUB_RES).some(L => L.some(e => ruleKey(e.n)===ruleKey(n) && e.id!==ignorar)));
  /* um monstro da lista que não tem ficha pode ganhar uma ficha homebrew com o mesmo nome */
  return alvo.some(n => MON.some(m => (lim(m.pt)===n || lim(m.en)===n) && !semFicha(m) && !(m.hb && HB_MON[m.en] && HB_MON[m.en].id===ignorar)));
}
function aplicarHb(lista){
  HB_ARM.length = 0; HB_PER.length = 0;
  Object.keys(HB_ID).forEach(k => delete HB_ID[k]); Object.keys(HB_ANT).forEach(k => delete HB_ANT[k]); const hbAnts = [];
  hbFeitos.slice().reverse().forEach(x => { /* de trás para frente: o monstro da lista que a homebrew substituiu volta ao mesmo lugar */
    if (x.arm || x.per) return;
    if (x.m){ const i = MON.indexOf(x.m); if (i>=0) MON.splice(i,1); delete MON_BY_EN[x.m.en]; delete MON_BY_PT[x.m.pt]; delete STATS[x.m.en]; delete HB_MON[x.m.en];
      if (x.base){ MON.splice(Math.min(x.base.i, MON.length), 0, x.base.m); MON_BY_EN[x.base.m.en] = x.base.m; MON_BY_PT[x.base.m.pt] = x.base.m; } }
    else { if (x.rar){ const L = ITENS[x.rar], i = L.indexOf(x.nome); if (i>=0) L.splice(i,1); } delete ITEM_DESC[x.nome]; delete HB_ITEM[x.nome]; delete HB_WEAP[x.nome]; delete HB_ITEMF[x.nome]; }
  });
  hbFeitos = [];
  const docs = Object.values(lista||{}).filter(Boolean).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
  for (const x of docs){
    if (x.tipo==='monstro'){
      const pt = String(x.pt||'').trim(), en = String(x.en||'').trim() || pt, cr = String(x.cr||'').trim();
      if (!pt || CRXP[cr]==null) continue;
      /* mesmo nome de um monstro da lista sem ficha: a homebrew toma o lugar dele (nas masmorras salvas o nome passa a abrir esta ficha) */
      const ant = MON_BY_EN[en] || MON_BY_PT[pt]; let base = null;
      if (ant){ if (!semFicha(ant) || [MON_BY_EN[en], MON_BY_PT[pt]].some(o => o && o!==ant)) continue;
        base = {m:ant, i:MON.indexOf(ant)}; MON.splice(base.i, 1); delete MON_BY_EN[ant.en]; delete MON_BY_PT[ant.pt]; }
      const f = x.ficha || {};
      const m = {pt, en, cr, xp:CRXP[cr], tags:'', hb:true, soChefe:!!x.soChefe, temas:(Array.isArray(x.temas)?x.temas:[]).filter(t=>TEMAS[t])};
      MON.push(m); MON_BY_EN[en] = m; MON_BY_PT[pt] = m;
      const atr = Array.isArray(f.atr) && f.atr.length===6 && f.atr.every(v=>Number.isFinite(+v)) ? f.atr.map(Number) : null;
      STATS[en] = {ca:f.ca==null||String(f.ca).trim()===''?'—':String(f.ca), pv:String(f.pv||''), desl:String(f.desl||''), atr, linhas:(Array.isArray(f.linhas)?f.linhas:[]).map(String)};
      HB_MON[en] = {...x, ficha:{...f, info:Array.isArray(f.info)?f.info:[]}}; hbFeitos.push({m, base});
    } else if (x.tipo==='item'){
      const nome = String(x.nome||'').trim(), rar = RAR_NOME[x.raridade] ? x.raridade : null;
      if (!nome || ITEM_DESC[nome] || itemKey(nome)) continue;
      ITEM_DESC[nome] = {sint:String(x.sint||''), linhas:(Array.isArray(x.linhas)?x.linhas:[]).map(String)};
      const entra = rar && x.tesouro!==false && ITENS[rar];
      if (entra) ITENS[rar].push(nome);
      HB_ITEM[nome] = x; hbFeitos.push({nome, rar:entra?rar:null});
      const hw = hbArmaObj(nome, x.arma); if (hw){ hw.hbDesc = ITEM_DESC[nome].linhas; HB_WEAP[nome] = hw; }
      const sintTxt = String(x.sint||'');
      if (x.id){ HB_ID[x.id] = nome; (Array.isArray(x.antigos)?x.antigos:[]).forEach(a => { const k = String(a||'').trim().toLowerCase(); if (k) hbAnts.push([k, nome]); }); }
      HB_ITEMF[nome] = {id:x.id||'', desc:ITEM_DESC[nome].linhas.join('\n').slice(0,1500) || nome, usos:Math.max(0, Math.min(20, Math.floor(+x.usos||0))), sint:/exige/i.test(sintTxt) && !/n[aã]o exige/i.test(sintTxt), acao:x.acao && typeof x.acao==='object' ? x.acao : null, mun:x.municao ? hbMunOk(x.municao) : null};
    } else if (x.tipo==='armadilha'){
      const nome = String(x.nome||'').trim(), ef = String(x.efeito||'').trim(), lim = s => s.toLowerCase();
      const temas = (Array.isArray(x.temas)?x.temas:[]).filter(t=>TEMAS[t]), cd = String(x.cd??'').trim();
      if (!nome || !ef || !temas.length || nomesArm().some(k=>lim(k)===lim(nome)) || HB_ARM.some(a=>lim(a.nome)===lim(nome))) continue;
      HB_ARM.push({id:x.id, nome, gat:String(x.gatilho||'').trim() || 'A critério do mestre', ef, cd:/^\d{1,2}$/.test(cd) ? +cd : null, des:String(x.desarmar||'').trim(), temas, soSalas:!!x.soSalas});
      hbFeitos.push({arm:x.id});
    } else if (x.tipo==='perigo'){
      const nome = String(x.nome||'').trim(), ef = String(x.efeito||'').trim(), lim = s => s.toLowerCase();
      const temas = (Array.isArray(x.temas)?x.temas:[]).filter(t=>TEMAS[t]), cd = String(x.cd??'').trim();
      if (!nome || !ef || !temas.length || HB_PER.some(a=>lim(a.nome)===lim(nome))) continue;
      const nv = (v, d) => { const n = parseInt(v, 10); return n>=1 && n<=20 ? n : d; }, min = nv(x.nivelMin, 1), max = nv(x.nivelMax, 20);
      if (min > max) continue;
      HB_PER.push({id:x.id, nome, desc:String(x.descricao||'').trim(), ef, cd:/^\d{1,2}$/.test(cd) ? +cd : null, lidar:String(x.lidar||'').trim(), temas, soSalas:!!x.soSalas, min, max});
      hbFeitos.push({per:x.id});
    }
  }
  hbAnts.forEach(([k, n]) => { if (!hbItemDe(k)) HB_ANT[k] = n; });
  aplicarHbRegras(docs); /* classes, subclasses e talentos vão para as fichas */
  remontarMonRe();
}
/* usado pela aba Aventuras: gerar a planta, guardar e abrir a masmorra de um capítulo */
const av = {
  dados:{BUD, CRXP, MON, foraSorteio},
  /* recompensas dos capítulos (conferência de 26/12): as raridades que a faixa do nível costuma dar (as do tesouro das masmorras, RAR_TIER de 2024,
     com peso de 15% ou mais) e até 40 nomes de cada uma que o QG conhece */
  recompensas(nivel){ const R = RAR_TIER[tierOf(Math.max(1, Math.min(20, +nivel || 1)))], rs = Object.keys(R).filter(r => R[r] >= 15);
    const ate40 = L => L.length <= 40 ? L : Array.from({length:40}, (_, i) => L[Math.floor(i * L.length / 40)]);
    return {rar:rs.map(r => RAR_NOME[r]), nomes:rs.flatMap(r => ate40((ITENS[r] || []).filter(x => !x.includes('{') && !/^Pergaminho de Magia \(/.test(x)))),
      mais:[...new Set(rs.flatMap(r => (ITENS[r] || []).map(x => (/^\{arma\} \+(\d)$/.exec(x) || [])[1]).filter(Boolean)))]}; },
  hbFicha: en => HB_MON[en] ? HB_MON[en].ficha : null,
  temas: () => Object.fromEntries(Object.entries(TEMAS).map(([k,t])=>[k,{nome:t.nome, aberto:!!t.aberto}])),
  tipos: () => TIPOS, pool: tema => poolFor(tema), gerar: p => genDungeon(p), caminho: m => salasNoCaminho(m), CAMINHO_MIN, rios:() => RIOS, vaoFrase:(d, i) => vaoFrase(d, i),
  async guardar(d){ d.id = newId(); if (M.myId()) d.autor = M.myId(); d.atualizada = Date.now(); const c = paraSalvar(d); S.lista[d.id] = prepar(clone(c)); await store.save(c); return d.id; },
  existe: id => !!S.lista[id], nome: id => S.lista[id] ? S.lista[id].nome : '',
  /* masmorras feitas de um pedido da aba Loja (d.pedido): a loja mostra "Abrir masmorra pronta" no pedido */
  dePedidos: () => Object.values(S.lista).filter(d => d && d.pedido && d.pedido.titulo).map(d => ({id:d.id, nome:d.nome, titulo:d.pedido.titulo, criada:d.criada || 0})),
  abrir(id, forcar){ const d = S.lista[id]; if (!d) return 'sumiu'; const exemplo = ehExemplo(S.cur); /* a masmorra de exemplo não conta como trabalho não salvo */
    if (!forcar && S.dirty && S.cur && !exemplo && S.cur.id!==id) return 'sujo';
    S.cur = prepar(clone(d)); S.sel = null; S.dirty = false; S.tab = 'gerar'; return ''; }
};
/* colar imagem com Ctrl+V na ficha aberta de um monstro (mestre) */
document.addEventListener('paste', e=>{
  if (!(M.ativo() || popFora()) || !S.pop || isItemPop() || S.popEdit || !isMestre() || !podeImg() || !MON_BY_EN[S.pop]) return;
  const f = Array.from((e.clipboardData && e.clipboardData.files) || []).find(x=>String(x.type).startsWith('image/'));
  if (f){ e.preventDefault(); imgDoArquivo(S.pop, f); }
});
/* usado pela aba Homebrew */
const hb = {
  armas: () => ({lista:Object.fromEntries(Object.entries(WEAPONS).map(([k,w])=>[k,w.nome])), danos:DANO_TIPOS,
    resumo:Object.fromEntries(Object.entries(WEAPONS).map(([k,w])=>[k,armaResumo(w)])),
    txt: a => { const w = hbArmaObj('x', a); return w ? (a.base!=='custom' ? WEAPONS[a.base].nome+' · ' : '')+armaResumo(w)+(w.hbBonus ? ` · +${w.hbBonus} no ataque e no dano` : '') : ''; }}),
  /* munição do Homebrew (pedido de 25/12): tipos, áreas, validação e o texto do efeito (mesa.html, junto de isAmmo) */
  mun: () => ({tipos:MUN_HB, formas:MUN_FORMAS, ok:hbMunOk, txt:f => munEfTxt(f)}),
  img: {pode:podeImg, de:en=>{ const x = imgDe(en); return x ? {src:imgSrc(x), jogadores:!!x.jogadores} : null; }, item:nome=>({item:nome}), recortar:recortarImg, salvar:salvarImg, remover:removerImg, jogadores:imgJogadores, mover:moverImg, erro:erroImg},
  temas: () => Object.fromEntries(Object.entries(TEMAS).map(([k,t])=>[k,{nome:t.nome, aberto:!!t.aberto}])),
  CRXP, RAR_NOME, conflito: hbConflito, fonteTxt,
  ativo: id => hbRegrasFeitas.some(f => f.id ? f.id===id : f.cls ? CLASSES[f.cls].id===id : f.sub ? f.sub.e.id===id : f.tal.id===id) || hbFeitos.some(f => f.arm ? f.arm===id : f.per ? f.per===id : f.m ? HB_MON[f.m.en] && HB_MON[f.m.en].id===id : HB_ITEM[f.nome] && HB_ITEM[f.nome].id===id),
  aplicar(lista){ aplicarHb(lista); if (!S.popEdit) render(); },
  /* monstros ou itens que já estão em masmorras salvas (para avisar antes de excluir) */
  emUso(x){ const nome = x.tipo==='monstro' ? x.en : x.nome; let n = 0;
    if (x.tipo==='antecedente' || x.tipo==='especie'){ const k = hbClasseKey(x.id); return (M.fichas()||[]).filter(c => x.tipo==='antecedente' ? c.antecedente===k : c.especie===k).length; }
    if (x.tipo==='classe' || x.tipo==='subclasse' || x.tipo==='talento'){ const k = hbClasseKey(x.id), nk = ruleKey(x.nome);
      return (M.fichas()||[]).filter(c => x.tipo==='classe' ? c.classe===k : x.tipo==='subclasse' ? c.classe===x.classe && ruleKey(c.subclasse)===nk : (c.talentos||[]).some(t => ruleKey(t)===nk)).length; }
    if (x.tipo==='armadilha' || x.tipo==='perigo'){ const k = x.tipo==='perigo' ? 'perigo' : 'armadilha', kc = x.tipo==='perigo' ? 'perCorr' : 'armCorr';
      Object.values(S.lista).forEach(d => (d.andares||[d]).forEach(A => { (A.salas||[]).forEach(s => { if (s[k] && s[k].nome===nome) n++; }); (A[kc]||[]).forEach(a => { if (a.nome===nome) n++; }); }));
      return n; }
    Object.values(S.lista).forEach(d => (d.andares||[d]).forEach(A => (A.salas||[]).forEach(s => {
      if (x.tipo==='item' ? s.tesouro && s.tesouro.itens.some(it=>itemNome(it)===nome) : s.encontro && s.encontro.grupos.some(g=>g.en===nome)) n++; })));
    return n; }
};
/* tokens no mapa (arquivo mesa-tokens.js) */
const tokTipo = en => monstro(en).tipo;
/* tamanho dos monstros sem ficha do SRD (só resumo ou sem ficha), cuja ficha não diz o tamanho: 2 = Grande, 3 = Enorme (Livro dos Monstros);
   os que não estão aqui são Médios ou menores */
const TAM_SEM_FICHA = {'Umber Hulk':2, 'Gas Spore Fungus':2, 'Carrion Crawler':2, 'Myconid Sovereign':2, 'Pentadrone':2, 'Yeti':2, 'Displacer Beast':2,
  'Hook Horror':2, 'Water Weird':2, 'Bone Naga':2, 'Young Remorhaz':2, 'Beholder Zombie':2, 'Barlgura':2, 'Red Slaad':2, 'Sahuagin Baron':2, 'Chasme':2,
  'Blue Slaad':2, 'Yuan-ti Abomination':2, 'Green Slaad':2, 'Nycaloth':2, 'Dao':2, 'Marid':2, 'Beholder':2, 'Death Tyrant':2,
  'Cyclops Sentry':3, 'Fomorian':3, 'Abominable Yeti':3, 'Goristro':3, 'Empyrean':3};
function tokTam(en){ const t = tokTipo(en);
  if (/imens|colossal|gargantuan/i.test(t)) return 4; if (/enorme|huge/i.test(t)) return 3; if (/grande|large/i.test(t)) return 2;
  return !t && TAM_SEM_FICHA[en] || 1; }
/* categoria de tamanho (0 Miúdo, 1 Pequeno, 2 Médio, 3 Grande, 4 Enorme, 5 Imenso) para Agarrar e Empurrar (mesa-acoes.js) */
function tamCat(en){ const t = tokTipo(en);
  if (/imens|colossal|gargantuan/i.test(t)) return 5; if (/enorme|huge/i.test(t)) return 4; if (/grande|large/i.test(t)) return 3;
  if (/^\s*(mi[úu]d|tiny)/i.test(t)) return 0; if (/^\s*(pequen|small)/i.test(t) && !/m[ée]dio|medium/i.test(t)) return 1;
  return !t && TAM_SEM_FICHA[en] ? TAM_SEM_FICHA[en] + 1 : 2; }
const tokPv = en => monstro(en).pvN;
/* iluminação com a névoa por salas ligada: salas e corredores (planta compacta) que o grupo enxerga são revelados
   sozinhos pelo mestre que está com a masmorra aberta */
function luzRevelar(d, vis){
  if (!d || d!==S.cur || d.nevoa!==true || !isMestre() || !d.id) return;
  const m = d.mapa, W = m.w; let mudou = false;
  m.rooms.forEach((r, i)=>{ const s = d.salas[i]; if (!s || s.revelada===true) return;
    for (let y=r.y;y<r.y+r.h;y++) for (let x=r.x;x<r.x+r.w;x++) if (vis[y*W+x]){ s.revelada = true; mudou = true; return; } });
  if (m.planta){ const comp = corredoresPlanta(m).comp, rev = new Set(m.corrRev||[]), n0 = rev.size;
    for (let n=0;n<vis.length;n++) if (vis[n] && comp[n]>=0) rev.add(comp[n]);
    if (rev.size>n0){ m.corrRev = [...rev]; mudou = true; } }
  if (mudou) setTimeout(()=>{ if (S.cur===d) mudouVisao(); }, 0);
}
/* iluminação dinâmica (teste). Código no arquivo mesa-luz.js */
const LUZ = window.MESA_LUZ ? window.MESA_LUZ(M, {
  mapa: () => mapaAtual(), mestre: () => isMestre(), render: () => render(), mudou: () => mudouVisao(),
  tema: d => TEMAS[d.params.tema], dv: id => M.visaoEscuro ? M.visaoEscuro(id) : 0, luzExtra: id => M.luzExtra ? M.luzExtra(id) : null, tokens: () => TOK.lista(),
  revelar: (d, vis) => luzRevelar(d, vis), mostrarAuto: d => TOK.mostrarAuto && TOK.mostrarAuto(d),
  opacasArea: d => TOK.area && TOK.area.opacas ? TOK.area.opacas(d) : [] /* Névoa, Escuridão: encobrem a visão (áreas de magia, Fase 6) */
}) : null;
const TOK = window.MESA_TOKENS ? window.MESA_TOKENS(M, {
  mapa: () => mapaAtual(), mestre: () => isMestre(), seguir: t => seguirToken(t),
  /* uma masmorra salva no andar pedido, sem mexer na aberta (área de magia conferida pelo mestre, mesa-dano.js) */
  masmorra: (id, andar) => { const d = S.cur && S.cur.id===id ? S.cur : S.lista[id] || S.publicas[id]; if (!d) return null; andar = +andar||0;
    if ((d.andar||0)===andar && d.mapa) return d; const A = d.andares && d.andares[andar]; return A ? {...d, andar, mapa:A.mapa, salas:A.salas} : null; }, ocultas: d => celulasOcultas(d), salaVis: (d, i) => salaVisivel(d, i), aberto: d => { const t = TEMAS[d.params && d.params.tema]; return !!(t && t.aberto); }, render: () => render(), ativo: () => M.ativo(),
  img: en => { const x = imgDe(en); return x && (isMestre() || x.jogadores) ? imgSrc(x) : ''; },
  tamanho: en => tokTam(en),
  pv: en => tokPv(en), temFicha: en => !!MON_BY_EN[en],
  /* monstros com ficha, para escolher a criatura de um jogador (familiar, montaria, convocação) */
  monLista: () => S.monLista || (S.monLista = MON.filter(m=>MON_BY_EN[m.en]).map(m=>({pt:m.pt, en:m.en})).sort((a,b)=>a.pt.localeCompare(b.pt, 'pt'))), fichaJog: en => !!MON_BY_EN[en] && fichaJog(en), ico: en => icoDe(en), obstaculos: d => obstaculos(d), luz: LUZ,
  /* mestre movendo os objetos da sala aberta (botão Mover no mapa) */
  objEdit: () => S.tab==='gerar' && S.cur && isMestre() && S.objEdit!=null && S.objEdit===S.sel ? S.objEdit : null,
  objetos: (d, i) => (d.salas[i] && d.salas[i].obj) || [], objCabe: (d, i, k, nx, ny) => objCabe(d, i, k, nx, ny), objMover: (d, i, k, nx, ny) => objMover(d, i, k, nx, ny),
  /* armadilhas no mapa: quadrados escondidos e armados (só o mestre) e o aviso de que um personagem pisou */
  armadilhas: (d, cid) => armOcultas(d, cid), armPisou: (d, t, k) => armPisou(d, t, k), perigos: d => perVistos(d), caiu: (d, t, q) => caiu(d, t, q)
}) : {start(){}, papel(){}, desenhar(){}, ligar(){}, selecao:()=>'', controles:()=>'', botaoEnc:()=>'', acao(){}, mudou(){}, engoliu:()=>false, tocou:()=>false, limparSel:()=>false, alvo:()=>null};
/* criar masmorra com ajuda (mesa-guia-mestre.js): mesmos parâmetros e botões do formulário */
const GUIAZ = window.MESA_GUIA_MASMORRA ? window.MESA_GUIA_MASMORRA({params:() => S.params, temas:() => TEMAS, tamanhos:() => SIZES, itens:() => ITEM_QTD, andaresMax:MAX_ANDARES, difs:DIFS, cur:() => S.cur, armado:() => !!S.genArm, sujo:() => !!S.dirty,
  grupoForm:() => grupoForm(), grupoInfo:() => grupoInfo(), aoAbrir:() => { S.genArm = false; }, aoSair:() => { S.genArm = false; },
  /* as perguntas ficam no gerador; conferir as salas e salvar, na aba Masmorras, junto do mapa */
  render:() => { if (GUIAZ.ativo() && !GUIAZ.comMapa() && !M.gerador()) M.irGerador(); else render(); }}) : null;
const ctx = () => { if (!M.ativo()) return null; const d = mapaAtual(); if (!d || !d.id) return null; const g = d.grupoEm;
  return {mid:d.id, sala: g && (g.andar||0)===(d.andar||0) && d.salas[g.sala] ? palavras(d).S+' '+(g.sala+1) : ''}; };
return {view, depois, start, papel, reset, autores, ctx, av, hb, tok:TOK, tokTam, tamCat, itens:ITENS, monstro,
  /* testes: limpar o desenho guardado do mapa e contar quantas vezes ele foi reaproveitado */
  mapaCache: {limpar(){ MAPA_CACHE = null; }, usos:() => MAPA_USOS},
  fundo: {pronto:d => !!(d && d.mapa && d.mapa.fundo && fundoImg(d.mapa.fundo)), assets:d => fundoAssets(d), trocarAssets(a){ const v = S.assets; S.assets = a; return v; },
    banco(v){ const x = S.dbMode; S.dbMode = v; return x; }, pendentes:() => Object.keys(FUNDO_PEND).length, salvar:() => salvar()},
  /* testes da imagem de referência: carregar um arquivo e ver o que está na memória */
  mtImg: {carregar:f => mtImgCarregar(f), atual:() => MT_IMG ? {w:MT_IMG.w, h:MT_IMG.h, larg:MT_IMG.larg, dx:MT_IMG.dx, dy:MT_IMG.dy, alfa:MT_IMG.alfa, prev:!!MT_IMG.prev, limiar:MT_IMG.limiar, auto:MT_IMG.auto, rot:MT_IMG.rot, fino:MT_IMG.fino, corte:MT_IMG.corte, fundo:!!MT_IMG.fundo} : null,
    cortar:(a, b) => mtImgCortar(S.cur, a, b), amos:() => MT_IMG && MT_IMG.amos ? JSON.parse(JSON.stringify(MT_IMG.amos)) : null, pisoAmos:() => { const P = S.cur && mtImgPiso(S.cur); return P ? {n:P.n, amos:!!P.amos, P:[...P.P], nd:P.nd||0, D:P.D ? [...P.D] : []} : null; }, portas:() => { const R = S.cur && mtImgPortas(S.cur); return R ? {ex:R.ex, ach:R.ach.map(e=>({k:e.k, s:Math.round(e.s*100)/100})), ok:[...R.ok], conf:mtPortasConf(S.cur)} : null; }, pinta:() => mtPinta() ? {chao:[...mtPinta().chao], parede:[...mtPinta().parede]} : null, linhas:() => { const P = S.cur && mtImgPiso(S.cur), L = P && mtImgLinhas(S.cur, P.P); return L ? {n:L.n, pecas:L.pecas, lim:L.lim, med:L.med, trechos:L.trechos.map(t=>[...t.a, ...t.b])} : null; }, vtt:f => vttLer(f), vttAtual:() => S.mt && S.mt.vtt ? {...S.mt.vtt, blob:!!S.mt.vtt.blob} : null, detectar:() => MT_IMG ? mtGradeDetectar() : null, alin:() => S.mt && S.mt.alin ? {...S.mt.alin} : null, pixel:(px, py) => { const I = MT_IMG; return I ? [...I.cv.getContext('2d').getImageData(px, py, 1, 1).data] : null; },
    piso:() => { const x = S.cur && MT_IMG ? mtImgPiso(S.cur) : null; return x ? {n:x.n, t:x.t} : null; }},
  mt: {estado:() => S.mt, cur:() => S.cur, ligacoes:(m, ab) => mtLigacoes(m, ab), sala:(a, b) => mtSala(S.cur, a, b), pintar:(i, j) => { mtPintar(S.cur, i, j, '2'); }, maxSala:k => mtMaxSala(S.cur, k), resumo:d => mtResumo(d), tam:en => tokTam(en), recalc:() => S.rc, recalcPode:() => mtRecalcPode(S.cur), recalcular:k => mtRecalcular(S.cur, k), salva:id => S.lista[id] ? JSON.parse(JSON.stringify(S.lista[id])) : null}, /* montar à mão: só para TESTES/casos */
  /* aba Loja: descrição de um item mágico (pelo nome ou pela chave, ex.: Arma +1) e itens do Homebrew */
  loja: {desc: k => ITEM_DESC[k] || ITEM_DESC[itemKey(k)] || null, hb: () => HB_ITEM},
  /* imagem de um item do Homebrew (para a ficha): src ou '' */
  imgItem: nome => { const n = String(nome||'').trim().toLowerCase(), k = Object.keys(HB_ITEM).find(x=>x.toLowerCase()===n); const x = k && imgDe({item:k}); return x && (isMestre() || x.jogadores) ? imgSrc(x) : ''; },
  /* ids das masmorras salvas (mestre), ou null enquanto a lista não chegou: o QG encerra combates de masmorras excluídas */
  lista: () => S.listaLida ? Object.keys(S.lista) : null,
  /* guia do mestre (mesa-guia-mestre.js) */
  esquecer: () => { S.cur = null; S.sel = null; S.dirty = false; S.tab = "gerar"; } /* testes: como se o QG acabasse de abrir */, guiaAbrir: () => { if (GUIAZ) GUIAZ.abrir(); }, gerador: () => viewGeradorAba(), guiaZ: () => GUIAZ,
  guiaSinais: () => { const L = Object.values(S.lista); return {salvas:L.length, tesouro:L.some(d => (d.andares || [d]).some(A => (A.salas || []).some(s => s && s.tesouro && (s.tesouro.bau || s.verTes))))}; },
  /* limpeza de arquivos (mesa-arquivos.js): imagens dos monstros e masmorras, como texto, e se já chegaram */
  usosArq: () => ({pronto:!S.dbMode || (!!S.imgsLidas && !!S.listaLida), txt:JSON.stringify([S.imgs, S.lista, S.publicas, S.cur || null])}),
  /* combate de treino (mesa-treino.js): sala aberta ao lado do mapa */
  selSala: () => S.sel,
  sessao: () => { const s = sessaoAtual(); return s ? {id:s.id, nome:s.nome} : null; }, entrarSessao, pubLidas: () => !!S.pubLidas,
  /* música por ambiente (mesa-musica.js): tema da masmorra da sessão de hoje e se o grupo está na sala do chefe */
  musica: () => { const s = sessaoAtual(); if (!s) return null; const t = s.params && s.params.tema, g = s.grupoEm, an = g ? g.andar || 0 : 0;
    const salas = !g ? [] : (s.andar || 0) === an ? s.salas : (s.andares && s.andares[an] && s.andares[an].salas) || [];
    return {mid:s.id, tema:TEMAS[t] ? t : 'cripta', chefe:!!(g && salas && salas[g.sala] && salas[g.sala].tipo === 'chefe')}; },
  /* tipo de uma sala ('chefe' = o covil, mesa-lendarias.js) */
  salaTipo: (mid, i, andar) => { const s = i==null ? null : S.cur && S.cur.id===mid ? S.cur : S.lista[mid]; if (!s) return '';
    const L = (s.andar || 0) === (andar || 0) ? s.salas : (s.andares && s.andares[andar || 0] && s.andares[andar || 0].salas) || []; return (L && L[i] && L[i].tipo) || ''; },
  /* ficha do monstro aberta de fora (nome do monstro na fila do combate) */
  /* armadilhas no mapa: avisos "pisou" (aparecem em qualquer aba) e testes */
  perTurno: (mid, cid) => perTurno(mid, cid),
  armAvisos: () => armAvisosHtml() + quedasHtml(), quedas: () => S.quedas || [], armAcao: (a, t) => armAcao(a, t), arm: {lista: d => armLista(d || S.cur).map(A=>({k:A.k, cel:A.cel, nome:A.o.nome, achada:!!A.o.achada, desarmada:!!A.o.desarmada})), avisos: () => S.armAv || [], mov: () => S.armMov || null, pin: () => pinOn(S.cur) ? S.armPin.k : null, copia: () => playerCopy(S.cur)},
  /* Compêndio (mesa-compendio.js): todos os monstros, com o tipo do SRD ou do Homebrew */
  monLista: () => MON.map(m => { const o = SRD[m.en], hb = HB_MON[m.en]; return {pt:m.pt, en:m.en, cr:m.cr, hb:!!(m.hb || hb), tipo:String((o && o.tipo) || (hb && hb.ficha && hb.ficha.tipo) || '')}; }),
  verMon: en => { if (!en || !MON_BY_EN[en]) return false; S.pop = en; S.popEdit = false; S.imgZoom = false; S.imgMsg = ''; render(); const c = document.getElementById('pop-close'); if (c) c.focus(); return true; },
  celMestre, soltar: () => { TOK.limparSel(); S.pteSel = ''; }, /* tela do mestre no celular (mesa-celular.js) */
  fichaDe: id => { S.miniFicha = id; }, /* personagem mostrado ao lado do mapa (e na barra do celular) */
  naSessao: () => { if (M.ativo() && isMestre() && S.tab!=='salvas') abrirDaVez(); /* antes do aviso "Sessão de hoje": ele não aparece com a masmorra já aberta */ const s = sessaoAtual(), d = M.ativo() && mapaAtual(); return !!(s && d && d.id===s.id); }, pop: () => S.pop ? '<div class="mas">'+popView()+'</div>' : ''};
};
