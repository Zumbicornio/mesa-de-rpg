# QG do Aventureiro: etapas para virar app

> Escrito com ajuda de IA (Claude) em 2026-12-15, a partir do estado da Mesa na versão v179 (cerca de 3 MB, 25 arquivos, 839 testes).
> Cada etapa traz o objetivo, o que muda, o que você precisa decidir ou fazer e como saber que ficou pronta.
> Os rascunhos legais estão ao lado: `LGPD-politica-de-privacidade.md` e `termos-de-uso.md`.

---

## Onde estamos

Hoje a Mesa roda como artifact no claude.ai. Ela usa quatro serviços da plataforma:

| Serviço | Para quê | Onde aparece no código |
|---|---|---|
| `claude.use('db')` | Banco em tempo real, com 39 regras de acesso | Quase todos os módulos (`collection`, `doc`, `onSnapshot`, `set`) |
| `claude.use('user')` | Quem é a pessoa, quem é o dono, busca de pessoas | `mesa.html` (papéis de mestre e jogador) |
| `claude.use('sample')` | IA: aventuras, leitura de prints e PDFs, diário, explicações | aventuras, homebrew, eventos, diário, ficha guiada |
| `claude.use('downloads')` e imagens | Baixar backups e fichas, guardar retratos e imagens | backup, fichas, homebrew, mundo |

Além disso, cada artifact é **uma mesa só**: um mestre, um grupo e um banco.

---

## Etapa 0: decisões antes de começar

**Objetivo:** fechar o que muda a arquitetura. Sem isso, dá retrabalho.

Decisões suas:
1. **Banco e login:** Firebase (recomendado, porque o código já usa o estilo `collection/doc/onSnapshot` do Firestore) ou Supabase.
2. **Modelo de negócio:**
   - grátis;
   - grátis com limite de IA e plano pago;
   - assinatura;
   - compra única.
3. **Quem paga a IA:** incluída no plano, créditos avulsos ou desligada no plano grátis.
4. **Nome e domínio:** nome decidido em 2026-12-19: "QG do Aventureiro"; domínio qgdoaventureiro.com.br comprado. Falta a busca e o pedido no INPI. Registro do início de uso: DOCUMENTOS/registro-nome-qg-do-aventureiro.pdf.
5. **Responsável legal:** pessoa física ou empresa (CNPJ). Isso muda contratos, pagamento e LGPD.
6. **Idade mínima:** maiores de 18 anos, ou menores com consentimento dos responsáveis.
7. **Plataformas:** só web/PWA no começo (recomendado), ou já Android e iOS.
8. **Licença do código:** fechado (recomendado se for vender) ou aberto.

**Pronto quando:** as 8 respostas estiverem anotadas neste arquivo.

---

## Etapa 1: limpeza de conteúdo e documentos legais

**Objetivo:** o produto base só com conteúdo liberado: SRD 5.2.1 mais o que for próprio.

O que muda:
- Tirar do produto base o que não é do SRD 5.2.1:
  - subclasses além da que o SRD traz para cada classe;
  - talentos e antecedentes das regras de 2024 que não estão no SRD;
  - monstros fora do SRD na lista do gerador;
  - o homebrew vindo de livros.

  A sua mesa particular pode manter esse conteúdo como homebrew da mesa, que não vai junto no produto.
- Corrigir o rodapé das regras: hoje ele diz "baseado no SRD 5.2.1" também para conteúdo que não é do SRD.
- Fontes locais (Cinzel e Inter dentro da Mesa, sem baixar do Google), por causa da LGPD.
- Política de privacidade e termos de uso finalizados, com advogado, e com link no rodapé ao lado de "Créditos e licenças".

Você faz:
- o levantamento do que sai (seu item 6);
- as respostas das decisões dos dois rascunhos;
- a revisão jurídica.

Eu faço:
- a separação do conteúdo, com uma chave "conteúdo do produto" e "homebrew da mesa";
- as fontes locais;
- os links dos documentos;
- os testes.

**Pronto quando:** não houver nada fora do SRD no produto base, e os documentos estiverem publicados no rodapé.

---

## Etapa 2: camada de serviços (a Mesa roda nos dois lugares)

**Objetivo:** trocar os quatro serviços do claude.ai sem reescrever a Mesa.

O que muda:
- Um arquivo novo, `mesa-servicos.js`, que oferece o mesmo "jeito" do `claude.use(...)`:
  - **dentro do claude.ai**, usa a plataforma como hoje;
  - **fora dele**, usa Firebase: Firestore para o banco, Auth para o login e Storage para as imagens.
- As 39 regras do `TESTES/regras-banco.json` viram regras de segurança do Firestore, com o mesmo teste de conferência.
- Downloads passam a usar o download normal do navegador.

Você faz:
- criar o projeto no Firebase (plano gratuito no começo);
- me passar as configurações públicas do projeto. A chave da IA não entra aqui.

Eu faço:
- a camada de serviços;
- a tradução das regras;
- os testes com o banco falso, que já existe nos testes, e com o Firebase de teste.

**Pronto quando:** a mesma Mesa funcionar no claude.ai e num endereço de teste com Firebase, com a suíte passando nos dois.

---

## Etapa 3: login e muitas mesas

**Objetivo:** cada mestre cria a própria mesa e convida o grupo.

O que muda:
- **Login:** Google e e-mail com senha ou link mágico.
- **Dados separados por mesa** (`mesas/{id}/fichas`, `mesas/{id}/masmorras`...). É a maior mudança: mexe em quase todos os módulos, mas de forma mecânica.
- **Tela inicial "Minhas mesas":** criar, entrar, sair e trocar de mesa.
- **Convite por link**, com o papel de jogador ou co-mestre. O dono pode tirar pessoas.
- **Limites por mesa:** quantidade de jogadores, de imagens e de backups, conforme o plano.
- **Migração da sua campanha atual:** o backup da Mesa no claude.ai vira uma mesa no app. O formato de backup já existe.

Você faz: decidir os limites de cada plano.

Eu faço: o resto e os testes (mesas separadas, convites, quem vê o quê).

**Pronto quando:** dois mestres diferentes tiverem mesas que não se enxergam, os convites funcionarem e a sua campanha estiver migrada.

---

## Etapa 4: servidor da IA

**Objetivo:** os recursos de IA funcionando fora do claude.ai, com custo controlado.

O que muda:
- Funções no servidor (Firebase Cloud Functions) chamam a API da Anthropic. A chave fica só no servidor.
- Limite de uso por pessoa e por mesa (por dia ou por mês), com aviso claro quando acabar.
- Registro de quanto cada recurso gasta, para definir o preço.
- O que vai para a IA segue a política de privacidade, e o resultado continua marcado com ✨ IA.

Você faz:
- criar a conta na API da Anthropic e pôr um cartão;
- definir o limite de gasto;
- ler os termos comerciais e a política de uso da API.

Eu faço: as funções, os limites e os testes com a IA simulada (os testes já fazem isso).

**Pronto quando:** aventura, leitura de prints, diário e explicações funcionarem no app, com limite e registro de custo.

---

## Etapa 5: pagamento (se houver plano pago)

**Objetivo:** cobrar sem complicar.

O que muda:
- **Na web:** Stripe ou Mercado Pago (Pix e cartão), com assinatura ou créditos.
- Tela de plano, recibo e cancelamento.
- **Direito de arrependimento** de 7 dias (Código de Defesa do Consumidor, art. 49).
- **Nas lojas** (etapa 7): Apple e Google exigem o pagamento delas para conteúdo digital dentro do app. Isso costuma levar 15% a 30% do valor.

Você faz:
- abrir a conta de pagamento;
- definir preços;
- ver a parte fiscal (nota fiscal, MEI ou empresa).

Eu faço: a integração e as telas.

**Pronto quando:** for possível assinar, cancelar e ver o plano ativo, com teste em modo sandbox.

---

## Etapa 6: PWA no domínio próprio (primeira versão pública)

**Objetivo:** a Mesa instalável no celular e no computador, direto do navegador.

O que muda:
- Hospedagem no domínio próprio (Firebase Hosting).
- **PWA:** ícone, nome, tela de abertura, instalação, e funcionamento básico sem internet para ler as fichas.
- **Registro de erros no servidor:** hoje fica só no navegador de cada um. Tem que pedir consentimento quando for preciso.
- Página inicial pública explicando o que é a Mesa, mais créditos, privacidade e termos.
- Backups automáticos no servidor, além dos da mesa.

Você faz:
- comprar o domínio;
- testar com o seu grupo por algumas sessões;
- o logo e as imagens de divulgação.

Eu faço: o PWA, a página inicial, o registro de erros e os ajustes do teste com o grupo.

**Pronto quando:** o seu grupo jogar 2 ou 3 sessões no app sem a versão do claude.ai.

---

## Etapa 7: lojas (Android e iOS), se fizer sentido

**Objetivo:** estar na Play Store e na App Store.

O que muda:
- Empacotar com **Capacitor**: o mesmo código, dentro de um app nativo.
- Recursos nativos que pesam na aprovação da Apple: notificações (por exemplo "o mestre pediu um teste"), compartilhamento e câmera para fotos de fichas.
- Pagamento pela loja, se cobrar dentro do app.
- Fichas das lojas: descrição, prints, classificação etária e privacidade.

Você faz:
- criar as contas (Google US$ 25 uma vez; Apple US$ 99 por ano);
- o Mac para compilar o iOS (ou serviço em nuvem);
- as respostas aos formulários das lojas.

Eu faço: o empacotamento, as notificações e os ajustes pedidos na revisão das lojas.

**Pronto quando:** o app estiver aprovado nas duas lojas.

---

## Custos para começar (estimativa)

| Item | Custo |
|---|---|
| Domínio `.com.br` | ~R$ 40/ano |
| Firebase | grátis no começo; depois, por uso |
| API da Anthropic | por uso, de centavos a alguns reais por aventura gerada (depende do tamanho) |
| Google Play | US$ 25, uma vez |
| Apple Developer | US$ 99/ano (só na etapa 7) |
| Advogado (documentos e marca) | a orçar |
| Registro de marca no INPI | taxas do INPI por classe |

## Ordem e dependências

```
Etapa 0 (decisões)
   ├── Etapa 1 (conteúdo e legal) ─────────────┐
   └── Etapa 2 (serviços) → Etapa 3 (mesas) → Etapa 4 (IA) → Etapa 6 (PWA) → Etapa 7 (lojas)
                                    └── Etapa 5 (pagamento, se houver) ─┘
```

As etapas 1 e 2 podem andar juntas. A 6 só sai depois da 1, porque nada vai a público com conteúdo fora do SRD.

## Como vamos trabalhar

- Cada etapa num ramo git próprio, com o artifact de testes e o endereço de teste. Só vai para a versão principal depois da sua aprovação, como nas ideias grandes até agora.
- A suíte de testes cresce a cada etapa e roda antes de cada publicação.
- A sua campanha continua no claude.ai até a etapa 6 estar aprovada. Nada muda para o seu grupo no meio do caminho.

---

## Respostas da etapa 0 (preencher)

1. Banco e login:
2. Modelo de negócio:
3. Quem paga a IA:
4. Nome e domínio:
5. Responsável legal:
6. Idade mínima:
7. Plataformas no começo:
8. Licença do código:
