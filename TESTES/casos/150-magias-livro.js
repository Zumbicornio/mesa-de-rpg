/* Nomes do livro de 2024 na busca do Compêndio (pedido de 30/12): as 120 magias com outro nome são achadas em primeiro lugar pelos dois
   nomes, "Metamorfose" mostra as duas com aviso, e os nomes do livro não entram nas fichas. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const digitar = async txt => { const i = $('#comp-q'); i.value = txt; i.dispatchEvent(new Event('input', {bubbles:true})); await w(60); };
const itens = () => [...document.querySelectorAll('#comp-res .comp-it')].map(x => x.textContent);
try {
const LV = window.MESA_MAGIAS_LIVRO, pt = new Map(SPELL_DB.map(s => [s[1], s[0]])), L = Object.entries(LV);
ok('1a. 120 nomes, todos de magias do QG', L.length === 120 && L.every(([en]) => pt.has(en)), L.filter(([en]) => !pt.has(en)).join('; '));
ok('1b. nenhum nome do livro repetido', new Set(L.map(x => ruleKey(x[1]) + (x[1].split(':')[1] || ''))).size === 120);
COMP.abrir('', 'tudo'); await w(150);
const ruins = L.filter(([en, n]) => n !== 'Metamorfose' && (COMP.buscar(n, 'magia')[0] || {}).nome !== pt.get(en));
ok('2a. cada nome do livro traz a magia certa em primeiro (filtro Magias)', !ruins.length, ruins.map(x => x[1] + ' → ' + (COMP.buscar(x[1], 'magia')[0] || {}).nome).join('; '));
const some = L.filter(([en, n]) => !COMP.buscar(n).slice(0, 5).some(e => e.cat === 'magia' && e.nome === pt.get(en)));
ok('2b. em "Tudo", fica entre as 5 primeiras', !some.length, some.map(x => x[1]).join('; '));
const qg = SPELL_DB.filter(s => (COMP.buscar(s[0], 'magia')[0] || {}).nome !== s[0]);
ok('2c. as 340 continuam em primeiro pelo nome do QG', !qg.length, qg.map(s => s[0] + ' → ' + (COMP.buscar(s[0], 'magia')[0] || {}).nome).join('; '));
await digitar('danacao');
ok('3a. "danacao" sem acento mostra a Bruxaria com o nome do livro', /Bruxaria/.test(itens()[0]) && /No livro de 2024: Danação/.test(itens()[0]), itens()[0]);
$('#comp-res .comp-it').click(); await w(120);
ok('3b. a magia aberta também mostra', $('#comp-t').textContent === 'Bruxaria' && /No livro de 2024: Danação\./.test($('#comp .comp-livro').textContent) && !/Cuidado/.test($('#comp .comp-livro').textContent));
COMP.ver('m:Bola de Fogo'); await w(80);
ok('3c. magia com o mesmo nome não mostra nada', $('#comp-t').textContent === 'Bola de Fogo' && !$('#comp .comp-livro'));
const m = COMP.buscar('metamorfose', 'magia').slice(0, 2).map(e => e.nome);
ok('4a. "metamorfose" traz as duas no topo', m[0] === 'Metamorfose' && m[1] === 'Mudar de Forma', m.join(', '));
COMP.ver('m:Metamorfose'); await w(80);
ok('4b. aviso na do 4º círculo', /Polimorfia/.test($('#comp .comp-livro').textContent) && /Cuidado.*Mudar de Forma/.test($('#comp .comp-livro').textContent), $('#comp .comp-livro').textContent);
$('#comp .comp-livro .rl').click(); await w(80);
ok('4c. o link abre a outra, que também avisa', $('#comp-t').textContent === 'Mudar de Forma' && /livro de 2024: Metamorfose\. Cuidado/.test($('#comp .comp-livro').textContent), $('#comp .comp-livro').textContent);
ok('5. as fichas não mudam: "Danação" não vira outro nome da Bruxaria', !SPELLS[ruleKey('Danação')] && !SPELL_NAMES.includes('Danação') && SPELLS[ruleKey('Metamorfose')].en === 'Polymorph');
COMP.fechar();
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
