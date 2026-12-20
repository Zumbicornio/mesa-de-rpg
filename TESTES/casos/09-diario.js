/* Fase 3 do diário: resumo da sessão com a IA (SIMULADA: nenhum teste chama a IA de verdade). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const clicar = async sel => { const b = document.querySelector(sel); if (b) b.click(); await w(400); return !!b; };

/* IA simulada: guarda o prompt e responde conforme o modo */
let modo = 'normal', prompts = [];
DIARIO.teste.ia(async prompt => {
  prompts.push(prompt);
  if (modo === 'falha') throw Object.assign(new Error('sem rede'), {code:'network'});
  if (modo === 'lixo') return {text:'Desculpe, não consigo ajudar com isso.'};
  if (modo === 'torto') return {text:'{"resumo": 5, "fatos": "nenhum"}'};
  const linhas = prompt.split('\n');
  const cod = re => { const l = linhas.find(x => re.test(x)); return l ? l.split(' ')[0] : ''; };
  return {text:'```json\n' + JSON.stringify({
    resumo:'Os heróis chegaram à taverna e Aldric achou uma lâmina estranha.',
    fatos:[{texto:'Aldric achou a Lâmina Teste', tipo:'item', personagens:['Aldric (teste)'], npcs:[], fontes:[cod(/Lâmina Teste/)]},
           {texto:'O mestre rolou algo em segredo', tipo:'pergunta', personagens:[], npcs:[], fontes:[cod(/\[só mestre\].*Rolagem/)]},
           {texto:'', tipo:'npc'}, 'lixo', {texto:'Fato sem tipo válido', tipo:'dragão'}]}) + '\n```'};
});

await verComo('Mestre');
const PJ = S.chars.filter(c => c.ownerId === 'demo-jogador'), cid = PJ[0].id;

/* sessão 1, de outra noite, com uma marca */
await DIARIO.iniciar('Sessão antiga'); await w(200);
DIARIO.anotar({texto:'MARCA-SESSAO-1 o vilão fugiu.'}); await w(400);
await DIARIO.encerrar(); await w(200);

/* sessão 2: eventos públicos e secretos */
const s2 = await DIARIO.iniciar('Sessão da taverna'); await w(200);
await verComo('Jogador');
await enviarMudanca(S.chars.find(c => c.id === cid), 'item', {acao:'add', nome:'Lâmina Teste', qtd:'1'}); await w(500);
rolarFicha(S.chars.find(c => c.id === cid), 'per:atletismo', {quieto:true}); await w(500);
await verComo('Mestre');
const imp = DIARIO.anotar({texto:'Bram prometeu um mapa da cripta.', importante:true, npcs:'Bram', personagens:[cid]}); await w(300);
DIARIO.anotar({texto:'Segredo: Bram é espião do vilão.'}); await w(300);
S.rolOculta = true; rolLivre(20); S.rolOculta = false; await w(500);
const nEv = DIARIO.eventosDe(s2.id).length;

/* 1. encerrar a sessão pela tela gera o rascunho */
S.aba = 'diario'; render(true); await w(200);
await clicar('[data-act="dr-encerrar"]'); await w(600);
const ra = DIARIO.rascunho();
ok('1a. encerrar gera rascunho com resumo e fatos', ra && ra.sid === s2.id && /taverna/.test(ra.resumo) && ra.fatos.length >= 3 && !!document.getElementById('dr-resumo'), ra && ra.fatos.length + ' fatos');
ok('1b. a sessão fica encerrada', !DIARIO.sessaoAtiva());
const p = prompts[0] || '';
ok('2a. o texto enviado à IA tem os eventos da sessão', /Lâmina Teste/.test(p) && /Atletismo/.test(p) && /Bram prometeu/.test(p) && /\[só mestre\]/.test(p));
ok('2b. e não tem eventos de outra sessão', !/MARCA-SESSAO-1/.test(p));
const fImp = ra.fatos.find(f => f.nota === imp.id);
ok('3. a anotação importante vira fato mesmo sem a IA devolver', fImp && fImp.origem === 'importante' && fImp.soMestre === true && /Bram/.test(fImp.npcsTxt));
const fSeg = ra.fatos.find(f => /em segredo/.test(f.texto)), fPub = ra.fatos.find(f => /Lâmina Teste/.test(f.texto));
ok('3b. fato de evento secreto já nasce "só mestre"; fato público não', fSeg && fSeg.soMestre === true && fPub && fPub.soMestre === false && fPub.tipo === 'item');
ok('3c. itens tortos da resposta são ignorados', !ra.fatos.some(f => !f.texto) && ra.fatos.some(f => f.texto === 'Fato sem tipo válido' && f.tipo === 'outro'));

/* 4. nada é salvo sem confirmação; a edição do mestre é salva */
const antes = await DIARIO.lerDiario(s2.id);
ok('4a. o rascunho não vai ao banco antes de salvar', !antes.publico && !antes.mestre);
const tx = document.getElementById('dr-resumo'); tx.value = 'Crônica revisada pelo mestre: a lâmina brilhou na taverna.'; tx.dispatchEvent(new Event('input', {bubbles:true}));
const iTorto = ra.fatos.findIndex(f => f.texto === 'Fato sem tipo válido');
await clicar(`[data-act="dr-fato-tirar"][data-i="${iTorto}"]`);
await clicar('[data-act="dr-fato-add"]');
const k = DIARIO.rascunho().fatos.length - 1, nf = document.getElementById('dr-f-' + k);
nf.value = 'Pergunta: quem mandou Bram?'; nf.dispatchEvent(new Event('input', {bubbles:true}));
const sel = document.querySelector(`[data-drr="tipo"][data-i="${k}"]`); sel.value = 'pergunta'; sel.dispatchEvent(new Event('change', {bubbles:true}));
const np = document.getElementById('dr-fn-' + k); np.value = 'Bram'; np.dispatchEvent(new Event('input', {bubbles:true}));
await clicar('[data-act="dr-salvar"]'); await w(300);
const salvo = await DIARIO.lerDiario(s2.id);
const todosF = [...(salvo.publico ? salvo.publico.fatos : []), ...(salvo.mestre ? salvo.mestre.fatos : [])];
ok('4b. a edição do mestre é salva', salvo.publico && /Crônica revisada/.test(salvo.publico.resumo) && todosF.some(f => f.texto === 'Pergunta: quem mandou Bram?' && f.tipo === 'pergunta' && f.npcs[0] === 'Bram' && f.origem === 'mestre')
  && !todosF.some(f => f.texto === 'Fato sem tipo válido'), todosF.length + ' fatos salvos');
ok('4c. fatos "só mestre" ficam separados', salvo.mestre.fatos.every(f => f.soMestre) && salvo.publico.fatos.every(f => !f.soMestre) && salvo.mestre.fatos.some(f => f.nota === imp.id));
ok('4d. personagem do fato ligado à ficha', salvo.publico.fatos.some(f => f.personagens.some(x => x.id === cid)));
ok('4e. o rascunho sai da tela depois de salvar', !DIARIO.rascunho() && !document.getElementById('dr-resumo') && /Crônica revisada/.test(document.body.textContent));
ok('4f. fatos prontos para os ganchos', DIARIO.fatos().length === todosF.length);

/* 5. jogador vê o diário salvo, sem os fatos só mestre */
await verComo('Jogador');
localStorage.removeItem('mesa-diario-lidos');
ok('5a. jogador ganha a aba Diário, logo depois de Grupo, com 1 diário novo', abas()[2][0] === 'diario' && abas()[2][3] === 1, JSON.stringify(abas()[2]));
S.aba = 'diario'; render(true); await w(200);
const txt = document.getElementById('app').textContent;
ok('5a2. o diário que ainda não tinha sido lido vem com "novo" e o contador some depois de abrir', /novo/.test(document.getElementById('app').innerHTML) && (await w(150), render(true), await w(150), abas()[2][3] === 0), JSON.stringify(abas()[2]));
ok('5b. jogador lê o resumo e os fatos públicos', /Crônica revisada/.test(txt) && /Lâmina Teste/.test(txt));
ok('5c. jogador não vê fatos só mestre nem anotações', !/Bram prometeu/.test(txt) && !/em segredo/.test(txt) && !/espião/.test(txt) && DIARIO.fatos().every(f => !f.soMestre));
const lj = await DIARIO.lerDiario(s2.id);
ok('5d. jogador não lê a parte do mestre no banco', lj.erro === 'permission-denied' && lj.publico && !lj.mestre);
ok('5e. jogador não salva diário', !(await DIARIO.salvarDiario()).ok);
await verComo('Mestre');

/* 6. falha da IA: eventos ficam, salvar à mão funciona */
const s3 = await DIARIO.iniciar('Sessão sem IA'); await w(200);
rolLivre(6); await w(300); DIARIO.anotar({texto:'Importante da noite sem IA.', importante:true}); await w(400);
const n3 = DIARIO.eventosDe(s3.id).length;
modo = 'falha'; S.aba = 'diario'; render(true); await w(100);
await clicar('[data-act="dr-encerrar"]'); await w(500);
const r6 = DIARIO.rascunho();
ok('6a. falha da IA: rascunho manual com aviso, sem quebrar', r6 && r6.sid === s3.id && /não respondeu/.test(r6.erro) && /não respondeu/.test(document.body.textContent));
ok('6b. os eventos continuam guardados', DIARIO.eventosDe(s3.id).length === n3 && n3 === 2 && DIARIO.eventosDe(s2.id).length === nEv);
ok('6c. a anotação importante já está no rascunho manual', r6.fatos.some(f => f.origem === 'importante'));
const vazio = await DIARIO.salvarDiario();
ok('6d. salvar sem resumo é recusado com mensagem', !vazio.ok && /resumo/.test(vazio.erro));
const t6 = document.getElementById('dr-resumo'); t6.value = 'Resumo escrito à mão.'; t6.dispatchEvent(new Event('input', {bubbles:true}));
await clicar('[data-act="dr-salvar"]'); await w(300);
ok('6e. salvar à mão funciona', ((await DIARIO.lerDiario(s3.id)).publico || {}).resumo === 'Resumo escrito à mão.');

/* 7. resposta fora do formato */
modo = 'lixo';
const r7 = await DIARIO.gerarRascunho(s3.id); await w(200);
ok('7a. resposta sem JSON vira aviso, sem quebrar', r7 && /formato inesperado/.test(r7.erro) && r7.resumo === '' && r7.fatos.some(f => f.origem === 'importante'));
modo = 'torto';
const r7b = await DIARIO.gerarRascunho(s3.id); await w(200);
ok('7b. JSON com campos errados vira aviso, sem quebrar', r7b && /sem resumo nem fatos/.test(r7b.erro));
await clicar('[data-act="dr-descartar"]');
ok('7c. descartar não apaga o diário salvo', !DIARIO.rascunho() && ((await DIARIO.lerDiario(s3.id)).publico || {}).resumo === 'Resumo escrito à mão.');
ok('7d. a IA só foi chamada pela simulação', prompts.filter(p => /cronista/.test(p)).length === 4, prompts.length + ' chamadas simuladas (diário e retomada)');
return R;
