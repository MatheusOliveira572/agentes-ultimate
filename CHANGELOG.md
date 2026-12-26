# Mudanças

## 0.9.0 · 2026-12-26
- **Fontes de terceiros, 26/12** (`docs/fontes-2026-12-26.md`): 20 trechos aprovados de emilkowalski, jakubkrehel, context7,
  strix, ECC e impeccable. Referência nova: `seguranca/metodo/fix-verification-cobertura.md` (caminhos irmãos, quem usa o código
  hoje, fatos de fora). Os portões que o strix retirou (refazer o ataque, revisão de contorno, "o teste falha sem a correção")
  ficam, agora com teste.
- **Fontes de terceiros, 11/11** (`docs/fontes-2026-11-11.md`): escala de CVE de 3 vereditos, IDOR, deriva de identidade de
  e-mail e "opengrep (ou semgrep)", do strix; exemplo de ID, do context7. O vigia confere arquivo por arquivo quando a comparação
  do GitHub vem cortada (300 arquivos), e o `validar.js` confere o commit de cada linha de crédito contra o registro.
- **Vigia:** origem descontinuada sai do vigia com `"vigiar": false` na exceção do registro (o `teardown` do jakubkrehel).
- **Travas, opção nova (usuário, 15/11), desligada por padrão:** `"travas_sem_perguntar"`, com a lista de projetos, em
  `~/.claude/agentes-ultimate/config.json`. A trava não pergunta: push lido por inteiro e limpo passa; publicação que não deu para
  conferir por inteiro (junto de um commit em forma incerta, pasta fora do projeto, `npm publish`, prazo ou tamanho estourado) é
  bloqueada e diz como refazer; commit sozinho em forma incerta segue com aviso. Os bloqueios de segredo, de arquivo sensível e de
  heredoc com barra continuam. Nada dentro de um repositório liga a opção. Desligada, a trava responde como antes.
- **Movimento:** a exceção ao "só `transform` e `opacity`" cobre o acordeão F6 (`grid-template-rows`), e as outras cinco
  referências com a regra apontam para ela.
- **`gerenciador-pacotes.js`:** nome herdado de objeto não vale como gerenciador, `npm-shrinkwrap.json` conta como npm, e o valor
  de `packageManager` não sai mais cru (uma quebra de linha escrevia texto de terceiro na saída).
- **Trava de commit: worktree fora da pasta da sessão conta como da sessão** (usuário, 15/11) quando é worktree de um
  repositório da sessão, provado só lendo arquivos (`.git` → `<sessão>/.git/worktrees/<nome>` e a volta pelo `gitdir`),
  sem rodar git na pasta. Cópia do `.git` sem a volta e worktree de outro repositório continuam perguntando.
  4 casos novos em `scripts/testar-travas.js`; bateria: 755 casos, 0 falha.

## 0.8.0 · 2026-11-02
Partes, na ordem em que foram feitas: A (regras dos checklists do autor), B (conteúdo dos 10 projetos lido sob demanda),
o lote de sites, as rodadas da trava de segredo, o vigia das fontes, as provas de design, o padrão "impressiona", os mundos
visuais, o nível HD, a revisão final antes de publicar e a conferência antes do push. Revisões independentes em `docs/historico/`.

### Parte A: regras dos checklists do autor do plugin
Fonte: `docs/pesquisas/regras-pdfs-2026-11.md`, a partir dos checklists do autor do plugin ("The App Launch Checklist" e
"Pre-launch Security Toolkit", 2026). Artigos de lei ainda não conferidos no texto oficial ficam marcados **[conferir]**
até o `especialista-lgpd` confirmar. Um commit por grupo (G1 a G11), cada item com um caso em `scripts/testar-hooks.js`
visto falhando antes.
- **G11 · fechamento antes de publicar:**
  - skill nova `checklist-lancamento`: pergunta o perfil (público ou interno, dado pessoal, login próprio, IA,
    entrada de fora, repositório público, cobrança), aplica só os blocos que cabem (S, S-web, P, A, H, L), prova o
    comportamento de cada item e entrega o relatório com Passou / Corrigido e retestado / Aberto / Não se aplica (com
    motivo) / Só o usuário faz; repete as verificações na versão final; tabela "mexeu em X, rode Y"; cartão de
    incidente;
  - os itens ficam em `skills/checklist-lancamento/itens.md` e os roteiros detalhados de segurança (auditar,
    corrigir, verificar, feito quando) em `referencias/`, um arquivo por área, carregados só quando o item é executado;
  - `validar.js`: todo item do checklist tem "Verificar:" e, se cita lei, o link oficial (gov.br);
  - `revisor`: teste apagado ou enfraquecido para passar, e item crítico "não se aplica" sem motivo, são achado Alto
    (caso 7 no eval);
  - skill `rodada`: o contrato inclui os itens do checklist quando a rodada mexe em login, dado pessoal, pacote, chave,
    IA, upload ou publicação;
  - a trava do `git push` (e de npm publish e deploy) continua só perguntando e passa a lembrar o
    `/checklist-lancamento`.
- **G1 · segredos e chaves:**
  - protocolo comum, passo 11: segredo se cita pelo nome da variável, nunca pelo valor (não pedir, não colar, não
    imprimir); vale para os 30 agentes;
  - `hooks/travas.js` passa a ler o conteúdo do commit (as linhas acrescentadas de `git diff --cached -U0`, e também
    as do `-a`). Bloqueia os padrões de alta certeza: chave privada PEM (cabeçalho seguido do corpo), chaves da AWS,
    GitHub, Anthropic, OpenAI, Google, Slack, Stripe, npm e Azure Storage, e texto de conexão com senha (URL ou
    `Server=…;Password=…`). Pergunta nos de média certeza (senha, chave ou token atribuído no código; JWT). A mensagem dá
    `arquivo:linha` e o tipo, nunca o valor. Marcadores (`<senha>`, `${VAR}`, `...`) e a chave de exemplo da AWS passam;
  - `auditor-seguranca`: histórico com todas as branches e tags e valor mascarado; segredo exposto trocado na ordem
    (novo, no ar, revoga o antigo, prova que o antigo falha; reescrever o histórico depois); seção "não deu para
    verificar"; caso 5 no eval;
  - checklist, bloco S: S-1 segredo fora do que é entregue, S-2 variáveis de ambiente, S-3 histórico, S-4 troca na
    ordem, S-5 MFA nas contas e S-10 limite de gasto (os dois últimos "só o usuário faz"); roteiros 02, 11, 24 e 25 e
    extras B4 e B5 em `referencias/`.
- **G2 · pacotes e cadeia de suprimentos:**
  - protocolo comum, passo 11 (agora "Segredos e pacotes"): pacote novo só depois de conferir no registro oficial que
    existe e é o conhecido, não um nome parecido;
  - `auditor-seguranca`, novo passo 3: auditoria de dependências (`npm audit`, `pip-audit`, `osv-scanner`), diretas
    conferidas no registro e lockfile no git;
  - `engenheiro-software`: critério de pronto com pacote conferido, auditoria sem Crítico/Alto em produção e lockfile;
    caso 7 no eval (pacote sugerido que pode não existir);
  - checklist: S-7 dependências e S-8 o que não se usa; roteiros 21 e 22 em `referencias/seguranca-publicacao.md`.
- **G3 · o que vai ao ar expõe demais?**
  - `auditor-seguranca`: na pasta ou no pacote publicado não há `.env`, `.git`, dump, backup nem `.map`; no Power BI,
    confere "Publicar na web", link para "qualquer pessoa da organização", exportação de dados e RLS desligada; caso 6
    no eval;
  - `engenheiro-software`: erro ao usuário é genérico, com código de referência, e o detalhe vai só para o log;
  - `especialista-lgpd`: o inventário inclui os serviços de terceiros que recebem dado, conferidos no tráfego real;
  - checklist: S-9 nada privado no que vai ao ar (com os pontos do Power BI) e S-11 erro sem detalhe; roteiros 20 e 23.
- **G4 · logs sem segredo e rastreáveis:**
  - `engenheiro-software`: log sem senha, token nem perfil inteiro (registra o ID, não o perfil), com hora UTC, ID do
    usuário e da requisição e resultado; caso 8 no eval (log e erro ao usuário);
  - checklist: S-12 log de segurança, com a guarda de 6 meses do Marco Civil (art. 15 [conferir]) para app público com
    fins econômicos e a [HIPÓTESE] de que ferramenta interna não se enquadra; roteiro 08.
- **G5 · controle de acesso e app web:**
  - checklist, bloco S-web (entra quando há login próprio ou entrada de fora), 17 itens: login no servidor, senhas,
    banco e IDOR, XSS, cookies, CSRF, validação e consulta parametrizada, links de redefinição, upload, pagamento, SSRF,
    IA, administração, HTTPS, limite de requisições, CORS e cabeçalhos de segurança;
  - S-6 no bloco S (vale para todo produto): A não vê o dado de B, testado com dois usuários; no Power BI, "ver como"
    com dois papéis da RLS;
  - roteiros em `referencias/`: identidade (01, 05, 09, 15, 17), dados (03, 06, 07, 10, 18, 19), rede (04, 12, 13, 14,
    16) e extras B1 (IA) e B2 (SSRF);
  - `engenheiro-software`, passo 7: código com login ou entrada de fora confere identidade no servidor, nunca aceita ID,
    papel ou preço do navegador, valida a entrada, usa consulta parametrizada e roda os itens S-web que toca; caso 9 no
    eval.
- **G6 · privacidade e LGPD** (os artigos não conferidos no texto oficial levam **[conferir]**):
  - `especialista-lgpd`: aviso de privacidade pelos fluxos reais, com versão e data; operador, suboperadores e
    transferência internacional; pedidos do titular com identidade conferida, resposta em até 15 dias e registro; guarda
    contando backups e ferramentas de terceiros; criança e adolescente com o ECA Digital (vigência como [HIPÓTESE]);
    erros conhecidos: aviso copiado de modelo, "li e aceito" não é consentimento, treinar IA com dado de usuário é
    finalidade nova; caso 6 no eval. Texto do agente condensado para caber nas 90 linhas;
  - `advogado-contratos`: termos de uso batendo com o produto e registro do aceite (quem, versão, quando, como, sem
    sobrescrever); caso 5 no eval;
  - `estrategista-marketing`: consentimento de marketing separado, desmarcado e revogável; caso 6 no eval;
  - checklist, bloco P: P-1 a P-11 (inventário, aviso, ciência × consentimento, guarda, terceiros, pedidos do titular,
    criança, treino de IA, cookies só depois da escolha, registro do aceite, painel interno com dado de empregado),
    todos com o link oficial; extra B6.
- **G7 · acessibilidade:**
  - `designer-paineis`: contraste de 3:1 também para o que não é texto (barra, borda de campo, foco; WCAG 1.4.11) e em
    todos os estados; ordem de tabulação igual à de leitura, foco visível, nada preso; a NBR 17225:2025 entra no método;
    critério de pronto com texto alternativo de cada visual e resumo em texto; caso 6 no eval;
  - checklist, bloco A: A-1 contraste em tudo e em todos os estados, A-2 texto alternativo e resumo, A-3 só com o
    teclado, A-4 teste com quem usa tecnologia assistiva; LBI art. 63 [conferir] e a [HIPÓTESE] do art. 34 para
    ferramenta interna.
- **G8 · honestidade do que se afirma:**
  - `estrategista-marketing`: alegação objetiva com evidência datada (sem evidência, sai) e depoimento só de cliente
    real, com incentivo declarado; caso 7 no eval;
  - `analista-compliance`: selo ou certificação sem relatório vigente, com escopo e período, é alegação falsa; caso 6;
  - `designer-paineis`: "atualizado em" vem da carga real, nunca texto fixo; caso 7;
  - `advogado-contratos`: a lista de risco ganha uso de marca e publicidade (logo com permissão escrita) e nível de
    serviço medível; caso 6;
  - `redator` e `designer-documentos` (decisão D-4, opção b): conteúdo feito com IA para terceiros leva rótulo quando
    alguém puder ser enganado; caso 5 em cada eval;
  - checklist, bloco H: H-1 a H-7 (alegação, "atualizado em", disponibilidade, depoimentos, selos, logos, rótulo de IA),
    com CDC e Lei 9.279 [conferir] e a [HIPÓTESE] do PL 2338/2023;
  - Papel e Fora do escopo de marketing e compliance condensados para caber nas 90 linhas.
- **G9 · licenças e propriedade intelectual:**
  - protocolo comum, passo 6: material de terceiro sem licença (texto, imagem, prompt) entra só como ideia, com as nossas
    palavras e a fonte citada; nunca copiado (decisão do orquestrador: no protocolo, para valer nos 30 agentes);
  - `pesquisador`: o mesmo nos erros conhecidos, com a Lei 9.610 [conferir]; caso 5 no eval (perguntar antes se o
    material é do usuário: os PDFs desta versão eram dele); regra nova em `skills/ultimate/regras-gerais.md`;
  - `designer-paineis` e `designer-documentos`: fonte, ícone e imagem com licença que cobre o uso;
  - `engenheiro-software`: inventário de licenças das dependências com os avisos (MIT, NOTICE do Apache); copyleft vai
    para revisão; caso 10 no eval;
  - checklist, bloco L: L-1 recursos visuais, L-2 dependências, L-3 material de terceiro.
- **G10 · venda ao consumidor:** só os padrões enganosos entram agora (o resto do grupo, com o bloco C-venda, fica fora
  até haver projeto que venda ao consumidor): `estrategista-marketing` ganha o erro conhecido (urgência falsa, caixa já
  marcada, recusa escondida; CDC [conferir]) e o caso 8 no eval; checklist H-8.
- **Validador (D-e):** norma brasileira citada em `fonte/` ("Lei", "Decreto", "Resolução", "LC" ou "MP" com número) sem
  link oficial (gov.br) na mesma linha ou nas 2 seguintes vira aviso; citar de novo, no mesmo arquivo, uma norma já
  linkada não pede outro link. As normas citadas hoje passam (0 aviso). O doc pedia "na linha ou na seguinte"; ficaram 2
  linhas porque duas citações antigas (compliance e comprador) quebram a linha antes do link.
- **Backup (D-i):** `engenheiro-dados` só dá por pronto, com banco próprio, o backup provado por restauração num
  ambiente separado (com `RESTORE.md`); caso 6 no eval; checklist S-13 e extra B3.
- `engenheiro-software` condensado para voltar às 90 linhas depois da seção de referências da parte B.
- **Leis conferidas no texto oficial (2026-11-01, `especialista-lgpd`):** LGPD, CDC, LBI, Marco Civil, Leis 9.279,
  9.609 e 9.610, MP 2.200-2, ECA Digital (vigência 17/03/2026, art. 41-A), Resolução CD/ANPD 19/2024, medida
  preventiva da ANPD de 02/07/2024 (treino de IA) e PL 2338/2023 (aguarda parecer na Câmara): saem as marcas
  [conferir]; corrigidos o prazo de 15 dias (só confirmação e acesso, art. 19), o art. 39 (instruções do controlador) e
  o registro do aceite (entre particulares vale a MP 2.200-2, art. 10, §2º; a Lei 14.063 só rege assinatura com ente
  público); ficam [HIPÓTESE] o Marco Civil e a LBI para ferramenta interna e a ausência de lei sobre rótulo de IA, e
  [conferir] o alinhamento da NBR 17225 à WCAG 2.2 (texto da ABNT não aberto); casos de `testar-hooks.js` ajustados.
- **Trava de segredos, falso positivo:** senha sem nenhuma letra ou número (`…`, `***`) conta como marcador; o próprio
  CHANGELOG, que descreve o formato `Server=…;Password=…`, era bloqueado. Correção (M-3 da revisão): a afirmação de que a árvore inteira
  do plugin passava estava errada, ela era bloqueada no próprio arquivo de testes. Agora passa sem bloqueio nem pergunta, e um
  caso em `scripts/testar-travas.js` prova isso a cada rodada. A árvore de um projeto real (671 arquivos) passou em 3,1 s
  na conferência do revisor.
- Testes: 103 casos novos da parte A em `scripts/testar-hooks.js`, rodados contra a cópia do commit 60cf275 (antes da
  parte A): 90 falham lá e passam aqui; os outros 13 guardam a regressão (falso positivo da trava, commit que só remove o
  segredo, limite de 90 linhas, validador sem aviso no plugin real). O commit do G1 diz "14 vistos falhando"; o
  número certo é 15.

### Parte B: conteúdo dos 10 projetos lido sob demanda
Fonte: `docs/pesquisas/inventario-plugins-2026-11.md`. O desenho do plugin não muda: cada agente ganha até 8 linhas "quando X, leia
`${CLAUDE_PLUGIN_ROOT}/...`" e o conteúdo fica em `conhecimento/`. Casos em `scripts/testar-referencias.js`, cada um visto
falhando antes.
- **B0 · infraestrutura:**
  - prova num `claude -p` real (Claude Code 2.1.302): o Claude Code troca `${CLAUDE_PLUGIN_ROOT}` no corpo do agente do
    plugin, e o agente abre o arquivo da pasta do plugin (fora do projeto, caminho com espaço e acento); com outra
    variável (controle), o caminho chega literal e não abre;
  - `scripts/checar-ferramenta.js`: confere no PATH e mostra a versão, nunca instala (sai 0, 1 ou 2);
  - `terceiros/<projeto>/LICENSE` dos 8 projetos copiados (e o `NOTICE.md` do impeccable) e `CREDITOS.md` com o commit
    fixo de cada um; ECC só do original `affaan-m/ECC`; apple-design-skill sem cópia;
  - `validar.js`: caminho `${CLAUDE_PLUGIN_ROOT}/...` citado existe, até 8 gatilhos por agente, referência até 15 KB e
    com a linha de crédito (commit, ©, licença em `terceiros/`, alterações marcadas).
- **Índice de referências e acionamento sozinho:**
  - cada referência traz, na 2ª linha, tema, palavras e agentes, e, na 3ª, 2 pedidos que devem puxá-la e 1 que não deve;
    o `gerar-agentes.js` junta tudo em `conhecimento/indice.json` e o `validar.js` confere se está em dia;
  - o roteador acrescenta ao contexto "Referências para este pedido: `<arquivo>` (para `<agente>`)", com o mesmo
    vocabulário (sem acento, plural, sinônimos de `pacotes/sinonimos.json`), até 3 por agente e 8 por pedido (eram 6; o pedido amplo com o 21st ligado precisa de 7); referência
    de integração opcional (`requer=21st`) só entra com `"integracoes": ["21st"]` no config;
  - pacote novo "Interface (app e site)" (`designer-paineis` + `engenheiro-software`) e, em pedido de construir app,
    site ou sistema, a lembrança do `/checklist-lancamento` antes de publicar;
  - casos: cada tema com os 3 pedidos contra o roteador real; os 2 pedidos amplos de ponta a ponta ("redesenhe meu app
    com visual premium", "crie um site institucional bonito") ficam pendentes até o conteúdo de design (lote 3).
- **B1 · `engenheiro-software` e `testador-qa`** (~114 KB, 29 arquivos em `conhecimento/engenharia/`, `conhecimento/plataformas/` e
  `conhecimento/metodo/fonte-oficial-da-versao.md`):
  - de addyosmani/agent-skills (MIT): fatias, TDD, padrões de teste, depuração, teste no navegador, API, interface web,
    simplificar, git, CI, migração, observabilidade, desempenho (servidor e web), régua de qualidade, fonte oficial da versão;
  - do original affaan-m/ECC (MIT): erro de build, ponta a ponta, verificação em 6 fases, código morto, arquitetura,
    padrões de código, backend; de emilkowalski/skills (MIT): bibliotecas de interface, web no celular, Swift; de
    pbakaus/impeccable (Apache-2.0, que destilou de ehmo/platform-design-skills, MIT): iOS e Android; context7 (MIT):
    regra de consulta da documentação; auditoria de app Apple em texto nosso a partir da HIG;
  - ferramentas: `modelos/quality-gate.mjs` (portão sobre o JSON do Semgrep e do axe; sai 1 com achado bloqueante, 2 com
    relatório incompleto) e `scripts/gerenciador-pacotes.js` (npm, pnpm, yarn ou bun pelo packageManager ou lockfile);
  - os dois agentes ganham a seção "Referências sob demanda" (8 linhas cada) e 2 casos de eval; prova num `claude -p`
    real: o `engenheiro-software` do plugin abriu `conhecimento/engenharia/erro-de-build.md` e respondeu por ele;
  - nas referências, a raiz do plugin se escreve `<plugin>/` (lá a variável não é trocada) e o `validar.js` confere esses
    caminhos também; tema de referência conta como assunto ("o build quebrou" deixa de ser pergunta trivial).
- **Vigia das fontes:**
  - registro `fontes/fontes.json`: cada fonte com repo, licença, branch, pasta em `terceiros/`, commit usado, último
    conferido e a lista origem → destino (refeita pelo `gerar-agentes.js` a partir das linhas de crédito); o `validar.js`
    falha se `terceiros/`, o `CREDITOS.md` ou uma linha de crédito citar fonte fora do registro;
  - gancho `hooks/vigia-fontes.js` no início de sessão: 1 vez por semana, em segundo plano, só metadados da API do GitHub
    (commits desde o conferido, releases, CHANGELOG, arquivos que usamos, licença); sem rede ou com limite da API,
    silêncio; nunca baixa nem aplica nada; com novidade grava `fontes/novidades.md` (fora do git) e mostra "N fontes com
    novidades: rode /atualizar-fontes"; licença que vira não permissiva dá alerta forte. Desligar:
    `AGENTES_ULTIMATE_SEM_VIGIA=1`;
  - skill `/atualizar-fontes` (só o usuário): pesquisador separa correção, melhoria e função nova e confere a licença,
    proposta em `PROPOSTAS.md`, o engenheiro aplica só o aprovado, o revisor confere e o registro ganha o novo commit.
- **B2 · `designer-documentos` e design comum, parte 1** (~51 KB de texto em `conhecimento/design/` e
  `conhecimento/documentos/`, + 237 KB da ferramenta `ferramentas/teardown/`):
  - de jakubkrehel/skills (MIT): tipografia, cor, layout, acessibilidade (WCAG 2.2) e ilustração técnica;
  - de pbakaus/impeccable (Apache-2.0, alterações marcadas): piso de qualidade, polimento, crítica com as 10
    heurísticas, carga cognitiva e personas, modos Ler e Persuadir;
  - **T7** `ferramentas/teardown/`: cópia inteira da ferramenta do Jakub (sem npm), com o LICENSE; os 5 testes dela
    passam numa pasta com espaço e acento, e trocar `Math.PI` por 3 faz o de geometria falhar;
  - `designer-documentos` ganha a seção "Referências sob demanda" (8 linhas) e 2 casos de eval.
- **B3 · design comum, parte 2** (~70 KB): apple/ em 9 arquivos (texto nosso a partir da HIG pública, com a fonte em
  cada regra e a mesma função do apple-design-skill: situar, carregar por assunto, 5 lentes na ordem, relatório com "O que
  funciona"), efeito vidro em `apple/materiais.md` (quando usar, receita web com reserva, acessibilidade, desempenho,
  limites por plataforma; no Power BI só simulado com imagem de fundo); movimento (Emil, MIT); detalhes de interface e
  revisão de tela com semáforo (Jakub, MIT; ideia do Superfuture); método de design em 5 etapas, modos Operar, planejar a
  tela e tela nova (impeccable, Apache-2.0); pior caso, variantes e estados, construir do desenho; componentes do 21st
  (MIT, só com `"integracoes": ["21st"]`); visualização de dados (texto nosso);
  - **T8** `modelos/seletor-variantes/seletor.js` e **T9** `modelos/pior-caso/dados.js` (só desenvolvimento);
  - equivalência Apple: 4 pedidos (tela de app, painel, formulário, componente com animação) com as regras da skill
    original conferidas na nossa versão; 5 casos de eval no `designer-paineis` (inclui "efeito vidro") e 1 no
    `designer-documentos`;
  - os 2 pedidos amplos de ponta a ponta passam: designer (método, Apple, detalhes), engenheiro (movimento, interface
    web e, com o 21st ligado, componentes), revisor (revisão de tela) e o `/checklist-lancamento`;
- **D-h (pendência da parte A):** `pacotes.json` → `skills.checklist-lancamento.palavras` ("go-live", "antes de
  publicar", "colocar no ar", "publicar o app/site"...): o roteador lembra o checklist; "plano de lançamento" de
  produto continua indo para Marketing, sem o lembrete.
- **B4 · redator, comunicação, CS, produto, estratégia, marketing, planejador, pesquisador** (~20 KB):
  - de jakubkrehel/skills (MIT): texto de interface; de addyosmani/agent-skills (MIT): entrevistar, refinar ideia,
    especificar, quebrar tarefas, ADR e lançar em etapas (a lista antes de publicar continua só no `/checklist-lancamento`);
    primeiro uso em texto nosso, a partir da HIG;
  - os 8 agentes ganham a seção "Referências sob demanda" e 1 caso de eval; o `estrategista-marketing` segue dentro de 90
    linhas (só juntei linhas quebradas, nenhuma palavra mudou).
- **Prova visual do design** (`docs/provas/0.8.0-design/`): "redesenhe meu app com visual premium" e "um card com efeito
  vidro estilo Apple", com o designer e o engenheiro de verdade; 2 páginas com dados fictícios, 8 PNGs (claro e escuro, 1440
  e 390 px) e a lista das referências que cada agente leu. O `LEIA-ME.md` diz o que não saiu limpo.
- **Correção do painel "Agentes agora" (defeito achado pelo usuário):**
  - o sinal de vida passa a ser a data de escrita da transcrição do agente (só a data; o início guarda o caminho, em
    arquivo local fora do git): agente ativo não vira "sem notícia" nem sai do painel, nem depois de 12 h;
  - agente retomado volta sozinho: linha `retomada` quando há novo `SubagentStart`, ou transcrição que cresceu depois do
    fim; ele pode ter um segundo fim;
  - parado sem fim (erro de API) vira "sem notícia" 30 min depois da última escrita, em vez de ficar vivo até vencer;
  - progresso sem o código exato (`<agente>-*.json`) só vale com um único agente vivo daquele tipo;
  - sem faixa registrada e sem progresso: "sem previsão", sem % estimado pelo histórico.
- **Janela piscando no Windows:** todas as chamadas de processo de `hooks/` e `scripts/` levam `windowsHide: true` (58, em
  `travas.js`, `checar-ferramenta.js` e nos testes); `validar.js` passa a dar erro em chamada sem a opção
  (`scripts/chamadas-processo.js`). A confirmação de que era isso que piscava é do usuário: daqui não dá para ver a tela.
- **Revisão da parte A, A-1 (Alto):** a trava lê o comando antes de ele rodar: `git add` na mesma linha (o que ele levaria,
  inclusive arquivo novo), `cd`/`Set-Location` e `git -C`, caminho no commit, `--include`, `git.exe`, `bash -c`. O que não dá
  para calcular (variável na pasta ou no caminho) pergunta. O texto da mensagem deixa de ser lido como opção (b-2).
- **Revisão da parte A, M-1:** commit grande não passa calado. Sem o custo quadrático (40 mil linhas: de 23,6 s para 0,5 s;
  linha de 420 KB: de 9,8 s para menos de 3 s) e, se não couber no teto de 24 MB ou no prazo de 7 s, a trava pergunta ("grande
  demais para conferir"). A lista da mensagem vai cortada em 20 itens: com milhares, a saída era truncada e a pergunta se perdia.
- **Revisão da parte A, M-2 e b-1:** marcador seguido de crase ou ponto e chave de exemplo só com "x" passam; banco em
  `localhost`, senha igual ao usuário e o exemplo clássico da documentação perguntam em vez de bloquear (padrão até o usuário dizer
  o contrário). Passam a ser pegos: texto ADO com a senha antes do servidor (bloqueia), `API_KEY=valor` sem aspas e
  `aws_secret_access_key` sem o id (perguntam).
- **Revisão da parte A, baixos:** b-3, casos da condição do bloco S-web e da carga sob demanda dos roteiros; b-4, a bateria roda
  com `AGENTES_ULTIMATE_SEM_PASTA=1` no ambiente; b-5, registro no topo de `docs/pesquisas/regras-pdfs-2026-11.md` (os PDFs são do usuário); b-6,
  o eval do engenheiro aponta para o item S-12, onde ficaram os campos do log. b-7, duas mensagens de commit não descrevem o conteúdo
  e o histórico não será reescrito: o `5544502` ("G8 correção: H-5") também traz o vigia das fontes da parte B, e o `9fc1af7` altera
  conteúdo jurídico (é a conferência da `especialista-lgpd`), embora diga "sem alteração de conteúdo".
- **Roteador: palavra vira pista, não decisão.** A saída passa a "Candidatos, com o motivo de cada um; decida pelo assunto", com as
  alternativas próximas. Palavra ambígua (`ambiguas` em `pacotes.json`) vale 0,5 e sozinha não escolhe pacote; arquivo da pasta só
  reforça com uma palavra firme do assunto; "não para o nosso BI" não conta como pedido de BI. `scripts/eval-roteamento.js`: casos em
  `evals/roteamento.json` contra o roteador real, piso de 90%, e relatório das palavras em mais de um pacote.
- **B5 · `curador`, skills e validadores:** `conhecimento/metodo/evals.md` e `contexto.md`; **T5** `scripts/doutor.js` (relata memória e mapa
  velhos, nunca corrige); **T10** eval de roteamento; **T12** `validar.js` confere skill só do usuário com
  `disable-model-invocation`, `maxTurns`, `allowed-tools` e versões coerentes; **T13** `validar.js --links` (fora do padrão; hoje acha
  4 links de fonte quebrados ou sem resposta, listados no relatório); **T14** `scripts/testar-instalacao.js` (cópia do que está no git,
  gerador idempotente, roteador e manifesto); `ultimate` ganha padrões de orquestração, passagem entre agentes, revisor em contexto limpo e
  régua de pronto; `rodada` ganha ponto de controle e passadas limitadas; `criar-agente` ensina as referências. **T11** (evals de
  comportamento com o `claude` sem tela) fica descrito em `evals.md`, opcional.
- **B6 · `analista-compliance`, `especialista-lgpd`, `advogado-contratos`, `engenheiro-dados`, `dev-powerbi`** (~7 KB): gravidade calibrada e exceções
  com dono e validade (strix Apache-2.0, addy MIT), dado para serviço externo e licenças abertas (texto nosso); seção e caso de eval nos 5.
  `gerar-agentes.js` passa a pôr "Referências sob demanda" depois do protocolo comum: é índice e não conta nas 90 linhas (os 3 primeiros estavam em 89).
- **B7 · `designer-paineis`:** seção de referências (método amplo, carga por assunto com teto, piso, revisão com semáforo, gráficos, movimento, pior
  caso, Apple) e caso de eval.
- **B8 · `auditor-seguranca` e `conhecimento/seguranca/`** (~640 KB, sob demanda): guias do strix (Apache-2.0, 69 arquivos, em inglês, com a alteração marcada,
  sem cabeçalho, jinja e comandos da ferramenta): 29 classes de vulnerabilidade, frameworks, tecnologias, protocolos, nuvem, dependências, método (contraprova,
  gravidade, verificar correção, varredura) e modos; índice em português; lista de construção (addy, MIT). Varredura ofensiva não entra.
- **B9, parte de revisão · `revisor`:** revisar só a mudança e passe de veredito (Jakub, impeccable), revisão de código com 5 eixos e rótulos (addy).
- **B9, parte de ganchos:** T19 sugestão de compactar (50 chamadas, depois a cada 25) e `hooks/retomar.js` (PreCompact e SessionEnd gravam
  `.claude/base/.retomar.md`); T2 `hooks/verificador.js` (comando do projeto a cada edição, 5 s, e ao parar, 30 s), os dois dentro do `atividade.js`, sem
  processo de gancho a mais; "Desculpas comuns" e "Sinais de alerta" no protocolo comum, uma vez para os 30 agentes, em vez de uma seção por agente; T35
  frases-chave no `validar.js`. T18 já estava na trava (A-1). **T16 (cache de WebFetch) e T17 (simplify-ignore), opcionais de baixa prioridade, não entraram.**
- **B10 · skill `integracoes` e README:** por ferramenta, o que faz, que dado sai, como ligar, como desligar e o risco. O plugin não instala nada.
- **B11 · T1 detector de interface** (`ferramentas/detector-interface/detector.js`, 18 regras, texto nosso): no commit usado, o detector do impeccable é em Rust,
  então só a ideia veio. Desligado por padrão; liga pelo `verificador`.
- **Revisão da parte A, 2ª rodada: a trava muda de desenho** (`docs/historico/revisao-0.8.0-parteA.md`; foram 2 correções do leitor de comando sem
  sucesso, então parei de remendar). A trava não tenta mais prever o que um comando vai preparar:
  - **B-1:** a trava nunca executa texto do comando. `hooks/leitor-segredos.js` só chama o git com `execFile`, sem shell, com os caminhos
    depois de `--` e `-c core.fsmonitor=false`, `--no-ext-diff`, `--no-textconv`. Commit em outra pasta pergunta, porque rodar git que lê
    a pasta de trabalho de outro repositório antes da permissão usaria a configuração dele (filtros do git executam programa). Prova: 6 formas
    de injeção não criam o arquivo; no `claude -p` real, com a ferramenta negada, o `INJETADO.txt` não foi criado;
  - **antes do comando:** uma lista curta de formas lidas com certeza (`cd` literal na pasta da sessão, `git add` com `-A`/`-u`/caminhos,
    `git commit` com as opções comuns, mensagem em heredoc com aspas, saída redirecionada, `| tail`, `; if ($?) { }` do PowerShell). Com a
    palavra `commit` em qualquer outra forma (`eval`, alias, `xargs`, `VAR=x`, `bash -c`, palavra partida por aspas), lê o que já está
    preparado, bloqueia segredo de alta certeza e **pergunta**. Isso fecha A-2 e o resto do A-1;
  - **depois do comando** (`hooks/trava-depois.js`, PostToolUse de Bash e PowerShell): HEAD mudou e o commit novo tem segredo → aviso em
    destaque com `git reset --soft <anterior>` antes do push. No `claude -p` real, `git ci -am x` com alias antigo gerou o aviso;
  - **antes do push:** lê os commits que ainda não foram para o remoto; segredo de alta certeza bloqueia, antes da pergunta de publicar;
  - **A-3:** `core.quotepath=false`, `-z` nas listas de nomes e nome entre aspas do diff desfeito; arquivo que não abre pergunta;
  - **M-1:** a leitura roda num processo filho com prazo de 7 s; venceu, pergunta. Nunca libera calado;
  - **M-5:** casos para número da linha, `add -u`, `add -f`, heredoc da mensagem, prazo e estouro do buffer. **b-1:** `aws_secret_access_key`
    com ou sem aspas bloqueia (a chave de exemplo da AWS passa); `api_key=` minúsculo sem aspas pergunta. **b-8:** senha com barra invertida,
    `localhost.empresa.com` e "localhost" em outro ponto da linha voltam a bloquear;
  - **prova:** `scripts/testar-travas-formas.js` roda as 43 formas do revisor e mais 4, de verdade, no Git Bash e no PowerShell. Código
    anterior: 29 levaram o segredo sem pergunta (as 28 do revisor e a palavra partida por aspas). Código novo: 0; 19 levam o segredo só
    depois de uma pergunta respondida (16) ou em limite declarado (3, sem a palavra commit: alias antigo, script, palavra montada em variável),
    e todas as 19 avisam depois do comando e barram no push. As 17 formas simples sem segredo nunca perguntam e o commit acontece;
  - **limite:** script, alias antigo ou palavra montada não são vistos antes de rodar; só depois e no push. Git hook no repositório do usuário
    não entra (mexe na configuração de cada projeto).
- **Revisão da parte A, b-9:** o detector de `windowsHide` lê o código sem comentários nem textos, recusa `windowsHide: false`, acha
  `cp.exec(`, `require('child_process').exec(` e função renomeada, acusa parêntese sem fechar e só olha arquivo que usa `child_process`.
  Passa a olhar `ferramentas/` e `modelos/`; as 6 chamadas do `ferramentas/teardown` ganharam a opção (alteração marcada no LEIA-ME).
- **Revisão da parte A, b-6:** o `engenheiro-software` volta a ter os campos do log de segurança (passo 8 do método, com o S-12), que é o que
  o caso 8 do eval cobra.
- **Revisão da parte A, 3ª rodada** (`docs/historico/revisao-0.8.0-parteA.md`, seção "3ª rodada"; só o que vale em qualquer desenho):
  - **B-2:** nenhum git roda fora da pasta da sessão, nem antes nem depois do comando; fora, a trava pergunta sem ler e diz qual pasta.
    Dentro da sessão, inclusive outro repositório lá dentro (decisão do usuário), as leituras desligam verificação de assinatura,
    `core.fsmonitor`, diff externo, pager e `trace2`. Prova: o repositório com `gpg.program` espião (sonda do revisor) não rodou nos 5
    caminhos (antes 8 casos falhavam); no `claude -p` real, `git -C <pasta de fora> push` perguntou "fora da sessão" e a marca não foi criada.
  - **A-4:** publicar junto de commit, script, alias, `eval`, `gh ... --push`, `gh repo create` ou `npm run deploy` pergunta dizendo que o
    segredo não pôde ser conferido antes de publicar; comando que grava em arquivo deixa de ser forma lida com certeza; o depois diz "já foi
    publicado: troque a chave" quando o commit já está num remoto (antes 8 casos falhavam).
  - **A-5:** o verificador roda o comando em lista, sem shell; o nome do arquivo vai como argumento. Prova: `x%USERNAME%.js` chegava
    expandido no código antigo e chega literal no novo; o exemplo da skill `integracoes` foi corrigido.
  - **M-6:** o depois também roda no `PostToolUseFailure` (comando que faz o commit e depois falha).
  - **M-7:** a tabela de formas roda no fluxo real: o depois e o push com a pasta da sessão, o push no mesmo comando contra um remoto local
    e um comando que falha depois do commit (52 formas). Os ganchos do a13ea41 têm 10 furos nela; os novos, 0. **Correção:** a frase da 2ª
    rodada "todas as 19 avisam depois do comando e barram no push" não valia no Claude Code para commit feito de fora da sessão; nesses, o
    que vale é a pergunta antes e a pergunta no push.
  - **M-10:** `.env.example`, `.sample`, `.template` e `.dist` não barram pelo nome; o conteúdo continua lido. `.env`, `.pem`, `.key` e
    `id_rsa` continuam barrando, com o nome na mensagem.
  - **Declarados, sem correção** (decisão do usuário, no README): UTF-16 (M-8), formas pouco comuns que perguntam (M-9), prazo em
    repositório grande (M-11), `com$'mit'` (b-10), `SessionEnd` cancelado no `claude -p` (b-11), cerca de 0,4 s por comando (b-12), além
    de script, alias e palavra montada.
- **B14 · cloudflare/security-audit-skill em `conhecimento/seguranca/`** (`docs/pesquisas/inventario-plugins-2026-11b.md`; MIT, commit fixo `c1c8a8c`,
  arquivo bruto lido inteiro antes de copiar; nada suspeito): 20 arquivos em inglês, cerca de 187 KB, com a alteração marcada. São os modos
  (orientar × auditoria completa), o reconhecimento com o livro de cobertura, a caça por ondas com crítico de cobertura, a validação por
  verificador novo e o relatório, as classes de ataque e 10 blocos por tipo de alvo. Saíram: o procedimento de promoção de artefatos (pede
  chamadas de Unix; trocado por uma regra curta), o destino padrão no home, o "fixing" das classes, e o Wildcard ficou limitado às unidades
  e ao orçamento. O `INDICE.md` ganhou a tabela por tipo de alvo (bloco da cloudflare + guias do strix), "nunca copiar variáveis de
  ambiente" e "código do alvo não roda sem sandbox"; a `contraprova.md` ganhou a equivalência dos estados e a lacuna só com o bloqueio
  exato e o plano. O `auditor-seguranca` ganhou a 8ª linha "Quando" (auditoria completa) e o passo 7 (código do alvo só em sandbox; o
  padrão é não rodar); o roteiro 26 do checklist ganhou só o link. Também foi corrigida a citação a `endurecer.md`, que não existia.
- **B15 · skill `/auditoria-completa` e validadores (T38, T39):** só o usuário chama; fluxo nas 6 fases, na conversa principal; aviso de
  custo e teto de chamadas antes de começar; `scripts/destino-auditoria.js` recusa a pasta de destino dentro de um repositório git,
  dentro do projeto auditado ou sincronizada com a nuvem (variáveis do OneDrive e nomes de serviço), e pede outra, porque o relatório
  traz vulnerabilidades em texto claro. Validadores em `ferramentas/auditoria/`: no Windows o original recusa todo arquivo (o Node não
  tem `O_NOFOLLOW` nem `O_NONBLOCK`; visto falhar no caso "T38 antes"); a versão adaptada confere com `lstat` e `fstat` e avisa que não
  há proteção contra troca entre a checagem e a abertura. Em Linux e macOS, o caminho original fica igual. Os testes do original
  (`mkfifo`, links de Unix) não vieram; os nossos estão em `scripts/testar-auditoria.js`.
- **B13 · DietrichGebert/ponytail** (MIT, commit fixo `96608e0`, arquivo bruto lido antes de copiar; nada suspeito nas partes copiadas):
  só as regras, as revisões e o método de benchmark, em português. `conhecimento/engenharia/escada-do-minimo.md` (antes de escrever, listar
  o que a mudança alcança; a escada de 6 degraus; o atalho marcado `shortcut:`/`atalho:`; a lista **nunca cortar**: validação na
  fronteira, erro que evita perda de dados, segurança, acessibilidade, o teste e a verificação do protocolo, o pedido). A regra do original
  "mudança trivial não precisa de teste" saiu, porque o benchmark do próprio autor mostra queda de 77% para 69% nos bugs pegos onde há
  teste. `revisar-pela-carga.md`, `auditar-repositorio.md`, `divida-de-atalhos.md` (com mais prefixos de comentário), `../metodo/avaliar-skill.md`
  (3 braços, isolamento, estatística, custo antes; ressalvas da crítica independente) e o exemplo de publicação sem token em `ci.md`. No
  `engenheiro-software`, o passo 2 do método ganhou o raio da mudança e a lista "nunca cortar" (o teste do passo 1 continua); no `revisor`,
  uma linha "Quando"; no `curador`, o passo 8 (mudança de instrução traz o antes × depois) e uma linha "Quando". T33: `scripts/mapa-simbolos.js`,
  a pedido, sem gancho (só reconhece `export` e definições de primeiro nível; `module.exports` não entra). **Não vieram:** os ganchos (sessão,
  subagente, modo, barra, registro local, webhook), o painel de ganhos com números fixos, os adaptadores de outras plataformas, os
  instaladores e o benchmark antigo. T35 já estava no `validar.js` (frases-chave, B9); T34 e T36 são opcionais e não rodaram; T37 (modelo de
  teste de gancho no Windows) não foi lido nem copiado.
- **Vigia das fontes (vf91):** desligável por `"vigia_fontes": false` (config do usuário ou do projeto); prazo total de 60 s no
  processo de segundo plano; aviso "N fontes mudaram desde a sua versão; rode /atualizar-fontes"; a HIG da Apple entra em `paginas`
  do registro (assinatura do índice público; nada copiado); `--diff <dono/repo>` mostra o patch só dos arquivos que usamos, como dado;
  licença que muda, mesmo para outra permissiva, faz parar. O teste de equivalência Apple virou `scripts/equivalencia-apple.js`. A skill
  `/atualizar-fontes` ganhou o passo do diff, a parada por licença, "nunca instale nem rode nada da fonte" e o caminho da Apple.
  Prova ao vivo (API pública, sem token): 3 das 10 fontes mudaram desde o commit usado (emilkowalski, jakubkrehel, context7), 12 s.
- **Vigia, jn97:** fonte já conferida pelo `/atualizar-fontes` sai do `novidades.md` mesmo quando a conferência seguinte bate no limite
  da API (sem token, 60 pedidos por hora; com 3 por fonte, a 2ª conferência na mesma hora saía calada e deixava o aviso velho). Releases
  só com commit novo (2 pedidos por fonte) e o motivo da falha fica em `ultimoErro` no estado.

### Lote sites-premium
Fontes: `docs/pesquisas/referencias-visuais-2026-11.md`, `docs/pesquisas/referencias-efeitos-2026-11.md`. Casos em `scripts/testar-sites.js`, vistos falhando antes.
- **Agente `designer-sites`** (`fonte/agentes/design/`, 10 evals), dono de site e landing page; pacote `sites`. O `designer-paineis` fica com painel e tela de dados: descrições separadas, e "site", "site institucional" e "landing page" saíram do pacote `interface`, que passa a se chamar "Interface (app)". O roteador não mudou.
- **Biblioteca `conhecimento/design/sites-premium/`:** 25 receitas, uma por arquivo, método de montagem e 39 efeitos, com cabeçalho do índice e pedidos de teste. Repertório, não molde: nenhuma ordem é obrigatória.
- **Vidro em `apple/materiais.md`** (decisão do usuário): em landing page, permitido em cartão, com pouca transparência e sobre fundo calmo; em tela de produto ou de tarefa, a regra da Apple. Mais os acréscimos do estudo.
- **Prova em `docs/provas/0.8.0-sites/`:** página fictícia, feita seguindo o agente, e bancada dos efeitos no Edge sem interface; contraste medido nos pixels do fundo, mutantes para cada checagem. O que passou está em `sites-premium/efeitos/provas.md`; o resto fica [ESTIMATIVA].
- **Pendência:** Nivora e Code and Chill não foram estudados (rede da organização). Registro em `fontes/fontes.json`.
- **Correções da revisão do lote** (`docs/historico/revisao-0.8.0-sites.md`): roteamento por expressão de criação de site (A-1, só `pacotes.json`;
  html, css, react e frontend sem site vão ao engenheiro); teclado na prova, no método e no critério (A-2); bancada com tolerância
  de 3 níveis por canal (M-1); objeção e títulos nascidos do produto (M-2); vidro sem contradição (M-3); ponto preso à curva (M-4);
  20 mutantes na prova da página (M-5); 8 larguras (M-6); a maré até o fim da página (b-1); b-2 a b-7.
- **Correção de relato (b-11 da 2ª revisão):** a mensagem do commit 4e28d29 diz que os 2 mutantes que escapavam "agora são
  pegos". Um deles não foi pego: foi **trocado**. "Tábua de preços sem empilhar" em 768 px não é defeito (fica apertada, mas
  legível, como o revisor confirmou no PNG), e passou a rodar em 320 px, onde o cabeçalho da tábua se sobrepõe e é pego.
- **2ª revisão do lote** (`docs/historico/revisao-0.8.0-sites-r2.md`): junção com a `main` antes de mexer no roteador; desempate site ×
  interface (`pacotes.json` → `desempate`, regra genérica no `roteador.js`); 160 frases na bateria; teclado comparado com a
  lista real de controles; tábua das semanas no lugar do calendário; PROVADO só com 3 rodadas estáveis.
- **3ª revisão do lote** (`docs/historico/revisao-0.8.0-sites-r3.md`, decisões do usuário de 2026-11-02): verbo só pontua junto do alvo
  (`sites.pares`: verbo + artigo + "novo" + site, landing, homepage, página web ou lp = 2 pontos; os 16 verbos e "web" saíram
  das palavras firmes); o desempate site × interface olha primeiro a âncora (site × app) e depois a soma; empate = os dois,
  com caso; o quadro mostra a pior das 3 rodadas; a tábua das semanas marca a mais baixa por texto e forma.
- **Correção (b-14):** a entrada da 2ª rodada acima diz "html, css, react e frontend sem site vão ao engenheiro". Isso valeu
  só de fa570e5 a c7e7adb. Desde a A-3 da 2ª rodada, essas palavras voltaram ao pacote `interface` (designer de painéis), e o
  caso "corrija o css e o html do botão no react → só engenheiro" saiu da bateria por isso: a frase agora vai ao designer de
  painéis e ao engenheiro, e está na lista "o orquestrador decide". O eval de roteamento não acusa mais palavra repetida
  entre pacotes (eram 3).
- **4ª revisão do lote** (`docs/historico/revisao-0.8.0-sites-r4.md`, rv93): "tela de", "tela do" e "tela da" viram ambíguas
  (A-1; puxavam o designer de painéis em pedidos de tela do SAP); as frases da sonda entram na bateria; ganho barato ("novo
  site de", "site moderno", "site para o meu/a minha"; "onboarding do app" no `interface`); "página inicial" e "página de
  vendas" saem dos alvos e das âncoras (M-11, são nomes de página de relatório); âncora negada ("não é um app: crie o site")
  com caso (b-15); pares, âncora e desempate em `como-funciona` e `criar-pacote`, e os limites no README (b-16).
- **5ª revisão do lote** (rv96): as expressões do ganho barato viram ambíguas (A-2); as 6 formas de "página de vendas" também,
  e a biblioteca só entra por "página de vendas do curso/ebook" (M-11); o "era com <agente>" vale depois do desempate (M-12);
  o limite 1 diz quando vale (b-17); caso de "página inicial" de painel (b-18). Registro em `docs/historico/revisao-0.8.0-sites-r5.md`.

### Trava de segredo: 4ª rodada da revisão e arquivo binário
- **M-12:** o limite do README diz o pior caso: script que também publica não pergunta nada; fora da pasta da sessão nada é lido.
- **M-13:** caso que confere que nenhum git roda na pasta de fora (o registro do HEAD dela não é criado).
- **b-13:** com o envio no comando e sem ramo de rastreio, o "depois" diz que pode já ter sido publicado (troque a chave).
- **b-14:** exemplo do verificador que roda no Windows (node + .js) e nome que começa com "-" vai como argumento.
- **b-15:** `switch -c`, `npm test && git commit` e `commit -S` entram na lista de formas que perguntam.
- **Binário fora do teto de leitura** (`hooks/leitor-segredos.js`): imagem e PDF não contam no teto (as provas com PNG deixavam
  a árvore do plugin "grande demais"); só os primeiros 8 KB são lidos para saber se é binário.

### Provas de design e vitrine
- **pv92** (`docs/provas/0.8.0-design/`): app de tarefas antes e depois do visual premium (caso A) e vidro estilo Apple na
  landing e no produto (caso B), feitos pelas referências que o roteador acionou; contraste no pior ponto medido com o texto
  transparente; eval do efeito vidro no `designer-paineis`.
- **Diagnóstico** (`docs/provas/0.8.0-design/e2e/`): por que a prova ficou "normal" (a execução seguiu as instruções; as
  instruções paravam no piso) e a proposta de "impressiona" como padrão.
- **pv94** (`e2e/`, v2): caso A refeito (o dia como linha do tempo, inspetor, teclado, momento de concluir) e caso B com Liquid
  Glass só na navegação e nos controles, capa sangrando por trás da barra lateral, conferência com mutações.
- **Vitrine "Clara 35"** (`docs/provas/0.8.0-design/vitrine/`): produto fictício feito pelo `designer-sites` pelo padrão
  "impressiona" (Apple, Liquid Glass, 3D e revelação ao rolar numa peça só), com o acabamento da revisão final (b-5).

### Padrão "impressiona" e designer de apps (im99)
- **Régua `conhecimento/design/impressionar.md`** (decisão do usuário: impressionar é o alvo; correto é o piso): camada 1
  (8 itens que, se falham, não entregam) e camada 2 (8 itens que impressionam), teste de junção ("um efeito dominante, uma
  curva, um material, uma luz") e autocrítica. Nos 4 designers (critério de pronto e passo da junção) e no revisor (roda a
  régua antes da autocrítica; camada 1 falhou ou 2+ itens da camada 2 = VERMELHO).
- **Agente `designer-interface`** (32º): telas de app; o pacote "Interface (app)" passa a chamá-lo e o `designer-paineis`
  fica com BI e painéis. 32 referências passam a listá-lo.
- **Liquid Glass:** receita no `apple/materiais.md` (teste "parece Apple", vidro de landing sobre foto só com contraste medido
  pixel a pixel) e o modelo `modelos/liquid-glass/` (lente só no Chromium, aro de luz, tinta pela grade 8 × 8, sem somar
  `[data-lum]` aninhados), com `scripts/testar-liquid-glass.js`; efeito "H. Vitrine Apple" (`efeitos/vitrine-apple.md`).
- **Eval de roteamento:** os 3 erros reais de rota do usuário (visual → BI, testes → Software, BI numa pergunta sobre o
  plugin) e a tela de app → `interface`.
- **Fontes:** a correção do emilkowalski/skills (Motion 14.2 acelera x/y/scale) e as 4 fontes conferidas.

### Mundos visuais: a régua mede o nível, não o estilo (mv104)
Correção do usuário: "não é tudo que vai ser padrão Apple ou com vidro"; "o mínimo é o máximo bem feito".
- **Régua `impressionar.md` independente de estilo:** o mundo vem antes (marca e `PROJETO.md` › "Gosto visual" → briefing →
  2 ou 3 mundos propostos); a junção é "a combinação do mundo escolhido"; "parece Apple" só no mundo Apple ou com vidro;
  nível universal dos itens ABERTA da pesquisa de acabamento. Camada 1 (acessibilidade, contraste, teclado, estados) igual.
- **`conhecimento/design/mundos/`:** índice e 10 mundos no mesmo nível (Apple / Liquid Glass, editorial, suíço, quente e
  tátil, escuro técnico, lúdico, luxo sóbrio, brutalista, corporativo de confiança, retrô): quando usar e quando não,
  fontes livres conferidas (OFL), cor, material, curva própria (molas em `linear()` calculadas), forma, o que é "real",
  3 sinais de amador e referências públicas abertas.
- **Agentes:** os 4 designers escolhem o mundo no método e leem `mundos/`; vidro e "parece Apple" só no mundo Apple ou a
  pedido; o revisor julga o nível e a coerência com o mundo declarado. `vitrine-apple.md` vira receita do mundo Apple.
- **Roteamento:** pedido premium sem estilo puxa `mundos/INDICE.md`, não mais a HIG da Apple; o modelo de `PROJETO.md`
  ganha a seção "Gosto visual". Casos novos em `testar-impressionar.js` (vistos pegando 9 de 9 mutantes) e evals de
  regressão nos designers e no revisor.
- **Mostruário dos 10 mundos (mt106):** `docs/provas/0.8.0-design/mundos/`, a mesma tela fictícia desenhada em cada mundo,
  com as molas geradas por `modelos/mola-linear.js`, capturas a 2× em WebP (6,9 MB → 1,2 MB) e um verificador com mutações
  que têm de falhar (número, contraste, foco, gráfico, quebra, desenho e nitidez da fonte pixel).

### Nível HD (hd102, hd103, hd105)
Revisão do usuário: "tirar a cara de trabalho amador: movimentos e transições, acabamentos mais HD"; o padrão é o **nível**,
em qualquer mundo.
- **Provas refeitas:** vitrine "Clara 35" com a lente em WebGL (three.js, ambiente de estúdio, Neutral), mola única no WebGL e
  no CSS e tiras de quadros (hd102); casos A (agenda de papel editorial) e B (Apple / vidro, fotos renderizadas por shader
  próprio) com View Transitions, foco que segue o objeto e interrupção sem salto (hd103).
- **`conhecimento/design/nivel-hd.md`:** 10 regras só de itens ABERTA da pesquisa (`docs/pesquisas/acabamento-premium-2026-11.md`),
  "A validar" com os [HIPÓTESE] (inclusive a fórmula do amortecimento da nota da pesquisa, a conferir na WWDC23), método,
  verificação, telas de app e critério de pronto. A régua `impressionar.md` resume e cita.
- **Modelos:** `modelos/mola-linear.js` (`linear()` a partir de duração e bounce ou de rigidez e amortecimento; a prova e2e
  usa o modelo) e `modelos/tiras/` (tiras com relógio controlado e análise de curva: salto, parada seca, recuo, degrau).
- **Agentes:** os 4 designers provam com capturas a 2× e tiras e têm o nível HD no critério; o revisor abre as tiras (tira
  ausente ou curva reprovada = achado). 17 casos novos em `testar-impressionar.js`.
- **Proposta aplicada:** `vitrine/proposta-padrao-hd.md` saiu da prova (continua no histórico do git); os LEIA-MEs citam
  `nivel-hd.md`.
- **Provas em WebP:** 39 capturas de `docs/provas/0.8.0-design/` (e2e e vitrine) convertidas por `scripts/comprimir-provas.js`
  (74,7 MB → 5,7 MB) e 10 sem citação apagadas; citações trocadas para `.webp`. O repositório passou de 97,0 MB para 15,9 MB (já com o mostruário).

### Revisão final antes de publicar (`docs/historico/revisao-0.8.0-final.md`)
- **A-1:** versão 0.8.0 no `plugin.json` (sem subir o número, quem tem a 0.7.0 não recebe a nova).
- **A-2:** a atualização diária não abre mais janela de console: um `node` destacado, sem shell, roda o `claude` com
  `spawnSync` e `windowsHide` (com shell + detached, o Windows dá console visível a cada programa chamado). O `validar.js`
  acusa shell + detached; caso que mede a janela (antes visível, depois não).
- **M-1:** este CHANGELOG, num cabeçalho só, com data.
- **M-2:** nomes fictícios no lugar da empresa, dos clientes e do projeto do usuário em todo o repositório.
- **M-4:** `scripts/testar-impressionar.js`: a régua, a junção, o VERMELHO do revisor e a vitrine no índice, vistos pegando os
  11 mutantes que escapavam.
- **M-5:** a régua vai também ao `designer-interface`; as referências de painel (`modos/operar.md`, `apple/materiais.md`) vão
  ao `designer-paineis`; desempate BI × interface pelos termos do Power BI ("liquid glass no painel do power bi" → só BI).
- **M-6:** licença de fonte, ícone e imagem e texto alternativo no `designer-interface` e no `designer-sites`; "da referência
  estudada, só a ideia" nos 4 designers e na régua (b-7).
- **Baixos:** README com as 13 skills (b-1); `como-funciona` com o `designer-interface` (b-2); fontes da NN/g e sem códigos
  internos nos agentes (b-3); grade 8 × 8 no `materiais.md` (b-4); LEIA-MEs em dia (b-6).
- **Limpeza (M-3, pedido do usuário):** sai a 1ª tentativa da prova de design (2026-11-01), as propostas já aplicadas, a
  cópia antiga do Liquid Glass (as páginas usam `modelos/liquid-glass/`), 15 PNGs da v1 e 3 PNGs do site sem citação;
  revisões vão para `docs/historico/` e pesquisas e planos para `docs/pesquisas/`.
- **Capturas em WebP** (`scripts/comprimir-provas.js`, pelo Edge ou Chrome sem interface): as provas da 0.7.0 e do lote de sites
  passam de PNG a WebP, com o texto legível; os verificadores continuam gravando PNG, e o script converte antes do commit.

### Conferência antes do push (`docs/historico/revisao-0.8.0-conferencia.md`)
- **A-3:** a atualização diária volta a rodar para quem instalou o Claude Code pelo npm (`claude.cmd`): sem shell, o Windows só
  acha `claude.exe`; com `ENOENT`, o `atualizar.js` refaz pelo `cmd.exe /d /s /c` com texto fixo e `windowsHide`, sem
  `detached`, e grava o motivo no `atualizacao.log`. Caso com um `claude.cmd` falso: os 2 comandos rodam e a janela fica escondida.
- **M-7:** a saída da mutação da vitrine não traz mais a pasta do usuário; o `verificar.js` grava `<pasta>` no lugar.
- **M-8:** a descrição do `designer-sites` manda tela de app ao `designer-interface` (e painel ao `designer-paineis`).
- **Baixos:** este CHANGELOG com o mostruário e a data (b-8, b-10); LEIA-ME das provas de design em dia (b-9); README com a
  régua, os mundos e o nível HD (b-11); caso que pega "Apple é o padrão" na régua (b-12).

## 0.7.0 · 2026-10-28
- **Verificações (bloco 0, Claude Code 2.1.302, detalhes no topo de `docs/pesquisas/plano-0.7.md`):**
  - o plugin liga a barra pelo próprio `settings.json` (o plano supunha que não; a skill `instalar-barra` não foi
    necessária);
  - `claude plugin eval` existe;
  - os campos reais dos ganchos `Agent`, `SubagentStart` e `SubagentStop`. O `SubagentStop` chega 2 vezes por agente.
- **Registro de cada execução** (`hooks/execucoes.js`): ciclo de vida do agente em `.claude/base/.agentes.jsonl`
  (pedido → lançado → início → fim). Uma linha por execução em `~/.claude/agentes-ultimate/execucoes.jsonl`, com:
  - agente, tipo de tarefa (`pacotes/classes-tarefa.json`), minutos pelas pontas da transcrição (256 KB de cada lado);
  - faixa registrada, código do pedido e código anônimo do projeto;
  - nunca o pedido nem o caminho.
- **Código do pedido `[cod:xxxx]`** na descrição do agente: liga progresso, faixa, registro e placar, e separa dois
  agentes do mesmo tipo trabalhando ao mesmo tempo.
- **Estimativa** (`scripts/estimar.js`):
  - `faixa` usa a classe de referência em cascata (agente+classe → agente → classe → todos, até n ≥ 3) e dá a
    mediana e o p75 dos minutos reais;
  - com `--estimado`, corrige pelo fator real ÷ estimado; sem histórico, estimado × 1 a × 2;
  - `--registrar` grava a mesma faixa;
  - `registrar` é o único jeito de gravar a faixa (UTF-8 garantido);
  - `importar` traz as execuções antigas das transcrições do projeto.
  - A skill `ultimate` manda calcular, registrar e dizer a faixa com a base.
- **Progresso:** o protocolo comum ganha o passo 10: gravar `.claude/base/.progresso/<agente>-<código>.json`
  (feito, total, etapa) ao fim de cada etapa. `validar.js` exige o passo e a ferramenta `Write` em todo agente.
- **Barra por agente** no painel do Claude Code (`hooks/barra.js`): barra, %, etapa, minutos e "fim 14h10–14h50"
  ou "passou da previsão (+n min)". Liga pelo `settings.json` do plugin, por um lançador fixo
  (`~/.claude/agentes-ultimate/barra.js`) que o início de sessão regrava, porque o comando da barra não recebe
  `CLAUDE_PLUGIN_ROOT`.
- **Placar** (`scripts/placar.js`, skills `placar` e `registrar-defeito`):
  - o revisor termina o relatório com a linha fixa `Placar: autor= cod= veredito= B= A= M= b=`, que o gancho lê da
    última mensagem ou do fim da transcrição;
  - por agente: de primeira, defeitos por gravidade, escaparam ao usuário, retrabalho e acerto da faixa, mais a taxa
    de captura do revisor;
  - revisor sem a linha vira aviso em `estado.json`; novo caso 6 no eval do revisor.
- **Mapa ao vivo · "Agentes agora":**
  - painel lateral com cada agente trabalhando: cor, barra de %, etapa em até 4 palavras, "termina por volta de
    17h40" (pelo ritmo do progresso ou pela faixa), "passou da previsão" ou "terminou às";
  - aviso e linha no "Ao vivo" quando cada agente termina;
  - anel de progresso no marcador do agente; nome do agente sem o prefixo do plugin;
  - nova rota `/agentes`.
- Testes dos ganchos: 89 casos (37 novos, cada um visto falhando antes da mudança). Os commits dos blocos 1 a 3
  dizem 65, 70 e 78 casos; os números certos são 63, 68 e 76.

### Correções da revisão independente (`docs/historico/revisao-0.7.0.md`), antes de publicar
A versão continua 0.7.0 (não tinha sido publicada). Um commit por item.
- **A-1 · fim do agente lento com o histórico:**
  - antes, o `SubagentStop` refazia o placar inteiro, com custo quadrático (2,4 s com 10 mil execuções, 122 s com
    60 mil);
  - agora o gancho só acrescenta a linha e atualiza, pelo trecho novo, um índice por chave
    (`~/.claude/agentes-ultimate/.indice-*.json`: primeira revisão por trabalho; minutos e fator por chave, os 500
    mais recentes);
  - o placar completo é refeito só pela skill `placar` e pelo registro de defeito; o retrabalho é calculado numa
    passada;
  - barra, mapa e `estimar.js faixa` usam o mesmo resumo;
  - medido com 60 mil execuções e 20 mil revisões: o fim do agente custa até 0,3 s além de abrir o Node (281 ms, com
    Node vazio a 163 ms; 187 ms numa medida com a máquina livre), e a barra também;
  - o placar dá o mesmo resultado da regra antiga.
- **M-1 · agente parado:** agente parado (`TaskStop`) ou sessão fechada não fica mais "trabalhando":
  - passou do fim da faixa + 30 min sem progresso (sem faixa, início + 3 h), vira "sem notícia" (cinza) e sai do
    painel 2 h depois;
  - o início de sessão tira do painel os agentes sem sinal de sessões anteriores (se ainda terminarem, o registro
    vale).
- **M-2 · troca de código:** dois agentes do mesmo tipo lançados juntos não trocam mais de código. A ligação vem do
  par certo, não da ordem de chegada:
  - o `.meta.json` que o Claude Code grava ao lado da transcrição do agente;
  - o `PostToolUse` do `Agent` (com `agentId` e a descrição);
  - o `tool_use_id`.

  O pedido mais antigo do mesmo tipo vira só palpite provisório. Provado com 20 rodadas, inícios a 5 ms.
- **M-3 · regra do código:** o código é do **trabalho**:
  - correção do mesmo trabalho reusa o código do autor (é o retrabalho);
  - o revisor recebe `[revisa:xxxx]`, não `[cod:]`, e não herda faixa nem progresso;
  - o código só é lido da descrição;
  - a faixa vale só para o mesmo agente, e o `estimar.js` recusa o código de outro agente.
- **M-4 · % estimado:**
  - sem progresso gravado, o % aparece como estimado: barra tracejada e "~21% (estimado)" no painel, "▒" e "~21%"
    na barra;
  - o término pelo ritmo das etapas fica dentro da faixa.
- **M-5:** casos para os mutantes B2 (cascata em par), C1 (valor do retrabalho) e C2 ("de primeira" por trabalho).
  Mutação numa cópia: os 3 são pegos.
- **M-6 · achado contado duas vezes:** a linha fixa do revisor ganha `ids=A-1,M-2,…`, e o achado ainda aberto mantém
  o id. O placar conta cada achado uma vez por trabalho (sem ids: o maior número de cada gravidade entre as revisões).
- **b-5 · privacidade:** `ultimo-pedido.json` e os exemplos do "era com" guardam só os termos do pedido (sem
  valores, números, caminhos nem e-mails), nunca o texto; os exemplos antigos são convertidos.
- **Baixos:**
  - b-1: `AGENTES_ULTIMATE_SEM_PASTA=1` desliga o registro;
  - b-2: texto da faixa sem o "sem histórico" errado;
  - b-3: lançador também no `$HOME` quando ele difere da pasta do usuário;
  - b-4: trava contra o `SubagentStop` repetido em paralelo;
  - b-6: código da linha Placar limitado a 16 caracteres;
  - b-7: prova dos casos "falhando antes" em `docs/provas/0.7.0-casos-antes.md` (69 de 73 casos novos falham na
    0.6.0; os 4 que passam são negativos).
- **Prova visual** (`docs/provas/0.7.0-painel/`, Edge sem interface, 0 erro de JavaScript): achou e corrigiu duas
  coisas.
  - O card "sem notícia" mostrava a barra estimada perto de 99% (parecia "quase pronto") e a etapa "trabalhando".
    Agora mostra só o progresso informado e "nenhuma etapa informada" ou "última etapa: …".
  - Ao trocar o tema com a página aberta, o painel ficava com as cores do tema anterior. Agora se redesenha.
- Fica para depois: sal no código anônimo do projeto (b-6; tudo é local hoje) e retrabalho pelas correções "era com"
  (b-7; o registro não guarda qual agente estava errado).
- Testes dos ganchos: 125 casos, todos passando.

### Correções da 2ª rodada da revisão (pode publicar = sim; antes do push)
- **M-7 · faixa da construção herdada pela correção:** a correção que reusa o código herdava a faixa da construção
  ("passou da previsão · +398 min" já no início, fator 0,17 no histórico). Agora a faixa com código só vale se é do
  mesmo agente e foi registrada perto do início desta execução (de 15 min antes até 3 h depois). Sem faixa própria,
  a previsão vem da classe de referência, e a execução fica fora do fator (fonte "sem"). A skill `ultimate` manda
  registrar faixa nova na correção.
- **b-8:** abrir outra sessão no mesmo projeto não tira mais do painel um agente vivo dentro da faixa: usa o mesmo
  prazo do painel.
- **b-9:** texto do caso e do comentário. Na 2.1.302 o `.meta.json` do agente só existe no fim; no início, vale o
  palpite até o `PostToolUse` ou o `SubagentStop`.
- **b-10:** casos que pegam os mutantes M4 (teto do término pela faixa, com progresso acima de 15%) e M2b (trava do
  fim testada sem depender de corrida).
- **b-11:** os termos guardados descartam palavras com inicial maiúscula fora do começo da frase (prováveis nomes de
  pessoa, empresa ou cliente).
- **b-12:** sai o campo `primeira` do registro das revisões. Ele ficava nulo com histórico grande e era uma 2ª fonte
  para a regra que o placar calcula.
- **Modelo e esforço por tarefa:** o roteador lê `"modelo_por_tarefa"` no `config.json` do usuário e no do projeto.
  O projeto vence, inclusive com `false`. Ligada, a política põe no contexto a linha que manda passar `model` e
  `effort` pela tabela da skill `ultimate` §1b. README com a seção Configuração.
- Testes dos ganchos: 136 casos, todos passando.

### Correções da 3ª rodada da revisão (pode publicar = sim; antes do push)
- **M-8 · hora perto da meia-noite:** uma hora "HH:MM" perto da meia-noite caía no dia errado (às 23h47, "00:10"
  virava 0h10 de hoje, no passado).
  - Agora a hora vai para o dia que fica a até 12 h de agora, e o `--ate` menor que o `--de` passa a meia-noite.
  - `AGENTES_ULTIMATE_AGORA` fixa o relógio nos testes (23h50 e 0h10).
  - A bateria não depende mais da hora em que roda: rodada às 23h55, todos passam.
- **b-13:** a faixa que terminou antes do início da execução não vale mais, mesmo registrada há menos de 15 min.
  - Um caso antigo usava a hora fixa "14:10" e, à noite, caía nessa regra. Agora usa horas relativas a agora.
  - O commit do b-13 (`778a7ca`) saiu com essas 3 falhas; elas foram corrigidas no seguinte (`358872c`).
- **b-15:** `modelo_por_tarefa` aceita `"true"`/`"false"` em texto.
- Testes dos ganchos: 141 casos, todos passando.

## 0.6.0 · 2026-10-28
- **Mapa sem F5:** o servidor avisa a página quando o último pedido muda (`tipo:"busca"`: destaques, caixa "Último
  pedido" e arquivo citado que ainda não estava no desenho) e quando o grafo refeito muda (`tipo:"grafo"`: a página
  busca `/dados` e junta sem embaralhar; quem já está fica onde está, quem chega entra perto dos vizinhos). O grafo é
  refeito também 8 s depois de uma edição ou arquivo novo. `mapa-visual.js` exporta `dados(cwd)`.
- **Ligações feitas sozinhas:** quando um agente lê A e depois edita ou cria B, nasce a ligação de uso A → B com um
  cometa, que fica como trilha durante a sessão; arquivo novo surge com uma onda perto do que o agente lia, ligado a
  ele (provisório, até o grafo refeito trazer as ligações de "cita").
- **Marcador por agente** com nome e cor, que desliza até o arquivo tocado; partículas no caminho ativo; botão
  "Seguir" (a câmera acompanha; desliga ao arrastar); contador da sessão (lidos, editados, criados, agentes ativos).
- **Acabamento:** entrada em cascata, grafo "respirando" em repouso, ligações em curva com peso pela relevância,
  pastas como regiões com halo e nome, cartões em vidro fosco ao passar o mouse e ao clicar, zoom e arraste com
  inércia, botão "Enquadrar", rótulos sem sobreposição, claro e escuro automáticos, respeita "reduzir movimento".
- **Tudo automático:** gancho `Stop` anota o fim do trabalho e o mapa avisa "Trabalho concluído · X lidos, Y
  editados, Z criados", com os marcadores pousando e a trilha em destaque. Abrir sozinho também pela configuração do
  usuário (`~/.claude/agentes-ultimate/config.json` → `"mapa": { "abrir_sozinho": true }`; a do projeto prevalece);
  no início da sessão não abre outra janela se já houver aba conectada. Servidor de versão antiga é trocado sozinho.
- Testes dos ganchos: 52 casos.

## 0.5.1 · 2026-10-27
- **Delegar é o padrão:** pedido com trabalho de especialista vai para os agentes; o orquestrador coordena, junta,
  cobra prova e chama o revisor. Antes, a instrução "se for simples, responda direto" fazia o Claude trabalhar sozinho.
  Projeto pode trocar com `"delegar": "quando-precisar"` no `config.json`.
- **Nome certo do agente:** o contexto passa o `subagent_type` completo (`agentes-ultimate:<nome>`); os agentes do
  projeto (equivalências) vão sem prefixo.
- **Vocabulário não achou a área? O Claude decide:** recebe o catálogo inteiro (área → agentes) e escolhe pelo assunto,
  em vez de cair no núcleo. O catálogo também vai quando há pacote, para acrescentar outra área se faltar.
- Plural em cada palavra das expressões ("unidades de negócios" acha "unidade de negócio"); vocabulário de pessoal e
  folha (headcount, folha, verba, grade, quadro de pessoal) e de planilha (Excel, xlsx).
- Mapa ignora o arquivo temporário do Office (`~$…`).
- Testes dos ganchos: 45 casos.

## 0.5.0 · 2026-10-27
- **Mapa ao vivo:** gancho `PostToolUse` (`hooks/atividade.js`) anota cada arquivo lido, editado, criado ou
  procurado, e por qual agente (só o caminho, em `.claude/base/.atividade.jsonl`, fora do git). Servidor local
  (`hooks/mapa-servidor.js`, 127.0.0.1, para sozinho após 2 h sem uso) transmite na hora: o arquivo acende na cor do
  agente, edição fica vermelha, arquivo novo vira ponto novo, e a lista "Ao vivo" mostra quem fez o quê.
- Abrir: skill `ver-mapa` ("mostre o mapa"), ou sozinho a cada sessão com `"mapa": { "abrir_sozinho": true }` no
  `.claude/base/config.json` do projeto (desligado por padrão).
- Testes dos ganchos: 41 casos (atividade, servidor, transmissão, abertura automática).

## 0.4.1 · 2026-10-27
- **Mapa visual** (`hooks/mapa-visual.js`, skill `ver-mapa`): página HTML sem internet com o grafo do projeto
  (arquivos, quem cita quem, anotações da memória) e o caminho que o último pedido usou em destaque; clique, zoom,
  busca. O roteador guarda o último pedido em `.claude/base/.ultima-busca.json`.
- `.claude/base/.gitignore` de versões antigas ganha as linhas dos arquivos gerados que faltarem.
- Testes dos ganchos: 36 casos.

## 0.4.0 · 2026-10-27
- **16 agentes novos para as áreas da empresa:** RH (`analista-rh`, `recrutador`), Jurídico (`advogado-contratos`,
  `especialista-lgpd`), Compliance (`analista-compliance`), Contábil e tributário (`contador`,
  `especialista-tributario`), Tesouraria (`analista-tesouraria`), Comercial (`executivo-vendas`), Marketing
  (`estrategista-marketing`), Clientes (`especialista-cs`), Operações (`analista-operacoes`, `comprador`), Estratégia
  (`estrategista`), Comunicação (`comunicador-corporativo`) e ESG (`especialista-esg`). 17 pacotes no total.
- **Padrão de excelência** (`docs/padrao-agente.md`), cobrado pelo validador: 3 a 5 referências com fonte aberta, das
  quais **pelo menos 3 empresas diferentes** reconhecidas como as melhores daquela função (`[empresa]`); normas e
  autores só completam; leis ficam no método. 3 a 20 evals por agente, com regressão e gatilho negativo.
- Os 14 agentes anteriores refeitos nesse padrão: referências trocadas por empresas, práticas delas viraram passos do
  método, evals novos em `evals/`.
- **Config por projeto** (`.claude/base/config.json`): troca os agentes do plugin pelos do projeto, lê memórias que o
  projeto já tinha e desliga pacotes.
- Roteador ignora relatórios de agentes e avisos do sistema que chegam como mensagem.
- Testes dos ganchos: 33 casos.

## 0.3.1 · 2026-10-27
- **Correção de privacidade:** em repositório git, o grafo e o mapa automático só incluem o que o git não ignora
  (`git ls-files -co --exclude-standard`). Antes, pastas de dados fora do git (ex.: saídas com valores) entravam no
  `MAPA-AUTO.md` local. Teste novo.

## 0.3.0 · 2026-10-27
- **Atualização automática** (`hooks/atualizar.js`, SessionStart): no máximo 1 vez por dia, em segundo plano, roda
  `claude plugin marketplace update agentes-ultimate` e `claude plugin update agentes-ultimate@agentes-ultimate`; na
  sessão seguinte avisa a versão nova. Desliga com `AGENTES_ULTIMATE_SEM_AUTOATUALIZAR=1`; não roda em cópia local
  (`--plugin-dir`). Registro em `~/.claude/agentes-ultimate/atualizacao.log`.
- Testes dos ganchos: 25 casos (4 novos da atualização, com um `claude` falso).

## 0.2.0 · 2026-10-27
- **Grafo do projeto** (`hooks/grafo.js`): mapa automático (`.claude/base/MAPA-AUTO.md`) com o que é cada arquivo e
  quem cita quem; registros da memória ligados aos arquivos; busca do "já feito" com sinônimos
  (`pacotes/sinonimos.json`) e 1 salto pelas ligações. Sem IA, local, com limite de tempo.
- Protocolo comum: situar-se pelo mapa automático e pelos arquivos ligados; citar sempre o caminho dos arquivos na
  memória (é o que liga a memória ao mapa).
- Roteador: plural simples nas palavras dos pacotes; arquivo da pasta só reforça (sozinho não puxa pacote); pedido com
  assunto abaixo do mínimo vai para o núcleo em vez de ser tratado como trivial.
- `.claude/base/.gitignore` criado sozinho (o grafo e o mapa automático ficam fora do git).
- Testes dos ganchos: 21 casos.

## 0.1.0 · 2026-10-27
- Primeira versão: 14 agentes em 6 pacotes (núcleo, BI, Finanças, Produto, Software, Documentos), protocolo comum
  gerado, skills `ultimate`, `rodada`, `fechar-etapa`, `criar-agente`, `rascunho` e `metodo-powerbi`.
- Escolha automática por pedido e pasta, com aprendizado por `era com <agente>`.
- "Já feito sobre isto": diário, lições e mapa relacionados entram no contexto antes de começar.
- Memória do projeto criada na primeira vez (`.claude/base/`).
- Travas: confirmação para publicar; bloqueio de commit com arquivo sensível e de heredoc com barra invertida.
- Validador, gerador e testes dos ganchos (15 casos).
