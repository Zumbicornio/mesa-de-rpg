/* ================= VIAGEM E CALENDÁRIO (aba Mundo; pedido de 26/12) =================
   window.MESA_VIAGEM(X) é chamado pelo mapa-mundo.js. X = {S, M, h, geo, hexEm, centro, prender, doPincel, curva, HH, TERR, PECAS, dataUi...}.
   - Calendário: doc "_cal" da coleção "mundos" (só mestres) e a cópia em "mundosPub" quando os jogadores podem ver:
     {dia: dias corridos desde o dia 1 do ano 1, meses:[{n, d}], ver, at}. Um calendário só para a campanha toda.
   - Viagem: dentro do documento do mapa, em viag = {esc: km por hexágono, enc: d20 mínimo do encontro (0 = nunca), tab: tabela dos encontros, rev: abrir a névoa,
     g:{x, y} onde o grupo está, at: viagem em andamento ou null}. at = {de, para, modo, ritmo, kd, pts achatados, hs: dias de cada trecho, km, dias, feito, ini, log}.
   - Regras (livro livre): ritmo Rápido 45 km, Normal 36, Lento 27 por dia; o terreno limita o ritmo e a estrada sobe o limite em um passo; montado, uma hora
     por dia rende o dobro; na água vale a velocidade do barco. Cada dia: clima pela estação e pelo terreno, sorteio de encontro (só o mestre vê), data + 1,
     efeitos com tempo passam 24 horas, e um registro no diário. */
window.MESA_VIAGEM = function(X){
'use strict';
const {S, M, h} = X, arr = x => Array.isArray(x) ? x : [], num = (v, p) => Number.isFinite(+v) ? +v : p;
const V = {cal:null, calPub:null, plano:{pts:[], modo:'pe', ritmo:'normal', kd:40}, rota:null, calAb:false, erro:'', enc:false, rng:Math.random};
const d20 = () => 1 + Math.floor(V.rng() * 20);
const n1 = v => Math.round(v * 10) / 10, br = v => n1(v).toLocaleString('pt-BR');
const dias = n => n + (n === 1 ? ' dia' : ' dias');

/* ================= calendário ================= */
const MESES = ['Brotos', 'Chuvas', 'Flores', 'Sol Novo', 'Sol Alto', 'Brasas', 'Colheita', 'Folhas', 'Névoas', 'Geada', 'Neves', 'Degelo'];
const ESTACOES = [['Primavera', '🌱'], ['Verão', '☀️'], ['Outono', '🍂'], ['Inverno', '❄️']];
const calNovo = () => ({dia:0, meses:MESES.map(n => ({n, d:30})), ver:true, at:0});
function calDe(v){
  if (!v || typeof v !== 'object') return null;
  const ms = arr(v.meses).filter(m => m && m.n).map(m => ({n:String(m.n).slice(0, 24), d:Math.max(1, Math.min(99, Math.floor(num(m.d, 30))))})).slice(0, 24);
  return {dia:Math.max(0, Math.floor(num(v.dia, 0))), meses:ms.length ? ms : calNovo().meses, ver:v.ver !== false, at:+v.at || 0};
}
const anoDias = c => c.meses.reduce((t, m) => t + m.d, 0);
function dataDe(c, dia){
  const A = anoDias(c), d0 = Math.max(0, dia == null ? c.dia : dia); let r = d0 % A, m = 0;
  while (r >= c.meses[m].d){ r -= c.meses[m].d; m++; }
  return {d:r + 1, m, nome:c.meses[m].n, ano:Math.floor(d0 / A) + 1, est:Math.min(3, Math.floor(m / c.meses.length * 4))};
}
const diaDe = (c, d, m, ano) => (Math.max(1, ano) - 1) * anoDias(c) + c.meses.slice(0, m).reduce((t, x) => t + x.d, 0) + Math.max(1, Math.min(c.meses[m].d, d)) - 1;
const dataTxt = (c, dia) => { const x = dataDe(c, dia); return `${x.d} de ${x.nome}, ano ${x.ano}`; };
const mesesTxt = c => c.meses.map(m => m.n + ' ' + m.d).join('\n');
/* "Brotos 30", um mês por linha (sem número = 30 dias) */
function lerMeses(t){
  const L = String(t || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (!L.length) return {erro:'Escreva pelo menos um mês.'};
  if (L.length > 24) return {erro:'No máximo 24 meses.'};
  const ms = L.map(s => { const m = /^(.*?)[\s:,-]+(\d{1,2})(?:\s*dias?)?$/i.exec(s); return m && m[1].trim() ? {n:m[1].trim().slice(0, 24), d:+m[2]} : {n:s.slice(0, 24), d:30}; });
  const ruim = ms.find(m => m.d < 1); return ruim ? {erro:'O mês ' + ruim.n + ' precisa de pelo menos 1 dia.'} : {meses:ms};
}
const calVisto = () => M.podeMestrar() ? (V.cal && V.cal.ver ? V.cal : null) : V.calPub;
/* vários dias seguidos ("Até chegar") viram uma gravação só */
let tCal = 0;
function gravarCal(){ clearTimeout(tCal); tCal = setTimeout(gravarCalJa, 120); }
async function gravarCalJa(){
  const c = V.cal; if (!c) return; c.at = Date.now();
  const d = {tipo:'cal', dia:c.dia, meses:c.meses, ver:c.ver, at:c.at};
  try {
    if (S.db){ await S.db.collection('mundos').doc('_cal').set(d); if (c.ver) await S.db.collection('mundosPub').doc('_cal').set(d); else await S.db.collection('mundosPub').doc('_cal').delete(); }
    else X.gravarDemo();
  } catch (e){ M.toast('Não consegui salvar a data (' + ((e && e.code) || 'erro') + ').'); }
}
/* um dia passa: data, efeitos com tempo. Devolve o aviso dos efeitos que acabaram. */
function passaDia(){
  if (!V.cal) V.cal = calNovo(); V.cal.dia++; gravarCal();
  let fim = []; try { fim = M.passarTempo ? M.passarTempo(1440) || [] : []; } catch (e){ console.warn('passar o tempo', e); }
  return fim.length ? ' Terminou com o tempo: ' + fim.join(', ') + '.' : '';
}
function calHtml(){
  const c = V.cal;
  if (!c) return `<div class="panel vg-cal"><h3>📅 Calendário da campanha</h3><p class="small muted" style="margin:0 0 8px">Marque a data do mundo. Ela avança sozinha nas viagens. Os nomes dos meses podem ser trocados.</p><button class="btn sm pri" data-mm="vg-cal-novo">Criar calendário</button></div>`;
  const x = dataDe(c), E = ESTACOES[x.est];
  return `<div class="panel vg-cal"><h3>📅 Calendário da campanha</h3><div class="vg-data">${h(dataTxt(c))}</div><div class="small muted">${E[1]} ${E[0]}</div>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-mm="vg-cal-mais" title="Passa 24 horas também para os efeitos com tempo">+1 dia</button><button class="btn sm" data-mm="vg-cal-menos" ${c.dia < 1 ? 'disabled' : ''} title="Só corrige a data">−1 dia</button><button class="btn sm ${V.calAb ? 'on' : ''}" data-mm="vg-cal-ab" aria-expanded="${V.calAb}">Mudar a data</button></div>
    ${V.calAb ? `<div class="vg-form"><div class="vg-tres"><label class="f">Dia<input type="number" min="1" max="${c.meses[x.m].d}" data-mmf="vg-dia" value="${x.d}"></label>
      <label class="f">Mês<select data-mmf="vg-mes">${c.meses.map((m, i) => `<option value="${i}" ${i === x.m ? 'selected' : ''}>${h(m.n)}</option>`).join('')}</select></label>
      <label class="f">Ano<input type="number" min="1" max="99999" data-mmf="vg-ano" value="${x.ano}"></label></div>
      <label class="ck"><input type="checkbox" data-mmf="vg-ver" ${c.ver ? 'checked' : ''}> Jogadores veem a data</label>
      <label class="f">Meses: nome e quantos dias, um por linha<textarea rows="6" data-mmf="vg-meses">${h(mesesTxt(c))}</textarea></label>
      ${V.erro ? `<p class="small" style="color:var(--red);margin:0">${h(V.erro)}</p>` : ''}</div>` : ''}</div>`;
}

/* ================= regras da viagem ================= */
const RITMO = {lento:{n:'Lento', kd:27, o:0, dica:'Vantagem em Percepção e Sobrevivência.'}, normal:{n:'Normal', kd:36, o:1, dica:'Desvantagem em Furtividade.'}, rapido:{n:'Rápido', kd:45, o:2, dica:'Desvantagem em Percepção, Sobrevivência e Furtividade.'}};
const RO = ['lento', 'normal', 'rapido'];
/* ag = anda na água; ar = voa em linha reta; kd = km por dia; f = multiplicador do ritmo */
const MODOS = {pe:{n:'A pé', f:1}, montado:{n:'Montado', f:1.125}, carroca:{n:'Carroça ou carruagem', f:1},
  remo:{n:'Barco a remo (8 h por dia)', ag:1, kd:18}, quilha:{n:'Barco de quilha (8 h por dia)', ag:1, kd:12}, veleiro:{n:'Veleiro (24 h por dia)', ag:1, kd:72}, drakkar:{n:'Barco longo (24 h por dia)', ag:1, kd:108},
  gale:{n:'Galé (24 h por dia)', ag:1, kd:144}, guerra:{n:'Navio de guerra (24 h por dia)', ag:1, kd:90}, dirigivel:{n:'Dirigível (8 h por dia)', ar:1, kd:96}, outro:{n:'Outro (km por dia)', ar:1, kd:0}};
/* ritmo máximo por terreno (0 lento, 1 normal, 2 rápido) */
const TETO = {p:2, e:2, x:2, f:1, d:1, r:1, n:1, v:1, l:0, m:0, a:0};
const PECA_TETO = {montanha:0, cordilheira:0, vulcao:0, pantano:0, colinas:1, floresta:1, pinheiros:1};
const TER_NOME = {montanha:'montanha', cordilheira:'montanha', vulcao:'montanha', pantano:'pântano', colinas:'colinas', floresta:'floresta', pinheiros:'floresta'};
const agua = t => t === 'm' || t === 'a';
/* o que há em cada hexágono além do terreno pintado: estrada, trilha, rio e peças de relevo */
function camadas(m){
  const n = m.C * m.L, est = new Uint8Array(n), rio = new Uint8Array(n), peca = new Array(n).fill('');
  arr(m.linhas).forEach(l => { const q = l.t === 'estrada' ? 2 : l.t === 'trilha' ? 1 : 0, r = l.t === 'rio' ? 1 : 0; if (!q && !r) return;
    for (let i = 0; i + 1 < l.p.length; i++){ const [a, b] = [l.p[i], l.p[i + 1]], k = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 10));
      for (let j = 0; j <= k; j++){ const x = X.hexEm(m, a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k); if (x < 0) continue; if (q > est[x]) est[x] = q; if (r) rio[x] = 1; } } });
  arr(m.pecas).forEach(p => { if (PECA_TETO[p.t] === undefined) return; const x = X.hexEm(m, p.x, p.y); X.doPincel(m, x, (p.s || 1) >= 2.4 ? 2 : 1).forEach(i => { if (!peca[i] || PECA_TETO[p.t] < PECA_TETO[peca[i]]) peca[i] = p.t; }); });
  return {est, rio, peca};
}
/* km por dia num hexágono; fora = o meio de transporte não anda ali (barco em terra, gente na água sem ponte) */
function kmDia(m, L, i, P){
  const md = MODOS[P.modo] || MODOS.pe, t = m.ter[i];
  if (md.ar) return {kd:md.kd || Math.max(1, P.kd || 40), fora:false};
  if (md.ag) return {kd:md.kd, fora:!agua(t) && !L.rio[i]};
  const ponte = L.est[i] > 0;
  let teto = agua(t) ? (ponte ? 2 : 0) : TETO[t] ?? 2; if (L.peca[i] && !agua(t)) teto = Math.min(teto, PECA_TETO[L.peca[i]]);
  if (L.est[i] === 2) teto = Math.min(2, teto + 1);
  const o = Math.min((RITMO[P.ritmo] || RITMO.normal).o, teto);
  return {kd:RITMO[RO[o]].kd * md.f, fora:agua(t) && !ponte, menor:o < (RITMO[P.ritmo] || RITMO.normal).o};
}
/* caminho mais rápido entre dois hexágonos (Dijkstra); estrada e trilha têm uma pequena preferência; onde o transporte não anda custa 60 vezes mais */
function caminho(m, L, P, a, b){
  if (a === b) return [a];
  const viz = X.geo(m).viz, n = m.C * m.L, dist = new Float64Array(n).fill(Infinity), de = new Int32Array(n).fill(-1), c = new Float64Array(n);
  for (let i = 0; i < n; i++){ const k = kmDia(m, L, i, P); c[i] = 1 / k.kd * (k.fora ? 60 : 1) * (MODOS[P.modo].ag ? 1 : L.est[i] === 2 ? .82 : L.est[i] ? .92 : 1); }
  const H = [[0, a]]; dist[a] = 0;
  const sobe = x => { H.push(x); let i = H.length - 1; while (i){ const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } };
  const tira = () => { const r = H[0], u = H.pop(); if (H.length){ H[0] = u; let i = 0; for (;;){ let k = i, e = 2 * i + 1; if (e < H.length && H[e][0] < H[k][0]) k = e; if (e + 1 < H.length && H[e + 1][0] < H[k][0]) k = e + 1; if (k === i) break; [H[k], H[i]] = [H[i], H[k]]; i = k; } } return r; };
  while (H.length){ const [d, i] = tira(); if (d > dist[i]) continue; if (i === b) break;
    for (const j of viz[i]){ const nd = d + (c[i] + c[j]) / 2; if (nd < dist[j] - 1e-12){ dist[j] = nd; de[j] = i; sobe([nd, j]); } } }
  if (!Number.isFinite(dist[b])) return null;
  const r = [b]; while (r[0] !== a) r.unshift(de[r[0]]); return r;
}
function calcular(m, P){
  if (P.pts.length < 2) return null;
  const esc = vg(m).esc, L = camadas(m), md = MODOS[P.modo] || MODOS.pe, pts = [], hex = []; let fora = 0, lentos = 0, total = 0;
  P.pts.forEach((q, i) => {
    if (!i){ pts.push([q.x, q.y]); hex.push(X.hexEm(m, q.x, q.y)); return; }
    const b = X.hexEm(m, q.x, q.y);
    if (!md.ar){ const r = caminho(m, L, P, hex[hex.length - 1], b) || []; r.slice(1, -1).forEach(x => { pts.push(X.centro(m, x)); hex.push(x); }); }
    pts.push([q.x, q.y]); hex.push(b); });
  const hs = []; let km = 0, tempo = 0;
  for (let i = 0; i + 1 < pts.length; i++){
    const d = Math.hypot(pts[i][0] - pts[i + 1][0], pts[i][1] - pts[i + 1][1]) / X.HH * esc, a = kmDia(m, L, hex[i], P).kd, b = kmDia(m, L, hex[i + 1], P).kd, t = d / 2 / a + d / 2 / b;
    km += d; tempo += t; hs.push(Math.round(t * 1e5) / 1e5); }
  hex.forEach((x, i) => { if (!md.ar && i && i < hex.length - 1){ total++; const k = kmDia(m, L, x, P); if (k.fora) fora++; if (k.menor) lentos++; } });
  return {pts, hs, km, dias:hs.reduce((a, b) => a + b, 0), fora, lentos, total, hex};
}
const chega = t => Math.max(1, Math.ceil(t - 1e-4));
/* ponto da rota depois de "feito" dias; feitos = pontos já percorridos, até ele */
function naRota(at, feito){
  const q = at.pts, r = [[q[0], q[1]]]; let f = feito;
  for (let i = 0; i < at.hs.length; i++){
    const a = [q[2 * i], q[2 * i + 1]], b = [q[2 * i + 2], q[2 * i + 3]];
    if (f >= at.hs[i] - 1e-6){ f -= at.hs[i]; r.push(b); continue; }
    if (f > 0){ const k = f / at.hs[i]; r.push([n1(a[0] + (b[0] - a[0]) * k), n1(a[1] + (b[1] - a[1]) * k)]); } break; }
  return {p:r[r.length - 1], feitos:r};
}

/* ================= dados do mapa ================= */
function vg(m){ return m.viag ||= {esc:10, enc:18, tab:'p-encontros', rev:true, g:null, at:null}; }
function deDoc(v){
  if (!v || typeof v !== 'object') return null;
  const g = v.g && Number.isFinite(+v.g.x) ? {x:+v.g.x, y:+v.g.y} : null; let at = null;
  if (v.at && arr(v.at.pts).length >= 4 && arr(v.at.hs).length === arr(v.at.pts).length / 2 - 1)
    at = {...v.at, pts:v.at.pts.map(Number), hs:v.at.hs.map(Number), feito:+v.at.feito || 0, dias:+v.at.dias || 0, km:+v.at.km || 0, log:arr(v.at.log).filter(Boolean)};
  return {esc:Math.max(.1, num(v.esc, 10)), enc:num(v.enc, 18), tab:v.tab || 'p-encontros', rev:v.rev !== false, g, at, ...(v.jog ? {jog:v.jog} : {})};
}
const paraDoc = m => m.viag ? JSON.parse(JSON.stringify(m.viag)) : null;
/* cópia dos jogadores: onde o grupo está e o que já andou; sem o resto da rota, sem os encontros e sem o nome de um destino que a névoa esconde */
function copiaJog(m){
  const v = m.viag; if (!v || !v.g) return null;
  const j = {}, at = v.at;
  if (at){ const q = at.pts, i = X.hexEm(m, q[q.length - 2], q[q.length - 1]), ult = at.log[at.log.length - 1];
    j.f = naRota(at, at.feito).feitos.flat(); j.de = at.de; j.para = !m.nevoa || m.rev[i] === '1' ? at.para : ''; j.dia = at.log.length; j.modo = at.modo; if (ult && ult.clima) j.clima = ult.clima; }
  return {esc:v.esc, enc:0, tab:'', rev:false, g:v.g, at:null, jog:j};
}

/* ================= clima ================= */
const TEMP = ['muito frio', 'frio', 'tempo ameno', 'calor', 'calor extremo'];
function clima(est, ter){
  const a = d20(), b = d20(), c = d20() - (ter === 'd' ? 5 : 0);
  const t = Math.max(0, Math.min(4, [2, 3, 2, 1][est] + (ter === 'n' ? -1 : ter === 'd' ? 1 : 0) + (a >= 18 ? 1 : a >= 15 ? -1 : 0)));
  const ch = c >= 18 ? 2 : c >= 13 ? 1 : 0, ve = b >= 18 ? 2 : b >= 13 ? 1 : 0, neve = t <= 1;
  const txt = [TEMP[t], ch === 2 ? (neve ? 'nevasca' : 'chuva forte') : ch ? (neve ? 'neve fraca' : 'chuva fraca') : 'céu limpo', ve === 2 ? 'vento forte' : ve ? 'brisa' : ''].filter(Boolean).join(', ');
  const ef = [ch === 2 ? 'Desvantagem em Percepção; apaga chamas abertas' : '', ve === 2 ? 'Desvantagem em ataques à distância com armas' : '', t === 0 ? 'frio extremo: sem roupa quente, teste de Constituição CD 10 por hora' : t === 4 ? 'calor extremo: sem água, teste de Constituição por hora' : ''].filter(Boolean).join('. ');
  /* o mesmo clima no mapa das masmorras (mesa-clima.js): [tipo, força], ou null com céu limpo */
  const mp = ch && neve ? ['neve', ch === 2 ? 3 : 1] : ch === 2 ? (ve === 2 ? ['tempestade', 2] : ['chuva', 3]) : ch ? ['chuva', 1] : ve === 2 && ter === 'd' ? ['areia', 2] : null;
  return {mp, txt:txt[0].toUpperCase() + txt.slice(1), ef, ico:ch === 2 ? (neve ? '🌨️' : '⛈️') : ch ? (neve ? '🌨️' : '🌦️') : ve === 2 ? '💨' : t >= 3 ? '☀️' : '🌤️'};
}
function encontro(v){
  if (!v.enc || d20() < v.enc) return '';
  const T = M.tabelas && M.tabelas(), r = T && T.sortear ? T.sortear(v.tab) || T.sortear('p-encontros') : ''; return r || 'Algo cruza o caminho do grupo.';
}

/* ================= a viagem ================= */
const evento = (texto, segredo, dados) => { try { M.evento && M.evento('viagem', {texto, segredo:!!segredo, dados:dados || {}}); } catch (e){ console.warn('Diário', e); } };
function perto(m, w){
  let r = null, bd = 1e9;
  arr(m.pecas).forEach(p => { if (PECA_TETO[p.t] !== undefined && !p.n) return; const d = Math.hypot(p.x - w.x, p.y - w.y); if (d < 30 * (p.s || 1) && d < bd){ bd = d; r = {x:p.x, y:p.y, n:p.n || (X.PECAS[p.t] ? X.PECAS[p.t][0] : '')}; } });
  if (!r) arr(m.textos).forEach(t => { if (t.e !== 'cidade') return; const d = Math.hypot(t.x - w.x, t.y - w.y); if (d < 34 && d < bd){ bd = d; r = {x:t.x, y:t.y, n:t.tx}; } });
  if (r) return r;
  const [x, y] = X.prender(m, w.x, w.y); return {x, y, n:''};
}
function tocar(w){
  const m = S.m, v = vg(m); if (v.at){ M.toast('Há uma viagem em andamento. Encerre para traçar outra.'); return; }
  const p = perto(m, w), L = V.plano.pts;
  if (!L.length && v.g && Math.hypot(v.g.x - p.x, v.g.y - p.y) > 6) L.push({...v.g, n:perto(m, v.g).n || '', grupo:true});
  const u = L[L.length - 1]; if (u && Math.hypot(u.x - p.x, u.y - p.y) < 6) return;
  if (L.length >= 12){ M.toast('No máximo 12 pontos por viagem.'); return; }
  L.push(p); refazer();
}
function refazer(){ V.rota = S.m ? calcular(S.m, V.plano) : null; X.desenhar('via'); X.render(); }
const nomeP = (p, i) => p.n || (p.grupo ? 'Onde o grupo está' : 'Ponto ' + (i + 1));
function comecar(){
  const m = S.m, v = vg(m), r = calcular(m, V.plano), L = V.plano.pts; if (!r || v.at) return;
  if (!V.cal){ V.cal = calNovo(); gravarCal(); }
  v.at = {de:nomeP(L[0], 0), para:nomeP(L[L.length - 1], L.length - 1), modo:V.plano.modo, ritmo:V.plano.ritmo, kd:V.plano.kd, pts:r.pts.flat().map(n1), hs:r.hs, km:n1(r.km), dias:Math.round(r.dias * 1e4) / 1e4, feito:0, ini:V.cal.dia, log:[]};
  v.g = {x:n1(L[0].x), y:n1(L[0].y)};
  evento(`Viagem de ${v.at.de} para ${v.at.para}: ${Math.round(r.km)} km, ${dias(chega(r.dias))}, ${MODOS[v.at.modo].n.toLowerCase()} (${dataTxt(V.cal)})`, false, {de:v.at.de, para:v.at.para, km:v.at.km});
  V.plano.pts = []; V.rota = null; abrirNevoa(m, 0); X.desenhar(); X.marcar(); X.render();
}
function abrirNevoa(m, de){
  const v = vg(m); if (!m.nevoa || !v.rev || !v.at) return;
  const q = naRota(v.at, v.at.feito).feitos, ja = Math.max(0, naRota(v.at, de).feitos.length - 1), r = m.rev.split('');
  for (let i = ja; i < q.length; i++){ const a = q[Math.max(0, i - 1)], b = q[i], k = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 20));
    for (let j = 0; j <= k; j++) X.doPincel(m, X.hexEm(m, a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k), 2).forEach(x => { r[x] = '1'; }); }
  m.rev = r.join('');
}
/* um dia de viagem (ou parado). Devolve {enc, chegou}; quem chama grava e redesenha */
function umDia(parado){
  const m = S.m, v = vg(m), at = v.at, antes = at.feito, i = X.hexEm(m, v.g.x, v.g.y), fim = passaDia(), data = V.cal.dia;
  const c = clima(dataDe(V.cal).est, m.ter[i]), e = encontro(v);
  if (!parado) at.feito = Math.min(at.dias, at.feito + 1);
  if (at.dias - at.feito < 1e-3) at.feito = at.dias + 1e-3;
  const p = naRota(at, at.feito).p, chegou = at.feito >= at.dias; v.g = {x:p[0], y:p[1]};
  at.log.push({dia:data, clima:c.txt, ico:c.ico, ef:c.ef, ...(c.mp ? {mp:c.mp} : {}), enc:e, fe:Math.round(antes * 1e4) / 1e4, ...(parado ? {par:true} : {})}); if (at.log.length > 60) at.log.shift();
  if (!parado) abrirNevoa(m, antes);
  evento(`Viagem, ${dataTxt(V.cal)}: ${c.txt.toLowerCase()}${parado ? ', o grupo ficou parado' : chegou ? `, chegada a ${at.para}` : ''}`, false, {clima:c.txt, chegou});
  if (e) evento(`Encontro na viagem: ${e}`, true, {});
  return {enc:e, chegou, fim, c};
}
function avancar(ate, parado){
  const v = vg(S.m); if (!v.at) return; let r, n = 0, fim = '';
  do { r = umDia(parado); n++; fim += r.fim; } while (ate && !r.chegou && !r.enc && n < 400);
  const at = v.at;
  M.toast((n > 1 ? dias(n) + '. ' : '') + (r.enc ? '⚔️ Encontro: ' + r.enc : r.chegou && !parado ? '🏁 O grupo chegou a ' + at.para + '.' : dataTxt(V.cal) + ' · ' + r.c.txt + '.') + (r.enc && r.chegou ? ' O grupo também chegou a ' + at.para + '.' : '') + fim);
  X.desenhar('nev', 'via'); X.marcar(); X.render();
}
function voltarDia(){
  const v = vg(S.m), at = v.at, u = at && at.log.pop(); if (!u) return;
  at.feito = u.fe || 0; const p = naRota(at, at.feito).p; v.g = {x:p[0], y:p[1]};
  if (V.cal && V.cal.dia > 0){ V.cal.dia--; gravarCal(); }
  M.toast('Voltou 1 dia. A névoa aberta e os efeitos que acabaram não voltam.'); X.desenhar('via'); X.marcar(); X.render();
}
function encerrar(){
  const v = vg(S.m), at = v.at; if (!at) return;
  if (at.feito < at.dias) evento(`Viagem para ${at.para} interrompida no caminho`, false, {});
  v.at = null; V.enc = false; X.desenhar('via'); X.marcar(); X.render();
}

/* ================= desenho ================= */
function svg(m){
  const v = m.viag; let s = ''; const linha = (p, cor, dash, w) => p.length > 1 ? `<path d="${X.curva(p)}" fill="none" stroke="#1b120a" stroke-width="${w + 3}" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/><path d="${X.curva(p)}" fill="none" stroke="${cor}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ''} stroke-linecap="round" stroke-linejoin="round"/>` : '';
  const par = a => { const r = []; for (let i = 0; i + 1 < a.length; i += 2) r.push([+a[i], +a[i + 1]]); return r; };
  if (v && v.at){ s += linha(par(v.at.pts), '#f0cd7a', '2 11', 5) + linha(naRota(v.at, v.at.feito).feitos, '#d8452e', '', 5); }
  else if (v && v.jog && v.jog.f) s += linha(par(arr(v.jog.f)), '#d8452e', '', 5);
  if (!S.ro && S.ferr === 'viagem' && V.plano.pts.length){
    if (V.rota) s += linha(V.rota.pts, '#f0cd7a', '2 11', 5);
    V.plano.pts.forEach((p, i) => { s += `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="11" fill="#f0cd7a" stroke="#1b120a" stroke-width="2"/><text x="${n1(p.x)}" y="${n1(p.y + 4.5)}" text-anchor="middle" font-size="13" font-weight="700" fill="#1b120a" font-family="Inter,sans-serif">${i + 1}</text>`; }); }
  if (v && v.g) s += `<g class="vg-grupo" transform="translate(${n1(v.g.x)} ${n1(v.g.y)})"><circle r="15" fill="#d8452e" stroke="#fff4d8" stroke-width="3"/><path d="M-5 8V-8M-5 -8L7 -4L-5 0" fill="#fff4d8" stroke="#fff4d8" stroke-width="2" stroke-linejoin="round"/></g>`;
  return s;
}

/* ================= telas ================= */
const op = (v, n, on) => `<option value="${h(v)}" ${on ? 'selected' : ''}>${h(n)}</option>`;
function ajustes(v){
  const T = M.tabelas && M.tabelas(), L = T && T.nomes ? T.nomes() : [];
  return `<div class="panel"><h3>Ajustes deste mapa</h3><div class="vg-form">
    <label class="f">Quilômetros por hexágono<input type="number" min="0.1" max="1000" step="any" data-mmf="vg-esc" value="${v.esc}" ${v.at ? 'disabled title="Encerre a viagem para mudar a escala"' : ''}></label>
    <label class="f">Encontros (sorteio por dia)<select data-mmf="vg-enc">${[[0, 'Nunca'], [20, 'Raros (5%)'], [18, 'Às vezes (15%)'], [15, 'Região perigosa (30%)'], [11, 'Muito perigosa (50%)']].map(([k, n]) => op(k, n, v.enc === k)).join('')}</select></label>
    ${v.enc && L.length ? `<label class="f">Tabela dos encontros<select data-mmf="vg-tab">${L.map(t => op(t.id, t.nome, v.tab === t.id)).join('')}</select></label>` : ''}
    <label class="ck"><input type="checkbox" data-mmf="vg-rev" ${v.rev ? 'checked' : ''}> Abrir a névoa por onde o grupo passa</label></div></div>`;
}
function logHtml(at){
  return at.log.length ? `<div class="vg-log">${at.log.slice(-8).reverse().map(l => `<div><b>${h(V.cal ? dataTxt(V.cal, l.dia) : '')}</b>${l.par ? ' · parado' : ''}<br><span>${l.ico || ''} ${h(l.clima)}</span>${l.ef ? `<br><span class="muted">${h(l.ef)}.</span>` : ''}${l.enc ? `<br><span class="vg-enc">⚔️ ${h(l.enc)}</span>` : ''}</div>`).join('')}</div>` : '';
}
function painel(){
  const m = S.m, v = vg(m), at = v.at, P = V.plano; let s;
  if (at){
    const fim = at.feito >= at.dias, k = Math.min(1, at.feito / at.dias), falta = Math.max(0, at.dias - at.feito);
    s = `<div class="panel"><h3>🧭 Viagem em andamento</h3><b>${h(at.de)} → ${h(at.para)}</b><div class="small muted">${h(MODOS[at.modo].n)}${MODOS[at.modo].f ? ' · ritmo ' + RITMO[at.ritmo].n.toLowerCase() : ''} · ${br(at.km)} km</div>
      <div class="vg-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(k * 100)}"><i style="width:${Math.round(k * 100)}%"></i></div>
      <div class="small">${fim ? '🏁 O grupo chegou.' : `Dia ${at.log.length + 1} · faltam ${dias(chega(falta))}`}</div>
      <div class="row" style="margin-top:10px">${fim ? '<button class="btn sm pri" data-mm="vg-fim">Encerrar viagem</button>' : `<button class="btn sm pri" data-mm="vg-dia">Viajar 1 dia</button><button class="btn sm" data-mm="vg-ate" title="Para antes se houver um encontro">Até chegar</button><button class="btn sm" data-mm="vg-parado">Ficar 1 dia parado</button>`}
      ${at.log.length ? '<button class="btn sm" data-mm="vg-volta">↶ Voltar 1 dia</button>' : ''}
      ${fim ? '' : V.enc ? '<span class="small">Encerrar no caminho?</span><button class="btn sm perigo" data-mm="vg-fim">Sim, encerrar</button><button class="btn sm" data-mm="vg-fim-nao">Não</button>' : '<button class="btn sm" data-mm="vg-fim-p">Encerrar</button>'}</div>
      ${MODOS[at.modo].f && !fim ? `<p class="small muted" style="margin:8px 0 0">${RITMO[at.ritmo].dica}</p>` : ''}${logHtml(at)}</div>`;
  } else {
    const r = V.rota, md = MODOS[P.modo];
    s = `<div class="panel"><h3>🧭 Nova viagem</h3>${P.pts.length ? `<ol class="vg-pts">${P.pts.map((p, i) => `<li>${h(nomeP(p, i))}</li>`).join('')}</ol>` : `<p class="small muted" style="margin:0 0 8px">${v.g ? 'Toque no destino. A viagem sai de onde o grupo está.' : 'Toque na origem e depois no destino.'} Toque em mais lugares para passar por eles.</p>`}
      <div class="vg-form"><label class="f">Transporte<select data-mmf="vg-modo">${Object.entries(MODOS).map(([k, x]) => op(k, x.n, P.modo === k)).join('')}</select></label>
      ${md.f ? `<label class="f">Ritmo<select data-mmf="vg-ritmo">${RO.map(k => op(k, `${RITMO[k].n} (${RITMO[k].kd} km por dia)`, P.ritmo === k)).join('')}</select></label><span class="small muted">${RITMO[P.ritmo].dica}</span>` : P.modo === 'outro' ? `<label class="f">Quilômetros por dia<input type="number" min="1" max="10000" data-mmf="vg-kd" value="${P.kd}"></label>` : `<span class="small muted">${md.kd} km por dia</span>`}</div>
      ${r ? `<div class="vg-res"><b>${br(r.km)} km · ${dias(chega(r.dias))}</b>${V.cal ? `<br><span class="small">Chegada: ${h(dataTxt(V.cal, V.cal.dia + chega(r.dias)))}</span>` : ''}${r.lentos ? '<br><span class="small muted">O terreno deixa parte do caminho mais lenta.</span>' : ''}
        ${r.fora ? `<br><span class="small vg-aviso">⚠️ ${md.ag ? 'Parte da rota passa por terra: confira o caminho do barco.' : 'Parte da rota cruza a água sem ponte nem estrada.'}</span>` : ''}</div>` : ''}
      <div class="row" style="margin-top:10px"><button class="btn sm pri" data-mm="vg-comecar" ${r ? '' : 'disabled'}>Começar viagem</button>${P.pts.length ? '<button class="btn sm" data-mm="vg-tira">Tirar último ponto</button><button class="btn sm" data-mm="vg-limpa">Limpar</button>' : v.g ? '<button class="btn sm" data-mm="vg-g-tira">Tirar o grupo do mapa</button>' : ''}</div></div>`;
  }
  return s + calHtml() + ajustes(v);
}
/* celular: o resumo da viagem numa linha da barra */
function linha(){
  const v = vg(S.m), at = v.at, P = V.plano, r = V.rota;
  if (at) return `<b>${h(at.de)} → ${h(at.para)}</b> · ${at.feito >= at.dias ? 'chegou' : 'faltam ' + dias(chega(Math.max(0, at.dias - at.feito)))}`;
  if (r) return `<b>${br(r.km)} km</b> · ${dias(chega(r.dias))}`;
  return `<span class="muted">${P.pts.length ? 'Agora toque no destino' : v.g ? 'Toque no destino' : 'Toque na origem e depois no destino'}</span>`;
}
/* jogadores: a data e a viagem, em cima do mapa */
function jogHtml(m){
  const c = calVisto(), j = m && m.viag && m.viag.jog, p = [];
  if (c) p.push(`<span>📅 <b>${h(dataTxt(c))}</b> · ${ESTACOES[dataDe(c).est].slice().reverse().join(' ')}</span>`);
  if (j && j.de) p.push(`<span>🧭 ${h(j.de)} → ${h(j.para || 'destino ainda desconhecido')}${j.dia ? ' · ' + dias(j.dia) + ' de viagem' : ''}</span>`);
  if (j && j.clima) p.push(`<span>${h(j.clima)}</span>`);
  return p.length ? `<div class="panel vg-jog">${p.join('')}</div>` : '';
}
(function css(){
  const c = document.createElement('style');
  c.textContent = `.mm .vg-data{font-family:var(--display);font-size:18px;color:var(--gold2)}
.mm .vg-form{display:flex;flex-direction:column;gap:9px;margin-top:8px}.mm .vg-tres{display:grid;grid-template-columns:1fr 1.7fr 1.2fr;gap:6px}
.mm .vg-form input:not([type=checkbox]),.mm .vg-form select,.mm .vg-form textarea{width:100%;min-width:0}
.mm .vg-pts{margin:0;padding-left:22px;font-size:13.5px}.mm .vg-res{margin-top:10px;padding:8px 10px;border:1px solid var(--line2);border-radius:8px}.mm .vg-aviso{color:var(--orange)}
.mm .vg-barra{height:8px;border-radius:99px;background:var(--bg);overflow:hidden;margin:8px 0 6px}.mm .vg-barra i{display:block;height:100%;background:var(--gold)}
.mm .vg-log{display:flex;flex-direction:column;gap:8px;margin-top:12px;font-size:12.5px}.mm .vg-log>div{border-top:1px solid var(--line);padding-top:7px}.mm .vg-enc{color:var(--gold2)}
.mm .vg-jog{display:flex;flex-wrap:wrap;gap:4px 18px;font-size:13.5px;padding:10px 14px}`;
  document.head.appendChild(c);
})();

/* ================= ações ================= */
function acao(a){
  if (!M.isMestre()) return;
  if (a === 'vg-cal-novo'){ V.cal = calNovo(); V.calAb = true; gravarCal(); X.render(); return; }
  if (a === 'vg-cal-ab'){ V.calAb = !V.calAb; V.erro = ''; X.render(); return; }
  if (a === 'vg-cal-mais'){ if (V.cal){ const f = passaDia(); M.toast(dataTxt(V.cal) + '.' + f); X.render(); } return; }
  if (a === 'vg-cal-menos'){ if (V.cal && V.cal.dia > 0){ V.cal.dia--; gravarCal(); X.render(); } return; }
  if (!S.m || S.ro) return;
  if (a === 'vg-comecar') comecar();
  else if (a === 'vg-dia') avancar(false);
  else if (a === 'vg-ate') avancar(true);
  else if (a === 'vg-parado') avancar(false, true);
  else if (a === 'vg-volta') voltarDia();
  else if (a === 'vg-fim-p'){ V.enc = true; X.render(); }
  else if (a === 'vg-fim-nao'){ V.enc = false; X.render(); }
  else if (a === 'vg-fim') encerrar();
  else if (a === 'vg-tira'){ V.plano.pts.pop(); if (V.plano.pts.length === 1 && V.plano.pts[0].grupo) V.plano.pts = []; refazer(); }
  else if (a === 'vg-limpa'){ V.plano.pts = []; refazer(); }
  else if (a === 'vg-g-tira'){ vg(S.m).g = null; X.desenhar('via'); X.marcar(); X.render(); }
}
function campo(k, v){
  const c = V.cal;
  if (/^vg-(dia|mes|ano)$/.test(k)){ if (!c) return; const x = dataDe(c), n = Math.floor(+v); if (k !== 'vg-mes' && !(n >= 1)){ X.render(); return; }
    c.dia = diaDe(c, k === 'vg-dia' ? n : x.d, k === 'vg-mes' ? n : x.m, k === 'vg-ano' ? Math.min(99999, n) : x.ano); gravarCal(); X.render(); return; }
  if (k === 'vg-ver'){ if (c){ c.ver = !!v; gravarCal(); } return; }
  if (k === 'vg-meses'){ if (!c) return; const r = lerMeses(v); V.erro = r.erro || ''; if (r.meses){ const x = dataDe(c); c.meses = r.meses; c.dia = diaDe(c, x.d, Math.min(x.m, r.meses.length - 1), x.ano); gravarCal(); } X.render(); return; }
  if (!S.m || S.ro) return; const g = vg(S.m);
  if (k === 'vg-modo'){ V.plano.modo = MODOS[v] ? v : 'pe'; refazer(); return; }
  if (k === 'vg-ritmo'){ V.plano.ritmo = RITMO[v] ? v : 'normal'; refazer(); return; }
  if (k === 'vg-kd'){ V.plano.kd = Math.max(1, Math.min(10000, num(v, 40) || 40)); refazer(); return; }
  if (k === 'vg-esc'){ if (!g.at){ g.esc = Math.max(.1, Math.min(1000, num(v, 10) || 10)); X.marcar(); refazer(); } return; }
  if (k === 'vg-enc') g.enc = +v; else if (k === 'vg-tab') g.tab = String(v); else if (k === 'vg-rev') g.rev = !!v; else return;
  X.marcar(); X.render();
}
/* clima do dia de hoje numa viagem em andamento, para sugerir no mapa da masmorra: {dia, txt, mp} ou null */
function climaHoje(mapas){
  if (!V.cal) return null; let r = null;
  mapas.forEach(m => { const at = m && m.viag && m.viag.at, u = at && at.log[at.log.length - 1]; if (u && u.dia === V.cal.dia && arr(u.mp).length === 2 && (!r || (m.at || 0) > r.at)) r = {dia:u.dia, txt:u.clima, mp:u.mp, at:m.at || 0}; });
  return r;
}
return {climaHoje, tocar, painel, linha, calHtml, jogHtml, svg, acao, campo, deDoc, paraDoc, copiaJog, abrir(){ V.plano.pts = []; V.rota = null; V.enc = false; },
  ler(v, pub){ if (pub) V.calPub = calDe(v); else V.cal = calDe(v); }, cal:() => V.cal, calVisto, dataHoje:() => { const c = M.podeMestrar() ? V.cal : V.calPub; return c ? dataTxt(c) : ''; },
  teste:{V, calcular, camadas, kmDia, naRota, clima, dataDe, diaDe, dataTxt, lerMeses, vg, MODOS, RITMO}};
};
