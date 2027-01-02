/* Janela "escolher como rolar" aberta pela ficha resumida da masmorra, no celular (tela: 390x844): os botões respondem.
   Relato da mesa de 2026-12: personagem com "Concentrando: Aprimorar Atributo" atacou e a janela ficou travada. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const verComo = async q => { [...document.querySelectorAll('button')].find(x => x.textContent.trim() === q).click(); await w(500); };
JOGADA.teste.ligar(false); /* com a aprovação ligada o ataque vira pedido (caso 59); aqui vale a rolagem na hora */
await verComo('Mestre');
entrarAba('masmorras'); render(true); await w(500);
{ const g = document.querySelector('.cel-eng[aria-expanded="false"]'); if (g){ g.click(); await w(250); } } /* no celular o exemplo se salva pelo ⚙ */
[...document.querySelectorAll('button')].find(x => /^Salvar/.test(x.textContent.trim())).click(); await w(800);
{ const b = document.querySelector('.mesa.cel [data-cel="opcoes"][aria-expanded="false"]'); if (b){ b.click(); await w(250); } } $('[data-act="sessao"]').click(); await w(800);
const c = S.chars.find(x => x.ownerId === 'demo-jogador');
MESA_CJ.teste.aplicarConc({charId:c.id, nome:c.nome}, {magia:'Aprimorar Atributo', dur:'Concentração, até 1 hora'}, 'teste'); await w(300);
await verComo('Jogador'); entrarAba('masmorra'); render(true); await w(500);
const ver = $('[data-act="ver"]'); if (ver){ ver.click(); await w(800); }
$('.cel-barra [data-cel="atacar"]').click(); await w(400); /* tela do jogador no celular (mesa-celular.js) */
const abrir = async () => { $('.mas-ficha [data-act="atk"]').click(); await w(300); };
const toca = async s => { const el = $(s), r = el.getBoundingClientRect(), alvo = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); if (alvo) alvo.click(); await w(400); return !!alvo && el.contains(alvo); };
await abrir();
ok('1. o ataque abre a janela com o lembrete', !!$('.rol-esc') && /Aprimorar Atributo/.test($('.rol-esc').textContent) && MESA_API.ativo());
for (const [m, nome] of [['', 'Normal'], ['vant', 'Vantagem'], ['desv', 'Desvantagem']]){
  if (!$('.rol-esc')) await abrir();
  const antes = S.rolls[0] && S.rolls[0].id, tocou = await toca('.rol-esc [data-act="rolesc"][data-m="' + m + '"]'), r = S.rolls[0];
  ok('2. ' + nome + ' rola e fecha a janela', tocou && !$('.rol-esc') && r && r.id !== antes && r.charId === c.id && (r.modo || '') === m, r && r.rot + ' ' + (r.modo || 'normal'));
  S.rolEsc = null; render(true);
}
await abrir(); let n = S.rolls.length, id = S.rolls[0] && S.rolls[0].id; await toca('.rol-esc [data-act="rolesc-x"]');
ok('3. ✕ fecha sem rolar', !$('.rol-esc') && (S.rolls[0] && S.rolls[0].id) === id);
S.rolEsc = null; render(true); await abrir(); document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); await w(200);
ok('4. Esc fecha sem rolar', !$('.rol-esc') && (S.rolls[0] && S.rolls[0].id) === id);
return R;
