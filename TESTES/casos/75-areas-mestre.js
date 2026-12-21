/* Áreas de magia no mapa, Fase 3 (spec DOCUMENTOS/areas-magia-mapa.md): o mestre põe a área no mapa pelo Efeito em área.
   📐 Pôr no mapa -> a forma aparece no mapa com a contagem; mexer -> ✔ Marcar quem está na área marca A.sel; mover troca as marcas. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clicar = async (sel, ms = 300) => { const b = $q(sel); if (b) b.click(); await w(ms); return !!b; };
const viaBotao = async (html, sel) => { const b = document.createElement('div'); b.innerHTML = html; document.getElementById('app').appendChild(b); const el = b.querySelector(sel); if (el) el.click(); await w(300); b.remove(); return !!el; };
const mudarVia = async (html, sel, v) => { const b = document.createElement('div'); b.innerHTML = html; document.getElementById('app').appendChild(b); const el = b.querySelector(sel); if (el){ el.value = v; el.dispatchEvent(new Event('change', {bubbles:true})); } await w(300); b.remove(); return !!el; };
try {
const TK = MAS.tok;
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="salvar"]', 800);
for (const i of $$('.roomlink[data-act="sel"]').map(x => x.dataset.i)){ await clicar('[data-act="sel"][data-i=""]', 150); await clicar(`[data-act="sel"][data-i="${i}"]`, 200); if (await clicar('[data-act="tok-enc"]', 400)) break; }
const d = TK.mapaTeste(), mid = d.id;
cmbIniciar(mid, S.chars.slice(0, 2).map(x => ({charId:x.id, nome:x.nome, bonus:0})), [], {}); await w(300);
/* uma sala grande: dois monstros e um personagem num canto dela, o resto do grupo longe */
const sala = [...d.mapa.rooms].sort((a, b) => b.w*b.h - a.w*a.h)[0];
let L = TK.lista(); const mons = L.filter(t => t.mon && !t.caido), pjs = L.filter(t => t.pj);
ok('0. preparo: sala grande, 2 monstros e personagens', sala && sala.w >= 5 && sala.h >= 5 && mons.length >= 2 && pjs.length >= 2, sala && sala.w + '×' + sala.h + ' · ' + mons.length + ' monstros');
const x0 = sala.x, y0 = sala.y;
TK.moverTeste(mons[0].tid, x0, y0); await w(150); TK.moverTeste(mons[1].tid, x0 + 1, y0); await w(150); TK.moverTeste(pjs[0].tid, x0, y0 + 1); await w(150);
TK.moverTeste(pjs[1].tid, x0 + sala.w - 1, y0 + sala.h - 1); await w(150);
mons.slice(2).forEach(t => TK.moverTeste(t.tid, x0 + sala.w - 2, y0 + sala.h - 1)); await w(300);
render(true); await w(300);

/* 1. o formulário: forma e tamanho, e o botão */
const A = DANO.teste.D.area[mid] || (DANO.area(mid), DANO.teste.D.area[mid]);
ok('1a. sem forma: só a escolha da forma', /Área no mapa \(opcional\)/.test(DANO.area(mid)) && !/data-dn="area-mapa"/.test(DANO.area(mid)));
await mudarVia(DANO.area(mid), '[data-dn-f="formaF"]', 'esfera');
ok('1b. escolher "Esfera" põe 6 m e o botão 📐 Pôr no mapa', A.forma && A.forma.f === 'esfera' && A.forma.t === 6 && /data-dn="area-mapa"/.test(DANO.area(mid)), JSON.stringify(A.forma));
await mudarVia(DANO.area(mid), '[data-dn-f="formaT"]', '3');
ok('1c. mudar o raio para 3 m', A.forma.t === 3 && /esfera de 3 m de raio/.test(DANO.area(mid)));

/* 2. no mapa */
await viaBotao(DANO.area(mid), '[data-dn="area-mapa"]'); await w(300);
ok('2a. a área abre no mapa, com a barra', !!TK.area.atual() && !!$q('.tok-area') && !!$q('[data-act="tok-area-ok"]'), $q('.tok-area') ? $q('.tok-area').textContent.replace(/\s+/g, ' ').slice(0, 120) : 'sem barra');
TK.area.por(x0 + 1, y0 + 1); await w(200); /* interseção no canto dos três tokens */
const dentro = TK.area.conta().tids.sort();
const esperado = [mons[0].tid, mons[1].tid, pjs[0].tid].sort();
ok('2b. tocar no mapa põe a esfera: os três tokens do canto dentro', JSON.stringify(dentro.filter(k => esperado.includes(k))) === JSON.stringify(esperado) && !dentro.includes(pjs[1].tid), dentro.join(' '));
ok('2c. a barra mostra a contagem', /criaturas? na área/.test(($q('#tok-area-n') || {}).textContent || ''), ($q('#tok-area-n') || {}).textContent);
ok('2d. com a área aberta, tocar no mapa não move token', TK.lista().find(t => t.tid === mons[0].tid).x === x0);
await clicar('[data-act="tok-area-ok"]', 400);
ok('2e. ✔ marca no efeito em área quem está dentro', esperado.every(k => A.sel[k]) && !A.sel['pj:' + pjs[1].cid] && Object.keys(A.sel).filter(k => A.sel[k]).length === dentro.length, Object.keys(A.sel).filter(k => A.sel[k]).join(' '));
ok('2f. a área continua no mapa, marcada', TK.area.atual() && TK.area.atual().conf === true && /marcada no mapa/.test(($q('.tok-area') || {}).textContent || ''));
ok('2g. a posição fica guardada na forma', A.forma.x === x0 + 1 && A.forma.y === y0 + 1, A.forma.x + ',' + A.forma.y);

/* 3. mover troca as marcas */
await clicar('[data-act="tok-area-mover"]', 300);
TK.area.por(x0 + sala.w - 0, y0 + sala.h - 0); await w(200);
await clicar('[data-act="tok-area-ok"]', 400);
ok('3a. a esfera no outro canto: o personagem de lá marcado, os de antes não', A.sel['pj:' + pjs[1].cid] === true && !A.sel[mons[0].tid] && !A.sel[pjs[0].tid], Object.keys(A.sel).filter(k => A.sel[k]).join(' '));

/* 4. cone a partir do monstro */
await mudarVia(DANO.area(mid), '[data-dn-f="formaF"]', 'cone');
ok('4a. trocar a forma tira a área do mapa', !TK.area.atual() && A.forma.f === 'cone' && A.forma.t === 4.5);
await viaBotao(DANO.area(mid), '[data-dn="area-mapa"]'); await w(300);
const semDono = $q('[data-act="tok-area-ok"]');
ok('4b. cone sem origem: pede o token e não deixa confirmar', TK.area.atual() && /Toque no token/.test(($q('#tok-area-n') || {}).textContent || '') && semDono && semDono.disabled, ($q('#tok-area-n') || {}).textContent);
TK.area.por(x0 + .5, y0 + .5); await w(200); /* toque no primeiro monstro: o cone sai dele */
ok('4c. tocar no monstro: o cone sai dele', TK.area.atual().forma.de === mons[0].tid && !$q('[data-act="tok-area-ok"]').disabled);
const t0 = TK.lista().find(t => t.tid === mons[0].tid), s0 = t0.tam || 1; TK.area.fechar(mid);
TK.moverTeste(mons[1].tid, x0 + s0 + 1, y0); await w(300); render(true); await w(200);
await viaBotao(DANO.area(mid), '[data-dn="area-mapa"]'); await w(300); TK.area.por(x0 + .5, y0 + .5); await w(200);
TK.area.por(x0 + s0 + 3.2, y0 + s0/2); await w(200); /* girar para leste */
const qc = TK.area.conta().tids;
ok('4d. girar para leste: o monstro à frente dentro, quem usa fora', TK.area.atual().forma.ang === 0 && qc.includes(mons[1].tid) && !qc.includes(mons[0].tid), qc.join(' ') + ' · ' + TK.area.atual().forma.ang + '° · ' + JSON.stringify(TK.lista().filter(t => t.tid === mons[0].tid || t.tid === mons[1].tid).map(t => [t.x, t.y, t.tam])) + ' x0=' + x0 + ',' + y0 + ' ' + JSON.stringify(TK.area.atual().forma) + ' sq=' + [...MESA_AREAS.quadrados(TK.area.atual().forma, MESA_AREAS.gradeDe(TK.mapaTeste()), TK.lista())].join(' '));
await clicar('[data-act="tok-area-x"]', 300);
ok('4e. ✖ Cancelar tira do mapa e não muda as marcas', !TK.area.atual() && A.sel['pj:' + pjs[1].cid] === true);

/* 5. ação de monstro: a área sai do token do monstro */
const en = mons[0].en;
if (en){ DANO.areaDeMon(en, mons[0].nome, 'Sopro (Recarga 5–6). Salvaguarda de Destreza: CD 13, cada criatura num Cone de 4,5 m. Falha: 10 (3d6) de dano de Fogo. Sucesso: metade.');
  await viaBotao(DANO.area(mid), '[data-dn="area-mapa"]'); await w(300);
  ok('5a. sopro do monstro: o cone já sai dele', TK.area.atual() && TK.area.atual().forma.de && TK.area.atual().forma.de.startsWith('mon:') && !$q('[data-act="tok-area-ok"]').disabled, TK.area.atual() && TK.area.atual().forma.de); }
else ok('5a. sopro do monstro: o cone já sai dele', true, 'INFO · monstro sem ficha no exemplo');
await mudarVia(DANO.area(mid), '[data-dn-f="formaF"]', '');
ok('5b. "sem área no mapa" tira a área do mapa', !TK.area.atual() && !DANO.teste.D.area[mid].forma);
cmbMexer(mid, x => { x.ativo = false; });
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
localStorage.removeItem('mesa-problemas');
return R;
