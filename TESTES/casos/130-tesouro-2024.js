/* Tesouro das masmorras pelas tabelas do livro do mestre de 2024 (pedido de 26/12, livro trocado pelo usuário):
   covil do chefe com o valor total de 2024 pelo nível (2d4 × 100 PO; 8d10 × 100; 8d8 × 1.000; 6d10 × 10.000), dividido em moedas, gemas, obras de
   arte e barras de comércio; itens mágicos pelo dado do covil (1d4 − 1, 1d3, 1d4, 1d6) e raridade pela tabela de 2024 (níveis 1–4 podem dar raro,
   17–20 só raro ou mais); gemas e obras de arte nas faixas de 2024 (arte de 7.500 PO nova). */
const R = {}, ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
try {
const num = s => parseInt(String(s).replace(/\./g, ''), 10) || 0;
const valor = tes => { let v = 0; String(tes.moedas || '').replace(/(\d[\d.]*)\s*(PO|PL)\b/g, (t, n, k) => { v += num(n) * (k === 'PL' ? 10 : 1); return t; });
  (tes.itens || []).forEach(it => { const m = /^(?:(\d+)× )?.*\((\d[\d.]*) PO( cada)?\)$/.exec(it); if (m) v += num(m[2]) * (m[3] ? +m[1] || 1 : 1); }); return v; };
const magicos = tes => (tes.itens || []).filter(it => / · (comum|incomum|raro|muito raro|lendário)$/.test(it));
const FAIXA = {3:[200, 800, 3], 8:[800, 8000, 3], 13:[8000, 64000, 4], 18:[60000, 600000, 6]};
const res = {}, gemas = new Set(), arte7500 = [], barras = [];
for (const [nivel, [lo, hi, maxItens]] of Object.entries(FAIXA)){
  const L = res[nivel] = {val:[], itens:[], rar:new Set()};
  for (let k = 0; k < 24; k++){
    const d = MAS.av.gerar({tema:'cripta', tamanho:'pequena', andares:1, nivel:+nivel, jogadores:4, ritmo:'padrao', itens:'normal', semente:'tes-2024-' + nivel + '-' + k, nome:''});
    const s = (d.salas || []).find(x => x.tipo === 'chefe' && x.tesouro); if (!s) continue;
    L.val.push(valor(s.tesouro)); const mg = magicos(s.tesouro); L.itens.push(mg.length); mg.forEach(it => L.rar.add(it.split(' · ').pop()));
    (s.tesouro.itens || []).forEach(it => { const g = /^(.+) \((10|50|100|500|1\.000|5\.000) PO\)$/.exec(it); if (g && !/ · /.test(it) && !/^(\d+× )?Barra de/.test(it)) gemas.add(g[1]); if (/\(7\.500 PO\)$/.test(it)) arte7500.push(it); if (/^(\d+× )?Barra de/.test(it)) barras.push(it); });
  }
  ok(`1.${nivel}. nível ${nivel}: o covil vale entre ${lo.toLocaleString('pt-BR')} e ${hi.toLocaleString('pt-BR')} PO (moedas, gemas, arte e barras)`, L.val.length >= 20 && L.val.every(v => v >= lo && v <= hi), L.val.length + ' covis; ' + Math.min(...L.val) + '–' + Math.max(...L.val));
  ok(`2.${nivel}. nível ${nivel}: até ${maxItens} itens mágicos no covil (Normal)`, L.itens.every(n => n >= 0 && n <= maxItens), L.itens.join(','));
}
ok('3a. níveis 1–4: nada muito raro nem lendário', !res[3].rar.has('muito raro') && !res[3].rar.has('lendário'), [...res[3].rar].join(', '));
ok('3b. níveis 17–20: só raro, muito raro ou lendário', [...res[18].rar].every(r => ['raro', 'muito raro', 'lendário'].includes(r)) && res[18].rar.size >= 2, [...res[18].rar].join(', '));
ok('3c. níveis 1–4 com média de itens perto de 1,5 (1d4 − 1)', (a => a >= .8 && a <= 2.2)(res[3].itens.reduce((s, n) => s + n, 0) / res[3].itens.length), (res[3].itens.reduce((s, n) => s + n, 0) / res[3].itens.length).toFixed(2));
const G2024 = ['Azurita','Ágata listrada','Quartzo azul','Ágata-olho','Hematita','Lápis-lazúli','Malaquita','Ágata musgo','Obsidiana','Rodocrosita','Olho de tigre','Turquesa','Heliotrópio','Cornalina','Calcedônia','Crisoprásio','Citrino','Jaspe','Pedra-da-lua','Ônix','Quartzo','Sardônica','Quartzo rosa estrelado','Zircão','Âmbar','Ametista','Crisoberilo','Coral','Granada','Jade','Azeviche','Pérola','Espinélio','Turmalina','Alexandrita','Água-marinha','Pérola negra','Espinélio azul','Peridoto','Topázio','Opala negra','Safira azul','Esmeralda','Opala de fogo','Opala','Rubi-estrela','Safira-estrela','Safira amarela','Safira negra','Diamante','Jacinto','Rubi'];
const outros = [...gemas].filter(g => !G2024.includes(g) && !/^(Cálice|Estatueta|Pulseira|Espelho|Castiçal|Fivela|Pente|Miniatura|Coroa|Tapeçaria|Leque|Vaso|Caneca|Mapa|Ídolo|Taça|Máscara|Relicário|Ampulheta|Sino|Cinto|Anel|Tiara|Espada|Globo|Livro|Estátua|Cetro|Trono|Relógio)/.test(g));
ok('4a. as gemas são as das faixas de 2024', gemas.size >= 10 && !outros.length, outros.join(', ') || gemas.size + ' pedras diferentes');
ok('4b. nos níveis altos aparecem obras de arte de 7.500 PO e barras de comércio', arte7500.length >= 1 && barras.length >= 1, arte7500.length + ' de 7.500 PO; ' + barras.length + ' barras');
} catch (e){ R['ERRO'] = 'FALHA · ' + (e && e.stack || e); }
return R;
