/* Backup da campanha (aba Mestres, só o dono) com um BANCO FALSO: baixar, lembrete, restaurar só o que foi marcado,
   backup automático antes de restaurar, nada apagado fora do arquivo, arquivos inválidos e falhas. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const cl = x => JSON.parse(JSON.stringify(x));

/* banco falso: {colecao: {id: dados}}; falhaLer / falhaGravar simulam erros */
const mem = {characters:{a:{nome:'Aldric', nivel:3}}, homebrew:{'i-x':{tipo:'item', nome:'Lâmina'}}, config:{mestres:{ids:[], dono:'u1'}}, masmorras:{m1:{nome:'Cripta'}}};
const falha = {ler:null, gravar:null};
const db = {
  collection(c){ return {get: async () => { if (falha.ler === c) throw {code:'unavailable'}; return {docs:Object.entries(mem[c] || {}).map(([id, v]) => ({id, exists:true, data:() => cl(v)}))}; }}; },
  doc(p){ const [c, id] = p.split('/'); return {
    get: async () => ({exists:!!(mem[c] && mem[c][id]), data:() => cl(mem[c][id])}),
    set: async v => { if (falha.gravar && p.startsWith(falha.gravar)) throw {code:'permission-denied'}; (mem[c] ||= {})[id] = cl(v); } }; }
};
const arquivos = []; let recusar = false;
const saida = async (nome, texto) => { if (recusar) throw {code:'declined'}; arquivos.push({nome, texto}); };
const box = document.createElement('div'); box.id = 'bk-teste'; document.body.appendChild(box);
const desenhar = () => { box.innerHTML = BACKUP.view(); };
const clicar = async (sel, ms = 300) => { desenhar(); const b = box.querySelector(sel); if (b) b.click(); await w(ms); desenhar(); return !!b; };
const st = () => BACKUP.teste.estado();

BACKUP.teste.usar(db, saida); await w(200);
render(true); await w(100);
ok('1a0. no Início, o backup aparece em "Precisa de você" (e não no topo)', S.aba === 'inicio' && /ainda não tem backup em arquivo/.test(document.querySelector('#app').innerText) && !/ainda não tem nenhum backup/.test(document.querySelector('#app').innerText));
entrarAba('fichas'); render(true); await w(100);
ok('1a-. nas outras abas o lembrete não aparece (pedido de 23/12: só no Início e na aba Mestre)', !/ainda não tem nenhum backup/.test(document.querySelector('#app').innerText));
entrarAba('aventuras'); render(true); await w(100);
ok('1a. sem backup, o dono vê o lembrete no topo da aba Mestre', /ainda não tem nenhum backup/.test(document.querySelector('#app').innerText));
desenhar();
ok('1b. quadro do backup diz "nunca"', /Último backup: nunca/.test(box.innerText));
await clicar('[data-bk="baixar"]', 500);
const f1 = arquivos[0], j1 = f1 && JSON.parse(f1.texto);
ok('1c. o arquivo sai com nome e data', f1 && /^mesa-backup-\d{4}-\d{2}-\d{2}-\d{4}\.json$/.test(f1.nome), f1 && f1.nome);
ok('1d. o arquivo tem as coleções da Mesa', j1 && j1.app === 'mesa-de-rpg' && j1.versao === 1 && j1.colecoes.characters.a.nome === 'Aldric' && j1.colecoes.homebrew['i-x'] && Object.keys(j1.colecoes).length === BACKUP.teste.COLECOES.length,
  j1 && Object.keys(j1.colecoes).length + ' coleções');
ok('1e. a data do backup fica no banco', mem.config.backup && mem.config.backup.at > Date.now() - 60000);
render(true); await w(100);
ok('1f. depois do backup o lembrete some', !/nenhum backup|último backup da campanha/i.test(document.querySelector('#app').innerText) && /\(hoje\)/.test(box.innerText));

falha.ler = 'lojas';
await clicar('[data-bk="baixar"]', 500);
ok('1g. coleção que não deu para ler é avisada e o resto sai', arquivos.length === 2 && /lojas/.test(st().erro) && MESA_PROB.total() >= 1);
falha.ler = null;

/* ---------- restaurar ---------- */
mem.characters.a.nome = 'Mudado'; mem.characters.b = {nome:'Nova ficha'}; mem.homebrew['i-x'].nome = 'Lâmina editada';
const dataAntes = mem.config.backup.at;
await BACKUP.teste.lerArquivo(new File([f1.texto], f1.nome, {type:'application/json'}));
desenhar();
ok('2a. o arquivo mostra as coleções com quantidades', /Fichas\s+\(1\)/.test(box.innerText) && /Homebrew e eventos editados\s+\(1\)/.test(box.innerText));
ok('2b. sem digitar RESTAURAR o botão fica desligado', box.querySelector('#bk-rest') && box.querySelector('#bk-rest').disabled);
const hb = box.querySelector('[data-bk-col="homebrew"]'); hb.checked = false; hb.dispatchEvent(new Event('change', {bubbles:true})); await w(100); desenhar();
const conf = box.querySelector('[data-bk-conf]'); conf.value = 'restaurar'; conf.dispatchEvent(new Event('input', {bubbles:true}));
ok('2c. digitando, o botão liga (maiúsculas não importam)', !box.querySelector('#bk-rest').disabled);
await clicar('#bk-rest', 800);
ok('2d. antes de gravar, baixa o backup do estado atual', arquivos.length === 3 && /antes-de-restaurar\.json$/.test(arquivos[2].nome) && JSON.parse(arquivos[2].texto).colecoes.characters.a.nome === 'Mudado');
ok('2e. a ficha volta ao que estava no arquivo', mem.characters.a.nome === 'Aldric');
ok('2f. o que não está no arquivo não é apagado', mem.characters.b && mem.characters.b.nome === 'Nova ficha');
ok('2g. coleção desmarcada fica como estava', mem.homebrew['i-x'].nome === 'Lâmina editada');
ok('2h. a data do último backup não volta para a do arquivo', mem.config.backup.at >= dataAntes);
ok('2i. mensagem de sucesso e quadro limpo', /Restaurado/.test(st().msg) && !st().arq);

/* download recusado antes de restaurar: nada é gravado */
mem.characters.a.nome = 'Outra mudança'; recusar = true;
await BACKUP.teste.lerArquivo(new File([f1.texto], f1.nome)); desenhar();
const c2 = box.querySelector('[data-bk-conf]'); c2.value = 'RESTAURAR'; c2.dispatchEvent(new Event('input', {bubbles:true}));
await clicar('#bk-rest', 600);
ok('3a. sem o backup de antes, não restaura nada', mem.characters.a.nome === 'Outra mudança' && /Não restaurei nada/.test(st().erro));
recusar = false;

/* falha ao gravar um documento */
falha.gravar = 'masmorras/';
const c3 = box.querySelector('[data-bk-conf]'); if (c3){ c3.value = 'RESTAURAR'; c3.dispatchEvent(new Event('input', {bubbles:true})); }
await clicar('#bk-rest', 800);
ok('3b. documento que falha é listado e o resto é gravado', /masmorras\/m1/.test(st().erro) && mem.characters.a.nome === 'Aldric');
falha.gravar = null;

/* arquivos ruins */
await BACKUP.teste.lerArquivo(new File(['{"app":"outro"}'], 'x.json'));
ok('4a. JSON que não é da Mesa é recusado', /não é um backup do QG do Aventureiro/.test(st().erro) && !st().arq);
await BACKUP.teste.lerArquivo(new File(['isto não é json'], 'x.json'));
ok('4b. arquivo quebrado é recusado', /não é um JSON válido/.test(st().erro));
await BACKUP.teste.lerArquivo(new File([JSON.stringify({app:'mesa-de-rpg', versao:1, colecoes:{characters:{'a/b':{x:1}, ok:{nome:'Z'}}, outra:{x:{}}}})], 'y.json'));
ok('4c. id com barra e coleção desconhecida ficam de fora', st().arq && Object.keys(st().arq.cols.characters).join() === 'ok' && st().arq.ignoradas.join() === 'outra');

/* jogador não vê nada */
BACKUP.teste.usar(null); box.remove(); render(true);
ok('5a. sem banco/dono o quadro não aparece', BACKUP.view() === '' && BACKUP.alerta() === '');
/* os erros provocados acima foram de propósito */
localStorage.removeItem('mesa-problemas');
return R;
