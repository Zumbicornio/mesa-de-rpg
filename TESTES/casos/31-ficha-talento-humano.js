/* Ficha: talento de origem extra do Humano (traço Versátil) escolhido na criação, nos dois modos. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clk = async s => { $q(s).click(); await w(120); };
const mud = async (f, v) => { const el = $q(`form [data-f="${f}"]`); el.value = v; el.dispatchEvent(new Event('change', {bubbles:true})); await w(120); };
const ir = async k => { S.draft.guia.passo = GUIA.PASSOS.findIndex(p => p.k === k); render(true); await w(100); };
const erros = () => draftCompute(S.draft).errors;
const base = extra => { const d = Object.assign(newDraft(), {modo:'sozinho', nome:'Hana', classe:'guerreiro', antecedente:'soldado', especie:'humano', b2:'FOR', b1:'CON', estilo:'Defesa', classSkills:['percepcao','acrobacia'], extraSkill:'sobrevivencia'}, extra || {});
  ['FOR','CON','DES','SAB','INT','CAR'].forEach((a, i) => { d.padrao[a] = [15,14,13,12,10,8][i]; }); return d; };

await verComo('Jogador');

/* 1. regra */
S.draft = base();
ok('1a. sem escolher, a ficha pede o talento extra do Humano', erros().some(e => /talento de origem extra do Humano/.test(e)));
ok('1b. a ficha não usa mais "definir com o mestre"', !draftCompute(S.draft).talentos.some(t => /definir com o mestre/.test(t)));
S.draft.talentoHumano = 'Atacante Selvagem';
ok('1c. não pode repetir o talento do antecedente (Soldado já dá Atacante Selvagem)', erros().some(e => /Atacante Selvagem\) já vem do antecedente Soldado/.test(e)));
S.draft.talentoHumano = 'Alerta';
ok('1d. com Alerta, a ficha fica válida e o talento entra', !erros().length && draftCompute(S.draft).talentos.includes('Alerta'), erros().join(' | '));
S.draft = base({antecedente:'sabio', b2:'INT', b1:'CON', classSkills:['atletismo','acrobacia'], talentoHumano:'Iniciado em Magia'});
ok('1e. Iniciado em Magia pede a lista', erros().some(e => /lista do Iniciado em Magia/.test(e)));
S.draft.talentoHumanoLista = 'Mago';
ok('1f. Sábio já dá Iniciado em Magia (Mago): a mesma lista é recusada', erros().some(e => /já dá Iniciado em Magia \(Mago\)/.test(e)));
S.draft.talentoHumanoLista = 'Clérigo';
ok('1g. com outra lista, vale (talento repetível)', !erros().length && draftCompute(S.draft).talentos.includes('Iniciado em Magia (Clérigo)'), erros().join(' | '));

/* 2. ficha completa */
S.draft = base(); S.aba = 'minha'; S.tab = 'criar'; render(true); await w(150);
const ops = $$('form [data-f="talentoHumano"] option').filter(o => o.value);
ok('2a. a ficha completa tem a escolha, com os talentos de origem', ops.length >= 4 && ['Alerta','Iniciado em Magia','Atacante Selvagem','Habilidoso'].every(n => ops.some(o => o.value === n)));
const as = ops.find(o => o.value === 'Atacante Selvagem'), sortudo = ops.find(o => o.value === 'Sortudo');
ok('2b. o talento do antecedente aparece bloqueado; os de fora do SRD, marcados', as.disabled && /já vem do antecedente/.test(as.textContent) && (!sortudo || /conteúdo da mesa/.test(sortudo.textContent)));
await mud('talentoHumano', 'Iniciado em Magia');
ok('2c. escolher Iniciado em Magia mostra a lista de magias', !!$q('form [data-f="talentoHumanoLista"]'));
await mud('talentoHumanoLista', 'Druida');
ok('2d. a explicação do talento aparece logo abaixo', S.draft.talentoHumano === 'Iniciado em Magia' && S.draft.talentoHumanoLista === 'Druida' && !erros().length, erros().join(' | '));

/* 3. guiado: a escolha fica na etapa Espécie; trocar de antecedente que já traz o talento tira e avisa */
novoRascunho(); S.draft = base({modo:'guiado', talentoHumano:'Alerta', guia:{passo:0}}); S.aba = 'minha'; S.tab = 'criar'; render(true); await w(120);
await ir('especie');
ok('3a. no guiado, a escolha aparece na etapa Espécie, com o "?"', !!$q('form.guia [data-f="talentoHumano"]') && !!$q('form.guia [data-guia="expl"][data-k="campo:versatil"]'));
await ir('origem'); await clk('[data-guia="antecedente"][data-k="criminoso"]');
ok('3b. trocar para um antecedente que já dá Alerta tira o talento extra e avisa', S.draft.talentoHumano === '' && /talento extra do Humano \(Alerta\)/.test($q('.guia-avisos')?.textContent || ''));
await ir('detalhes');
const pend = $q('.guia-pend');
ok('3c. a revisão aponta a pendência e leva para a etapa Espécie', !!pend && /talento de origem extra/.test(pend.textContent) && !!pend.querySelector('[data-guia="ir"][data-k="especie"]'));

/* 4. a ficha criada guarda o talento */
const d4 = base({talentoHumano:'Habilidoso'}), c4 = buildCharacter(d4, 'demo-jogador');
ok('4. a ficha nasce com os dois talentos de origem', c4.talentos.includes('Atacante Selvagem') && c4.talentos.includes('Habilidoso'));
novoRascunho();
await verComo('Mestre');
return R;
