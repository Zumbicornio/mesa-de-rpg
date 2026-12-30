/* Áreas de magia no mapa, Fase 1 (spec DOCUMENTOS/areas-magia-mapa.md): forma e tamanho de cada magia, das ações dos monstros
   e dos itens com resistência; a forma vai junto na rolagem (r.area.forma) e aparece no Efeito em área do mestre. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $q = s => document.querySelector(s);
const mudar = (sel, v, ev = 'input') => { const el = $q(sel); if (!el) return false; if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new Event(ev, {bubbles:true})); return true; };
const clicar = async (sel, ms = 300) => { const b = $q(sel); if (b) b.click(); await w(ms); return !!b; };
const J = o => JSON.stringify(o);
try {
const A = window.MESA_AREAS, SR = window.MESA_SPELL_ROLL || {};
ok('0. módulo mesa-areas.js carregado', !!A && typeof A.deTexto === 'function');

/* 1. magias */
const f = en => SR[en] && SR[en].forma;
ok('1a. Bola de Fogo: esfera de 6 m, alcance 45 m', J(f('Fireball')) === J({f:'esfera', t:6, alc:45}), J(f('Fireball')));
ok('1b. Mãos Flamejantes: cone de 4,5 m que sai do conjurador', J(f('Burning Hands')) === J({f:'cone', t:4.5, pessoal:true}), J(f('Burning Hands')));
ok('1c. Relâmpago: linha de 30 m por 1,5 m', f('Lightning Bolt') && f('Lightning Bolt').f === 'linha' && f('Lightning Bolt').t === 30 && f('Lightning Bolt').l === 1.5 && f('Lightning Bolt').pessoal, J(f('Lightning Bolt')));
ok('1d. Onda Trovejante: cubo de 4,5 m que começa em você', J(f('Thunderwave')) === J({f:'cubo', t:4.5, pessoal:true}), J(f('Thunderwave')));
ok('1e. Espíritos Guardiões: emanação de 4,5 m', J(f('Spirit Guardians')) === J({f:'emanacao', t:4.5, pessoal:true}), J(f('Spirit Guardians')));
ok('1f. Coluna de Chamas: cilindro de 3 m de raio', f('Flame Strike') && f('Flame Strike').f === 'cilindro' && f('Flame Strike').t === 3, J(f('Flame Strike')));
ok('1g. Nuvem de Névoa: raio cresce 6 m por círculo', f('Fog Cloud') && f('Fog Cloud').t === 6 && f('Fog Cloud').sobe === 6, J(f('Fog Cloud')));
ok('1h. luz e ilusão não viram área', !f('Light') && !f('Dancing Lights') && !f('Minor Illusion') && !f('Silent Image') && !f('Disintegrate'));
/* toda magia com "esfera/cilindro de X m de raio", "cone/linha/emanação de X m" ou "cubo/quadrado de X m" no alcance ou texto tem forma,
   a não ser as que ficaram de fora de propósito (objeto, ilusão, utilidade, muralha em painéis) */
const FORA = ['Druidcraft', 'Minor Illusion', 'Silent Image', 'Alarm', 'Major Image', 'Phantasmal Force', 'Programmed Illusion', 'Private Sanctum', 'Antipathy/Sympathy',
  'Fabricate', 'Creation', 'Disintegrate', 'Summon Dragon', 'Summon Fey', 'Elementalism', 'Purify Food and Drink', 'Create or Destroy Water', 'Teleportation Circle',
  'Speak with Plants', 'Plant Growth', 'Wall of Force', 'Prismatic Wall', 'Hallow', 'Storm of Vengeance'];
const AREA = /(esfera|cilindro)[^.]{0,30}?\d+(,\d+)? ?m de raio|\b(cone|linha|emanação|cubo|quadrado) de \d+(,\d+)? ?m/i;
const faltam = window.MESA_MAGIAS.filter(s => !FORA.includes(s[1]) && AREA.test(s[5] + ' ' + String(s[8]).split(/\nCírculos maiores/)[0].replace(/[^.]*(luz plena|penumbra)[^.]*\./g, '')) && !f(s[1])).map(s => s[1]);
ok('1i. nenhuma magia de área sem forma', !faltam.length, faltam.join(', ') || Object.values(SR).filter(o => o.forma).length + ' magias com forma');
ok('1j. todas as formas são válidas', Object.entries(SR).every(([, o]) => !o.forma || A.valida(o.forma)));

/* 2. leitura do texto (monstros e itens) */
const L = (t, esp) => J(A.deTexto(t)) === J(esp);
ok('2a. sopro em cone', L('Sopro de Fogo (Recarga 5–6). Salvaguarda de Destreza: CD 21, cada criatura num Cone de 18 m. Falha: 63 (18d6) de dano de Fogo. Sucesso: metade.', {f:'cone', t:18, pessoal:true}));
ok('2b. sopro em linha, com largura', L('Sopro Ácido (Recarga 5–6). Salvaguarda de Destreza: CD 14, cada criatura numa Linha de 9 m de comprimento e 1,5 m de largura. Falha: 22 (5d8) de dano Ácido.', {f:'linha', t:9, l:1.5, pessoal:true}));
ok('2c. emanação a partir do monstro', L('Explosão de Morte. Salvaguarda de Destreza: CD 11, cada criatura numa Emanação de 1,5 m a partir do mefite. Falha: 5 (2d4) de dano Cortante.', {f:'emanacao', t:1.5, pessoal:true}));
ok('2d. esfera num ponto ao alcance', L('Salvaguarda de Destreza: CD 15, cada criatura numa Esfera de 6 m de raio centrada num ponto a até 36 m. Falha: 28 (8d6) de dano de Fogo.', {f:'esfera', t:6, alc:36}));
ok('2e. sem área: nada', A.deTexto('Salvaguarda de Destreza: CD 15, cada criatura no espaço de destino da bulette.') === null && A.deTexto('Emite luz plena num raio de 6 m.') === null);
ok('2f. rótulo em português', A.rot({f:'linha', t:30, l:1.5}) === 'linha de 30 m por 1,5 m' && A.rot({f:'esfera', t:6}) === 'esfera de 6 m de raio');
ok('2g. valida descarta o que não serve', A.valida({f:'quadrado', t:3}) === null && A.valida({f:'esfera', t:0}) === null && A.valida({f:'cone', t:9}).pessoal === true);
const rm = DANO.lerResistencia('Sopro Gélido (Recarga 5–6). Salvaguarda de Constituição: CD 19, cada criatura num Cone de 18 m. Falha: 54 (12d8) de dano de Frio. Sucesso: metade.');
ok('2h. ação do monstro leva a forma', rm && rm.forma && rm.forma.f === 'cone' && rm.forma.t === 18 && rm.ab === 'CON', J(rm && rm.forma));

/* 3. conjurar leva a forma (com o raio maior por círculo) */
const CJ = window.MESA_CJ, T = CJ.teste;
ok('3a. Nuvem de Névoa no 3º: 18 m de raio', T.formaDe(SR['Fog Cloud'], T.magia('Nuvem de Névoa'), 3).t === 18 && !('sobe' in T.formaDe(SR['Fog Cloud'], T.magia('Nuvem de Névoa'), 3)));
const lyra = S.chars.find(c => c.classe === 'druida') || S.chars.find(c => derive(c).magia);
lyra.magias = [...(lyra.magias || []).filter(s => s.nome !== 'Onda Trovejante'), {id:'t73', nome:'Onda Trovejante', circ:1, prep:true}];
await changeEstado(lyra, e => { e.espacos = []; }); S.charId = lyra.id;
CJ.abrir(lyra, 'Onda Trovejante'); const rs = await CJ.conjurar(S.chars.find(c => c.id === lyra.id)), r = rs && rs[0];
ok('3b. Onda Trovejante: a rolagem leva o cubo', r && r.area && J(r.area.forma) === J({f:'cubo', t:4.5, pessoal:true}), J(r && r.area && r.area.forma));

/* 4. o mestre vê a área no Efeito em área */
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="salvar"]', 800);
for (const i of [...document.querySelectorAll('.roomlink[data-act="sel"]')].map(x => x.dataset.i)){ await clicar('[data-act="sel"][data-i=""]', 150); await clicar(`[data-act="sel"][data-i="${i}"]`, 200); if (await clicar('[data-act="tok-enc"]', 400)) break; }
const mid = (MAS.ctx() || {}).mid;
cmbIniciar(mid, S.chars.slice(0, 2).map(x => ({charId:x.id, nome:x.nome, bonus:0})), [], {}); await w(300);
r.mid = mid; DANO.abrirArea(r.id); await w(200);
ok('4a. aberto pela magia: mostra "📐 Área: cubo de 4,5 m"', /📐 Área: <b>cubo de 4,5 m<\/b>/.test(DANO.area(mid)), (DANO.area(mid).match(/📐[^<]*<b>[^<]*/) || [''])[0]);
DANO.areaDeMon('', 'Dragão Teste', 'Sopro Ácido (Recarga 5–6). Salvaguarda de Destreza: CD 14, cada criatura numa Linha de 9 m de comprimento e 1,5 m de largura. Falha: 22 (5d8) de dano Ácido. Sucesso: metade.');
ok('4b. ação do monstro: mostra a linha', /linha de 9 m por 1,5 m/.test(DANO.area(mid)) && /sai de quem usa/.test(DANO.area(mid)));
DANO.teste.D.area[mid].res = {lin:{}, ab:'DES', cd:10, dano:{expr:'1', total:1, dados:[]}, tipo:'fogo', metade:true};
const bn = document.createElement('div'); bn.innerHTML = DANO.area(mid); document.getElementById('app').appendChild(bn); bn.querySelector('[data-dn="area-novo"]').click(); await w(200); bn.remove();
ok('4c. "Novo efeito" limpa a área', !DANO.teste.D.area[mid].forma && !/📐 Área:/.test(DANO.area(mid)));
cmbMexer(mid, d => { d.ativo = false; });

/* 5. itens: varinha conhecida e Homebrew */
MESA_API.irAba('homebrew'); await w(300);
await clicar('[data-act="hb-editar"][data-id="i-pocao-cd34"]', 400);
mudar('[data-hbf="linhasTxt"]', 'Explosão verde. Ao arremessar, cada criatura numa esfera de 3 m de raio faz um teste de resistência de Destreza CD 14, sofrendo 4d6 de dano de fogo se falhar, ou metade se passar.');
mudar('[data-hbc="rev.acao.on"]', true, 'change'); await w(200);
await clicar('[data-act="hb-acao-texto"]', 300);
ok('5a. "Preencher pelo texto" lê a área', ($q('[data-hbf="acao.fo"]') || {}).value === 'esfera' && ($q('[data-hbf="acao.ft"]') || {}).value === '3', ($q('[data-hbf="acao.fo"]') || {}).value + ' ' + ($q('[data-hbf="acao.ft"]') || {}).value);
mudar('[data-hbf="acao.rot"]', 'Explosão'); mudar('[data-hbf="acao.ft"]', '0'); await clicar('[data-act="hb-salvar"]', 600);
ok('5b. área zerada não salva', /área em metros/i.test(document.body.innerText));
mudar('[data-hbf="acao.ft"]', '4,5'); await clicar('[data-act="hb-salvar"]', 1200);
const doc = JSON.parse(localStorage.getItem('mesa-homebrew-demo') || '{}')['i-pocao-cd34'] || {};
ok('5c. salvo com a área', doc.acao && J(doc.acao.forma) === J({f:'esfera', t:4.5}), J(doc.acao && doc.acao.forma));
ok('5d. o catálogo da ficha leva a área', HB_ITEMF['Poção de Teste Verde'] && HB_ITEMF['Poção de Teste Verde'].acao && J(HB_ITEMF['Poção de Teste Verde'].acao.forma) === J({f:'esfera', t:4.5}));
const c = S.chars.find(x => x.ownerId === S.myId) || S.chars[0];
const ri = itemAcao(c, 'Varinha de Bolas de Fogo', {tipo:'res', rot:'Bola de Fogo', ab:'DES', cd:15, dano:'8d6', dt:'fogo', metade:true, forma:{f:'esfera', t:6}}, {});
ok('5e. item usado leva a forma na rolagem', ri && ri.area && J(ri.area.forma) === J({f:'esfera', t:6}), J(ri && ri.area && ri.area.forma));
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 400) : String(e)); }
localStorage.removeItem('mesa-problemas');
return R;
