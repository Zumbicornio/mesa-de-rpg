/* Itens mágicos acrescentados em 26/12 (dados-itens.js, pedido do usuário): os que faltavam do livro de regras livre 5.2.1, com texto próprio,
   e os do livro do mestre de 2014 marcados para validar antes do app (MESA_ITENS_FORA). Entram na lista de itens da ficha, no tesouro das
   masmorras e na loja pela raridade; o artefato fica só na lista. Efeitos na ficha (CA, atributo fixo, ataque de magia), cargas e poções. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const P = o => JSON.parse(JSON.stringify(o));
try {
const I = window.MESA_ITENS, F = window.MESA_ITENS_FORA, RAR = ['comum', 'incomum', 'rara', 'muitorara', 'lendaria'];
const tem = n => I.find(x => x[0] === n);

/* 1. a lista */
ok('1a. a lista do QG passou de 91 para mais de 330 itens, sem nomes repetidos', I.length >= 330 && new Set(I.map(x => normItem(x[0]))).size === I.length, I.length + ' itens');
ok('1b. os que faltavam do livro de regras livre, com texto próprio', ['Braçadeiras de Defesa', 'Pedra Ioun (Proteção)', 'Estatueta Maravilhosa (Corvo de Prata)', 'Varinha do Mago de Guerra +2', 'Clava Trovejante', 'Arco de Energia', 'Cinto de Força de Gigante das Nuvens', 'Poção de Força de Gigante de Fogo', 'Trompa de Valhalla (Ferro)'].every(n => tem(n) && tem(n)[2].length > 20));
ok('1c. pela raridade, entram no sorteio das masmorras e da loja', MAS.itens.rara.includes('Braçadeiras de Defesa') && MAS.itens.lendaria.includes('Pedra Ioun (Regeneração)') && MAS.itens.incomum.includes('Estatueta Maravilhosa (Corvo de Prata)') && MAS.itens.muitorara.includes('Varinha do Mago de Guerra +3') && MAS.itens.comum.includes('Conta de Nutrição'));
ok('1d. o artefato fica só na lista (fora do tesouro e da loja)', (MAS.itens.artefato || []).includes('Orbe do Dragão') && !RAR.some(r => MAS.itens[r].includes('Orbe do Dragão')));
ok('1e. os de fora do livro de regras livre ficam marcados para validar', F.length === 26 && ['Espada Tocada pela Lua', 'Bastão do Guardião do Pacto +2', 'Instrumento dos Bardos (Lira)', 'Pomada Restauradora'].every(n => F.includes(n)) && MAS.itens.rara.includes('Bastão de Tentáculos'), F.length + ' marcados');
ok('1f. nenhum texto cita o nome de livro nem da marca', !I.some(x => /D&D|Dungeons|Dungeon Master|Player'?s Handbook|Xanathar|Vecna|Orcus|Keoghtom|Heward|Nolzur|Quaal|Daern|Bilarro|Kwalish/i.test(x[0] + ' ' + x[2])));

/* 2. lista de itens da ficha */
{ const G = itemCatalogo(), art = G.find(x => x.nome === 'Artefatos'), raros = G.find(x => x.nome === 'Itens mágicos raros'), br = raros && raros.itens.find(i => i.nome === 'Braçadeiras de Defesa');
  ok('2a. a lista de itens tem os novos com descrição e sintonia, e o grupo Artefatos', !!art && art.itens.some(i => i.nome === 'Orbe do Dragão') && br && /\+2 na CA/.test(br.desc) && br.sint === true, br && br.desc);
  const p = {cat:'m:Matadora de Gigantes', base:'machado_grande', qtd:'1'}; resolveCat(p);
  ok('2b. arma mágica nova pede qual é a arma, como a Espada Matadora de Dragões', p.nome === 'Matadora de Gigantes' && p.base === 'machado_grande', JSON.stringify(p)); }

/* 3. efeitos na ficha */
const c0 = S.chars.find(c => !isMasterId(c.ownerId)), id = c0.id, C = () => S.chars.find(c => c.id === id);
const mg = (nome, o) => ({nome, qtd:1, obs:'', magico:{desc:'', bonus:[], usos:0, cat:'m:' + nome, sint:true, sintonizado:true, ...(o || {})}});
await store.saveCharacter({...P(C()), armadura:'nenhuma', escudo:false, inventario:[mg('Braçadeiras de Defesa'), mg('Tiara do Intelecto'), mg('Varinha do Mago de Guerra +2')]}); await w(300);
{ const ef = itemEfeitos(C()); ok('3a. Braçadeiras sem armadura e sem escudo: +2 na CA; Tiara: Inteligência 19; Varinha: +2 no ataque de magia', ef.ca === 2 && ef.fixa.INT === 19 && ef.atkMag === 2, JSON.stringify({ca:ef.ca, int:ef.fixa.INT, atk:ef.atkMag})); }
await store.saveCharacter({...P(C()), escudo:true}); await w(250);
ok('3b. com escudo, as Braçadeiras não dão CA', itemEfeitos(C()).ca === 0, itemEfeitos(C()).ca);
await store.saveCharacter({...P(C()), escudo:false, armadura:'malha', inventario:[mg('Cota Élfica', {sint:false, sintonizado:false})]}); await w(250);
ok('3c. Cota Élfica vestindo cota de malha: +1 na CA', itemEfeitos(C()).ca === 1, itemEfeitos(C()).ca);
await store.saveCharacter({...P(C()), armadura:'couro'}); await w(250);
ok('3d. com outra armadura, nada', itemEfeitos(C()).ca === 0);
await store.saveCharacter({...P(C()), armadura:'couro', inventario:[mg('Armadura Demoníaca')]}); await w(250);
ok('3e. Armadura Demoníaca: +1 vestindo qualquer armadura', itemEfeitos(C()).ca === 1);
await store.saveCharacter({...P(C()), inventario:[], armas:(C().armas || []).filter(x => !x.item)}); await w(250);
{ const n = applyChange(P(C()), 'item', {acao:'add', cat:'m:Matadora de Gigantes', base:'machado_grande', qtd:'1'}); await store.saveCharacter(n); await w(300); }
{ const a = derive(efetiva(C())).ataques.find(x => /Matadora de Gigantes/.test(x.nome));
  ok('3f. a arma nova entra nos ataques, com +1 e o botão "contra Gigante"', a && a.atk >= 1 && (a.modos || []).some(m => /Gigante/.test(m.rot || '')), a && JSON.stringify({nome:a.nome, atk:a.atk, modos:(a.modos || []).map(m => m.rot)})); }

/* 4. cargas e poções */
ok('4a. varinhas e cajados novos têm cargas', ITUSO.cargasIni('Varinha da Paralisia', {}) === 7 && ITUSO.cargasIni('Cajado do Fogo', {}) === 10 && ITUSO.cargasIni('Anel do Carneiro', {}) === 3);
ok('4b. poções e óleos novos têm o botão Beber', ['Poção da Invulnerabilidade', 'Óleo da Etereidade', 'Poção de Força de Gigante do Gelo', 'Elixir da Saúde'].every(n => !!ITUSO.pocaoDe({nome:n, qtd:1})));

/* 5. tesouro das masmorras novas */
{ const novos = new Set(Object.values(window.MESA_ITENS_RAR).flat()), achados = [], semDesc = [];
  for (let k = 0; k < 6; k++){ const d = MAS.av.gerar({tema:'cripta', tamanho:'media', andares:1, nivel:[3, 8, 13, 18, 6, 15][k], jogadores:4, ritmo:'padrao', itens:'fartura', semente:'itens-129-' + k, nome:''});
    (d.salas || []).forEach(s => ((s.tesouro || {}).itens || []).forEach(t => { const n = String(t).split(' · ')[0].trim(); if (novos.has(n)) achados.push(n);
      if (/ · (comum|incomum|raro|muito raro|lendário)$/.test(t) && !I.some(x => x[0] === n) && !/ \+[123]$/.test(n) && !/^Pergaminho/.test(n) && !Object.keys(HB_ITEMF).includes(n)) semDesc.push(n); })); }
  ok('5a. masmorras novas sorteiam itens novos', achados.length >= 3, achados.length + ': ' + [...new Set(achados)].slice(0, 8).join(', '));
  ok('5b. todo item mágico sorteado tem descrição no QG', !semDesc.length, semDesc.join(', ') || 'todos'); }
} catch (e){ R['ERRO'] = 'FALHA · ' + (e && e.stack || e); }
return R;
