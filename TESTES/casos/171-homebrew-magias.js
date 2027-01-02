/* Homebrew de classes, etapa 2 (pedido de 02/01/2027): a classe da mesa usa a lista de uma classe do livro, com magias a mais e a menos;
   a subclasse tem campo para as sempre preparadas. Vale na criação de ficha, no "Aprender magia", no Compêndio e na ficha. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms)), P = o => JSON.parse(JSON.stringify(o));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clica = async (s, ms = 120) => { const b = typeof s === 'string' ? $(s) : s; if (!b) return false; b.click(); await w(ms); return true; };
const poe = async (id, v) => { const el = document.getElementById(id); if (!el) return false; el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true})); await w(60); return true; };
const HS = HB._S, T = MESA_HBC.teste, antesCls = JSON.stringify(MAGIA_CLS), antesSub = JSON.stringify(SEMPRE.sub);
const F = (classe, nivel, o) => ({...P(S.chars[0]), id:'zz', classe, nivel, subclasse:'', especie:'humano', linhagem:'', ordem:'', talentos:[], magias:[], inventario:[], armas:[], atributos:{FOR:10, DES:14, CON:12, INT:16, SAB:8, CAR:10}, ...(o || {})});
const nomes = (k, c) => magiasDaClasse(k, c).map(m => m.nome);
try {
S.isMaster = true; S.aprov = 'imediata';

/* 1. achar a magia pelo nome */
const n = x => (MESA_HBC.magia(x) || {}).en;
ok('1a. português, inglês e sem acento', n('Bola de Fogo') === 'Fireball' && n('fireball') === 'Fireball' && n('bencao') === 'Bless' && n('Escudo') === 'Shield');
ok('1b. o nome do livro de 2024 e a tradução livre com o original entre parênteses', n('Palavra de Poder: Salvar') === 'Power Word Heal' && n('Cura em Massa Livre (mass cure wounds)') === 'Mass Cure Wounds' && MESA_HBC.magia('Magia Que Não Existe') === null, n('Palavra de Poder: Salvar'));
{ const x = T.lerNomes('Nível 3: Bênção, Escudo Arcano. Nível 5: Voo; Xpto', 3); ok('1c. tabela inteira colada', igual(x.achou, [[3, 'Bênção'], [3, 'Escudo Arcano'], [5, 'Voo']]) && igual(x.faltou, ['5: Xpto']), JSON.stringify(x)); }

/* 2. classe pela tela: lista do Mago, com uma a mais e uma a menos */
S.aba = 'homebrew'; render(true); await w(150);
await clica('[data-act="hb-novo"]'); await clica('[data-act="hb-tipo"][data-t="classe"]'); await clica('[data-act="hb-manual"]', 200);
ok('2a. classe que não conjura não mostra a lista', !$('.hb-lista'));
await poe('hb-r-nome', 'Runista'); await poe('hb-r-dado', '8'); await poe('hb-r-fonte.nome', 'Criação do mestre'); await poe('hb-r-magia', 'meia'); await poe('hb-r-magiaAb', 'INT'); await poe('hb-r-truques', '2/3/4');
await clica('[data-act="hb-tog"][data-k="saves"][data-v="CON"]'); await clica('[data-act="hb-tog"][data-k="saves"][data-v="INT"]');
await poe('hb-r-feats.0.nome', 'Runas'); await poe('hb-r-feats.0.txt', 'Grava runas.');
ok('2b. ao escolher a conjuração, aparece a lista, vazia e explicada', !!$('.hb-lista') && /Sem lista/.test($('.hb-lista').textContent) && $$('[data-k="listas"]').length === 8);
await clica('[data-act="hb-tog"][data-k="listas"][data-v="mago"]');
ok('2c. usar a lista do Mago mostra a conta e os círculos', /truques e \d+ magias/.test($('.hb-lista').textContent) && $$('[data-act="hb-mag-circ"]').length === 6 && /Vai até o 5º círculo/.test($('.hb-lista').textContent), $('.hb-lista p.small b').textContent);
await clica('[data-act="hb-mag-circ"][data-c="3"]');
await clica('[data-act="hb-mag-tog"][data-n="Bola de Fogo"]');
ok('2d. tocar tira a magia, e ela continua à vista para devolver', igual(HS.rev.menos, ['Bola de Fogo']) && $('[data-act="hb-mag-tog"][data-n="Bola de Fogo"]').getAttribute('aria-pressed') === 'false' && /1 tirada/.test($('.hb-lista').textContent));
await poe('hb-r-magNova', 'Cure Wounds, Nome Errado, Mísseis Mágicos'); await clica('[data-act="hb-mag-mais"]');
ok('2e. acrescentar: entra a que falta, não repete a que já é da lista e avisa a que não achou', igual(HS.rev.mais, ['Curar Ferimentos']) && HS.rev.magNova === 'Nome Errado' && /Não achei no QG: Nome Errado/.test($('.hb-lista').textContent), HS.rev.mais.join());
await clica('[data-act="hb-salvar"]', 200); ok('2f. nome digitado e não acrescentado: avisa antes de salvar', /ainda não entrou/.test(HS.erro));
await poe('hb-r-magNova', ''); await clica('[data-act="hb-salvar"]', 300);
const doc = Object.values(HS.lista).find(x => x.nome === 'Runista'), k = doc && hbClasseKey(doc.id);
ok('2g. gravou a lista', doc && igual(doc.magia, {tipo:'meia', ab:'INT', listas:['mago'], mais:['Curar Ferimentos'], menos:['Bola de Fogo']}), doc ? JSON.stringify(doc.magia) : HS.erro);
ok('2h. a lista vale: Mago, mais Curar Ferimentos, menos Bola de Fogo', nomes(k, 0).length === nomes('mago', 0).length && nomes(k, 1).includes('Curar Ferimentos') && nomes(k, 1).length === nomes('mago', 1).length + 1 && !nomes(k, 3).includes('Bola de Fogo') && nomes(k, 3).length === nomes('mago', 3).length - 1 && nomes('mago', 3).includes('Bola de Fogo'));
ok('2h2. meio conjurador: só até o 5º círculo; completo, até o 9º', !nomes(k, 6).length && nomes(k, 5).length > 5 && MESA_HBC.daClasse({tipo:'total', listas:['mago']}).some(s => +s.circ === 9) && MESA_HBC.daClasse({tipo:'meia', listas:['mago'], mais:['Desejo']}).some(s => +s.circ === 9));
ok('2i. a ficha do catálogo diz de onde vem', /De Mago; mais Curar Ferimentos; menos Bola de Fogo/.test($('.hb-card .ficha').textContent) && !/Sem lista de magias/.test($(`[data-act="hb-editar"][data-id="${doc.id}"]`).closest('.hb-card').textContent));

/* 3. Compêndio e "Aprender magia" */
COMP.abrir('', 'magia'); await w(150); COMP.filtros({cls:k, circ:'1'}); { const L = COMP.buscar('', 'magia').map(x => x.nome); ok('3a. o Compêndio filtra pela classe da mesa', L.includes('Curar Ferimentos') && L.includes('Mísseis Mágicos') && !L.includes('Bênção'), L.length); } COMP.filtros({cls:'', circ:''}); COMP.fechar && COMP.fechar(); await w(100);
const c0 = P(S.chars[0]), X = () => S.chars.find(c => c.id === c0.id);
await store.saveCharacter({...F(k, 5), id:c0.id, ownerId:c0.ownerId, nome:c0.nome, pvBase:30}); await w(200);
{ S.magFiltro = {id:c0.id, modo:'magia'}; const L = magFiltroLista(X(), derive(X())).map(m => m.nome); S.magFiltro = null;
  ok('3b. "Completar a ficha" oferece só a lista da classe, até o 2º círculo', L.includes('Curar Ferimentos') && L.includes('Mísseis Mágicos') && !L.includes('Bênção') && !L.includes('Voo'), L.length); }

/* 4. criação de ficha: modo guiado e ficha completa */
{ const d = Object.assign(newDraft(), {modo:'guiado', classe:k, nivel:1, magias:[]}), html = nomes(draftLista(d), 1);
  ok('4a. a criação usa a lista da classe', draftLista(d) === k && html.includes('Curar Ferimentos'));
  const c = buildable(d); function buildable(d){ d.magias = [{nome:'Curar Ferimentos', circ:1}, {nome:'Bênção', circ:1}]; S.draft = d; draftSet('nivel', 2); return d; }
  ok('4b. mudar o nível mantém as da lista e tira as de fora', igual(c.magias.map(m => m.nome), ['Curar Ferimentos'])); novoRascunho(); }
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const guiado = async cl => { novoRascunho(); S.aba = 'minha'; S.tab = 'criar'; render(true); await w(150); await clica('.guia-modal [data-m="guiado"]'); draftSet('classe', cl); };
await verComo('Mestre'); await verComo('Jogador'); await guiado(k);
{ let achou = false; for (let p = 0; p < 9 && !achou; p++){ S.draft.guia.passo = p; render(true); await w(60); achou = !!$('[data-guia-magia="Curar Ferimentos"]'); }
  ok('4c. no guiado, a etapa de equipamento oferece as magias da classe', achou && !!$('[data-guia-magia="Mísseis Mágicos"]') && !$('[data-guia-magia="Bênção"]')); }

/* 5. classe sem lista: continua como antes, com aviso */
aplicarHbRegras([...Object.values(HS.lista), {id:'c-sem', tipo:'classe', nome:'Sem Lista', dado:6, saves:['INT', 'SAB'], pericias:[], nPericias:2, armas:'s', magia:{tipo:'total', ab:'INT'}, caracteristicas:[[1, 'X', 'y']], fonte:{nome:'x'}}]);
{ const ks = hbClasseKey('c-sem'); ok('5a. cadastro antigo, sem lista, não quebra', nomes(ks, 1).length === 0 && derive(F(ks, 3)).magia.slots.length === 2);
  await guiado(ks); let av = false; for (let p = 0; p < 9 && !av; p++){ S.draft.guia.passo = p; render(true); await w(40); av = /ainda não escolheu a lista de magias/.test(document.body.textContent); } ok('5b. no guiado, avisa em vez de mostrar uma lista vazia', av); novoRascunho(); }
aplicarHbRegras(Object.values(HS.lista)); await verComo('Mestre'); S.aprov = 'imediata';

/* 6. subclasse pela tela: sempre preparadas */
S.aba = 'homebrew'; render(true); await w(150); await clica('[data-act="hb-novo"]'); await clica('[data-act="hb-tipo"][data-t="subclasse"]'); await clica('[data-act="hb-manual"]', 200);
ok('6a. a subclasse tem o quadro das sempre preparadas e não tem o da lista', !!$('.hb-sempre') && !$('.hb-lista') && $('[id="hb-r-feats.0.nv"]').value === '3');
await poe('hb-r-nome', 'Guardião Rúnico'); await poe('hb-r-classe', k); await poe('hb-r-fonte.nome', 'Criação do mestre'); await poe('hb-r-feats.0.nome', 'Magias Rúnicas'); await poe('hb-r-feats.0.txt', 'Sempre preparadas: Heroísmo (3); Voo (9).');
await poe('hb-r-semNv', '3'); await poe('hb-r-magNova', 'Escudo Arcano'); await clica('[data-act="hb-sem-mais"]'); await poe('hb-r-magNova', '5: Bênção, Santuário; 9: Velocidade'); await clica('[data-act="hb-sem-mais"]');
ok('6b. uma por vez ou a tabela inteira', igual(HS.rev.sempre, [[3, 'Escudo Arcano'], [5, 'Bênção'], [5, 'Santuário'], [9, 'Velocidade']]) && $$('[data-act="hb-sem-x"]').length === 4, JSON.stringify(HS.rev.sempre));
ok('6c. mostra as que o texto já traz', /já traz: Heroísmo \(3\), Voo \(9\)/.test($('.hb-sempre').textContent));
await clica('[data-act="hb-sem-x"][data-i="2"]'); await clica('[data-act="hb-salvar"]', 300);
const sub = Object.values(HS.lista).find(x => x.nome === 'Guardião Rúnico');
ok('6d. gravou', sub && igual(sub.sempre, [[3, 'Escudo Arcano'], [5, 'Bênção'], [9, 'Velocidade']]), HS.erro);
const sp = nv => semprePrep(F(k, nv, {subclasse:'Guardião Rúnico'})).filter(x => x.sempre).map(x => x.nome).sort();
ok('6e. entram na ficha conforme o nível, junto com as do texto', igual(sp(2), []) && igual(sp(3), ['Escudo Arcano', 'Heroísmo']) && igual(sp(5), ['Bênção', 'Escudo Arcano', 'Heroísmo']) && sp(9).length === 5, sp(5).join());
await store.saveCharacter({...X(), nivel:5, subclasse:'Guardião Rúnico', magias:[{id:'m1', nome:'Curar Ferimentos', circ:1, prep:true, extra:false, obs:''}]}); await w(150);
entrarAba('fichas'); MESA_API.abrirFicha(c0.id); render(true); await w(300);
{ const t = document.body.textContent; ok('6f. a ficha mostra como sempre preparada e fora do limite', /Bênção\s*\(sempre preparada: Guardião Rúnico\)/.test(t) && new RegExp('Preparadas 1/' + derive(X()).magia.preparadas).test(t)); }

/* 7. abrir de novo para editar traz tudo */
S.aba = 'homebrew'; render(true); await w(150); await clica(`[data-act="hb-editar"][data-id="${doc.id}"]`, 200);
ok('7a. classe', igual([HS.rev.listas, HS.rev.mais, HS.rev.menos], [['mago'], ['Curar Ferimentos'], ['Bola de Fogo']]));
await clica('[data-act="hb-tog"][data-k="listas"][data-v="mago"]'); await clica('[data-act="hb-tog"][data-k="listas"][data-v="clerigo"]'); await clica('[data-act="hb-salvar"]', 300);
ok('7b. trocar a lista limpa o que ficou sem efeito', igual(HS.lista[doc.id].magia, {tipo:'meia', ab:'INT', listas:['clerigo'], mais:[], menos:[]}) && nomes(k, 1).includes('Bênção') && !nomes(k, 1).includes('Mísseis Mágicos'), JSON.stringify(HS.lista[doc.id].magia));
await clica(`[data-act="hb-editar"][data-id="${sub.id}"]`, 200); ok('7c. subclasse', igual(HS.rev.sempre, sub.sempre)); await clica('[data-act="hb-descartar"]');

/* 8. sem o catálogo, as tabelas do livro voltam a ser as de antes */
aplicarHbRegras([]); ok('8. tirar do catálogo devolve as listas do livro', JSON.stringify(MAGIA_CLS) === antesCls && JSON.stringify(SEMPRE.sub) === antesSub);
} catch (e){ ok('erro', false, e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')); }
return R;
