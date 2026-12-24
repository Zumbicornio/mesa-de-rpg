/* QG do Aventureiro — música por ambiente (spec DOCUMENTOS/musica-ambiente.md), feita na hora com Web Audio: nenhum arquivo para baixar
   e nenhuma licença de terceiros. Carregado antes do script principal. Nunca declarar const/let no nível de cima deste arquivo.

   window.MESA_MUSICA = {tocar(tema, clima), parar(), botao(), acao(nome, el), aberto(), fechar(), ligado(), teste}
   Cena = sons do lugar (CAMADAS) + trilha (acordes, melodia e, no combate e no chefe, tambores e baixo). Climas: explorar, combate, chefe.
   A troca de cena é suave (TROCA s). Um agendador olha OLHAR s à frente e marca os sons soltos (goteiras, pássaros, notas, tambores).
   O botão 🎵 e o volume valem só para este aparelho (localStorage 'mesa-musica' e 'mesa-musica-vol').
   O navegador só libera o áudio depois de um toque na página: o contexto nasce no primeiro toque ou tecla. */
window.MESA_MUSICA = (function(){
'use strict';
const K_ON = 'mesa-musica', K_VOL = 'mesa-musica-vol', TROCA = 3, OLHAR = 1.5;
const CLIMAS = ['explorar', 'combate', 'chefe'], NOME_CLIMA = {explorar:'Explorar', combate:'Combate', chefe:'Chefe'};
/* quanto do ambiente e quanto da trilha em cada clima */
const NIVEIS = {explorar:{amb:1, tri:.55}, combate:{amb:.45, tri:.85}, chefe:{amb:.3, tri:1}};
let ctx = null, saida = null, cena = null, alvo = null, on = true, vol = .6, menu = false;
try { on = localStorage.getItem(K_ON) !== '0'; const v = parseFloat(localStorage.getItem(K_VOL)); if (v >= 0 && v <= 1) vol = v; } catch {}

/* ---------------- utilidades ---------------- */
const rnd = (a, b) => a + Math.random() * (b - a);
const escolha = L => L[Math.floor(Math.random() * L.length)];
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const MODOS = {jonico:[0, 2, 4, 5, 7, 9, 11], dorico:[0, 2, 3, 5, 7, 9, 10], frigio:[0, 1, 3, 5, 7, 8, 10], lidio:[0, 2, 4, 6, 7, 9, 11], mixolidio:[0, 2, 4, 5, 7, 9, 10], eolio:[0, 2, 3, 5, 7, 8, 10]};
/* nota (MIDI) do grau g da escala, a partir da tônica (graus negativos descem) */
const grau = (esc, ton, g) => { const n = esc.length, o = Math.floor(g / n), i = ((g % n) + n) % n; return ton + esc[i] + 12 * o; };
const pos = v => Math.max(.0002, v);
const igual = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);

/* ruídos branco e marrom (4 s, com as pontas emendadas para o laço não estalar), um par por contexto */
const BUF = new WeakMap();
function bufs(c){
  let b = BUF.get(c); if (b) return b;
  const sr = c.sampleRate, n = Math.floor(sr * 4), F = Math.floor(sr * .05), mk = () => c.createBuffer(1, n, sr), w = mk(), m = mk(), dw = w.getChannelData(0), dm = m.getChannelData(0);
  let u = 0; for (let i = 0; i < n; i++){ const x = Math.random() * 2 - 1; dw[i] = x; u = (u + .02 * x) / 1.02; dm[i] = u * 3.5; }
  [dw, dm].forEach(d => { for (let i = 0; i < F; i++){ const k = i / F; d[i] = d[i] * k + d[n - F + i] * (1 - k); } });
  b = {branco:w, marrom:m, fim:(n - F) / sr}; BUF.set(c, b); return b;
}
function fonte(c, tipo, t){ const s = c.createBufferSource(), b = bufs(c); s.buffer = b[tipo]; s.loop = true; s.loopEnd = b.fim; s.start(t, Math.random() * 3); return s; }
/* eco (reverberação) com tantos segundos, um por contexto e tamanho */
const ECOS = new WeakMap();
function ecoBuf(c, seg){
  let m = ECOS.get(c); if (!m){ m = new Map(); ECOS.set(c, m); } if (m.has(seg)) return m.get(seg);
  const n = Math.floor(c.sampleRate * seg), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++){ const d = b.getChannelData(ch); for (let i = 0; i < n; i++){ const t = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * Math.min(1, i / 200); } }
  m.set(seg, b); return b;
}
function lfo(c, param, taxa, prof, t){ const o = c.createOscillator(), g = c.createGain(); o.frequency.value = taxa; g.gain.value = prof; o.connect(g); g.connect(param); o.start(t); return o; }
function env(g, t, a, v, d){ g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(pos(v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
/* nota solta: oscilador com envelope, deslize de altura (f1) e filtro opcionais */
function tom(c, dest, t, f, o = {}){
  const {tipo = 'sine', a = .005, d = .3, v = .2, f1 = 0, fd = 0, filtro = null, det = 0} = o;
  const os = c.createOscillator(), g = c.createGain(); os.type = tipo; os.frequency.setValueAtTime(f, t); if (det) os.detune.value = det;
  if (f1) os.frequency.exponentialRampToValueAtTime(f1, t + (fd || a + d));
  let x = os; if (filtro){ const fl = c.createBiquadFilter(); fl.type = filtro.tipo || 'lowpass'; fl.frequency.value = Math.min(filtro.f, c.sampleRate / 2.2); fl.Q.value = filtro.q || .7; os.connect(fl); x = fl; }
  x.connect(g); g.connect(dest); env(g, t, a, v, d); os.start(t); os.stop(t + a + d + .05);
}
/* sopro de ruído filtrado */
function sopro(c, dest, t, o = {}){
  const {tipo = 'bandpass', f = 1000, f1 = 0, q = 1, a = .005, d = .1, v = .2, ruido = 'branco'} = o;
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = bufs(c)[ruido];
  fl.type = tipo; fl.frequency.setValueAtTime(f, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + a + d); fl.Q.value = q;
  s.connect(fl); fl.connect(g); g.connect(dest); env(g, t, a, v, d); s.start(t, Math.random() * 3); s.stop(t + a + d + .05);
}
function bumbo(c, dest, t, f, v){ tom(c, dest, t, f * 2.6, {a:.003, d:.45, v, f1:f, fd:.09}); sopro(c, dest, t, {tipo:'lowpass', f:300, q:.7, a:.002, d:.08, v:v * .5, ruido:'marrom'}); }
/* agenda de sons soltos: chama fazer(t) e espera passo() segundos, até "ate" */
function solto(t0, fazer, passo){ let prox = t0; return {agendar(ate){ while (prox < ate){ const p = fazer(prox); prox = typeof p === 'number' && p > prox ? p : prox + passo(); } }}; }

/* ---------------- sons do lugar ---------------- */
const CAMADAS = {
  vento(c, bus, t, v, op){ const f0 = op.f || 420, nos = [];
    [[f0, .9], [f0 * 2.3, .45]].forEach(([f, k]) => { const s = fonte(c, 'marrom', t), fl = c.createBiquadFilter(), g = c.createGain();
      fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = .8; g.gain.value = v * k * .9; s.connect(fl); fl.connect(g); g.connect(bus);
      nos.push(s, lfo(c, fl.frequency, rnd(.05, .11), f * .45, t), lfo(c, g.gain, rnd(.04, .09), v * k * .6, t)); });
    return {nos}; },
  ronco(c, bus, t, v){ const s = fonte(c, 'marrom', t), fl = c.createBiquadFilter(), g = c.createGain(); fl.type = 'lowpass'; fl.frequency.value = 140; g.gain.value = v * .36;
    s.connect(fl); fl.connect(g); g.connect(bus); return {nos:[s, lfo(c, g.gain, .06, v * .16, t)]}; },
  goteiras(c, bus, t, v, op){ const taxa = op.taxa || .5;
    return solto(t + rnd(.2, 1.5), p => { const f = rnd(1100, 2600); tom(c, bus, p, f, {a:.002, d:rnd(.06, .12), v:v * rnd(.12, .3), f1:f * .55, fd:.05});
      if (Math.random() < .2) tom(c, bus, p + rnd(.08, .2), f * rnd(.8, 1.1), {a:.002, d:.07, v:v * .1, f1:f * .5, fd:.05}); }, () => rnd(.3, 2.2) / taxa); },
  pedras(c, bus, t, v){ return solto(t + rnd(6, 15), p => { let tt = p; for (let i = 0, n = 3 + Math.floor(Math.random() * 6); i < n; i++){ sopro(c, bus, tt, {f:rnd(600, 2200), q:2, a:.001, d:rnd(.01, .04), v:v * rnd(.15, .4)}); tt += rnd(.03, .14); } }, () => rnd(12, 30)); },
  fogo(c, bus, t, v){ const s = fonte(c, 'marrom', t), fl = c.createBiquadFilter(), g = c.createGain(); fl.type = 'lowpass'; fl.frequency.value = 320; g.gain.value = v * .36;
    s.connect(fl); fl.connect(g); g.connect(bus);
    const cr = solto(t + .1, p => { const pop = Math.random() < .08; sopro(c, bus, p, {tipo:'highpass', f:rnd(1500, 4500), q:.7, a:.001, d:pop ? rnd(.02, .05) : rnd(.004, .02), v:v * (pop ? rnd(.3, .5) : rnd(.05, .18))}); },
      () => Math.random() < .3 ? rnd(.01, .05) : rnd(.08, .45));
    return {nos:[s, lfo(c, g.gain, 1.7, v * .12, t), lfo(c, fl.frequency, .3, 80, t)], agendar:cr.agendar}; },
  agua(c, bus, t, v){ const s = fonte(c, 'branco', t), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain();
    f1.type = 'bandpass'; f1.frequency.value = 900; f1.Q.value = .6; f2.type = 'lowpass'; f2.frequency.value = 2200; g.gain.value = v * .18;
    s.connect(f1); f1.connect(f2); f2.connect(g); g.connect(bus);
    const bo = solto(t + .2, p => { const f = rnd(250, 600); tom(c, bus, p, f, {a:.003, d:rnd(.03, .07), v:v * rnd(.04, .1), f1:f * rnd(1.8, 2.6)}); }, () => rnd(.05, .5));
    return {nos:[s, lfo(c, f1.frequency, 3.1, 250, t), lfo(c, f1.frequency, .37, 300, t), lfo(c, g.gain, 5.3, v * .045, t)], agendar:bo.agendar}; },
  ondas(c, bus, t, v){ const s = fonte(c, 'marrom', t), fl = c.createBiquadFilter(), g = c.createGain(); fl.type = 'lowpass'; fl.frequency.value = 700; g.gain.value = v * .36;
    s.connect(fl); fl.connect(g); g.connect(bus); return {nos:[s, lfo(c, g.gain, .085, v * .3, t), lfo(c, fl.frequency, .085, 400, t)]}; },
  multidao(c, bus, t, v, op){
    const vozes = [300, 520, 800, 1150, 1700, 2400].map(f => { const s = fonte(c, 'marrom', t), fl = c.createBiquadFilter(), g = c.createGain();
      fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = 3; g.gain.value = .0001; s.connect(fl); fl.connect(g); g.connect(bus); return {s, g, f}; });
    const fala = solto(t, p => { vozes.forEach(x => x.g.gain.setTargetAtTime(v * rnd(.1, 1) * (x.f > 1500 ? .9 : 1.6), p, rnd(.05, .15))); }, () => rnd(.12, .35));
    const copos = op.copos ? solto(t + rnd(1, 4), p => { const f = rnd(2200, 3200); [1, 2.71, 4.1].forEach((k, i) => tom(c, bus, p, f * k, {a:.001, d:rnd(.15, .4) / (i + 1), v:v * .06 / (i + 1)})); }, () => rnd(1.5, 6)) : null;
    return {nos:vozes.map(x => x.s), agendar(ate){ fala.agendar(ate); if (copos) copos.agendar(ate); }}; },
  passaros(c, bus, t, v, op){ const taxa = op.taxa || .35;
    return solto(t + rnd(.5, 2), p => { const tipo = Math.random(); let tt = p;
      if (tipo < .5){ const n = 2 + Math.floor(Math.random() * 5), f = rnd(2600, 4200); for (let i = 0; i < n; i++){ tom(c, bus, tt, f * rnd(.9, 1.1), {a:.005, d:rnd(.04, .08), v:v * .25, f1:f * rnd(1.2, 1.5)}); tt += rnd(.07, .13); } }
      else if (tipo < .8){ const f = rnd(1600, 2200); tom(c, bus, tt, f, {a:.02, d:.18, v:v * .22, f1:f * .75}); tom(c, bus, tt + .28, f * .9, {a:.02, d:.22, v:v * .2, f1:f * .7}); }
      else { const f = rnd(3000, 3800); for (let i = 0; i < 8; i++){ tom(c, bus, tt, f, {a:.002, d:.02, v:v * .15, f1:f * .8}); tt += .035; } } }, () => rnd(.8, 4) / taxa); },
  grilos(c, bus, t, v){ const f0 = rnd(4200, 4800); return solto(t + rnd(.1, .6), p => { for (let i = 0; i < 3; i++) tom(c, bus, p + i * .045, f0, {a:.004, d:.025, v:v * .15}); }, () => rnd(.45, .9)); },
  sapos(c, bus, t, v){ return solto(t + rnd(.3, 1.5), p => {
      const f = rnd(110, 190), dur = rnd(.12, .26), o = c.createOscillator(), am = c.createOscillator(), amg = c.createGain(), fl = c.createBiquadFilter(), vca = c.createGain(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = f; am.frequency.value = rnd(22, 34); amg.gain.value = .5; vca.gain.value = .5; fl.type = 'bandpass'; fl.frequency.value = rnd(450, 800); fl.Q.value = 3;
      am.connect(amg); amg.connect(vca.gain); o.connect(fl); fl.connect(vca); vca.connect(g); g.connect(bus);
      env(g, p, .01, v * .65, dur); o.start(p); am.start(p); o.stop(p + dur + .05); am.stop(p + dur + .05); }, () => Math.random() < .4 ? rnd(.3, .5) : rnd(.8, 3)); },
  zumbido(c, bus, t, v, op){ const base = op.f || 110, nos = [];
    [[base, .5], [base * 1.5 + .6, .3], [base * 2 + .35, .25], [base * 3.01, .08]].forEach(([f, k]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = v * k * .11;
      o.connect(g); g.connect(bus); o.start(t); nos.push(o, lfo(c, g.gain, rnd(.05, .2), v * k * .045, t)); });
    const br = solto(t + rnd(1, 3), p => { tom(c, bus, p, escolha([1, 1.25, 1.5, 2, 2.5, 3]) * base * 8, {a:rnd(.4, 1), d:rnd(1, 2.5), v:v * .05}); }, () => rnd(1.5, 5));
    return {nos, agendar:br.agendar}; },
  coro(c, bus, t, v, op){ const base = op.f || 65.4, nos = [], forms = [[700, 6, 1], [1150, 8, .5], [2600, 10, .2]];
    [base, base * 1.5, base * 2].forEach((f, i) => [-7, 7].forEach(det => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det + rnd(-3, 3); g.gain.value = v * .27 / (i + 1);
      forms.forEach(([ff, q, k]) => { const fl = c.createBiquadFilter(), fg = c.createGain(); fl.type = 'bandpass'; fl.frequency.value = ff; fl.Q.value = q; fg.gain.value = k; o.connect(fl); fl.connect(fg); fg.connect(g); });
      g.connect(bus); o.start(t); nos.push(o, lfo(c, g.gain, rnd(.03, .07), v * .15 / (i + 1), t)); }));
    return {nos}; },
  sino(c, bus, t, v, op){ const f0 = op.f || 196;
    return solto(t + rnd(op.ini || 3, 10), p => { const f = f0 * escolha([1, 1, 1.5, .75]);
      [[1, 1, 4], [2, .6, 3], [2.76, .4, 2.2], [5.4, .25, 1.4], [8.9, .12, .8]].forEach(([k, a, d]) => tom(c, bus, p, f * k, {a:.004, d, v:v * .12 * a})); }, () => rnd(op.min || 9, op.max || 22)); },
  rangidos(c, bus, t, v, op){ return solto(t + rnd(2, 8), p => {
      const dur = rnd(.35, 1), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), am = c.createOscillator(), amg = c.createGain(), vca = c.createGain(), f = rnd(250, 500);
      s.buffer = bufs(c).branco; fl.type = 'bandpass'; fl.Q.value = 18; fl.frequency.setValueAtTime(f, p); fl.frequency.linearRampToValueAtTime(f * rnd(1.3, 1.9), p + dur);
      am.frequency.value = rnd(14, 28); amg.gain.value = .5; vca.gain.value = .5; am.connect(amg); amg.connect(vca.gain);
      s.connect(fl); fl.connect(vca); vca.connect(g); g.connect(bus); env(g, p, dur * .3, v * 6, dur * .7);
      s.start(p, Math.random() * 3); am.start(p); s.stop(p + dur + .05); am.stop(p + dur + .05); }, () => rnd(op.min || 5, op.max || 14)); },
  correntes(c, bus, t, v){ return solto(t + rnd(5, 12), p => { let tt = p; for (let i = 0, n = 3 + Math.floor(Math.random() * 4); i < n; i++){ const f = rnd(1800, 3200);
      [1, 1.47, 2.09].forEach((k, j) => tom(c, bus, tt, f * k, {a:.001, d:rnd(.08, .18), v:v * .12 / (j + 1)})); tt += rnd(.06, .16); } }, () => rnd(10, 25)); },
  tambores(c, bus, t, v){ return solto(t + rnd(1, 4), p => { let tt = p; const n = 2 + Math.floor(Math.random() * 4), passo = rnd(.35, .5);
      for (let i = 0; i < n; i++){ bumbo(c, bus, tt, rnd(55, 75), v * (i === 0 ? .5 : .32)); tt += passo; } return tt + rnd(3, 8); }, () => 5); },
  ratos(c, bus, t, v){ return solto(t + rnd(4, 12), p => { let tt = p; for (let i = 0, n = 1 + Math.floor(Math.random() * 3); i < n; i++){ const f = rnd(3200, 5000);
      tom(c, bus, tt, f, {a:.005, d:rnd(.04, .09), v:v * .1, f1:f * rnd(1.1, 1.3)}); tt += rnd(.08, .2); } }, () => rnd(6, 18)); },
  relogio(c, bus, t, v){ let k = 0; return solto(Math.ceil(t) + .5, p => { sopro(c, bus, p, {f:k++ % 2 ? 2400 : 3000, q:6, a:.001, d:.025, v:v * .55}); }, () => 1); },
  gaivotas(c, bus, t, v){ return solto(t + rnd(3, 10), p => { let tt = p; for (let i = 0, n = 1 + Math.floor(Math.random() * 3); i < n; i++){ const f = rnd(1300, 1700);
      tom(c, bus, tt, f, {tipo:'triangle', a:.03, d:rnd(.25, .45), v:v * .22, f1:f * .65}); tt += rnd(.35, .6); } }, () => rnd(8, 20)); },
  ave(c, bus, t, v){ return solto(t + rnd(3, 10), p => { const f = rnd(2200, 2800); tom(c, bus, p, f, {a:.05, d:1.1, v:v * .15, f1:f * .7}); }, () => rnd(15, 30)); }
};

/* ---------------- os 15 ambientes (temas do gerador de masmorras) ---------------- */
const TEMAS = {
  cripta:   {nome:'Cripta', eco:3.5, molhado:.45, camadas:[['vento', .35, {f:300}], ['goteiras', .5, {taxa:.4}], ['sino', .5, {f:174.6, min:14, max:30}]], modo:'frigio', ton:50, prog:[0, 5, 3, 0], pad:'escuro', instr:'sino', notas:.45},
  caverna:  {nome:'Cavernas', eco:5, molhado:.6, camadas:[['ronco', .5], ['goteiras', .8, {taxa:.9}], ['pedras', .5], ['vento', .15, {f:250}]], modo:'eolio', ton:49, prog:[0, 3, 5, 4], pad:'escuro', instr:'harpa', notas:.4},
  fortaleza:{nome:'Fortaleza em ruínas', eco:2.5, molhado:.35, camadas:[['vento', .75, {f:480}], ['rangidos', .5], ['correntes', .5]], modo:'dorico', ton:52, prog:[0, 3, 6, 0], pad:'suave', instr:'flauta', notas:.5},
  templo:   {nome:'Templo profano', eco:4.5, molhado:.55, camadas:[['coro', .7, {f:65.4}], ['sino', .55, {f:130.8, min:10, max:22}], ['goteiras', .25, {taxa:.25}]], modo:'frigio', ton:48, prog:[0, 1, 5, 0], pad:'coro', instr:'sino', notas:.35},
  esgoto:   {nome:'Esgotos', eco:3, molhado:.45, camadas:[['agua', .8], ['goteiras', .6, {taxa:.7}], ['ratos', .6]], modo:'eolio', ton:53, prog:[0, 6, 5, 4], pad:'escuro', instr:'harpa', notas:.4},
  covil:    {nome:'Covil goblinoide', eco:2.2, molhado:.3, camadas:[['fogo', .7], ['tambores', .6], ['vento', .15, {f:350}]], modo:'frigio', ton:45, prog:[0, 1, 0, 6], pad:'escuro', instr:'alaude', notas:.4},
  arcana:   {nome:'Ruínas arcanas', eco:4, molhado:.55, camadas:[['zumbido', .6, {f:110}], ['vento', .15, {f:600}]], modo:'lidio', ton:50, prog:[0, 1, 0, 4], pad:'brilho', instr:'sino', notas:.6},
  floresta: {nome:'Floresta selvagem', eco:1.2, molhado:.2, camadas:[['vento', .45, {f:1500}], ['passaros', .8]], modo:'dorico', ton:55, prog:[0, 3, 0, 6], pad:'suave', instr:'flauta', notas:.6},
  pantano:  {nome:'Pântano', eco:1.4, molhado:.25, camadas:[['sapos', .8], ['grilos', .5], ['grilos', .35], ['agua', .2]], modo:'eolio', ton:46, prog:[0, 5, 6, 0], pad:'suave', instr:'harpa', notas:.45},
  montanha: {nome:'Montanhas e penhascos', eco:2, molhado:.3, camadas:[['vento', .8, {f:520}], ['ave', .7]], modo:'dorico', ton:50, prog:[0, 6, 3, 0], pad:'suave', instr:'flauta', notas:.5},
  ermos:    {nome:'Estradas e ermos', eco:1.2, molhado:.2, camadas:[['vento', .55, {f:700}], ['grilos', .45], ['passaros', .2, {taxa:.12}]], modo:'dorico', ton:57, prog:[0, 3, 4, 0], pad:'suave', instr:'alaude', notas:.55},
  cidade:   {nome:'Ruas da cidade', eco:1.5, molhado:.25, camadas:[['multidao', .8], ['sino', .4, {f:261.6, min:18, max:40}]], modo:'mixolidio', ton:53, prog:[0, 6, 3, 0], pad:'suave', instr:'alaude', notas:.6},
  mansao:   {nome:'Mansão nobre', eco:2, molhado:.3, camadas:[['relogio', .5], ['rangidos', .35, {min:8, max:20}], ['fogo', .3]], modo:'eolio', ton:52, prog:[0, 5, 1, 4], pad:'suave', instr:'harpa', notas:.5},
  estalagem:{nome:'Taverna e estalagem', eco:1.3, molhado:.2, camadas:[['multidao', .8, {copos:true}], ['fogo', .45]], modo:'mixolidio', ton:50, prog:[0, 6, 3, 0], pad:'suave', instr:'alaude', notas:.85, comp:4},
  docas:    {nome:'Armazéns e docas', eco:1.6, molhado:.25, camadas:[['ondas', .65], ['gaivotas', .6], ['rangidos', .35, {min:6, max:14}]], modo:'dorico', ton:48, prog:[0, 3, 6, 0], pad:'suave', instr:'flauta', notas:.5}
};

/* ---------------- trilha ---------------- */
const TIMBRES = {escuro:{onda:'sawtooth', corte:700, det:8, ata:2.5, sol:3}, suave:{onda:'triangle', corte:2000, det:5, ata:2, sol:3}, coro:{onda:'sawtooth', corte:1100, det:12, ata:2.5, sol:3.5}, brilho:{onda:'triangle', corte:3500, det:4, ata:2, sol:3.5}};
function acordePad(c, dest, t, dur, notas, tb, v){
  notas.forEach((m, i) => { const g = c.createGain(), fl = c.createBiquadFilter(), vv = v * (i === 0 ? 1 : .65) / notas.length;
    fl.type = 'lowpass'; fl.frequency.value = tb.corte; fl.Q.value = .5;
    [-tb.det, tb.det].forEach(d => { const o = c.createOscillator(); o.type = tb.onda; o.frequency.value = hz(m); o.detune.value = d; o.connect(fl); o.start(t); o.stop(t + dur + tb.sol + .1); });
    fl.connect(g); g.connect(dest);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(pos(vv), t + tb.ata); g.gain.setValueAtTime(pos(vv), t + Math.max(dur, tb.ata)); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(dur, tb.ata) + tb.sol); });
}
const INSTR = {
  harpa(c, d, t, f, v){ tom(c, d, t, f, {tipo:'triangle', a:.004, d:1.6, v:v * .5, filtro:{f:f * 4}}); tom(c, d, t, f * 2, {a:.004, d:.9, v:v * .16}); },
  sino(c, d, t, f, v){ [[1, 1, 2.2], [2.01, .35, 1.4], [3.02, .2, .9], [4.17, .1, .6]].forEach(([k, a, du]) => tom(c, d, t, f * k, {a:.003, d:du, v:v * .4 * a})); },
  flauta(c, d, t, f, v){ const du = rnd(.8, 1.6), o = c.createOscillator(), g = c.createGain(), vb = c.createOscillator(), vg = c.createGain();
    o.frequency.value = f; vb.frequency.value = 5; vg.gain.value = f * .006; vb.connect(vg); vg.connect(o.frequency); o.connect(g); g.connect(d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(pos(v * .35), t + .15); g.gain.setValueAtTime(pos(v * .35), t + du); g.gain.exponentialRampToValueAtTime(.0001, t + du + .4);
    o.start(t); vb.start(t); o.stop(t + du + .5); vb.stop(t + du + .5); sopro(c, d, t, {f:f * 2, q:2, a:.02, d:.15, v:v * .04}); },
  alaude(c, d, t, f, v){ tom(c, d, t, f, {tipo:'sawtooth', a:.002, d:.5, v:v * .28, filtro:{f:f * 3, q:2}}); tom(c, d, t, f * 2, {tipo:'triangle', a:.002, d:.3, v:v * .1}); }
};
function metais(c, d, t, f, dur, v){
  const g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 2;
  fl.frequency.setValueAtTime(300, t); fl.frequency.exponentialRampToValueAtTime(1400, t + .25); fl.frequency.exponentialRampToValueAtTime(600, t + dur);
  [-9, 9].forEach(det => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(fl); o.start(t); o.stop(t + dur + .6); });
  fl.connect(g); g.connect(d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(pos(v), t + .15); g.gain.setValueAtTime(pos(v), t + dur); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .5);
}
function trilha(c, bus, t, tema, clima){
  const T = TEMAS[tema];
  const modo = clima === 'chefe' ? 'frigio' : clima === 'combate' && ['jonico', 'lidio', 'mixolidio'].includes(T.modo) && tema !== 'estalagem' ? 'eolio' : T.modo;
  const esc = MODOS[modo], ton = T.ton, bpm = clima === 'combate' ? 112 : clima === 'chefe' ? 88 : 0, col = bpm ? 60 / bpm / 2 : 0;
  const prog = clima === 'explorar' ? T.prog : clima === 'combate' ? [0, 0, 5, 6] : [0, 0, 1, 0];
  const comp = clima === 'explorar' ? (T.comp || 7) : col * 16; /* acorde a cada 2 compassos no combate e no chefe */
  const tb = clima === 'chefe' ? TIMBRES.escuro : clima === 'combate' ? {...TIMBRES[T.pad], ata:.6, sol:1.5} : TIMBRES[T.pad];
  const hist = []; let pc = t, ic = 0, pm = t + rnd(1.5, 3), pb = t, ib = 0, ult = 0;
  const acordeEm = tm => { let g = prog[0]; for (const x of hist) if (x.t <= tm + 1e-6) g = x.g; return g; };
  return {agendar(ate){
    while (pc < ate){ const g = prog[ic % prog.length]; hist.push({t:pc, g}); if (hist.length > 8) hist.shift();
      const notas = [grau(esc, ton - 12, g), grau(esc, ton, g), grau(esc, ton, g + 2), grau(esc, ton, g + 4)]; if (clima === 'chefe') notas.unshift(ton - 24);
      acordePad(c, bus, pc, comp, notas, tb, clima === 'explorar' ? .5 : .4); pc += comp; ic++; }
    if (clima === 'explorar') while (pm < ate){ /* melodia solta, puxada para as notas do acorde */
      if (Math.random() < (T.notas || .6)){ const g = acordeEm(pm), n = Math.random() < .35 ? 2 + Math.floor(Math.random() * 2) : 1; let tt = pm;
        for (let i = 0; i < n; i++){ const d0 = i ? ult + escolha([-1, 1, 1, 2]) : g + escolha([0, 2, 4, 0, 2, 4, 1, 3, 5]); ult = d0;
          INSTR[T.instr](c, bus, tt, hz(grau(esc, ton + 12, d0)), .35); tt += rnd(.35, .7); } }
      pm += rnd(1.2, 3.5) * (T.comp ? .6 : 1); }
    if (bpm) while (pb < ate){ const k = ib % 16, g = acordeEm(pb), raiz = grau(esc, ton - 24, g);
      if (clima === 'combate'){
        if ([0, 3, 4, 8, 11, 12].includes(k)) bumbo(c, bus, pb, 58, .42);
        if ([6, 7, 14].includes(k)) bumbo(c, bus, pb, 115, .22);
        if (k === 15) sopro(c, bus, pb, {tipo:'highpass', f:2500, q:.7, a:.001, d:.06, v:.12});
        tom(c, bus, pb, hz(raiz + (k % 2 ? 12 : 0)), {tipo:'sawtooth', a:.005, d:col * .8, v:k % 4 === 0 ? .2 : .13, filtro:{f:420, q:3}});
        if (k % 8 === 0 && Math.random() < .55){ let tt = pb + col * 2; for (let i = 0, n = 3 + Math.floor(Math.random() * 2); i < n; i++){ tom(c, bus, tt, hz(grau(esc, ton + 12, g + escolha([0, 1, 2, 4]))), {tipo:'sawtooth', a:.004, d:col * .7, v:.07, filtro:{f:1800}}); tt += col; } }
      } else {
        if (k === 0){ bumbo(c, bus, pb, 42, .7); sopro(c, bus, pb, {tipo:'lowpass', f:180, q:.7, a:.005, d:1.2, v:.25, ruido:'marrom'}); }
        if (k === 4 || k === 8 || k === 12) bumbo(c, bus, pb, 52, .42);
        if (k === 14 || k === 15) bumbo(c, bus, pb, 95, .2);
        if (k === 0 && ib % 32 === 0){ metais(c, bus, pb + col * 2, hz(grau(esc, ton - 12, 1)), col * 5, .08); metais(c, bus, pb + col * 8, hz(grau(esc, ton - 12, 0)), col * 6, .08); }
      }
      pb += col; ib++; }
  }};
}

/* ---------------- cena = lugar + trilha, com eco ---------------- */
function montarSaida(c){ const g = c.createGain(), comp = c.createDynamicsCompressor(); g.gain.value = vol * .8; comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .01; comp.release.value = .3; g.connect(comp); comp.connect(c.destination); return g; }
function montarCena(c, dest, t, tema, clima){
  const T = TEMAS[tema], nv = NIVEIS[clima];
  const g = c.createGain(); g.gain.value = .0001; g.connect(dest);
  const cv = c.createConvolver(); cv.buffer = ecoBuf(c, T.eco); cv.connect(g);
  const molhado = c.createGain(); molhado.gain.value = T.molhado; molhado.connect(cv);
  const amb = c.createGain(); amb.gain.value = nv.amb; amb.connect(g); amb.connect(molhado);
  const tri = c.createGain(); tri.gain.value = nv.tri; tri.connect(g); const triM = c.createGain(); triM.gain.value = .3; tri.connect(triM); triM.connect(cv);
  const partes = T.camadas.map(([k, v, op]) => CAMADAS[k](c, amb, t, v, op || {}));
  partes.push(trilha(c, tri, t, tema, clima));
  return {tema, clima, g, agendar(ate){ partes.forEach(p => { if (p.agendar) p.agendar(ate); }); },
    parar(tt){ partes.forEach(p => (p.nos || []).forEach(n => { try { n.stop(tt); } catch {} })); }};
}

/* ---------------- tocar ---------------- */
function liberar(){
  if (!on || !alvo) return;
  try { if (!ctx){ const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC(); saida = montarSaida(ctx); } } catch (e){ console.warn('música', e); return; }
  if (ctx.state !== 'running') ctx.resume().then(aplicar).catch(() => {}); else aplicar();
}
['pointerdown', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, liberar, {capture:true, passive:true}));
function aplicar(){
  if (!ctx || ctx.state !== 'running') return;
  if (cena && alvo && on && cena.tema === alvo.tema && cena.clima === alvo.clima) return;
  const t = ctx.currentTime + .05;
  if (cena){ const v = cena; cena = null; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(pos(v.g.gain.value), t); v.g.gain.exponentialRampToValueAtTime(.0001, t + TROCA); v.parar(t + TROCA + .1); }
  if (alvo && on){ cena = montarCena(ctx, saida, t, alvo.tema, alvo.clima); cena.g.gain.setValueAtTime(.0001, t); cena.g.gain.exponentialRampToValueAtTime(1, t + TROCA); cena.agendar(t + OLHAR); }
}
setInterval(() => { if (cena && ctx && ctx.state === 'running') try { cena.agendar(ctx.currentTime + OLHAR); } catch (e){ console.warn('música', e); } }, 250);
/* o que deve tocar agora (tema null = silêncio) */
function tocar(tema, clima){
  const novo = TEMAS[tema] ? {tema, clima:CLIMAS.includes(clima) ? clima : 'explorar'} : null;
  if (igual(novo, alvo)) return false;
  alvo = novo; if (ctx) aplicar(); return true;
}
function mudar(v){ on = !!v; try { localStorage.setItem(K_ON, on ? '1' : '0'); } catch {} if (on) liberar(); else aplicar(); }
function volume(v){ vol = Math.max(0, Math.min(1, +v || 0)); try { localStorage.setItem(K_VOL, String(vol)); } catch {} if (saida) saida.gain.setTargetAtTime(vol * .8, ctx.currentTime, .1); }

/* ---------------- Fase 2: ligada à mesa ----------------
   sessoes/_musica = {modo:'auto'|'escolha'|'pausa', esc:{tema, clima}, auto:{tema, clima}|null, at}. Só o mestre grava (coleção que já existia).
   auto: o QG do mestre calcula (masmorra da sessão de hoje, combate ativo nela, grupo na sala do chefe) e grava quando muda; os jogadores
   seguem, porque só o mestre sabe qual sala é a do chefe. Sem o documento, cada aparelho calcula sozinho o tema e o combate.
   Escolha e pausa do mestre valem por VALE ms: esquecidas de outra sessão, não tocam para ninguém. Demonstração: localStorage. */
const DOC = 'sessoes/_musica', K_DEMO = 'mesa-musica-demo', VALE = 12 * 3600e3, MODOS_M = ['auto', 'escolha', 'pausa'];
const E = {X:null, db:null, doc:null, ultAuto:undefined, ultT:0, origem:''};
const par = x => x && TEMAS[x.tema] && CLIMAS.includes(x.clima) ? {tema:x.tema, clima:x.clima} : null;
const seguro = f => { try { return f(); } catch (e){ console.warn('música', e); return null; } };
function limparDoc(d){ if (!d || typeof d !== 'object') return null; return {modo:MODOS_M.includes(d.modo) ? d.modo : 'auto', esc:par(d.esc), auto:par(d.auto), at:+d.at || 0}; }
function lerDemo(){ try { E.doc = limparDoc(JSON.parse(localStorage.getItem(K_DEMO) || 'null')); } catch { E.doc = null; } }
function conectar(X){
  if (E.X || !X) return; E.X = X; E.db = X.db ? X.db() : null;
  if (E.db){ try { E.db.doc(DOC).onSnapshot(sn => { E.doc = sn.exists ? limparDoc(sn.data()) : null; avaliar(); }, e => console.warn('música', e)); } catch (e){ console.warn('música', e); } }
  else { lerDemo(); window.addEventListener('storage', e => { if (e.key === K_DEMO){ lerDemo(); avaliar(); } }); }
  setInterval(avaliar, 1000); setTimeout(avaliar);
}
function gravar(patch){
  if (!E.X || !E.X.mestre()) return false;
  const novo = limparDoc({...(E.doc || {modo:'auto'}), ...patch, at:Date.now()}); E.doc = novo;
  if (E.db){ try { const pr = E.db.doc(DOC).set(novo); if (pr && pr.catch) pr.catch(e => console.warn('música', e)); } catch (e){ console.warn('música', e); } }
  else { try { localStorage.setItem(K_DEMO, JSON.stringify(novo)); } catch {} }
  return true;
}
const fresco = d => !!d && Date.now() - d.at < VALE;
/* o que deve tocar agora, e por quê (origem: auto, escolha, pausa ou sem = nenhuma masmorra na sessão) */
function decidir(){
  const X = E.X, local = par(seguro(() => X.auto())), d = E.doc;
  if (fresco(d) && d.modo === 'pausa') return {alvo:null, origem:'pausa'};
  if (fresco(d) && d.modo === 'escolha' && d.esc) return {alvo:d.esc, origem:'escolha'};
  if (!local) return {alvo:null, origem:'sem'};
  if (!X.mestre() && d && d.auto && d.auto.tema === local.tema) return {alvo:d.auto, origem:'auto'}; /* o mestre sabe da sala do chefe */
  return {alvo:local, origem:'auto'};
}
function avaliar(){
  const X = E.X; if (!X) return;
  if (X.mestre()){ const auto = par(seguro(() => X.auto()));
    /* grava o automático quando muda; a mesma gravação não se repete antes de 5 s (gravação recusada não vira enxurrada) */
    if ((!E.doc || !igual(E.doc.auto, auto)) && (!igual(E.ultAuto, auto) || Date.now() - E.ultT > 5000)){ E.ultAuto = auto; E.ultT = Date.now(); gravar({auto}); } }
  const r = decidir(), mudouOrigem = r.origem !== E.origem; E.origem = r.origem;
  const mudou = r.alvo ? tocar(r.alvo.tema, r.alvo.clima) : tocar(null);
  if ((mudou || mudouOrigem) && X.render) X.render();
}

/* ---------------- botão 🎵 e painel ---------------- */
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
function agora(){ return alvo ? TEMAS[alvo.tema].nome + ' · ' + NOME_CLIMA[alvo.clima] : 'nada'; }
const POR = {auto:'automática, pela masmorra da sessão', escolha:'escolhida pelo mestre'};
function situacao(){
  if (!E.X) return 'Tocando: ' + agora();
  if (E.origem === 'pausa') return 'Música pausada pelo mestre.';
  if (!alvo) return 'Nada tocando: nenhuma masmorra na sessão de hoje.';
  return 'Tocando: ' + agora() + (POR[E.origem] ? ' (' + POR[E.origem] + ')' : '');
}
function botao(){
  const X = E.X, mestre = !X || X.mestre(), d = E.doc, modo = fresco(d) ? d.modo : 'auto', esc = (fresco(d) && d.esc) || alvo;
  const lista = Object.entries(TEMAS).map(([k, x]) => `<option value="${k}"${esc && esc.tema === k ? ' selected' : ''}>${h(x.nome)}</option>`).join('');
  const climaB = k => `<button type="button" class="btn sm${esc && esc.clima === k ? ' pri' : ''}" data-mus="clima" data-clima="${k}" aria-pressed="${!!esc && esc.clima === k}">${NOME_CLIMA[k]}</button>`;
  const amostras = `<span class="small"><b>Ouvir amostras</b></span>
      <select id="mus-amb" aria-label="Ambiente">${alvo ? '' : '<option value="" selected>Escolha um ambiente…</option>'}${lista}</select>
      <span class="row" style="gap:6px;flex-wrap:wrap">${CLIMAS.map(climaB).join('')}<button type="button" class="btn sm" data-mus="parar"${alvo ? '' : ' disabled'}>Parar</button></span>`;
  const mesa = mestre ? `<span class="small"><b>Para a mesa toda</b></span>
      <span class="row" style="gap:6px;flex-wrap:wrap" role="group" aria-label="Música da mesa">${[['auto', 'Automática'], ['escolha', 'Escolher'], ['pausa', 'Pausar']].map(([k, l]) => `<button type="button" class="btn sm${modo === k ? ' pri' : ''}" data-mus="modo" data-modo="${k}" aria-pressed="${modo === k}">${l}</button>`).join('')}</span>
      ${modo === 'escolha' ? `<select id="mus-amb" aria-label="Ambiente">${lista}</select><span class="row" style="gap:6px;flex-wrap:wrap">${CLIMAS.map(climaB).join('')}</span>` : ''}
      <span class="small muted">${modo === 'auto' ? 'Segue o tema da masmorra da sessão de hoje e muda sozinha no combate e na sala do chefe.' : modo === 'pausa' ? 'Ninguém ouve a música até você voltar para Automática ou escolher um ambiente.' : 'Todos ouvem o ambiente que você escolher.'}</span>` : '<span class="small muted">Quem escolhe a música é o mestre.</span>';
  const pede = on && alvo && (!ctx || ctx.state !== 'running') ? '<span class="small" style="color:var(--gold2)">Toque em qualquer lugar da página para ouvir (o navegador só toca depois de um toque).</span>' : '';
  const painel = menu ? `<div class="voz-menu mus-menu" role="group" aria-label="Música e ambiente">
      <b>Música e ambiente</b>
      <button type="button" class="btn sm${on ? ' pri' : ''}" data-mus="ligar" aria-pressed="${on}">${on ? '🎵 Tocando neste aparelho' : '🔇 Desligada neste aparelho'}</button>
      <label for="mus-vol" class="small">Volume</label><input type="range" id="mus-vol" min="0" max="100" step="5" value="${Math.round(vol * 100)}" aria-label="Volume da música">
      <span class="small muted" id="mus-agora">${h(situacao())}</span>${pede}
      ${X ? mesa : amostras}
      <span class="small muted">Sons feitos na hora pelo QG. O volume e o desligar valem só para este aparelho.</span></div>` : '';
  return `<span class="voz mus"><button type="button" class="btn sm" data-mus="abrir" aria-expanded="${menu}" aria-label="Música e ambiente" title="Música e ambiente">${on ? '🎵' : '🔇'}<span class="mus-x">${on && alvo ? ' ' + h(TEMAS[alvo.tema].nome) : ''}</span></button>${painel}</span>`;
}
/* cliques do painel (o mesa.html chama e redesenha o topo quando volta true) */
function escAtual(){ return (E.doc && E.doc.esc) || alvo || {tema:'cripta', clima:'explorar'}; }
function acao(nome, el){
  if (nome === 'abrir'){ menu = !menu; return true; }
  if (nome === 'ligar'){ mudar(!on); return true; }
  if (nome === 'modo' && E.X){ gravar({modo:el.dataset.modo, esc:escAtual()}); avaliar(); liberar(); return true; }
  if (nome === 'clima'){ const cl = el && el.dataset.clima;
    if (E.X){ gravar({modo:'escolha', esc:{tema:escAtual().tema, clima:cl}}); avaliar(); liberar(); return true; }
    const sel = document.getElementById('mus-amb'), tm = alvo ? alvo.tema : sel && sel.value || 'cripta'; tocar(tm, cl); liberar(); return true; }
  if (nome === 'parar'){ tocar(null); return true; }
  return false;
}
document.addEventListener('change', e => {
  if (!e.target || e.target.id !== 'mus-amb' || !TEMAS[e.target.value]) return;
  if (E.X){ gravar({modo:'escolha', esc:{tema:e.target.value, clima:escAtual().clima}}); avaliar(); liberar(); return; }
  tocar(e.target.value, alvo ? alvo.clima : 'explorar'); liberar(); const a = document.getElementById('mus-agora'); if (a) a.textContent = situacao();
});
document.addEventListener('input', e => { if (e.target && e.target.id === 'mus-vol') volume(e.target.value / 100); });

/* ---------------- testes: desenhar uma cena sem tocar ---------------- */
async function desenhar(tema, clima, seg){
  seg = seg || 6; const sr = 22050, c = new OfflineAudioContext(2, Math.floor(sr * seg), sr), dest = montarSaida(c); dest.gain.value = .48; /* volume padrão (0,6 × 0,8) */
  const cn = montarCena(c, dest, 0, tema, clima); cn.g.gain.value = 1; cn.agendar(seg);
  const b = await c.startRendering(); let pico = 0, soma = 0, nan = false, n = 0;
  for (let ch = 0; ch < 2; ch++){ const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++){ const a = d[i]; if (a !== a){ nan = true; continue; } const x = Math.abs(a); if (x > pico) pico = x; soma += a * a; n++; } }
  return {pico, rms:Math.sqrt(soma / Math.max(1, n)), nan};
}
/* um som do lugar sozinho, com nível 1 (para equilibrar) */
async function camada(nome, seg, op){ seg = seg || 8; const sr = 22050, c = new OfflineAudioContext(1, Math.floor(sr * seg), sr), g = c.createGain(); g.connect(c.destination);
  const p = CAMADAS[nome](c, g, 0, 1, op || {}); if (p.agendar) p.agendar(seg); const d = (await c.startRendering()).getChannelData(0); let pico = 0, soma = 0; for (let i = 0; i < d.length; i++){ const x = Math.abs(d[i]); if (x > pico) pico = x; soma += d[i] * d[i]; } return {pico, rms:Math.sqrt(soma / d.length)}; }
return {tocar, parar:() => tocar(null), botao, acao, conectar, aberto:() => menu, fechar:() => { menu = false; }, ligado:() => on, mudar, volume, temas:() => Object.keys(TEMAS), nomeTema:k => TEMAS[k] ? TEMAS[k].nome : '',
  teste:{desenhar, camada, camadas:() => Object.keys(CAMADAS), doc:() => E.doc ? {...E.doc} : null, origem:() => E.origem, avaliar, decidir, VALE, estado:() => ({on, vol, alvo:alvo ? {...alvo} : null, ctx:ctx ? ctx.state : 'sem contexto', cena:cena ? {tema:cena.tema, clima:cena.clima} : null}), CLIMAS}};
})();
