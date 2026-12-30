/* Talento Confiável do Ladino 7 (pedido de 30/12): em perícia com proficiência, 9 ou menos no d20 conta como 10. O dado que caiu continua à vista. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms)), P = o => JSON.parse(JSON.stringify(o));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const limpo = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const comDado = (v, fn) => { const g0 = crypto.getRandomValues; crypto.getRandomValues = a => { a.fill(v); return a; }; try { return fn(); } finally { crypto.getRandomValues = g0; } };
try {
S.rolModo = ''; const id = S.chars.find(c => !isMasterId(c.ownerId)).id, A = () => S.chars.find(c => c.id === id);
const muda = async o => { await store.saveCharacter({...P(A()), ...o}); await w(120); };
await muda({classe:'ladino', nivel:7, subclasse:'', atributos:{FOR:10, DES:16, CON:12, INT:10, SAB:12, CAR:10}, pericias:['furtividade', 'percepcao'], especializacoes:['furtividade'], talentos:[], inventario:[], armas:[], armadura:'nenhuma', escudo:false, companheiros:[]});
const sk = k => derive(efetiva(A())).skills.find(s => s.k === k), v = k => sk(k).v, rola = (dado, k, op) => comDado(dado, () => rolExec(A(), {k}, {modo:'', ...op}));
ok('0. ladino com Furtividade e Percepção, sem Arcanismo', sk('furtividade').prof && sk('percepcao').prof && !sk('arcanismo').prof);
{ const r = rola(0, 'per:furtividade', {cd:15});
  ok('1a. caiu 1 numa perícia com proficiência: conta como 10', r.nat === 1 && r.piso === 10 && r.total === 10 + v('furtividade') && r.dados[0] === 1, JSON.stringify([r.nat, r.piso, r.total]));
  ok('1b. a CD usa o total com 10', r.ok === true && r.total >= 15, r.total);
  const t = limpo(rolLinha(r, true)); ok('1c. o histórico mostra o dado e o que valeu, sem "1 natural"', /\[1\] → 10/.test(t) && /Talento Confiável: conta como 10/.test(t) && !/1 natural/.test(t), t); }
{ const r = rola(8, 'per:percepcao'); ok('1d. caiu 9: vira 10', r.nat === 9 && r.total === 10 + v('percepcao'), r.total); }
{ const r = rola(9, 'per:percepcao'); ok('1e. caiu 10: fica como está', r.nat === 10 && !r.piso && r.total === 10 + v('percepcao') && !/Talento/.test(limpo(rolLinha(r, true)))); }
{ const r = rola(16, 'per:percepcao'); ok('1f. caiu 17: vale 17', r.total === 17 + v('percepcao') && !r.piso, r.total); }
{ const r = rola(2, 'per:furtividade', {modo:'desv'}); ok('1g. com desvantagem também', r.dados.length === 2 && r.total === 10 + v('furtividade')); }
{ const r = rola(2, 'per:arcanismo'); ok('2a. sem proficiência na perícia, não vale', r.total === 3 + v('arcanismo') && !r.piso, r.total); }
{ const r = rola(2, 'atr:DES'), s = rola(2, 'res:DES'), i = rola(2, 'ini'); ok('2b. nem em atributo puro, resistência e iniciativa', !r.piso && !s.piso && !i.piso && r.total === 3 + derive(A()).m.DES); }
{ const r = comDado(0, () => MESA_API.teste(id, 'per:percepcao', {cd:12, quieto:true})); ok('3a. vale no caminho dos testes do mestre (masmorra, eventos e aventuras)', r.piso === 10 && r.total === 10 + v('percepcao')); }
ok('3b. aviso no quadro Perícias', /Talento Confiável/.test(limpo(periciasPanel(A(), derive(A())))));
ok('3c. Percepção passiva não muda', derive(A()).passiva === 10 + v('percepcao'), derive(A()).passiva);
await muda({nivel:6});
{ const r = rola(0, 'per:furtividade'); ok('4a. Ladino 6 ainda não tem', !r.piso && r.total === 1 + v('furtividade') && /1 natural/.test(limpo(rolLinha(r, true))) && !/Talento Confiável/.test(periciasPanel(A(), derive(A())))); }
await muda({classe:'guerreiro', nivel:10, especializacoes:[]});
{ const r = rola(0, 'per:percepcao'); ok('4b. outra classe não tem', !r.piso && r.total === 1 + v('percepcao')); }
} catch(e){ R.ERRO = 'FALHA · ' + (e && e.stack || e); }
return R;
