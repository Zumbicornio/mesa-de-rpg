/* Condições e efeitos — Fase 5: o rolador só lembra e sugere (Normal / Vantagem / Desvantagem); quem rola escolhe; nada entra sozinho. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };

await verComo('Mestre');
const a = S.chars[0];
if (!a){ R['fichas'] = 'FALHA · sem fichas'; return R; }
const pj = [{tipo:'pj', id:a.id, nome:a.nome}];
const limpar = () => { EF.doAlvo('pj', a.id).forEach(e => EF.remover(e.id, '', {quieto:true})); };
limpar(); S.rolModo = ''; await w(100);
const atk = derive(efetiva(a)).ataques[0];
if (!atk){ R['ataque'] = 'FALHA · a ficha não tem ataque'; return R; }
const janela = () => document.querySelector('.rol-esc');
const sugerida = () => { const b = document.querySelector('.rol-esc .rol-sug'); return b ? b.dataset.m : null; };
const pedir = async alvo => { S.rolEsc = null; rolPedir(a, alvo); await w(200); };
const escolher = async m => { document.querySelector(`.rol-esc [data-act="rolesc"][data-m="${m}"]`).click(); await w(300); return S.rolls[0]; };

/* 0. sem condições: rola direto, como antes */
const n0 = S.rolls.length; await pedir({k:'per:percepcao'});
ok('0. sem condições não abre janela e rola direto', !janela() && S.rolls.length === n0 + 1 && !S.rolls[0].lem);

/* 1. Envenenado no ataque: lembrete e Desvantagem sugerida */
EF.aplicar({tipo:'condicao', k:'envenenado'}, pj); await w(200);
await pedir({atk:atk.id});
ok('1a. Envenenado rolando ataque abre a janela com o lembrete', !!janela() && /Envenenado: desvantagem/.test(janela().textContent));
ok('1b. "Desvantagem" vem destacada', sugerida() === 'desv');
const r1 = await escolher('desv');
ok('1c. a rolagem sai com a escolha e sem nada somado', r1.tipo === 'ataque' && r1.modo === 'desv' && r1.dados.length === 2 && r1.bonus === atk.atk && !janela());

/* 2. Envenenado na resistência: nenhum lembrete */
const n2 = S.rolls.length; await pedir({k:'res:CON'});
ok('2. Envenenado rolando resistência: sem lembrete, rola direto', !janela() && S.rolls.length === n2 + 1 && !S.rolls[0].lem && S.rolls[0].modo === '');
limpar(); await w(100);

/* 3. Invisível na iniciativa: Vantagem */
EF.aplicar({tipo:'condicao', k:'invisivel'}, pj); await w(200);
await pedir({k:'ini'});
ok('3. Invisível rolando iniciativa: "Vantagem" destacada', sugerida() === 'vant', janela() && janela().textContent.slice(0, 120));

/* 4. Envenenado + Invisível no ataque: Normal com explicação */
EF.aplicar({tipo:'condicao', k:'envenenado'}, pj); await w(200);
await pedir({atk:atk.id});
ok('4. Envenenado e Invisível: "Normal" destacada, com a explicação', sugerida() === '' && /se anulam/.test(janela().textContent));

/* 5. o jogador escolhe diferente da sugerida */
const r5 = await escolher('vant');
ok('5a. escolher outra opção rola normalmente com ela', r5.modo === 'vant' && r5.dados.length === 2 && r5.nat === Math.max(...r5.dados));
ok('5b. o histórico registra a escolha, a sugerida e os lembretes', r5.escolha === 'vant' && r5.sug === '' && r5.lem.some(t => /Envenenado/.test(t)) && r5.lem.some(t => /Invisível/.test(t)));
const linha = rolLinha(r5);
ok('5c. a linha do histórico mostra a escolha e os lembretes', /escolheu vantagem \(sugerida: normal\)/.test(linha) && /lembretes:.*Envenenado/.test(linha), linha.replace(/<[^>]+>/g, '').slice(0, 200));
const ev = (() => { const s = DIARIO.sessaoAtiva(); return s ? DIARIO.eventosDe(s.id).find(e => e.tipo === 'rolagem' && e.dados.rolagem === r5.id) : null; })();
ok('5d. o diário guarda a escolha e os lembretes', !!ev && ev.dados.escolha === 'vant' && Array.isArray(ev.dados.lembretes) && ev.dados.lembretes.length >= 2);
limpar(); await w(100);

/* 6. Exaustão 2: lembrete de −4 em qualquer d20, sem descontar */
EF.aplicar({tipo:'condicao', k:'exaustao', nivel:2}, pj); await w(200);
const testes = [{k:'per:percepcao'}, {k:'atr:FOR'}, {k:'res:SAB'}, {k:'ini'}, {atk:atk.id}];
let todos = true, semDesconto = true;
for (const t of testes){ await pedir(t); if (!janela() || !/Exaustão 2: −4/.test(janela().textContent)) todos = false;
  const r = await escolher(''); const A = rolAlvo(a, t); if (r.bonus !== A.o.bonus || r.total !== r.nat + A.o.bonus) semDesconto = false; }
ok('6a. Exaustão 2: lembrete de −4 em perícia, atributo, resistência, iniciativa e ataque', todos);
ok('6b. o −4 não é descontado sozinho', semDesconto);
limpar(); await w(100);

/* 7. falha automática: aviso destacado, mas rola e não vira falha sozinha */
EF.aplicar({tipo:'condicao', k:'paralisado'}, pj); await w(200);
S.rolEsc = null; rolPedir(a, {k:'res:DES'}, {cd:30}); await w(200);
ok('7a. Paralisado em resistência de Destreza: aviso de falha automática destacado', !!document.querySelector('.rol-esc .rol-falha') && /falha automática em resistência de Destreza/.test(janela().textContent));
const r7 = await escolher(sugerida() ?? '');
ok('7b. ainda dá para rolar; o resultado não é forçado', r7.tipo === 'resistencia' && r7.ok === (r7.total >= 30) && /falha automática/.test(r7.avisoFalha || ''));
limpar(); await w(100);

/* 8. efeito livre (Bênção): lembrete de texto, sem somar */
EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', lembrete:'+1d4 em ataques e resistências'}, pj); await w(200);
await pedir({atk:atk.id});
ok('8a. Bênção aparece como lembrete de texto', /Bênção: \+1d4 em ataques e resistências/.test(janela().textContent));
const r8 = await escolher('');
ok('8b. nada é somado', r8.bonus === atk.atk && r8.total === r8.nat + atk.atk);
limpar();

/* 9. cancelar não rola */
EF.aplicar({tipo:'condicao', k:'envenenado'}, pj); await w(200);
const n9 = S.rolls.length; await pedir({k:'atr:FOR'});
document.querySelector('.rol-esc [data-act="rolesc-x"]').click(); await w(200);
ok('9. cancelar fecha sem rolar', !janela() && S.rolls.length === n9);
limpar();
return R;
