/* Item do Homebrew com id único: a ficha guarda o id; renomear ou editar no Homebrew chega às fichas, masmorras e lojas. */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const verComo = async q => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === q).click(); await w(500); };

/* jogador põe a arma e a poção do Homebrew na ficha */
await verComo('Jogador');
let c = S.chars.find(x => x.ownerId === S.myId);
const id = c.id;
await enviarMudanca(c, 'item', {acao:'add', nome:'Lâmina Teste', qtd:'1'}); await w(300);
await enviarMudanca(S.chars.find(x => x.id === id), 'item', {acao:'add', nome:'Poção de Teste Verde', qtd:'2'}); await w(300);
c = S.chars.find(x => x.id === id);
const inv = c.inventario.find(i => i.nome === 'Lâmina Teste'), arma = c.armas.find(a => a.base === 'hb:Lâmina Teste');
ok('item do Homebrew entra com o id', inv && inv.hb === 'i-teste-ab12', inv && inv.hb);
ok('arma do Homebrew entra com o id', arma && arma.hb === 'i-teste-ab12', arma && arma.hb);

/* mestre renomeia e edita a Lâmina pela tela do Homebrew */
await verComo('Mestre');
MESA_API.irAba('homebrew'); await w(300);
const ed = document.querySelector('[data-act="hb-editar"][data-id="i-teste-ab12"]');
ok('botão Editar do item existe', !!ed);
if (ed){
  ed.click(); await w(400);
  const nome = document.querySelector('[data-hbf="nome"]'); nome.value = 'Lâmina Renomeada'; nome.dispatchEvent(new Event('input', {bubbles:true}));
  const lin = document.querySelector('[data-hbf="linhasTxt"]'); if (lin){ lin.value = 'Brilho novo. Emite luz azul.'; lin.dispatchEvent(new Event('input', {bubbles:true})); }
  await w(100);
  document.querySelector('[data-act="hb-salvar"]').click(); await w(1200);
}
const docHb = JSON.parse(localStorage.getItem('mesa-homebrew-demo') || '{}')['i-teste-ab12'] || {};
ok('Homebrew guarda o nome antigo', docHb.nome === 'Lâmina Renomeada' && (docHb.antigos || []).includes('Lâmina Teste'), JSON.stringify(docHb.antigos));

/* a ficha acompanha */
await verComo('Jogador');
abrirFicha(id); render(true); await w(300);
c = S.chars.find(x => x.id === id);
ok('inventário mostra o nome novo', hbAtual(c.inventario.find(i => i.hb === 'i-teste-ab12')) === 'Lâmina Renomeada');
const pd = popData({ctx:'item', n:'Lâmina Teste'});
ok('janela do item mostra nome e texto novos', pd.titulo === 'Lâmina Renomeada' && /azul/.test(pd.corpo), pd.titulo);
const atq = derive(c).ataques.find(a => String(a.base).startsWith('hb:'));
const pa = popData({ctx:'arma', w:atq.id, n:atq.nome});
ok('janela da arma mostra o texto novo', /azul/.test(pa.corpo));
ok('ataque continua funcionando', typeof atq.atk === 'number', 'ataque ' + atq.atk);

/* item antigo sem id (gravado antes desta versão) é achado pelo nome antigo */
ok('item sem id é achado pelo nome antigo', hbAtual({nome:'Lâmina Teste'}) === 'Lâmina Renomeada');
ok('masmorra e loja acham pelo nome antigo', !!MAS.loja.desc('Lâmina Teste') && /azul/.test(MAS.loja.desc('Lâmina Teste').linhas.join(' ')));

/* um item novo com o nome antigo de outro: o nome atual vale */
const L0 = JSON.parse(localStorage.getItem('mesa-homebrew-demo')); Object.keys(L0).forEach(k => { L0[k] = {...L0[k], id:k}; });
MAS.hb.aplicar({...L0, 'i-novo-zz99':{id:'i-novo-zz99', tipo:'item', nome:'Lâmina Teste', raridade:'comum', linhas:['Outra lâmina.'], tesouro:true, fonte:{nome:'x'}}});
await w(200);
ok('nome atual tem prioridade sobre nome antigo', hbAtual({nome:'Lâmina Teste'}) === 'Lâmina Teste' && hbAtual({hb:'i-teste-ab12', nome:'Lâmina Teste'}) === 'Lâmina Renomeada');
return R;
