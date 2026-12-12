/* Fase 2 do diário: botão "anotar" do mestre (mesa-diario.js). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const notas = sid => DIARIO.eventosDe(sid).filter(e => e.tipo === 'anotacao_mestre');

await verComo('Mestre');
ok('0. sem sessão, o botão flutuante não aparece', !document.getElementById('dr-fab'));
await DIARIO.iniciar('Sessão das anotações'); await w(300);
const sid = DIARIO.sessaoAtiva().id;
ok('1a. com a sessão aberta, o mestre vê o botão Anotar', !!document.getElementById('dr-fab'));

/* 1. o mestre cria uma anotação pela janela */
document.getElementById('dr-fab').click(); await w(200);
const PJ = S.chars.filter(c => c.ownerId === 'demo-jogador');
document.getElementById('dr-nota-txt').value = 'O taverneiro Bram prometeu um mapa da cripta em troca de proteção.';
document.getElementById('dr-nota-npcs').value = 'Bram, Taverna do Javali';
document.querySelector(`#dr-nota [data-drpj="${PJ[0].id}"]`).checked = true;
document.querySelector('#dr-nota [data-dra="salvar"]').click(); await w(500);
let n = notas(sid)[0];
ok('1b. a anotação vira evento anotacao_mestre da sessão', n && n.sessao === sid && n.segredo === true && /Bram prometeu/.test(n.texto) && n.autor.papel === 'mestre', n && n.texto);
ok('1c. personagens e NPCs ficam marcados', n && n.dados.personagens.length === 1 && n.dados.personagens[0].id === PJ[0].id && n.dados.npcs.join('|') === 'Bram|Taverna do Javali');
ok('1d. a janela fecha depois de salvar', !document.querySelector('#dr-nota .dr-modal'));

/* 2. importante é salvo (lido de volta do banco) */
const r2 = DIARIO.anotar({texto:'O grupo traiu a guilda dos ladrões.', importante:true, npcs:'Guilda dos ladrões'}); await w(500);
const lido = await DIARIO.lerSessao(sid);
const n2 = lido.segredos.find(e => e.id === r2.id);
ok('2. a marcação "importante" é salva', r2.ok && n2 && n2.dados.importante === true && n2.dados.origem === 'texto');

/* 3. limite de 280 caracteres */
const longo = 'x'.repeat(DIARIO.NOTA_MAX + 1);
const r3 = DIARIO.anotar({texto:longo});
ok('3a. texto acima do limite é recusado com mensagem clara', !r3.ok && /281 caracteres e o limite é 280/.test(r3.erro), r3.erro);
ok('3b. nada é gravado quando é recusado', notas(sid).length === 2);
document.getElementById('dr-fab').click(); await w(200);
document.getElementById('dr-nota-txt').value = longo; document.querySelector('#dr-nota [data-dra="salvar"]').click(); await w(200);
ok('3c. na janela, a mensagem aparece e a janela continua aberta', /limite é 280/.test(document.getElementById('dr-nota-erro').textContent) && !!document.querySelector('#dr-nota .dr-modal'));
document.querySelector('#dr-nota [data-dra="fechar"]').click(); await w(100);
const r3d = DIARIO.anotar({texto:'   '});
ok('3d. anotação vazia é recusada', !r3d.ok && /Escreva/.test(r3d.erro));

/* 4. editar e apagar (só o mestre) */
const e4 = await DIARIO.editarNota(r2.id, {texto:'O grupo traiu a guilda dos ladrões no porto.', importante:true, npcs:'Guilda dos ladrões'}); await w(300);
const n4 = notas(sid).find(e => e.id === r2.id);
ok('4a. o mestre edita a anotação', e4.ok && /no porto/.test(n4.texto) && n4.editadoEm > 0 && n4.dados.importante === true);
const r4b = DIARIO.anotar({texto:'Anotação para apagar.'}); await w(400);
const e4b = await DIARIO.apagarNota(r4b.id); await w(300);
ok('4b. o mestre apaga a anotação (some do diário)', e4b.ok && !notas(sid).some(e => e.id === r4b.id) && notas(sid).length === 2);

/* 5. jogador: não cria, não lê, não edita */
await verComo('Jogador');
ok('5a. jogador não vê o botão Anotar', !document.getElementById('dr-fab'));
const r5 = DIARIO.anotar({texto:'Tentativa do jogador.'});
ok('5b. jogador não cria anotação', !r5.ok && /Só o mestre/.test(r5.erro) && DIARIO.publicar('anotacao_mestre', {texto:'por fora'}) === '');
const lj = await DIARIO.lerSessao(sid);
ok('5c. jogador não lê as anotações', lj.erro === 'permission-denied' && !lj.publicos.some(e => e.tipo === 'anotacao_mestre') && !DIARIO.eventosDe(sid).some(e => e.tipo === 'anotacao_mestre'));
const r5d = await DIARIO.editarNota(r2.id, {texto:'mudado pelo jogador'});
let negou = false; try { await DIARIO.teste.db().doc('eventosMestre/' + sid).update({ev:{}}); } catch (e){ negou = e.code === 'permission-denied'; }
ok('5d. jogador não edita nem apaga anotações', !r5d.ok && negou && !(await DIARIO.apagarNota(r2.id)).ok);
await verComo('Mestre'); await w(200);
ok('5e. a anotação do mestre continua igual', /no porto/.test((notas(sid).find(e => e.id === r2.id) || {}).texto || ''));

/* 6. aba Diário mostra as anotações com Editar e a estrela */
S.aba = 'diario'; render(true); await w(200);
ok('6. aba Diário mostra as anotações (com estrela na importante)', document.querySelectorAll('.dr-nota-ev').length === 2 && /⭐/.test(document.querySelector('.dr-lista').textContent) && !!document.querySelector('[data-dra="editar"]'));
return R;
