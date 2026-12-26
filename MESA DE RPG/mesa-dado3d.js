/* ================= DADOS 3D (pedido de 26/12) =================
   window.MESA_DADO3D = {ligado(), mudar(on), pode(dados), html(dados), animar(canvas, dados, cores), teste}. Carregado antes do script principal;
   nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html).
   Só desenho: o resultado já foi sorteado pelo QG (rollExpr / testeD20) e o dado para com a face desse número virada para a tela.
   Desenho próprio em canvas 2D (sem biblioteca nem WebGL): sólidos convexos, faces de costas não aparecem, número pintado no plano da face.
   A escolha vale para o aparelho (localStorage 'mesa-dado3d'); começa ligado. Quem pede menos movimento no sistema fica com o dado simples.
   Aparelho que não dá conta (menos de 18 quadros por segundo em duas rolagens seguidas) volta sozinho ao dado simples até recarregar a página. */
window.MESA_DADO3D = (function(){
'use strict';
const K = 'mesa-dado3d', DUR = 900, MAX = 20; let on = true, lentas = 0, fraco = false;
try { on = localStorage.getItem(K) !== '0'; } catch {}
const menosMov = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/* ---------- vetores ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const uni = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const media = L => [0, 1, 2].map(i => L.reduce((t, v) => t + v[i], 0) / L.length);
const vezes = (A, v) => [dot(A[0], v), dot(A[1], v), dot(A[2], v)];
const mult = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
function giro(e, a){ const [x, y, z] = uni(e), c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]]; }

/* ---------- sólidos: vértices + normais das faces -> face = vértices mais altos naquela direção, em ordem ---------- */
function solido(vs, ns){
  const R = Math.max(...vs.map(v => Math.hypot(...v))); vs = vs.map(v => v.map(x => x / R));
  const faces = ns.map(n0 => { const n = uni(n0), d = vs.map(v => dot(v, n)), M = Math.max(...d), L = vs.filter((v, i) => d[i] > M - 1e-3), c = media(L);
    const e1 = uni(sub(L[0], c)), e2 = cruz(n, e1);
    L.sort((a, b) => Math.atan2(dot(sub(a, c), e2), dot(sub(a, c), e1)) - Math.atan2(dot(sub(b, c), e2), dot(sub(b, c), e1)));
    const raio = Math.min(...L.map((a, i) => { const b = L[(i + 1) % L.length], m = uni(sub(b, a)), w = sub(c, a); return Math.hypot(...sub(w, m.map(x => x * dot(w, m)))); }));
    return {n, c, L, raio}; });
  return faces;
}
const sinais = (a, b, c) => { const r = []; for (const i of a ? [-1, 1] : [0]) for (const j of b ? [-1, 1] : [0]) for (const k of c ? [-1, 1] : [0]) r.push([a * i, b * j, c * k]); return r; };
const F = (1 + Math.sqrt(5)) / 2, cic = L => L.flatMap(([a, b, c]) => [[a, b, c], [b, c, a], [c, a, b]]);
const ICO = cic(sinais(0, 1, F)), DOD = [...sinais(1, 1, 1), ...cic(sinais(0, F, 1 / F))];
const TET = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], OCT = cic(sinais(1, 0, 0)), CUB = sinais(1, 1, 1);
/* d10: dois polos e dez vértices no meio, em zigue-zague; a altura do zigue-zague deixa cada face (pipa) plana */
function d10(){
  const P = 1.12, c = Math.cos(Math.PI / 5), z = P * (1 - c) / (1 + c), eq = [...Array(10)].map((_, i) => [Math.cos(i * Math.PI / 5), Math.sin(i * Math.PI / 5), i % 2 ? z : -z]);
  const vs = [...eq, [0, 0, P], [0, 0, -P]], ns = [];
  for (let i = 0; i < 10; i++){ const cima = i % 2 === 0, polo = [0, 0, cima ? P : -P], a = eq[(i + 9) % 10], b = eq[(i + 1) % 10]; let n = cruz(sub(a, polo), sub(b, polo)); if (dot(n, a) < 0) n = n.map(x => -x); ns.push(n); }
  return solido(vs, ns);
}
const SOL = {}, FAZ = {4:() => solido(TET, TET.map(v => v.map(x => -x))), 6:() => solido(CUB, OCT), 8:() => solido(OCT, CUB), 10:d10, 12:() => solido(DOD, ICO), 20:() => solido(ICO, DOD)};
const sol = f => SOL[f] ||= FAZ[f]();
/* "para cima" do número: um canto da face; no d6, o meio de um lado; no d10, o polo */
function cima(f, face){
  const alvo = f === 6 ? media([face.L[0], face.L[1]]) : f === 10 ? face.L.reduce((a, b) => Math.hypot(...b) * Math.abs(b[2]) > Math.hypot(...a) * Math.abs(a[2]) ? b : a) : face.L[0];
  const d = sub(alvo, face.c), k = dot(d, face.n); return uni(d.map((x, i) => x - k * face.n[i]));
}

/* ---------- dados da rolagem -> dados na tela. d100 = dezena + unidade ---------- */
function abrir(l){
  const r = [];
  (l || []).forEach(d => {
    if (d.f === 100){ if (typeof d.v !== 'number') r.push({f:10, v:1, seg:true}, {f:10, v:1, seg:true}); else { const v = d.v % 100; r.push({f:10, v:Math.floor(v / 10) + 1, rot:i => i + '0', x:d.x}, {f:10, v:v % 10 + 1, rot:i => String(i), x:d.x}); } }
    else r.push({f:d.f, v:typeof d.v === 'number' ? d.v : 1, seg:typeof d.v !== 'number', x:d.x}); });
  return r;
}
const pode = l => on && !fraco && !menosMov() && Array.isArray(l) && l.length > 0 && l.length <= MAX && l.every(d => (d.f === 100 || FAZ[d.f]) && (d.v === '?' || (Number.isInteger(d.v) && d.v >= 1 && d.v <= d.f)));
function caixa(n){
  const L = Math.min(innerWidth * .92, 520), r = n === 1 ? 74 : n === 2 ? 62 : n <= 4 ? 48 : n <= 10 ? 36 : 27, passo = r * 2.25, cols = Math.max(1, Math.min(n, Math.floor(L / passo), n <= 4 ? 4 : 5 + (n > 10 ? 2 : 0))), lin = Math.ceil(n / cols);
  return {W:Math.round(Math.max(200, L)), H:Math.round(lin * passo + 26), r, passo, cols, lin};
}
function html(l){ const c = caixa(abrir(l).length); return `<canvas class="dz-3d" style="width:${c.W}px;height:${c.H}px" aria-hidden="true"></canvas>`; }

/* ---------- desenho ---------- */
const mix = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k)), rgb = c => 'rgb(' + c.join(',') + ')';
const COR = {n:{b:[128, 40, 30], t:'#ffe9b8', l:'#f0cd7a'}, crit:{b:[196, 146, 40], t:'#2a1a06', l:'#fff2c4'}, fumble:{b:[58, 22, 20], t:'#ff9a86', l:'#cf5b43'}, x:{b:[78, 70, 62], t:'#c8bba8', l:'#8a7c6c'}};
const LUZ = uni([-.45, .7, .75]);
function desenha(g, d, A, x, y, r, cor){
  sol(d.f).forEach((face, i) => {
    const n = vezes(A, face.n); if (n[2] <= .02) return;
    const luz = Math.max(0, dot(n, LUZ)), p = face.L.map(v => vezes(A, v));
    g.beginPath(); p.forEach((q, j) => g[j ? 'lineTo' : 'moveTo'](x + q[0] * r, y - q[1] * r)); g.closePath();
    g.fillStyle = rgb(luz > .55 ? mix(cor.b, [255, 235, 205], (luz - .55) * .55) : mix([10, 6, 4], cor.b, .42 + luz)); g.fill();
    g.strokeStyle = cor.l; g.lineWidth = Math.max(1, r * .028); g.lineJoin = 'round'; g.stroke();
    if (n[2] < .22) return;
    const up = vezes(A, d.ups[i]), dir = cruz(up, n), c = vezes(A, face.c), txt = d.seg ? '?' : d.rot ? d.rot(i) : String(i + 1), tam = face.raio * r * (txt.length > 1 ? .98 : 1.18);
    g.save(); g.transform(dir[0], -dir[1], -up[0], up[1], x + c[0] * r, y - c[1] * r);
    g.font = '700 ' + tam.toFixed(1) + 'px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = cor.t; g.fillText(txt, 0, tam * .06);
    if (!d.seg && !d.rot && d.f > 6 && (txt === '6' || txt === '9')) g.fillRect(-tam * .24, tam * .46, tam * .48, Math.max(1, tam * .07)); /* 6 e 9 sublinhados */
    g.restore(); });
}
/* pose final: a face do resultado de frente, com o número em pé, e uma leve inclinação para mostrar os lados */
function pose(d){ const face = sol(d.f)[d.v - 1], up = d.ups[d.v - 1], dir = cruz(up, face.n); const k = d.f === 20 ? .5 : 1; return mult(mult(giro([1, 0, 0], .3 * k), giro([0, 1, 0], -.26 * k)), [dir, up, face.n]); }
function animar(cv, l, o){
  o = o || {}; const D = abrir(l), c = caixa(D.length), dpr = Math.min(2, window.devicePixelRatio || 1), g = cv.getContext('2d'); if (!g) return;
  cv.width = c.W * dpr; cv.height = c.H * dpr;
  D.forEach((d, i) => { d.ups = sol(d.f).map(f => cima(d.f, f)); d.fim = pose(d); d.eixo = uni([Math.random() - .5, Math.random() - .5, Math.random() * .4]); d.voltas = 9 + Math.random() * 5; d.lado = i % 2 ? 1 : -1; d.at = Math.min(.18, i * .025);
    const lin = Math.floor(i / c.cols), n = lin === c.lin - 1 ? D.length - lin * c.cols : c.cols; d.px = c.W / 2 + (i % c.cols - (n - 1) / 2) * c.passo; d.py = 13 + (lin + .5) * c.passo;
    d.cor = COR[d.x ? 'x' : o.crit ? 'crit' : o.fum ? 'fumble' : 'n']; });
  const t0 = performance.now(); let q = 0;
  const quadro = t => {
    if (!cv.isConnected) return; const k = Math.max(0, Math.min(1, (t - t0) / DUR)); q++;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, c.W, c.H);
    D.forEach(d => { const u = Math.max(0, Math.min(1, (k - d.at) / (1 - d.at))), falta = Math.pow(1 - u, 3), alto = Math.abs(Math.cos(u * Math.PI * 2.5)) * Math.pow(1 - u, 1.6);
      const x = d.px + d.lado * falta * c.W * .55, y = d.py - alto * c.r * 1.1, A = u >= 1 ? d.fim : mult(giro(d.eixo, d.voltas * falta), d.fim);
      g.globalAlpha = Math.min(1, u * 8) * (d.x ? .6 : 1) * .35; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, d.py + c.r * .98, c.r * (.8 - alto * .3), c.r * .14, 0, 0, 7); g.fill();
      g.globalAlpha = Math.min(1, u * 8) * (d.x ? .6 : 1); desenha(g, d, A, x, y, c.r, d.cor); });
    g.globalAlpha = 1; if (k < 1) return requestAnimationFrame(quadro);
    cv.dataset.parou = '1'; if (document.visibilityState === 'visible'){ lentas = q * 1000 / DUR < 18 ? lentas + 1 : 0; if (lentas >= 2) fraco = true; } };
  requestAnimationFrame(quadro);
}
function mudar(v){ on = !!v; fraco = false; lentas = 0; try { localStorage.setItem(K, on ? '1' : '0'); } catch {} }
return {ligado:() => on, mudar, pode, html, animar, DUR, teste:{sol, pose, cima, abrir, vezes, caixa, estado:() => ({on, fraco, lentas}), zera(){ fraco = false; lentas = 0; }}};
})();
