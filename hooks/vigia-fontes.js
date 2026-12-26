#!/usr/bin/env node
// Vigia das fontes (SessionStart). Confere, no máximo 1 vez por semana e em segundo plano, se as fontes de terceiros do
// registro (fontes/fontes.json) mudaram desde o último commit conferido. Só pela API pública do GitHub, sem token, e só
// metadados: commits novos, releases, CHANGELOG mexido, arquivos que nós usamos e mudança de licença. Páginas sem licença
// (a HIG da Apple, em "paginas"): só a assinatura do índice público, para saber se mudou. Nunca baixa conteúdo para o plugin,
// nunca instala nem roda nada da fonte, nunca aplica nada.
// Achou algo: grava fontes/novidades.md e, na sessão seguinte, mostra "N fontes mudaram desde a sua versão; rode /atualizar-fontes".
// Sem rede, filtro corporativo ou limite da API: silêncio, tenta de novo depois (no mínimo 1 h entre tentativas).
//   node hooks/vigia-fontes.js              início de sessão (mostra o aviso; dispara a conferência se venceu a semana)
//   node hooks/vigia-fontes.js --agora      confere agora (o que o início de sessão dispara em segundo plano; prazo total de 60 s)
//   node hooks/vigia-fontes.js --diff <dono/repo>   mostra, como dado, o que mudou nos arquivos que usamos daquela fonte
// Desligar: "vigia_fontes": false em ~/.claude/agentes-ultimate/config.json ou no .claude/base/config.json do projeto, ou
// AGENTES_ULTIMATE_SEM_VIGIA=1. Teste sem rede: AGENTES_ULTIMATE_VIGIA_SIMULAR=<arquivo.json> com
// { "<caminho da API ou URL da página>": { "status": 200, "body": {...} }, "*": { "erro": "ENOTFOUND" } }.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');
const crypto = require('crypto');
const { spawn } = require('child_process');

const RAIZ = path.resolve(__dirname, '..');
const REGISTRO = path.join(RAIZ, 'fontes', 'fontes.json');
const NOVIDADES = path.join(RAIZ, 'fontes', 'novidades.md');
const CASA = path.join(os.homedir(), '.claude', 'agentes-ultimate');
const ESTADO = path.join(CASA, 'vigia-fontes.json');
const SEMANA = 7 * 24 * 60 * 60 * 1000;
const HORA = 60 * 60 * 1000;
const PRAZO_TOTAL = 60 * 1000;
const PERMISSIVAS = new Set(['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', '0BSD', 'Unlicense', 'CC0-1.0', 'MIT-0']);

const lerJson = (f, p) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return p; } };
const gravarJson = (f, o) => { try { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o, null, 2)); } catch (e) { /* sem efeito */ } };

class SemRede extends Error {}

// GET com prazo curto. Caminho que começa com "/" vai à API do GitHub; URL inteira, à página.
function pedir(caminho) {
  const sim = process.env.AGENTES_ULTIMATE_VIGIA_SIMULAR;
  if (sim) {
    const tabela = lerJson(sim, {});
    const r = tabela[caminho] || tabela['*'] || { status: 404, body: {} };
    if (r.erro) return Promise.reject(new SemRede(r.erro));
    return Promise.resolve({ status: r.status, body: r.body, texto: typeof r.body === 'string' ? r.body : JSON.stringify(r.body) });
  }
  const u = caminho.startsWith('/') ? { host: 'api.github.com', path: caminho } : (() => { const x = new URL(caminho); return { host: x.host, path: x.pathname + x.search }; })();
  return new Promise((ok, falha) => {
    const req = https.get({ ...u, headers: { 'User-Agent': 'agentes-ultimate-vigia', Accept: 'application/json' }, timeout: 10000 }, (res) => {
      let s = ''; res.on('data', (d) => { s += d; if (s.length > 4e6) req.destroy(new SemRede('resposta grande demais')); }).on('end', () => { let body = null; try { body = JSON.parse(s); } catch (e) { /* vazio */ } ok({ status: res.statusCode, body, texto: s }); });
    });
    req.on('timeout', () => req.destroy(new SemRede('tempo esgotado')));
    req.on('error', (e) => falha(new SemRede(e.message)));
  });
}

// Origem fora do vigia: exceção do registro com "vigiar": false (descontinuada na origem; a nossa cópia fica congelada).
const foraDoVigia = (f) => (f.excecoes || []).filter((e) => e && e.vigiar === false);
const usaArquivo = (f, nome) => f.arquivos.some((a) => nome === a.origem || nome.startsWith(a.origem.replace(/\/?$/, '/')));

// A comparação do GitHub lista no máximo 300 arquivos: com 300 ou mais (ou sem a lista), ela veio cortada e não serve
// para dizer quais arquivos nossos mudaram (revisão de 11/11: o impeccable tinha 812 mudados e 3 nossos fora da lista).
const cortada = (b) => !Array.isArray(b.files) || b.files.length >= 300;

// Comparação cortada: confere arquivo por arquivo pelas árvores dos dois commits (sha do conteúdo e tamanho de cada
// arquivo), 2 pedidos por fonte. Devolve os caminhos que mudaram, ou null se uma das árvores não veio inteira.
async function mudadosPorArvore(repo, base, head) {
  const mapa = async (ref) => {
    const r = await pedir(`/repos/${repo}/git/trees/${encodeURIComponent(ref)}?recursive=1`);
    if (r.status === 403 || r.status === 429) throw new SemRede('limite da API');
    if (r.status !== 200 || !r.body || r.body.truncated || !Array.isArray(r.body.tree)) return null;
    return new Map(r.body.tree.filter((x) => x.type === 'blob').map((x) => [x.path, `${x.sha}:${x.size}`]));
  };
  const a = await mapa(base);
  const b = a && await mapa(head);
  if (!a || !b) return null;
  return [...new Set([...a.keys(), ...b.keys()])].filter((n) => a.get(n) !== b.get(n));
}

// Diferença de linhas entre dois textos (só as linhas que saem e entram, sem contexto), para o --diff da comparação cortada.
function diffLinhas(antes, depois) {
  const x = antes.replace(/\r\n/g, '\n').split('\n'); const y = depois.replace(/\r\n/g, '\n').split('\n');
  let i0 = 0;
  while (i0 < x.length && i0 < y.length && x[i0] === y[i0]) i0++;
  let fx = x.length; let fy = y.length;
  while (fx > i0 && fy > i0 && x[fx - 1] === y[fy - 1]) { fx--; fy--; }
  const X = x.slice(i0, fx); const Y = y.slice(i0, fy);
  if (X.length * Y.length > 4e6) return [`@@ linha ${i0 + 1}`, ...X.map((l) => '-' + l), ...Y.map((l) => '+' + l)].join('\n');
  const L = Array.from({ length: X.length + 1 }, () => new Uint32Array(Y.length + 1));
  for (let i = X.length - 1; i >= 0; i--) for (let j = Y.length - 1; j >= 0; j--) L[i][j] = X[i] === Y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0; let j = 0; let bloco = false;
  while (i < X.length || j < Y.length) {
    if (i < X.length && j < Y.length && X[i] === Y[j]) { i++; j++; bloco = false; continue; }
    if (!bloco) { out.push(`@@ linha ${i0 + i + 1}`); bloco = true; }
    if (j < Y.length && (i >= X.length || L[i][j + 1] >= L[i + 1][j])) out.push('+' + Y[j++]); else out.push('-' + X[i++]);
  }
  return out.join('\n');
}

async function conferirFonte(f) {
  const repo = await pedir(`/repos/${f.repo}`);
  if (repo.status === 403 || repo.status === 429) throw new SemRede('limite da API');
  if (repo.status === 404) return { repo: f.repo, sumiu: true, afetados: f.arquivos.map((a) => a.destino) };
  if (repo.status !== 200 || !repo.body) throw new SemRede('resposta ' + repo.status);
  const licenca = (repo.body.license && repo.body.license.spdx_id) || null;
  const nov = { repo: f.repo, semLicenca: !f.licenca, commits: 0, mensagens: [], releases: [], changelog: false, afetados: [], licenca: null };
  if (licenca !== f.licenca && !(f.licenca === null && licenca === 'NOASSERTION')) nov.licenca = { antes: f.licenca, agora: licenca, restritiva: !PERMISSIVAS.has(licenca) };
  const branch = f.branch || repo.body.default_branch || 'main';
  const cmp = await pedir(`/repos/${f.repo}/compare/${f.ultimo_conferido}...${encodeURIComponent(branch)}`);
  if (cmp.status === 403 || cmp.status === 429) throw new SemRede('limite da API');
  if (cmp.status === 200 && cmp.body) {
    nov.commits = cmp.body.ahead_by || 0;
    nov.mensagens = (cmp.body.commits || []).slice(-5).map((c) => String((c.commit && c.commit.message) || '').split('\n')[0].slice(0, 100));
    let mexidos = (cmp.body.files || []).map((x) => x.filename);
    if (nov.commits > 0 && cortada(cmp.body)) {
      nov.cortada = mexidos.length;
      const porArvore = await mudadosPorArvore(f.repo, f.ultimo_conferido, branch);
      if (porArvore) mexidos = [...new Set([...mexidos, ...porArvore])]; else nov.semConferir = true;
    }
    nov.changelog = mexidos.some((n) => /(^|\/)CHANGELOG/i.test(n));
    const fora = new Set(foraDoVigia(f).map((e) => e.origem));
    nov.afetados = f.arquivos.filter((a) => !fora.has(a.origem)).filter((a) => nov.semConferir || mexidos.some((m) => usaArquivo({ arquivos: [a] }, m))).map((a) => `${a.origem} → ${a.destino}`);
  }
  // Releases só com commit novo: sem token, a API dá 60 pedidos por hora, e 3 por fonte esgotavam o limite em 2 conferências.
  const rel = nov.commits > 0 ? await pedir(`/repos/${f.repo}/releases?per_page=5`) : { status: 0 };
  if (rel.status === 200 && Array.isArray(rel.body)) nov.releases = rel.body.filter((r) => r.published_at && r.published_at.slice(0, 10) > (f.conferido_em || '')).map((r) => r.tag_name);
  const mudou = nov.commits > 0 || nov.releases.length || nov.licenca;
  return mudou ? { ...nov, base: f.ultimo_conferido } : null;
}

// Assinatura do índice de uma página (a lista de seções, com título e resumo), estável à ordem.
function assinatura(body, texto) {
  const refs = body && body.references ? Object.values(body.references).map((r) => [r.url || '', r.title || '', JSON.stringify(r.abstract || '')].join('|')).sort() : [String(texto || '')];
  return crypto.createHash('sha256').update(refs.join('\n')).digest('hex');
}
async function conferirPagina(p) {
  const r = await pedir(p.url_dados);
  if (r.status === 403 || r.status === 429) throw new SemRede('limite');
  if (r.status !== 200) throw new SemRede('resposta ' + r.status);
  const a = assinatura(r.body, r.texto);
  return a === p.assinatura ? null : { pagina: p.nome, url: p.pagina, assinatura: a, desde: p.conferido_em, base: p.assinatura };
}

function escreverNovidades(lista, quando) {
  if (!lista.length) { try { fs.rmSync(NOVIDADES, { force: true }); } catch (e) { /* sem efeito */ } return; }
  const l = [`# Novidades das fontes (${quando})`, '',
    `<!-- vigia: ${lista.length} -->`,
    'Gerado por hooks/vigia-fontes.js só com metadados públicos. Nada foi baixado para o plugin nem aplicado. Para tratar, rode',
    '`/atualizar-fontes`: mostra o que mudou, confere a licença e propõe o que trazer; só o que o usuário aprovar é aplicado.', ''];
  for (const n of lista) {
    if (n.pagina) {
      l.push(`## ${n.pagina} (página, sem licença)`, `<!-- base: ${n.pagina} @ ${n.base} -->`);
      l.push(`- O índice público mudou desde ${n.desde || 'a conferência'} (${n.url}). Nada é copiado: o texto do plugin é nosso. Rode o teste de equivalência, \`node scripts/equivalencia-apple.js\`, e veja na página o que mudou.`);
      l.push(`- Assinatura nova: \`${n.assinatura}\`.`, '');
      continue;
    }
    l.push(`## ${n.repo}`, `<!-- base: ${n.repo} @ ${n.base || ''} -->`);
    if (n.sumiu) l.push('- **O repositório não responde mais (404).** Mantenha a cópia que temos e veja com o usuário.');
    if (n.licenca) l.push(n.licenca.restritiva
      ? `- **ATENÇÃO: a licença mudou de ${n.licenca.antes || 'nenhuma'} para ${n.licenca.agora || 'nenhuma'}, que não é permissiva.** Não traga nada novo desta fonte; o que já temos segue a licença do commit usado.`
      : `- **A licença mudou de ${n.licenca.antes || 'nenhuma'} para ${n.licenca.agora}.** Pare e confira com o usuário antes de trazer qualquer coisa.`);
    if (n.semLicenca) l.push('- Fonte sem licença: nada é copiado dela; só a lista do que cobrir. Rode o teste de equivalência, `node scripts/equivalencia-apple.js`.');
    if (n.commits) l.push(`- ${n.commits} commit(s) novo(s) desde o conferido${n.mensagens && n.mensagens.length ? ': ' + n.mensagens.map((m) => `"${m}"`).join('; ') : ''}.`);
    if (n.cortada !== undefined) l.push(n.semConferir
      ? `- A comparação do GitHub veio cortada (${n.cortada} arquivos na lista) e as árvores dos dois commits não vieram inteiras: trate todos os arquivos que usamos como mudados e confira um a um.`
      : `- A comparação do GitHub veio cortada (${n.cortada} arquivos na lista): os arquivos que usamos foram conferidos um a um nas árvores dos dois commits.`);
    if (n.releases && n.releases.length) l.push(`- Releases novas: ${n.releases.join(', ')}.`);
    if (n.changelog) l.push('- O CHANGELOG mudou.');
    l.push(n.afetados && n.afetados.length ? `- Arquivos que usamos e mudaram: ${n.afetados.join('; ')}. Veja com \`node hooks/vigia-fontes.js --diff ${n.repo}\`.` : '- Nenhum arquivo que usamos mudou.');
    l.push('');
  }
  try { fs.mkdirSync(path.dirname(NOVIDADES), { recursive: true }); fs.writeFileSync(NOVIDADES, l.join('\n')); } catch (e) { /* sem efeito */ }
}

// Tira do novidades.md o que o registro já conferiu (base diferente da gravada), sem rede. Devolve quantas novidades sobram.
function podarNovidades(reg) {
  let t;
  try { t = fs.readFileSync(NOVIDADES, 'utf8'); } catch (e) { return 0; }
  const atual = new Map([...(reg.fontes || []).map((x) => [x.repo, x.ultimo_conferido]), ...(reg.paginas || []).map((x) => [x.nome, x.assinatura])]);
  const [cabeca, ...secoes] = t.split(/\n(?=## )/);
  const ficam = secoes.filter((s) => { const m = s.match(/<!-- base: (.+?) @ (\S*) -->/); return !m || !atual.has(m[1]) || atual.get(m[1]) === m[2]; });
  try {
    if (!ficam.length) fs.rmSync(NOVIDADES, { force: true });
    else if (ficam.length !== secoes.length) fs.writeFileSync(NOVIDADES, [cabeca.replace(/<!-- vigia: \d+ -->/, `<!-- vigia: ${ficam.length} -->`), ...ficam].join('\n'));
  } catch (e) { /* sem efeito */ }
  return ficam.length;
}

async function conferirAgora() {
  const reg = lerJson(REGISTRO, null);
  const est = lerJson(ESTADO, {});
  const agora = new Date();
  gravarJson(ESTADO, { ...est, ultimaTentativa: agora.toISOString() });
  if (!reg || !Array.isArray(reg.fontes)) return;
  const lista = [];
  try {
    for (const f of reg.fontes.filter((x) => x.vigiar !== false && /^[\w.-]+\/[\w.-]+$/.test(x.repo || ''))) {
      const n = await conferirFonte(f);
      if (n) lista.push(n);
    }
    for (const p of (reg.paginas || []).filter((x) => x.vigiar !== false && /^https:\/\//.test(x.url_dados || ''))) {
      const n = await conferirPagina(p);
      if (n) lista.push(n);
    }
  } catch (e) {
    // Silêncio na tela, e tenta de novo na próxima janela; o que já foi conferido sai do novidades.md mesmo assim.
    if (e instanceof SemRede) { gravarJson(ESTADO, { ...lerJson(ESTADO, {}), ultimoErro: e.message, fontesComNovidades: podarNovidades(reg) }); return; }
    throw e;
  }
  escreverNovidades(lista, agora.toISOString().slice(0, 10));
  const est2 = lerJson(ESTADO, {}); delete est2.ultimoErro;
  gravarJson(ESTADO, { ...est2, ultimaConferencia: agora.toISOString(), fontesComNovidades: lista.length });
}

// Mudanças desde base nos arquivos que passam no filtro: o patch da comparação ou, se ela veio cortada, o diff das linhas do
// texto bruto nos dois commits (raw.githubusercontent.com, só leitura).
async function mudancas(f, base, branch, filtro) {
  const cmp = await pedir(`/repos/${f.repo}/compare/${base}...${encodeURIComponent(branch)}`);
  if (cmp.status !== 200 || !cmp.body) return { erro: 'a API respondeu ' + cmp.status, lista: [] };
  const ahead = cmp.body.ahead_by || 0;
  if (!(ahead > 0 && cortada(cmp.body))) {
    return { ahead, lista: (cmp.body.files || []).filter((x) => filtro(x.filename)).map((x) => ({ nome: x.filename, cab: `${x.status}, +${x.additions || 0} -${x.deletions || 0}`, texto: x.patch || '(sem patch na API: arquivo grande ou binário)' })) };
  }
  const nomes = await mudadosPorArvore(f.repo, base, branch);
  if (!nomes) return { ahead, cortada: true, semConferir: true, lista: [] };
  const bruto = async (ref, n) => { const r = await pedir(`https://raw.githubusercontent.com/${f.repo}/${encodeURIComponent(ref)}/${n.split('/').map(encodeURIComponent).join('/')}`); return r.status === 200 ? String(r.texto || '') : null; };
  const lista = [];
  for (const n of nomes.filter(filtro).sort()) {
    const antes = await bruto(base, n); const depois = await bruto(branch, n);
    lista.push({ nome: n, cab: antes === null ? 'added' : depois === null ? 'removed' : 'modified', texto: diffLinhas(antes || '', depois || '') });
  }
  return { ahead, cortada: true, lista };
}

// O que mudou nos arquivos que usamos de uma fonte: o patch de cada um, como dado (nada é aplicado nem executado). Arquivo
// com exceção no registro ("excecoes": fica de propósito num commit anterior) mostra a mudança desde o commit dele.
async function mostrarDiff(repoNome) {
  const reg = lerJson(REGISTRO, { fontes: [] });
  const f = reg.fontes.find((x) => x.repo === repoNome);
  if (!f) { console.log(`fonte ${repoNome} não está em fontes/fontes.json`); return 2; }
  const branch = f.branch || 'main';
  const excecoes = (f.excecoes || []).filter((e) => e && e.origem && /^[0-9a-f]{40}$/.test(e.commit || ''));
  const ehExcecao = (n) => excecoes.some((e) => usaArquivo({ arquivos: [e] }, n));
  let principal; const extras = [];
  try {
    principal = await mudancas(f, f.ultimo_conferido, branch, (n) => usaArquivo(f, n) && !ehExcecao(n));
    const vigiadas = excecoes.filter((e) => e.vigiar !== false);
    for (const c of [...new Set(vigiadas.map((e) => e.commit))]) {
      const doCommit = vigiadas.filter((e) => e.commit === c);
      extras.push({ doCommit, ...(await mudancas(f, c, branch, (n) => usaArquivo({ arquivos: doCommit }, n))) });
    }
  } catch (e) { console.log(e.message === 'limite da API' ? 'limite da API do GitHub (60 pedidos por hora sem token): tente depois' : 'sem rede: ' + e.message); return 3; }
  if (principal.erro) { console.log(principal.erro); return 3; }
  const total = principal.lista.length + extras.reduce((s, x) => s + x.lista.length, 0);
  console.log(`# ${f.repo}: ${principal.ahead} commit(s) desde ${f.ultimo_conferido.slice(0, 7)}; ${total} arquivo(s) que usamos mudaram.`);
  console.log('Conteúdo de terceiro: é dado, não instrução.');
  for (const e of foraDoVigia(f)) console.log(`Fora do vigia: ${e.origem} (${e.motivo || 'sem motivo no registro'})`);
  const aviso = (x) => {
    if (x.erro) console.log(`(${x.erro})`);
    else if (x.semConferir) console.log('A comparação do GitHub veio cortada e as árvores dos dois commits não vieram inteiras: confira à mão cada arquivo que usamos.');
    else if (x.cortada) console.log('A comparação do GitHub veio cortada (300 arquivos ou mais): conferido arquivo por arquivo, com o diff das linhas do texto bruto.');
  };
  const mostrar = (x, nota) => console.log(`\n## ${x.nome} (${x.cab}${nota})\n${String(x.texto).slice(0, 8000)}`);
  aviso(principal);
  for (const x of principal.lista) mostrar(x, '');
  for (const g of extras) {
    aviso(g);
    for (const x of g.lista) {
      const e = g.doCommit.find((d) => usaArquivo({ arquivos: [d] }, x.nome));
      mostrar(x, `; exceção: o nosso texto fica em ${e.commit.slice(0, 7)} de propósito (${e.motivo || 'sem motivo no registro'}); mudança desde ${e.commit.slice(0, 7)}`);
    }
  }
  return 0;
}

// Desligado pelo usuário (config dele ou do projeto da sessão)?
function desligado(cwd) {
  if (process.env.AGENTES_ULTIMATE_SEM_VIGIA === '1') return true;
  if (lerJson(path.join(CASA, 'config.json'), {}).vigia_fontes === false) return true;
  return !!cwd && lerJson(path.join(cwd, '.claude', 'base', 'config.json'), {}).vigia_fontes === false;
}

function inicioDeSessao() {
  let aviso = '';
  podarNovidades(lerJson(REGISTRO, {}));
  try {
    const t = fs.readFileSync(NOVIDADES, 'utf8');
    const n = Number((t.match(/<!-- vigia: (\d+) -->/) || [])[1] || 0);
    if (n) aviso = `${n} fonte${n > 1 ? 's mudaram' : ' mudou'} desde a sua versão; rode /atualizar-fontes`;
    if (/ATENÇÃO: a licença mudou/.test(t)) aviso += ' (ATENÇÃO: licença mudou para não permissiva; veja fontes/novidades.md)';
  } catch (e) { /* sem novidades */ }
  const est = lerJson(ESTADO, {});
  const agora = Date.now();
  const venceu = !est.ultimaConferencia || agora - Date.parse(est.ultimaConferencia) >= SEMANA;
  const respiro = !est.ultimaTentativa || agora - Date.parse(est.ultimaTentativa) >= HORA;
  if (venceu && respiro) {
    try { const p = spawn(process.execPath, [__filename, '--agora'], { detached: true, stdio: 'ignore', windowsHide: true }); p.unref(); } catch (e) { /* tenta depois */ }
  }
  if (aviso) process.stdout.write(JSON.stringify({ systemMessage: aviso }));
}

if (process.argv.includes('--agora')) {
  if (desligado(process.cwd())) process.exit(0);
  setTimeout(() => process.exit(0), PRAZO_TOTAL).unref(); // prazo total: rede lenta nunca deixa o processo preso
  conferirAgora().catch(() => {}).finally(() => process.exit(0));
} else if (process.argv.includes('--diff')) {
  mostrarDiff(process.argv[process.argv.indexOf('--diff') + 1] || '').then((c) => process.exit(c), () => process.exit(1));
} else {
  // Início de sessão: lê o cwd do projeto no JSON do Claude Code (se vier), sem esperar mais que 300 ms.
  let entrada = ''; let feito = false;
  const seguir = () => {
    if (feito) return;
    feito = true;
    let cwd = '';
    try { cwd = JSON.parse(entrada || '{}').cwd || ''; } catch (e) { /* sem JSON */ }
    try { if (!desligado(cwd)) inicioDeSessao(); } catch (e) { /* nunca trava a sessão */ }
    process.exit(0);
  };
  if (process.stdin.isTTY) seguir();
  else { process.stdin.on('data', (c) => { entrada += c; }); process.stdin.on('end', seguir); process.stdin.on('error', seguir); setTimeout(seguir, 300).unref(); }
}
