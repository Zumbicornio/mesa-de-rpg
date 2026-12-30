/* Ficha guiada — Fase 2: passo a passo (estilo → classe → antecedente → espécie → atributos → perícias → equipamento e magias → revisão). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const abrirCriar = async () => { S.aba = S.isMaster ? 'fichas' : 'minha'; S.tab = 'criar'; render(true); await w(150); };
const clicar = async sel => { const b = $q(sel); if (!b) return false; b.click(); await w(120); return true; };
const passo = () => $q('form.guia')?.dataset.guiaPasso;
const ir = async k => { S.draft.guia.passo = GUIA.PASSOS.findIndex(p => p.k === k); render(true); await w(100); };
const G = window.MESA_GUIA_DADOS, CASTERS = ['bardo','bruxo','clerigo','druida','feiticeiro','mago','paladino','patrulheiro'];

await verComo('Jogador');
novoRascunho(); await abrirCriar(); await clicar('.guia-modal [data-m="guiado"]');
ok('0. o guiado começa pelo estilo de jogo', passo() === 'estilo' && /Etapa 1 de 8/.test($q('form.guia').textContent));

/* 1. estilo → sugestões coerentes */
const sMagia = GUIA.sugerir('magia', 2), sFrente = GUIA.sugerir('frente', 1), sCura = GUIA.sugerir('cura', 1), sLonge = GUIA.sugerir('longe', 2), sConv = GUIA.sugerir('conversa', 2);
ok('1a. "magia" sugere 2 ou 3 classes, todas conjuradoras', sMagia.length >= 2 && sMagia.length <= 3 && sMagia.every(k => CASTERS.includes(k)), sMagia.join(', '));
ok('1b. "linha de frente" sugere classes de combate corpo a corpo', sFrente.length >= 2 && sFrente.every(k => ['barbaro','guerreiro','paladino','monge'].includes(k)), sFrente.join(', '));
ok('1c. "proteger e curar" sugere Clérigo primeiro', sCura[0] === 'clerigo' && sCura.length >= 2, sCura.join(', '));
ok('1d. "de longe" e "conversa" também sugerem 2 ou 3', sLonge.includes('patrulheiro') && sConv.includes('bardo') && [sLonge, sConv].every(l => l.length >= 2 && l.length <= 3), sLonge + ' / ' + sConv);
await clicar('[data-guia="estilo"][data-k="magia"]'); await clicar('[data-guia="simples"][data-k="3"]');
const cards = $$('.guia-sug [data-guia="classe"]').map(b => b.dataset.k);
ok('1e. na tela aparecem as sugestões com uma frase cada', cards.length >= 2 && cards.every(k => CASTERS.includes(k)) && $$('.guia-sug .guia-card span').every(s => s.textContent.length > 10), cards.join(', '));

/* 2. escolher uma classe fora das sugeridas */
await clicar('[data-guia="ir"][data-k="classe"]');
ok('2a. "Ver todas as classes" mostra as 12', passo() === 'classe' && $$('form.guia [data-guia="classe"]').length >= 12);
await clicar('[data-guia="classe"][data-k="guerreiro"]');
ok('2b. dá para escolher uma classe fora das sugeridas', S.draft.classe === 'guerreiro' && !cards.includes('guerreiro') && /Mestre das armas/.test($q('.guia-det').textContent));

/* 3. antecedente: aumentos só entre os atributos listados, aplicados certo */
await clicar('[data-guia="prox"]');
ok('3a. antecedentes do SRD primeiro; os outros em "Mais opções da mesa"', passo() === 'origem' && $$('form.guia > .stack .guia-grade:not(.guia-mais .guia-grade) [data-guia="antecedente"]').length === 4 && $$('.guia-mais [data-guia="antecedente"]').length >= 12 && /conteúdo da mesa/.test($q('.guia-mais').textContent));
await clicar('[data-guia="antecedente"][data-k="soldado"]');
await clicar('[data-guia="sug-aumentos"]');
const rS = draftCompute(S.draft);
ok('3b. a sugestão para Guerreiro põe +2 em Força e +1 em Constituição (atributos do Soldado)', S.draft.b2 === 'FOR' && S.draft.b1 === 'CON' && rS.bonus.FOR === 2 && rS.bonus.CON === 1);
const ops = $$('form.guia [data-f="b2"] option').map(o => o.value).filter(Boolean);
ok('3c. só dá para escolher os atributos do antecedente', ops.length === 3 && ops.every(a => ['FOR','DES','CON'].includes(a)), ops.join(','));
await clicar('[data-guia="antecedente"][data-k="sabio"]');
ok('3d. trocar de antecedente (Soldado → Sábio) tira o +2 em Força, mantém o +1 em Constituição e avisa', !S.draft.b2 && S.draft.b1 === 'CON' && /aumentos de atributo/.test($q('.guia-avisos')?.textContent || ''));
await clicar('[data-guia="antecedente"][data-k="soldado"]'); await clicar('[data-guia="sug-aumentos"]');

/* 4. espécie e atributos: só o conjunto padrão; sugestão sem repetir */
await clicar('[data-guia="prox"]'); await clicar('[data-guia="especie"][data-k="anao"]');
ok('4a. cada espécie tem uma frase', $$('form.guia [data-guia="especie"] span').length === 9 && S.draft.especie === 'anao');
await clicar('[data-guia="prox"]');
ok('4b. no guiado só existe o conjunto padrão', passo() === 'atributos' && !$q('form.guia [data-f="metodo"]') && $$('form.guia [data-f^="padrao."]').length === 6 && $$('form.guia [data-f="padrao.FOR"] option').map(o => o.value).filter(Boolean).join(',') === '15,14,13,12,10,8');
await clicar('[data-guia="sug-atributos"]');
const vals = Object.values(S.draft.padrao).map(Number).sort((a, b) => b - a);
ok('4c. "Usar a sugestão" posiciona os 6 valores uma vez cada', vals.join(',') === '15,14,13,12,10,8' && S.draft.padrao.FOR === 15 && S.draft.padrao.CON === 14);
ok('4d. mostra o valor final com o antecedente e para que serve cada atributo', /17/.test($q('form.guia .cols6')?.textContent || '') && /mais importante para Guerreiro/.test($q('form.guia').textContent));

/* 5. pacote recomendado de cada classe respeita as regras da classe no nível 1 */
const TREINO = {barbaro:'lm', bardo:'l', bruxo:'l', clerigo:'lm', druida:'l', feiticeiro:'', guerreiro:'lmp', ladino:'l', mago:'', monge:'', paladino:'lmp', patrulheiro:'lm'};
const cat = k => /\(leve\)/.test(ARMORS[k].nome) ? 'l' : /\(média\)/.test(ARMORS[k].nome) ? 'm' : /\(pesada\)/.test(ARMORS[k].nome) ? 'p' : '';
const probs = [];
for (const k of Object.keys(G.CLASSES)){
  const d = Object.assign(newDraft(), {classe:k, antecedente:'soldado', especie:'humano', talentoHumano:'Alerta', nome:'Teste', bonusModo:'2-1', b2:'FOR', b1:'CON'});
  G.CLASSES[k].atr.forEach((a, i) => { d.padrao[a] = [15,14,13,12,10,8][i]; });
  const r0 = draftCompute(d); d.classSkills = r0.cls.skills.filter(s => !r0.bgSkills.includes(s)).slice(0, r0.cls.n); d.extraSkill = 'percepcao';
  if (ORDENS[k]) d.ordem = Object.keys(ORDENS[k].ops)[0];
  const P0 = criarPartes(d), lim = P0.pd.magia && (P0.pd.magia.truques || P0.pd.magia.preparadas) ? P0.pd.magia : null;
  GUIA.recomendado(d, lim);
  if (k === 'bruxo'){ if (!draftCompute(d).errors.some(e => /^Invocações Místicas/.test(e))) probs.push('bruxo: não cobrou a invocação'); d.escolhas = {invocacao:['Pacto do Tomo']}; }
  const P = criarPartes(d), e = P.r.errors;
  if (e.length) probs.push(k + ': ' + e.join(' '));
  [d.arma1, d.arma2].filter(Boolean).forEach(a => { if (!weaponProf(k, WEAPONS[a], {classe:k, ordem:d.ordem, talentos:P.r.talentos})) probs.push(k + ': sem proficiência com ' + a); });
  if (cat(d.armadura) && !TREINO[k].includes(cat(d.armadura))) probs.push(k + ': sem treino com ' + d.armadura);
  if (lim){ const tr = d.magias.filter(m => m.circ === 0).length, pr = d.magias.filter(m => m.circ === 1).length;
    if (tr !== lim.truques || pr !== lim.preparadas) probs.push(`${k}: magias ${tr}/${lim.truques} e ${pr}/${lim.preparadas}`); }
  else if (d.magias.length) probs.push(k + ': magias numa classe sem conjuração');
  const c = buildCharacter(d, 'demo-jogador'); if (lim && c.magias.length !== d.magias.length) probs.push(k + ': magias não entraram na ficha');
  if (c.inventario.length !== G.CLASSES[k].equip.itens.length) probs.push(k + ': itens não entraram na ficha');
}
ok('5a. pacote recomendado de todas as classes: armas, armadura e magias dentro das regras do nível 1', !probs.length, probs.join(' | '));
await ir('equip'); await clicar('[data-guia="recomendado"]');
ok('5b. no guiado, o botão preenche o equipamento do Guerreiro', S.draft.armadura === 'malha' && S.draft.arma1 === 'espada_grande' && S.draft.itens.length === 2);
await clicar('[data-guia="item-x"][data-i="0"]');
ok('5c. dá para trocar item por item', S.draft.itens.length === 1);

/* 6. voltar e mudar a classe: mantém o que vale, tira e avisa o resto */
await ir('classe'); await clicar('[data-guia="classe"][data-k="mago"]');
await ir('pericias');
await ir('equip'); await clicar('[data-guia="recomendado"]');
ok('6a. mago: magias com frase de uma linha e o limite certo', S.draft.magias.length === 7 && $$('.guia-mag label').every(l => l.querySelector('.small').textContent.length > 8));
const skMago = S.draft.classSkills = ['arcanismo', 'historia']; render(true);
await ir('classe'); await clicar('[data-guia="classe"][data-k="feiticeiro"]');
const av1 = $q('.guia-avisos')?.textContent || '';
ok('6b. Mago → Feiticeiro: magias que valem ficam, as que passam do limite saem com aviso', S.draft.magias.filter(m => m.circ === 1).length === 2 && S.draft.magias.some(m => m.nome === 'Mísseis Mágicos' || /Míssil|Mísseis/.test(m.nome)) && /acima do limite/.test(av1), av1);
ok('6c. a perícia que vale para a classe nova fica (Arcanismo); a outra sai com aviso', S.draft.classSkills.includes('arcanismo') && !S.draft.classSkills.includes('historia') && /História/.test(av1));
ok('6d. avisa que o equipamento era de outra classe', /equipamento foi escolhido para Mago/.test(av1));
await clicar('[data-guia="classe"][data-k="guerreiro"]');
ok('6e. Feiticeiro → Guerreiro: as magias saem e o aviso diz quais', S.draft.magias.length === 0 && /Magias que não valem para Guerreiro/.test($q('.guia-avisos')?.textContent || ''));
await clicar('[data-guia="prox"]');
ok('6f. o aviso some ao seguir para a próxima etapa', !$q('.guia-avisos'));

/* 7. revisão e envio para a aprovação do mestre */
await ir('equip'); await clicar('[data-guia="recomendado"]');
S.draft.classSkills = []; const rr = draftCompute(S.draft); S.draft.classSkills = rr.cls.skills.filter(s => !rr.bgSkills.includes(s)).slice(0, rr.cls.n); S.draft.extraSkill = 'percepcao';
await ir('detalhes');
const nm = $q('form.guia input[data-f="nome"]'); nm.value = 'Brom'; nm.dispatchEvent(new Event('input', {bubbles:true}));
const ap = $q('#guia-aparencia'); ap.value = 'barba trançada'; ap.dispatchEvent(new Event('input', {bubbles:true})); render(true); await w(100);
ok('7a. a revisão resume o personagem em linguagem simples', /Brom<\/b>: Guerreiro, Anão, antecedente Soldado/.test($q('.guia-resumo').innerHTML) && /Mestre das armas/.test($q('.guia-resumo').textContent), $q('.guia-resumo').textContent.trim().slice(0, 160));
ok('7b. a ficha está válida', !draftCompute(S.draft).errors.length && !$q('form.guia .guia-rev .err'), draftCompute(S.draft).errors.join('; '));
const n0 = myRequests().length;
$q('form.guia').requestSubmit(); await w(500);
const req = myRequests().find(r => r.type === 'criar' && r.charNome === 'Brom');
ok('7c. "Enviar" coloca a ficha na fila de aprovação do mestre', myRequests().length === n0 + 1 && req && req.status === 'pendente' && req.payload.modo === 'guiado');
await verComo('Mestre');
const item = pendingList().find(i => i.type === 'criar' && i.charNome === 'Brom');
const okAprov = item && await approve(item.owner, item.id); await w(400);
const brom = S.chars.find(c => c.nome === 'Brom');
ok('7d. aprovada, a ficha nasce com equipamento, itens, notas e o modo guiado', okAprov && brom && brom.armadura === 'malha' && brom.inventario.length === 2 && /barba trançada/.test(brom.notas) && brom.criacao.modo === 'guiado');
return R;
