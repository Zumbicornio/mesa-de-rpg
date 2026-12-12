/* Fase 4 do diário: retomada na sessão seguinte e lembranças de NPCs e lugares (IA SIMULADA). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };

let modo = 'normal', prompts = [];
DIARIO.teste.ia(async prompt => {
  prompts.push(prompt);
  if (modo === 'falha') throw Object.assign(new Error('sem rede'), {code:'network'});
  if (/cronista/.test(prompt)) return {text:JSON.stringify({resumo:'O grupo conheceu Bram na Taverna do Javali.', fatos:[]})};
  return {text:'"Na última sessão, vocês conheceram Bram na Taverna do Javali. Hoje, o mapa prometido pode mudar tudo."'};
});
await verComo('Mestre');
const PJ = S.chars.filter(c => c.ownerId === 'demo-jogador'), cid = PJ[0].id;

/* 1. sem diário anterior: nada de retomada, nada quebra */
const s1 = await DIARIO.iniciar('Primeira sessão'); await w(500);
S.aba = 'diario'; render(true); await w(200);
ok('1. sem diário anterior, não há retomada e a tela abre', !DIARIO.retomada(s1.id) && !document.getElementById('dr-ret') && /Primeira sessão/.test(document.body.textContent) && prompts.length === 0);

/* sessão 1: diário salvo com fatos sobre Bram (um público, um só mestre) */
DIARIO.anotar({texto:'Bram é espião do vilão.', importante:true, npcs:'Bram'}); await w(400);
rolLivre(20); await w(300);
await DIARIO.encerrar(); await w(200);
await DIARIO.gerarRascunho(s1.id); await w(200);
const ra = DIARIO.rascunho();
ra.fatos.push({id:'f-pub', texto:'Bram prometeu um mapa da cripta.', tipo:'promessa', personagensTxt:PJ[0].nome, npcsTxt:'Bram, Taverna do Javali', soMestre:false, origem:'mestre', fontes:[]});
const sv = await DIARIO.salvarDiario(); await w(300);
ok('prep. diário da sessão 1 salvo', sv.ok && DIARIO.fatos().length === 2);

/* 2. iniciar a sessão 2 gera a retomada a partir do diário da sessão 1 */
prompts = [];
const s2 = await DIARIO.iniciar('Segunda sessão'); await w(700);
const ret = DIARIO.retomada(s2.id), p = prompts[0] || '';
ok('2a. a sessão 2 recebe a retomada do diário da sessão 1', ret && ret.de === s1.id && /^Na última sessão/.test(ret.texto) && ret.ia === true, ret && ret.texto);
ok('2b. o texto pedido à IA usa o resumo e os fatos públicos', /conheceu Bram/.test(p) && /prometeu um mapa/.test(p));
ok('2c. e não leva os fatos só mestre', !/espião/.test(p));
S.aba = 'diario'; render(true); await w(200);
ok('2d. a retomada aparece na aba Diário para ler ou adaptar', document.getElementById('dr-ret') && /Hoje, o mapa/.test(document.getElementById('dr-ret').value));
const t2 = document.getElementById('dr-ret'); t2.value = 'Na última sessão... versão do mestre.';
document.querySelector('[data-act="dr-ret-salvar"]').click(); await w(300);
ok('2e. o mestre adapta e salva o texto', DIARIO.retomada(s2.id).texto === 'Na última sessão... versão do mestre.' && DIARIO.retomada(s2.id).editado > 0);
const lido = await DIARIO.teste.db().doc('diariosMestre/r-' + s2.id).get();
ok('2f. a retomada fica guardada só para os mestres', lido.exists && lido.data().texto === 'Na última sessão... versão do mestre.');

/* 3. IA falhou: a retomada usa o resumo, sem quebrar */
modo = 'falha';
await DIARIO.prepararRetomada(DIARIO.sessaoAtiva(), true); await w(300);
const r3 = DIARIO.retomada(s2.id);
ok('3. sem IA, a retomada vem do próprio resumo', r3 && r3.ia === false && /^Na última sessão\.\.\. o grupo conheceu Bram/.test(r3.texto) && /não respondeu/.test(r3.aviso || ''), r3 && r3.texto);
modo = 'normal';

/* 4. NPC já conhecido marcado numa anotação: o mestre vê os fatos ligados */
const an = DIARIO.anotar({texto:'Um homem encapuzado entrega um bilhete.', npcs:'Bram'}); await w(400);
ok('4a. anotação que marca Bram mostra os fatos dele', an.ok && an.lembrancas.length === 1 && an.lembrancas[0].fatos.length === 2 && /Já visto na campanha/.test((document.getElementById('dr-lembra') || {}).textContent || ''));
ok('4b. o nome no texto também é reconhecido (sem acento e maiúscula)', DIARIO.lembrancas('A TAVERNA DO JAVALI está fechada.').length === 1 && DIARIO.lembrancas('Nada a ver aqui.').length === 0);
document.querySelector('[data-dra="lembra-fechar"]').click(); await w(100);
ok('4c. o cartão das lembranças fecha', !document.getElementById('dr-lembra'));

/* 5. sala da masmorra que cita Bram: lembranças na sala, só para o mestre */
const d = MAS.av.gerar({tema:'caverna', tamanho:'pequena', andares:1, nivel:2, jogadores:2, ritmo:'padrao', itens:'normal', semente:'retomada-1'});
d.salas[1].notas = 'Bram espera escondido aqui.';
const mid = await MAS.av.guardar(d); await w(300);
S.aba = 'masmorras'; MAS.av.abrir(mid, true); render(true); await w(300);
const sb = document.querySelector('[data-act="sel"][data-i="1"]'); if (sb) sb.click(); await w(300);
const txt = document.getElementById('app').textContent;
ok('5a. a sala que cita Bram mostra os fatos ao mestre', /Já visto na campanha/.test(txt) && /prometeu um mapa/.test(txt), sb ? '' : 'sem botão da sala');
await verComo('Jogador');
ok('5b. jogador não recebe lembranças', DIARIO.lembrancas('Bram') .length === 0 && MESA_API.lembrancas('Bram') === '' && !/Já visto na campanha/.test(document.getElementById('app').textContent));
ok('5c. jogador não recebe a retomada', !document.getElementById('dr-ret') && (await DIARIO.teste.db().doc('diariosMestre/r-' + s2.id).get().then(() => 'leu', e => e.code)) === 'permission-denied');
await verComo('Mestre');
return R;
