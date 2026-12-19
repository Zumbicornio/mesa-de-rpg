/* Opções de combate (painel do alvo, mesa-acoes.js), relato da mesa de 19/12: a Bruxaria da Nyx não aparecia (magia de dano extra
   nos acertos) e não havia como beber poção por ali. Agora: magias "extra" contra o inimigo, magias de cura num aliado,
   e as poções em "Em você" na aba Itens, bebidas na hora (ação bônus). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const P = o => JSON.parse(JSON.stringify(o));
try {
await papel('Jogador');
const js = S.chars.filter(c => !isMasterId(c.ownerId) && isMine(c)), idA = js[0].id, A = () => S.chars.find(c => c.id === idA);
const outro = S.chars.find(c => c.id !== idA);
let c0 = {...P(A()), magias:[{id:'m1', nome:'Bruxaria', circ:1, prep:true, extra:true, obs:''}, {id:'m2', nome:'Curar Ferimentos', circ:1, prep:true, extra:true, obs:''}], inventario:[]};
c0 = applyChange(c0, 'item', {acao:'add', qtd:2, cat:'m:Poção de Cura'});
await store.saveCharacter(c0); await w(250);
await changeEstado(A(), e => { e.dano = 8; e.espacos = [0,0,0,0,0,0,0,0,0]; }); await w(150);
const AC = JOGADA.acoes, inimigo = {tid:'mon:t68', nome:'Goblin', dist:null, ks:[]}, aliado = {tid:'pj:' + outro.id, nome:outro.nome, pj:true, dist:null, ks:[]};
const nomes = (g, t) => (AC.opcoes(A(), t, false).G[g] || []).map(o => o.nome);

ok('1. contra o inimigo, a Bruxaria aparece nas magias', nomes('mag', inimigo).some(n => /Bruxaria/.test(n)), nomes('mag', inimigo).join(', '));
{ const o = AC.opcoes(A(), inimigo, false).G.mag.find(x => /Bruxaria/.test(x.nome)); ok('2. com o que ela faz: +1d6 nos acertos', o && /\+1d6 nos acertos/.test(o.info), o && o.info); }
ok('3. contra o inimigo, magia de cura não aparece', !nomes('mag', inimigo).some(n => /Curar Ferimentos/.test(n)));
ok('4. num aliado, a magia de cura aparece', nomes('mag', aliado).some(n => /Curar Ferimentos/.test(n)), nomes('mag', aliado).join(', '));
{ const L = AC.opcoes(A(), inimigo, false).G.item, p = L.find(o => o.beber);
  ok('5. a poção aparece em Itens, "em você", com a cura e a ação bônus', p && p.propria && /Poção de Cura ×2/.test(p.nome) && /cura 2d4\+2/.test(p.info) && /ação bônus/.test(p.info), p && p.nome + ' · ' + p.info); }

/* escolher a poção no painel: o clique chama o beber do QG com a ficha e o nome da opção */
{ const o = AC.opcoes(A(), inimigo, false).G.item.find(x => x.beber), c = S.chars.find(x => x.id === o.charId);
  await ITUSO.beber(c, o.ref); await w(600);
  const inv = (A().inventario || []).find(x => x.nome === 'Poção de Cura');
  ok('6. a poção escolhida cura e sai 1 do inventário', est(A()).dano < 8 && inv && inv.qtd === 1, est(A()).dano + ' / ' + (inv || {}).qtd);
  const p2 = AC.opcoes(A(), inimigo, false).G.item.find(x => x.beber); ok('7. a contagem cai para 1', p2 && !/×/.test(p2.nome), p2 && p2.nome); }
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
