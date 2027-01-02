/* A aba Masmorra só aparece para o jogador quando o mestre marca uma masmorra com "Usar na sessão de hoje". */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const ver = async v => { document.querySelector(`[data-act="ver-como"][data-v="${v}"]`).click(); await w(500); };
const temAba = () => abas().some(a => a[0] === 'masmorra') && /Masmorra/.test(document.querySelector('#nav').innerText);
const semAba = () => !abas().some(a => a[0] === 'masmorra') && !/Masmorra/.test(document.querySelector('#nav').innerText);
const btn = async a => { document.querySelector(`[data-act="${a}"]`).click(); await w(800); };
const mestreMas = async () => { await ver('mestre'); entrarAba('masmorras'); render(true); await w(500); };

await ver('jogador');
ok('sem masmorra: o jogador não tem a aba', semAba(), abas().map(a => a[0]).join(', '));

await mestreMas(); await btn('salvar'); await btn('publicar');
ok('mostrada sem sessão: o mestre é avisado', /Jogadores verão quando houver sessão/.test(document.querySelector('#app').innerText));
await ver('jogador');
ok('mostrada sem sessão: a aba continua escondida', semAba());

await mestreMas(); await btn('sessao');
const s1 = MAS.sessao();
await ver('jogador');
ok('sessão marcada: a aba aparece', temAba());
const entrar = document.querySelector('[data-act="sessao-entrar"]');
ok('sessão marcada: aviso para entrar', !!entrar);
if (entrar){ entrar.click(); await w(600); }
ok('Entrar abre a masmorra da sessão', S.aba === 'masmorra' && MAS.naSessao());

/* troca da masmorra da sessão: só a nova fica marcada */
await mestreMas();
ok('o mestre volta direto na masmorra da sessão, sem o aviso para abrir', MAS.naSessao() && !!document.querySelector('#mapa') && !document.querySelector('[data-act="sessao-entrar"]'));
const ids = () => Object.values(JSON.parse(Object.values(localStorage).find(v => v.startsWith('{"masmorras"')) || '{"masmorras":{}}').masmorras).filter(d => d.sessao).map(d => d.id);
await btn('gen-ir'); /* o gerador fica em Mestre → Homebrew */
const gerar = document.querySelector('[data-act="gerar"]');
if (gerar){ gerar.click(); await w(500); const g2 = document.querySelector('[data-act="gerar"]'); if (g2){ g2.click(); await w(500); } }
await btn('sessao'); await w(500);
const s2 = MAS.sessao();
ok('troca de masmorra da sessão', s1 && s2 && s1.id !== s2.id, (s1 && s1.nome) + ' → ' + (s2 && s2.nome));
ok('só uma masmorra marcada', ids().length === 1 && ids()[0] === s2.id, ids().length + ' marcada(s)');

/* encerrar com o jogador na aba: ele volta para a ficha, sem tela vazia */
await btn('sessao');
S.aba = 'masmorra'; await ver('jogador');
ok('sessão encerrada: a aba some e o jogador cai na ficha', semAba() && S.aba === 'minha' && document.querySelector('#app').innerText.trim().length > 20, S.aba);

/* página recarregada: até as masmorras chegarem, quem estava na aba fica nela */
const real = MAS.pubLidas; MAS.pubLidas = () => false; S.aba = 'masmorra'; render(true); await w(300);
ok('enquanto carrega, não tira o jogador da aba', S.aba === 'masmorra');
MAS.pubLidas = real; render(true); await w(300);
ok('depois de carregar sem sessão, sai da aba', S.aba === 'minha');
await ver('mestre');
return R;
