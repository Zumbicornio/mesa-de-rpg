/* Testes escritos no texto dos eventos viram botões: o mestre escolhe o personagem, a Mesa rola pela ficha e compara com a CD. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const T = EV.teste.testesDe, ks = x => T(x).map(t => t.k + '@' + t.cd).join(' ');

/* leitura do texto */
const base = (window.MESA_EVENTOS[0].eventos || []);
const achados = base.map(e => [e.id, ks(e.x)]).filter(([, k]) => k);
ok('1a. os 8 eventos da Cidade com CD são reconhecidos', achados.length === 8, achados.map(([id, k]) => id + ' ' + k).join(' | '));
const esperado = {c01:'per:acrobacia@13', c06:'per:investigacao@12', c17:'res:DES@13', c23:'per:percepcao@13', c29:'res:DES@11', c38:'res:DES@14', c42:'per:intuicao@12', c44:'per:atletismo@13'};
ok('1b. cada um com a perícia ou salvaguarda certa', Object.entries(esperado).every(([id, k]) => achados.some(([i, x]) => i === id && x === k)));
ok('1c. outras formas: perícia sozinha, atributo puro, teste de resistência, ferramenta',
  ks('Um teste de Atletismo CD 14 resolve.') === 'per:atletismo@14' && ks('teste de Força CD 12') === 'atr:FOR@12'
  && ks('um teste de resistência de Sabedoria CD 15') === 'res:SAB@15' && ks('teste de Destreza (ferramentas de ladrão) CD 15') === 'atr:DES@15'
  && ks('salvaguarda de constituição CD 10 ou envenenado') === 'res:CON@10');
ok('1d. texto sem teste não inventa nada', ks('Uma carroça passa. 2d6 moedas caem. CD é a sigla da loja.') === '');
ok('1e. o mesmo teste repetido aparece uma vez só', T('teste de Força (Atletismo) CD 13 ... outro teste de Força (Atletismo) CD 13').length === 1);

/* tela */
entrarAba('eventos'); render(true); await w(300);
document.querySelector('[data-act="ev-tela"][data-t="editar"]').click(); await w(200);
document.querySelector('[data-act="ev-usar"][data-id="c01"]').click(); await w(300);
const box = () => document.querySelector('.ev-testes');
ok('2a. o evento sorteado mostra "Testes deste evento"', box() && /Destreza \(Acrobacia\)/.test(box().innerText) && /CD 13/.test(box().innerText));
const sel = box().querySelector('[data-ev-quem]');
const alvo = [...sel.options].find(o => /Lyra/.test(o.textContent)) || sel.options[1] || sel.options[0];
sel.value = alvo.value; sel.dispatchEvent(new Event('change', {bubbles:true})); await w(200);
const c = S.chars.find(x => x.id === alvo.value), bonus = derive(efetiva(c)).skills.find(s => s.k === 'acrobacia').v;
document.querySelector('[data-act="ev-testar"][data-i="0"]').click(); await w(400);
const r = S.rolls[0];
ok('2b. rola pela ficha escolhida, com o bônus da perícia', r && r.charId === c.id && r.bonus === bonus && r.cd === 13 && r.total === r.nat + r.bonus, r ? c.nome + ' ' + r.nat + '+' + r.bonus + '=' + r.total : '');
ok('2c. compara com a CD e mostra passou/falhou', r && r.ok === (r.total >= 13) && new RegExp(c.nome.split(' ')[0] + '[\\s\\S]*' + r.total + '[\\s\\S]*(passou|falhou)').test(box().innerText));
ok('2d. a rolagem vai para o histórico com o evento como local', r && r.local === 'Evento: Carroça desgovernada');
document.querySelector('[data-act="ev-testar"][data-i="0"]').click(); await w(400);
ok('2e. rolar de novo acumula o resultado (até 8)', box().querySelectorAll('.ev-tres li').length === 2);
document.querySelector('[data-act="ev-tela"][data-t="editar"]').click(); await w(200);
document.querySelector('[data-act="ev-usar"][data-id="c02"]').click(); await w(300);
ok('2f. evento sem teste não mostra o quadro', !box());
document.querySelector('[data-act="ev-tela"][data-t="editar"]').click(); await w(200);
document.querySelector('[data-act="ev-usar"][data-id="c17"]').click(); await w(300);
ok('2g. salvaguarda aparece com o nome certo e começa sem resultados', box() && /Salvaguarda de Destreza/.test(box().innerText) && !box().querySelector('.ev-tres'));
document.querySelector('[data-act="ev-testar"][data-i="0"]').click(); await w(400);
ok('2h. salvaguarda rola a resistência da ficha', S.rolls[0] && S.rolls[0].tipo === 'resistencia' && S.rolls[0].cd === 13);
return R;
