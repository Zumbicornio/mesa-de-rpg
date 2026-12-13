/* Cópias automáticas do backup no banco (aba Mestres, só o dono) com um BANCO FALSO: uma por dia, partes,
   índice só depois das partes, as 4 últimas ficam e as velhas são apagadas, restaurar e baixar uma cópia, parte faltando. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const cl = x => JSON.parse(JSON.stringify(x));

const mem = {characters:{a:{nome:'Aldric', nivel:3}}, homebrew:{'i-x':{tipo:'item', nome:'Lâmina'}}, config:{mestres:{ids:[], dono:'u1'}}};
const falha = {gravar:null};
const db = {
  collection(c){ return {get: async () => ({docs:Object.entries(mem[c] || {}).map(([id, v]) => ({id, exists:true, data:() => cl(v)}))})}; },
  doc(p){ const [c, id] = p.split('/'); return {
    get: async () => ({exists:!!(mem[c] && mem[c][id]), data:() => cl(mem[c][id])}),
    set: async v => { if (falha.gravar && p.startsWith(falha.gravar)) throw {code:'permission-denied'}; (mem[c] ||= {})[id] = cl(v); },
    delete: async () => { if (mem[c]) delete mem[c][id]; } }; }
};
const arquivos = [];
const saida = async (nome, texto) => { arquivos.push({nome, texto}); };
const box = document.createElement('div'); box.id = 'bk-teste'; document.body.appendChild(box);
const desenhar = () => { box.innerHTML = BACKUP.view(); };
const st = () => BACKUP.teste.estado();
const partes = () => Object.keys(mem.backups || {}).filter(k => k !== 'indice');
const indice = () => (mem.backups && mem.backups.indice && mem.backups.indice.lista) || [];
const juntar = m => { let t = ''; for (let i = 0; i < m.partes; i++) t += mem.backups[m.at + '-' + i].txt; return t; };

BACKUP.teste.usar(db, saida); await w(200); desenhar();
ok('1a. sem cópias, o quadro explica que a primeira é sozinha', /Cópias automáticas/.test(box.innerText) && /Nenhuma cópia ainda/.test(box.innerText));

const c1 = await BACKUP.teste.auto(false);
ok('1b. a primeira cópia é feita', c1 && indice().length === 1 && indice()[0].at === c1.at, c1 && c1.docs + ' documentos');
const j1 = c1 && JSON.parse(juntar(indice()[0]));
ok('1c. o conteúdo é um backup completo da Mesa', j1 && j1.app === 'mesa-de-rpg' && j1.versao === 1 && j1.auto === true && j1.colecoes.characters.a.nome === 'Aldric'
  && Object.keys(j1.colecoes).length === BACKUP.teste.COLECOES.length);
ok('1d. a cópia não leva as próprias cópias', j1 && !('backups' in j1.colecoes));
ok('1e. não mexe na data do arquivo baixado (lembrete continua)', !mem.config.backup);

const c2 = await BACKUP.teste.auto(false);
ok('2a. no mesmo dia não faz outra', c2 === null && indice().length === 1);

/* dado grande: várias partes */
mem.homebrew.grande = {tipo:'item', nome:'Grande', texto:'x'.repeat(BACKUP.teste.AUTO_PARTE * 2 + 1000)};
await w(5); const c3 = await BACKUP.teste.auto(true);
ok('3a. campanha grande é dividida em partes', c3 && c3.partes === 3 && partes().filter(k => k.startsWith(c3.at + '-')).length === 3, c3 && c3.partes + ' partes');
ok('3b. as partes juntas voltam ao conteúdo inteiro', c3 && JSON.parse(juntar(c3)).colecoes.homebrew.grande.texto.length === BACKUP.teste.AUTO_PARTE * 2 + 1000);
delete mem.homebrew.grande;

for (let i = 0; i < 4; i++){ await w(5); await BACKUP.teste.auto(true); }
const ats = indice().map(x => x.at);
ok('4a. ficam só as ' + BACKUP.teste.AUTO_MAX + ' últimas, mais nova primeiro', ats.length === BACKUP.teste.AUTO_MAX && ats.every((a, i) => !i || ats[i - 1] > a));
const sobras = partes().filter(k => !ats.includes(+k.split('-')[0]));
ok('4b. as partes das cópias velhas são apagadas', !sobras.length && partes().length === indice().reduce((n, x) => n + x.partes, 0), sobras.join(', '));

desenhar();
ok('4c. o quadro lista as cópias com Restaurar e Baixar', box.querySelectorAll('[data-bk="copia-abrir"]').length === BACKUP.teste.AUTO_MAX && box.querySelectorAll('[data-bk="copia-baixar"]').length === BACKUP.teste.AUTO_MAX);

/* restaurar uma cópia: mesma tela do arquivo */
mem.characters.a.nome = 'Estragado';
box.querySelector('[data-bk="copia-abrir"]').click(); await w(300); desenhar();
ok('5a. abrir a cópia mostra a tela de restaurar', st().arq && /Cópia automática de/.test(st().arq.nome) && /Fichas\s+\(1\)/.test(box.innerText));
const conf = box.querySelector('[data-bk-conf]'); conf.value = 'RESTAURAR'; conf.dispatchEvent(new Event('input', {bubbles:true}));
box.querySelector('#bk-rest').click(); await w(800); desenhar();
ok('5b. restaurar a cópia devolve a ficha', mem.characters.a.nome === 'Aldric' && /Restaurado/.test(st().msg));
ok('5c. antes de restaurar baixou o estado atual', arquivos.some(f => /antes-de-restaurar/.test(f.nome) && JSON.parse(f.texto).colecoes.characters.a.nome === 'Estragado'));

/* baixar uma cópia como arquivo */
const n0 = arquivos.length;
box.querySelector('[data-bk="copia-baixar"]').click(); await w(300);
const fb = arquivos[n0];
ok('6a. baixar a cópia salva um arquivo "-automatico"', fb && /^mesa-backup-\d{4}-\d{2}-\d{2}-\d{4}-automatico\.json$/.test(fb.nome) && JSON.parse(fb.texto).colecoes.characters, fb && fb.nome);

/* parte faltando */
const ult = indice()[indice().length - 1];
delete mem.backups[ult.at + '-0'];
desenhar(); [...box.querySelectorAll('[data-bk="copia-abrir"]')].pop().click(); await w(300);
ok('7a. cópia com parte faltando avisa e não abre', !st().arq && /falta a parte 1/.test(st().erro), st().erro);

/* falha ao gravar uma parte: o índice não muda */
const antes = JSON.stringify(indice());
falha.gravar = 'backups/'; await w(5);
const c4 = await BACKUP.teste.auto(true);
ok('8a. falha ao gravar não lista cópia pela metade', c4 === null && JSON.stringify(indice()) === antes && /falhou/.test(st().auto.erro));
falha.gravar = null;

/* sem dono: nada */
BACKUP.teste.usar(null); box.remove(); render(true);
ok('9a. sem banco/dono não faz cópia', (await BACKUP.teste.auto(true)) === null);
localStorage.removeItem('mesa-problemas'); /* os erros acima foram de propósito */
return R;
