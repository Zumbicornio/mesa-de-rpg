/* Sons das rolagens (mesa-som.js): dado, 20 e 1 natural só para quem rolou; acerto e erro para a mesa toda, menos com alvo ou rolagem escondidos. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const L = MESA_SOM.log, zera = () => { L.length = 0; }, ouviu = () => L.join(',');
const d = (nat, o) => ({nome:'Aldric', rot:'Adaga', tipo:'ataque', dados:[nat], modo:'', nat, bonus:5, total:nat + 5, cd:null, ok:null, oculta:false, danoN:6, danoTipo:'perfurante', at:Date.now(), ...o});
for (const n of MESA_SOM.teste.nomes){ const r = await MESA_SOM.teste.render(n); ok('1. som "' + n + '" audível, sem estourar e curto', r.pico > .05 && r.pico < 1 && r.dur > .15 && r.dur < 1.8, 'pico ' + r.pico.toFixed(2) + ', ' + r.dur.toFixed(2) + ' s'); }

/* quem rolou */
zera(); registrarRolagem(d(12), true); await w(200); ok('2. rolagem normal', ouviu() === 'dado', ouviu());
zera(); registrarRolagem(d(20), true); await w(200); ok('3. 20 natural', ouviu() === 'critico', ouviu());
zera(); registrarRolagem(d(1), true); await w(200); ok('4. 1 natural', ouviu() === 'falha', ouviu());
zera(); for (const n of [5, 9, 11]) registrarRolagem(d(n), true); await w(200); ok('5. três rolagens juntas: um som', ouviu() === 'dado', ouviu());
zera(); registrarRolagem({nome:'Aldric', rot:'2d6', formula:'2d6', dados:[1, 1], total:2, tipo:'dano', at:Date.now()}, true); await w(200); ok('6. dados de dano não têm som de falha', ouviu() === 'dado', ouviu());

/* rolagens dos outros */
const outro = (n, o) => ({...d(n, o), id:'z' + Math.random().toString(36).slice(2), by:'outro'});
dzNovas({outro:{lista:[]}}, false);
const chega = async r => { zera(); dzNovas({outro:{lista:[r]}}, false); await w(450); return ouviu(); };
ok('7. rolagem de outro não faz som', await chega(outro(12)) === '', ouviu());
ok('8. ataque de outro com 20 natural: acerto', await chega(outro(20)) === 'acerto', ouviu());
ok('9. ataque de outro com 1 natural: erro', await chega(outro(1)) === 'erro', ouviu());
ok('10. perícia de outro com 20: nada', await chega(outro(20, {tipo:'pericia'})) === '', ouviu());

/* mestre aplica ou marca que errou */
const q = s => document.querySelector(s), clicar = async (s, ms = 300) => { const b = q(s); if (b) b.click(); await w(ms); return !!b; };
entrarAba('masmorras'); render(true); await w(500); await clicar('[data-act="salvar"]', 800);
for (const i of [...document.querySelectorAll('.roomlink[data-act="sel"]')].map(x => x.dataset.i)){ await clicar('[data-act="sel"][data-i=""]', 150); await clicar(`[data-act="sel"][data-i="${i}"]`, 200); if (await clicar('[data-act="tok-enc"]', 400)) break; }
const mid = MAS.ctx().mid, PJ = S.chars.slice(0, 2);
cmbIniciar(mid, PJ.map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(300);
const clicaEm = async (r, sel) => { const bx = document.createElement('div'); bx.innerHTML = rolLinha(r, true); document.getElementById('app').appendChild(bx); const b = bx.querySelector(sel); zera(); if (b) b.click(); await w(300); bx.remove(); return !!b; };
const faz = async (nat, o) => { const r = d(nat, {mid, ...o}); registrarRolagem(r, true); await w(150); return r; };
const som = () => (CMB.docs[mid] || {}).som || {};
let r = await faz(12), a0 = som().id;
ok('11. "Errou" toca o erro e avisa a mesa', await clicaEm(r, '[data-dn="errou"]') && ouviu() === 'erro' && som().ok === false && som().id !== a0, ouviu());
ok('12. sai da lista de dano para aplicar', DANO.feito(r.id) && /errou/.test(rolLinha(r, true)) && !/data-dn="errou"/.test(rolLinha(r, true)));
/* esconde um monstro, pelo armazenamento da demonstração (como se viesse de outra aba) */
{ const m = JSON.parse(localStorage.getItem('mesa-tokens-demo')); Object.values(m.mest[mid].mon)[0].vis = false; localStorage.setItem('mesa-tokens-demo', JSON.stringify(m)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(300); }
const alvos = () => MAS.tok.monstrosPv(mid), vis = alvos().find(t => t.vis && !t.caido), esc = alvos().find(t => !t.vis);
const aplica = async (r, t) => { DANO.teste.D.aberto = r.id; return clicaEm(r, `[data-dn="aplicar"][data-t="${t.id}"]`); };
ok('13. um monstro à vista e um escondido', !!vis && !!esc, alvos().length + ' monstros, ' + (vis ? 'visível' : 'só escondidos'));
if (vis && esc){ r = await faz(13); a0 = som().id; ok('14a. alvo à vista: a mesa ouve', await aplica(r, vis) && ouviu() === 'acerto' && som().ok === true && som().id !== a0, ouviu());
  r = await faz(13); a0 = som().id; ok('14b. alvo escondido: só o mestre ouve', await aplica(r, esc) && ouviu() === 'acerto' && som().id === a0, ouviu()); }
/* ataque de monstro em personagem: sempre à vista */
r = await faz(13, {mon:'Skeleton', nome:'Esqueleto'}); a0 = som().id;
ok('15. monstro acerta personagem: a mesa ouve', await aplica(r, {id:PJ[0].id}) && ouviu() === 'acerto' && som().ok === true && som().id !== a0, ouviu());
r = await faz(20, {mon:'Skeleton', nome:'Esqueleto'}); a0 = som().id;
ok('16. 20 natural já tocou: aplicar não repete', await aplica(r, {id:PJ[0].id}) && ouviu() === '' && som().id === a0, ouviu());
r = await faz(12, {oculta:true, mon:'Skeleton', nome:'Esqueleto'}); a0 = som().id;
ok('17. rolagem oculta não avisa a mesa', await clicaEm(r, '[data-dn="errou"]') && som().id === a0);

/* efeito em área: um som, quando todos rolaram */
const A = DANO.teste.D.area[mid] ||= {ab:'DES', cd:99, expr:'2d6', tipo:'fogo', metade:true, sel:{}, pjModo:'rolar', res:null};
Object.assign(A, {cd:99, pjModo:'rolar', sel:{['pj:' + PJ[0].id]:true, ['pj:' + PJ[1].id]:true}});
const rolaArea = async () => { render(true); await w(200); zera(); const b = q('[data-dn="area-rolar"]'); if (b) b.click(); await w(1300); return L.filter(x => x === 'acerto' || x === 'erro').join(','); };
let s = await rolaArea(); ok('18. área com falhas: um som de acerto', s === 'acerto' && som().ok === true, s);
A.res = null; A.cd = 1; s = await rolaArea(); ok('19. área em que todos passam: som de erro', s === 'erro' && som().ok === false, s);
zera(); render(true); await w(900); ok('20. redesenhar não repete', ouviu() === '', ouviu());

/* tela do jogador: o aviso chega pelo banco */
CMB.sons = null; zera(); somChegou({x:{som:{id:'v1', ok:true, at:Date.now()}}}); ok('21. ao abrir a Mesa, o som antigo não toca', ouviu() === '');
somChegou({x:{som:{id:'v2', ok:true, at:Date.now()}}}); somChegou({x:{som:{id:'v2', ok:true, at:Date.now()}}}); ok('22. acerto novo toca uma vez', ouviu() === 'acerto', ouviu());
zera(); somChegou({x:{som:{id:'v3', ok:false, at:Date.now()}}}); ok('23. erro novo', ouviu() === 'erro', ouviu());
S.isMaster = false; ok('24. jogador não vê o botão "Errou"', !/data-dn=/.test(rolLinha(d(12, {id:'k', mid}), true))); S.isMaster = true;

/* botão */
await clicar('[data-som]'); zera(); registrarRolagem(d(12), true); somResultado('', true, false); await w(200);
ok('25. 🔇 não toca nada e fica guardado', ouviu() === '' && localStorage.getItem('mesa-som') === '0' && /🔇/.test(q('[data-som]').textContent));
await clicar('[data-som]'); ok('26. 🔊 volta', MESA_SOM.ligado() && /🔊/.test(q('[data-som]').textContent) && ouviu() === 'dado', ouviu());
return R;
