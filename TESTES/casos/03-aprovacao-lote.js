/* Aprovação no fim da sessão (cenário 5 planejado da validação de 2026-12-12). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };
const base = id => S.charsRaw.find(x => x.id === id);
const minha = id => S.chars.find(x => x.id === id);
const pend = () => Object.values((S.reqDocs['demo-jogador'] || {}).items || {}).filter(i => i.status === 'pendente');

/* modo imediato continua igual */
ok('padrão é aprovação imediata', S.aprov === 'imediata');
await store.saveAprov('sessao'); await w(300);
ok('mestre liga a aprovação no fim da sessão', S.aprov === 'sessao');

await verComo('Jogador');
let c = S.chars.find(x => x.ownerId === S.myId && CLASSES[x.classe].magia);
const id = c.id, forA = base(id).atributos.FOR;

/* a edição não bloqueia: vale na ficha do jogador, o banco guarda só o aprovado */
await enviarMudanca(c, 'magia_nova', {nome:'Luz', circ:'0'}); await w(300);
ok('magia nova já aparece na ficha do jogador', minha(id).magias.some(m => m.nome === 'Luz'));
ok('ficha gravada continua só com o aprovado', !base(id).magias.some(m => m.nome === 'Luz'));
ok('fica marcada como pendente', pend().some(i => i.type === 'magia_nova'), pend().length + ' pendente(s)');

/* rolagem usa o valor efetivo */
await enviarMudanca(minha(id), 'atributo', {a1:'FOR', v1:'2'}); await w(300);
const r = rolarFicha(minha(id), 'atr:FOR', {quieto:true});
const modEf = Math.floor((forA + 2 - 10) / 2);
ok('rolagem do jogador usa o valor efetivo', r.bonus === modEf + (derive(minha(id)).ief.teste || 0), 'bônus ' + r.bonus + ', FOR efetiva ' + (forA + 2));

/* mesmo campo duas vezes: só a última pendência; voltar ao aprovado não cria pedido */
await enviarMudanca(minha(id), 'magia_nova', {nome:'Curar Ferimentos', circ:'1'}); await w(300);
const cf = minha(id).magias.find(m => m.nome === 'Curar Ferimentos');
await enviarMudanca(minha(id), 'magia_prep', {ref:cf.id, prep:'1'}); await w(300);
ok('preparar a magia pendente funciona', minha(id).magias.find(m => m.nome === 'Curar Ferimentos').prep === true);
await enviarMudanca(minha(id), 'magia_prep', {ref:cf.id, prep:'0'}); await w(300);
const preps = pend().filter(i => i.type === 'magia_prep');
ok('desfazer a mesma mudança não deixa pedido', preps.length === 0 && minha(id).magias.find(m => m.nome === 'Curar Ferimentos').prep === false, preps.length + ' pedido(s) de preparo');

/* subida de nível forma pacote com o que vem depois */
const nv0 = base(id).nivel;
await enviarMudanca(minha(id), 'nivel', {hp:'media'}); await w(300);
const okNivel = minha(id).nivel === nv0 + 1;
ok('subida de nível vale na hora', okNivel, 'nível ' + nv0 + ' → ' + minha(id).nivel);
await enviarMudanca(minha(id), 'magia_nova', {nome:'Orientação', circ:'0'}); await w(300);
const pNivel = pend().find(i => i.type === 'nivel'), pOri = pend().find(i => i.payload.nome === 'Orientação');
ok('magia depois do nível entra no pacote', !!pNivel && !!pOri && pOri.pacote === pNivel.pacote);

/* mestre: rolagem efetiva, revisão agrupada, recusar o nível recusa o pacote, aprovar tudo */
await verComo('Mestre');
ok('mestre vê a ficha aprovada', !S.chars.find(x => x.id === id).magias.some(m => m.nome === 'Luz'));
const rm = rolarFicha(S.chars.find(x => x.id === id), 'atr:FOR', {quieto:true});
ok('rolagem feita pelo mestre usa o valor efetivo', rm.bonus === r.bonus, 'bônus ' + rm.bonus);
S.aba = 'fichas'; S.tab = 'personagens'; render(true); await w(200);
const enc = [...document.querySelectorAll('[data-act="tab"][data-tab="aprovacoes"]')].find(b => b.textContent.includes('Encerrar sessão'));
ok('botão Encerrar sessão aparece', !!enc);
if (enc){ enc.click(); await w(300); }
ok('revisão agrupada por jogador', document.querySelectorAll('.lote-jog').length === 1 && !!document.querySelector('.lote-pac'), document.querySelectorAll('.lote-jog .req').length + ' cartões');
await recusarLote('demo-jogador', pNivel.id, 'teste'); await w(400);
const pos = pend();
ok('recusar o nível recusa o pacote', !pos.some(i => i.type === 'nivel' || i.payload.nome === 'Orientação'), pos.map(i => i.type).join(','));
await aprovarVarios(pendingList()); await w(600);
const fin = S.chars.find(x => x.id === id);
ok('aprovar tudo grava na ficha', fin.magias.some(m => m.nome === 'Luz') && fin.magias.some(m => m.nome === 'Curar Ferimentos') && fin.atributos.FOR === forA + 2 && fin.nivel === nv0, 'FOR ' + fin.atributos.FOR + ', nível ' + fin.nivel);
ok('nada pendente depois de aprovar', pendingList().length === 0);

/* volta ao modo imediato */
await store.saveAprov('imediata'); await w(200);
await verComo('Jogador');
await enviarMudanca(S.chars.find(x => x.id === id), 'magia_nova', {nome:'Mãos Mágicas', circ:'0'}); await w(300);
ok('no modo imediato a magia espera o mestre', !S.chars.find(x => x.id === id).magias.some(m => m.nome === 'Mãos Mágicas'));
return R;
