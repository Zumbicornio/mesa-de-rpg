/* Itens do Homebrew com ação de dano: campo no cadastro ("Preencher pelo texto" e salvar), botão "Usar" na ficha do jogador
   (gasta uso, rola ataque ou dano), e o mestre aplica: 🎯 no ataque, "Abrir como efeito em área" na resistência. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const verComo = async q => { [...document.querySelectorAll('#badges button')].find(b => b.textContent.trim() === q).click(); await w(500); };
const clicar = async (sel, ms = 300) => { const b = $q(sel); if (b) b.click(); await w(ms); return !!b; };
const mudar = (sel, v, ev = 'input') => { const el = $q(sel); if (!el) return false; if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new Event(ev, {bubbles:true})); return true; };

/* 1. cadastro: a Poção ganha a ação pelo texto */
MESA_API.irAba('homebrew'); await w(300);
await clicar('[data-act="hb-editar"][data-id="i-pocao-cd34"]', 400);
mudar('[data-hbf="linhasTxt"]', 'Explosão verde. Ao arremessar, cada criatura a até 3 m faz um teste de resistência de Destreza CD 14, sofrendo 4d6 de dano de fogo se falhar, ou metade se passar.');
mudar('[data-hbc="rev.acao.on"]', true, 'change'); await w(200);
ok('1a. o quadro "Ação de dano" aparece ao marcar', !!$q('[data-hbf="acao.dano"]') && !!$q('[data-act="hb-acao-texto"]'));
await clicar('[data-act="hb-acao-texto"]', 300);
ok('1b. "Preencher pelo texto" lê resistência, CD, dano e tipo', $q('[data-hbf="acao.tipo"]').value === 'res' && $q('[data-hbf="acao.ab"]').value === 'DES' && $q('[data-hbf="acao.cd"]').value === '14' && $q('[data-hbf="acao.dano"]').value === '4d6' && $q('[data-hbf="acao.dt"]').value === 'fogo',
  ['tipo', 'ab', 'cd', 'dano', 'dt'].map(k => ($q('[data-hbf="acao.' + k + '"]') || {}).value).join(' '));
mudar('[data-hbf="acao.rot"]', 'Explosão'); mudar('[data-hbf="usos"]', '1');
mudar('[data-hbf="acao.dano"]', 'xyz'); await clicar('[data-act="hb-salvar"]', 600);
ok('1c. dano inválido não salva', /dano inválido/i.test(document.body.innerText));
mudar('[data-hbf="acao.dano"]', '4d6'); await clicar('[data-act="hb-salvar"]', 1200);
const doc = JSON.parse(localStorage.getItem('mesa-homebrew-demo') || '{}')['i-pocao-cd34'] || {};
ok('1d. salvo no item', doc.acao && doc.acao.tipo === 'res' && doc.acao.ab === 'DES' && doc.acao.cd === 14 && doc.acao.metade === true && doc.acao.rot === 'Explosão', JSON.stringify(doc.acao));
/* varinha de ataque (como viria do Claude, já salva) */
const L0 = JSON.parse(localStorage.getItem('mesa-homebrew-demo')); Object.keys(L0).forEach(k => { L0[k] = {...L0[k], id:k}; });
MAS.hb.aplicar({...L0, 'i-varinha-t1':{id:'i-varinha-t1', tipo:'item', nome:'Varinha Teste', raridade:'rara', linhas:['Raio. +7 para acertar, 2d6+1 de dano radiante.'], usos:2, tesouro:false, fonte:{nome:'x'},
  acao:{tipo:'ataque', rot:'Raio', bonus:7, dano:'2d6+1', dt:'radiante'}}}); await w(200);
ok('1e. o catálogo da ficha leva a ação', HB_ITEMF['Varinha Teste'] && HB_ITEMF['Varinha Teste'].acao.bonus === 7 && HB_ITEMF['Poção de Teste Verde'].acao.cd === 14);

/* 2. jogador usa os itens */
await verComo('Jogador');
let c = S.chars.find(x => x.ownerId === S.myId); const cid = c.id;
await enviarMudanca(c, 'item', {acao:'add', nome:'Varinha Teste', qtd:'1'}); await w(300);
await enviarMudanca(S.chars.find(x => x.id === cid), 'item', {acao:'add', nome:'Poção de Teste Verde', qtd:'1'}); await w(300);
abrirFicha(cid); await w(300);
const bts = () => $$('[data-act="item-acao"]');
ok('2a. a ficha mostra "⚡ Usar" nos dois itens', bts().length === 2 && bts().some(b => /Raio/.test(b.textContent)) && bts().some(b => /Explosão/.test(b.textContent)), bts().map(b => b.textContent).join(' | '));
const bv = () => bts().find(b => /Raio/.test(b.textContent));
bv().click(); await w(400);
const ra = rolFeed().find(x => x.rot === 'Varinha Teste: Raio');
ok('2b. usar a varinha rola o ataque (+7) e o dano radiante', ra && ra.tipo === 'ataque' && ra.bonus === 7 && ra.danoN >= 3 && ra.danoTipo === 'radiante', ra && (ra.total + ' · ' + ra.extra));
const kV = ammoKey(S.chars.find(x => x.id === cid).inventario.find(i => i.nome === 'Varinha Teste'));
ok('2c. gastou 1 uso', +(est(S.chars.find(x => x.id === cid)).itemUsos || {})[kV] === 1);
bv().click(); await w(400);
ok('2d. sem usos, o botão desliga', bv() && bv().disabled);
bts().find(b => /Explosão/.test(b.textContent)).click(); await w(400);
const rp = rolFeed().find(x => x.area);
ok('2e. a poção rola só o dano e leva a resistência para o mestre', rp && rp.area.cd === 14 && rp.area.ab === 'DES' && rp.area.dano.total >= 4 && rp.area.dano.total <= 24 && /CD 14/.test(rp.texto), rp && rp.texto);
ok('2f. jogador não vê os botões do mestre', !/data-dn=/.test(rolLinha(ra, true) + rolLinha(rp, true)));

/* 3. mestre: ataque com 🎯, área precisa de combate e chega preenchida */
await verComo('Mestre');
ok('3a. o ataque da varinha tem 🎯 Aplicar dano', /data-dn="abrir"/.test(rolLinha(ra, true)));
ok('3b. o efeito tem "Abrir como efeito em área"', /data-dn="area-de"/.test(rolLinha(rp, true)));
const viaBotao = async (html, sel) => { const b = document.createElement('div'); b.innerHTML = html; document.getElementById('app').appendChild(b); const el = b.querySelector(sel); if (el) el.click(); await w(300); b.remove(); };
await viaBotao(rolLinha(rp, true), '[data-dn="area-de"]');
ok('3c. sem combate, avisa e não marca', !DANO.teste.D.feito[rp.id]);
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="salvar"]', 800);
for (const i of $$('.roomlink[data-act="sel"]').map(x => x.dataset.i)){ await clicar('[data-act="sel"][data-i=""]', 150); await clicar(`[data-act="sel"][data-i="${i}"]`, 200); if (await clicar('[data-act="tok-enc"]', 400)) break; }
const mid = (MAS.ctx() || {}).mid;
cmbIniciar(mid, S.chars.slice(0, 2).map(x => ({charId:x.id, nome:x.nome, bonus:0})), [], {}); await w(300);
await viaBotao(rolLinha(rp, true), '[data-dn="area-de"]');
const A = DANO.teste.D.area[mid];
ok('3d. com combate, o quadro chega preenchido com o dano já rolado', A && A.fixo && A.fixo.total === rp.area.dano.total && A.cd === 14 && A.ab === 'DES' && A.tipo === 'fogo' && /Dano já rolado/.test(DANO.area(mid)));
ok('3e. a rolagem fica marcada como aberta', /aberto no efeito em área/.test(rolLinha(rp, true)));
Object.keys(DANO.teste.alvosArea(mid).reduce((o, x) => (o[x.key] = 1, o), {})).forEach(k => { if (k.startsWith('mon:')) A.sel[k] = true; });
await viaBotao(DANO.area(mid), '[data-dn="area-rolar"]');
ok('3f. ao rolar, usa o dano do item (não rola de novo)', A.res && A.res.dano.total === rp.area.dano.total && !A.fixo, A.res && A.res.dano.total + ' = ' + rp.area.dano.total);
cmbMexer(mid, d => { d.ativo = false; });
localStorage.removeItem('mesa-problemas');
return R;
