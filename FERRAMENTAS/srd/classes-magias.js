// Grava no dados-magias.js quais classes têm cada magia (window.MESA_MAGIAS_CLASSES), lendo o texto do SRD 5.2.1.
// Uso (dentro desta pasta, depois do pdftotext que gera raw.txt):
//   node classes-magias.js raw.txt "../../MESA DE RPG/dados-magias.js"
// No SRD cada magia tem, logo abaixo do nome, uma linha "Level 3 Evocation (Sorcerer, Wizard)" ou "Evocation Cantrip (Wizard)".
// Magias da Mesa que não estão no SRD ficam em EXTRA (classes do Livro do Jogador 2024).
const fs = require('fs'), vm = require('vm');
const [raw, alvo] = process.argv.slice(2);
if (!raw || !alvo) { console.error('Uso: node classes-magias.js raw.txt "../../MESA DE RPG/dados-magias.js"'); process.exit(1); }
const CLS = {Barbarian:'barbaro', Bard:'bardo', Cleric:'clerigo', Druid:'druida', Fighter:'guerreiro', Monk:'monge', Paladin:'paladino', Ranger:'patrulheiro', Rogue:'ladino', Sorcerer:'feiticeiro', Warlock:'bruxo', Wizard:'mago'};
const EXTRA = {'Armor of Agathys':'bruxo'};
const L = fs.readFileSync(raw, 'utf8').split(/\r?\n/);
const RE = /^(?:Level (\d) (\w+)|(\w+) Cantrip) \(([^)]*)\)?\s*$/;
const srd = {};
for (let i = 0; i < L.length; i++){
  const m = L[i].match(RE); if (!m) continue;
  let j = i - 1; while (j >= 0 && !L[j].trim()) j--;
  let lista = m[4]; if (!L[i].includes(')')) lista += ' ' + L[i + 1].trim().replace(/\).*/, '');
  srd[L[j].trim()] = lista.split(/,\s*/).map(s => CLS[s.trim()]).filter(Boolean).join(',');
}
let s = fs.readFileSync(alvo, 'utf8');
const ctx = {window:{}}; vm.runInNewContext(s, ctx);
const out = {}, faltam = [];
for (const m of ctx.window.MESA_MAGIAS){ const c = EXTRA[m[1]] || srd[m[1]]; if (c) out[m[1]] = c; else faltam.push(m[1]); }
const nl = s.includes('\r\n') ? '\r\n' : '\n';
const bloco = '/* CLASSES-INICIO: gerado por FERRAMENTAS/srd/classes-magias.js; não editar à mão */' + nl +
  'window.MESA_MAGIAS_CLASSES = {' + nl + Object.entries(out).map(([k, v]) => ' ' + JSON.stringify(k) + ':' + JSON.stringify(v)).join(',' + nl) + nl + '};' + nl + '/* CLASSES-FIM */' + nl;
const a = s.indexOf('/* CLASSES-INICIO'), b = s.indexOf('/* CLASSES-FIM */');
s = a >= 0 && b > a ? s.slice(0, a) + bloco + s.slice(b + '/* CLASSES-FIM */'.length).replace(/^\r?\n/, '') : s + bloco;
fs.writeFileSync(alvo, s);
console.log('magias com classe', Object.keys(out).length, 'de', ctx.window.MESA_MAGIAS.length, faltam.length ? '; sem classe: ' + faltam.join(', ') : '');
