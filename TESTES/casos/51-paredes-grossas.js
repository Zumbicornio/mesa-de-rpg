/* Plantas compactas: parede do tamanho do quadrado, igual por dentro e por fora, e nada da sala vizinha aparece para o jogador. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };
const base = () => document.getElementById('mapa');
const cima = () => document.getElementById('tokens'); /* a camada do escuro (antes dela agora vem a do clima) */
const leitor = cv => { const g = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), p = g.data; return (x, y) => { const k = (Math.floor(y) * cv.width + Math.floor(x)) * 4; return [p[k], p[k + 1], p[k + 2], p[k + 3]]; }; };
const V8 = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
/* pontos dentro do quadrado, longe da divisa */
/* espera o mapa certo estar desenhado: o chão no meio da sala 1 tem cor (não vazio) e o canvas tem a proporção do mapa */
const pronto = async m => { for (let t = 0; t < 40; t++){ const cv = base(); if (cv && cv.width > 50 && Math.abs(cv.width / cv.height - m.w / m.h) < .02){ const q = m.rooms[0], c = cv.width / m.w, p = leitor(cv)((q.x + .5) * c, (q.y + .5) * c); if (p[3] === 255) return true; } await w(100); } return false; };
const PTS = [[.5,.5],[.2,.5],[.8,.5],[.5,.2],[.5,.8]];

await verComo('Mestre');
for (const tema of ['cripta', 'fortaleza', 'templo', 'arcana', 'mansao', 'estalagem', 'docas']){
  const d = MAS.av.gerar({tema, tamanho:'pequena', andares:1, nivel:2, jogadores:2, ritmo:'padrao', itens:'normal', semente:'parede-' + tema});
  const mid = await MAS.av.guardar(d); await w(150); entrarAba('masmorras'); MAS.av.abrir(mid, true); render(true); await w(350);
  const m = d.mapa, desenhou = await pronto(m), cv = base(), c = cv.width / m.w, px = leitor(cv), portas = new Set(m.doors.map(p => p.y * m.w + p.x));
  const ch = n => { const i = n % m.w, j = Math.floor(n / m.w); return (m.chanfros || []).some(q => Math.abs(q.x - i) <= q.s + 1 && Math.abs(q.y - j) <= q.s + 1); };
  let dentro = 0, fora = 0, ruins = 0; const cores = new Set();
  for (let j = 1; j < m.h - 1; j++) for (let i = 1; i < m.w - 1; i++){ const n = j * m.w + i;
    if (m.planta[n] !== '1' || m.grid[n] !== '0' || portas.has(n) || ch(n) || !V8.some(([a, b]) => m.grid[(j + b) * m.w + i + a] !== '0')) continue;
    V8.some(([a, b]) => m.planta[(j + b) * m.w + i + a] !== '1') ? fora++ : dentro++;
    const cs = PTS.map(([u, v]) => px((i + u) * c, (j + v) * c).slice(0, 3).join(','));
    const rgb = cs.map(t => t.split(',').map(Number)); if (rgb.some(q => q.some((v, k) => Math.abs(v - rgb[0][k]) > 6))) ruins++; /* 6: arredondamento da placa de vídeo */ cores.add(cs[0]); }
  /* o triângulo de armadilha e o píer podem passar por cima de poucas paredes */
  ok('1. ' + tema + ': parede cheia e lisa, por dentro e por fora', desenhou && dentro > 10 && fora > 10 && ruins <= (dentro + fora) * .03, dentro + ' de dentro, ' + fora + ' de fora, ' + ruins + ' com desenho por cima, cores ' + [...cores].slice(0, 3).join(' | ') + (desenhou ? '' : ' · MAPA NÃO DESENHADO'));
}

/* jogador, com a luz ligada: atrás da parede é tudo preto */
const d = MAS.av.gerar({tema:'cripta', tamanho:'media', andares:1, nivel:3, jogadores:4, ritmo:'padrao', itens:'normal', semente:'parede-jogador'});
const mid = await MAS.av.guardar(d); await w(200); entrarAba('masmorras'); MAS.av.abrir(mid, true); render(true); await w(500);
document.querySelector('[data-act="sessao"]').click(); await w(800);
await verComo('Jogador'); entrarAba('masmorra'); render(true); await w(500);
const ver = document.querySelector('[data-act="ver"]'); if (ver){ ver.click(); await w(800); }
const im = [...document.querySelectorAll('button')].find(b => /mapa inteiro/i.test(b.textContent)); if (im){ im.click(); await w(600); }
const m = d.mapa, cv = cima(), px = leitor(cv), c = cv.width / m.w, r = m.rooms[0], portas = new Set(m.doors.map(p => p.y * m.w + p.x));
let n = 0, vaza = 0;
const olha = (i, j, a, b) => { /* (i,j) = parede da sala 1; o quadrado atrás dela é (i+a, j+b) */
  if (i < 0 || j < 0 || i + a < 0 || j + b < 0 || i + a >= m.w || j + b >= m.h || m.grid[j * m.w + i] !== '0') return;
  for (const [u, v] of [[.5,.5],[.1,.5],[.9,.5],[.5,.1],[.5,.9]]){ n++; if (px((i + a + u) * c, (j + b + v) * c)[3] < 255) vaza++; } };
for (let i = r.x; i < r.x + r.w; i++){ olha(i, r.y - 1, 0, -1); olha(i, r.y + r.h, 0, 1); }
for (let j = r.y; j < r.y + r.h; j++){ olha(r.x - 1, j, -1, 0); olha(r.x + r.w, j, 1, 0); }
ok('2. jogador não vê nada atrás das paredes da sala', n > 40 && vaza === 0, vaza + ' de ' + n + ' pontos vazando');
const meio = px((r.x + r.w / 2) * c, (r.y + r.h / 2) * c);
ok('3. a própria sala continua visível', meio[3] < 250, 'escuro ' + meio[3]);

/* o navegador descartou o desenho (celular que trocou de aplicativo): o mapa é refeito */
await verComo('Mestre'); entrarAba('masmorras'); MAS.av.abrir(mid, true); render(true); await w(400); await pronto(m);
const k = base(); k.getContext('2d').clearRect(0, 0, k.width, k.height); const meioM = () => leitor(base())((r.x + .5) * base().width / m.w, (r.y + .5) * base().width / m.w)[3];
const antes = meioM(); k.dispatchEvent(new Event('contextlost')); k.dispatchEvent(new Event('contextrestored')); await w(200);
ok('4. mapa descartado pelo navegador volta sozinho', antes === 0 && meioM() === 255, antes + ' → ' + meioM());
return R;
