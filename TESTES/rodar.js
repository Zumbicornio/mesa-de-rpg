/* Testes automáticos da Mesa de RPG (modo demonstração, Chrome sem janela).
   Uso (dentro desta pasta):  node rodar.js            -> roda todos os casos da pasta casos/ (3 Chromes ao mesmo tempo)
                              node rodar.js -j 1       -> um Chrome só (mais lento; útil se o computador estiver ocupado)
                              node rodar.js 02-loja.js -> roda só esse caso
   Nada é instalado: usa o Node e o Chrome do computador. A Mesa é copiada para uma pasta temporária do sistema,
   junto com o perfil do Chrome, e tudo é apagado no fim (nada fica dentro do projeto).
   Cada caso é o corpo de uma função assíncrona que roda dentro da página e devolve um objeto
   {nome do teste: 'OK · detalhe' | 'FALHA · detalhe' | 'INFO · detalhe'}. Antes de cada caso a página é aberta do zero,
   com os itens de exemplo do Homebrew (PREPARO abaixo).
   Caso com "tela: 390x844" no texto roda numa tela de celular desse tamanho, com toque.
   Caso com "treino: sim" abre a página no combate de treino (mesa-treino.js). Linha "antes: <código>" roda antes dos scripts da página.
   Uma linha só com um comentário "== recarrega ==" separa a segunda parte, que roda depois de recarregar a página; os resultados se juntam.
   Com "== segue ==" quem recarrega é a própria página (um botão que chama location.reload): o caso só espera ela abrir.
   Variável FOTO=<arquivo.png>: guarda uma foto da tela no fim do caso (usar com um caso só). */
'use strict';
const {spawn} = require('child_process'), path = require('path'), fs = require('fs'), os = require('os');
const MESA = path.join(__dirname, '..', 'MESA DE RPG');
const CASOS = path.join(__dirname, 'casos');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const espera = ms => new Promise(r => setTimeout(r, ms));

/* itens de exemplo do Homebrew (só no navegador de teste) */
const PREPARO = `localStorage.clear();
localStorage.setItem('mesa-homebrew-demo', JSON.stringify({
 'i-teste-ab12':{tipo:'item', nome:'Lâmina Teste', original:'Test Blade', raridade:'rara', categoria:'Arma (espada longa)', sint:'', linhas:['Brilho. Emite luz.'], tesouro:true, usos:0, arma:{base:'espada_longa', bonus:1}, fonte:{nome:'Teste'}, criado:1, atualizado:1},
 'i-pocao-cd34':{tipo:'item', nome:'Poção de Teste Verde', original:'x', raridade:'incomum', categoria:'Poção', sint:'', linhas:['Cura verde.'], tesouro:false, usos:0, arma:null, fonte:{nome:'Teste'}, criado:1, atualizado:1}}));
return 'ok';`;

(async () => {
  /* -j N: quantos Chromes rodam ao mesmo tempo (padrão 3; cada um com o seu perfil, então os dados da demonstração não se misturam) */
  const args = process.argv.slice(2); let J = +(process.env.TESTES_J || 3);
  const ij = args.indexOf('-j'); if (ij >= 0){ J = +args[ij + 1] || J; args.splice(ij, 2); }
  const pedidos = args;
  const arquivos = fs.readdirSync(CASOS).filter(f => f.endsWith('.js') && (!pedidos.length || pedidos.includes(f))).sort();
  if (!arquivos.length){ console.log('Nenhum caso encontrado.'); process.exit(1); }
  J = Math.max(1, Math.min(J, arquivos.length));
  const t0 = Date.now();

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mesa-testes-'));
  const site = path.join(tmp, 'site'); fs.mkdirSync(site);
  fs.readdirSync(MESA).filter(f => /\.(html|js)$/.test(f)).forEach(f => fs.copyFileSync(path.join(MESA, f), path.join(site, f)));
  const url = require('url').pathToFileURL(path.join(site, 'mesa.html')).href;

  /* um Chrome sem janela por trabalhador */
  async function abrirChrome(n){
    const porta = +(process.env.TESTES_PORTA || 9400) + n * 37 + Math.floor(Math.random() * 30);
    const ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + porta, '--user-data-dir=' + path.join(tmp, 'perfil-' + n), '--window-size=1300,900', 'about:blank']);
    let alvo;
    for (let i = 0; i < 60 && !alvo; i++){ try { alvo = (await (await fetch('http://127.0.0.1:' + porta + '/json')).json()).find(t => t.type === 'page'); } catch {} if (!alvo) await espera(200); }
    if (!alvo){ ch.kill(); throw new Error('O Chrome não abriu (confira o caminho em CHROME).'); }
    const ws = new WebSocket(alvo.webSocketDebuggerUrl); let id = 0; const pend = {}, erros = [];
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend[m.id]){ pend[m.id](m); delete pend[m.id]; }
      if (m.method === 'Runtime.exceptionThrown') erros.push(JSON.stringify(m.params.exceptionDetails).slice(0, 300)); };
    await new Promise(r => ws.onopen = r);
    const cmd = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({id:i, method, params})); });
    const rodarNaPagina = async corpo => { const r = await cmd('Runtime.evaluate', {expression:'(async()=>{' + corpo + '})()', awaitPromise:true, returnByValue:true});
      if (r.result.exceptionDetails) return {ERRO:'FALHA · ' + (r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || 'erro').slice(0, 300)};
      return r.result.result && r.result.result.value; };
    await cmd('Runtime.enable');
    return {ch, ws, cmd, rodarNaPagina, erros};
  }
  /* página lenta (vários Chromes ao mesmo tempo): além da espera fixa, espera até 15 s o QG terminar de abrir */
  async function aberta(C){ await espera(3500); for (let i = 0; i < 75 && (await C.rodarNaPagina('return window.MESA_PRONTA === true;')) !== true; i++) await espera(200); }
  async function rodarCaso(C, f){
    const codigo = fs.readFileSync(path.join(CASOS, f), 'utf8'), tela = /tela: (\d+)x(\d+)/.exec(codigo);
    if (tela) await C.cmd('Emulation.setDeviceMetricsOverride', {width:+tela[1], height:+tela[2], deviceScaleFactor:2, mobile:true});
    else await C.cmd('Emulation.clearDeviceMetricsOverride');
    await C.cmd('Emulation.setTouchEmulationEnabled', {enabled:!!tela});
    await C.cmd('Page.navigate', {url}); await espera(3000);
    await C.rodarNaPagina(PREPARO);
    if (/treino: sim/.test(codigo)) await C.rodarNaPagina("sessionStorage.setItem('mesa-treino-ir', String(Date.now()));");
    const antes = /^\s*antes: (.+)$/m.exec(codigo); let idAntes = null;
    if (antes){ await C.cmd('Page.enable'); const x = await C.cmd('Page.addScriptToEvaluateOnNewDocument', {source:antes[1].replace(/\*\/\s*$/, "")}); idAntes = x.result && x.result.identifier; }
    await C.cmd('Page.navigate', {url}); await aberta(C);
    C.erros.length = 0;
    const partes = codigo.split(/^\/\* == (recarrega|segue) == \*\/\s*$/m); /* [parte, separador, parte, ...] */
    let res = await C.rodarNaPagina(partes[0]) || {ERRO:'FALHA · o caso não devolveu resultado'};
    for (let i = 1; i < partes.length; i += 2){ const p = partes[i + 1]; if (partes[i] === 'recarrega') await C.cmd('Page.navigate', {url}); await aberta(C); res = {...res, ...(await C.rodarNaPagina(p) || {['ERRO depois de recarregar']:'FALHA · sem resultado'})}; }
    if (idAntes) await C.cmd('Page.removeScriptToEvaluateOnNewDocument', {identifier:idAntes});
    if (process.env.FOTO){ const p = await C.cmd('Page.captureScreenshot', {format:'png'}); if (p.result) fs.writeFileSync(process.env.FOTO, Buffer.from(p.result.data, 'base64')); }
    C.erros.forEach((e, i) => { res['erro na página ' + (i + 1)] = 'FALHA · ' + e; });
    /* erros que a Mesa registrou em Problemas recentes (falhou): aparecem como INFO para ninguém deixar passar */
    const probs = await C.rodarNaPagina("return (JSON.parse(localStorage.getItem('mesa-problemas') || '[]') || []).map(x => x.onde + ': ' + x.msg + (x.n > 1 ? ' (' + x.n + 'x)' : ''));");
    (Array.isArray(probs) ? probs : []).forEach((p, i) => { res['problema registrado ' + (i + 1)] = 'INFO · ' + p; });
    return res;
  }
  /* os casos são divididos entre os trabalhadores; o resultado sai na ordem dos arquivos */
  const fila = [...arquivos], resultados = {}, chromes = [];
  let feitos = 0;
  async function trabalhador(n){
    const C = await abrirChrome(n); chromes.push(C);
    while (fila.length){ const f = fila.shift(); resultados[f] = await rodarCaso(C, f); feitos++;
      process.stderr.write('\r  ' + feitos + ' de ' + arquivos.length + ' casos…'); }
  }
  try { await Promise.all(Array.from({length:J}, (_, n) => trabalhador(n))); }
  catch (e){ console.log(e.message); chromes.forEach(C => C.ch.kill()); process.exit(1); }
  process.stderr.write('\r' + ' '.repeat(30) + '\r');

  let falhas = 0, total = 0;
  for (const f of arquivos){
    const res = resultados[f];
    console.log('\n== ' + f);
    for (const [k, v] of Object.entries(res)){ const s = String(v); if (!s.startsWith('INFO')){ total++; if (!s.startsWith('OK')) falhas++; } console.log('  ' + (s.startsWith('OK') ? '✔' : s.startsWith('INFO') ? '·' : '✘') + ' ' + k + ': ' + s); }
  }
  chromes.forEach(C => { try { C.ws.close(); } catch {} C.ch.kill(); }); await espera(800);
  try { fs.rmSync(tmp, {recursive:true, force:true}); } catch {}
  /* regras do banco: confere regras-banco.json contra o código (node regras.js; com o arquivo das publicadas compara também) */
  const rg = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'regras.js')], {encoding:'utf8'});
  const rgFim = (rg.stdout || '').trim().split('\n').pop();
  console.log('\n== regras do banco (regras.js)\n  ' + (rg.status === 0 ? '✔ ' : '✘ ') + rgFim);
  if (rg.status !== 0){ falhas++; console.log((rg.stdout || '').split('\n').filter(l => l.includes('✘')).join('\n')); }
  total++;
  console.log('\n' + (falhas ? falhas + ' de ' + total + ' testes falharam.' : 'Todos os ' + total + ' testes passaram.') + ' (' + Math.round((Date.now() - t0) / 1000) + ' s, ' + J + ' Chrome' + (J > 1 ? 's' : '') + ' ao mesmo tempo)');
  /* tamanho do mesa.html: 1,45 MB deu erro ao compartilhar no claude.ai; 773 KB passa */
  const kb = Math.round(fs.statSync(path.join(MESA, 'mesa.html')).size / 1000);
  console.log(kb > 900 ? '\n⚠ mesa.html com ' + kb + ' KB: perto do limite de compartilhamento (1,45 MB deu erro). Mover dados para arquivos .js separados antes de publicar.' : '\nmesa.html: ' + kb + ' KB (aviso a partir de 900 KB; 1,45 MB deu erro ao compartilhar).');
  process.exit(falhas ? 1 : 0);
})();
