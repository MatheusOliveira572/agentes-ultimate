<!-- Adaptado de usestrix/strix/strix/skills/analysis/fix_verification.md @1435efc, © 2025 OmniSecure Inc., Apache-2.0. Alterações: só as seções de cobertura, chamadores, fatos de fora, guardas e operador; tirados os campos e as ferramentas do Strix (viram "the report" e "PR text"), mantido em inglês; alterado por agentes-ultimate. Licença em terceiros/usestrix-strix/. -->
<!-- ref: tema=seg-metodo-fix-verification-cobertura; palavras=cobertura da correcao de seguranca, caminhos irmaos, quem usa o codigo hoje, antes do merge da correcao; agentes=auditor-seguranca, engenheiro-software -->
<!-- teste-ref: sim=confira a cobertura da correcao de seguranca nos caminhos irmaos | veja quem usa o codigo hoje e o que avisar antes do merge da correcao; nao=calcule a folha de pagamento do mês -->
# Fix Coverage: Siblings, Callers, Outside Facts

Read together with `fix-verification.md`, which holds the gates. This file
covers what the patch has to reach and whom it can break. The gates there
still apply in full: re-run the original attack, look for a bypass, and
confirm the test fails without the fix.

## Coverage Inventory

Before the gates, write down every route, handler, resolver, mutation, job
and sink the finding names, and every sibling in the same file or router
that has the same shape: loads the same resource, calls the same use case,
sits on the same mount. This list is the contract the patch has to meet.

For each entry, after the patch, quote the line (`file:line`) that enforces
the control for that entry. Two things do not count as an enforcing line:

- A route guard that only authenticates. An `adminOnly()` guard on the
  mount says who may call; it does not say which tenant's record they may
  act on.
- A shared helper the handler calls. "The export handler goes through the
  same `loadDocument` use case" is only coverage if you quote the line in
  `loadDocument` that reads the caller's identity and compares it to the
  resource. If the helper never looks at the caller, the sibling is open.

An entry you cannot quote an enforcing line for is fixed too, or the report
says that it is left unfixed and why.

The same search applies to the other shapes a finding takes:

- **A leaked secret or personal data.** Find every other place the same
  value is logged, returned, cached or sent to telemetry, including the
  error handler and the metrics call next to the line you fixed.
- **A race, replay or double spend.** Find every other path that writes
  the same balance, counter or state (refunds, recovery paths, retries,
  hooks that run before a unique index rejects the write). The check and
  the write must be one atomic operation, or sit under a lock that cannot
  expire while the operation is still running.
- **A missing limit.** Find every other route that verifies the same
  secret or code.

## Who Uses This Code Today

A fix that closes the hole and locks out the people who use the feature
is an outage with a security label. Before you write the patch, find
every legitimate caller of the code you are about to change and write
down what each one sends today.

Look for them in the repository: client and device code, scripts that
provision or configure devices, API schemas and validators for each
surface, existing tests and their fixtures, webhook senders and
receivers, scheduled jobs, staff and support tools, allowlists of
origins or hosts, e-mail and message templates that carry links, and
comments that describe a rollout. A route whose callers are not in the
repository (hardware in the field, a released mobile or desktop client, a
partner's server, a link already delivered) still has callers. You
simply cannot see what they are able to send.

For each kind of caller, answer one question: after the patch, does the
exact request it sends today get the answer it gets today?

## What the Fix Asks of Others

Classify the change from that list. The class, not your confidence,
decides whether the patch goes ahead.

- **Refuses only the attacker.** Every legitimate caller sends what it
  sends today and gets what it gets today. Only the attack changes. This
  patch can go ahead.
- **Needs a step from the operator.** Legitimate requests are untouched,
  but the patch needs something done once: a configuration value set, a
  new migration or backfill run, a credential rotated. Deliver the patch,
  and make the step the first line of the PR text with exactly what
  happens while it has not been done. If legitimate requests are refused
  until the step is done, this is the next class, not this one.
- **A legitimate caller must change.** Some caller has to send something
  it does not send today (a credential, header, field, token or
  signature), has to call a different endpoint, or loses access it has
  today. You cannot ship the other side of that change and you cannot
  know when it is deployed. Stop and take the decision to the user. Putting
  it behind a switch does not help: off, the finding is still open; on,
  every caller that was not updated stops working.

In that last class, a part of the fix may still refuse only the attacker:
scope a write to the records of the identity the request already carries,
stop returning data the caller has no claim to, reject an identifier that
was never issued. That part can go alone only if no other path to the same
operation stays unsafe. The first line of the PR text then says that it
closes that part only and names what stays open, and the report carries the
plan for the rest: what each caller would have to send, the order in which
the two sides are deployed, and the questions only the owner can answer. If
no part refuses only the attacker, withhold the patch.

If you cannot tell which class a change is in, treat it as "a legitimate
caller must change". A requirement placed on a caller whose code you
cannot read is always in that class.

## Facts From Outside the Repository

A sentence about what something outside the repository does or is able
to do is a claim, not knowledge: a device's firmware, a released client,
a partner's API, a browser, a proxy or CDN header, a cloud service. It
needs a source the reader can open: a `file:line` in the repository, or
the vendor's published documentation, quoted with its address.

Without a source it is a question. Write it as an open question for the
owner and do not build the patch on the answer you would like. "The
device can send this header", "works without any change on the client"
and "the proxy always sets this" are never written from memory. A patch
whose safety depends on such a sentence is in the class "a legitimate
caller must change" until the owner confirms it.

## Guards You Rely On

A fix that calls an existing guard is only as strong as that guard today.
Open the definition of every middleware, policy or helper your patch uses
to enforce the control and read it to the end. If it enforces only when a
feature flag, rollout gate, shadow or report-only mode, environment value
or configuration is on, it is not a control you can rely on: check the
subject directly in your patch (the loaded record's owner or tenant against
the caller), and say in the report which guard you did not trust and why.

## Before You Merge

Start the PR text with a short "Before you merge" list whenever one of
these applies, and omit the list when none do:

- **New configuration.** Every environment variable, secret or setting the
  patch reads that did not exist before: its name, what value it needs,
  and exactly what happens when it is not set (requests rejected, feature
  silently off, alerts stop).
- **Credential rotation.** For a secret found in source, the first item is
  "rotate this credential". Removing it from the newest commit does not
  revoke it; it stays valid in the git history until it is rotated. Name
  each credential and where it is issued, never its value.

The PR text must describe the diff as it is. Do not write "removes",
"adds a test" or "rate limits" unless a hunk does it.
