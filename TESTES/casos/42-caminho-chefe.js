/* Gerador de masmorras: o caminho mais curto da entrada até o chefe passa por pelo menos 80% das salas (pedido de 2026-12-15),
   em todos os temas e tamanhos, medido no desenho final (portas secretas fechadas). Também confere o tempo de geração. */
const R = {};
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const X = MAS.av, temas = Object.keys(MAS.av.temas ? MAS.av.temas() : {}).length ? Object.keys(MAS.av.temas()) : null;
const lista = temas || ['caverna', 'cripta', 'fortaleza', 'templo', 'esgoto', 'covil', 'arcana', 'floresta', 'pantano', 'montanha', 'ermos', 'cidade', 'mansao', 'estalagem', 'docas'];
const POR = 6, falhas = [], tempos = [];
let total = 0, piorPct = 1, pior = '';
for (const tema of lista) for (const tam of ['pequena', 'media', 'grande']){
  for (let k = 0; k < POR; k++){
    let d; const t0 = performance.now();
    try { d = X.gerar({tema, tamanho:tam, andares:1, nivel:3, jogadores:4, ritmo:'padrao', itens:'normal', semente:'cam-' + tema + '-' + tam + '-' + k}); }
    catch (e){ falhas.push(tema + '/' + tam + '/' + k + ': erro ' + e.message); continue; }
    tempos.push(performance.now() - t0); total++;
    const m = d.mapa, n = m.rooms.length, c = X.caminho(m), pct = c / n;
    if (pct < piorPct){ piorPct = pct; pior = tema + '/' + tam + '/' + k + ' (' + c + ' de ' + n + ')'; }
    if (c < Math.ceil(n * X.CAMINHO_MIN)) falhas.push(tema + '/' + tam + '/' + k + ': ' + c + ' de ' + n);
  }
}
ok('caminho até o chefe com 80% das salas em todos os temas e tamanhos', !falhas.length, total + ' masmorras; pior ' + Math.round(piorPct * 100) + '% em ' + pior + (falhas.length ? ' · falhas: ' + falhas.slice(0, 8).join(' | ') : ''));
tempos.sort((a, b) => a - b);
const med = tempos[Math.floor(tempos.length / 2)], max = tempos[tempos.length - 1];
ok('geração continua rápida', max < 3000, 'mediana ' + Math.round(med) + ' ms, máxima ' + Math.round(max) + ' ms');
/* masmorra de 2 andares: cada andar segue a regra até a escada (último cômodo do andar) */
const d2 = X.gerar({tema:'caverna', tamanho:'media', andares:2, nivel:3, jogadores:4, ritmo:'padrao', itens:'normal', semente:'cam-andares'});
const ands = d2.andares || [{mapa:d2.mapa}];
ok('cada andar também segue a regra', ands.every(a => X.caminho(a.mapa) >= Math.ceil(a.mapa.rooms.length * X.CAMINHO_MIN)), ands.map(a => X.caminho(a.mapa) + '/' + a.mapa.rooms.length).join(', '));
return R;
