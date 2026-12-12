/* Fase 1 do diário: registro de eventos da sessão (mesa-diario.js).
   Modo demonstração: o banco de mentira do diário confere as mesmas permissões do banco real. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const evs = () => { const s = DIARIO.sessaoAtiva(); return s ? DIARIO.eventosDe(s.id) : []; };

await verComo('Mestre');
ok('0. começa sem sessão aberta', !DIARIO.sessaoAtiva());
const PJ = S.chars.filter(c => c.ownerId === 'demo-jogador'), cid = PJ[0].id;

/* 1. jogador rola uma perícia: evento rolagem com autor, perícia, resultado e bônus; abre a sessão sozinho */
await verComo('Jogador');
const r1 = rolarFicha(S.chars.find(c => c.id === cid), 'per:atletismo', {quieto:true}); await w(600);
const ses1 = DIARIO.sessaoAtiva();
ok('1a. sem sessão aberta, o primeiro evento abre uma sozinha', ses1 && ses1.auto === true, ses1 && ses1.nome);
await verComo('Mestre');
let e1 = evs().find(e => e.tipo === 'rolagem' && e.dados.rolagem === r1.id);
ok('1b. rolagem da perícia vira evento', e1 && e1.autor.papel === 'jogador' && e1.autor.id === 'demo-jogador' && e1.charId === cid && e1.dados.rot === r1.rot && e1.dados.total === r1.total && e1.dados.bonus === r1.bonus,
  e1 && e1.texto);
const arq1 = await DIARIO.lerSessao(ses1.id);
ok('1c. o app do mestre copia o evento do jogador para o arquivo da sessão', arq1.publicos.some(e => e.id === (e1 || {}).id));

/* 2. teste pedido pelo mestre numa sala: teste_solicitado + rolagem ligados ao jogador escolhido */
const d = MAS.av.gerar({tema:'caverna', tamanho:'pequena', andares:1, nivel:2, jogadores:2, ritmo:'padrao', itens:'normal', semente:'diario-1'});
const mid = await MAS.av.guardar(d); await w(300);
const r2 = MESA_API.teste(cid, 'per:investigacao', {cd:12, local:'Sala 2 · Procurar', quieto:true, mid}); await w(500);
const t2 = evs().find(e => e.tipo === 'teste_solicitado' && e.dados.rolagem === r2.id);
const e2 = evs().find(e => e.tipo === 'rolagem' && e.dados.rolagem === r2.id);
ok('2a. teste na sala: teste_solicitado ligado ao personagem', t2 && t2.charId === cid && t2.dados.cd === 12 && t2.dados.mid === mid, t2 && t2.texto);
ok('2b. teste na sala: rolagem ligada ao pedido e ao personagem', e2 && t2 && e2.dados.teste === t2.id && e2.charId === cid && e2.dados.cd === 12);
const pid = MESA_API.cmbPedir(mid, {chave:'per:percepcao', rot:'Sabedoria (Percepção)', cd:13, oculta:false, local:'Sala 1 · Procurar', sala:'Sala 1', alvos:[cid]}); await w(300);
await verComo('Jogador');
const r3 = rolarFicha(S.chars.find(c => c.id === cid), 'per:percepcao', {cd:13, pedido:pid, mid, quieto:true}); await w(600);
await verComo('Mestre');
const t3 = evs().find(e => e.tipo === 'teste_solicitado' && e.dados.pedido === pid), e3 = evs().find(e => e.tipo === 'rolagem' && e.dados.rolagem === r3.id);
ok('2c. pedido ao celular do jogador: pedido e resposta ligados', t3 && e3 && t3.dados.alvos.includes(cid) && e3.dados.pedido === pid && e3.charId === cid);

/* 3. item do banco no inventário (jogador, sem aprovação) e item removido pelo mestre */
await verComo('Jogador');
await enviarMudanca(S.chars.find(c => c.id === cid), 'item', {acao:'add', nome:'Lâmina Teste', qtd:'1'}); await w(600);
await verComo('Mestre');
const e4 = evs().find(e => e.tipo === 'item_adicionado' && e.charId === cid);
ok('3a. item do banco gera item_adicionado', e4 && e4.dados.item === 'Lâmina Teste' && e4.autor.papel === 'jogador', e4 && e4.texto);
await enviarMudanca(S.chars.find(c => c.id === cid), 'item_rem', {nome:'Lâmina Teste', qtd:'1'}); await w(400);
ok('3b. item removido gera item_removido', evs().some(e => e.tipo === 'item_removido' && e.charId === cid && e.autor.papel === 'mestre'));
const nv0 = S.chars.find(c => c.id === cid).nivel;
await enviarMudanca(S.chars.find(c => c.id === cid), 'nivel', {hp:'media'}); await w(400);
const e5 = evs().find(e => e.tipo === 'subida_nivel' && e.charId === cid);
ok('3c. subida de nível gera subida_nivel', e5 && e5.dados.nivel === nv0 + 1, e5 && e5.texto);
await aplicarPv(S.chars.find(c => c.id === cid), 'dano', 3); await w(400);
ok('3d. dano vira mudanca_ficha', evs().some(e => e.tipo === 'mudanca_ficha' && e.dados.campo === 'pv' && e.dados.n === 3));
cmbIniciar(mid, [{charId:cid, nome:PJ[0].nome}], [{nome:'Goblin Guerreiro', bonus:2, qtd:2}], {}); await w(400);
S.aba = 'masmorras'; MAS.av.abrir(mid, true); render(true); await w(300);
const salaBtn = document.querySelector('[data-act="sel"][data-i="2"]'); if (salaBtn) salaBtn.click(); await w(200);
const rev = document.querySelector('[data-act="revelar"]'); if (rev) rev.click(); await w(500);
const e6 = evs().find(e => e.tipo === 'sala_visitada' && e.dados.mid === mid);
ok('3f. sala revelada gera sala_visitada (só as novas)', e6 && e6.dados.sala === 3 && evs().filter(e => e.tipo === 'sala_visitada').length === 1, e6 ? e6.texto : (salaBtn ? '' : 'sem botão da sala') + (rev ? '' : ' sem botão revelar'));
S.aba = 'fichas'; render(true);
ok('3e. combate gera iniciativa', evs().some(e => e.tipo === 'iniciativa' && e.dados.mid === mid && e.dados.pjs.length === 1));

/* 4. tudo ligado à sessão aberta; encerrar e abrir outra */
const todos = DIARIO.eventosDe(ses1.id);
ok('4a. todos os eventos na sessão aberta', todos.length >= 9 && todos.every(e => e.sessao === ses1.id), todos.length + ' eventos');
await DIARIO.encerrar(); await w(200);
ok('4b. encerrar fecha a sessão', !DIARIO.sessaoAtiva());
const s2 = await DIARIO.iniciar('Sessão de teste'); await w(200);
rolLivre(20); await w(500);
const ev2 = DIARIO.eventosDe(s2.id);
ok('4c. sessão nova recebe só os eventos novos', ev2.length === 1 && ev2[0].tipo === 'rolagem' && s2.auto === false && DIARIO.eventosDe(ses1.id).length === todos.length);

/* 5. limpar histórico só esconde */
S.rolF = {esc:'mas'};
const antesHist = rolFeed().filter(r => r.mid === mid).length;
await rolEsconder('mas', mid); await w(300);
const html = rolHist({id:mid, nome:'x'});
ok('5a. limpar histórico esconde as rolagens da tela', antesHist > 0 && /Nenhuma rolagem/.test(html), antesHist + ' rolagens da masmorra');
ok('5b. as rolagens continuam guardadas', rolFeed().filter(r => r.mid === mid).length === antesHist);
ok('5c. os eventos continuam no diário', DIARIO.eventosDe(ses1.id).length === todos.length);
r1.mid = ''; /* rolagem de fora da masmorra continua aparecendo no histórico geral */
ok('5d. o escopo da limpeza é respeitado', /Atletismo/.test(rolHist(null)));

/* 6. segredos: rolagem oculta do mestre fica só com os mestres */
S.rolOculta = true; rolLivre(20); S.rolOculta = false; await w(500);
const sec = DIARIO.eventosDe(s2.id).find(e => e.segredo);
ok('6a. rolagem oculta do mestre é evento secreto', !!sec);
await verComo('Jogador');
const vistoJog = await DIARIO.lerSessao(s2.id);
ok('6b. jogador não lê os eventos secretos', vistoJog.erro === 'permission-denied' && !vistoJog.publicos.some(e => e.id === sec.id) && !DIARIO.eventosDe(s2.id).some(e => e.segredo));
let negou = false; try { await DIARIO.teste.db().doc('eventos/demo-mestre').set({lista:[]}); } catch (e){ negou = e.code === 'permission-denied'; }
ok('6c. jogador não grava eventos de outra pessoa', negou);
let negou2 = false; try { await DIARIO.teste.db().doc('sessoes/x').set({nome:'x'}); } catch (e){ negou2 = e.code === 'permission-denied'; }
ok('6d. jogador não cria nem muda sessões', negou2);
R['6e. outra mesa'] = 'INFO · cada mesa é um artifact com banco próprio: não há como um jogador ler o banco de outra mesa';
await verComo('Mestre');

/* 7. aba Diário abre e mostra a sessão */
S.aba = 'diario'; render(true); await w(200);
ok('7. aba Diário mostra a sessão e os eventos', /Sessão de teste/.test(document.body.textContent) && document.querySelectorAll('.dr-ev').length >= 2);
return R;
