/* Ficha guiada — Fase 1: janela "Como você quer criar seu personagem?", troca de modo sem perder nada, modo guardado na ficha. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const $q = s => document.querySelector(s);
const abrirCriar = async () => { S.aba = S.isMaster ? 'fichas' : 'minha'; S.tab = 'criar'; render(true); await w(150); };
const mudar = async (f, v) => { const el = $q(`form[data-form="criar"] [data-f="${f}"]`); if (!el) return false; el.value = v; el.dispatchEvent(new Event('change', {bubbles:true})); await w(120); return true; };
const clicar = async sel => { const b = $q(sel); if (!b) return false; b.click(); await w(150); return true; };
/* completa o que falta para a ficha ficar válida (conjunto padrão, aumentos, perícias, nome) */
const completar = d => { const r = draftCompute(d), abs = r.bgAbs.filter(Boolean); if (d.especie === 'humano' && !d.talentoHumano) d.talentoHumano = 'Alerta';
  ['FOR','DES','CON','INT','SAB','CAR'].forEach((a, i) => d.padrao[a] = [15,14,13,12,10,8][i]);
  d.bonusModo = '2-1'; d.b2 = abs[0]; d.b1 = abs[1];
  d.classSkills = r.cls.skills.filter(s => !r.bgSkills.includes(s)).slice(0, r.cls.n); d.nome = d.nome || 'Teste Guiado';
  if (ORDENS[d.classe] && !d.ordem) d.ordem = Object.keys(ORDENS[d.classe].ops)[0];
  if (LINHAGENS[d.especie] && !d.linhagem) d.linhagem = Object.keys(LINHAGENS[d.especie].ops)[0];
  if (SPECIES[d.especie].extraSkill && !d.extraSkill) d.extraSkill = SPECIES[d.especie].extraSkill.find(s => !d.classSkills.includes(s) && !r.bgSkills.includes(s));
  return draftCompute(d).errors; };

await verComo('Mestre');
novoRascunho(); await abrirCriar();

/* 1. a janela aparece ao criar e leva ao modo certo */
ok('1a. ao abrir "Criar personagem" aparece a pergunta', /Como você quer criar seu personagem\?/.test($q('#app').textContent) && !!$q('[data-guia="modo"][data-m="guiado"]') && !!$q('[data-guia="modo"][data-m="sozinho"]'));
ok('1b. a ficha completa só aparece depois da escolha', !$q('form[data-form="criar"]'));
await clicar('.guia-modal [data-m="guiado"]');
ok('1c. "Quero ajuda" abre o passo a passo na 1ª etapa', S.draft.modo === 'guiado' && $q('form.guia')?.dataset.guiaPasso === 'estilo' && /Etapa 1 de/.test($q('form.guia').textContent));
novoRascunho(); await abrirCriar(); await clicar('.guia-modal [data-m="sozinho"]');
ok('1d. "Faço sozinho" abre a ficha completa', S.draft.modo === 'sozinho' && !!$q('form[data-form="criar"]:not(.guia) [data-f="metodo"]') && !!$q('[data-guia="modo"][data-m="guiado"]'));

/* 2. sozinho → guiado no meio, sem perder nada, na etapa correspondente */
await mudar('classe', 'mago'); await mudar('antecedente', 'sabio');
const nome = $q('input[data-f="nome"]'); nome.value = 'Elara'; nome.dispatchEvent(new Event('input', {bubbles:true})); await w(80);
await clicar('[data-guia="modo"][data-m="guiado"]');
ok('2a. "Quero ajuda daqui em diante" abre o guiado', S.draft.modo === 'guiado' && !!$q('form.guia'));
ok('2b. abre na etapa que ainda falta (Espécie, depois de classe e antecedente)', $q('form.guia')?.dataset.guiaPasso === 'especie', $q('form.guia')?.dataset.guiaPasso);
ok('2c. mantém o que já foi preenchido', S.draft.classe === 'mago' && S.draft.antecedente === 'sabio' && S.draft.nome === 'Elara');
await clicar('[data-guia="volta"]'); await clicar('[data-guia="volta"]');
ok('2d. voltando, a classe escolhida continua marcada', !!$q('form.guia [data-guia="classe"][data-k="mago"].on'));

/* 3. guiado → sozinho, sem perder nada */
await clicar('[data-guia="prox"]'); await clicar('[data-guia="prox"]');
await clicar('[data-guia="especie"][data-k="anao"]');
await clicar('[data-guia="prox"]');
ok('3a. no guiado os atributos usam só o conjunto padrão', !$q('form.guia [data-f="metodo"]') && !!$q('form.guia [data-f="padrao.FOR"]'));
await mudar('padrao.INT', '15');
await clicar('[data-guia="modo"][data-m="sozinho"]');
ok('3b. "Ir para a ficha completa" leva ao modo sozinho', S.draft.modo === 'sozinho' && !!$q('form[data-form="criar"]:not(.guia)'));
ok('3c. mantém tudo (classe, antecedente, espécie, nome e atributo)', $q('[data-f="classe"]').value === 'mago' && $q('[data-f="antecedente"]').value === 'sabio' && $q('[data-f="especie"]').value === 'anao' && $q('[data-f="nome"]').value === 'Elara' && $q('[data-f="padrao.INT"]').value === '15');
await mudar('metodo', 'compra');
await clicar('[data-guia="modo"][data-m="guiado"]');
ok('3d. vindo da compra de pontos, o guiado avisa e não apaga os valores', S.draft.metodo === 'compra' && /só o conjunto padrão/.test($q('form.guia').textContent) && $q('form.guia')?.dataset.guiaPasso === 'atributos');
await clicar('[data-guia="padrao"]');
ok('3e. "Usar o conjunto padrão" troca o método', S.draft.metodo === 'padrao' && !!$q('form.guia [data-f="padrao.FOR"]'));

/* 4. o modo fica registrado na ficha */
const erros = completar(S.draft);
ok('4a. rascunho completo é válido', !erros.length, erros.join('; '));
const cg = buildCharacter(S.draft, 'demo-jogador');
ok('4b. ficha criada no guiado guarda modo "guiado"', cg.criacao && cg.criacao.modo === 'guiado' && cg.criacao.metodo === 'padrao');
const ds = clone(S.draft); ds.modo = 'sozinho';
ok('4c. ficha criada sozinho guarda modo "sozinho"', buildCharacter(ds, 'demo-jogador').criacao.modo === 'sozinho');
await verComo('Jogador');
await abrirCriar();
ok('4d. o rascunho sobrevive à troca de visão', S.draft.modo === 'guiado' && S.draft.nome === 'Elara');
const nReq = myRequests().length;
S.draft.guia = {passo: GUIA.PASSOS.length - 1}; render(true); await w(150);
$q('form.guia').requestSubmit(); await w(500);
const req = myRequests().find(r => r.type === 'criar' && r.charNome === 'Elara');
ok('4e. no fim do guiado a ficha vai para a aprovação do mestre com o modo', myRequests().length === nReq + 1 && req && req.payload.modo === 'guiado', req ? req.status : 'sem pedido');

/* 5. a janela aparece de novo no próximo personagem; o rascunho enviado some do aparelho */
await abrirCriar();
ok('5a. depois de enviar, criar outro personagem pergunta de novo', !S.draft.modo && !!$q('.guia-modal'));
ok('5b. o rascunho enviado sai do aparelho', !localStorage.getItem('mesa-rascunho'));
await clicar('.guia-modal [data-m="sozinho"]'); await mudar('classe', 'bardo');
const salvo = JSON.parse(localStorage.getItem('mesa-rascunho') || 'null');
S.draft = newDraft(); rascCarregar();
ok('5c. o rascunho em andamento é recuperado ao recarregar', S.draft.modo === 'sozinho' && S.draft.classe === 'bardo' && salvo && salvo.classe === 'bardo');
novoRascunho();
await verComo('Mestre');
return R;
