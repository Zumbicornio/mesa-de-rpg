/* Testa as gravações do QG com um banco falso que leva 100 ms por operação.
   Roda no Node, fora do Chrome: os casos/ usam o modo demonstração e não passam pelo código do banco de verdade.
   Uso (nesta pasta): node banco-lento.js */
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.join(__dirname, '..', 'MESA DE RPG');
const fonte = f => fs.readFileSync(path.join(dir, f), 'utf8');
/* recorta "function nome(...){ ... }" contando chaves */
function recorta(txt, inicio){
  const i = txt.indexOf(inicio); if (i < 0) throw new Error('não achei ' + inicio);
  let j = txt.indexOf('{', i), n = 0;
  for (let k = j; k < txt.length; k++){ if (txt[k] === '{') n++; else if (txt[k] === '}'){ n--; if (!n) return txt.slice(i, k + 1); } }
}
const ESPERA = 100, ops = [], banco = {}; let t0 = Date.now();
const espera = () => new Promise(r => setTimeout(r, ESPERA));
const fundo = (a, b) => { for (const [k, v] of Object.entries(b)){ if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object') fundo(a[k], v); else a[k] = v; } return a; };
const db = {
  doc: p => ({
    async get(){ ops.push([Date.now() - t0, 'get', p]); await espera(); return {exists:p in banco, data:() => banco[p]}; },
    async set(d){ ops.push([Date.now() - t0, 'set', p, JSON.stringify(d).slice(0, 80)]); await espera(); banco[p] = JSON.parse(JSON.stringify(d)); },
    async update(d){ ops.push([Date.now() - t0, 'update', p, JSON.stringify(d).slice(0, 80)]); await espera(); if (!(p in banco)) throw Object.assign(new Error('not-found'), {code:'not-found'}); fundo(banco[p], JSON.parse(JSON.stringify(d))); },
    async delete(){ ops.push([Date.now() - t0, 'delete', p]); await espera(); delete banco[p]; }
  }),
  collection: () => ({onSnapshot(){}})
};
const clone = o => JSON.parse(JSON.stringify(o));
const S = {myId:'eu', isMaster:true};
const ok = (n, v, obs) => { console.log((v ? '  ✔ ' : '  ✘ ') + n + (obs ? ' · ' + obs : '')); if (!v) process.exitCode = 1; };
const zera = () => { ops.length = 0; t0 = Date.now(); };

(async () => {
  /* ---- estado dos personagens (mesa.html) ---- */
  const mk1 = new Function('db', 'clone', 'S', recorta(fonte('mesa.html'), 'function makeDbStore(db)') + '; return makeDbStore(db);');
  const st = mk1(db, clone, S);
  zera(); await st.setEstado('dono', 'f1', {dano:1});
  ok('estado: documento novo cai no set (update falha, lê, cria)', banco['estado/dono'] && banco['estado/dono'].chars.f1.dano === 1, ops.map(o => o[1]).join(','));
  zera(); await st.setEstado('dono', 'f1', {dano:2});
  ok('estado: documento que já existe grava direto, sem ler antes (1 operação)', ops.length === 1 && ops[0][1] === 'update', ops.map(o => o[1]).join(','));
  zera(); const ps = []; for (let i = 3; i <= 12; i++) ps.push(st.setEstado('dono', 'f1', {dano:i})); ps.push(st.setEstado('dono', 'f2', {dano:50})); await Promise.all(ps);
  const t = Date.now() - t0;
  ok('estado: 11 mudanças rápidas viram 2 gravações (a primeira e a última de cada ficha juntas)', ops.length <= 2, ops.length + ' operações, ' + t + ' ms');
  ok('estado: no fim vale a última versão de cada ficha', banco['estado/dono'].chars.f1.dano === 12 && banco['estado/dono'].chars.f2.dano === 50, JSON.stringify(banco['estado/dono'].chars));

  /* ---- masmorra (mesa-masmorras.js) ---- */
  const mk2 = new Function('db', 'clone', 'playerCopy', recorta(fonte('mesa-masmorras.js'), 'function makeDbStore(db)') + '; return makeDbStore(db);');
  const ms = mk2(db, clone, d => ({...clone(d), segredo:undefined}));
  zera(); await ms.save({id:'m1', publicada:true, v:1});
  ok('masmorra: cópia do mestre e dos jogadores saem juntas (os jogadores recebem em 1 viagem, não 2)', ops.length === 2 && Math.abs(ops[0][0] - ops[1][0]) < 30, ops.map(o => o[0] + 'ms ' + o[1] + ' ' + o[2]).join(' | '));
  zera(); const pm = []; for (let i = 2; i <= 8; i++) pm.push(ms.save({id:'m1', publicada:true, v:i})); await Promise.all(pm);
  ok('masmorra: 7 gravações seguidas viram no máximo 2', ops.length <= 4, ops.length / 2 + ' gravações');
  ok('masmorra: vale a última', banco['masmorras/m1'].v === 8 && banco['publicas/m1'].v === 8);

  /* ---- tokens (mesa-tokens.js) ---- */
  const tk = fonte('mesa-tokens.js'), corpo = recorta(tk, 'function makeStore(db)');
  const mk3 = new Function('db', 'clone', corpo.replace(/\/\* demonstração[\s\S]*$/, '}') + '; return makeStore(db);');
  const ts = mk3(db, clone);
  zera(); await ts.saveJog('u1', 'pj:a', {x:1, y:1});
  ok('token do jogador: primeira vez cria o documento', banco['tokensJog/u1'] && banco['tokensJog/u1'].pos['pj:a'].x === 1, ops.map(o => o[1]).join(','));
  zera(); const pt = []; for (let i = 2; i <= 20; i++) pt.push(ts.saveJog('u1', 'pj:a', {x:i, y:1})); pt.push(ts.saveJog('u1', 'pj:b', {x:9, y:9})); await Promise.all(pt);
  ok('token do jogador: arrastar 20 passos grava 2 vezes, sem ler antes', ops.length <= 2 && ops.every(o => o[1] === 'update'), ops.length + ' operações: ' + ops.map(o => o[1]).join(','));
  ok('token do jogador: posição final e o outro personagem mantidos', banco['tokensJog/u1'].pos['pj:a'].x === 20 && banco['tokensJog/u1'].pos['pj:b'].x === 9, JSON.stringify(banco['tokensJog/u1'].pos));
  zera(); const pk = []; for (let i = 1; i <= 15; i++) pk.push(ts.saveMest('m1', {i}, {i})); await Promise.all(pk);
  ok('tokens do mestre: 15 movimentos viram 2 gravações, mestre e jogadores juntos', ops.length <= 4 && banco['tokensPub/m1'].i === 15, ops.length / 2 + ' gravações, ' + (Date.now() - t0) + ' ms');
  /* arrastar de verdade: um passo a cada 16 ms (60 por segundo) durante 1 s, com o banco levando 100 ms */
  zera(); const pa = []; for (let i = 0; i < 60; i++){ pa.push(ts.saveJog('u1', 'pj:a', {x:100 + i, y:2})); await new Promise(r => setTimeout(r, 16)); } const fimMov = Date.now() - t0; await Promise.all(pa);
  const chegou = Date.now() - t0;
  ok('arrastar 1 s (60 passos): a posição final chega logo depois do último passo', banco['tokensJog/u1'].pos['pj:a'].x === 159 && chegou - fimMov < 2 * ESPERA + 30, ops.length + ' gravações; último passo em ' + fimMov + ' ms, chegou em ' + chegou + ' ms (antes: 60 passos × 2 viagens = ' + 60 * 2 * ESPERA + ' ms)');
})().catch(e => { console.log('ERRO', e); process.exitCode = 1; });
