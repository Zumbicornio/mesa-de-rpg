/* "O que fazer agora" na ficha do jogador (tela: 390x844): vez, testes pedidos, concentração, recusas, pendências, efeitos e recursos zerados. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const verComo = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const ks = () => $$('.agora li').map(l => l.dataset.k).join(','), tem = k => $(`.agora li[data-k="${k}"]`), txt = k => (tem(k) || {}).textContent || '';
const abre = async () => { abrirFicha(a.id); await w(250); };
localStorage.removeItem('mesa-recusa-vista');
S.aprov = 'imediata';

await verComo('Jogador');
const meus = S.chars.filter(c => c.ownerId === S.myId), a = meus.find(c => (derive(c).magia || {}).slots) || meus[0], b = meus.find(c => c !== a), mid = 'm-agora';
if (!a || !b){ ok('0. duas fichas do jogador', false); return R; }
await changeEstado(a, e => { e.espacos = []; e.recursos = {}; e.pacto = 0; }); await abre();
ok('1. sem nada pendente: linha discreta', !!$('.agora.vazio') && /Nada pendente/.test($('.agora').textContent), ks());

/* combate */
await verComo('Mestre');
cmbIniciar(mid, [a, b].map(x => ({charId:x.id, nome:x.nome, bonus:0})), [{nome:'Ogro', bonus:0}], {}); await w(200);
ok('2. mestre não tem o quadro', (abrirFicha(a.id), await w(200), !$('.agora')));
await verComo('Jogador'); await abre();
ok('3. iniciativa no quadro, com botão', !!(tem('iniciativa') && tem('iniciativa').querySelector(`[data-act="cmb-ini"][data-id="${a.id}"]`)), ks());
ok('4. o topo só fica com o alerta do outro personagem', $$('.cmb-alerta [data-act="cmb-ini"]').map(x => x.dataset.id).join() === b.id);
entrarAba('loja'); render(true); await w(200);
ok('5. em outra aba, os dois alertas no topo', $$('.cmb-alerta [data-act="cmb-ini"]').length === 2 && !$('.agora'));
[[a, 15], [b, 20]].forEach(([c, t]) => registrarRolagem({charId:c.id, nome:c.nome, rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true));
const vez = async id => { const d = JSON.parse(JSON.stringify(CMB.docs[mid])); d.mons.forEach(m => { m.total = 1; }); d.vez = id; d.rodada = 2; cmbSalvar(mid, d); await abre(); };
await vez('pj:' + a.id); ok('6. é a sua vez, em primeiro', ks().startsWith('vez') && /rodada 2/i.test(txt('vez')) && !tem('proximo'), ks());
await vez('pj:' + b.id); ok('7. você é o próximo, com quem joga agora', !tem('vez') && txt('proximo').includes(b.nome), txt('proximo'));
await vez('m:' + 'x'); ok('8. vez de ninguém da fila: nada', !tem('vez') && !tem('proximo'));
await vez(CMB.docs[mid].mons[0].id); ok('9. depois do último, volta ao primeiro (só o outro é o próximo)', !tem('proximo') && !tem('vez'), ks());

/* aceite: o mestre pede Percepção */
await verComo('Mestre'); cmbPedir(mid, {alvos:[a.id], chave:'per:percepcao', rot:'Percepção', cd:12}); await w(200);
await verComo('Jogador'); await abre();
const bt = tem('pedido') && tem('pedido').querySelector('[data-act="cmb-pedido"]');
ok('10. teste pedido aparece com o botão de rolar', !!bt && /Percepção/.test(txt('pedido')), txt('pedido'));
ok('11. não se repete no topo', !$('.cmb-alerta [data-act="cmb-pedido"]'));
ok('12. botão fica na primeira tela do celular', !!bt && bt.getBoundingClientRect().bottom < innerHeight, bt && Math.round(bt.getBoundingClientRect().bottom) + ' px');
const rola = async b => { if (b) b.click(); await w(400); const n = $$('.rol-esc button').find(x => /normal/i.test(x.textContent)); if (n) n.click(); await w(400); };
await rola(bt);
ok('13a. o botão rola Percepção de verdade', rolFeed().some(r => r.pedido === CMB.docs[mid].pedido.id && r.charId === a.id && r.dados), ks());
ok('13b. depois de rolar, some', !tem('pedido'), ks());

/* concentração, pelo botão do quadro de verdade */
await verComo('Mestre');
EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', lembrete:'+1d4 em ataques e resistências', origem:{id:'pj:' + a.id, nome:a.nome}, conc:{charId:a.id, nome:a.nome}, dur:{tipo:'rodadas', n:10}}, [{tipo:'pj', id:a.id, nome:a.nome}]);
EF.aplicar({tipo:'condicao', k:'envenenado', nome:'Envenenado', ico:'🤢', dur:{tipo:'indefinida'}}, [{tipo:'pj', id:a.id, nome:a.nome}]); await w(200);
await verComo('Jogador'); await changeEstado(a, e => { e.concPend = {cd:10, dano:8, at:Date.now()}; }); await abre();
ok('14. concentração pendente no quadro e fora do topo', /CD 10/.test(txt('conc')) && !$('.conc-alerta'), ks());
await rola(tem('conc') && tem('conc').querySelector('button'));
ok('15. rolar pelo quadro funciona e o item some', !tem('conc') && rolFeed().some(r => String(r.pedido || '').startsWith('conc:' + a.id)), ks());
ok('16. efeitos ativos, com lembrete, e a concentração', /Envenenado/.test(txt('efeitos')) && /\+1d4/.test(txt('efeitos')) && /Concentrando em Bênção/.test(txt('efeitos')), txt('efeitos'));
const chip = tem('efeitos') && tem('efeitos').querySelector('[data-efa="det"]'); if (chip) chip.click(); await w(250);
ok('17. tocar no efeito abre o detalhe', !!$('.ef-modal')); const fe = $('.ef-modal [data-efa="fechar"]'); if (fe) fe.click(); await w(200);

/* pedidos */
const ped = o => store.addRequest({id:'q' + Math.random().toString(36).slice(2), charId:a.id, charNome:a.nome, type:'nota', payload:{texto:'Deve 5 PO ao ferreiro'}, motivo:'', by:S.myId, at:nowIso(), status:'pendente', ...o});
await ped({}); await ped({status:'rejeitado', motivoRejeicao:'Combine comigo <antes>', resolvedAt:nowIso(), payload:{texto:'Ganhou um castelo'}});
await ped({status:'rejeitado', motivoRejeicao:'antigo', resolvedAt:new Date(Date.now() - 9 * 864e5).toISOString()}); await w(200); await abre();
ok('18. mudança esperando o mestre', /1 mudança esperando o mestre: .*ferreiro/.test(txt('pendente')), txt('pendente'));
ok('19. não repete em "Aguardando aprovação" nem no aviso de lote', !/Aguardando aprovação/.test($('#app').textContent) && !$('.lote-aviso'));
ok('20. recusa recente com o motivo; a de 9 dias não', $$('.agora li[data-k="recusado"]').length === 1 && /castelo.*Combine comigo <antes>/.test(txt('recusado')), txt('recusado'));

/* recursos */
const dm = derive(a).magia;
if (dm && dm.slots){ const n1 = dm.slots[0]; await changeEstado(a, e => { e.espacos = [n1]; }); await abre();
  ok('21. espaços zerados', /sem (espaços de 1º círculo|nenhum espaço)/i.test(txt('zerado')) || dm.slots.filter(x => x > 0).length === 1 && /1º/.test(txt('zerado')), txt('zerado')); }
else ok('21. ficha com espaços de magia', false);
const rs = classRes(b)[0];
if (rs){ await changeEstado(b, e => { e.recursos = {[rs.k]:rs.total}; }); abrirFicha(b.id); await w(200); ok('22. recurso zerado', txt('zerado').includes(rs.nome), txt('zerado')); await abre(); } else ok('22. ficha com recursos', false);

/* celular: três itens e "ver mais" */
const visiveis = () => $$('.agora li').filter(l => l.offsetHeight > 0).length, tot = $$('.agora li').length;
ok('23. no celular, três itens', tot > 3 && visiveis() === 3, visiveis() + ' de ' + tot);
$('.agora-mais').click(); await w(200); ok('24. "ver mais" mostra tudo e continua aberto ao redesenhar', (render(true), visiveis()) === tot);
ok('25. cabe na largura', document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollWidth + ' px');
tem('recusado').querySelector('[data-agora="recusa"]').click(); await w(200); ok('26. "Entendi" tira a recusa', !tem('recusado') && !!tem('pendente'));
/* volta a vez para a foto */
await vez('pj:' + a.id); window.scrollTo(0, 0);
/* ficha de outro jogador: sem quadro */
const outra = S.chars.find(c => c.ownerId !== S.myId);
if (outra && canSee(outra)){ abrirFicha(outra.id); await w(200); ok('27. ficha de outro: sem quadro', !$('.agora')); await abre(); } else R['27. ficha de outro'] = 'INFO · sem ficha de outro na demonstração';
return R;
