/* Passa por todas as abas, como mestre e como jogador, e confere que cada uma desenha sem erro.
   Pega quebras bobas (nome que sumiu, módulo que não carregou). Erros soltos na página também falham (rodar.js). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const ver = async v => { const b = document.querySelector(`[data-act="ver-como"][data-v="${v}"]`); if (b) b.click(); await w(400); };
const app = () => document.querySelector('#app');
const NAO_CARREGOU = /não carregou|não carregaram/i;

async function passar(quem){
  const lista = abas().map(x => x[0]);
  for (const k of lista){
    let erro = '';
    try { entrarAba(k); render(true); await w(350); } catch (e){ erro = e.message; }
    const txt = app().innerText || '';
    const vazia = txt.trim().length < 20;
    ok(quem + ' · aba ' + k, !erro && !vazia && !NAO_CARREGOU.test(txt), erro || (vazia ? 'aba vazia' : txt.length + ' caracteres'));
  }
  return lista;
}

await ver('mestre');
const doMestre = await passar('mestre');
R['abas do mestre'] = 'INFO · ' + doMestre.join(', ');

/* masmorras: o gerador (agora em mesa-masmorras.js) desenha o mapa */
entrarAba('masmorras'); render(true); await w(600);
const cv = app().querySelector('canvas');
ok('masmorras · mapa desenhado', cv && cv.width > 100 && cv.height > 100, cv ? cv.width + '×' + cv.height : 'sem canvas');
ok('masmorras · MAS exportado', typeof MAS.monstro === 'function' && typeof MAS.depois === 'function' && MAS.av && MAS.hb);

/* eventos (agora em mesa-eventos-aba.js) */
entrarAba('eventos'); render(true); await w(400);
const nEv = EV_BASE.reduce((n, c) => n + ((c && c.eventos) || []).length, 0);
ok('eventos · base carregada', nEv >= 50 && /cidade/i.test(app().innerText), EV_BASE.length + ' categoria(s), ' + nEv + ' eventos');

await ver('jogador');
const doJogador = await passar('jogador');
R['abas do jogador'] = 'INFO · ' + doJogador.join(', ');
await ver('mestre');
return R;
