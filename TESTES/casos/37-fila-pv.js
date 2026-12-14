/* Fila de iniciativa em lista (um embaixo do outro) com PV: personagens para todos, monstros (tokens) só para o mestre;
   dano e cura na própria linha; grupo de monstros com uma sublinha por token. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clicar = async (sel, ms = 300) => { const b = typeof sel === 'string' ? $q(sel) : sel; if (b) b.click(); await w(ms); return !!b; };

/* masmorra salva, um encontro com tokens e na fila */
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="salvar"]', 800);
let sala = null;
for (const i of $$('.roomlink[data-act="sel"]').map(x => x.dataset.i)){ await clicar('[data-act="sel"][data-i=""]', 150); await clicar(`[data-act="sel"][data-i="${i}"]`, 200);
  if (await clicar('[data-act="tok-enc"]', 400)){ sala = i; break; } }
const mid = (MAS.ctx() || {}).mid;
/* monstros na fila pelos nomes dos tokens (como o botão "Rolar iniciativa" do encontro faz): grupos "Nome ×N" */
const porNome = {}; MAS.tok.monstrosPv(mid).forEach(t => { const n = t.nome.replace(/\s+\d+$/, ''); porNome[n] = (porNome[n] || 0) + 1; });
cmbIniciar(mid, [], Object.entries(porNome).map(([nome, qtd]) => ({nome, bonus:1, qtd})), {}); await w(300);
const doc = cmbDoc(mid);
ok('0a. combate com monstros do encontro', !!doc && doc.mons.length > 0, doc && doc.mons.map(m => m.nome + ' ×' + (m.qtd || 1)).join(', '));
if (!doc) return R;
const PJ = S.chars.slice(0, 2);
cmbIniciar(mid, PJ.map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(300);
render(true); await w(200);

/* 1. lista vertical */
const fila = () => $q('.cmb-fila');
const linhas = () => $$('.cmb-fila > .cmb-chip');
ok('1a. a fila é uma lista (um embaixo do outro)', fila() && getComputedStyle(fila()).flexDirection === 'column' && linhas().length >= doc.mons.length);
ok('1b. cada linha tem a posição na ordem', linhas().filter(l => !l.classList.contains('pend')).every((l, i) => l.querySelector('.cmb-ord').textContent.trim() === String(i + 1)));

/* 2. PV dos personagens (esperando a iniciativa também aparecem) */
const linhaDe = nome => linhas().find(l => (l.querySelector('.cmb-nm') || {}).textContent && l.querySelector('.cmb-nm').textContent.startsWith(nome));
const c = PJ[0], d0 = derive(c), pv0 = pvAtual(c, d0);
ok('2a. o personagem mostra o PV', linhaDe(c.nome) && linhaDe(c.nome).textContent.includes(pv0 + '/' + d0.max));
const inp = linhaDe(c.nome).querySelector('.cmb-pvc input'); inp.value = '3';
await clicar(linhaDe(c.nome).querySelector('[data-act="cmb-pv"][data-m="dano"]'), 400);
const pv1 = pvAtual(S.chars.find(x => x.id === c.id), derive(c));
ok('2b. "−" na linha tira PV do personagem', pv1 === Math.max(0, pv0 - 3), pv0 + ' → ' + pv1);
linhaDe(c.nome).querySelector('.cmb-pvc input').value = '2';
await clicar(linhaDe(c.nome).querySelector('[data-act="cmb-pv"][data-m="cura"]'), 400);
ok('2c. "+" cura', pvAtual(S.chars.find(x => x.id === c.id), derive(c)) === Math.min(d0.max, pv1 + 2));
await clicar(linhaDe(c.nome).querySelector('[data-act="cmb-pv"][data-m="dano"]'), 300);
ok('2d. sem número, avisa e não muda', pvAtual(S.chars.find(x => x.id === c.id), derive(c)) === Math.min(d0.max, pv1 + 2));

/* 3. monstros: PV dos tokens; grupo com sublinhas */
const toks = () => MAS.tok.monstrosPv(mid);
const grupo = doc.mons.find(m => (m.qtd || 1) > 1) || doc.mons[0];
const lg = linhaDe(grupo.nome);
const subs = lg ? lg.querySelectorAll('.cmb-sub') : [];
ok('3a. o monstro mostra o PV do token (grupo: uma sublinha por token)', lg && ((grupo.qtd || 1) > 1 ? subs.length === grupo.qtd : !!lg.querySelector('.cmb-pv')), grupo.nome + ' ×' + (grupo.qtd || 1) + ': ' + subs.length + ' sublinhas');
const alvoEl = (subs[1] || subs[0] || lg).querySelector('.cmb-pvc'), btnD = alvoEl.querySelector('[data-m="dano"]');
const tid = btnD.dataset.k.slice(4), t0 = toks().find(t => t.id === tid);
alvoEl.querySelector('input').value = '5'; await clicar(btnD, 400);
const t1 = toks().find(t => t.id === tid);
ok('3b. "−" no token tira PV só dele', t1.pv === Math.max(0, t0.pv - 5) && toks().filter(t => t.id !== tid).every(t => t.pv === t.max || t.id === tid), t0.nome + ': ' + t0.pv + ' → ' + t1.pv);
const el2 = $$('.cmb-pvc').find(x => x.querySelector(`[data-k="mon:${tid}"]`)); el2.querySelector('input').value = '99';
await clicar(el2.querySelector('[data-m="cura"]'), 400);
ok('3c. "+" cura até o máximo', toks().find(t => t.id === tid).pv === t0.max);
const ev = DIARIO.eventosDe((DIARIO.sessaoAtiva() || {}).id || '').find(e => e.tipo === 'dano' && e.dados && e.dados.alvo === t0.nome);
ok('3d. o dano no monstro vai para o Diário', !!ev, ev && ev.texto);

/* 4. jogador: vê o PV dos personagens, não o dos monstros, e não tem os botões */
S.isMaster = false; const jog = cmbBarra({id:mid}, []); S.isMaster = true;
ok('4a. jogador vê o PV dos personagens', jog.includes(PJ[1].nome) && /cmb-pvbar/.test(jog));
ok('4b. jogador não vê PV de monstro nem os botões', !/data-act="cmb-pv"/.test(jog) && !/cmb-sub/.test(jog) && !jog.includes(t0.nome + '</span>'));

cmbMexer(mid, d => { d.ativo = false; });
localStorage.removeItem('mesa-problemas');
return R;
