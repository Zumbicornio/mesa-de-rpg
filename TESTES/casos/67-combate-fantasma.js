/* Combate "fantasma" (relato da mesa de 19/12): combate que ficou ativo no banco (masmorra excluída, ou velho e nunca encerrado)
   não pode mais valer para o personagem. Só vale o combate mais novo em que ele entrou: o turno, a ação bônus, a Fúria e o pedido
   de jogada seguem esse. Excluir a masmorra encerra o combate dela; o QG do mestre encerra no banco os que sobraram (cmbLimpar). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs !== undefined ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const papel = async q => { $$('button').find(b => b.textContent.trim() === q).click(); await w(400); };
try {
await papel('Mestre');
const js = S.chars.filter(c => !isMasterId(c.ownerId)), A = js[0], B = js[1];
const pj = c => ({charId:c.id, nome:c.nome, bonus:0});
/* combate velho, parado na vez de A */
cmbIniciar('t67-velho', [pj(A)], [], {}); await w(150);
cmbMexer('t67-velho', d => { d.inicio = Date.now() - 4 * 3600e3; d.vez = 'pj:' + A.id; d.rodada = 1; }); await w(150);
ok('1. sozinho, o combate velho ainda vale', CMB.docs['t67-velho'].ativo && FURIA.turno(A).mid === 't67-velho');
/* combate novo com A e B */
cmbIniciar('t67-novo', [pj(A), pj(B)], [], {}); await w(150);
ok('2. com um combate mais novo, o velho vira fantasma (encerrado na tela)', CMB.docs['t67-velho'].ativo === false && CMB.docs['t67-velho'].fantasma && CMB.raw['t67-velho'].ativo === true);
ok('3. o turno de A segue o combate novo', FURIA.turno(A).mid === 't67-novo', FURIA.turno(A).mid);
cmbMexer('t67-novo', d => { d.vez = 'pj:' + B.id; }); await w(150);
ok('4. no combate novo, fora da vez de A, A não está "na vez" (o velho parado na vez dele não conta)', !JOGADA.acoes.turno(A) && FURIA.turno(A).minha === false);
cmbMexer('t67-novo', d => { d.vez = 'pj:' + A.id; }); await w(150);
{ const T = JOGADA.acoes.turno(A); ok('5. na vez de A no combate novo, ação e ação bônus livres', T && T.acao === 0 && T.bonus === 0, JSON.stringify(T)); }
cmbEncerrar('t67-novo'); await w(150);
ok('6. encerrado o novo, o velho continua fantasma (não volta a valer)', !CMB.docs['t67-novo'].ativo && CMB.docs['t67-velho'].ativo === false && !FURIA.turno(A));
/* combate de outro grupo, sem ninguém em comum, continua valendo */
cmbIniciar('t67-outro', [pj(js[2] || B)], [], {}); await w(150);
cmbIniciar('t67-mais', [pj(js[3] || A)], [], {}); await w(150);
ok('7. combates de grupos diferentes, sem personagem em comum, valem juntos', CMB.docs['t67-outro'].ativo && CMB.docs['t67-mais'].ativo || !js[3], Object.keys(CMB.docs).filter(k => CMB.docs[k].ativo).join(','));

/* limpeza no banco (mestre): combate de masmorra que não existe mais e fantasma são encerrados de vez */
{ const gravados = [], db0 = CMB.db;
  CMB.db = {doc:p => ({set:async d => { gravados.push(p + ':' + d.ativo + ':' + (d.fim || '')); }})};
  CMB.raw['t67-sumiu'] = {ativo:true, inicio:Date.now() - 3600e3, rodada:2, vez:'', pjs:[pj(js[2] || B)], mons:[]};
  CMB.docs = cmbVivos({...CMB.docs, ...CMB.raw});
  const ids0 = MAS.lista(); ok('8. a lista das masmorras do mestre chegou', Array.isArray(ids0), ids0 && ids0.length);
  cmbLimpar(); await w(150);
  CMB.db = db0;
  ok('9. o QG do mestre encerra no banco o combate da masmorra excluída e o fantasma', gravados.some(g => /^combate\/t67-sumiu:false:masmorra excluída/.test(g)) && gravados.some(g => /^combate\/t67-velho:false:/.test(g)), gravados.join(' | ')); }

/* excluir a masmorra encerra o combate dela */
{ entrarAba('masmorras'); render(true); await w(500);
  const clica = async (sel, ms = 600) => { const x = $(sel); if (x) x.click(); await w(ms); return !!x; };
  await clica('[data-act="salvar"]', 900);
  const id = (MAS.lista() || [])[0];
  ok('10. masmorra salva aparece na lista do mestre', !!id, (MAS.lista() || []).length);
  cmbIniciar(id, [pj(B)], [], {}); await w(150);
  ok('11. o combate dela está ativo', CMB.docs[id] && CMB.docs[id].ativo);
  await clica('[data-act="tab"][data-tab="salvas"]', 400);
  await clica(`[data-act="excluir"][data-id="${id}"]`, 300); await clica(`[data-act="excluir"][data-id="${id}"]`, 600);
  ok('12. excluir a masmorra encerra o combate dela', CMB.docs[id] && CMB.docs[id].ativo === false && !(MAS.lista() || []).includes(id), JSON.stringify({ativo:CMB.docs[id] && CMB.docs[id].ativo, lista:MAS.lista()})); }
} catch (e){ ok('erro no caso', false, e && e.stack ? e.stack.slice(0, 500) : String(e)); }
return R;
