/* Importar mapa Universal VTT (DOCUMENTOS/melhorias-masmorras.md, Parte 4, fase 1): arquivo montado aqui (20 × 15 quadrados de 50 px,
   2 luzes, 3 paredes, 1 porta). Resumo antes de importar, grade do tamanho do arquivo, imagem alinhada e como fundo, luzes com alcance,
   sem luzes, sem imagem, arquivo inválido, sem grade, grande demais, aviso com planta desenhada e Desfazer. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clicar = async (sel, ms = 300) => { const b = $(sel); if (b) b.click(); await w(ms); return !!b; };
const cur = () => MAS.mt.cur(), A = () => MAS.mtImg.atual(), barra = () => $('.mt-barra').textContent;
const espera = async f => { for (let k = 0; k < 80 && !f(); k++) await w(100); };
const c = document.createElement('canvas'); c.width = 1000; c.height = 750; { const x = c.getContext('2d'); x.fillStyle = '#c8bfa8'; x.fillRect(0, 0, 1000, 750); x.fillStyle = '#e00'; x.fillRect(0, 0, 50, 50); }
const png = c.toDataURL('image/png').split(',')[1];
const vtt = (extra = {}) => ({format:0.3, resolution:{map_origin:{x:0, y:0}, map_size:{x:20, y:15}, pixels_per_grid:50},
  line_of_sight:[[{x:1, y:1}, {x:5, y:1}], [{x:5, y:1}, {x:5, y:6}], [{x:8, y:2}, {x:8, y:9}]], portals:[{position:{x:5, y:3.5}, bounds:[{x:5, y:3}, {x:5, y:4}], closed:true}],
  lights:[{position:{x:3.5, y:2.5}, range:6, intensity:1, color:'ffeccd8b', shadows:true}, {position:{x:10, y:10}, range:3, intensity:1, color:'ffffffff', shadows:true}], image:png, ...extra});
const arquivo = (obj, nome = 'cripta.dd2vtt') => new File([typeof obj === 'string' ? obj : JSON.stringify(obj)], nome, {type:''});
const ler = async (obj, nome) => { await MAS.mtImg.vtt(arquivo(obj, nome)); await w(300); };
try {
entrarAba('masmorras'); render(true); await w(500);
await clicar('[data-act="gen-ir"]'); await clicar('[data-act="mt-nova"]'); if (!MAS.mt.estado()) await clicar('[data-act="mt-nova"]');
const W0 = cur().mapa.w, H0 = cur().mapa.h;
ok('0. botão "📦 Importar mapa VTT" na barra, aceita qualquer arquivo (o celular não esconde .dd2vtt)', !!$('[data-vtt-file]') && !$('[data-vtt-file]').getAttribute('accept'));

/* 1. resumo */
await ler(vtt());
const t1 = $('.mt-vtt') ? $('.mt-vtt').textContent : '';
ok('1a. resumo: tamanho, luzes, paredes e portas', /20 × 15 quadrados/.test(t1) && /30 × 22,5 m/.test(t1) && /50 px por quadrado/.test(t1) && /2 luzes/.test(t1) && /3 paredes e 1 porta/.test(t1), t1.slice(0, 160));
ok('1b. mostra o tamanho do arquivo e o da imagem leve, e que o original não é guardado', /o arquivo tem \d+ KB/.test(t1) && /imagem leve \(cerca de \d+ KB\)/.test(t1) && /não é enviado nem guardado/.test(t1));
ok('1c. opções de luzes e fundo ligadas; nada muda antes de importar', $('[data-vtt="luzes"]').checked && $('[data-vtt="fundo"]').checked && cur().mapa.w === W0);
ok('1d. paredes e portas do arquivo: opção ligada e a dica de sugerir a planta depois', !!$('[data-vtt="paredes"]') && $('[data-vtt="paredes"]').checked && /O arquivo não traz as salas/.test(t1));

/* 2. importar */
await clicar('[data-act="mt-vtt-ok"]'); await espera(() => !$('.mt-vtt') && cur().mapa.w !== W0); await w(600);
const m2 = cur().mapa;
ok('2a. a grade fica 20 × 15 + borda = 22 × 17, alinhada', m2.w === 22 && m2.h === 17 && m2.alinhada && !$('.mt-vtt'), `${m2.w}×${m2.h}`);
ok('2b. a imagem cobre os quadrados 1 a 20 (1 quadrado da imagem = 1 do mapa)', A() && Math.abs(A().larg - 20) < .01 && A().dx === 1 && A().dy === 1, JSON.stringify(A() && [A().larg, A().dx, A().dy]));
ok('2c. luzes no quadrado certo, com alcance (metade plena, metade penumbra)', JSON.stringify(m2.luzes) === JSON.stringify([{x:4, y:3, b:3, f:3}, {x:11, y:11, b:2, f:1}]), JSON.stringify(m2.luzes));
ok('2d. a imagem vira fundo do mapa', !!m2.fundo && A().fundo, JSON.stringify(m2.fundo && {...m2.fundo, url:undefined}));
ok('2e. aviso rápido do que entrou', /Mapa importado: 20 × 15 quadrados, 2 luzes/.test(($('#toast') || {}).textContent || ''), ($('#toast') || {}).textContent);
await clicar('[data-act="mt-desfazer"]', 400);
ok('2f. Desfazer volta o tamanho e tira as luzes e o fundo que entrou', cur().mapa.w === W0 && !cur().mapa.luzes && !cur().mapa.fundo, `${cur().mapa.w}`);

/* 3. sem as luzes */
await ler(vtt());
$('[data-vtt="luzes"]').click(); await w(200); $('[data-vtt="fundo"]').click(); await w(200);
ok('3a. sem a imagem como fundo, o tamanho guardado é só dos dados', /só os dados/.test($('.mt-vtt').textContent));
await clicar('[data-act="mt-vtt-ok"]'); await espera(() => !$('.mt-vtt')); await w(500);
ok('3b. desligando as luzes e o fundo: sem luzes, sem fundo', cur().mapa.w === 22 && !cur().mapa.luzes && !cur().mapa.fundo, JSON.stringify(cur().mapa.luzes));
await clicar('[data-act="mt-desfazer"]', 400);

/* 4. sem imagem */
await clicar('[data-act="mt-img-tirar"]');
await ler(vtt({image:undefined}), 'so-planta.uvtt');
ok('4a. sem imagem: avisa e não oferece fundo', /O arquivo não traz imagem/.test($('.mt-vtt').textContent) && !$('[data-vtt="fundo"]'));
await clicar('[data-act="mt-vtt-ok"]'); await espera(() => !$('.mt-vtt')); await w(400);
ok('4b. sem imagem: grade 22 × 17 e luzes, sem imagem de referência', cur().mapa.w === 22 && cur().mapa.h === 17 && (cur().mapa.luzes || []).length === 2 && !A(), `${cur().mapa.w}×${cur().mapa.h}`);
await clicar('[data-act="mt-desfazer"]', 400);
ok('4c. Desfazer volta', cur().mapa.w === W0);

/* 5. arquivos ruins */
await ler('isto não é json', 'x.dd2vtt');
ok('5a. arquivo que não é VTT: aviso, nada muda', /não é um mapa Universal VTT/.test(barra()) && !$('.mt-vtt') && cur().mapa.w === W0);
await ler({format:0.3, image:png}, 'x.dd2vtt');
ok('5b. sem o tamanho da grade: aviso', /não diz o tamanho da grade/.test(barra()) && !$('.mt-vtt'));
await ler(vtt({resolution:{map_origin:{x:0, y:0}, map_size:{x:150, y:20}, pixels_per_grid:50}}), 'grande.dd2vtt');
ok('5c. maior que 134 × 94: aviso, nada muda', /150 × 20 quadrados e não cabe/.test(barra()) && cur().mapa.w === W0);

/* 6. origem deslocada e aviso com planta */
await ler(vtt({resolution:{map_origin:{x:2, y:1}, map_size:{x:20, y:15}, pixels_per_grid:50}, lights:[{position:{x:5.5, y:3.5}, range:4}]}));
await clicar('[data-act="mt-vtt-ok"]'); await espera(() => !$('.mt-vtt')); await w(500);
ok('6a. map_origin desloca só as luzes (a imagem começa no canto)', A().dx === 1 && JSON.stringify(cur().mapa.luzes) === JSON.stringify([{x:4, y:3, b:2, f:2}]), JSON.stringify(cur().mapa.luzes));
await clicar('[data-act="mt-ferr"][data-f="sala"]');
await MAS.mt.estado(); { const m = cur().mapa; m.rooms.push({x:2, y:2, w:3, h:3, rid:'rteste'}); }
await ler(vtt());
await clicar('[data-act="mt-vtt-ok"]', 600);
ok('6b. com planta desenhada, o primeiro Importar só avisa', !!$('.mt-vtt') && /será apagada/.test(barra()) && cur().mapa.rooms.length === 1);
await clicar('[data-act="mt-vtt-ok"]'); await espera(() => !$('.mt-vtt')); await w(500);
ok('6c. o segundo importa', !$('.mt-vtt') && cur().mapa.rooms.length === 0 && cur().mapa.w === 22);
} catch (e) { R.erro = String(e && e.stack || e); }
return R;
