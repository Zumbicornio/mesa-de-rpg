/* Página "Créditos e licenças": SRD 5.2.1, ícones, fontes e pdf.js (incluído em 20/12, levantamento para o registro no INPI). */
const R = {}, ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
try {
const t = creditosHtml(), txt = t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
ok('1. SRD 5.2.1 com a CC BY 4.0', /SRD 5\.2\.1/.test(txt) && /CC BY 4\.0/.test(txt));
ok('2. ícones (CC BY 3.0) e fontes (OFL)', /CC BY 3\.0/.test(txt) && /Open Font License/.test(txt));
ok('3. pdf.js da Mozilla, Apache 2.0, com link da licença', /pdf\.js/.test(txt) && /Mozilla/.test(txt) && /Apache License 2\.0/.test(txt) && t.includes('https://www.apache.org/licenses/LICENSE-2.0'), txt.slice(txt.indexOf('Leitura de PDFs'), txt.indexOf('Leitura de PDFs') + 160));
ok('4. a versão citada é a que o Homebrew carrega', /3\.11\.174/.test(txt));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 400) : String(e)); }
return R;
