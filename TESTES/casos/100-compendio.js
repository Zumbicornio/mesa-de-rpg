/* Compêndio (pedido de 23/12): busca única de regras, condições, magias, itens, personagem e monstros (só o mestre).
   Abre pelo 🔍 do topo em qualquer aba; detalhe dentro da janela com links e voltar; monstro abre a ficha das masmorras por cima. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const ver = async v => { const b = document.querySelector(`[data-act="ver-como"][data-v="${v}"]`); if (b) b.click(); await w(400); };
const digitar = async txt => { const i = $('#comp-q'); i.value = txt; i.dispatchEvent(new Event('input', {bubbles:true})); await w(60); };
const prim = (q, cat) => (COMP.buscar(q, cat)[0] || {});
try {
await ver('mestre'); entrarAba('fichas'); render(true); await w(300);
const b = $('[data-act="comp-abrir"]');
ok('1a. botão 🔍 Compêndio no topo', !!b && /Compêndio/.test(b.textContent));
b.click(); await w(200);
ok('1b. abre por cima, com o campo de busca em foco', !$('#comp').hidden && document.activeElement && document.activeElement.id === 'comp-q');
ok('1c. sem nada digitado: condições à mão', $('#comp .comp-conds') && $('#comp .comp-conds').children.length >= 15);
ok('1d. índice grande (regras, magias, itens, personagem, monstros)', COMP.indice() > 1500, COMP.indice());

/* 2. busca */
ok('2a. "agarrado" → a condição', prim('agarrado').id === 'c:agarrado', JSON.stringify(prim('agarrado')));
ok('2b. "bola de fogo" e "fireball" → a magia', prim('bola de fogo').cat === 'magia' && /Bola de Fogo/i.test(prim('bola de fogo').nome) && prim('fireball').nome === prim('bola de fogo').nome, prim('fireball').nome);
ok('2c. "descanso curto" → a regra', prim('descanso curto').nome === 'Descanso curto');
ok('2d. "espada longa" → a arma', prim('espada longa').id === 'w:espada_longa');
ok('2e. "furia" sem acento acha a Fúria do Bárbaro', COMP.buscar('furia').some(e => e.nome === 'Fúria' && /Bárbaro/.test(e.tipo)));
ok('2f. mestre acha monstro ("goblin")', COMP.buscar('goblin').some(e => e.cat === 'mon'));
ok('2g. busca por palavra do texto ("vantagem" acha a Esquiva)', COMP.buscar('vantagem destreza').some(e => e.nome === 'Esquivar'));
ok('2h. filtro por tipo (Itens) e item mágico com sintonização', COMP.buscar('anel', 'item').length > 0 && COMP.buscar('anel', 'item').every(e => e.cat === 'item'));
ok('2i. espécie, antecedente, talento e perícia', prim('tiefling').id === 'e:tiefling' && prim('sabio').id === 'b:sabio' && COMP.buscar('alerta').some(e => e.id.startsWith('t:')) && prim('furtividade').id === 'pe:furtividade', [prim('tiefling').id, prim('sabio').id, COMP.buscar('alerta').slice(0,3).map(e=>e.id).join(','), prim('furtividade').id].join(' | '));

/* 3. digitar não troca o campo (foco e cursor ficam) */
const inp = $('#comp-q');
await digitar('agarr');
ok('3a. digitando, a lista muda e o campo é o mesmo', $('#comp-q') === inp && $('#comp-res .comp-it') && /Agarrado/.test($('#comp-res .comp-it').textContent));
inp.focus(); render(true); await w(200);
ok('3b. a tela redesenhada no meio da digitação não perde o texto nem o foco', $('#comp-q').value === 'agarr' && document.activeElement && document.activeElement.id === 'comp-q');

/* 4. detalhe, links e voltar */
$('#comp-res .comp-it').click(); await w(150);
ok('4a. detalhe da condição dentro da janela', $('#comp-t') && $('#comp-t').textContent === 'Agarrado' && /Deslocamento 0/.test($('#comp .comp-corpo').textContent));
COMP.ver('c:paralisado'); await w(100);
const inc = [...document.querySelectorAll('#comp .comp-corpo [data-act="comp-ver"]')].find(x => /Incapacitado/.test(x.textContent));
ok('4b. "Traz junto" leva à outra condição', !!inc);
inc.click(); await w(100);
ok('4c. abre Incapacitado e o voltar volta a Paralisado', $('#comp-t').textContent === 'Incapacitado' && ($('#comp [data-act="comp-voltar"]').click(), $('#comp-t').textContent === 'Paralisado'));
COMP.ver('m:' + prim('bola de fogo').nome); await w(100);
ok('4d. magia com os dados para rolar e a lista das classes', $('#comp .comp-corpo .pop-grid') && $('#comp .comp-corpo [data-act="dado-rolar"]') && /Lista de:/.test($('#comp .comp-corpo').textContent));
COMP.ver('k:barbaro'); await w(100);
ok('4e. classe com dado de vida, características por nível e subclasses', /d12/.test($('#comp .comp-corpo').textContent) && /Nível 1:/.test($('#comp .comp-corpo').textContent) && /Caminho do Berserker/.test($('#comp .comp-corpo').textContent));
COMP.ver('w:espada_longa'); await w(100);
ok('4f. arma com dano, propriedades e maestria (links)', /1d8/.test($('#comp .comp-corpo').textContent) && $('#comp .comp-corpo [data-id^="p:"]') && $('#comp .comp-corpo [data-id^="ms:"]'));

/* 5. monstro: abre a ficha das masmorras por cima, em qualquer aba */
const mon = COMP.buscar('goblin').find(e => e.cat === 'mon');
COMP.ver(mon.id); await w(300);
ok('5a. ficha do monstro por cima do Compêndio (aba Fichas)', $('#comp .mpop-bg') && /Goblin/i.test($('#comp .mpop').textContent) && !$('#comp').hidden);
$('#comp .mpop [data-act="pop-close"]').click(); await w(300);
ok('5b. fechar a ficha volta ao Compêndio', !$('#comp .mpop-bg') && !$('#comp').hidden);

/* 6. Escape: volta do detalhe e fecha */
COMP.ver('c:cego'); await w(80);
document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); await w(80);
ok('6a. Escape no detalhe volta à lista', !$('#comp-t') && $('#comp-q'));
document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); await w(80);
ok('6b. Escape na lista fecha', $('#comp').hidden);
document.dispatchEvent(new KeyboardEvent('keydown', {key:'k', ctrlKey:true, bubbles:true})); await w(150);
ok('6c. Ctrl+K abre de novo', !$('#comp').hidden);
COMP.fechar();

/* 7. em outras abas (masmorras): os botões continuam valendo */
entrarAba('masmorras'); render(true); await w(400);
$('[data-act="comp-abrir"]').click(); await w(150);
await digitar('caido');
const it = $('#comp-res .comp-it'); it && it.click(); await w(150);
ok('7a. na aba Masmorras o Compêndio abre e o detalhe funciona', $('#comp-t') && $('#comp-t').textContent === 'Caído');
COMP.fechar();

/* 8. jogador: sem monstros */
await ver('jogador'); await w(200);
$('[data-act="comp-abrir"]').click(); await w(150);
ok('8a. jogador não acha monstros nem vê o filtro Monstros', !COMP.buscar('goblin').some(e => e.cat === 'mon') && !$('#comp [data-cat="mon"]'));
ok('8b. jogador acha magias e regras', prim('bola de fogo').cat === 'magia' && prim('agarrado').cat === 'cond');
COMP.fechar(); await ver('mestre');

/* 9. magias no Compêndio no lugar da aba Magias (23/12): filtros, "Só magias de", ordem por círculo e "Adicionar à ficha" */
ok('9a. não existe mais a aba Magias (mestre e jogador)', !abas().some(x => x[0] === 'magias'));
await ver('jogador'); await w(150);
ok('9b. jogador também sem a aba Magias', !abas().some(x => x[0] === 'magias'));
await ver('mestre');
COMP.abrir(''); await w(150); document.querySelector('#comp [data-cat="magia"]').click(); await w(150);
ok('9c. na categoria Magias aparecem os filtros', document.querySelector('#comp [data-compf="cls"]') && document.querySelector('#comp [data-compf="circ"]') && document.querySelector('#comp [data-compf="esc"]') && document.querySelector('#comp [data-compf="conc"]'));
const it0 = document.querySelector('#comp-res .comp-it');
ok('9d. sem busca, a lista começa pelos truques', it0 && /Truque/.test(it0.textContent), it0 && it0.textContent.slice(0, 60));
const mudar = async (k, v) => { const el = document.querySelector('#comp [data-compf="' + k + '"]'); if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new Event('change', {bubbles:true})); await w(120); };
await mudar('cls', 'mago'); await mudar('circ', '3');
const r9 = COMP.buscar('', 'magia');
ok('9e. filtro classe + círculo: só magias de Mago do 3º círculo', r9.length > 5 && r9.every(e => /3º círculo/.test(e.tipo)) && r9.some(e => /Bola de Fogo/.test(e.nome)) && !r9.some(e => /Cura|Curar/.test(e.nome)), r9.length);
await mudar('conc', true);
ok('9f. só concentração', COMP.buscar('', 'magia').length > 0 && COMP.buscar('', 'magia').length < r9.length);
document.querySelector('#comp [data-act="comp-limpar"]').click(); await w(120);
ok('9g. limpar filtros', COMP.buscar('', 'magia').length > 300);
COMP.ver('m:' + prim('bola de fogo').nome); await w(120);
const bAdd = document.querySelector('#comp [data-act="comp-add"]');
ok('9h. magia aberta tem "Adicionar à ficha de" e a escolha da ficha', bAdd && /Adicionar à ficha de/.test(bAdd.textContent) && document.querySelector('#comp [data-compf="ficha"]'));
const fsel = document.querySelector('#comp [data-compf="ficha"]'); const lyra = S.chars.find(c => /Lyra/.test(c.nome)); fsel.value = lyra.id; fsel.dispatchEvent(new Event('change', {bubbles:true})); await w(120);
ok('9i. magia fora da lista da classe avisa que não conta no limite', /não é da lista de Druida/.test(document.querySelector('#comp .comp-add').textContent));
document.querySelector('#comp [data-act="comp-add"]').click(); await w(400);
const form = document.querySelector('form[data-form="acao"]');
ok('9j. abre o pedido "Aprender magia" da ficha já preenchido', $('#comp').hidden && form && form.elements.nome && /Bola de Fogo/.test(form.elements.nome.value) && S.charId === lyra.id);
/* 10. atalho Magias do Início: a aba saiu, o botão abre o Compêndio já em Magias */
{ const fx = document.querySelector('#comp [data-act="comp-fechar"]'); if (fx) fx.click(); await w(150); }
entrarAba('inicio'); render(true); await w(300);
{ const b = document.querySelector('[data-act="comp-magias"]'); if (b) b.click(); await w(400);
  ok('10. Início › Magias abre o Compêndio filtrado em Magias', b && !$('#comp').hidden && /Magias/.test((document.querySelector('#comp [data-act="comp-cat"].pri') || {}).textContent || ''), b ? (document.querySelector('#comp [data-act="comp-cat"].pri') || {}).textContent : 'sem botão'); }
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
