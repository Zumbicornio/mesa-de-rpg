/* Importar ficha pronta (pedido de 23/12): PDF exportado pelo D&D Beyond (campos de formulário, lidos sem pdf.js) e ficha exportada
   pelo QG (bloco dados-da-ficha). O PDF aqui é montado no próprio teste (campos com os nomes do D&D Beyond, um fluxo de objetos
   comprimido, texto em UTF-16 e escapes), sem dados de ninguém. Mestre cria direto; jogador envia e o mestre aprova. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const ver = async v => { const b = document.querySelector(`[data-act="ver-como"][data-v="${v}"]`); if (b) b.click(); await w(400); };
/* ---- PDF de teste ---- */
const esc = t => String(t).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
const u16 = t => '<FEFF' + [...t].map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('') + '>';
const campo = (n, v) => `<< /FT /Tx /T (${esc(n)}) /V ${v.startsWith('<') ? v : '(' + esc(v) + ')'} /Rect [0 0 1 1] >>`;
const feat = '=== FIGHTER FEATURES === \n\n* Fighting Style • PHB-2024 91 \n\n* Fighter Subclass • PHB-2024 92 \n\n   | Champion \n\n* Improved Critical • PHB-2024 97 \n\n=== ELF SPECIES TRAITS === \n\n* Elven Lineage • PHB-2024 194 \n\n   | Wood Elf Lineage •  \nYour Speed increases.\n\n=== FEATS === \n\n* Alert • PHB-2024 200 \n\n* Great Weapon Master • PHB-2024 204 \n\n* Ability Score Improvement • PHB-2024 202 \n';
async function montarPdf(over){
  const F = Object.assign({'CharacterName':'Copy of Brenna (teste)', 'CLASS  LEVEL':'Fighter 5', 'RACE':'Elf', 'BACKGROUND':'Soldier', 'ALIGNMENT':'Chaotic Good',
    'STR':'17', 'DEX':'14', 'CON':'15', 'INT':'8', 'WIS':'12', 'CHA':'10', 'Athletics':'+6', 'AthleticsProf':'P', 'Perception':'+7', 'PerceptionProf':'E', 'Stealth ':'+2', 'StealthProf':'',
    'MaxHP':'49', 'AC':'18', 'Eq Name0':'Chain Mail', 'Eq Qty0':'1', 'Eq Name1':'Shield', 'Eq Qty1':'1', 'Eq Name2':'Longsword, +1', 'Eq Qty2':'1', 'Eq Name3':'Rope (50 feet)', 'Eq Qty3':'1',
    'GP':'25', 'SP':'3', 'FeaturesTraits1':u16(feat), 'Flaws':'Não confia em magos', 'Backstory':u16('Cresceu na fronteira — sempre de guarda.')}, over || {});
  const comprimidos = {'spellName0':'Druidcraft', 'spellSource0':'Wood Elf Lineage', 'spellName1':'Fireball [R]', 'spellSource1':'Magic Item', 'spellName2':'Made Up Spell', 'spellSource2':'Fighter'};
  let pdf = '%PDF-1.7\n%âãÏÓ\n', n = 1;
  for (const [k, v] of Object.entries(F)) pdf += `${n++} 0 obj\n${campo(k, v)}\nendobj\n`;
  /* fluxo de objetos comprimido com os campos das magias */
  const objs = Object.entries(comprimidos).map(([k, v]) => campo(k, v));
  let cab = '', corpo = '', ofs = 0; objs.forEach((o, i) => { cab += (100 + i) + ' ' + ofs + ' '; corpo += o + '\n'; ofs += o.length + 1; });
  const cru = cab + corpo, first = cab.length;
  const cs = new Blob([new TextEncoder().encode(cru)]).stream().pipeThrough(new CompressionStream('deflate'));
  const z = new Uint8Array(await new Response(cs).arrayBuffer()); let zs = ''; z.forEach(b => zs += String.fromCharCode(b));
  pdf += `${n++} 0 obj\n<< /Type /ObjStm /N ${objs.length} /First ${first} /Filter /FlateDecode /Length ${z.length} >>\nstream\n${zs}\nendstream\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n`;
  const u8 = new Uint8Array(pdf.length); for (let i = 0; i < pdf.length; i++) u8[i] = pdf.charCodeAt(i) & 255;
  return u8;
}
try {
await ver('mestre');
/* 1. leitor de campos */
const u8 = await montarPdf();
const F = await IMP.camposPdf(u8.buffer);
ok('1a. lê os campos soltos (com escapes e espaço no nome)', F['CharacterName'] === 'Copy of Brenna (teste)' && F['CLASS LEVEL'] === 'Fighter 5' && F['Stealth'] === '+2', F['CLASS LEVEL']);
ok('1b. lê texto em UTF-16 (acentos e travessão)', F['Backstory'] === 'Cresceu na fronteira — sempre de guarda.', F['Backstory']);
ok('1c. lê os campos dentro do fluxo de objetos comprimido', F['spellName1'] === 'Fireball [R]' && F['spellSource0'] === 'Wood Elf Lineage', F['spellName1']);
let erroTxt = ''; try { await IMP.camposPdf(new TextEncoder().encode('não é pdf').buffer); } catch (e){ erroTxt = e.message; }
ok('1d. arquivo que não é PDF: mensagem clara', /não é um PDF/.test(erroTxt), erroTxt);

/* 2. tradução do D&D Beyond */
const r = IMP.deDdb(F, 'teste.pdf'), c = IMP.limpar(r.c), d = derive(c);
ok('2a. nome sem o "Copy of", classe, nível e subclasse', c.nome === 'Brenna (teste)' && c.classe === 'guerreiro' && c.nivel === 5 && c.subclasse === 'Campeão', [c.nome, c.classe, c.nivel, c.subclasse].join(' | '));
ok('2b. espécie e linhagem pelo texto das características', c.especie === 'elfo' && c.linhagem === 'silvestre', c.linhagem);
ok('2c. antecedente e atributos do PDF', c.antecedente === 'soldado' && c.atributos.FOR === 17 && c.atributos.INT === 8 && c.atributos.SAB === 12);
ok('2d. perícias pelas marcas P/E; especialização entra na ficha', c.pericias.includes('atletismo') && c.pericias.includes('percepcao') && !c.pericias.includes('furtividade') && c.especializacoes.join() === 'percepcao' && !r.avisos.some(a => /ainda não marca especialização/.test(a)), c.pericias.join(','));
ok('2e. talentos: o do antecedente + os da lista FEATS, sem a Melhoria de Atributo', c.talentos.includes(BACKGROUNDS.soldado.talento) && c.talentos.includes('Alerta') && c.talentos.some(t => FEATS[ruleKey(t)] && FEATS[ruleKey(t)].en === 'Great Weapon Master') && !c.talentos.some(t => /ability|melhoria/i.test(t)), c.talentos.join(', '));
ok('2f. PV máximo igual ao do PDF', d.max === 49, d.max);
ok('2g. armadura e escudo que dão a CA do PDF, sem bônus inventado', c.armadura === 'malha' && c.escudo === true && d.ac === 18 && c.caBonus === 0, c.armadura + ' ' + d.ac);
ok('2h. arma mágica com o bônus; o resto vai ao inventário', c.armas.some(a => a.base === 'espada_longa' && a.bonus === 1) && c.inventario.some(i => /Rope/.test(i.nome)));
ok('2i. magias: a da linhagem fica de fora (o QG já dá), a de item entra como extra, a desconhecida vira aviso',
  !c.magias.some(m => /Arte Druídica/.test(m.nome)) && c.magias.some(m => /Bola de Fogo/.test(m.nome) && m.extra) && r.avisos.some(a => /Made Up Spell/.test(a)), c.magias.map(m => m.nome).join(','));
ok('2j. moedas, alinhamento e anotações (defeitos, história)', c.moedas.po === 25 && c.moedas.pp === 3 && c.alinhamento === 'Caótico e Bom' && /Não confia em magos/.test(c.notas) && /fronteira/.test(c.notas));
const r2 = IMP.deDdb({...F, 'CLASS LEVEL':'Fighter 3 / Wizard 2'}, 'x.pdf');
ok('2k. multiclasse: fica a classe maior com a soma dos níveis, com aviso', r2.c.classe === 'guerreiro' && r2.c.nivel === 5 && r2.avisos.some(a => /multiclasse/i.test(a)));
const semMarca = {...F}; Object.keys(semMarca).filter(k => /Prof$/.test(k)).forEach(k => delete semMarca[k]); semMarca['Acrobatics'] = '+5';
const r3 = IMP.deDdb(semMarca, 'x.pdf');
ok('2l. ficha sem as marcas: perícia pelo bônus (bônus − modificador ≥ proficiência)', r3.c.pericias.includes('acrobacia') && r3.c.pericias.includes('atletismo') && !r3.c.pericias.includes('furtividade'), r3.c.pericias.join(','));

/* 3. arquivo do próprio QG */
const orig = S.chars.find(x => x.nome === 'Lyra (teste)');
const q = IMP.deQg(sheetHtml(orig)), cq = IMP.limpar(q.c);
ok('3a. a ficha exportada volta igual (classe, nível, atributos, perícias, magias, armas)', cq.classe === orig.classe && cq.nivel === orig.nivel && JSON.stringify(cq.atributos) === JSON.stringify(orig.atributos)
  && cq.pericias.join() === orig.pericias.join() && cq.armas.length === orig.armas.length && cq.magias.length === orig.magias.length && cq.id !== orig.id && cq.log.length === 0, q.fonte);
let e3 = ''; try { IMP.deQg('<html><body>nada</body></html>'); } catch (e){ e3 = e.message; }
ok('3b. HTML sem os dados: mensagem clara', /não tem os dados/.test(e3), e3);
const lixo = IMP.limpar({nome:'X', classe:'mago', especie:'dragao', nivel:50, atributos:{FOR:99, DES:-5}, pericias:['arcanismo', 'voar'], __proto__x:1, armas:[{base:'nada', dado:'2d6+9'}], pvBase:1e9});
ok('3c. limpar(): valores fora do lugar são corrigidos', lixo.especie === 'humano' && lixo.nivel === 20 && lixo.atributos.FOR === 30 && lixo.atributos.DES === 1 && lixo.pericias.join() === 'arcanismo' && lixo.armas.length === 0 && lixo.pvBase === 999);

/* 4. mestre: pela tela de criação */
entrarAba('fichas'); S.tab = 'criar'; novoRascunho(); render(true); await w(250);
const bImp = $('[data-act="imp-abrir"]');
ok('4a. a pergunta "Como você quer criar" tem "Importar uma ficha pronta"', !!bImp && /Importar uma ficha pronta/.test(bImp.textContent));
bImp.click(); await w(200);
ok('4b. tela de importar com o botão de escolher o arquivo', !!$('#imp-arq') && /D&D Beyond/.test($('.imp').textContent));
await IMP.ler(new File([u8], 'brenna.pdf', {type:'application/pdf'})); await w(250);
ok('4c. prévia: nome editável, resumo e o que conferir', $('#imp-nome') && $('#imp-nome').value === 'Brenna (teste)' && /PV máximo/.test($('.imp').textContent) && /igual ao PDF/.test($('.imp').textContent) && /Para conferir/.test($('.imp').textContent));
const antes = S.chars.length;
$('#imp-nome').value = 'Brenna Importada'; $('#imp-nome').dispatchEvent(new Event('input', {bubbles:true}));
$('[data-act="imp-criar"]').click(); await w(500);
const nova = S.chars.find(x => x.nome === 'Brenna Importada');
ok('4d. "Criar personagem": a ficha nasce com o nome editado e abre', S.chars.length === antes + 1 && nova && S.charId === nova.id && S.tab === 'ficha', nova && nova.nivel);
ok('4e. histórico da ficha diz de onde veio', nova && nova.log.length === 1 && /importada \(D&D Beyond/i.test(nova.log[0].txt || nova.log[0].text || JSON.stringify(nova.log[0])));

/* 5. jogador: envia ao mestre, que aprova */
await ver('jogador'); entrarAba('minha'); S.tab = 'criar'; render(true); await w(250);
IMP.acao('imp-abrir'); await w(150);
await IMP.ler(new File([await montarPdf({'CharacterName':'Copy of Dorn (teste)'})], 'dorn.pdf', {type:'application/pdf'})); await w(250);
ok('5a. jogador vê "Enviar ao mestre" e não escolhe o dono', /Enviar ao mestre/.test($('[data-act="imp-criar"]').textContent) && !$('#imp-dono'));
$('[data-act="imp-criar"]').click(); await w(500);
const pedidos = Object.entries((S.reqDocs['demo-jogador'] || {}).items || {}).filter(([, x]) => x.type === 'importar' && x.status === 'pendente');
ok('5b. vira um pedido "importar" pendente', pedidos.length === 1 && pedidos[0][1].charNome === 'Dorn (teste)');
await ver('mestre'); entrarAba('fichas'); S.tab = 'aprovacoes'; render(true); await w(300);
const card = [...document.querySelectorAll('.req')].find(x => /Dorn \(teste\)/.test(x.textContent));
ok('5c. o mestre vê o resumo da ficha importada na aprovação', card && /Importar ficha/.test(card.textContent) && /PV máximo/.test(card.textContent) && /Guerreiro/.test(card.textContent));
await approve('demo-jogador', pedidos[0][0]); await w(500);
const dorn = S.chars.find(x => x.nome === 'Dorn (teste)');
ok('5d. aprovado: a ficha é do jogador, com os números do PDF', dorn && dorn.ownerId === 'demo-jogador' && dorn.nivel === 5 && derive(dorn).max === 49);
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
