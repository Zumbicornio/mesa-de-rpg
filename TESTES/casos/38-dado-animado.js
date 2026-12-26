/* Dado animado: cada rolagem feita aqui aparece crescendo no meio da tela com o total e some sozinha. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const dz = () => document.querySelector('.dz');
MESA_DADO3D.mudar(false); /* aqui é o dado simples; o 3D está no caso 135 */

/* dados livres: 3d8 → dado de 8 lados, total e os 3 valores */
S.rolQtd = 3; rolLivre(8); await w(120);
let el = dz(), r = S.rolls[0];
ok('rolagem livre mostra o dado', !!el && !!el.querySelector('.dz-dado svg'));
ok('não bloqueia cliques', !!el && getComputedStyle(el).pointerEvents === 'none');
await w(800);
ok('para no total', !!el && el.querySelector('.dz-num').textContent === String(r.total), el && el.querySelector('.dz-num').textContent + ' vs ' + r.total);
ok('mostra cada dado', !!el && el.querySelectorAll('.dz-chips span').length === 3);
ok('rótulo d8', !!el && el.querySelector('.dz-tipo').textContent === 'd8');
await w(2400);
ok('some sozinho', !dz());

/* perícia da ficha: d20 com bônus e CD */
const c0 = S.chars[0];
const r2 = rolarFicha(c0, 'per:percepcao', {cd:12}); await w(900);
el = dz();
ok('perícia mostra d20 e total', !!el && el.querySelector('.dz-tipo').textContent === 'd20' && el.querySelector('.dz-num').textContent === String(r2.total));
ok('perícia mostra CD e resultado', !!el && /CD 12: (sucesso|falha)/.test(el.querySelector('.dz-det').textContent), el && el.querySelector('.dz-det').textContent);
ok('crítico ou falha crítica marcados', !!el && el.classList.contains('crit') === (r2.nat === 20) && el.classList.contains('fumble') === (r2.nat === 1));

/* nova rolagem troca a anterior (não empilha) */
S.rolQtd = 1; rolLivre(20); await w(120);
ok('uma rolagem por vez na tela', document.querySelectorAll('.dz').length === 1);

/* rolagens juntas viram grade */
['a', 'b', 'c'].forEach(n => registrarRolagem(testeD20({nome:n, rot:'Iniciativa', tipo:'iniciativa', bonus:1}), true)); await w(900);
el = dz();
ok('várias rolagens juntas viram grade', !!el && el.querySelectorAll('.dz-item').length === 3);

/* rolagem só com texto não mostra dado */
document.querySelectorAll('.dz').forEach(x => x.remove()); DZ.el = null;
registrarRolagem({charId:c0.id, nome:c0.nome, tipo:'dano', texto:'Só texto', at:Date.now()}, true); await w(150);
ok('rolagem sem número não mostra dado', !dz());
/* rolagens dos outros (simula o que chega do banco) */
const limpa = () => { document.querySelectorAll('.dz').forEach(x => x.remove()); DZ.el = null; };
const rolOutro = (o) => ({id:'x' + Math.random().toString(36).slice(2), by:'outro', nome:'Lyra', rot:'Atletismo', tipo:'pericia', dados:[14], modo:'', nat:14, bonus:2, total:16, cd:null, ok:null, oculta:false, at:Date.now(), ...o});
const antiga = rolOutro({rot:'Antiga'});
dzNovas({outro:{lista:[antiga]}}, false); await w(400);
ok('ao abrir, rolagens que já existiam não animam', !dz());
const nova = rolOutro();
dzNovas({outro:{lista:[nova, antiga]}}, false); await w(1100);
el = dz();
ok('rolagem nova de outra pessoa anima', !!el && el.querySelector('.dz-num').textContent === '16' && /Lyra/.test(el.querySelector('.dz-rot').textContent));
limpa(); dzNovas({outro:{lista:[nova, antiga]}}, false); await w(400);
ok('a mesma rolagem não anima duas vezes', !dz());
dzNovas({outro:{lista:[rolOutro({at:Date.now() - 120000}), nova, antiga]}}, false); await w(400);
ok('rolagem velha que chega atrasada não anima', !dz());
const minha = rolOutro({by:S.myId});
dzNovas({outro:{lista:[nova, antiga]}, [S.myId]:{lista:[minha]}}, false); await w(400);
ok('a própria rolagem não anima de novo', !dz());
/* duas pessoas quase juntas: mesma grade */
dzNovas({outro:{lista:[rolOutro({nome:'Lyra', rot:'Iniciativa'}), nova, antiga]}}, false); await w(120);
dzNovas({outro2:{lista:[rolOutro({nome:'Aldric', rot:'Iniciativa'})]}}, false); await w(1100);
ok('rolagens quase juntas de pessoas diferentes viram grade', !!dz() && dz().querySelectorAll('.dz-item').length === 2);
/* oculta do mestre: o jogador vê "?" sem números; o mestre vê pela lista completa */
limpa();
const sec = {id:'sec1', by:'mestre2', nome:'Mestre', rot:'Furtividade', tipo:'pericia', oculta:true, at:Date.now()};
const eraM = S.isMaster; S.isMaster = false;
dzNovas({mestre2:{lista:[sec]}}, false); await w(1100);
el = dz();
ok('jogador: rolagem secreta aparece com ? e sem número', !!el && el.querySelector('.dz-num').textContent === '?' && /secreta/.test(el.textContent) && !/\d+ ?·? ?CD/.test(el.textContent));
limpa(); S.isMaster = true;
const sec2 = {...sec, id:'sec2'};
dzNovas({mestre2:{lista:[sec2]}}, false); await w(400);
ok('mestre: oculta na lista pública é pulada', !dz());
dzNovas({}, true); dzNovas({mestre2:{lista:[{...sec2, dados:[9], nat:9, bonus:1, total:10, cd:null}]}}, true); await w(1100);
ok('mestre: oculta de outro mestre aparece completa', !!dz() && dz().querySelector('.dz-num').textContent === '10');
S.isMaster = eraM; limpa();
return R;
