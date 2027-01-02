/* Conjurar no celular (tela: 390x844): o quadro abre como pop-up por cima da ficha, e a lista fica no mesmo ponto ao fechar. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Mestre').click(); await w(300);
ok('0. tela de celular', innerWidth <= 720, innerWidth + 'x' + innerHeight);
const c = S.chars.find(x => derive(x).magia);
const nomes = Object.values(SPELLS).filter(m => +m.circ <= 1).slice(0, 30);
c.magias = [...nomes.map((m, i) => ({id:'x' + i, nome:m.nome, circ:+m.circ, prep:true})), {id:'z', nome:'Marca do Caçador', circ:1, prep:true}];
await changeEstado(c, e => { e.espacos = []; });
MESA_API.abrirFicha ? MESA_API.abrirFicha(c.id) : 0; await w(300); $('.cel-pe [data-fcel="magias"]').click(); await w(200); /* cada parte da ficha tem o seu botão (caso 162) */
const bt = () => [...document.querySelectorAll('[data-act="conj-abrir"]')].find(b => b.dataset.n === 'Marca do Caçador');
ok('1. a ficha tem o botão da magia', !!bt());
const abrir = async () => { bt().scrollIntoView({block:'center'}); await w(100); bt().click(); await w(200); };
await abrir(); const y = scrollY;
ok('2. a lista está rolada para baixo', y > 300, 'rolagem ' + Math.round(y));
const inteiro = () => { const q = $('.conj-q'); if (!q) return false; const r = q.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; };
ok('3. o quadro aparece inteiro na tela', inteiro(), JSON.stringify($('.conj-q').getBoundingClientRect()));
const noTopo = (x, yy) => { const e = document.elementFromPoint(x, yy); return !!(e && e.closest('.conj-fundo')); };
ok('4. cobre a tela toda, inclusive o topo e a barra de abas', noTopo(195, 5) && noTopo(195, innerHeight - 5) && noTopo(5, 420));
const b = $('[data-act="conj-ok"]').getBoundingClientRect();
ok('5. Conjurar está ao alcance e grande para o toque', document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === $('[data-act="conj-ok"]') && b.height >= 44, Math.round(b.height) + ' px');
$('.conj-q b').click(); await w(100);
ok('6. tocar dentro do quadro não fecha', !!$('.conj-q'));
$('[data-conj="gastar"]').click(); await w(200);
ok('7. mudar opção mantém aberto', inteiro() && S.conj && S.conj.gastar === false);
$('.conj-fundo').click(); await w(200);
ok('8. tocar fora fecha e a lista continua no mesmo ponto', !$('.conj-q') && Math.abs(scrollY - y) < 3, Math.round(y) + ' → ' + Math.round(scrollY));
await abrir(); $('[data-act="conj-nao"]').click(); await w(200);
ok('9. Cancelar fecha', !$('.conj-q'));
await abrir(); const n0 = rolFeed().length, y2 = scrollY; $('[data-act="conj-ok"]').click(); await w(500);
ok('10. Conjurar registra, gasta o espaço e fecha', rolFeed().length > n0 && !$('.conj-q') && (est(S.chars.find(x => x.id === c.id)).espacos[0] || 0) === 1, 'lista ' + Math.round(y2) + ' → ' + Math.round(scrollY));

/* jogador, na aba Ataques da masmorra, com o mapa preso no topo */
const verComo = async q => { [...document.querySelectorAll('button')].find(x => x.textContent.trim() === q).click(); await w(500); };
entrarAba('masmorras'); render(true); await w(500);
{ const g = document.querySelector('.cel-eng[aria-expanded="false"]'); if (g){ g.click(); await w(250); } } /* no celular o exemplo se salva pelo ⚙ */
[...document.querySelectorAll('button')].find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
{ const b = document.querySelector('.mesa.cel [data-cel="opcoes"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } document.querySelector('[data-act="sessao"]').click(); await w(800);
const meu = S.chars.find(x => x.ownerId === 'demo-jogador'); meu.classe = 'druida'; meu.magias = c.magias;
await verComo('Jogador'); entrarAba('masmorra'); render(true); await w(500);
const ver = $('[data-act="ver"]'); if (ver){ ver.click(); await w(800); }
const aba = $('.cel-barra [data-cel="magias"]'); /* tela do jogador no celular (mesa-celular.js) */ if (aba){ aba.click(); await w(400); }
ok('11. a ficha da masmorra tem o botão da magia', !!bt() && !!bt().closest('.mas-ficha') && !!$('.mapwrap'));
if (bt()){
  await w(3000); await abrir(); const y3 = scrollY;
  ok('12. na masmorra o quadro aparece inteiro, por cima do mapa e das abas', inteiro() && noTopo(195, 5) && noTopo(195, 200) && noTopo(195, innerHeight - 5), 'rolagem ' + Math.round(y3));
}
return R;
