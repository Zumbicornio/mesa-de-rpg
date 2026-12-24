/* Dano em combate (mesa-dano.js): ataque do jogador → "Aplicar dano" no monstro (CA, acerto, resistência, PV do token);
   efeito em área com resistência (monstros rolam aqui, personagens por pedido ou rolados pelo mestre), metade no sucesso, aplicar em todos. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const $q = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clicar = async (sel, ms = 300) => { const b = $q(sel); if (b) b.click(); await w(ms); return !!b; };
const T = DANO.teste;

/* masmorra salva, monstros de um encontro no mapa e combate começado */
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="salvar"]', 800);
const links = $$('.roomlink[data-act="sel"]').map(x => x.dataset.i);
for (const i of links){ await clicar('[data-act="sel"][data-i=""]', 150); await clicar(`[data-act="sel"][data-i="${i}"]`, 200);
  if (await clicar('[data-act="tok-enc"]', 400)) break; }
const mid = (MAS.ctx() || {}).mid || Object.keys(MAS.tok.lista ? {} : {})[0];
const mons = () => MAS.tok.monstrosPv(mid);
ok('0a. masmorra salva com monstros no mapa', !!mid && mons().length > 0, mid + ' · ' + mons().map(m => m.nome + ' ' + m.pv + '/' + m.max).join(', '));
if (!mid || !mons().length) return R;
const PJ = S.chars.slice(0, 2);
cmbIniciar(mid, PJ.map(c => ({charId:c.id, nome:c.nome, bonus:0})), [], {}); await w(300);

/* 1. defesas lidas da ficha do monstro */
const esq = T.fichaMon('Skeleton');
ok('1a. Esqueleto: CA 14, imune a veneno, vulnerável a concussão', esq.ca === 14 && esq.def.imu.includes('veneno') && esq.def.vul.includes('concussao'), JSON.stringify(esq.def));
ok('1b. ajuste: imune = 0, resistente = metade, vulnerável = dobro', T.ajusta(9, 'imu') === 0 && T.ajusta(9, 'res') === 4 && T.ajusta(9, 'vul') === 18 && T.ajusta(9, '') === 9);
ok('1c. tipo da ficha do personagem casa com a ficha do monstro', T.defDe('concussão', esq.def) === 'vul' && T.defDe('veneno', esq.def) === 'imu' && T.defDe('cortante', esq.def) === '');
ok('1d. salvaguarda do monstro: linha "Salvaguardas" ou atributo', T.salvaMon(T.fichaMon('Aboleth').f, 'CON') === 6 && T.salvaMon(esq.f, 'DES') === 3);

/* 2. ataque do jogador e "Aplicar dano" */
const c = PJ.find(x => derive(x).ataques.length) || PJ[0];
const atk = derive(c).ataques[0];
let r = null; for (let i = 0; i < 40 && !(r && r.nat !== 1 && r.nat !== 20); i++) r = rolExec(c, {atk:atk.id}, {mid, quieto:true});
ok('2a. o ataque guarda o dano em número e o tipo', r && r.danoN > 0 && !!r.danoTipo, r && r.danoN + ' ' + r.danoTipo);
const alvo = mons()[0], pv0 = alvo.pv;
S.rolFiltro = {}; entrarAba('masmorras'); render(true); await w(200);
const linhaHtml = rolLinha(r, true);
ok('2b. o mestre vê "🎯 Aplicar dano" no ataque', /data-dn="abrir"/.test(linhaHtml));
T.D.aberto = r.id; const pn = rolLinha(r, true);
const ca = T.fichaMon(alvo.en).ca;
ok('2c. a lista mostra o monstro com CA e acerto', pn.includes(alvo.nome) && (ca == null || pn.includes('CA ' + ca)) && (ca == null || pn.includes(r.total >= ca ? 'acerta' : 'erra')), 'ataque ' + r.total + ' vs CA ' + ca);
/* aplica pelo botão (dentro de um contêiner na página) */
const box = document.createElement('div'); box.innerHTML = pn; document.getElementById('app').appendChild(box);
const inp = box.querySelector('[data-dn-val]'); inp.value = '3'; inp.dispatchEvent(new Event('input', {bubbles:true}));
const btn = box.querySelector(`[data-dn="aplicar"][data-t="${alvo.id}"]`);
/* o esperado vem da ficha do monstro sorteado (resistência, imunidade ou vulnerabilidade ao tipo do dano) */
const k = T.defDe(r.danoTipo, T.fichaMon(alvo.en).def), esperado = T.ajusta(3, k);
ok('2d. mudar o número atualiza o botão', btn.textContent === 'Aplicar −' + esperado, btn.textContent);
btn.click(); await w(300); box.remove();
const depois = mons().find(m => m.id === alvo.id);
ok('2e. o PV do token desce', depois.pv === Math.max(0, pv0 - esperado), pv0 + ' → ' + depois.pv);
ok('2f. a rolagem fica marcada como aplicada', /✓ −\d+ em /.test(rolLinha(r, true)));
const ev = DIARIO.eventosDe((DIARIO.sessaoAtiva() || {}).id || '').find(e => e.tipo === 'dano');
ok('2g. vira evento "Dano em combate" no Diário', !!ev, ev && ev.texto);

/* 3. jogador não vê nada disso */
S.isMaster = false;
ok('3a. jogador não vê o botão nem o painel', !/data-dn=/.test(rolLinha(r, true)) && DANO.area(mid) === '');
S.isMaster = true;

/* 4. efeito em área: monstros rolam aqui, personagens rolados pelo mestre */
const A = () => T.D.area[mid];
const html0 = DANO.area(mid);
ok('4a. a barra do combate tem "Efeito em área"', /Efeito em área/.test(cmbBarra({id:mid}, [])) && /data-dn="area-rolar"/.test(html0));
/* o clique redesenha a tela: monta o quadro de novo antes de cada clique */
const clicarArea = async sel => { const b = document.createElement('div'); b.innerHTML = DANO.area(mid); document.getElementById('app').appendChild(b);
  const el = b.querySelector(sel); if (el) el.click(); await w(150); b.remove(); return !!el; };
await clicarArea('[data-dn="sel-pj"]'); await clicarArea('[data-dn="sel-mon"]');
const box2 = document.createElement('div');
ok('4a2. "todos os personagens" e "todos os monstros" marcam a área', Object.keys(A().sel).filter(k => A().sel[k]).length === PJ.length + mons().filter(m => !m.caido).length);
const a0 = A(); a0.ab = 'DES'; a0.cd = 30; a0.expr = '2d6+20'; a0.tipo = 'fogo'; a0.metade = true; a0.pjModo = 'rolar';
box2.remove();
const pvPj0 = PJ.map(x => pvAtual(x, derive(x)));
const vivos0 = mons().filter(m => !m.caido).map(m => [m.id, m.pv]);
const b3 = document.createElement('div'); b3.innerHTML = DANO.area(mid); document.getElementById('app').appendChild(b3);
b3.querySelector('[data-dn="area-rolar"]').click(); await w(400); b3.remove();
const RR = A().res;
ok('4b. dano rolado uma vez, com o modificador', RR && RR.dano.total >= 22 && RR.dano.total <= 32, RR && RR.dano.expr + ' = ' + RR.dano.total);
const linhas = RR ? Object.values(RR.lin) : [];
ok('4c. todos os alvos rolaram (CD 30: todos falham, salvo 20 natural)', linhas.length === PJ.length + vivos0.length && linhas.every(x => !x.espera && x.total != null), linhas.length + ' linhas: ' + Object.keys(RR ? RR.lin : {}).join(','));
const ocultas = rolFeed().filter(x => x.mid === mid && x.tipo === 'resistencia' && x.oculta);
ok('4d. a rolagem dos monstros é oculta', ocultas.length >= vivos0.length);
const b4 = document.createElement('div'); b4.innerHTML = DANO.area(mid); document.getElementById('app').appendChild(b4);
b4.querySelector('[data-dn="area-aplicar"][data-k=""]').click(); await w(400); b4.remove();
const pvPj1 = PJ.map(x => pvAtual(S.chars.find(y => y.id === x.id), derive(x)));
const okPj = PJ.every((x, i) => { const l = RR.lin['pj:' + x.id]; if (!l) return false; return pvPj1[i] === Math.max(0, pvPj0[i] - l.n); });
ok('4e. "Aplicar em todos" desconta o PV dos personagens', okPj, pvPj0.join('/') + ' → ' + pvPj1.join('/'));
const okMon = vivos0.every(([id, pv]) => { const l = RR.lin['mon:' + id], m = mons().find(x => x.id === id); if (!l || !m) return false; return m.pv === Math.max(0, pv - l.n); });
ok('4f. e dos monstros (tokens)', okMon);
ok('4g. não aplica duas vezes', linhas.every(x => x.aplicado) && !/data-dn="area-aplicar"/.test(DANO.area(mid)));

/* 5. personagens pelo pedido: esperam até o jogador rolar */
A().res = null; A().pjModo = 'pedir'; A().cd = 5; A().expr = '10';
Object.keys(A().sel).forEach(k => { A().sel[k] = k.startsWith('pj:'); });
const b5 = document.createElement('div'); b5.innerHTML = DANO.area(mid); document.getElementById('app').appendChild(b5);
b5.querySelector('[data-dn="area-rolar"]').click(); await w(300); b5.remove();
const pd = cmbDoc(mid).pedido;
ok('5a. o pedido de resistência vai para os jogadores', pd && pd.chave === 'res:DES' && pd.cd === 5 && pd.alvos.length === PJ.length);
ok('5b. as linhas ficam esperando', Object.values(A().res.lin).every(x => x.espera) && /esperando o jogador/.test(DANO.area(mid)));
const p1 = PJ[0];
rolPedir(p1, {k:pd.chave}, {cd:pd.cd, mid, pedido:pd.id, modo:''}); await w(300);
const html5 = DANO.area(mid), l1 = A().res.lin['pj:' + p1.id];
ok('5c. quando o jogador rola, a linha mostra o resultado e o dano', !l1.espera && l1.total != null && /Aplicar −\d+|sem dano/.test(html5));
ok('5d. "Aplicar em todos" só pega quem já rolou', (() => { const n = Object.values(A().res.lin).filter(x => x.espera).length; return n === PJ.length - 1; })());

/* 6. resistência do personagem (texto do traço) */
const anao = S.chars.find(x => x.especie === 'anao');
if (anao) ok('6a. Anão: resistência a veneno vem do traço', pjResist(anao.id).includes('veneno'));
else R['6a. Anão: resistência a veneno'] = 'INFO · sem ficha de Anão no exemplo';
/* 7. ataques dos monstros: 🎲 na ficha, rolagem com dano por partes, alvo personagem */
const la = T.lerAtaque('Mordida. Jogada de Ataque Corpo a Corpo: +5, alcance 1,5 m. Acerto: 7 (1d8 + 3) de dano Perfurante mais 7 (2d6) de dano Venenoso.');
ok('7a. lê bônus e as duas partes do dano', la && la.bonus === 5 && la.partes.length === 2 && la.partes[1].dado === '2d6' && la.partes[1].tipo === 'venenoso');
ok('7b. lê o formato curto do mestre', (x => x && x.bonus === 5 && x.partes[0].dado === '1d10' && x.partes[0].mod === 3)(T.lerAtaque('Mordida. Corpo a corpo +5 (1,5 m). Acerto: 8 (1d10+3) Perfurante.')));
ok('7c. ação sem dano não vira ataque', !T.lerAtaque('Tentáculo. Jogada de Ataque Corpo a Corpo: +7, alcance 18 m. Acerto: O alvo fica na condição Agarrado.'));
/* resistência a veneno: só a parte venenosa cai pela metade */
const dc = T.danoContra({id:'x', danoN:14, danoTipo:'perfurante', danoPartes:[{n:8, tipo:'perfurante'}, {n:6, tipo:'venenoso'}]}, {res:['veneno'], imu:[], vul:[]});
ok('7d. resistência vale só na parte do tipo certo', dc.n === 11 && /veneno/.test(dc.notas.join()), dc.n + ' · ' + dc.notas.join());
entrarAba('masmorras'); render(true); await w(200);
document.getElementById('app').insertAdjacentHTML('beforeend', '<button id="t-mon" data-act="mon" data-en="Skeleton">x</button>');
document.getElementById('t-mon').click(); await w(300);
const dados = $$('[data-act="mon-atk"]');
ok('7e. a ficha do Esqueleto tem 🎲 nos ataques', dados.length >= 2, dados.length + ' botões');
dados[0].click(); await w(300);
const ra = rolFeed().find(x => x.mon === 'Skeleton');
ok('7f. o ataque entra no histórico com acerto e dano', ra && ra.tipo === 'ataque' && ra.bonus === 5 && ra.danoN > 0 && ra.danoTipo === 'perfurante', ra && (ra.rot + ' ' + ra.total + ' · ' + ra.extra));
const painelMon = $q('.dn-mon-res');
ok('7g. a ficha mostra a rolagem e os personagens com CA', !!painelMon && PJ.every(c => painelMon.textContent.includes(c.nome)) && /CA \d+/.test(painelMon.textContent));
aplicarPv(S.chars.find(x => x.id === PJ[1].id), "cura", 99); await w(200); render(true); await w(200);
const alvoPj = PJ[1], pvA = pvAtual(S.chars.find(x => x.id === alvoPj.id), derive(alvoPj));
const pm2 = $q(".dn-mon-res"), bA = pm2 && pm2.querySelector(`[data-dn="aplicar"][data-t="${alvoPj.id}"]`), nA = bA ? +bA.textContent.replace(/\D/g, '') : -1;
if (bA){ bA.click(); await w(300); }
const pvB = pvAtual(S.chars.find(x => x.id === alvoPj.id), derive(alvoPj));
ok('7h. aplicar desconta o PV do personagem', bA && pvB === Math.max(0, pvA - nA), pvA + ' − ' + nA + ' → ' + pvB);
ok('7i. jogador não vê 🎲 na ficha', (() => { S.isMaster = false; const t = MAS.pop(); S.isMaster = true; return !/data-act="mon-atk"/.test(t); })());
MAS.pop && (document.querySelector('[data-act="pop-close"]') || {click(){}}).click();

/* 8. ações de resistência dos monstros (💥 na ficha → efeito em área) */
const lr = T.lerResistencia('Explosão. Salvaguarda de Destreza: CD 12, cada criatura. Falha: 14 (4d6) de dano Ácido. Sucesso: Metade do dano.');
ok('8a. lê resistência, CD, dano e metade', lr && lr.ab === 'DES' && lr.cd === 12 && lr.partes[0].expr === '4d6' && lr.partes[0].tipo === 'ácido' && lr.metade);
ok('8b. formato curto do mestre', (x => x && x.cd === 13 && x.partes[0].expr === '7d6' && x.partes[0].tipo === 'fogo')(T.lerResistencia('Sopro. Destreza CD 13, cone de 4,5 m, 7d6 de dano de fogo, metade no sucesso.')));
ok('8c. ação só com condição não vira 💥', !T.lerResistencia('Dominar. Salvaguarda de Sabedoria: CD 16, uma criatura. Falha: O alvo fica Enfeitiçado.'));
const dl = T.danoLinha({partes:[{n:10, tipo:'fogo'}, {n:10, tipo:'energia'}], metade:true, dano:{total:20}, tipo:'fogo'}, {ok:false, def:{res:['fogo'], imu:[], vul:[]}});
ok('8d. dano com dois tipos: resistência só na parte certa', dl.n === 15 && dl.notas.length === 1, dl.n + ' · ' + dl.notas.join());
document.getElementById('app').insertAdjacentHTML('beforeend', '<button id="t-mon2" data-act="mon" data-en="Ankheg">x</button>');
document.getElementById('t-mon2').click(); await w(300);
const bz = $q('[data-act="mon-area"]');
ok('8e. a ficha do Ankheg tem 💥 no Jato Ácido', !!bz && /Jato/.test(bz.closest('p').textContent));
if (bz){ bz.click(); await w(300); }
const A8 = T.D.area[mid];
ok('8f. o efeito em área chega preenchido e a ficha fecha', A8 && A8.ab === 'DES' && A8.cd === 12 && A8.tipo === 'ácido' && A8.metade && /Ankheg/.test(A8.de) && !$q('.mpop'), A8 && JSON.stringify({ab:A8.ab, cd:A8.cd, tipo:A8.tipo, expr:A8.expr}));
ok('8g. os personagens já vêm marcados na área', PJ.every(c => A8.sel['pj:' + c.id]) && !Object.keys(A8.sel).some(k => k.startsWith('mon:') && A8.sel[k]));
A8.pjModo = 'rolar';
const b8 = document.createElement('div'); b8.innerHTML = DANO.area(mid); document.getElementById('app').appendChild(b8);
b8.querySelector('[data-dn="area-rolar"]').click(); await w(300); b8.remove();
ok('8h. rola o dano da ação (4d6) e as resistências dos personagens', A8.res && A8.res.dano.total >= 4 && A8.res.dano.total <= 24 && PJ.every(c => A8.res.lin['pj:' + c.id] && A8.res.lin['pj:' + c.id].total != null), A8.res && A8.res.dano.expr + ' = ' + A8.res.dano.total);


cmbMexer(mid, d => { d.ativo = false; });
localStorage.removeItem('mesa-problemas');
return R;
