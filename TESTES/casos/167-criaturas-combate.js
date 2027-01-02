/* Criaturas dos jogadores no combate (pedido de 30/12, mesa-criaturas.js): são alvo de ataque de monstro (CA e PV delas), entram no efeito em área,
   recebem cura e atacam na vez do dono, pelo pedido com alvo que o mestre aprova. Fora da lista de monstros: CA e ataque do formulário.
   Mapa: sala A (x 1–12, y 1–6) e sala B (x 14–18), corredor na linha y = 3. (tela: 390x844) */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste, P = o => JSON.parse(JSON.stringify(o));
const clica = async (s, ms = 300) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const papel = async q => { document.body.click(); $$('button').find(b => b.textContent.trim() === q).click(); await w(500); };
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); };
const mestre = async () => { await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(350); };
const digita = async (sel, v) => { const e = $(sel); if (!e) return; e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true})); await w(60); };
const tx = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : '', toast_ = () => tx($('#toast'));
const cv = nome => TK.lista().find(t => t.conv && t.nome === nome);
const abre = async k => { const b = document.querySelector(`.mesa.cel [data-cel="${k}"][aria-expanded="false"]`); if (b){ b.click(); await w(250); } };
const g0 = crypto.getRandomValues, dado = n => { crypto.getRandomValues = a => { a.fill(n - 1); return a; }; }, solta = () => { crypto.getRandomValues = g0; }; /* d20 = n */
try {
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 20, H = 8; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += y >= 1 && y <= 6 && (x >= 1 && x <= 12 || x >= 14 && x <= 18) || x === 13 && y === 3 ? '1' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:12, h:6}, {x:14, y:1, w:5, h:6}], doors:[], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]});
  ['planta', 'chanfros', 'escombros', 'fundo', 'paredes', 'portasL', 'janelas'].forEach(k => delete m[k]);
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; delete s.perigo; delete s.armadilha; }); d.salas[1].encontro = {grupos:[{pt:'Esqueleto', en:'Skeleton', qtd:2}]};
  d.armCorr = []; d.perCorr = []; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; d.luz = {on:false, pj:{}}; delete d.andares; }
render(true); await w(300);
{ const g = document.querySelector('.cel-eng[aria-expanded="false"]'); if (g){ g.click(); await w(250); } } /* no celular o exemplo se salva pelo ⚙ */
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
await abre('opcoes'); await clica('[data-act="sessao"]', 800);
const mid = MAS.ctx().mid, js = S.chars.filter(c => !isMasterId(c.ownerId) && c.ownerId === S.chars.find(x => !isMasterId(x.ownerId)).ownerId), cA = () => S.chars.find(c => c.id === TK.lista().find(t => t.pj).cid);
if (!TK.monstrosPv(mid).length){ await abre('sala'); await clica('[data-act="sel"][data-i="1"]'); await clica('[data-act="tok-enc"]', 500); }
const E = TK.monstrosPv(mid).sort((a, b) => a.nome.localeCompare(b.nome)), [e1, e2] = E.map(x => 'mon:' + x.id), idA = cA().id;
ok('0. dois esqueletos no mapa', E.length === 2, E.map(x => x.nome).join());
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')), ch = k.replace(/^(pj|cv):/, ''); ['mest', 'pub'].forEach(d => { const D = s[d][mid] ||= {}; if (!k.startsWith('mon:')) (D.pj ||= {})[ch] = {x, y, andar:0, at:Date.now()}; else { D.mon ||= {}; const id = k.slice(4); D.mon[id] = {...(s.mest[mid].mon[id]), x, y, vis:true}; } });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
await poe('pj:' + idA, 2, 2); await poe(e1, 6, 2); await poe(e2, 11, 5);

/* 1. pôr no mapa */
await jogador(); S.charId = idA; TK.selTeste('pj:' + idA); await w(200); await clica('[data-act="tok-cv-nova"]');
await digita('#tok-cv-nome', 'Lobo');
ok('1a. da lista de monstros: não pede CA nem ataque', !!$('#tok-cv-livre') && $('#tok-cv-livre').hidden);
await clica('[data-act="tok-cv-ok"]', 600);
TK.selTeste('pj:' + idA); await w(200); await clica('[data-act="tok-cv-nova"]'); await digita('#tok-cv-nome', 'Espírito da Névoa');
ok('1b. fora da lista: aparecem CA, ataque, dano, tipo e alcance', !$('#tok-cv-livre').hidden && ['ca', 'b', 'd', 't', 'm'].every(k => $(`[data-cria-form="novo"] [data-cria-c="${k}"]`)));
await digita('#tok-cv-pv', '20'); await digita('[data-cria-form="novo"] [data-cria-c="ca"]', '13'); await digita('[data-cria-form="novo"] [data-cria-c="b"]', '6'); await digita('[data-cria-form="novo"] [data-cria-c="d"]', 'muito');
await clica('[data-act="tok-cv-ok"]', 300);
ok('1c. dano que não é dado nem número: avisa e não põe', /1d8\+3/.test(toast_()) && !cv('Espírito da Névoa'), toast_());
await digita('[data-cria-form="novo"] [data-cria-c="d"]', '1d8+4'); await digita('[data-cria-form="novo"] [data-cria-c="t"]', 'psíquico'); await digita('[data-cria-form="novo"] [data-cria-c="m"]', '18');
await clica('[data-act="tok-cv-ok"]', 700);
const lobo = cv('Lobo'), esp = cv('Espírito da Névoa');
ok('1d. as duas no mapa; CA e ataque guardados na livre', !!lobo && !!esp && CRIA.acha(lobo.tid).ca == 12 && CRIA.acha(esp.tid).ca == 13 && CRIA.ataques(CRIA.acha(esp.tid))[0].bonus === 6, JSON.stringify(esp && CRIA.acha(esp.tid).atq));
if (!lobo || !esp) return R;
{ const a = CRIA.ataques(CRIA.acha(lobo.tid)); ok('1e. ataques do Lobo lidos da ficha: Mordida +4, 1,5 m', a.length === 1 && a[0].nome === 'Mordida' && a[0].bonus === 4 && a[0].alc.n === 1 && !a[0].alc.dist, JSON.stringify(a)); }
{ const q = CRIA.teste.alcDe('Arco Curto. Jogada de Ataque à Distância: +5, distância 24/96 m. Acerto: 6 (1d6 + 3) de dano Perfurante.'); ok('1f. ataque à distância: 24/96 m', q.n === 16 && q.l === 64 && q.dist, JSON.stringify(q)); }

/* 2. ataque pelo pedido com alvo */
await mestre();
await poe(lobo.tid, 5, 2); await poe(esp.tid, 5, 5);
cmbIniciar(mid, [{charId:idA, nome:cA().nome, bonus:0}], [], {}); await w(150); registrarRolagem({charId:idA, nome:cA().nome, rot:'Iniciativa', tipo:'iniciativa', mid, total:20, nat:10, bonus:0, dados:[10]}, true); cmbProximo(mid); await w(200);
await jogador(); S.charId = idA;
{ const v = $('[data-act="foco-sair"]'); if (v){ v.click(); await w(400); } }
{ const m = $('#mapa'), t = cv('Lobo'), r = m.getBoundingClientRect(), c = r.width / TK.tamMapa().w; m.dispatchEvent(new PointerEvent('click', {clientX:r.left + (t.x + .5) * c, clientY:r.top + (t.y + .5) * c, bubbles:true, pointerType:'mouse'})); await w(300); }
ok('2a. na vez do dono, tocar na criatura abre o painel dela, com CA e o botão do ataque', !!$('[data-cria="atacar"]') && /CA 12/.test(tx($('.tok-sel'))) && /Mordida \+4/.test(tx($('.tok-sel'))), tx($('.tok-sel')).slice(0, 140));
TK.selTeste(lobo.tid); await w(200);
{ const b = [...$$('.tok-sel button')].filter(x => x.offsetWidth); ok('2b. no celular o painel cabe na tela', b.length > 3 && b.every(x => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1; })); }
const n0 = rolFeed().length; await clica('[data-cria="atacar"]', 350);
const li = tid => { const b = $(`.jog-t[data-tid="${tid}"]`); return b ? tx(b.closest('li')) : ''; };
ok('2c. abre a escolha do alvo sem rolar; a distância é medida da criatura', /Lobo: Mordida/.test(tx($('.jog-p'))) && rolFeed().length === n0 && /1,5 m/.test(li(e1)) && !/fora de alcance/.test(li(e1)) && /fora de alcance/.test(li(e2)), li(e2));
JT.tocar(e1); await w(150); await clica('[data-jog="enviar"]', 300);
const ped = JT.pendentes()[0];
ok('2d. o pedido sai com a criatura e não gasta a ação do personagem', !!ped && ped.tipo === 'cria' && ped.cria === lobo.tid && ped.alvos[0].tid === e1 && !(JOGADA.acoes || MESA_API).turnoGasto, ped && JSON.stringify({t:ped.tipo, r:ped.rot, a:ped.alvos.length}));
await mestre(); await clica('.jog-c', 50);
ok('2e. o mestre vê o pedido', /Lobo: Mordida/.test(tx($('.jog-c'))), tx($('.jog-c')).slice(0, 120));
const pv = tid => TK.monstrosPv(mid).find(x => 'mon:' + x.id === tid).pv, pv1 = pv(e1);
dado(15); await clica('[data-jog="aprovar"]', 700); solta();
const r1 = rolFeed()[0];
ok('2f. aprovado: rola +4 contra a CA do esqueleto e diz se acertou', r1.cria === lobo.tid && r1.bonus === 4 && r1.nat === 15 && r1.acertou === true && r1.danoN > 0 && /Lobo/.test(r1.nome) && !r1.charId, JSON.stringify({n:r1.nome, nat:r1.nat, t:r1.total, d:r1.danoN, ok:r1.acertou}));
await clica(`[data-dn="aplicar"][data-id="${r1.id}"]`, 500);
ok('2g. 🎯 Aplicar tira os PV do esqueleto', pv(e1) === Math.max(0, pv1 - r1.danoN), pv1 + ' → ' + pv(e1));
await jogador(); S.charId = idA; TK.selTeste(lobo.tid); await w(200); await clica('[data-cria="atacar"]', 350);
ok('2h. segundo ataque no mesmo turno: lembrete, sem travar', /Lobo já atacou uma vez neste turno/.test(tx($('.jog-p'))) && !!$('.jog-p [data-jog="sem"]')); await clica('[data-jog="fechar"]');
TK.selTeste(esp.tid); await w(200); await clica('[data-cria="atacar"]', 350);
ok('2i. criatura livre: ataque de 18 m alcança o segundo esqueleto', /Espírito da Névoa: Ataque/.test(tx($('.jog-p'))) && !/fora de alcance/.test(li(e2)) && !!li(e2), li(e2)); await clica('[data-jog="fechar"]');

/* 3. monstro ataca a criatura */
await mestre();
const linha = 'Espada Curta. Jogada de Ataque Corpo a Corpo: +5, alcance 1,5 m. Acerto: 6 (1d6 + 3) de dano Perfurante.';
dado(14); const rm = DANO.rolarAtaqueMon('Skeleton', 'Esqueleto', linha); solta(); await w(300);
const cx = document.createElement('div'); cx.innerHTML = DANO.painel(rm); $('#app').appendChild(cx);
const alvoLobo = () => $(`[data-dn="aplicar"][data-id="${rm.id}"][data-t="${lobo.tid}"]`);
ok('3a. a lista de alvos do monstro mostra as criaturas com CA e PV', !!alvoLobo() && /Criaturas dos jogadores/.test(tx($('.dn-painel'))) && /Lobo de .* CA 12 · PV 11\/11/.test(tx($('.dn-painel'))), tx($('.dn-painel')).slice(-220));
ok('3b. 19 contra CA 12 acerta', /acerta/.test(tx(alvoLobo().closest('.dn-alvo'))));
await clica(alvoLobo(), 600);
ok('3c. o dano sai dos PV da criatura', CRIA.acha(lobo.tid).pv === Math.max(0, 11 - rm.danoN), rm.danoN + ' → ' + CRIA.acha(lobo.tid).pv);

/* 4. efeito em área */
CRIA.mudarPv(lobo.tid, 50); await w(200);
ok('4a. a cura não passa do máximo', CRIA.acha(lobo.tid).pv === 11);
{ const L = DANO.teste.alvosArea(mid); ok('4b. as criaturas entram na lista do efeito em área', L.some(x => x.key === lobo.tid && x.cria) && L.some(x => x.key === esp.tid), L.map(x => x.nome).join()); }
registrarRolagem({charId:null, nome:'Mago', rot:'Bola de Fogo', tipo:'efeito', texto:'x', mid, area:{ab:'DES', cd:15, tipo:'fogo', metade:true, dano:{expr:'8d6', total:10, dados:[]}}}, true); const ra = rolFeed()[0]; DANO.abrirArea(ra.id); await w(400); if (!$('[data-dn="area-rolar"]')) await clica('[data-cel="combate"]', 400);
const A = DANO.teste.D.area[mid]; A.sel = {[lobo.tid]:true, [esp.tid]:true}; render(true); await w(200);
ok('4c. a caixa diz de quem é a criatura', /✦ Lobo \(de /.test(tx(document.body)));
dado(3); await clica('[data-dn="area-rolar"]', 700); solta();
const lin = (A.res || {}).lin || {}; const ll = lin[lobo.tid] || {}, le = lin[esp.tid] || {};
ok('4d. resistência da criatura: bônus da ficha (Lobo DES +2); livre rola sem bônus', ll.total === 5 && ll.ok === false && le.total === 3, JSON.stringify([ll.total, ll.ok, le.total]));
ok('4e. a resistência da criatura fica à vista dos jogadores', rolFeed().some(r => r.nome === 'Lobo' && r.tipo === 'resistencia' && !r.oculta));
await clica($$('[data-dn="area-aplicar"]').find(b => !b.dataset.k), 700);
ok('4f. aplicar: falhou, dano inteiro (10)', CRIA.acha(lobo.tid).pv === 1 && CRIA.acha(esp.tid).pv === 10, CRIA.acha(lobo.tid).pv + ' / ' + CRIA.acha(esp.tid).pv);

/* o banco de verdade só devolve a mudança depois de um tempo: aqui a gravação demora 60 ms */
{ const c = cA(), a0 = est(c).dano, g = store.setEstado; store.setEstado = async (...a) => { const x = JSON.parse(JSON.stringify(a)); await w(60); return g(...x); }; const p1 = aplicarPv(c, 'dano', 2), p2 = MESA_API.convPv(c.id, CRIA.acha(esp.tid).cvid, -1); await Promise.all([p1, p2]); await w(250); store.setEstado = g; ok('4g. dano ao mesmo tempo no personagem e na criatura dele: os dois ficam', est(cA()).dano === a0 + 2 && CRIA.acha(esp.tid).pv === 9, est(cA()).dano + ' / ' + CRIA.acha(esp.tid).pv); }

/* 5. cura */
const cj = S.chars.find(c => c.id === idA); const rc = {charId:idA, nome:cj.nome, rot:'Curar Ferimentos', tipo:'cura', formula:'2d8', dados:[4, 3], mod:0, total:7, mid, cura:{n:7, alvos:1, crias:[lobo.tid]}}; registrarRolagem(rc, true); render(true); await w(200);
ok('5a. o botão da cura já vem com a criatura', /Curar 7 em Lobo/.test(MESA_CJ.curaBotao(rc).replace(/<[^>]+>/g, '')), MESA_CJ.curaBotao(rc).replace(/<[^>]+>/g, ''));
await MESA_CJ.curar(rc.id); await w(300);
ok('5b. curar devolve os PV e não vale duas vezes', CRIA.acha(lobo.tid).pv === 8 && (await MESA_CJ.curar(rc.id), await w(200), CRIA.acha(lobo.tid).pv === 8), CRIA.acha(lobo.tid).pv);
{ const r2 = {charId:idA, nome:cj.nome, rot:'Cura', tipo:'cura', formula:'1d4', dados:[2], mod:0, total:2, mid, cura:{n:2, alvos:1}}; registrarRolagem(r2, true); ok('5c. sem alvo escolhido, a lista inclui as criaturas', /✦ Lobo/.test(MESA_CJ.curaBotao(r2))); }

/* 6. caída não ataca; CA e ataque da livre podem mudar */
CRIA.mudarPv(lobo.tid, -99); await jogador(); S.charId = idA; TK.selTeste(lobo.tid); await w(250);
ok('6a. caída: sem botão de ataque', !$('[data-cria="atacar"]') && !!$('.tok-sel'));
ok('6b. da lista de monstros não tem "CA e ataque" para mudar', !$('[data-cria="editar"]'));
TK.selTeste(esp.tid); await w(250); await clica('[data-cria="editar"]'); await digita('[data-cria-form="ed"] [data-cria-c="ca"]', '15'); await clica('[data-cria="salvar"]', 500);
ok('6c. criatura livre: muda a CA e mantém o ataque', CRIA.acha(esp.tid).ca === 15 && CRIA.ataques(CRIA.acha(esp.tid))[0].bonus === 6, toast_());
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); } finally { solta(); }
return R;
