/* Confere as regras do banco da Mesa (sem navegador e sem banco).
   Uso (dentro desta pasta):  node regras.js               -> confere regras-banco.json contra o código
                              node regras.js vivo.json     -> também compara com as regras publicadas
   vivo.json = o bloco de capabilities do artifact da Mesa (o Claude tira com read_declaration e salva num arquivo
   temporário fora do projeto). O resultado é 0 quando tudo passa e 1 quando algo falha.

   O que confere:
   1. toda coleção usada no código (mesa.html e módulos .js) tem regra, e toda regra é usada;
   2. cada regra de coleção tem read e write; ninguém grava com 'view'; 'interact' só nas regras {self};
      toda regra {self} tem a regra da coleção;
   3. coleções secretas (lista 'segredos') só podem ser lidas por admin ou owner (uma regra {self} só abre o próprio doc da pessoa); config só o dono grava;
   4. o backup (mesa-backup.js) cobre exatamente as coleções com regra (menos as da lista foraDoBackup);
   5. com vivo.json: as regras publicadas são iguais às do arquivo (sem faltar, sobrar ou mudar nível). */
'use strict';
const fs = require('fs'), path = require('path');
const MESA = path.join(__dirname, '..', 'MESA DE RPG');
const esperado = JSON.parse(fs.readFileSync(path.join(__dirname, 'regras-banco.json'), 'utf8'));
const regras = esperado.capabilities.db.rules;
const segredos = Object.keys(esperado.segredos).filter(k => k !== 'LEIA');
const NIVEL = {view:1, interact:2, admin:3, owner:4, self:5};

let falhas = 0, total = 0;
const ok = (nome, v, obs) => { total++; if (!v) falhas++; console.log('  ' + (v ? '✔' : '✘') + ' ' + nome + (obs ? ': ' + obs : '')); };

/* coleções usadas no código: collection('x'), doc('x/...'), e o caminho de estado/requests montado com + */
const arquivos = fs.readdirSync(MESA).filter(f => /^(mesa.*\.(html|js)|mapa-mundo\.js)$/.test(f));
const usadas = new Set();
for (const f of arquivos){
  const s = fs.readFileSync(path.join(MESA, f), 'utf8');
  for (const m of s.matchAll(/\.collection\(\s*['"`]([A-Za-z]+)['"`]/g)) usadas.add(m[1]);
  for (const m of s.matchAll(/\.doc\(\s*['"`]([A-Za-z]+)\//g)) usadas.add(m[1]);
  for (const m of s.matchAll(/\b(?:const|let)\s+p\s*=\s*['"`]([A-Za-z]+)\/['"`]/g)) usadas.add(m[1]);
}
const prefixos = regras.filter(r => !r.path.includes('/')).map(r => r.path);
const selfs = regras.filter(r => r.path.endsWith('/{self}'));

console.log('\n== 1. código x regras');
const semRegra = [...usadas].filter(c => !prefixos.includes(c));
ok('toda coleção usada tem regra', !semRegra.length, semRegra.length ? 'sem regra: ' + semRegra.join(', ') : usadas.size + ' coleções');
const semUso = prefixos.filter(c => !usadas.has(c));
ok('toda regra é usada no código', !semUso.length, semUso.length ? 'regra sem uso: ' + semUso.join(', ') : '');

console.log('\n== 2. forma das regras');
const repetidas = regras.map(r => r.path).filter((p, i, a) => a.indexOf(p) !== i);
ok('nenhum caminho repetido', !repetidas.length, repetidas.join(', '));
const incompletas = regras.filter(r => !r.path.includes('/') && !(r.read && r.write)).map(r => r.path);
ok('regra de coleção tem read e write', !incompletas.length, incompletas.join(', '));
const niveisRuins = regras.filter(r => (r.read && !NIVEL[r.read]) || (r.write && !NIVEL[r.write])).map(r => r.path);
ok('níveis conhecidos', !niveisRuins.length, niveisRuins.join(', '));
const gravaView = regras.filter(r => r.write === 'view').map(r => r.path);
ok('ninguém grava com view', !gravaView.length, gravaView.join(', '));
const interactFora = regras.filter(r => r.write === 'interact' && !r.path.endsWith('/{self}')).map(r => r.path);
ok("write 'interact' só em regras {self}", !interactFora.length, interactFora.join(', '));
const selfSemPai = selfs.filter(r => !prefixos.includes(r.path.split('/')[0])).map(r => r.path);
ok('toda regra {self} tem a regra da coleção', !selfSemPai.length, selfSemPai.join(', '));

console.log('\n== 3. segredos');
for (const c of segredos){
  const r = regras.find(x => x.path === c);
  ok(c + ' só mestres leem', r && NIVEL[r.read] >= NIVEL.admin, r ? 'read ' + r.read : 'sem regra');
}
const cfg = regras.find(r => r.path === 'config');
ok('config: só o dono grava (mestres, voz, aprovação)', cfg && cfg.write === 'owner');
/* via rápida (mesa-via.js): a room chega a todos com o QG aberto, então só podem ir por ela coleções que todos leem */
const via = fs.readFileSync(path.join(MESA, 'mesa-via.js'), 'utf8');
const viaPub = [...(((/const PUB = new Set\(\[([\s\S]*?)\]\)/.exec(via)) || [])[1] || '').matchAll(/'([A-Za-z]+)'/g)].map(m => m[1]);
const viaRuim = viaPub.filter(c => { const r = regras.find(x => x.path === c); return !r || r.read !== 'view' || segredos.includes(c); });
const viaFalta = regras.filter(r => !r.path.includes('/') && r.read === 'view' && !viaPub.includes(r.path)).map(r => r.path);
ok('via rápida: só coleções que todos leem', viaPub.length && !viaRuim.length, viaRuim.length ? 'não podem: ' + viaRuim.join(', ') : viaPub.length + ' coleções');
ok('via rápida: cobre todas as coleções que todos leem', !viaFalta.length, viaFalta.length ? 'fora: ' + viaFalta.join(', ') : '');

console.log('\n== 4. backup');
const bk = fs.readFileSync(path.join(MESA, 'mesa-backup.js'), 'utf8');
const bloco = (/const COLECOES = \[([\s\S]*?)\n\];/.exec(bk) || [])[1] || '';
const noBackup = [...bloco.matchAll(/\['([A-Za-z]+)',/g)].map(m => m[1]);
const foraBk = Object.keys(esperado.foraDoBackup || {}).filter(k => k !== 'LEIA');
const faltaBk = prefixos.filter(c => !noBackup.includes(c) && !foraBk.includes(c)), sobraBk = noBackup.filter(c => !prefixos.includes(c));
ok('o backup cobre todas as coleções com regra', !faltaBk.length && !sobraBk.length,
  (faltaBk.length ? 'fora do backup: ' + faltaBk.join(', ') + ' ' : '') + (sobraBk.length ? 'no backup sem regra: ' + sobraBk.join(', ') : noBackup.length + ' coleções'));

const vivoArq = process.argv[2];
if (vivoArq){
  console.log('\n== 5. publicadas x arquivo');
  let vivo = JSON.parse(fs.readFileSync(vivoArq, 'utf8'));
  if (vivo.capabilities) vivo = vivo.capabilities;
  const chave = r => r.path, txt = r => JSON.stringify({read:r.read || null, write:r.write || null});
  const vr = (vivo.db && vivo.db.rules) || [];
  const mapaE = new Map(regras.map(r => [chave(r), txt(r)])), mapaV = new Map(vr.map(r => [chave(r), txt(r)]));
  const faltam = [...mapaE.keys()].filter(k => !mapaV.has(k)), sobram = [...mapaV.keys()].filter(k => !mapaE.has(k));
  const mudaram = [...mapaE.keys()].filter(k => mapaV.has(k) && mapaV.get(k) !== mapaE.get(k)).map(k => k + ' publicada ' + mapaV.get(k) + ', esperada ' + mapaE.get(k));
  ok('nenhuma regra faltando no ar', !faltam.length, faltam.join(', ') || vr.length + ' regras');
  ok('nenhuma regra a mais no ar', !sobram.length, sobram.join(', '));
  ok('nenhum nível diferente', !mudaram.length, mudaram.join('; '));
  const outras = o => JSON.stringify(Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'db').sort()));
  ok('demais capabilities iguais (assets, downloads, room, sample, user)', outras(vivo) === outras(esperado.capabilities), outras(vivo) === outras(esperado.capabilities) ? '' : 'publicadas ' + outras(vivo));
} else console.log('\n(sem vivo.json: as regras publicadas não foram comparadas)');

console.log('\n' + (falhas ? falhas + ' de ' + total + ' conferências falharam.' : 'Todas as ' + total + ' conferências passaram.'));
process.exit(falhas ? 1 : 0);
