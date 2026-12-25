/* Avisos do estado da ficha com o banco de verdade (25/12, caso real: "Manteve" da concentração não tirava o aviso).
   O banco grava o estado com update, que MESCLA: a chave apagada com delete continua lá e volta no próximo snapshot.
   O modo demonstração substitui o estado inteiro, então aqui a gravação imita o banco: cada setEstado mescla com o que já estava.
   Confere o "Manteve" e o "Perdeu" da concentração e o descanso feito pelo jogador (descPend), que o mestre aplicaria de novo ao recarregar. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const clicar = async (html, sel) => { const d = document.createElement('div'); d.id = 't-tmp'; d.innerHTML = html; document.getElementById('app').appendChild(d); const b = d.querySelector(sel); if (b) b.click(); await w(400); document.getElementById('t-tmp')?.remove(); return !!b; };

await verComo('Mestre');
ok('00. visão de mestre', S.isMaster);
const a = S.chars[0], mid = 'm-teste-mescla';
if (!a){ R['fichas'] = 'FALHA · sem ficha'; return R; }
aplicarPv(a, 'cura', 999); await w(200);

/* gravação como no banco: mescla objetos (igual ao update), sem apagar o que a gravação não traz */
const fundo = (x, y) => { for (const [k, v] of Object.entries(y)){ if (v && typeof v === 'object' && !Array.isArray(v) && x[k] && typeof x[k] === 'object') fundo(x[k], v); else x[k] = v; } return x; };
const banco = {}, orig = store.setEstado;
store.setEstado = (owner, id, e) => { const k = owner + '|' + id; banco[k] = fundo(banco[k] || JSON.parse(JSON.stringify(S.estado[owner]?.chars?.[id] || {})), JSON.parse(JSON.stringify(e))); return orig.call(store, owner, id, JSON.parse(JSON.stringify(banco[k]))); };
try {
  /* 0. a imitação do banco reproduz o defeito: delete não chega ao banco */
  await changeEstado(a, e => { e.teste125 = {x:1}; }); await w(150);
  await changeEstado(a, e => { delete e.teste125; }); await w(150);
  ok('0. imitação do banco: a chave apagada com delete continua no estado (como no QG de verdade)', !!est(a).teste125);
  await changeEstado(a, e => { e.teste125 = null; }); await w(150);

  /* 1. concentração: "Manteve" tira o aviso */
  cmbIniciar(mid, [{charId:a.id, nome:a.nome, bonus:0}], [{nome:'Ogro', bonus:0}], {}); await w(200);
  const alvo = [{tipo:'pj', id:a.id, nome:a.nome}];
  EF.aplicar({tipo:'efeito', nome:'Marca do Caçador', ico:'🎯', origem:{id:'pj:' + a.id, nome:a.nome}, conc:{charId:a.id, nome:a.nome}}, alvo); await w(200);
  await aplicarPv(a, 'dano', 8); await w(300);
  ok('1a. dano de 8 em quem concentra gera o aviso (CD 10)', (est(a).concPend || {}).cd === 10 && /data-act="conc-ok"/.test(concAlerta()), JSON.stringify(est(a).concPend) + ' conc:' + EF.concDe(a.id).length);
  await clicar(concAlerta(), '[data-act="conc-ok"]'); await w(300); render(true); await w(200);
  ok('1b. "Manteve" tira o aviso do estado gravado', !(est(a).concPend && est(a).concPend.cd), JSON.stringify(est(a).concPend));
  ok('1c. e da tela do mestre', !/conc-alerta/.test(concAlerta()) && !document.querySelector('.conc-alerta'));
  ok('1d. a concentração continua', EF.concDe(a.id).length > 0);

  /* 2. "Perdeu: encerrar" também tira o aviso */
  await aplicarPv(a, 'cura', 999); await w(150); /* o Aldric de teste tem 12 PV: sem curar, 8 + 4 o levam a 0 PV e a concentração acaba sozinha */
  await aplicarPv(a, 'dano', 4); await w(300);
  ok('2a. novo dano, novo aviso', (est(a).concPend || {}).cd === 10);
  const achouP = await clicar(concAlerta(), '[data-act="conc-perdeu"]'); await w(300);
  ok('2b. "Perdeu" encerra a concentração e tira o aviso', !EF.concDe(a.id).length && !(est(a).concPend && est(a).concPend.cd), 'botão:' + achouP + ' conc:' + EF.concDe(a.id).length + ' aviso:' + JSON.stringify(est(a).concPend));

  /* 3. descanso feito pelo jogador: o mestre aplica e o aviso sai do estado (senão, ao recarregar, aplicaria de novo) */
  await changeEstado(a, e => { e.descPend = {tipo:'curto', at:Date.now()}; }); await w(200);
  render(true); await w(500);
  ok('3. descanso aplicado pelo mestre: o aviso sai do estado gravado', !(est(a).descPend && est(a).descPend.tipo), JSON.stringify(est(a).descPend));
} finally { store.setEstado = orig; }

cmbMexer(mid, x => { x.ativo = false; });
aplicarPv(a, 'cura', 999);
return R;
