/* Abertura mais leve e combate num lugar só (2026-12-15):
   abertura: a masmorra de exemplo só nasce ao abrir a aba; a barra de abas não é refeita sem mudança.
   combate: nome do monstro na fila abre a ficha; ataques com dano pendente aparecem no painel do combate;
   na lista de alvos, os monstros da fila vêm primeiro e os outros do mapa ficam recolhidos; "todos os monstros" do efeito em área
   marca só os da fila. Fichas do SRD sem trechos em inglês nos idiomas e no equipamento. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clicar = async (sel, ms = 300) => { const b = typeof sel === 'string' ? $q(sel) : sel; if (b) b.click(); await w(ms); return !!b; };

/* 1. abertura */
ok('1a. a masmorra de exemplo ainda não foi gerada antes de abrir a aba', !MAS.mt.cur(), S.aba);
const b0 = $q('#nav button'); render(true); await w(50);
ok('1b. sem mudança, a barra de abas não é refeita', $q('#nav button') === b0);
entrarAba('masmorras'); render(true); await w(400);
ok('1c. ao abrir a aba, a masmorra de exemplo aparece', !!MAS.mt.cur() && MAS.mt.cur().semente === 'exemplo-cripta');
ok('1d. trocar de aba atualiza a barra', !!$q('#nav button.on[data-aba="masmorras"]'));

/* 2. combate pelo botão do encontro */
await clicar('[data-act="salvar"]', 800);
const geral = async () => { await clicar('[data-act="mini-aba"][data-k="sala"]', 150); await clicar('[data-act="sel"][data-i=""]', 200); };
await geral(); const idx = $$('.roomlink[data-act="sel"]').map(x => x.dataset.i);
let sala = null;
for (const i of idx){ await geral(); await clicar(`.roomlink[data-act="sel"][data-i="${i}"]`, 200); await clicar('[data-act="mini-aba"][data-k="eventos"]', 200);
  if ($q('[data-act="cmb-come"]')){ sala = i; break; } }
if ($q('[data-act="tok-enc"]')) await clicar('[data-act="tok-enc"]', 400);
await clicar('[data-act="cmb-come"]', 500);
const mid = (MAS.ctx() || {}).mid, doc = cmbDoc(mid);
ok('2a. combate começado pelo encontro', !!doc && doc.mons.length > 0, 'sala ' + (sala == null ? '?' : +sala + 1));
if (!doc) return R;
ok('2b. os monstros do encontro guardam o nome em inglês', doc.mons.every(m => !!m.en), doc.mons.map(m => m.en).join(', '));
const bm = $q('.cmb [data-act="cmb-mon"]');
ok('2c. o nome do monstro na fila é um botão', !!bm, bm && bm.textContent);
await clicar(bm, 400);
ok('2d. ele abre a ficha do monstro com os ataques', !!$q('.mpop') && !!$q('[data-act="mon-atk"]'));
await clicar('[data-act="pop-close"]', 300);

/* 3. dano pendente no painel do combate */
const c = S.chars.find(x => derive(x).ataques.length) || S.chars[0], atk = derive(c).ataques[0];
cmbIniciar(mid, [{charId:c.id, nome:c.nome, bonus:0}], [], {}); await w(200);
let r = null; for (let i = 0; i < 40 && !(r && r.nat !== 1); i++) r = rolExec(c, {atk:atk.id}, {mid, quieto:true});
render(true); await w(200);
const blocoAtq = () => $q('.cmb .cmb-atq');
ok('3a. o ataque aparece em "Dano para aplicar" no painel do combate', !!blocoAtq() && !!blocoAtq().querySelector(`[data-dn="abrir"][data-id="${r.id}"]`));
await clicar(blocoAtq().querySelector('[data-dn="abrir"]'), 300);
const painel = $q('.cmb .dn-painel');
const nomesFila = doc.mons.map(m => m.nome), primeiras = painel ? [...painel.querySelectorAll(':scope > .dn-alvo .dn-nome b')].map(b => b.textContent) : [];
const outros = painel && painel.querySelector('details.dn-outros');
const nTok = MAS.tok.monstrosPv(mid).filter(t => !t.caido).length;
ok('3b. na lista de alvos vêm primeiro os monstros da fila', primeiras.length > 0 && primeiras.every(n => nomesFila.some(f => n.startsWith(f))), primeiras.join(', '));
ok('3c. os outros monstros do mapa ficam recolhidos', nTok <= primeiras.length || (!!outros && !outros.open), (outros ? outros.querySelectorAll('.dn-alvo').length : 0) + ' recolhidos de ' + nTok);
const ap = painel.querySelector(':scope > .dn-alvo [data-dn="aplicar"]'); await clicar(ap, 400);
ok('3d. depois de aplicar, o ataque sai do painel', !blocoAtq() || !blocoAtq().querySelector(`[data-dn="abrir"][data-id="${r.id}"]`));

/* 4. efeito em área: "todos os monstros" marca só os da fila */
const T = DANO.teste, alvos = T.alvosArea(mid);
const fila = alvos.filter(x => x.mon && !x.outro), fora = alvos.filter(x => x.outro);
document.body.insertAdjacentHTML('beforeend', `<button id="t44" data-dn="sel-mon" data-mid="${mid}"></button>`); await clicar('#t44', 200); $q('#t44').remove();
const A = T.D.area[mid] || {sel:{}};
ok('4a. "todos os monstros" marca os da fila e não os de outras salas', fila.length > 0 && fila.every(x => A.sel[x.key]) && fora.every(x => !A.sel[x.key]), fila.length + ' da fila, ' + fora.length + ' fora');

/* 5. tradução das fichas do SRD */
const ingles = Object.entries(window.MESA_SRD).flatMap(([en, m]) => (m.info || []).filter(([k, v]) => /\b(Understands|other languages?|Armor|Crossbow|Shortsword|Longsword|unimpeded|in \w+ form)\b/.test(v)).map(([k, v]) => en + ' ' + k + ': ' + v));
ok('5a. idiomas e equipamento dos monstros sem trechos em inglês', !ingles.length, ingles.slice(0, 3).join(' | '));
ok('5b. "Entende ... mas não fala"', /^Entende Comum e Gigante/.test((window.MESA_SRD['Ogre Zombie'].info.find(x => x[0] === 'Idiomas') || [])[1] || ''));

cmbMexer(mid, d => { d.ativo = false; });
return R;
