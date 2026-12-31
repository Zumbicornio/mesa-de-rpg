/* Mesa de RPG — Importar ficha pronta (pedido de 23/12; fontes escolhidas pelo usuário: PDF preenchido e arquivo do próprio QG).
   1. PDF exportado pelo D&D Beyond (campos de formulário: CharacterName, CLASS LEVEL, RACE, STR..., Eq Name0..., spellName0...).
      O QG lê os campos sozinho (sem pdf.js nem internet): objetos soltos e, se houver, fluxos de objetos comprimidos.
   2. Ficha exportada pelo QG (o HTML leva os dados no bloco <script id="dados-da-ficha">, formato fichas-dnd55).
   A ficha sai montada direto com os números do arquivo (atributos, PV máximo, nível), sem passar pela criação passo a passo:
   o mestre confere a prévia e cria; o jogador envia ao mestre (pedido 'importar') e o mestre aprova. Tudo passa por limpar(),
   também na aprovação (o pedido guardado nunca é confiado).
   Nunca declarar const/let no nível de cima deste arquivo (colidiria com o mesa.html).
   M = {h, toast, render, mestre(), myId(), pessoas(), nomeDe(id), dados(), salvar(c), pedir(req)} */
window.MESA_IMPORTAR = function(M){
'use strict';
const h = M.h;
const I = {aberto:false, prev:null, erro:'', lendo:false, nome:'', dono:''};
const norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
const int = (v, a, b, d) => { const n = Math.floor(+String(v == null ? '' : v).replace(/[^\d+\-−.]/g, '').replace('−', '-')); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };

/* ===== leitor de campos de PDF ===== */
const DOC = {0x80:'•', 0x81:'†', 0x82:'‡', 0x83:'…', 0x84:'—', 0x85:'–', 0x86:'ƒ', 0x87:'⁄', 0x88:'‹', 0x89:'›', 0x8a:'−', 0x8b:'‰', 0x8c:'„', 0x8d:'“', 0x8e:'”', 0x8f:'‘', 0x90:'’', 0x91:'‚', 0x92:'™', 0x93:'ﬁ', 0x94:'ﬂ', 0xa0:'€'};
function decPdf(x){
  if (x.charCodeAt(0) === 0xfe && x.charCodeAt(1) === 0xff){ let o = ''; for (let i = 2; i + 1 < x.length; i += 2) o += String.fromCharCode(x.charCodeAt(i) * 256 + x.charCodeAt(i + 1)); return o; }
  if (x.charCodeAt(0) === 0xef && x.charCodeAt(1) === 0xbb && x.charCodeAt(2) === 0xbf){ try { return decodeURIComponent(escape(x.slice(3))); } catch {} }
  let o = ''; for (let i = 0; i < x.length; i++){ const c = x.charCodeAt(i); o += DOC[c] || x[i]; } return o;
}
/* string literal "( ... )" a partir de i (no "("): [texto, posição depois] */
function literal(s, i){
  let d = 0, o = '';
  for (; i < s.length; i++){
    const c = s[i];
    if (c === '\\'){ const n = s[++i];
      if (n === 'n') o += '\n'; else if (n === 'r') o += '\r'; else if (n === 't') o += '\t'; else if (n === 'b') o += '\b'; else if (n === 'f') o += '\f';
      else if (n >= '0' && n <= '7'){ let k = n; while (k.length < 3 && s[i + 1] >= '0' && s[i + 1] <= '7') k += s[++i]; o += String.fromCharCode(parseInt(k, 8) & 255); }
      else if (n === '\r'){ if (s[i + 1] === '\n') i++; } else if (n !== '\n') o += n;
      continue; }
    if (c === '('){ d++; if (d === 1) continue; } else if (c === ')'){ d--; if (d === 0) return [o, i + 1]; }
    o += c;
  }
  return [o, i];
}
const hexa = t => { const x = t.replace(/[^0-9a-f]/gi, ''); let r = ''; for (let q = 0; q < x.length; q += 2) r += String.fromCharCode(parseInt((x.substr(q, 2) + '0').slice(0, 2), 16)); return r; };
/* valor depois de uma chave (/T, /V): string, hexa ou nome */
function valorEm(o, i){
  while (/\s/.test(o[i])) i++;
  if (o[i] === '(') return decPdf(literal(o, i)[0]);
  if (o[i] === '<' && o[i + 1] !== '<'){ const f = o.indexOf('>', i); return f > 0 ? decPdf(hexa(o.slice(i + 1, f))) : null; }
  if (o[i] === '/'){ const m = /^\/([^\s\/<>\[\]()]*)/.exec(o.slice(i, i + 80)); return m ? '/' + m[1] : null; }
  return null;
}
const latin1 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return s; };
async function inflar(txt){
  if (typeof DecompressionStream !== 'function') return null;
  const u8 = new Uint8Array(txt.length); for (let i = 0; i < txt.length; i++) u8[i] = txt.charCodeAt(i) & 255;
  try { const r = new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate'))); return latin1(new Uint8Array(await r.arrayBuffer())); } catch { return null; }
}
async function camposPdf(buf){
  const s = latin1(new Uint8Array(buf));
  if (!/%PDF-/.test(s.slice(0, 1024))) throw new Error('Este arquivo não é um PDF.');
  if (/\/Encrypt\s*\d+\s+\d+\s+R/.test(s)) throw new Error('Este PDF está protegido (criptografado), e o QG não consegue ler os campos. Exporte de novo, sem senha.');
  const objs = [], re = /\d+\s+\d+\s+obj\b([\s\S]*?)\bendobj/g; let m;
  while ((m = re.exec(s))) objs.push(m[1]);
  /* fluxos de objetos (PDF 1.5+): os campos podem estar comprimidos dentro deles */
  for (const o of objs.slice()){
    if (!/\/Type\s*\/ObjStm/.test(o)) continue;
    const a = o.indexOf('stream'), b = o.lastIndexOf('endstream'); if (a < 0 || b < a) continue;
    let st = o.slice(a + 6, b).replace(/^\r?\n/, ''); const len = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(o);
    st = len && +len[1] <= st.length ? st.slice(0, +len[1]) : st.replace(/\r?\n$/, '');
    const dados = /\/FlateDecode/.test(o) ? await inflar(st) : st; if (!dados) continue;
    const N = +((/\/N\s+(\d+)/.exec(o) || [])[1] || 0), F = +((/\/First\s+(\d+)/.exec(o) || [])[1] || 0);
    const cab = dados.slice(0, F).trim().split(/\s+/).map(Number), offs = [];
    for (let i = 0; i + 1 < cab.length && offs.length < N; i += 2) offs.push(cab[i + 1]);
    offs.forEach((off, i) => objs.push(dados.slice(F + off, i + 1 < offs.length ? F + offs[i + 1] : undefined)));
  }
  const out = {};
  for (const o of objs){
    const t = /\/T\s*(\(|<(?!<))/.exec(o); if (!t) continue;
    const nome = valorEm(o, t.index + 2); if (!nome) continue;
    const v = /\/V\s*(\(|<(?!<)|\/)/.exec(o); const val = v ? valorEm(o, v.index + 2) : null;
    const k = nome.replace(/\s+/g, ' ').trim();
    if (val != null && val !== '/Off' && (out[k] == null || out[k] === '')) out[k] = val;
    else if (!(k in out)) out[k] = '';
  }
  return out;
}

/* ===== D&D Beyond → ficha do QG ===== */
const CLS_EN = {barbarian:'barbaro', bard:'bardo', cleric:'clerigo', druid:'druida', fighter:'guerreiro', monk:'monge', paladin:'paladino', ranger:'patrulheiro', rogue:'ladino', sorcerer:'feiticeiro', warlock:'bruxo', wizard:'mago', artificer:''};
const ESP_EN = [[/dwarf|anao/, 'anao'], [/dragonborn|draconato/, 'draconato'], [/\belf\b|elfo|drow/, 'elfo'], [/gnome|gnomo/, 'gnomo'], [/goliath|golias/, 'golias'], [/halfling/, 'halfling'], [/human|humano/, 'humano'], [/\borc\b/, 'orc'], [/tiefling/, 'tiefling']];
const BG_EN = {acolyte:'acolito', artisan:'artesao', charlatan:'charlatao', criminal:'criminoso', entertainer:'artista', farmer:'fazendeiro', guard:'guarda', guide:'guia', hermit:'eremita', merchant:'mercador', noble:'nobre', sage:'sabio', sailor:'marinheiro', scribe:'escriba', soldier:'soldado', wayfarer:'andarilho'};
const PER_EN = {acrobatics:'acrobacia', animal:'adestrar', animalhandling:'adestrar', arcana:'arcanismo', athletics:'atletismo', deception:'enganacao', history:'historia', insight:'intuicao', intimidation:'intimidacao', investigation:'investigacao', medicine:'medicina', nature:'natureza', perception:'percepcao', performance:'atuacao', persuasion:'persuasao', religion:'religiao', sleightofhand:'prestidigitacao', stealth:'furtividade', survival:'sobrevivencia'};
const ARMA_EN = {dagger:'adaga', javelin:'azagaia', quarterstaff:'bordao', club:'clava', greatclub:'clava_grande', sickle:'foice_curta', spear:'lanca', mace:'maca', handaxe:'machadinha', 'light hammer':'martelo_leve', shortbow:'arco_curto', 'light crossbow':'besta_leve', 'crossbow light':'besta_leve', dart:'dardo', sling:'funda', halberd:'alabarda', whip:'chicote', scimitar:'cimitarra', shortsword:'espada_curta', greatsword:'espada_grande', longsword:'espada_longa', glaive:'glaive', lance:'lanca_montaria', morningstar:'maca_estrela', battleaxe:'machado_batalha', greataxe:'machado_grande', maul:'malho', flail:'mangual', warhammer:'martelo_guerra', 'war pick':'picareta', pike:'pique', rapier:'rapieira', trident:'tridente', longbow:'arco_longo', 'hand crossbow':'besta_mao', 'crossbow hand':'besta_mao', 'heavy crossbow':'besta_pesada', 'crossbow heavy':'besta_pesada', blowgun:'zarabatana', musket:'mosquete', pistol:'pistola'};
const ARMAD_EN = [[/padded/, 'acolchoada'], [/studded/, 'couro_batido'], [/leather/, 'couro'], [/\bhide\b/, 'gibao'], [/chain shirt/, 'camisao'], [/scale mail/, 'brunea'], [/breastplate/, 'peitoral'], [/half plate/, 'meia'], [/ring mail/, 'aneis'], [/chain mail/, 'malha'], [/splint/, 'talas'], [/\bplate\b/, 'placas']];
const PROF_EN = {weapons:'Armas', armor:'Armaduras', tools:'Ferramentas', languages:'Idiomas'};
const ALIN_EN = {'lawful good':'Leal e Bom', 'neutral good':'Neutro e Bom', 'chaotic good':'Caótico e Bom', 'lawful neutral':'Leal e Neutro', 'neutral':'Neutro', 'true neutral':'Neutro', 'chaotic neutral':'Caótico e Neutro', 'lawful evil':'Leal e Mau', 'neutral evil':'Neutro e Mau', 'chaotic evil':'Caótico e Mau'};
const LISTA_EN = {wizard:'Mago', cleric:'Clérigo', druid:'Druida'};
/* nomes em inglês que a busca das subclasses (SUB_RES) não pega */
const SUB_EN = {evok:'Evocador', illusion:'Ilusionista', abjur:'Abjurador', divin:'Adivinho'};
/* linhagens pelo texto das características (o trecho logo depois do nome do traço) */
const LIN_EN = {
  elfo:[[/drow/, 'drow'], [/high elf/, 'alto_elfo'], [/wood elf/, 'silvestre']],
  gnomo:[[/forest gnome/, 'gnomo_floresta'], [/rock gnome/, 'gnomo_rochas']],
  golias:[[/cloud/, 'gigante_nuvem'], [/fire/, 'gigante_fogo'], [/frost/, 'gigante_gelo'], [/hill/, 'gigante_colina'], [/stone/, 'gigante_pedra'], [/storm/, 'gigante_tempestade']],
  tiefling:[[/abyssal/, 'abissal'], [/c\s?h?th?onic/, 'ctonico'], [/infernal/, 'infernal']],
  draconato:[[/black/, 'dragao_negro'], [/blue/, 'dragao_azul'], [/brass/, 'dragao_latao'], [/bronze/, 'dragao_bronze'], [/copper/, 'dragao_cobre'], [/gold/, 'dragao_ouro'], [/green/, 'dragao_verde'], [/\bred\b/, 'dragao_vermelho'], [/silver/, 'dragao_prata'], [/white/, 'dragao_branco']]
};
const LIN_TRACO = {elfo:/elven lineage|lineage/, gnomo:/gnomish lineage|lineage/, golias:/giant ancestry/, tiefling:/fiendish legacy|legacy/, draconato:/draconic ancestry/};
/* trecho do texto das características logo depois de "* <nome>" (até a próxima característica) */
function trecho(txt, re){
  const L = txt.split('\n');
  for (let i = 0; i < L.length; i++){
    if (!/^\s*\*/.test(L[i]) || !re.test(norm(L[i]))) continue;
    const out = []; for (let j = i + 1; j < L.length && !/^\s*\*/.test(L[j]) && !/^\s*===/.test(L[j]); j++) out.push(L[j]);
    return out.join('\n');
  }
  return '';
}
/* o que vem depois do "|" no trecho (escolha feita no D&D Beyond: subclasse, legado, ordem) */
const escolha = t => { const m = /\|\s*([^\n•|]+)/.exec(t || ''); return m ? m[1].trim() : ''; };

function deDdb(F, arquivo){
  const D = M.dados(), av = [], g = k => { const v = F[k]; return v == null ? '' : String(v).trim(); };
  const g1 = (...ks) => { for (const k of ks){ const v = g(k); if (v && v !== '--') return v; } return ''; };
  const nome = g1('CharacterName', 'CharacterName2', 'Character Name').replace(/^copy of\s+/i, '');
  const clTxt = g1('CLASS LEVEL', 'ClassLevel', 'CLASS LEVEL2', 'Class Level');
  if (!nome && !clTxt) throw new Error('Este PDF não tem os campos de uma ficha preenchida. Use o PDF exportado pelo D&D Beyond (botão "Export to PDF" na ficha) ou uma ficha preenchível.');
  /* classe e nível ("Wizard 4" ou "Fighter 3 / Wizard 2") */
  const partes = [...clTxt.matchAll(/([A-Za-zÀ-ÿ' ]+?)\s*(\d{1,2})/g)].map(x => ({n:x[1].trim(), l:+x[2]}));
  const ach = partes.map(p => { const n = norm(p.n).split(' ').filter(Boolean); let k = '';
    for (const w of n){ if (CLS_EN[w]){ k = CLS_EN[w]; break; } const pt = Object.keys(D.CLASSES).find(c => norm(D.CLASSES[c].nome) === w); if (pt){ k = pt; break; } }
    return {...p, k}; });
  const valid = ach.filter(p => p.k && D.CLASSES[p.k]);
  let classe = 'guerreiro', nivel = 1;
  if (valid.length){ const pri = valid.slice().sort((a, b) => b.l - a.l)[0]; classe = pri.k; nivel = Math.max(1, Math.min(20, ach.reduce((s, p) => s + p.l, 0))); }
  else av.push(`Classe "${clTxt || '?'}" não existe no QG: ficou Guerreiro. Troque com o mestre.`);
  if (ach.length > 1) av.push(`Multiclasse (${clTxt}): o QG ainda não tem multiclasse. Ficou ${D.CLASSES[classe].nome} nível ${nivel} (a soma dos níveis).`);
  const feat = [g('FeaturesTraits1'), g('FeaturesTraits2'), g('FeaturesTraits3'), g('FeaturesTraits4'), g('Features and Traits'), g('Actions1'), g('Actions2')].join('\n');
  /* espécie e linhagem */
  const raca = g1('RACE', 'Race', 'RACE2', 'Species', 'SPECIES'), rn = norm(raca);
  let especie = (ESP_EN.find(([re]) => re.test(rn)) || [])[1] || '';
  if (!especie || !D.SPECIES[especie]){ av.push(`Espécie "${raca || '?'}" não existe no QG: ficou Humano.${raca ? ' O mestre pode cadastrar a espécie no Homebrew.' : ''}`); especie = 'humano'; }
  let linhagem = '';
  if (LIN_EN[especie]){ const base = norm(raca + ' ' + escolha(trecho(feat, LIN_TRACO[especie])) + ' ' + trecho(feat, LIN_TRACO[especie]).slice(0, 200));
    linhagem = (LIN_EN[especie].find(([re]) => re.test(base)) || [])[1] || '';
    if (!linhagem || !(D.LINHAGENS[especie] && D.LINHAGENS[especie].ops[linhagem])){ linhagem = ''; av.push(`Não achei a ${D.LINHAGENS[especie] ? D.LINHAGENS[especie].rot : 'linhagem'} no PDF: escolha na ficha.`); } }
  /* ordem (Clérigo e Druida) e subclasse */
  let ordem = '';
  if (classe === 'clerigo' || classe === 'druida'){ const t = norm(escolha(trecho(feat, /order/)));
    ordem = classe === 'clerigo' ? (/protector/.test(t) ? 'protetor' : /thaumaturge/.test(t) ? 'taumaturgo' : '') : (/warden/.test(t) ? 'guardiao' : /magician/.test(t) ? 'magico' : '');
    if (!ordem) av.push(`Não achei a ${D.ORDENS[classe].rot} no PDF: escolha na ficha.`); }
  let subclasse = '';
  const subTxt = escolha(trecho(feat, /subclass/));
  if (subTxt){ const sn = norm(subTxt), ex = Object.keys(SUB_EN).find(k => sn.includes(k)); const s = ((D.SUB_RES || {})[classe] || []).find(x => (ex && x.n === SUB_EN[ex]) || x.re.test(sn)); subclasse = s ? s.n : subTxt.slice(0, 60); if (!s) av.push(`Subclasse "${subTxt}" não está no QG: ficou com o nome do PDF, sem as características automáticas.`); }
  else if (nivel >= 3) av.push('Não achei a subclasse no PDF: escolha na ficha.');
  /* antecedente */
  const bgTxt = g1('BACKGROUND', 'Background', 'BACKGROUND2'), bgK = BG_EN[norm(bgTxt)] || Object.keys(D.BACKGROUNDS).find(k => norm(D.BACKGROUNDS[k].nome) === norm(bgTxt)) || '';
  const antecedente = bgK && D.BACKGROUNDS[bgK] && !D.BACKGROUNDS[bgK].custom ? bgK : 'custom';
  if (antecedente === 'custom' && bgTxt) av.push(`Antecedente "${bgTxt}" não existe no QG: ficou como antecedente próprio.`);
  /* atributos */
  const AT = {FOR:'STR', DES:'DEX', CON:'CON', INT:'INT', SAB:'WIS', CAR:'CHA'}, atributos = {};
  D.AB.forEach(a => { atributos[a] = int(g(AT[a]), 1, 30, 10); if (!g(AT[a])) av.push(`${D.AB_NOME[a]} não veio no PDF: ficou 10.`); });
  const mod = v => Math.floor((v - 10) / 2), pb = 2 + Math.floor((nivel - 1) / 4);
  /* perícias: marca P/E do D&D Beyond; sem marca, pelo bônus (bônus − modificador ≥ proficiência) */
  const pericias = [], espec = [], especK = [], chave = k => k.replace(/\s+/g, '').toLowerCase();
  const campo = {}; Object.keys(F).forEach(k => { campo[chave(k)] = k; });
  const comMarca = Object.keys(campo).some(k => /prof$/.test(k) && PER_EN[k.slice(0, -4)] !== undefined || k === 'animalhandlingprof');
  Object.entries(PER_EN).forEach(([b, key]) => { if (pericias.includes(key)) return;
    const sk = D.SKILLS.find(x => x[0] === key); if (!sk) return;
    let tem = false, ex = false;
    if (comMarca){ const mk = campo[b + 'prof'] || (b === 'animal' ? campo.animalhandlingprof : ''); const mv = mk ? String(F[mk] || '').trim() : '';
      tem = !!mv && !/^\/?off$/i.test(mv); ex = /^e$/i.test(mv); }
    else if (campo[b]){ const tot = int(F[campo[b]], -20, 40, null); if (tot != null){ const d = tot - mod(atributos[sk[2]]); tem = d >= pb; ex = d >= 2 * pb; } }
    if (tem){ pericias.push(key); if (ex){ espec.push(D.SKILL_NOME[key]); especK.push(key); } } });
  /* talentos: o do antecedente vem sozinho; os outros pela lista "=== FEATS ===" */
  const talentos = []; const bgT = antecedente !== 'custom' ? D.BACKGROUNDS[antecedente].talento : '';
  if (bgT) talentos.push(bgT);
  const featSec = (/===\s*FEATS\s*===([\s\S]*?)(===|$)/i.exec(feat) || [])[1] || '';
  [...featSec.matchAll(/^\s*\*\s*([^•\n]+?)\s*(?:•|\n|$)/gm)].map(x => x[1].replace(/\s+(PHB|SRD|XGE|TCE|BR|DMG|MM)[-\w]*(\s+\d+)?\s*$/i, '').trim()).forEach(n => {
    if (/ability score improvement/i.test(n)) return;
    const lista = (/\(([^)]+)\)/.exec(n) || [])[1] || '', f = D.FEATS[D.ruleKey(n)];
    let nm = f ? f.nome : n.slice(0, 80);
    if (f && /iniciado em magia/i.test(f.nome)){ const L = LISTA_EN[norm(lista)] || lista; nm = `${f.nome} (${L})`; }
    if (talentos.some(t => D.ruleKey(t) === D.ruleKey(nm) && norm(t) === norm(nm))) return;
    if (!f) av.push(`Talento "${n}" não está no QG: entrou só com o nome.`);
    talentos.push(nm); });
  /* equipamento: armas, armadura, escudo; o resto vai para o inventário (nomes em inglês) */
  const eq = [];
  for (let i = 0; i < 120; i++){ const n = g('Eq Name' + i); if (!n) continue; eq.push({n, q:int(g('Eq Qty' + i), 1, 999, 1)}); }
  for (let i = 1; i <= 3; i++){ const n = g('Attuned Name' + i); if (n) eq.push({n, q:1, sint:true}); }
  const armas = [], inv = [], armads = new Set(); let escudo = false;
  eq.forEach(({n, q, sint}) => {
    const nn = norm(n.replace(/,?\s*\+\d/, '')), bonus = int((/\+(\d)/.exec(n) || [])[1], 0, 3, 0);
    const wk = ARMA_EN[nn] || ARMA_EN[nn.replace(/s$/, '')];
    if (wk && D.WEAPONS[wk]){ if (!armas.some(a => a.base === wk && a.bonus === bonus) && armas.length < 8) armas.push({base:wk, bonus, nome:bonus ? `${D.WEAPONS[wk].nome} +${bonus}` : ''}); else addInv(n, q, sint); return; }
    if (/\bshield\b/.test(nn)){ escudo = true; return; }
    const ak = (ARMAD_EN.find(([re]) => re.test(nn)) || [])[1]; if (ak && /armor|mail|plate|leather|hide|padded|breastplate|splint|shirt/.test(nn)){ armads.add(ak); return; }
    addInv(n, q, sint);
  });
  function addInv(n, q, sint){ const x = inv.find(y => norm(y.nome) === norm(n)); if (x) x.qtd = Math.min(999, x.qtd + q); else if (inv.length < 60) inv.push({nome:n.slice(0, 80), qtd:q, obs:sint ? 'sintonizado' : ''}); }
  /* magias */
  const magias = [], fora = [], linM = new Set(((D.LINHAGENS[especie] || {ops:{}}).ops[linhagem] || {}).magias ? D.LINHAGENS[especie].ops[linhagem].magias.map(x => D.ruleKey(x[1])) : []);
  const clsEn = Object.keys(CLS_EN).find(k => CLS_EN[k] === classe) || '', lst = D.listaMagia({classe, nivel, subclasse});
  for (let i = 0; i < 200; i++){
    const n0 = g('spellName' + i); if (!n0) continue;
    const n = n0.replace(/\s*\[[^\]]*\]\s*/g, ' ').replace(/\s*\((ritual|r|c)\)\s*/gi, ' ').trim(), sp = D.SPELLS[D.ruleKey(n)];
    if (!sp){ if (!fora.includes(n)) fora.push(n); continue; }
    if (linM.has(D.ruleKey(sp.nome)) || magias.some(x => D.ruleKey(x.nome) === D.ruleKey(sp.nome))) continue;
    const src = norm(g('spellSource' + i)), outra = /legacy|lineage|ancestry|initiate|presence|species|background|feat|item/.test(src) && !src.includes(clsEn);
    const extra = outra || !D.magiaDaClasse(sp.nome, lst);
    magias.push({nome:sp.nome, circ:+sp.circ, prep:true, extra, obs:extra && src ? str(g('spellSource' + i), 60) : ''});
  }
  if (fora.length) av.push(`Magias que o QG não tem: ${fora.slice(0, 12).join(', ')}${fora.length > 12 ? '…' : ''} (anotadas na ficha).`);
  /* notas: tudo o que não tem campo próprio */
  const ap = [['Gênero', 'GENDER'], ['Idade', 'AGE'], ['Altura', 'HEIGHT'], ['Peso', 'WEIGHT'], ['Olhos', 'EYES'], ['Pele', 'SKIN'], ['Cabelo', 'HAIR'], ['Fé', 'FAITH']].map(([r, k]) => g(k) ? r + ': ' + g(k) : '').filter(Boolean).join(' · ');
  const notas = [
    `Importada do D&D Beyond (${arquivo || 'PDF'}) em ${new Date().toLocaleDateString('pt-BR')}.`,
    g('Backstory'), g('PersonalityTraits') || g('PersonalityTraits '), g('Ideals') ? 'Ideais: ' + g('Ideals') : '', g('Bonds') ? 'Vínculos: ' + g('Bonds') : '', g('Flaws') ? 'Defeitos: ' + g('Flaws') : '',
    ap ? 'Aparência: ' + ap : '', g('Appearance'), g('AlliesOrganizations') ? 'Aliados e organizações: ' + g('AlliesOrganizations') : '',
    g('ProficienciesLang') ? g('ProficienciesLang').replace(/===\s*([A-Za-z ]+?)\s*===/g, (x, t) => (PROF_EN[t.trim().toLowerCase()] || t.trim()) + ':') : '',
    g('Defenses') ? 'Defesas: ' + g('Defenses') : '', espec.length ? 'Especialização: ' + espec.join(', ') : '', fora.length ? 'Magias fora do QG: ' + fora.join(', ') : '',
    g('AdditionalNotes1'), g('AdditionalNotes2')
  ].filter(x => x && x.trim()).map(x => x.split('\n').map(l => l.trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim()).join('\n\n');
  const c = {nome:nome || 'Personagem importado', especie, linhagem, classe, ordem, subclasse:nivel >= 3 ? subclasse : '', antecedente, antecedenteNome:antecedente === 'custom' ? (bgTxt || 'Antecedente próprio') : D.BACKGROUNDS[antecedente].nome,
    nivel, atributos, pericias, especializacoes:especK, talentos, armadura:'nenhuma', escudo:false, caBonus:0, armas, magias, inventario:inv,
    moedas:{pl:int(g('PP'), 0, 1e7, 0), po:int(g('GP'), 0, 1e7, 0), pe:int(g('EP'), 0, 1e7, 0), pp:int(g('SP'), 0, 1e7, 0), pc:int(g('CP'), 0, 1e7, 0)},
    alinhamento:ALIN_EN[norm(g('ALIGNMENT') || g('Alignment'))] || str(g('ALIGNMENT') || g('Alignment'), 40), notas};
  /* ferramentas: as que a classe e o antecedente já dão ficam de fora (mesa-ferramentas.js) */
  { const m = /===\s*tools\s*===([\s\S]*?)(?:===|$)/i.exec(g('ProficienciesLang') || ''), L = m ? D.ferr.deTexto(m[1]) : []; if (L.length){ c.ferramentas = L; c.ferramentas = D.ferr.escolhidas(c); } }
  /* PV: o máximo do PDF; sem ele, a média do dado */
  const pdfPv = int(g1('MaxHP', 'HPMax', 'Max HP'), 1, 999, null), pdfCa = int(g1('AC', 'ArmorClass'), 1, 40, null);
  c.pvBase = D.CLASSES[classe].dado + (nivel - 1) * (D.CLASSES[classe].dado / 2 + 1);
  if (pdfPv != null){ const sem = D.hpMax({...c, pvBase:1000}) - 1000; c.pvBase = Math.max(1, pdfPv - sem); }
  else av.push('PV máximo não veio no PDF: o QG usou a média do dado de vida.');
  /* armadura e escudo: a combinação que dá a CA do PDF (o PDF não diz o que está vestido) */
  const cands = ['nenhuma', ...armads], escs = escudo ? [true, false] : [false];
  let melhor = null;
  for (const a of cands) for (const e of escs){ try { const ca = D.derive({...c, armas:[], magias:[], armadura:a, escudo:e}).ac; const dif = pdfCa == null ? 0 : Math.abs(ca - pdfCa); if (!melhor || dif < melhor.dif || (dif === melhor.dif && a !== 'nenhuma' && melhor.a === 'nenhuma')) melhor = {a, e, ca, dif}; } catch {} }
  if (melhor){ c.armadura = melhor.a; c.escudo = melhor.e; }
  if (melhor && pdfCa != null && melhor.dif){ c.caBonus = Math.max(-10, Math.min(10, pdfCa - melhor.ca)); av.push(`CA ${pdfCa} no PDF; o QG calculou ${melhor.ca} com o equipamento e somou ${c.caBonus > 0 ? '+' : ''}${c.caBonus} de bônus para ficar igual. Confira o que está vestido.`); }
  return {c, avisos:av, fonte:'D&D Beyond (PDF)', pdf:{pv:pdfPv, ca:pdfCa}};
}

/* ===== ficha exportada pelo QG ===== */
function deQg(txt){
  let j = null;
  const m = /<script[^>]*id=["']dados-da-ficha["'][^>]*>([\s\S]*?)<\/script>/i.exec(txt);
  try { j = JSON.parse(m ? m[1] : txt); } catch { j = null; }
  if (!j || typeof j !== 'object') throw new Error(m ? 'Os dados dentro do arquivo estão estragados.' : 'Este arquivo não tem os dados de uma ficha do QG. Use o arquivo baixado em "Exportar ficha".');
  const c = j.ficha || (j.formato ? null : j);
  if (!c || typeof c !== 'object' || !c.classe) throw new Error('Este arquivo não tem uma ficha do QG.');
  return {c, avisos:[], fonte:'arquivo do QG' + (j.exportadoEm ? ' (exportado em ' + new Date(j.exportadoEm).toLocaleDateString('pt-BR') + ')' : '')};
}

/* ===== limpeza: só dados simples e campos conferidos (vale também na aprovação) ===== */
function simples(v, prof){
  if (prof > 6) return undefined;
  if (typeof v === 'string') return v.slice(0, 4000);
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'boolean' || v === null) return v;
  if (Array.isArray(v)) return v.slice(0, 300).map(x => simples(x, prof + 1)).filter(x => x !== undefined);
  if (v && typeof v === 'object'){ const o = {}; Object.keys(v).slice(0, 300).forEach(k => { if (!/^[\w\-]{1,40}$/.test(k) || k === '__proto__' || k === 'constructor' || k === 'prototype') return; const x = simples(v[k], prof + 1); if (x !== undefined) o[k] = x; }); return o; }
  return undefined;
}
function limpar(x0){
  const D = M.dados();
  if (!x0 || typeof x0 !== 'object') throw new Error('Ficha vazia.');
  const ret = typeof x0.retrato === 'string' && D.imgOk(x0.retrato) && x0.retrato.length < 1.5e6 ? x0.retrato : '';
  const x = simples({...x0, retrato:''}, 0) || {};
  ['id', 'ownerId', 'log', 'visivel', 'criacao'].forEach(k => delete x[k]);
  const c = x;
  c.nome = str(x.nome, 60) || 'Personagem importado';
  c.especie = D.SPECIES[x.especie] ? x.especie : 'humano';
  c.linhagem = D.LINHAGENS[c.especie] && D.LINHAGENS[c.especie].ops[x.linhagem] ? x.linhagem : '';
  c.classe = D.CLASSES[x.classe] ? x.classe : 'guerreiro';
  c.ordem = D.ORDENS[c.classe] && D.ORDENS[c.classe].ops[x.ordem] ? x.ordem : '';
  c.subclasse = str(x.subclasse, 80);
  c.antecedente = D.BACKGROUNDS[x.antecedente] ? x.antecedente : 'custom';
  c.antecedenteNome = str(x.antecedenteNome, 60) || (D.BACKGROUNDS[c.antecedente] || {}).nome || 'Antecedente próprio';
  c.nivel = int(x.nivel, 1, 20, 1);
  c.atributos = Object.fromEntries(D.AB.map(a => [a, int((x.atributos || {})[a], 1, 30, 10)]));
  c.pericias = [...new Set((Array.isArray(x.pericias) ? x.pericias : []).filter(k => D.SKILLS.some(s => s[0] === k)))];
  c.especializacoes = [...new Set((Array.isArray(x.especializacoes) ? x.especializacoes : []).filter(k => c.pericias.includes(k)))];
  c.talentos = (Array.isArray(x.talentos) ? x.talentos : []).map(t => str(t, 80)).filter(Boolean).slice(0, 40);
  D.limpaEsc(x, c);
  c.ferramentas = D.ferr.limpa(x.ferramentas).slice(0, 20);
  c.pvBase = int(x.pvBase, 1, 999, D.CLASSES[c.classe].dado);
  c.armadura = D.ARMORS[x.armadura] ? x.armadura : 'nenhuma';
  c.escudo = !!x.escudo; c.caBonus = int(x.caBonus, -10, 10, 0);
  c.armas = (Array.isArray(x.armas) ? x.armas : []).slice(0, 12).map(w => {
    if (!w || typeof w !== 'object') return null;
    if (D.WEAPONS[w.base]){ try { return D.newWeapon(w.base, {nome:str(w.nome, 60), bonus:int(w.bonus, 0, 3, 0), obs:str(w.obs, 120)}); } catch { return null; } }
    const dado = str(w.dado, 12); if (!/^(\d+d\d+|\d+)$/.test(dado)) return null;
    return {...w, id:D.newId(), base:String(w.base || '').startsWith('hb:') ? w.base : 'custom', nome:str(w.nome, 60) || 'Arma', cat:w.cat === 'm' ? 'm' : 's', dist:w.dist ? 1 : 0, dado, dano:str(w.dano, 20) || 'cortante',
      props:(Array.isArray(w.props) ? w.props : []).map(p => str(p, 30)).filter(Boolean).slice(0, 8), bonus:int(w.bonus, 0, 3, 0), obs:str(w.obs, 120)};
  }).filter(Boolean);
  c.magias = (Array.isArray(x.magias) ? x.magias : []).slice(0, 80).map(s => s && str(s.nome, 60) ? {id:D.newId(), nome:str(s.nome, 60), circ:int(s.circ, 0, 9, 0), prep:s.prep !== false, extra:!!s.extra, obs:str(s.obs, 120)} : null).filter(Boolean);
  c.inventario = (Array.isArray(x.inventario) ? x.inventario : []).slice(0, 80).map(i => i && str(i.nome, 80) ? {...i, nome:str(i.nome, 80), qtd:int(i.qtd, 1, 999, 1), obs:str(i.obs, 120)} : null).filter(Boolean);
  const mo = x.moedas || {}; c.moedas = Object.fromEntries(['pl', 'po', 'pe', 'pp', 'pc'].map(k => [k, int(mo[k], 0, 1e7, 0)]));
  c.alinhamento = str(x.alinhamento, 40); c.notas = String(x.notas == null ? '' : x.notas).slice(0, 4000);
  c.retrato = ret;
  c.status = {tipo:'ativo', campanha:str(x.status && x.status.campanha, 60)};
  c.criadoEm = D.nowIso(); c.log = []; c.id = D.newId();
  try { D.derive(c); } catch (e){ throw new Error('A ficha não fecha nas regras do QG (' + (e && e.message || 'erro') + ').'); }
  return c;
}

/* ===== ler o arquivo escolhido ===== */
async function ler(file){
  if (!file) return;
  I.erro = ''; I.prev = null; I.lendo = true; M.render();
  try {
    if (file.size > 25e6) throw new Error('Arquivo grande demais (máximo 25 MB).');
    const buf = await file.arrayBuffer(), cab = latin1(new Uint8Array(buf.slice(0, 1024)));
    let r;
    if (/%PDF-/.test(cab)){ const F = await camposPdf(buf); r = deDdb(F, file.name); }
    else { const txt = new TextDecoder('utf-8').decode(buf); r = deQg(txt); }
    const c = limpar(r.c);
    I.prev = {c, avisos:r.avisos, fonte:r.fonte, arquivo:String(file.name || '').slice(0, 80), pdf:r.pdf || null};
    I.nome = c.nome; I.dono = M.myId();
  } catch (e){ I.erro = (e && e.message) || 'Não foi possível ler o arquivo.'; }
  I.lendo = false; M.render();
}

/* ===== tela ===== */
function resumo(c, avisos, pdf){
  const D = M.dados(), d = D.derive({...c, _semFuria:true}), cl = D.CLASSES[c.classe], sp = D.SPECIES[c.especie];
  const lin = D.LINHAGENS[c.especie] && c.linhagem ? D.LINHAGENS[c.especie].ops[c.linhagem].nome : '';
  const lin1 = (r, v) => v ? `<dt>${r}</dt><dd>${v}</dd>` : '';
  return `<dl class="kv">${lin1('Classe', h(cl.nome + ' · nível ' + c.nivel + (c.subclasse ? ' · ' + c.subclasse : '') + (c.ordem ? ' · ' + D.ORDENS[c.classe].ops[c.ordem].nome : '')))}
      ${lin1('Espécie', h(sp.nome + (lin ? ' · ' + lin : '')))}${lin1('Antecedente', h(c.antecedenteNome))}${lin1('Alinhamento', h(c.alinhamento))}
      ${lin1('PV máximo', d.max + (pdf && pdf.pv != null ? (d.max === pdf.pv ? ' <span class="muted">(igual ao PDF)</span>' : ` <span class="err">(PDF: ${pdf.pv})</span>`) : ''))}
      ${lin1('CA', d.ac + ` <span class="muted">(${h(D.ARMORS[c.armadura].nome.replace(/ \(.*\)$/, ''))}${c.escudo ? ' e escudo' : ''}${c.caBonus ? `, bônus ${c.caBonus > 0 ? '+' : ''}${c.caBonus}` : ''})</span>`)}</dl>
    <div class="atr imp-atr">${D.AB.map(a => `<div><b>${a}</b><span>${c.atributos[a]}</span></div>`).join('')}</div>
    <p class="small"><b>Perícias:</b> ${c.pericias.map(k => h(D.SKILL_NOME[k])).join(', ') || '—'}</p>
    <p class="small"><b>Talentos:</b> ${c.talentos.map(h).join(', ') || '—'}</p>
    <p class="small"><b>Armas:</b> ${c.armas.map(w => h(w.nome)).join(', ') || '—'} · <b>Magias:</b> ${c.magias.length} · <b>Itens:</b> ${c.inventario.length} · <b>Moedas:</b> ${['pl', 'po', 'pe', 'pp', 'pc'].filter(k => c.moedas[k]).map(k => c.moedas[k] + ' ' + k.toUpperCase()).join(', ') || '0'}</p>
    ${avisos && avisos.length ? `<div class="imp-av"><b>Para conferir:</b><ul>${avisos.map(a => `<li>${h(a)}</li>`).join('')}</ul></div>` : '<p class="small ok-t">✓ Tudo do arquivo entrou na ficha.</p>'}`;
}
function view(){
  const P = I.prev;
  if (!P) return `<div class="panel imp"><h3>📥 Importar uma ficha pronta</h3>
    <p>Escolha um destes arquivos:</p>
    <ul class="small"><li><b>PDF do D&amp;D Beyond:</b> na ficha do personagem, use "Export to PDF" e baixe o arquivo.</li>
      <li><b>Arquivo do QG:</b> a ficha baixada em "Exportar ficha" (de outra mesa, ou guardada como cópia).</li></ul>
    <label class="btn pri imp-arq">${I.lendo ? 'Lendo o arquivo…' : 'Escolher arquivo'}<input type="file" id="imp-arq" accept=".pdf,.html,.htm,.json,application/pdf,text/html" hidden ${I.lendo ? 'disabled' : ''}></label>
    ${I.erro ? `<p class="err" role="alert">${h(I.erro)}</p>` : ''}
    <p class="small muted">O arquivo é lido aqui no aparelho; ele não é enviado para lugar nenhum. ${M.mestre() ? 'Você confere a ficha antes de criar.' : 'Você confere a ficha e envia ao mestre, que aprova.'}</p>
    <div class="row"><button type="button" class="btn sm" data-act="imp-cancelar">Voltar</button></div></div>`;
  const dono = M.mestre() ? `<label class="f">Dono da ficha<select id="imp-dono">${M.pessoas().map(p => `<option value="${h(p.id)}"${p.id === I.dono ? ' selected' : ''}>${h(p.nome || p.id)}</option>`).join('')}</select></label>` : '';
  return `<div class="panel imp"><h3>📥 Ficha importada · confira</h3>
    <p class="small muted">De: ${h(P.fonte)}${P.arquivo ? ' · ' + h(P.arquivo) : ''}</p>
    <label class="f">Nome do personagem<input id="imp-nome" maxlength="60" value="${h(I.nome)}"></label>
    ${dono}
    ${resumo(P.c, P.avisos, P.pdf)}
    <p class="small muted">Depois de criada, a ficha muda pelos pedidos de sempre (itens, magias, subir de nível). O texto completo do arquivo fica nas anotações da ficha.</p>
    <div class="row"><button type="button" class="btn pri" data-act="imp-criar">${M.mestre() ? 'Criar personagem' : 'Enviar ao mestre'}</button>
      <label class="btn imp-arq">Escolher outro arquivo<input type="file" id="imp-arq" accept=".pdf,.html,.htm,.json,application/pdf,text/html" hidden></label>
      <button type="button" class="btn" data-act="imp-cancelar">Cancelar</button></div></div>`;
}
async function criar(){
  const P = I.prev; if (!P) return;
  const c = limpar({...P.c, nome:I.nome || P.c.nome});
  try {
    if (M.mestre()){ const dono = I.dono || M.myId(); if (!M.pessoas().some(p => p.id === dono)) throw new Error('Escolha o dono da ficha.'); c.ownerId = dono; await M.salvar(c, P.fonte); M.toast('Personagem importado.'); }
    else { await M.pedir({type:'importar', charNome:c.nome, payload:{c, fonte:P.fonte, arquivo:P.arquivo, avisos:P.avisos.slice(0, 20)}}); M.toast('Ficha enviada ao mestre para aprovação.'); }
    fechar(c);
  } catch (e){ M.toast((e && e.message) || 'Não foi possível salvar.'); }
}
function fechar(c){ I.aberto = false; I.prev = null; I.erro = ''; M.fim && M.fim(c); M.render(); }
function acao(a){
  if (a === 'imp-abrir'){ I.aberto = true; I.prev = null; I.erro = ''; M.render(); return true; }
  if (a === 'imp-cancelar'){ fechar(null); return true; }
  if (a === 'imp-criar'){ criar(); return true; }
  return false;
}
document.addEventListener('change', e => {
  const t = e.target; if (!t) return;
  if (t.id === 'imp-arq' && t.files && t.files[0]) ler(t.files[0]);
  if (t.id === 'imp-dono') I.dono = t.value;
});
document.addEventListener('input', e => { if (e.target && e.target.id === 'imp-nome') I.nome = e.target.value; });

/* aprovação do mestre: a ficha do pedido é limpa de novo e ganha o dono do pedido */
function montar(payload, dono){ const c = limpar(payload && payload.c); c.ownerId = dono; return c; }
const descrever = p => { const c = p && p.c || {}, D = M.dados(); return `Importar ficha: ${c.nome || '(sem nome)'}, ${(D.SPECIES[c.especie] || {}).nome || ''} ${(D.CLASSES[c.classe] || {}).nome || ''} nível ${int(c.nivel, 1, 20, 1)} (${p && p.fonte || 'arquivo'})`; };
function cartao(p){ try { const c = limpar(p && p.c); return `<div class="imp-req">${resumo(c, p.avisos || [], null)}</div>`; } catch (e){ return `<div class="err">Ficha com problema: ${h(e.message)}</div>`; } }
return {aberto:() => I.aberto, view, acao, montar, descrever, cartao,
  /* testes */ camposPdf, deDdb, deQg, limpar, ler, estado:() => I};
};
