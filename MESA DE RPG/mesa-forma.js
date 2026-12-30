/* ================= FORMA SELVAGEM DO DRUIDA =================
   Pedido de 26/12 (levantamento de concorrentes, item 3). Regras: SRD 5.2.1 (Wild Shape) e o Círculo da Lua (dados-regras.js).
   Enquanto a forma vale, derive() (mesa.html) troca os números da ficha pelos da fera:
     troca   Força, Destreza, Constituição, CA, deslocamento, ataques, visão no escuro, resistências a dano, tamanho e figura do token;
     mantém  PV e dados de vida, Inteligência, Sabedoria, Carisma, características de classe, talentos e idiomas;
     soma    proficiências dos dois (perícias e resistências ficam com o maior valor);
     PV temporários = nível de Druida (3 × no Círculo da Lua); não conjura (menos nível 18 e as magias do Círculo da Lua), a concentração continua;
     o equipamento se funde à forma: armas, armadura, escudo e itens não contam.
   Quem vira é o jogador (ação bônus, 1 uso), sem aprovação; dono e mestre podem encerrar. Acaba sozinha se ficar incapacitado, cair a 0 PV,
   passar o tempo (metade do nível em horas; conta o "passar tempo" do mestre e o descanso curto) ou no descanso longo.
   Banco: nada novo. Fica em estado/<dono>.chars[ficha]:
     formasC [nomes em inglês das formas conhecidas]
     forma {on, en, at, dur (minutos), min (já passados), fim (motivo)}
   O update mescla os campos: desligar grava on:false. Nos chips (ficha, token, fila) é um efeito "virtual" (id forma:<ficha>), como a Fúria.
   Só entram as feras do livro de regras livre (dados-srd.js), sem as edições do mestre, para dono e mestre verem os mesmos números. */
window.MESA_FORMA = function(M){
'use strict';
const h = M.h, AB = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'];
const sem = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const num = s => parseFloat(String(s).replace(',', '.')), sinal = n => (n < 0 ? '−' : '+') + Math.abs(n);
const TIPO = {contundente:'concussão', venenoso:'veneno', acido:'ácido', eletrico:'elétrico', necrotico:'necrótico', psiquico:'psíquico'};
const tipoDe = t => TIPO[sem(t)] || String(t).toLowerCase();
const nd = cr => { const p = String(cr).split('/'); return p[1] ? +p[0] / +p[1] : +p[0] || 0; };
const SUGERIDAS = ['Rat', 'Riding Horse', 'Spider', 'Wolf'];
/* magias do Círculo da Lua: podem ser conjuradas na forma */
const DA_LUA = ['curar ferimentos', 'raio lunar', 'estrelas cintilantes', 'conjurar animais', 'fonte de luar', 'curar ferimentos em massa'];

/* ---------- a fera, lida da ficha do livro ---------- */
/* "Mordida. Jogada de Ataque Corpo a Corpo: +5, alcance 1,5 m. Acerto: 7 (1d8 + 3) de dano Perfurante mais 7 (2d6) de dano Venenoso. Se o alvo..." */
const DANO = /^\s*(\d+)(?:\s*\(\s*(\d+d\d+)\s*(?:([+\-−])\s*(\d+)\s*)?\))?\s*de dano (?:de )?([A-Za-zÀ-ú]+)/;
function pedaco(s){ const m = DANO.exec(s); return m ? {fim:m[0].length, dado:m[2] || m[1], mod:m[4] ? (m[3] === '+' ? 1 : -1) * +m[4] : 0, tipo:tipoDe(m[5])} : null; }
function lerAtaque(linha, id, atr){
  const i = linha.search(/Jogada de Ataque/), ac = linha.indexOf('Acerto:'); if (i < 0 || ac < 0) return null;
  const nome = linha.slice(0, i).trim().replace(/\.$/, '').split(/\.\s+/).pop(), cab = linha.slice(i, ac), b = /:\s*([+\-−]\s*\d+)/.exec(cab); if (!b) return null;
  let r = linha.slice(ac + 7); const p = pedaco(r); if (!p) return null; r = r.slice(p.fim);
  const mais = [], modos = [], notas = []; let m;
  while ((m = /^\s*mais\s/.exec(r))){ const q = pedaco(r.slice(m[0].length)); if (!q) break; mais.push({dado:q.dado, mod:q.mod, tipo:q.tipo}); r = r.slice(m[0].length + q.fim); }
  /* dano maior quando a fera corre até o alvo: outra forma de atacar, para o jogador escolher */
  if ((m = /^\s*,?\s*ou\s/.exec(r))){ const q = pedaco(r.slice(m[0].length)); if (q) modos.push({k:'corrida', rot:'Com corrida', dado:q.dado, mod:q.mod, titulo:'Se correu em linha reta até o alvo'}); }
  else if ((m = /sofre\s+(\d+\s*\(\d+d\d+\)\s*de dano (?:de )?[A-Za-zÀ-ú]+) extra/.exec(r))){ const q = pedaco(m[1]); if (q && q.tipo === p.tipo) modos.push({k:'corrida', rot:'Com corrida', dado:p.dado, mod:p.mod, extra:q.dado, titulo:'Se correu em linha reta até o alvo'}); }
  const v = /\((com Vantagem[^)]*)\)/i.exec(cab); if (v) notas.push(v[1]);
  const dist = /à Distância/i.test(cab) && !/Corpo a Corpo/i.test(cab), al = /(?:alcance|distância)\s+([\d,]+)(?:\/([\d,]+))?\s*m/.exec(cab.replace(/^[^:]*:/, '')), pes = x => Math.round(num(x) / 1.5) * 5;
  const mF = Math.floor((atr[0] - 10) / 2), mD = Math.floor((atr[1] - 10) / 2);
  return {id, nome, forma:true, dist, ab:dist || (p.mod !== mF && p.mod === mD) ? 'DES' : 'FOR', prof:true, atk:parseInt(b[1].replace('−', '-').replace(/\s/g, ''), 10), dado:p.dado, mod:p.mod, dano:p.tipo,
    props:!dist && al && num(al[1]) >= 3 ? ['alcance'] : [], alc:dist && al ? pes(al[1]) + (al[2] ? '/' + pes(al[2]) : '') : '', modos, notas, mais, obs:r.replace(/^[\s.,;]+(?:e\s)?/, '').trim(), bonus:0, base:'forma', cat:''};
}
const NUMERO = {um:1, uma:1, dois:2, duas:2, tres:3, quatro:4};
const CACHE = {};
function fera(en){
  if (Object.prototype.hasOwnProperty.call(CACHE, en)) return CACHE[en];
  const o = M.ficha(en); if (!o || !/Fera/.test(o.tipo || '') || /Enxame/.test(o.tipo)) return null;
  const linhas = (o.secoes || []).flatMap(([s, ls]) => ls.map(l => [s, l])), ataques = [], textos = []; let multi = 1;
  linhas.forEach(([s, l]) => {
    if (/^Ataque Múltiplo\./.test(l)){ const f = sem(l.split(/\.\s+/)[1] || ''); let n = 0; for (const x of f.matchAll(/\b(uma?|dois|duas|tres|quatro) ataques?\b/g)) n += NUMERO[x[1]]; multi = Math.max(multi, n); }
    const a = lerAtaque(l, 'forma:' + en + ':' + ataques.length, o.atr); if (a) ataques.push(a); else textos.push([s, l]); });
  const info = k => ((o.info || []).find(x => x[0] === k) || [])[1] || '', pares = t => [...String(t).matchAll(/([A-Za-zÀ-ú ]+?)\s*([+\-−]\s*\d+)/g)].map(m => [sem(m[1]), parseInt(m[2].replace('−', '-').replace(/\s/g, ''), 10)]);
  const desl = String(o.desl || ''), met = r => { const m = r.exec(desl); return m ? num(m[1]) : 0; }, anda = met(/^([\d,]+)\s*m/), voo = met(/voo\s+([\d,]+)/), nada = met(/natação\s+([\d,]+)/), sent = info('Sentidos');
  /* no mapa há um deslocamento só: vale o de andar ou o de voo, o que for maior; o de nado, para quem quase não anda (tubarão) */
  const mapa = Math.max(anda, voo, anda <= 1.5 ? nada : 0), ve = k => { const m = new RegExp(k + '\\s+([\\d,]+)', 'i').exec(sent); return m ? num(m[1]) : 0; };
  return CACHE[en] = {en, nome:M.nomePt(en), tipo:o.tipo, tam:String(o.tipo).split(' ')[0], cr:o.cr, nd:nd(o.cr), ca:parseInt(o.ca, 10) || 10, atr:o.atr, desl, ft:Math.round(mapa / 1.5) * 5, voa:voo > 0,
    ve:Math.max(ve('Visão no Escuro'), ve('Percepção às Cegas')), sentidos:sent, salva:Object.fromEntries(pares(info('Salvaguardas')).map(([k, v]) => [k.toUpperCase(), v])), pericias:Object.fromEntries(pares(info('Perícias'))),
    resist:info('Resistências').split(/[,;]/).map(x => x.trim()).filter(Boolean).map(tipoDe), ataques, textos, multi};
}

/* ---------- quem pode o quê ---------- */
const lua = c => c.nivel >= 3 && /\blua\b/i.test(M.sub(c));
function limite(c){ const n = +c.nivel || 1; return {qtd:n >= 8 ? 8 : n >= 4 ? 6 : 4, nd:Math.max(n >= 8 ? 1 : n >= 4 ? .5 : .25, lua(c) ? Math.floor(n / 3) : 0), voa:n >= 8}; }
const ndTxt = n => n === .25 ? '1/4' : n === .5 ? '1/2' : String(n);
const serve = (c, f) => { const L = limite(c); return !!f && f.nd <= L.nd && (L.voa || !f.voa); };
const elegiveis = c => M.nomes().map(fera).filter(f => serve(c, f)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
const conhecidas = c => { const l = M.bruto(c).formasC; return (Array.isArray(l) ? l : []).map(fera).filter(Boolean); };
const duracao = c => Math.max(1, Math.floor((+c.nivel || 1) / 2)) * 60;
const tempoTxt = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + m % 60 + ' min' : ''}` : m + ' min';
const ficha = id => M.chars().find(c => c.id === id);
const bruta = c => { const f = c && M.bruto(c).forma; return f && f.on && f.en ? f : null; };
/* por que a forma não vale mais ('' = vale). Nada aqui chama derive(): derive() chama ativa() */
function porque(c, f){
  if (c.classe !== 'druida' || !fera(f.en)) return 'a ficha mudou';
  if ((+M.bruto(c).dano || 0) >= M.maxPv(c)) return 'caiu a 0 PV';
  if ((+f.min || 0) >= (+f.dur || 60)) return 'o tempo acabou';
  const x = M.incapaz(c.id); return x ? 'ficou ' + x : '';
}
/* a fera valendo agora (com .f = o estado) ou null */
function ativa(c){ const f = bruta(c); return f && !porque(c, f) ? {...fera(f.en), f, lua:lua(c)} : null; }
/* '' = pode conjurar; senão, o motivo */
function semMagia(c, magia){
  if (!bruta(c) || !ativa(c) || c.nivel >= 18) return '';
  return lua(c) ? (magia && DA_LUA.includes(sem(magia)) ? '' : 'Na Forma Selvagem, só dá para conjurar as magias do Círculo da Lua.') : 'Na Forma Selvagem não dá para conjurar.';
}

/* ---------- os números (chamados por derive) ---------- */
/* a ficha sem o equipamento e com o corpo da fera */
const corpo = (c, F) => ({...c, atributos:{...c.atributos, FOR:F.atr[0], DES:F.atr[1], CON:F.atr[2]}, armadura:'nenhuma', escudo:false, armas:[], inventario:[], caBonus:0});
function aplicar(d, F){
  d.forma = F; d.ac = F.lua ? Math.max(F.ca, 13 + d.m.SAB) : F.ca; d.tracos = []; d.linTraco = '';
  d.saves.forEach(s => { const v = F.salva[s.a]; if (v == null) return; s.v = Math.max(s.v, v, d.m[s.a] + d.P); s.prof = true; });
  d.skills.forEach(s => { const v = F.pericias[sem(s.n)]; if (v == null) return; s.v = Math.max(s.v, v, s.prof ? s.v : s.v + d.P); s.prof = true; });
  d.passiva = 10 + d.skills.find(s => s.k === 'percepcao').v; d.passVant = 0;
  d.desl = Math.max(0, F.ft + d.deslExtra - d.deslPen); d.deslNota = [F.nome + ': ' + F.desl, d.deslNota].filter(Boolean).join(' · ');
  d.ataques = F.ataques.map(a => ({...a, props:[...a.props], modos:a.modos.map(m => ({...m})), notas:[...a.notas]}));
}

/* ---------- virar e voltar ---------- */
function podeVirar(c, F){
  const u = M.usos(c), nao = m => ({ok:false, motivo:m});
  if (c.classe !== 'druida' || c.nivel < 2) return nao('A Forma Selvagem é do Druida, a partir do nível 2.');
  if (F && !serve(c, F)) return nao(`${F.nome} não serve: neste nível, ND até ${ndTxt(limite(c).nd)}${limite(c).voa ? '' : ' e sem voo'}.`);
  if (u.livres <= 0) return nao('Sem usos de Forma Selvagem. Um descanso curto devolve 1; o longo, todos.');
  if ((+M.bruto(c).dano || 0) >= M.maxPv(c)) return nao('Está com 0 PV.');
  const x = M.incapaz(c.id); if (x) return nao('Não dá para agir: está ' + x + '.');
  const b = M.bonus(c); return b && !b.ok ? nao('Ação bônus já usada neste turno.') : {ok:true, motivo:''};
}
function evento(tipo, c, texto, motivo){
  M.evento(tipo, {charId:c.id, charNome:c.nome, segredo:M.oculta(c), texto, dados:{efeito:'forma:' + c.id, tipo:'efeito', k:'', nome:'Forma Selvagem', alvo:{tipo:'pj', id:c.id, nome:c.nome}, visivel:!M.oculta(c), ...(motivo ? {motivo} : {})}});
}
async function virar(c, en){
  if (!c || !M.isMine(c)) return false;
  const e = M.efetiva(c), F = fera(en); if (!F || !conhecidas(c).some(x => x.en === en)) return false;
  const p = podeVirar(e, F); if (!p.ok){ M.toast(p.motivo); return false; }
  const u = M.usos(c), b = M.bonus(c), temp = e.nivel * (lua(e) ? 3 : 1), resta = u.livres - 1;
  await M.mudar(c, s => { if (b && b.ch) M.marcaBonus(s, b.ch, 'Forma Selvagem'); s.recursos ||= {}; s.recursos.forma = Math.min(u.total, (+s.recursos.forma || 0) + 1); s.temp = Math.max(+s.temp || 0, temp);
    s.forma = {on:true, en, at:Date.now(), dur:duracao(e), min:0, fim:''}; });
  const r = resta === 1 ? 'resta 1 uso' : resta ? `restam ${resta} usos` : 'era o último uso';
  evento('condicao_aplicada', c, `${c.nome} assumiu a forma de ${F.nome} (${r})`);
  M.toast(`🐾 ${c.nome} virou ${F.nome}: ${temp} PV temporários, por até ${tempoTxt(duracao(e))} (${r}).`); M.render(); return true;
}
const meus = new Set();
async function voltar(c, motivo, op){
  const f = c && bruta(c); if (!f || !M.isMine(c)) return false; op = op || {};
  /* voltar por vontade própria é ação bônus; o mestre e os fins automáticos não gastam nada */
  const b = op.gasta ? M.bonus(c) : null; if (b && !b.ok){ M.toast('Voltar à forma normal gasta a ação bônus, e ela já foi usada neste turno.'); return false; }
  meus.add(c.id + ':' + f.at);
  await M.mudar(c, s => { if (b && b.ch) M.marcaBonus(s, b.ch, 'voltar à forma normal'); desligar(s, motivo); });
  evento('condicao_removida', c, `${c.nome} voltou à forma normal${motivo ? ' · ' + motivo : ''}`, motivo);
  M.toast(`${c.nome} voltou à forma normal${motivo ? ': ' + motivo : ''}.`); M.render(); return true;
}
function desligar(s, motivo){ if (s.forma && s.forma.on) s.forma = {...s.forma, on:false, fim:motivo || ''}; }
/* dentro do changeEstado do descanso: o curto conta 1 hora; o longo encerra */
function descanso(s, longo){ if (!s.forma || !s.forma.on) return; const min = (+s.forma.min || 0) + 60; if (longo || min >= (+s.forma.dur || 60)) desligar(s, 'descanso'); else s.forma = {...s.forma, min}; }
/* o mestre passou o tempo */
function tempo(min){ if (M.mestre() && min > 0) M.chars().forEach(c => { const f = bruta(c); if (f) M.mudar(c, s => { s.forma = {...s.forma, min:(+s.forma.min || 0) + min}; }); }); }
/* a cada desenho da tela (dono e mestre): grava o fim quando a forma deixa de valer; avisa o dono quando outra pessoa encerrou */
const feito = new Set(), antes = {};
function vigia(){
  M.chars().forEach(c => { if (c.classe !== 'druida' && !antes[c.id]) return; if (!M.isMine(c)) return;
    const f = bruta(c), tinha = antes[c.id]; antes[c.id] = f ? f.at : 0;
    if (!f){ const x = (M.bruto(c).forma || {}).fim; if (tinha && !M.mestre() && !meus.has(c.id + ':' + tinha)) M.toast(`${c.nome} voltou à forma normal${x ? ': ' + x : ''}.`); return; }
    const p = porque(M.efetiva(c), f), k = c.id + ':' + f.at; if (p && !feito.has(k)){ feito.add(k); voltar(c, p); } });
}

/* ---------- formas conhecidas ---------- */
async function aprender(c, ens){
  if (!c || !M.isMine(c)) return; const e = M.efetiva(c), tem = conhecidas(c).map(f => f.en), L = limite(e);
  const novas = ens.filter(en => !tem.includes(en) && serve(e, fera(en))).slice(0, Math.max(0, L.qtd - tem.length));
  if (!novas.length){ M.toast(tem.length >= L.qtd ? `Neste nível, o limite é de ${L.qtd} formas. Tire uma antes.` : 'Escolha uma fera da lista.'); return; }
  await M.mudar(c, s => { s.formasC = [...tem, ...novas]; }); M.render();
}
async function esquecer(c, en){ if (!c || !M.isMine(c)) return; await M.mudar(c, s => { s.formasC = conhecidas(c).map(f => f.en).filter(x => x !== en); }); M.render(); }

/* ---------- telas ---------- */
const btVoltar = (c, rot) => `<button type="button" class="btn sm" data-act="forma-fim" data-id="${h(c.id)}">${rot || 'Voltar à forma normal'}</button>`;
const resta = f => tempoTxt(Math.max(0, (+f.dur || 60) - (+f.min || 0)));
const golpe = a => `${a.nome} ${sinal(a.atk)}, ${a.dado}${a.mod ? sinal(a.mod) : ''} ${a.dano}${a.mais.map(x => ` + ${x.dado} ${x.tipo}`).join('')}`;
/* quadro na ficha */
function painel(c){
  const e = M.efetiva(c); if (e.classe !== 'druida' || e.nivel < 2) return '';
  const pode = M.isMine(c), F = ativa(e), L = limite(e), K = conhecidas(c), u = M.usos(c), tem = new Set(K.map(f => f.en));
  const agora = F ? `<div class="notice forma-on" style="margin-bottom:10px"><div class="row between" style="gap:8px"><b>🐾 Agora é ${h(F.nome)}</b>${pode ? btVoltar(c) : ''}</div>
      <div class="small">${h(F.tam)} · ${h(F.desl)} · ${h(F.sentidos)} · faltam ${resta(F.f)}</div>
      <div class="small muted">Os atributos físicos, a CA, o deslocamento, os ataques e o token já são os da fera. Seus PV continuam os mesmos. O equipamento se fundiu à forma e não conta${e.nivel >= 18 ? '.' : F.lua ? '; só dá para conjurar as magias do Círculo da Lua.' : '; não dá para conjurar, mas a concentração continua.'}</div>
      ${F.multi > 1 ? `<div class="small">Ataque Múltiplo: ${F.multi} ataques por ação.</div>` : ''}
      ${F.textos.filter(([, l]) => !/^Ataque Múltiplo\./.test(l)).map(([s, l]) => { const i = l.indexOf('. '); return `<div class="small" style="margin-top:4px">• <b>${h(l.slice(0, i))}</b>${s === 'Traços' || s === 'Ações' ? '' : ` <span class="muted">(${h(s.toLowerCase())})</span>`}<b>.</b> ${h(l.slice(i + 2))}</div>`; }).join('')}
      ${e.nivel >= 7 ? '<div class="small" style="margin-top:4px">• <b>Golpe Primal</b>, se foi a sua escolha: uma vez por turno, some o dano extra ao acertar com o ataque da fera.</div>' : ''}
      ${F.lua && e.nivel >= 6 ? '<div class="small" style="margin-top:4px">• <b>Formas do Círculo Aprimoradas</b>: o dano dos ataques pode ser Radiante, e você soma o mod. de Sabedoria às salvaguardas de Constituição.</div>' : ''}</div>` : '';
  const linha = f => { const p = F && F.en === f.en ? {ok:false, motivo:'É a forma de agora'} : podeVirar(e, f); return `<div class="li" style="align-items:center;gap:8px"><span><b>${h(f.nome)}</b> <span class="small muted">ND ${h(f.cr)}</span><br><span class="small muted">CA ${F_ca(e, f)} · ${h(f.desl)}${f.ataques.length ? ' · ' + h(f.ataques.map(golpe).join('; ')) : ''}</span></span>
      ${pode ? `<span class="row" style="gap:6px;flex-wrap:nowrap"><button type="button" class="btn sm${p.ok ? ' pri' : ''}" data-act="forma-virar" data-id="${h(c.id)}" data-en="${h(f.en)}"${p.ok ? '' : ` disabled title="${h(p.motivo)}"`}>Virar</button><button type="button" class="btn sm" data-act="forma-tirar" data-id="${h(c.id)}" data-en="${h(f.en)}" aria-label="Tirar ${h(f.nome)} das formas conhecidas" title="Tirar das formas conhecidas">✕</button></span>` : ''}</div>`; };
  const falta = L.qtd - K.length, novas = pode && falta > 0 ? elegiveis(e).filter(f => !tem.has(f.en)) : [], p0 = podeVirar(e, null);
  return `<div class="panel" data-forma="${h(c.id)}"><div class="row between"><h3 style="margin:0">🐾 Forma Selvagem</h3><span class="small muted">${u.livres} de ${u.total} usos</span></div>${agora}
    <div class="small muted" style="margin:6px 0">Formas conhecidas: <b>${K.length} de ${L.qtd}</b> · ND até ${ndTxt(L.nd)}${L.voa ? '' : ' · sem voo até o nível 8'}. Virar gasta a ação bônus e dura até ${tempoTxt(duracao(e))}. Num descanso longo, você pode trocar uma forma.</div>
    ${pode && !F && K.length && !p0.ok ? `<div class="small" style="margin-bottom:6px;color:var(--orange)">${h(p0.motivo)}</div>` : ''}
    ${K.length ? `<div class="list">${K.map(linha).join('')}</div>` : ''}
    ${novas.length ? `<div class="row" style="gap:6px;margin-top:8px"><select data-forma-sel aria-label="Fera para aprender" style="flex:1;min-width:160px"><option value="">Escolha uma fera…</option>${novas.map(f => `<option value="${h(f.en)}">${h(f.nome)} · ND ${h(f.cr)} · CA ${f.ca}</option>`).join('')}</select><button type="button" class="btn sm" data-act="forma-add" data-id="${h(c.id)}">Aprender</button>${K.length ? '' : `<button type="button" class="btn sm" data-act="forma-sug" data-id="${h(c.id)}" title="${h(SUGERIDAS.map(x => M.nomePt(x)).join(', '))}">Usar as 4 sugeridas</button>`}</div>` : ''}</div>`;
}
const F_ca = (c, f) => lua(c) ? Math.max(f.ca, 13 + Math.floor(((c.atributos || {}).SAB || 10) / 2) - 5) : f.ca;
/* na linha do recurso */
function linha(c){ if (!M.isMine(c)) return ''; return bruta(c) ? ' ' + btVoltar(c) : ` <button type="button" class="btn sm" data-act="forma-ver" data-id="${h(c.id)}">Escolher a forma</button>`; }
/* "O que fazer agora", durante o combate */
function agora(c){
  if (c.classe !== 'druida' || !M.emCombate(c) || bruta(c) || !conhecidas(c).length || !podeVirar(M.efetiva(c), null).ok) return null; const u = M.usos(c);
  return {k:'forma', ic:'🐾', txt:`<b>Você pode usar a Forma Selvagem</b> (ação bônus). <span class="muted small">${u.livres} de ${u.total} usos.</span>`, btn:`<button type="button" class="btn sm" data-act="forma-ver" data-id="${h(c.id)}">Escolher a forma</button>`};
}
function virtuais(){
  return M.chars().map(c => { const F = bruta(c) && ativa(M.efetiva(c)); return F ? {id:'forma:' + c.id, virtual:'forma', sessao:'', alvo:{tipo:'pj', id:c.id, nome:c.nome, mid:''}, tipo:'efeito', k:'', nome:'Forma de ' + F.nome, ico:'🐾',
    desc:`CA ${F_ca(c, F)}, ${F.desl}. ${F.ataques.map(golpe).join('; ')}. O QG já usa os números da fera na ficha e no mapa.`, lembrete:'', origem:null, conc:null, grupo:'', visivel:!M.oculta(c), criadoEm:F.f.at || 1, fimEm:null, fimMotivo:'', dur:{tipo:'indefinida', txt:'Faltam ' + resta(F.f)}} : null; }).filter(Boolean);
}
document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-act^="forma-"]'); if (!t || t.disabled) return;
  const c = ficha(t.dataset.id), a = t.dataset.act; if (!c) return;
  if (a === 'forma-virar') virar(c, t.dataset.en); else if (a === 'forma-tirar') esquecer(c, t.dataset.en); else if (a === 'forma-sug') aprender(c, SUGERIDAS);
  else if (a === 'forma-fim'){ const outro = M.mestre() && !M.dono(c); voltar(c, outro ? 'o mestre encerrou' : '', {gasta:!outro}); }
  else if (a === 'forma-add'){ const s = t.parentNode.querySelector('[data-forma-sel]'); aprender(c, [s ? s.value : '']); }
  else if (a === 'forma-ver'){ const q = [...document.querySelectorAll('[data-forma]')].find(x => x.dataset.forma === c.id); if (q) q.scrollIntoView({behavior:'smooth', block:'center'}); }
});
return {ativa, corpo, aplicar, semMagia, virar, voltar, podeVirar, descanso, tempo, vigia, virtuais, painel, linha, agora, aprender, esquecer, emForma:c => !!bruta(c), teste:{fera, limite, elegiveis, conhecidas, lua}};
};
