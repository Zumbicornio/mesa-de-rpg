/* Imagem de fundo da masmorra: o mestre põe uma imagem, ela aparece só no piso, salva no andar e respeita "os jogadores veem". */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };
const banco = () => JSON.parse(localStorage.getItem('gerador-masmorras-demo') || '{}');
const clicar = async sel => { const b = document.querySelector(sel); if (b) b.click(); await w(600); return !!b; };

await verComo('Mestre');
const d = MAS.av.gerar({tema:'caverna', tamanho:'pequena', andares:1, nivel:3, jogadores:3, ritmo:'padrao', itens:'normal', semente:'fundo-teste'});
const mid = await MAS.av.guardar(d); await w(300);
MAS.av.abrir(mid, true); S.aba = 'masmorras'; render(true); await w(600);

const inp = document.querySelector('[data-fundo-arq]');
ok('1. painel "Imagem de fundo" na visão geral', !!inp);

/* imagem de teste: magenta, 2:1 */
const cv = document.createElement('canvas'); cv.width = 200; cv.height = 100; const g = cv.getContext('2d'); g.fillStyle = '#ff00ff'; g.fillRect(0, 0, 200, 100);
const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
const dt = new DataTransfer(); dt.items.add(new File([blob], 'fundo.png', {type:'image/png'})); inp.files = dt.files;
inp.dispatchEvent(new Event('change', {bubbles:true})); await w(2000);
await clicar('[data-act="salvar"]'); await w(400);
const f = (banco().masmorras[mid] || {}).mapa.fundo;
ok('2. fundo salvo no mapa, largura do mapa e proporção da imagem', f && f.url && f.w === d.mapa.w && Math.abs(f.h - d.mapa.w / 2) < .02 && f.jog === true && f.op === 1, f ? 'w ' + f.w + ', h ' + f.h : 'sem fundo');

/* pixels: piso fica magenta, rocha não */
await w(500);
const mc = document.getElementById('mapa'), m = d.mapa, k = mc.width / m.w, px = mc.getContext('2d');
const cor = (i, j) => px.getImageData(Math.floor((i + .5) * k), Math.floor((j + .5) * k), 1, 1).data;
const mag = a => a[0] > 200 && a[1] < 80 && a[2] > 200;
let piso = null, rocha = null;
for (let n = 0; n < m.w * m.h && (!piso || !rocha); n++){ const i = n % m.w, j = (n - i) / m.w, v = m.grid[n];
  if (!piso && v === '1' && j < m.h / 2 && !m.doors.some(x => Math.abs(x.x - i) + Math.abs(x.y - j) < 2) && !d.salas.some(s => (s.obj||[]).some(o => i >= o.x - 1 && i <= o.x + o.w && j >= o.y - 1 && j <= o.y + o.h))) piso = [i, j];
  if (!rocha && v === '0' && j < m.h / 2) rocha = [i, j]; }
ok('3. imagem aparece no piso', piso && mag(cor(...piso)), piso && String([...cor(...piso)]));
ok('4. imagem não cobre a rocha', rocha && !mag(cor(...rocha)), rocha && String([...cor(...rocha)]));

/* opacidade */
const op = document.querySelector('select[data-fundo="op"]'); op.value = '0.5'; op.dispatchEvent(new Event('change', {bubbles:true})); await w(300);
await clicar('[data-act="salvar"]'); await w(300);
ok('5. opacidade salva', banco().masmorras[mid].mapa.fundo.op === .5);

/* jogadores: com "veem" ligado a cópia pública leva o fundo; desligado, não */
await clicar('[data-act="publicar"]'); await w(500);
ok('6. jogadores recebem o fundo quando "veem" está ligado', !!(banco().publicas[mid] || {mapa:{}}).mapa.fundo);
const jog = document.querySelector('[data-fundo="jog"]'); jog.checked = false; jog.dispatchEvent(new Event('change', {bubbles:true})); await w(300);
await clicar('[data-act="salvar"]'); await w(500);
ok('7. com "veem" desligado a cópia dos jogadores vem sem fundo', !banco().publicas[mid].mapa.fundo && banco().masmorras[mid].mapa.fundo);

/* tirar */
await clicar('[data-act="fundo-tirar"]'); await clicar('[data-act="salvar"]'); await w(300);
ok('8. tirar a imagem', !banco().masmorras[mid].mapa.fundo);
return R;
