/* Dados 3D (mesa-dado3d.js, pedido de 26/12): a face virada para a tela é a do número sorteado; vantagem, d100, fórmula mista, crítico, rolagem secreta, desligar. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const D = MESA_DADO3D, T = D.teste, dz = () => document.querySelector('.dz'), limpa = () => { document.querySelectorAll('.dz').forEach(x => x.remove()); DZ.el = null; T.zera(); };
const ate = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms){ if (f()) return true; await w(40); } return !!f(); };
D.mudar(true);
{ let ruim = []; [4, 6, 8, 10, 12, 20].forEach(f => { const s = T.sol(f), ups = s.map(x => T.cima(f, x)); if (s.length !== f) ruim.push('d' + f + ' lados ' + s.length);
    s.forEach((x, i) => { const P = T.pose({f, v:i + 1, ups}), z = s.map(q => T.vezes(P, q.n)[2]); if (z.indexOf(Math.max(...z)) !== i || T.vezes(P, ups[i])[1] < .8) ruim.push('d' + f + '=' + (i + 1)); }); });
  ok('1. d4 a d20: a face do resultado fica de frente e com o número em pé', !ruim.length, ruim.join(' ')); }
const d3 = r => JSON.stringify(dzDados(r));
ok('2a. vantagem: dois d20, o menor apagado', d3({nat:15, dados:[7, 15], modo:'vant'}) === '[{"f":20,"v":7,"x":true},{"f":20,"v":15,"x":false}]');
ok('2b. fórmula mista', d3({formula:'2d6+1d8+3', dados:[1, 2, 8], total:14}) === '[{"f":6,"v":1},{"f":6,"v":2},{"f":8,"v":8}]');
ok('2c. crítico dobra cada parte', d3({formula:'1d6+1d8', dados:[1, 2, 7, 8], total:18}) === '[{"f":6,"v":1},{"f":6,"v":2},{"f":8,"v":7},{"f":8,"v":8}]');
ok('2d. 4d6: o menor fica apagado', JSON.parse(d3({atrDados:[4, 2, 6, 2], atrTotal:12})).filter(x => x.x).length === 1);
ok('2e. d100 = dezena e unidade', JSON.stringify(T.abrir([{f:100, v:47}]).map(x => x.rot(x.v - 1))) === '["40","7"]' && JSON.stringify(T.abrir([{f:100, v:100}]).map(x => x.rot(x.v - 1))) === '["00","0"]');
ok('2f. dado que não existe em 3D fica no simples', !D.pode([{f:3, v:2}]) && !D.pode(Array(21).fill({f:6, v:1})) && !D.pode(null) && D.pode([{f:20, v:20}]));
S.rolQtd = 3; rolLivre(8); const r = S.rolls[0]; await ate(dz, 1500);
ok('3a. rolagem livre em 3D, sem bloquear cliques', !!dz() && !!dz().querySelector('canvas.dz-3d') && getComputedStyle(dz()).pointerEvents === 'none');
ok('3b. o total só aparece quando os dados param', dz().querySelector('.dz-num').textContent === '?');
await ate(() => dz() && dz().querySelector('.dz-3dt.on'), 2500);
ok('3c. total certo', dz().querySelector('.dz-num').textContent === String(r.total), r.total);
await ate(() => dz() && dz().querySelector('canvas').dataset.parou, 2000);
{ const c = dz() && dz().querySelector('canvas'); let n = 0; if (c){ const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < px.length; i += 40) if (px[i]) n++; } ok('3d. os dados foram desenhados', n > 300, n); }
{ const cor = l => { const v = document.createElement('div'); v.innerHTML = D.html(l); document.body.appendChild(v); const c = v.querySelector('canvas'); D.animar(c, l, {}); return new Promise(async r => { await ate(() => c.dataset.parou, 4000); const p = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let a = 0, b = 0; for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 100){ a += p[i]; b += p[i + 2]; } v.remove(); r(a / (b || 1)); }); };
  const [n, x] = [await cor([{f:6, v:3}]), await cor([{f:6, v:3, x:true}])]; ok('3d2. dado normal vermelho, descartado cinza', n > 1.8 && x < 1.6, n.toFixed(2) + ' e ' + x.toFixed(2)); }
ok('3e. some sozinho', await ate(() => !dz(), 5000));
registrarRolagem({nome:'Ana', rot:'Ataque', tipo:'ataque', dados:[20], nat:20, bonus:5, total:25, at:Date.now()}, true); await ate(dz, 1500);
ok('4. crítico marcado', dz().classList.contains('crit') && /Crítico/.test(dz().textContent)); limpa();
{ const era = S.isMaster; S.isMaster = false; dzRolagem({by:'m', nome:'Mestre', rot:'Furtividade', oculta:true}, 60); await ate(dz, 1500); await ate(() => dz() && dz().querySelector('.dz-3dt.on'), 2500);
  ok('5. rolagem secreta: ? e nenhum número', dz().querySelector('.dz-num').textContent === '?' && T.abrir([{f:20, v:'?'}])[0].seg === true); S.isMaster = era; limpa(); }
['a', 'b'].forEach(n => registrarRolagem(testeD20({nome:n, rot:'Iniciativa', tipo:'iniciativa', bonus:1}), true)); await ate(dz, 1500);
ok('6. várias rolagens juntas: grade simples', dz().querySelectorAll('.dz-item').length === 2 && !dz().querySelector('canvas')); limpa();
{ const c = document.createElement('div'); c.innerHTML = rolLivrePainel(); document.body.appendChild(c); const k = c.querySelector('[data-dado3d]'); ok('7a. opção no quadro Rolar dados, ligada', !!k && k.checked);
  k.checked = false; k.dispatchEvent(new Event('change', {bubbles:true})); await w(50); c.remove(); S.rolQtd = 1; rolLivre(20); await ate(dz, 1500);
  ok('7b. desligado: volta o dado simples e fica guardado no aparelho', !D.ligado() && localStorage.getItem('mesa-dado3d') === '0' && !dz().querySelector('canvas') && !!dz().querySelector('.dz-dado svg')); D.mudar(true); limpa(); }
return R;
