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
| emilkowalski/skills | f1090bec277140d02ed202440185ad9d02ac1490 | MIT, © 2026 Emil Kowalski | `terceiros/emilkowalski-skills/` | Cópia adaptada |
| jakubkrehel/skills | 592aedc44d7d5b3e29740984252902f3e5402a1c | MIT, © 2026 Jakub Krehel | `terceiros/jakubkrehel-skills/` | Cópia adaptada |
| addyosmani/agent-skills | 301b02b12bff98e4688e6984af6556802322bbde | MIT, © 2025 Addy Osmani | `terceiros/addyosmani-agent-skills/` | Cópia adaptada |
| upstash/context7 | 681554c5d3a688c67879d02d4f01d79ffd15df13 | MIT, © 2021 Upstash, Inc. (o serviço tem termos próprios) | `terceiros/upstash-context7/` | Cópia adaptada (só texto de método) |
| serafimcloud/21st | b96d84dcf748d5e56f2f72f2bab9a4f7f33574cf | MIT, © 2024 21st.dev | `terceiros/serafimcloud-21st/` | Cópia adaptada (diretrizes de componente) |
| usestrix/strix | 01119158f8f50027591cbae73f37cf0a2fea644d | Apache-2.0, © 2025 OmniSecure Inc. | `terceiros/usestrix-strix/` | Cópia adaptada, alteração marcada em cada arquivo (Apache §4b). Exceções: os arquivos que citam `@6b7ae2e` têm o texto igual ao do commit usado, menos o `nosql-injection-1` e `-2`, que ficam no texto de `6b7ae2e` de propósito (as 2 linhas da `query_language_injection` ficaram de fora; ver `excecoes` em `fontes/fontes.json`) |
| cloudflare/security-audit-skill | c1c8a8c1471069fb0e188eeaff69b8e8db6564a8 | MIT, © 2025-2026 Cloudflare, Inc. | `terceiros/cloudflare-security-audit-skill/` | Cópia adaptada (guias em `conhecimento/seguranca/`, validadores em `ferramentas/auditoria/`), alteração marcada em cada arquivo |
| DietrichGebert/ponytail | 96608e078b2d5ea607c5c3b8b5a54d1c1fba6846 | MIT, © 2026 DietrichGebert | `terceiros/dietrichgebert-ponytail/` | Cópia adaptada só das regras, revisões e método de benchmark; **sem ganchos**, sem modo persistente, sem registro local nem webhook |
| affaan-m/ECC | b38be6a7f6350964d59328b52f0624e1d1d552d1 | MIT, © 2026 Affaan Mustafa | `terceiros/affaan-m-ECC/` | Cópia adaptada, só do original (nunca da cópia WorldFlowAI/everything-claude-code, que não tem licença) |
| pbakaus/impeccable | e89e3ada3e875a89ac2c5d33d11e65ebef6fe285 | Apache-2.0, © 2025 Paul Bakaus | `terceiros/pbakaus-impeccable/` (com `NOTICE.md`) | Cópia adaptada, alteração marcada em cada arquivo (Apache §4b e §4d) |
| ehmo/platform-design-skills | dc2be825d8b439caea78e9eaa8fb3ac23b0ff3e9 | MIT, © 2026 ehmo | `terceiros/ehmo-platform-design-skills/` | Indireto: o impeccable destilou dele `ios.md` e `android.md` (ver o NOTICE do impeccable); a nossa tradução mantém os dois avisos |
| dickwu/apple-design-skill | ff4ebddf0488598723a82bfdce1afb04de0b1c44 | sem licença | — | **Nada copiado.** Só a lista do que cobrir; o texto é nosso, a partir da HIG pública da Apple (https://developer.apple.com/design/human-interface-guidelines), com a fonte em cada regra. `hooks/vigia-fontes.js` avisa quando este repositório muda (como todas as fontes de `fontes/fontes.json`) |
| Superfuture design review (Figma Community) | — | página fechada (403) | — | Só a ideia (semáforo por impacto), escrita por nós |

## Referências estudadas (nada copiado)

Em `conhecimento/design/sites-premium/` o texto é nosso. Os sites finmate.com.br, usecalen.com.br e dinzo.com.br foram só
estudados em 2026-11-01, sem licença de reprodução: extraímos padrão e proporção, nunca texto, imagem, código ou identidade.
Nivora e Code and Chill não foram abertos (rede da organização). Registro em `fontes/fontes.json`, `referencias_estudadas`.
