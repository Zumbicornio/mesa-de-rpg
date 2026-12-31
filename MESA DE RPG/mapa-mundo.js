/* ================= MAPA DO MUNDO (aba Mundo) =================
   Arquivo separado do mesa.html para não engordar a página.
   O mestre monta o mapa como um tabuleiro: pinta o terreno em hexágonos, põe peças (ícones desenhados aqui ou imagens
   que ele mesmo envia), desenha rios, estradas e fronteiras e escreve nomes. Pode mostrar o mapa aos jogadores, com névoa.
   Dados: coleção "mundos" (só mestres; doc "bib" = imagens enviadas) e "mundosPub" (cópia dos jogadores, sem o que
   está escondido). Imagem de fundo (29/12): m.fundo = {src, x, y, w, h} em unidades do mapa, por cima do terreno pintado, que continua
   valendo para a viagem; com a ferramenta Terreno ela fica meio transparente. Tirar a imagem ou apagar o mapa apaga o arquivo do servidor. Pontos das linhas vão achatados no banco (pts: [x0,y0,x1,y1...]): o banco não guarda lista de listas. */
window.MESA_MUNDO = function(M){
'use strict';
const $ = s => document.querySelector(s);
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr = x => Array.isArray(x) ? x : [];
const n1 = v => Math.round(v * 10) / 10;
const novoId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const render = () => M.render();
const DEMO = 'mesa-mundo-demo';
const TAM_PECA = 1.4;   /* tamanho inicial das peças (1 = um hexágono) */
/* template que arredonda os números (deixa o SVG curto) */
const g = (s, ...v) => s.reduce((a, x, i) => a + x + (i < v.length ? (typeof v[i] === 'number' ? n1(v[i]) : v[i]) : ''), '');

/* ================= geometria dos hexágonos (topo chato, colunas ímpares descidas) ================= */
const R = 24, HH = Math.sqrt(3) * R;
const TAM = {p:{c:40, l:28, nome:'Pequeno'}, m:{c:56, l:38, nome:'Médio'}, g:{c:76, l:50, nome:'Grande'}};
const hx = c => R + c * 1.5 * R;
const hy = (c, r) => HH * (r + .5 + ((c & 1) ? .5 : 0));
const dims = m => ({w:R * (1.5 * m.C + .5), h:HH * (m.L + .5)});
const GEO = {};
function geo(m){
  const k = m.C + 'x' + m.L; if (GEO[k]) return GEO[k];
  const hp = [], ar = new Map(), viz = Array.from({length:m.C * m.L}, () => []);
  for (let r = 0; r < m.L; r++) for (let c = 0; c < m.C; c++){
    const i = r * m.C + c, x = hx(c), y = hy(c, r);
    const cs = [0, 1, 2, 3, 4, 5].map(q => [x + R * Math.cos(q * Math.PI / 3), y + R * Math.sin(q * Math.PI / 3)]);
    hp[i] = 'M' + cs.map(p => n1(p[0]) + ' ' + n1(p[1])).join('L') + 'Z';
    for (let q = 0; q < 6; q++){
      const a = cs[q], b = cs[(q + 1) % 6];
      const ka = Math.round(a[0] * 4) + ',' + Math.round(a[1] * 4), kb = Math.round(b[0] * 4) + ',' + Math.round(b[1] * 4);
      const key = ka < kb ? ka + '|' + kb : kb + '|' + ka, e = ar.get(key);
      if (e){ e.b = i; viz[i].push(e.a); viz[e.a].push(i); }
      else ar.set(key, {a:i, b:-1, d:g`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`});
    }
  }
  return GEO[k] = {hp, ar:[...ar.values()], viz, grade:hp.join('')};
}
function hexEm(m, x, y){
  const c0 = Math.round((x - R) / (1.5 * R)); let best = -1, bd = 1e9;
  for (let c = c0 - 1; c <= c0 + 1; c++){
    if (c < 0 || c >= m.C) continue;
    const r0 = Math.round(y / HH - .5 - ((c & 1) ? .5 : 0));
    for (let r = r0 - 1; r <= r0 + 1; r++){
      if (r < 0 || r >= m.L) continue;
      const d = (hx(c) - x) ** 2 + (hy(c, r) - y) ** 2; if (d < bd){ bd = d; best = r * m.C + c; }
    }
  }
  return bd <= R * R * 1.05 ? best : -1;
}
const prender = (m, x, y) => { const d = dims(m); return [n1(Math.max(0, Math.min(d.w, x))), n1(Math.max(0, Math.min(d.h, y)))]; };
const centro = (m, i) => [hx(i % m.C), hy(i % m.C, Math.floor(i / m.C))];
/* hexágonos do pincel: o do toque e os que estão até (tamanho-1) passos dele */
function doPincel(m, i, tam){
  if (i < 0) return [];
  if (tam <= 1) return [i];
  const [x, y] = centro(m, i), lim = (tam - 1) * HH * 1.02, out = [];
  const c0 = i % m.C, r0 = Math.floor(i / m.C), d = tam;
  for (let c = Math.max(0, c0 - d); c <= Math.min(m.C - 1, c0 + d); c++) for (let r = Math.max(0, r0 - d); r <= Math.min(m.L - 1, r0 + d); r++){
    if ((hx(c) - x) ** 2 + (hy(c, r) - y) ** 2 <= lim * lim) out.push(r * m.C + c);
  }
  return out;
}

/* ================= terrenos, linhas, textos ================= */
const TERR = {
  m:{n:'Mar', cor:'#2f5f86', ag:1}, a:{n:'Águas rasas', cor:'#4d86ad', ag:1},
  p:{n:'Planície', cor:'#a4b96b'}, e:{n:'Estepe', cor:'#c9b77c'}, f:{n:'Floresta', cor:'#557f40'},
  l:{n:'Pântano', cor:'#6f7c4e'}, d:{n:'Deserto', cor:'#dfc68b'}, r:{n:'Rochoso', cor:'#8f877a'},
  n:{n:'Neve', cor:'#e6edf0'}, v:{n:'Terra sombria', cor:'#5e5048'}, x:{n:'Pergaminho', cor:'#dccca6'}
};
const PAT = {
  m:'<path d="M2 8q5-5 10 0t10 0" fill="none" stroke="#5682a8" stroke-width="1.2" opacity=".6"/>',
  a:'<path d="M3 7q4-4 8 0t8 0" fill="none" stroke="#7fb0d0" stroke-width="1.1" opacity=".7"/>',
  p:'<path d="M4 12l1-3M6 12l0-3.5M8 12l-1-3" stroke="#7f9850" stroke-width="1" fill="none" opacity=".8"/>',
  e:'<path d="M5 10l3-3M10 14l3-3" stroke="#a6925c" stroke-width="1" fill="none" opacity=".8"/>',
  f:'<circle cx="5" cy="6" r="3.4" fill="#3f6a30"/><circle cx="15" cy="15" r="3.4" fill="#3f6a30"/><circle cx="4.2" cy="5" r="1.2" fill="#76a052"/><circle cx="14.2" cy="14" r="1.2" fill="#76a052"/>',
  l:'<path d="M4 10v-4M6 10v-5M8 10v-3.5" stroke="#46542c" stroke-width="1" fill="none"/><path d="M11 15h6" stroke="#4d6d66" stroke-width="1.2"/>',
  d:'<circle cx="4" cy="4" r=".9" fill="#b9995c"/><circle cx="11" cy="10" r=".9" fill="#b9995c"/><path d="M1 13q3-3 6 0" fill="none" stroke="#c4a76c" stroke-width="1"/>',
  r:'<path d="M4 12l3-5 3 5z" fill="#6f675c" opacity=".7"/><path d="M14 19l2-3.5 2 3.5z" fill="#6f675c" opacity=".7"/>',
  n:'<circle cx="5" cy="5" r=".9" fill="#b8c8d0"/><circle cx="14" cy="13" r=".9" fill="#b8c8d0"/>',
  v:'<path d="M3 4l4 3-2 4M13 12l3 2 3-2" fill="none" stroke="#3f342d" stroke-width="1"/>'
};
const PAT_TAM = {m:[24, 12], a:[22, 12], p:[14, 14], e:[16, 16], f:[20, 20], l:[18, 18], d:[14, 14], r:[22, 22], n:[18, 18], v:[22, 18]};
const LIN = {
  rio:{n:'Rio', cor:'#4f86b0', borda:'#22425f', w:6},
  riacho:{n:'Riacho', cor:'#5b93bb', borda:'#22425f', w:3},
  estrada:{n:'Estrada', cor:'#cba66a', borda:'#4a341c', w:4.5},
  trilha:{n:'Trilha', cor:'#4f3a22', w:2.4, dash:'.5 6'},
  fronteira:{n:'Fronteira', cor:'#8e2a2a', w:2.6, dash:'12 5 2 5', cap:'butt'},
  muralha:{n:'Muralha', cor:'#a29b8f', borda:'#2f2a24', w:6, dash2:'3 5'},
  rota:{n:'Rota marítima', cor:'#f2ead6', w:2, dash:'7 7', cap:'butt'}
};
const TXE = {
  reino:{n:'Reino', fs:34, ff:'Cinzel,Georgia,serif', fw:700, ls:6, up:1, cor:'#5b1d14', halo:'#f2e5c2'},
  regiao:{n:'Região', fs:22, ff:'Georgia,serif', it:1, ls:2, cor:'#2e2216', halo:'#efe2bf'},
  cidade:{n:'Cidade', fs:15, ff:'Inter,sans-serif', fw:700, cor:'#1f160e', halo:'#f3e8cc'},
  mar:{n:'Mar e rio', fs:24, ff:'Georgia,serif', it:1, ls:3, cor:'#e9f2f7', halo:'#22425f'},
  nota:{n:'Nota', fs:13, ff:'Inter,sans-serif', fw:500, cor:'#1f160e', halo:'#f3e8cc'}
};

/* ================= peças (desenhadas aqui; caixa 64x64, chão perto de y=56) ================= */
const O = '#2a2016', ST = `stroke="${O}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const PAREDE = '#ecdcb2', TELHA = '#b0442c', PEDRA = '#b5ad9f', PEDRA2 = '#857d71', VERDE = '#5c8a3c', PINHO = '#2f5a35', TRONCO = '#6b4a2b', AGUA = '#4f86b0', OURO = '#e0b04a';
function casa(x, y, w, cor){
  const a = w * .62, t = y - a, r = w * .52;
  return g`<rect x="${x - w / 2}" y="${t}" width="${w}" height="${a}" fill="${PAREDE}" ${ST}/>` +
    g`<path d="M${x - w / 2 - 2} ${t + 1}L${x} ${t - r}L${x + w / 2 + 2} ${t + 1}Z" fill="${cor || TELHA}" ${ST}/>` +
    g`<rect x="${x - w * .12}" y="${y - a * .55}" width="${w * .24}" height="${a * .55 - 1}" fill="#5a3b22"/>`;
}
function torre(x, y, w, a, topo, cor, corpo){
  const t = y - a, L = x - w / 2 - 1.5, Rr = x + w / 2 + 1.5, W = w + 3;
  let s = g`<rect x="${x - w / 2}" y="${t}" width="${w}" height="${a}" fill="${corpo || PEDRA}" ${ST}/>` +
    g`<rect x="${x - 1.2}" y="${t + a * .28}" width="2.4" height="${Math.max(3, a * .16)}" fill="${O}"/>`;
  if (topo === 'cone') s += g`<path d="M${x - w / 2 - 3} ${t}L${x} ${t - w * 1.15}L${x + w / 2 + 3} ${t}Z" fill="${cor || TELHA}" ${ST}/>`;
  else if (topo === 'ameias') s += g`<path d="M${L} ${t + 1}V${t - 5}H${L + W / 5}V${t - 2}H${x - W / 10}V${t - 5}H${x + W / 10}V${t - 2}H${Rr - W / 5}V${t - 5}H${Rr}V${t + 1}Z" fill="${corpo || PEDRA}" ${ST}/>`;
  return s;
}
function arvore(x, y, s){
  return g`<rect x="${x - 1.4 * s}" y="${y - 6 * s}" width="${2.8 * s}" height="${6 * s}" fill="${TRONCO}" ${ST}/>` +
    g`<circle cx="${x}" cy="${y - 11 * s}" r="${7.5 * s}" fill="${VERDE}" ${ST}/>` +
    g`<circle cx="${x - 2.6 * s}" cy="${y - 13.4 * s}" r="${2.6 * s}" fill="#80ad57"/>`;
}
function pinheiro(x, y, s){
  return g`<rect x="${x - 1.3 * s}" y="${y - 5 * s}" width="${2.6 * s}" height="${5 * s}" fill="${TRONCO}" ${ST}/>` +
    g`<path d="M${x} ${y - 28 * s}L${x + 7 * s} ${y - 15 * s}H${x + 4 * s}L${x + 10 * s} ${y - 5 * s}H${x - 10 * s}L${x - 4 * s} ${y - 15 * s}H${x - 7 * s}Z" fill="${PINHO}" ${ST}/>` +
    g`<path d="M${x - 1} ${y - 24 * s}L${x - 5 * s} ${y - 16 * s}" stroke="#5a8a5a" stroke-width="1.4" fill="none"/>`;
}
function monte(x, y, w, a, neve, cor){
  const L = x - w / 2, Rr = x + w / 2, t = y - a;
  let s = g`<path d="M${L} ${y}L${x} ${t}L${Rr} ${y}Z" fill="${cor || '#a59c8c'}"/>` +
    g`<path d="M${x} ${t}L${Rr} ${y}L${x + w * .06} ${y}L${x - w * .04} ${y - a * .55}Z" fill="#00000030"/>`;
  if (neve) s += g`<path d="M${x - w * .17} ${t + a * .33}L${x} ${t}L${x + w * .17} ${t + a * .33}L${x + w * .07} ${t + a * .27}L${x} ${t + a * .36}L${x - w * .07} ${t + a * .27}Z" fill="#f7f8f6"/>`;
  return s + g`<path d="M${L} ${y}L${x} ${t}L${Rr} ${y}" fill="none" ${ST}/>`;
}
function palmeira(x, y, s){
  const tx = x + 4 * s, ty = y - 24 * s;
  const folha = (dx, dy) => g`<path d="M${tx} ${ty}q${dx * .5} ${dy - 6 * s} ${dx} ${dy}q${-dx * .45} ${-dy * .2 - 2 * s} ${-dx} ${-dy}Z" fill="${VERDE}" ${ST}/>`;
  return g`<path d="M${x - 1} ${y}Q${x - 2} ${y - 14 * s} ${tx} ${ty}" fill="none" stroke="${O}" stroke-width="${4.6 * s}" stroke-linecap="round"/>` +
    g`<path d="M${x - 1} ${y}Q${x - 2} ${y - 14 * s} ${tx} ${ty}" fill="none" stroke="#9a7044" stroke-width="${2.4 * s}" stroke-linecap="round"/>` +
    folha(-13 * s, 6 * s) + folha(13 * s, 7 * s) + folha(-8 * s, -7 * s) + folha(9 * s, -6 * s) + folha(1 * s, 11 * s);
}
const PECAS = {
  capital:['Capital', () => g`<rect x="10" y="34" width="44" height="20" fill="${PEDRA}" ${ST}/>` + torre(32, 40, 14, 24, 'cone', '#7d2e6e') +
    g`<path d="M32 2v10" stroke="${O}" stroke-width="1.6"/><path d="M32 3h9l-2.5 3 2.5 3h-9z" fill="${OURO}" ${ST}/>` +
    torre(12, 56, 10, 26, 'cone') + torre(52, 56, 10, 26, 'cone') + g`<path d="M27 54v-8a5 5 0 0 1 10 0v8z" fill="#3a2716" ${ST}/>`],
  cidade:['Cidade', () => torre(32, 40, 11, 24, 'cone', '#8a3220') + casa(17, 48, 13) + casa(47, 48, 13, '#8a5a30') +
    g`<rect x="6" y="46" width="52" height="10" fill="${PEDRA}" ${ST}/><path d="M28 56v-5a4 4 0 0 1 8 0v5z" fill="#3a2716"/><path d="M14 50h4M24 50h2M40 50h2M48 50h4" stroke="${PEDRA2}" stroke-width="1.4"/>`],
  vila:['Vila', () => casa(18, 50, 14, '#8a5a30') + casa(46, 50, 14) + casa(32, 58, 16)],
  aldeia:['Aldeia', () => casa(24, 54, 16, '#9a7a42') + casa(44, 57, 13, '#8a5a30')],
  fazenda:['Fazenda', () => g`<path d="M4 58h26l8-14H14z" fill="#d9b84a" ${ST}/><path d="M9 54h23M12 50h22M15 46.5h20" stroke="#a8862c" stroke-width="1.4"/>` + casa(46, 52, 15) +
    g`<path d="M55 52v-9h4v9" fill="${TRONCO}" ${ST}/>`],
  moinho:['Moinho', () => g`<path d="M24 58l3-30h10l3 30z" fill="${PAREDE}" ${ST}/><path d="M25 28l7-7 7 7z" fill="${TELHA}" ${ST}/><rect x="29.5" y="49" width="5" height="9" fill="#5a3b22"/>` +
    `<g transform="rotate(22 32 27)">${[0, 90, 180, 270].map(a => g`<g transform="rotate(${a} 32 27)"><rect x="30" y="5" width="5" height="20" fill="#efe6cf" ${ST}/><path d="M32.5 6v18" stroke="${TRONCO}" stroke-width="1"/></g>`).join('')}</g>` +
    g`<circle cx="32" cy="27" r="2.6" fill="${TRONCO}" ${ST}/>`],
  porto:['Porto', () => g`<rect x="2" y="46" width="60" height="14" rx="6" fill="${AGUA}" ${ST}/><path d="M8 54q4-3 8 0t8 0" fill="none" stroke="#9cc4df" stroke-width="1.4"/>` + casa(17, 46, 16) +
    g`<rect x="26" y="42" width="22" height="5" fill="${TRONCO}" ${ST}/><path d="M30 47v8M44 47v8" stroke="${O}" stroke-width="2"/>` +
    g`<path d="M44 51h16l-3 6H47z" fill="${TRONCO}" ${ST}/><path d="M52 51V33" stroke="${O}" stroke-width="1.8"/><path d="M53 35q8 6 0 14z" fill="#efe6cf" ${ST}/>`],
  castelo:['Castelo', () => g`<rect x="14" y="30" width="36" height="26" fill="${PEDRA}" ${ST}/>` + torre(32, 30, 16, 14, 'ameias') +
    torre(12, 56, 12, 34, 'cone') + torre(52, 56, 12, 34, 'cone') +
    g`<path d="M26 56v-10a6 6 0 0 1 12 0v10z" fill="#3a2716" ${ST}/><path d="M32 4v10" stroke="${O}" stroke-width="1.6"/><path d="M32 5h8l-2 2.5 2 2.5h-8z" fill="${TELHA}" ${ST}/>`],
  fortaleza:['Fortaleza', () => torre(32, 56, 38, 26, 'ameias', null, '#9d968a') + torre(12, 58, 13, 38, 'ameias', null, '#9d968a') + torre(52, 58, 13, 38, 'ameias', null, '#9d968a') +
    g`<path d="M27 56v-9a5 5 0 0 1 10 0v9z" fill="#2a1d12" ${ST}/>`],
  torre:['Torre de vigia', () => torre(32, 58, 16, 40, 'ameias') + g`<path d="M27 58v-7a5 5 0 0 1 10 0v7z" fill="#3a2716" ${ST}/><path d="M32 5v8" stroke="${O}" stroke-width="1.6"/><path d="M32 6h7l-2 2 2 2h-7z" fill="${TELHA}" ${ST}/>`],
  torreMago:['Torre arcana', () => g`<path d="M25 58l3-34h8l3 34z" fill="#cfc3a6" ${ST}/>` + g`<path d="M24 25L32 2l8 23z" fill="#5b3d8a" ${ST}/><circle cx="32" cy="38" r="2.4" fill="#9a7be0" ${ST}/>` +
    g`<path d="M44 10l1.6 3.4 3.6.4-2.7 2.4.8 3.6-3.3-1.8-3.3 1.8.8-3.6-2.7-2.4 3.6-.4z" fill="${OURO}" stroke="${O}" stroke-width="1.2"/><path d="M29 58v-6a3 3 0 0 1 6 0v6z" fill="#3a2716"/>`],
  acampamento:['Acampamento', () => g`<path d="M4 54L18 30l14 24z" fill="#c9a25e" ${ST}/><path d="M18 30v24M14 54l4-10 4 10" fill="#6b4a2b" ${ST}/>` +
    g`<path d="M34 56l11-18 11 18z" fill="#a8814a" ${ST}/><path d="M42 56l3-7 3 7" fill="#5a3b22" ${ST}/>` +
    g`<path d="M26 60l6-3 6 3" stroke="${TRONCO}" stroke-width="2.4" fill="none"/><path d="M32 58c-4-3-2-7 0-10 1 3 4 4 2 8 2-1 2-3 2-4 2 3 0 6-4 6z" fill="#f08a2c" stroke="#8a3a10" stroke-width="1.2"/>`],
  ruina:['Ruína', () => g`<path d="M6 56V30l4-4 3 5 3-3 3 4v24z" fill="${PEDRA}" ${ST}/><path d="M8 40h9M8 48h11" stroke="${PEDRA2}" stroke-width="1.2"/>` +
    g`<path d="M26 56V36l5-3 4 5 3-2v20z" fill="${PEDRA}" ${ST}/>` + g`<path d="M44 56V26l3-2 2 3 3-1v30z" fill="#cbc3b4" ${ST}/><path d="M44 30h8M44 52h8" stroke="${PEDRA2}" stroke-width="1.2"/>` +
    g`<rect x="50" y="50" width="11" height="6" fill="${PEDRA}" ${ST} transform="rotate(-15 55 53)"/><path d="M2 57h60" stroke="${O}" stroke-width="2"/>`],
  templo:['Templo', () => g`<path d="M6 56h52v-5H6z" fill="#e6dcc4" ${ST}/><path d="M10 51h44v-4H10z" fill="#e6dcc4" ${ST}/>` +
    [15, 25, 35, 45].map(x => g`<rect x="${x}" y="27" width="5" height="20" fill="#efe7d3" ${ST}/>`).join('') +
    g`<rect x="10" y="22" width="44" height="6" fill="#e6dcc4" ${ST}/><path d="M7 22L32 8l25 14z" fill="#e6dcc4" ${ST}/><circle cx="32" cy="16" r="2.4" fill="${OURO}" ${ST}/>`],
  masmorra:['Masmorra', () => g`<path d="M3 58C6 38 16 24 32 22s26 14 29 36z" fill="#968d7f" ${ST}/><path d="M14 36l6 3M44 32l5 4M50 46l6 1" stroke="${PEDRA2}" stroke-width="1.4"/>` +
    g`<path d="M21 58V46a11 11 0 0 1 22 0v12z" fill="#150e09" ${ST}/><path d="M21 46l-3-2M43 46l3-2M32 35v-4" stroke="${O}" stroke-width="2"/>` +
    g`<circle cx="28" cy="49" r="1.6" fill="#e0b04a"/><circle cx="36" cy="49" r="1.6" fill="#e0b04a"/>`],
  mina:['Mina', () => g`<path d="M2 58C8 40 20 30 34 30s24 12 28 28z" fill="#8b7355" ${ST}/><rect x="22" y="40" width="18" height="18" fill="#150e09"/>` +
    g`<path d="M20 58V39h22v19" fill="none" stroke="${TRONCO}" stroke-width="3.4"/><path d="M19 39h24" stroke="${O}" stroke-width="1.4"/>` +
    g`<path d="M48 50l9-9M50 41c3 0 6 1 8 4" fill="none" stroke="${O}" stroke-width="2.4"/><path d="M48 50l9-9" stroke="${TRONCO}" stroke-width="1.2"/>`],
  portal:['Portal', () => g`<path d="M14 58V22a18 18 0 0 1 36 0v36h-8V22a10 10 0 0 0-20 0v36z" fill="${PEDRA}" ${ST}/>` +
    g`<path d="M22 58V22a10 10 0 0 1 20 0v36z" fill="#6a45b8"/><path d="M32 28c6 0 7 8 1 9s-7-5-3-6 4 3 2 3" fill="none" stroke="#d6c4ff" stroke-width="1.8"/>` +
    g`<path d="M22 58V22a10 10 0 0 1 20 0v36" fill="none" ${ST}/><path d="M10 58h44" stroke="${O}" stroke-width="2.4"/><circle cx="32" cy="10" r="2.2" fill="#d6c4ff" ${ST}/>`],
  farol:['Farol', () => g`<path d="M10 60c2-6 10-8 22-8s20 2 22 8z" fill="${PEDRA2}" ${ST}/><path d="M24 54l3-36h10l3 36z" fill="#f3ede0" ${ST}/>` +
    g`<path d="M25.2 41h13.6l.9 8H24.3zM26.6 26h10.8l.6 7H26z" fill="#b0442c"/><path d="M24 54l3-36h10l3 36z" fill="none" ${ST}/>` +
    g`<rect x="26" y="10" width="12" height="8" fill="#ffe08a" ${ST}/><path d="M25 10l7-6 7 6z" fill="${O}"/>` +
    g`<path d="M42 12l12-4M42 16l13 1M22 12l-12-4M22 16l-13 1" stroke="#f3d063" stroke-width="2"/>`],
  ponte:['Ponte', () => g`<ellipse cx="32" cy="56" rx="28" ry="5" fill="${AGUA}" ${ST}/><path d="M4 40h56v8h-8a20 14 0 0 0-40 0H4z" fill="${PEDRA}" ${ST}/>` +
    g`<path d="M4 40v-5M14 40v-5M24 40v-5M40 40v-5M50 40v-5M60 40v-5M4 36h56" stroke="${O}" stroke-width="1.8"/>`],
  oasis:['Oásis', () => g`<ellipse cx="34" cy="54" rx="22" ry="6" fill="#5fa0c4" ${ST}/><path d="M24 54q5-2 10 0" stroke="#b9e0f2" stroke-width="1.4" fill="none"/>` + palmeira(22, 52, 1.2) + palmeira(44, 52, .9)],
  cemiterio:['Cemitério', () => g`<path d="M2 58q30-12 60 0z" fill="#7f8a5c" ${ST}/>` +
    g`<path d="M10 54V42a5 5 0 0 1 10 0v12z" fill="#c9c2b4" ${ST}/><path d="M26 52V32h4v-6h4v6h4v20" fill="#c9c2b4" ${ST}/><path d="M44 54V44a4.5 4.5 0 0 1 9 0v10z" fill="#c9c2b4" ${ST}/>` +
    g`<path d="M15 45v5M13 47h4" stroke="${PEDRA2}" stroke-width="1.4"/>`],
  monolito:['Círculo de pedras', () => g`<ellipse cx="32" cy="56" rx="28" ry="4" fill="#7f8a5c"/><rect x="6" y="30" width="8" height="26" rx="2" fill="${PEDRA}" ${ST}/><rect x="50" y="32" width="8" height="24" rx="2" fill="${PEDRA}" ${ST}/>` +
    g`<rect x="20" y="26" width="8" height="30" fill="${PEDRA}" ${ST}/><rect x="36" y="26" width="8" height="30" fill="${PEDRA}" ${ST}/><rect x="17" y="20" width="30" height="7" fill="#c9c2b4" ${ST}/>`],
  montanha:['Montanha', () => monte(32, 58, 56, 50, true)],
  cordilheira:['Cordilheira', () => monte(17, 52, 30, 32, true) + monte(47, 52, 30, 38, true) + monte(32, 60, 38, 42, true, '#b0a796')],
  colinas:['Colinas', () => g`<path d="M2 56C8 36 24 36 30 56z" fill="#89a85c" ${ST}/><path d="M26 58c6-24 30-24 36 0z" fill="#7c9a52" ${ST}/>` +
    g`<path d="M12 44q4-3 8-1M38 42q5-4 10-1" fill="none" stroke="#b6cf86" stroke-width="1.6"/>`],
  vulcao:['Vulcão', () => g`<circle cx="24" cy="10" r="5" fill="#8d8a86"/><circle cx="33" cy="7" r="6" fill="#a29f9a"/><circle cx="41" cy="12" r="4" fill="#8d8a86"/>` +
    g`<path d="M4 58L24 24h16l20 34z" fill="#5d5048" ${ST}/><path d="M32 24L36 40l-4 6 2 12" fill="none" stroke="#f07a26" stroke-width="2.6"/><path d="M27 24l-3 12" stroke="#f07a26" stroke-width="2" fill="none"/>` +
    g`<ellipse cx="32" cy="24" rx="8" ry="2.6" fill="#ff8a2a" ${ST}/>`],
  arvore:['Árvore', () => arvore(32, 60, 2.3)],
  floresta:['Floresta', () => arvore(19, 50, 1.55) + arvore(45, 50, 1.55) + arvore(32, 60, 1.7)],
  pinheiros:['Pinheiros', () => pinheiro(19, 52, 1.25) + pinheiro(45, 52, 1.25) + pinheiro(32, 60, 1.45)],
  palmeira:['Palmeira', () => palmeira(30, 60, 1.7)],
  pantano:['Pântano', () => g`<ellipse cx="32" cy="52" rx="26" ry="7" fill="#5f8077" ${ST}/><path d="M16 52q5-2 10 0M36 54q5-2 10 0" stroke="#9cb8ad" stroke-width="1.4" fill="none"/>` +
    [[18, 52, 16, 30], [24, 53, 25, 26], [40, 52, 42, 30], [47, 52, 48, 34]].map(([a, b, c, d]) => g`<path d="M${a} ${b}L${c} ${d}" stroke="#4d5e2a" stroke-width="2"/><ellipse cx="${c}" cy="${d + 3}" rx="1.9" ry="4" fill="${TRONCO}" stroke="${O}" stroke-width="1"/>`).join('') +
    g`<path d="M30 52q-4-8-9-10M33 52q2-10 8-12" stroke="#6d8a3a" stroke-width="1.8" fill="none"/>`],
  navio:['Navio', () => g`<path d="M4 56q7-4 14 0t14 0 14 0 14 0" fill="none" stroke="${AGUA}" stroke-width="2.4"/><path d="M10 42h44l-7 10H17z" fill="${TRONCO}" ${ST}/>` +
    g`<path d="M32 42V8" stroke="${O}" stroke-width="2"/><path d="M20 12h24q2 12 0 24H20q2-12 0-24z" fill="#efe6cf" ${ST}/><path d="M32 8h8l-2 2 2 2h-8" fill="${TELHA}" ${ST}/>`],
  dragao:['Dragão', () => g`<path d="M12 50c-5 1-9-2-8-7l-3-2 6-1c1 5 3 6 7 6z" fill="#a8332a" ${ST}/>` +
    g`<path d="M12 46c4-4 10-6 18-6 7 0 11-2 14-6l4-6 7-1 4 3-2 3-5 1c-1 9-8 16-18 18-8 2-16 0-22-6z" fill="#a8332a" ${ST}/>` +
    g`<path d="M26 42C24 30 18 20 8 12c9 0 15 4 19 9 1-8 5-14 12-18-1 9 0 19-3 37z" fill="#7a211b" ${ST}/><path d="M26 40l-12-22M28 38l4-26" stroke="#c9584c" stroke-width="1.2" fill="none"/>` +
    g`<path d="M24 56l-2 5h5M38 54l1 6h5" fill="none" ${ST}/><path d="M49 27l1-5 3 4" fill="#e8dcc0" ${ST}/><circle cx="53" cy="30" r="1.3" fill="${OURO}"/><path d="M18 48q14 5 26-3" fill="none" stroke="#e0a05a" stroke-width="1.4"/>`],
  caveira:['Perigo', () => g`<path d="M10 54L54 14M10 14l44 40" stroke="${O}" stroke-width="7" stroke-linecap="round"/><path d="M10 54L54 14M10 14l44 40" stroke="#ece4d0" stroke-width="4" stroke-linecap="round"/>` +
    g`<path d="M18 30a14 14 0 0 1 28 0c0 6-3 8-5 9v6H23v-6c-2-1-5-3-5-9z" fill="#ece4d0" ${ST}/><circle cx="26.5" cy="30" r="3.6" fill="${O}"/><circle cx="37.5" cy="30" r="3.6" fill="${O}"/>` +
    g`<path d="M32 34l-2 4h4z" fill="${O}"/><path d="M27 45v-3M32 45v-3M37 45v-3" stroke="${O}" stroke-width="1.4"/>`],
  bandeira:['Bandeira', () => g`<path d="M18 60V6" stroke="${O}" stroke-width="3"/><path d="M19 8h30l-7 9 7 9H19z" fill="${TELHA}" ${ST}/><ellipse cx="18" cy="60" rx="7" ry="2" fill="${O}" opacity=".4"/>`],
  tesouro:['Tesouro', () => g`<path d="M10 34h44v22H10z" fill="${TRONCO}" ${ST}/><path d="M10 34a22 10 0 0 1 44 0z" fill="#8a6038" ${ST}/>` +
    g`<path d="M18 26v30M46 26v30" stroke="${OURO}" stroke-width="3"/><rect x="28" y="36" width="8" height="8" fill="${OURO}" ${ST}/><circle cx="24" cy="30" r="2" fill="${OURO}"/><circle cx="40" cy="31" r="2" fill="${OURO}"/>`],
  xis:['X marca o lugar', () => g`<path d="M14 14l36 36M50 14L14 50" stroke="${O}" stroke-width="12" stroke-linecap="round"/><path d="M14 14l36 36M50 14L14 50" stroke="#b0302a" stroke-width="7" stroke-linecap="round"/>`],
  estrela:['Ponto de interesse', () => g`<path d="M32 4l8 17 18 2-13 12 4 18-17-9-17 9 4-18L6 23l18-2z" fill="${OURO}" ${ST}/><circle cx="32" cy="30" r="5" fill="#fff3c8" ${ST}/>`],
  rosa:['Rosa dos ventos', () => g`<circle cx="32" cy="32" r="15" fill="none" stroke="${O}" stroke-width="1.6"/><circle cx="32" cy="32" r="18" fill="none" stroke="${O}" stroke-width="1"/>` +
    g`<g transform="rotate(45 32 32)"><path d="M32 12l3 17 17 3-17 3-3 17-3-17-17-3 17-3z" fill="#d8c79c" ${ST}/></g>` +
    g`<path d="M32 2l4.5 25.5L62 32l-25.5 4.5L32 62l-4.5-25.5L2 32l25.5-4.5z" fill="${PAREDE}" ${ST}/>` +
    g`<path d="M32 2l4.5 25.5L32 32zM62 32l-25.5 4.5L32 32zM32 62l-4.5-25.5L32 32zM2 32l25.5-4.5L32 32z" fill="#8a3220"/><circle cx="32" cy="32" r="2.6" fill="${OURO}" ${ST}/>`]
};
const CATS = [
  ['povoados', 'Povoados', ['capital', 'cidade', 'vila', 'aldeia', 'fazenda', 'moinho', 'porto']],
  ['fortes', 'Fortes', ['castelo', 'fortaleza', 'torre', 'torreMago', 'acampamento', 'ruina']],
  ['lugares', 'Lugares', ['templo', 'masmorra', 'mina', 'portal', 'farol', 'ponte', 'oasis', 'cemiterio', 'monolito']],
  ['natureza', 'Natureza', ['montanha', 'cordilheira', 'colinas', 'vulcao', 'arvore', 'floresta', 'pinheiros', 'palmeira', 'pantano']],
  ['marcas', 'Marcadores', ['navio', 'dragao', 'caveira', 'bandeira', 'tesouro', 'xis', 'estrela', 'rosa']],
  ['suas', 'Suas imagens', []]
];
/* símbolos e texturas num SVG escondido da página: as peças da paleta e do tabuleiro usam <use href="#mm-i-..."> */
(function defs(){
  if (document.getElementById('mm-defs')) return;
  const sym = Object.entries(PECAS).map(([k, [, f]]) => `<symbol id="mm-i-${k}" viewBox="0 0 64 64">${f()}</symbol>`).join('');
  const pat = Object.entries(PAT).map(([k, s]) => `<pattern id="mm-p-${k}" width="${PAT_TAM[k][0]}" height="${PAT_TAM[k][1]}" patternUnits="userSpaceOnUse">${s}</pattern>`).join('') +
    '<pattern id="mm-p-nv" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 7h14" stroke="#2c251e" stroke-width="2"/></pattern>';
  const d = document.createElement('div'); d.id = 'mm-defs'; d.setAttribute('aria-hidden', 'true');
  d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><defs>${pat}${sym}</defs></svg>`;
  (document.body || document.documentElement).appendChild(d);
})();
(function css(){
  const c = document.createElement('style');
  c.textContent = `
.mm{display:flex;flex-direction:column;gap:12px}
.mm .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.mm .muted{color:var(--muted)} .mm .small{font-size:12.5px}
.mm .panel{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);padding:14px;min-width:0}
.mm .panel h3{font-size:14px;color:var(--gold);margin:0 0 8px}
.mm .btn{display:inline-flex;align-items:center;gap:6px;background:var(--panel2);border:1px solid var(--line2);border-radius:8px;padding:7px 12px;cursor:pointer;color:var(--text);font:inherit;font-size:13.5px}
.mm .btn.sm{padding:5px 10px;font-size:12.5px}
.mm .btn.pri{background:var(--gold);border-color:var(--gold);color:#1b140b;font-weight:600}
.mm .btn.on{border-color:var(--gold);color:var(--gold2)}
.mm .btn.perigo{border-color:#8e3b2c;color:#f0a593}
.mm .btn:disabled{opacity:.45;cursor:default}
.mm label.f{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted);min-width:0}
.mm label.ck{display:flex;gap:8px;align-items:center;font-size:13px;cursor:pointer}
.mm label.ck input{width:auto}
.mm input[type=range]{padding:0;accent-color:var(--gold)}
.mm .mm-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.mm .mm-nome{font-family:var(--display);font-size:18px;font-weight:700;color:var(--gold2);background:transparent;border:1px solid transparent;padding:4px 6px;width:min(340px,100%)}
.mm .mm-nome:hover,.mm .mm-nome:focus{border-color:var(--line2);outline:none}
.mm .mm-status{font-size:12px;color:var(--muted);min-width:70px}
.mm .mm-ferr{display:flex;gap:4px;flex-wrap:wrap}
.mm .mm-ferr button{display:inline-flex;align-items:center;gap:6px;background:var(--panel);border:1px solid var(--line2);border-radius:99px;padding:6px 13px;color:var(--muted);cursor:pointer;font:inherit;font-size:13px}
.mm .mm-ferr button.on{color:#1b140b;background:var(--gold);border-color:var(--gold);font-weight:600}
.mm .mm-ed{display:grid;grid-template-columns:minmax(0,1fr) 296px;gap:12px;align-items:start}
.mm-board{position:relative;height:calc(100vh - 250px);min-height:440px;background:#0d0b09;border:1px solid var(--line);border-radius:var(--r);overflow:hidden}
.mm-board svg.mm-svg{width:100%;height:100%;display:block;touch-action:none;user-select:none;-webkit-user-select:none}
.mm-svg.f-sel{cursor:grab} .mm-svg.f-sel .mm-obj{cursor:move}
.mm-svg.f-carimbo,.mm-svg.f-linha,.mm-svg.f-texto{cursor:crosshair} .mm-svg.f-fundo{cursor:move} .mm-svg.f-pincel,.mm-svg.f-nevoa{cursor:cell}
.mm-svg:not(.f-sel) .mm-obj{pointer-events:none}
.mm-svg.ro .mm-obj{pointer-events:auto;cursor:pointer}
.mm-obj.oc{opacity:.45}
.mm-rot{font-family:Inter,sans-serif;font-weight:700;fill:#1f160e;stroke:#f3e8cc;stroke-width:3.5px;paint-order:stroke;stroke-linejoin:round;pointer-events:none}
.mm-zoom{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:4px}
.mm-zoom button{width:36px;height:36px;border-radius:8px;background:rgba(28,24,20,.92);border:1px solid var(--line2);color:var(--text);font-size:17px;line-height:1;cursor:pointer}
.mm-zoom button.on{color:var(--gold2);border-color:var(--gold)}
.mm-dica{position:absolute;left:8px;bottom:8px;max-width:calc(100% - 70px);background:rgba(20,17,14,.9);border:1px solid var(--line2);border-radius:8px;padding:6px 10px;font-size:12.5px;color:var(--text);pointer-events:none}
.mm-dica:empty{display:none}
.mm .mm-side{display:flex;flex-direction:column;gap:10px;min-width:0}
.mm .mm-cats{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:8px}
.mm .mm-cats button{background:var(--panel2);border:1px solid var(--line2);border-radius:99px;padding:3px 10px;color:var(--muted);cursor:pointer;font:inherit;font-size:12px}
.mm .mm-cats button.on{color:var(--gold2);border-color:var(--gold)}
.mm .mm-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:6px}
.mm .mm-tile{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 3px 5px;background:#e9dcb9;border:2px solid transparent;border-radius:8px;cursor:pointer;color:#2a2016;font:inherit;font-size:10.5px;line-height:1.15;text-align:center}
.mm .mm-tile svg,.mm .mm-tile img{width:46px;height:46px;object-fit:contain}
.mm .mm-tile.on{border-color:#7a4b12;box-shadow:0 0 0 2px var(--gold2)}
.mm .mm-tile .x{position:absolute;top:1px;right:3px;font-size:13px;color:#7a2a1a;padding:0 3px}
.mm .mm-sw{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px}
.mm .mm-sw button{display:flex;align-items:center;gap:7px;padding:5px 7px;border-radius:8px;background:var(--panel2);border:2px solid transparent;color:var(--text);font:inherit;font-size:12px;cursor:pointer;text-align:left}
.mm .mm-sw button.on{border-color:var(--gold)}
.mm .mm-sw i{width:22px;height:22px;border-radius:5px;flex:none;border:1px solid rgba(0,0,0,.5)}
.mm .mm-sw svg{width:34px;height:14px;flex:none}
.mm .mm-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.mm .mm-card h3{font-family:var(--display);color:var(--gold2);font-size:17px;margin:0 0 4px}
.mm .mm-mini{width:100%;height:120px;background:#0d0b09;border-radius:6px;margin:6px 0 10px;display:block}
.mm .chip{display:inline-block;padding:1px 9px;border-radius:99px;border:1px solid var(--line2);font-size:11.5px;color:var(--muted)}
.mm .chip.ok{color:#9fd49a;border-color:#4d7a47}
.mm .grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
@media (max-width:860px){ .mm .mm-ed{grid-template-columns:1fr} .mm-board{height:62vh;min-height:330px} }
.ccel-mapa .mm-board{height:100%;min-height:0;border:0;border-radius:0}.mm.ccel .mm-nome{flex:1;min-width:0;width:auto;font-size:16px;padding:4px 2px}.mm.ccel .mm-status{min-width:0;font-size:12px}.mm.ccel.ed .mm-dica{display:none}.mm.ccel .mm-zoom button{width:44px;height:44px}.mm.ccel.fol .mm-zoom{display:none}
.mm.ccel .cel-info{gap:8px}.mm.ccel .cel-info>span:not(.cel-seta){overflow:hidden;text-overflow:ellipsis}.mm.ccel .cel-info i{width:20px;height:20px;border-radius:5px;flex:none;border:1px solid rgba(0,0,0,.5)}.mm.ccel .cel-info svg,.mm.ccel .cel-info img{width:28px;height:28px;flex:none;object-fit:contain}.mm.ccel .cel-info[disabled]{cursor:default}
.mm.ccel .mm-sw{grid-template-columns:repeat(auto-fill,minmax(104px,1fr))}.mm.ccel .mm-sw button{min-height:42px}.mm.ccel .mm-cats button{min-height:36px;font-size:13px}.mm.ccel .mm-tile{font-size:11.5px}.mm.ccel .mm-tile .x{padding:4px 8px;top:-2px;right:-2px;font-size:16px}.mm.ccel label.ck{min-height:40px}.mm.ccel input[type=range]{min-height:36px}.mm.ccel .vg-jog{padding:7px 10px;font-size:13px}
.mm .mm-dob>summary{cursor:pointer;color:var(--gold);font-weight:600;min-height:28px}.mm .mm-dob[open]>summary{margin-bottom:10px}`;
  document.head.appendChild(c);
})();

/* ================= estado ================= */
const S = {db:null, assets:null, assetsPedido:false, lista:{}, pubs:{}, bib:[], carregou:false, aviso:'', subMestre:false,
  tela:'lista', id:null, m:null, ed:null, ro:false, jid:null,
  ferr:'sel', cat:'povoados', peca:'cidade', terr:'p', pincel:1, balde:false, nvRev:true, linT:'rio', txtE:'cidade',
  sel:null, lin:null, undo:[], redo:[], sujo:false, salvando:false, erro:'',
  novo:{nome:'', tam:'m', base:'p'}, apagar:null, grade:true, imgBusy:false, vb:null, fol:'', folAbre:false}; /* fol: folha aberta no celular ('' | 'ferr' | 'opcoes') */
const cel = () => { const C = M.celular && M.celular(); return C && C.peq && C.peq() ? C : null; }; /* tela de celular (mesa-celular.js) */
let B = null;              /* o tabuleiro (div com o svg): fica vivo entre as renderizações da página */
let tSalvar = null;
/* viagem e calendário: módulo no arquivo mesa-viagem.js */
const VIA = window.MESA_VIAGEM ? window.MESA_VIAGEM({S, M, h, geo, hexEm, centro, prender, doPincel, curva, HH, PECAS, render, marcar:() => marcar(), desenhar:(...q) => desenhar(...q), gravarDemo:() => gravarDemo()}) : null;

/* ---------- banco ---------- */
function paraDoc(m){
  return {nome:m.nome || 'Mapa', tam:m.tam || 'm', C:m.C, L:m.L, ter:m.ter, rev:m.rev || '', nevoa:!!m.nevoa, pub:!!m.pub, at:m.at || Date.now(), autor:m.autor || '', ...(m.fundo ? {fundo:{...m.fundo}} : {}),
    pecas:arr(m.pecas).map(p => { const o = {id:p.id, t:p.t, x:p.x, y:p.y, s:p.s || 1, n:p.n || '', oc:!!p.oc, no:p.no || ''}; if (p.src) o.src = p.src; return o; }),
    linhas:arr(m.linhas).map(l => ({id:l.id, t:l.t, w:l.w || 1, oc:!!l.oc, pts:arr(l.p).flat()})),
    textos:arr(m.textos).map(t => ({id:t.id, x:t.x, y:t.y, tx:t.tx || '', e:t.e || 'cidade', s:t.s || 1, oc:!!t.oc})), ...(VIA && m.viag ? {viag:VIA.paraDoc(m)} : {})};
}
function lerFundo(f){ return f && f.src && +f.w > 0 && +f.h > 0 ? {src:String(f.src), x:+f.x || 0, y:+f.y || 0, w:+f.w, h:+f.h} : null; }
function deDoc(id, v){
  const C = +v.C || 56, L = +v.L || 38, n = C * L;
  let ter = String(v.ter || ''); if (ter.length !== n) ter = (ter + 'p'.repeat(n)).slice(0, n);
  let rev = String(v.rev || ''); if (rev.length !== n) rev = (rev + '0'.repeat(n)).slice(0, n);
  return {id, nome:v.nome || 'Mapa', tam:v.tam || 'm', C, L, ter, rev, nevoa:!!v.nevoa, pub:!!v.pub, at:v.at || 0, autor:v.autor || '', fundo:lerFundo(v.fundo),
    pecas:arr(v.pecas).filter(p => p && p.id).map(p => ({...p, s:+p.s || 1})),
    linhas:arr(v.linhas).filter(l => l && l.id).map(l => { const q = arr(l.pts), p = []; for (let i = 0; i + 1 < q.length; i += 2) p.push([+q[i], +q[i + 1]]); return {id:l.id, t:l.t, w:+l.w || 1, oc:!!l.oc, p}; }),
    textos:arr(v.textos).filter(t => t && t.id).map(t => ({...t, s:+t.s || 1})), viag:VIA ? VIA.deDoc(v.viag) : null};
}
/* cópia dos jogadores: sem peças/textos/linhas escondidos, sem notas, e com o terreno debaixo da névoa apagado */
function copiaJog(m){
  const d = paraDoc(m), vis = (x, y) => { if (!m.nevoa) return true; const i = hexEm(m, x, y); return i >= 0 && m.rev[i] === '1'; };
  d.pecas = d.pecas.filter(p => !p.oc && vis(p.x, p.y)).map(p => { const o = {...p}; delete o.no; delete o.oc; return o; });
  d.linhas = d.linhas.filter(l => !l.oc);
  d.textos = d.textos.filter(t => !t.oc && vis(t.x, t.y));
  if (m.nevoa){ let t = ''; for (let i = 0; i < m.ter.length; i++) t += m.rev[i] === '1' ? m.ter[i] : '?'; d.ter = t; } else d.rev = '';
  delete d.pub; delete d.autor; delete d.viag; { const v = VIA && VIA.copiaJog(m); if (v) d.viag = v; } /* viagem: só onde o grupo está e o que já andou */
  return d;
}
function lerDemo(){ try { return JSON.parse(localStorage.getItem(DEMO) || '{}') || {}; } catch { return {}; } }
function gravarDemo(){
  try { const o = {mapas:{}, bib:S.bib, cal:VIA ? VIA.cal() : null}; Object.values(S.lista).forEach(m => { o.mapas[m.id] = paraDoc(m); }); localStorage.setItem(DEMO, JSON.stringify(o)); }
  catch { S.erro = 'O navegador não tem mais espaço para guardar o mapa de demonstração.'; }
}
function marcar(){
  if (!S.m || S.ro) return;
  S.ed = S.m; S.sujo = true; S.m.at = Date.now(); S.lista[S.m.id] = S.m;
  clearTimeout(tSalvar); tSalvar = setTimeout(salvar, 1200); mostrarStatus();
}
async function salvar(){
  clearTimeout(tSalvar);
  const m = S.ed; if (!m || !S.sujo) return;
  S.sujo = false; S.salvando = true; mostrarStatus();
  try {
    if (S.db){
      await S.db.collection('mundos').doc(m.id).set(paraDoc(m));
      if (m.pub) await S.db.collection('mundosPub').doc(m.id).set(copiaJog(m));
    } else gravarDemo();
    S.erro = '';
  } catch (err){ S.sujo = true; S.erro = 'Não consegui salvar (' + ((err && err.code) || 'erro') + '). Tento de novo na próxima mudança.'; }
  S.salvando = false; mostrarStatus();
}
/* ---------- imagem de fundo ---------- */
/* posição da imagem: inteira dentro do mapa, cobrindo o mapa todo ou esticada até as bordas (r = largura / altura da imagem) */
function fundoPos(m, r, modo){
  const d = dims(m); if (modo === 'esticar') return {x:0, y:0, w:n1(d.w), h:n1(d.h)};
  const w = (modo === 'cobrir') === (r > d.w / d.h) ? d.h * r : d.w, h2 = w / r;
  return {x:n1((d.w - w) / 2), y:n1((d.h - h2) / 2), w:n1(w), h:n1(h2)};
}
/* apaga do servidor o arquivo que saiu do mapa, só se nada mais no QG usa (e só depois que o mapa sem ele foi gravado) */
async function fundoApagarArq(src){
  const id = (/^\/_blob\/(.+)$/.exec(src || '') || [])[1]; if (!id || !S.assets) return;
  const o = M.usosMas ? M.usosMas() : {pronto:false}; if (!o.pronto || (o.txt + usos().txt).includes(id)) return; /* na dúvida fica: a limpeza de arquivos sem uso acha depois */
  try { await S.assets.delete(id); } catch (e){ falhou('apagar imagem de fundo do mapa', e); }
}
async function gravarMapa(m){
  if (S.m === m || S.ed === m){ S.ed = m; S.sujo = true; m.at = Date.now(); await salvar(); return !S.sujo; }
  m.at = Date.now();
  try { if (S.db){ await S.db.collection('mundos').doc(m.id).set(paraDoc(m)); if (m.pub) await S.db.collection('mundosPub').doc(m.id).set(copiaJog(m)); } else gravarDemo(); return true; }
  catch (e){ falhou('gravar mapa do mundo', e); return false; }
}
async function fundoEnviar(file){
  const m = S.m; if (!m || S.ro || S.fundoBusy) return;
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)){ M.toast('Formato não aceito. Use PNG, JPG ou WebP.'); return; }
  S.fundoBusy = true; render();
  try {
    const blob = await reduzir(file, S.db ? 2600 : 1200, .85), bmp = await createImageBitmap(blob), r = bmp.width / bmp.height; if (bmp.close) bmp.close();
    let src;
    if (S.db){ if (!S.assets) throw new Error('sem permissão'); src = '/_blob/' + (await S.assets.upload(blob, {type:blob.type})).id; }
    else src = await lerDataUrl(blob);
    if (S.lista[m.id] !== m){ await fundoApagarArq(src); throw new Error('o mapa foi fechado ou apagado'); }
    const velho = m.fundo; m.fundo = {src, ...fundoPos(m, r, 'inteira')};
    if (S.m === m) desenhar();
    const gravou = await gravarMapa(m); if (gravou && velho && velho.src !== src) await fundoApagarArq(velho.src);
    M.toast(gravou ? 'Imagem de fundo no mapa. Arraste no mapa para ajustar a posição.' : 'A imagem está no mapa, mas ainda não consegui salvar.');
  } catch (err){ M.toast('Não consegui usar essa imagem (' + ((err && (err.code || err.message)) || 'erro') + ').'); }
  S.fundoBusy = false; render();
}
async function fundoTirar(){
  const m = S.m; if (!m || S.ro || !m.fundo) return; const src = m.fundo.src;
  m.fundo = null; S.fundoTirar = false; desenhar(); render();
  if (await gravarMapa(m)){ await fundoApagarArq(src); M.toast('Imagem de fundo tirada. O terreno pintado voltou a aparecer.'); }
}
function fundoLarg(w){ const f = S.m.fundo, d = dims(S.m), r = f.w / f.h, cx = f.x + f.w / 2, cy = f.y + f.h / 2; w = Math.max(d.w * .1, Math.min(d.w * 4, w)); f.w = n1(w); f.h = n1(w / r); f.x = n1(cx - f.w / 2); f.y = n1(cy - f.h / 2); }
/* a imagem no tabuleiro: muda os atributos no lugar (sem piscar ao arrastar) */
function pintarFundo(){
  const el = B && B.querySelector('#mm-fun'); if (!el) return; const f = S.m && S.m.fundo; let im = el.querySelector('image');
  if (!f){ el.innerHTML = ''; return; }
  if (!im || im.getAttribute('href') !== f.src){ el.innerHTML = `<image href="${h(f.src)}" preserveAspectRatio="none"/>`; im = el.querySelector('image'); }
  ['x', 'y', 'w', 'h'].forEach(k => im.setAttribute({w:'width', h:'height'}[k] || k, n1(f[k])));
  el.setAttribute('opacity', !S.ro && S.ferr === 'pincel' ? '.4' : '1');
}
async function publicar(m, v){
  m.pub = !!v; S.lista[m.id] = m;
  try {
    if (S.db){
      await S.db.collection('mundos').doc(m.id).set(paraDoc(m));
      if (v) await S.db.collection('mundosPub').doc(m.id).set(copiaJog(m)); else await S.db.collection('mundosPub').doc(m.id).delete();
    } else gravarDemo();
    M.toast(v ? 'Os jogadores já veem este mapa (aba Mundo).' : 'O mapa saiu da tela dos jogadores.');
  } catch (err){ M.toast('Não consegui mudar a visibilidade (' + ((err && err.code) || 'erro') + ').'); }
}
async function apagarMapa(id){
  const m = S.lista[id]; if (!m) return;
  delete S.lista[id];
  if (S.id === id) fechar();
  try {
    if (S.db){ await S.db.collection('mundos').doc(id).delete(); if (m.pub) await S.db.collection('mundosPub').doc(id).delete(); }
    else gravarDemo();
    if (m.fundo) await fundoApagarArq(m.fundo.src);
    M.toast('Mapa apagado.');
  } catch (err){ M.toast('Não consegui apagar (' + ((err && err.code) || 'erro') + ').'); }
}
async function salvarBib(){
  if (S.db) await S.db.collection('mundos').doc('bib').set({tipo:'bib', lista:S.bib});
  else gravarDemo();
}

/* ---------- desfazer ---------- */
const foto = m => JSON.stringify({ter:m.ter, rev:m.rev, pecas:m.pecas, linhas:m.linhas, textos:m.textos, fundo:m.fundo || null});
function undoPush(){ if (!S.m) return; S.undo.push(foto(S.m)); if (S.undo.length > 40) S.undo.shift(); S.redo = []; }
function voltarFoto(de, para){
  if (!S.m || !de.length) return;
  para.push(foto(S.m)); const fu = S.m.fundo || null, o = JSON.parse(de.pop());
  if (!(fu && o.fundo && fu.src === o.fundo.src)) o.fundo = fu; /* só a posição volta: o arquivo de uma imagem tirada já foi apagado */
  Object.assign(S.m, o);
  if (S.sel && !selObj()) S.sel = null;
  desenhar(); marcar(); render();
}

/* ---------- objetos ---------- */
function selObj(){
  if (!S.sel || !S.m) return null;
  const L = S.sel.k === 'p' ? S.m.pecas : S.sel.k === 'l' ? S.m.linhas : S.m.textos;
  return L.find(o => o.id === S.sel.id) || null;
}
function apagarSel(){
  const o = selObj(); if (!o) return;
  undoPush();
  const k = S.sel.k === 'p' ? 'pecas' : S.sel.k === 'l' ? 'linhas' : 'textos';
  S.m[k] = S.m[k].filter(x => x !== o); S.sel = null;
  desenhar(); marcar(); render();
}
function srcDe(k){ const b = S.bib.find(x => 'img:' + x.id === k); return b ? b.src : ''; }

/* ================= desenho ================= */
function curva(p){
  if (!p.length) return '';
  let d = g`M${p[0][0]} ${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++){
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += g`C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c[0]} ${c[1]}`;
  }
  return d;
}
function svgTerreno(m){
  const G = geo(m), por = {};
  for (let i = 0; i < m.ter.length; i++){ const t = m.ter[i]; if (t === '?') continue; (por[t] ||= []).push(G.hp[i]); }
  let s = '';
  for (const t in por){ const T = TERR[t] || TERR.x, d = por[t].join(''); s += `<path d="${d}" fill="${T.cor}"/>`; if (PAT[t]) s += `<path d="${d}" fill="url(#mm-p-${t})"/>`; }
  let costa = '', div = '';
  for (const e of G.ar){
    if (e.b < 0) continue;
    const a = m.ter[e.a], b = m.ter[e.b]; if (a === b || a === '?' || b === '?') continue;
    if (!!(TERR[a] || {}).ag !== !!(TERR[b] || {}).ag) costa += e.d; else div += e.d;
  }
  if (div) s += `<path d="${div}" fill="none" stroke="rgba(40,28,14,.28)" stroke-width="1"/>`;
  if (costa) s += `<path d="${costa}" fill="none" stroke="#efe3bf" stroke-width="6" stroke-linecap="round" opacity=".45"/><path d="${costa}" fill="none" stroke="#233a4f" stroke-width="2.2" stroke-linecap="round"/>`;
  return s;
}
function svgLinha(l){
  const T = LIN[l.t] || LIN.rio, d = curva(l.p), w = T.w * (l.w || 1); let s = '';
  if (T.borda) s += g`<path d="${d}" fill="none" stroke="${T.borda}" stroke-width="${w + 2.6}" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += g`<path d="${d}" fill="none" stroke="${T.cor}" stroke-width="${w}" ${T.dash ? `stroke-dasharray="${T.dash}"` : ''} stroke-linecap="${T.cap || 'round'}" stroke-linejoin="round"/>`;
  if (T.dash2) s += g`<path d="${d}" fill="none" stroke="${T.borda}" stroke-width="${w * .45}" stroke-dasharray="${T.dash2}"/>`;
  return `<g class="mm-obj${l.oc ? ' oc' : ''}" data-lid="${h(l.id)}">${s}<path d="${d}" fill="none" stroke="transparent" stroke-width="${n1(Math.max(16, w + 10))}"/></g>`;
}
function svgPeca(p){
  const k = 56 * (p.s || 1) / 64;
  const ic = p.t === 'img' ? `<image href="${h(p.src || '')}" x="-32" y="-32" width="64" height="64" preserveAspectRatio="xMidYMid meet"/>`
    : PECAS[p.t] ? `<use href="#mm-i-${p.t}" x="-32" y="-32" width="64" height="64"/>` : '';
  const rot = p.n ? g`<text class="mm-rot" x="${p.x}" y="${p.y + 27 * k + 12}" text-anchor="middle" font-size="${13 * Math.max(.85, Math.min(1.7, p.s || 1))}">${h(p.n)}</text>` : '';
  return g`<g class="mm-obj${p.oc ? ' oc' : ''}" data-pid="${h(p.id)}"><g transform="translate(${p.x} ${p.y}) scale(${k})"><rect x="-30" y="-30" width="60" height="60" fill="transparent"/>${ic}</g>${rot}</g>`;
}
function svgTexto(t){
  const E = TXE[t.e] || TXE.cidade, fs = E.fs * (t.s || 1), tx = E.up ? String(t.tx || '').toUpperCase() : String(t.tx || '');
  return g`<text class="mm-obj${t.oc ? ' oc' : ''}" data-tid="${h(t.id)}" x="${t.x}" y="${t.y}" text-anchor="middle" dominant-baseline="middle" font-family="${E.ff}" font-size="${fs}" font-weight="${E.fw || 400}" ${E.it ? 'font-style="italic"' : ''} letter-spacing="${(E.ls || 0) * (t.s || 1)}" fill="${E.cor}" stroke="${E.halo}" stroke-width="${Math.max(3, fs * .16)}" paint-order="stroke" stroke-linejoin="round">${h(tx)}</text>`;
}
/* com imagem de fundo, a névoa é o mapa inteiro com furos nos hexágonos revelados: nada da imagem aparece nas beiradas, entre os hexágonos */
function nevoaCheia(m){ const d = dims(m), G = geo(m); let s = `M-8 -8H${n1(d.w + 8)}V${n1(d.h + 8)}H-8Z`; for (let i = 0; i < m.rev.length; i++) if (m.rev[i] === '1') s += G.hp[i]; return s; }
function svgNevoa(m){
  if (!m.nevoa) return '';
  const G = geo(m); let d = '';
  if (m.fundo) return S.ro ? `<path d="${nevoaCheia(m)}" fill-rule="evenodd" fill="#17130f"/><path d="${nevoaCheia(m)}" fill-rule="evenodd" fill="url(#mm-p-nv)"/>` : `<path d="${nevoaCheia(m)}" fill-rule="evenodd" fill="rgba(16,12,26,.52)"/>`;
  for (let i = 0; i < m.rev.length; i++) if (m.rev[i] !== '1') d += G.hp[i];
  if (!d) return '';
  return S.ro ? `<path d="${d}" fill="#17130f" stroke="#17130f" stroke-width="1.5"/><path d="${d}" fill="url(#mm-p-nv)"/>`
    : `<path d="${d}" fill="rgba(16,12,26,.52)"/><path d="${d}" fill="url(#mm-p-nv)" opacity=".5"/>`;
}
function escala(){ const svg = B && B.querySelector('svg'); const c = svg && svg.getScreenCTM(); return c && c.a ? c.a : 1; }
function svgUi(){
  const m = S.m; let s = ''; const k = 1 / escala();
  const o = selObj();
  if (o && S.sel.k === 'p'){ const r = 30 * (o.s || 1); s += g`<rect x="${o.x - r}" y="${o.y - r}" width="${2 * r}" height="${2 * r}" rx="6" fill="none" stroke="#f0cd7a" stroke-width="${2 * k}" stroke-dasharray="${6 * k} ${4 * k}"/>`; }
  if (o && S.sel.k === 't'){
    const el = B && B.querySelector(`[data-tid="${CSS.escape(o.id)}"]`);
    let bb = null; try { bb = el && el.getBBox(); } catch {}
    if (bb) s += g`<rect x="${bb.x - 6}" y="${bb.y - 4}" width="${bb.width + 12}" height="${bb.height + 8}" rx="5" fill="none" stroke="#f0cd7a" stroke-width="${2 * k}" stroke-dasharray="${6 * k} ${4 * k}"/>`;
  }
  if (o && S.sel.k === 'l'){
    s += g`<path d="${curva(o.p)}" fill="none" stroke="#f0cd7a" stroke-width="${2 * k}" stroke-dasharray="${6 * k} ${4 * k}"/>`;
    o.p.forEach((q, i) => { s += g`<circle data-vid="${i}" cx="${q[0]}" cy="${q[1]}" r="${8 * k}" fill="#f0cd7a" stroke="#2a2016" stroke-width="${1.5 * k}" style="cursor:move"/>`; });
  }
  if (S.lin && m){
    const p = S.hover ? [...S.lin.p, S.hover] : S.lin.p;
    s += svgLinha({id:'_', t:S.lin.t, w:1, p}).replace('class="mm-obj', 'style="pointer-events:none" class="');
    S.lin.p.forEach(q => { s += g`<circle cx="${q[0]}" cy="${q[1]}" r="${5 * k}" fill="#fff" stroke="#2a2016" stroke-width="${1.4 * k}" style="pointer-events:none"/>`; });
  }
  return s;
}
function camada(id, html){ const el = B && B.querySelector('#' + id); if (el) el.innerHTML = html; }
function desenhar(...q){
  if (!B || !S.m) return;
  const m = S.m, todas = !q.length, tem = k => todas || q.includes(k);
  if (tem('ter')){ camada('mm-ter', svgTerreno(m)); camada('mm-tmp', ''); }
  if (tem('fun') || tem('ter')) pintarFundo();
  if (tem('grade')) camada('mm-grade', S.grade ? `<path d="${geo(m).grade}" fill="none" stroke="rgba(30,20,10,.16)" stroke-width=".8"/>` : '');
  if (tem('lin')) camada('mm-lin', m.linhas.map(svgLinha).join(''));
  if (tem('pec')) camada('mm-pec', [...m.pecas].sort((a, b) => a.y - b.y).map(svgPeca).join(''));
  if (tem('txt')) camada('mm-txt', m.textos.map(svgTexto).join(''));
  if (tem('nev')) camada('mm-nev', svgNevoa(m));
  if (tem('via')) camada('mm-via', VIA ? VIA.svg(m) : '');
  if (tem('ter') || tem('nev') || tem('pec') || tem('ui') || tem('lin') || tem('txt')) camada('mm-ui', S.ro ? '' : svgUi());
}
function aplicarVb(){ const svg = B && B.querySelector('svg'); if (svg && S.vb) svg.setAttribute('viewBox', [S.vb.x, S.vb.y, S.vb.w, S.vb.h].map(n1).join(' ')); }
function ajustar(perto){
  const d = dims(S.m); S.vb = {x:-16, y:-16, w:d.w + 32, h:d.h + 32};
  if (perto && S.m.nevoa){
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < S.m.rev.length; i++) if (S.m.rev[i] === '1'){ const [x, y] = centro(S.m, i); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (x1 > x0){ const m = 3 * R; S.vb = {x:x0 - m, y:y0 - m, w:Math.max(400, x1 - x0 + 2 * m), h:Math.max(300, y1 - y0 + 2 * m)}; }
  }
  aplicarVb(); camada('mm-ui', S.ro ? '' : svgUi());
}
function zoom(f, px, py){
  const v = S.vb, d = dims(S.m); if (!v) return;
  const w = Math.max(160, Math.min(d.w * 2, v.w * f)), k = w / v.w;
  if (px == null){ px = v.x + v.w / 2; py = v.y + v.h / 2; }
  S.vb = {x:px - (px - v.x) * k, y:py - (py - v.y) * k, w, h:v.h * k}; aplicarVb(); camada('mm-ui', S.ro ? '' : svgUi());
}
/* celular: a vista tem a forma da tela. Abre com o mapa enchendo a altura; quando a folha abre ou fecha, a escala e o meio não mudam */
let tamB = null;
function naForma(k, cx, cy){ S.vb = {x:cx - tamB.w / k / 2, y:cy - tamB.h / k / 2, w:tamB.w / k, h:tamB.h / k}; aplicarVb(); camada('mm-ui', S.ro ? '' : svgUi()); }
function medirB(){ const r = B.getBoundingClientRect(); return r.width && r.height ? {w:r.width, h:r.height} : null; }
function encher(){ const d = dims(S.m); naForma(Math.max(tamB.w / (d.w + 32), tamB.h / (d.h + 32)), d.w / 2, d.h / 2); }
function vistaCel(novo){
  const t = medirB(), v = S.vb; if (!t || !v) return; const de = tamB; tamB = t;
  if (novo){ if (S.ro && S.m.nevoa) naForma(Math.min(t.w / v.w, t.h / v.h), v.x + v.w / 2, v.y + v.h / 2); else encher(); return; }
  let k = de ? Math.min(de.w / v.w, de.h / v.h) : Math.min(t.w / v.w, t.h / v.h), cx = v.x + v.w / 2, cy = v.y + v.h / 2;
  const o = !S.ro && S.fol && S.sel && S.sel.k !== 'l' && selObj(); /* a peça escolhida fica à vista em cima da folha */
  if (o){ const mx = Math.max(0, t.w / k / 2 - 40), my = Math.max(0, t.h / k / 2 - 40); cx = Math.max(o.x - mx, Math.min(o.x + mx, cx)); cy = Math.max(o.y - my, Math.min(o.y + my, cy)); }
  naForma(k, cx, cy);
}
window.addEventListener('resize', () => { if (B && B.isConnected && S.m && cel()) vistaCel(); });
function classeSvg(){ const svg = B && B.querySelector('svg'); if (svg) svg.setAttribute('class', 'mm-svg ' + (S.ro ? 'ro' : 'f-' + S.ferr)); }
function dica(t){ const el = B && B.querySelector('.mm-dica'); if (el) el.textContent = t || ''; }
const DICAS = {
  sel:'Arraste uma peça, texto ou ponto de linha para mover. Arraste o fundo para andar pelo mapa. Roda do mouse ou + e − para aproximar.',
  carimbo:'Toque no mapa para pôr a peça escolhida (pode pôr várias). Arrastar o fundo anda pelo mapa.',
  pincel:'Arraste para pintar o terreno. Para andar pelo mapa, use Mover ou dois dedos.',
  linha:'Toque ponto por ponto. Dê dois cliques, aperte Enter ou toque em Terminar para fechar a linha.',
  texto:'Toque no mapa onde o nome vai ficar.',
  nevoa:'Arraste para revelar ou esconder hexágonos dos jogadores.',
  fundo:'Arraste para mover a imagem de fundo. Para andar pelo mapa, use dois dedos ou o botão do meio do mouse.',
  viagem:'Toque na origem e no destino da viagem. Arraste o fundo para andar pelo mapa.'
};
function criarBoard(){
  B = document.createElement('div'); B.className = 'mm-board'; B.dataset.k = S.m.id + (S.ro ? ':ro' : ':ed');
  const d = dims(S.m);
  B.innerHTML = `<svg class="mm-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" viewBox="0 0 ${n1(d.w)} ${n1(d.h)}" role="img" aria-label="Mapa do mundo">
    <rect x="-4000" y="-4000" width="${n1(d.w + 8000)}" height="${n1(d.h + 8000)}" fill="#0d0b09"/>
    <rect x="-6" y="-6" width="${n1(d.w + 12)}" height="${n1(d.h + 12)}" fill="#3a2e22" rx="4"/>
    <clipPath id="mm-fclip"><rect width="${n1(d.w)}" height="${n1(d.h)}"/></clipPath>
    <g id="mm-ter"></g><g clip-path="url(#mm-fclip)" style="pointer-events:none"><g id="mm-fun"></g></g><g id="mm-tmp"></g><g id="mm-grade" style="pointer-events:none"></g><g id="mm-lin"></g><g id="mm-pec"></g><g id="mm-txt"></g>
    <g id="mm-nev" style="pointer-events:none"></g><g id="mm-via" style="pointer-events:none"></g><g id="mm-ui"></g></svg>
    <div class="mm-zoom"><button data-mm="zoom" data-v="in" title="Aproximar" aria-label="Aproximar">+</button><button data-mm="zoom" data-v="out" title="Afastar" aria-label="Afastar">−</button><button data-mm="zoom" data-v="fit" title="Mapa inteiro" aria-label="Mapa inteiro">⤢</button>${S.ro ? '' : `<button data-mm="grade" class="${S.grade ? 'on' : ''}" title="Mostrar ou esconder os hexágonos" aria-label="Hexágonos">⬡</button>`}</div>
    <div class="mm-dica"></div>`;
  const svg = B.querySelector('svg');
  svg.addEventListener('pointerdown', onDown);
  svg.addEventListener('pointermove', onMove);
  svg.addEventListener('pointerup', onUp);
  svg.addEventListener('pointercancel', onUp);
  svg.addEventListener('wheel', e => { e.preventDefault(); const p = ponto(e); zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, p.x, p.y); }, {passive:false});
  svg.addEventListener('dblclick', e => { if (S.ferr === 'linha' && S.lin){ e.preventDefault(); fimLinha(); } });
  svg.addEventListener('pointerleave', () => { if (S.hover){ S.hover = null; camada('mm-ui', svgUi()); } });
  S.vb = null;
}
function depois(){
  const slot = document.getElementById('mm-slot'); if (!slot || !S.m) return;
  const k = S.m.id + (S.ro ? ':ro' : ':ed');
  const novo = !B || B.dataset.k !== k;
  if (novo) criarBoard();
  slot.replaceWith(B);
  classeSvg();
  if (novo){ desenhar(); ajustar(S.ro); if (cel()) vistaCel(true); } else if (cel()) vistaCel(); else { aplicarVb(); camada('mm-ui', S.ro ? '' : svgUi()); }
  dica(S.ro ? 'Toque numa peça para ver o nome. Arraste para andar pelo mapa.' : DICAS[S.ferr]);
}

/* ================= gestos no tabuleiro ================= */
let P = null;
const toques = new Map();
function ponto(e){ const svg = B.querySelector('svg'), c = svg.getScreenCTM(); return {x:(e.clientX - c.e) / c.a, y:(e.clientY - c.f) / c.d}; }
function onDown(e){
  const svg = e.currentTarget;
  try { svg.setPointerCapture(e.pointerId); } catch {}
  toques.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if (toques.size === 2){
    if (P && P.tipo === 'pinta') fimPintura(P);
    if (P && (P.tipo === 'mover' || P.tipo === 'vert' || P.tipo === 'fundo') && P.moveu) marcar(); else if (P && P.tipo === 'fundo') S.undo.pop();
    const [a, b] = [...toques.values()];
    P = {tipo:'pinca', d0:Math.hypot(a.x - b.x, a.y - b.y), vb0:{...S.vb}, k:escala(), c0:{x:(a.x + b.x) / 2, y:(a.y + b.y) / 2}};
    return;
  }
  if (toques.size > 2) return;
  const w = ponto(e), base = {x0:e.clientX, y0:e.clientY, w0:w, moveu:false, vb0:{...S.vb}, k:escala()};
  if (e.button === 1 || e.button === 2){ P = {...base, tipo:'pan'}; return; }
  if (S.ro){ P = {...base, tipo:'pan', toque:e.target.closest('[data-pid]')}; return; }
  const alvo = e.target;
  if (S.ferr === 'sel'){
    const v = alvo.closest('[data-vid]'), pe = alvo.closest('[data-pid]'), tx = alvo.closest('[data-tid]'), li = alvo.closest('[data-lid]');
    if (v && S.sel && S.sel.k === 'l'){ const o = selObj(); undoPush(); P = {...base, tipo:'vert', o, i:+v.dataset.vid, ox:o.p[+v.dataset.vid][0], oy:o.p[+v.dataset.vid][1]}; return; }
    const pegar = (k, id) => { S.sel = {k, id}; const o = selObj(); undoPush(); P = {...base, tipo:'mover', o, ox:o.x, oy:o.y}; camada('mm-ui', svgUi()); };
    if (pe){ pegar('p', pe.dataset.pid); return; }
    if (tx){ pegar('t', tx.dataset.tid); return; }
    if (li){ S.sel = {k:'l', id:li.dataset.lid}; P = {...base, tipo:'nada'}; camada('mm-ui', svgUi()); return; }
    P = {...base, tipo:'pan', desel:true}; return;
  }
  if ((S.ferr === 'pincel' && !S.balde) || S.ferr === 'nevoa'){
    undoPush(); P = {...base, tipo:'pinta', feitos:new Set(), mudou:false}; pintar(P, w); return;
  }
  if (S.ferr === 'fundo' && S.m.fundo){ undoPush(); P = {...base, tipo:'fundo', ox:S.m.fundo.x, oy:S.m.fundo.y}; return; }
  P = {...base, tipo:'toque'};
}
function onMove(e){
  if (toques.has(e.pointerId)) toques.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if (!P){
    if (S.lin && !S.ro){ const w = ponto(e); S.hover = [n1(w.x), n1(w.y)]; camada('mm-ui', svgUi()); }
    return;
  }
  if (P.tipo === 'pinca'){
    if (toques.size < 2) return;
    const [a, b] = [...toques.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, c = {x:(a.x + b.x) / 2, y:(a.y + b.y) / 2};
    const f = P.d0 / d, v = P.vb0, dm = dims(S.m), w = Math.max(160, Math.min(dm.w * 2, v.w * f)), kk = w / v.w;
    const svg = B.querySelector('svg'), r = svg.getBoundingClientRect();
    const cx0 = v.x + (P.c0.x - r.left) / P.k, cy0 = v.y + (P.c0.y - r.top) / P.k;
    S.vb = {x:cx0 - (cx0 - v.x) * kk - (c.x - P.c0.x) / P.k * kk, y:cy0 - (cy0 - v.y) * kk - (c.y - P.c0.y) / P.k * kk, w, h:v.h * kk};
    aplicarVb(); return;
  }
  const dx = e.clientX - P.x0, dy = e.clientY - P.y0;
  if (!P.moveu && dx * dx + dy * dy > 36) P.moveu = true;
  if (P.tipo === 'pan' || (P.tipo === 'toque' && P.moveu) || (P.tipo === 'nada' && P.moveu)){
    if (!P.moveu) return;
    S.vb = {...S.vb, x:P.vb0.x - dx / P.k, y:P.vb0.y - dy / P.k}; aplicarVb(); return;
  }
  if (P.tipo === 'mover' && P.moveu){
    const w = ponto(e); [P.o.x, P.o.y] = prender(S.m, P.ox + w.x - P.w0.x, P.oy + w.y - P.w0.y);
    desenhar(S.sel.k === 'p' ? 'pec' : 'txt'); return;
  }
  if (P.tipo === 'vert' && P.moveu){
    const w = ponto(e); P.o.p[P.i] = prender(S.m, P.ox + w.x - P.w0.x, P.oy + w.y - P.w0.y); desenhar('lin'); return;
  }
  if (P.tipo === 'fundo'){
    const f = S.m.fundo, d = dims(S.m); if (!f || !P.moveu) return; /* sempre sobra um pedaço da imagem dentro do mapa */
    f.x = n1(Math.max(40 - f.w, Math.min(d.w - 40, P.ox + dx / P.k))); f.y = n1(Math.max(40 - f.h, Math.min(d.h - 40, P.oy + dy / P.k))); pintarFundo(); return;
  }
  if (P.tipo === 'pinta') pintar(P, ponto(e));
}
function onUp(e){
  toques.delete(e.pointerId);
  if (!P) return;
  if (P.tipo === 'pinca'){ if (!toques.size) P = null; return; }
  const p = P; P = null;
  if (p.tipo === 'toque' && !p.moveu){ tocar(p.w0); return; }
  if (p.tipo === 'pan' && !p.moveu){
    if (S.ro){ const pe = p.toque && S.m.pecas.find(x => x.id === p.toque.dataset.pid); dica(pe ? (pe.n || (PECAS[pe.t] ? PECAS[pe.t][0] : 'Peça')) : 'Toque numa peça para ver o nome. Arraste para andar pelo mapa.'); return; }
    if (p.desel && S.sel){ S.sel = null; camada('mm-ui', svgUi()); render(); }
    return;
  }
  if (p.tipo === 'nada'){ if (!p.moveu) abrirFol('ferr'); render(); return; }
  if (p.tipo === 'mover' || p.tipo === 'vert' || p.tipo === 'fundo'){
    if (p.moveu) marcar(); else { S.undo.pop(); if (p.tipo === 'mover') abrirFol('ferr'); }
    render(); return;
  }
  if (p.tipo === 'pinta') fimPintura(p);
}
function pintar(p, w){
  const m = S.m, i = hexEm(m, w.x, w.y); if (i < 0) return;
  const lista = doPincel(m, i, S.pincel), G = geo(m);
  if (S.ferr === 'nevoa'){
    const v = S.nvRev ? '1' : '0'; let rev = m.rev, mud = false;
    for (const j of lista){ if (p.feitos.has(j)) continue; p.feitos.add(j); if (rev[j] !== v){ rev = rev.slice(0, j) + v + rev.slice(j + 1); mud = true; } }
    if (mud){ m.rev = rev; p.mudou = true; if (!p.raf) p.raf = requestAnimationFrame(() => { p.raf = 0; camada('mm-nev', svgNevoa(m)); }); }
    return;
  }
  const t = S.terr, T = TERR[t]; let ter = m.ter, add = '';
  for (const j of lista){
    if (p.feitos.has(j)) continue; p.feitos.add(j);
    if (ter[j] === t) continue;
    ter = ter.slice(0, j) + t + ter.slice(j + 1);
    add += `<path d="${G.hp[j]}" fill="${T.cor}"/>` + (PAT[t] ? `<path d="${G.hp[j]}" fill="url(#mm-p-${t})"/>` : '');
  }
  if (add){ m.ter = ter; p.mudou = true; const el = B.querySelector('#mm-tmp'); if (el) el.insertAdjacentHTML('beforeend', add); }
}
function fimPintura(p){
  if (p.raf) cancelAnimationFrame(p.raf);
  if (!p.mudou){ S.undo.pop(); return; }
  desenhar('ter', 'nev'); marcar(); if (S.ferr === 'nevoa') render();
}
function balde(w){
  const m = S.m, i = hexEm(m, w.x, w.y); if (i < 0) return;
  const de = m.ter[i], para = S.terr; if (de === para) return;
  undoPush();
  const G = geo(m), t = m.ter.split(''), fila = [i]; t[i] = para;
  while (fila.length){ const a = fila.pop(); for (const b of G.viz[a]) if (t[b] === de){ t[b] = para; fila.push(b); } }
  m.ter = t.join(''); desenhar('ter'); marcar();
}
function tocar(w){
  const m = S.m; if (!m) return;
  if (S.ferr === 'carimbo'){
    const im = S.peca.startsWith('img:'), src = im ? srcDe(S.peca) : '';
    if (im && !src) return;
    undoPush();
    const [x, y] = prender(m, w.x, w.y), p = {id:novoId('p'), t:im ? 'img' : S.peca, x, y, s:TAM_PECA, n:'', oc:false};
    if (im) p.src = src;
    m.pecas.push(p); desenhar('pec'); marcar(); return;
  }
  if (S.ferr === 'pincel' && S.balde){ balde(w); return; }
  if (S.ferr === 'linha'){
    const q = prender(m, w.x, w.y);
    if (!S.lin){ S.lin = {t:S.linT, p:[q]}; camada('mm-ui', svgUi()); render(); return; }
    const u = S.lin.p[S.lin.p.length - 1];
    if (Math.hypot(u[0] - q[0], u[1] - q[1]) > 3) S.lin.p.push(q);
    camada('mm-ui', svgUi()); if (S.lin.p.length === 2) render(); return;
  }
  if (S.ferr === 'viagem'){ if (VIA) VIA.tocar(w); return; }
  if (S.ferr === 'texto'){
    undoPush();
    const [x, y] = prender(m, w.x, w.y), t = {id:novoId('t'), x, y, tx:'Novo nome', e:S.txtE, s:1, oc:false};
    m.textos.push(t); S.sel = {k:'t', id:t.id}; S.ferr = 'sel'; abrirFol('ferr'); desenhar('txt'); marcar(); render();
    setTimeout(() => { const el = document.getElementById('mm-tx'); if (el){ el.focus(); el.select(); } }, 0);
  }
}
function fimLinha(){
  if (!S.lin) return;
  const p = S.lin.p.filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 3);
  if (p.length >= 2){ undoPush(); const l = {id:novoId('l'), t:S.lin.t, w:1, oc:false, p}; S.m.linhas.push(l); marcar(); }
  S.lin = null; S.hover = null; desenhar('lin'); render();
}

/* ================= telas ================= */
function miniatura(m, jog){
  const f = m.fundo, fun = f ? `<image href="${h(f.src)}" x="${n1(f.x)}" y="${n1(f.y)}" width="${n1(f.w)}" height="${n1(f.h)}" preserveAspectRatio="none"/>${jog && m.nevoa ? `<path d="${nevoaCheia(m)}" fill-rule="evenodd" fill="#17130f"/>` : ''}` : '';
  const d = dims(m), G = geo(m), por = {};
  for (let i = 0; i < m.ter.length; i++){ const t = m.ter[i]; if (t === '?') continue; (por[t] ||= []).push(G.hp[i]); }
  const ter = Object.entries(por).map(([t, L]) => `<path d="${L.join('')}" fill="${(TERR[t] || TERR.x).cor}"/>`).join('');
  return `<svg class="mm-mini" viewBox="0 0 ${n1(d.w)} ${n1(d.h)}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${ter}${fun}</svg>`;
}
/* celular: folha com as opções da ferramenta (ou do que está escolhido) ou do mapa */
function abrirFol(k){ S.folAbre = !S.fol && !!k; S.fol = k; }
function viewLista(){
  const L = Object.values(S.lista).sort((a, b) => (b.at || 0) - (a.at || 0)), nv = S.novo;
  const cards = L.map(m => `<div class="panel mm-card"><h3>${h(m.nome)}</h3>
    <div class="row small muted">${h((TAM[m.tam] || TAM.m).nome)} · ${m.pecas.length} peça${m.pecas.length === 1 ? '' : 's'} ${m.pub ? '<span class="chip ok">Jogadores veem</span>' : '<span class="chip">Só o mestre</span>'}${m.nevoa ? ' <span class="chip">Névoa</span>' : ''}</div>
    ${miniatura(m)}
    <div class="row"><button class="btn pri sm" data-mm="abrir" data-v="${h(m.id)}">Abrir</button>
    ${S.apagar === m.id ? `<button class="btn sm perigo" data-mm="apagar" data-v="${h(m.id)}">Apagar de vez</button><button class="btn sm" data-mm="apagar-nao">Cancelar</button>` : `<button class="btn sm" data-mm="apagar" data-v="${h(m.id)}">Apagar</button>`}</div></div>`).join('');
  return `<div class="mm">
    ${S.aviso ? `<div class="notice">${h(S.aviso)}</div>` : ''}
    ${cel() && L.length ? `<div class="mm-cards">${cards}</div>${VIA ? VIA.calHtml() : ''}<details class="panel mm-dob"><summary>＋ Novo mapa do mundo</summary>` : '<div class="panel"><h3>Novo mapa do mundo</h3>'}
      <p class="small muted" style="margin:0 0 10px">Monte o mapa como um tabuleiro: pinte o terreno, ponha cidades, castelos e montanhas, desenhe rios e estradas e escreva os nomes. Depois, se quiser, mostre aos jogadores, com névoa nas partes que eles ainda não conhecem.</p>
      <div class="row" style="align-items:end">
        <label class="f" style="flex:2 1 200px">Nome<input data-mmf="novo-nome" value="${h(nv.nome)}" placeholder="Ex.: Reinos do Norte" maxlength="60"></label>
        <label class="f" style="flex:1 1 130px">Tamanho<select data-mmf="novo-tam">${Object.entries(TAM).map(([k, t]) => `<option value="${k}" ${nv.tam === k ? 'selected' : ''}>${t.nome} (${t.c}×${t.l})</option>`).join('')}</select></label>
        <label class="f" style="flex:1 1 130px">Começar com<select data-mmf="novo-base">${[['p', 'Planície'], ['m', 'Mar'], ['x', 'Pergaminho em branco'], ['i', 'Uma imagem minha']].map(([k, n]) => `<option value="${k}" ${nv.base === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <button class="btn pri" data-mm="novo">Criar mapa</button>
      </div>${cel() && L.length ? '</details>' : '</div>'}
    ${cel() && L.length ? '' : (VIA ? VIA.calHtml() : '') + `
    ${L.length ? `<div class="mm-cards">${cards}</div>` : `<div class="empty">Nenhum mapa ainda.</div>`}`}
  </div>`;
}
function ferrBtn(k, nome){ return `<button class="${S.ferr === k ? 'on' : ''}" data-mm="ferr" data-v="${k}" aria-pressed="${S.ferr === k}">${nome}</button>`; }
function painelFundo(){
  const m = S.m, f = m.fundo, d = dims(m), pode = (!S.db || S.assets) && !S.fundoBusy;
  const env = `<label class="btn sm ${f ? '' : 'pri'}" style="${pode ? '' : 'opacity:.5'}">${S.fundoBusy ? 'Enviando…' : f ? 'Trocar imagem' : 'Escolher imagem'}<input type="file" hidden accept="image/png,image/webp,image/jpeg,image/gif" data-mm-fundo ${pode ? '' : 'disabled'}></label>`;
  const sem = S.db && !S.assets ? '<p class="small muted" style="margin:8px 0 0">Enviar imagens não está liberado nesta visualização.</p>' : '';
  if (!f) return `<div class="panel"><h3>Imagem de fundo</h3><p class="small muted" style="margin:0 0 10px">Use um mapa pronto como fundo e ponha peças, nomes, estradas e névoa por cima. Também dá para colar (Ctrl+V).</p>${env}${sem}</div>`;
  return `<div class="panel"><h3>Imagem de fundo</h3><div style="display:flex;flex-direction:column;gap:10px">
    <div class="row"><button class="btn sm" data-mm="fundo-pos" data-v="inteira">Caber inteira</button><button class="btn sm" data-mm="fundo-pos" data-v="cobrir">Cobrir o mapa</button><button class="btn sm" data-mm="fundo-pos" data-v="esticar" title="Vai até as bordas, mas pode deformar a imagem">Esticar</button></div>
    <label class="f">Tamanho<input type="range" min="10" max="400" step="1" data-mmf="fundo-w" value="${Math.round(f.w / d.w * 100)}"></label>
    <p class="small muted" style="margin:0">Arraste no mapa para mudar a posição. O terreno pintado fica escondido debaixo da imagem, mas ainda conta para a 🧭 Viagem: na ferramenta Terreno a imagem fica meio transparente para você pintar por baixo.</p>
    <div class="row">${env}${S.fundoTirar ? '<button class="btn sm perigo" data-mm="fundo-tirar-ok">Tirar e apagar o arquivo</button><button class="btn sm" data-mm="fundo-tirar-nao">Cancelar</button>' : `<button class="btn sm perigo" data-mm="fundo-tirar" ${S.fundoBusy ? 'disabled' : ''}>Tirar imagem</button>`}</div></div>${sem}</div>`;
}
function painel(){
  const m = S.m;
  if (S.ferr === 'carimbo'){
    const cat = CATS.find(c => c[0] === S.cat) || CATS[0];
    let tiles;
    if (cat[0] === 'suas'){
      tiles = S.bib.map(b => `<button class="mm-tile ${S.peca === 'img:' + b.id ? 'on' : ''}" data-mm="peca" data-v="img:${h(b.id)}" title="${h(b.nome)}"><img src="${h(b.src)}" alt=""><span>${h(b.nome)}</span><span class="x" data-mm="bib-del" data-v="${h(b.id)}" title="Tirar da lista" aria-label="Tirar ${h(b.nome)} da lista">×</span></button>`).join('');
      const pode = !S.db || S.assets;
      tiles = `<div class="mm-tiles">${tiles}</div>
        <label class="btn sm" style="margin-top:10px;${pode ? '' : 'opacity:.5'}">${S.imgBusy ? 'Enviando…' : 'Enviar imagem'}<input type="file" hidden accept="image/png,image/webp,image/jpeg,image/gif" data-mm-img ${S.imgBusy || !pode ? 'disabled' : ''}></label>
        <p class="small muted" style="margin:8px 0 0">PNG com fundo transparente fica melhor. Também dá para colar (Ctrl+V). A imagem é reduzida e fica guardada para usar em qualquer mapa.${pode ? '' : ' Enviar imagens não está liberado nesta visualização.'}</p>`;
    } else tiles = `<div class="mm-tiles">${cat[2].map(k => `<button class="mm-tile ${S.peca === k ? 'on' : ''}" data-mm="peca" data-v="${k}"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#mm-i-${k}"/></svg><span>${PECAS[k][0]}</span></button>`).join('')}</div>`;
    return `<div class="panel"><h3>Peças</h3><div class="mm-cats">${CATS.map(c => `<button class="${S.cat === c[0] ? 'on' : ''}" data-mm="cat" data-v="${c[0]}">${c[1]}</button>`).join('')}</div>${tiles}</div>`;
  }
  if (S.ferr === 'pincel'){
    return `<div class="panel"><h3>Terreno</h3><div class="mm-sw">${Object.entries(TERR).map(([k, t]) => `<button class="${S.terr === k ? 'on' : ''}" data-mm="terr" data-v="${k}"><i style="background:${t.cor}"></i>${t.n}</button>`).join('')}</div>
      <h3 style="margin-top:14px">Pincel</h3><div class="row">${[1, 2, 3, 4].map(n => `<button class="btn sm ${!S.balde && S.pincel === n ? 'on' : ''}" data-mm="pincel" data-v="${n}">${['Fino', 'Médio', 'Grosso', 'Enorme'][n - 1]}</button>`).join('')}<button class="btn sm ${S.balde ? 'on' : ''}" data-mm="balde" title="Pinta toda a área ligada do mesmo terreno">Balde</button></div>
      <p class="small muted" style="margin:8px 0 0">Balde: um toque troca toda a região ligada do mesmo terreno (bom para o mar).</p></div>`;
  }
  if (S.ferr === 'linha'){
    return `<div class="panel"><h3>Linhas</h3><div class="mm-sw">${Object.entries(LIN).map(([k, t]) => `<button class="${S.linT === k ? 'on' : ''}" data-mm="linT" data-v="${k}"><svg viewBox="0 0 34 14" aria-hidden="true">${svgLinha({id:'x', t:k, w:k === 'rio' || k === 'muralha' ? .6 : 1, p:[[2, 10], [12, 4], [22, 10], [32, 4]]}).replace(/stroke-width="(\d+(\.\d+)?)"/g, (a, v) => `stroke-width="${Math.min(+v, 7)}"`).replace(/<path[^>]*stroke="transparent"[^>]*\/>/, '')}</svg>${t.n}</button>`).join('')}</div>
      ${S.lin ? `<div class="row" style="margin-top:10px"><button class="btn sm pri" data-mm="fim-lin">Terminar linha</button><button class="btn sm" data-mm="cancel-lin">Cancelar</button></div>` : '<p class="small muted" style="margin:8px 0 0">Para mudar uma linha pronta, use Mover: toque nela e arraste os pontos.</p>'}</div>`;
  }
  if (S.ferr === 'texto'){
    return `<div class="panel"><h3>Nomes</h3><div class="mm-sw">${Object.entries(TXE).map(([k, t]) => `<button class="${S.txtE === k ? 'on' : ''}" data-mm="txtE" data-v="${k}" style="font-family:${t.ff};${t.it ? 'font-style:italic;' : ''}${t.fw ? 'font-weight:' + t.fw : ''}">${t.n}</button>`).join('')}</div>
      <p class="small muted" style="margin:8px 0 0">Toque no mapa para pôr o nome; depois é só escrever.</p></div>`;
  }
  if (S.ferr === 'nevoa'){
    const n = (m.rev.match(/1/g) || []).length;
    return `<div class="panel"><h3>Névoa dos jogadores</h3>
      <label class="ck"><input type="checkbox" data-mmf="nevoa" ${m.nevoa ? 'checked' : ''}> Usar névoa neste mapa</label>
      ${m.nevoa ? `<div class="row" style="margin-top:10px"><button class="btn sm ${S.nvRev ? 'on' : ''}" data-mm="nvRev" data-v="1">Revelar</button><button class="btn sm ${!S.nvRev ? 'on' : ''}" data-mm="nvRev" data-v="0">Esconder</button></div>
      <div class="row" style="margin-top:8px">${[1, 2, 3, 4].map(k => `<button class="btn sm ${S.pincel === k ? 'on' : ''}" data-mm="pincel" data-v="${k}">${['Fino', 'Médio', 'Grosso', 'Enorme'][k - 1]}</button>`).join('')}</div>
      <div class="row" style="margin-top:8px"><button class="btn sm" data-mm="nv-tudo" data-v="1">Revelar tudo</button><button class="btn sm" data-mm="nv-tudo" data-v="0">Esconder tudo</button></div>
      <p class="small muted" style="margin:8px 0 0">${n} de ${m.rev.length} hexágonos revelados. A parte escura é o que os jogadores não veem (peças e nomes debaixo dela também não aparecem para eles).</p>` : '<p class="small muted" style="margin:8px 0 0">Sem névoa, os jogadores veem o mapa inteiro (menos o que você marcar como escondido).</p>'}</div>`;
  }
  if (S.ferr === 'viagem') return VIA.painel();
  if (S.ferr === 'fundo') return painelFundo();
  /* Mover: propriedades do que está escolhido */
  const o = selObj();
  if (!o) return `<div class="panel"><h3>Mover</h3><p class="small muted" style="margin:0">Toque numa peça, nome ou linha para mudar o tamanho, escrever o nome, esconder dos jogadores ou apagar.</p>
    <p class="small muted">Atalhos: Delete apaga, Ctrl+Z desfaz, Ctrl+Y refaz.</p></div>`;
  const oc = `<label class="ck"><input type="checkbox" data-mmf="oc" ${o.oc ? 'checked' : ''}> Esconder dos jogadores</label>`;
  const del = `<div class="row" style="margin-top:10px">${S.sel.k !== 'l' ? '<button class="btn sm" data-mm="dup">Duplicar</button>' : ''}<button class="btn sm perigo" data-mm="del">Apagar</button></div>`;
  if (S.sel.k === 'p'){
    const nome = o.t === 'img' ? 'Imagem' : (PECAS[o.t] || ['Peça'])[0];
    return `<div class="panel"><h3>${h(nome)}</h3><div style="display:flex;flex-direction:column;gap:10px">
      <label class="f">Nome no mapa<input id="mm-n" data-mmf="n" value="${h(o.n)}" placeholder="Ex.: Pedra Funda" maxlength="40"></label>
      <label class="f">Tamanho<input type="range" min=".4" max="3" step=".1" data-mmf="s" value="${o.s || 1}"></label>
      ${oc}<label class="f">Notas do mestre (os jogadores não veem)<textarea data-mmf="no" rows="3" maxlength="600">${h(o.no || '')}</textarea></label></div>${del}</div>`;
  }
  if (S.sel.k === 't'){
    return `<div class="panel"><h3>Nome</h3><div style="display:flex;flex-direction:column;gap:10px">
      <label class="f">Texto<input id="mm-tx" data-mmf="tx" value="${h(o.tx)}" maxlength="60"></label>
      <label class="f">Estilo<select data-mmf="te">${Object.entries(TXE).map(([k, t]) => `<option value="${k}" ${o.e === k ? 'selected' : ''}>${t.n}</option>`).join('')}</select></label>
      <label class="f">Tamanho<input type="range" min=".5" max="3" step=".1" data-mmf="ts" value="${o.s || 1}"></label>${oc}</div>${del}</div>`;
  }
  return `<div class="panel"><h3>${h((LIN[o.t] || LIN.rio).n)}</h3><div style="display:flex;flex-direction:column;gap:10px">
    <label class="f">Tipo<select data-mmf="lt">${Object.entries(LIN).map(([k, t]) => `<option value="${k}" ${o.t === k ? 'selected' : ''}>${t.n}</option>`).join('')}</select></label>
    <label class="f">Espessura<input type="range" min=".4" max="3" step=".1" data-mmf="lw" value="${o.w || 1}"></label>${oc}
    <p class="small muted" style="margin:0">Arraste os pontos amarelos para mudar o caminho.</p></div>${del}</div>`;
}
function statusTxt(){ return S.erro ? S.erro : S.salvando ? 'Salvando…' : S.sujo ? 'Alterado' : 'Salvo'; }
function mostrarStatus(){ const el = document.getElementById('mm-status'); if (el) el.textContent = statusTxt(); }
/* ---------- editor no celular: o mapa na tela toda, as ferramentas embaixo e as opções numa folha ---------- */
const FERR = [['sel', '✋', 'Mover'], ['carimbo', '🏰', 'Peças'], ['pincel', '🖌️', 'Terreno'], ['linha', '〰️', 'Linhas'], ['texto', '🔤', 'Nomes'], ['nevoa', '🌫️', 'Névoa'], ['viagem', '🧭', 'Viagem'], ['fundo', '🖼️', 'Fundo']];
const PINC = ['fino', 'médio', 'grosso', 'enorme'];
function nomeSel(o){ return S.sel.k === 'p' ? (o.t === 'img' ? 'Imagem' : (PECAS[o.t] || ['Peça'])[0]) : S.sel.k === 't' ? 'Nome' : (LIN[o.t] || LIN.rio).n; }
/* 1ª linha da barra: o que está na mão; tocar nela abre as opções */
function linhaCel(){
  const f = S.ferr, o = f === 'sel' ? selObj() : null, peca = k => k.startsWith('img:') ? `<img src="${h(srcDe(k))}" alt="">` : `<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#mm-i-${k}"/></svg>`;
  if (S.lin) return `<button type="button" class="btn sm pri" style="flex:1" data-mm="fim-lin">Terminar linha (${S.lin.p.length} ${S.lin.p.length === 1 ? 'ponto' : 'pontos'})</button><button type="button" class="btn sm" data-mm="cancel-lin">Cancelar</button>`;
  let t, v = 'Trocar';
  if (f === 'sel'){ if (!o) return '<button type="button" class="cel-info" disabled><span class="muted">Toque numa peça, nome ou linha para mudar</span></button>'; t = `${S.sel.k === 'p' && o.t !== 'img' ? peca(o.t) : ''}<span><b>${h(nomeSel(o))}</b>${o.n || o.tx ? ' · ' + h(o.n || o.tx) : ''}</span>`; v = 'Mudar'; }
  else if (f === 'carimbo') t = `${peca(S.peca)}<span>Toque no mapa: <b>${h(S.peca.startsWith('img:') ? 'imagem' : (PECAS[S.peca] || ['peça'])[0])}</b></span>`;
  else if (f === 'pincel') t = `<i style="background:${(TERR[S.terr] || TERR.p).cor}"></i><span><b>${h((TERR[S.terr] || TERR.p).n)}</b> · ${S.balde ? 'balde' : 'pincel ' + PINC[S.pincel - 1]}</span>`;
  else if (f === 'linha') t = `<span>Toque ponto por ponto: <b>${h(LIN[S.linT].n)}</b></span>`;
  else if (f === 'texto') t = `<span>Toque onde o nome vai: <b>${h(TXE[S.txtE].n)}</b></span>`;
  else if (f === 'nevoa') t = S.m.nevoa ? `<span><b>${S.nvRev ? 'Revelar' : 'Esconder'}</b> · pincel ${PINC[S.pincel - 1]}</span>` : '<span class="muted">Névoa desligada neste mapa</span>';
  else if (f === 'viagem'){ t = `<span>${VIA.linha()}</span>`; v = 'Ver'; }
  else { t = `<span>${S.m.fundo ? 'Arraste para mover a imagem' : 'Sem imagem de fundo'}</span>`; v = 'Opções'; }
  return `<button type="button" class="cel-info${S.fol === 'ferr' ? ' on' : ''}" data-mm="folha" data-v="ferr" aria-expanded="${S.fol === 'ferr'}">${t}<span class="cel-seta" aria-hidden="true">${v} ${S.fol === 'ferr' ? '▾' : '▴'}</span></button>`;
}
function viewEditorCel(C){
  const m = S.m, o = S.ferr === 'sel' ? selObj() : null; if (S.fol === 'ferr' && (S.lin || (S.ferr === 'sel' && !o))) S.fol = '';
  const k = S.fol, abre = S.folAbre, F = FERR.find(x => x[0] === S.ferr) || FERR[0], fechar = '<button type="button" class="btn sm" data-mm="folha" data-v="" aria-label="Fechar">✕</button>'; S.folAbre = false;
  const op = () => `<div class="cel-menu"><button type="button" class="cel-m" data-mm="pub" aria-pressed="${m.pub}"><span aria-hidden="true">👁</span>${m.pub ? 'Jogadores veem este mapa (tocar esconde)' : 'Mostrar aos jogadores'}</button>
    <button type="button" class="cel-m" data-mm="redo" ${S.redo.length ? '' : 'disabled'}><span aria-hidden="true">↷</span>Refazer</button>
    <button type="button" class="cel-m" data-mm="grade" aria-pressed="${S.grade}"><span aria-hidden="true">⬡</span>${S.grade ? 'Esconder os hexágonos' : 'Mostrar os hexágonos'}</button></div>`;
  const folha = k ? {k:'mm-' + (k === 'opcoes' ? k : S.ferr + (S.sel ? S.sel.id : '')), tit:k === 'opcoes' ? 'Mapa' : o ? nomeSel(o) : F[2], html:k === 'opcoes' ? op() : painel(), fechar, abre, semtit:k !== 'opcoes' && S.ferr !== 'viagem'} : null;
  return `<div class="mm ccel cheia ed${k ? ' fol' : ''}"><div class="cel-topo"><button type="button" class="btn sm" data-mm="voltar" aria-label="Voltar para os mapas" title="Mapas">‹</button>
      <input class="mm-nome" data-mmf="nome" value="${h(m.nome)}" aria-label="Nome do mapa" maxlength="60"><span class="mm-status" id="mm-status" aria-live="polite">${h(statusTxt())}</span>
      <button type="button" class="btn sm" data-mm="undo" ${S.undo.length ? '' : 'disabled'} aria-label="Desfazer" title="Desfazer">↶</button><button type="button" class="btn sm${k === 'opcoes' ? ' pri' : ''}" data-mm="folha" data-v="opcoes" aria-expanded="${k === 'opcoes'}" aria-label="Mapa: mostrar aos jogadores e outras opções" title="Opções do mapa">⚙</button></div>
    <div class="ccel-mapa"><div id="mm-slot"></div></div>
    ${C.pe({folha, linha:linhaCel(), desl:true, rot:'Ferramentas', bts:FERR.filter(x => x[0] !== 'viagem' || VIA).map(([v, ic, rot]) => ({a:`data-mm="ferr" data-v="${v}"`, ic, rot, on:S.ferr === v}))})}</div>`;
}
function viewEditor(){
  const m = S.m, C = cel(); if (C) return viewEditorCel(C);
  return `<div class="mm">
    <div class="mm-top"><button class="btn sm" data-mm="voltar">← Mapas</button>
      <input class="mm-nome" data-mmf="nome" value="${h(m.nome)}" aria-label="Nome do mapa" maxlength="60">
      <span class="mm-status" id="mm-status" aria-live="polite">${h(statusTxt())}</span>
      <span style="flex:1"></span>
      <button class="btn sm" data-mm="undo" ${S.undo.length ? '' : 'disabled'} title="Desfazer (Ctrl+Z)">↶ Desfazer</button>
      <button class="btn sm" data-mm="redo" ${S.redo.length ? '' : 'disabled'} title="Refazer (Ctrl+Y)">↷</button>
      <button class="btn sm ${m.pub ? 'on' : ''}" data-mm="pub" aria-pressed="${m.pub}">${m.pub ? '👁 Jogadores veem' : 'Mostrar aos jogadores'}</button>
    </div>
    <div class="mm-ferr" role="group" aria-label="Ferramentas">${ferrBtn('sel', 'Mover')}${ferrBtn('carimbo', 'Peças')}${ferrBtn('pincel', 'Terreno')}${ferrBtn('fundo', '🖼 Fundo')}${ferrBtn('linha', 'Rios e estradas')}${ferrBtn('texto', 'Nomes')}${ferrBtn('nevoa', 'Névoa')}${VIA ? ferrBtn('viagem', '🧭 Viagem') : ''}</div>
    <div class="mm-ed"><div id="mm-slot"></div><aside class="mm-side">${painel()}</aside></div>
  </div>`;
}
/* jogadores (e mestre em "Ver como jogador"): só os mapas mostrados, só leitura */
function pubsVisiveis(){
  if (M.podeMestrar()){ const o = {}; Object.values(S.lista).filter(m => m.pub).forEach(m => { o[m.id] = copiaJog(m); }); return o; }
  return S.pubs;
}
function viewJog(){
  const P = pubsVisiveis(), ids = Object.keys(P).sort((a, b) => (P[b].at || 0) - (P[a].at || 0));
  if (!S.jid && ids.length === 1) S.jid = ids[0];
  if (S.jid && P[S.jid]){
    const j = S.jid;
    if (!S.m || S.m.id !== j || !S.ro || S.m.at !== P[j].at){ S.m = deDoc(j, P[j]); S.ro = true; S.sel = null; S.lin = null; if (B && B.dataset.k === j + ':ro') desenhar(); }
    if (cel()) return `<div class="mm ccel cheia"><div class="cel-topo">${ids.length > 1 ? '<button type="button" class="btn sm" data-mm="voltar" aria-label="Voltar para os mapas">‹</button>' : ''}<h2 style="flex:1">${h(S.m.nome)}</h2></div>${VIA ? VIA.jogHtml(S.m) : ''}<div class="ccel-mapa"><div id="mm-slot"></div></div></div>`;
    return `<div class="mm"><div class="mm-top">${ids.length > 1 ? '<button class="btn sm" data-mm="voltar">← Mapas</button>' : ''}<h2 style="font-size:19px;color:var(--gold2);margin:0">${h(S.m.nome)}</h2></div>${VIA ? VIA.jogHtml(S.m) : ''}<div id="mm-slot"></div></div>`;
  }
  if (!ids.length) return `<div class="mm">${VIA ? VIA.jogHtml(null) : ''}<div class="empty">O mestre ainda não mostrou nenhum mapa.</div></div>`;
  return `<div class="mm">${VIA ? VIA.jogHtml(null) : ''}<div class="mm-cards">${ids.map(id => { const m = deDoc(id, P[id]); return `<div class="panel mm-card"><h3>${h(m.nome)}</h3>${miniatura(m, true)}<button class="btn pri sm" data-mm="abrir" data-v="${h(id)}">Abrir</button></div>`; }).join('')}</div></div>`;
}
function view(){
  if (!M.isMestre()) return viewJog();
  if (S.ro){ S.ro = false; S.m = S.id ? S.lista[S.id] || null : null; if (!S.m){ S.id = null; S.tela = 'lista'; } }
  if (!S.carregou) return `<div class="mm"><div class="empty">Carregando mapas…</div></div>`;
  if (S.tela === 'editor' && S.m) return viewEditor();
  return viewLista();
}

/* ================= ações ================= */
function abrir(id){
  S.sel = null; S.lin = null; S.undo = []; S.redo = []; S.apagar = null; S.fol = ''; if (VIA) VIA.abrir();
  if (M.isMestre()){ S.id = id; S.m = S.lista[id]; S.ro = false; S.tela = 'editor'; }
  else S.jid = id;
  render(); window.scrollTo(0, 0);
}
function fechar(){ if (S.sujo) salvar(); S.id = null; S.m = null; S.tela = 'lista'; S.sel = null; S.lin = null; B = null; }
function criar(){
  const t = TAM[S.novo.tam] || TAM.m, n = t.c * t.l, im = S.novo.base === 'i';
  const m = {id:novoId('w'), nome:S.novo.nome.trim() || 'Mapa sem nome', tam:S.novo.tam, C:t.c, L:t.l, ter:(im ? 'x' : S.novo.base).repeat(n), rev:'0'.repeat(n),
    nevoa:false, pub:false, pecas:[], linhas:[], textos:[], at:Date.now(), autor:M.myId() || ''};
  S.lista[m.id] = m; S.novo = {nome:'', tam:S.novo.tam, base:S.novo.base};
  abrir(m.id); S.ferr = im ? 'fundo' : 'pincel'; if (im) S.fol = 'ferr'; S.sujo = true; salvar(); render();
}
document.addEventListener('click', e => {
  if (!M.abaMundo()) return;
  const t = e.target.closest('[data-mm]'); if (!t || t.tagName === 'INPUT') return;
  const a = t.dataset.mm, v = t.dataset.v;
  if (a === 'bib-del'){
    e.preventDefault(); e.stopPropagation();
    const b = S.bib.find(x => x.id === v); if (!b) return;
    S.bib = S.bib.filter(x => x !== b); if (S.peca === 'img:' + v) S.peca = 'cidade';
    salvarBib().catch(e => falhou('gravar imagens do mapa', e)); M.toast('Imagem tirada da lista (as peças já postas continuam no mapa).'); render(); return;
  }
  if (a.startsWith('vg-')){ if (VIA) VIA.acao(a); return; }
  switch (a){
    case 'novo': criar(); return;
    case 'abrir': abrir(v); return;
    case 'voltar': if (M.isMestre()) fechar(); else S.jid = null; render(); return;
    case 'apagar': if (S.apagar === v){ S.apagar = null; apagarMapa(v).then(render); } else S.apagar = v; render(); return;
    case 'apagar-nao': S.apagar = null; render(); return;
    case 'folha': abrirFol(S.fol === v ? '' : v); render(); return;
    case 'ferr':
      if (cel()){ /* tocar de novo na ferramenta ligada abre ou fecha as opções; Mover não tem opções, e a viagem começa pelo mapa */
        if (S.ferr === v && !S.lin){ if (v !== 'sel') abrirFol(S.fol === 'ferr' ? '' : 'ferr'); render(); return; }
        abrirFol(v === 'sel' || (v === 'viagem' && !(S.m && S.m.viag && S.m.viag.at)) ? '' : 'ferr');
      }
      if (S.lin && v !== 'linha') fimLinha();
      S.ferr = v; if (v !== 'sel') S.sel = null;
      if (v === 'nevoa' && S.m && !S.m.nevoa){ S.m.nevoa = true; desenhar('nev'); marcar(); }
      S.fundoTirar = false; pintarFundo(); dica(DICAS[v]); classeSvg(); desenhar('via'); if (v === 'viagem') dica(DICAS.viagem); render(); return;
    case 'cat': S.cat = v; render(); return;
    case 'peca': S.peca = v; escolheu(); render(); return;
    case 'terr': S.terr = v; escolheu(); render(); return;
    case 'pincel': S.pincel = +v; S.balde = false; render(); return;
    case 'balde': S.balde = !S.balde; render(); return;
    case 'linT': S.linT = v; if (S.lin){ S.lin.t = v; camada('mm-ui', svgUi()); } escolheu(); render(); return;
    case 'txtE': S.txtE = v; escolheu(); render(); return;
    case 'nvRev': S.nvRev = v === '1'; escolheu(); render(); return;
    case 'fundo-pos': { const f = S.m && S.m.fundo, im = B && B.querySelector('#mm-fun image'); if (!f || !im) return;
      const i = new Image(); i.onload = () => { if (!S.m || S.m.fundo !== f) return; undoPush(); Object.assign(f, fundoPos(S.m, i.naturalWidth / i.naturalHeight, v)); pintarFundo(); marcar(); render(); }; i.src = f.src; return; }
    case 'fundo-tirar': S.fundoTirar = true; render(); return;
    case 'fundo-tirar-nao': S.fundoTirar = false; render(); return;
    case 'fundo-tirar-ok': fundoTirar(); return;
    case 'nv-tudo': undoPush(); S.m.rev = (v === '1' ? '1' : '0').repeat(S.m.C * S.m.L); desenhar('nev'); marcar(); render(); return;
    case 'fim-lin': fimLinha(); return;
    case 'cancel-lin': S.lin = null; S.hover = null; camada('mm-ui', svgUi()); render(); return;
    case 'undo': voltarFoto(S.undo, S.redo); return;
    case 'redo': voltarFoto(S.redo, S.undo); return;
    case 'pub': publicar(S.m, !S.m.pub).then(render); render(); return;
    case 'del': apagarSel(); return;
    case 'dup': {
      const o = selObj(); if (!o) return; undoPush();
      const c = {...JSON.parse(JSON.stringify(o)), id:novoId(S.sel.k)}; [c.x, c.y] = prender(S.m, o.x + 30, o.y + 30);
      (S.sel.k === 'p' ? S.m.pecas : S.m.textos).push(c); S.sel = {k:S.sel.k, id:c.id}; desenhar(); marcar(); render(); return;
    }
    case 'zoom': if (v === 'fit' && cel()){ const d = dims(S.m); if (S.vb.w >= d.w && S.vb.h >= d.h) encher(); else naForma(Math.min(tamB.w / (d.w + 32), tamB.h / (d.h + 32)), d.w / 2, d.h / 2); } else if (v === 'fit') ajustar(); else zoom(v === 'in' ? 1 / 1.3 : 1.3); return;
    case 'grade': S.grade = !S.grade; t.classList.toggle('on', S.grade); desenhar('grade'); if (cel()) render(); return;
  }
});
function escolheu(){ if (cel()) S.fol = ''; } /* celular: escolheu na folha, ela fecha e o mapa volta inteiro */
/* campos: atualizam o objeto na hora e redesenham só a camada dele (sem renderizar a página, para não perder o foco) */
let undoCampo = null;
document.addEventListener('focusin', e => {
  if (!M.abaMundo()) return;
  const f = e.target.closest && e.target.closest('[data-mmf]'); if (!f || !S.m) return;
  const k = f.dataset.mmf; if (/^novo-|^nome$|^nevoa$|^vg-/.test(k)) return;
  if (undoCampo !== f){ undoCampo = f; undoPush(); }
});
document.addEventListener('focusout', e => { if (e.target === undoCampo) undoCampo = null; });
function campo(e, fim){
  if (!M.abaMundo()) return;
  const f = e.target.closest && e.target.closest('[data-mmf]'); if (!f) return;
  const k = f.dataset.mmf, v = f.type === 'checkbox' ? f.checked : f.value;
  if (k === 'novo-nome'){ S.novo.nome = v; return; }
  if (k === 'novo-tam'){ S.novo.tam = v; return; }
  if (k === 'novo-base'){ S.novo.base = v; return; }
  if (k.startsWith('vg-')){ if (fim && VIA) VIA.campo(k, v); return; }
  if (!S.m) return;
  if (k === 'nome'){ S.m.nome = v.slice(0, 60); marcar(); return; }
  if (k === 'nevoa'){ if (!fim) return; S.m.nevoa = !!v; desenhar('nev'); marcar(); render(); return; }
  if (k === 'fundo-w'){ if (S.m.fundo){ fundoLarg(dims(S.m).w * v / 100); pintarFundo(); marcar(); } return; }
  const o = selObj(); if (!o) return;
  if (k === 'n'){ o.n = v.slice(0, 40); desenhar('pec'); }
  else if (k === 's'){ o.s = +v; desenhar('pec'); }
  else if (k === 'no'){ o.no = v.slice(0, 600); }
  else if (k === 'oc'){ if (!fim) return; o.oc = !!v; desenhar(S.sel.k === 'p' ? 'pec' : S.sel.k === 'l' ? 'lin' : 'txt'); }
  else if (k === 'tx'){ o.tx = v.slice(0, 60); desenhar('txt'); }
  else if (k === 'te'){ if (!fim) return; o.e = v; desenhar('txt'); }
  else if (k === 'ts'){ o.s = +v; desenhar('txt'); }
  else if (k === 'lt'){ if (!fim) return; o.t = v; desenhar('lin'); render(); }
  else if (k === 'lw'){ o.w = +v; desenhar('lin'); }
  else return;
  marcar();
}
document.addEventListener('input', e => campo(e, false));
document.addEventListener('change', e => {
  campo(e, true);
  if (M.abaMundo() && e.target.matches && e.target.matches('[data-mm-img]')){ const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) enviarImg(f); }
  if (M.abaMundo() && e.target.matches && e.target.matches('[data-mm-fundo]')){ const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) fundoEnviar(f); }
});
document.addEventListener('keydown', e => {
  if (!M.abaMundo() || !S.m || S.ro) return;
  const campoAtivo = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '');
  if ((e.ctrlKey || e.metaKey) && !campoAtivo && (e.key === 'z' || e.key === 'Z')){ e.preventDefault(); if (e.shiftKey) voltarFoto(S.redo, S.undo); else voltarFoto(S.undo, S.redo); return; }
  if ((e.ctrlKey || e.metaKey) && !campoAtivo && (e.key === 'y' || e.key === 'Y')){ e.preventDefault(); voltarFoto(S.redo, S.undo); return; }
  if (campoAtivo) return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel){ e.preventDefault(); apagarSel(); return; }
  if (e.key === 'Enter' && S.lin){ e.preventDefault(); fimLinha(); return; }
  if (e.key === 'Escape'){ if (S.fol){ S.fol = ''; render(); } else if (S.lin){ S.lin = null; S.hover = null; camada('mm-ui', svgUi()); render(); } else if (S.sel){ S.sel = null; camada('mm-ui', svgUi()); render(); } }
});
document.addEventListener('paste', e => {
  if (!M.abaMundo() || !S.m || S.ro || (S.ferr !== 'carimbo' && S.ferr !== 'fundo')) return;
  const it = [...((e.clipboardData && e.clipboardData.items) || [])].find(i => i.type && i.type.startsWith('image/'));
  if (!it) return; e.preventDefault(); const f = it.getAsFile(); if (f) (S.ferr === 'fundo' ? fundoEnviar : enviarImg)(f);
});
window.addEventListener('beforeunload', () => { if (S.sujo) salvar(); });

/* ---------- imagens do mestre ---------- */
async function reduzir(file, max, q){
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); if (bmp.close) bmp.close();
  let blob = await new Promise(r => c.toBlob(r, 'image/webp', q || .9));
  if (!blob || blob.type !== 'image/webp') blob = await new Promise(r => c.toBlob(r, 'image/png'));
  return blob;
}
const lerDataUrl = blob => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = rej; f.readAsDataURL(blob); });
async function enviarImg(file){
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)){ M.toast('Formato não aceito. Use PNG, JPG ou WebP.'); return; }
  S.imgBusy = true; render();
  try {
    const blob = await reduzir(file, S.db ? 256 : 160);
    let src;
    if (S.db){ if (!S.assets) throw new Error('sem permissão'); const r = await S.assets.upload(blob, {type:blob.type}); src = '/_blob/' + r.id; }
    else src = await lerDataUrl(blob);
    const id = novoId('b'), nome = (file.name || 'Imagem').replace(/\.[^.]+$/, '').slice(0, 24) || 'Imagem';
    S.bib = [...S.bib, {id, nome, src}];
    await salvarBib();
    S.peca = 'img:' + id; S.cat = 'suas'; S.ferr = 'carimbo'; classeSvg();
    M.toast('Imagem pronta. Toque no mapa para pôr.');
  } catch (err){ M.toast('Não consegui usar essa imagem (' + ((err && (err.code || err.message)) || 'erro') + ').'); }
  S.imgBusy = false; render();
}

/* ================= início ================= */
function lerMundos(snap){
  const novo = {}; let bib = null;
  snap.docs.forEach(d => { const v = d.data(); if (!v) return; if (d.id === 'bib'){ bib = arr(v.lista); return; } if (d.id === '_cal'){ if (VIA) VIA.ler(v); return; } novo[d.id] = deDoc(d.id, v); });
  /* o mapa aberto no editor fica com a versão daqui (não pula no meio da edição) */
  if (S.m && !S.ro && novo[S.m.id]) novo[S.m.id] = S.m;
  S.lista = novo; if (bib) S.bib = bib;
  if (!snap.metadata || !snap.metadata.fromCache){ S.carregou = true; S.aviso = ''; }
}
function papel(){
  if (!S.db || S.subMestre || !M.podeMestrar()) return;
  S.subMestre = true;
  S.db.collection('mundos').onSnapshot(snap => { lerMundos(snap); if (M.abaMundo() && !(S.m && !S.ro)) render(); },
    err => { S.subMestre = false; S.carregou = true; S.aviso = 'Não consegui ler os mapas (' + ((err && err.code) || 'erro') + ').'; render(); });
  if (!S.assetsPedido && window.claude && typeof window.claude.use === 'function'){
    S.assetsPedido = true; Promise.resolve(window.claude.use('assets')).then(a => { S.assets = a || null; if (M.abaMundo()) render(); }, () => {});
  }
}
function start(db){
  S.db = db || null;
  if (!db){
    const o = lerDemo();
    S.lista = Object.fromEntries(Object.entries(o.mapas || {}).map(([id, v]) => [id, deDoc(id, v)]));
    S.bib = arr(o.bib); if (VIA && o.cal) VIA.ler(o.cal); S.carregou = true; return;
  }
  db.collection('mundosPub').onSnapshot(snap => {
    const novo = {}; let cal = null; snap.docs.forEach(d => { const v = d.data(); if (!v) return; if (d.id === '_cal') cal = v; else novo[d.id] = v; });
    if (VIA) VIA.ler(cal, true); S.pubs = novo; render();
  }, falhouLeitura('mapas visíveis'));
  papel();
}
const temPub = () => Object.keys(pubsVisiveis()).length > 0 || !!(VIA && VIA.calVisto()); /* só a data também abre a aba dos jogadores */
/* limpeza de arquivos (mesa-arquivos.js): tudo o que os mapas do mundo guardam, como texto (as imagens são /_blob/<id> dentro dele) */
const usos = () => ({pronto:!S.db || (!!S.carregou && !S.aviso), txt:JSON.stringify([S.lista, S.bib, S.m || null])});
return {climaViagem:() => VIA && M.podeMestrar() ? VIA.climaHoje(Object.values(S.lista).map(m => S.m && !S.ro && S.m.id === m.id ? S.m : m)) : null, view, depois, start, papel, temPub, usos, viagem:VIA, teste:{S, tocar:w => tocar(w), copiaJog, deDoc, paraDoc, salvar, fundoEnviar}};
};
