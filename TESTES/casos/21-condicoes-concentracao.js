/* Condições e efeitos — Fase 4: concentração (uma por personagem, teste de CON depois de dano, Incapacitado/0 PV encerram, fim tira de todos os alvos). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(400); };
const toastTxt = () => (document.getElementById('toast') || {}).textContent || '';
const clicar = async (html, sel) => { const d = document.createElement('div'); d.id = 't-tmp'; d.innerHTML = html; document.getElementById('app').appendChild(d); d.querySelector(sel).click(); await w(300); document.getElementById('t-tmp')?.remove(); };
const E = window.MESA_EFEITOS;

ok('0a. CD: dano 8 → 10', E.cdConc(8) === 10);
ok('0b. CD: dano 30 → 15', E.cdConc(30) === 15);
ok('0c. CD: limite 30 (59 → 29, 60 → 30, 61 e 500 → 30)', E.cdConc(59) === 29 && E.cdConc(60) === 30 && E.cdConc(61) === 30 && E.cdConc(500) === 30);
ok('0d. Atordoado, Paralisado, Petrificado e Inconsciente incapacitam', ['incapacitado','atordoado','paralisado','petrificado','inconsciente'].every(E.incapacita) && !E.incapacita('cego'));

await verComo('Mestre');
const [a, b] = S.chars.slice(0, 2), mid = 'm-teste-conc';
if (!a || !b){ R['fichas'] = 'FALHA · precisa de 2 fichas'; return R; }
aplicarPv(a, 'cura', 999); aplicarPv(b, 'cura', 999); await w(200);
cmbIniciar(mid, [a, b].map(x => ({charId:x.id, nome:x.nome, bonus:0})), [{nome:'Ogro', bonus:0}], {});
await w(200);
[[a, 15], [b, 10]].forEach(([c, t]) => registrarRolagem({charId:c.id, nome:c.nome, rot:'Iniciativa', tipo:'iniciativa', mid, total:t, nat:10, bonus:0, dados:[10]}, true));
const ogro = cmbDoc(mid).mons.find(m => m.nome === 'Ogro');
const alvo3 = [{tipo:'pj', id:a.id, nome:a.nome}, {tipo:'pj', id:b.id, nome:b.nome}, {tipo:'mon', id:ogro.id, nome:'Ogro', mid}];
const concB = {charId:b.id, nome:b.nome}, origB = {id:'pj:' + b.id, nome:b.nome};
const ativos = nome => Object.values(EF._U.mest).filter(e => e.nome === nome);

/* 1. Bênção em 3 alvos mantida por b */
const r1 = EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', origem:origB, conc:concB, dur:{tipo:'rodadas', n:10}}, alvo3); await w(200);
ok('1a. Bênção em 3 alvos ligada à mesma concentração', ativos('Bênção').length === 3 && new Set(ativos('Bênção').map(e => e.conc.id)).size === 1 && !!ativos('Bênção')[0].conc.id);
ok('1b. a fila mostra 🧠 em quem concentra', new RegExp('Concentrando em Bênção').test(cmbBarra({id:mid}, [])));
ok('1c. o quadro de condições de quem concentra mostra o efeito', /Concentrando em Bênção/.test(condBox(b)) && /data-efa="conc-fim"/.test(condBox(b)));
ok('1d. o token do personagem mostra 🧠 e o nome do efeito', /Bênção/.test(infoGrupo(b).conc || ''), infoGrupo(b).conc);

/* 2. segunda concentração: avisa e, confirmada, encerra a primeira em todos os alvos */
const r2 = EF.aplicar({tipo:'efeito', nome:'Escudo da Fé', ico:'🛡️', origem:origB, conc:concB}, [alvo3[0]]);
ok('2a. aplicar outra concentração pede confirmação e não muda nada', !!r2.confirmar && /já mantém concentração em Bênção/.test(r2.confirmar) && ativos('Bênção').length === 3 && !ativos('Escudo da Fé').length, r2.confirmar);
EF.abrir({mid, foco:a.id, v:{tipo:'efeito', nome:'Escudo da Fé', ico:'🛡️', origem:'pj:' + b.id, conc:true}}); await w(300);
document.querySelector('.ef-modal [data-efa="aplicar"]').click(); await w(300);
ok('2b. a janela mostra o aviso com o botão de confirmar', !!document.querySelector('.ef-modal [data-efa="aplicar-conc"]') && ativos('Bênção').length === 3);
document.querySelector('.ef-modal [data-efa="aplicar-conc"]').click(); await w(400);
ok('2c. confirmado: a Bênção sai dos 3 alvos e o Escudo da Fé entra', ativos('Bênção').length === 0 && ativos('Escudo da Fé').length === 1 && !document.querySelector('.ef-modal'));
const evs = () => { const s = DIARIO.sessaoAtiva(); return s ? DIARIO.eventosDe(s.id) : []; };
ok('2d. o diário registra o motivo', evs().some(e => e.tipo === 'condicao_removida' && /concentração de .* terminou/.test(e.texto)));

/* 3. dano em quem concentra: lembrete com a CD certa */
EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', origem:{id:'pj:' + a.id, nome:a.nome}, conc:{charId:a.id, nome:a.nome}}, alvo3); await w(200);
await aplicarPv(a, 'dano', 8); await w(300);
ok('3a. dano de 8 gera lembrete com CD 10', (est(a).concPend || {}).cd === 10 && /Constituição CD 10/.test(toastTxt()), toastTxt());
ok('3b. o mestre vê o lembrete com Manteve/Perdeu', /conc-alerta[^]*CD 10[^]*data-act="conc-ok"[^]*data-act="conc-perdeu"/.test(concAlerta()));
await verComo('Jogador');
const dono = a.ownerId === S.myId, al = concAlerta();
ok('3c. o dono vê o lembrete para rolar, sem os botões do mestre', !dono || (/Rolar Constituição/.test(al) && !/conc-ok/.test(al)));
if (dono){ await clicar(al, '[data-act="conc-rolar"]'); }
ok('3d. depois de rolar, o lembrete some para o jogador', !/Rolar Constituição/.test(concAlerta()));
await verComo('Mestre');
ok('3e. o mestre vê o resultado', !dono || /rolou \d+/.test(concAlerta()));
await clicar(concAlerta(), '[data-act="conc-ok"]');
ok('3f. "Manteve" limpa o lembrete e a concentração continua', !est(a).concPend && ativos('Bênção').length === 3);
await aplicarPv(a, 'dano', 1); await w(200);
await clicar(concAlerta(), '[data-act="conc-perdeu"]');
ok('3g. "Perdeu" encerra a concentração em todos os alvos', ativos('Bênção').length === 0 && !est(a).concPend);

/* 4. dano de 30: CD 15; e cair a 0 PV encerra */
EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', origem:{id:'pj:' + a.id, nome:a.nome}, conc:{charId:a.id, nome:a.nome}}, alvo3); await w(200);
await aplicarPv(a, 'dano', 30); await w(400);
ok('4a. dano de 30 gera lembrete com CD 15', (est(a).concPend || {}).cd === 15);
ok('4b. a 0 PV a concentração termina sozinha', ativos('Bênção').length === 0, 'PV ' + pvAtual(a));
await aplicarPv(a, 'cura', 999); await changeEstado(a, e => { delete e.concPend; }); await w(200);
EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', origem:{id:'pj:' + a.id, nome:a.nome}, conc:{charId:a.id, nome:a.nome}}, alvo3); await w(200);
await aplicarPv(a, 'temp', 60); await w(100); /* sobrevive ao golpe: os PV temporários absorvem, mas o dano sofrido é 60 */
await aplicarPv(a, 'dano', 60); await w(300);
ok('4d. com 60 PV temporários ele segue de pé e concentrado', pvAtual(a) > 0 && ativos('Bênção').length === 3);
ok('4c. dano de 60 na ficha gera lembrete com CD 30 (o máximo)', (est(a).concPend || {}).cd === 30 && /Constituição CD 30/.test(toastTxt()), toastTxt());
await aplicarPv(a, 'cura', 999); await changeEstado(a, e => { delete e.concPend; }); await w(200);

/* 5. Incapacitado encerra a concentração e os efeitos ligados */
EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', origem:{id:'pj:' + a.id, nome:a.nome}, conc:{charId:a.id, nome:a.nome}}, alvo3); await w(200);
const rI = EF.aplicar({tipo:'condicao', k:'atordoado'}, [alvo3[0]]); await w(200);
ok('5. Atordoado (Incapacitado) em quem concentra encerra a Bênção nos 3 alvos', ativos('Bênção').length === 0 && rI.avisos.some(x => /Concentração de/.test(x)), rI.avisos.join(' '));
EF.doAlvo('pj', a.id).forEach(e => EF.remover(e.id, '', {quieto:true}));

/* 6. encerrar a concentração pelo detalhe tira de todos os alvos; o dono vê até o efeito escondido no monstro */
EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', origem:origB, conc:concB}, alvo3.slice(0, 2));
EF.aplicar({tipo:'condicao', k:'paralisado', visivel:false, origem:origB, conc:concB}, [alvo3[2]], {trocarConc:true}); await w(200);
ok('6a. paralisado escondido substituiu a Bênção', ativos('Bênção').length === 0 && EF.concDe(b.id, true).length === 1);
await verComo('Jogador');
ok('6b. o dono de quem concentra vê o efeito que mantém, mesmo escondido', b.ownerId !== S.myId || EF.concDe(b.id).some(e => e.k === 'paralisado'));
await verComo('Mestre');
EF.aplicar({tipo:'efeito', nome:'Bênção', ico:'🙏', origem:origB, conc:concB}, alvo3, {trocarConc:true}); await w(200);
await clicar(condBox(b), '[data-efa="conc-fim"]');
ok('6c. encerrar a concentração da Bênção tira dos 3 alvos', ativos('Bênção').length === 0 && EF.concDe(b.id, true).length === 0);

cmbMexer(mid, d => { d.ativo = false; });
await aplicarPv(a, 'cura', 999);
return R;
