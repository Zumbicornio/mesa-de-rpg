/* Sessão de ponta a ponta (cenário 6 da validação), numa execução só, com a aprovação no fim da sessão.
   Modo demonstração: um mestre e um jogador (com as fichas de exemplo), não 5 jogadores. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };

/* 1. mesa: o mestre liga a aprovação no fim da sessão */
await store.saveAprov('sessao'); await w(200);
const PJ = S.chars.filter(c => c.ownerId === 'demo-jogador');
ok('1. mesa com jogador e fichas', PJ.length >= 2, PJ.map(c => c.nome).join(', '));

/* 2. jogador pega uma arma do banco de itens (Homebrew) */
await verComo('Jogador');
const cid = (PJ.find(c => CLASSES[c.classe].magia) || PJ[0]).id;
await enviarMudanca(S.chars.find(x => x.id === cid), 'item', {acao:'add', nome:'Lâmina Teste', qtd:'1'}); await w(300);
let c = S.chars.find(x => x.id === cid);
ok('2. item do banco no inventário, com id, e como ataque', c.inventario.some(i => i.hb === 'i-teste-ab12') && derive(c).ataques.some(a => String(a.base).startsWith('hb:')));

/* 3. mestre abre uma masmorra e pede Percepção ao jogador */
await verComo('Mestre');
const d = MAS.av.gerar({tema:'caverna', tamanho:'pequena', andares:1, nivel:2, jogadores:2, ritmo:'padrao', itens:'normal', semente:'ponta-a-ponta'});
const mid = await MAS.av.guardar(d); await w(300);
const r = MESA_API.teste(cid, 'per:percepcao', {cd:13, local:'Sala 2 · Procurar', quieto:true, mid});
const esperado = derive(efetiva(S.chars.find(x => x.id === cid))).skills.find(s => s.k === 'percepcao').v;
ok('3. teste de Percepção com o bônus da ficha', r && r.bonus === esperado && r.cd === 13 && r.mid === mid, 'bônus ' + (r && r.bonus) + ', ficha ' + esperado);

/* 4. iniciativa: mestre começa, monstros rolam, jogador rola, fila em ordem */
cmbIniciar(mid, PJ.map(p => ({charId:p.id, nome:p.nome})), [{nome:'Goblin Guerreiro', bonus:MAS.monstro('Goblin Warrior').ini, qtd:2}], {}); await w(300);
await verComo('Jogador');
PJ.forEach(p => rolarFicha(S.chars.find(x => x.id === p.id), 'ini', {quieto:true, mid}));
await verComo('Mestre');
const o = cmbOrdem(cmbDoc(mid), mid);
const ordenada = o.com.every((x, i) => i === 0 || o.com[i - 1].total >= x.total);
ok('4. iniciativa: todos na fila, em ordem', o.sem.length === 0 && o.com.length === PJ.length + 1 && ordenada, o.com.map(x => x.nome + ' ' + x.total).join(' > '));

/* 5. jogador sobe de nível e escolhe uma magia nova (fica pendente, já vale na ficha) */
await verComo('Jogador');
const nv0 = S.charsRaw.find(x => x.id === cid).nivel;
await enviarMudanca(S.chars.find(x => x.id === cid), 'nivel', {hp:'media'}); await w(300);
await enviarMudanca(S.chars.find(x => x.id === cid), 'magia_nova', {nome:'Orientação', circ:'0'}); await w(300);
c = S.chars.find(x => x.id === cid);
ok('5. nível e magia já valem na ficha do jogador', c.nivel === nv0 + 1 && c.magias.some(m => m.nome === 'Orientação'));

/* 6. mestre encerra a sessão e aprova tudo */
await verComo('Mestre');
S.aba = 'fichas'; S.tab = 'aprovacoes'; render(true); await w(200);
ok('6. revisão mostra o pacote da subida de nível', !!document.querySelector('.lote-pac'));
await aprovarVarios(pendingList()); await w(600);

/* consistência no final */
const f = S.chars.find(x => x.id === cid);
ok('fim: ficha gravada com nível e magia', f.nivel === nv0 + 1 && f.magias.some(m => m.nome === 'Orientação'), 'nível ' + f.nivel);
ok('fim: inventário mantém o item do banco', f.inventario.some(i => i.hb === 'i-teste-ab12'));
ok('fim: nada pendente', pendingList().length === 0);
const hist = rolFeed();
ok('fim: histórico tem o teste e as iniciativas, com autor', hist.some(x => x.rot && /Percep/.test(x.rot) && x.mid === mid && x.by) && hist.filter(x => x.tipo === 'iniciativa' && x.mid === mid).length >= PJ.length + 1,
  hist.length + ' rolagens');
ok('fim: ficha abre sem erro', (() => { try { abrirFicha(cid); render(true); return !!document.querySelector('.sheet'); } catch (e){ return false; } })());
return R;
