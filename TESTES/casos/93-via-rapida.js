/* Via rápida (mesa-via.js) com banco e room FALSOS: o modo demonstração não tem banco, então o caso monta um db que avisa
   os ouvintes quando o teste manda e uma room que guarda o que sai. Confere: o que sai (só coleções que todos leem, pedaços de
   no máximo 4 KiB, só a última versão), o que chega (camada por cima do banco, update mesclado, pedaços montados, nada de
   coleção secreta, a própria aba ignorada), a camada saindo quando o banco traz o mesmo conteúdo, e o desligar. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
try {
/* banco falso: guarda os ouvintes para o teste mandar snapshots quando quiser */
const ouv = {}, docOuv = {}, grav = [];
const snap = m => ({docs:Object.entries(m).map(([id, v]) => ({id, exists:true, data:() => JSON.parse(JSON.stringify(v))})), metadata:{fromCache:false}});
const fake = {
  collection: c => ({onSnapshot:(cb) => { (ouv[c] ||= []).push(cb); return () => {}; }}),
  doc: p => ({set:async d => { grav.push(['set', p]); }, update:async d => { grav.push(['update', p]); }, delete:async () => { grav.push(['delete', p]); }, get:async () => ({exists:false}),
    onSnapshot:(cb) => { (docOuv[p] ||= []).push(cb); return () => {}; }})
};
const bancoManda = (c, m) => (ouv[c] || []).forEach(f => f(snap(m)));
/* room falsa */
const saiu = [];
const room = {connected:() => true, onConnection(){ return () => {}; }, on(t, f){ return () => {}; }, onPeers(){ return () => {}; }, peers:() => [{kind:'viewer'}, {kind:'viewer'}],
  emit:async (t, d) => { saiu.push({t, d, b:new TextEncoder().encode(JSON.stringify(d)).length}); }};
const db = VIA.envolver(fake); VIA.ligar(room);
const chega = (data, extra) => VIA.teste.receber({peer:'p-outro', by:'u-outro', isMe:false, sameTab:false, data, ...(extra || {})});
const msg = (p, o, d) => ({m:JSON.stringify({p, o, d, t:Date.now() - 50})});

/* ---------- o que sai ---------- */
await db.doc('rolagens/u1').set({lista:[{id:'r1', total:17}], at:1}); await w(10);
const r1 = saiu.find(x => JSON.parse(x.d.m || '{}').p === 'rolagens/u1');
ok('rolagem sai pela via rápida', !!r1 && r1.t === 'db', saiu.length + ' mensagem(ns)');
ok('e vai para o banco também', grav.some(g => g[1] === 'rolagens/u1'));
saiu.length = 0;
await db.doc('masmorras/m1').set({segredo:'armadilha'}); await db.doc('tokens/m1').set({mon:{}}); await db.doc('rolagensOcultas/u1').set({lista:[]}); await db.doc('pessoas/u1').set({visto:1}); await w(10);
ok('coleções secretas nunca saem', saiu.length === 0, saiu.length + ' mensagem(ns)');
/* só a última versão: 5 gravações seguidas no mesmo documento viram uma mensagem */
for (let i = 0; i < 5; i++) db.doc('tokensPub/m1').set({pj:{a:{x:i, y:1}}});
await w(10);
const tp = saiu.filter(x => x.d.m && JSON.parse(x.d.m).p === 'tokensPub/m1');
ok('5 movimentos seguidos saem como 1', tp.length === 1 && JSON.parse(tp[0].d.m).d.pj.a.x === 4, tp.length + ' mensagem(ns)');
db.doc('tokensPub/m1').set({pj:{a:{x:9, y:1}}}); await w(10);
ok('o seguinte espera um pouco (no máximo 90 ms)', saiu.filter(x => x.d.m && JSON.parse(x.d.m).p === 'tokensPub/m1').length === 1);
await w(90);
ok('e sai na última versão', JSON.parse(saiu.filter(x => x.d.m && JSON.parse(x.d.m).p === 'tokensPub/m1').pop().d.m).d.pj.a.x === 9);
/* avisar antes da gravação (fila) + a gravação depois com o mesmo conteúdo: sai uma vez só */
saiu.length = 0;
VIA.avisar('publicas/m2', 'set', {nome:'Cripta', salas:[1, 2]}); await w(100);
await db.doc('publicas/m2').set({salas:[1, 2], nome:'Cripta'}); await w(100);
ok('aviso antecipado + gravação igual = 1 mensagem', saiu.length === 1, saiu.length + ' mensagem(ns)');
/* documento grande vai em pedaços de até 4 KiB */
saiu.length = 0;
const grande = {nome:'Mausoléu de ção "aspas"', salas:Array.from({length:60}, (_, i) => ({nome:'Sala ' + i + ' — çãõ', desc:'Uma sala úmida com "ecos" e teias '.repeat(8)}))};
await db.doc('publicas/m3').set(grande); await w(20);
ok('documento grande vai em pedaços', saiu.length > 3 && saiu.every(x => x.b <= 4096), saiu.length + ' pedaços, maior ' + Math.max(...saiu.map(x => x.b)) + ' bytes');
const pedacos = saiu.map(x => x.d);

/* ---------- o que chega ---------- */
let ultimo = null, vezes = 0;
db.collection('publicas').onSnapshot(s => { vezes++; ultimo = {}; s.docs.forEach(x => { if (x.exists) ultimo[x.id] = x.data(); }); });
bancoManda('publicas', {m1:{nome:'Velha'}});
ok('sem nada pela via rápida: igual ao banco', ultimo && ultimo.m1 && ultimo.m1.nome === 'Velha');
chega(msg('publicas/m1', 'set', {nome:'Nova', rev:[1]}));
ok('mudança chega na hora pela via rápida', ultimo.m1.nome === 'Nova');
bancoManda('publicas', {m1:{nome:'Velha'}});
ok('banco atrasado não desfaz o que chegou', ultimo.m1.nome === 'Nova');
bancoManda('publicas', {m1:{rev:[1], nome:'Nova'}});
ok('banco traz o mesmo (outra ordem): camada sai', !VIA.teste.estado().over.includes('publicas/m1') && ultimo.m1.nome === 'Nova');
ok('mede quanto o banco demorou', VIA.medidas().banco != null, VIA.medidas().banco + ' ms');
/* alguém gravou sem a via rápida (versão que nunca passou por aqui): o banco vence na hora */
chega(msg('publicas/m1', 'set', {nome:'Pela via'}));
bancoManda('publicas', {m1:{rev:[1], nome:'Nova'}});
ok('banco com a versão de antes: camada fica', ultimo.m1.nome === 'Pela via');
bancoManda('publicas', {m1:{nome:'Gravada sem a via'}});
ok('banco com versão nunca vista: o banco vence', ultimo.m1.nome === 'Gravada sem a via' && !VIA.teste.estado().over.includes('publicas/m1'));
/* versões puladas no envio (3 gravações em 60 ms viram 1 mensagem) vão como "já vistas": o banco com uma delas não desfaz */
saiu.length = 0;
db.doc('combate/c1').set({vez:1}); await w(5); db.doc('combate/c1').set({vez:2}); db.doc('combate/c1').set({vez:3}); await w(120);
const cm = saiu.map(x => JSON.parse(x.d.m)).filter(x => x.p === 'combate/c1');
ok('combate: 1ª sai na hora, as outras juntas', cm.length === 2 && cm[1].d.vez === 3 && cm[1].a.includes(VIA.teste.impressao({vez:2})), cm.map(x => x.d.vez + '/' + x.a.length).join(' '));
let cmb = null; db.collection('combate').onSnapshot(s => { cmb = {}; s.docs.forEach(x => { cmb[x.id] = x.data(); }); });
bancoManda('combate', {c1:{vez:0}});
cm.forEach(x => chega({m:JSON.stringify(x)}));
ok('combate chega na última versão', cmb.c1.vez === 3);
bancoManda('combate', {c1:{vez:2}});
ok('banco com a versão pulada: camada fica', cmb.c1.vez === 3);
bancoManda('combate', {c1:{vez:3}});
ok('banco alcança: camada sai', cmb.c1.vez === 3 && !VIA.teste.estado().over.includes('combate/c1'));
/* arrasto do jogador (update): 10 passos viram poucas mensagens, cada uma com a impressão do documento inteiro e dos passos
   pulados; o banco mostrando um passo do meio não faz o token voltar */
let jg = null; db.collection('tokensJog').onSnapshot(s => { jg = {}; s.docs.forEach(x => { jg[x.id] = x.data(); }); });
bancoManda('tokensJog', {});
saiu.length = 0;
for (let i = 1; i <= 10; i++){ db.doc('tokensJog/u9').update({pos:{'pj:a':{x:i, y:0}}}); await w(15); }
await w(120);
const ar = saiu.map(x => JSON.parse(x.d.m)).filter(x => x.p === 'tokensJog/u9');
ok('arrasto: 10 passos saem em poucas mensagens', ar.length >= 2 && ar.length <= 5 && ar.every(x => typeof x.h === 'string'), ar.length + ' mensagens');
ok('arrasto: impressão = documento inteiro', ar[ar.length - 1].h === VIA.teste.impressao({pos:{'pj:a':{x:10, y:0}}}));
ar.forEach(x => chega({m:JSON.stringify(x)}));
ok('arrasto chega no último passo', jg.u9 && jg.u9.pos['pj:a'].x === 10);
const meio = [2, 3, 4, 5, 6, 7, 8, 9].filter(i => !ar.some(x => x.d.pos && x.d.pos['pj:a'] && x.d.pos['pj:a'].x === i && x.a.length === 0))[0] || 5;
bancoManda('tokensJog', {u9:{pos:{'pj:a':{x:meio, y:0}}}});
ok('banco com um passo do meio: token não volta', jg.u9.pos['pj:a'].x === 10, 'passo ' + meio);
bancoManda('tokensJog', {u9:{pos:{'pj:a':{x:10, y:0}}}});
ok('banco alcança o último passo: camada sai', !VIA.teste.estado().over.includes('tokensJog/u9'));
/* ritmo: 100 mudanças de uma vez (documentos diferentes) não saem todas no mesmo instante, mas saem todas */
saiu.length = 0;
for (let i = 0; i < 100; i++) db.doc('rolagens/r' + i).set({lista:[{id:'x' + i}], at:i});
await w(30); const logo = saiu.length;
await w(2600);
ok('ritmo: no máximo ~50 de uma vez, o resto logo depois', logo <= 52 && saiu.length === 100, logo + ' na hora, ' + saiu.length + ' em 2,6 s');
/* apagar um documento que ninguém tem: nem sai */
saiu.length = 0; await db.doc('publicas/nunca-existiu').delete(); await w(20);
ok('apagar o que não existe não manda nada', saiu.length === 0, saiu.length + ' mensagem(ns)');
/* pedaços em qualquer ordem */
[...pedacos].reverse().forEach(d => chega(d));
ok('pedaços montados do outro lado', ultimo.m3 && ultimo.m3.salas.length === 60 && ultimo.m3.nome === grande.nome);
/* update mescla com o que já tinha */
let jog = null; db.collection('tokensJog').onSnapshot(s => { jog = {}; s.docs.forEach(x => { jog[x.id] = x.data(); }); });
bancoManda('tokensJog', {u2:{pos:{ana:{x:1, y:1}, bia:{x:5, y:5}}}});
chega(msg('tokensJog/u2', 'update', {pos:{ana:{x:3, y:2}}}));
ok('movimento do jogador mesclado', jog.u2.pos.ana.x === 3 && jog.u2.pos.bia.x === 5);
/* nada de coleção secreta, nem a própria aba */
let mas = null; db.collection('masmorras').onSnapshot(s => { mas = s.docs.length; }); bancoManda('masmorras', {});
chega(msg('masmorras/x', 'set', {falso:true})); chega(msg('tokens/x', 'set', {falso:true}));
ok('mensagem de coleção secreta é ignorada', mas === 0 && !VIA.teste.estado().over.some(p => /^(masmorras|tokens)\//.test(p)));
const antes = ultimo.m1.nome;
chega(msg('publicas/m1', 'set', {nome:'Eco'}), {sameTab:true, isMe:true});
ok('a própria mensagem de volta é ignorada', ultimo.m1.nome === antes);
chega({m:'{torto'}); chega({k:'x', i:5, n:2, s:'a'}); chega(msg('publicas/../x', 'set', {a:1}));
ok('mensagem torta não quebra nada', ultimo.m1.nome === antes);
/* documento único (config/voz) */
let voz = null; db.doc('config/voz').onSnapshot(d => { voz = d.exists ? d.data() : null; });
(docOuv['config/voz'] || []).forEach(f => f({exists:true, data:() => ({convite:'a'}), metadata:{}}));
chega(msg('config/voz', 'set', {convite:'b'}));
ok('documento único também', voz && voz.convite === 'b');
/* apagar */
chega(msg('publicas/m3', 'delete'));
ok('apagado some na hora', ultimo && !ultimo.m3);

/* ---------- desligar ---------- */
chega(msg('publicas/m1', 'set', {nome:'Antes de desligar'}));
VIA.desligar(true);
ok('desligar volta ao que o banco trouxe', ultimo.m1.nome === antes, ultimo.m1.nome);
saiu.length = 0; await db.doc('rolagens/u1').set({lista:[], at:2}); chega(msg('publicas/m1', 'set', {nome:'Desligada'})); await w(100);
ok('desligada: nada sai nem entra', saiu.length === 0 && ultimo.m1.nome !== 'Desligada');
ok('medidas', VIA.medidas().desligada === true && VIA.medidas().pessoas === 2, JSON.stringify(VIA.medidas()).slice(0, 160));
VIA.desligar(false);

/* ---------- interruptor geral (config/via) ---------- */
let via = null; db.doc('config/via').onSnapshot(d => { via = d.exists ? d.data() : null; });
(docOuv['config/via'] || []).forEach(f => f({exists:false, data:() => undefined, metadata:{}}));
VIA.geral(false);
saiu.length = 0; await db.doc('rolagens/u1').set({lista:[{id:'g'}], at:3}); await w(120);
ok('desligada para todos: nada sai', saiu.length === 0, saiu.length + ' mensagem(ns)');
chega(msg('publicas/m1', 'set', {nome:'Com geral desligada'}));
ok('desligada para todos: nada entra', ultimo.m1.nome !== 'Com geral desligada');
await db.doc('config/via').set({ligada:true}); await w(120);
ok('o interruptor sai mesmo desligada', saiu.some(x => x.d.m && JSON.parse(x.d.m).p === 'config/via'));
chega(msg('config/via', 'set', {ligada:true}));
ok('e o interruptor chega mesmo desligada', via && via.ligada === true);
VIA.geral(true);
saiu.length = 0; await db.doc('rolagens/u1').set({lista:[{id:'g2'}], at:4}); await w(120);
ok('ligada de novo: volta a sair', saiu.length === 1, saiu.length + ' mensagem(ns)');

/* ---------- botão do painel (a aba Mestres só existe com o banco de verdade: o painel é desenhado à parte) ---------- */
S.aba = 'inicio'; render(true); await w(200);
const caixa = document.createElement('div'); document.body.appendChild(caixa);
const pinta = () => { caixa.innerHTML = viewVia(); }, bt = () => caixa.querySelector('[data-act="via-geral"]');
pinta();
ok('botão geral no painel', !!bt() && /Desligar para todos/.test(bt().textContent));
bt().click(); await w(300); pinta();
ok('desligar para todos', S.viaGeral === false && VIA.medidas().geralDesligada === true && /Ligar para todos/.test(bt().textContent) && /Desligada para todos/.test(caixa.textContent));
ok('o de comparar fica travado', caixa.querySelector('[data-act="via-onoff"]').disabled === true);
bt().click(); await w(300); pinta();
ok('ligar para todos', S.viaGeral === true && VIA.medidas().geralDesligada === false && /Desligar para todos/.test(bt().textContent));
caixa.remove();
} catch (e){ R.ERRO = 'FALHA · ' + (e && e.stack || e); }
return R;
