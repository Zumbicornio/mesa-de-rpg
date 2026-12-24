/* Convocações, familiares e montarias (spec DOCUMENTOS/concorrentes-lote2.md, item 6): o jogador põe a criatura no mapa pelo token do personagem
   ("✦ Criatura"), da lista de monstros (PV e tamanho da ficha) ou com nome livre; ela fica ao lado dele, age na vez dele (anel junto, só move na vez dele),
   o dono controla os PV e pode dispensar. Guardada em estado/<dono>.chars[<ficha>].conv; posição em tokensJog com a chave "<ficha>~<criatura>".
   Mapa: sala A (x 2–8, y 1–5) e sala B (x 13–18), corredor na linha y = 3. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok;
const clica = async (s, ms = 300) => { const b = typeof s === 'string' ? $(s) : s; if (b) b.click(); await w(ms); return !!b; };
const verComo = async q => { document.body.click(); $$('#badges button').find(b => b.textContent.trim() === q).click(); await w(600); };
const digita = async (sel, v) => { const e = $(sel); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); await w(80); };
const cvs = () => TK.lista().filter(t => t.conv), toast_ = () => ($('#toast') || {}).textContent || '';
const convEst = c => ((S.estado[c.ownerId] || {}).chars || {})[c.id]?.conv || {};
try {
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 22, H = 8; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += (y >= 1 && y <= 5 && (x >= 2 && x <= 8 || x >= 13 && x <= 18)) ? '1' : (y === 3 && (x <= 1 || x >= 9 && x <= 12)) ? '2' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:2, y:1, w:7, h:5}, {x:13, y:1, w:6, h:5}], doors:[], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]});
  delete m.planta; delete m.chanfros; delete m.escombros; delete m.fundo; delete m.paredes; delete m.portasL; delete m.janelas;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; delete s.perigo; delete s.armadilha; });
  d.armCorr = []; d.perCorr = []; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; d.luz = {on:false, pj:{}}; delete d.andares; }
render(true); await w(300);
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
await clica('[data-act="sessao"]', 800);
const mid = MAS.ctx().mid, pjs = TK.lista().filter(t => t.pj), A = pjs[0], B = pjs[1], cA = S.chars.find(c => c.id === A.cid);

/* 1. jogador põe uma coruja */
await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(500);
TK.selTeste(A.tid); await w(250);
ok('1a. token do personagem dele: botão "✦ Criatura"', !!$('[data-act="tok-cv-nova"]'));
await clica('[data-act="tok-cv-nova"]', 300);
ok('1b. formulário: nome com a lista de monstros, PV, tamanho e deslocamento', !!$('#tok-cv-nome') && $$('#tok-cv-lista option').length > 100 && !!$('#tok-cv-pv') && !!$('#tok-cv-tam') && !!$('#tok-cv-desl'), $$('#tok-cv-lista option').length + ' monstros');
await digita('#tok-cv-nome', 'Cavalo de Guerra');
ok('1c. escolhido da lista: o tamanho vem da ficha (Grande) e o PV aparece como sugestão', $('#tok-cv-tam').value === '2' && +$('#tok-cv-pv').placeholder > 0, $('#tok-cv-tam').value + ' · PV ' + $('#tok-cv-pv').placeholder);
await digita('#tok-cv-nome', 'Coruja'); { const s = $('#tok-cv-tam'); s.value = '1'; s.dispatchEvent(new Event('change', {bubbles:true})); }
await digita('#tok-cv-desl', '18');
await clica('[data-act="tok-cv-ok"]', 700);
const v1 = Object.entries(convEst(cA)).find(([, x]) => x.nome === 'Coruja');
ok('1d. "Pôr no mapa": vai para o estado da ficha (en, PV da ficha, deslocamento 18 m = 12 quadrados)', !!v1 && v1[1].en === 'Owl' && v1[1].max >= 1 && v1[1].pv === v1[1].max && v1[1].desl === 12 && /Coruja está no mapa/.test(toast_()), JSON.stringify(v1 && v1[1]) + ' · ' + toast_());
const cv = cvs()[0];
ok('1e. o token aparece ao lado do personagem, com a borda tracejada e a barra de PV', !!cv && cv.cid === A.cid && Math.max(Math.abs(cv.x - A.x), Math.abs(cv.y - A.y)) <= 2 && cv.padrao && cv.dono === cA.ownerId, cv ? cv.x + ',' + cv.y + ' / ' + A.x + ',' + A.y : 'sem token');

/* 2. move a criatura */
const alvoX = 6, alvoY = 4;
ok('2a. o dono move a criatura', TK.moverTeste(cv.tid, alvoX, alvoY));
await w(300);
const cv2 = cvs()[0], posJ = Object.values(JSON.parse(localStorage.getItem('mesa-tokens-demo') || '{}').jog || {}).map(j => (j.pos || {})[mid + '__' + cv.ckey]).find(Boolean);
ok('2b. nova posição guardada com a chave "<ficha>~<criatura>"; deixa de seguir o dono', cv2.x === alvoX && cv2.y === alvoY && !cv2.padrao && !!posJ, JSON.stringify(posJ));

/* 3. combate: age na vez do dono */
await verComo('Mestre'); entrarAba('masmorras'); render(true); await w(400);
ok('3a. o mestre também vê a criatura', cvs().length === 1);
cmbIniciar(mid, [A, B].map(t => ({charId:t.cid, nome:t.nome, bonus:0})), [], {}); await w(200);
[[A, 20], [B, 15]].forEach(([t, n]) => registrarRolagem({charId:t.cid, nome:t.nome, rot:'Iniciativa', tipo:'iniciativa', mid, total:n, nat:10, bonus:0, dados:[10]}, true));
cmbProximo(mid); render(true); await w(300);
ok('3b. vez do dono: o anel vai nele e na criatura', TK.vez().sort().join() === [A.tid, cv.tid].sort().join(), TK.vez().join());
await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(400);
ok('3c. na vez do dono, a criatura anda (até o deslocamento dela)', TK.convMov(cv.tid).bloq === '' && TK.convMov(cv.tid).lim === 12);
await verComo('Mestre'); cmbProximo(mid); await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(400);
const mv = TK.convMov(cv.tid);
ok('3d. na vez de outro, não anda: "age na vez de …"', /Coruja age na vez de/.test(mv.bloq) && /Agora é a vez de/.test(mv.bloq), mv.bloq);
await verComo('Mestre'); cmbEncerrar(mid); await w(200);

/* 4. PV e dispensar */
await verComo('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(400);
TK.selTeste(cv.tid); await w(250);
ok('4a. painel da criatura: "de <dono>", PV, Dano/Cura e Dispensar', /de /.test(($('.tok-sel') || {}).textContent || '') && !!$('[data-act="tok-cv-pv"][data-mode="dano"]') && !!$('[data-act="tok-cv-fim"]') && /Age na vez de/.test($('.tok-sel').textContent));
$('#tok-cv-n').value = '5'; await clica('[data-act="tok-cv-pv"][data-mode="dano"]', 500);
ok('4b. Dano: PV cai (sem passar de 0) e a criatura fica caída', cvs()[0].pv === 0 && cvs()[0].caido, JSON.stringify(Object.values(convEst(cA))[0]));
TK.selTeste(cv.tid); await w(200);
$('#tok-cv-n').value = '1'; await clica('[data-act="tok-cv-pv"][data-mode="cura"]', 500);
ok('4c. Cura: volta a ter PV', cvs()[0].pv === 1 && !cvs()[0].caido);
TK.selTeste(cv.tid); await w(200);
await clica('[data-act="tok-cv-fim"]', 250);
ok('4d. Dispensar pede confirmação', !!$('[data-act="tok-cv-fim"][data-ok="1"]'));
await clica('[data-act="tok-cv-fim"][data-ok="1"]', 600);
ok('4e. dispensada: sai do mapa (fica marcada fim no estado)', cvs().length === 0 && Object.values(convEst(cA))[0].fim === true && /foi dispensada/.test(toast_()), toast_());

/* 5. nome livre e outro jogador */
TK.selTeste(A.tid); await w(200); await clica('[data-act="tok-cv-nova"]', 250);
await digita('#tok-cv-nome', 'Espírito do Lobo'); await digita('#tok-cv-pv', '20');
await clica('[data-act="tok-cv-ok"]', 700);
ok('5a. nome livre (fora da lista): sem ficha, com o PV escrito', cvs().length === 1 && cvs()[0].nome === 'Espírito do Lobo' && !cvs()[0].en && cvs()[0].max === 20);
await verComo('Mestre'); entrarAba('masmorras'); render(true); await w(400);
TK.selTeste(B.tid); await w(200);
ok('5b. o mestre também pode pôr uma criatura no personagem de um jogador', !!$('[data-act="tok-cv-nova"]'));
TK.selTeste(null);
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
