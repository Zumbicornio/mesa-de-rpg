/* Jogador abre a masmorra já focado no próprio token; o mapa acompanha quando o token se move; mestre abre normal; pinça bloqueada. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };
const wrap = () => document.querySelector('.mapwrap');
const focado = () => !!(wrap() && wrap().classList.contains('foco'));
/* o token está perto do centro do quadro (ou o quadro está no limite da rolagem) */
function centrado(t){
  const cv = document.getElementById('mapa'), W = wrap(), c = parseFloat(cv.style.width) / MAS.tok.tamMapa().w;
  const ax = (t.x + .5) * c - W.scrollLeft, ay = (t.y + .5) * c - W.scrollTop;
  const bordaX = W.scrollLeft <= 1 || W.scrollLeft >= W.scrollWidth - W.clientWidth - 1, bordaY = W.scrollTop <= 1 || W.scrollTop >= W.scrollHeight - W.clientHeight - 1;
  return {ok:(Math.abs(ax - W.clientWidth / 2) < c * 1.5 || bordaX) && (Math.abs(ay - W.clientHeight / 2) < c * 1.5 || bordaY), dx:Math.round(ax - W.clientWidth / 2), dy:Math.round(ay - W.clientHeight / 2)};
}

ok('pinça: a página só permite rolar', getComputedStyle(document.documentElement).touchAction === 'pan-x pan-y' && getComputedStyle(document.body).touchAction === 'pan-x pan-y');

/* mestre: salva e mostra a masmorra aos jogadores; não abre focado */
entrarAba('masmorras'); render(true); await w(500);
[...document.querySelectorAll('button')].find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
document.querySelector('[data-act="publicar"]').click(); await w(800);
ok('mestre abre a masmorra com o mapa inteiro', wrap() && !focado());

/* jogador: abre focado no próprio token */
await verComo('Jogador');
entrarAba('masmorra'); render(true); await w(500);
const ver = document.querySelector('[data-act="ver"]'); if (ver){ ver.click(); await w(800); }
const meu = () => MAS.tok.lista().find(t => t.pj && t.dono === S.myId);
ok('jogador abre a masmorra já focado', focado(), ver ? 'abriu pela lista' : 'abriu direto');
await w(300);
let c0 = centrado(meu());
ok('o token do jogador fica no centro do quadro', meu() && c0.ok, JSON.stringify(c0));

/* o token anda (setas do teclado, como no arraste): o mapa acompanha */
const t0 = meu(), cv = document.getElementById('mapa'), rc = cv.getBoundingClientRect(), cc = rc.width / MAS.tok.tamMapa().w;
cv.dispatchEvent(new PointerEvent('click', {clientX:rc.left + (t0.x + .5) * cc, clientY:rc.top + (t0.y + .5) * cc, bubbles:true, pointerType:'touch'})); await w(300);
ok('toque no próprio token seleciona o token (prioridade do toque)', !!document.querySelector('.tok-sel') && !document.querySelector('[data-act="sel"][data-i=""]'));
const s0 = {l:wrap().scrollLeft, t:wrap().scrollTop};
let andou = false;
for (const tecla of ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight']){
  for (let i = 0; i < 6; i++) document.dispatchEvent(new KeyboardEvent('keydown', {key:tecla, bubbles:true}));
  await w(150); if (meu().x !== t0.x || meu().y !== t0.y){ andou = true; break; }
}
await w(1200);
const c1 = centrado(meu());
ok('o token andou', andou, t0.x + ',' + t0.y + ' → ' + meu().x + ',' + meu().y);
/* para onde a rolagem deveria ir: token no centro, respeitando os limites do quadro */
const W1 = wrap(), c_ = parseFloat(document.getElementById('mapa').style.width) / MAS.tok.tamMapa().w, tk = meu();
const alvoL = Math.max(0, Math.min(W1.scrollWidth - W1.clientWidth, (tk.x + .5) * c_ - W1.clientWidth / 2)), alvoT = Math.max(0, Math.min(W1.scrollHeight - W1.clientHeight, (tk.y + .5) * c_ - W1.clientHeight / 2));
ok('a rolagem foi exatamente para o token', Math.abs(W1.scrollLeft - alvoL) <= 2 && Math.abs(W1.scrollTop - alvoT) <= 2 && (Math.abs(alvoL - s0.l) > 2 || Math.abs(alvoT - s0.t) > 2), 'esperado ' + Math.round(alvoL) + ',' + Math.round(alvoT) + ' · antes ' + Math.round(s0.l) + ',' + Math.round(s0.t));
ok('o mapa acompanhou o token até o centro', c1.ok, JSON.stringify(c1) + ' rolagem ' + s0.l + ',' + s0.t + ' → ' + Math.round(wrap().scrollLeft) + ',' + Math.round(wrap().scrollTop));
render(true); await w(300);
ok('depois de redesenhar a tela continua no token', focado() && centrado(meu()).ok);

/* "Ver mapa inteiro" fica lembrado neste aparelho */
document.querySelector('[data-act="foco-sair"]').click(); await w(300);
ok('Ver mapa inteiro tira o foco e é lembrado', !focado() && localStorage.getItem('mesa-foco-jog') === '0');
MAS.reset(); render(true); await w(300);
const ver2 = document.querySelector('[data-act="ver"]'); if (ver2){ ver2.click(); await w(600); }
ok('reabrindo, respeita a escolha (sem foco)', !focado());
document.querySelector('[data-act="foco"]').click(); await w(400);
ok('Focar no meu token volta e é lembrado', focado() && localStorage.getItem('mesa-foco-jog') === '1');

/* volta ao mestre: sem foco */
await verComo('Mestre');
entrarAba('masmorras'); render(true); await w(400);
ok('mestre continua abrindo sem foco', !focado());
localStorage.removeItem('mesa-foco-jog');
return R;
