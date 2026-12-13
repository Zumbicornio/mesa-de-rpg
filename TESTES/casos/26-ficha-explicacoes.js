/* Ficha guiada — Fase 3: botão "O que isso significa?" (explicações prontas sem IA; IA simulada para conteúdo da mesa; falha mostra a descrição cadastrada). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const abrirCriar = async () => { S.aba = S.isMaster ? 'fichas' : 'minha'; S.tab = 'criar'; render(true); await w(150); };
const clicar = async sel => { const b = $q(sel); if (!b) return false; b.click(); await w(150); return true; };
const modal = () => $q('.guia-expl'), fechar = async () => { await clicar('[data-guia="expl-x"]'); };
const E = window.MESA_GUIA_DADOS.EXPLICA;
let chamadas = 0, ultimoPrompt = '';
GUIA.explLimpar();
GUIA.iaTeste(async p => { chamadas++; ultimoPrompt = p; return 'Explicação: Cavaleiro que grava runas mágicas na armadura.\nExemplo: Antes da luta, ele ativa uma runa e fica mais resistente.\nPara quem: Costuma agradar quem gosta de lutar na frente com um toque de magia.'; });

await verComo('Jogador');
novoRascunho(); await abrirCriar(); await clicar('.guia-modal [data-m="guiado"]');

/* 1. o botão explica a opção certa */
ok('1a. cada etapa tem o botão "O que isso significa?"', !!$q('form.guia h3 [data-guia="expl"][data-k="etapa:estilo"]') && /O que isso significa/.test($q('form.guia h3 .guia-qb').getAttribute('aria-label')));
await clicar('form.guia h3 [data-guia="expl"]');
ok('1b. explica a etapa com um exemplo de jogo', !!modal() && modal().textContent.includes(E['etapa:estilo'][0]) && /Exemplo:/.test(modal().textContent));
await fechar();
await clicar('[data-guia="ir"][data-k="classe"]');
ok('1c. cada classe tem o seu botão', $$('form.guia .guia-cw [data-guia="expl"][data-k^="classe:"]').length >= 12);
await clicar('[data-guia="expl"][data-k="classe:mago"]');
ok('1d. o "?" do Mago explica o Mago (e não a classe marcada)', /Mago/.test($q('#guia-expl-t').textContent) && modal().textContent.includes(E['classe:mago'][0]) && modal().textContent.includes(E['classe:mago'][2]) && S.draft.classe !== 'mago');
ok('1e. não diz qual é a melhor opção', !/melhor (opção|escolha|classe)/i.test(modal().textContent));
await fechar();
ok('1f. fechar tira a janela', !modal());
await clicar('[data-guia="expl"][data-k="classe:ladino"]');
document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape'})); await w(120);
ok('1g. Esc também fecha', !modal());

/* 2. explicações prontas: nenhuma chamada à IA */
const chaves = ['etapa:classe', 'classe:guerreiro', 'especie:anao', 'antecedente:soldado', 'antecedente:nobre', 'atributo:FOR', 'campo:metodo'];
for (const k of chaves){ GUIA.abrirExpl(k); await w(60); }
GUIA.abrirExpl('magia:Mísseis Mágicos'); await w(80);
ok('2a. explicações prontas não chamam a IA', chamadas === 0 && GUIA.explStats().chamadas === 0);
ok('2b. magia mostra o resumo de uma frase', /Mísseis Mágicos/.test($q('#guia-expl-t')?.textContent || '') && /sempre acertam/.test(modal()?.textContent || ''));
await fechar();
const faltam = [...Object.keys(window.MESA_GUIA_DADOS.CLASSES).map(k => 'classe:' + k), ...Object.keys(SPECIES).map(k => 'especie:' + k), ...Object.keys(BACKGROUNDS).map(k => 'antecedente:' + k), ...AB.map(a => 'atributo:' + a), ...GUIA.PASSOS.map(p => 'etapa:' + p.k)].filter(k => !E[k]);
ok('2c. todas as classes, espécies, antecedentes, atributos e etapas do livro têm explicação pronta', !faltam.length, faltam.join(', '));

/* 3. conteúdo da mesa sem texto pronto: IA (simulada) a partir da descrição cadastrada; guardada para a próxima vez */
CLASSES.hb_teste_runas = {nome:'Cavaleiro Rúnico', dado:10, saves:['FOR','CON'], n:2, skills:['atletismo','historia'], magia:null, feats:[[1,'Runas','Grava runas que dão proteção por um minuto.']]};
GUIA.abrirExpl('classe:hb_teste_runas'); await w(200);
ok('3a. conteúdo da mesa chama a IA uma vez e mostra a explicação', chamadas === 1 && /grava runas mágicas/.test(modal().textContent) && /Exemplo:/.test(modal().textContent) && /gerada pela IA/.test(modal().textContent));
ok('3b. o pedido à IA leva a descrição cadastrada e proíbe dizer qual é a melhor', /Cavaleiro Rúnico/.test(ultimoPrompt) && /Grava runas/.test(ultimoPrompt) && /não diga que é a melhor/.test(ultimoPrompt));
await fechar(); GUIA.abrirExpl('classe:hb_teste_runas'); await w(150);
ok('3c. abrir de novo usa a explicação guardada, sem chamar a IA', chamadas === 1 && /grava runas mágicas/.test(modal().textContent));
await fechar();

/* 4. falha da IA: mostra a descrição cadastrada sem quebrar a tela */
GUIA.explLimpar(); chamadas = 0;
GUIA.iaTeste(async () => { chamadas++; throw Object.assign(new Error('falhou'), {code:'rate_limited'}); });
GUIA.abrirExpl('classe:hb_teste_runas'); await w(200);
ok('4a. com a IA falhando, aparece a descrição cadastrada', chamadas === 1 && /Não deu para gerar/.test(modal().textContent) && /Classe da mesa: Cavaleiro Rúnico/.test(modal().textContent) && /Grava runas/.test(modal().textContent));
ok('4b. a tela continua funcionando', !!$q('form.guia') && !!$q('[data-guia="prox"]'));
await fechar();
GUIA.iaTeste(async () => { chamadas++; return ''; });
GUIA.abrirExpl('classe:hb_teste_runas'); await w(200);
ok('4c. resposta vazia da IA também cai na descrição cadastrada', /Não deu para gerar/.test(modal().textContent));
await fechar();
delete CLASSES.hb_teste_runas;

/* 5. no modo sozinho, cada campo da ficha tem o botão */
await clicar('[data-guia="modo"][data-m="sozinho"]');
const campos = ['etapa:especie', 'etapa:classe', 'etapa:origem', 'campo:nome', 'campo:metodo', 'campo:bonus', 'campo:armadura', 'campo:arma', 'campo:ouro', 'campo:historia', 'campo:pericias', 'atributo:FOR', 'atributo:CAR'];
const sem = campos.filter(k => !$q(`form[data-form="criar"]:not(.guia) [data-guia="expl"][data-k="${k}"]`));
ok('5a. no modo sozinho os campos têm o botão', !sem.length, sem.join(', '));
await clicar('form[data-form="criar"] [data-guia="expl"][data-k="campo:metodo"]');
ok('5b. o botão funciona no modo sozinho', !!modal() && modal().textContent.includes(E['campo:metodo'][0]));
await fechar();
await clicar('form[data-form="criar"] [data-guia="expl"][data-k="etapa:especie"]');
ok('5c. no campo Espécie, mostra também a escolha atual', /Sua escolha: Humano/.test(modal().textContent) && modal().textContent.includes(E['especie:humano'][0]));
await fechar();
ok('5d. abrir explicações não mudou nada na ficha', S.draft.modo === 'sozinho' && S.draft.especie === 'humano');
GUIA.iaTeste(null); GUIA.explLimpar(); novoRascunho();
await verComo('Mestre');
return R;
