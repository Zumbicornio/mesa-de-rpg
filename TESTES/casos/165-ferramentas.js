/* tela: 390x844 · Ferramentas da ficha (pedido de 30/12): as da classe e do antecedente entram sozinhas, as de escolha são marcadas, o teste com
   qualquer atributo, vantagem quando também há a perícia, Talento Confiável e o Desarmar das armadilhas com as ferramentas de ladrão. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms)), P = o => JSON.parse(JSON.stringify(o));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const F = (classe, nivel, antecedente, o) => ({...P(S.chars[0]), id:'zz', classe, nivel, subclasse:'', antecedente, antecedenteNome:BACKGROUNDS[antecedente].nome, especie:'orc', linhagem:'', ordem:'', armadura:'nenhuma', escudo:false, caBonus:0, inventario:[], armas:[], talentos:[],
  pericias:['percepcao'], especializacoes:[], maestrias:[], magias:[], ferramentas:[], pvBase:40, atributos:{FOR:10, DES:18, CON:12, INT:12, SAB:14, CAR:16}, ...Object.fromEntries(Object.values(ESC).map(E => [E.campo, []])), ...(o || {})});
const nomes = c => FERR.tem(c).map(x => x.k).sort(), T = (c, k) => rolAlvo(c, {k}), tenta = fn => { try { fn(); return ''; } catch (e){ return e.message; } };
const clica = async s => { const e = typeof s === 'string' ? $(s) : s; if (!e) throw new Error('não achei ' + s); e.click(); await w(200); };
try {
S.aprov = 'imediata'; S.rolModo = '';
/* 1. de onde vêm */
ok('1a. toda classe e todo antecedente têm fonte ou nada, e as chaves existem', FERR.K.length === 37 && FERR.K.every(k => AB.includes(FERR.F[k][1]) && FERR.F[k][3]), FERR.K.length + ' ferramentas');
ok('1b. Ladino Criminoso: uma vez só, com as duas fontes', igual(nomes(F('ladino', 1, 'criminoso')), ['ladrao']) && FERR.tem(F('ladino', 1, 'criminoso'))[0].src === 'Ladino e Criminoso', FERR.tem(F('ladino', 1, 'criminoso'))[0].src);
ok('1c. Druida Marinheiro', igual(nomes(F('druida', 1, 'marinheiro')), ['herbalismo', 'navegador']));
ok('1d. Assassino só no nível 3', !nomes(F('ladino', 2, 'sabio', {subclasse:'Assassino'})).includes('disfarce') && igual(nomes(F('ladino', 3, 'sabio', {subclasse:'Assassino'})), ['caligrafia', 'disfarce', 'envenenador', 'ladrao']));
ok('1e. talentos Cozinheiro e Envenenador', igual(nomes(F('guerreiro', 4, 'eremita', {talentos:['Cozinheiro (+1 SAB)', 'Envenenador (+1 DES)']})), ['cozinheiro', 'envenenador', 'herbalismo']), nomes(F('guerreiro', 4, 'eremita', {talentos:['Cozinheiro (+1 SAB)', 'Envenenador (+1 DES)']})).join());
ok('1f. à escolha: Bardo Soldado 3 instrumentos + 1 jogo; Monge Artesão 2; Habilidoso é opcional', FERR.falta(F('bardo', 1, 'soldado')) === 4 && FERR.falta(F('monge', 1, 'artesao')) === 2 && FERR.falta(F('guerreiro', 1, 'nobre', {talentos:['Habilidoso']})) === 1 && FERR.falta(F('guerreiro', 3, 'sabio', {subclasse:'Mestre de Batalha'})) === 1 && FERR.falta(F('guerreiro', 1, 'sabio')) === 0);
{ const c = F('monge', 1, 'artesao', {ferramentas:['pintor', 'lira']}), v = FERR.vagas(c); ok('1g. cada escolhida vai para a fonte certa', FERR.falta(c) === 0 && v.vagas.find(x => x.src === 'Artesão').tem[0] === 'pintor' && v.vagas.find(x => x.src === 'Monge').tem[0] === 'lira' && !v.sobra.length); }
{ const c = F('monge', 1, 'artesao', {ferramentas:['lira', 'pintor', 'ferreiro', 'baralho']}); ok('1h. o que passa do que a ficha dá fica como aprendida', FERR.vagas(c).sobra.length === 2 && FERR.tem(c).filter(x => x.src === 'aprendida').length === 2); }

/* 2. a conta (exemplo combinado: Ladino 5, DES +4) */
{ const a = F('ladino', 5, 'sabio'), b = F('ladino', 5, 'sabio', {pericias:['prestidigitacao']}), g = F('guerreiro', 5, 'sabio'), gp = F('guerreiro', 5, 'sabio', {pericias:['prestidigitacao']}), k = 'fer:ladrao:DES:prestidigitacao';
  ok('2a. só a ferramenta: +7, sem vantagem', T(a, k).o.bonus === 7 && !T(a, k).fm.length, T(a, k).o.rot + ' ' + T(a, k).o.bonus);
  ok('2b. ferramenta e Prestidigitação: +7 com vantagem', T(b, k).o.bonus === 7 && igual(T(b, k).fm, ['vant']));
  ok('2c. sem nada: só o atributo; só a perícia: +7 sem vantagem', T(g, k).o.bonus === 4 && T(gp, k).o.bonus === 7 && !T(gp, k).fm.length);
  ok('2d. Especialização na perícia vale (+10)', T({...b, especializacoes:['prestidigitacao']}, k).o.bonus === 10);
  ok('2e. outro atributo, sem perícia', T(a, 'fer:ladrao:INT').o.bonus === 4 && T(a, 'fer:ladrao:INT').o.rot === 'Inteligência com ferramentas de ladrão', T(a, 'fer:ladrao:INT').o.rot);
  ok('2f. perícia com outro atributo troca o modificador', T(b, 'fer:ladrao:INT:prestidigitacao').o.bonus === 4, T(b, 'fer:ladrao:INT:prestidigitacao').o.bonus);
  ok('2g. Talento Confiável a partir do 7, só com proficiência', !T(a, k).o.piso && T(F('ladino', 7, 'sabio'), 'fer:ladrao:DES').o.piso === 10 && !T(F('ladino', 7, 'sabio'), 'fer:lira:CAR').o.piso);
  ok('2h. ferramenta que não existe: nada', T(a, 'fer:xis:DES') === null);
  ok('2i. o Desarmar: ladrão na Prestidigitação, perícia no resto', FERR.desarmar('prestidigitacao') === k && FERR.desarmar('atletismo') === 'per:atletismo' && MESA_API.desarmar('prestidigitacao') === k); }

/* 3. ficha do jogador no celular */
S.isMaster = false; S.myId = 'demo-jogador'; const c0 = P(S.chars.find(c => c.ownerId === 'demo-jogador') || S.chars[0]), X = () => S.chars.find(c => c.id === c0.id);
await store.saveCharacter({...F('bardo', 7, 'soldado', {pericias:['atuacao']}), id:c0.id, ownerId:'demo-jogador', nome:c0.nome}); await w(200);
entrarAba('minha'); render(true); await w(200); MESA_API.abrirFicha(c0.id); await w(300);
const parte = async k => { S.fparte = k; render(true); await w(200); };
await parte('testes');
ok('3a. o quadro Ferramentas aparece nos Testes e diz o que falta', /Nenhuma ferramenta/.test($('.fer-pn').textContent) && /3 instrumentos musicais \(Bardo\)/.test($('.fer-pn').textContent) && /1 jogo \(Soldado\)/.test($('.fer-pn').textContent), $('.fer-pn').textContent.replace(/\s+/g, ' ').slice(0, 160));
ok('3b. fica no "Opcional" de completar a ficha, sem virar pendência', !/ferramenta/i.test(AGORA.resumo(X())) && AGORA.completar(X(), 'dono').includes('Escolher ferramentas'));
await clica('.fer-pn [data-act="esc-open"]');
ok('3c. o botão abre o formulário com os grupos', S.actionType === 'ferramentas' && $$('.fer-form details').length === 4 && $$('.fer-form [name="ferr"]').length === 37 && $$('.fer-form details[open]').length === 2, $$('.fer-form details[open]').length);
ok('3d. nada passa da largura da tela', document.documentElement.scrollWidth <= 390, document.documentElement.scrollWidth);
['alaude', 'lira', 'tambor', 'jogo_dados'].forEach(k => { $(`.fer-form [value="${k}"]`).checked = true; });
$('form[data-form="acao"]').requestSubmit(); await w(400);
{ const r = myRequests().find(x => x.type === 'ferramentas'); ok('3e. vira pedido ao mestre com a lista', r && r.status === 'pendente' && !(X().ferramentas || []).length && /Alaúde, Lira, Tambor, Jogo de dados|Alaúde/.test(describe('ferramentas', r.payload, X())), r && describe('ferramentas', r.payload, X())); }
ok('3f. a mudança entra na ficha', igual(applyChange(X(), 'ferramentas', {ferr:'alaude,lira,tambor,jogo_dados,xis'}).ferramentas, ['alaude', 'lira', 'tambor', 'jogo_dados']) && /demais/.test(tenta(() => applyChange(X(), 'ferramentas', {ferr:FERR.K.join()}))));
ok('3g. a descrição avisa o que sai e o que passa do limite', /sai: Lira/.test(FERR.txt({...X(), ferramentas:['lira']}, 'alaude')) && /1 além do que a ficha dá/.test(FERR.txt(X(), 'alaude,lira,tambor,viola,baralho')), FERR.txt(X(), 'alaude,lira,tambor,viola,baralho'));
await store.saveCharacter({...P(X()), ferramentas:['alaude', 'lira', 'tambor', 'jogo_dados']}); await w(200); await parte('testes');
ok('3h. as marcadas na lista, com o bônus', $$('.fer-pn .li').length === 4 && $('.fer-pn [data-k="fer:alaude:CAR"].rbtn').textContent === '+6' && !/Falta marcar/.test($('.fer-pn').textContent), $$('.fer-pn .li').map(x => x.textContent.replace(/\s+/g, ' ')).join(' | '));
await clica('[data-ferr="abre"][data-k="alaude"]');
ok('3i. tocar no nome abre os seis atributos e a perícia', $$('.fer-abs .btn').length === 6 && !!$('[data-ferr-sk]') && $('.fer-abs .btn.pri').textContent.includes('Carisma'));
{ const s = $('[data-ferr-sk]'); s.value = 'atuacao'; s.dispatchEvent(new Event('change', {bubbles:true})); await w(200); }
ok('3j. com Atuação: avisa a vantagem', /rola com vantagem/.test($('.fer-det').textContent) && !!$('[data-k="fer:alaude:CAR:atuacao"]'));
ok('3k. aberto, cabe na largura', document.documentElement.scrollWidth <= 390 && $$('.fer-abs .btn').every(b => b.scrollWidth <= b.clientWidth + 1), $$('.fer-abs .btn').map(b => b.scrollWidth + '/' + b.clientWidth).join(' '));
await clica('.fer-abs [data-k="fer:alaude:CAR:atuacao"]'); await w(200);
{ const r = rolFeed()[0]; ok('3l. rola pela ficha: vantagem e +6', r && r.rot === 'Carisma (Atuação) com alaúde' && r.modo === 'vant' && r.bonus === 6 && r.charId === c0.id, r && r.rot + ' ' + r.modo + ' ' + r.bonus); }

/* 4. armadilha: o botão Desarmar do mestre usa as ferramentas */
S.isMaster = true; const mudou = []; const antes = MESA_API.teste;
{ const c = {...F('ladino', 5, 'sabio', {pericias:['prestidigitacao']}), id:c0.id, ownerId:'demo-jogador', nome:c0.nome}; await store.saveCharacter(c); await w(200);
  const r = MESA_API.teste(c0.id, MESA_API.desarmar('prestidigitacao'), {cd:15, local:'Sala 1 · Desarmar', quieto:true}); ok('4a. teste do Desarmar: vantagem, +7 e CD 15', r && r.modo === 'vant' && r.bonus === 7 && r.cd === 15 && r.ok === (r.total >= 15), r && r.rot); }
/* 5. impressão e importador */
{ const c = F('druida', 1, 'marinheiro'); ok('5a. nomes do PDF em inglês', igual(FERR.deTexto("Thieves' Tools, Herbalism Kit, Pan Flute, Playing Cards, Smith's Tools").sort(), ['baralho', 'ferreiro', 'flauta_pa', 'herbalismo', 'ladrao']), FERR.deTexto("Thieves' Tools, Herbalism Kit, Pan Flute, Playing Cards, Smith's Tools").join());
  ok('5b. limpeza: só chaves que existem', igual(FERR.limpa(['lira', 'lira', '<b>', 3, null, 'xis']), ['lira']) && igual(FERR.limpa(undefined), []) && nomes({...c, ferramentas:undefined}).length === 2); }
} catch (e){ ok('erro', false, e.message + ' ' + (e.stack || '').split('\n')[1]); }
return R;
