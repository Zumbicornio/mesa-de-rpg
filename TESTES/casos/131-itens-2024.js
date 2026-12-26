/* Itens que só existem no livro do mestre de 2024 (pedido de 26/12): 64 itens, 75 nomes com as variantes, todos marcados para validar antes do
   app (MESA_ITENS_FORA). Efeitos na ficha (Faixas do Lutador, Cota do Efreeti, armas novas), cargas, poções, munição, loja e o peso da
   poção de cura no tesouro. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const P = o => JSON.parse(JSON.stringify(o));
try {
const I = window.MESA_ITENS, F = window.MESA_ITENS_FORA, tem = n => I.find(x => x[0] === n);
const PRESA = ['até 1º círculo', '2º ou 3º círculo', '4º ou 5º círculo', '6º a 8º círculo'], RP = ['incomum', 'rara', 'muitorara', 'lendaria'];

/* 1. listas */
ok('1a. todo item marcado existe na lista, com texto e raridade', F.length === 101 && F.every(n => tem(n) && tem(n)[2].length > 15 && Object.values(MAS.itens).some(L => L.includes(n))), F.length + ' marcados');
ok('1b. raridades do livro', MAS.itens.comum.includes('Dado do Trapaceiro') && MAS.itens.incomum.includes('Espada Vingativa') && MAS.itens.rara.includes('Cubo das Invocações') && MAS.itens.muitorara.includes('Machado do Carrasco') && MAS.itens.lendaria.includes('Cota do Efreeti'));
ok('1c. armadura, arma e cajado com magia: raridade pelo círculo', ['Armadura', 'Arma', 'Cajado'].every(t => PRESA.every((v, k) => MAS.itens[RP[k]].includes(t + ' com Magia (' + v + ')'))));
ok('1d. nenhum texto cita marca ou nome próprio do livro', !I.some(x => /Baba Yaga|Heward|Vecna|Iggwilv|Mordenkainen|Tiamat|Moonblade|Ehlonna|D&D/i.test(x[0] + ' ' + x[2])));

/* 2. efeitos na ficha */
const c0 = S.chars.find(c => !isMasterId(c.ownerId)), id = c0.id, C = () => S.chars.find(c => c.id === id);
const mg = (nome, o) => ({nome, qtd:1, obs:'', magico:{desc:'', bonus:[], usos:0, cat:'m:' + nome, ...(o || {})}});
const des = () => derive(efetiva(C())).ataques.find(a => a.id === '_desarmado');
await store.saveCharacter({...P(C()), inventario:[], armas:(C().armas || []).filter(x => !x.item)}); await w(250);
const a0 = des();
await store.saveCharacter({...P(C()), inventario:[mg('Faixas do Lutador +1'), mg('Faixas do Lutador +3')]}); await w(250);
{ const a = des(); ok('2a. Faixas do Lutador: +3 no ataque e no dano desarmado (vale a maior)', a.atk === a0.atk + 3 && a.mod === a0.mod + 3, a0.atk + '→' + a.atk + ' / ' + a0.mod + '→' + a.mod); }
await store.saveCharacter({...P(C()), armadura:'malha', inventario:[mg('Cota do Efreeti', {sint:true, sintonizado:false})]}); await w(250);
ok('2b. Cota do Efreeti sem sintonia não dá CA', itemEfeitos(C()).ca === 0);
await store.saveCharacter({...P(C()), inventario:[mg('Cota do Efreeti', {sint:true, sintonizado:true})]}); await w(250);
ok('2c. sintonizada, vestindo cota de malha: +3 na CA', itemEfeitos(C()).ca === 3);
await store.saveCharacter({...P(C()), inventario:[]}); await w(250);
await store.saveCharacter(applyChange(P(C()), 'item', {acao:'add', cat:'m:Machado do Carrasco', base:'machadinha', qtd:'1'})); await w(300);
{ const a = derive(efetiva(C())).ataques.find(x => /Machado do Carrasco/.test(x.nome));
  ok('2d. Machado do Carrasco (machadinha): +1 e o botão "contra Humanoide" com 2d6', a && a.bonus === 1 && a.modos.some(m => /Humanoide/.test(m.rot) && m.extra === '2d6'), a && a.nome); }
await store.saveCharacter(applyChange(P(C()), 'item', {acao:'add', cat:'m:Arma com Magia (2º ou 3º círculo)', base:'lanca', qtd:'1'})); await w(300);
{ const a = derive(efetiva(C())).ataques.find(x => /Arma com Magia/.test(x.nome)), it = C().inventario.find(i => /^Arma com Magia/.test(i.nome));
  ok('2e. Arma com Magia entra nos ataques e tem 6 cargas', !!a && it && it.magico.usos === 6, it && it.magico.usos); }

/* 3. cargas, poções e munição */
{ const n = {'Chapéu dos Bichinhos':3, 'Bolsa de Temperos':10, 'Trompa do Alarme Silencioso':4, 'Instrumento da Escrita':3, 'Moeda dos Rivais':1, 'Cajado das Flores':10, 'Cajado do Canto dos Pássaros':10, 'Varinha da Regência':3, 'Varinha da Pirotecnia':7, 'Olho da Bruxa':3, 'Tábua dos Espíritos':3, 'Cajado com Magia (6º a 8º círculo)':6, 'Armadura com Magia (até 1º círculo)':6};
  const mal = Object.keys(n).filter(k => !tem(k) || ITUSO.cargasIni(k, {}) !== n[k]); ok('3a. cargas dos itens novos', !mal.length, mal.join(', ') || Object.keys(n).length + ' itens'); }
ok('3b. poções novas com o botão Beber', ['Poção da Compreensão', 'Poção do Pugilista', 'Poção de Invisibilidade Maior'].every(n => tem(n) && !!ITUSO.pocaoDe({nome:n, qtd:1})));
ok('3c. Munição Derrubadora conta como munição e lembra a descrição', isAmmo({nome:'Munição Derrubadora', qtd:5}) && munServe(MUN_TIPO[0], {nome:'Munição Derrubadora'}) && !!munEf(mg('Munição Derrubadora', {desc:'x'})));

/* 4. tesouro: a poção de cura não some no meio dos comuns novos */
{ let cura = 0, com = 0, novos = 0; const N = new Set(F);
  for (let k = 0; k < 30; k++){ const d = MAS.av.gerar({tema:'cripta', tamanho:'media', andares:1, nivel:2, jogadores:4, ritmo:'padrao', itens:'fartura', semente:'itens-131-' + k, nome:''});
    (d.salas || []).forEach(s => ((s.tesouro || {}).itens || []).forEach(t => { if (!/ · comum$/.test(t)) return; com++; if (/^Poção de Cura · /.test(t)) cura++; if (N.has(t.split(' · ')[0])) novos++; })); }
  ok('4a. nos comuns saem itens novos e a Poção de Cura continua aparecendo', com >= 30 && novos >= 10 && cura >= 3, `${com} comuns, ${novos} do livro do mestre, ${cura} poções de cura`); }
} catch (e){ R['ERRO'] = 'FALHA · ' + (e && e.stack || e); }
return R;
