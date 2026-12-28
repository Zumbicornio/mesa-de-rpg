/* Combate de treino quando o navegador não deixa trocar o localStorage (treino: sim): o QG abre normal, com o banco à vista, e avisa.
   antes: window.__usos = []; window.claude = {use(n){ window.__usos.push(n); return Promise.resolve(null); }}; { const r = window.sessionStorage; Object.defineProperty(window, 'sessionStorage', {configurable:false, get:() => r}); } */
const R = {}; const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const C = window.MESA_TREINO_CFG;
ok('1. o treino não abre', C.falhou && !C.on && !document.getElementById('treino'));
ok('2. o localStorage é o de verdade', localStorage === C.real && !!localStorage.getItem('mesa-homebrew-demo'));
ok('3. o banco foi procurado como sempre', window.__usos.includes('db'), window.__usos.join());
ok('4. avisa a pessoa', /O treino não abriu/.test(document.getElementById('toast').textContent), document.getElementById('toast').textContent);
return R;
