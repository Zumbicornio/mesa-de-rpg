/* Revisão das classes com o livro de 2024 (pedido de 30/12), etapa 1: textos, magias de subclasse e níveis dos contadores. */
const R = {}, ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const ficha = (classe, nivel, subclasse) => ({...JSON.parse(JSON.stringify(S.chars[0])), id:'zz', classe, nivel, subclasse});
const tem = (cl, n, sub, k) => classRes(ficha(cl, n, sub)).some(r => r.k === k && r.total > 0);
ok('1a. Andarilho Nebuloso só no 15', !tem('patrulheiro', 7, 'Andarilho Feérico', 'sub_nebuloso') && !tem('patrulheiro', 14, 'Andarilho Feérico', 'sub_nebuloso') && tem('patrulheiro', 15, 'Andarilho Feérico', 'sub_nebuloso'));
ok('1b. Combatente Clarividente a partir do 6', !tem('bruxo', 5, 'Patrono Grande Antigo', 'sub_clarividente') && tem('bruxo', 6, 'Patrono Grande Antigo', 'sub_clarividente'));
/* magias citadas nas listas: existem no QG, menos as que o livro tem e o SRD não */
const FORA = []; /* desde a etapa 2 (dados-magias-livro.js) todas existem */
const nomes = new Set(SPELL_DB.map(s => ruleKey(s[0]))), circ = {}; SPELL_DB.forEach(s => circ[ruleKey(s[0])] = +s[2]);
const falt = [], errC = []; let listas = 0, total = 0;
Object.entries(SUB_FEATS).forEach(([sub, fs]) => fs.forEach(([l, n, t]) => { const m = /Sempre preparadas: (.+?\))\./.exec(t); if (!m) return; listas++;
  const cheio = /^(Domínio|Círculo|Feitiçaria|Patrono)/.test(sub);
  m[1].split(/;|(?<=\)),/).forEach(g => { const nv = +(/\((\d+)\)/.exec(g) || [])[1]; g.replace(/\(\d+\)/, '').split(',').map(x => x.trim()).filter(Boolean).forEach(x => { total++;
    if (FORA.includes(x)) return; if (!nomes.has(ruleKey(x))) falt.push(sub + ': ' + x);
    else { const c = circ[ruleKey(x)], max = cheio ? Math.ceil(nv / 2) : Math.ceil(nv / 4); if (c > max) errC.push(sub + ': ' + x + ' (' + c + 'º no nv ' + nv + ')'); } }); }); }));
ok('2a. toda magia citada existe no QG com esse nome', listas === 19 && !falt.length, listas + ' listas, ' + total + ' magias' + (falt.length ? ' · ' + falt.join(' / ') : ''));
ok('2b. nenhuma magia de círculo acima do nível', !errC.length, errC.join(' / '));
const txt = (sub, nome) => (SUB_FEATS[sub].find(f => f[1] === nome) || [])[2] || '';
ok('3a. Defesa Multiataque é desvantagem', /desvantagem nos outros ataques/.test(txt('Caçador', 'Táticas Defensivas')) && !/\+4/.test(txt('Caçador', 'Táticas Defensivas')));
ok('3b. Sábio da escola dá 2 magias', ['Abjurador|Abjuração', 'Adivinho|Adivinhação', 'Evocador|Evocação', 'Ilusionista|Ilusão'].every(x => { const [s, e] = x.split('|'); return /2 magias/.test(txt(s, 'Sábio da ' + e)); }));
ok('3c. Bruxaria Mística no 10', SUB_FEATS['Patrono Grande Antigo'].some(f => f[0] === 10 && f[1] === 'Bruxaria Mística'));
ok('3d. 48 subclasses, níveis em ordem e textos preenchidos', Object.keys(SUB_FEATS).length >= 48 && Object.values(SUB_FEATS).every(fs => fs.every((f, i) => f[1] && f[2] && (!i || f[0] >= fs[i - 1][0]))));
ok('3e. nada de "Castigo Divino"', !/Castigo Divino/.test(JSON.stringify(SUB_FEATS)));
return R;
