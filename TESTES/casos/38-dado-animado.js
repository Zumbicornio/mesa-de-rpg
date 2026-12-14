/* Dado animado: cada rolagem feita aqui aparece crescendo no meio da tela com o total e some sozinha. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const dz = () => document.querySelector('.dz');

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
return R;
