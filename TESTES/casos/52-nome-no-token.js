/* Primeiro nome acima do token dos personagens; deslocamento com Exaustão (efeito) e com os talentos Veloz e Dádiva da Velocidade. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };
await verComo('Mestre');
/* deslocamento */
const c = S.chars.find(x => x.status?.tipo !== 'morto' && !exaustaoDe(x) && !(x.talentos || []).some(t => /veloz|velocidade/i.test(t))), base = derive(c).desl;
EF.aplicar({tipo:'condicao', k:'exaustao', nivel:2, visivel:true}, [{tipo:'pj', id:c.id, nome:c.nome}], {quieto:true}); await w(300);
ok('1. Exaustão 2 tira 3 m', derive(c).desl === base - 10 && /Exaustão 2/.test(derive(c).deslPenNota), base + ' → ' + derive(c).desl);
EF.mudarExaustao('pj', c.id, c.nome, -2); await w(300);
ok('2. sem Exaustão volta ao normal', derive(c).desl === base, String(derive(c).desl));
const com = t => derive({...c, talentos:[...(c.talentos || []), t]});
ok('3. Veloz soma 3 m', com('Veloz').desl === base + 10 && /Veloz/.test(com('Veloz').deslNota), com('Veloz').deslNota);
ok('4. Dádiva da Velocidade soma 9 m', com('Dádiva da Velocidade').desl === base + 30);
/* etiquetas */
const d = MAS.av.gerar({tema:'cripta', tamanho:'pequena', andares:1, nivel:3, jogadores:4, ritmo:'padrao', itens:'normal', semente:'nome-token'});
const mid = await MAS.av.guardar(d); await w(200); entrarAba('masmorras'); MAS.av.abrir(mid, true); render(true); await w(900);
const L = () => MAS.tok.nomesNoMapa(), cv = document.getElementById('mapa'), q = () => parseFloat(document.getElementById('mapa').style.width) / d.mapa.w;
const prim = S.chars.map(x => x.nome.trim().split(/\s+/)[0]);
ok('5. um nome por personagem, só o primeiro', L().length > 1 && L().every(e => !/\s/.test(e.txt) && prim.some(p => e.txt === p || (e.txt.endsWith('…') && p.startsWith(e.txt.slice(0, -1))))), L().map(e => e.txt).join(', ') + ' · quadrado ' + q().toFixed(1) + ' px');
const cobre = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
ok('6. nomes não se cobrem', L().every((a, i) => L().every((b, j) => i === j || !cobre(a, b))));
const cs = S.chars.find(x => x.id === L()[0].cid), velho = cs.nome; cs.nome = 'Bartolomeuzinhoconstantinopolitano da Serra'; render(true); await w(400);
const longo = L().find(e => e.cid === cs.id); ok('7. nome comprido é cortado em 2 quadrados', longo && longo.txt.endsWith('…') && longo.w <= Math.max(34, q() * 2) + 1, longo && longo.txt);
cs.nome = velho; render(true); await w(300);
const m = document.getElementById('mapa'), larg = m.style.width; m.style.width = (d.mapa.w * 12) + 'px'; MAS.tok.desenhar && MAS.tok.desenhar(); await w(150);
ok('8. mapa pequeno fica só com a inicial', L().length === 0, L().length + ' etiquetas'); m.style.width = larg; MAS.tok.desenhar && MAS.tok.desenhar(); await w(200);
return R;
