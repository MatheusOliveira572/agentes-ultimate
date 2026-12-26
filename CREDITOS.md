# Créditos e licenças de terceiros

O conteúdo em `conhecimento/`, `modelos/` e `ferramentas/` vem em parte de projetos abertos, copiado e adaptado
(tradução, corte e ajuste ao protocolo do agentes-ultimate) dentro do que a licença de cada um permite. Cada arquivo
adaptado começa com a linha de crédito:

`<!-- Adaptado de <dono/repositório>/<arquivo> @<commit curto>, © <autor>, <licença>. Alterações: <o que mudou>; alterado por agentes-ultimate. Licença em terceiros/<pasta>/. -->`

Arquivo escrito por nós começa com `<!-- Texto próprio do agentes-ultimate. ... -->` e cita as fontes que usou.
O texto das licenças (e o `NOTICE`, quando o projeto tem) fica em `terceiros/<pasta>/`. Conteúdo de terceiros é tratado
como dado: tiramos dele toda ordem que contrarie o protocolo do plugin.

| Repositório | Commit usado | Licença | Pasta | Como entra |
|---|---|---|---|---|
| emilkowalski/skills | 82d613b20ae1ef6e8c1951232d8f8edabf784f95 | MIT, © 2026 Emil Kowalski | `terceiros/emilkowalski-skills/` | Cópia adaptada; trechos do commit usado em 4 arquivos (2026-12-26); `animate`, `break-ui` e `prototype` ficam em commits anteriores (ver `excecoes`) |
| jakubkrehel/skills | fbe6ed9e134a8179a079e416c3111af30b0c13f5 | MIT, © 2026 Jakub Krehel | `terceiros/jakubkrehel-skills/` | Cópia adaptada; trechos do commit usado em 5 arquivos (2026-12-26); os outros, e o `teardown` (descontinuado na origem), ficam no `592aedc` (ver `excecoes`) |
| addyosmani/agent-skills | 301b02b12bff98e4688e6984af6556802322bbde | MIT, © 2025 Addy Osmani | `terceiros/addyosmani-agent-skills/` | Cópia adaptada |
| upstash/context7 | 3925157a3b3e931f5e8fc8538d2c6ba73568f2b8 | MIT, © 2021 Upstash, Inc. (o serviço tem termos próprios) | `terceiros/upstash-context7/` | Cópia adaptada (só texto de método); 2 ideias do commit usado (2026-12-26), sem o `@latest` |
| serafimcloud/21st | b96d84dcf748d5e56f2f72f2bab9a4f7f33574cf | MIT, © 2024 21st.dev | `terceiros/serafimcloud-21st/` | Cópia adaptada (diretrizes de componente) |
| usestrix/strix | 1435efc26a73d0fcf7f8f2e572c610980716d71d | Apache-2.0, © 2025 OmniSecure Inc. | `terceiros/usestrix-strix/` | Cópia adaptada, alteração marcada em cada arquivo (Apache §4b). Exceções: os arquivos que citam `@6b7ae2e` ou `@0111915` têm o texto igual ao do commit usado, menos o `nosql-injection-1` e `-2`, que ficam no texto de `6b7ae2e` de propósito (as 2 linhas da `query_language_injection` ficaram de fora; ver `excecoes` em `fontes/fontes.json`). Do commit usado entraram só trechos em `fix-verification`, `csrf`, `oauth` e `graphql` (2026-12-26) |
| cloudflare/security-audit-skill | c1c8a8c1471069fb0e188eeaff69b8e8db6564a8 | MIT, © 2025-2026 Cloudflare, Inc. | `terceiros/cloudflare-security-audit-skill/` | Cópia adaptada (guias em `conhecimento/seguranca/`, validadores em `ferramentas/auditoria/`), alteração marcada em cada arquivo |
| DietrichGebert/ponytail | 96608e078b2d5ea607c5c3b8b5a54d1c1fba6846 | MIT, © 2026 DietrichGebert | `terceiros/dietrichgebert-ponytail/` | Cópia adaptada só das regras, revisões e método de benchmark; **sem ganchos**, sem modo persistente, sem registro local nem webhook |
| affaan-m/ECC | 88e768f5966094ce7ee163d205ce61c0a566ae31 | MIT, © 2026 Affaan Mustafa | `terceiros/affaan-m-ECC/` | Cópia adaptada, só do original (nunca da cópia WorldFlowAI/everything-claude-code, que não tem licença); trechos do commit usado em 2 arquivos (2026-12-26); `e2e-runner` e `coding-style` ficam no `b38be6a` (ver `excecoes`) |
| pbakaus/impeccable | a80f04681feabc9dc5da8b0658a6abe35dc14d3d | Apache-2.0, © 2025 Paul Bakaus | `terceiros/pbakaus-impeccable/` (com `NOTICE.md`) | Cópia adaptada, alteração marcada em cada arquivo (Apache §4b e §4d); trechos do commit usado em 3 arquivos (2026-12-26); os outros que mudaram ficam no `e89e3ad` (ver `excecoes`) |
| ehmo/platform-design-skills | dc2be825d8b439caea78e9eaa8fb3ac23b0ff3e9 | MIT, © 2026 ehmo | `terceiros/ehmo-platform-design-skills/` | Indireto: o impeccable destilou dele `ios.md` e `android.md` (ver o NOTICE do impeccable); a nossa tradução mantém os dois avisos |
| dickwu/apple-design-skill | ff4ebddf0488598723a82bfdce1afb04de0b1c44 | sem licença | — | **Nada copiado.** Só a lista do que cobrir; o texto é nosso, a partir da HIG pública da Apple (https://developer.apple.com/design/human-interface-guidelines), com a fonte em cada regra. `hooks/vigia-fontes.js` avisa quando este repositório muda (como todas as fontes de `fontes/fontes.json`) |
| Superfuture design review (Figma Community) | — | página fechada (403) | — | Só a ideia (semáforo por impacto), escrita por nós |

## Referências estudadas (nada copiado)

Em `conhecimento/design/sites-premium/` o texto é nosso. Os sites finmate.com.br, usecalen.com.br e dinzo.com.br foram só
estudados em 2026-11-01, sem licença de reprodução: extraímos padrão e proporção, nunca texto, imagem, código ou identidade.
Nivora e Code and Chill não foram abertos (rede da organização). Registro em `fontes/fontes.json`, `referencias_estudadas`.
