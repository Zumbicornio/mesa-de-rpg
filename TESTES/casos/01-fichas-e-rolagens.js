/* Fichas, banco de itens, rolagens, iniciativa e aprovação (cenários 2 a 5 da validação de 2026-12-12). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };

/* rolagens (mestre) */
const c0 = S.chars[0];
const r = rolarFicha(c0, 'per:percepcao', {quieto:true}), sk = derive(c0).skills.find(s => s.k === 'percepcao');
ok('perícia soma o bônus da ficha', r && r.bonus === sk.v && r.total === r.nat + r.bonus, 'bônus ' + (r && r.bonus) + ', ficha ' + sk.v);
const r2 = rolarFicha(c0, 'per:furtividade', {quieto:true, cd:12, local:'Sala 3'});
ok('histórico: mais nova primeiro, com autor', S.rolls[0].id === r2.id && S.rolls[1].id === r.id && !!S.rolls[0].by);
await rolLimpar('tudo'); await w(200);
ok('limpar histórico esvazia', !S.rolls.some(x => x.id === r.id || x.id === r2.id), S.rolls.length + ' rolagens restantes');

/* iniciativa: ordem e desempate */
const doc = {pjs:[], mons:[{id:'a', nome:'A', bonus:3, total:15}, {id:'b', nome:'B', bonus:1, total:15}, {id:'c', nome:'C', bonus:2, total:12}, {id:'d', nome:'D', bonus:2, total:12}], regraBonus:true, desemp:[]};
let o = cmbOrdem(doc, 'x');
ok('iniciativa: empate decidido pelo bônus', o.com[0].id === 'a' && o.com[1].id === 'b', o.com.map(x => x.id).join(' > '));
ok('iniciativa: empate também no bônus é avisado', o.emp.length === 1);
doc.desemp = ['d', 'c']; o = cmbOrdem(doc, 'x');
ok('iniciativa: mestre decide o empate', o.com[2].id === 'd', o.com.map(x => x.id).join(' > '));

/* jogador: arma do Homebrew, PV, magia (aprovação) e a brecha dos extras */
await verComo('Jogador');
let c = S.chars.find(x => x.ownerId === S.myId && CLASSES[x.classe].magia) || S.chars.find(x => x.ownerId === S.myId);
const nArm = c.armas.length;
await enviarMudanca(c, 'item', {acao:'add', nome:'Lâmina Teste', qtd:'1'}); await w(400);
c = S.chars.find(x => x.id === c.id);
const atq = derive(c).ataques.find(x => String(x.base).startsWith('hb:'));
ok('arma do Homebrew vira ataque na ficha', !!atq && c.armas.length === nArm + 1, atq ? 'ataque ' + atq.atk + ', ' + atq.dado + ' ' + atq.dano : '');
const antes = est(c).dano; await aplicarPv(c, 'dano', 3); await w(300);
ok('PV muda sem aprovação', est(S.chars.find(x => x.id === c.id)).dano === antes + 3);
const nMag = (c.magias || []).length;
await enviarMudanca(c, 'magia_nova', {nome:'Luz', circ:'0'}); await w(400);
c = S.chars.find(x => x.id === c.id);
const pend = Object.values((S.reqDocs[S.myId] || {}).items || {}).filter(x => x.status === 'pendente');
ok('magia nova espera o mestre', (c.magias || []).length === nMag && pend.some(x => x.type === 'magia_nova'));
const forA = c.atributos.FOR;
await changeEstado(c, e => { e.extras ||= {}; e.extras.brecha = {type:'atributo', payload:{a1:'FOR', v1:'2'}, motivo:'', by:S.myId, at:nowIso()}; }); await w(400);
ok('extras do jogador não pulam a aprovação', S.chars.find(x => x.id === c.id).atributos.FOR === forA, 'FOR ' + forA + ' → ' + S.chars.find(x => x.id === c.id).atributos.FOR);
await enviarMudanca(S.chars.find(x => x.id === c.id), 'magia_nova', {nome:'Mãos Mágicas', circ:'0'}); await w(300);

/* mestre aprova uma e recusa a outra */
await verComo('Mestre');
const reqs = Object.entries((S.reqDocs['demo-jogador'] || {}).items || {}).filter(([, x]) => x.type === 'magia_nova' && x.status === 'pendente');
const rLuz = reqs.find(([, x]) => x.payload.nome === 'Luz'), rMaos = reqs.find(([, x]) => x.payload.nome === 'Mãos Mágicas');
if (rLuz){ await approve('demo-jogador', rLuz[0]); await w(500); }
if (rMaos){ await reject('demo-jogador', rMaos[0], 'teste'); await w(400); }
const cf = S.chars.find(x => x.id === c.id);
ok('aprovar aplica a mudança', (cf.magias || []).some(m => m.nome === 'Luz'));
ok('recusar mantém a ficha', !(cf.magias || []).some(m => m.nome === 'Mãos Mágicas'));

/* apagar a arma do Homebrew não quebra a ficha que já a tem */
MAS.hb.aplicar({}); await w(300);
let erro = ''; try { const d = derive(cf); attackPanel(cf, d); } catch (e){ erro = e.message; }
ok('ficha continua boa sem a arma no Homebrew', !erro, erro);
return R;
