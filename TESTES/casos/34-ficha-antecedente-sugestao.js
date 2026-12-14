/* Ficha guiada, etapa Antecedente: ⭐ nos antecedentes que aumentam o atributo principal da classe, para as 12 classes;
   contagem no "Mais opções da mesa"; aviso quando o escolhido não aumenta o atributo principal. (Relato de 2026-12-13: Bruxo sem sugestão de Carisma.) */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const G = window.MESA_GUIA_DADOS;

await verComo('Jogador');
novoRascunho(); S.aba = 'minha'; S.tab = 'criar'; render(true); await w(150);
const m = $q('.guia-modal [data-m="guiado"]'); if (m){ m.click(); await w(150); }

const estrelas = () => $$('form.guia [data-guia="antecedente"]').filter(b => b.querySelector('b').textContent.startsWith('⭐')).map(b => b.dataset.k);
const erradas = [], semSrd = [];
for (const k of Object.keys(G.CLASSES)){
  if (!CLASSES[k]) continue;
  S.draft.classe = k; S.draft.antecedente = 'soldado'; S.draft.guia.passo = GUIA.PASSOS.findIndex(p => p.k === 'origem'); render(true); await w(60);
  const p = G.CLASSES[k].atr[0];
  const esperado = Object.keys(BACKGROUNDS).filter(b => BACKGROUNDS[b] && !BACKGROUNDS[b].custom && (BACKGROUNDS[b].abs || []).includes(p)).sort();
  const vistas = estrelas().sort();
  if (vistas.join() !== esperado.join()) erradas.push(k + ' (' + p + '): viu ' + vistas.join('/') + ', esperava ' + esperado.join('/'));
  if (!vistas.some(b => (G.ANTECEDENTES[b] || {}).srd)) semSrd.push(k);
}
ok('1a. nas 12 classes, ⭐ exatamente nos antecedentes que aumentam o atributo principal', !erradas.length, erradas.join('; ') || Object.keys(G.CLASSES).length + ' classes');
ok('1b. toda classe tem ao menos um antecedente do SRD com ⭐', !semSrd.length, semSrd.join(', '));

/* o caso relatado: Bruxo */
S.draft.classe = 'bruxo'; S.draft.antecedente = 'soldado'; render(true); await w(60);
const txt = $q('form.guia').textContent;
ok('2a. Bruxo: Acólito tem ⭐ e o texto explica que é Carisma', estrelas().includes('acolito') && /⭐ aumentam Carisma, o atributo principal de Bruxo/.test(txt));
ok('2b. Bruxo: "Mais opções da mesa" diz quantos combinam', /Mais opções da mesa \(\d+\) · ⭐ 6 combinam com Bruxo/.test(txt), (txt.match(/Mais opções da mesa[^\n]*?Bruxo/) || [''])[0]);

$q('[data-guia="antecedente"][data-k="soldado"]').click(); await w(150);
ok('3a. escolher um antecedente sem Carisma mostra o aviso', /não aumenta Carisma, o atributo principal de Bruxo/.test($q('form.guia').textContent));
$q('[data-guia="antecedente"][data-k="acolito"]').click(); await w(150);
ok('3b. com o Acólito o aviso some', !/não aumenta Carisma/.test($q('form.guia').textContent));
$q('[data-guia="sug-aumentos"]').click(); await w(150);
ok('3c. "Usar a sugestão" põe +2 em Carisma no Acólito', S.draft.b2 === 'CAR', 'b2 ' + S.draft.b2 + ', b1 ' + S.draft.b1);

await verComo('Mestre');
return R;
