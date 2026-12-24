/* Música por ambiente, Fase 2 (spec DOCUMENTOS/musica-ambiente.md): ligada à mesa. Masmorra da sessão de hoje = tema dela; combate ativo = Combate;
   grupo na sala do chefe = Chefe. O mestre escolhe ou pausa para todos (sessoes/_musica; na demonstração, localStorage 'mesa-musica-demo').
   O jogador segue o mestre (só o mestre sabe qual sala é a do chefe). Escolha esquecida de outra sessão não toca.
   Mapa: sala A (x 2–8, y 1–5) e sala B (x 13–18, a do chefe), corredor na linha y = 3. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], TK = MAS.tok, MU = window.MESA_MUSICA;
const verComo = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(500); };
const clica = async (s, ms = 300) => { const b = $(s); if (b) b.click(); await w(ms); return !!b; };
const al = () => JSON.stringify(MU.teste.estado().alvo), A = (tema, clima) => JSON.stringify({tema, clima});
const doc = () => { try { return JSON.parse(localStorage.getItem('mesa-musica-demo')); } catch { return null; } };
const espera = async (f, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms){ if (f()) return true; await w(100); } return !!f(); };
const situ = () => (($('#mus-agora') || {}).textContent || '');
const painel = async () => { if (!$('.mus-menu')){ $('[data-mus="abrir"]').click(); await w(200); } };
const salvar = async () => { $$('button').find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800); };
try {
if (!MU || !MU.conectar){ ok('0. música ligada à mesa', false); return R; }
entrarAba('masmorras'); render(true); await w(500);
{ const d = TK.mapaTeste(), m = d.mapa, W = 22, H = 8; let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += (y >= 1 && y <= 5 && (x >= 2 && x <= 8 || x >= 13 && x <= 18)) ? '1' : (y === 3 && (x <= 1 || x >= 9 && x <= 12)) ? '2' : '0';
  Object.assign(m, {w:W, h:H, grid:g, rooms:[{x:2, y:1, w:7, h:5}, {x:13, y:1, w:6, h:5}], doors:[], conex:[[0, 1]], secretas:[], abertas:[], luzes:[]});
  delete m.planta; delete m.chanfros; delete m.escombros; delete m.fundo; delete m.paredes; delete m.portasL; delete m.janelas;
  d.salas = d.salas.slice(0, 2); d.salas.forEach(s => { s.encontro = null; s.obj = []; s.revelada = true; delete s.perigo; delete s.armadilha; });
  d.salas[0].tipo = 'entrada'; d.salas[1].tipo = 'chefe'; d.params.tema = 'pantano';
  d.armCorr = []; d.perCorr = []; d.grupoEm = {andar:0, sala:0}; d.nevoa = false; d.errantes = []; d.luz = {on:false, pj:{}}; delete d.andares; }
render(true); await w(300);
await salvar();
ok('0. sem sessão marcada: silêncio', await espera(() => MU.teste.estado().alvo === null && MU.teste.origem() === 'sem'), al() + ' ' + MU.teste.origem());
await clica('[data-act="sessao"]', 800);
const mid = MAS.ctx().mid;

/* 1. automática: tema da masmorra da sessão */
ok('1a. masmorra do Pântano na sessão: toca Pântano · Explorar', await espera(() => al() === A('pantano', 'explorar')), al());
ok('1b. o QG do mestre grava o automático para os jogadores', await espera(() => { const d = doc(); return d && d.modo === 'auto' && JSON.stringify(d.auto) === A('pantano', 'explorar'); }), JSON.stringify(doc()));

/* 2. combate começa: Combate */
const js = S.chars.filter(c => !isMasterId(c.ownerId)).slice(0, 2);
cmbIniciar(mid, js.map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(300);
ok('2. combate ativo nesta masmorra: Combate', await espera(() => al() === A('pantano', 'combate')), al());

/* 3. grupo na sala do chefe: Chefe */
TK.mapaTeste().grupoEm = {andar:0, sala:1}; render(true); await w(200); await salvar();
ok('3a. grupo na sala do chefe: Chefe (vale mais que o combate)', await espera(() => al() === A('pantano', 'chefe')), al());
ok('3b. o automático gravado também diz Chefe', await espera(() => JSON.stringify((doc() || {}).auto) === A('pantano', 'chefe')), JSON.stringify(doc()));

/* 4. o mestre escolhe outro ambiente para todos */
await painel();
ok('4a. painel: automática, com a razão', /Pântano · Chefe \(automática, pela masmorra da sessão\)/.test(situ()), situ());
await clica('[data-mus="modo"][data-modo="escolha"]', 250);
{ const sl = $('#mus-amb'); sl.value = 'estalagem'; sl.dispatchEvent(new Event('change', {bubbles:true})); await w(250); }
$$('[data-mus="clima"]').find(b => b.dataset.clima === 'explorar').click(); await w(250);
ok('4b. Escolher Taverna · Explorar: toca para todos e fica gravado', al() === A('estalagem', 'explorar') && doc().modo === 'escolha' && JSON.stringify(doc().esc) === A('estalagem', 'explorar'), al() + ' ' + JSON.stringify(doc()));
await clica('[data-mus="modo"][data-modo="pausa"]', 250);
ok('4c. Pausar para todos: silêncio', MU.teste.estado().alvo === null && doc().modo === 'pausa' && /pausada pelo mestre/.test(situ()), situ());

/* 5. jogador: segue o mestre e não tem os controles da mesa */
await verComo('Jogador'); await w(1200);
ok('5a. jogador com a música pausada pelo mestre: silêncio', MU.teste.estado().alvo === null && MU.teste.origem() === 'pausa', al() + ' ' + MU.teste.origem());
await painel();
ok('5b. painel do jogador: volume e desligar, sem Automática/Escolher/Pausar', !!$('#mus-vol') && !!$('[data-mus="ligar"]') && !$('[data-mus="modo"]') && /Quem escolhe a música é o mestre/.test($('.mus-menu').textContent));
document.body.click(); await w(150);
await verComo('Mestre'); await painel();
await clica('[data-mus="modo"][data-modo="auto"]', 300);
ok('5c. de volta à Automática: Pântano · Chefe', await espera(() => al() === A('pantano', 'chefe')), al());
document.body.click(); await w(150);
await verComo('Jogador');
ok('5d. jogador ouve o Chefe que o mestre calculou (mesma masmorra)', await espera(() => al() === A('pantano', 'chefe') && MU.teste.origem() === 'auto'), al());

/* 6. escolha esquecida de outra sessão (mais de 12 h) não toca */
localStorage.setItem('mesa-musica-demo', JSON.stringify({modo:'escolha', esc:{tema:'docas', clima:'explorar'}, auto:{tema:'pantano', clima:'chefe'}, at:Date.now() - MU.teste.VALE - 60000}));
window.dispatchEvent(new StorageEvent('storage', {key:'mesa-musica-demo'})); await w(300);
ok('6a. escolha velha: segue o automático', al() === A('pantano', 'chefe'), al());
localStorage.setItem('mesa-musica-demo', JSON.stringify({modo:'escolha', esc:{tema:'docas', clima:'explorar'}, auto:{tema:'pantano', clima:'chefe'}, at:Date.now()}));
window.dispatchEvent(new StorageEvent('storage', {key:'mesa-musica-demo'})); await w(300);
ok('6b. escolha de agora: toca a escolha', al() === A('docas', 'explorar'), al());
localStorage.setItem('mesa-musica-demo', JSON.stringify({modo:'auto', esc:null, auto:{tema:'cripta', clima:'chefe'}, at:Date.now()}));
window.dispatchEvent(new StorageEvent('storage', {key:'mesa-musica-demo'})); await w(300);
ok('6c. automático gravado de outra masmorra: o jogador fica com o tema que ele vê', /"tema":"pantano"/.test(al()), al());

/* 7. sessão encerrada: silêncio */
await verComo('Mestre'); entrarAba('masmorras'); render(true); await w(300);
await clica('[data-act="sessao"]', 800);
ok('7. sessão encerrada: silêncio', await espera(() => MU.teste.estado().alvo === null && MU.teste.origem() === 'sem'), al() + ' ' + MU.teste.origem());
} catch (e){ R.erro = 'FALHA · ' + (e && e.stack || e); }
return R;
