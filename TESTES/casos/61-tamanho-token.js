/* Tamanho do token dos monstros: fichas do SRD pela linha de tipo; os 29 sem ficha do SRD (ou só com resumo) pela tabela TAM_SEM_FICHA */
const R = {};
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
try {
const T = MAS.tokTam, SRD = window.MESA_SRD || {};
const real = t => { const m = String(t).match(/^\s*(Mi[úu]d|Pequen|M[ée]di|Grand|Enorm|Imens)/i); if (!m) return null;
  const w = m[1].toLowerCase(); return /^grand/.test(w) ? 2 : /^enorm/.test(w) ? 3 : /^imens/.test(w) ? 4 : 1; };
const errados = Object.keys(SRD).filter(en => real(SRD[en].tipo) !== T(en));
ok('1. fichas do SRD: token igual ao tamanho da ficha', Object.keys(SRD).length > 300 && !errados.length, Object.keys(SRD).length + ' fichas' + (errados.length ? ' · ' + errados.slice(0, 5).join(', ') : ''));
const G = ['Umber Hulk', 'Gas Spore Fungus', 'Carrion Crawler', 'Myconid Sovereign', 'Pentadrone', 'Yeti', 'Displacer Beast', 'Hook Horror', 'Water Weird',
  'Bone Naga', 'Young Remorhaz', 'Beholder Zombie', 'Barlgura', 'Red Slaad', 'Sahuagin Baron', 'Chasme', 'Blue Slaad', 'Yuan-ti Abomination', 'Green Slaad',
  'Nycaloth', 'Dao', 'Marid', 'Beholder', 'Death Tyrant'], E = ['Cyclops Sentry', 'Fomorian', 'Abominable Yeti', 'Goristro', 'Empyrean'];
ok('2. sem ficha do SRD, Grandes: 2×2', G.every(en => T(en) === 2), G.filter(en => T(en) !== 2).join(', '));
ok('3. sem ficha do SRD, Enormes: 3×3', E.every(en => T(en) === 3), E.filter(en => T(en) !== 3).join(', '));
ok('4. sem ficha do SRD, Médios ou menores: 1 quadrado', ['Banshee', 'Mind Flayer', 'Pixie', 'Death Knight', 'Demilich'].every(en => T(en) === 1));
ok('5. tabela não vale para monstro com ficha do SRD', T('Goblin Warrior') === 1 && T('Ogre') === 2 && T('Adult Red Dragon') === 3);
} catch (e) { R['erro'] = 'FALHA · ' + e.message; }
return R;
