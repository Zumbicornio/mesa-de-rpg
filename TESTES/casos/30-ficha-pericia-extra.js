/* Ficha guiada — correção do teste com iniciante: perícia extra do Humano repetida (com o antecedente ou com a classe).
   A mensagem diz qual perícia e de onde vem; a lista bloqueia as repetidas; a revisão leva à etapa certa. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clk = async s => { $q(s).click(); await w(120); };
const ir = async k => { S.draft.guia.passo = GUIA.PASSOS.findIndex(p => p.k === k); render(true); await w(100); };
const mud = async (f, v) => { const el = $q(`form [data-f="${f}"]`); el.value = v; el.dispatchEvent(new Event('change', {bubbles:true})); await w(120); };
const marca = async (k, on) => { const c = $q(`[data-skill="${k}"]`); c.checked = on; c.dispatchEvent(new Event('change', {bubbles:true})); await w(120); };
const erros = () => draftCompute(S.draft).errors;

await verComo('Jogador');
novoRascunho(); S.aba = 'minha'; S.tab = 'criar'; render(true); await w(150);
await clk('.guia-modal [data-m="guiado"]');
await ir('classe'); await clk('[data-guia="classe"][data-k="guerreiro"]');
await ir('origem'); await clk('[data-guia="antecedente"][data-k="soldado"]'); await clk('[data-guia="sug-aumentos"]');
await ir('especie'); await clk('[data-guia="especie"][data-k="humano"]');
await ir('atributos'); await clk('[data-guia="sug-atributos"]');
await ir('pericias'); await marca('percepcao', true); await marca('acrobacia', true);

/* 1. a lista da perícia extra bloqueia o que o personagem já tem */
const opt = v => $$('form [data-f="extraSkill"] option').find(o => o.value === v);
ok('1a. perícias do antecedente aparecem bloqueadas, com o motivo', opt('atletismo').disabled && /já vem do antecedente/.test(opt('atletismo').textContent));
ok('1b. perícias já escolhidas na classe aparecem bloqueadas, com o motivo', opt('percepcao').disabled && /já escolhida na classe/.test(opt('percepcao').textContent));
ok('1c. as outras ficam livres', !opt('sobrevivencia').disabled);

/* 2. o caso do teste: extra repetida com o antecedente (rascunho antigo); a mensagem diz qual e onde */
S.draft.extraSkill = 'atletismo'; render(true); await w(100);
const e1 = erros().find(e => /perícia extra/.test(e)) || '';
ok('2a. a mensagem diz qual perícia está repetida e de onde ela vem', /Atletismo/.test(e1) && /antecedente Soldado/.test(e1) && /Troque a perícia extra/.test(e1), e1);
ok('2b. a etapa Perícias mostra o problema ao lado da lista', /Atletismo já está na ficha/.test($q('form.guia').textContent));
await ir('detalhes');
const pend = $q('.guia-pend');
ok('2c. a revisão lista o que falta, com botão para a etapa certa', !!pend && /Atletismo/.test(pend.textContent) && !!pend.querySelector('[data-guia="ir"][data-k="pericias"]'));
await clk('.guia-pend [data-guia="ir"][data-k="pericias"]');
ok('2d. o botão leva para Perícias', $q('form.guia').dataset.guiaPasso === 'pericias');
await mud('extraSkill', 'sobrevivencia');
ok('2e. trocando a perícia extra, o erro some', !erros().some(e => /perícia extra/.test(e)), erros().join(' | '));

/* 3. marcar na classe a mesma perícia da extra: a extra sai com aviso, sem erro escondido */
await marca('acrobacia', false); await marca('sobrevivencia', true);
ok('3. marcar na classe a perícia que era a extra tira a extra e avisa', S.draft.extraSkill === '' && /saiu da perícia extra/.test($q('#toast').textContent) && S.draft.classSkills.includes('sobrevivencia'));
await mud('extraSkill', 'historia');

/* 4. trocar de antecedente para um que traz a perícia extra: ela sai com aviso */
await ir('origem'); await clk('[data-guia="antecedente"][data-k="sabio"]');
ok('4. antecedente novo que já traz a perícia extra (História): ela sai e o guiado avisa', S.draft.extraSkill === '' && /perícia extra \(História\) agora vem do antecedente/.test($q('.guia-avisos')?.textContent || ''));
novoRascunho();
await verComo('Mestre');
return R;
