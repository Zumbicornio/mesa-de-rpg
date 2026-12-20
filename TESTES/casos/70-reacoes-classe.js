/* Reações de classe, espécie e talento (mesa-reacoes.js), pedido de 19/12. Mapa e esqueletos como os casos 62 e 69.
   Que reduzem o dano (o dano espera a resposta, aviso para o jogador e botão para o mestre): Esquiva Sobrenatural (Ladino 5, metade),
   Desviar Ataques (Monge 3, −1d10 + DES + nível; só contundente/cortante/perfurante), Resistência da Pedra (Golias, −1d12 + CON, 1 uso),
   Interceptação (aliado a 1,5 m, −1d10 + proficiência). Depois do dano: Trovão da Tempestade (Golias, 1d8 no atacante) e Retaliação (Berserker 10).
   As outras: lista "Reações" na ficha com Usar (gasta a reação e o uso do recurso de mesmo nome). */
const abreGen = () => { const g = document.querySelector('[data-act="gen-abrir"]'); if (g) g.click(); };
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, JT = JOGADA.teste;
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const limpo = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const jogador = async () => { await papel('Jogador'); entrarAba('masmorra'); MAS.entrarSessao(); render(true); await w(350); };
const mestre = async () => { await papel('Mestre'); entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(350); };
const clica = async (s, ms = 250) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const P = o => JSON.parse(JSON.stringify(o));
const texto = () => limpo(document.body.innerHTML);
const comDado = async (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return await fn(); } finally { crypto.getRandomValues = g0; } };
try {
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 30, H = 10; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += y >= 1 && y <= 8 && (x >= 1 && x <= 7 || x >= 9 && x <= 28) || x === 8 && y === 8 ? '1' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:1, y:1, w:7, h:8}, {x:9, y:1, w:20, h:8}], doors:[{x:8, y:8, o:'v', t:'normal'}], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]}); delete m.planta; delete m.chanfros; delete m.escombros;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; }); d.salas[1].encontro = {grupos:[{pt:'Esqueleto', en:'Skeleton', qtd:3}]}; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; delete d.andares; if (d.luz) d.luz.on = false; }
render(true); await w(300);
$$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
await clica('[data-act="sessao"]', 800);
{ const b = (abreGen(), $('[data-act="luz-off"]')); if (b){ b.click(); await w(400); } }
const mid = MAS.ctx().mid, js = S.chars.filter(c => !isMasterId(c.ownerId)), idA = js[0].id, idB = js[1].id, A = () => S.chars.find(c => c.id === idA), B = () => S.chars.find(c => c.id === idB);
if (!TK.monstrosPv(mid).length){ await clica('[data-act="sel"][data-i="1"]'); await clica('[data-act="tok-enc"]', 500); }
const E = TK.monstrosPv(mid).sort((a, b) => a.nome.localeCompare(b.nome));
if (E.length < 1){ ok('0. esqueletos no mapa', false); return R; }
const poe = async (k, x, y) => { const s = JSON.parse(localStorage.getItem('mesa-tokens-demo')); ['mest', 'pub'].forEach(d => { const D = s[d][mid]; if (k.startsWith('pj:')) (D.pj ||= {})[k.slice(3)] = {x, y, andar:0, at:Date.now()}; else if (D.mon[k.slice(4)]) Object.assign(D.mon[k.slice(4)], {x, y, vis:true}); else if (d === 'pub') D.mon[k.slice(4)] = {...P(s.mest[mid].mon[k.slice(4)]), x, y, vis:true, pv:undefined, max:undefined}; D.at = Date.now(); });
  localStorage.setItem('mesa-tokens-demo', JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', {key:'mesa-tokens-demo'})); await w(120); };
await poe('pj:' + idA, 10, 2); await poe('pj:' + idB, 11, 3); await poe('mon:' + E[0].id, 11, 2);
const W_ = (id, nome, base, o) => ({id, nome, base, dado:'1d6', dano:'perfurante', dist:false, cat:'s', bonus:0, props:[], alc:'', ...o});
const salva = async (id, o) => { const c = S.chars.find(x => x.id === id); await store.saveCharacter({...P(c), talentos:[], magias:[], ...o}); await w(200); };
await salva(idA, {classe:'ladino', nivel:5, subclasse:'', armas:[W_('aa', 'Adaga', 'adaga', {dado:'1d4', props:['acuidade', 'leve', 'arremesso']})]});
await salva(idB, {classe:'monge', nivel:3, subclasse:''});
await changeEstado(A(), e => { e.dano = 0; e.recursos = {}; e.reacUsada = null; e.defR = null; }); await changeEstado(B(), e => { e.dano = 0; e.recursos = {}; e.reacUsada = null; e.defR = null; }); await w(100);
cmbIniciar(mid, [A(), B()].map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(300);
[[idA, 20], [idB, 15]].forEach(([c, t]) => registrarRolagem({charId:c, nome:'x', rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true)); await w(200);
const vez = async (v, novo) => { const d = P(CMB.docs[mid]); d.vez = v; d.rodada = (d.rodada || 1) + (novo ? 1 : 0); cmbSalvar(mid, d); await w(200); };
await vez('m:x');
await mestre();
const RE = MESA_API.reac, linha = RE.ataquesMon('Skeleton')[0];
const ataque = async (tipo, total) => { DANO.rolarAtaqueMon('Skeleton', 'Esqueleto', linha); await w(300); const r = S.rolls[0]; r.total = total; r.nat = 10; if (tipo){ r.danoTipo = tipo; r.danoPartes = [{n:r.danoN, tipo}]; } render(true); await w(250); return r; };
const linhaDe = c => $$('.dn-alvo').find(x => x.textContent.includes(c.nome));
const pv = c => pvAtual(c);
const novo = async () => { await changeEstado(A(), e => { e.reacUsada = null; e.defR = null; }); await changeEstado(B(), e => { e.reacUsada = null; e.defR = null; }); await vez('pj:' + idA, true); await vez('m:x'); };

/* ---- lista na ficha ---- */
{ const L = RE.reacoesDe(A()).map(f => f.nome); ok('1. Ladino 5: Esquiva Sobrenatural está nas reações da ficha', L.includes('Esquiva Sobrenatural'), L.join(', ')); }
{ const L = RE.reacoesDe(B()).map(f => f.nome); ok('2. Monge 3: Desviar Ataques está nas reações da ficha', L.includes('Desviar Ataques'), L.join(', ')); }
S.charId = idA; abrirFicha(idA); render(true); await w(300);
ok('3. a ficha mostra "↩️ Esquiva Sobrenatural" com "O QG avisa na hora" e o botão Usar reação', /↩️ Esquiva Sobrenatural/.test(texto()) && /O QG avisa na hora/.test(texto()) && !!$(`[data-reac="usar"][data-n="Esquiva Sobrenatural"]`));

/* ---- Esquiva Sobrenatural: o jogador usa ---- */
entrarAba('masmorras'); MAS.entrarSessao(); render(true); await w(300);
let r1 = await ataque('', derive(efetiva(A())).ac + 3), pvA0 = pv(A());
ok('4. a linha do Ladino mostra Esquiva Sobrenatural (metade) e o botão do mestre', linhaDe(A()) && /Esquiva Sobrenatural de .*: o dano cai à metade/.test(linhaDe(A()).textContent) && !!linhaDe(A()).querySelector('[data-reac="def-m"][data-k="esquiva"]'), linhaDe(A()) && limpo(linhaDe(A()).innerHTML).slice(0, 200));
await clica(`[data-dn="aplicar"][data-t="${idA}"]`, 400);
const n1 = (CMB.docs[mid].gat || []).find(g => g.tipo === 'defesa' && g.k === 'esquiva');
ok('5. Aplicar segura o dano e avisa o Ladino', pv(A()) === pvA0 && !!n1 && /Perguntando a/.test(texto()), n1 && n1.n);
await jogador(); S.charId = idA; render(true); await w(300);
{ const b = $('[data-reac="def"][data-sim="1"]'); ok('6. o Ladino vê "acertou (N de dano). Esquiva Sobrenatural corta o dano à metade"', !!b && /Esquiva Sobrenatural corta o dano à metade/.test(texto()), b && b.textContent); if (b) b.click(); await w(500); }
await mestre(); render(true); await w(500);
ok('7. o mestre recebe a resposta: o Ladino sofre só a metade, e a reação está gasta', pv(A()) === pvA0 - Math.floor(n1.n / 2) && JOGADA.acoes.reacao(A()).usada, pv(A()) + ' (era ' + pvA0 + ', dano ' + n1.n + ')');
await clica('[data-dn="fechar"]', 150);

/* ---- Desviar Ataques: o mestre usa pelo botão; só contra cortante/perfurante/contundente ---- */
await novo();
await ataque('fogo', derive(efetiva(B())).ac + 3);
ok('8. ataque de fogo: Desviar Ataques não aparece', linhaDe(B()) && !linhaDe(B()).querySelector('[data-k="desviar"]'));
await clica('[data-dn="fechar"]', 150);
let r3 = await ataque('cortante', derive(efetiva(B())).ac + 3), pvB0 = pv(B());
const dB = derive(efetiva(B())), esperado = 4 + dB.m.DES + 3; /* d10 com o dado fixo em 3 = 4 */
await comDado(3, async () => { await clica(`[data-reac="def-m"][data-k="desviar"][data-t="${idB}"]`, 600); });
render(true); await w(400);
{ const n = (S.rolls.find(x => x.id === r3.id) || {}).danoN; ok('9. botão do mestre: Desviar Ataques reduz 1d10 + DES + nível de Monge', pv(B()) === pvB0 - Math.max(0, n - esperado), pv(B()) + ' (era ' + pvB0 + ', dano ' + n + ', redução ' + esperado + ')'); }
await clica('[data-dn="fechar"]', 150);

/* ---- Interceptação: aliado a 1,5 m ---- */
await novo();
await salva(idB, {classe:'monge', nivel:3, subclasse:'', talentos:['Interceptação']});
await ataque('fogo', derive(efetiva(A())).ac + 3);
ok('10. aliado com Interceptação a 1,5 m: a linha do Ladino mostra a Interceptação dele', linhaDe(A()) && !!linhaDe(A()).querySelector(`[data-reac="def-m"][data-k="intercept"][data-q="${idB}"]`), linhaDe(A()) && limpo(linhaDe(A()).innerHTML).slice(0, 220));
await clica('[data-dn="fechar"]', 150);
await poe('pj:' + idB, 20, 6);
await ataque('fogo', derive(efetiva(A())).ac + 3);
ok('11. aliado longe: sem Interceptação', linhaDe(A()) && !linhaDe(A()).querySelector('[data-k="intercept"]'));
await clica('[data-dn="fechar"]', 150);

/* ---- ninguém reage: o dano entra inteiro ---- */
await novo();
let r5 = await ataque('fogo', derive(efetiva(A())).ac + 3), pvA1 = pv(A());
await clica(`[data-dn="aplicar"][data-t="${idA}"]`, 400);
await jogador(); S.charId = idA; render(true); await w(300);
await clica('[data-reac="def"][data-sim="0"]', 500);
await mestre(); render(true); await w(500);
ok('12. o Ladino não usa: o QG do mestre aplica o dano inteiro', pv(A()) < pvA1 && !JOGADA.acoes.reacao(A()).usada, pv(A()) + ' / ' + pvA1);
await clica('[data-dn="fechar"]', 150);

/* ---- Golias da Pedra e da Tempestade ---- */
await novo();
await salva(idA, {classe:'ladino', nivel:2, subclasse:'', especie:'golias', linhagem:'gigante_pedra', armas:[W_('aa', 'Adaga', 'adaga', {dado:'1d4'})]});
await changeEstado(A(), e => { e.recursos = {}; }); await w(150);
await ataque('fogo', derive(efetiva(A())).ac + 3);
ok('13. Golias da Pedra: Resistência da Pedra (−1d12 + CON) aparece', linhaDe(A()) && !!linhaDe(A()).querySelector('[data-k="pedra"]') && /reduz 1d12/.test(linhaDe(A()).textContent), linhaDe(A()) && limpo(linhaDe(A()).innerHTML).slice(0, 160));
await comDado(0, async () => { await clica(`[data-reac="def-m"][data-k="pedra"]`, 600); }); render(true); await w(400);
ok('14. usar gasta 1 uso da Ancestralidade gigante', (+(est(A()).recursos || {}).esp_gigante || 0) === 1, JSON.stringify(est(A()).recursos));
await clica('[data-dn="fechar"]', 150);
await novo();
await salva(idA, {classe:'ladino', nivel:2, subclasse:'', especie:'golias', linhagem:'gigante_tempestade', armas:[W_('aa', 'Adaga', 'adaga', {dado:'1d4'})]});
await changeEstado(A(), e => { e.recursos = {}; e.dano = 0; }); await w(150);
await ataque('fogo', derive(efetiva(A())).ac + 3);
await clica(`[data-dn="aplicar"][data-t="${idA}"]`, 500);
ok('15. Golias da Tempestade: depois do dano, gatilho do Trovão', (CMB.docs[mid].gat || []).some(g => g.tipo === 'trovao' && g.pj === idA));
await jogador(); S.charId = idA; render(true); await w(300);
{ const b = $('[data-reac="trovao"]'); ok('16. o jogador vê "Trovão da Tempestade (1d8 trovejante)?" com o alvo', !!b && /Trovão da Tempestade/.test(texto()), b && b.textContent); if (b) b.click(); await w(500); }
ok('17. usar rola 1d8 trovejante (o mestre aplica com 🎯) e gasta 1 uso', S.rolls[0].danoTipo === 'trovejante' && S.rolls[0].semAtaque && (+(est(A()).recursos || {}).esp_gigante || 0) === 1, S.rolls[0].texto);
await mestre(); await clica('[data-dn="fechar"]', 150);

/* ---- Retaliação (Berserker 10) ---- */
await novo();
await salva(idA, {classe:'barbaro', nivel:10, subclasse:'Caminho do Berserker', especie:'humano', linhagem:'', armas:[W_('mg', 'Machado grande', 'machado_grande', {dado:'1d12', dano:'cortante', props:['pesada', 'duas mãos']})]});
await changeEstado(A(), e => { e.dano = 0; e.recursos = {}; }); await w(150);
await ataque('fogo', derive(efetiva(A())).ac + 3);
await clica(`[data-dn="aplicar"][data-t="${idA}"]`, 500);
ok('18. Berserker 10: depois do dano, gatilho da Retaliação', (CMB.docs[mid].gat || []).some(g => g.tipo === 'retal' && g.pj === idA));
await jogador(); S.charId = idA; render(true); await w(300);
{ const b = $('[data-reac="retal"]'); ok('19. o jogador vê a Retaliação com a arma, e o botão abre o ataque como reação', !!b && /Machado grande/.test(b.textContent)); if (b) b.click(); await w(400); }
ok('20. pedido de ataque valendo como reação', JT.J.q && JT.J.q.reacao && JT.J.q.tipo === 'arma' && JT.J.q.ref === 'mg');
JT.J.q = null; render(true);

/* ---- Usar genérico ---- */
await mestre();
await salva(idB, {classe:'monge', nivel:3, subclasse:'', talentos:[]});
await changeEstado(B(), e => { e.reacUsada = null; }); await vez('pj:' + idB, true); await vez('m:x');
S.charId = idB; abrirFicha(idB); render(true); await w(300);
await clica(`[data-reac="usar"][data-n="Desviar Ataques"]`, 500);
ok('21. Usar reação na ficha: gasta a reação, registra no histórico e o botão desliga', JOGADA.acoes.reacao(B()).usada && /usou a reação: Desviar Ataques/.test(S.rolls[0].texto) && $(`[data-reac="usar"][data-n="Desviar Ataques"]`).disabled, S.rolls[0].texto);
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 600) : String(e)); }
return R;
