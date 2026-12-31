/* "Completar a ficha" (tela: 390x844): o que falta preencher, botões que abrem o formulário certo, pedidos esperando o mestre, mestre e Início. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const verComo = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
const li = k => $(`.agora-comp li[data-k="${k}"]`), txt = k => ((li(k) || {}).textContent || '').replace(/\s+/g, ' ');
const ks = () => $$('.agora-comp li').map(l => l.dataset.k).join(','), bot = (k, r) => [...((li(k) || document.createElement('i')).querySelectorAll('button'))].find(b => b.textContent.includes(r));
S.aprov = 'imediata';
await verComo('Jogador');
const [A, B] = S.chars.filter(c => c.ownerId === S.myId);
const salva = async (c, o) => { await store.saveCharacter({...JSON.parse(JSON.stringify(S.charsRaw.find(x => x.id === c.id) || c)), ...o}); await w(200); };
const nomes = (n, q) => Object.values(SPELLS).filter((s, i, L) => +s.circ === n && L.indexOf(s) === i).slice(0, q).map((s, i) => ({id:'g' + n + i, nome:s.nome, circ:n, prep:true, extra:false}));
const arma = n => S.chars.find(x => x.id === A.id).armas;

const parte = async k => { const b = $(`.cel-pe [data-fcel="${k}"]`); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); await w(150); }; /* celular: cada parte da ficha tem o seu botão (caso 162) */
/* aceite: Mago nível 5 com 3 truques e 6 preparadas */
await salva(A, {classe:'mago', nivel:5, subclasse:'Evocador', ordem:'', magias:[...nomes(0, 3), ...nomes(1, 4), ...nomes(2, 2)], armas:[], retrato:''});
abrirFicha(A.id); await w(250);
ok('1. aceite: truque', /Falta 1 truque \(3\/4\)/.test(txt('truques')), txt('truques'));
ok('2. aceite: preparadas', /Faltam 3 magias preparadas \(6\/9\)\. Você pode escolher do 1º ao 3º círculo/.test(txt('preparadas')), txt('preparadas'));
ok('3. contagem por círculo', /1º: 4 · 2º: 2 · 3º: 0/.test(txt('preparadas')));
ok('4. mago sem arma não é pendência; imagem é opcional; aberto na ficha do dono', !li('arma') && !!bot('opcional', 'imagem') && $('.agora-comp').open, ks());
ok('5. cabe na largura do celular', document.documentElement.scrollWidth <= innerWidth);
bot('preparadas', 'Aprender').click(); await w(700);
let f = $('form[data-form="acao"]'), sel = f.elements.nome, ops = () => [...$('form[data-form="acao"]').elements.nome.options].slice(1).map(o => SPELLS[ruleKey(o.value)]);
ok('6. abre "Aprender magia" só com 1º a 3º círculo do Mago', f.dataset.type === 'magia_nova' && sel.tagName === 'SELECT' && ops().length > 5 && ops().every(s => s.circ >= 1 && s.circ <= 3 && (MESA_MAGIAS_CLASSES[s.en] || '').includes('mago')), ops().length + ' magias');
ok('7. sem as que já estão na ficha', !ops().some(s => S.chars.find(x => x.id === A.id).magias.some(m => m.nome === s.nome)));
/* a tela desliza até o formulário com animação: espera terminar (até 4 s), porque com o computador carregado ela demora mais */
for (let i = 0; i < 40 && f.getBoundingClientRect().top >= innerHeight; i++) await w(100);
{ const r = f.getBoundingClientRect(); ok('8. o formulário aparece na tela', r.top < innerHeight && r.bottom > 0, Math.round(r.top) + ' px'); }
const m3 = ops().find(s => s.circ === 3); sel.value = m3.nome; sel.dispatchEvent(new Event('change', {bubbles:true})); await w(100);
ok('9. escolher a magia acerta o círculo', f.elements.circ.value === '3');
f.querySelector('button.btn.pri:not([data-act])').click(); await w(400);
ok('11. a pedida sai da lista', !ops().some(s => s.nome === m3.nome));
await parte(''); ok('10. pedido enviado: falta menos uma, com aviso', /Faltam 2 magias preparadas \(6\/9, 1 esperando o mestre\)/.test(txt('preparadas')), txt('preparadas'));
bot('truques', 'Escolher').click(); await w(300);
ok('12. botão de truque lista só truques', ops().length > 3 && ops().every(s => s.circ === 0) && $('form[data-form="acao"]').elements.circ.value === '0');
f = $('form[data-form="acao"]'); f.elements.nome.value = ops()[0].nome; f.elements.nome.dispatchEvent(new Event('change', {bubbles:true})); f.querySelector('button.btn.pri:not([data-act])').click(); await w(400);
const bt = $('[data-act="mag-todas"]'); if (bt) bt.click(); await w(200); ok('14. "Digitar outra" volta ao campo livre', !!bt && $('form[data-form="acao"]').elements.nome.tagName === 'INPUT');
await parte(''); ok('13. tudo pedido: "esperando o mestre", não pendência', !li('truques') && /Esperando o mestre: Truques/.test(txt('espera')), ks());
$('.agora-comp summary').click(); await w(50); render(true); await w(100); ok('15. recolhido continua recolhido ao redesenhar', !$('.agora-comp').open); $('.agora-comp summary').click(); await w(50);

/* mestre */
await verComo('Mestre'); abrirFicha(A.id); await w(250);
ok('16. o mestre vê as mesmas pendências, recolhidas', !!li('preparadas') && !$('.agora-comp').open && !li('opcional'), ks());
entrarAba('inicio'); render(true); await w(250);
const cart = $(`.ini-pj[data-id="${A.id}"] .ini-falta`); ok('17. resumo no Início', !!cart && /faltam 3 magias grátis da escola e 2 magias/.test(cart.textContent), cart && cart.textContent);

/* guerreiro: armas, munição, maestria, subclasse, estilo */
await salva(B, {classe:'guerreiro', nivel:3, subclasse:'', maestrias:[], talentos:[], armas:[], armadura:'nenhuma', inventario:[], magias:[]});
await verComo('Jogador'); abrirFicha(B.id); await w(250);
ok('18. guerreiro: subclasse, estilo, maestria e arma', ['subclasse', 'estilo', 'maestria', 'arma'].every(k => li(k)) && !li('truques') && /Faltam 3 tipos de arma/.test(txt('maestria')) && !!bot('opcional', 'armadura'), ks());
for (const [k, r, t] of [['estilo', 'Escolher', 'estilo'], ['maestria', 'Escolher', 'maestria'], ['arma', 'Adicionar', 'arma_add'], ['subclasse', 'Escolher', 'subclasse']]){ await parte(''); bot(k, r).click(); await w(200); ok('19. botão abre: ' + t, $('form[data-form="acao"]').dataset.type === t && !!$('form[data-form="acao"] button.btn.pri')); }
f = $('form[data-form="acao"]'); f.elements.subclasse.value = [...f.elements.subclasse.options][1].value; const sb = f.elements.subclasse.value; f.querySelector('button.btn.pri:not([data-act])').click(); await w(400);
await parte(''); const ped = myRequests().find(i => i.type === 'subclasse'); ok('20. subclasse vira pedido', !!ped && !li('subclasse') && /Subclasse/.test(txt('espera')), ped && describe(ped.type, ped.payload, B));
await verComo('Mestre'); await approve(ped ? S.chars.find(x => x.id === B.id).ownerId : '', ped && ped.id); await w(300);
ok('21. aprovada entra na ficha', S.chars.find(x => x.id === B.id).subclasse === sb, sb);
const arco = {id:'arc', ...JSON.parse(JSON.stringify(WEAPONS.arco_curto)), base:'arco_curto', nome:'Arco curto', bonus:0};
await salva(B, {armas:[arco]}); await verComo('Jogador'); abrirFicha(B.id); await w(250);
ok('22. arco sem flechas', /Sem flechas para Arco curto/.test(txt('municao:Arco curto')) && !li('arma'), ks());
await salva(B, {inventario:[{nome:'Flechas', qtd:20, obs:'', municao:true}]}); abrirFicha(B.id); await w(250); ok('23. com flechas, some', !li('municao:Arco curto'), ks());
await changeEstado(S.chars.find(x => x.id === B.id), e => { e.municao = {flechas:20}; }); await w(200); abrirFicha(B.id); await w(200); ok('24. flechas gastas, volta', !!li('municao:Arco curto'));

/* aba Masmorra: recolhido */
{ const d = document.createElement('div'); d.innerHTML = fichaMini('ficha', null, B.id); const q = d.querySelector('.agora-comp'); ok('25. mini ficha da masmorra: recolhido', !!q && !q.open); }
/* completa: some */
await salva(B, {classe:'monge', nivel:1, subclasse:'', ferramentas:['lira','baralho','pintor'], maestrias:[], armas:[], inventario:[], retrato:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='}); abrirFicha(B.id); await w(250);
ok('26. ficha completa: sem quadro, linha discreta', !$('.agora-comp') && !!$('.agora.vazio'), ks());
abrirFicha(A.id); await w(300); window.scrollTo(0, 0);
return R;
