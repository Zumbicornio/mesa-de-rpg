/* Aventuras: testes das cenas com 🎲 Rolar (mestre, pela ficha) e 📱 Pedir aos jogadores; "Esconder CD e resultado" tira a CD da rolagem do jogador. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };
const T = AV._teste;

ok('perícia do texto vira chave da ficha', T.avtK('Investigação') === 'per:investigacao' && T.avtK('Sabedoria (Percepção)') === 'per:percepcao' && T.avtK('Força') === 'atr:FOR' && T.avtK('Salvaguarda de Destreza') === 'res:DES' && T.avtK('Lábia mágica') === null);

/* aventura do mestre (cópia do exemplo); a cena 1 do capítulo 1 tem Persuasão CD 12 e Intuição CD 14 */
const A = JSON.parse(JSON.stringify(T.EXEMPLO)); A.id = 'avt-testes'; A.exemplo = false; delete A.caps;
T.S.lista[A.id] = A; T.S.caps[A.id] = JSON.parse(JSON.stringify(T.EXEMPLO.caps));
T.S.tela = 'ver'; T.S.atual = A.id;
const abrir = async () => { S.aba = 'aventuras'; render(true); await w(300); };
await abrir();
const k0 = A.id + '|1|0|0', bt = a => document.querySelector(`[data-act="${a}"][data-k="${k0}"]`);
ok('teste da cena tem Rolar, Pedir e Esconder', !!bt('av-t-rolar') && !!bt('av-t-pedir') && !!document.querySelector(`[data-avt-oculta="${k0}"]`));
const grupo = MESA_API.grupo('').filter(c => !c.segredo);

/* mestre rola para um personagem, com CD à mostra */
const sel = document.querySelector(`[data-avt-quem="${k0}"]`); sel.value = grupo[0].id; sel.dispatchEvent(new Event('change', {bubbles:true}));
bt('av-t-rolar').click(); await w(400);
let r = S.rolls[0];
ok('Rolar usa a ficha e a CD da cena', r && r.charId === grupo[0].id && r.rot === 'Persuasão' && r.cd === 12 && r.pedido === k0 && r.mid === 'av-' + A.id, r && (r.rot + ' CD ' + r.cd));
await abrir();
let li = document.querySelector('.avt-res li');
ok('resultado aparece embaixo do teste', !!li && li.textContent.includes(grupo[0].nome) && /passou|falhou/.test(li.textContent), li && li.textContent);

/* escondido: mestre rola o grupo todo sem CD; o painel do mestre ainda diz se passou */
const sel2 = document.querySelector('[data-avt-quem="' + k0 + '"]'); sel2.value = ''; sel2.dispatchEvent(new Event('change', {bubbles:true}));
const cb = document.querySelector(`[data-avt-oculta="${k0}"]`); cb.checked = true; cb.dispatchEvent(new Event('change', {bubbles:true}));
const n0 = S.rolls.length; document.querySelector(`[data-act="av-t-rolar"][data-k="${k0}"]`).click(); await w(400);
const novas = S.rolls.slice(0, S.rolls.length - n0);
ok('Todo o grupo rola', novas.length === grupo.length, novas.length + ' de ' + grupo.length);
ok('escondido: rolagem sai sem CD', novas.every(x => x.cd == null && x.ok == null));
await abrir();
const lis = [...document.querySelectorAll('.avt-res li')];
ok('mestre vê passou/falhou e 🔒 nas escondidas', lis.length === grupo.length + 1 && lis.slice(0, grupo.length).every(l => /passou|falhou/.test(l.textContent) && l.textContent.includes('🔒')), lis.map(l => l.textContent).join(' | '));

/* pedir aos jogadores, escondido */
document.querySelector(`[data-act="av-t-pedir"][data-k="${k0}"]`).click(); await w(400);
const pd = MESA_API.cmbPedido('av-' + A.id);
ok('pedido vai para o combate da aventura, sem CD', !!pd && pd.cd == null && pd.chave === 'per:persuasao' && pd.alvos.length === grupo.length && !pd.oculta);
ok('aventura guarda o pedido', (A.tst[k0].ids || []).includes(pd.id));
await abrir();
ok('mestre vê quem falta rolar', /Esperando:/.test(document.querySelector('.avt').textContent));

/* jogador recebe o alerta e rola: vê o total, sem CD */
await verComo('Jogador');
const alerta = [...document.querySelectorAll('[data-act="cmb-pedido"]')].find(b => b.dataset.mid === 'av-' + A.id);
ok('jogador recebe o pedido', !!alerta, document.querySelector('.cmb-alerta') ? document.querySelector('.cmb-alerta').textContent : 'sem alerta');
if (alerta){ alerta.click(); await w(500); }
r = S.rolls[0];
ok('rolagem do jogador sem CD nem resultado', !!r && r.pedido === pd.id && r.cd == null && r.ok == null && r.total != null);
const dzTxt = (document.querySelector('.dz') || {}).textContent || '';
ok('dado na tela do jogador sem CD', !!dzTxt && !/CD|sucesso|falha/.test(dzTxt), dzTxt);
await verComo('Mestre');
await abrir();
const t2 = document.querySelector('.avt').textContent;
ok('mestre vê a resposta do jogador com passou/falhou', t2.includes(r ? r.nome : '???') && /passou|falhou/.test(t2));

/* exemplo continua só leitura */
T.S.atual = 'exemplo'; await abrir();
ok('aventura de exemplo não tem os botões', !document.querySelector('[data-act="av-t-rolar"]'));
S.aba = 'inicio'; render(true);
return R;
