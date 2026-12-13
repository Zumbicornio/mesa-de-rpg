/* Clique/toque no mapa: o token tem prioridade sobre a sala (aparelhos que só mandam o clique, sem eventos de arrastar). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const salaAberta = () => !!document.querySelector('[data-act="sel"][data-i=""]');
const tokSel = () => document.querySelector('.tok-sel');

entrarAba('masmorras'); render(true); await w(500);
const salvar = [...document.querySelectorAll('button')].find(x => /^Salvar/.test(x.textContent.trim())); if (salvar) salvar.click(); await w(800);
const pos = (gx, gy) => { const cv = document.getElementById('mapa'), rc = cv.getBoundingClientRect(), c = rc.width / MAS.tok.tamMapa().w; return {x:rc.left + gx * c, y:rc.top + gy * c, c}; };
const clique = async (p, toque) => { document.getElementById('mapa').dispatchEvent(new PointerEvent('click', {clientX:p.x, clientY:p.y, bubbles:true, pointerType:toque ? 'touch' : 'mouse'})); await w(300); };
const t = MAS.tok.lista().find(x => x.pj);
ok('masmorra salva com token do grupo', !!salvar && !!t);

await clique(pos(t.x + .5, t.y + .5));
ok('clique no token seleciona o token e não abre a sala', !!tokSel() && tokSel().innerText.includes(t.nome.split(' ')[0]) && !salaAberta());
await clique(pos(t.x + .5, t.y + .5));
ok('clicar de novo tira a seleção', !tokSel() && !salaAberta());

/* toque um pouco fora do círculo do token (dedo impreciso): ainda pega o token */
const p = pos(t.x + .5, t.y + .5), fora = {x:p.x + p.c * .46 + 9, y:p.y};
await clique(fora, true);
ok('toque perto do token (folga de 14 px) pega o token', !!tokSel() && !salaAberta());
await clique(pos(t.x + .5, t.y + .5));

/* sem token perto: a sala abre como antes */
const livre = MAS.tok.lista().every(o => !(o.x === t.x + 1 && o.y === t.y));
await clique(pos(t.x + 1.5, t.y + .5));
ok('clique no chão sem token abre a sala', livre && salaAberta() && !tokSel());
const v = document.querySelector('[data-act="sel"][data-i=""]'); if (v) v.click(); await w(300);

/* com a sala aberta, clicar no token continua selecionando o token */
await clique(pos(t.x + 1.5, t.y + .5));
await clique(pos(t.x + .5, t.y + .5));
ok('com a sala aberta, o token ainda tem prioridade', !!tokSel());
return R;
