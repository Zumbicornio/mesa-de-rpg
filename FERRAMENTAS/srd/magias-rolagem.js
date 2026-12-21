// Gera "MESA DE RPG/dados-magias-rolagem.js" (window.MESA_SPELL_ROLL: nome em inglês -> como a magia rola) lendo o texto
// das magias do dados-magias.js. Fase 3 da spec magias-rolagens-spec.md.
// Uso: node magias-rolagem.js "../../MESA DE RPG/dados-magias.js" "../../MESA DE RPG/dados-magias-rolagem.js"
// O que o leitor não entende fica marcado com revisar:'motivo' no relatório; as correções à mão ficam em AJUSTES (abaixo),
// assim rodar de novo não perde nada.
//
// Formato de cada entrada:
//   modo: 'atk' (jogada de ataque com magia) | 'res' (teste de resistência) | 'auto' (acerta sempre) | 'cura' | 'extra' (dano extra nos ataques, rola quando acertar)
//   dano / cura: fórmula base ("8d6", "1d4+1"); somaMod: soma o modificador de conjuração
//   tipo: tipo do dano ('escolha' quando o conjurador escolhe); ab: atributo do teste; metade: sucesso no teste sofre metade
//   sobe: dados somados por círculo acima do base ("1d6"); sobeN: projéteis/raios a mais por círculo
//   n: quantos projéteis/raios/alvos com rolagem própria (padrão 1); truque: dano escala nos níveis 5, 11 e 17;
//   raios: o truque ganha raios (não dados) nos níveis 5, 11 e 17; conc: a magia pede concentração; dur: a duração em texto
const fs = require('fs');
const [origem, saida] = process.argv.slice(2);
if (!origem || !saida){ console.error('Uso: node magias-rolagem.js "../../MESA DE RPG/dados-magias.js" "../../MESA DE RPG/dados-magias-rolagem.js"'); process.exit(1); }
global.window = {}; require(require('path').resolve(origem));
const L = window.MESA_MAGIAS;

const AB = {'força':'FOR', 'destreza':'DES', 'constituição':'CON', 'inteligência':'INT', 'sabedoria':'SAB', 'carisma':'CAR'};
const TIPOS = ['ácido', 'contundente', 'cortante', 'elétrico', 'energia', 'fogo', 'frio', 'necrótico', 'perfurante', 'psíquico', 'radiante', 'trovejante', 'venenoso'];
const tipoDe = w => { w = String(w || '').toLowerCase(); if (w === 'veneno') return 'venenoso'; if (w.startsWith('energ') || w === 'força') return 'energia'; if (w.startsWith('concuss')) return 'contundente'; return TIPOS.find(t => w.startsWith(t)) || ''; };
const NUM = {um:1, uma:1, dois:2, duas:2, 'três':3, quatro:4, cinco:5, seis:6, sete:7, oito:8, nove:9, dez:10};
const F = '(\\d+d\\d+(?:\\s*\\+\\s*\\d+(?!d))?)';

// correções à mão (conferidas no texto); valem por cima do que o leitor achou. null = a magia não rola nada ao conjurar.
const AJUSTES = {
  'Chromatic Orb':   {tipo:'escolha'},
  'Chaos Bolt':      {tipo:'escolha'},
  'Spiritual Weapon':{modo:'atk', dano:'1d8', somaMod:true, tipo:'energia', sobe:'1d8'},
  'Hex':             {modo:'extra', dano:'1d6', tipo:'necrótico'},
  "Hunter's Mark":   {modo:'extra', dano:'1d6', tipo:'energia'},
  'Sorcerous Burst': {modo:'atk', dano:'1d8', tipo:'escolha', truque:true},
  'Guidance':{modo:'nada'}, 'Resistance':{modo:'nada'}, 'Bless':{modo:'nada'}, 'Bane':{modo:'nada'}, 'Ray of Enfeeblement':{modo:'nada'},
  'Alter Self':{modo:'nada'}, 'Enlarge/Reduce':{modo:'nada'}, 'Spike Growth':{modo:'nada'}, 'Meld into Stone':{modo:'nada'}, 'Confusion':{modo:'nada'},
  'Dimension Door':{modo:'nada'}, 'Fire Shield':{modo:'nada'}, 'Forbiddance':{modo:'nada'}, "Heroes' Feast":{modo:'nada'}, 'Teleport':{modo:'nada'},
  'Control Weather':{modo:'nada'}, 'Time Stop':{modo:'nada'}, 'Reincarnate':{modo:'nada'}, 'Summon Dragon':{modo:'nada'},
  'False Life':      {modo:'temp', cura:'2d4+4', sobeFixo:5},
  'Mass Healing Word':{modo:'cura', cura:'2d4', somaMod:true, sobe:'1d4', alvos:6},
  'Mass Cure Wounds':{modo:'cura', cura:'5d8', somaMod:true, sobe:'1d8', alvos:6},
  'Glyph of Warding':{modo:'res', ab:'DES', metade:true, dano:'5d8', tipo:'escolha', sobe:'1d8'},
  'Wind Wall':       {modo:'res', ab:'FOR', metade:true, dano:'4d8', tipo:'contundente'},
  'Black Tentacles': {modo:'res', ab:'FOR', metade:false, dano:'3d6', tipo:'contundente'},
  'Ice Storm':       {modo:'res', ab:'DES', metade:true, dano:'2d10+4d6', tipo:'frio', obs:'2d10 de concussão e 4d6 de frio', sobe:'1d10'},
  'Conjure Elemental':{modo:'res', ab:'DES', metade:false, dano:'8d8', tipo:'escolha'},
  'Power Word Kill': {modo:'auto', dano:'12d12', tipo:'psíquico', obs:'só se a criatura tiver mais de 100 PV; com 100 ou menos, ela morre'},
  'Prayer of Healing':{modo:'cura', cura:'2d8', sobe:'1d8', alvos:5},
  'Heal':            {modo:'cura', cura:'70', sobeFixo:10},
  'Heat Metal':      {modo:'auto', dano:'2d8', tipo:'fogo', sobe:'1d8'},
  'Web':             {modo:'nada'},
  'Ice Knife':       {modo:'atk', dano:'1d10', tipo:'perfurante', obs:'acertando ou não, explode: o alvo e quem estiver a até 1,5 m fazem teste de Destreza ou sofrem 2d6 de frio (+1d6 por círculo acima do 1º)'},
  'Searing Smite':   {modo:'extra', dano:'1d6', tipo:'fogo', sobe:'1d6'},
  'Bestow Curse':    {modo:'nada'},
  'Symbol':          {modo:'nada'},
  'Prismatic Spray': {modo:'nada'},
  'Contact Other Plane':{modo:'nada'}, 'Dream':{modo:'nada'}, 'Geas':{modo:'nada'}, 'Storm of Vengeance':{modo:'nada'},
  'Eldritch Blast':  {modo:'atk', dano:'1d10', tipo:'energia', raios:true, truque:false},
};

function ler(s){
  const [nome, en, circ, , , , , dur, txt] = s;
  const [corpo, ...resto] = String(txt).split(/\n(?=Círculos maiores|Truque melhora)/);
  const maior = resto.join('\n'), t = corpo.replace(/\s+/g, ' ');
  if (!/\d+d\d+/.test(t)) return null;
  const o = {};
  const atk = /ataques? (?:corpo a corpo |à distância )?com magia/i.test(t);
  const res = /teste de resistência de (Força|Destreza|Constituição|Inteligência|Sabedoria|Carisma)/i.exec(t);
  const auto = /acerta(?:m)? automaticamente|sem jogada de ataque/i.test(t);
  const cura = new RegExp('recupera(?:m)?(?: pontos de vida| PV)?(?: iguais a)? ' + F + '( \\+ (?:o )?seu modificador de conjuração)?', 'i').exec(t);
  const extra = /dano [a-zà-ú]+ extra|\+\d+d\d+ de dano|dano extra/i.test(t) && !atk && !res;
  if (cura && !atk && !res){ o.modo = 'cura'; o.cura = cura[1].replace(/\s+/g, ''); if (cura[2]) o.somaMod = true; }
  else if (atk) o.modo = 'atk'; else if (res) o.modo = 'res'; else if (auto) o.modo = 'auto'; else if (extra) o.modo = 'extra';
  if (res && o.modo === 'res'){ o.ab = AB[res[1].toLowerCase()]; o.metade = /sucesso,? (?:sofre )?metade|se passar, sofre metade|metade (?:do dano|desse dano)|ou metade/i.test(t); }
  if (o.modo && o.modo !== 'cura'){
    const d = new RegExp(F + '( \\+ seu modificador de conjuração)? de dano (?:de |do )?([a-zà-úç]+)', 'i').exec(t)
      || new RegExp('dano (?:de |do )?([a-zà-úç]+) igual a ' + F + '( \\+ seu modificador de conjuração)?', 'i').exec(t);
    if (d){ if (/^\d/.test(d[1])){ o.dano = d[1].replace(/\s+/g, ''); if (d[2]) o.somaMod = true; o.tipo = /tipo escolhido/i.test(t.slice(d.index, d.index + 60)) ? 'escolha' : tipoDe(d[3]); }
      else { o.dano = d[2].replace(/\s+/g, ''); if (d[3]) o.somaMod = true; o.tipo = tipoDe(d[1]); } }
    if (!o.dano) o.revisar = 'não achei o dano';
    else if (!o.tipo) o.revisar = 'tipo de dano';
  }
  const proj = /(?:cria|dispara|lança) ([a-zà-úç]+) (dardos|raios)/i.exec(t); if (proj && NUM[proj[1].toLowerCase()] > 1) o.n = NUM[proj[1].toLowerCase()];
  const s1 = /Círculos maiores: \+(\d+d\d+) por círculo/i.exec(maior); if (s1) (o.modo === 'cura' ? o : o).sobe = s1[1];
  const s2 = /Círculos maiores: \+(\d+) (?:dardo|raio)s? por círculo/i.exec(maior); if (s2) o.sobeN = +s2[1];
  if (circ === 0 && /Truque melhora: o dano vira/i.test(maior)) o.truque = true;
  if (circ === 0 && /Truque melhora:.*raios/i.test(maior)) o.raios = true;
  if (!o.modo) o.revisar = 'não sei como rola';
  if (/concentração/i.test(dur)) o.conc = true;
  o.dur = dur;
  return o;
}

// ---------- área de efeito (spec DOCUMENTOS/areas-magia-mapa.md, Fase 1) ----------
// forma = {f:'esfera'|'cilindro'|'cubo'|'cone'|'linha'|'emanacao', t:metros (raio, lado, comprimento ou distância),
//          l:largura da linha, pessoal:true (sai do conjurador), alc:alcance em metros, sobe:metros a mais por círculo}
// Lida do alcance "Pessoal (cone de 4,5 m)" ou da 1ª menção de área no texto (fora luz, ilusão e objetos que "cabem num cubo").
const FORMA_AJ = {
  // não são área de efeito sobre criaturas (objeto, ilusão, utilidade) ou a área é de outra criatura
  'Disintegrate':null, 'Summon Dragon':null, 'Elementalism':null, 'Purify Food and Drink':null, 'Create or Destroy Water':null,
  'Teleportation Circle':null, 'Speak with Plants':null, 'Druidcraft':null, 'Plant Growth':null,
  'Wall of Fire':{f:'linha', t:18, l:1.5},          // muralha reta (o anel de 6 m fica com o mestre)
  'Meteor Swarm':{f:'esfera', t:12},                  // quatro esferas: o mapa põe uma por vez
  'Fire Storm':{f:'cubo', t:3},                       // até dez cubos de 3 m: o mapa põe um por vez
  'Blade Barrier':{f:'linha', t:30, l:1.5}, 'Wall of Thorns':{f:'linha', t:18, l:1.5}, 'Wind Wall':{f:'linha', t:15, l:1.5},
  'Tsunami':{f:'linha', t:90, l:15},                  // muralhas retas (o anel fica com o mestre)
  'Wall of Force':null, 'Prismatic Wall':null,
  'Flaming Sphere':{f:'emanacao', t:1.5},             // a até 1,5 m da esfera (que ocupa um quadrado)
  'Call Lightning':{f:'esfera', t:1.5},               // a até 1,5 m do ponto onde o raio cai
  'Weird':{f:'esfera', t:9},                          // o filtro de ilusão tirava esta
  'Ice Knife':{f:'esfera', t:1.5, alvo:true},         // explode em volta do alvo, acertando ou não
};
const N = s => +String(s).replace(',', '.');
const FORMA_RE = /\b(esferas?|cilindro|cubo|quadrado|cone|linha|emanação|círculo|anel|aura|barreira|área|nuvem)\b([^.\d]{0,30}?)\b(?:de |a até )?(\d+(?:,\d+)?) ?m\b( de (?:raio|diâmetro))?/gi;
const FORMA_F = {esfera:'esfera', esferas:'esfera', 'círculo':'cilindro', anel:'cilindro', nuvem:'esfera', cilindro:'cilindro', cubo:'cubo', quadrado:'cubo',
  cone:'cone', linha:'linha', 'emanação':'emanacao', aura:'emanacao', barreira:'emanacao', 'área':'emanacao'};
function alcance(a){ const m = /^(\d+(?:,\d+)?) ?(m|km)\b/.exec(a || ''); return m ? N(m[1]) * (m[2] === 'km' ? 1000 : 1) : null; }
function lerForma(s){
  const [, , , , , alc, , , txt] = s, corpo = String(txt).split(/\n(?=Círculos maiores|Truque melhora)/)[0].replace(/\s+/g, ' ');
  const maior = String(txt).slice(corpo.length);
  let o = null;
  const p = /^Pessoal \((cone|cubo|linha|emanação) de (\d+(?:,\d+)?) ?m\)/i.exec(alc || '');
  if (p) o = {f:FORMA_F[p[1].toLowerCase()], t:N(p[2]), pessoal:true};
  else for (const frase of corpo.split(/(?<=\.) /)){
    if (/luz plena|penumbra|caiba|cabe num|de até um cubo|até um cubo|tamanho (?:Grande|Médio)|ilus/i.test(frase)) continue;
    FORMA_RE.lastIndex = 0; let m;
    while ((m = FORMA_RE.exec(frase))){
      const w = m[1].toLowerCase(), meio = m[2];
      if (/^(área|nuvem|aura|barreira|círculo|anel)$/.test(w) && !m[4] && w !== 'aura' && w !== 'barreira') continue; // "área de 3 m" só com raio
      if (/altura|comprimento|espessura/.test(meio)) continue;
      const t = N(m[3]) / (m[4] && /diâmetro/.test(m[4]) ? 2 : 1);
      if ((w === 'esfera' || w === 'esferas' || w === 'cilindro' || w === 'círculo' || w === 'anel' || w === 'nuvem') && !m[4]) continue; // raio obrigatório
      o = {f:FORMA_F[w], t}; break;
    }
    if (o) break;
  }
  if (!o) return null;
  if (/^Pessoal/i.test(alc || '')) o.pessoal = true;
  if (o.f === 'linha'){ const w = /linha de [\d,]+ ?m (?:de comprimento )?(?:por|e) (\d+(?:,\d+)?) ?m/i.exec(corpo); o.l = w ? N(w[1]) : 1.5; }
  if (!o.pessoal){ const a = alcance(alc); if (a) o.alc = a; }
  const sb = /o raio aumenta (\d+(?:,\d+)?) ?m por círculo/i.exec(maior); if (sb) o.sobe = N(sb[1]);
  return o;
}

const out = {}, rel = [];
for (const s of L){
  const en = s[1]; let o = ler(s);
  if (Object.prototype.hasOwnProperty.call(AJUSTES, en)){ const a = AJUSTES[en]; o = a === null ? null : {...(o || {dur:s[7]}), ...a}; if (o) delete o.revisar; }
  let fo = Object.prototype.hasOwnProperty.call(FORMA_AJ, en) ? FORMA_AJ[en] : lerForma(s);
  if (fo && FORMA_AJ[en]){ const a = alcance(s[5]); if (a && !fo.pessoal && !fo.alc) fo = {...fo, alc:a}; }
  if (!o){ if (/concentração/i.test(s[7])) o = {modo:'nada', conc:true, dur:s[7]}; else if (fo) o = {modo:'nada', dur:s[7]}; else continue; }
  if (fo) o.forma = fo;
  out[en] = o; if (o.revisar) rel.push(en + ' (' + s[0] + '): ' + o.revisar);
}
const js = '/* Mesa de RPG — como cada magia rola (Fase 3 da spec magias-rolagens-spec.md). GERADO por FERRAMENTAS/srd/magias-rolagem.js\n'
  + '   a partir do texto do dados-magias.js: não editar à mão (as correções ficam em AJUSTES na ferramenta). Chave = nome em inglês. */\n'
  + 'window.MESA_SPELL_ROLL = ' + JSON.stringify(out, null, 0).replace(/},"/g, '},\n"') + ';\n';
fs.writeFileSync(saida, js);
const n = Object.keys(out).length, porModo = {};
Object.values(out).forEach(o => { porModo[o.modo || '?'] = (porModo[o.modo || '?'] || 0) + 1; });
console.log(n + ' magias gravadas', JSON.stringify(porModo));
console.log(rel.length + ' para revisar:\n' + rel.join('\n'));
