/* Aventuras: campo Grupo antes de criar a masmorra do capítulo; a masmorra criada só leva as fichas do grupo escolhido. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const T = AV._teste;

/* uma ficha de jogador no grupo "Totvs"; as outras sem campanha */
const jog = S.chars.filter(c => !isMasterId(c.ownerId) && statusOf(c).tipo === 'ativo');
ok('demonstração tem fichas de jogador ativas', jog.length >= 2, jog.length + ' fichas');
jog[0].status = {tipo:'ativo', campanha:'Totvs'};
ok('grupo Totvs tem só a ficha marcada', MESA_API.grupo('Totvs').length === 1 && MESA_API.grupo('').length === jog.length);

/* aventura criada pelo mestre (cópia do exemplo) aberta na tela do capítulo */
const A = JSON.parse(JSON.stringify(T.EXEMPLO)); A.id = 'avt-grupo'; A.exemplo = false; delete A.caps;
T.S.lista[A.id] = A; T.S.caps[A.id] = JSON.parse(JSON.stringify(T.EXEMPLO.caps));
T.S.sample = {json: async () => ({nome:'Capela de teste', gancho:'', salas:[]})}; T.S.semIa = false; T.S.iaNegada = false;
T.S.tela = 'ver'; T.S.atual = A.id;
S.aba = 'aventuras'; render(true); await w(300);
const sel = document.querySelector('select[data-mz="grupo"]');
ok('campo Grupo aparece antes de criar a masmorra', !!sel);
ok('Grupo lista a campanha Totvs e "Todos os ativos"', !!sel && [...sel.options].some(o => o.value === 'Totvs') && sel.options[0].value === '' && sel.value === '');
ok('sem grupo, avisa que entram todos os personagens', /Todos os personagens ativos da mesa/.test(document.body.textContent));

/* escolhe Totvs */
sel.value = 'Totvs'; sel.dispatchEvent(new Event('change', {bubbles:true})); await w(300);
const s2 = document.querySelector('select[data-mz="grupo"]');
ok('escolha do grupo fica marcada', !!s2 && s2.value === 'Totvs');
const info = [...document.querySelectorAll('p')].find(p => p.textContent.startsWith('Entram na masmorra'));
ok('mostra quem entra na masmorra', !!info && info.textContent.includes(jog[0].nome) && !info.textContent.includes(jog[1].nome), info && info.textContent);

/* cria: a masmorra sai com params.campanha = Totvs */
let pGerar = null; const gerarOrig = MAS.av.gerar; MAS.av.gerar = p => { pGerar = p; return gerarOrig(p); };
const n = +(document.querySelector('[data-act="av-mz-criar"]') || {dataset:{n:1}}).dataset.n;
await T.criarMz(A.id, n); await w(500);
MAS.av.gerar = gerarOrig;
ok('gerador recebe o grupo escolhido', !!pGerar && pGerar.campanha === 'Totvs', pGerar ? 'campanha "' + pGerar.campanha + '"' : 'não gerou');
const mid = (A.masmorras || {})[n];
ok('masmorra criada', !!mid && MAS.av.existe(mid), T.S.mz && T.S.mz.erro || '');
ok('aventura lembra o grupo para os próximos capítulos', A.params.campanha === 'Totvs');

/* próximo capítulo já abre com Totvs */
T.S.mzForm = {}; render(true); await w(200);
const s3 = [...document.querySelectorAll('select[data-mz="grupo"]')];
ok('outros capítulos já vêm com o grupo da aventura', s3.length > 0 && s3.every(s => s.value === 'Totvs'), s3.map(s => s.value).join(','));

/* sem ninguém no grupo: aviso em vermelho */
jog[0].status = {tipo:'ativo', campanha:''}; T.S.mzForm = {}; render(true); await w(200);
ok('grupo sem fichas ativas avisa', /Nenhuma ficha ativa no grupo Totvs/.test(document.body.textContent));
S.aba = 'inicio'; render(true);
return R;
