/* Ficha guiada — Fase 5: tela de aprovação (modo, método, valores, rolagens com data e hora, conteúdo da mesa), recusar com comentário e
   corrigir sem perder nada, liberar nova rolagem. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const ABS = ['FOR','DES','CON','INT','SAB','CAR'];
const completar = d => { const r = draftCompute(d), abs = r.bgAbs.filter(Boolean); if (d.especie === 'humano' && !d.talentoHumano) d.talentoHumano = 'Alerta'; d.bonusModo = '2-1'; d.b2 = abs[0]; d.b1 = abs[1];
  d.classSkills = r.cls.skills.filter(s => !r.bgSkills.includes(s)).slice(0, r.cls.n); d.extraSkill = 'percepcao'; d.estilo = 'Defesa'; };
const enviar = async () => { S.aba = 'minha'; S.tab = 'criar'; render(true); await w(120); $q('form[data-form="criar"]').requestSubmit(); await w(500); };
const cartao = nome => { S.aba = 'fichas'; S.tab = 'aprovacoes'; render(true); return $$('.req').find(c => c.textContent.includes(nome)); };

await verComo('Jogador');
const eu = S.myId;

/* ficha A: modo sozinho, rolagem no app, antecedente fora do SRD (Andarilho, talento Sortudo) */
novoRascunho(); S.draft = Object.assign(newDraft(), {modo:'sozinho', nome:'Ana Rolagem', classe:'guerreiro', antecedente:'andarilho', especie:'humano'});
await rolAtrRolar(); await w(200);
const conjA = S.draft.rolagem; ABS.forEach((a, i) => { S.draft.rolados[a] = String(i); }); completar(S.draft);
ok('0a. ficha A válida', !draftCompute(S.draft).errors.length, draftCompute(S.draft).errors.join('; '));
await enviar();
/* ficha B: modo guiado, conjunto padrão, só SRD */
novoRascunho(); S.draft = Object.assign(newDraft(), {modo:'guiado', nome:'Bia Guiada', classe:'clerigo', antecedente:'acolito', especie:'anao', ordem:'protetor'});
ABS.forEach((a, i) => { S.draft.padrao[a] = [15,14,13,12,10,8][i]; }); completar(S.draft);
await enviar();
ok('0b. as duas fichas foram para a aprovação', myRequests().filter(r => r.type === 'criar' && r.status === 'pendente').length >= 2);

/* 1. tela de aprovação */
await verComo('Mestre');
const cA = cartao('Ana Rolagem'), tA = cA ? cA.textContent : '';
ok('1a. mostra o modo de criação', /Criada no modo sozinho/.test(tA));
ok('1b. mostra o método e os valores (método + antecedente = final)', /Rolagem no app \(4d6, descartando o menor\)/.test(tA) && ABS.every(a => new RegExp(a + ' \\d+( \\+\\d)? = \\d+').test(tA)));
const quando = new Date(conjA.at).toLocaleString('pt-BR', {dateStyle:'short', timeStyle:'short'});
ok('1c. mostra os dados rolados com data e hora, e que conferem com o registro do app', tA.includes(quando) && conjA.vals.every(v => tA.includes(String(v.t))) && !!cA.querySelector('.aprov-rol s') && /confere com o registro do app/.test(tA), quando);
ok('1d. marca o conteúdo da mesa usado', /Conteúdo da mesa usado/.test(tA) && /Antecedente Andarilho/.test(tA) && /Talento de origem Sortudo/.test(tA));
const tB = (cartao('Bia Guiada') || {}).textContent || '';
ok('1e. ficha guiada com só SRD: modo guiado, conjunto padrão, sem conteúdo da mesa', /Criada no modo guiado/.test(tB) && /Conjunto padrão/.test(tB) && /Só conteúdo do SRD/.test(tB) && !/Conteúdo da mesa usado/.test(tB));
const tC = (() => { const p = {...newDraft(), classe:'mago', antecedente:'sabio', subclasse:'Ilusionista', nivel:3}; return conteudoMesa(p).join(' | '); })();
ok('1f. subclasse fora do SRD também é marcada (Evocador não)', /Subclasse Ilusionista/.test(tC) && !conteudoMesa({...newDraft(), classe:'mago', antecedente:'sabio', subclasse:'Evocador'}).length, tC);

/* 2. liberar nova rolagem pelo cartão */
cartao('Ana Rolagem').querySelector('[data-act="atr-liberar"]').click(); await w(300);
ok('2a. o botão "Liberar nova rolagem" libera uma rolagem', rolAtrDe(eu).liberadas === 1 && /1 liberada/.test(cartao('Ana Rolagem').textContent));

/* 3. recusar com comentário */
const card = cartao('Ana Rolagem'), inp = card.querySelector('.rej-motivo');
ok('3a. o cartão tem o campo de comentário', !!inp);
inp.value = 'Role os atributos de novo, liberei para você.'; card.querySelector('[data-act="reject"]').click(); await w(400);
await verComo('Jogador');
const rej = myRequests().find(r => r.charNome === 'Ana Rolagem');
ok('3b. a ficha volta ao jogador recusada, com o comentário', rej && rej.status === 'rejeitado' && rej.motivoRejeicao === 'Role os atributos de novo, liberei para você.');
S.aba = 'minha'; S.tab = 'solicitacoes'; render(true); await w(100);
const mine = $$('.req').find(c => c.textContent.includes('Ana Rolagem'));
ok('3c. o comentário aparece em "Minhas solicitações", com "Corrigir e reenviar"', !!mine && /Role os atributos de novo/.test(mine.textContent) && !!mine.querySelector('[data-act="criar-reabrir"]'));
mine.querySelector('[data-act="criar-reabrir"]').click(); await w(400);
ok('3d. "Corrigir e reenviar" volta com tudo preenchido', S.tab === 'criar' && S.draft.nome === 'Ana Rolagem' && S.draft.antecedente === 'andarilho' && S.draft.rolagem && S.draft.rolagem.id === conjA.id && S.draft.rolados.FOR === '0');
ok('3e. o comentário do mestre aparece no topo da ficha', /devolveu esta ficha/.test($q('#app').textContent) && /Role os atributos de novo/.test($q('#app').textContent));
ok('3f. a rolagem usada volta a valer (não abre rolagem livre sem o mestre)', rolAtrDe(eu).hist.find(x => x.id === conjA.id).status === 'livre');

/* 4. com a liberação, o jogador rola mais uma vez; as duas rolagens ficam no histórico */
await rolAtrRolar(); await w(200);
const conjA2 = S.draft.rolagem;
ok('4a. rolou mais uma vez', conjA2.id !== conjA.id && rolAtrDe(eu).liberadas === 0);
ok('4b. as duas rolagens estão no histórico', S.rolls.filter(r => r.atrConj === conjA.id).length === 6 && S.rolls.filter(r => r.atrConj === conjA2.id).length === 6);
await rolAtrRolar(); ok('4c. e trava de novo', S.draft.rolagem.id === conjA2.id);
ABS.forEach((a, i) => { S.draft.rolados[a] = String(i); });
await enviar();
ok('4d. reenviada, volta para a fila do mestre', myRequests().filter(r => r.charNome === 'Ana Rolagem' && r.status === 'pendente').length === 1);
await verComo('Mestre');
const t4 = cartao('Ana Rolagem').textContent;
ok('4e. o mestre vê as duas rolagens, com a primeira marcada como trocada', /trocada por uma nova rolagem/.test(t4) && /usada nesta ficha/.test(t4) && conjA2.vals.every(v => t4.includes(String(v.t))));
const item = pendingList().find(i => i.charNome === 'Ana Rolagem');
const aprovou = await approve(item.owner, item.id); await w(300);
const ana = S.chars.find(c => c.nome === 'Ana Rolagem');
ok('4f. aprovada, a ficha nasce com os atributos da nova rolagem', aprovou && ana && ana.criacao.metodo === 'rolagem' && ABS.every((a, i) => ana.atributos[a] - (draftCompute(item.payload).bonus[a] || 0) === conjA2.vals[i].t));
return R;
