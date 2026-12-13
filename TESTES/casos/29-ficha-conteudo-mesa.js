/* Ficha guiada — Fase 6: conteúdo privado da mesa no Homebrew (antecedente, espécie; descrição simples com rascunho da IA simulada),
   que aparece na criação de ficha marcado como conteúdo da mesa e na aprovação. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clicar = async sel => { const b = $q(sel); if (!b) return false; b.click(); await w(200); return true; };
const HS = HB._S;
const abrirHb = async () => { S.aba = 'homebrew'; render(true); await w(150); };
let chamadas = 0;
HB.iaTeste(Object.assign(async (p, op) => { chamadas++; return {text:'Um viajante que cresceu entre caravanas do deserto. Exemplo: ele encontra água onde ninguém mais acha.'}; }, {json: async () => ({})}));

await verComo('Mestre');
await abrirHb();

/* 1. o mestre cadastra um antecedente (com aviso de conteúdo privado) */
await clicar('[data-act="hb-novo"]'); await clicar('[data-act="hb-tipo"][data-t="antecedente"]');
ok('1a. o Homebrew tem os tipos Antecedente e Espécie', !!$q('[data-act="hb-tipo"][data-t="antecedente"]') && !!$q('[data-act="hb-tipo"][data-t="especie"]'));
ok('1b. o formulário avisa que o conteúdo é privado da mesa', /Conteúdo privado desta mesa/.test(($q('.hb-priv') || {}).textContent || ''));
await clicar('[data-act="hb-manual"]');
Object.assign(HS.rev, {nome:'Nômade das Dunas', original:'Dune Nomad', atributos:['DES','CON','SAB'], pericias:['sobrevivencia','percepcao'], talento:'Alerta', equipamento:'Odre, tenda, 50 PO'});
HS.rev.fonte.nome = 'Criação do mestre'; render(true); await w(100);
ok('1c. a revisão tem o campo "Descrição simples" e o aviso', !!$q('#hb-r-descSimples') && !!$q('.hb-priv'));

/* 2. rascunho da IA: fica como rascunho até o mestre usar e salvar */
await clicar('[data-act="hb-desc-ia"]'); await w(200);
ok('2a. a IA (simulada) devolve um rascunho, que não vai para o campo sozinho', chamadas === 1 && /caravanas do deserto/.test(HS.rev.descIa || '') && !HS.rev.descSimples && /Rascunho da IA \(ainda não salvo\)/.test($q('.hb-rasc')?.textContent || ''));
await clicar('[data-act="hb-desc-usar"]');
ok('2b. "Usar este rascunho" coloca o texto no campo para revisar', /caravanas do deserto/.test(HS.rev.descSimples) && !HS.rev.descIa);
HS.rev.descSimples = HS.rev.descSimples.replace('Um viajante', 'Uma pessoa viajante'); /* o mestre revisa */
await clicar('[data-act="hb-salvar"]'); await w(300);
const ant = Object.values(HS.lista).find(x => x.tipo === 'antecedente' && x.nome === 'Nômade das Dunas');
ok('2c. salvo, o texto revisado fica no catálogo', ant && /Uma pessoa viajante/.test(ant.descSimples), HS.erro || '');
const kAnt = ant ? hbClasseKey(ant.id) : '';
ok('2d. o antecedente entra nas regras da Mesa', BACKGROUNDS[kAnt] && BACKGROUNDS[kAnt].nome === 'Nômade das Dunas' && BACKGROUNDS[kAnt].abs.join() === 'DES,CON,SAB' && BACKGROUNDS[kAnt].hb);

/* rascunho descartado não é salvo */
await clicar('[data-act="hb-novo"]'); await clicar('[data-act="hb-tipo"][data-t="especie"]'); await clicar('[data-act="hb-manual"]');
Object.assign(HS.rev, {nome:'Povo-Coruja', original:'Owlfolk', tamanho:'Pequeno', desl:'30', tracosTxt:'Visão noturna. Enxerga no escuro até 18 m.\nVoo curto. Pode planar ao cair, sem sofrer dano de queda.'});
HS.rev.fonte.nome = 'Criação do mestre'; render(true); await w(100);
await clicar('[data-act="hb-desc-ia"]'); await w(200);
await clicar('[data-act="hb-salvar"]'); await w(300);
const esp = Object.values(HS.lista).find(x => x.tipo === 'especie' && x.nome === 'Povo-Coruja');
ok('2e. salvar sem usar o rascunho não guarda o texto da IA', esp && !esp.descSimples && chamadas === 2, HS.erro || '');
const kEsp = esp ? hbClasseKey(esp.id) : '';
ok('2f. a espécie entra nas regras, com os traços', SPECIES[kEsp] && SPECIES[kEsp].tracos.join('|') === 'Visão noturna|Voo curto' && /planar/.test((RULES[ruleKey('Voo curto')] || [])[1] || ''));
await clicar('[data-act="hb-filtro"][data-f="antecedentes"]');
ok('2g. o catálogo filtra por antecedentes e mostra a descrição simples', $$('.hb-card').length === 1 && /Com descrição simples/.test($q('.hb-card').textContent));

/* 3. aparece na criação de ficha desta mesa, marcado como conteúdo da mesa */
await verComo('Jogador');
novoRascunho(); S.aba = 'minha'; S.tab = 'criar'; render(true); await w(150);
await clicar('.guia-modal [data-m="guiado"]'); S.draft.guia.passo = 2; render(true); await w(100);
const card = $q(`.guia-mais [data-guia="antecedente"][data-k="${kAnt}"]`);
ok('3a. no guiado, o antecedente aparece em "Mais opções da mesa", marcado e com a descrição simples', !!card && /conteúdo da mesa/.test(card.textContent) && /Uma pessoa viajante/.test(card.textContent));
await clicar(`[data-guia="expl"][data-k="antecedente:${kAnt}"]`);
ok('3b. "O que isso significa?" mostra a descrição do mestre, sem chamar a IA', /Uma pessoa viajante/.test($q('.guia-expl')?.textContent || '') && /descrição escrita pelo mestre/.test($q('.guia-expl').textContent) && chamadas === 2);
await clicar('[data-guia="expl-x"]');
S.draft.guia.passo = 3; render(true); await w(100);
const cEsp = $q(`[data-guia="especie"][data-k="${kEsp}"]`);
ok('3c. a espécie aparece no guiado, marcada', !!cEsp && /conteúdo da mesa/.test(cEsp.textContent));
await clicar('[data-guia="modo"][data-m="sozinho"]');
const op = $$('form [data-f="antecedente"] option').find(o => o.value === kAnt), opE = $$('form [data-f="especie"] option').find(o => o.value === kEsp);
ok('3d. na ficha completa, os dois aparecem marcados como conteúdo da mesa', op && /conteúdo da mesa/.test(op.textContent) && opE && /conteúdo da mesa/.test(opE.textContent));

/* 4. o jogador não cadastra nem edita */
ok('4a. o jogador não tem a aba Homebrew', !abas().some(x => x[0] === 'homebrew'));
HS.rev = {tipo:'antecedente', nome:'Pirata', original:'', atributos:['FOR','DES','CON'], pericias:['atletismo','percepcao'], talento:'Alerta', equipamento:'', descSimples:'', fonte:{nome:'x', pagina:'', link:'', certeza:'', como:''}};
const nAntes = Object.keys(HS.lista).length, abaAntes = S.aba;
S.aba = 'homebrew'; const fake = document.createElement('button'); fake.dataset.act = 'hb-salvar'; document.body.appendChild(fake); fake.click(); await w(200); fake.remove(); S.aba = abaAntes;
ok('4b. mesmo forçando o botão de salvar, o jogador é recusado', Object.keys(HS.lista).length === nAntes && /Só o mestre/.test(HS.erro));
HS.rev = null; HS.erro = ''; HS.tela = 'catalogo';

/* 5. ficha com conteúdo da mesa: marcada na aprovação */
novoRascunho(); S.draft = Object.assign(newDraft(), {modo:'sozinho', nome:'Kaia', classe:'ladino', antecedente:kAnt, especie:kEsp});
['FOR','DES','CON','INT','SAB','CAR'].forEach((a, i) => { S.draft.padrao[a] = [8,15,14,12,13,10][i]; });
const r5 = draftCompute(S.draft); S.draft.b2 = 'DES'; S.draft.b1 = 'CON'; S.draft.classSkills = r5.cls.skills.filter(s => !r5.bgSkills.includes(s)).slice(0, r5.cls.n);
ok('5a. ficha com antecedente e espécie da mesa é válida', !draftCompute(S.draft).errors.length, draftCompute(S.draft).errors.join('; '));
S.aba = 'minha'; S.tab = 'criar'; render(true); await w(100); $q('form[data-form="criar"]').requestSubmit(); await w(500);
await verComo('Mestre');
S.aba = 'fichas'; S.tab = 'aprovacoes'; render(true); await w(150);
const cartao = $$('.req').find(c => c.textContent.includes('Kaia'));
ok('5b. a aprovação marca o conteúdo da mesa usado', !!cartao && /Antecedente Nômade das Dunas \(Homebrew\)/.test(cartao.textContent) && /Espécie Povo-Coruja \(Homebrew\)/.test(cartao.textContent));
const it = pendingList().find(i => i.charNome === 'Kaia'); await approve(it.owner, it.id); await w(300);
const kaia = S.chars.find(c => c.nome === 'Kaia');
ok('5c. aprovada, a ficha tem os traços da espécie da mesa', kaia && derive(kaia).tracos.includes('Voo curto') && derive(kaia).sp.nome === 'Povo-Coruja');

/* 6. privado da mesa: outra mesa (outro catálogo) não tem; a ficha exportada não leva o texto */
const html = sheetHtml(kaia);
ok('6a. a ficha exportada leva só os nomes, sem o texto do conteúdo da mesa', /Voo curto/.test(html) && !/planar ao cair/.test(html) && !/Uma pessoa viajante/.test(html));
const docs = Object.values(HS.lista);
aplicarHbRegras([]); /* o que outra mesa, com o próprio catálogo (vazio), aplica */
ok('6b. em outra mesa, com outro catálogo, o antecedente não existe', !Object.keys(BACKGROUNDS).includes(kAnt) && !Object.keys(SPECIES).includes(kEsp) && !RULES[ruleKey('Voo curto')]);
ok('6c. a ficha antiga não quebra se o conteúdo sair do catálogo', /saiu do Homebrew/.test(BACKGROUNDS[kAnt].nome) && !!derive(kaia));
aplicarHbRegras(docs);
ok('6d. de volta ao catálogo desta mesa, tudo reaparece', BACKGROUNDS[kAnt].nome === 'Nômade das Dunas' && SPECIES[kEsp].nome === 'Povo-Coruja');
HB.iaTeste(null);
return R;
