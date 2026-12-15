/* Rolagens nas magias e nos recursos (spec magias-rolagens-spec.md, fases 1 a 5). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };
const CJ = window.MESA_CJ;

/* ---------- Fase 2: fórmulas ---------- */
let F = rollFormula('2d6+3');
ok('2d6+3: dois dados e +3', !!F && F.dados.length === 2 && F.mod === 3 && F.total === F.dados[0] + F.dados[1] + 3, F && JSON.stringify(F));
F = rollFormula('1d8 + 1d6');
ok('1d8 + 1d6: duas partes', !!F && F.partes.length === 2 && F.partes[0].dados[0] <= 8 && F.partes[1].dados[0] <= 6);
F = rollFormula('1d10−1');
ok('1d10−1: menos um, nunca negativo', !!F && F.mod === -1 && F.total === Math.max(0, F.dados[0] - 1));
ok('0d6 dá 0', rollFormula('0d6').total === 0 && rollFormula('0d6').dados.length === 0);
ok('1d1 dá 1', rollFormula('1d1').total === 1);
F = rollFormula('2d6+3', true);
ok('crítico dobra só os dados', F.dados.length === 4 && F.mod === 3);
ok('fórmulas inválidas', ['abc', '2d', 'd6', '2d6++3', '', '101d6', '1d0'].every(x => rollFormula(x) === null));
let x = rollExpr('2d6+3');
ok('rollExpr aceita fórmula', x.dados.length === 2 && x.total >= 5 && x.total <= 15);
x = rollExpr('2d6', false, true);
ok('rollExpr continua com Armas Grandes', x.dados.length === 2 && x.total >= 6);
ok('rollExpr com número', rollExpr('7').total === 7);

/* ---------- Fase 1: dados clicáveis ---------- */
const lk = n => { const e = document.createElement('button'); e.dataset.n = n; e.dataset.ctx = 'magia'; document.body.appendChild(e); return e; };
openPop(lk('Bola de Fogo')); await w(200);
let b = document.querySelector('#pop .dado-btn[data-e="8d6"]');
ok('popup da magia tem 8d6 clicável', !!b);
if (b){ b.click(); await w(200); }
let r = S.rolls[0];
ok('clicar rola 8d6 e vai para o histórico', !!r && r.formula === '8d6' && r.dados.length === 8 && /Bola de Fogo/.test(r.rot) && r.tipo === 'magia');
closePop();
openPop(lk('Mísseis Mágicos')); await w(200);
ok('"1d4 + 1" vira um botão só', !!document.querySelector('#pop .dado-btn[data-e="1d4 + 1"]'));
closePop();
ok('aba Magias usa os mesmos dados', /dado-rolar/.test(MESA_API.dadosHtml('Sofre 2d6 de dano', 'X', '')));
ok('histórico mostra a fórmula', /8d6/.test(rolLinha(r, true)));

/* ---------- Fase 3: dados estruturados ---------- */
const SR = window.MESA_SPELL_ROLL || {};
ok('Bola de Fogo: resistência de Destreza, 8d6 fogo, metade, +1d6', JSON.stringify([SR.Fireball.modo, SR.Fireball.ab, SR.Fireball.dano, SR.Fireball.tipo, SR.Fireball.metade, SR.Fireball.sobe]) === JSON.stringify(['res', 'DES', '8d6', 'fogo', true, '1d6']));
ok('Raio de Fogo: ataque, truque', SR['Fire Bolt'].modo === 'atk' && SR['Fire Bolt'].truque === true && SR['Fire Bolt'].dano === '1d10');
ok('Mísseis Mágicos: acerta sempre, 3 dardos', SR['Magic Missile'].modo === 'auto' && SR['Magic Missile'].n === 3 && SR['Magic Missile'].sobeN === 1);
ok('Curar Ferimentos: cura 2d8 + mod', SR['Cure Wounds'].modo === 'cura' && SR['Cure Wounds'].somaMod === true && SR['Cure Wounds'].sobe === '2d8');
ok('Marca do Caçador: concentração', SR["Hunter's Mark"].conc === true);
ok('nenhuma magia sem modo', Object.values(SR).every(o => o.modo));

/* ---------- Fase 4: conjurar ---------- */
const lyra = S.chars.find(c => c.classe === 'druida') || S.chars.find(c => derive(c).magia);
ok('demonstração tem um conjurador', !!lyra && !!derive(lyra).magia, lyra && lyra.nome);
const T = CJ.teste, d = derive(lyra), alto = {...lyra, nivel:5}, onze = {...lyra, nivel:11};
ok('upcast: Bola de Fogo no 4º = 9d6', T.formula(lyra, d, T.magia('Bola de Fogo'), SR.Fireball, 4).dano === '9d6');
ok('truque no nível 5: Raio de Fogo 2d10', T.formula(alto, d, T.magia('Raio de Fogo'), SR['Fire Bolt'], 0).dano === '2d10');
ok('Rajada Mística no 11: 3 raios', T.formula(onze, d, T.magia('Rajada Mística'), SR['Eldritch Blast'], 0).n === 3);
ok('Mísseis Mágicos no 3º: 5 dardos', T.formula(lyra, d, T.magia('Mísseis Mágicos'), SR['Magic Missile'], 3).n === 5);
const modS = modDe(lyra, d.magia.ab);
ok('Curar Ferimentos no 2º: 4d8 + mod', T.formula(lyra, d, T.magia('Curar Ferimentos'), SR['Cure Wounds'], 2).cura === '4d8' + (modS > 0 ? '+' + modS : modS < 0 ? String(modS) : ''));
ok('duração da concentração', JSON.stringify(T.durDe('Concentração, até 1 minuto')) === '{"tipo":"rodadas","n":10}' && T.durDe('Concentração, até 1 hora').n === 60);

lyra.magias = [...(lyra.magias || []).filter(s => !['Produzir Chama', 'Onda Trovejante', 'Curar Ferimentos', 'Marca do Caçador', 'Bruxaria', 'Mísseis Mágicos'].includes(s.nome)),
  {id:'t1', nome:'Produzir Chama', circ:0, prep:true}, {id:'t2', nome:'Onda Trovejante', circ:1, prep:true}, {id:'t3', nome:'Curar Ferimentos', circ:1, prep:true},
  {id:'t4', nome:'Marca do Caçador', circ:1, prep:true}, {id:'t5', nome:'Bruxaria', circ:1, prep:true}, {id:'t6', nome:'Mísseis Mágicos', circ:1, prep:true}];
await changeEstado(lyra, e => { e.espacos = []; });
S.charId = lyra.id;
ok('ficha mostra ✨ Conjurar nas magias', /conj-abrir/.test(spellPanel(lyra, derive(lyra))));

const conj = async (nome, mud) => { CJ.abrir(lyra, nome); if (mud) Object.assign(S.conj, mud); return CJ.conjurar(S.chars.find(c => c.id === lyra.id)); };
const usados = () => (est(S.chars.find(c => c.id === lyra.id)).espacos[0] || 0);

let rs = await conj('Produzir Chama'); r = rs && rs[0];
ok('truque de ataque: d20 + ataque de magia e dano', !!r && r.tipo === 'ataque' && r.bonus === d.magia.atk && r.danoN >= 1 && /dano 1d8/.test(r.extra) && usados() === 0, r && r.extra);
ok('mestre ganha 🎯 Aplicar dano', /Aplicar dano/.test(DANO.botao(r)));

const n0 = usados();
rs = await conj('Onda Trovejante'); r = rs && rs[0];
ok('magia de resistência gasta 1 espaço', usados() === n0 + 1);
ok('resistência leva o efeito em área preenchido', !!r && r.area && r.area.ab === 'CON' && r.area.cd === d.magia.cd && r.area.dano.expr === '2d8' && r.area.tipo === 'trovejante' && r.area.metade === false);

rs = await conj('Mísseis Mágicos', {gastar:false}); r = rs && rs[0];
ok('sem gastar espaço não gasta', usados() === n0 + 1);
ok('Mísseis Mágicos: 3 dardos, acerta sempre', !!r && r.semAtaque && r.dados.length === 3 && r.mod === 3 && r.danoN === r.total && /Aplicar dano/.test(DANO.botao(r)));

/* sem espaço: avisa e não rola */
const tot = derive(lyra).magia.slots[0];
await changeEstado(lyra, e => { e.espacos[0] = tot; });
const nr = S.rolls.length; CJ.abrir(lyra, 'Curar Ferimentos');
ok('sem espaço o quadro avisa', /Sem espaço de 1º círculo/.test(CJ.painel(lyra, derive(lyra))));
rs = await CJ.conjurar(lyra);
ok('sem espaço não rola', rs === null && S.rolls.length === nr);
await changeEstado(lyra, e => { e.espacos[0] = 0; });

/* cura */
await aplicarPv(lyra, 'dano', 5); await w(100);
const danoAntes = est(S.chars.find(c => c.id === lyra.id)).dano;
rs = await conj('Curar Ferimentos'); r = rs && rs[0];
ok('cura rola 2d8 + mod', !!r && r.tipo === 'cura' && r.dados.length === 2 && r.cura.n === r.total);
ok('histórico tem 💚 Curar', /conj-curar/.test(rolLinha(r, true)));
await CJ.curar(r.id); await w(100);
ok('💚 Curar aplica na ficha', est(S.chars.find(c => c.id === lyra.id)).dano === Math.max(0, danoAntes - r.total));

/* concentração no próprio conjurador (mestre conjura) */
await changeEstado(lyra, e => { e.espacos[0] = 0; });
rs = await conj('Marca do Caçador'); await w(150);
let cs = EF.concDe(lyra.id);
ok('concentração vira efeito no conjurador', cs.length === 1 && /Concentrando: Marca do Caçador/.test(cs[0].nome) && cs[0].alvo.id === lyra.id, cs.map(x => x.nome).join(', '));
await changeEstado(lyra, e => { e.espacos[0] = 0; });
rs = await conj('Bruxaria'); await w(150);
cs = EF.concDe(lyra.id);
ok('nova concentração encerra a anterior', cs.length === 1 && /Bruxaria/.test(cs[0].nome), cs.map(x => x.nome).join(', '));
EF.encerrarConc(lyra.id, 'teste'); await w(100);

/* jogador conjura: concentração chega pelo mestre; resistência vira "Abrir como efeito em área" */
CJ.vigiar();
const dono = lyra.ownerId;
await verComo('Jogador');
const minha = S.chars.find(c => c.ownerId === S.myId && derive(c).magia);
if (minha){
  minha.magias = [...(minha.magias || []).filter(s => s.nome !== 'Marca do Caçador'), {id:'p1', nome:'Marca do Caçador', circ:1, prep:true}];
  await changeEstado(minha, e => { e.espacos = []; });
  S.charId = minha.id; CJ.abrir(minha, 'Marca do Caçador'); rs = await CJ.conjurar(minha); r = rs && rs[0];
  ok('jogador: rolagem leva a concentração para o mestre', !!r && r.conc && r.conc.magia === 'Marca do Caçador' && EF.concDe(minha.id).length === 0);
  await verComo('Mestre');
  CJ.vigiar(); await w(150);
  ok('mestre: concentração do jogador aplicada', EF.concDe(minha.id).some(x => /Marca do Caçador/.test(x.nome)));
  CJ.vigiar(); await w(100);
  ok('mestre: não aplica duas vezes', EF.concDe(minha.id).length === 1);
  EF.encerrarConc(minha.id, 'teste');
} else { R['jogador com magia'] = 'INFO · a demonstração não tem ficha de jogador conjuradora (' + dono + ')'; await verComo('Mestre'); }

/* ---------- Fase 5: recursos com dado ---------- */
const guer = S.chars.find(c => c.classe === 'guerreiro');
if (guer){
  S.charId = guer.id;
  await changeEstado(guer, e => { e.recursos = {}; }); await aplicarPv(guer, 'dano', 6); await w(100);
  ok('Retomar o Fôlego tem 🎲 na ficha', /res-rolar/.test(resPanel(guer)));
  const dn = est(S.chars.find(c => c.id === guer.id)).dano;
  r = await CJ.rolarRecurso(S.chars.find(c => c.id === guer.id), 'folego'); await w(100);
  const g2 = S.chars.find(c => c.id === guer.id);
  ok('Fôlego gasta 1 uso, rola 1d10 + nível e cura', !!r && r.formula === '1d10+' + guer.nivel && est(g2).recursos.folego === 1 && est(g2).dano === Math.max(0, dn - r.total), r && r.formula + ' = ' + r.total);
  await changeEstado(g2, e => { e.recursos.folego = 99; });
  ok('sem usos não rola', (await CJ.rolarRecurso(S.chars.find(c => c.id === guer.id), 'folego')) === null);
}
return R;
