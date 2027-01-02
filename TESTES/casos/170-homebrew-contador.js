/* Homebrew de classes, etapa 1 (pedido de 02/01/2027): características em cartões, com contador de usos que aparece na ficha,
   gasta, rola o dado e volta no descanso. O que já estava cadastrado vira cartão sozinho. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms)), P = o => JSON.parse(JSON.stringify(o));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clica = async (s, ms = 120) => { const b = typeof s === 'string' ? $(s) : s; if (!b) return false; b.click(); await w(ms); return true; };
const poe = async (id, v) => { const el = document.getElementById(id); if (!el) return false; el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true})); await w(60); return true; };
const marca = async (s, v = true) => { const el = $(s); if (!el) return false; el.checked = v; el.dispatchEvent(new Event('change', {bubbles:true})); await w(80); return true; };
const HS = HB._S, T = MESA_HBC.teste;
const F = (classe, nivel, o) => ({...P(S.chars[0]), id:'zz', classe, nivel, subclasse:'', especie:'humano', linhagem:'', ordem:'', talentos:[], magias:[], inventario:[], armas:[], atributos:{FOR:10, DES:14, CON:12, INT:16, SAB:8, CAR:10}, ...(o || {})});
const res = (c, nome) => classRes(c).find(r => r.nome === nome);
try {
S.isMaster = true; S.aprov = 'imediata';

/* 1. contas */
ok('1a. tabela por nível', igual(T.tabela('3: 2, nível 7: 3; 15 = 4', T.inteiro), [[3, 2], [7, 3], [15, 4]]) && T.tabela('3, 7', T.inteiro) === null && T.tabela('3: 2, 3: 4', T.inteiro) === null && T.tabela('25: 2', T.inteiro) === null);
ok('1b. dado fixo ou por nível', igual(T.dados('d8'), [[1, '1d8']]) && igual(T.dados('3: 1d6, 11: 2d6'), [[3, '1d6'], [11, '2d6']]) && T.dados('8') === null && T.dados('3: oito') === null);
const q = (u, nv, n, c) => MESA_HBC.recursos('x', [[nv, 'A', '', {k:'a', curto:'nada', ...u}]])[0].qtd(n, c || F('mago', n));
ok('1c. número fixo, só a partir do nível da característica', igual([2, 3, 20].map(n => q({tipo:'fixo', n:2}, 3, n)), [0, 2, 2]));
ok('1d. bônus de proficiência e nível, com vezes', igual([1, 5, 17].map(n => q({tipo:'prof', n:2}, 1, n)), [4, 6, 12]) && igual([1, 7].map(n => q({tipo:'nivel', n:5}, 1, n)), [5, 35]));
ok('1e. modificador de atributo, no mínimo 1', q({tipo:'atr', ab:'INT'}, 1, 3) === 3 && q({tipo:'atr', ab:'SAB'}, 1, 3) === 1);
ok('1f. tabela que começa depois do nível da característica', igual([3, 6, 7, 20].map(n => q({tipo:'tab', tab:'6: 1, 7: 3'}, 3, n)), [0, 1, 3, 3]));
ok('1g. dado estragado no banco não derruba a ficha', igual(MESA_HBC.recursos('x', [[1, 'A', '', {k:'a', tipo:'fixo', n:'z'}], [1, 'B', '', {tipo:'fixo', n:1}], [1, 'C', '', 'oi'], null, [1, 'D', '', {k:'d', tipo:'atr', ab:'XXX'}]]), []));

/* 2. o que já estava cadastrado no formato antigo vira cartão e é mantido */
HB._S.lista = {...HS.lista, 'c-velha-1':{id:'c-velha-1', tipo:'classe', nome:'Classe Antiga', original:'', dado:8, saves:['CON', 'INT'], pericias:[], nPericias:2, armaduras:'Leves', armas:'s', magia:null, truques:null, caracteristicas:[[1, 'Oficina', 'Conserta objetos. Leva 10 minutos.'], [5, 'Ataque Extra', 'Ataca duas vezes.']], descSimples:'', fonte:{nome:'Teste'}, autor:'x', criado:5, atualizado:5}};
S.aba = 'homebrew'; render(true); await w(200);
await clica('[data-act="hb-editar"][data-id="c-velha-1"]', 200);
ok('2a. cada característica abre como um cartão fechado', $$('.hb-feat').length === 2 && !$('.hb-feat.hb-aberto') && /Nível 1\s*Oficina/.test($('.hb-feat').textContent) && /Nível 5\s*Ataque Extra/.test($$('.hb-feat')[1].textContent));
await clica('[data-act="hb-salvar"]', 300);
{ const d = HS.lista['c-velha-1']; ok('2b. salvar sem mexer guarda o mesmo conteúdo', d && igual(d.caracteristicas, [[1, 'Oficina', 'Conserta objetos. Leva 10 minutos.'], [5, 'Ataque Extra', 'Ataca duas vezes.']]) && d.criado === 5, HS.erro || ''); }

/* 3. criar uma classe pela tela */
await clica('[data-act="hb-novo"]'); await clica('[data-act="hb-tipo"][data-t="classe"]'); await clica('[data-act="hb-manual"]', 200);
ok('3a. começa com um cartão em branco aberto', $$('.hb-feat.hb-aberto').length === 1 && $('[id="hb-r-feats.0.nv"]').value === '1' && !$('.hb-usos'));
await poe('hb-r-nome', 'Engenhoqueiro'); await poe('hb-r-dado', '8'); await poe('hb-r-fonte.nome', 'Criação do mestre');
await clica('[data-act="hb-tog"][data-k="saves"][data-v="CON"]'); await clica('[data-act="hb-tog"][data-k="saves"][data-v="INT"]');
await poe('hb-r-feats.0.nome', 'Faísca'); await poe('hb-r-feats.0.txt', 'Ação bônus: solta uma faísca que fere ou cura.');
await marca('[data-hbc="rev.feats.0.u.on"]');
ok('3b. "Tem usos" abre os campos, com a prévia', !!$('.hb-usos') && /1 uso a partir do nível 1/.test($('#hb-previa-0').textContent), $('#hb-previa-0') && $('#hb-previa-0').textContent);
await poe('hb-r-feats.0.u.tipo', 'atr'); await poe('hb-r-feats.0.u.ab', 'INT');
{ const el = document.getElementById('hb-r-feats.0.u.dado'); el.value = '1: 1d6, 11: 2d6'; el.dispatchEvent(new Event('input', {bubbles:true})); }
ok('3c. a prévia acompanha enquanto digita', /mod\. de Inteligência/.test($('#hb-previa-0').textContent) && /1d6 no nível 1, 2d6 no nível 11/.test($('#hb-previa-0').textContent), $('#hb-previa-0').textContent);
await poe('hb-r-feats.0.u.soma', 'INT'); await poe('hb-r-feats.0.u.cura', 'si'); await poe('hb-r-feats.0.u.curto', 'um');
/* segundo cartão, com tabela */
await clica('[data-act="hb-feat-nova"]');
ok('3d. o cartão novo abre com o campo do nome pronto para digitar', document.activeElement && document.activeElement.id === 'hb-r-feats.1.nome');
await poe('hb-r-feats.1.nome', 'Cargas'); await poe('hb-r-feats.1.nv', '3'); await marca('[data-hbc="rev.feats.1.u.on"]'); await poe('hb-r-feats.1.u.tipo', 'tab'); await poe('hb-r-feats.1.u.tab', '3 = dois');
await clica('[data-act="hb-salvar"]', 200);
ok('3e. tabela errada não salva e diz como escrever', /Cargas.*tabela de usos assim/.test(HS.erro) && HS.tela === 'revisar', HS.erro);
await poe('hb-r-feats.1.u.tab', '3: 2, 7: 30');
/* tirar e desfazer */
await clica('[data-act="hb-feat-tira"][data-i="0"]'); const tirou = HS.rev.feats.length === 1 && /"Faísca" saiu/.test($('.hb-feats').textContent);
await clica('[data-act="hb-feat-volta"]'); ok('3f. tirar um cartão dá para desfazer', tirou && HS.rev.feats.length === 2 && HS.rev.feats[0].nome === 'Faísca' && HS.rev.feats[0].u.on);
/* colar várias */
await clica('[data-act="hb-feat-colar"]'); await poe('hb-r-featsCola', '5 · Ataque Extra. Ataca duas vezes.\nsem nível aqui\nNível 2: Remendo. Conserta. Rápido.');
await clica('[data-act="hb-feat-virar"]');
ok('3g. colar várias: as boas viram cartões em ordem e a ruim fica para arrumar', igual(HS.rev.feats.map(f => f.nv + f.nome), ['1Faísca', '2Remendo', '3Cargas', '5Ataque Extra']) && HS.rev.featsCola === 'sem nível aqui' && HS.rev.feats[1].txt === 'Conserta. Rápido.');
await clica('[data-act="hb-salvar"]', 200); ok('3h. texto colado e esquecido não se perde calado', /ainda não virou cartão/.test(HS.erro));
await clica('[data-act="hb-feat-colar"]'); await clica('[data-act="hb-salvar"]', 300);
const doc = Object.values(HS.lista).find(x => x.nome === 'Engenhoqueiro');
ok('3i. salvou com a chave do contador', doc && igual(doc.caracteristicas[0][3], {k:'faisca', tipo:'atr', curto:'um', ab:'INT', dado:'1: 1d6, 11: 2d6', soma:'INT', cura:'si'}) && igual(doc.caracteristicas[2][3], {k:'cargas', tipo:'tab', curto:'nada', tab:'3: 2, 7: 30'}) && doc.caracteristicas[1].length === 3, doc ? JSON.stringify(doc.caracteristicas.map(f => f[3])) : HS.erro);
ok('3j. o catálogo mostra os contadores', /2 contadores/.test($(`[data-act="hb-editar"][data-id="${doc.id}"]`).closest('.hb-card').textContent) && /Contador: a partir do nível 1, usos iguais ao mod\. de Inteligência/.test($('.hb-card .ficha').textContent));

/* 4. na ficha */
const k = hbClasseKey(doc.id), c0 = P(S.chars[0]), X = () => S.chars.find(c => c.id === c0.id);
await store.saveCharacter({...F(k, 7), id:c0.id, ownerId:c0.ownerId, nome:c0.nome, pvBase:40}); await w(200);
{ const a = res(X(), 'Faísca'), b = res(X(), 'Cargas'); ok('4a. a ficha ganha os dois contadores', a && a.total === 3 && a.curto === 'um' && a.dado(7, X()) === '1d6+3' && b && b.total === 30 && !b.dado, a && b && a.total + '/' + b.total);
  ok('4b. cada nível com a conta certa', igual([1, 3, 7].map(n => classRes(F(k, n)).filter(r => r.hb).map(r => r.nome + r.total).join()), ['Faísca3', 'Faísca3,Cargas2', 'Faísca3,Cargas30']) && res(F(k, 11), 'Faísca').dado(11, F(k, 11)) === '2d6+3'); }
entrarAba('fichas'); render(true); await w(200); MESA_API.abrirFicha(c0.id); await w(400);
const pip = nome => $$('.li').find(l => l.textContent.trim().startsWith(nome) && l.querySelector('[data-act="recurso"]')), g = kk => +(est(X()).recursos || {})[kk] || 0;
ok('4c. aparece em Recursos da classe, com o botão do dado e a explicação', !!pip('Faísca') && /1d6\+3/.test(pip('Faísca').textContent) && /Usos = mod\. de Inteligência/.test(pip('Faísca').textContent) && /Recursos da classe/.test(document.body.textContent));
await aplicarPv(X(), 'dano', 10); await w(150); const d0 = est(X()).dano;
await clica(pip('Faísca').querySelector('[data-act="res-rolar"]'), 400);
ok('4d. rolar gasta 1 e, se for de cura, devolve os PV', g('hbc_faisca') === 1 && est(X()).dano < d0, 'dano ' + d0 + ' → ' + est(X()).dano);
await clica(pip('Faísca').querySelector('[data-act="recurso"][data-d="1"]'), 200);
{ const inp = $('[data-res-n="hbc_cargas"]'); inp.value = '4'; await clica('[data-act="recurso"][data-k="hbc_cargas"][data-s="1"]', 200); }
ok('4e. gastar na bolinha e, nos grandes, pela quantidade', g('hbc_faisca') === 2 && g('hbc_cargas') === 4);
await clica('[data-act="rest"][data-tipo="curto"]', 300); ok('4f. descanso curto: volta 1 onde é "1 uso"', g('hbc_faisca') === 1 && g('hbc_cargas') === 4);

/* 5. renomear a característica não perde o gasto; tirar o contador some da ficha */
S.aba = 'homebrew'; render(true); await w(150); await clica(`[data-act="hb-editar"][data-id="${doc.id}"]`, 200);
await clica('[data-act="hb-feat-ab"][data-i="0"]'); await poe('hb-r-feats.0.nome', 'Centelha'); await clica('[data-act="hb-salvar"]', 300);
ok('5a. mudar o nome mantém a chave e o gasto', (res(X(), 'Centelha') || {}).k === 'hbc_faisca' && !res(X(), 'Faísca') && g('hbc_faisca') === 1);
await store.saveCharacter({...X(), nivel:7}); MESA_API.abrirFicha(c0.id); await w(200);
entrarAba('fichas'); MESA_API.abrirFicha(c0.id); render(true); await w(300); await clica('[data-act="rest"][data-tipo="longo"]', 300);
ok('5b. descanso longo devolve tudo', g('hbc_faisca') === 0 && g('hbc_cargas') === 0 && 'hbc_cargas' in est(X()).recursos);

/* 6. subclasse: contador com o nível dela; excluir limpa as tabelas */
const sub = {id:'s-t1', tipo:'subclasse', nome:'Forjador', original:'Smith', classe:k, caracteristicas:[[3, 'Solavanco', 'Fere ou cura. '.repeat(40), {k:'solavanco', tipo:'atr', ab:'INT', dado:'3: 2d6, 15: 4d6', curto:'nada'}]], fonte:{nome:'x'}};
const sg2 = {id:'s-t2', tipo:'subclasse', nome:'Lâmina Rúnica', original:'', classe:'guerreiro', caracteristicas:[[3, 'Runas', 'Gasta runas.', {k:'runas', tipo:'prof', n:1, curto:'todos'}]], fonte:{nome:'x'}};
const docs = [...Object.values(HS.lista), sub, sg2]; aplicarHbRegras(docs);
{ const c = F(k, 15, {subclasse:'Forjador'}), r = res(c, 'Solavanco'); ok('6a. subclasse de classe da mesa', r && r.k === 'hbs_solavanco' && r.total === 3 && r.sub && r.dado(15, c) === '4d6' && !res(F(k, 2, {subclasse:'Forjador'}), 'Solavanco'));
  ok('6b. o texto longo entra resumido embaixo do contador', r.txt.length < 330 && /Recupera todos no descanso longo\.$/.test(r.txt), r.txt.length); }
ok('6c. subclasse da mesa em classe do livro, junto dos recursos dela', igual(classRes(F('guerreiro', 5, {subclasse:'Lâmina Rúnica'})).map(r => r.nome + r.total), ['Retomar o Fôlego3', 'Surto de Ação1', 'Runas3']));
ok('6d. reaplicar não duplica', (aplicarHbRegras(docs), classRes(F(k, 15, {subclasse:'Forjador'})).filter(r => r.hb).length === 3));
aplicarHbRegras([]); ok('6e. sem o catálogo, some tudo', !(k in CLASS_RES) && !classRes(F('guerreiro', 5, {subclasse:'Lâmina Rúnica'})).some(r => r.hb) && classRes(F(k, 5)).every(r => !r.hb));
aplicarHbRegras(Object.values(HS.lista));
ok('7. "Ataque Extra" na classe da mesa continua valendo', clsFeats(F(k, 5)).some(f => f[1] === 'Ataque Extra') && !clsFeats(F(k, 4)).some(f => f[1] === 'Ataque Extra') && clsFeats(F(k, 5)).every(f => f.length === 3));
/* 8. leitura pela IA (simulada): as características lidas viram cartões, e o rascunho da descrição recebe o texto delas */
let pedido = ''; HB.iaTeste(Object.assign(async p => { pedido = p; return {text:'Rascunho.'}; }, {json:async () => ({nome:'Lida', dado:10, saves:['FOR', 'CON'], pericias:['Atletismo'], nPericias:2, armas:'marciais', magia:{tipo:'nenhuma', atributo:''}, truques:[0, 0, 0], caracteristicas:[[5, 'Ataque Extra', 'Ataca duas vezes.'], [1, 'Postura', 'Fica firme. Não cai.'], ['x', 'Ruim', '']], fonte:{nome:'Teste', certeza:'alta'}})}));
S.aba = 'homebrew'; HS.tela = 'novo'; HS.rev = null; HS.form = {tipo:'classe', imgs:[], texto:'ficha colada', link:'', fonte:''}; render(true); await w(150); await clica('[data-act="hb-ler"]', 400);
ok('8a. a IA lê e as características viram cartões, em ordem', HS.rev && igual(HS.rev.feats.map(f => [f.nv, f.nome, f.txt, f.u.on]), [['1', 'Postura', 'Fica firme. Não cai.', false], ['5', 'Ataque Extra', 'Ataca duas vezes.', false]]) && $$('.hb-feat').length === 2, HS.erro);
await clica('[data-act="hb-desc-ia"]', 200); ok('8b. o rascunho da descrição simples usa os cartões', /1 · Postura\. Fica firme/.test(pedido)); HB.iaTeste(null);
} catch (e){ ok('erro', false, e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')); }
return R;
