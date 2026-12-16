/* Aba Eventos: o que o mestre está digitando não some quando a tela é redesenhada
   (rolagem de alguém, combate, ou redesenho adiado até sair do campo). */
const R = {}, w = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, v, obs) => { R[k] = (v ? 'OK' : 'FALHA') + (obs ? ' · ' + obs : ''); };
const $ = s => document.querySelector(s);
const clica = async s => { $(s).click(); await w(150); };
const digita = (s, t) => { const el = $(s); el.focus(); el.value = t; el.dispatchEvent(new Event('input', {bubbles:true})); return el; };
[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Mestre').click(); await w(300);
S.aba = 'eventos'; render(true); await w(100);
await clica('[data-act="ev-tela"][data-t="editar"]');

/* 1. evento novo */
await clica('[data-act="ev-novo"]');
digita('#ev-t', 'A ponte'); const a = digita('#ev-x', 'A ponte range e ');
rolLivre(20); await w(300);
ok('1a. a rolagem redesenhou a tela', $('#ev-x') !== a);
ok('1b. título e texto continuam', $('#ev-t').value === 'A ponte' && $('#ev-x').value === 'A ponte range e ', $('#ev-x').value);
ok('1c. o cursor continua no texto', document.activeElement === $('#ev-x') && $('#ev-x').selectionStart === 16);
$('#ev-p').click(); digita('#ev-x', 'A ponte range e cai.');
render(); const b = $('#ev-x'); b.blur(); b.dispatchEvent(new Event('focusout', {bubbles:true})); /* sem janela com foco o Chrome não dispara sozinho */ await w(150);
ok('1d. redesenho adiado ao sair do campo mantém tudo', $('#ev-x') !== b && $('#ev-x').value === 'A ponte range e cai.' && $('#ev-p').checked);
await clica('[data-act="ev-salvar-ev"]'); await w(200);
ok('1e. salva o evento e fecha o formulário', !$('#ev-t') && /A ponte/.test($('.ev-lista').textContent));
await clica('[data-act="ev-novo"]');
ok('1f. o próximo evento novo começa vazio', $('#ev-t').value === '' && $('#ev-x').value === '' && !$('#ev-p').checked);
digita('#ev-t', 'Descartado'); await clica('[data-act="ev-cancelar"]'); await clica('[data-act="ev-novo"]');
ok('1g. cancelar descarta o rascunho', $('#ev-t').value === ''); await clica('[data-act="ev-cancelar"]');

/* 2. evento que já existe */
await clica('[data-act="ev-editar"]');
digita('#ev-t', 'Título mudado'); rolLivre(6); await w(300);
ok('2. edição de evento existente continua', $('#ev-t').value === 'Título mudado'); await clica('[data-act="ev-cancelar"]');

/* 3. nome e fonte da categoria */
digita('#ev-cat-nome', 'Cidade velha'); digita('#ev-cat-fonte', 'Minhas notas'); rolLivre(6); await w(300);
ok('3a. nome e fonte continuam', $('#ev-cat-nome').value === 'Cidade velha' && $('#ev-cat-fonte').value === 'Minhas notas');
await clica('[data-act="ev-salvar-cat"]'); await w(200);
ok('3b. nome e fonte salvos', $('#ev-cat-nome').value === 'Cidade velha' && $('#ev-cat-fonte').value === 'Minhas notas' && [...document.querySelectorAll('[data-act="ev-cat"]')].some(x => /Cidade velha/.test(x.textContent)));
digita('#ev-cat-nome', 'Não salvo'); await clica('[data-act="ev-novo"]'); digita('#ev-t', 'De outra categoria');
await clica('[data-act="ev-nova-cat"]'); await w(200);
ok('3c. categoria nova não herda rascunhos', $('#ev-cat-nome').value === 'Nova categoria' && $('#ev-t').value === '');
return R;
