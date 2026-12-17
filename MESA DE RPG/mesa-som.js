/* Mesa de RPG — sons das rolagens, feitos na hora com Web Audio (nenhum arquivo para baixar).
   Carregado antes do script principal. Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html).

   window.MESA_SOM = {tocar(nome), ligado(), mudar(on), botao(), log, teste}
     dado     chocalhar do dado            critico  dado + acorde subindo (20 natural)      falha  dado + notas graves descendo (1 natural)
     acerto   pancada com brilho de metal  erro     golpe que passa no vazio
   Quem ouve: dado, critico e falha só quem rolou; acerto e erro, a mesa toda (mesa.html: dzMostrar e somResultado).
   O botão 🔊 vale só para este aparelho (localStorage 'mesa-som'); começa ligado.
   O navegador só libera o áudio depois de um toque na página: o contexto nasce no primeiro toque ou tecla. */
window.MESA_SOM = (function(){
'use strict';
const K = 'mesa-som', VOL = .5;
let ctx = null, saida = null, on = true;
try { on = localStorage.getItem(K) !== '0'; } catch {}
const log = []; /* últimos sons pedidos (testes) */

/* ---------- peças ---------- */
function ruido(c){ const b = c.createBuffer(1, Math.floor(c.sampleRate*.6), c.sampleRate), d = b.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = Math.random()*2 - 1; return b; }
const ruidos = new WeakMap();
/* sopro de ruído filtrado: t = início, dur, f0 → f1 = frequência do filtro, v = volume, ataque = tempo até o pico */
function chiado(c, s, t, dur, tipo, f0, f1, q, v, ataque){
  if (!ruidos.has(c)) ruidos.set(c, ruido(c));
  const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  n.buffer = ruidos.get(c); f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (ataque||.003)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  n.connect(f); f.connect(g); g.connect(s); n.start(t, Math.random()*.1); n.stop(t + dur + .02);
}
function nota(c, s, t, dur, onda, f0, f1, v, ataque){
  const o = c.createOscillator(), g = c.createGain(); o.type = onda; o.frequency.setValueAtTime(f0, t); if (f1!==f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (ataque||.005)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(s); o.start(t); o.stop(t + dur + .02);
}
/* dado quicando: batidas cada vez mais juntas e mais fracas, com um toque final (para junto com o número na tela) */
function dado(c, s, t){
  [0, .11, .2, .28, .35, .41, .46].forEach((x, i)=>{ const v = .55*(1 - i*.09);
    chiado(c, s, t + x, .05, 'bandpass', 2300 + Math.random()*1700, 1500, 3, v); nota(c, s, t + x, .04, 'triangle', 420 + Math.random()*160, 240, v*.35); });
  chiado(c, s, t + .56, .07, 'bandpass', 1600, 900, 2, .6); nota(c, s, t + .56, .07, 'triangle', 300, 170, .3);
}
const SONS = {
  dado,
  critico(c, s, t){ dado(c, s, t); [523.25, 659.25, 783.99, 1046.5].forEach((f, i)=>{ nota(c, s, t + .62 + i*.08, .9 - i*.08, 'triangle', f, f, .26, .01); nota(c, s, t + .62 + i*.08, .5, 'sine', f*2, f*2, .07, .01); }); },
  falha(c, s, t){ dado(c, s, t); [[196, 0], [155.56, .17], [110, .34]].forEach(([f, x], i)=>{ const d = i===2 ? .75 : .28; nota(c, s, t + .62 + x, d, 'sawtooth', f, i===2 ? f*.8 : f, .13, .02); nota(c, s, t + .62 + x, d, 'triangle', f*2, i===2 ? f*1.6 : f*2, .16, .02); }); },
  acerto(c, s, t){ nota(c, s, t, .2, 'sine', 190, 55, .8, .003); nota(c, s, t, .12, 'triangle', 420, 160, .35, .002); chiado(c, s, t, .09, 'lowpass', 3800, 700, 1, .7);
    [1870, 2790, 3730].forEach((f, i)=>nota(c, s, t + .015, .42 - i*.09, 'sine', f, f*.995, .09 - i*.02, .002)); },
  erro(c, s, t){ chiado(c, s, t, .34, 'bandpass', 2600, 420, 1.6, .75, .12); nota(c, s, t + .3, .16, 'sine', 210, 130, .22, .01); }
};

/* ---------- contexto ---------- */
function montar(c){ const g = c.createGain(), k = c.createDynamicsCompressor(); g.gain.value = VOL; g.connect(k); k.connect(c.destination); return g; }
function liberar(){
  if (!on) return;
  try { if (!ctx){ const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C(); saida = montar(ctx); }
    if (ctx.state !== 'running') ctx.resume().catch(()=>{}); } catch(e){ console.warn('som', e); }
}
/* ficam ligados: o iPhone suspende o áudio quando a pessoa troca de aplicativo, e o próximo toque o acorda */
['pointerdown', 'touchend', 'click', 'keydown'].forEach(ev=>document.addEventListener(ev, liberar, {capture:true, passive:true}));
function tocar(nome){
  if (!on || !SONS[nome]) return false;
  log.push(nome); if (log.length > 50) log.shift();
  if (!ctx) return true; /* ninguém tocou na página ainda: o navegador não deixaria */
  const ja = () => { try { SONS[nome](ctx, saida, ctx.currentTime + .02); } catch(e){ console.warn('som', e); } };
  if (ctx.state === 'running') ja();
  else { const t0 = Date.now(); ctx.resume().then(()=>{ if (Date.now() - t0 < 600) ja(); }).catch(()=>{}); } /* liberou tarde: não toca fora de hora */
  return true;
}
function mudar(v){ on = !!v; try { localStorage.setItem(K, on ? '1' : '0'); } catch {}
  if (on){ liberar(); tocar('dado'); } else if (ctx) ctx.suspend().catch(()=>{}); }
const botao = () => `<button type="button" class="btn sm som-b" data-som="1" aria-pressed="${on}" aria-label="Sons das rolagens" title="Sons das rolagens: ${on ? 'ligados' : 'desligados'} (só neste aparelho)">${on ? '🔊' : '🔇'}</button>`;
/* desenha um som sem tocar, para conferir volume e duração nos testes */
async function render(nome){ const c = new OfflineAudioContext(1, 44100*2, 44100); SONS[nome](c, montar(c), .02); const d = (await c.startRendering()).getChannelData(0);
  let pico = 0, fim = 0; for (let i=0;i<d.length;i++){ const a = Math.abs(d[i]); if (a > pico) pico = a; if (a > .004) fim = i; } return {pico, dur:fim/44100}; }
return {tocar, ligado:()=>on, mudar, botao, log, teste:{render, nomes:Object.keys(SONS), estado:()=>ctx ? ctx.state : 'sem contexto'}};
})();
