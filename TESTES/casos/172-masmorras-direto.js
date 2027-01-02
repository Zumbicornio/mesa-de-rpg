/* Aba Masmorras do mestre (pedido de 02/01, tela: 390x844): abre direto na masmorra da sessão (ou na salva mexida por último), na tela grande com os
   botões embaixo, e o gerador fica em Mestre → Homebrew → Gerador de masmorras. Abrir a aba nunca marca a sessão sozinho. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clica = async (s, ms = 300) => { const b = $(s); if (!b) throw new Error('sem ' + s); b.click(); await w(ms); };
const aba = async k => { entrarAba(k); render(true); await w(400); }, cur = () => MAS.mt.cur(), larg = () => document.documentElement.scrollWidth <= innerWidth + 1;
/* como se o mestre tivesse acabado de abrir o QG: nada aberto na aba */
const reabre = async () => { await aba('inicio'); MAS.esquecer(); await aba('masmorras'); };
const poe = async (id, v) => { const e = $(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true})); await w(150); };
const mais = async () => { for (let k = 0; k < 2 && !$('.cel-menu'); k++) await clica('.cel-bts [data-cel="mais"]'); }; /* com a folha ⚙ aberta, o 1º toque só fecha */
const gera = async (nome, sem) => { await clica('[data-act="gen-ir"]'); await poe('#p-nome', nome); await poe('#p-semente', sem); await clica('[data-act="gerar"]', 600); if ($('[data-act="gerar"]')) await clica('[data-act="gerar"]', 600); };
try {
$$('button').find(b => b.textContent.trim() === 'Mestre').click(); await w(400);
await aba('masmorras');
ok('1. sem nenhuma salva: o exemplo, já na tela grande', innerWidth === 390 && !!$('.cel-mestre #mapa') && /^Exemplo: /.test($('.cel-topo h2').textContent) && $$('.cel-bts .cel-b').length === 5 && !$('[data-act="gerar"]'));
await clica('.cel-bts [data-cel="combate"]'); ok('2. folhas abrem sem a masmorra estar salva', !!$('.cel-folha')); await clica('.cel-bts [data-cel="rolagens"]'); ok('2b. rolagens: avisa que precisa salvar', /Salve a masmorra/.test($('.cel-folha').textContent));
await clica('[data-cel="fechar"]');

/* o gerador, em Mestre → Homebrew */
await clica('[data-act="gen-ir"]');
ok('3. "＋ Nova" leva ao gerador, em Mestre → Homebrew', S.aba === 'homebrew' && !!$('.sub-mestre') && $('.hb .subnav .on').textContent === 'Gerador de masmorras' && !!$('#p-tema') && !$('#mapa'));
ok('4. cabe na largura do celular', larg(), document.documentElement.scrollWidth);
await poe('#p-tema', 'floresta'); ok('5. as escolhas do formulário valem ali', !!$('#p-rios') && $('#p-andares').disabled); await poe('#p-tema', 'cripta');
await clica('[data-act="hb-catalogo"]'); ok('6. o Catálogo continua ao lado', !$('#p-tema') && !!$('.hb-legal')); await clica('[data-act="hb-masmorras"]'); ok('6b. e volta', $('#p-tema').value === 'cripta');
await poe('#p-nome', 'Cripta Um'); await poe('#p-semente', 'um'); await clica('[data-act="gerar"]', 600);
ok('7. gerar (o exemplo não pede confirmação) abre a aba Masmorras, na tela grande', S.aba === 'masmorras' && cur().nome === 'Cripta Um' && !!$('.cel-mestre #mapa') && !/Exemplo/.test($('.cel-topo h2').textContent));
await clica('.cel-topo [data-act="salvar"]', 700); const um = cur().id; ok('8. "Salvar" no alto', !!um && !$('.cel-topo [data-act="salvar"]'));
await gera('Cripta Dois', 'dois'); await clica('.cel-topo [data-act="salvar"]', 700); const dois = cur().id;

/* ao entrar na aba */
await reabre(); ok('9. sem sessão marcada: abre a salva mexida por último', cur() && cur().id === dois && !!$('.cel-mestre'), cur() && cur().nome);
ok('10. abrir a aba não marca a sessão nem mostra aos jogadores', !MAS.sessao() && !cur().publicada);
await mais(); await clica('.cel-menu [data-tab="salvas"]', 400); ok('11. Masmorras salvas: as duas', $$('.mas [data-act="abrir"]').length === 2);
await clica(`.mas [data-act="abrir"][data-id="${um}"]`, 500); await clica('.cel-eng'); await clica('.cel-folha [data-act="sessao"]', 900);
await mais(); await clica('.cel-menu [data-tab="salvas"]', 400); await clica(`.mas [data-act="abrir"][data-id="${dois}"]`, 500);
await aba('fichas'); await aba('masmorras'); ok('12. quem estava aberta continua aberta ao trocar de aba', cur().id === dois);
await reabre(); ok('13. com sessão marcada: abre a da sessão', cur().id === um && /🎲/.test($('.cel-topo h2').textContent), cur().nome); ok('13b. sem o aviso para abrir a masmorra que já está aberta', !$('[data-act="sessao-entrar"]'));

/* alterações não salvas: o gerador avisa */
await clica('.cel-eng'); await poe('.cel-folha [data-nome]', 'Cripta Um mexida'); await clica('[data-act="gen-ir"]'); await clica('[data-act="gerar"]', 400);
ok('14. masmorra com mudanças: pede confirmação antes de gerar outra', S.aba === 'homebrew' && /descartar/.test($('[data-act="gerar"]').textContent) && cur().id === um);
await aba('masmorras'); ok('15. voltando sem gerar, a masmorra e a mudança continuam lá', cur().id === um && cur().nome === 'Cripta Um mexida' && !!$('.cel-topo [data-act="salvar"]')); await clica('.cel-topo [data-act="salvar"]', 700);

/* montar à mão e o jogador */
await mais(); await clica('.cel-menu [data-act="gen-ir"]'); await clica('[data-act="mt-nova"]', 500); ok('16. montar à mão abre o editor na aba Masmorras', S.aba === 'masmorras' && !!MAS.mt.estado() && !!$('#mapa'));
$$('button').find(b => b.textContent.trim() === 'Jogador').click(); await w(400); S.aba = 'homebrew'; render(true); await w(200);
ok('17. o jogador não chega ao gerador', !$('[data-act="gerar"]') && !$('#p-tema') && !MESA_API.gerador());
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
